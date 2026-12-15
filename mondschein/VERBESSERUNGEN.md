# Mondschein-Theater – Verbesserungs-Plan (Gameplay, Bugs, Neues)

Wird von der täglichen Aufgabe „Mondschein-Theater täglich: Verbesserungen“ gelesen und fortgeschrieben.
Die **Geschichte** (Cutscenes, Erinnerungs-Fragmente, Lore) macht eine andere Aufgabe mit `PLAN.md` – hier keine Story-Inhalte.

## Jeden Tag
1. **Bugs suchen und beheben** (PC 1366x860 und Handy quer 844x390): Konsole, Screenshots, Bedienung, Überläufe, Balance.
2. **Einen Schritt** aus dem Fahrplan unten (oder einen fertigen Teil davon).
3. Erledigtes abhaken `[x]`, Log unten ergänzen, Ideen-Speicher erweitern.

## Fahrplan

### A) Mein Laden (nach Nacht 5 freigeschaltet) – Grundfunktion steht
Stand: Bau-Modus (Raster 12x8, 8 Gegenstände, Abreißen), Tag-Modus (Gäste kommen, Bestellung aufnehmen → Theke → servieren), Tagesbericht, Ruf 0–5, Geld, `save.laden`, Erfolge `mt-laden`, `mt-laden-100`.
- [x] A1. Laden-Namen selbst vergeben (max. 20 Zeichen, Namensfilter `GlutwerkProfil.checkName`, wenn vorhanden) und über dem Eingang anzeigen.
- [x] A2. Gegenstände drehen (R / Knopf) und verschieben (anheben und neu absetzen, ohne Geld zu verlieren).
- [x] A3. Gäste laufen um Hindernisse herum (einfache Wegsuche auf dem Raster statt gerader Linie).
- [x] A4. Speisekarte: Pizza, Getränk, Eis, Kuchen. Neue Gerichte kaufen, sie haben Preis und Kochzeit. Gäste bestellen nur, was es gibt.
- [x] A5. Animatronics für die Bühne kaufen (Otto, Eula, Kasimir): mehr Spaß und Gäste, aber …
- [ ] A6. … **Nachtschicht im eigenen Laden**: Nach einem Tag mit Animatronics gibt es eine kurze Nacht (Kameras = dein eigener Grundriss, Türen am Eingang und Personaleingang), in der sie herumlaufen. Wer überlebt, behält das Geld. Das ist der Kern-Reiz.
- [ ] A7. Personal einstellen (Kellner trägt automatisch, Koch kocht schneller), Lohn pro Tag.
- [ ] A8. Ausbau: Laden vergrößern (mehr Raster), Wandfarbe und Bodenmuster wählen.
- [ ] A9. Zufalls-Ereignisse am Tag: Geburtstagsgruppe, Stromausfall, Kritiker (gute Bewertung = großer Ruf-Sprung).
- [ ] A10. Handy-Bedienung des Ladens prüfen und verbessern (große Felder, Ziehen zum Platzieren).

### B) Gameplay im Hauptspiel
- [ ] B1. Optionen erweitern: Helligkeit, „Weniger Wackeln/Blitze“ (Glutwerk-Einstellung „Weniger Animationen“ beachten).
- [ ] B2. Handy: große Tür/Licht-Knöpfe am Rand, Wischen zum Umschauen, Vibration beim Jumpscare.
- [ ] B3. Balance aller Nächte prüfen (Simulation mit einem einfachen Bot, Ziel: Nacht 1 leicht, Nacht 5 schwer aber fair).
- [ ] B4. Englisch über `../lang.js` für Menü, Optionen, Laden, Tipps.
- [ ] B5. Statistik-Seite: Tode pro Animatronic, beste Custom Night, Spielzeit.
- [ ] B6. Mehr Atmosphäre im Büro (Becher wackelt bei Kasimir, Atemnebel bei Eula, Fenster mit Regen).

## Regeln
- **Foxys Figuren-Bilder** (`img/figuren/otto|eula|kasi|motte|fidel.png`, seit 2026-12-13): Die Animatronics werden standardmäßig als diese Bilder gezeichnet (`SPR`, `SPRIMG`, `useSpr`, `rSprite`, `headY`; Augenleuchten über `SPR[kind].e`). Bilder nie verändern/ersetzen. Die gezeichneten Figuren (`rOtto` usw.) bleiben als Option „Figuren-Stil: Klassisch“ und für Kinderzeichnungen (`flat`). Neue Animationen für Bilder nur über ganze-Figur-Bewegung (Kippen, Atmen, Wackeln, Skalieren) oder neue Einzelteil-Bilder, die Foxy liefert.
- **Fidel** (Fuchs hinter dem Büro), Umdrehen, Schock-Podest und hinterer Bereich gehören der Aufgabe „Fidel“ (`FIDEL.md`) – hier nicht ändern, nur echte Fehler melden/beheben, die andere Teile kaputt machen.
- **Admin-Test** (`IST_ADMIN`, `openLadenTest`, `LTEST`, `LADMIN`): Wer im Glutwerk-Admin-Menü angemeldet ist (sessionStorage `glutwerk-admin`, Knopf „🧪 Laden testen“ öffnet `mondschein/?admin=laden` im selben Tab), bekommt einen Test-Laden mit 99 999 €, Admin-Knöpfen (+1000 €, Ruf ±1, Tag beenden, Leeren, Neu), ohne Erfolge und ohne den echten Spielstand zu ändern (Test-Laden liegt in sessionStorage `mondschein-admin-testladen`). Neue Laden-Features müssen auch im Test-Modus laufen; neue Persist-Wege über `persist()` führen. Gern weitere Admin-Knöpfe ergänzen, wenn sie beim Testen helfen.
- Spielstand `mondschein_save_v1` nur erweitern, nie umbenennen. Lautstärke liegt in `mondschein_lautstaerke`.
- Foxys Bilder in `img/` (buero, tuer_links, tuer_rechts, westflur, lueftung) nie verändern.
- Keine Story-Inhalte (Fragmente, Cutscenes) – das macht `PLAN.md`.

## Ideen-Speicher
- Laden-Bewertungen als kleine Zettel an der Wand („Tolle Pizza! ★★★★“).
- Trinkgeld-Glas an der Theke, das sich sichtbar füllt.
- Spielautomat im Laden selbst spielbar (Mini-Spiel, Münzen für den Laden).
- Wöchentliche Laden-Herausforderung („Bediene 30 Gäste ohne Verärgerte“).
- Laden-Schild am Eingang in verschiedenen Farben (Neon rosa/blau/gold) wählbar.
- Gegenstände per Ziehen statt Antippen versetzen (passt zu A10 Handy).
- „Rückgängig“-Knopf im Bau-Modus für den letzten Kauf (volles Geld zurück, solange der Tag nicht begonnen hat).
- Gäste reagieren auf die Ausrichtung: Wer an einem Tisch mit Blick zur Bühne sitzt, gibt mehr Trinkgeld.
- Im Bau-Modus beim Halten über einem Tisch den Laufweg der Gäste als Fußspuren anzeigen.
- Gäste weichen sich gegenseitig aus (kurz warten statt durcheinander laufen); enge Gänge werden so spürbar.
- Kinder-Gäste rennen kurz zum Bällebad oder Automaten, bevor sie sich setzen (mehr Leben im Laden, Spaß-Wert sichtbar).
- Kellner-Figur (für A7) nutzt dieselbe Wegsuche (`lBFS`/`lRoute`), damit sie nicht durch Tische läuft.
- „Gericht des Tages“: ein zufälliges Gericht der Karte bringt heute doppeltes Trinkgeld (kleines Schild an der Theke).
- Theke-Upgrade „Zweiter Ofen“: zwei Gerichte kochen gleichzeitig schneller (Kochzeit ×0,7).
- Gäste mit Lieblingsgericht: steht es nicht auf der Karte, sind sie etwas enttäuscht (kleines 😕, weniger Trinkgeld) – macht die Karte wichtiger.
- Tagesbericht zeigt den Renner des Tages (meistbestelltes Gericht als großes Symbol, kein Text).
- Bühnen-Shows mit Wunsch: Ein Gast hält ein Schild mit einem Figurenkopf hoch; tippt man die Figur auf der Bühne an, spielt sie extra (Trinkgeld-Bonus).
- Figuren nutzen sich ab: nach ein paar Tagen quietschen sie (Ölkanne kaufen), sonst weniger Show-Wirkung – gute Vorbereitung für A6.
- Eigene Show-Melodie pro Figur (Otto Trommel, Eula Flöte, Kasimir Bass), bei allen dreien spielen sie zusammen.
- Bühnen-Licht (neuer Gegenstand „Scheinwerfer“): Shows kommen öfter.

## Log
- 2026-12-15: **A5 fertig.** Neu: dritter Reiter „🎭 Bühne“ im Bau-Modus (Reiter jetzt „Bauen | Karte | Bühne“). Otto (400 €, Spaß +6), Eula (550 €, Spaß +3, Stil +6), Kasimir (700 €, Spaß +6, Stil +4) kaufen, mit Schalter an/aus; ohne Bühne „Erst eine Bühne bauen“. Gekaufte Figuren stehen sichtbar auf der ersten Bühne (Foxys Figuren über `drawAnim`, auch gedrehte Bühne), Vorhang geht dann zur Seite. Alle 24 s gibt es eine **Show** (5 s): Scheinwerfer, Figuren bewegen sich, Otto winkt, Noten, kleine Melodie; wartende Gäste bekommen +3 s Geduld pro Figur, wer sitzt, gibt am Ende 2 € pro Figur. Countdown „🎭 12 s“ in der Seitenleiste. Beim Feierabend leuchten auf der dunklen Bühne nur noch ihre Augen (Ausblick auf A6). `save.laden.figuren`/`figurenAus`, Code `FIGUREN`, `lFigAktiv`, `lFigur`, `lFigPos`, `lDrawFiguren`, `L.show/showT/shows`. Erfolge `mt-laden-figur` „Vorhang auf!“ (leicht) und `mt-laden-band` „Die ganze Band“ (mittel). Verbessert: Ruf zeigt halbe Sterne (`lSterne`), Tagesbericht sagt „Ruf bleibt“, wenn er sich nicht ändert (vorher immer „steigt“). Getestet: PC + Handy, Kauf/Schalter/ohne Bühne, Show im Tag mit Bot, gedrehte Bühne, Admin-Test-Laden (echter Spielstand unverändert), alter Spielstand ohne `figuren`, Nächte 1–6 + Custom (Sieg und Niederlage), keine Konsolenfehler. Nächster Schritt: A6 Nachtschicht im eigenen Laden (nur mit aktiven Figuren).
- 2026-12-13: Plan angelegt. Laden-Grundfunktion gebaut und getestet (Bauen, Tag mit Bedienen, Tagesbericht, Ruf max. ±1 pro Tag, Menüpunkt „Mein Laden 🔒“ mit Hinweis vor Nacht 5).
- 2026-12-13 (2): **A1 + A2 fertig.** Neu: Laden-Name (Titel oben antippen → kleines Fenster, max. 20 Zeichen, Namensfilter `GlutwerkProfil.checkName` aus `window`/`parent` oder nachgeladenem `../profil.js`, wenn schon ein Glutwerk-Name existiert; Leuchtschild unter dem Eingang; `save.laden.name`). Drehen (⟳-Knopf oder R; vor dem Kauf, beim Versetzen oder per Antippen; `it.r` 0–3, `lDim(it,r)`), Versetzen (✥ anheben → neuen Platz antippen, kostet nichts; der Gegenstand bleibt bis zum Absetzen im Spielstand am alten Platz). Seitenleiste etwas enger (Zeilen 46 px), Werkzeuge in einer Reihe mit kurzem Hinweis. Theke zeigt Kochen/Fertiges auch hochkant richtig. Behoben: Hinweis-Meldung verdeckte das Schild am Eingang (jetzt oben über dem Raster), Tagesbericht schließt jetzt auch mit Enter/Leertaste, Tasten im Namensfeld lösen keine Spiel-Tasten aus. Getestet: PC + Handy (Touch: Drehen, Namensfenster), alter Spielstand ohne `laden` und ohne `r`, Laden-Tag mit Bedienen, Nächte 1–6 + Custom (Sieg und Niederlage simuliert), keine Konsolenfehler. Nächster Schritt: A3 Wegsuche.
- 2026-12-13 (3): **A3 fertig.** Neu: Gäste laufen auf dem Raster um Sachen herum (Breitensuche ab Eingang `lGrid`/`lBFS`, Weg mit Sichtlinie geglättet `lSicht`/`lRoute`, `lFollow`), gehen denselben Weg zurück. Sie setzen sich nur an erreichbare Tische; zugestellte Tische blinken im Bau-Modus rot mit „!“, „Plätze“ zeigt dann erreichbar/gesamt in Rot, „Laden öffnen“ meldet, wenn kein Tisch erreichbar ist. Behoben: Ging ein Gast verärgert, während sein Essen noch kochte, landete es trotzdem auf der Theke – wer es abholte, trug es für immer und konnte nichts anderes mehr nehmen (jetzt wird es weggeworfen). Getestet: PC + Handy, 0 Gäste in Hindernissen über einen ganzen Tag, alter Spielstand ohne `laden`, Nächte 1–6 + Custom (Sieg und Niederlage), keine Konsolenfehler. Nächster Schritt: A4 Speisekarte.
- 2026-12-14: **A4 fertig.** Neu: Reiter „🔨 Bauen | 🍽️ Speisekarte“ im Bau-Modus. Speisekarte mit Pizza (12 €, 3,5 s) und Getränk (8 €, 2 s) von Anfang an, Eis (kaufen 80 €; 11 €, 2,5 s, Kinder lieben es) und Kuchen (kaufen 150 €; 16 €, 5 s). Gekaufte Gerichte per Schalter an/aus (mind. eins bleibt an), Zeile „Heute:“ zeigt das Angebot, im Tag-Modus stehen die Symbole unter den Zahlen. Gäste bestellen nur, was auf der Karte ist (`SPEISEN`, `lKarte`, `lWahl`), Kochzeit und Preis je Gericht. `save.laden.karte`/`karteAus` (alte Spielstände bekommen Pizza + Getränk). Erfolg `mt-laden-karte` „Volle Speisekarte“ (mittel, check liest `laden.karte`). Behoben: Auf der Theke liefen bei vielen fertigen Gerichten die Teller über den Rand (jetzt „+N“), Info-Zeilen im Bau-Katalog auf dem Handy etwas größer. Getestet: PC + Handy, alter Spielstand ohne `karte`, frischer Spielstand, Admin-Test-Laden (echter Spielstand bleibt unverändert), Laden-Tag mit Bot (nur angebotene Gerichte bestellt), Nächte 1–6 + Custom (Sieg und Niederlage), keine Konsolenfehler. Nächster Schritt: A5 Animatronics für die Bühne.
- 2026-12-13 (2, Foxy-Wunsch): Admin-Testmodus für den Laden (siehe Regeln) plus Knopf im Admin-Menü.
- 2026-12-13 23:20 (Foxy-Wunsch, Grafik-Durchgang): Fidels Schwanz-Fell sitzt richtig, Werkstatt zeigt echte Ersatzköpfe (Otto/Eula, leere Augen), Speisesaal-Boden ruhiger, Kamera-Karte durchsichtiger, Küche zeigt schwach den Raum und Eulas Schatten huscht durch, Game-Over-Tipp nie leer.

## Hinweis: Motte in Ebenen (Dezember 2026)
- Die Motte wird aus Ebenen in `img/figuren/motte/` gezeichnet (`fluegel_links`, `fluegel_rechts`, `koerper`, `koerper_vorne`, `kopf`), gebaut aus Foxys Bild `img/figuren/motte.png`. Diese Dateien nicht von Hand ändern.
- Steuerung in `rMotteRig(o,…)`: `o.spread` (0–1, Flügel drohend aufspreizen), `o.wing` (Atem-Phase), `o.mhead` (Kopfneigung). Die Motte fliegt nicht mehr, sie richtet sich am Licht auf und spreizt die Flügel.

## Figuren in Einzelteilen (Kasimir, Eula, Fidel, Otto)
- Alle vier Figuren sind jetzt wie die Motte aus Einzelteilen aufgebaut (`img/figuren/<name>/rig.webp` + `rig.json`, Atlas mit Teilen und Drehpunkten). Gezeichnet wird in `rRig` (index.html), die Bewegung steht in `rigAng`.
- Die mitgelieferten Teile überlappten und hatten Lücken; die Teile wurden deshalb sauber aus den Komplettbildern neu ausgeschnitten.
- Bewegt wird: Kopf, Ohren, Arme (Oberarm, Unterarm, Hand), Flügel (Eula), Schwanz, Hut, Schal, Krone. Augen und schwarze Augenhöhlen folgen dem Kopf.
- Parameter: `o.act` (Hover), `o.wave` (Otto winkt), `o.arms` (Arme heben), `o.scare` (Zittern). Bis der Atlas geladen ist, wird das alte Einzelbild gezeigt.

## Hinweis: Einzelteile von Otto, Eula, Kasimir, Fidel (neu gebaut, Dezember 2026)
- Die Teile (`img/figuren/<name>/rig.webp` + `rig.json`) baut `werkzeug/rig/build.py` aus Foxys Bildern `img/figuren/<name>.png`. Die Bereiche (Arme, Hände, Flügel, Kopf, Ohren, Hut, Krone, Schal, Schwanz) stehen oben in `CFG`. Beine und Füße bewegen sich nicht und bleiben im Körper, damit nichts abgeschnitten wird.
- Foxys eigene Hand-Teile liegen in `werkzeug/rig/teile/` (`otto_handL.png` usw., gleiche Größe wie das ganze Bild) und werden automatisch benutzt. Nicht verändern.
- Nach dem Bauen muss `const RIGM=` in `index.html` mit den neuen `rig.json`-Daten ersetzt werden (das Spiel liest die Daten von dort).
- Otto ist jetzt komplett aus Foxys eigenen Teilen gebaut (`werkzeug/rig/teile/otto/`, Bau mit `werkzeug/rig/teile_bauen.py otto`). Ebenen nach Foxys Wunsch: Beine unter dem Körper (Oberschenkel über Unterschenkel, Fuß über Unterschenkel), Oberarme über dem Körper, Unterarme über den Oberarmen, Hände über allem, Kopf über dem Körper. Schwanz und Schritt kommen aus dem Gesamtbild. Schickt Foxy für andere Figuren auch alle Teile, dort genauso vorgehen (Eintrag in `CFG` von `teile_bauen.py`).
