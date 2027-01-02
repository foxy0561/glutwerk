"""Startet die fertige Windows-Version, lädt echte Spiele und öffnet sie. Läuft bei GitHub Actions.
Das Konto ist erfunden, die Datenbank ist dabei gesperrt (hosts-Datei), es wird nichts gespeichert."""
import base64, io, os, subprocess, sys, time
from PIL import ImageGrab
sys.stdout.reconfigure(encoding="utf-8")
EXE = os.path.abspath("src-tauri/target/release/glutwerk-launcher.exe")
os.makedirs("bilder", exist_ok=True)
from playwright.sync_api import sync_playwright
import api
env = dict({k: v for k, v in os.environ.items() if k != "GITHUB_TOKEN"}, GLUTWERK_DEVTOOLS="9222", GLUTWERK_API=api.an(9554))
app = subprocess.Popen([EXE], env=env)
pw = sync_playwright().start(); br = None
for _ in range(40):
    time.sleep(1)
    try: br = pw.chromium.connect_over_cdp("http://127.0.0.1:9222"); break
    except Exception as e: letzter = str(e)[:200]
def schirm(n):
    """Bildschirmfoto, dazu klein ins Protokoll (als Text)"""
    try:
        b = ImageGrab.grab(); b.save(f"bilder/{n}-bildschirm.png")
        k = b.convert("RGB"); k.thumbnail((900, 700)); o = io.BytesIO(); k.save(o, "JPEG", quality=55); t = base64.b64encode(o.getvalue()).decode()
        for i in range(0, len(t), 4000): print(f"BILD {n} {t[i:i+4000]}")
    except Exception as e: print("kein Bildschirmfoto", e)
if not br:
    schirm("0-kein-start"); print("Keine Verbindung", letzter, "App-Ende:", app.poll()); print(subprocess.run("tasklist", capture_output=True, text=True, errors="replace").stdout[-3000:]); sys.exit(1)
def pause(s):
    """Warten und dabei Nachrichten vom Browser verarbeiten (sonst sind die Adressen veraltet)"""
    for c in br.contexts:
        for p in c.pages:
            try: p.wait_for_timeout(s * 1000); return
            except Exception: pass
    time.sleep(s)
seiten = lambda: [p for c in br.contexts for p in c.pages]
def haupt_seite():
    global br
    for n in range(60):
        if n % 6 == 5: br = pw.chromium.connect_over_cdp("http://127.0.0.1:9222")   # zu früh verbunden: nochmal
        for p in seiten():
            if "/_launcher/index.html" in p.url: return p
        pause(.5)
    schirm("0-hauptfenster-fehlt")
    raise SystemExit("Hauptfenster fehlt: " + str([p.url for p in seiten()]))
os.makedirs("bilder", exist_ok=True); H = haupt_seite(); jetzt = H
H.on("pageerror", lambda e: print("  Seitenfehler", str(e)[:300])); H.on("console", lambda m: print("  Konsole", m.text[:300]) if m.type == "error" else None)
def js(c, *a):
    try: return jetzt.evaluate("(a)=>(function(){" + c + "}).apply(null,a)", list(a))
    except Exception as e: return {"FEHLER": str(e)[:300]}
def warte(c, s=20):
    e = time.time() + s
    while time.time() < e:
        r = js("return " + c)
        if r and not isinstance(r, dict): return r
        pause(.4)
    return False
def bild(n):
    try: jetzt.screenshot(path=f"bilder/{n}.png", timeout=15000)
    except Exception as e: print("  kein Seitenbild", str(e)[:120])
    schirm(n)
schlecht = []
def ok(n, c, x=""):
    print("OK  " if c else "FAIL", n, x, flush=True)
    if not c: schlecht.append(n)
knopf = "document.querySelector('.held [data-tu=haupt]')?.innerText"
try:
    ok("Erster Start, Anmeldung erscheint", warte("!!document.querySelector('#tor [data-tu=anmelden]')", 60), js("return [location.href, document.body.innerText.slice(0,300)]"))
    bild("1-anmeldung")
    js("""const id='11111111-1111-1111-1111-111111111111';localStorage['glutwerk-lang']='de';localStorage['glutwerk-device']=id;localStorage['glutwerk-name']='Pruefer';localStorage['glutwerk-glut']='6125';localStorage['glutwerk-glut-state']=JSON.stringify({login:new Date().toLocaleDateString('sv'),streak:3,welcomed:true});localStorage['glutwerk-accsync-'+id]=JSON.stringify({t:'abc',rev:0,b:{}});location.reload()""")
    ok("Startseite", warte("!!document.querySelector('.held h1')", 40)); pause(3); bild("2-start")
    ok("Spiele-Liste", (js("return document.querySelectorAll('.band .kachel').length") or 0) >= 9)
    for g in ["rummelgrab", "kammerwerk", "@Kiko-H-pft", "karten"]:
        js("const k=document.querySelector(`.kachel[data-id='${arguments[0]}']`);if(!k.classList.contains('an'))k.click()", g); pause(.6)
        js("document.querySelector('.held [data-tu=haupt]').click()")
        ok("installiert " + g, warte(knopf + ".includes('Spielen')", 90), js("return " + knopf))
        js("document.querySelector('.held [data-tu=haupt]').click()")
        S = None
        for _ in range(40):
            S = next((p for p in seiten() if "/_launcher/" not in p.url and "glut.localhost" in p.url), None)
            if S: break
            H.wait_for_timeout(300)
        ok("  Spielfenster offen", S is not None, [p.url for p in seiten()])
        if not S: continue
        jetzt = S; pause(9)
        print("  ", js("return [location.href, document.title, localStorage['glutwerk-name'], navigator.userAgent.slice(-40)]"), js("const c=document.createElement('canvas').getContext('webgl2');return c?'WebGL2 ok':'kein WebGL2'"))
        bild("3-" + g.strip("@"))
        r = jetzt.evaluate("(()=>{const T=window.__TAURI_INTERNALS__;return Promise.all(['installieren','stand','spielen','link_oeffnen','fenster','start'].map(b=>T.invoke(b,{id:'x',ids:[],sofort:false,titel:'',url:'https://github.com/foxy0561',aktion:'zu'}).then(()=>b+' ERLAUBT',()=>'gesperrt')))})()")
        ok("  Spiel darf keine Launcher-Befehle", isinstance(r, list) and all(x == "gesperrt" for x in r), r)
        js("addEventListener('pagehide',()=>localStorage.setItem('rummelgrab-test-'+location.pathname.length,'ja'))"); n = js("return location.pathname.length")
        bild("6-ohne-knopf-" + g.strip("@"))
        # so schließt ein eigener Beenden-Knopf im Hauptmenü das Spiel
        jetzt.evaluate("setTimeout(()=>window.close(),50)&&0")
        jetzt = H
        ok("  geschlossen", warte(knopf + ".includes('Spielen')", 10)); pause(.6)
        ok("  hat beim Schließen gespeichert", js(f"return localStorage['rummelgrab-test-{n}']") == "ja")
    js("document.querySelector('nav [data-id=laden]').click()"); pause(.8); bild("4-downloads")
    js("document.querySelector('nav [data-id=bib]').click()"); pause(.8); bild("5-bibliothek")
finally:
    app.kill(); print("Seiten am Ende:", len(seiten()))
print("Fehlgeschlagen:", schlecht); sys.exit(1 if schlecht else 0)
