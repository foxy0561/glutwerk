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
- [x] A14. Trinkgeld-Glas an der Theke + Bewertungs-Zettel an der Rückwand. Code: `lTrinkFlug(g,m)` (beim Servieren mit dem Bonus, bei Shows), `lTrinkUpdate`, `lDrawTrinkFlug`, `lGlasPos(theke)` (je Drehung), `lDrawGlas(x,y,s,€,hüpf)`, `GLAS_VOLL`; Felder `L.trink/trinkS/tFlug/glasT` (nur Anzeige, Geld wird weiter beim Bezahlen gutgeschrieben). Zettel: `lZettelNeu` (am Tagesende vor `lWocheTagEnde`, nur mit ≥1 bedientem Gast; Sterne aus Anteil Bedienter 55 % + Laune 45 %, `L.moodS`, Renner aus `L.renner`), `save.laden.zettel [{s,e,t}]` (max. `ZETTEL_MAX`=8), Zähler `zettel5`, `lDrawZettel` (nach `lRueckwand`), `lZettelKlick` (Antippen = Tag/Sterne/Gericht), `lDrawBerichtExtra` (Glas links, neuer Zettel rechts im Feierabend-Fenster). Erfolg `mt-laden-lob`.
- [x] A15. „Foto vom Laden“: Knopf „📷 Foto“ im Reiter Stil (unter Größe). Code: `L_FOTO`, `lFotoBild()` (zeichnet `drawLaden` einmal mit `L.foto=true` – ohne Raster/Markierungen/Vorschau, `if(FOTO)return` nach dem Raum – und schneidet den Raum samt Schild aus `cv` als Polaroid mit Name, Sternen, Tag), `lFoto()` (Blitz + Auslöser-Ton, Handy: `navigator.share` mit Datei, sonst/Abbruch-Fehler: PNG-Download `<name>-tag-<n>.png`), `lDrawFoto()` (Polaroid fliegt ein und weg, `L.fotoC/fotoT`), Zähler `save.laden.fotos` (nicht im Admin-Test), Erfolg `mt-laden-foto`.
- [x] A16. Wand-Deko im Reiter Stil (Lichterkette, Wimpel, Blumenranke, Kürbisse mit Fledermäusen), Stil +1, in ihrer Saison gratis (Lichterkette 1. Dez–6. Jan, Kürbisse 24. Okt–2. Nov). Code: `LDEKO` (mit `saison(m,t)`), `lLookPreis(o)` (statt `o.p` beim Kauf), `lDrawDeko(id,x,y,w,h,mini)` (Wandstreifen, auch Vorschau), `lDekoRaum(id)` (in `drawLaden` nach `lRueckwand`, vor den Zetteln; Lichterkette auch an den Seitenwänden), `look.deko` in `save.laden.look`, Kauf als `deko:<id>` in `lookHat`. Stil-Reiter enger: `LLOOK_Y/LLOOK_H`. Erfolg `mt-laden-deko`.
- [x] A17. Ereignis „🎒 Schulklasse“ (4. Zufalls-Ereignis, nur mit ≥ 6 Plätzen): erst eine Lehrerin (Brille, Dutt, Heft), dann 6 Kinder mit gelber Mütze und rotem Ranzen. Kinder zahlen nicht einzeln (✔ statt Geld, kein Trinkgeld-Flug), alles kommt auf die Sammelrechnung; wenn alle fertig sind, zahlt die Lehrerin alles auf einmal mit Münzwolke, ohne Verärgerte +25 %. Bei Ladenschluss wird eine offene Rechnung ohne Bonus bezahlt. Code: `KLASSE_N`, `KLASSE_BONUS`, `L.klasse {q,n,ok,weg,t,kasse,bezahlt,sum,bonus,wolke}`, `lKlasseZahlen(spaet)`, `lDrawKlasseWolke`, Gast-Felder `klasse/lehrer/payK`. Erfolg `mt-laden-klasse`.
- [x] A18. Ereignis „🚚 Lieferung zu spät“ (5. Zufalls-Ereignis, nur mit ≥ 2 Gerichten): ein Gericht (nicht das Tagesgericht, wenn ≥ 3 auf der Karte) ist 20 s ausverkauft – in der Seitenleiste, auf der Tafel und in der Ereignis-Leiste rot durchgestrichen, dazu Countdown. Neue Gäste bestellen es nicht, wer es schon wollte, bestellt beim Aufnehmen um (😕 + durchgestrichenes Gericht über dem Kopf, −2 s Geduld). Danach fällt ein Paket am Eingang herein: antippen = sofort wieder da + 15 € vom Lieferanten, sonst packt er nach 8 s selbst aus (Ring zeigt die Zeit). Code: `LIEFER_DAUER/AUTO/BONUS`, `lAus(id)`, `lUmbestell(g)` (in beiden Bestell-Stellen: Spieler und Kellner), `lLieferPos`, `lLieferAuspacken(selbst)`, `lDrawLiefer` (nach `lDrawKlasseWolke`), Feld `L.liefer {id,t,box,fertig,um,selbst,bonusT}`, Gast-Felder `um/umAlt`. Erfolg `mt-laden-liefer` (leicht).
- [x] A19. Kritik in der Zeitung + Vorschau auf morgen. Lobt der Kritiker (3 oder 5★), hängt seine Kritik als gerahmter Zeitungsausschnitt rechts an der Rückwand (immer die beste, bei Gleichstand die neueste; 5★ = Goldrahmen mit Funkeln und Stil +1). Antippen = Sterne + Tag. Im Feierabend-Fenster erscheint ein neuer Ausschnitt wackelnd links unter dem Glas, und neben „Weiter“ zeigt eine kleine Kreidetafel das Tagesgericht von morgen. Code: `lPresseNeu(ks)` (am Tagesende vor `lZettelNeu`), `lPresseRect`, `lPresseBild`, `lDrawPresse` (nach `lDrawZettel`), `lPresseKlick`, `save.laden.presse {s,t}`, `L.presseNeu/pNeuT`, `lGerichtAm(t)` (Tagesgericht für beliebigen Tag, `lGericht` nutzt es), `lDrawMorgen`.
- [x] A20. Ereignis „🌧️ Regentag“ (6. Zufalls-Ereignis, ab 2 Plätzen): 30 s Regen draußen (Striche um den Raum, drinnen etwas trüber), Gäste kommen seltener (Abstand ×1,6), kommen mit buntem Schirm, bleiben nach dem Essen sitzen und bestellen ein zweites Mal. Kurz hinter dem Eingang tropfen sie eine Pfütze: antippen = aufwischen (Funkeln). Läuft ein anderer Gast darüber, rutscht er aus (💦, −3 s Geduld). Leiste: „🌧️ ⏳ s  💦 gewischt/alle  😖 gerutscht“, blinkt „💦 antippen!“. Code: `REGEN_DAUER/SPAWN/RUTSCH/MAXPF`, `lRegnet`, `lPfuetzeNeu`, `lPfuetzeAt`, `lWisch`, `lRegenUpdate` (in `lEvUpdate`), `lDrawPfuetzen` (Boden, vor der Tiefen-Liste), `lDrawRegen`; `L.regen {t,pf,n,weg,rutsch,zweit}`, Gast-Felder `nass/tropf/getropft/schirm/zweit/rutschte/rT/malus`. Erfolg `mt-laden-regen` (≥ 3 Pfützen, niemand gerutscht).
- [ ] A21. (offen für neue Laden-Ideen aus dem Ideen-Speicher)

### B) Gameplay im Hauptspiel
- [x] B1. Optionen erweitern: Helligkeit, „Weniger Wackeln/Blitze“ (Glutwerk-Einstellung „Weniger Animationen“ beachten). Code: `VOL.hell` (0–1, 0,5 = normal, liegt mit in `mondschein_lautstaerke`), `hellAnwenden()` am Ende von `draw()`, `optHellProbe`; `RUHIG` ist jetzt `let` (eigene Wahl in `mondschein_ruhig` '1'/'0', sonst `glutwerk-calm`/`prefers-reduced-motion`), Knopf `OPT_RUHIG`. Neue Wackel-/Blitz-Effekte immer mit `RUHIG` dämpfen.
- [x] B2. Handy: große Tür/Licht-Knöpfe am Rand, Wischen zum Umschauen, Vibration beim Jumpscare. Code: `TOUCH_BTN` (fest am Bildschirmrand, schwenken nicht mit), `touchUI()`, `touchBtnsAn()`, `touchBtnAt()`, `drawTouchBtns()` (nach `drawHUD`); Wischen in `pointermove` über `swipe.pan`/`swipe.zieh` (Rand-Halten nur noch ohne Wischen); `brumm(muster)` vibriert bei `jumpscare` und `nGefangen`, aus bei `RUHIG`.
- [ ] B3. Balance aller Nächte prüfen (Simulation mit einem einfachen Bot, Ziel: Nacht 1 leicht, Nacht 5 schwer aber fair).
- [x] B4. Englisch für Menü, Optionen, Laden, Tipps (über `uebersetzer.js` + `en.js`; neue Texte immer in `en.js` ergänzen und mit `__gwMiss` prüfen).
- [x] B5. Statistik-Seite: Tode pro Animatronic, beste Custom Night, Spielzeit. Code: Szene `stats` (Knopf `STAT_BTN` „📊 Statistik“ oben rechts auf der Animatronics-Seite), `drawStats`, `statsClick`; Daten in neuem Feld `save.stat` über `stat()` (`tode` je Figur + `strom`, `siege`, `zeitN`/`zeitL` in s, `custom {s, ai}`), gezählt in `jumpscare`, `winNight`, `statZeit` (in `update`, nicht im Admin-Test, speichert alle 30 s). Erfolge `mt-stammgast`, `mt-nachtschwaermer`.
- [x] B7. Pause-Fenster: dunkles Fenster hinter „PAUSE“ (Kamera-Texte scheinen nicht mehr durch) mit Uhr (goldener Bogen 12–6 Uhr) und Strom-Batterie (grün/gelb/rot). Code: `drawPause`.
- [ ] B6. Mehr Atmosphäre im Büro (Becher wackelt bei Kasimir, Atemnebel bei Eula, Fenster mit Regen).

## Regeln
- **Foxys Figuren-Bilder** (`img/figuren/otto|eula|kasi|motte|fidel.png`, seit 2026-12-13): Die Animatronics werden standardmäßig als diese Bilder gezeichnet (`SPR`, `SPRIMG`, `useSpr`, `rSprite`, `headY`; Augenleuchten über `SPR[kind].e`). Bilder nie verändern/ersetzen. Die gezeichneten Figuren (`rOtto` usw.) bleiben als Option „Figuren-Stil: Klassisch“ und für Kinderzeichnungen (`flat`). Neue Animationen für Bilder nur über ganze-Figur-Bewegung (Kippen, Atmen, Wackeln, Skalieren) oder neue Einzelteil-Bilder, die Foxy liefert.
- **Fidel** (Fuchs hinter dem Büro), Umdrehen, Schock-Podest und hinterer Bereich gehören der Aufgabe „Fidel“ (`FIDEL.md`) – hier nicht ändern, nur echte Fehler melden/beheben, die andere Teile kaputt machen.
- **Admin-Test** (`IST_ADMIN`, `openLadenTest`, `LTEST`, `LADMIN`): Wer im Glutwerk-Admin-Menü angemeldet ist (sessionStorage `glutwerk-admin`, Knopf „🧪 Laden testen“ öffnet `mondschein/?admin=laden` im selben Tab), bekommt einen Test-Laden mit 99 999 €, Admin-Knöpfen (+1000 €, Ruf ±1, Tag beenden, Leeren, Neu), ohne Erfolge und ohne den echten Spielstand zu ändern (Test-Laden liegt in sessionStorage `mondschein-admin-testladen`). Neue Laden-Features müssen auch im Test-Modus laufen; neue Persist-Wege über `persist()` führen. Gern weitere Admin-Knöpfe ergänzen, wenn sie beim Testen helfen.
- Spielstand `mondschein_save_v1` nur erweitern, nie umbenennen. Lautstärke liegt in `mondschein_lautstaerke`.
- Foxys Bilder in `img/` (buero, tuer_links, tuer_rechts, westflur, lueftung) nie verändern.
- Keine Story-Inhalte (Fragmente, Cutscenes) – das macht `PLAN.md`.

## Ideen-Speicher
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
- Ereignis „Schulklasse“: 6 Kinder auf einmal, der Lehrer zahlt die Rechnung am Ende gesammelt (große Münzwolke).
- Geburtstag mit Bühne: sind Figuren aktiv, spielt die Band beim Eintreffen der Party sofort eine Extra-Show.
- Stromausfall + Notstrom-Generator (Gegenstand aus dem Ideen-Speicher): mit Generator geht nur das Licht aus, die Küche läuft weiter.
- Tisch-Knopf „×2“ in den kleinen Knöpfen: kauft den gleichen Gegenstand nochmal und hängt ihn an den Finger.
- Beim Ziehen einer Laterne oder Pflanze leuchten Tische in der Nähe auf, die davon profitieren (Stil wirkt örtlich).
- Gast direkt per Ziehen bedienen: fertigen Teller von der Theke auf den Gast ziehen.
- Gegenstände federn beim Absetzen kurz und wirbeln etwas Staub auf.
- Tagesansicht auf dem Handy: ein großer Teller unten rechts zeigt, was man trägt, statt Text.
- Gericht des Tages in Serie: dreimal hintereinander das Tagesgericht serviert = kurzer Combo-Bonus (Flamme neben dem Trinkgeld, ×3).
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
- Optionen: Farbe der Kamera-Ansicht wählbar (grünlich / warm / schwarz-weiß), rein optisch.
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
- Trinkgeld-Glas antippen am Tag: kurzes Klimpern, und alle Gäste schauen kurz zur Theke (rein zum Spaß, kein Geld).
- Glas-Upgrade im Stil-Reiter: Einmachglas → Goldpokal → Schatztruhe (nur Aussehen, Stil +1).
- Bewertungs-Zettel mit 1 Stern lassen sich abreißen (kostet 20 €), damit die Wand wieder schön aussieht.
- Wand voller 5★-Zettel (alle 8): kleine goldene Girlande über den Zetteln.
- Zettel zeigen ein kleines Gesicht des Gast-Typs (Kind, Erwachsener, Kritiker 🧐 mit Zeitungsrand).
- Optionen: „Alles zurück auf Standard“-Knopf (Lautstärke 60/80/60, Helligkeit 100 %).
- Foto-Rahmen wählbar (Polaroid, Goldrahmen, Zeitung) – passt zu „Stil“.
- Foto mit Gästen: am laufenden Tag ein kleiner 📷 in der Ecke, dann sind Gäste und Figuren mit auf dem Bild (Pause, solange geknipst wird).
- Fotowand im Laden: die letzten 3 Fotos hängen klein an der Rückwand neben den Zetteln (nur als Bild im Speicher, max. 3, klein komprimiert).
- Hauptmenü: beim Antippen eines Menüpunkts kurz aufleuchten lassen (Tipp-Rückmeldung auf dem Handy, ohne Hover).
- Laden-Kopfzeile auf dem Handy: Geld und Tag etwas größer, Sterne als eine Zahl „★ 3,5“, wenn wenig Platz.
- Deko wirkt auf Gäste: unter der Lichterkette sitzen Gäste lieber (Tische an der Rückwand füllen sich zuerst).
- Deko in der Laden-Nachtschicht: die Lichterkette flackert, kurz bevor eine Figur an der Tür steht (zeigen statt erklären).
- Zweite Deko-Reihe für den Boden (Konfetti, Laub, Schnee am Eingang), passend zur Saison.
- Kürbisse und Lichterkette erscheinen in ihrer Saison einmal als kleines Geschenk-Paket auf der Theke (antippen = auspacken).
- Schulklasse: die Kinder laufen in einer Reihe hinter der Lehrerin her (Gänsemarsch), statt einzeln zu kommen.
- Schulklasse: an der Theke steht nach dem Bezahlen kurz eine Dankeskarte mit Kinderzeichnung (Stil +1 für den Tag).
- Ereignis „Wanderer im Regen“: ein nasser Gast mit Schirm will nur ein Getränk, tropft aber den Boden voll – Pfütze antippen zum Wischen.
- Sammelrechnung als kleiner Zettel neben der Ereignis-Leiste, der mit jedem Kind länger wird (zeigen statt zählen).
- Laden-Seitenleiste auf dem Handy: Katalog-Karten (Reiter 🔨) haben noch kleine Info-Zeilen; wie Team/Karte vergrößern.
- Anruf-Untertitel: beim Antippen der Zeile springt sie zur nächsten (auf dem Handy schneller durch, ohne den Anruf stumm zu schalten).
- Bewertungs-Zettel und Wimpel bewegen sich leicht, wenn die Eingangstür aufgeht (Luftzug).
- Lieferung: der Lieferwagen ist kurz draußen vor dem Eingang zu sehen (hält, Tür auf, fährt weg), statt dass das Paket nur hereinfällt.
- Lieferung: wer das Paket selbst zur Theke zieht (statt nur anzutippen), bekommt das Gericht für den Rest des Tages 2 € billiger im Einkauf (mehr Gewinn).
- „Vorrat“ in der Speisekarte: jedes Gericht hat einen kleinen Balken, der am Tag sinkt; nachbestellen kostet etwas – „Lieferung zu spät“ wird dann zur echten Planung.
- Ereignis-Kalender: im Tagesbericht ein kleines Symbol, welches Ereignis morgen wahrscheinlich kommt (🎂/⚡/🧐/🎒/🚚 mit Fragezeichen).
- Zeitungsausschnitt: mit der Zeit vergilbt er leicht (je 10 Tage etwas gelber), eine neue 5★-Kritik macht ihn wieder frisch.
- Kritiker kommt wieder: wer schon einen 5★-Ausschnitt hat, bekommt manchmal einen „strengen“ Kritiker (weniger Geduld, dafür ein zweiter Goldrahmen).
- Morgen-Tafel antippen: tauscht das Gericht von morgen einmal pro Tag gegen ein anderes von der Karte (kostet 10 €).
- Pause-Fenster: Köpfe der Figuren, die gerade nah am Büro sind, als graue Schatten (nur bei „leicht“/Nacht 1–2, als Lernhilfe).
- Pause: Lautstärke-Regler direkt im Pause-Fenster (ein Schieber für alles), ohne die Optionen öffnen zu müssen.
- Feierabend-Fenster: die Zahlenzeile unten als drei kleine Kärtchen (Ereignis / Tagesgericht / Wochenziel) statt einer langen Zeile.
- Katalog auf Englisch: kürzere Namen („Arcade“ statt „Arcade machine“), damit die Schrift auf dem Handy so groß bleibt wie die anderen.
- Regentag: Schirmständer als Gegenstand am Eingang – wer ihn hat, tropft keine Pfützen mehr, dafür kostet er einen Platz.
- Regentag: Fensterscheiben an der Rückwand mit herunterlaufenden Tropfen (zeigen statt Leiste).
- Pfützen-Combo: drei Pfützen innerhalb von 5 s gewischt = kleiner Glanz-Bonus (+5 € „Blitzblank“).
- Nach dem Regen: kurzer Regenbogen über dem Eingang, und die nächsten zwei Gäste geben etwas mehr Trinkgeld.
- Rutschende Gäste lassen ihren Teller fallen (wenn sie gerade etwas tragen, z. B. bei „Gast direkt per Ziehen bedienen“).
## Log
- 2027-01-02: **A20 Regentag** (siehe oben, Erfolg `mt-laden-regen` „Trockene Füße“, en.js ergänzt). Behoben: Feierabend-Hinweis „Mehr Spaß und Stil …“ und „Bis Ladenschluss“ waren auf dem Handy winzig (~7 px, jetzt größer und passend zur Fensterbreite). Getestet: Nacht 1–6 + Custom Night (Schleife `updatePlay`/`draw`), Laden-Tage mit allen 6 Ereignissen per Bot, Pfütze per `ladenClick` wischen, PC 1366x860 + Handy 844x390 (Menü, Optionen, Galerie, Figuren, Custom, Statistik, Laden Bau/Stil), keine Konsolenfehler. Offen: zweite Bestellung zählt bei `served`/Wochenziel „Gäste bedienen“ doppelt (gewollt als zweite Bestellung, ggf. beobachten).
- 2027-01-01: **A19 Kritik in der Zeitung + Vorschau auf morgen** (siehe oben) und **B7 Pause-Fenster** mit Uhr und Batterie. Behoben: Pause bei offener Kamera – „KAMERA DEFEKT / NUR TON“ stand direkt unter „PAUSE“ (jetzt eigenes dunkles Fenster); die Zahlenzeile im Feierabend-Fenster (Ereignis · Tagesgericht · Wochenziel) lief bei langen Einträgen über den Fensterrand (Schrift passt sich jetzt an). Getestet: Bot-Tage mit Kritiker (5★ → Ausschnitt an der Wand, Stil +1, Antippen per `ladenClick`-Koordinate), Feierabend de/en, PC 1366x860 + Handy 844x390 (Menü, Custom Night, Optionen, Animatronics, Statistik, Erinnerungen, Büro, Kamera, Pause, alle Laden-Reiter, Laden-Tag); Nächte 1–6 + Custom Night 20/20/20/5/20 passiv (Jumpscare) und mit Schutz bis 6 Uhr (Sieg) – ohne Konsolenfehler. Offen: Erfolgs-/Level-Meldungen von Glutwerk liegen oben weiter teils übereinander (liegt in `level.js`/`erfolge.js`, nicht im Spiel).
- 2026-12-28 bis 12-31 (4 Einträge): A15 Foto vom Laden (`lFotoBild`, `lFoto`, Erfolg `mt-laden-foto`), A16 Wand-Deko (`LDEKO`, Erfolg `mt-laden-deko`), A17 Schulklasse (`L.klasse`, Erfolg `mt-laden-klasse`), A18 Lieferung zu spät (`L.liefer`, Erfolg `mt-laden-liefer`). Dazu: Hauptmenü, Anruf-Untertitel, Laden-Seitenleiste und Katalog-Karten auf dem Handy größer/anpassend. Offen damals: echtes Teilen-Menü nur auf echtem Handy prüfbar; Trinkgeld-Balance.
- 2026-12-25 bis 12-27 (3 Einträge): B2 Handy im Büro (Randknöpfe `TOUCH_BTN`, Wischen, `brumm`), B5 Statistik-Seite (`save.stat`, `drawStats`, Erfolge `mt-stammgast/nachtschwaermer`), A14 Trinkgeld-Glas + Bewertungs-Zettel (`lTrinkFlug`, `lZettelNeu`, Erfolg `mt-laden-lob`). Dazu: Custom-Night-, Game-Over- und Options-Knöpfe auf dem Handy größer. Offen damals: Randknöpfe decken bei ganz geschwenktem Blick etwas Türrahmen ab; Bot-Tage geben viel Trinkgeld (~25 €/Gast).
- 2026-12-22 bis 12-24 (3 Einträge): A12 Wochenziel (`LWOCHE`, `lWoche*`, Erfolge `mt-laden-woche/woche5`), A13 Spielautomat „Mondfang“ (`LAUTO`, `lAuto*`, Erfolg `mt-laden-jackpot`), B1 Optionen Helligkeit + „Wackeln & Blitze“ (`VOL.hell`, `RUHIG`, `OPT_RUHIG`). Dazu: Ruf steigt nicht mehr ohne bediente Gäste, Steckbriefe/Pause/Game-Over-Knöpfe auf dem Handy größer.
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
