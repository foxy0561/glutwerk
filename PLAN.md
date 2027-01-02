# Fahrplan Glutwerk Launcher

Gedächtnis der täglichen Aufgabe. Zuerst lesen, am Ende kurz ergänzen. Nichts Privates hineinschreiben, das Repo ist öffentlich.

## Feste Linie (von Foxy entschieden)
- Reiner Spiele-Launcher für den PC. Die Webseite bleibt Schaufenster und fürs Handy. Karten ist im Launcher ein normales Spiel.
- Anmeldung mit Name und Passwort ist Pflicht, der Fortschritt ist überall gleich.
- **Keine** eingeblendeten Knöpfe, Laschen oder Fenster über laufenden Spielen (0.1.1 hatte das, Foxy wollte es nicht). Beendet wird im Hauptmenü des Spiels.
- Selbst-Updates sind fertig eingebaut (`kern/selbst.rs`, `pruefung/selbst.py`) und seit 0.1.9 an: Jede neue Versionsnummer, die hier alle Tests besteht, landet von selbst bei allen Spielern. Also nur Geprüftes veröffentlichen. `src-tauri/schluessel.pub`, `kern/selbst.rs`, `werkzeug/` und die Signier-Schritte in `bauen.yml` nicht anfassen. Nie einen neuen Schlüssel erzeugen oder einen geheimen in den Zweig legen: Mit einem anderen Schlüssel nehmen die installierten Launcher kein Update mehr an.
- Jede Version bekommt einen Abschnitt in `NEUES.md` **und** `NEUES-en.md` (gleiche Versionen, sonst schlägt `npm test` fehl). Beides steht im Launcher unter „Neues im Launcher“.
- Downloads dürfen nie von vorn anfangen: Angefangenes liegt in `teile/` und `zustand.angefangen`, nur „Abbrechen“ wirft es weg (`verwerfen`).

## Offen
- [x] (0.1.8) Download-Abbruch beim Mondschein-Theater („timeout: connect“): längerer Verbindungsaufbau, Wiederholen mit Pausen, Ausweichen auf IPv4 und die zweite Adresse, schwierige Dateien am Ende einzeln, Fortsetzen an der Stelle. Ob es auf Foxys PC damit klappt, sagt er noch.
- [ ] Favoriten: Lieblingsspiele stehen vorne
- [x] (0.1.4) Spielzeit je Spiel auf der Detailseite (Daten stehen in `glutwerk-stats`)
- [x] (0.1.5) Bilder auf der Detailseite groß ansehen und durchblättern (`schau.ts`)
- [x] (0.1.7) Erfolge-Liste auf der Detailseite mit Pfeiltasten und Controller scrollen
- [x] (0.1.7) Bibliothek sortieren (`ordnung.ts`, Schlüssel `launcher-ordnung`, nur auf diesem PC)
- [x] (0.1.8) „Neues im Launcher“ (`neues.ts`, Texte aus `NEUES.md` und `NEUES-en.md`)
- [ ] Desktop-Verknüpfung pro Spiel
- [ ] Zufallsspiel-Knopf
- [ ] Freunde: sehen, wer online ist
- [ ] Eigenes Hintergrundbild aus den Spielen
- [ ] Bildschirmfotos mit Galerie

## Für Foxy
- Kiko Hüpft (eigenes Repo) lädt `erfolge.js`/`level.js` nicht. Im Launcher wird dort keine Spielzeit gezählt, deshalb zeigt die Detailseite dafür nur „Zuletzt auf diesem PC“ (`zeiten.ts`).
- Favoriten: `glutwerk-favoriten` braucht auf main eine Regel in `ZUSAMMEN` (`anmelden.js`), sonst gewinnt bei gleichzeitiger Änderung ein Gerät.

## Ideen-Speicher
- „Fast geschafft“: auf der Detailseite die nächsten leichten Erfolge oben zeigen
- Kachelgröße in der Bibliothek wählen (klein, mittel, groß)
- Suche auch über die Beschreibung und mit kleinen Tippfehlern

## Log
- 2026-12-30, 0.1.3: erste öffentliche Version, Melden-Knopf, Hinweis auf neue Launcher-Versionen, Esc schließt nur noch das oberste Fenster.
- 2026-12-30, 0.1.4: Spielzeit auf der Detailseite; behoben: abgeschnittene Beschreibung im kleinen Fenster, springende Schreibmarke in der Suche, verschwindende Nachfrage beim Deinstallieren.
- 2026-12-31, 0.1.5: große Bildansicht; behoben: Bibliothek vergisst die Stelle, Erfolge-Liste springt nach oben, Controller ändert keine Auswahlfelder und blättert hinter offenen Fenstern.
- 2027-01-01, 0.1.6: neueste Spiel-Version vor dem Start (`neuesteFassung`), Prüfung zu zweit auf Windows (`pruefung/mehrspieler.py`). Die Versionszahl im Hauptmenü der Spiele kommt von der Webseite (`fassung.js`).
- 2027-01-01, 0.1.7: Bibliothek sortieren; behoben: Pfeiltasten verstellten Auswahlfelder, Erfolge-Liste nur mit Maus, rechter Stick scrollte hinter Fenstern. Die Bilder-Prüfung zählt jetzt selbst, wie viele Bilder ein Spiel hat.
- 2027-01-02, 0.1.8: Downloads fortsetzen, pausieren, umsortieren (`schlange.ts`, `netz.rs: laden_in`), Internet-Ausfall wird abgewartet, „Neues im Launcher“.
- 2027-01-02, 0.1.9: Selbst-Updates mit Unterschrift (`kern/selbst.rs`), Schalter in den Optionen, Windows-Prüfung `pruefung/selbst.py`.
