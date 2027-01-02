# Update-Log (tägliche Aufgabe)

## 2027-01-02 – Schwerpunkt A (Foxys Welt auf dem Handy)
- Keine Codeänderung nötig. Foxys Welt (390 px): alle 7 Bereichs-Knöpfe (Foxys Weg, Magie/Seewege, Reiche/Grenzen, Völker/Zirkel, Verborgenes/Bewegung, Kreaturen/Lebenszeit, Legende) durchgeklickt: kein Seitenüberlauf, keine Skriptfehler, Screenshots (Kopf, Karte, Ortskarte) ok. Weihnachts-Schnee läuft noch bis 6.1. und stört nichts.
- Hinweis zum Testen: In der Sandbox hängt `page.screenshot` ohne `animations:'disabled'` und ohne gesperrte externe Hosts (`page.route` für alles außer localhost); Playwright-Chromium (ohne `executablePath`) funktioniert, `/usr/bin/google-chrome` hängt.
- Offen: Inhalt der einzelnen Bereiche nur auf Überlauf geprüft, nicht Text für Text gelesen; Letzter Dreh Spielphase weiter offen.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Letzter Dreh: Spielphase (Drehen, Einsatz, Tod) auf dem Handy testen (A).
2. Klarwasser oder Mondschein: `__gwMiss` im Spiel durchklicken (A).
3. Weitere CSS-`content:`-Texte in anderen Spielen auf deutsche Reste prüfen (A).
4. Weihnachts-Deko nach dem 6.1. prüfen: Banner/Knopf 🎄 verschwinden sauber (A).

## 2027-01-01 – Schwerpunkt A (Neujahr-Deko, Letzter Dreh Englisch)
- Neujahr-Feuerwerk (`events.js`, Datum per `page.clock` auf 1.1.2027): Thema `ev-feuerwerk` aktiv, kein Überlauf, keine Skriptfehler auf 390 und 1366 px, Screenshots ok.
- `letzter-dreh/index.html`: Das Schild „LAUTSPRECHER“ über den Sprechertexten (CSS-`::before`) blieb auf Englisch deutsch, jetzt „LOUDSPEAKER“ über `html[lang="en"]`.
- Getestet: Letzter Dreh auf 390 px (EN) bis zur Kassierer-Ansprache, keine Skriptfehler. Slot-Phase und Tod weiter nicht durchgespielt.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Letzter Dreh: Spielphase (Drehen, Einsatz, Tod) auf dem Handy testen (A).
2. Klarwasser oder Mondschein: `__gwMiss` im Spiel durchklicken (A).
3. Foxys Welt: Tabs (Magie, Reiche, Völker …) auf dem Handy durchklicken (A).
4. Weitere CSS-`content:`-Texte in anderen Spielen auf deutsche Reste prüfen (A).

## 2026-12-31 – Schwerpunkt B (Shop: Fokus bleibt nach dem Neuzeichnen)
- `shop.js` (`render`): Der Tastaturfokus bleibt nach Vorschau, Kauf-Bestätigung, Tab-Wechsel usw. auf dem bedienten Knopf (wird über sein `data-`Attribut wiedergefunden; nach dem Kauf springt er auf „Ausrüsten“, sonst auf den aktiven Tab).
- Getestet auf 1366 und 390 px (Supabase/Fonts gesperrt), Startseite und Karten-Tab: Vorschau, Kaufen (2 Klicks per Enter), Tab-Wechsel; keine Skriptfehler.
- Offen: Letzter Dreh (Slot/Tod) und Foxys Welt Tabs auf dem Handy noch nicht durchgeklickt.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Letzter Dreh: Spielphase (Drehen, Einsatz, Tod) auf dem Handy testen (A).
2. Klarwasser oder Mondschein: `__gwMiss` im Spiel durchklicken (A).
3. Foxys Welt: Tabs (Magie, Reiche, Völker …) auf dem Handy durchklicken (A).
4. Neujahr: Feuerwerk-Deko (`events.js`) am 31.12./1.1. auf dem Handy prüfen (A).

## 2026-12-30 – Schwerpunkt A (Letzter Dreh auf dem Handy, Kammerwerk-Check)
- Keine Codeänderung nötig. Letzter Dreh (390 und 1366 px, DE und EN): Titel, Menü, Einstieg „Aufwachen“ durchgeklickt, kein Seitenüberlauf, keine Skriptfehler, `__gwMiss` leer. Kammerwerk bindet `lang.js`, `uebersetzer.js` und `en.js` bereits ein (die Idee „lang.js einbinden“ war veraltet und ist erledigt).
- Offen: Letzter Dreh nur bis zum Anfang der Geschichte gespielt, Slot-Maschine und Tod nicht durchgespielt.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Letzter Dreh: Spielphase (Drehen, Einsatz, Tod) auf dem Handy testen (A).
2. Klarwasser oder Mondschein: `__gwMiss` im Spiel durchklicken (A).
3. Foxys Welt: Tabs (Magie, Reiche, Völker …) auf dem Handy durchklicken (A).
4. Shop: Fokus nach dem Neuzeichnen auf dem bedienten Knopf halten (B).

## 2026-12-29 – Schwerpunkt B (Shop-Fenster: Tastatur und Fokus)
- `shop.js`: Tab bleibt im Shop-Fenster (Umschalt+Tab ebenso), Fokus springt beim Öffnen auf „Schließen“ und kehrt beim Schließen zum 🛍️-Knopf zurück, Fenster hat einen Namen für Screenreader, sichtbarer Fokusrahmen.
- Getestet im Karten-Tab auf 1366 und 390 px (Supabase/Fonts gesperrt): 30× Tab bleibt im Fenster, Escape schließt, Fokus zurück, keine Skriptfehler.
- Offen: Nach Kauf/Tab-Wechsel wird der Inhalt neu gezeichnet, der Fokus fällt dann auf die Seite zurück (bleibt aber im Fenster, sobald man Tab drückt).

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Kammerwerk: lang.js einbinden und Texte übersetzen.
2. Letzter Dreh: im laufenden Spiel auf dem Handy Fehler suchen (A).
3. Klarwasser oder Mondschein: `__gwMiss` im Spiel durchklicken (A).
4. Foxys Welt: Tabs auf dem Handy durchklicken (A).
5. Shop: Fokus nach dem Neuzeichnen auf dem bedienten Knopf halten (B).

## 2026-12-28 – Schwerpunkt B (Profilbild-Raster per Pfeiltasten)
- `profil.js` (`picker`): Pfeiltasten, Pos1 und Ende bewegen den Fokus im Profilbild-Raster (Hoch/Runter springt eine Reihe, Spaltenzahl wird aus dem Layout gelesen); Enter/Leertaste wählt wie bisher. Gilt in Willkommens-Fenster, Startseite und Einstellungen.
- Getestet auf 1366 und 390 px (Supabase/Fonts gesperrt): Links/Rechts/Hoch/Runter/Pos1/Ende, keine Skriptfehler. Mehrzeiliges Raster (mit gekauften Bildern) nicht getestet, Logik nutzt `offsetTop`.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Kammerwerk: lang.js einbinden und Texte übersetzen.
2. Letzter Dreh: im laufenden Spiel auf dem Handy Fehler suchen (A).
3. Klarwasser oder Mondschein: `__gwMiss` im Spiel durchklicken (A).
4. Foxys Welt: Tabs (Magie, Reiche, Völker …) auf dem Handy durchklicken (A).
5. Shop-Fenster: Tastatur/Fokus-Falle prüfen (B).

## 2026-12-27 – Schwerpunkt A (Karten-Tab und Foxys Welt auf dem Handy)
- `karten/index.html`: In der Set-Liste (Handy, 390 px) liefen die Fortschrittsbalken bei langen Set-Namen über den Rand und verdeckten den Pfeil rechts. `.setbar` darf jetzt schrumpfen (`min-width:24px`, `flex:0 1 auto`).
- Geprüft: Seitenfuß im Karten-Tab wird vom Melden-Knopf nicht überdeckt (Text steht links davon). Foxys Welt: unten liegt der DE/EN-Schalter über dem Melden-Knopf, nichts verdeckt.
- Getestet auf 390 und 1366 px (Supabase/Fonts gesperrt): Startseite und Karten ohne Skriptfehler, kein Seitenüberlauf, Screenshot nach Fix geprüft.
- Offen: Foxys Welt nur oberflächlich (Kopf und Unterteil), Rest nicht durchgeklickt.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Kammerwerk: lang.js einbinden und Texte übersetzen.
2. Letzter Dreh: im laufenden Spiel auf dem Handy Fehler suchen (A).
3. Klarwasser oder Mondschein: `__gwMiss` im Spiel durchklicken (A).
4. Profilbild-Raster: Pfeiltasten zum Wechseln (B).
5. Foxys Welt: Tabs (Magie, Reiche, Völker …) auf dem Handy durchklicken (A).

## 2026-12-26 – Schwerpunkt A (Minecraft-Tab auf dem Handy)
- `minecraft/index.html`: Der Melden-Knopf unten rechts verdeckte auf dem Handy den Link „Alle Versionen auf GitHub“ im Seitenfuß. Footer hat jetzt unten 96 px Abstand.
- Getestet auf 390 und 1366 px (Supabase gesperrt): Launcher- und Mods-Tab, ganz nach unten gescrollt, Screenshot geprüft, keine Skriptfehler, kein Seitenüberlauf.
- Offen: Karten-Tab und Foxys Welt nicht auf dieselbe Fuß-Überdeckung geprüft.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Karten-Tab und Foxys Welt: Seitenfuß auf Handy gegen den Melden-Knopf prüfen (A).
2. Kammerwerk: lang.js einbinden und Texte übersetzen.
3. Letzter Dreh: im laufenden Spiel auf dem Handy Fehler suchen (A).
4. Klarwasser oder Mondschein: `__gwMiss` im Spiel durchklicken (A).
5. Profilbild-Raster: Pfeiltasten zum Wechseln (B).

## 2026-12-25 – Schwerpunkt A/B (Foxys Welt: Sprache und Knopf-Überlappung)
- `thyrvenna/index.html`: Die Kopfleiste (Spiele, Karten, Foxys Welt) blieb auf Englisch deutsch (`I18N` ergänzt). Ohne eigene Wahl (`thyrv-lang`) folgt Foxys Welt jetzt der Glutwerk-Sprache (`glutwerk-lang`). Der DE/EN-Schalter lag unter dem Melden-Knopf und war nicht klickbar (PC und Handy): jetzt 62 px höher. Änderungen auch in der eingebetteten Quellkopie (`pagesrc`) nachgezogen.
- Getestet auf 1366 und 390 px (Supabase gesperrt): DE/EN-Wechsel per Klick, Screenshot, Startseite/Karten/Foxys Welt ohne Skriptfehler.
- Offen: Rest der Seite hat weiter eigene Übersetzung (nicht durchgeprüft).

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Kammerwerk: lang.js einbinden und Texte übersetzen.
2. Letzter Dreh: im laufenden Spiel auf dem Handy Fehler suchen (A).
3. Klarwasser oder Mondschein: `__gwMiss` im Spiel durchklicken (A).
4. Profilbild-Raster: Pfeiltasten zum Wechseln (B).
5. Minecraft-Tab auf Handy auf Überlappung mit dem Melden-Knopf prüfen (A).

## 2026-12-24 – Schwerpunkt B/A (Tastatur: Profilbild-Auswahl; Letzter Dreh Handy)
- `profil.js`: Profilbild-Auswahl (`picker`) behält nach Auswahl per Tastatur (Enter/Leertaste) den Fokus auf dem gewählten Bild (vorher sprang er weg, weil das Raster neu gezeichnet wird). Per Tab waren die Bilder schon erreichbar (die Notiz von gestern war zu pessimistisch).
- Getestet auf 1366 und 390 px (Supabase gesperrt): Tab-Reihenfolge Bilder → Name, Enter wählt und hält den Fokus, keine Skriptfehler. Letzter Dreh (Titelbild, DE/EN, 390 und 1366 px): kein Überlauf, keine Fehler, keine Lücken.
- Offen: Im laufenden Letzter Dreh nicht durchgespielt.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Foxys Welt: Kopfleiste mit lang.js übersetzen.
2. Kammerwerk: lang.js einbinden und Texte übersetzen.
3. Letzter Dreh: im laufenden Spiel auf dem Handy Fehler suchen (A).
4. Klarwasser oder Mondschein: `__gwMiss` im Spiel durchklicken (A).
5. Profilbild-Raster: Pfeiltasten zum Wechseln (B).

## 2026-12-23 – Schwerpunkt B (Tastatur: Willkommens-Fenster, Tagesbonus)
- `profil.js`: neue gemeinsame Funktion `GlutwerkProfil.fangen(fenster, name, esc)` (Tab bleibt im Fenster, Fokus kehrt zurück, Name für Screenreader, optional Esc). Willkommens-Fenster nutzt sie (bleibt weiterhin nicht wegklickbar).
- `daily.js`: Tagesbonus-Fenster hat Dialog-Rolle, Fokus auf dem ersten Knopf, Tab bleibt im Fenster, Esc schließt.
- Getestet auf 1366 und 390 px (Supabase gesperrt): Tab-Durchlauf bleibt im Fenster, Name eingeben → Tagesbonus erscheint, Esc schließt, Karten-Tab zeigt den Bonus; keine Skriptfehler.
- Offen: Profilbild-Auswahl im Willkommens-Fenster ist per Tab nicht erreichbar (nur 4 Fokus-Ziele).

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Profilbild-Auswahl (`picker` in `profil.js`) per Tastatur bedienbar machen (B).
2. Foxys Welt: Kopfleiste mit lang.js übersetzen.
3. Kammerwerk: lang.js einbinden und Texte übersetzen.
4. Letzter Dreh: im laufenden Spiel auf dem Handy Fehler suchen (A).
5. Klarwasser oder Mondschein: `__gwMiss` im Spiel durchklicken (A).

## 2026-12-22 – Schwerpunkt C (Kammerwerk-Erfolge)
- Kammerwerk hatte nur 3 Erfolge. Neu in `erfolge.js`: „Ersatz bereitgestellt“ (geheim, leicht, einmal aufgelöst werden), „Saubere Arbeit“ (mittel, 5 Kammern in Folge ohne Tod), „Testreihe abgeschlossen“ (schwer, letzte Kammer per Aufzug verlassen), mit `name_en`/`desc_en`. Im Spiel nur drei Zeilen (`erf(...)` in `die()` und `startRide()`), Speicherformat unverändert.
- Getestet: Skript-Syntax geprüft; Erfolgs-Meldung und Erfolge-Seite auf 1366 und 390 px (3 neue Erfolge werden freigeschaltet, keine Skriptfehler). Das Spiel selbst startet im Container nicht (three.js per CDN gesperrt), die neuen Zeilen sind daher nicht im echten Spiel durchgespielt.
- Offen: Kammerwerk hat noch keine lang.js-Einbindung.

### Für Foxy
- Bitte kurz im Kammerwerk einmal sterben und eine Kammer schaffen, um die neuen Erfolge im echten Spiel zu bestätigen.

### Ideen für kommende Tage
1. Willkommens-Fenster (`profil.js`) und Tagesbonus-Fenster (`daily.js`) auf Tastatur/Fokus prüfen (B).
2. Foxys Welt: Kopfleiste mit lang.js übersetzen.
3. Kammerwerk: lang.js einbinden und Texte übersetzen.
4. Letzter Dreh: im laufenden Spiel auf dem Handy Fehler suchen (A).
5. Klarwasser oder Mondschein: `__gwMiss` im Spiel durchklicken (A).

## 2026-12-21 – Schwerpunkt A (Fehler suchen: Ameisenbau und Letzter Dreh auf PC/Handy)
- Ameisenbau: auf Englisch standen drei Texte noch auf Deutsch („Grab dir eine Kolonie unter der Erde“ auf dem Titelbild, „An“ bei „Rote Kolonie“, Tooltip „Sammel-Reichweite in Feldern“) und „Ton: an“ im Menü; jetzt in `ameisenbau/en.js` ergänzt.
- Getestet: Ameisenbau und Letzter Dreh auf 1366 und 390 px ohne Überlauf und ohne Skriptfehler, Ameisenbau bis zur Artenwahl auf dem Handy durchgeklickt, `__gwMiss` geprüft (Rest sind Zahlen/Lateinnamen/Maße). Letzter Dreh Titelbild ohne Lücken.
- Offen: Ameisenbau-Maße („2,6 × 4,2 m“) nutzen deutsches Komma auch auf Englisch (nur Kosmetik).

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Willkommens-Fenster (`profil.js`) und Tagesbonus-Fenster (`daily.js`) auf Tastatur/Fokus prüfen (B).
2. Foxys Welt: Kopfleiste mit lang.js übersetzen.
3. Kammerwerk: lang.js einbinden und Texte übersetzen.
4. Letzter Dreh: im laufenden Spiel auf dem Handy Fehler suchen (A).
5. Klarwasser oder Mondschein: `__gwMiss` im Spiel durchklicken (A).

## 2026-12-20 – Schwerpunkt B (Tastatur: Konto-Nachrichten, Namens-Fenster)
- `konto.js`: Nachrichten-Fenster von Foxy und Pflicht-Namensfenster: Tab/Umschalt+Tab bleibt im Fenster, Fokus kehrt danach zurück, Fenster haben einen Namen für Screenreader (Deutsch/Englisch).
- Getestet (Supabase-Antworten per Playwright simuliert): Karten-Tab auf 1366 und 390 px, 2 Nachrichten nacheinander per Tastatur bestätigt, Namensfenster bleibt offen (nicht wegklickbar), keine Skriptfehler.
- Offen: Willkommens-Fenster (`profil.js`) noch nicht auf Fokus geprüft.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Willkommens-Fenster (`profil.js`) und Tagesbonus-Fenster (`daily.js`) auf Tastatur/Fokus prüfen (B).
2. Foxys Welt: Kopfleiste mit lang.js übersetzen.
3. Riftward: Menü-Texte schrittweise mit lang.js übersetzen.
4. Kammerwerk: lang.js einbinden.
5. Ameisenbau oder Letzter Dreh: Fehlersuche auf dem Handy (A).

## 2026-12-19 – Schwerpunkt C (Shardfall-Erfolge)
- Shardfall: 3 neue Erfolge in `erfolge.js` (Auslöscher, 1.000 Gegner, mittel; Breites Arsenal, alle 7 Turmarten in einem Run, mittel; Undurchdringlich, 25 Türme gleichzeitig, schwer). Sie lesen nur bereits vorhandene Spiel-Erfolge aus `shardfall.save.v1`; Spielcode und Speicherformat unverändert; mit `name_en`/`desc_en`.
- Getestet: Erfolge-Seite auf 1366 und 390 px mit gesetztem Spielstand: 2 richtige Erfolge freigeschaltet (+120 Glut), dritter bleibt zu, keine Skriptfehler.
- Offen: nichts Neues.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Foxys Welt: Kopfleiste mit lang.js übersetzen (B).
2. Riftward: Menü- und Hauptbildschirm-Texte schrittweise mit lang.js übersetzen.
3. Kammerwerk: lang.js einbinden und Texte übersetzen.
4. Konto-Nachrichten-Fenster (`konto.js`) und Willkommens-Fenster (`profil.js`) auf Tastatur/Fokus prüfen.
5. Ameisenbau oder Letzter Dreh: Fehlersuche auf dem Handy (A).

## 2026-12-18 – Schwerpunkt A (Fehler suchen: Kopfleiste auf PC/Tablet/Handy)
- Behoben: Seit Freunde-, Events- und Zahnrad-Knopf in der Leiste sitzen, ragte sie auf der Startseite bei 1366 px um 86 px über den Rand (Zahnrad nicht erreichbar, bei 1024 px 428 px). Startseite: engere Abstände unter 1500 px, Launcher-Knopf nur als Symbol, Suche schrumpft; unter 1150 px rutscht die Tab-Leiste in eine zweite Zeile.
- Behoben: Karten, Minecraft, Erfolge und Foxys Welt liefen bei Tablet-Breite (641–1000 px) ebenfalls über; Tabs rutschen jetzt in eine zweite Zeile. Foxys Welt auf dem Handy (390 px): Freunde- und Zahnrad-Knopf waren aus dem Bild geschoben, Tabs brechen jetzt um wie auf den anderen Seiten.
- Getestet: alle 16 Seiten auf 1366 und 390 px ohne Überlauf und ohne Skriptfehler; Startseite, Karten, Minecraft, Foxys Welt, Erfolge zusätzlich auf 1920/1500/1280/1024/768/641/320 px, Screenshots geprüft.
- Offen: Foxys Welt hat keine Sprachumschaltung per lang.js (Leiste bleibt auf Deutsch).

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Shardfall: kleine Komfortfunktion oder Erfolg (C).
2. Foxys Welt: Kopfleiste mit lang.js übersetzen (Spiele/Karten/Foxys Welt).
3. Riftward: Menü- und Hauptbildschirm-Texte schrittweise mit lang.js übersetzen.
4. Kammerwerk: lang.js einbinden und Texte übersetzen.
5. Konto-Nachrichten-Fenster (`konto.js`) und Willkommens-Fenster (`profil.js`) auf Tastatur/Fokus prüfen.

## 2026-12-17 – Schwerpunkt B (Tastatur: Melden-Fenster)
- Melden-Fenster (`melden.js`): Tab/Umschalt+Tab bleibt im Fenster, Fokus kehrt beim Schließen zum Melden-Knopf zurück, nach dem Senden springt der Fokus auf „Weiterspielen“, Fenster hat einen Namen für Screenreader (Deutsch/Englisch).
- Getestet: Karten-Tab und Startseite auf 1366 und 390 px, 8× Tab / 8× Umschalt+Tab bleibt im Fenster, Escape schließt, Fokus zurück, keine Skriptfehler. Senden selbst nicht testbar (Supabase im Container gesperrt).
- Offen: Konto-Nachrichten-Fenster (`konto.js`) noch nicht auf Fokus geprüft.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Shardfall: kleine Komfortfunktion oder Erfolg (C).
2. Riftward: Menü- und Hauptbildschirm-Texte schrittweise mit lang.js übersetzen.
3. Kammerwerk: lang.js einbinden und Texte übersetzen.
4. Konto-Nachrichten-Fenster (`konto.js`) und Willkommens-Fenster (`profil.js`) auf Tastatur/Fokus prüfen.

## 2026-12-16 – Schwerpunkt C (Klarwasser-Erfolge)
- Klarwasser: 3 neue Erfolge in `erfolge.js` (Grüner Daumen, 15 Pflanzen, mittel; Klares Wasser, 10 Wasserwechsel, mittel; Futtermeister, 100× füttern, schwer), lesen nur vorhandene Werte aus `klarwasser-v1` (`st.planted/wc/fed`), Spielcode und Speicherformat unverändert; mit `name_en`/`desc_en`.
- Getestet: Erfolge-Seite auf 1366 und 390 px mit gesetztem Spielstand: richtige Erfolge freigeschaltet (+210 Glut), nicht erreichter bleibt zu, keine Skriptfehler.
- Offen: Klarwasser-Info-Text auf der Startseite nennt weiter nur „13 Ziele“ (stimmt weiterhin).

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Shardfall: kleine Komfortfunktion oder Erfolg (C).
2. Riftward: Menü- und Hauptbildschirm-Texte schrittweise mit lang.js übersetzen.
3. Kammerwerk: lang.js einbinden und Texte übersetzen.
4. Melden-Fenster (`melden.js`) und Konto-Nachrichten-Fenster auf Tastatur/Fokus prüfen.

## 2026-12-15 – Schwerpunkt B (Tastatur: Freunde, Adventskalender)
- Freunde- und Adventskalender-Fenster: Tab bleibt im Fenster (Umschalt+Tab ebenso), Fokus kehrt beim Schließen zum Knopf zurück, Kalender setzt den Fokus beim Öffnen auf „Schließen“, Fenster haben einen Namen für Screenreader.
- Getestet: Karten-Tab auf 1366 und 390 px, 25× Tab / 5× Umschalt+Tab bleibt im Fenster, Escape schließt, Fokus zurück, keine Skriptfehler (Supabase im Container gesperrt).
- Offen: Tab innerhalb des Erfolge-iframes ist nicht abgefangen.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Neuer Erfolg oder kleine Komfortfunktion für Klarwasser oder Shardfall (C).
2. Riftward: Menü- und Hauptbildschirm-Texte schrittweise mit lang.js übersetzen.
3. Kammerwerk: lang.js einbinden und Texte übersetzen.
4. Melden-Fenster (`melden.js`) und Konto-Nachrichten-Fenster auf Tastatur/Fokus prüfen.

## 2026-12-14 – Schwerpunkt B (Tastatur: Spiel-Übersicht, Erfolge-Fenster)
- Spiel-Übersicht (`openInfo`): Tab bleibt jetzt im Fenster (vorher wanderte der Fokus nach 2 Tab-Schritten hinter das Fenster). Erfolge-Fenster: Fokus springt auf „Schließen“, kehrt beim Schließen zum Auslöser zurück, Dialog-Rolle + Name (Deutsch/Englisch).
- Getestet: Startseite 1366 und 390 px, 8× Tab / 3× Umschalt+Tab bleibt im Info-Fenster, Escape gibt Fokus an Karte zurück, Erfolge-Fenster Fokus auf Schließen, keine Konsolenfehler. Karten-Tab nicht geändert.
- Offen: Tab innerhalb des Erfolge-iframes ist nicht abgefangen (Iframe ist ein eigenes Dokument).

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Neuer Erfolg oder kleine Komfortfunktion für Klarwasser oder Shardfall (C).
2. Riftward: Menü- und Hauptbildschirm-Texte schrittweise mit lang.js übersetzen (nur Menüs).
3. Kammerwerk: lang.js einbinden und Texte übersetzen.
4. Freunde-/Events-Fenster auf Tastatur und Fokus prüfen.

## 2026-12-13 – Schwerpunkt B (Einstellungen, Tastatur)
- Einstellungen-Fenster: Fokus springt beim Öffnen auf „Schließen“, Tab bleibt im Fenster (Umschalt+Tab ebenso), nach dem Schließen kehrt der Fokus zum Zahnrad zurück, sichtbarer Fokusrahmen, Schalter/Regler haben Namen für Screenreader (Deutsch/Englisch).
- Getestet: Startseite und Karten-Tab auf 1366 und 390 px, 30× Tab bleibt im Fenster, Escape schließt, Fokus zurück, keine Konsolenfehler. Startseite hatte keine unbeschrifteten Knöpfe/Links.
- Bewusst nicht: Riftward ist eine 590-KB-Datei komplett auf Deutsch ohne lang.js – Übersetzung zu groß für einen Tag; Chronicles hat eigene Sprachlogik.
- Offen: Daily-Bonus-Fenster (`dl-wrap`) liegt über dem Zahnrad, bis es geschlossen ist (gewollt).

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Neuer Erfolg oder kleine Komfortfunktion für Klarwasser oder Shardfall (C).
2. Riftward: Menü- und Hauptbildschirm-Texte schrittweise mit lang.js übersetzen (nur Menüs).
3. Kammerwerk: lang.js einbinden und Texte übersetzen.
4. Fokus-/Tastaturprüfung für Erfolge-Fenster und Spiel-Übersicht (`openInfo`).

## 2026-12-12 – Schwerpunkt A/B (Kammerwerk)
- Kammerwerk: freundliche Meldung mit „Neu laden“-Knopf (Deutsch/Englisch), wenn three.js nicht lädt; vorher Skriptfehler und leerer Bildschirm.
- Getestet: Kammerwerk auf 390 px ohne CDN: Meldung erscheint, keine Skriptfehler. Mit CDN nicht testbar (Container gesperrt), Spielcode unverändert bis auf Frühausstieg.
- Offen: Kammerwerk nutzt lang.js nicht (Sprache nur per Browsersprache in der Meldung).

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Einstellungen/Startseite auf Handy: Tastatur- und Fokusreihenfolge prüfen (B).
2. Neuer Erfolg oder kleine Komfortfunktion für Klarwasser oder Shardfall (C).
3. Englisch-Lücken in Chronicles/Riftward mit lang.js abgleichen.
4. Kammerwerk: lang.js einbinden und Texte übersetzen.

## 2026-12-11 – Schwerpunkt A (Fehler suchen)
- Alle Seiten auf PC (1366x860) und Handy (390x844) geöffnet: keine Skriptfehler, kein Seitenüberlauf außer Ameisenbau.
- Behoben: Ameisenbau, Werkzeugleiste ragte auf schmalen Bildschirmen 64 px über den Rand (Grid mit minmax(0,1fr), Tastenhinweise im Handy-Layout ausgeblendet).
- Getestet: Ameisenbau Titel + Neue-Welt-Fenster auf 390 px, kein Überlauf, keine Konsolenfehler.
- Offen: Kammerwerk meldet "THREE is not defined" nur, wenn das CDN (jsdelivr/cdnjs) nicht erreichbar ist (im Container gesperrt) – kein echter Fehler, aber ohne Netz gibt es keine Rückfallmeldung.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Kammerwerk: freundliche Meldung, wenn three.js nicht lädt.
2. Einstellungen/Startseite auf Handy: Tastatur- und Fokusreihenfolge prüfen (B).
3. Neuer Erfolg oder kleine Komfortfunktion für Klarwasser oder Shardfall (C).
4. Englisch-Lücken in Chronicles/Riftward mit lang.js abgleichen.
