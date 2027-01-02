//! Gegen das echte Glutwerk (braucht Internet, läuft bei GitHub Actions): cargo test --test echt -- --ignored
use glutwerk_launcher_lib::kern::{Adressen, Kern, BASIS};

#[test]
#[ignore]
fn echtes_glutwerk() {
    let o = tempfile::tempdir().unwrap();
    let k = Kern::neu(o.path().into(), Adressen::default()).unwrap();
    for id in [BASIS, "kammerwerk", "rummelgrab", "@Kiko-H-pft", "karten"] {
        let t = std::time::Instant::now();
        k.installieren(id, &|_| {}).unwrap_or_else(|e| panic!("{id}: {e}"));
        println!("{id}: {:?}", t.elapsed());
    }
    let r = k.antworte("glutwerk/kammerwerk/", None, None);
    assert_eq!(r.status, 200);
    let t = String::from_utf8(r.daten).unwrap();
    assert!(!t.contains("https://cdnjs.cloudflare.com/"));
    assert_eq!(k.antworte("Kiko-H-pft/", None, None).status, 200);
    assert_eq!(k.antworte("glutwerk/anmelden.js", None, None).status, 200);
    // Schriften und Bibliotheken: einmal geladen, dann auch ohne Netz
    let (m, css) = k.fremd("fonts.googleapis.com/css2", Some("family=Rajdhani:wght@600&display=swap")).unwrap();
    assert!(m.contains("css"));
    let css = String::from_utf8(css).unwrap();
    assert!(css.contains("/_cdn/fonts.gstatic.com/") && css.contains("woff2"), "{css}");
    let (m, js) = k.fremd("cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", None).unwrap();
    assert!(m.contains("javascript") && js.len() > 400_000);
    println!("Zwischenspeicher: {} Dateien", std::fs::read_dir(o.path().join("netz")).unwrap().count());
    // Foxy Launcher: gibt es eine Windows-Datei?
    println!("Foxy Launcher: {:?}", k.programm_neu("exe:Foxy-Launcher-Releases", true));
}

/// Mitten im Download anhalten, Launcher „neu starten“, weiterladen: gegen die echte Webseite
#[test]
#[ignore]
fn mondschein_pausieren_und_weiter() {
    use std::sync::{atomic::Ordering, Mutex};
    let o = tempfile::tempdir().unwrap();
    let k = Kern::neu(o.path().into(), Adressen::default()).unwrap();
    k.netz.tempo.store(1 << 20, Ordering::Relaxed);
    let e = std::thread::scope(|s| {
        s.spawn(|| {
            std::thread::sleep(std::time::Duration::from_secs(4));
            k.abbruch.store(true, Ordering::Relaxed);
        });
        k.installieren("mondschein", &|_| {}).unwrap_err()
    });
    assert_eq!(e, "abgebrochen");
    let halbe = std::fs::read_dir(o.path().join("teile")).unwrap().count();
    let k = Kern::neu(o.path().into(), Adressen::default()).unwrap();
    let erster = Mutex::new(None);
    k.installieren("mondschein", &|f| {
        if f.gesamt > 1 {
            erster.lock().unwrap().get_or_insert((f.fertig, f.gesamt));
        }
    })
    .unwrap();
    let (da, gesamt) = erster.into_inner().unwrap().unwrap();
    println!("Mondschein-Theater: weiter bei {da} von {gesamt} Bytes, {halbe} halbe Dateien");
    assert!(da > 500_000 && da < gesamt);
    assert_eq!(k.reparieren("mondschein", &|_| {}).unwrap(), 0, "jede Datei stimmt");
}
