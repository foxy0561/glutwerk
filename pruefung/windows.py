"""Startet die fertige Windows-Version, lädt echte Spiele und öffnet sie. Läuft bei GitHub Actions.
Das Konto ist erfunden, die Datenbank ist dabei gesperrt (hosts-Datei), es wird nichts gespeichert."""
import base64, json, os, subprocess, sys, time, urllib.request, urllib.error
from PIL import ImageGrab
sys.stdout.reconfigure(encoding="utf-8")
EXE = os.path.abspath("src-tauri/target/release/glutwerk-launcher.exe")
os.makedirs("bilder", exist_ok=True)
t = subprocess.Popen(["tauri-driver", "--port", "4444", "--native-driver", os.path.join(os.environ["EDGEWEBDRIVER"], "msedgedriver.exe")])
time.sleep(3)
def w(m, p, b=None):
    r = urllib.request.Request("http://127.0.0.1:4444" + p, method=m, data=json.dumps(b).encode() if b is not None else None, headers={"Content-Type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=60).read())["value"]
    except urllib.error.HTTPError as e: return {"FEHLER": e.read().decode()[:600]}
S = w("POST", "/session", {"capabilities": {"alwaysMatch": {"browserName": "wry", "tauri:options": {"application": EXE}}}})
print(str(S)[:500]); sid = S["sessionId"]
js = lambda c, *a: w("POST", f"/session/{sid}/execute/sync", {"script": c, "args": list(a)})
ajs = lambda c: w("POST", f"/session/{sid}/execute/async", {"script": c, "args": []})
def warte(c, s=20):
    e = time.time() + s
    while time.time() < e:
        r = js("return " + c)
        if r and not isinstance(r, dict): return r
        time.sleep(.4)
    return False
def bild(n):
    r = w("GET", f"/session/{sid}/screenshot")
    if isinstance(r, str): open(f"bilder/{n}.png", "wb").write(base64.b64decode(r))
    try: ImageGrab.grab().save(f"bilder/{n}-bildschirm.png")
    except Exception as e: print("kein Bildschirmfoto", e)
schlecht = []
def ok(n, c, x=""):
    print("OK  " if c else "FAIL", n, x, flush=True)
    if not c: schlecht.append(n)
knopf = "document.querySelector('.held [data-tu=haupt]')?.innerText"
try:
    ok("Erster Start, Anmeldung erscheint", warte("!!document.querySelector('#tor [data-tu=anmelden]')", 60), js("return [location.href, document.body.innerText.slice(0,300)]"))
    bild("1-anmeldung")
    js("""const id='11111111-1111-1111-1111-111111111111';localStorage['glutwerk-lang']='de';localStorage['glutwerk-device']=id;localStorage['glutwerk-name']='Pruefer';localStorage['glutwerk-glut']='6125';localStorage['glutwerk-glut-state']=JSON.stringify({login:new Date().toLocaleDateString('sv'),streak:3,welcomed:true});localStorage['glutwerk-accsync-'+id]=JSON.stringify({t:'abc',rev:0,b:{}});location.reload()""")
    ok("Startseite", warte("!!document.querySelector('.held h1')", 40)); time.sleep(3); bild("2-start")
    ok("Spiele-Liste", (js("return document.querySelectorAll('.band .kachel').length") or 0) >= 9)
    for g in ["rummelgrab", "kammerwerk", "@Kiko-H-pft", "karten"]:
        js("const k=document.querySelector(`.kachel[data-id='${arguments[0]}']`);if(!k.classList.contains('an'))k.click()", g); time.sleep(.6)
        js("document.querySelector('.held [data-tu=haupt]').click()")
        ok("installiert " + g, warte(knopf + ".includes('Spielen')", 90), js("return " + knopf))
        js("document.querySelector('.held [data-tu=haupt]').click()")
        H = []
        for _ in range(40):
            H = w("GET", f"/session/{sid}/window/handles")
            if isinstance(H, list) and len(H) > 1: break
            time.sleep(.3)
        ok("  Spielfenster offen", isinstance(H, list) and len(H) > 1, "")
        me = w("GET", f"/session/{sid}/window"); w("POST", f"/session/{sid}/window", {"handle": [x for x in H if x != me][0]}); time.sleep(9)
        print("  ", js("return [location.href, document.title, localStorage['glutwerk-name'], navigator.userAgent.slice(-40)]"), js("const c=document.createElement('canvas').getContext('webgl2');return c?'WebGL2 ok':'kein WebGL2'"))
        bild("3-" + g.strip("@"))
        r = ajs("const d=arguments[0];const T=window.__TAURI_INTERNALS__;Promise.all(['installieren','stand','spielen','link_oeffnen','fenster','start'].map(b=>T.invoke(b,{id:'x',ids:[],sofort:false,titel:'',url:'https://github.com/foxy0561',aktion:'zu'}).then(()=>b+' ERLAUBT',()=>'gesperrt'))).then(d)")
        ok("  Spiel darf keine Launcher-Befehle", isinstance(r, list) and all(x == "gesperrt" for x in r), r)
        js("addEventListener('pagehide',()=>localStorage.setItem('rummelgrab-test-'+location.pathname.length,'ja'))"); n = js("return location.pathname.length")
        w("POST", f"/session/{sid}/window", {"handle": me})
        js("window.__TAURI__.core.invoke('spiel_beenden')")
        ok("  geschlossen", warte(knopf + ".includes('Spielen')", 10)); time.sleep(.6)
        ok("  hat beim Schließen gespeichert", js(f"return localStorage['rummelgrab-test-{n}']") == "ja")
    js("document.querySelector('nav [data-id=laden]').click()"); time.sleep(.8); bild("4-downloads")
    js("document.querySelector('nav [data-id=bib]').click()"); time.sleep(.8); bild("5-bibliothek")
finally:
    w("DELETE", f"/session/{sid}"); t.kill()
print("Fehlgeschlagen:", schlecht); sys.exit(1 if schlecht else 0)
