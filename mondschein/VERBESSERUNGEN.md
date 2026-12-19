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

## Log
- 2026-12-19: **A8b (Ausbau) fertig.** Neu: Zeile „📐 Größe“ im Reiter „🎨 Stil“: 12×8 (Start), 14×9 (600 €), 16×10 (1500 €), immer nur die nächste Stufe, erstes Antippen markiert (blinkt, „Klick!/Tippen!“), zweites kauft. Je Stufe Stil +1. Gegenstände rücken beim Ausbau eine Spalte nach rechts, neue Zeile kommt unten dazu, der Eingang bleibt mittig; der Raum wird verkleinert gezeichnet (`LG.k`, `lWeltAn`, `lW`), Ladenname und „EINGANG“ bleiben gleich groß lesbar. Personaleingang sucht jetzt von der Mitte der rechten Wand aus (jede Größe). `save.laden.groesse`, Code `LGROESSE`, `lGroesse`, `lAusbau`, `lTx`, `lGrRect`, `lGrKlick`, `lDrawGroesse`. Erfolg `mt-laden-gross` „Großer Laden“ (mittel, check liest `groesse`). Behoben: Reiter „Stil“ war auf Englisch nicht übersetzt (Wand/Boden/Schild/Stil +1, en.js). Getestet: PC + Handy, Ausbau per Klick (Geld, Verschieben, Eingang), Tisch in neue Ecke setzen, Neuladen behält Größe, alter Spielstand ohne `groesse`, Tag mit Bot + Kellner + Koch auf 16×10 (25+ Gäste, keiner verärgert), Nachtschicht auf 16×10 (Sieg, Licht per Klick an richtiger Stelle), Admin-Test-Laden (echter Spielstand unverändert, „Neu“ setzt Größe zurück), Nächte 1–6 + Custom (20er Niederlage, 0er Sieg), keine Konsolenfehler. Nächster Schritt: A9 Zufalls-Ereignisse.
- 2026-12-18: **A8 (Aussehen) fertig.** Neu: fünfter Reiter „🎨 Stil“. Wand (braun gratis; rot, blau, grün, lila 40 €, gold 60 €), Boden (Schachbrett gratis; Holz 80 €, Fliesen 80 €, Teppich 100 €, Sternenboden 120 €), Neon-Schild am Eingang (rosa gratis; blau, gold, grün 30 €). Erstes Antippen zeigt die Vorschau im ganzen Laden (am PC auch beim Drüberfahren), zweites kauft; Gekauftes jederzeit gratis wechseln. Eigene Wand und eigener Boden geben je Stil +1. Boden wird als Bild zwischengespeichert (`lBodenBild`, `lBodenCache`), Wand mit Tapetenstreifen (`lDrawWand`). `save.laden.look`/`lookHat`, Code `LWAND`, `LBODEN`, `LNEON`, `LLOOK`, `lLook`, `lLookHat`, `lLookWahl`, `lLookRect`, `lDrawStil`. Reiter neu: der aktive zeigt Symbol + Namen, die anderen nur das Symbol (`LTABS` jetzt `[icon, name, id]`). Erfolg `mt-laden-stil` „Innenarchitekt“ (leicht, check liest `lookHat`). Behoben: Auf dem Handy waren Optionen (Beschriftungen, „Test“, „Figuren-Stil“, „Zurück“) und die „← Menü“-Knöpfe in Custom Night, Animatronics und Laden sehr klein – jetzt größer auf Touch. Getestet: PC + Handy, Kauf/Vorschau/Wechsel per Klick, Neuladen behält Aussehen, alter Spielstand ohne `look`, Laden-Tag mit Bot (Kellner + Koch), Nachtschicht danach (Sieg), Admin-Test-Laden (echter Spielstand unverändert), Nächte 1–6 + Custom (20er Niederlage, 0er Sieg), keine Konsolenfehler. Nächster Schritt: A8b Laden vergrößern.
- 2026-12-17: **A7 fertig.** Neu: vierter Reiter „👥 Team“ (Reiter jetzt schmaler: Bauen | Karte | Bühne | Team). **Kellner** (200 €, Lohn 40 €/Tag) nimmt selbst Bestellungen auf, holt bis zu 2 Teller an der Theke und bringt sie zum richtigen Gast; läuft mit Wegsuche um Tische herum (`nWeg` + Abkürzung über `lSicht`, Helfer `lNachbarn`, `lKelHeim`, `lKelWeg`, `lKelZiel`, `lKelUpdate`, `L.kel` mit `tray`). Ohne Arbeit wartet er neben der Theke. **Koch** (120 €, Lohn 25 €/Tag) steht am Herd und kocht 40 % schneller (`lKochF`, gilt für Spieler und Kellner). Beide per Schalter an/aus, Lohn nur für Eingeschaltete, wird am Feierabend abgezogen (nie mehr als da ist) und im Tagesbericht gezeigt („Lohn: −65 €“). Beide sind im Bau-Modus sichtbar (zeigen statt erklären). `save.laden.personal`/`personalAus`, Code `PERSONAL`, `PER`, `lPersAktiv`, `lHat`, `lPerson`, `lDrawKellner`, `lDrawKoch`, `lKochPos` (dreht mit der Theke). Erfolge `mt-laden-personal` „Verstärkung“ (leicht, check liest `laden.personal`) und `mt-laden-team` „Eingespieltes Team“ (mittel, Kellner bedient 15 Gäste an einem Tag). Balance: Kellner allein schafft bei Ruf 4 mit 4 Tischen etwa 60 % der Gäste (Helfer, kein Ersatz). Behoben: Bedien-Tipps im Tag-Modus sagen auf Touch „antippen“ statt „anklicken“; Personal-Text überlappte auf dem Handy fast den Schalter (kürzer). Getestet: PC + Handy, alter Spielstand ohne `personal`, Kauf/Schalter per Klick, Tag mit Spieler-Bot + Personal, Tag nur mit Kellner, Nachtschicht danach (Kellner weg), Admin-Test-Laden (echter Spielstand unverändert), Nächte 1–6 + Custom (20er Niederlage, 0er Sieg), keine Konsolenfehler. Nächster Schritt: A8 Ausbau (größeres Raster, Wandfarbe, Boden).
- 2026-12-16: **A6 fertig.** Neu: **Nachtschicht im eigenen Laden.** Nach einem Tag mit aktiven Bühnen-Figuren führt „🌙 Weiter“ im Tagesbericht zu einem kurzen Start-Fenster (4 Symbol-Zeilen) und dann in die Nacht (72 s = 12–6 AM): Laden dunkel, Figuren laufen Feld für Feld (Wegsuche `nWeg`/`nRoute`, auch wenn die Bühne zugestellt ist) zum Eingang (unten) oder Personaleingang (rechte Wand, erste freie Zelle in Spalte 11, `lPersonalReihe`). Kamera = Lichtkreis (folgt am PC der Maus, auf dem Handy Antippen), Figuren im Licht bleiben stehen. Steht eine Figur vor einer Tür: rotes Augen-Leuchten, Klopfen, 👀 + roter Rahmen am Tür-Knopf; ist die Tür zu, hämmert sie noch kurz und geht zurück. Strom 0,4 %/s + 1,3 je Tür + 0,4 Kamera; leer = Türen auf, nach 4–8 s erwischt. Überlebt: Einnahmen bleiben + 20 € je Figur; erwischt: kurzer Jumpscare im Laden, halbe Tages-Einnahmen weg. Spätere Nächte etwas schneller (`hart`, ab 0,78). Tasten A/D/Leertaste. `save.laden.nachtOffen` (wer mittendrin geht, startet beim nächsten Öffnen mit der Nacht), `naechte`, `nachtFang`. Admin: Knöpfe „🌙 Nacht“, „⏩ 6 Uhr“, Admin-Leiste schmaler (passt jetzt neben die Seitenleiste). Erfolge `mt-laden-nacht` (mittel), `mt-laden-nacht5` (schwer), geheim `mt-laden-erwischt` (leicht). Verbessert: Bedien-Tipps im Tag-Modus auf Touch größer. Getestet: Balance-Bot (sofort/1,3 s Reaktion, mit/ohne Kamera, 1 und 3 Figuren: Abwehr gewinnt immer mit 35–65 % Strom, nichts tun verliert immer, mit 3 Figuren spart die Kamera Strom), PC + Handy, alter Spielstand ohne neue Felder, Tag ohne Figuren (keine Nacht), Laden verlassen und wieder öffnen, Tastatur, Admin-Test-Laden (echter Spielstand unverändert), Nächte 1–6 + Custom (20er Niederlage, 0er Sieg), keine Konsolenfehler. Nächster Schritt: A7 Personal.
- 2026-12-15: **A5 fertig.** Neu: dritter Reiter „🎭 Bühne“ im Bau-Modus (Reiter jetzt „Bauen | Karte | Bühne“). Otto (400 €, Spaß +6), Eula (550 €, Spaß +3, Stil +6), Kasimir (700 €, Spaß +6, Stil +4) kaufen, mit Schalter an/aus; ohne Bühne „Erst eine Bühne bauen“. Gekaufte Figuren stehen sichtbar auf der ersten Bühne (Foxys Figuren über `drawAnim`, auch gedrehte Bühne), Vorhang geht dann zur Seite. Alle 24 s gibt es eine **Show** (5 s): Scheinwerfer, Figuren bewegen sich, Otto winkt, Noten, kleine Melodie; wartende Gäste bekommen +3 s Geduld pro Figur, wer sitzt, gibt am Ende 2 € pro Figur. Countdown „🎭 12 s“ in der Seitenleiste. Beim Feierabend leuchten auf der dunklen Bühne nur noch ihre Augen (Ausblick auf A6). `save.laden.figuren`/`figurenAus`, Code `FIGUREN`, `lFigAktiv`, `lFigur`, `lFigPos`, `lDrawFiguren`, `L.show/showT/shows`. Erfolge `mt-laden-figur` „Vorhang auf!“ (leicht) und `mt-laden-band` „Die ganze Band“ (mittel). Verbessert: Ruf zeigt halbe Sterne (`lSterne`), Tagesbericht sagt „Ruf bleibt“, wenn er sich nicht ändert (vorher immer „steigt“). Getestet: PC + Handy, Kauf/Schalter/ohne Bühne, Show im Tag mit Bot, gedrehte Bühne, Admin-Test-Laden (echter Spielstand unverändert), alter Spielstand ohne `figuren`, Nächte 1–6 + Custom (Sieg und Niederlage), keine Konsolenfehler. Nächster Schritt: A6 Nachtschicht im eigenen Laden (nur mit aktiven Figuren).
- 2026-12-14: **A4 fertig.** Neu: Reiter „🔨 Bauen | 🍽️ Speisekarte“ im Bau-Modus. Speisekarte mit Pizza (12 €, 3,5 s) und Getränk (8 €, 2 s) von Anfang an, Eis (kaufen 80 €; 11 €, 2,5 s, Kinder lieben es) und Kuchen (kaufen 150 €; 16 €, 5 s). Gekaufte Gerichte per Schalter an/aus (mind. eins bleibt an), Zeile „Heute:“ zeigt das Angebot, im Tag-Modus stehen die Symbole unter den Zahlen. Gäste bestellen nur, was auf der Karte ist (`SPEISEN`, `lKarte`, `lWahl`), Kochzeit und Preis je Gericht. `save.laden.karte`/`karteAus` (alte Spielstände bekommen Pizza + Getränk). Erfolg `mt-laden-karte` „Volle Speisekarte“ (mittel, check liest `laden.karte`). Behoben: Auf der Theke liefen bei vielen fertigen Gerichten die Teller über den Rand (jetzt „+N“), Info-Zeilen im Bau-Katalog auf dem Handy etwas größer. Getestet: PC + Handy, alter Spielstand ohne `karte`, frischer Spielstand, Admin-Test-Laden (echter Spielstand bleibt unverändert), Laden-Tag mit Bot (nur angebotene Gerichte bestellt), Nächte 1–6 + Custom (Sieg und Niederlage), keine Konsolenfehler. Nächster Schritt: A5 Animatronics für die Bühne.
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
