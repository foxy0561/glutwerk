//! Der eingebaute Mini-Server: liefert die heruntergeladenen Spiele an das Spielfenster.
//!
//! Die Pfade sind dieselben wie auf foxy0561.github.io, deshalb laufen die Spiele unverändert.
//! Fremde Bibliotheken und Schriften (Google Fonts, cdnjs …) gehen über `/_cdn/…` und werden dabei gespeichert,
//! damit alles auch ohne Internet geht.
use super::{Erg, Kern, HAUPT};
use percent_encoding::percent_decode_str;
use sha1::{Digest, Sha1};

pub const CDN: [&str; 6] = ["fonts.googleapis.com", "fonts.gstatic.com", "cdnjs.cloudflare.com", "cdn.jsdelivr.net", "unpkg.com", "esm.sh"];

const FREMD: &percent_encoding::AsciiSet = &percent_encoding::CONTROLS.add(b' ').add(b'"').add(b'<').add(b'>').add(b'?').add(b'#');

pub struct Antwort {
    pub status: u16,
    pub mime: String,
    pub daten: Vec<u8>,
    /// bei Teilabrufen (Ton, Video): "bytes a-b/gesamt"
    pub bereich: Option<String>,
}
impl Antwort {
    fn text(status: u16, t: &str) -> Self {
        Antwort { status, mime: "text/plain; charset=utf-8".into(), daten: t.as_bytes().to_vec(), bereich: None }
    }
}

pub fn mime(p: &str) -> &'static str {
    match p.rsplit('.').next().unwrap_or("").to_ascii_lowercase().as_str() {
        "html" | "htm" => "text/html; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" | "map" => "application/json; charset=utf-8",
        "webmanifest" => "application/manifest+json",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "ico" => "image/x-icon",
        "avif" => "image/avif",
        "mp3" => "audio/mpeg",
        "ogg" | "oga" => "audio/ogg",
        "wav" => "audio/wav",
        "m4a" => "audio/mp4",
        "flac" => "audio/flac",
        "mp4" => "video/mp4",
        "webm" => "video/webm",
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "ttf" => "font/ttf",
        "otf" => "font/otf",
        "wasm" => "application/wasm",
        "glb" => "model/gltf-binary",
        "gltf" => "model/gltf+json",
        "txt" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}

/// Adressen fremder Dienste auf den eigenen Zwischenspeicher umbiegen
pub fn umschreiben(daten: Vec<u8>, eigene_seiten: bool) -> Vec<u8> {
    let Ok(mut t) = String::from_utf8(daten.clone()) else { return daten };
    if !t.contains("//") {
        return daten;
    }
    for h in CDN {
        t = t.replace(&format!("https://{h}/"), &format!("/_cdn/{h}/"));
    }
    if eigene_seiten {
        // Skripte und Stile der eigenen Seite lokal laden. Einladungslinks (href, Texte) bleiben, wie sie sind.
        t = t.replace("src=\"https://foxy0561.github.io/", "src=\"/");
        t = t.replace("src='https://foxy0561.github.io/", "src='/");
    }
    t.into_bytes()
}

impl Kern {
    /// `pfad` ohne führenden Schrägstrich, noch mit %-Zeichen
    pub fn antworte(&self, pfad: &str, abfrage: Option<&str>, bereich: Option<&str>) -> Antwort {
        let Ok(p) = percent_decode_str(pfad).decode_utf8() else { return Antwort::text(400, "Ungültige Adresse") };
        if let Some(rest) = p.strip_prefix("_cdn/") {
            return match self.fremd(rest, abfrage) {
                Ok((mime, daten)) => teil(200, mime, daten, bereich),
                Err(e) => Antwort::text(504, &e),
            };
        }
        let mut p = p.to_string();
        if p.is_empty() || p.ends_with('/') {
            p.push_str("index.html");
        }
        let d = self.karte.read().unwrap().get(&p).cloned();
        let Some(d) = d else { return Antwort::text(404, "Nicht gefunden") };
        match std::fs::read(self.datei_pfad(&d.sha)) {
            // Kaputte Datei nie ausliefern. Gelöscht erkennt „Reparieren“ sie sofort.
            Ok(daten) if super::speicher::git_sha(&daten) != d.sha => {
                let _ = std::fs::remove_file(self.datei_pfad(&d.sha));
                Antwort::text(500, "Datei beschädigt. Bitte im Launcher auf „Reparieren“ klicken.")
            }
            Ok(daten) => {
                let m = mime(&p);
                let daten = if m.starts_with("text/html") || m.starts_with("text/css") || m.starts_with("text/javascript") { umschreiben(daten, m.starts_with("text/html")) } else { daten };
                teil(200, m.into(), daten, bereich)
            }
            Err(_) => Antwort::text(500, "Datei fehlt. Bitte im Launcher auf „Reparieren“ klicken."),
        }
    }

    /// Datei eines fremden Dienstes: aus dem Speicher, sonst laden und merken
    pub fn fremd(&self, rest: &str, abfrage: Option<&str>) -> Erg<(String, Vec<u8>)> {
        let host = rest.split('/').next().unwrap_or("");
        if !CDN.contains(&host) || rest.contains("..") {
            return Err("Nicht erlaubt".into());
        }
        // Leerzeichen & Co. wieder verpacken, damit die Adresse gültig bleibt
        let url = format!("https://{}{}", percent_encoding::utf8_percent_encode(rest, FREMD), abfrage.map(|q| format!("?{q}")).unwrap_or_default());
        let name = super::speicher::hex(&Sha1::digest(url.as_bytes()));
        let (f, fm) = (self.ordner.join("netz").join(&name), self.ordner.join("netz").join(format!("{name}.art")));
        if let (Ok(d), Ok(m)) = (std::fs::read(&f), std::fs::read_to_string(&fm)) {
            return Ok((m, d));
        }
        let r = self.netz.holen(&url, &[], 30 << 20)?;
        if r.status != 200 {
            return Err(format!("Fehler {}", r.status));
        }
        let m = r.mime.unwrap_or_else(|| mime(rest).into());
        let daten = if m.contains("css") || m.contains("javascript") { umschreiben(r.daten, false) } else { r.daten };
        // erst die Datei, dann die Art: nur wenn beides da ist, gilt es
        let tmp = self.tmp();
        if super::speicher::schreiben(&tmp, &daten).is_ok() && std::fs::rename(&tmp, &f).is_ok() {
            let _ = std::fs::write(&fm, &m);
        }
        Ok((m, daten))
    }

    /// Nach dem Installieren gleich die Schriften und Bibliotheken eines Spiels holen, damit es offline läuft.
    /// Klappt das nicht, ist das kein Fehler: Sie kommen dann beim ersten Spielen.
    pub fn extern_vorladen(&self, id: &str) {
        let seiten: Vec<_> = {
            let z = self.zustand.lock().unwrap();
            z.pakete.get(id).map(|p| p.aktuell.dateien.iter().filter(|(p, _)| p.ends_with(".html")).map(|(_, d)| d.sha.clone()).collect()).unwrap_or_default()
        };
        let mut links = std::collections::BTreeSet::new();
        for sha in seiten {
            if let Ok(t) = std::fs::read(self.datei_pfad(&sha)) {
                fremde_links(&String::from_utf8_lossy(&t), "https://", &mut links);
            }
        }
        for l in links {
            let (pfad, q) = l.split_once('?').map(|(a, b)| (a, Some(b))).unwrap_or((&l, None));
            if let Ok((m, d)) = self.fremd(pfad, q) {
                if m.contains("css") {
                    // nur die lateinischen Schnitte, nicht kyrillisch, griechisch usw.
                    let t = String::from_utf8_lossy(&d).to_string();
                    let mut inner = std::collections::BTreeSet::new();
                    for block in t.split("/* ").filter(|b| b.starts_with("latin")) {
                        fremde_links(block, "/_cdn/", &mut inner);
                    }
                    for s in inner {
                        let _ = self.fremd(&s, None);
                    }
                }
            }
        }
    }
}

/// Sucht `<vor><host>/…`-Adressen erlaubter Dienste in einem Text, Ergebnis ohne `vor`
fn fremde_links(t: &str, vor: &str, ziel: &mut std::collections::BTreeSet<String>) {
    for h in CDN {
        for (i, _) in t.match_indices(&format!("{vor}{h}/")) {
            let rest = &t[i + vor.len()..];
            let ende = rest.find(['"', '\'', ')', '<', '>', ' ', '\n', '`', '\\']).unwrap_or(rest.len());
            let l = rest[..ende].replace("&amp;", "&");
            if l.len() > h.len() + 1 {
                ziel.insert(l);
            }
        }
    }
}

fn teil(status: u16, mime: String, daten: Vec<u8>, bereich: Option<&str>) -> Antwort {
    let gesamt = daten.len();
    let b = bereich.and_then(|b| b.strip_prefix("bytes=")).and_then(|b| {
        let (a, e) = b.split(',').next()?.split_once('-')?;
        let (von, bis) = if a.is_empty() { (gesamt.saturating_sub(e.trim().parse().ok()?), gesamt.checked_sub(1)?) } else { (a.trim().parse().ok()?, e.trim().parse().unwrap_or(usize::MAX).min(gesamt.checked_sub(1)?)) };
        (von <= bis).then_some((von, bis))
    });
    match b {
        Some((von, bis)) => Antwort { status: 206, mime, bereich: Some(format!("bytes {von}-{bis}/{gesamt}")), daten: daten[von..=bis].to_vec() },
        None => Antwort { status, mime, daten, bereich: None },
    }
}

/// Startadresse eines Spiels (ohne Host)
pub fn startpfad(id: &str) -> String {
    match id.strip_prefix('@') {
        Some(r) => format!("{r}/"),
        None => format!("{HAUPT}/{id}/"),
    }
}
