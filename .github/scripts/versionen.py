"""
Glutwerk · Versionsnummern der Spiele
Schreibt <spiel>/version.js: Nummer = wie oft der Ordner des Spiels geändert wurde, Datum = letzte Änderung.
Die Datei gehört zum Spiel, deshalb zeigen Webseite und PC-Launcher bei gleichem Stand dieselbe Zahl (fassung.js).
Läuft automatisch über .github/workflows/updates.yml bei jedem Push.
"""
import os, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KEINE = {"admin", "datenschutz", "minecraft", "thyrvenna", "shots", "erfolge", "covers", "img"}
def git(*a): return subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True, check=True, env=dict(os.environ, TZ="Europe/Berlin")).stdout.strip()
def main():
    if git("rev-parse", "--is-shallow-repository") == "true": raise SystemExit("Braucht die ganze Geschichte (fetch-depth: 0)")
    for d in sorted(os.listdir(ROOT)):
        if d.startswith(".") or d in KEINE or not os.path.isfile(os.path.join(ROOT, d, "index.html")): continue
        # Notizen (*.md, plan.json) sind keine neue Version
        wo = ["--", d, f":(exclude){d}/version.js", f":(exclude,glob){d}/**/*.md", f":(exclude){d}/plan.json"]
        nr, tag = git("rev-list", "--count", "HEAD", *wo), git("log", "-1", "--format=%cd", "--date=format-local:%Y-%m-%d", *wo)
        t = 'window.GW_VERSION = {"nr": %s, "datum": "%s"};\n' % (nr, tag); f = os.path.join(ROOT, d, "version.js")
        if not os.path.exists(f) or open(f, encoding="utf8").read() != t:
            open(f, "w", encoding="utf8", newline="\n").write(t); print(d, nr, tag)
main()
