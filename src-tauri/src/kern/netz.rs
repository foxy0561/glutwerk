//! Alles, was ins Internet geht: Abruf, Download mit Tempobremse und Abbruch.
use super::Erg;
use std::io::Read;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};

pub const ABGEBROCHEN: &str = "abgebrochen";

pub struct Netz {
    agent: ureq::Agent,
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
        let agent = ureq::Agent::config_builder()
            .http_status_as_error(false)
            .timeout_connect(Some(Duration::from_secs(10)))
            .timeout_recv_response(Some(Duration::from_secs(20)))
            .timeout_recv_body(Some(Duration::from_secs(1800)))
            .max_idle_connections_per_host(8)
            .tls_config(tls)
            .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 GlutwerkLauncher/0.1")
            .build()
            .new_agent();
        Netz { agent, tempo: AtomicU64::new(0), fenster: Mutex::new((Instant::now(), 0)) }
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
        let a = self.strom(url, kopf, hoechstens, abbruch, melden, &mut |b| {
            daten.extend_from_slice(b);
            Ok(())
        })?;
        Ok(Antwort { daten, ..a })
    }

    /// Wie `laden`, gibt die Stücke aber weiter, statt alles im Arbeitsspeicher zu sammeln.
    pub fn strom(&self, url: &str, kopf: &[(&str, &str)], hoechstens: u64, abbruch: &AtomicBool, melden: &dyn Fn(u64), ziel: &mut dyn FnMut(&[u8]) -> Erg<()>) -> Erg<Antwort> {
        let mut r = self.agent.get(url);
        for (k, v) in kopf {
            r = r.header(*k, *v);
        }
        let antwort = r.call().map_err(|e| format!("Keine Verbindung ({e})"))?;
        let status = antwort.status().as_u16();
        let h = |n: &str| antwort.headers().get(n).and_then(|v| v.to_str().ok()).map(String::from);
        let (etag, mime) = (h("etag"), h("content-type"));
        let mut leser = antwort.into_body().into_reader();
        let mut puffer = vec![0u8; 64 * 1024];
        let mut summe = 0u64;
        loop {
            if abbruch.load(Ordering::Relaxed) {
                return Err(ABGEBROCHEN.into());
            }
            let n = leser.read(&mut puffer).map_err(|e| format!("Verbindung abgerissen ({e})"))?;
            if n == 0 {
                break;
            }
            summe += n as u64;
            if summe > hoechstens {
                return Err("Antwort ist größer als erwartet".into());
            }
            ziel(&puffer[..n])?;
            melden(n as u64);
            self.bremse(n as u64);
        }
        Ok(Antwort { status, etag, mime, daten: vec![] })
    }
}
