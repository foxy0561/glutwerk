# Fahrplan Glutwerk Launcher

Gedächtnis der täglichen Aufgabe. Zuerst lesen, am Ende kurz ergänzen. Nichts Privates hineinschreiben, das Repo ist öffentlich.

## Feste Linie (von Foxy entschieden)
- Reiner Spiele-Launcher für den PC. Die Webseite bleibt Schaufenster und fürs Handy. Karten ist im Launcher ein normales Spiel.
- Anmeldung mit Name und Passwort ist Pflicht, der Fortschritt ist überall gleich.
- **Keine** eingeblendeten Knöpfe, Laschen oder Fenster über laufenden Spielen (0.1.1 hatte das, Foxy wollte es nicht). Beendet wird im Hauptmenü des Spiels.
- Keine Selbst-Updates ohne Foxys Schlüssel. Bis dahin nur der Hinweis „Launcher x.y.z ist da“.

## Offen
- [ ] **ZUERST (Foxy, 02.01.2027):** „Fünf Nächte im Mondschein-Theater“ lässt sich seit 01.01. nicht installieren/aktualisieren: `mondschein/img/figuren/motte/fluegel_links.png konnte nicht geladen werden: Keine Verbindung (timeout: connect)`. Die Datei ist in Ordnung (raw.githubusercontent.com liefert sie mit 200 in 0,3 s, 433 883 Bytes). Also liegt es am Laden im Launcher: Verbindungsaufbau scheitert 4× (10 s connect-Timeout, 6 gleichzeitig). Vorschlag: connect-Timeout auf 20–30 s, mehr Versuche mit wachsender Pause, fehlgeschlagene Dateien nicht sofort abbrechen, sondern am Ende noch einmal einzeln (ohne Parallelität) nachladen; bei „timeout: connect“ auch ohne `?v=` und über die andere Adresse probieren; im Fehlertext sagen, dass es an der Verbindung liegt und man „Erneut versuchen“ drücken kann (Knopf dafür). Nachstellen mit einem Test, der Verbindungen künstlich verzögert/abbricht.
- [ ] Favoriten: Lieblingsspiele stehen vorne
- [x] (0.1.4) Spielzeit je Spiel auf der Detailseite (Daten stehen in `glutwerk-stats`)
- [x] (0.1.5) Bilder auf der Detailseite groß ansehen und durchblättern (`schau.ts`)
- [x] (0.1.7) Erfolge-Liste auf der Detailseite mit Pfeiltasten und Controller scrollen
- [x] (0.1.7) Bibliothek sortieren (`ordnung.ts`, Schlüssel `launcher-ordnung`, nur auf diesem PC)
- [ ] „Was ist neu“ nach einem Launcher-Update (Text aus `NEUES.md`)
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
- „Was ist neu“ braucht auch englische Texte, `NEUES.md` ist nur Deutsch (z. B. `NEUES-en.md`)
- Suche auch über die Beschreibung und mit kleinen Tippfehlern
- Download-Reihenfolge ändern: „Als Nächstes laden“ in der Warteschlange

## Log
- 2026-12-30, 0.1.3: erste öffentliche Version, Melden-Knopf, Hinweis auf neue Launcher-Versionen, Esc schließt nur noch das oberste Fenster.
- 2026-12-30, 0.1.4: Spielzeit auf der Detailseite; behoben: abgeschnittene Beschreibung im kleinen Fenster, springende Schreibmarke in der Suche, verschwindende Nachfrage beim Deinstallieren.
- 2026-12-31, 0.1.5: große Bildansicht; behoben: Bibliothek vergisst die Stelle, Erfolge-Liste springt nach oben, Controller ändert keine Auswahlfelder und blättert hinter offenen Fenstern.
- 2027-01-01, 0.1.6: neueste Spiel-Version vor dem Start (`neuesteFassung`), Prüfung zu zweit auf Windows (`pruefung/mehrspieler.py`). Die Versionszahl im Hauptmenü der Spiele kommt von der Webseite (`fassung.js`).
- 2027-01-01, 0.1.7: Bibliothek sortieren; behoben: Pfeiltasten verstellten Auswahlfelder, Erfolge-Liste nur mit Maus, rechter Stick scrollte hinter Fenstern. Die Bilder-Prüfung zählt jetzt selbst, wie viele Bilder ein Spiel hat.
