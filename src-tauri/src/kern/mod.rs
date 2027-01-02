//! Der Kern des Launchers, ohne Fenster und ohne Tauri (dadurch einzeln testbar).
//!
//! Idee: Alle Dateien liegen nur einmal unter `dateien/<sha>` (genau die Prüfsumme, die GitHub selbst benutzt).
//! Eine Version eines Spiels ist nur eine Liste „Pfad -> Prüfsumme“. Dadurch
//! - lädt ein Update nur wirklich geänderte Dateien,
//! - ist „alte Version“ sofort da, ohne neuen Download,
//! - findet „Reparieren“ jede kaputte Datei.
pub mod netz;
pub mod pakete;
pub mod programme;
pub mod selbst;
pub mod server;
pub mod speicher;

use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex, RwLock};

pub const BESITZER: &str = "foxy0561";
pub const HAUPT: &str = "glutwerk";
pub const BASIS: &str = "_basis";

pub type Erg<T> = Result<T, String>;

/// Woher geladen wird. Für Tests lassen sich die Adressen umbiegen.
#[derive(Clone, Debug)]
pub struct Adressen {
    pub api: String,
    pub seite: String,
    pub roh: String,
}
impl Default for Adressen {
    fn default() -> Self {
        Adressen {
            api: "https://api.github.com".into(),
            seite: format!("https://{BESITZER}.github.io"),
            roh: "https://raw.githubusercontent.com".into(),
        }
    }
}

pub struct Kern {
    pub ordner: PathBuf,
    pub adressen: Adressen,
    pub netz: netz::Netz,
    pub zustand: Mutex<speicher::Zustand>,
    /// Pfad auf der Seite -> Datei, für den eingebauten Server
    pub karte: RwLock<HashMap<String, speicher::Datei>>,
    pub indexe: Mutex<HashMap<String, pakete::Index>>,
    /// Neueste Programm-Versionen: (abgefragt um, Version, Größe)
    pub releases: Mutex<HashMap<String, (u64, String, u64)>>,
    /// Es läuft immer nur ein Download zur gleichen Zeit
    pub sperre: Mutex<()>,
    pub abbruch: Arc<AtomicBool>,
    /// Öffentlicher Schlüssel für Launcher-Updates, leer = Selbst-Updates aus
    pub schluessel: String,
    pub selbst_sperre: Mutex<()>,
    zaehler: AtomicU64,
}

impl Kern {
    pub fn neu(ordner: PathBuf, adressen: Adressen) -> Erg<Self> {
        for u in ["dateien", "teile", "tmp", "index", "netz", "programme", "selbst"] {
            std::fs::create_dir_all(ordner.join(u)).map_err(|e| format!("Ordner lässt sich nicht anlegen: {e}"))?;
        }
        // Zwischendateien wegräumen (angefangene Downloads liegen in „teile“ und bleiben)
        if let Ok(l) = std::fs::read_dir(ordner.join("tmp")) {
            for e in l.flatten() {
                let _ = std::fs::remove_file(e.path());
            }
        }
        let zustand = speicher::Zustand::laden(&ordner);
        let netz = netz::Netz::neu();
        netz.tempo.store(zustand.einstellungen.tempo_mb as u64 * 1024 * 1024, Ordering::Relaxed);
        let k = Kern {
            ordner,
            adressen,
            netz,
            zustand: Mutex::new(zustand),
            karte: RwLock::default(),
            indexe: Mutex::default(),
            releases: Mutex::default(),
            sperre: Mutex::new(()),
            abbruch: Arc::new(AtomicBool::new(false)),
            schluessel: selbst::schluessel(),
            selbst_sperre: Mutex::new(()),
            zaehler: AtomicU64::new(0),
        };
        k.karte_neu();
        Ok(k)
    }

    pub fn tmp(&self) -> PathBuf {
        let n = self.zaehler.fetch_add(1, Ordering::Relaxed);
        self.ordner.join("tmp").join(format!("{}-{n}", std::process::id()))
    }

    pub fn karte_neu(&self) {
        let z = self.zustand.lock().unwrap();
        let mut m = HashMap::new();
        for p in z.pakete.values() {
            for (pfad, d) in &p.aktuell.dateien {
                m.insert(pfad.clone(), d.clone());
            }
        }
        *self.karte.write().unwrap() = m;
    }
}

pub fn jetzt() -> u64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}
