"""Schnelltest der Oberfläche ohne Windows und ohne echte Datenbank.
Der Rust-Teil und der Server sind nachgestellt. Die Webseite (Zweig main) muss daneben ausgecheckt sein.
  npm run ui && python3 pruefung/oberflaeche.py [Ordner der Webseite, sonst ../glutwerk]
Bilder landen in bilder/. Braucht: pip install playwright (mit Chromium)."""
import datetime, json, mimetypes, os, re, sys
from playwright.sync_api import sync_playwright
HIER = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SEITE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else HIER + "/../glutwerk")
LIB = open(HIER + "/src-tauri/src/lib.rs", encoding="utf8").read(); VERSION = json.load(open(HIER + "/package.json"))["version"]
CSP = re.search(r'const CSP: &str = "(.*?)";', LIB, re.S).group(1).replace("\\\n", ""); LES = re.search(r'const CSP_LESER: &str = "(.*?)";', LIB, re.S).group(1)
MOCK = r"""
if(location.pathname.startsWith('/_launcher/')&&window.top===window){
const H={};const E=(n,p)=>(H[n]||[]).forEach(f=>f({payload:p}));window.__E=E;
const S=window.__S=JSON.parse(sessionStorage.__S||'null')||{basis:false,inst:{},upd:{},eins:{tempo_mb:0,beim_spielen:'minimieren',auto_update:true,spiel_vollbild:false},online:true};
const save=()=>sessionStorage.__S=JSON.stringify(S);window.__save=save;const warte=ms=>new Promise(r=>setTimeout(r,ms));let ab=false;window.__log=[];
const G=id=>id=='_basis'?4e6:id=='mondschein'?8e6:id=='rummelgrab'?2.5e6:9e5;
const C={start:()=>({version:window.__V,basis:S.basis,einstellungen:S.eins,laeuft:null,ordner:'C:\\Users\\Foxy\\AppData\\Local\\io.github.foxy0561.glutwerk\\spiele',belegt:14.2e6,selbst:!!S.selbst}),
stand:({ids})=>({online:S.online,fehler:S.online?'':'Keine Verbindung',spiele:ids.filter(i=>!i.startsWith('exe:')).map(id=>({id,installiert:id=='_basis'?S.basis:!!S.inst[id],update:!!S.upd[id],laden:S.inst[id]&&!S.upd[id]?0:G(id)*(S.upd[id]?.2:1),groesse:G(id),commit:'x',zeit:1,zurueck:!!S.inst[id],angehalten:!!(S.halt||{})[id]})),programme:ids.filter(i=>i.startsWith('exe:')).map(id=>({id,installiert:null,neu:id=='exe:glutwerk'?S.neu||'':'v1.2',groesse:88e6,fehler:''}))}),
selbst_laden:async()=>{window.__log.push('selbst laden');await warte(400);if(S.selbstfehler)throw 'Die Unterschrift stimmt nicht';return S.neu.slice(10)},selbst_starten:()=>{window.__log.push('selbst starten')},
verwerfen:({id})=>{delete(S.teil||{})[id];window.__log.push('verworfen '+id);save()},
installieren:async({id})=>{ab=false;const g=G(id),n=window.__LANG||12;S.teil=S.teil||{};for(let i=S.teil[id]||0;i<=n;i++){if(ab)throw 'abgebrochen';if(window.__WEG){await warte(60);throw 'Keine Verbindung. Der Download macht an der gleichen Stelle weiter, sobald das Internet wieder da ist.'}if(window.__KAPUTT==id)throw 'x.png konnte nicht geladen werden: Fehler 404';if(i==(S.teil[id]||0))window.__log.push('ab '+id+' '+i);S.teil[id]=i;save();E('fortschritt',{id,phase:'laden',fertig:g*i/n,gesamt:g,datei:'x',fehler:''});await warte(60)}if(id=='_basis')S.basis=true;else S.inst[id]=1;delete S.upd[id];delete S.teil[id];save()},
abbrechen:()=>{ab=true},entfernen:({id})=>{delete S.inst[id];save()},reparieren:async()=>{await warte(300);return 0},zurueck:({id})=>{(S.halt=S.halt||{})[id]=1;S.upd[id]=1;save()},
spielen:a=>{window.__log.push(a)},spiel_beenden:()=>E('spiel-ende',{}),einstellungen_setzen:({neu})=>{S.eins=neu;save();return neu},fenster:a=>{window.__log.push(a)},link_oeffnen:a=>{window.__log.push(a)},ordner_oeffnen:()=>{},netz_leeren:()=>{}};
window.__TAURI__={core:{invoke:async(b,d)=>{if(!C[b])throw 'unbekannt '+b;return C[b](d||{})}},event:{listen:(n,f)=>{(H[n]=H[n]||[]).push(f)}}};}
"""
gesendet = []
def antwort(r):
    u = r.request.url; kopf = {"access-control-allow-origin": "*", "access-control-allow-headers": "*"}
    if "supabase" in u:
        if r.request.method == "OPTIONS": return r.fulfill(status=204, headers=kopf)
        fn = u.split("/")[-1]; gesendet.append((fn, r.request.post_data))
        return r.fulfill(json={"rev": 1, "ok": {}, "konflikt": [], "zeilen": []} if fn == "glutwerk_stand_sync" else [], headers=kopf)
    if "glut.localhost" not in u: return r.abort()
    p = u.split("glut.localhost", 1)[1].split("?")[0].split("#")[0]
    f = HIER + "/ui/dist" + p[len("/_launcher"):] if p.startswith("/_launcher/") else SEITE + p[len("/glutwerk"):]
    if not os.path.isfile(f): return r.fulfill(status=404, body="")
    h = {"content-type": mimetypes.guess_type(f)[0] or "application/octet-stream"}
    if f.endswith(".html") and "/ui/dist/" in f: h["content-security-policy"] = LES if f.endswith("leser.html") else CSP
    r.fulfill(status=200, body=open(f, "rb").read(), headers=h)
schlecht = []
def ok(n, c, x=""):
    print("OK  " if c else "FAIL", n, x)
    if not c: schlecht.append(n)
ID = "11111111-1111-1111-1111-111111111111"
KONTO = {"launcher-version": VERSION, "glutwerk-device": ID, "glutwerk-name": "Testerin", "glutwerk-avatar": "fuchs", "glutwerk-glut": "6125", "glutwerk-erfolge": '{"gw-start":1}',
         "glutwerk-stats": '{"v":1,"seit":"2026-12-01","j":{"2025":{"zeit":{"rummelgrab":3600},"start":{"rummelgrab":4}},"2026":{"zeit":{"rummelgrab":3900},"start":{"rummelgrab":3}}}}', "glutwerk-accstarts": '{"rummelgrab":%d}' % (datetime.datetime.now().timestamp() * 1000),
         "glutwerk-glut-state": json.dumps({"login": datetime.date.today().isoformat(), "streak": 2, "welcomed": True}), "glutwerk-accsync-" + ID: json.dumps({"t": "test", "rev": 0, "b": {}})}
INST = {"basis": True, "inst": {"rummelgrab": 1, "mondschein": 1, "karten": 1}, "upd": {}, "eins": {"tempo_mb": 0, "beim_spielen": "minimieren", "auto_update": True, "spiel_vollbild": False}, "online": True}
os.makedirs("bilder", exist_ok=True)
with sync_playwright() as pw:
    br = pw.chromium.launch()
    def neu(w=1280, h=760, ls=KONTO, sprache="de-DE"):
        c = br.new_context(viewport={"width": w, "height": h}, locale=sprache, service_workers="block"); c.route("**/*", antwort); c.add_init_script("window.__V=%r;" % VERSION + MOCK)
        p = c.new_page(); p.fehler = []; p.on("pageerror", lambda e: p.fehler.append(str(e))); p.on("console", lambda m: p.fehler.append(m.text) if m.type == "error" else None)
        p.goto("http://glut.localhost/_launcher/leer.html"); p.evaluate("([l,s])=>{Object.entries(l).forEach(([k,v])=>localStorage.setItem(k,v));sessionStorage.__S=JSON.stringify(s)}", [ls, INST])
        p.goto("http://glut.localhost/_launcher/index.html"); return p
    p = neu(ls={}); p.wait_for_selector("#tor [data-erst]"); p.screenshot(path="bilder/tor.png"); ok("Anmeldung erscheint", "Anmelden" in p.inner_text("#tor"))
    for w, h, s in [(1280, 760, "de-DE"), (1920, 1040, "de-DE"), (900, 600, "en-US")]:
        p = neu(w, h, sprache=s); p.wait_for_selector(".held h1"); p.wait_for_timeout(1500)
        for a in ["start", "bib", "laden", "opt"]:
            p.click(f"nav [data-id={a}]"); p.wait_for_timeout(500); p.screenshot(path=f"bilder/{a}-{w}.png")
            ok(f"{a} {w}: nichts zu breit", p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        p.click("nav [data-id=start]"); p.click(".held [data-tu=details]"); p.wait_for_timeout(500); p.screenshot(path=f"bilder/details-{w}.png")
        ok(f"details {w}: Text ganz lesbar", p.evaluate("(e=>e.scrollHeight<=e.clientHeight+1)(document.querySelector('.held>p'))"))
        ok(f"details {w}: nichts zu breit", p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        ok(f"details {w}: Spielzeit", ("2 Std. 5 Min." if s == "de-DE" else "2 h 5 min") in p.inner_text("#inhalt"))
        p.click("[data-tu=weg]"); p.evaluate("dispatchEvent(new Event('glutwerk-abgeglichen'))"); p.wait_for_timeout(100)
        ok(f"{w}: Nachfrage beim Deinstallieren bleibt stehen", ("Wirklich" if s == "de-DE" else "Really") in p.inner_text("[data-tu=weg]")); p.screenshot(path=f"bilder/weg-{w}.png")
        p.click("[data-tu=bild] >> nth=1"); p.wait_for_timeout(300); p.screenshot(path=f"bilder/schau-{w}.png"); n = p.locator("[data-tu=bild]").count(); nr = lambda: p.inner_text(".schaukopf span[aria-live]"); a = nr()
        p.keyboard.press("ArrowRight"); b = nr(); p.click(".pfeil.nach"); c_ = nr(); p.keyboard.press("ArrowLeft")
        ok(f"{w}: Bilder groß blättern", [a, b, c_, nr()] == [f"{(i % n) + 1} / {n}" for i in (1, 2, 3, 2)], [a, b, c_, nr()])
        p.keyboard.press("Control+Tab"); p.keyboard.press("Escape"); p.wait_for_timeout(100)
        ok(f"{w}: Esc schließt nur die Bilder", p.locator(".schau").count() == 0 and p.locator("#inhalt.v-spiel").count() == 1 and p.evaluate("document.activeElement.dataset.fokus") == "b-2")
        ok(f"{w}: Erfolge springen nicht nach oben", p.evaluate("(()=>{const q=()=>document.querySelector('.erfolge');q().scrollTop=120;dispatchEvent(new Event('glutwerk-abgeglichen'));return q().scrollTop})()") == 120)
        # Erfolge-Liste mit den Pfeiltasten: scrollt bis zum Ende, danach geht der Fokus weiter
        p.evaluate("document.querySelector('.erfolge').scrollTop=0"); p.focus(".erfolge"); p.keyboard.press("ArrowDown"); e1 = p.evaluate("[document.querySelector('.erfolge').scrollTop,document.activeElement.className]")
        for _ in range(40): p.keyboard.press("ArrowDown")
        ok(f"{w}: Erfolge mit Pfeiltasten", e1 == [96, "erfolge"] and p.evaluate("document.activeElement.className") != "erfolge" and p.evaluate("(e=>e.scrollTop+e.clientHeight>=e.scrollHeight-2)(document.querySelector('.erfolge'))"), e1)
        # Bibliothek sortieren
        titel = lambda: p.locator("#raster .kt").all_inner_texts(); p.click("nav [data-id=bib]"); vorher = titel(); p.select_option("#ordnung", "name"); p.wait_for_timeout(200); p.screenshot(path=f"bilder/sortiert-{w}.png"); nach = titel()
        ok(f"{w}: nach Name sortiert", nach == sorted(vorher, key=lambda s: s.lower().translate(str.maketrans("äöü", "aou"))) and nach != vorher and len(nach) > 5, nach[:4]); p.evaluate("dispatchEvent(new Event('glutwerk-abgeglichen'))")
        ok(f"{w}: Reihenfolge bleibt", titel() == nach and p.input_value("#ordnung") == "name" and p.evaluate("localStorage['launcher-ordnung']") == "name"); p.select_option("#ordnung", "zeit"); ok(f"{w}: meiste Spielzeit vorne", titel()[0] == "Rummelgrab"); p.select_option("#ordnung", "zuletzt"); ok(f"{w}: wieder wie vorher", titel() == vorher)
        # Pfeiltasten gehen an Auswahlfeldern vorbei, ohne sie zu verstellen. Eingabe nimmt den nächsten Eintrag, Leertaste klappt auf
        p.click("nav [data-id=opt]"); p.focus("[data-opt=tempo_mb]"); p.keyboard.press("ArrowDown"); ok(f"{w}: Pfeile verstellen nichts", p.evaluate("[__S.eins.tempo_mb,document.activeElement.dataset.opt]") == [0, "sprache"], p.evaluate("[__S.eins.tempo_mb,document.activeElement.dataset.opt]"))
        p.focus("[data-opt=tempo_mb]"); p.keyboard.press("Enter"); p.wait_for_timeout(100); ok(f"{w}: Eingabe ändert Auswahl", p.evaluate("__S.eins.tempo_mb") == 1)
        p.keyboard.press("Space"); p.wait_for_timeout(300); p.keyboard.press("ArrowDown"); p.keyboard.press("Enter"); p.wait_for_timeout(300); ok(f"{w}: aufgeklappte Auswahl geht mit Tasten", p.evaluate("[__S.eins.tempo_mb,document.activeElement.dataset.opt]") == [2, "tempo_mb"], p.evaluate("[__S.eins.tempo_mb,document.activeElement.dataset.opt]"))
        p.click("nav [data-id=bib]"); p.set_viewport_size({"width": w, "height": 420}); p.evaluate("document.querySelector('#inhalt').scrollTop=150"); oben = p.evaluate("document.querySelector('#inhalt').scrollTop")
        k = "#raster .kachel:nth-child(%d)" % (p.locator("#raster .kachel").count() - 1); p.evaluate("k=>document.querySelector(k).click()", k); p.wait_for_timeout(100); p.click(".zurueck"); p.wait_for_timeout(100)
        ok(f"{w}: Bibliothek bleibt an der Stelle", oben > 0 and p.evaluate("document.querySelector('#inhalt').scrollTop") == oben, oben); p.set_viewport_size({"width": w, "height": h})
        p.click("nav [data-id=start]"); p.click("#band .kachel >> nth=0"); p.wait_for_timeout(100)
        p.click("nav [data-id=bib]"); p.click("#suche"); p.keyboard.type("run"); p.evaluate("dispatchEvent(new Event('glutwerk-abgeglichen'))"); p.keyboard.press("Backspace"); p.keyboard.type("mmel")
        ok(f"{w}: Suche überlebt Neuzeichnen", p.input_value("#suche") == "rummel" and p.locator("#raster .kachel").count() == 1, p.input_value("#suche"))
        p.fill("#suche", ""); p.click("nav [data-id=start]"); p.click(".held [data-tu=details]"); p.wait_for_timeout(200)
        p.click("nav [data-tu=melden]"); p.fill(".mld-text", "Test"); p.screenshot(path=f"bilder/melden-{w}.png"); p.keyboard.press("Escape"); p.wait_for_timeout(200)
        ok(f"{w}: Esc schließt nur das Fenster", p.locator("#inhalt.v-spiel").count() == 1 and not p.locator(".mld-wrap").is_visible())
        p.keyboard.press("Escape"); p.wait_for_timeout(200); ok(f"{w}: Esc geht zurück", p.locator(".held").count() == 1)
        p.click(".held [data-tu=haupt]"); p.wait_for_timeout(2500); ok(f"{w}: Spiel startet", "rummelgrab" in p.evaluate("JSON.stringify(__log)"))
        ok(f"{w}: keine Seitenfehler", not [f for f in p.fehler if "serviceWorker" not in f], p.fehler[:3])
    # Controller: nachgestellt, Tasten 0 = A, 1 = B, 5 = RB, 15 = rechts
    p = neu(); p.wait_for_selector(".held h1"); p.wait_for_timeout(1000)
    p.evaluate("()=>{const g=window.__pad={connected:true,axes:[0,0,0,0],buttons:[...Array(17)].map(()=>({pressed:false}))};navigator.getGamepads=()=>[g];dispatchEvent(new Event('gamepadconnected'))}")
    def druck(i): p.evaluate("i=>{__pad.buttons[i].pressed=true}", i); p.wait_for_timeout(90); p.evaluate("i=>{__pad.buttons[i].pressed=false}", i); p.wait_for_timeout(90)
    p.click("nav [data-id=opt]"); p.focus("[data-opt=tempo_mb]"); druck(0); ok("Controller: A ändert Auswahlfelder", p.evaluate("__S.eins.tempo_mb") == 1)
    druck(5); ok("Controller: RB wechselt den Bereich", p.locator("#inhalt.v-start").count() == 1); druck(4); p.click("nav [data-id=start]"); p.click(".held [data-tu=details]")
    n = p.locator("[data-tu=bild]").count(); p.focus("[data-tu=bild]"); druck(0); druck(15); x = p.inner_text(".schaukopf span[aria-live]"); druck(5); ok("Controller: Bilder blättern", [x, p.inner_text(".schaukopf span[aria-live]")] == [f"2 / {n}", f"{2 % n + 1} / {n}"], x)
    druck(1); ok("Controller: B schließt nur die Bilder", p.locator(".schau").count() == 0 and p.locator("#inhalt.v-spiel").count() == 1)
    # Rechter Stick: scrollt die Seite, bei offenem Fenster nur das Fenster
    def stick(): p.evaluate("()=>{__pad.axes[3]=1}"); p.wait_for_timeout(250); p.evaluate("()=>{__pad.axes[3]=0}"); p.wait_for_timeout(60)
    oben = lambda: p.evaluate("document.querySelector('#inhalt').scrollTop"); p.evaluate("document.querySelector('#inhalt').scrollTop=0"); stick(); s1 = oben(); p.evaluate("document.querySelector('#inhalt').scrollTop=0")
    p.click("#ich"); p.wait_for_timeout(300); p.screenshot(path="bilder/konto-fenster.png"); stick(); innen = p.evaluate("Math.max(0,...[...document.querySelectorAll('.ge-wrap,.ge-wrap *')].map(e=>e.scrollTop))"); ok("Controller: Stick scrollt nur das Fenster", s1 > 0 and oben() == 0 and innen > 0, [s1, oben(), innen]); druck(1); p.wait_for_timeout(300)
    druck(1); ok("Controller: B geht zurück", p.locator("#inhalt.v-start").count() == 1); ok("Controller: keine Seitenfehler", not [f for f in p.fehler if "serviceWorker" not in f], p.fehler[:3])
    # Neue Spiel-Version kommt heraus, während der Launcher offen ist: beim Klick auf "Spielen" zuerst holen, dann starten
    p = neu(); p.wait_for_selector(".held h1"); p.wait_for_timeout(1500); p.click(".kachel[data-id=rummelgrab]") if p.locator(".kachel[data-id=rummelgrab].an").count() == 0 else None
    p.evaluate("""()=>{const o=__TAURI__.core.invoke;let alt=true;window.__folge=[];__TAURI__.core.invoke=async(b,d)=>{if(b=='installieren'&&d.id=='rummelgrab'){__folge.push('holen');alt=false;return null}if(b=='spielen')__folge.push('spielen');const r=await o(b,d);if(b=='stand')r.spiele.filter(x=>x.id=='rummelgrab').forEach(x=>{x.update=alt;x.laden=alt?9000:0});return r}}""")
    p.click(".held [data-tu=haupt]"); p.wait_for_timeout(2500); ok("neueste Spiel-Version vor dem Start", p.evaluate("__folge") == ["holen", "spielen"], p.evaluate("__folge"))
    # Warteschlange: pausieren, fortsetzen, umsortieren, Internet weg, Neustart. Ein Download dauert hier 150 Schritte (9 s)
    for w, h, s in [(1280, 760, "de-DE"), (900, 600, "en-US")]:
        de = s == "de-DE"; p = neu(w, h, sprache=s); p.wait_for_selector(".held h1"); p.wait_for_timeout(1200); p.keyboard.press("Escape")
        ids = lambda: p.evaluate("[...document.querySelectorAll('[data-tu=zuerst]')].map(b=>b.dataset.id)"); ofen = lambda: p.inner_text(".ofentext"); prozent = lambda: int(re.search(r"(\d+)", p.inner_text("#ofenZahl")).group(1)); log = lambda: p.evaluate("__log.filter(x=>typeof x=='string')")
        p.evaluate("window.__LANG=150"); p.click("nav [data-id=bib]")
        for i in ["funkenflug", "ameisenbau", "shardfall"]: p.click("nav [data-id=bib]"); p.click(f"#raster [data-id={i}]"); p.click(".held [data-tu=haupt]"); p.wait_for_timeout(60)
        p.click("nav [data-id=laden]"); p.wait_for_timeout(500); p.screenshot(path=f"bilder/schlange-{w}.png"); ok(f"{w}: drei in der Schlange", "Funkenflug" in ofen() and ids() == ["ameisenbau", "shardfall"], ids())
        ok(f"{w}: Schlange nicht zu breit", p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        p.click("[data-tu=hoch][data-id=shardfall]"); p.wait_for_timeout(80); ok(f"{w}: nach oben schieben", ids() == ["shardfall", "ameisenbau"] and p.evaluate("document.activeElement.dataset.fokus") == "q-hoch-shardfall", ids())
        p.click("[data-tu=pause][data-id=shardfall]"); p.wait_for_timeout(300); vor = prozent(); p.click(".ofentext [data-tu=pause]"); p.wait_for_timeout(300)
        ok(f"{w}: Pause gibt den nächsten frei", "Ameisenbau" in ofen() and (("Pausiert" if de else "Paused") in p.inner_text(".zeilen")), ids()); p.screenshot(path=f"bilder/pause-{w}.png")
        p.click("[data-tu=zuerst][data-id=funkenflug]"); p.wait_for_timeout(400); ok(f"{w}: Jetzt laden macht an der Stelle weiter", "Funkenflug" in ofen() and prozent() >= vor > 2 and any(re.fullmatch(r"ab funkenflug [1-9]\d*", x) for x in log()), (vor, prozent(), log()))
        p.click("[data-tu=allepause]"); p.wait_for_timeout(300); ok(f"{w}: Alle pausieren", p.locator("#ofen.an").count() == 0 and len(ids()) == 3, ids()); p.screenshot(path=f"bilder/alle-pausiert-{w}.png")
        p.reload(); p.wait_for_selector(".held h1"); p.wait_for_timeout(900); p.click("nav [data-id=laden]"); ok(f"{w}: nach Neustart noch pausiert in der Schlange", sorted(ids()) == ["ameisenbau", "funkenflug", "shardfall"] and p.locator("#ofen.an").count() == 0, ids())
        p.click("nav [data-id=bib]"); p.click("#raster [data-id=funkenflug]"); ok(f"{w}: Knopf heißt Weiter laden", ("Weiter laden" if de else "Resume") in p.inner_text(".held [data-tu=haupt]"))
        # Internet weg: wartet und macht von selbst weiter
        p.evaluate("window.__LANG=150;window.__WEG=true"); p.click("nav [data-id=laden]"); p.click("[data-tu=alleweiter]"); p.wait_for_timeout(500); p.screenshot(path=f"bilder/netzweg-{w}.png")
        ok(f"{w}: Internet weg, alles bleibt stehen", ("Keine Verbindung" if de else "No connection") in ofen() and len(ids()) == 3, ofen()); p.click("nav [data-id=start]"); p.click(".kachel[data-id=rummelgrab]") if p.locator(".kachel[data-id=rummelgrab].an").count() == 0 else None
        p.evaluate("window.__WEG=false;window.__LANG=6;dispatchEvent(new Event('online'))"); p.click("nav [data-id=laden]"); p.wait_for_timeout(3000); ok(f"{w}: danach von selbst fertig", ids() == [] and all(p.evaluate("i=>__S.inst[i]==1", i) for i in ["funkenflug", "ameisenbau", "shardfall"]), ids()); p.screenshot(path=f"bilder/fertig-{w}.png")
        # Fehler bei einem Spiel: bleibt mit "Erneut versuchen" stehen, Entfernen wirft das Angefangene weg
        p.evaluate("window.__KAPUTT='klarwasser'"); p.click("nav [data-id=bib]"); p.click("#raster [data-id=klarwasser]"); p.click(".held [data-tu=haupt]"); p.click("nav [data-id=laden]"); p.wait_for_timeout(300); ok(f"{w}: Fehler bleibt stehen", ids() == ["klarwasser"] and "404" in p.inner_text(".zeilen"))
        p.click("[data-tu=abbrechen]"); p.wait_for_timeout(200); ok(f"{w}: Entfernen", ids() == [] and "verworfen klarwasser" in log())
        # Ein pausiertes Update hält nicht vom Spielen ab
        p.evaluate("window.__KAPUTT='';window.__LANG=150;__S.upd.rummelgrab=1;__S.eins.auto_update=false;__save()"); p.reload(); p.wait_for_selector(".held h1"); p.wait_for_timeout(900); p.evaluate("window.__LANG=150"); p.click(".kachel[data-id=rummelgrab]") if p.locator(".kachel[data-id=rummelgrab].an").count() == 0 else None
        p.click(".held [data-tu=update]"); p.click("nav [data-id=laden]"); p.wait_for_timeout(200); p.click(".ofentext [data-tu=pause]"); p.wait_for_timeout(250); p.click("nav [data-id=start]"); p.click(".held [data-tu=haupt]"); p.wait_for_timeout(1500); ok(f"{w}: Spielen trotz pausiertem Update", "rummelgrab" in p.evaluate("JSON.stringify(__log.filter(x=>x.titel))"))
        ok(f"{w}: Schlange ohne Seitenfehler", not [f for f in p.fehler if "serviceWorker" not in f], p.fehler[:3])
    # Neues im Launcher: nach einem Update einmal von selbst, sonst über die Optionen
    for w, h, s in [(1280, 760, "de-DE"), (900, 600, "en-US")]:
        p = neu(w, h, {**KONTO, "launcher-version": "0.1.0"}, s); p.wait_for_selector(".lneues"); p.wait_for_timeout(300); p.screenshot(path=f"bilder/neues-{w}.png"); ok(f"{w}: Neues nach Update", VERSION in p.inner_text(".lneues .jetzt"))
        p.keyboard.press("Escape"); p.wait_for_timeout(100); ok(f"{w}: Esc schließt Neues", p.locator(".lneues").count() == 0 and p.locator(".held").count() == 1)
        p.reload(); p.wait_for_selector(".held h1"); p.wait_for_timeout(900); ok(f"{w}: nur einmal", p.locator(".lneues").count() == 0)
        p.click("nav [data-id=opt]"); p.click("[data-tu=neues]"); p.keyboard.press("Tab"); p.keyboard.press("End"); p.wait_for_timeout(300); ok(f"{w}: über die Optionen", "0.1.3" in p.inner_text(".lneues") and p.evaluate("document.querySelector('.lnliste').scrollTop") > 0); p.click(".lneues button"); ok(f"{w}: Fokus zurück", p.evaluate("document.activeElement.dataset.fokus") == "neues")
    # Der Launcher aktualisiert sich selbst
    for w, h, s in [(1280, 760, "de-DE"), (900, 600, "en-US")]:
        de = s == "de-DE"; log = lambda: p.evaluate("__log.filter(x=>typeof x=='string')")
        def mit(**x):
            p = neu(w, h, sprache=s); p.wait_for_selector(".held h1"); p.evaluate("x=>{Object.assign(__S,x);__S.eins.selbst_update=x.an;__save()}", {"neu": "launcher-v99.0.0", "selbst": True, "an": True, "selbstfehler": False, **x}); p.reload(); p.wait_for_selector(".held h1"); p.wait_for_timeout(1300); return p
        p = mit(); p.screenshot(path=f"bilder/selbst-{w}.png"); ok(f"{w}: Update liegt bereit", ("99.0.0 ist bereit" if de else "99.0.0 is ready") in p.inner_text(".lneu") and log().count("selbst laden") == 1, p.inner_text(".lneu"))
        p.click("[data-tu=selbst]"); ok(f"{w}: Jetzt neu starten", "selbst starten" in log()); p.click("nav [data-id=opt]"); p.wait_for_timeout(200); ok(f"{w}: Schalter da", p.is_checked("[data-opt=selbst_update]"))
        p.locator("[data-opt=selbst_update]").scroll_into_view_if_needed(); p.screenshot(path=f"bilder/selbst-opt-{w}.png")
        p = mit(an=False); ok(f"{w}: ausgeschaltet nur Hinweis", "selbst laden" not in log() and p.locator(".lneu [data-tu=link]").count() == 1)
        p = mit(selbstfehler=True); ok(f"{w}: bei Fehler Knopf zum Herunterladen", p.locator(".lneu [data-tu=link]").count() == 1)
        p = mit(selbst=False); p.click("nav [data-id=opt]"); ok(f"{w}: ohne Schlüssel wie bisher", "selbst laden" not in log() and p.locator("[data-opt=selbst_update]").count() == 0)
print("Fehlgeschlagen:", schlecht); sys.exit(1 if schlecht else 0)
