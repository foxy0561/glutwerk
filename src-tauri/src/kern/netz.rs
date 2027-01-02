//! Alles, was ins Internet geht: Abruf, Download mit Tempobremse, Abbruch und Fortsetzen.
//! Jede Anfrage läuft in einem eigenen Thread. So reagiert „Pause“ sofort, auch wenn die Leitung gerade hängt.
use super::{speicher::platte, Erg};
use std::io::{Read, Seek, SeekFrom, Write};
use std::path::Path;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::mpsc::{sync_channel, RecvTimeoutError};
use std::sync::Mutex;
use std::time::{Duration, Instant};

pub const ABGEBROCHEN: &str = "abgebrochen";
/// Kommt so lange gar nichts an, gilt die Verbindung als abgerissen
const STILLE: Duration = Duration::from_secs(25);

/// Liegt es an der Leitung (dann hilft warten und weitermachen) und nicht an der Datei?
pub fn ist_netz(e: &str) -> bool {
    e.starts_with("Keine Verbindung") || e.starts_with("Verbindung abgerissen")
}

enum Stueck {
    Kopf { status: u16, etag: Option<String>, mime: Option<String>, bereich: Option<String> },
    Daten(Vec<u8>),
    Ende,
    Fehler(String),
}

pub struct Netz {
    agent: ureq::Agent,
    /// Nur über IPv4: hilft, wenn der Router IPv6 anbietet, es aber nicht funktioniert
    agent4: ureq::Agent,
    /// Bytes pro Sekunde, 0 = ohne Bremse
    pub tempo: AtomicU64,
    fenster: Mutex<(Instant, u64)>,
}

pub struct Antwort {
    pub status: u16,
    pub etag: Option<String>,
    pub mime: Option<String>,
    pub daten: Vec<u8>,
}

impl Netz {
    pub fn neu() -> Self {
        let tls = ureq::tls::TlsConfig::builder().root_certs(ureq::tls::RootCerts::PlatformVerifier).build();
        let bauen = |familie| ureq::Agent::config_builder()
            .http_status_as_error(false)
            .ip_family(familie)
            .timeout_connect(Some(Duration::from_secs(20)))
            .timeout_recv_response(Some(Duration::from_secs(20)))
            .timeout_recv_body(Some(Duration::from_secs(3600)))
            .max_idle_connections_per_host(8)
            .tls_config(tls.clone())
            .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 GlutwerkLauncher/0.1")
            .build()
            .new_agent();
        Netz { agent: bauen(ureq::config::IpFamily::Any), agent4: bauen(ureq::config::IpFamily::Ipv4Only), tempo: AtomicU64::new(0), fenster: Mutex::new((Instant::now(), 0)) }
    }

    fn bremse(&self, n: u64) {
        let max = self.tempo.load(Ordering::Relaxed);
        if max == 0 {
            return;
        }
        let warten = {
            let mut f = self.fenster.lock().unwrap();
            if f.0.elapsed() > Duration::from_secs(2) {
                *f = (Instant::now(), 0);
            }
            f.1 += n;
            Duration::from_secs_f64(f.1 as f64 / max as f64).saturating_sub(f.0.elapsed())
        };
        std::thread::sleep(warten.min(Duration::from_secs(2)));
    }

    pub fn holen(&self, url: &str, kopf: &[(&str, &str)], hoechstens: u64) -> Erg<Antwort> {
        self.laden(url, kopf, hoechstens, &AtomicBool::new(false), &|_| {})
    }

    /// Lädt eine Adresse komplett. `melden` bekommt die Zahl neuer Bytes.
    pub fn laden(&self, url: &str, kopf: &[(&str, &str)], hoechstens: u64, abbruch: &AtomicBool, melden: &dyn Fn(u64)) -> Erg<Antwort> {
        let mut daten = Vec::new();
        let (status, etag, mime) = self.strom(url, kopf, false, abbruch, &mut |_, _| Ok(()), &mut |b| {
            if daten.len() as u64 + b.len() as u64 > hoechstens {
                return Err("Antwort ist größer als erwartet".into());
            }
            daten.extend_from_slice(b);
            melden(b.len() as u64);
            Ok(())
        })?;
        Ok(Antwort { status, etag, mime, daten })
    }

    /// Lädt in eine Datei und macht dort weiter, wo sie aufhört. Was schon ankam, bleibt bei einem Fehler liegen.
    /// `melden` bekommt die Änderung der Dateigröße (auch negativ, wenn neu angefangen werden muss).
    pub fn laden_in(&self, url: &str, ziel: &Path, groesse: u64, nur_v4: bool, abbruch: &AtomicBool, melden: &dyn Fn(i64)) -> Erg<u16> {
        let mut da = std::fs::metadata(ziel).map(|m| m.len()).unwrap_or(0);
        if groesse > 0 && da == groesse {
            return Ok(200);
        }
        // Nicht „append“: damit darf man die Datei unter Windows nicht kürzen
        let mut f = std::fs::OpenOptions::new().create(true).truncate(false).write(true).open(ziel).map_err(|e| platte(&e))?;
        if groesse > 0 && da > groesse {
            f.set_len(0).map_err(|e| platte(&e))?;
            melden(-(da as i64));
            da = 0;
        }
        f.seek(SeekFrom::Start(da)).map_err(|e| platte(&e))?;
        let (bereich, start) = (format!("bytes={da}-"), da);
        // Ohne Kompression, sonst zählt der Server die Stelle in den gepackten Daten
        let kopf: &[(&str, &str)] = if da > 0 { &[("Range", &bereich), ("Accept-Encoding", "identity")] } else { &[] };
        let (gut, summe) = (std::cell::Cell::new(false), std::cell::Cell::new(da));
        let mut f2 = f.try_clone().map_err(|e| platte(&e))?;
        let status = self
            .strom(url, kopf, nur_v4, abbruch, &mut |status, b| {
                match status {
                    206 if start > 0 && b.is_some_and(|b| b.starts_with(&format!("bytes {start}-"))) => gut.set(true),
                    200 => {
                        // Der Server kann nicht fortsetzen: von vorn
                        if start > 0 {
                            f2.set_len(0).and_then(|_| f2.seek(SeekFrom::Start(0))).map_err(|e| platte(&e))?;
                            melden(-(start as i64));
                            summe.set(0);
                        }
                        gut.set(true);
                    }
                    _ => {}
                }
                Ok(())
            }, &mut |b| {
                if !gut.get() {
                    return Ok(()); // Fehlerseite, nicht in die Datei schreiben
                }
                if groesse > 0 && summe.get() + b.len() as u64 > groesse {
                    return Err("Antwort ist größer als erwartet".into());
                }
                f.write_all(b).map_err(|e| platte(&e))?;
                summe.set(summe.get() + b.len() as u64);
                melden(b.len() as i64);
                Ok(())
            })?
            .0;
        if !gut.get() {
            return Ok(if status == 206 || status == 200 { 416 } else { status });
        }
        if groesse > 0 && summe.get() < groesse {
            // Sauber zu Ende, aber zu kurz: der Server hat eine andere Fassung geschickt
            return Ok(416);
        }
        Ok(200)
    }

    /// Gibt die Stücke weiter, statt alles im Arbeitsspeicher zu sammeln. `kopf_da` bekommt Status und Content-Range.
    #[allow(clippy::too_many_arguments)]
    fn strom(&self, url: &str, kopf: &[(&str, &str)], nur_v4: bool, abbruch: &AtomicBool, kopf_da: &mut dyn FnMut(u16, Option<&str>) -> Erg<()>, ziel: &mut dyn FnMut(&[u8]) -> Erg<()>) -> Erg<(u16, Option<String>, Option<String>)> {
        let mut r = if nur_v4 { &self.agent4 } else { &self.agent }.get(url);
        for (k, v) in kopf {
            r = r.header(*k, *v);
        }
        let (tx, rx) = sync_channel(8);
        std::thread::spawn(move || {
            let antwort = match r.call() {
                Ok(a) => a,
                Err(e) => {
                    let _ = tx.send(Stueck::Fehler(format!("Keine Verbindung ({e})")));
                    return;
                }
            };
            let h = |n: &str| antwort.headers().get(n).and_then(|v| v.to_str().ok()).map(String::from);
            let k = Stueck::Kopf { status: antwort.status().as_u16(), etag: h("etag"), mime: h("content-type"), bereich: h("content-range") };
            if tx.send(k).is_err() {
                return;
            }
            let mut leser = antwort.into_body().into_reader();
            let mut puffer = vec![0u8; 64 * 1024];
            loop {
                let s = match leser.read(&mut puffer) {
                    Ok(0) => Stueck::Ende,
                    Ok(n) => Stueck::Daten(puffer[..n].to_vec()),
                    Err(e) => Stueck::Fehler(format!("Verbindung abgerissen ({e})")),
                };
                let weiter = matches!(s, Stueck::Daten(_));
                // Hört niemand mehr zu (Pause, Abbruch), endet der Thread hier
                if tx.send(s).is_err() || !weiter {
                    return;
                }
            }
        });
        let mut erg = (0, None, None);
        let mut zuletzt = Instant::now();
        loop {
            if abbruch.load(Ordering::Relaxed) {
                return Err(ABGEBROCHEN.into());
            }
            match rx.recv_timeout(Duration::from_millis(100)) {
                Ok(Stueck::Kopf { status, etag, mime, bereich }) => {
                    kopf_da(status, bereich.as_deref())?;
                    erg = (status, etag, mime);
                }
                Ok(Stueck::Daten(b)) => {
                    ziel(&b)?;
                    self.bremse(b.len() as u64);
                }
                Ok(Stueck::Ende) => return Ok(erg),
                Ok(Stueck::Fehler(e)) => return Err(e),
                Err(RecvTimeoutError::Timeout) => {
                    if zuletzt.elapsed() > if erg.0 == 0 { STILLE * 2 } else { STILLE } {
                        return Err("Verbindung abgerissen (es kommt nichts mehr an)".into());
                    }
                    continue;
                }
                Err(RecvTimeoutError::Disconnected) => return Err("Verbindung abgerissen".into()),
            }
            zuletzt = Instant::now();
        }
    }
}
