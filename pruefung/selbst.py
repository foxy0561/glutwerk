"""Spielt ein echtes Selbst-Update unter Windows durch: installieren, laden, prüfen, neu starten.
Der Schlüssel ist ein Wegwerf-Schlüssel nur für diesen Lauf, das Release kommt von einem eigenen kleinen Server."""
import glob, hashlib, http.server, json, os, shutil, subprocess, sys, tempfile, threading, time, urllib.request
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
V = json.load(open("package.json"))["version"]
SETUP = os.path.abspath(glob.glob(f"src-tauri/target/release/bundle/nsis/*_{V}_x64-setup.exe")[0])
PROBE = os.path.abspath("src-tauri/target/release/glutwerk-launcher.exe")
T = tempfile.mkdtemp(); KEY = os.path.join(T, "k.key"); NPX = shutil.which("npx")
klar = {k: v for k, v in os.environ.items() if not k.startswith("TAURI")}
subprocess.run([NPX, "tauri", "signer", "generate", "--ci", "-w", KEY], check=True, capture_output=True, env=klar)
DATEI = os.path.join(T, "Glutwerk-Setup.exe"); shutil.copy(SETUP, DATEI)
subprocess.run([NPX, "tauri", "signer", "sign", "-f", KEY, "-p", "", "--app-version", V, DATEI], check=True, capture_output=True, env=klar)
pub, sig = open(KEY + ".pub").read().strip(), open(DATEI + ".sig", "rb").read()
gesamt = open(DATEI, "rb").read(); A = "http://127.0.0.1:9555"; S = {"daten": gesamt}
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        art = "application/octet-stream"; code = 200
        if self.path.endswith("/releases/latest") and "foxy0561/glutwerk/" in self.path:
            b = json.dumps({"tag_name": f"launcher-v{V}", "assets": [{"name": n, "size": len(d), "browser_download_url": f"{A}/{n}"} for n, d in [("Glutwerk-Setup.exe", S["daten"]), ("Glutwerk-Setup.exe.sig", sig)]]}).encode(); art = "application/json"
        elif self.path == "/Glutwerk-Setup.exe": b = S["daten"]
        elif self.path == "/Glutwerk-Setup.exe.sig": b = sig
        else:
            try: b = urllib.request.urlopen(urllib.request.Request("https://api.github.com" + self.path, headers={"User-Agent": "pruefung"}), timeout=20).read(); art = "application/json"
            except Exception as e: b, code = str(e).encode(), 502
        self.send_response(code); self.send_header("Content-Type", art); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
threading.Thread(target=http.server.ThreadingHTTPServer(("127.0.0.1", 9555), H).serve_forever, daemon=True).start()
schlecht = []
def ok(n, c, x=""):
    print("OK  " if c else "FAIL", n, x, flush=True)
    if not c: schlecht.append(n)
def warte(f, s=60):
    e = time.time() + s
    while time.time() < e:
        try:
            if r := f(): return r
        except Exception: pass
        time.sleep(.5)
summe = lambda p: hashlib.sha256(open(p, "rb").read()).hexdigest()
laeuft = lambda: "glutwerk-launcher.exe" in subprocess.run("tasklist", capture_output=True, text=True, errors="replace").stdout.lower()
beenden = lambda: (subprocess.run("taskkill /F /T /IM glutwerk-launcher.exe", capture_output=True), time.sleep(2))
beenden()
subprocess.run([SETUP, "/S"], check=True)
ZIEL = warte(lambda: next(iter(glob.glob(os.path.join(os.environ["LOCALAPPDATA"], "*", "glutwerk-launcher.exe"))), None))
ok("installiert", bool(ZIEL), ZIEL); ECHT = summe(ZIEL); ok("echte Datei ist nicht die Probe", ECHT != summe(PROBE))
def alt():
    """Tut so, als wäre Version 0.0.1 installiert"""
    beenden(); shutil.copy(PROBE, ZIEL)
env = dict(os.environ, GLUTWERK_DEVTOOLS="9222", GLUTWERK_API=A, GLUTWERK_SCHLUESSEL=pub, GLUTWERK_VERSION="0.0.1")
ORD = [os.path.join(os.environ[x], "*", "spiele", "selbst") for x in ("APPDATA", "LOCALAPPDATA")]
def start(): return subprocess.Popen([ZIEL], env=env)
with sync_playwright() as pw:
    def seite():
        br = warte(lambda: pw.chromium.connect_over_cdp("http://127.0.0.1:9222"), 60)
        for _ in range(60):
            for c in br.contexts:
                for p in c.pages:
                    if "/_launcher/index.html" in p.url: return p
            time.sleep(1); br = pw.chromium.connect_over_cdp("http://127.0.0.1:9222")
    def konto(p):
        p.evaluate("""()=>{const id='11111111-1111-1111-1111-111111111111';localStorage['glutwerk-lang']='de';localStorage['glutwerk-device']=id;localStorage['glutwerk-name']='Pruefer';localStorage['glutwerk-glut-state']=JSON.stringify({login:new Date().toLocaleDateString('sv'),streak:3,welcomed:true});localStorage['glutwerk-accsync-'+id]=JSON.stringify({t:'abc',rev:0,b:{}});location.reload()}""")
        p.wait_for_selector(".held h1", timeout=60000)
    # 1. Verfälschte Datei: nicht annehmen, normal weiterlaufen
    alt(); S["daten"] = gesamt[:-1] + bytes([gesamt[-1] ^ 1]); start(); p = seite(); konto(p); p.wait_for_timeout(15000)
    ok("verfälschtes Update abgelehnt", p.locator("[data-tu=selbst]").count() == 0 and p.locator(".lneu [data-tu=link]").count() == 1, p.locator(".lneu").all_inner_texts())
    # 2. Echtes Update: laden, Knopf drücken, der neue Launcher kommt hoch
    S["daten"] = gesamt; p.reload(); p.wait_for_selector("[data-tu=selbst]", timeout=90000); ok("geladen und geprüft", V in p.inner_text(".lneu"), p.inner_text(".lneu"))
    os.makedirs("bilder", exist_ok=True); p.screenshot(path="bilder/selbst-update.png")
    ok("noch die alte Datei", summe(ZIEL) == summe(PROBE))
    try: p.click("[data-tu=selbst]")
    except Exception as e: print("  ", str(e)[:100])
ok("Knopf: neue Version installiert", warte(lambda: summe(ZIEL) == ECHT, 120)); ok("Knopf: startet von selbst wieder", warte(laeuft, 40)); time.sleep(8); ok("läuft weiter", laeuft())
# 3. Beim nächsten Start von selbst (die geprüfte Datei liegt noch da oder wird neu gelegt)
beenden(); o = [y for x in ORD for y in glob.glob(x)]; ok("Ablage gefunden", len(o) == 1); print("  Ablage", [(x, os.listdir(x)) for x in o])
alt()
def lege(versucht):
    """Geprüftes Update bereitlegen (der echte Launcher räumt es nach dem Installieren weg)"""
    for x in o:
        z = os.path.join(x, V); shutil.rmtree(z, ignore_errors=True); os.makedirs(z); shutil.copy(DATEI, z); open(os.path.join(z, "sig"), "wb").write(sig); open(os.path.join(x, "versucht"), "w").write(versucht)
lege("")
ok("vorher alt", summe(ZIEL) != ECHT); start(); ok("Start: neue Version installiert", warte(lambda: summe(ZIEL) == ECHT, 120)); ok("Start: läuft danach", warte(laeuft, 40))
# 4. Schon einmal versucht: nicht in einer Schleife hängen
alt(); lege(V); q = start(); time.sleep(15); ok("Update liegt noch da", all(os.path.exists(os.path.join(x, V, "Glutwerk-Setup.exe")) for x in o))
ok("kein zweiter Versuch von selbst", q.poll() is None and summe(ZIEL) == summe(PROBE))
beenden(); print("Fehlgeschlagen:", schlecht); sys.exit(bool(schlecht))
