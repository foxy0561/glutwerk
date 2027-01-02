//! Glutwerk Launcher: Fenster, Befehle und der eingebaute Server.
pub mod kern;

use kern::{pakete::Fortschritt, pakete::Stand, server, speicher::Einstellungen, speicher::Programm, Adressen, Erg, Kern, BASIS, HAUPT};
use serde::{Deserialize, Serialize};
use std::sync::atomic::Ordering;
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::http::{header, Request, Response, StatusCode};
use tauri::webview::{NewWindowResponse, PageLoadEvent};
use tauri::{AppHandle, Emitter, Manager, State, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};

const HAUPTFENSTER: &str = "haupt";
const SPIELFENSTER: &str = "spiel";
/// Muss für alle Fenster gleich sein. Der erste Teil ist der Tauri-Standard.
const WEBVIEW: &str = "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --autoplay-policy=no-user-gesture-required --force_high_performance_gpu --enable-gpu-rasterization";

fn webview_args() -> String {
    #[cfg(feature = "pruefung")]
    if let Ok(p) = std::env::var("GLUTWERK_DEVTOOLS") {
        return format!("{WEBVIEW} --remote-debugging-port={p}");
    }
    WEBVIEW.into()
}

/// Startgröße: 1280 × 760, auf kleinen oder stark vergrößerten Bildschirmen entsprechend weniger
fn startgroesse(app: &AppHandle) -> (f64, f64) {
    let (mut b, mut h) = (1280.0, 760.0);
    if let Ok(Some(m)) = app.primary_monitor() {
        let g = m.work_area().size.to_logical::<f64>(m.scale_factor());
        b = f64::min(b, g.width * 0.96);
        h = f64::min(h, g.height * 0.94);
    }
    (b.max(640.0), h.max(420.0))
}

type K = Arc<Kern>;

#[derive(Default)]
struct Laeuft(Mutex<Option<Lauf>>);
#[derive(Clone, Serialize)]
struct Lauf {
    id: String,
    titel: String,
    seit: u64,
}

fn melder(app: &AppHandle) -> impl Fn(Fortschritt) + Sync + '_ {
    move |f| {
        let _ = app.emit_to(HAUPTFENSTER, "fortschritt", f);
    }
}
async fn arbeiten<T: Send + 'static>(f: impl FnOnce() -> Erg<T> + Send + 'static) -> Erg<T> {
    tauri::async_runtime::spawn_blocking(f).await.map_err(|_| "Unerwarteter Fehler im Launcher".to_string())?
}

#[derive(Serialize)]
struct Start {
    version: String,
    basis: bool,
    einstellungen: Einstellungen,
    laeuft: Option<Lauf>,
    ordner: String,
    belegt: u64,
    /// Kann sich der Launcher selbst aktualisieren?
    selbst: bool,
}

#[tauri::command]
async fn start(app: AppHandle, k: State<'_, K>, l: State<'_, Laeuft>) -> Erg<Start> {
    let laeuft = l.0.lock().unwrap().clone();
    let k = k.inner().clone();
    let version = hier(&app);
    arbeiten(move || {
        let z = k.zustand.lock().unwrap().clone();
        Ok(Start { version, basis: z.pakete.contains_key(BASIS), einstellungen: z.einstellungen, laeuft, ordner: k.ordner.display().to_string(), belegt: k.belegt(), selbst: SELBST_GEHT && !k.schluessel.is_empty() })
    })
    .await
}

#[derive(Serialize)]
struct ProgrammStand {
    id: String,
    installiert: Option<Programm>,
    neu: String,
    groesse: u64,
    fehler: String,
}
#[derive(Serialize)]
struct Uebersicht {
    online: bool,
    fehler: String,
    spiele: Vec<Stand>,
    programme: Vec<ProgrammStand>,
}

/// Installierte Version (die Prüfung unter Windows darf sich als alte Version ausgeben)
fn hier(app: &AppHandle) -> String {
    #[cfg(feature = "pruefung")]
    if let Ok(v) = std::env::var("GLUTWERK_VERSION") {
        return v;
    }
    app.package_info().version.to_string()
}

/// Es gibt nur ein Setup für Windows
const SELBST_GEHT: bool = cfg!(windows);

/// Neueste Launcher-Version im Hintergrund laden und prüfen. Ergebnis: die Version, die bereitliegt.
#[tauri::command]
async fn selbst_laden(app: AppHandle, k: State<'_, K>) -> Erg<Option<String>> {
    let (k, hier) = (k.inner().clone(), hier(&app));
    if !SELBST_GEHT {
        return Ok(None);
    }
    arbeiten(move || k.selbst_laden(&hier)).await
}

/// Jetzt installieren: Setup starten und Platz machen. Es öffnet den Launcher danach wieder.
#[tauri::command]
async fn selbst_starten(app: AppHandle, k: State<'_, K>, l: State<'_, Laeuft>) -> Erg<()> {
    if l.0.lock().unwrap().is_some() {
        return Err("Bitte zuerst das Spiel schließen.".into());
    }
    let (k2, hier) = (k.inner().clone(), hier(&app));
    let setup = arbeiten(move || k2.selbst_bereit(&hier).filter(|_| SELBST_GEHT).ok_or("Es liegt kein Update bereit.".into())).await?;
    setup_starten(&setup.1)?;
    app.exit(0);
    Ok(())
}

/// Kleines Fenster mit Balken, keine Fragen, danach startet der Launcher neu
fn setup_starten(setup: &std::path::Path) -> Erg<()> {
    std::process::Command::new(setup).args(["/P", "/R", "/UPDATE"]).spawn().map(|_| ()).map_err(|e| format!("Das Update ließ sich nicht starten: {e}"))
}

/// Was ist installiert, was ist neu? `sofort` fragt GitHub auch, wenn die letzte Frage erst kurz her ist.
#[tauri::command]
async fn stand(k: State<'_, K>, ids: Vec<String>, sofort: bool) -> Erg<Uebersicht> {
    let k = k.inner().clone();
    arbeiten(move || {
        let mut u = Uebersicht { online: true, fehler: String::new(), spiele: vec![], programme: vec![] };
        let mut gefragt = std::collections::HashMap::new();
        for id in ids.iter().take(200) {
            if id.starts_with("exe:") {
                let installiert = k.zustand.lock().unwrap().programme.get(id).cloned();
                let (neu, groesse, fehler) = if !u.online { (String::new(), 0, String::new()) } else { k.programm_neu(id, sofort).map(|(t, g)| (t, g, String::new())).unwrap_or_else(|e| (String::new(), 0, e)) };
                u.programme.push(ProgrammStand { id: id.clone(), installiert, neu, groesse, fehler });
                continue;
            }
            let Ok((repo, _)) = kern::pakete::quelle(id) else { continue };
            let ix = gefragt.entry(repo.clone()).or_insert_with(|| match k.index(&repo, sofort) {
                Ok(i) => Some(i),
                Err(e) => {
                    if repo == HAUPT {
                        u.online = false;
                        u.fehler = e;
                    }
                    k.indexe.lock().unwrap().get(&repo).cloned()
                }
            });
            u.spiele.push(k.stand(id, ix.as_ref()));
        }
        Ok(u)
    })
    .await
}

#[tauri::command]
async fn installieren(app: AppHandle, k: State<'_, K>, id: String) -> Erg<()> {
    let k = k.inner().clone();
    arbeiten(move || if id.starts_with("exe:") { k.programm_installieren(&id, &melder(&app)) } else { k.installieren(&id, &melder(&app)) }).await
}

#[tauri::command]
fn abbrechen(k: State<'_, K>) {
    k.abbruch.store(true, Ordering::Relaxed);
}

/// Wirft weg, was von einem abgebrochenen Download schon da ist
#[tauri::command]
async fn verwerfen(k: State<'_, K>, id: String) -> Erg<()> {
    let k = k.inner().clone();
    arbeiten(move || if id.starts_with("exe:") { k.programm_verwerfen(&id) } else { k.verwerfen(&id) }).await
}

fn nicht_offen(l: &Laeuft, id: &str) -> Erg<()> {
    match &*l.0.lock().unwrap() {
        Some(x) if x.id == id => Err("Das Spiel läuft gerade. Bitte zuerst schließen.".into()),
        _ => Ok(()),
    }
}

#[tauri::command]
async fn entfernen(k: State<'_, K>, l: State<'_, Laeuft>, id: String) -> Erg<()> {
    nicht_offen(&l, &id)?;
    let k = k.inner().clone();
    arbeiten(move || if id.starts_with("exe:") { k.programm_entfernen(&id) } else { k.entfernen(&id) }).await
}

#[tauri::command]
async fn reparieren(app: AppHandle, k: State<'_, K>, id: String) -> Erg<usize> {
    let k = k.inner().clone();
    arbeiten(move || k.reparieren(&id, &melder(&app))).await
}

#[tauri::command]
async fn zurueck(k: State<'_, K>, l: State<'_, Laeuft>, id: String) -> Erg<()> {
    nicht_offen(&l, &id)?;
    let k = k.inner().clone();
    arbeiten(move || k.zurueck(&id)).await
}

#[derive(Deserialize, Serialize, Clone, Copy)]
#[serde(rename_all = "camelCase")]
struct GlutRegeln {
    pro_minute: u32,
    am_tag: u32,
}

#[tauri::command]
async fn spielen(app: AppHandle, k: State<'_, K>, l: State<'_, Laeuft>, id: String, titel: String, raum: Option<String>, glut: Option<GlutRegeln>) -> Erg<()> {
    if l.0.lock().unwrap().is_some() {
        return Err("Es läuft schon ein Spiel.".into());
    }
    let titel: String = titel.chars().filter(|c| !c.is_control()).take(80).collect();
    let lauf = Lauf { id: id.clone(), titel: titel.clone(), seit: kern::jetzt() };
    let e = k.zustand.lock().unwrap().einstellungen.clone();
    if id.starts_with("exe:") {
        let f = k.programm_start(&id)?;
        let installer = k.zustand.lock().unwrap().programme.get(&id).is_some_and(|p| p.installer);
        if installer {
            // Installer kümmern sich selbst um alles (auch um die Windows-Nachfrage)
            return open::that_detached(&f).map_err(|e| format!("Start fehlgeschlagen: {e}"));
        }
        let mut kind = std::process::Command::new(&f).current_dir(f.parent().unwrap()).spawn().map_err(|e| format!("Start fehlgeschlagen: {e}"))?;
        *l.0.lock().unwrap() = Some(lauf);
        std::thread::spawn(move || {
            let _ = kind.wait();
            spiel_zu(&app);
        });
        return Ok(());
    }
    kern::pakete::quelle(&id)?;
    if !k.zustand.lock().unwrap().pakete.contains_key(&id) {
        return Err("Das Spiel ist noch nicht installiert.".into());
    }
    let mut url: Url = format!("glut://localhost/{}", server::startpfad(&id)).parse().map_err(|_| "Ungültige Adresse".to_string())?;
    if let Some(r) = raum.filter(|r| !r.trim().is_empty()) {
        let r = r.trim();
        if r.len() > 40 || !r.bytes().all(|b| b.is_ascii_alphanumeric() || b"-_".contains(&b)) {
            return Err("Der Raumcode ist ungültig.".into());
        }
        url.query_pairs_mut().append_pair("join", r);
    }
    let regeln = serde_json::to_string(&glut.unwrap_or(GlutRegeln { pro_minute: 0, am_tag: 0 })).unwrap_or("{}".into());
    let (a1, a2) = (app.clone(), app.clone());
    let (breite, hoehe) = startgroesse(&app);
    let w = WebviewWindowBuilder::new(&app, SPIELFENSTER, WebviewUrl::CustomProtocol(url))
        .title(format!("{titel} – Glutwerk"))
        .inner_size(breite, hoehe)
        .min_inner_size(640.0, 420.0)
        .center()
        .fullscreen(e.spiel_vollbild)
        .background_color(tauri::window::Color(11, 13, 18, 255))
        .additional_browser_args(&webview_args())
        .zoom_hotkeys_enabled(false)
        .disable_drag_drop_handler()
        .initialization_script(format!("window.__GLUT={regeln};\n{}", include_str!("spiel.js")))
        .on_navigation(move |u| navigation_im_spiel(&a1, u))
        .on_new_window(|u, _| {
            nach_draussen(&u);
            NewWindowResponse::Deny
        })
        .on_page_load(move |w, p| {
            if p.event() == PageLoadEvent::Finished && p.url().path() == "/_launcher/leer.html" {
                let _ = w.destroy();
            }
        })
        .build()
        .map_err(|e| format!("Das Spielfenster ließ sich nicht öffnen: {e}"))?;
    *l.0.lock().unwrap() = Some(lauf);
    w.on_window_event(move |ev| match ev {
        WindowEvent::CloseRequested { api, .. } => {
            api.prevent_close();
            spielfenster_schliessen(&a2);
        }
        WindowEvent::Destroyed => spiel_zu(&a2),
        _ => {}
    });
    if e.beim_spielen == "minimieren" {
        if let Some(h) = app.get_webview_window(HAUPTFENSTER) {
            let _ = h.minimize();
        }
    }
    let _ = w.set_focus();
    Ok(())
}

/// Erst eine leere Seite laden, dann schließen: So bekommen Spiele noch mit, dass sie speichern sollen.
fn spielfenster_schliessen(app: &AppHandle) {
    let Some(w) = app.get_webview_window(SPIELFENSTER) else { return };
    let _ = w.hide();
    if let Ok(u) = seite(&w, "/_launcher/leer.html") {
        let _ = w.navigate(u);
    }
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_millis(1500));
        let _ = w.destroy();
    });
}
fn seite(w: &WebviewWindow, pfad: &str) -> Erg<Url> {
    let mut u = w.url().map_err(|e| e.to_string())?;
    u.set_path(pfad);
    u.set_query(None);
    u.set_fragment(None);
    Ok(u)
}

fn spiel_zu(app: &AppHandle) {
    let alt = app.state::<Laeuft>().0.lock().unwrap().take();
    if let Some(l) = alt {
        let _ = app.emit_to(HAUPTFENSTER, "spiel-ende", l);
        if let Some(h) = app.get_webview_window(HAUPTFENSTER) {
            let _ = h.unminimize();
            let _ = h.set_focus();
        }
    }
}

fn eigene_adresse(u: &Url) -> bool {
    (u.scheme() == "glut" && u.host_str() == Some("localhost")) || (cfg!(windows) && u.scheme() == "http" && u.host_str() == Some("glut.localhost"))
}
fn nach_draussen(u: &Url) {
    if u.scheme() == "https" {
        let _ = open::that_detached(u.as_str());
    }
}
fn navigation_im_spiel(app: &AppHandle, u: &Url) -> bool {
    if !eigene_adresse(u) {
        if u.scheme() == "https" {
            nach_draussen(u);
            return false;
        }
        return matches!(u.scheme(), "about" | "blob" | "data");
    }
    let p = u.path();
    // „Zurück zu Glutwerk“ im Spiel heißt hier: Spiel schließen
    if [format!("/{HAUPT}/"), format!("/{HAUPT}/index.html"), "/".into()].contains(&p.to_string()) {
        spielfenster_schliessen(app);
        return false;
    }
    // Tabs der Webseite, die es im Launcher nicht gibt
    if ["minecraft", "thyrvenna", "admin"].iter().any(|t| p.starts_with(&format!("/{HAUPT}/{t}/"))) {
        nach_draussen(&format!("https://foxy0561.github.io{p}").parse().unwrap());
        return false;
    }
    true
}

#[tauri::command]
fn spiel_beenden(app: AppHandle) {
    spielfenster_schliessen(&app);
}

#[tauri::command]
fn spiel_vollbild(w: WebviewWindow, an: Option<bool>) -> Erg<()> {
    let jetzt = w.is_fullscreen().unwrap_or(false);
    w.set_fullscreen(an.unwrap_or(!jetzt)).map_err(|e| e.to_string())
}

#[tauri::command]
fn einstellungen_setzen(k: State<'_, K>, neu: Einstellungen) -> Erg<Einstellungen> {
    let mut neu = neu;
    neu.tempo_mb = neu.tempo_mb.min(1000);
    if neu.beim_spielen != "offen" {
        neu.beim_spielen = "minimieren".into();
    }
    k.netz.tempo.store(neu.tempo_mb as u64 * 1024 * 1024, Ordering::Relaxed);
    let mut z = k.zustand.lock().unwrap();
    z.einstellungen = neu.clone();
    z.sichern(&k.ordner)?;
    Ok(neu)
}

#[tauri::command]
fn fenster(w: WebviewWindow, aktion: String) -> Erg<()> {
    match aktion.as_str() {
        "klein" => w.minimize(),
        "gross" => {
            if w.is_maximized().unwrap_or(false) {
                w.unmaximize()
            } else {
                w.maximize()
            }
        }
        "vollbild" => w.set_fullscreen(!w.is_fullscreen().unwrap_or(false)),
        "zu" => w.close(),
        _ => Ok(()),
    }
    .map_err(|e| e.to_string())
}

/// Öffnet nur eigene Seiten im Browser
#[tauri::command]
fn link_oeffnen(url: String) -> Erg<()> {
    let u: Url = url.parse().map_err(|_| "Ungültiger Link".to_string())?;
    let ok = u.scheme() == "https" && match u.host_str() {
        Some("foxy0561.github.io") => true,
        Some("github.com") => u.path() == "/foxy0561" || u.path().starts_with("/foxy0561/"),
        _ => false,
    };
    if !ok {
        return Err("Dieser Link ist nicht erlaubt.".into());
    }
    nach_draussen(&u);
    Ok(())
}

#[tauri::command]
fn ordner_oeffnen(k: State<'_, K>) -> Erg<()> {
    open::that_detached(&k.ordner).map_err(|e| e.to_string())
}

/// Zwischenspeicher für Schriften und Bibliotheken leeren
#[tauri::command]
fn netz_leeren(k: State<'_, K>) {
    for e in std::fs::read_dir(k.ordner.join("netz")).into_iter().flatten().flatten() {
        let _ = std::fs::remove_file(e.path());
    }
}

const CSP: &str = "default-src 'self' glut:; script-src 'self' glut:; style-src 'self' glut: 'unsafe-inline'; img-src 'self' glut: data: blob:; font-src 'self' glut: data:; media-src 'self' glut: data: blob:; \
connect-src 'self' glut: ipc: http://ipc.localhost https://fqidanxjcwdpjdtngimu.supabase.co; frame-src 'self' glut:; object-src 'none'; base-uri 'self'";
/// Die Spiele-Liste (Programmcode aus der Webseite) wird in einem abgeschotteten Rahmen gelesen, der sonst nichts darf
const CSP_LESER: &str = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; sandbox allow-scripts";

fn bedienen(app: &AppHandle, fenster: &str, r: &Request<Vec<u8>>) -> Response<Vec<u8>> {
    let u = r.uri();
    let pfad = u.path().trim_start_matches('/');
    let antwort = |s: u16| Response::builder().status(StatusCode::from_u16(s).unwrap()).header("X-Content-Type-Options", "nosniff").header(header::CACHE_CONTROL, "no-cache");
    let nichts = |s: u16| antwort(s).header(header::CONTENT_TYPE, "text/plain").body(vec![]).unwrap();
    if r.method() != "GET" && r.method() != "HEAD" {
        return nichts(405);
    }
    let kopf_nur = r.method() == "HEAD";
    if let Some(p) = pfad.strip_prefix("_launcher/") {
        if fenster != HAUPTFENSTER && p != "leer.html" {
            return nichts(404);
        }
        let p = if p.is_empty() { "index.html" } else { p };
        return match app.asset_resolver().get(p.to_string()) {
            Some(a) => {
                let mut b = antwort(200).header(header::CONTENT_TYPE, server::mime(p));
                if p.ends_with(".html") {
                    b = b.header(header::CONTENT_SECURITY_POLICY, if p == "leser.html" { CSP_LESER } else { CSP });
                }
                b.body(if kopf_nur { vec![] } else { a.bytes }).unwrap()
            }
            None => nichts(404),
        };
    }
    let bereich = r.headers().get(header::RANGE).and_then(|v| v.to_str().ok());
    let a = app.state::<K>().antworte(pfad, u.query(), bereich);
    let mut b = antwort(a.status).header(header::CONTENT_TYPE, a.mime).header(header::ACCEPT_RANGES, "bytes");
    if pfad.starts_with("_cdn/") {
        b = b.header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*").header(header::CACHE_CONTROL, "max-age=86400");
    }
    if let Some(x) = a.bereich {
        b = b.header(header::CONTENT_RANGE, x);
    }
    b.body(if kopf_nur { vec![] } else { a.daten }).unwrap()
}

pub fn los() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            // Zweimal gestartet: das vorhandene Fenster nach vorn holen
            if let Some(w) = app.get_webview_window(HAUPTFENSTER) {
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_window_state::Builder::new().with_denylist(&[SPIELFENSTER]).build())
        .register_asynchronous_uri_scheme_protocol("glut", |ctx, r, antworten| {
            let (app, f) = (ctx.app_handle().clone(), ctx.webview_label().to_string());
            tauri::async_runtime::spawn_blocking(move || antworten.respond(bedienen(&app, &f, &r)));
        })
        .manage(Laeuft::default())
        .invoke_handler(tauri::generate_handler![
            start, stand, installieren, abbrechen, verwerfen, entfernen, reparieren, zurueck, spielen, spiel_beenden, einstellungen_setzen, fenster, link_oeffnen, ordner_oeffnen, netz_leeren, spiel_vollbild, selbst_laden, selbst_starten
        ])
        .setup(|app| {
            let mut adressen = Adressen::default();
            let mut ordner = app.path().app_local_data_dir()?.join("spiele");
            // Nur zum Testen (nicht in der fertigen Version): andere Adressen und Ordner
            if cfg!(debug_assertions) {
                if let Ok(t) = std::env::var("GLUTWERK_TEST") {
                    adressen = Adressen { api: format!("{t}/api"), seite: format!("{t}/seite"), roh: format!("{t}/roh") };
                }
                if let Ok(o) = std::env::var("GLUTWERK_ORDNER") {
                    ordner = o.into();
                }
            }
            #[cfg(feature = "pruefung")]
            if let Ok(t) = std::env::var("GLUTWERK_API") {
                adressen.api = t;
            }
            let k: K = Arc::new(Kern::neu(ordner, adressen)?);
            // Liegt ein geprüftes Update bereit, zuerst das: Der Launcher kommt gleich neu hoch
            if SELBST_GEHT && k.selbst_an() {
                if let Some((v, setup)) = k.selbst_bereit(&hier(app.handle())) {
                    if k.selbst_versuch(&v) && setup_starten(&setup).is_ok() {
                        std::process::exit(0);
                    }
                }
            }
            app.manage::<K>(k);
            let a = app.handle().clone();
            let (breite, hoehe) = startgroesse(&a);
            WebviewWindowBuilder::new(app, HAUPTFENSTER, WebviewUrl::CustomProtocol("glut://localhost/_launcher/index.html".parse()?))
                .title("Glutwerk")
                .inner_size(breite, hoehe)
                .min_inner_size(breite.min(940.0), hoehe.min(600.0))
                .center()
                .decorations(false)
                .background_color(tauri::window::Color(11, 13, 18, 255))
                .additional_browser_args(&webview_args())
                .zoom_hotkeys_enabled(false)
                .disable_drag_drop_handler()
                .on_navigation(|u| {
                    // Das Hauptfenster bleibt immer auf der Launcher-Oberfläche
                    let ok = eigene_adresse(u) && u.path().starts_with("/_launcher/");
                    ok || matches!(u.scheme(), "about" | "blob")
                })
                .on_new_window(|u, _| {
                    nach_draussen(&u);
                    NewWindowResponse::Deny
                })
                .build()?
                .on_window_event(move |e| {
                    if let WindowEvent::Destroyed = e {
                        a.exit(0);
                    }
                });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Der Launcher konnte nicht starten");
}
