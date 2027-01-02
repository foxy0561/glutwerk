# Glutwerk Launcher

Der PC-Launcher für alle Glutwerk-Spiele. Kern in **Rust** (Tauri), Oberfläche in **TypeScript, HTML und CSS**.

## Herunterladen (Windows)

[Glutwerk-Setup.exe](https://github.com/foxy0561/glutwerk/releases/latest/download/Glutwerk-Setup.exe) (immer die neueste Version).
Windows warnt beim ersten Start, weil die Datei nicht signiert ist: *Weitere Informationen* → *Trotzdem ausführen*.

## Neue Version herausbringen

1. Versionsnummer in `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` und `src-tauri/Cargo.lock` erhöhen.
2. In `NEUES.md` und `NEUES-en.md` oben einen Abschnitt `## x.y.z` mit kurzen Punkten für Spieler schreiben.
3. In den Zweig `launcher` pushen. GitHub baut und testet unter Windows; nur wenn alles besteht, entsteht das Release `launcher-vx.y.z`.

## Selbst bauen

Gebraucht: [Rust](https://rustup.rs), Node 22, unter Windows die „C++ Build Tools“ von Visual Studio.

```
npm ci
npm run ui            # Oberfläche bauen
npx tauri dev         # starten
npx tauri build       # Installer bauen
cargo test --manifest-path src-tauri/Cargo.toml
```

## Wie es funktioniert

- **Spiele-Liste:** kommt aus `GAMES` in der `index.html` der Webseite. Ein neues Spiel dort eintragen reicht, der Launcher kennt es dann auch.
  `url: "ordner/"` ist ein Browser-Spiel, `https://foxy0561.github.io/<Repo>/` ein Spiel mit eigenem Repo und
  `https://github.com/foxy0561/<Repo>/releases` ein echtes Windows-Programm (am besten als ZIP im Release).
- **Dateien:** liegen nach Prüfsumme in `dateien/`. Ein Update lädt nur geänderte Dateien, die letzten 2 Versionen bleiben erhalten.
- **Spielen:** Ein eingebauter Mini-Server (`glut://`, unter Windows `http://glut.localhost`) liefert die Dateien unter denselben Pfaden wie die Webseite.
  Schriften und Bibliotheken fremder Dienste werden mitgespeichert, deshalb geht alles offline.
- **Konto:** benutzt `anmelden.js`, `konto.js`, `level.js`, `shop.js` … direkt von der Webseite. Änderungen dort wirken auch hier.
  Wer dort Funktionen umbenennt (`GlutwerkLogin`, `GlutwerkEinst.konten`, `GlutwerkProfil`), muss `ui/src/konto.ts` prüfen.
- **Rechte:** Das Spielfenster darf nur Vollbild umschalten und sich schließen (`src-tauri/capabilities/`).

| Ordner | Inhalt |
|---|---|
| `src-tauri/src/kern/` | Download, Updates, Reparieren, Server (ohne Fenster, mit Tests) |
| `src-tauri/src/lib.rs` | Fenster und Befehle |
| `src-tauri/src/spiel.js` | läuft in jedem Spielfenster (F11, Glut pro Minute) |
| `ui/src/` | Oberfläche |
| `pruefung/windows.py` | Probelauf auf echtem Windows bei GitHub |
| `pruefung/oberflaeche.py` | Schnelltest der Oberfläche ohne Windows, macht Bilder |

## Noch offen

- Launcher aktualisiert sich selbst: eingebaut, wird aktiv, sobald `src-tauri/schluessel.pub` gefüllt ist.
  Foxy führt dafür einmal `werkzeug/Glutwerk-Schluessel-erstellen.ps1` aus (geheimer Teil nur als GitHub-Secret `LAUNCHER_SCHLUESSEL`).
  Die Setup-Datei wird beim Release unterschrieben, der Launcher nimmt nur Dateien mit passender Unterschrift und Versionsnummer.
- Eigenes Repo `glutwerk-launcher` statt des Zweigs `launcher`
