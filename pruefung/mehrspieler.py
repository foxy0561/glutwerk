"""Spielt Rummelgrab zu zweit: einer im Launcher, einer im Browser (Edge) auf der echten Webseite, über den echten Vermittlungs-Server.
Läuft bei GitHub Actions nach windows.py (dann ist das Spiel schon installiert). Nur zur Anzeige: ein fremder Server darf den Bau nicht aufhalten."""
import os, subprocess, sys, time
sys.stdout.reconfigure(encoding="utf-8")
from playwright.sync_api import sync_playwright
EXE = os.path.abspath("src-tauri/target/release/glutwerk-launcher.exe"); LIVE = "https://foxy0561.github.io/glutwerk/rummelgrab/"
app = subprocess.Popen([EXE], env=dict(os.environ, GLUTWERK_DEVTOOLS="9222")); pw = sync_playwright().start(); br = None
# merkt sich die Verbindungen, damit man den gewählten Weg sieht
HAKEN = """if(!window.__pcs){window.__pcs=[];const O=window.RTCPeerConnection;window.RTCPeerConnection=function(...a){const p=new O(...a);__pcs.push(p);p.__k=[];p.addEventListener('icecandidate',e=>e.candidate&&p.__k.push(e.candidate.candidate.split(' ').slice(2,8).join(' ')));return p};window.RTCPeerConnection.prototype=O.prototype}"""
WEG = """async()=>{const r=[];for(const p of window.__pcs||[]){const s=[...(await p.getStats()).values()],w=s.find(x=>x.type=='candidate-pair'&&x.state=='succeeded'),c=i=>{const k=s.find(x=>x.id==i);return k?k.candidateType+'/'+k.protocol+' '+(k.address||'versteckt'):''};r.push({ice:p.iceConnectionState,weg:w?c(w.localCandidateId)+' -> '+c(w.remoteCandidateId):null,eigene:p.__k})}return r}"""
def schlaf(s):
    p = next((p for c in br.contexts for p in c.pages), None) if br else None
    try: p.wait_for_timeout(s * 1000)
    except Exception: time.sleep(s)
def seite(teil, ohne="###", s=60):
    global br
    for n in range(int(s * 2)):
        if not br or n % 10 == 9:
            try: br = pw.chromium.connect_over_cdp("http://127.0.0.1:9222")
            except Exception: time.sleep(1); continue
        for c in br.contexts:
            for p in c.pages:
                if teil in p.url and ohne not in p.url: return p
        schlaf(.5)
    return None
def raum(gast_oder_chef, p, code=""):
    p.evaluate(HAKEN); p.evaluate("document.querySelector('#mpb').click()")
    if gast_oder_chef == "chef":
        p.evaluate("document.querySelector('#mk').click()")
    else:
        p.evaluate("c=>{document.querySelector('#cd').value=c;document.querySelector('#jn').click()}", code)
    t = time.time()
    while time.time() - t < 22:
        p.wait_for_timeout(400)
        if not p.evaluate("document.querySelector('#lob').hidden"): return p.evaluate("document.querySelector('#code').textContent"), round(time.time() - t, 1)
        m = p.evaluate("document.querySelector('#mpm').textContent")
        if m and "Verbinde" not in m and "Connect" not in m: return "", m
    return "", "Zeit um"
liste = lambda p: p.evaluate("document.querySelector('#plist').innerText.replace(/\\n/g,' | ')")
edge = pw.chromium.launch(channel="msedge", headless=False)
def browser():
    c = edge.new_context(); c.add_init_script("window.RG_STOP=1;try{localStorage['glutwerk-name']='Test';localStorage['glutwerk-lang']='de'}catch(e){}"); p = c.new_page(); p.goto(LIVE, wait_until="commit", timeout=90000); p.wait_for_function("window.RG&&!document.querySelector('#load')", timeout=120000); p.wait_for_timeout(1500); return p
def launcher():
    H = seite("/_launcher/index.html"); H.wait_for_selector(".held h1", timeout=60000); H.wait_for_timeout(2000)
    S = seite("/rummelgrab/", s=1)
    if not S:
        H.evaluate("const k=document.querySelector(`.kachel[data-id='rummelgrab']`);if(!k.classList.contains('an'))k.click()"); H.wait_for_timeout(600); H.evaluate("document.querySelector('.held [data-tu=haupt]').click()"); S = seite("/rummelgrab/", s=40)
    S.wait_for_function("window.RG&&!document.querySelector('#load')", timeout=120000); S.evaluate("window.RG_STOP=1"); S.wait_for_timeout(1500); return S
schlecht = []
try:
    for name, chef, gast in [("Browser/Browser", browser, browser), ("Launcher ist Gastgeber", launcher, browser), ("Browser ist Gastgeber", browser, launcher)]:
        a, b = chef(), gast(); code, t1 = raum("chef", a); print(name, "| Raum:", code, t1)
        c2, t2 = raum("gast", b, code) if code else ("", "-"); gut = bool(c2); a.wait_for_timeout(1500)
        print("OK  " if gut else "FAIL", "MEHRSPIELER", name, t2, flush=True); schlecht += [] if gut else [name]
        print("   Gastgeber sieht:", liste(a)); print("   Gast sieht:", liste(b))
        print("   Weg Gastgeber:", a.evaluate(WEG)); print("   Weg Gast:", b.evaluate(WEG), flush=True)
        for p in (a, b):
            if "github.io" in p.url: p.context.close()
            else: p.evaluate("document.querySelector('#mpx').click()")
finally:
    app.kill(); edge.close()
print("Mehrspieler fehlgeschlagen:", schlecht); sys.exit(1 if schlecht else 0)
