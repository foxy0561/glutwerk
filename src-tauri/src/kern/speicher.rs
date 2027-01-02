//! Was auf der Festplatte liegt: Zustand (zustand.json) und Dateien nach Prüfsumme.
use super::{Erg, Kern};
use serde::{Deserialize, Serialize};
use sha1::{Digest, Sha1};
use std::collections::{BTreeMap, HashSet};
use std::io::Write;
use std::path::{Path, PathBuf};

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
pub struct Datei {
    pub sha: String,
    pub groesse: u64,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Version {
    pub commit: String,
    pub zeit: u64,
    pub dateien: BTreeMap<String, Datei>,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Paket {
    pub aktuell: Version,
    /// ältere Versionen, neueste zuerst (höchstens 2)
    #[serde(default)]
    pub vorher: Vec<Version>,
    /// Der Spieler ist absichtlich auf eine alte Version zurück: nicht von selbst wieder aktualisieren
    #[serde(default)]
    pub angehalten: bool,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Programm {
    pub tag: String,
    /// Startdatei, relativ zum Ordner des Programms
    pub start: String,
    pub installer: bool,
    pub groesse: u64,
    pub zeit: u64,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Einstellungen {
    /// Höchsttempo in MB/s, 0 = ohne Bremse
    pub tempo_mb: u32,
    /// Launcher beim Spielen: "minimieren" oder "offen"
    pub beim_spielen: String,
    pub auto_update: bool,
    pub spiel_vollbild: bool,
    /// Launcher-Updates von selbst laden und beim nächsten Start installieren
    pub selbst_update: bool,
}
impl Default for Einstellungen {
    fn default() -> Self {
        Einstellungen { tempo_mb: 0, beim_spielen: "minimieren".into(), auto_update: true, spiel_vollbild: false, selbst_update: true }
    }
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct Zustand {
    pub pakete: BTreeMap<String, Paket>,
    pub programme: BTreeMap<String, Programm>,
    /// Angefangene Downloads (Kennung -> Dateiliste). Was davon schon da ist, bleibt liegen, bis es fertig oder verworfen ist.
    pub angefangen: BTreeMap<String, BTreeMap<String, Datei>>,
    pub einstellungen: Einstellungen,
}

impl Zustand {
    /// Ist die Datei kaputt (z. B. Stromausfall), wird die Sicherung genommen.
    pub fn laden(ordner: &Path) -> Self {
        for n in ["zustand.json", "zustand.alt.json"] {
            if let Ok(t) = std::fs::read(ordner.join(n)) {
                if let Ok(z) = serde_json::from_slice(&t) {
                    return z;
                }
            }
        }
        Self::default()
    }
    pub fn sichern(&self, ordner: &Path) -> Erg<()> {
        let ziel = ordner.join("zustand.json");
        let neu = ordner.join("zustand.neu.json");
        let t = serde_json::to_vec(self).map_err(|e| e.to_string())?;
        schreiben(&neu, &t)?;
        if ziel.exists() {
            let _ = std::fs::copy(&ziel, ordner.join("zustand.alt.json"));
        }
        std::fs::rename(&neu, &ziel).map_err(|e| platte(&e))
    }
}

pub fn platte(e: &std::io::Error) -> String {
    match e.kind() {
        std::io::ErrorKind::StorageFull => "Die Festplatte ist voll.".into(),
        std::io::ErrorKind::PermissionDenied => "Kein Zugriff auf den Spiele-Ordner. Vielleicht blockiert ihn ein Virenscanner.".into(),
        _ => format!("Fehler auf der Festplatte: {e}"),
    }
}

pub fn schreiben(p: &Path, daten: &[u8]) -> Erg<()> {
    let mut f = std::fs::File::create(p).map_err(|e| platte(&e))?;
    f.write_all(daten).and_then(|_| f.sync_all()).map_err(|e| platte(&e))
}

/// Prüfsumme wie bei Git: sha1("blob <länge>\0" + Inhalt)
pub fn git_sha(daten: &[u8]) -> String {
    let mut h = Sha1::new();
    h.update(format!("blob {}\0", daten.len()).as_bytes());
    h.update(daten);
    hex(&h.finalize())
}
pub fn hex(b: &[u8]) -> String {
    b.iter().map(|x| format!("{x:02x}")).collect()
}

impl Kern {
    pub fn datei_pfad(&self, sha: &str) -> PathBuf {
        self.ordner.join("dateien").join(&sha[..2]).join(sha)
    }
    pub fn datei_da(&self, d: &Datei) -> bool {
        std::fs::metadata(self.datei_pfad(&d.sha)).map(|m| m.len() == d.groesse).unwrap_or(false)
    }
    /// Fertig geladene und geprüfte Datei an ihren Platz legen
    pub fn teil_ablegen(&self, sha: &str) -> Erg<()> {
        let (teil, ziel) = (self.teil_pfad(sha), self.datei_pfad(sha));
        std::fs::create_dir_all(ziel.parent().unwrap()).map_err(|e| platte(&e))?;
        std::fs::OpenOptions::new().write(true).open(&teil).and_then(|f| f.sync_all()).map_err(|e| platte(&e))?;
        std::fs::rename(&teil, &ziel).map_err(|e| platte(&e))
    }
    /// Halb geladene Datei, daran wird später weitergeladen
    pub fn teil_pfad(&self, name: &str) -> PathBuf {
        self.ordner.join("teile").join(name)
    }
    pub fn teil_groesse(&self, d: &Datei) -> u64 {
        std::fs::metadata(self.teil_pfad(&d.sha)).map(|m| m.len().min(d.groesse)).unwrap_or(0)
    }
    /// Prüfsummen aller Dateien, die zu einer installierten Version gehören
    pub fn benutzt(&self) -> HashSet<String> {
        let z = self.zustand.lock().unwrap();
        z.pakete.values().flat_map(|p| std::iter::once(&p.aktuell).chain(p.vorher.iter())).flat_map(|v| v.dateien.values().map(|d| d.sha.clone())).collect()
    }
    /// Löscht Dateien, die keine Version und kein angefangener Download mehr braucht. Gibt die frei gewordenen Bytes zurück.
    pub fn aufraeumen(&self) -> u64 {
        let angefangen: HashSet<String> = self.zustand.lock().unwrap().angefangen.values().flat_map(|v| v.values().map(|d| d.sha.clone())).collect();
        let mut gebraucht = self.benutzt();
        gebraucht.extend(angefangen.iter().cloned());
        let mut frei = 0;
        for f in std::fs::read_dir(self.ordner.join("teile")).into_iter().flatten().flatten() {
            let n = f.file_name().to_string_lossy().to_string();
            // Programme („exe-…“) räumt programme.rs selbst auf
            if !n.starts_with("exe-") && !angefangen.contains(&n) {
                let g = f.metadata().map(|m| m.len()).unwrap_or(0);
                if std::fs::remove_file(f.path()).is_ok() {
                    frei += g;
                }
            }
        }
        for unter in std::fs::read_dir(self.ordner.join("dateien")).into_iter().flatten().flatten() {
            for f in std::fs::read_dir(unter.path()).into_iter().flatten().flatten() {
                if !gebraucht.contains(f.file_name().to_string_lossy().as_ref()) {
                    let g = f.metadata().map(|m| m.len()).unwrap_or(0);
                    if std::fs::remove_file(f.path()).is_ok() {
                        frei += g;
                    }
                }
            }
        }
        frei
    }
    pub fn belegt(&self) -> u64 {
        fn summe(p: &Path) -> u64 {
            std::fs::read_dir(p)
                .into_iter()
                .flatten()
                .flatten()
                .map(|e| match e.metadata() {
                    Ok(m) if m.is_dir() => summe(&e.path()),
                    Ok(m) => m.len(),
                    _ => 0,
                })
                .sum()
        }
        summe(&self.ordner.join("dateien")) + summe(&self.ordner.join("programme")) + summe(&self.ordner.join("netz")) + summe(&self.ordner.join("teile"))
    }
}
