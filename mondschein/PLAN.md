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
- [x] 9. Fragment 4: Laternenfest-Abend, Lichter, Lina folgt etwas Leuchtendem in den Teichraum.
- [x] 10. Fragment 5: Henrik allein im Büro 1993, er stellt seine Lampe vor die Tür. Licht geht aus.
- [x] 11. Erfolge: „Erinnerung“ (`mt-erinnerung`, leicht) und „Das ganze Bild“ (`mt-ganzes-bild`, alle 5 Fragmente, schwer).

### Phase 3 – Ende und Geheimnisse
- [x] 12. End-Cutscene nach Nacht 5 statt nur Text (die Laterne unter dem Tisch, du trägst sie zum Teich, eine Motte fliegt hinein, sie leuchtet).
- [x] 13. Geheimes Fragment 6: nur nach Nacht 6. Henriks letzte Nacht.
- [x] 14. Geheimes Fragment 7: Custom Night 20/20/20/5. Linas Sicht.
- [x] 15. Kleine versteckte Hinweise in den Kameras, die auf die Fragmente verweisen (nur sichtbar, wenn man das Fragment schon kennt).

### Phase 4 – Nach dem Ende: Die Welt erinnert sich (seit 2026-12-20)
Kleine, wortlose Veränderungen, die zeigen, was man schon weiß. Immer nur sichtbar mit dem passenden Fortschritt (`fragmente`, `endeGanz`, `hinweise`).
- [x] 16. Hauptmenü erinnert sich: Otto trommelt ab und zu 8 gedämpfte Schläge und nickt im Takt (ab Fragment 1); nach dem ganzen Ende glimmt Linas Laterne unten im Menü, und eine kleine Lichtmotte steigt heraus und flattert um Otto (Otto schaut ihr nach).
- [x] 17. Polaroids der bekannten Fragmente an der Büro-Pinnwand (nur Deko über `buero.png` gezeichnet, Bild unverändert; in der Nacht kein Klick, damit nichts ablenkt).
- [x] 18. Teichraum nach dem Ende: ein kleines warmes Licht schwimmt auf dem Wasser, Kasimir dreht den Kopf danach.
- [x] 19. Morgen-Szene am Ende von `ENDE` (nur wenn ganz angesehen): Silhouette steigt in den ersten Bus des Tages – Kreis zur Intro-Busfahrt.
- [x] 20. Kleiner Abspann nach „Das Ende“ in der Galerie: gemalte Figuren-Kärtchen ohne Text, Otto trommelt dazu.

### Phase 5 – Kleine Wunder (ab 2026-12-25, aus dem Ideen-Speicher)
Wortlose Belohnungen fürs Hinschauen, jeweils nur mit passendem Fortschritt.
- [ ] 21. Teichlicht beobachten: wer das Licht im Teichraum (Schritt 18) 10 s am Stück auf CAM 7 ansieht, hört Eulas Walzer ganz leise als Spieluhr.
- [ ] 22. Abspann-Galerie: Klick auf ein Kärtchen im Abspann lässt die Figur kurz reagieren (Otto zwinkert, Eula plustert sich, Kasimir quakt) – ohne Text.
- [ ] 23. Menü-Wetter nach Fortschritt: vor dem Ende Regen am Bildrand, nach dem Ende klare Nacht mit Mond.
- [ ] 24. Intro nach dem Ende: im Bus sitzt in der letzten Reihe eine kleine leuchtende Motte am Fenster.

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
- Auf dem Eröffnungsfoto ist eine kleine Motte zu sehen – später in der Galerie eine Lupe, mit der man Fotos absuchen kann.
- Handy hochkant: Spiel um 90° gedreht im Vollbild anbieten statt nur Hinweis.
- Eulas Walzer (`SONG`) als Spieluhr-Melodie beim Stromausfall statt der bisherigen, sobald Fragment 2 bekannt ist.
- Eula summt auf der Kamera manchmal zwei Töne aus dem Walzer, wenn man sie lange beobachtet.
- Die Motte im Spiel trägt sichtbar Linas Laterne mit den zwei Augenflecken und „LINA“ (`mothLantern` aus Fragment 3 in `rMotte` wiederverwenden).
- Riesiger Mottenschatten an der Bürowand, kurz bevor die Motte zuschlägt (wie in Fragment 3).
- Lina summt Eulas Walzer: in Nacht 4–5 hört man manchmal ganz leise ein paar Töne davon aus der Lüftung.
- Galerie: Fragmente zeigen beim Darüberfahren eine kleine bewegte Vorschau statt eines Standbilds.
- Laternen-Melodie (`LSONG`) als Spieluhr im Teichraum-Kamerabild, wenn man Fragment 4 kennt.
- Henriks Sturmlaterne (`stormLamp`) steht ab Nacht 5 dunkel in der linken Bürotür-Ecke, wenn man Fragment 5 kennt (Hinweis für Schritt 15).
- Henriks Mütze hängt im Büro an einem Haken – Klick darauf spielt ganz leise das Ticken aus Fragment 5.
- Galerie: Rückseite des Fotos „Nachtwache, Dezember 1993“ zeigt einen Dienstplan, auf dem nur noch „H.“ steht.
- Galerie: Rückseite der Polaroids umdrehen (Klick auf Ecke) – dort steht ein kurzer handschriftlicher Satz (z. B. „Wer hat das Foto gemacht?“).
- Nach dem Ende: Im Büro von Nacht 6 steht die Laterne leuchtend auf dem Schreibtisch statt darunter (Hinweis, dass sie „zu Hause“ ist).
- Henriks Mütze (`f6Cap`) liegt ab Fragment 6 im heutigen Büro rechts auf dem Schreibtisch (Hinweis für Schritt 15); Klick darauf → ganz leises Telefonklingeln.
- Anruf in Nacht 6: kurzes Rauschen, dann nur ein Satz „…bist du noch da?“ – ab Fragment 6 klingt er, als käme er aus dem Teichraum (Hall, Wassertropfen).
- Kamera Teichraum: auf dem Felsrand liegt ab Fragment 6 ein einzelner Wachmann-Handschuh (sehr dunkel, nur mit Kamera-Zoom sichtbar).

- Fragment 7 „Mit ihren Augen“: im Büro-Foto „Heute Nacht“ den Glutwerk-Spielernamen klein auf das Namensschild schreiben (gruselig persönlich).
- Wachmann-Fotowand in der Galerie: Henrik (1993) und „du“ (heute) nebeneinander, erscheint nach Fragment 6 + 7.
- Ich-Sicht-Fragmente: leichtes Kinder-Atmen/Summen als Ton, damit man sofort merkt, durch wessen Augen man sieht.
- Spuren lebendig machen: die Spur bewegt sich ganz kurz, wenn man sie zum ersten Mal findet (Stuhl wackelt, Flügel dreht sich, Schlüssel klirren leise).
- Kamera Ostflur: die Kinderzeichnungen an der Wand tauschen sich nach dem Ende gegen eine Zeichnung von Lina mit Laterne aus.
- Galerie: Klick auf die Lupe zeigt das Kamerabild der Spur als kleines Standbild (wo man sie gefunden hat).
- Phase 4 „Nach dem Ende“: kleine Epilog-Szenen im Menü (Theater bei Tag, Schild repariert), wenn alle Spuren gefunden sind.
- Menü: Wer alle 7 Spuren gefunden hat (`hinweise`), sieht neben Otto kurz Eulas Silhouette im Dunkeln, die zwei Töne aus dem Walzer summt.
- Fragment-Rückblick: In der Galerie ganz rechts unten eine leere, achte Polaroid-Ecke „???“, die erst nach allen Spuren eine kurze Szene „Morgengrauen“ zeigt.
- Büro-Polaroids: Wer die Spur zu einem Fragment gefunden hat (`hinweise`), sieht auf dem Foto im Büro einen kleinen roten Kringel.
- Nach dem Ende sitzt die Lichtmotte beim Lampe-Ausschalten ganz kurz auf dem Laternen-Polaroid und fliegt davon.
- Stromausfall: Ein Polaroid löst sich im Dunkeln von der Schnur und segelt zu Boden, nur als Schatten und Papiergeräusch.
- Halluzination: Für einen Augenblick schauen auf allen Polaroids die Figuren in Richtung Spieler.
- Das Licht im Teichraum (Schritt 18) bleibt kurz stehen und „verbeugt“ sich, wenn Kasimir in den Schacht taucht – als würde es ihn verabschieden.
- Nacht 6 nach dem Ende: Das Teichlicht treibt ganz langsam zur Tür des Teichraums und geht um 6 Uhr aus (Kreis zu Henriks letzter Schicht).
- Polaroid „Heute Nacht“ (F7) zeigt nach dem Ende im Hintergrund ein winziges warmes Licht auf dem Wasser.
- Morgen-Szene: Im Busfenster spiegelt sich kurz Henriks Sturmlaterne, wenn man Fragment 6 kennt (er ist „mitgefahren“).
- Morgen-Szene: Kasimirs Teich-Licht ist durch das Theaterfenster oben ganz schwach zu sehen, bis der Bus abfährt.
- Abspann: Wer ihn ganz ansieht, bekommt in der Galerie neben „Das Ende“ einen kleinen Vorhang-Knopf, um nur den Abspann zu sehen.
- Abspann: Im „Du“-Kärtchen trägt die Silhouette nach Fragment 7 eine winzige Laterne in der Hand.
- Abspann: Wer die Custom Night 20/20/20/5/20 geschafft hat, sieht Otto am Schluss eine Verbeugung machen (Rig `act`/`arms`).
- Busfahrschein an der Pinnwand: in Nacht 6 nach dem Ende flattert er kurz im Ventilator-Wind wie Henriks Zettel.
- Kärtchen-Motiv als Belohnung: nach allen Spuren (`hinweise`) hängt ein kleines Abspann-Kärtchen von Kasimir neben dem Busfahrschein.

## Log
- 2026-12-07 bis 12-13 (Woche 1, 6 Updates): Spiel veröffentlicht (5 Nächte, Nacht 6, Custom Night, 4 Animatronics, 9 Erfolge), Plan angelegt. Phase 1 fertig: Cutscene-System (`playCutscene(list, onEnd)`, Szenen mit `dur/sub/start/ev/draw`, Halten zum Überspringen), Intro `INTRO` (6 Szenen) = Erinnerung 0 „Wie alles begann“ in der Galerie, Erfolg `mt-intro`. Lautstärke-Optionen (`mondschein_lautstaerke`). Phase 2: Fragment-System (`FRAGS`, `playFragment`, `afterWin`, `frag:true` → `fragFx`, Ton über `csBus()`), Galerie „Erinnerungen“ (`memOpen/memRect`, 6 Plätze n=0–5), Fragment 1 „Eröffnung“, Fragment 2 „Samstagskonzert“ (`SONG`/`eulaSong`, `lina()`, `chairBack()`, `tinyMoth`), Erfolg `mt-erinnerung`. Anruf per Tippen stumm (`TAPE_MUTE`), Touch-Hinweise im Menü. Dazu (13.12.) Fragment 3 „Die Laterne“ (Werkraum, Lina bastelt die Mottenlaterne, riesiger Mottenschatten; Helfer `mothLantern`, `WING_F/WING_H`, `workRoom`, `deskLamp`, `craftLanterns`, `f3Hand`, `f3Room`) und Fix: Anruf-„stumm“-Knopf lag bei offener Kamera über CAM 8 (`tapeMute()`/`TAPE_MUTE_CAM`), lange Anrufzeilen passen sich an.
- 2026-12-14 bis 12-18 (Woche 2, 5 Updates): Fragment 4 „Laternenfest“ (`f4Procession`, `LSONG`, `sideKid`, `paperLantern`, `pondHall`), Fragment 5 „Henriks Lampe“ (`stormLamp`, `henrik`, `subAt/subTo`), Erfolg `mt-ganzes-bild`, End-Cutscene `ENDE`/`playEnding` (Feld `endeGanz`, geheimer Erfolg `mt-ende`, Galerie-Knopf „Das Ende“), geheimes Fragment 6 „Die letzte Schicht“ (`FRAG6`, `f6Note`, `f6Cap`, Erfolg `mt-henrik`, Galerie 2×4 mit `memHint`, „NEU“ im Menü über `memNew`), geheimes Fragment 7 „Mit ihren Augen“ (`FRAG7`, `f7Hands`, `f7Sight`, Erfolg `mt-lina`, Siegel `memSeal`). Dazu viele Touch-Verbesserungen (größere Hinweise/Untertitel/Knöpfe), Galerie-Wackeln bei gesperrten Erinnerungen. Jeweils alle Szenen PC/Handy und Nächte 1–6 + Custom Night ohne Konsolenfehler getestet.
- 2026-12-19 bis 12-23 (Woche 3, 5 Updates): Schritt 15 versteckte Spuren (`HINTS`, `camHints`, `hintTrack`, Feld `hinweise`, Lupe `memLens`, Erfolg `mt-spuren`); Phase 4: Schritt 16 Menü erinnert sich (`menuMem`, `drawMenuMemory`, `MENU_LANT`, Lichtmotte landet auf „Erinnerungen“), 17 Polaroids im Büro (`FOTO_POS`, `fotoBild`, `drawFotos`, zittern bei Kasimir im Schacht), 18 Teichlicht (`pondLight*`, Kasimir schaut nach), 19 Morgen-Szene als 5. Szene von `ENDE` (`morgenStrasse`, `morgenBus`, `csSkipAt`), Otto trommelt nach dem Ende fröhlich (`MENU_DRUM_MEL`). Viele englische Texte behoben (`GWtr`, `en.js`). Jeweils PC/Handy, de/en, Nächte 1–6 + Custom Night ohne Konsolenfehler getestet.
- 2026-12-23: Schritt 19 – **Morgen-Szene** als 5. Szene von `ENDE` (12,5 s, ohne Text, kein Sepia; `morgenStrasse`, `morgenBus`): Dämmerung an der Mondscheinallee, das Theater mit dunklem Schild rechts, die Silhouette geht vom Theater zur Haltestelle (gleiches „H“-Schild wie im Intro), der erste Bus (Linie 12, warm erleuchtete Fenster) hält, Tür auf, sie steigt ein, sitzt am Fenster, der Bus fährt nach rechts weg; die Lichtmotte kreist an der Haltestelle, fliegt mit und steigt in den Morgen. Ton: Vögel, Bus kommt/bremst/Tür zischt/Klingel/fährt an. Wer erst in der Morgen-Szene überspringt, bekommt `endeGanz`/`mt-ende` trotzdem (`csSkipAt`). Verbessert: Idee umgesetzt – nach dem Ende trommelt Otto im Menü hell und fröhlich mit dem Anfang der Eröffnungs-Melodie von 1987 (`MENU_DRUM_MEL`), vorher weiter gedämpft. Getestet: Morgen-Szene PC 1366x860 und Handy quer 844x390 (de/en, `__gwMiss` leer), ENDE komplett (endeGanz gesetzt), Überspringen in Szene 4 (zählt) und 3 (zählt nicht), Menü 90 s mit Ende, Nächte 1–6 + Custom Night 20/20/20/5/20 (Niederlage) und 0/0/0/0/0 (Sieg) ohne Konsolenfehler. Nächster Schritt: 20 (Abspann mit Figuren-Kärtchen).
- 2026-12-24: Schritt 20 – **Abspann** (`ABSPANN`, `AB_CARDS`, `abCard`, `abCardPos`, `abSlot`, `abMoth`, 27 s, ohne Text): nur nach „Das Ende“ aus der Galerie (wird das Ende übersprungen, kein Abspann). Vor rotem Samtvorhang trommelt Otto im Lichtkegel die Eröffnungs-Melodie von 1987 (`drumSounds`), gemalte Kärtchen (Aquarell-Hintergrund, Papierkörnung) von Eula, Kasimir, Motte, Fidel, Linas Laterne und Henriks Sturmlampe ziehen nacheinander ins Licht und hängen sich mit Klammer an eine Schnur; zuletzt ein Kärtchen „du vor dem Theater“, Applaus, die Lichtmotte fliegt vom Laternen-Kärtchen hinüber und setzt sich darauf, Otto schaut ihr nach, leise Laternen-Melodie. Klassischer Figuren-Stil geht auch. Verbessert: Idee umgesetzt – nach dem Ende steckt der Busfahrschein „12 / 06:14“ an der Büro-Pinnwand neben den Polaroids (`busTicket` in `drawFotos`). Getestet: Abspann PC 1366x860 + Handy quer 844x390, Galerie-Ablauf (Ende → Abspann → Galerie; Ende übersprungen → direkt Galerie), Klassisch-Stil, Büro mit Fahrschein, en ohne neue fehlende Texte, Nächte 1–6 + Custom Night 20/20/20/5/20 (Niederlage) und 0/0/0/0/0 (Sieg) ohne Konsolenfehler. Fahrplan Phase 1–4 fertig; Phase 5 aus dem Ideen-Speicher angelegt. Nächster Schritt: 21.
