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
- [x] A6. … **Nachtschicht im eigenen Laden**: Nach einem Tag mit Animatronics gibt es eine kurze Nacht (Kameras = dein eigener Grundriss, Türen am Eingang und Personaleingang), in der sie herumlaufen. Wer überlebt, behält das Geld. Das ist der Kern-Reiz.
- [x] A7. Personal einstellen (Kellner trägt automatisch, Koch kocht schneller), Lohn pro Tag.
- [x] A8. Aussehen: Wandfarbe, Bodenmuster und Schild-Farbe wählen (Reiter „🎨 Stil“).
- [x] A8b. Ausbau: Laden vergrößern (12×8 → 14×9 → 16×10). **Wichtig:** `LG.c/LG.r/LG.k` und `LTUER` sind jetzt veränderlich (`lGroesse(n)`, gesetzt in `ladenSave`). Welt bleibt in 66er-Zellen, gezeichnet wird mit `lWeltAn()` verkleinert; Maus/Finger im Raum immer mit `lW(x,y)` in Welt-Koordinaten umrechnen. Eingang-Mitte = `lPx(lTx())`, unten = `lPy(LG.r)`; keine festen Zellnummern mehr verwenden.
- [x] A9. Zufalls-Ereignisse am Tag: Geburtstagsgruppe, Stromausfall, Kritiker (gute Bewertung = großer Ruf-Sprung). Code: `LEREIG`, `lEvWahl`, `lEvStart`, `lEvUpdate`, `lStromAn`, `lSich`, `lDrawDunkel`, `lDrawEvLeiste`, `lEvBericht`; Felder `L.ev/party/krit/dunkel` (nicht `L.strom`, das ist Nacht-Strom!), `save.laden.evLetzt`, `kritik5`.
- [x] A10. Handy-Bedienung des Ladens: Ziehen zum Platzieren/Versetzen/Verkaufen, große Karten mit Bild. Code: `L.zieh`, `lZiehStart/Move/Ziel/Ende`, `lPickBtns` (`L.pick`), `lKauf`, `lWeg`, `lItemBild`.
- [x] A10b. **3D-Schrägansicht mit eigenem Bild je Drehung** (Foxy-Wunsch 21.12.). `lMoebel(id,r,t)` zeichnet jedes Möbel in Feld-Koordinaten, r=0 vorne, 1 Front links, 2 Rückseite, 3 Front rechts; `lBild` merkt sich das Bild. Neue Gegenstände brauchen dort alle vier Ansichten (nie einfach drehen), überstehende Höhe in `LM_HOCH`. Alles im Raum läuft über die Tiefen-Liste in `drawLaden` (`lTiefe`), Sprechblasen kommen danach (`lDrawGuestInfo`).
- [x] A11. „Gericht des Tages“ (doppeltes Trinkgeld, Tafel an der Theke) + „Rückgängig“ im Bau-Modus. Code: `lGericht()` (fest je Tag-Nummer, am laufenden Tag `L.gericht`), `L.gN/gTip`, `lDrawTafel`; `lMerk(dg)` **vor** jeder Änderung an `items` aufrufen (dg = Geld-Änderung), `lUndo`, `L.undo`.
- [x] A12. Wöchentliche Laden-Herausforderung (ein Ziel als Symbol + Zahl, Belohnung Geld). Code: `LWOCHE` (Ziele mit `v()` = Tageswert live, `ende()` = zählt erst bei Ladenschluss, `ok()` = nur wenn möglich), `lWoche()` (legt je Laden-Woche = 7 Laden-Tage eins an, in `save.laden.woche {w,id,z,g,n,ok}`), `lWocheCheck`, `lWocheTagEnde` (vor `tag++`), `lDrawWoche`, Chip `L_WOCHE` oben links neben dem Geld (Name jetzt bei x=390, Rückgängig bei x=588), Zähler `wochenOk`.
- [x] A13. Spielautomat im eigenen Laden selbst spielbar: Mini-Spiel „Mondfang“. Code: `LAUTO`, `lAutoFrei`, `lAutoStart`, `lAutoUpdate`, `lAutoTipp`, `lAutoEnde`, `lDrawAuto`, `lDrawAutoMarken`; `L.spiel` (pausiert den Tag), `L.autoGesp` (Automaten-Positionen „x,y“, je Tag einmal), Zähler `save.laden.jackpots`.
- [ ] A14. (offen für neue Laden-Ideen aus dem Ideen-Speicher, z. B. Trinkgeld-Glas oder Bewertungs-Zettel)

### B) Gameplay im Hauptspiel
- [x] B1. Optionen erweitern: Helligkeit, „Weniger Wackeln/Blitze“ (Glutwerk-Einstellung „Weniger Animationen“ beachten). Code: `VOL.hell` (0–1, 0,5 = normal, liegt mit in `mondschein_lautstaerke`), `hellAnwenden()` am Ende von `draw()`, `optHellProbe`; `RUHIG` ist jetzt `let` (eigene Wahl in `mondschein_ruhig` '1'/'0', sonst `glutwerk-calm`/`prefers-reduced-motion`), Knopf `OPT_RUHIG`. Neue Wackel-/Blitz-Effekte immer mit `RUHIG` dämpfen.
- [x] B2. Handy: große Tür/Licht-Knöpfe am Rand, Wischen zum Umschauen, Vibration beim Jumpscare. Code: `TOUCH_BTN` (fest am Bildschirmrand, schwenken nicht mit), `touchUI()`, `touchBtnsAn()`, `touchBtnAt()`, `drawTouchBtns()` (nach `drawHUD`); Wischen in `pointermove` über `swipe.pan`/`swipe.zieh` (Rand-Halten nur noch ohne Wischen); `brumm(muster)` vibriert bei `jumpscare` und `nGefangen`, aus bei `RUHIG`.
- [ ] B3. Balance aller Nächte prüfen (Simulation mit einem einfachen Bot, Ziel: Nacht 1 leicht, Nacht 5 schwer aber fair).
- [x] B4. Englisch für Menü, Optionen, Laden, Tipps (über `uebersetzer.js` + `en.js`; neue Texte immer in `en.js` ergänzen und mit `__gwMiss` prüfen).
- [x] B5. Statistik-Seite: Tode pro Animatronic, beste Custom Night, Spielzeit. Code: Szene `stats` (Knopf `STAT_BTN` „📊 Statistik“ oben rechts auf der Animatronics-Seite), `drawStats`, `statsClick`; Daten in neuem Feld `save.stat` über `stat()` (`tode` je Figur + `strom`, `siege`, `zeitN`/`zeitL` in s, `custom {s, ai}`), gezählt in `jumpscare`, `winNight`, `statZeit` (in `update`, nicht im Admin-Test, speichert alle 30 s). Erfolge `mt-stammgast`, `mt-nachtschwaermer`.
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
- Wöchentliche Laden-Herausforderung („Bediene 30 Gäste ohne Verärgerte“).
- Laden-Schild am Eingang in verschiedenen Farben (Neon rosa/blau/gold) wählbar.
- Gäste reagieren auf die Ausrichtung: Wer an einem Tisch mit Blick zur Bühne sitzt, gibt mehr Trinkgeld.
- Im Bau-Modus beim Halten über einem Tisch den Laufweg der Gäste als Fußspuren anzeigen.
- Gäste weichen sich gegenseitig aus (kurz warten statt durcheinander laufen); enge Gänge werden so spürbar.
- Kinder-Gäste rennen kurz zum Bällebad oder Automaten, bevor sie sich setzen (mehr Leben im Laden, Spaß-Wert sichtbar).
- Kellner-Figur (für A7) nutzt dieselbe Wegsuche (`lBFS`/`lRoute`), damit sie nicht durch Tische läuft.
- Theke-Upgrade „Zweiter Ofen“: zwei Gerichte kochen gleichzeitig schneller (Kochzeit ×0,7).
- Gäste mit Lieblingsgericht: steht es nicht auf der Karte, sind sie etwas enttäuscht (kleines 😕, weniger Trinkgeld) – macht die Karte wichtiger.
- Tagesbericht zeigt den Renner des Tages (meistbestelltes Gericht als großes Symbol, kein Text).
- Bühnen-Shows mit Wunsch: Ein Gast hält ein Schild mit einem Figurenkopf hoch; tippt man die Figur auf der Bühne an, spielt sie extra (Trinkgeld-Bonus).
- Figuren nutzen sich ab: nach ein paar Tagen quietschen sie (Ölkanne kaufen), sonst weniger Show-Wirkung – gute Vorbereitung für A6.
- Eigene Show-Melodie pro Figur (Otto Trommel, Eula Flöte, Kasimir Bass), bei allen dreien spielen sie zusammen.
- Bühnen-Licht (neuer Gegenstand „Scheinwerfer“): Shows kommen öfter.
- Nachtschicht: Notstrom-Generator als Gegenstand (kostet Platz, gibt +20 % Strom in der Nacht).
- Nachtschicht: Gegenstände als Hindernis nutzen – ein Bällebad bremst Figuren (ein Schritt dauert dort doppelt so lang).
- Nachtschicht: jede Figur mit eigenem Trick (Eula fliegt kurz über einen Tisch, Kasimir springt zwei Felder, Otto bleibt im Licht nur halb so lange stehen).
- Nachtschicht: kleine Nacht-Karte im Tagesbericht („Letzte Nacht: 4× abgewehrt“) als Symbol-Zeile.
- Nachtschicht freiwillig verdoppeln: „Doppelte Schicht“ (schwerer, dafür doppelter Nachtzuschlag).
- Personal wird mit der Zeit besser: nach 10 Tagen bekommt der Kellner einen Stern (läuft schneller, trägt 3 Teller).
- Personal-Laune: zu viele Gäste ohne Pause → Kellner wird langsamer; ein Pausenraum (neuer Gegenstand) hilft.
- Personal in der Nachtschicht: Wer Personal hat, kann einen Nachtwächter einstellen, der eine Tür selbst schließt (kostet Strom).
- Kellner-Uniform in Ladenfarbe (passt zu A8 Wandfarbe).
- Zweiter Kellner (kleines Team), die sich die Tische aufteilen (linke/rechte Hälfte).
- Saison-Deko im Stil-Reiter: im Dezember Lichterkette an der Wand (passt zum Glutwerk-Weihnachts-Event), an Halloween Kürbisse.
- Tisch-Varianten (rund/eckig, Holz/Marmor) als Aussehen; teure Tische geben Stil +1.
- Nachtschicht: Bodenmuster wirkt – auf Fliesen hört man Schritte lauter (früher gewarnt), auf Teppich leiser (schwerer).
- Gäste kommentieren das Aussehen mit einem kleinen Symbol (😍 beim Betreten), wenn Wand + Boden + Schild zusammenpassen (Farb-Sets).
- „Foto vom Laden“-Knopf: speichert ein Bild des Ladens als PNG (zum Herzeigen bei Freunden, ohne Server).
- Ausbau-Animation: beim Kauf schieben sich die Wände sichtbar auseinander (0,6 s), statt sofort umzuspringen.
- Großer Laden: zweiter Eingang oder Fenster als Gegenstand (mehr Gäste, aber in der Nachtschicht eine dritte Tür).
- Bei großem Laden „Zoom“-Knopf im Bau-Modus (Ausschnitt vergrößern), damit man auf dem Handy genauer setzen kann (passt zu A10).
- Bauplan-Vorlagen: drei fertige Einrichtungen zum Antippen (kostet nur die Gegenstände), für Spieler ohne Lust aufs Bauen.
- Gäste-Andrang wächst mit der Ladengröße leicht mit (z. B. +10 % je Stufe), damit sich der Ausbau auch ohne neue Tische lohnt.

- Ereignis „Regentag“: weniger Gäste, aber wer kommt, bleibt länger und bestellt zweimal (Schirmständer am Eingang als Gegenstand).
- Ereignis „Lieferung zu spät“: ein Gericht ist für 20 s ausverkauft (durchgestrichen in der Seitenleiste), Gäste bestellen um.
- Ereignis „Schulklasse“: 6 Kinder auf einmal, der Lehrer zahlt die Rechnung am Ende gesammelt (große Münzwolke).
- Kritiker-Bewertung als gerahmter Zeitungsausschnitt an der Ladenwand (nur Sterne + Ladenname, bleibt für immer).
- Geburtstag mit Bühne: sind Figuren aktiv, spielt die Band beim Eintreffen der Party sofort eine Extra-Show.
- Stromausfall + Notstrom-Generator (Gegenstand aus dem Ideen-Speicher): mit Generator geht nur das Licht aus, die Küche läuft weiter.
- Tisch-Knopf „×2“ in den kleinen Knöpfen: kauft den gleichen Gegenstand nochmal und hängt ihn an den Finger.
- Beim Ziehen einer Laterne oder Pflanze leuchten Tische in der Nähe auf, die davon profitieren (Stil wirkt örtlich).
- Gast direkt per Ziehen bedienen: fertigen Teller von der Theke auf den Gast ziehen.
- Gegenstände federn beim Absetzen kurz und wirbeln etwas Staub auf.
- Tagesansicht auf dem Handy: ein großer Teller unten rechts zeigt, was man trägt, statt Text.
- Gericht des Tages in Serie: dreimal hintereinander das Tagesgericht serviert = kurzer Combo-Bonus (Flamme neben dem Trinkgeld, ×3).
- Vorschau auf morgen: kleine zweite Tafel im Tagesbericht zeigt schon das nächste Tagesgericht, damit man die Karte planen kann.
- Trinkgeld-Münzen fliegen sichtbar vom Gast zum Geldstand oben.
- Mülleimer am Tag: einen falsch genommenen Teller zurück auf die Theke stellen (Theke antippen).
- Figuren-Seite auf dem Handy: Texte sind klein (~7 px), besser 1–2 Symbole + ein Satz je Figur.
- Wochenziel-Chip zeigt die restlichen Tage als 7 kleine Punkte (gefüllt = gespielt), statt nur beim Antippen.
- Wochenziel „Serie“: drei Wochenziele hintereinander geschafft = Bonus-Kiste mit einem Stil-Teil (Wandfarbe/Boden gratis).
- Neue Wochenziel-Arten: „Kritiker mit 5 Sternen“, „Geburtstag ohne Verärgerte“, „3 Tage alle Tische voll“, „Nachtschicht ohne Tür“ (nur mit Figuren).
- Belohnungs-Münzen fliegen beim Wochenziel vom Chip in den Geldstand (wie die Idee mit dem Trinkgeld).
- Wochenziel-Zettel an der Ladenwand (kleines Brett neben dem Eingang), der sich mit jedem Fortschritt sichtbar füllt.
- Automat-Mini-Spiel abwechseln: zweites Spiel „Sternenregen“ (Sterne mit dem Teller fangen), der Automat wählt per Tag.
- Automat-Bestwert: an der Automaten-Seite klebt ein kleiner Zettel mit dem höchsten Gewinn (nur Zahl).
- Kinder-Gäste stellen sich an einen freien Automaten und spielen selbst (kleine Lichter blinken, +2 € extra).
- Mondfang-Schwierigkeit wächst mit dem Ruf (schnellerer Mond bei 4–5 Sternen, dafür 20 € pro Stern).
- Optionen: „Untertitel größer“ (Telefon-Texte in der Nacht auf dem Handy lesbarer, nur Schriftgröße).
- Optionen: Farbe der Kamera-Ansicht wählbar (grünlich / warm / schwarz-weiß), rein optisch.
- Pause-Fenster zeigt die laufende Nacht als kleine Uhr (12–6) mit Strom-Balken, damit man nach der Pause weiß, wo man stand.
- Game-Over-Bildschirm: kleines Bild der Figur, die dich erwischt hat, + Symbol-Tipp (Tür/Licht/Lüftung), statt langem Tipp-Text.
- Laden: „Feierabend“-Fenster zeigt die drei besten Gäste des Tages als kleine Köpfe mit Trinkgeld-Münzen.
- Handy: Licht auf Wunsch als „Halten“ statt Umschalten (Option), wie beim Original-Gefühl: loslassen = Licht aus, spart Strom.
- Handy: kurzes Brummen (20 ms), wenn ein Tür-/Licht-Knopf gedrückt wird, damit man ohne Hinsehen weiß, dass es geklappt hat (aus bei „weniger Wackeln“).
- Handy: die großen Randknöpfe blinken kurz rot, wenn an dieser Tür gerade Augen im Licht stehen (zeigen statt erklären).
- Custom Night: Voreinstellungen als kleine Köpfe-Reihe („nur Otto“, „Eula + Motte“, „alle 20“) zum Antippen.
- Kamera auf dem Handy: Wischen links/rechts wechselt zur nächsten Kamera (zusätzlich zum Antippen der Karte).
- Statistik: Tode in der Laden-Nachtschicht (`nachtFang`) als eigene kleine Zeile unter den Figuren-Karten (eigene Figuren-Köpfe).
- Statistik: „Knappste Rettung“ – geringster Strom-Rest bei einem Sieg als Batterie-Symbol mit Prozentzahl.
- Statistik: Antippen einer Figuren-Karte spielt deren kurze Reaktion aus der Animatronics-Seite (gleiche Töne), damit die Seite lebendig wirkt.
- Statistik: Lieblings-Kamera (meistgeschaute CAM) als kleines Kamera-Symbol mit Nummer.
- Game Over: unter dem Tipp ein großes Symbol (🚪/💡/🌀/🔦) passend zur Figur, dann reicht auf dem Handy auch ein kürzerer Satz.

## Log
- 2026-12-26: **B5 Statistik-Seite.** Neuer Knopf „📊 Statistik“ oben rechts auf der Animatronics-Seite. Oben sechs Karten (Otto, Eula, Kasimir, Motte, Fidel, ⚡ Stromausfall) mit 💀-Zahl, wer dich am häufigsten erwischt hat, leuchtet rot; noch unbekannte Figuren bleiben „???“. Unten vier Kacheln: 🌙 Nächte überlebt, ⏱ Spielzeit (Nächte + Laden), 🏆 beste Custom Night (Summe/85 + die fünf Werte), 🏪 Laden (bedient + Tag, vor Nacht 5 🔒). Zahlen zählen beim Öffnen kurz hoch. Gezählt wird ab jetzt (neues Feld `save.stat`, alte Spielstände laden weiter), nicht im Admin-Test. Neue Erfolge `mt-stammgast` „Stammgast“ (1 Stunde, mittel) und `mt-nachtschwaermer` „Nachtschwärmer“ (25 Nächte, schwer). Behoben: Der Tipp auf dem Game-Over-Bildschirm war auf dem Handy winzig (~9 px) → größer und zweizeilig (`txtUmbruch`, übersetzt vor dem Umbrechen), auch „… hat dich erwischt“ größer. Getestet: PC 1366x860 und Handy quer 844x390 (de + en, echter Klick/Tipp auf Statistik und Zurück, `__gwMiss` leer), Zählung von Toden/Strom/Siegen/Custom/Zeit, Nächte 1–6 + Custom (20er Niederlage, 0er Sieg), Laden-Tag mit Bot über `ladenClick` (17 bedient), keine Konsolenfehler. Offen: B3 Balance, B6 Atmosphäre; Laden-Fahrplan A14 frei für neue Ideen.
- 2026-12-25: **B2 Handy-Bedienung im Büro.** Auf Touch-Geräten gibt es jetzt große Knöpfe „TÜR“ und „LICHT“ fest am linken und rechten Bildschirmrand (leuchten rot bzw. gelb, wenn an; weg bei Kamera, Umdrehen und Stromausfall). Umschauen per Wischen nach links/rechts (folgt dem Finger); Nach-unten-Wischen zum Umdrehen bleibt, ein waagrechtes Wischen dreht nicht mehr aus Versehen um. Beim Jumpscare (auch in der Laden-Nachtschicht) vibriert das Handy kurz, außer bei „Wackeln & Blitze: weniger“. Behoben: Custom Night auf dem Handy hatte winzige −/+, „Alle max“ und „← Menü“ (~27 px) → deutlich größer (auch „← Menü“ bei Animatronics). Menü-Hinweis für Touch neu („Wischen: umschauen …“, en.js ergänzt). Getestet: Handy quer 844x390 (de + en, echte Tipps auf Randknöpfe, Wischen links/rechts/runter, Custom-Knöpfe, Vibration mit/ohne `RUHIG`), PC 1366x860 (keine Randknöpfe, Bedienung wie vorher), Nächte 1–6 + Custom (20er Niederlage, 0er Sieg), Laden-Tag mit Bot (15 Gäste), keine Konsolenfehler. Offen: bei ganz links/rechts geschwenktem Blick decken die Randknöpfe ein Stück vom Türrahmen bzw. den Lampen-Klickbereich (Lampe bei Schwenk < ~80) ab – Augen bleiben sichtbar; auf echtem Handy beobachten. Fidels Jumpscare wackelt bei „weniger“ weiter (Fidel-Aufgabe).
- 2026-12-24: **B1 Optionen erweitert.** Neuer Regler „Helligkeit“ (50–150 %, mit Graustufen-Probe daneben; gilt für alle Bildschirme) und Knopf „Wackeln & Blitze: normal/weniger“ (dämpft Wackeln, weiße Blitze, Beben, Küchen-Bild-Blitz usw.; Standard folgt Glutwerk „Weniger Animationen“ bzw. System-Einstellung, eigene Wahl wird gemerkt). Optionen-Seite neu angeordnet (4 Regler, 2 Knöpfe nebeneinander). Behoben: Pause-Knöpfe „Weiter/Menü/Optionen“ und Game-Over-Knöpfe waren auf dem Handy winzig → auf Touch größer; der Hover-Rahmen im Pause-Fenster lag 120 px daneben. Getestet: PC 1366x860 + Handy quer 844x390 (de + en, echte Klicks/Tipps auf Regler, Knöpfe, Pause, Game Over), alter Lautstärke-Stand ohne `hell`, Nächte 1–6 + Custom (20er Niederlage, 0er Sieg), Laden-Tag mit Bot, keine Konsolenfehler. Offen: Fidels Jumpscare (`drawFoxScare`, gehört der Fidel-Aufgabe) wackelt noch voll, auch bei „weniger“ – dort `RUHIG` beachten.
- 2026-12-23: **A13 Spielautomat selbst spielen fertig.** Am geöffneten Tag hüpft über jedem Automaten eine goldene Münze; antippen öffnet „Mondfang“ (der Tag pausiert): ein Mond schwingt über einen Nachthimmel, dreimal antippen/klicken/Leertaste, wenn er über dem Stern steht (Stern 15 €, nah dran 6 €, daneben ✖), jede Runde schneller; dreimal Stern = JACKPOT +25 € (max. 70 € je Automat und Tag). Jeder Automat einmal pro Tag, nicht im Stromausfall, nicht mit Teller in der Hand. Erfolg `mt-laden-jackpot` „Mondfang-Jackpot“ (mittel, check liest `jackpots`; im Admin-Test wird nichts gezählt). Behoben: Steckbriefe auf der Animatronics-Seite waren auf dem Handy winzig (~7 px) → dort 17 px mit Zeilenumbruch (Englisch wird vor dem Umbrechen übersetzt). Getestet: PC 1366x860 und Handy quer 844x390 (de + en, echter Klick/Tipp auf Automat und Spiel, Jackpot + Erfolg, zweites Antippen bleibt zu), Laden-Tag mit Bot inkl. Automat + Nachtschicht, alter Spielstand ohne `laden`, Admin-Test (echter Spielstand unverändert), Nächte 1–6 + Custom (20er Niederlage, 0er Sieg), keine Konsolenfehler. Offen: Fahrplan A ist bis auf A14 (Platzhalter) leer – nächstes Mal B2 (Handy) oder B1 (Optionen) einschieben.
- 2026-12-22: **A12 Wochenziel fertig.** Jede Laden-Woche (Tag 1–7, 8–14 …) gibt es ein Ziel als Chip oben neben dem Geld (Symbol + Zahl + Balken): 🍽️ Gäste bedienen (50), 💰 Einnahmen (1600 €), ⭐ Gericht des Tages (18, nur mit 2+ Gerichten), 😊 Tage ohne Verärgerte (3, mind. 4 Gäste), 🎭 Shows (12, nur mit Figur). Ziel und Belohnung (300–350 €) wachsen je Woche um 10 % (bis +50 %), nie zweimal dasselbe hintereinander. Fortschritt zählt live mit; geschafft = Fanfare, Chip wird grün mit ✓, „+300 €“ steigt auf, Zeile im Tagesbericht („🏆 ✓ +300 €“ bzw. „🏆 💰 673/1600“). Antippen zeigt Ziel, Belohnung und ⏳ Resttage. Erfolge `mt-laden-woche` (leicht) und `mt-laden-woche5` (mittel, check liest `wochenOk`). Admin-Knopf „🏆 Ziel“ (wechselt das Ziel). Behoben: Ruf stieg am Tagesende auch, wenn niemand bedient wurde (nur durch Stil) – Stil zählt jetzt nur, wenn mind. ein Gast bedient wurde. Getestet: PC 1366x860 und Handy quer 844x390 (de + en, echter Klick/Tipp auf den Chip), 9 Laden-Tage mit Bot über einen Wochenwechsel (Ziel geschafft, Geld, neues Ziel), alter Spielstand ohne `laden`/`woche`, Tag ohne Gäste, Nachtschicht, Admin-Test (echter Spielstand unverändert), Nächte 1–6 + Custom (20er Niederlage, 0er Sieg), keine Konsolenfehler. Offen: Zielgrößen mit dem Bot bemessen (Bot bedient perfekt ~33 Gäste/Tag); bei echten Spielern beobachten, ob 50 Gäste/1600 € pro Woche passen.
- 2026-12-19 bis 12-21 (Woche 3, 5 Einträge): A8b Ausbau (`LGROESSE`, `lGroesse`, Erfolg `mt-laden-gross`), A9 Zufalls-Ereignisse (Geburtstag/Stromausfall/Kritiker, `LEREIG`, Erfolge `mt-laden-party/kritik`, en.js für Laden/Nacht/Optionen), A10 Handy-Bedienung (Ziehen, `lZieh*`, `lPickBtns`), A10b 3D-Schrägansicht (`lMoebel`, `lTiefe`), A11 Gericht des Tages + Rückgängig (`lGericht`, `lMerk`, `lUndo`, Erfolg `mt-laden-gericht`). Offen: echtes Handy nie getestet (nur Emulation), Figuren auf der Bühne haben keine Rückenbilder.
- 2026-12-14 bis 12-18 (Woche 2, 5 Einträge): A4 Speisekarte (`SPEISEN`, `lKarte`, `lWahl`), A5 Bühnen-Figuren mit Shows (`FIGUREN`, `lFigPos`), A6 Nachtschicht im eigenen Laden (`nWeg`, `lUpdateNacht`, Erfolge `mt-laden-nacht/nacht5/erwischt`), A7 Personal (Kellner/Koch, `PERSONAL`, `lKelUpdate`), A8 Aussehen (Reiter Stil, `LWAND/LBODEN/LNEON`). Dazu: halbe Sterne, Touch-Knöpfe größer, Teller-Überlauf an der Theke.
- 2026-12-13 (Woche 1, 4 Einträge): Plan angelegt, Laden-Grundfunktion (Bauen, Tag, Bericht, Ruf), A1 Laden-Name, A2 Drehen/Versetzen, A3 Wegsuche (`lGrid`/`lBFS`/`lRoute`), Admin-Testmodus (Foxy-Wunsch), Grafik-Durchgang (Fidel-Schwanz, Werkstatt, Speisesaal, Kamera-Karte).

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
