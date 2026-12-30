//! Prüft den Kern gegen ein nachgebautes GitHub.
use glutwerk_launcher_lib::kern::{pakete::Fortschritt, server, speicher::git_sha, Adressen, Kern, BASIS};
use std::collections::BTreeMap;
use std::io::{BufRead, BufReader, Write};
use std::net::TcpListener;
use std::sync::{atomic::Ordering, Arc, Mutex};

#[derive(Default)]
struct Welt {
    /// commit -> Pfad -> Inhalt
    staende: BTreeMap<String, BTreeMap<String, Vec<u8>>>,
    commit: String,
    kaputt_auf_seite: bool,
    api_aus: bool,
    langsam: bool,
    anfragen: Vec<String>,
    release: Option<(String, String, Vec<u8>)>,
    falscher_digest: bool,
}
type W = Arc<Mutex<Welt>>;

fn server_an() -> (String, W) {
    let w: W = Default::default();
    let l = TcpListener::bind("127.0.0.1:0").unwrap();
    let adresse = format!("http://{}", l.local_addr().unwrap());
    let (w2, a2) = (w.clone(), adresse.clone());
    std::thread::spawn(move || {
        for s in l.incoming().flatten() {
            let (w, a) = (w2.clone(), a2.clone());
            std::thread::spawn(move || {
                let mut r = BufReader::new(s.try_clone().unwrap());
                let mut s = s;
                loop {
                    let mut zeile = String::new();
                    if r.read_line(&mut zeile).unwrap_or(0) == 0 {
                        return;
                    }
                    let mut etag = String::new();
                    loop {
                        let mut h = String::new();
                        r.read_line(&mut h).unwrap();
                        if let Some(e) = h.to_ascii_lowercase().strip_prefix("if-none-match:") {
                            etag = e.trim().into();
                        }
                        if h.trim().is_empty() {
                            break;
                        }
                    }
                    let voll = zeile.split(' ').nth(1).unwrap().to_string();
                    let pfad = voll.split('?').next().unwrap().replace("%20", " ");
                    let (status, body, e, langsam) = {
                        let mut w = w.lock().unwrap();
                        w.anfragen.push(pfad.clone());
                        let (st, b, e) = antwort(&w, &pfad, &etag, &a);
                        (st, b, e, w.langsam && pfad.starts_with("/seite"))
                    };
                    let _ = write!(s, "HTTP/1.1 {status} X\r\nContent-Length: {}\r\nETag: {e}\r\n\r\n", body.len());
                    if langsam {
                        for c in body.chunks(1000) {
                            if s.write_all(c).is_err() {
                                return;
                            }
                            std::thread::sleep(std::time::Duration::from_millis(20));
                        }
                    } else {
                        let _ = s.write_all(&body);
                    }
                }
            });
        }
    });
    (adresse, w)
}

fn antwort(w: &Welt, p: &str, etag: &str, a: &str) -> (u16, Vec<u8>, String) {
    let nix = (404, vec![], String::new());
    if let Some(r) = p.strip_prefix("/api/repos/foxy0561/glutwerk/") {
        if w.api_aus {
            return (403, vec![], String::new());
        }
        if r == "commits/main" {
            let e = format!("\"{}\"", w.commit);
            return if etag == e { (304, vec![], e) } else { (200, w.commit.clone().into_bytes(), e) };
        }
        if let Some(c) = r.strip_prefix("git/trees/") {
            let t: Vec<_> = w.staende[c].iter().map(|(p, d)| serde_json::json!({"path": p, "type": "blob", "mode": "100644", "sha": git_sha(d), "size": d.len()})).collect();
            return (200, serde_json::json!({"tree": t, "truncated": false}).to_string().into_bytes(), String::new());
        }
    }
    if p == "/api/repos/foxy0561/Spiel/releases/latest" {
        let Some((tag, name, d)) = &w.release else { return nix };
        use sha2::Digest;
        let mut dg = sha2::Sha256::digest(d).iter().map(|b| format!("{b:02x}")).collect::<String>();
        if w.falscher_digest {
            dg = "0".repeat(64);
        }
        return (200, serde_json::json!({"tag_name": tag, "assets": [{"name": name, "size": d.len(), "digest": format!("sha256:{dg}"), "browser_download_url": format!("{a}/dl")}]}).to_string().into_bytes(), String::new());
    }
    if p == "/dl" {
        return (200, w.release.as_ref().unwrap().2.clone(), String::new());
    }
    if let Some(r) = p.strip_prefix("/seite/glutwerk/") {
        return match w.staende[&w.commit].get(r) {
            Some(d) if !w.kaputt_auf_seite => (200, d.clone(), String::new()),
            Some(d) => (200, vec![b'x'; d.len()], String::new()),
            None => nix,
        };
    }
    if let Some((c, r)) = p.strip_prefix("/roh/foxy0561/glutwerk/").and_then(|r| r.split_once('/')) {
        return w.staende.get(c).and_then(|s| s.get(r)).map(|d| (200, d.clone(), String::new())).unwrap_or(nix);
    }
    nix
}

fn c(n: u8) -> String {
    format!("{n:040x}")
}
fn welt(w: &W, n: u8, dateien: &[(&str, &[u8])]) {
    let mut w = w.lock().unwrap();
    w.staende.insert(c(n), dateien.iter().map(|(p, d)| (p.to_string(), d.to_vec())).collect());
    w.commit = c(n);
}
fn kern(a: &str) -> (tempfile::TempDir, Kern) {
    let o = tempfile::tempdir().unwrap();
    let k = Kern::neu(o.path().into(), Adressen { api: format!("{a}/api"), seite: format!("{a}/seite"), roh: format!("{a}/roh") }).unwrap();
    (o, k)
}
const V1: &[(&str, &[u8])] = &[
    ("index.html", b"start"),
    ("erfolge.js", b"var e=1"),
    ("CLAUDE.md", b"geheim"),
    (".github/x.yml", b"y"),
    ("admin/index.html", b"admin"),
    ("ameisen/index.html", b"<script src=\"https://cdnjs.cloudflare.com/a.js\"></script><script src=\"https://foxy0561.github.io/glutwerk/erfolge.js\"></script><a href=\"https://foxy0561.github.io/glutwerk/?x\">"),
    ("ameisen/bild mit leer.png", b"PNG123456789"),
    ("ameisenbau/index.html", b"anderes spiel"),
];
fn still(_: Fortschritt) {}

#[test]
fn installieren_update_zurueck_reparieren() {
    let (a, w) = server_an();
    welt(&w, 1, V1);
    let (_o, k) = kern(&a);
    k.installieren(BASIS, &still).unwrap();
    k.installieren("ameisen", &still).unwrap();

    // Server liefert, und nur, was dazugehört
    let r = k.antworte("glutwerk/ameisen/", None, None);
    let t = String::from_utf8(r.daten).unwrap();
    assert_eq!((r.status, r.mime.as_str()), (200, "text/html; charset=utf-8"));
    assert!(t.contains("src=\"/_cdn/cdnjs.cloudflare.com/a.js\"") && t.contains("src=\"/glutwerk/erfolge.js\""));
    assert!(t.contains("href=\"https://foxy0561.github.io/glutwerk/?x\""), "Einladungslinks bleiben");
    assert_eq!(k.antworte("glutwerk/ameisen/bild%20mit%20leer.png", None, Some("bytes=0-2")).daten, b"PNG");
    assert_eq!(k.antworte("glutwerk/ameisen/bild%20mit%20leer.png", None, Some("bytes=-3")).bereich.unwrap(), "bytes 9-11/12");
    for p in ["glutwerk/CLAUDE.md", "glutwerk/admin/index.html", "glutwerk/ameisenbau/index.html", "../zustand.json", "glutwerk/..%2f..%2fzustand.json", "_cdn/boese.example/x"] {
        assert_ne!(k.antworte(p, None, None).status, 200, "{p}");
    }

    // Update: nur die geänderte Datei wird geladen
    let mut v2 = V1.to_vec();
    v2[5].1 = b"neu";
    welt(&w, 2, &v2);
    w.lock().unwrap().anfragen.clear();
    let ix = k.index("glutwerk", true).unwrap();
    let s = k.stand("ameisen", Some(&ix));
    assert!(s.update && s.laden == 3);
    assert!(!k.stand(BASIS, Some(&ix)).update);
    k.installieren("ameisen", &still).unwrap();
    assert_eq!(w.lock().unwrap().anfragen.iter().filter(|p| p.starts_with("/seite") || p.starts_with("/roh")).count(), 1);
    assert_eq!(k.antworte("glutwerk/ameisen/index.html", None, None).daten, b"neu");

    // Zurück ohne Download, danach gilt es als angehalten
    w.lock().unwrap().anfragen.clear();
    k.zurueck("ameisen").unwrap();
    assert!(k.antworte("glutwerk/ameisen/index.html", None, None).daten.starts_with(b"<script"));
    assert!(w.lock().unwrap().anfragen.is_empty());
    let s = k.stand("ameisen", Some(&ix));
    assert!(s.angehalten && s.update && !s.zurueck);

    // Reparieren: eine Datei verändern (gleiche Länge), eine löschen
    let p1 = k.datei_pfad(&git_sha(V1[6].1));
    std::fs::write(&p1, b"PNG12345678X").unwrap();
    std::fs::remove_file(k.datei_pfad(&git_sha(V1[5].1))).unwrap();
    assert_eq!(k.reparieren("ameisen", &still).unwrap(), 2);
    assert_eq!(std::fs::read(&p1).unwrap(), V1[6].1);
    assert_eq!(k.reparieren("ameisen", &still).unwrap(), 0);

    // Neustart: alles noch da
    let k2 = Kern::neu(k.ordner.clone(), k.adressen.clone()).unwrap();
    assert_eq!(k2.antworte("glutwerk/ameisen/", None, None).status, 200);

    // Entfernen räumt die Dateien weg, die Basis bleibt
    k.entfernen("ameisen").unwrap();
    assert!(!p1.exists());
    assert_eq!(k.antworte("glutwerk/erfolge.js", None, None).status, 200);
    assert!(k.entfernen(BASIS).is_err());
}

#[test]
fn alte_kopie_auf_der_seite_wird_erkannt() {
    let (a, w) = server_an();
    welt(&w, 1, V1);
    w.lock().unwrap().kaputt_auf_seite = true;
    let (_o, k) = kern(&a);
    k.installieren("ameisen", &still).unwrap();
    assert_eq!(k.antworte("glutwerk/ameisen/bild mit leer.png", None, None).daten, V1[6].1);
}

#[test]
fn offline_und_limit() {
    let (a, w) = server_an();
    welt(&w, 1, V1);
    let (_o, k) = kern(&a);
    k.installieren("ameisen", &still).unwrap();
    w.lock().unwrap().api_aus = true;
    assert!(k.index("glutwerk", true).is_ok(), "letzter Stand wird weiter benutzt");
    let k2 = Kern::neu(tempfile::tempdir().unwrap().keep(), Adressen { api: "http://127.0.0.1:9".into(), ..k.adressen.clone() }).unwrap();
    assert!(k2.installieren("ameisen", &still).is_err());
    assert!(!k2.stand("ameisen", None).installiert);
}

#[test]
fn abbrechen_und_bremse() {
    let (a, w) = server_an();
    let gross = vec![7u8; 400_000];
    let mut v = V1.to_vec();
    v.push(("ameisen/gross.bin", &gross));
    welt(&w, 1, &v);
    w.lock().unwrap().langsam = true;
    let (_o, k) = kern(&a);
    let r = std::thread::scope(|s| {
        s.spawn(|| {
            std::thread::sleep(std::time::Duration::from_millis(400));
            k.abbruch.store(true, Ordering::Relaxed);
        });
        k.installieren("ameisen", &still)
    });
    assert_eq!(r.unwrap_err(), "abgebrochen");
    assert!(!k.stand("ameisen", None).installiert);
    w.lock().unwrap().langsam = false;
    k.netz.tempo.store(200_000, Ordering::Relaxed);
    let t = std::time::Instant::now();
    k.installieren("ameisen", &still).unwrap();
    assert!(t.elapsed().as_millis() > 1200, "gebremst: {:?}", t.elapsed());
}

#[test]
fn unerlaubte_kennungen() {
    let (a, w) = server_an();
    welt(&w, 1, V1);
    let (_o, k) = kern(&a);
    for id in ["", "..", "../x", "a/b", "admin", "@../x", "@glutwerk", "exe:..", ".github", "gibtsnicht"] {
        assert!(k.installieren(id, &still).is_err(), "{id}");
    }
}

fn zip(l: &[(&str, &[u8])]) -> Vec<u8> {
    let mut z = zip::ZipWriter::new(std::io::Cursor::new(vec![]));
    for (n, d) in l {
        z.start_file(*n, zip::write::SimpleFileOptions::default()).unwrap();
        z.write_all(d).unwrap();
    }
    z.finish().unwrap().into_inner()
}

#[test]
fn programme() {
    let (a, w) = server_an();
    let (_o, k) = kern(&a);
    let id = "exe:Spiel";
    assert!(k.programm_installieren(id, &still).is_err());
    let paket = zip(&[("Spiel/UnityCrashHandler64.exe", b"cccccccccccc"), ("Spiel/Horror.exe", b"MZ"), ("Spiel/Daten/level0", b"d")]);
    w.lock().unwrap().release = Some(("v1.0".into(), "Horror-win64.zip".into(), paket.clone()));
    assert_eq!(k.programm_neu(id, true).unwrap().0, "v1.0");
    k.programm_installieren(id, &still).unwrap();
    let p = k.programm_start(id).unwrap();
    assert!(p.ends_with("Spiel/Horror.exe"));
    // neue Version ersetzt die alte
    w.lock().unwrap().release = Some(("v1.1".into(), "Horror-win64.zip".into(), paket.clone()));
    k.programm_installieren(id, &still).unwrap();
    assert!(!p.exists() && k.programm_start(id).unwrap().exists());
    // falsche Prüfsumme und Ausbruchsversuch werden abgelehnt, die alte Version bleibt
    w.lock().unwrap().falscher_digest = true;
    assert!(k.programm_installieren(id, &still).is_err());
    w.lock().unwrap().falscher_digest = false;
    w.lock().unwrap().release = Some(("v2".into(), "x.zip".into(), zip(&[("../../boese.exe", b"MZ")])));
    assert!(k.programm_installieren(id, &still).is_err());
    assert!(k.programm_start(id).unwrap().exists());
    k.programm_entfernen(id).unwrap();
    assert!(k.programm_start(id).is_err());
}

#[test]
fn kaputter_zustand_nimmt_sicherung() {
    let (a, w) = server_an();
    welt(&w, 1, V1);
    let (_o, k) = kern(&a);
    k.installieren("ameisen", &still).unwrap();
    k.installieren(BASIS, &still).unwrap();
    std::fs::write(k.ordner.join("zustand.json"), b"{kaputt").unwrap();
    let k2 = Kern::neu(k.ordner.clone(), k.adressen.clone()).unwrap();
    assert!(k2.stand("ameisen", None).installiert);
    assert_eq!(server::startpfad("@Kiko-H-pft"), "Kiko-H-pft/");
}
