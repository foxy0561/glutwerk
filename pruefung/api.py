"""Kleiner Umweg zur GitHub-API für die Prüfungen: Die Testrechner teilen sich ihre Adresse mit anderen und laufen sonst ins Anfragen-Limit.
Nutzt das kurzlebige Lese-Token des Laufs (GITHUB_TOKEN), der Launcher selbst sieht es nie."""
import http.server, os, threading, urllib.error, urllib.request
KOPF = ("Content-Type", "ETag", "X-RateLimit-Remaining")
def holen(pfad, kopf):
    h = {"User-Agent": "glutwerk-pruefung"}
    for k in ("Accept", "If-None-Match"):
        if kopf.get(k): h[k] = kopf[k]
    if t := os.environ.get("GITHUB_TOKEN"): h["Authorization"] = "Bearer " + t
    try:
        with urllib.request.urlopen(urllib.request.Request("https://api.github.com" + pfad, headers=h), timeout=30) as r: return r.status, r.headers, r.read()
    except urllib.error.HTTPError as e: return e.code, e.headers, e.read()
    except Exception as e: return 502, {}, str(e).encode()
class Api(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def antwort(self, code, kopf, b):
        self.send_response(code)
        for k in KOPF:
            if kopf.get(k): self.send_header(k, kopf[k])
        if code != 304: self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        if code != 304: self.wfile.write(b)
    def do_GET(self): self.antwort(*holen(self.path, self.headers))
def an(port, art=Api):
    threading.Thread(target=http.server.ThreadingHTTPServer(("127.0.0.1", port), art).serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{port}"
