//! Echte Windows-Programme aus GitHub-Releases (z. B. spätere Unity-Spiele oder der Foxy Launcher).
//! Kennung: "exe:<Repo>". Es gehen nur Repos von foxy0561.
use super::pakete::{Fortschritt, Melder};
use super::speicher::{hex, platte, Programm};
use super::{jetzt, Erg, Kern, BESITZER};
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};

const MAX: u64 = 8 << 30;

#[derive(Deserialize)]
struct Datei {
    name: String,
    browser_download_url: String,
    #[serde(default)]
    size: u64,
    #[serde(default)]
    digest: Option<String>,
}
#[derive(Deserialize)]
struct Release {
    tag_name: String,
    #[serde(default)]
    assets: Vec<Datei>,
}

pub fn repo_von(id: &str) -> Erg<&str> {
    id.strip_prefix("exe:").filter(|r| !r.is_empty() && !r.starts_with('.') && r.len() < 80 && r.bytes().all(|b| b.is_ascii_alphanumeric() || b"-_.".contains(&b))).ok_or_else(|| "Unbekanntes Programm".into())
}

fn tag_ordner(t: &str) -> String {
    let s: String = t.chars().map(|c| if c.is_ascii_alphanumeric() || "-_.".contains(c) { c } else { '_' }).take(60).collect();
    let s = s.trim_matches('.').to_string();
    if s.is_empty() { "version".into() } else { s }
}

/// Am liebsten ein ZIP (fertig entpackbar), sonst ein Installer
fn auswahl(l: &[Datei]) -> Option<&Datei> {
    let endet = |e: &str| l.iter().filter(move |d| d.name.to_ascii_lowercase().ends_with(e)).max_by_key(|d| {
        let n = d.name.to_ascii_lowercase();
        (n.contains("win") as u8 * 2 + n.contains("64") as u8, d.size)
    });
    endet(".zip").filter(|d| !d.name.to_ascii_lowercase().contains("source")).or_else(|| endet(".exe")).or_else(|| endet(".msi"))
}

/// Die Startdatei in einem entpackten Spiel: möglichst weit oben, keine Hilfsprogramme
pub fn start_suchen(ordner: &Path) -> Option<String> {
    fn lauf(wurzel: &Path, o: &Path, tiefe: usize, ziel: &mut Vec<(usize, u64, String)>) {
        for e in std::fs::read_dir(o).into_iter().flatten().flatten() {
            let p = e.path();
            if p.is_dir() {
                if tiefe < 3 {
                    lauf(wurzel, &p, tiefe + 1, ziel);
                }
            } else {
                let n = e.file_name().to_string_lossy().to_ascii_lowercase();
                if n.ends_with(".exe") && !["unitycrashhandler", "unins", "vcredist", "dxsetup", "crashpad"].iter().any(|x| n.contains(x)) {
                    ziel.push((tiefe, u64::MAX - e.metadata().map(|m| m.len()).unwrap_or(0), p.strip_prefix(wurzel).unwrap().to_string_lossy().replace('\\', "/")));
                }
            }
        }
    }
    let mut l = vec![];
    lauf(ordner, ordner, 0, &mut l);
    l.sort();
    l.into_iter().next().map(|x| x.2)
}

impl Kern {
    fn release(&self, repo: &str) -> Erg<Release> {
        let r = self.netz.holen(&format!("{}/repos/{BESITZER}/{repo}/releases/latest", self.adressen.api), &[("Accept", "application/vnd.github+json")], 8 << 20)?;
        match r.status {
            200 => serde_json::from_slice(&r.daten).map_err(|_| "GitHub hat unerwartet geantwortet".into()),
            404 => Err("Davon gibt es noch keine Version zum Herunterladen.".into()),
            s => Err(format!("GitHub antwortet nicht richtig (Fehler {s})")),
        }
    }

    /// (neueste Version, Größe). GitHub erlaubt nur 60 Fragen pro Stunde, deshalb 15 Minuten merken.
    pub fn programm_neu(&self, id: &str, sofort: bool) -> Erg<(String, u64)> {
        let repo = repo_von(id)?;
        if let Some((t, tag, g)) = self.releases.lock().unwrap().get(id) {
            if jetzt().saturating_sub(*t) < if sofort { 60 } else { 900 } {
                return Ok((tag.clone(), *g));
            }
        }
        let r = self.release(repo)?;
        let g = auswahl(&r.assets).map(|d| d.size).ok_or("In der neuesten Version ist keine Windows-Datei.")?;
        self.releases.lock().unwrap().insert(id.into(), (jetzt(), r.tag_name.clone(), g));
        Ok((r.tag_name, g))
    }

    pub fn programm_ordner(&self, id: &str, tag: &str) -> Erg<PathBuf> {
        Ok(self.ordner.join("programme").join(repo_von(id)?).join(tag_ordner(tag)))
    }

    pub fn programm_installieren(&self, id: &str, melden: Melder) -> Erg<()> {
        let repo = repo_von(id)?;
        let _s = self.sperre.lock().unwrap();
        self.abbruch.store(false, Ordering::Relaxed);
        let r = self.release(repo)?;
        let d = auswahl(&r.assets).ok_or("In der neuesten Version ist keine Windows-Datei.")?;
        let m = |phase: &str, f: u64| melden(Fortschritt { id: id.into(), phase: phase.into(), fertig: f, gesamt: d.size, datei: d.name.clone(), fehler: String::new() });
        m("laden", 0);
        let tmp = self.tmp();
        let geladen = (|| -> Erg<()> {
            let mut f = std::fs::File::create(&tmp).map_err(|e| platte(&e))?;
            let (mut h, fertig) = (Sha256::new(), AtomicU64::new(0));
            let a = self.netz.strom(&d.browser_download_url, &[], if d.size > 0 { d.size } else { MAX }, &self.abbruch, &|n| {
                let v = fertig.fetch_add(n, Ordering::Relaxed);
                if v >> 18 != (v + n) >> 18 {
                    m("laden", v + n);
                }
            }, &mut |b| {
                h.update(b);
                f.write_all(b).map_err(|e| platte(&e))
            })?;
            if a.status != 200 {
                return Err(format!("Download fehlgeschlagen (Fehler {})", a.status));
            }
            if d.size > 0 && fertig.load(Ordering::Relaxed) != d.size {
                return Err("Der Download ist unvollständig. Bitte nochmal versuchen.".into());
            }
            if let Some(soll) = d.digest.as_deref().and_then(|x| x.strip_prefix("sha256:")) {
                if hex(&h.finalize()) != soll.to_ascii_lowercase() {
                    return Err("Die Prüfsumme stimmt nicht, die Datei wurde verworfen.".into());
                }
            }
            f.sync_all().map_err(|e| platte(&e))
        })();
        let ergebnis = geladen.and_then(|_| {
            m("pruefen", d.size);
            let ziel = self.programm_ordner(id, &r.tag_name)?;
            let neu = ziel.with_file_name(format!("{}.neu", tag_ordner(&r.tag_name)));
            let _ = std::fs::remove_dir_all(&neu);
            std::fs::create_dir_all(&neu).map_err(|e| platte(&e))?;
            let zip = d.name.to_ascii_lowercase().ends_with(".zip");
            let start = if zip {
                entpacken(&tmp, &neu)?;
                start_suchen(&neu).ok_or("Im Paket ist kein Programm zum Starten.")?
            } else {
                let n = Path::new(&d.name).file_name().and_then(|n| n.to_str()).ok_or("Ungültiger Dateiname")?.to_string();
                std::fs::copy(&tmp, neu.join(&n)).map_err(|e| platte(&e))?;
                n
            };
            let _ = std::fs::remove_dir_all(&ziel);
            std::fs::rename(&neu, &ziel).map_err(|_| "Das Programm läuft noch. Bitte zuerst schließen.".to_string())?;
            let mut z = self.zustand.lock().unwrap();
            let alt = z.programme.insert(id.into(), Programm { tag: r.tag_name.clone(), start, installer: !zip, groesse: d.size, zeit: jetzt() });
            z.sichern(&self.ordner)?;
            drop(z);
            if let Some(a) = alt.filter(|a| tag_ordner(&a.tag) != tag_ordner(&r.tag_name)) {
                let _ = std::fs::remove_dir_all(self.programm_ordner(id, &a.tag)?);
            }
            Ok(())
        });
        let _ = std::fs::remove_file(&tmp);
        ergebnis?;
        m("fertig", d.size);
        Ok(())
    }

    pub fn programm_start(&self, id: &str) -> Erg<PathBuf> {
        let p = self.zustand.lock().unwrap().programme.get(id).cloned().ok_or("Das ist nicht installiert.")?;
        let o = self.programm_ordner(id, &p.tag)?;
        let f = o.join(&p.start);
        if !f.is_file() || p.start.split('/').any(|t| t == "..") {
            return Err("Das Programm fehlt. Bitte neu installieren.".into());
        }
        Ok(f)
    }

    pub fn programm_entfernen(&self, id: &str) -> Erg<()> {
        let repo = repo_von(id)?;
        let _s = self.sperre.lock().unwrap();
        let o = self.ordner.join("programme").join(repo);
        if o.exists() {
            std::fs::remove_dir_all(&o).map_err(|_| "Das Programm läuft noch. Bitte zuerst schließen.".to_string())?;
        }
        let mut z = self.zustand.lock().unwrap();
        z.programme.remove(id);
        z.sichern(&self.ordner)
    }
}

/// Entpackt sicher: Pfade, die aus dem Ordner hinausführen, werden abgelehnt.
pub fn entpacken(zip: &Path, ziel: &Path) -> Erg<()> {
    let kaputt = |_| "Das Paket ist beschädigt.".to_string();
    let mut a = zip::ZipArchive::new(std::fs::File::open(zip).map_err(|e| platte(&e))?).map_err(kaputt)?;
    let mut summe = 0u64;
    for i in 0..a.len() {
        let mut e = a.by_index(i).map_err(kaputt)?;
        let name = e.enclosed_name().ok_or("Das Paket enthält unerlaubte Pfade.")?;
        if e.is_symlink() {
            return Err("Das Paket enthält Verknüpfungen, das ist nicht erlaubt.".into());
        }
        let p = ziel.join(name);
        if e.is_dir() {
            std::fs::create_dir_all(&p).map_err(|e| platte(&e))?;
            continue;
        }
        summe += e.size();
        if summe > 4 * MAX {
            return Err("Das Paket ist zu groß.".into());
        }
        std::fs::create_dir_all(p.parent().unwrap()).map_err(|e| platte(&e))?;
        let mut f = std::fs::File::create(&p).map_err(|e| platte(&e))?;
        std::io::copy(&mut e, &mut f).map_err(|e| platte(&e))?;
    }
    Ok(())
}
