//! Spiele als Pakete: was gehört dazu, was ist neu, herunterladen, zurück, reparieren.
use super::speicher::{git_sha, Datei, Paket, Version};
use super::{jetzt, netz::ABGEBROCHEN, Erg, Kern, BASIS, BESITZER, HAUPT};
use percent_encoding::{utf8_percent_encode, AsciiSet, CONTROLS};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::sync::atomic::{AtomicBool, AtomicU64, AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::Duration;

const PFAD: &AsciiSet = &CONTROLS.add(b' ').add(b'"').add(b'#').add(b'%').add(b'<').add(b'>').add(b'?').add(b'`').add(b'{').add(b'}').add(b'&').add(b'+');
const DATEI_MAX: u64 = 200 * 1024 * 1024;
/// Ordner im Hauptrepo, die keine Spiele sind
const KEINE_SPIELE: [&str; 6] = ["admin", "datenschutz", "minecraft", "thyrvenna", "shots", "erfolge"];

/// Dateiliste eines Repos auf GitHub
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Index {
    pub repo: String,
    pub commit: String,
    pub etag: String,
    pub geprueft: u64,
    pub dateien: BTreeMap<String, Datei>,
}

#[derive(Clone, Debug, Serialize)]
pub struct Stand {
    pub id: String,
    pub installiert: bool,
    pub update: bool,
    /// so viel müsste geladen werden
    pub laden: u64,
    pub groesse: u64,
    pub commit: String,
    pub zeit: u64,
    pub zurueck: bool,
    pub angehalten: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct Fortschritt {
    pub id: String,
    /// "laden", "pruefen", "fertig", "fehler", "abgebrochen"
    pub phase: String,
    pub fertig: u64,
    pub gesamt: u64,
    pub datei: String,
    pub fehler: String,
}

pub type Melder<'a> = &'a (dyn Fn(Fortschritt) + Sync);

/// "rummelgrab" -> (glutwerk, Ordner), "@Kiko-H-pft" -> (Kiko-H-pft, alles)
pub fn quelle(id: &str) -> Erg<(String, Option<String>)> {
    let gut = |s: &str| !s.is_empty() && s.len() < 80 && !s.starts_with('.') && s.bytes().all(|b| b.is_ascii_alphanumeric() || b"-_.".contains(&b));
    if id == BASIS {
        return Ok((HAUPT.into(), None));
    }
    if let Some(r) = id.strip_prefix('@') {
        if gut(r) && r != HAUPT {
            return Ok((r.into(), None));
        }
    } else if gut(id) && !KEINE_SPIELE.contains(&id) {
        return Ok((HAUPT.into(), Some(id.into())));
    }
    Err("Unbekanntes Spiel".into())
}

fn sauber(p: &str) -> bool {
    !p.is_empty() && !p.contains(['\\', ':', '\0']) && p.split('/').all(|t| !t.is_empty() && !t.starts_with('.'))
}

/// Dateien eines Pakets, mit dem Pfad, unter dem sie auf der Seite liegen
pub fn paket_dateien(ix: &Index, id: &str) -> BTreeMap<String, Datei> {
    let gehoert = |p: &str| -> bool {
        if !sauber(p) || p.ends_with(".md") {
            return false;
        }
        if id == BASIS {
            return match p.split_once('/') {
                None => [".js", ".css", ".svg", ".png", ".json", ".html", ".ico"].iter().any(|e| p.ends_with(e)),
                Some((o, _)) => o == "shots" || o == "erfolge",
            };
        }
        id.starts_with('@') || p.strip_prefix(id).is_some_and(|r| r.starts_with('/'))
    };
    ix.dateien.iter().filter(|(p, _)| gehoert(p)).map(|(p, d)| (format!("{}/{p}", ix.repo), d.clone())).collect()
}

impl Kern {
    /// Fragt GitHub nach dem neuesten Stand. Höchstens alle 2 Minuten, außer `sofort`.
    pub fn index(&self, repo: &str, sofort: bool) -> Erg<Index> {
        let datei = self.ordner.join("index").join(format!("{repo}.json"));
        let alt = {
            let mut m = self.indexe.lock().unwrap();
            if !m.contains_key(repo) {
                if let Some(ix) = std::fs::read(&datei).ok().and_then(|t| serde_json::from_slice::<Index>(&t).ok()) {
                    m.insert(repo.into(), ix);
                }
            }
            m.get(repo).cloned()
        };
        if let Some(a) = &alt {
            if !sofort && jetzt().saturating_sub(a.geprueft) < 120 {
                return Ok(a.clone());
            }
        }
        let api = &self.adressen.api;
        let etag = alt.as_ref().map(|a| a.etag.clone()).unwrap_or_default();
        let mut kopf = vec![("Accept", "application/vnd.github.sha")];
        if !etag.is_empty() {
            kopf.push(("If-None-Match", &etag));
        }
        let r = self.netz.holen(&format!("{api}/repos/{BESITZER}/{repo}/commits/main"), &kopf, 1 << 20)?;
        let neu = match (r.status, alt) {
            (304, Some(mut a)) => {
                a.geprueft = jetzt();
                a
            }
            (200, alt) => {
                let commit = String::from_utf8_lossy(&r.daten).trim().to_string();
                if commit.len() != 40 || !commit.bytes().all(|b| b.is_ascii_hexdigit()) {
                    return Err("GitHub hat unerwartet geantwortet".into());
                }
                match alt {
                    Some(mut a) if a.commit == commit => {
                        a.etag = r.etag.unwrap_or_default();
                        a.geprueft = jetzt();
                        a
                    }
                    _ => Index { repo: repo.into(), dateien: self.baum(repo, &commit)?, commit, etag: r.etag.unwrap_or_default(), geprueft: jetzt() },
                }
            }
            (403 | 429, Some(mut a)) => {
                // Zu viele Anfragen: mit dem letzten Stand weiterarbeiten
                a.geprueft = jetzt();
                a
            }
            (403 | 429, None) => return Err("GitHub nimmt gerade keine Anfragen mehr an. Bitte in einer Stunde nochmal versuchen.".into()),
            (s, _) => return Err(format!("GitHub antwortet nicht richtig (Fehler {s})")),
        };
        if let Ok(t) = serde_json::to_vec(&neu) {
            let _ = super::speicher::schreiben(&datei, &t);
        }
        self.indexe.lock().unwrap().insert(repo.into(), neu.clone());
        Ok(neu)
    }

    fn baum(&self, repo: &str, commit: &str) -> Erg<BTreeMap<String, Datei>> {
        #[derive(Deserialize)]
        struct Eintrag {
            path: String,
            #[serde(rename = "type")]
            art: String,
            #[serde(default)]
            mode: String,
            sha: String,
            #[serde(default)]
            size: u64,
        }
        #[derive(Deserialize)]
        struct Baum {
            tree: Vec<Eintrag>,
            #[serde(default)]
            truncated: bool,
        }
        let r = self.netz.holen(&format!("{}/repos/{BESITZER}/{repo}/git/trees/{commit}?recursive=1", self.adressen.api), &[("Accept", "application/vnd.github+json")], 64 << 20)?;
        if r.status != 200 {
            return Err(format!("Die Dateiliste konnte nicht geladen werden (Fehler {})", r.status));
        }
        let b: Baum = serde_json::from_slice(&r.daten).map_err(|_| "Die Dateiliste ist unlesbar".to_string())?;
        if b.truncated {
            return Err("Die Dateiliste ist zu lang".into());
        }
        Ok(b.tree
            .into_iter()
            .filter(|e| e.art == "blob" && e.mode != "120000" && e.sha.len() == 40 && e.sha.bytes().all(|b| b.is_ascii_hexdigit()) && e.size <= DATEI_MAX)
            .map(|e| (e.path, Datei { sha: e.sha, groesse: e.size }))
            .collect())
    }

    fn fehlend(&self, v: &BTreeMap<String, Datei>) -> Vec<(String, Datei)> {
        let mut gesehen = std::collections::HashSet::new();
        v.iter().filter(|(_, d)| gesehen.insert(&d.sha) && !self.datei_da(d)).map(|(p, d)| (p.clone(), d.clone())).collect()
    }

    /// Stand eines Spiels, `ix` = letzte bekannte Dateiliste (kann fehlen, wenn offline)
    pub fn stand(&self, id: &str, ix: Option<&Index>) -> Stand {
        let paket = self.zustand.lock().unwrap().pakete.get(id).cloned();
        let neu = ix.map(|i| paket_dateien(i, id)).unwrap_or_default();
        let hat = paket.as_ref().map(|p| &p.aktuell);
        let update = hat.is_some_and(|h| !neu.is_empty() && h.dateien != neu);
        let zeige = if neu.is_empty() { hat.map(|h| h.dateien.clone()).unwrap_or_default() } else { neu.clone() };
        Stand {
            id: id.into(),
            installiert: hat.is_some(),
            update,
            laden: if hat.is_none() || update { self.fehlend(&neu).iter().map(|x| x.1.groesse).sum() } else { 0 },
            groesse: zeige.values().map(|d| d.groesse).sum(),
            commit: hat.map(|h| h.commit.clone()).unwrap_or_default(),
            zeit: hat.map(|h| h.zeit).unwrap_or(0),
            zurueck: paket.as_ref().is_some_and(|p| !p.vorher.is_empty()),
            angehalten: paket.as_ref().is_some_and(|p| p.angehalten),
        }
    }

    /// Neu installieren oder aktualisieren
    pub fn installieren(&self, id: &str, melden: Melder) -> Erg<()> {
        let (repo, _) = quelle(id)?;
        let _s = self.sperre.lock().unwrap();
        self.abbruch.store(false, Ordering::Relaxed);
        self.melde(melden, id, "laden", 0, 0, "");
        let ix = self.index(&repo, false)?;
        let dateien = paket_dateien(&ix, id);
        let start = format!("{repo}/{}index.html", if id == BASIS || id.starts_with('@') { String::new() } else { format!("{id}/") });
        if !dateien.contains_key(&start) {
            return Err("Dieses Spiel gibt es auf Glutwerk gerade nicht.".into());
        }
        self.holen(id, &repo, &ix.commit, &dateien, melden)?;
        {
            let mut z = self.zustand.lock().unwrap();
            let p = z.pakete.entry(id.into()).or_insert_with(Paket::default);
            if !p.aktuell.dateien.is_empty() && p.aktuell.dateien != dateien {
                let alt = std::mem::take(&mut p.aktuell);
                p.vorher.insert(0, alt);
                p.vorher.truncate(if id == BASIS { 0 } else { 2 });
            }
            p.aktuell = Version { commit: ix.commit.clone(), zeit: jetzt(), dateien };
            p.angehalten = false;
            z.sichern(&self.ordner)?;
        }
        self.karte_neu();
        self.aufraeumen();
        self.extern_vorladen(id);
        self.melde(melden, id, "fertig", 1, 1, "");
        Ok(())
    }

    fn melde(&self, m: Melder, id: &str, phase: &str, fertig: u64, gesamt: u64, datei: &str) {
        m(Fortschritt { id: id.into(), phase: phase.into(), fertig, gesamt, datei: datei.into(), fehler: String::new() });
    }

    /// Lädt alle fehlenden Dateien, 6 gleichzeitig. Jede wird mit ihrer Prüfsumme verglichen.
    fn holen(&self, id: &str, repo: &str, commit: &str, dateien: &BTreeMap<String, Datei>, melden: Melder) -> Erg<()> {
        let liste = self.fehlend(dateien);
        let gesamt: u64 = liste.iter().map(|x| x.1.groesse).sum();
        let (naechste, fertig, zuletzt) = (AtomicUsize::new(0), AtomicU64::new(0), AtomicU64::new(0));
        let fehler: Mutex<Option<String>> = Mutex::new(None);
        let stopp = AtomicBool::new(false);
        self.melde(melden, id, "laden", 0, gesamt, "");
        std::thread::scope(|s| {
            for _ in 0..liste.len().min(6) {
                s.spawn(|| loop {
                    if stopp.load(Ordering::Relaxed) {
                        return;
                    }
                    let Some((pfad, d)) = liste.get(naechste.fetch_add(1, Ordering::Relaxed)) else { return };
                    let r = self.eine_datei(repo, commit, pfad, d, &|n| {
                        let f = fertig.fetch_add(n, Ordering::Relaxed) + n;
                        // höchstens alle 128 KB melden
                        if f / (128 << 10) != zuletzt.swap(f / (128 << 10), Ordering::Relaxed) {
                            self.melde(melden, id, "laden", f.min(gesamt), gesamt, pfad);
                        }
                    }, &|n| {
                        fertig.fetch_sub(n, Ordering::Relaxed);
                    });
                    if let Err(e) = r {
                        stopp.store(true, Ordering::Relaxed);
                        fehler.lock().unwrap().get_or_insert(e);
                        return;
                    }
                });
            }
        });
        match fehler.into_inner().unwrap() {
            Some(e) => Err(e),
            None => Ok(()),
        }
    }

    fn eine_datei(&self, repo: &str, commit: &str, pfad: &str, d: &Datei, plus: &dyn Fn(u64), minus: &dyn Fn(u64)) -> Erg<()> {
        let im_repo = &pfad[repo.len() + 1..];
        let e = |p: &str| utf8_percent_encode(p, PFAD).to_string();
        // Zuerst die Webseite (schnell, ohne Limit), dann GitHub direkt mit genau diesem Stand
        let seite = format!("{}/{}?v={}", self.adressen.seite, e(pfad), &d.sha[..10]);
        let roh = format!("{}/{BESITZER}/{repo}/{commit}/{}", self.adressen.roh, e(im_repo));
        let mut grund = String::new();
        for (n, url) in [&seite, &roh, &roh, &seite].into_iter().enumerate() {
            if n > 1 {
                std::thread::sleep(Duration::from_millis(400 * n as u64));
            }
            let geladen = AtomicU64::new(0);
            let r = self.netz.laden(url, &[], d.groesse, &self.abbruch, &|x| {
                geladen.fetch_add(x, Ordering::Relaxed);
                plus(x);
            });
            match r {
                Ok(a) if a.status == 200 && git_sha(&a.daten) == d.sha => return self.datei_ablegen(&d.sha, &a.daten),
                Ok(a) => grund = if a.status == 200 { "Prüfsumme stimmt nicht".into() } else { format!("Fehler {}", a.status) },
                Err(x) if x == ABGEBROCHEN => return Err(x),
                Err(x) => grund = x,
            }
            minus(geladen.load(Ordering::Relaxed));
        }
        Err(format!("{im_repo} konnte nicht geladen werden: {grund}"))
    }

    pub fn zurueck(&self, id: &str) -> Erg<()> {
        quelle(id)?;
        let _s = self.sperre.lock().unwrap();
        {
            let mut z = self.zustand.lock().unwrap();
            let p = z.pakete.get_mut(id).ok_or("Das Spiel ist nicht installiert.")?;
            if p.vorher.is_empty() {
                return Err("Es gibt keine ältere Version.".into());
            }
            p.aktuell = p.vorher.remove(0);
            p.angehalten = true;
            z.sichern(&self.ordner)?;
        }
        self.karte_neu();
        self.aufraeumen();
        Ok(())
    }

    /// Prüft jede Datei und lädt kaputte neu. Gibt die Zahl der reparierten Dateien zurück.
    pub fn reparieren(&self, id: &str, melden: Melder) -> Erg<usize> {
        let (repo, _) = quelle(id)?;
        let _s = self.sperre.lock().unwrap();
        self.abbruch.store(false, Ordering::Relaxed);
        let v = self.zustand.lock().unwrap().pakete.get(id).map(|p| p.aktuell.clone()).ok_or("Das Spiel ist nicht installiert.")?;
        let gesamt = v.dateien.len() as u64;
        let mut kaputt = 0;
        for (n, (pfad, d)) in v.dateien.iter().enumerate() {
            self.melde(melden, id, "pruefen", n as u64, gesamt, pfad);
            let p = self.datei_pfad(&d.sha);
            if std::fs::read(&p).map(|t| git_sha(&t) != d.sha).unwrap_or(true) {
                kaputt += 1;
                let _ = std::fs::remove_file(&p);
            }
        }
        if kaputt > 0 {
            self.holen(id, &repo, &v.commit, &v.dateien, melden)?;
        }
        self.melde(melden, id, "fertig", 1, 1, "");
        Ok(kaputt)
    }

    /// Entfernt nur die Dateien des Spiels. Spielstände liegen woanders und bleiben.
    pub fn entfernen(&self, id: &str) -> Erg<()> {
        quelle(id)?;
        if id == BASIS {
            return Err("Das gehört zum Launcher.".into());
        }
        let _s = self.sperre.lock().unwrap();
        {
            let mut z = self.zustand.lock().unwrap();
            z.pakete.remove(id);
            z.sichern(&self.ordner)?;
        }
        self.karte_neu();
        self.aufraeumen();
        Ok(())
    }
}
