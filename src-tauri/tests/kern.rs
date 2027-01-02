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
    /// Launcher-Release: (Marke, Setup, Unterschrift)
    launcher: Option<(String, Vec<u8>, String)>,
    /// Verbindung nach so vielen Bytes abreißen (0 = nie), so oft wie in `risse` steht
    reisst_nach: usize,
    risse: usize,
    /// Pfad-Ende -> so oft ohne Antwort auflegen
    stumm: BTreeMap<String, usize>,
    /// Gar keine Antwort mehr (Internet weg)
    weg: bool,
    /// Ab jetzt ausgelieferte Datei-Bytes
    bytes: usize,
    ohne_bereich: bool,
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
                    let (mut etag, mut ab) = (String::new(), 0usize);
                    loop {
                        let mut h = String::new();
                        r.read_line(&mut h).unwrap();
                        if let Some(e) = h.to_ascii_lowercase().strip_prefix("if-none-match:") {
                            etag = e.trim().into();
                        }
                        if let Some(b) = h.to_ascii_lowercase().strip_prefix("range: bytes=") {
                            ab = b.trim().trim_end_matches('-').parse().unwrap();
                        }
                        if h.trim().is_empty() {
                            break;
                        }
                    }
                    let voll = zeile.split(' ').nth(1).unwrap().to_string();
                    let pfad = voll.split('?').next().unwrap().replace("%20", " ");
                    let (mut status, mut body, e, langsam, riss, mut mehr) = {
                        let mut w = w.lock().unwrap();
                        let leise = w.stumm.iter_mut().find(|(p, n)| **n > 0 && pfad.ends_with(p.as_str())).map(|(_, n)| *n -= 1).is_some();
                        if w.weg || leise {
                            return;
                        }
                        w.anfragen.push(pfad.clone());
                        let (st, b, e) = antwort(&w, &pfad, &etag, &a);
                        let datei = !pfad.starts_with("/api") && st == 200;
                        if w.ohne_bereich {
                            ab = 0;
                        }
                        let riss = datei && w.risse > 0 && b.len() - ab.min(b.len()) > w.reisst_nach;
                        if riss {
                            w.risse -= 1;
                        }
                        if datei {
                            w.bytes += if riss { w.reisst_nach } else { b.len() - ab.min(b.len()) };
                        }
                        (st, b, e, w.langsam && pfad.starts_with("/seite"), riss.then_some(w.reisst_nach), String::new())
                    };
                    if ab > 0 && status == 200 {
                        status = 206;
                        mehr = format!("Content-Range: bytes {ab}-{}/{}\r\n", body.len() - 1, body.len());
                        body.drain(..ab);
                    }
                    let _ = write!(s, "HTTP/1.1 {status} X\r\nContent-Length: {}\r\nETag: {e}\r\n{mehr}\r\n", body.len());
                    if let Some(n) = riss {
                        let _ = s.write_all(&body[..n]);
                        let _ = s.flush();
                        std::thread::sleep(std::time::Duration::from_millis(30));
                        return;
                    }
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

fn launcher_release(w: &Welt, a: &str) -> (u16, Vec<u8>, String) {
    let (tag, d, sig) = w.launcher.as_ref().unwrap();
    let mut l = vec![serde_json::json!({"name": "Glutwerk-Setup.exe", "size": d.len(), "browser_download_url": format!("{a}/setup")})];
    if !sig.is_empty() {
        l.push(serde_json::json!({"name": "Glutwerk-Setup.exe.sig", "size": sig.len(), "browser_download_url": format!("{a}/sig")}));
    }
    (200, serde_json::json!({"tag_name": tag, "assets": l}).to_string().into_bytes(), String::new())
}

fn antwort(w: &Welt, p: &str, etag: &str, a: &str) -> (u16, Vec<u8>, String) {
    let nix = (404, vec![], String::new());
    if let Some(r) = p.strip_prefix("/api/repos/foxy0561/glutwerk/") {
        if w.api_aus {
            return (403, vec![], String::new());
        }
        if r == "releases/latest" {
            return launcher_release(w, a);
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
    if p == "/setup" {
        return (200, w.launcher.as_ref().unwrap().1.clone(), String::new());
    }
    if p == "/sig" {
        return (200, w.launcher.as_ref().unwrap().2.clone().into_bytes(), String::new());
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

fn grosses_spiel() -> (Vec<u8>, Vec<u8>) {
    ((0..900_000u32).map(|i| (i * 7 + i / 251) as u8).collect(), (0..500_000u32).map(|i| (i * 13 + i / 97) as u8).collect())
}

#[test]
fn abgerissene_dateien_gehen_an_der_stelle_weiter() {
    let (a, w) = server_an();
    let (g1, g2) = grosses_spiel();
    let mut v = V1.to_vec();
    v.push(("ameisen/eins.bin", &g1));
    v.push(("ameisen/zwei.bin", &g2));
    welt(&w, 1, &v);
    {
        let mut w = w.lock().unwrap();
        (w.reisst_nach, w.risse) = (150_000, 5);
    }
    let (_o, k) = kern(&a);
    k.installieren("ameisen", &still).unwrap();
    assert_eq!(k.antworte("glutwerk/ameisen/eins.bin", None, None).daten, g1);
    assert_eq!(k.antworte("glutwerk/ameisen/zwei.bin", None, None).daten, g2);
    let (w, soll) = (w.lock().unwrap(), g1.len() + g2.len() + 2000);
    assert_eq!(w.risse, 0);
    // Ohne Fortsetzen wären es 750 KB mehr. Was beim Abreißen noch unterwegs war, darf doppelt kommen.
    assert!(w.bytes < soll + 400_000, "{} statt {soll}", w.bytes);
}

#[test]
fn server_ohne_fortsetzen() {
    let (a, w) = server_an();
    let (g1, _) = grosses_spiel();
    let mut v = V1.to_vec();
    v.push(("ameisen/eins.bin", &g1));
    welt(&w, 1, &v);
    {
        let mut w = w.lock().unwrap();
        (w.reisst_nach, w.risse, w.ohne_bereich) = (300_000, 2, true);
    }
    let (_o, k) = kern(&a);
    k.installieren("ameisen", &still).unwrap();
    assert_eq!(k.antworte("glutwerk/ameisen/eins.bin", None, None).daten, g1);
}

#[test]
fn eine_schwierige_datei_haelt_den_rest_nicht_auf() {
    let (a, w) = server_an();
    welt(&w, 1, V1);
    w.lock().unwrap().stumm.insert("bild mit leer.png".into(), 7);
    let (_o, k) = kern(&a);
    k.installieren("ameisen", &still).unwrap();
    assert_eq!(k.antworte("glutwerk/ameisen/bild mit leer.png", None, None).daten, V1[6].1);
}

#[test]
fn pause_neustart_weiter() {
    let (a, w) = server_an();
    let (g1, g2) = grosses_spiel();
    let mut v = V1.to_vec();
    v.push(("ameisen/eins.bin", &g1));
    v.push(("ameisen/zwei.bin", &g2));
    welt(&w, 1, &v);
    w.lock().unwrap().langsam = true;
    let (_o, k) = kern(&a);
    let weit = Mutex::new((0u64, 0u64));
    let melder = |f: Fortschritt| *weit.lock().unwrap() = (f.fertig, f.gesamt);
    let pause = |k: &Kern, ms: u64| {
        std::thread::scope(|s| {
            s.spawn(|| {
                std::thread::sleep(std::time::Duration::from_millis(ms));
                k.abbruch.store(true, Ordering::Relaxed);
            });
            let t = std::time::Instant::now();
            assert_eq!(k.installieren("ameisen", &melder).unwrap_err(), "abgebrochen");
            assert!(t.elapsed().as_millis() < ms as u128 + 600, "Pause wirkt sofort");
        })
    };
    // langsamer Server: 50 KB/s je Datei... nach 6 s ist einiges da
    pause(&k, 6000);
    let (f1, g) = *weit.lock().unwrap();
    assert!(f1 > 300_000 && f1 < g, "{f1} von {g}");

    // Ein anderes Spiel wird fertig und räumt auf: das Angefangene bleibt liegen
    w.lock().unwrap().langsam = false;
    k.installieren("ameisenbau", &still).unwrap();
    let ix = k.index("glutwerk", false).unwrap();
    let rest = k.stand("ameisen", Some(&ix)).laden;
    assert!(rest < g - 250_000, "{rest}");

    // Launcher zu und wieder auf: es geht an der Stelle weiter und der Balken fängt dort an
    let k2 = Kern::neu(k.ordner.clone(), k.adressen.clone()).unwrap();
    assert!(k2.zustand.lock().unwrap().angefangen.contains_key("ameisen"));
    w.lock().unwrap().bytes = 0;
    let erster = Mutex::new(None);
    k2.installieren("ameisen", &|f: Fortschritt| {
        if f.gesamt > 1 {
            erster.lock().unwrap().get_or_insert((f.fertig, f.gesamt));
        }
    }).unwrap();
    assert_eq!(w.lock().unwrap().bytes as u64, rest, "nur der Rest wird geladen");
    assert_eq!(erster.into_inner().unwrap().unwrap(), (g - rest, g));
    assert_eq!(k2.antworte("glutwerk/ameisen/eins.bin", None, None).daten, g1);
    assert!(k2.zustand.lock().unwrap().angefangen.is_empty());
    assert_eq!(std::fs::read_dir(k.ordner.join("teile")).unwrap().count(), 0);
}

#[test]
fn abbrechen_raeumt_weg() {
    let (a, w) = server_an();
    let (g1, _) = grosses_spiel();
    let mut v = V1.to_vec();
    v.push(("ameisen/eins.bin", &g1));
    welt(&w, 1, &v);
    w.lock().unwrap().langsam = true;
    let (_o, k) = kern(&a);
    std::thread::scope(|s| {
        s.spawn(|| {
            std::thread::sleep(std::time::Duration::from_millis(1500));
            k.abbruch.store(true, Ordering::Relaxed);
        });
        assert!(k.installieren("ameisen", &still).is_err());
    });
    assert!(k.belegt() > 10_000);
    k.verwerfen("ameisen").unwrap();
    assert_eq!(k.belegt(), 0);
}

#[test]
fn internet_weg_und_wieder_da() {
    let (a, w) = server_an();
    let (g1, g2) = grosses_spiel();
    let mut v = V1.to_vec();
    v.push(("ameisen/eins.bin", &g1));
    v.push(("ameisen/zwei.bin", &g2));
    welt(&w, 1, &v);
    w.lock().unwrap().langsam = true;
    let (_o, k) = kern(&a);
    let t = std::time::Instant::now();
    let e = std::thread::scope(|s| {
        s.spawn(|| {
            std::thread::sleep(std::time::Duration::from_millis(2500));
            let mut w = w.lock().unwrap();
            (w.weg, w.langsam) = (true, false);
            w.stumm.insert("zwei.bin".into(), 999);
        });
        k.index("glutwerk", true).unwrap();
        w.lock().unwrap().stumm.insert("eins.bin".into(), 999);
        k.installieren("ameisen", &still).unwrap_err()
    });
    assert!(e.starts_with("Keine Verbindung"), "{e}");
    assert!(t.elapsed().as_secs() < 60, "{:?}", t.elapsed());
    {
        let mut w = w.lock().unwrap();
        w.weg = false;
        w.stumm.clear();
    }
    k.installieren("ameisen", &still).unwrap();
    assert_eq!(k.antworte("glutwerk/ameisen/eins.bin", None, None).daten, g1);
}

#[test]
fn programm_geht_weiter() {
    let (a, w) = server_an();
    let (_o, k) = kern(&a);
    let (g1, _) = grosses_spiel();
    let paket = zip(&[("Horror.exe", b"MZ"), ("daten.bin", &g1)]);
    {
        let mut w = w.lock().unwrap();
        w.release = Some(("v1".into(), "Horror.zip".into(), paket.clone()));
        (w.reisst_nach, w.risse) = (paket.len() / 3, 2);
    }
    k.programm_installieren("exe:Spiel", &still).unwrap();
    assert!(k.programm_start("exe:Spiel").unwrap().exists());
    assert_eq!(std::fs::read_dir(k.ordner.join("teile")).unwrap().count(), 0);
}

/// Wegwerf-Schlüssel nur für diesen Test (der geheime Teil existiert nicht mehr). Unterschrieben ist "setup 9.9.9" als Version 9.9.9.
const TEST_SCHLUESSEL: &str = "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IDBEMEQzQzBCODdENjAxNkQKUldSdEFkYUhDendORFp1YXAvb0dYamFybWJ3N3dnQUwyNVFmNzJ0d0pJcmdvU1Z0UHNnRkIxeWYK";
const TEST_SIG: &str = "dW50cnVzdGVkIGNvbW1lbnQ6IHNpZ25hdHVyZSBmcm9tIHRhdXJpIHNlY3JldCBrZXkKUlVSdEFkYUhDendORFdXWVdtUGdCNDhQTVkzYmxHdjBqVTQwSDdjVU5vcVJMaVVQdFZ2NnZ4WlZQdHZ1dFY4VGpoQVBCNGhnNVpLdkhKNUtEYVpnaUJNSzRVVTJIcnNHZ2dFPQp0cnVzdGVkIGNvbW1lbnQ6IHRpbWVzdGFtcDoxNzk4ODg3NzY0CWZpbGU6R2x1dHdlcmstU2V0dXAuZXhlCXZlcnNpb246OS45LjkKY0NyYWFacGdXN1B4YXZFdVFWQ2NvWDdXWjJtSmhKbjkwUzBBY2tzWTNZTUNkWXh4cDJ4RE1RVFJOc1lYS0lLYVpVN0xxYk5lYS9RcmJRMG5YV0hDQnc9PQo=";

#[test]
fn launcher_aktualisiert_sich_nur_mit_echter_unterschrift() {
    let (a, w) = server_an();
    let (_o, mut k) = kern(&a);
    let setze = |tag: &str, d: &[u8], sig: &str| w.lock().unwrap().launcher = Some((tag.into(), d.to_vec(), sig.into()));
    setze("launcher-v9.9.9", b"setup 9.9.9", TEST_SIG);
    k.schluessel = String::new();
    assert_eq!(k.selbst_laden("0.1.8").unwrap(), None, "ohne Schlüssel aus");
    k.schluessel = TEST_SCHLUESSEL.into();
    // nicht neuer, fremde Marke, ohne Unterschrift: nichts tun
    assert_eq!(k.selbst_laden("9.9.9").unwrap(), None);
    assert_eq!(k.selbst_laden("10.0.0").unwrap(), None);
    setze("v9.9.9", b"setup 9.9.9", TEST_SIG);
    assert_eq!(k.selbst_laden("0.1.8").unwrap(), None);
    setze("launcher-v9.9.9", b"setup 9.9.9", "");
    assert_eq!(k.selbst_laden("0.1.8").unwrap(), None);
    // verändert, falsche Versionsnummer, Unsinn als Unterschrift: verwerfen
    for (tag, d, sig) in [("launcher-v9.9.9", &b"setup 9.9.X"[..], TEST_SIG), ("launcher-v9.9.10", b"setup 9.9.9", TEST_SIG), ("launcher-v9.9.9", b"setup 9.9.9", "quatsch")] {
        setze(tag, d, sig);
        assert!(k.selbst_laden("0.1.8").unwrap_err().contains("Unterschrift"), "{tag}");
        assert!(k.selbst_bereit("0.1.8").is_none());
    }
    // alles echt
    setze("launcher-v9.9.9", b"setup 9.9.9", TEST_SIG);
    assert_eq!(k.selbst_laden("0.1.8").unwrap().unwrap(), "9.9.9");
    let (v, p) = k.selbst_bereit("0.1.8").unwrap();
    assert_eq!((v.as_str(), std::fs::read(&p).unwrap()), ("9.9.9", b"setup 9.9.9".to_vec()));
    // von selbst nur ein Versuch
    assert!(k.selbst_an() && k.selbst_versuch("9.9.9") && !k.selbst_versuch("9.9.9") && k.selbst_versuch("9.9.10"));
    // nachträglich verändert: weg damit. Nach dem Update: aufräumen
    std::fs::write(&p, b"setup boese").unwrap();
    assert!(k.selbst_bereit("0.1.8").is_none() && !p.exists());
    k.selbst_laden("0.1.8").unwrap();
    assert!(k.selbst_bereit("9.9.9").is_none() && !p.exists());
}
