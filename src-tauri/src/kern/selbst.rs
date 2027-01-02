//! Der Launcher aktualisiert sich selbst: Setup-Datei aus dem neuesten Release laden, Unterschrift prüfen, bereitlegen.
//!
//! Gilt nur, was mit Foxys geheimem Schlüssel unterschrieben ist (Gegenstück: `schluessel.pub`, darf jeder sehen).
//! Die Unterschrift nennt auch die Versionsnummer, so lässt sich keine alte Datei als neue ausgeben.
//! Ohne `schluessel.pub` ist das Ganze aus und es bleibt beim Hinweis „Launcher x.y.z ist da“.
use super::speicher::{platte, schreiben};
use super::{Erg, Kern, HAUPT};
use base64::Engine;
use minisign_verify::{PublicKey, Signature};
use std::path::PathBuf;
use std::sync::atomic::AtomicBool;

pub const DATEI: &str = "Glutwerk-Setup.exe";
/// Sicherheitsgrenze, die Datei ist etwa 5 MB groß
const HOECHSTENS: u64 = 300 << 20;

pub fn schluessel() -> String {
    #[cfg(feature = "pruefung")]
    if let Ok(s) = std::env::var("GLUTWERK_SCHLUESSEL") {
        return s;
    }
    include_str!("../../schluessel.pub").trim().into()
}

/// "launcher-v1.2.3" oder "1.2.3" -> (1, 2, 3)
pub fn nummer(v: &str) -> Option<(u32, u32, u32)> {
    let mut t = v.strip_prefix("launcher-v").unwrap_or(v).split('.').map(|x| x.parse().ok());
    let n = (t.next()??, t.next()??, t.next()??);
    t.next().is_none().then_some(n)
}

/// Stimmt die Unterschrift, und gehört sie zu genau dieser Version?
pub fn echt(schluessel: &str, version: &str, daten: &[u8], unterschrift: &str) -> bool {
    let klar = |t: &str| base64::engine::general_purpose::STANDARD.decode(t.trim()).ok().and_then(|b| String::from_utf8(b).ok());
    let (Some(k), Some(u)) = (klar(schluessel), klar(unterschrift)) else { return false };
    let (Ok(k), Ok(u)) = (PublicKey::decode(&k), Signature::decode(&u)) else { return false };
    k.verify(daten, &u, false).is_ok() && u.trusted_comment().split('\t').any(|t| t.strip_prefix("version:") == Some(version))
}

impl Kern {
    fn selbst_ordner(&self) -> PathBuf {
        self.ordner.join("selbst")
    }

    /// Lädt die neueste Version, wenn sie neuer ist als `hier`. Ergebnis: die bereitliegende Version.
    pub fn selbst_laden(&self, hier: &str) -> Erg<Option<String>> {
        let _s = self.selbst_sperre.lock().unwrap();
        if self.schluessel.is_empty() {
            return Ok(None);
        }
        let r = self.release(HAUPT)?;
        let neu = r.tag_name.strip_prefix("launcher-v").unwrap_or_default().to_string();
        match (nummer(&neu), nummer(hier)) {
            (Some(n), Some(h)) if n > h => {}
            _ => return Ok(None),
        }
        if self.selbst_bereit(hier).is_some_and(|(v, _)| v == neu) {
            return Ok(Some(neu));
        }
        let finde = |n: &str| r.assets.iter().find(|d| d.name == n);
        // Ältere Releases haben keine Unterschrift: dann von Hand
        let (Some(exe), Some(sig)) = (finde(DATEI), finde(&format!("{DATEI}.sig"))) else { return Ok(None) };
        let a = self.netz.holen(&sig.browser_download_url, &[], 8192)?;
        if a.status != 200 {
            return Err(format!("Die Unterschrift konnte nicht geladen werden (Fehler {})", a.status));
        }
        let unterschrift = String::from_utf8(a.daten).map_err(|_| "Die Unterschrift ist unlesbar.".to_string())?;
        if exe.size == 0 || exe.size > HOECHSTENS {
            return Err("Das Launcher-Update hat eine unerwartete Größe.".into());
        }
        let o = self.selbst_ordner().join(&neu);
        std::fs::create_dir_all(&o).map_err(|e| platte(&e))?;
        let teil = o.join("teil");
        // Reißt es ab, bleibt das Stück liegen und der nächste Versuch macht dort weiter
        match self.netz.laden_in(&exe.browser_download_url, &teil, exe.size, false, &AtomicBool::new(false), &|_| {})? {
            200 => {}
            s => {
                let _ = std::fs::remove_file(&teil);
                return Err(format!("Das Launcher-Update konnte nicht geladen werden (Fehler {s})"));
            }
        }
        let daten = std::fs::read(&teil).map_err(|e| platte(&e))?;
        if !echt(&self.schluessel, &neu, &daten, &unterschrift) {
            let _ = std::fs::remove_dir_all(&o);
            return Err("Die Unterschrift des Launcher-Updates stimmt nicht. Es wurde verworfen.".into());
        }
        schreiben(&o.join("sig"), unterschrift.as_bytes())?;
        std::fs::rename(&teil, o.join(DATEI)).map_err(|e| platte(&e))?;
        Ok(Some(neu))
    }

    /// Liegt eine neuere, geprüfte Version bereit? Räumt nebenbei alte weg.
    pub fn selbst_bereit(&self, hier: &str) -> Option<(String, PathBuf)> {
        let hier = nummer(hier)?;
        let mut beste: Option<((u32, u32, u32), String, PathBuf)> = None;
        for e in std::fs::read_dir(self.selbst_ordner()).into_iter().flatten().flatten().filter(|e| e.path().is_dir()) {
            let (v, p) = (e.file_name().to_string_lossy().to_string(), e.path());
            let Some(n) = nummer(&v).filter(|n| *n > hier) else {
                let _ = std::fs::remove_dir_all(&p);
                continue;
            };
            let (Ok(daten), Ok(sig)) = (std::fs::read(p.join(DATEI)), std::fs::read_to_string(p.join("sig"))) else { continue };
            // Direkt vor dem Benutzen nochmal prüfen, die Datei könnte inzwischen verändert sein
            if !echt(&self.schluessel, &v, &daten, &sig) {
                let _ = std::fs::remove_dir_all(&p);
            } else if beste.as_ref().is_none_or(|b| n > b.0) {
                beste = Some((n, v, p.join(DATEI)));
            }
        }
        beste.map(|b| (b.1, b.2))
    }

    /// Darf diese Version beim Start von selbst installiert werden? Nur ein Versuch, sonst käme man bei einem Fehler nie mehr hinein.
    pub fn selbst_versuch(&self, version: &str) -> bool {
        let f = self.selbst_ordner().join("versucht");
        if std::fs::read_to_string(&f).is_ok_and(|t| t == version) {
            return false;
        }
        schreiben(&f, version.as_bytes()).is_ok()
    }

    pub fn selbst_an(&self) -> bool {
        !self.schluessel.is_empty() && self.zustand.lock().unwrap().einstellungen.selbst_update
    }
}
