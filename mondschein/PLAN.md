# Fünf Nächte im Mondschein-Theater – Update-Plan

Dieser Plan wird von der täglichen Aufgabe „Mondschein-Theater täglich“ gelesen und fortgeschrieben.
Jeden Tag: **1 Schritt aus dem Fahrplan** (oder ein Teil davon) **+ Bugs/Verbesserungen**.
Erledigtes abhaken `[x]`, Neues unten im Log eintragen.

## Grundregeln
- **Foxys Figuren-Bilder** (`img/figuren/otto|eula|kasi|motte|fidel.png`, seit 2026-12-13): Die Animatronics werden standardmäßig als diese Bilder gezeichnet (`SPR`, `SPRIMG`, `useSpr`, `rSprite`, `headY`; Augenleuchten über `SPR[kind].e`). Bilder nie verändern/ersetzen. Die gezeichneten Figuren (`rOtto` usw.) bleiben als Option „Figuren-Stil: Klassisch“ und für Kinderzeichnungen (`flat`). Neue Animationen für Bilder nur über ganze-Figur-Bewegung (Kippen, Atmen, Wackeln, Skalieren) oder neue Einzelteil-Bilder, die Foxy liefert.
- **Fidel** (Zauberfuchs hinter dem Büro, seit 2026-12-13): Mechanik und Aussehen gehören der Aufgabe „Fidel“ (`FIDEL.md`). Hier darf er in Fragmenten/Lore vorkommen (z. B. wer er war, warum seine Bühne hinter dem Büro liegt), ohne seine Mechanik zu ändern.
- **Nur Story.** Gameplay, Bugs und der Modus „Mein Laden“ gehören zur Aufgabe „Verbesserungen“ mit `VERBESSERUNGEN.md` – dort nichts am Laden ändern.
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
- [x] 8. Fragment 3: Lina bastelt im Werkraum die Mottenlaterne.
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
- Kamera Werkstatt (CAM 3): an der Wand hängt Linas Plakat „Laternenfest 1993“, und ab Fragment 3 liegt dort ein Papierflügel mit „LINA“ (Hinweis für Schritt 15).
- Die Motte im Spiel trägt sichtbar Linas Laterne mit den zwei Augenflecken und „LINA“ (`mothLantern` aus Fragment 3 in `rMotte` wiederverwenden).
- Riesiger Mottenschatten an der Bürowand, kurz bevor die Motte zuschlägt (wie in Fragment 3).
- Lina summt Eulas Walzer: in Nacht 4–5 hört man manchmal ganz leise ein paar Töne davon aus der Lüftung.
- Galerie: Fragmente zeigen beim Darüberfahren eine kleine bewegte Vorschau statt eines Standbilds.

## Log
- 2026-12-12 (Woche 1, 5 Updates): Spiel veröffentlicht (5 Nächte, Nacht 6, Custom Night, 4 Animatronics, 9 Erfolge), Plan angelegt. Phase 1 fertig: Cutscene-System (`playCutscene(list, onEnd)`, Szenen mit `dur/sub/start/ev/draw`, Halten zum Überspringen), Intro `INTRO` (6 Szenen) = Erinnerung 0 „Wie alles begann“ in der Galerie, Erfolg `mt-intro`. Lautstärke-Optionen (`mondschein_lautstaerke`). Phase 2: Fragment-System (`FRAGS`, `playFragment`, `afterWin`, `frag:true` → `fragFx`, Ton über `csBus()`), Galerie „Erinnerungen“ (`memOpen/memRect`, 6 Plätze n=0–5), Fragment 1 „Eröffnung“, Fragment 2 „Samstagskonzert“ (`SONG`/`eulaSong`, `lina()`, `chairBack()`, `tinyMoth`), Erfolg `mt-erinnerung`. Anruf per Tippen stumm (`TAPE_MUTE`), Touch-Hinweise im Menü.
- 2026-12-13: Fragment 3 „Die Laterne“ (Nacht 3, Polaroid „Werkraum, November 1993“): Werkraum von hinten (Lochwand, Laternenfest-Plakat, Fenster mit fallenden Blättern, fertige Laternen der anderen Kinder an einer Leine, Schreibtischlampe), Lina schneidet, Schnipsel fallen → Draufsicht: ein Flügel wird ausgeschnitten, Augenfleck gemalt, „LINA“ draufgeschrieben, eine echte kleine Motte setzt sich ins Licht → Lina hebt die fertige Laterne, knipst die Lampe aus, die Laterne leuchtet und wirft einen riesigen Mottenschatten an die Wand, der einmal mit den Flügeln schlägt. Lina summt leise Eulas Walzer (läuft über alle Szenen weiter). Neue Helfer: `mothLantern(x,y,s,{p,lit,flap})` (Bauzustand p 0–1, leuchtend), `WING_F/WING_H`, `workRoom`, `deskLamp`, `craftLanterns`, `f3Hand`, `f3Room`. Nur ein Untertitel. Behoben: Bei offener Kamera lag der Anruf-Text samt „stumm“-Knopf über der Kamera-Karte – Tippen auf CAM 8 schaltete den Anruf stumm statt die Kamera zu wechseln. Jetzt rückt der Anruf bei offener Kamera nach links (`tapeMute()`/`TAPE_MUTE_CAM`). Lange Anrufzeilen liefen über den Kasten hinaus, die Schrift passt sich jetzt an. Getestet: alle Szenen als Screenshot (PC und Handy), Ablauf Nacht 3 → Fragment 3 → Nacht 4, Halten zum Überspringen per Touch, Galerie, Nächte 1–7 Sieg und Niederlage simuliert, keine Konsolenfehler. Nächster Schritt: Fragment 4 (Laternenfest-Abend, Lina folgt etwas Leuchtendem in den Teichraum) – `mothLantern(...,{lit:1})` kann Lina dort tragen.
