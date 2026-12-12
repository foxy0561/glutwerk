# Fünf Nächte im Mondschein-Theater – Update-Plan

Dieser Plan wird von der täglichen Aufgabe „Mondschein-Theater täglich“ gelesen und fortgeschrieben.
Jeden Tag: **1 Schritt aus dem Fahrplan** (oder ein Teil davon) **+ Bugs/Verbesserungen**.
Erledigtes abhaken `[x]`, Neues unten im Log eintragen.

## Grundregeln
- Wenig Text im Spiel. Geschichte wird **gezeigt** (Bilder, Bewegung, Ton), nicht erzählt. Höchstens kurze Untertitel.
- Alles läuft auf PC und Handy, Cutscenes sind immer überspringbar (Klick/Tippen halten oder „Überspringen“).
- Spielstand `mondschein_save_v1` bleibt kompatibel: nur Felder **hinzufügen**, nie umbenennen/löschen.
- Foxys handgemalte Bilder in `img/` (buero, tuer_links, tuer_rechts, westflur, lueftung) nie überschreiben oder ersetzen. Neue Bilder dürfen dazukommen.
- Erfolgs-Zeilen `(window.glutwerkErfolg||function(){})('…')` bleiben.

## Die Geschichte (Leitfaden)
- 1987–1993: Das Mondschein-Theater, Familienrestaurant mit Bühne. Animatronics: Otto Otter (Trommler), Eula (Sängerin), Kasimir (Froschkönig im Teichraum).
- Laternenfest 1993: Die kleine Lina bastelt eine Mottenlaterne. Am Abend ist sie verschwunden, gefunden wird nur die Laterne im Teichraum. Das Theater schließt.
- Henrik war danach Nachtwache. Er hat der „Motte“ seine Lampe gegeben, „es war nicht genug“. Was mit ihm passiert ist, bleibt offen.
- Die Motte steht auf keiner Inventarliste. Sie sucht ihr Licht, nicht dich.
- Heute: Du hast die Stellenanzeige gelesen. Du brauchst das Geld.

## Fahrplan

### Phase 1 – Intro-Cutscene „Wie du hier landest“
- [x] 1. Cutscene-System: Szenen nacheinander abspielen (Canvas-Zeichnung, Kamerafahrt/Zoom, Ton, kurze Untertitel), überspringbar, läuft vor Nacht 1 nach „Neues Spiel“ (die Zeitungsanzeige wird Teil davon).
- [x] 2. Szenen: Regennacht in der Wohnung, Rechnungen auf dem Tisch → Zeitungsanzeige → Busfahrt durch die Stadt → Theater von außen mit flackerndem Schild → Tür quietscht auf, dunkler Speisesaal, Otto auf der Bühne dreht kurz den Kopf → Büro, Henriks Zettel „Ruf mich nicht an. Ich ruf DICH an.“
- [x] 3. Feinschliff: Musik/Geräusche (Regen, Bus, Schild-Summen), Handy-Test, Erfolg „Willkommen im Mondschein“ (leicht).

### Phase 2 – Erinnerungs-Fragmente zwischen den Nächten
- [x] 4. Fragment-System: Nach jeder geschafften Nacht 1–5 spielt ein kurzes Fragment (15–30 s, verwaschener Retro-Look, Filmkorn, Sepia). Gespeichert als Liste in `mondschein_save_v1.fragmente` (neues Feld).
- [x] 5. Hauptmenü-Punkt „Erinnerungen“: Galerie mit allen Fragmenten, gesperrte als Silhouette mit „???“, freigeschaltete erneut ansehen.
- [x] 6. Fragment 1 (nach Nacht 1): Eröffnungstag 1987, Otto trommelt, Kinder klatschen.
- [x] 7. Fragment 2: Eula singt, ein Mädchen (Lina) sitzt allein in der ersten Reihe.
- [ ] 8. Fragment 3: Lina bastelt im Werkraum die Mottenlaterne.
- [ ] 9. Fragment 4: Laternenfest-Abend, Lichter, Lina folgt etwas Leuchtendem in den Teichraum.
- [ ] 10. Fragment 5: Henrik allein im Büro 1993, er stellt seine Lampe vor die Tür. Licht geht aus.
- [ ] 11. Erfolge: ~~„Erinnerung“ (erstes Fragment, leicht)~~ ✔ (`mt-erinnerung`), offen: „Das ganze Bild“ (alle Fragmente, schwer) – erst eintragen, wenn Fragment 5 fertig ist.

### Phase 3 – Ende und Geheimnisse
- [ ] 12. End-Cutscene nach Nacht 5 statt nur Text (die Laterne unter dem Tisch, du trägst sie zum Teich, eine Motte fliegt hinein, sie leuchtet).
- [ ] 13. Geheimes Fragment 6: nur nach Nacht 6. Henriks letzte Nacht.
- [ ] 14. Geheimes Fragment 7: Custom Night 20/20/20/5. Linas Sicht.
- [ ] 15. Kleine versteckte Hinweise in den Kameras, die auf die Fragmente verweisen (nur sichtbar, wenn man das Fragment schon kennt).

### Danach – laufend
- Bugs suchen und beheben (PC 1366x860, Handy 390x844), Balance der Nächte, Lesbarkeit.
- Handy-Steuerung verbessern (größere Knöpfe, Wischen zum Umschauen).
- Englisch über `../lang.js`.
- Mehr Atmosphäre: Sounds, Lichtflackern, Details in Räumen.
- Neue Ideen selbst ausdenken und unten im Ideen-Speicher sammeln.

## Ideen-Speicher (noch nicht gemacht)
- Glutwerk-Spielername auf dem Namensschild im Büro.
- Telefon-Kassetten im Büro, die man selbst anklicken kann.
- Animatronics sehen ab Nacht 4 kaputter aus.
- Fenster mit Regen und Blitzen im Büro.
- Atemnebel am Bildschirmrand, wenn Eula vor der Tür steht.
- Becher wackelt, wenn Kasimir im Schacht ist.
- Nacht 7 „Henriks Schicht“ im Jahr 1993.
- Fotos aus den Fragmenten hängen danach als Polaroids an der Pinnwand im Büro (anklickbar → Fragment).
- Auf dem Eröffnungsfoto ist eine kleine Motte zu sehen – später in der Galerie eine Lupe, mit der man Fotos absuchen kann.
- Handy hochkant: Spiel um 90° gedreht im Vollbild anbieten statt nur Hinweis.
- Otto trommelt im Hauptmenü leise, wenn man Fragment 1 kennt (Stöcke wackeln, gedämpfter Takt).
- Eulas Walzer (`SONG`) als Spieluhr-Melodie beim Stromausfall statt der bisherigen, sobald Fragment 2 bekannt ist.
- Kamera Bühne: in der ersten Reihe steht ab Nacht 3 ein einzelner Kinderstuhl, der vorher nicht da war (Hinweis auf Fragment 2).
- Eula summt auf der Kamera manchmal zwei Töne aus dem Walzer, wenn man sie lange beobachtet.
- Englische Fassung des Spiels (Menü, Anrufe, Untertitel) über `../lang.js`.

## Log
- 2026-12-12: Spiel auf Glutwerk veröffentlicht (5 Nächte, Nacht 6, Custom Night, 4 Animatronics, Jumpscare-Szenen, Foxys Umgebungsbilder, 9 Erfolge). Plan angelegt.
- 2026-12-12: Phase 1 fertig. Cutscene-System (`playCutscene(list, onEnd)`, Szenen mit `dur/sub/start/ev/draw`, Halten zum Überspringen, Letterbox, eigene Ton-Schleifen). Intro `INTRO` mit 6 Szenen (Wohnung mit Mahnungen und Gewitter, Zeitungsanzeige wird rot eingekreist, Busfahrt, Theater mit flackerndem Schild, Speisesaal mit Taschenlampe und Otto, der den Kopf dreht, Büro mit Henriks Zettel). Läuft bei „Neues Spiel“, danach Menüpunkt „Intro ansehen“ (`save.introSeen`). Erfolg `mt-intro`. Getestet: alle Szenen als Screenshot, Ende startet Nacht 1, keine Konsolenfehler. Nächster Schritt: Phase 2, Schritt 4 (Fragment-System). Das Cutscene-System kann dafür wiederverwendet werden.
- 2026-12-12 (2): Optionen mit 3 Lautstärke-Reglern (Gesamt, Atmosphäre, Jumpscares; Schlüssel `mondschein_lautstaerke`, steht in KEEP), auch im Pausemenü. Jumpscare leiser. Leuchtende Augen folgen jetzt Neigung und Kopf (`renderEyes` mit `tilt`/`head`, Otto hat `o.head`). Regen fällt von oben links nach unten rechts. Kamera-Rauschen und Scanlines deutlich dezenter. Intro verbessert: Wanduhr, Tischlampe, Blitz wirft Fensterlicht, Stift kreist die Anzeige ein, Bus bremst an der Haltestelle „Mondscheinallee“, Blitz und Pfützen vor dem Theater, Lichtspalt in der Tür, sichtbarer Taschenlampenkegel mit Staub, Otto dreht nur den Kopf, danach geht die Lampe aus.
- 2026-12-12 (3): Phase 2 begonnen. Fragment-System (`FRAGS`, `playFragment`, `afterWin`, Szenen mit `frag:true` → `fragFx`: Sepia, verblasste Schwärzen, Lichtleck, Flackern, Korn, Kratzer, Staub, weiche Ränder; Ton über `csBus()`, wird beim Überspringen ausgeblendet). Nach einer geschafften Nacht 1–5 läuft das Fragment einmal (neues Feld `save.fragmente`), danach geht es normal weiter. Galerie „Erinnerungen“ im Menü (5 Polaroids, gesperrt „?“, „NEU“-Schild, alte Spielstände: schon geschaffte Nächte schalten frei). Fragment 1 „Eröffnung“ (Vorhang auf, Otto trommelt – `rOtto` hat jetzt `drumL/drumR`, Eula schwingt mit, Konfetti, Kinder klatschen von hinten, Ballons, Nahaufnahme Otto, Blitz → Foto „Eröffnung, Juni 1987“ mit einer kleinen Motte darauf). Erfolg `mt-erinnerung`. Verbessert: Menü-Abstand passt sich an (8 Punkte überlappten sonst die Steuerungszeile), Hinweis „Handy quer halten“ im Hochformat, Enter/Leertaste für Weiter/Nochmal, Esc verlässt Galerie/Animatronics/Custom. Getestet: Ablauf Nacht 1 → Fragment → Nacht 2, kein zweites Abspielen, Nächte 1–7 (Sieg und Niederlage) simuliert, Screenshots PC/Handy, keine Konsolenfehler. Nächster Schritt: Fragment 2 (Eula singt, Lina allein in der ersten Reihe).
- 2026-12-12 (4, Foxy-Wunsch): Intro ist jetzt die erste Erinnerung „Wie alles begann“ (Platz 0 in der Galerie, Polaroid „Heute“, ohne Sepia, frei mit `save.introSeen` oder alten Spielständen ab Nacht 2). Menüpunkt „Intro ansehen“ entfernt, „Erinnerungen“ erscheint, sobald das Intro gesehen wurde. Galerie hat 6 Plätze (`memOpen(n)`, `memRect(n)`, n = 0–5). Neue Fragmente bitte dort weiter einhängen.
- 2026-12-12 (5): Fragment 2 „Samstagskonzert“ (Nacht 2): Spot auf Eula, sie singt einen Walzer (`SONG`/`eulaSong`, läuft über alle Szenen weiter, Bass + Akkorde), Otto spielt leise im Halbdunkel, Notenzeichen steigen auf → Blick von hinten in den Saal: leere erste Reihe, nur Lina (Silhouette mit Zöpfen, `lina()`, `chairBack()`) sitzt da, hinten spielen Kinder → Nahaufnahme, eine kleine Motte (`tinyMoth`) fliegt durch den Spot, Lina streckt die Hand aus, Eula schaut zu ihr → Foto „Erste Reihe, 1993“ (auf dem leeren Stuhl daneben sitzt die Motte). Untertitel: 2 kurze Sätze. Verbessert: Anruf lässt sich jetzt auch per Tippen stumm schalten (Knopf `TAPE_MUTE`), „Anruf …“ hat einen Hintergrund, Hauptmenü zeigt auf Handys Touch-Steuerung statt Tastenkürzeln (`IS_TOUCH`). Getestet: Fragment-Screenshots, Ablauf Nacht 2 → Fragment 2 → Nacht 3, Galerie (PC und Handy), Nächte 1–7 Sieg und Niederlage simuliert, keine Konsolenfehler. Nächster Schritt: Fragment 3 (Lina bastelt im Werkraum die Mottenlaterne).
