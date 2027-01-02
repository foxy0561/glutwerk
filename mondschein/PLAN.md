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
- [x] 21. Teichlicht beobachten: wer das Licht im Teichraum (Schritt 18) 10 s am Stück auf CAM 7 ansieht, hört Eulas Walzer ganz leise als Spieluhr.
- [x] 22. Abspann-Galerie: Klick auf ein Kärtchen im Abspann lässt die Figur kurz reagieren (Otto zwinkert, Eula plustert sich, Kasimir quakt) – ohne Text.
- [x] 23. Menü-Wetter nach Fortschritt: vor dem Ende Regen am Bildrand, nach dem Ende klare Nacht mit Mond.
- [x] 24. Intro nach dem Ende: im Bus sitzt in der letzten Reihe eine kleine leuchtende Motte am Fenster.

### Phase 6 – Spuren der Nacht (ab 2026-12-29, aus dem Ideen-Speicher)
Kleine wortlose Details, die die Geschichte im Spiel selbst weitererzählen, immer nur mit passendem Fortschritt.
- [x] 25. Henriks Sturmlaterne steht ab Fragment 5 dunkel in der linken Büro-Ecke (über `buero.png` gezeichnet, Bild unverändert); nach dem ganzen Ende glimmt sie ganz schwach.
- [x] 26. Kamera Ostflur nach dem Ende: zwischen den Kinderzeichnungen hängt eine neue Zeichnung von Lina mit ihrer Laterne (`flat`-Stil).
- [x] 27. Morgen-Szene: Kasimirs Teichlicht ist durch das obere Theaterfenster schwach zu sehen, bis der Bus abfährt.
- [x] 28. Abspann: Wer Fragment 7 kennt, sieht im „Du“-Kärtchen eine winzige Laterne in der Hand der Silhouette.

### Phase 7 – Letzte Lichter (ab 2027-01-01, aus dem Ideen-Speicher)
Kleine wortlose Abschlüsse rund um das Ende, immer nur mit passendem Fortschritt.
- [x] 29. Abspann „Zugabe“: Wer in einem Abspann alle 7 Kärtchen und Otto antippt, verbeugen sich am Schluss alle Kärtchen an der Schnur gleichzeitig (geheimer Erfolg, leicht).
- [ ] 30. Polaroid „Heute Nacht“ (F7) an der Büro-Pinnwand zeigt nach dem Ende im Hintergrund ein winziges warmes Licht auf dem Wasser.
- [ ] 31. Henriks Sturmlaterne im Büro: Kommt die Motte ins Büro, beugt sich die kleine Flamme kurz zu ihr hin (nur nach dem Ende, reine Deko).
- [ ] 32. Nacht 6 nach dem Ende: Das Teichlicht auf CAM 7 treibt ganz langsam zur Tür des Teichraums und geht um 6 Uhr aus (Kreis zu Henriks letzter Schicht).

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
- Morgen-Szene: Im Busfenster spiegelt sich kurz Henriks Sturmlaterne, wenn man Fragment 6 kennt (er ist „mitgefahren“).
- Abspann: Wer ihn ganz ansieht, bekommt in der Galerie neben „Das Ende“ einen kleinen Vorhang-Knopf, um nur den Abspann zu sehen.
- Abspann: Wer die Custom Night 20/20/20/5/20 geschafft hat, sieht Otto am Schluss eine Verbeugung machen (Rig `act`/`arms`).
- Busfahrschein an der Pinnwand: in Nacht 6 nach dem Ende flattert er kurz im Ventilator-Wind wie Henriks Zettel.
- Teichlied: Während die Spieluhr im Teichraum spielt, schwimmt das Licht langsamer und Kasimir wiegt den Kopf im Dreivierteltakt.
- Teichlied: Wer es 3-mal ganz gehört hat, findet danach im Büro eine kleine Spieluhr auf dem Schreibtisch (Klick: drei Töne).
- Stromausfall mit Eulas Walzer: Eulas Augen flackern im Dunkeln genau im Takt der Spieluhr-Töne.
- Anruf-Untertitel liegen auf CAM 7 über dem Teichlicht – während eines Anrufs könnte das Licht in die hintere Teichhälfte ausweichen.
- Kärtchen-Motiv als Belohnung: nach allen Spuren (`hinweise`) hängt ein kleines Abspann-Kärtchen von Kasimir neben dem Busfahrschein.
- Abspann: Die Lichtmotte macht einen kleinen Umweg zu dem Kärtchen, das man zuletzt angetippt hat, bevor sie sich auf „Du“ setzt.
- Galerie: Der Vorhang-Knopf geht beim Draufzeigen richtig auf, dahinter blitzt kurz Ottos Trommel auf.
- Abspann: Antippen des dunklen Bühnenbodens lässt ein unsichtbares Publikum ganz leise klatschen (wie in Fragment 1).

- Menü-Fenster: Ganz selten huscht vor dem Ende im Blitz eine Mottensilhouette außen am Fensterglas vorbei.
- Mondstrahl: Wer nach dem Ende lange im Menü bleibt, sieht den Mondstrahl ganz langsam über den Boden zu Linas Laterne wandern.
- Intro nach dem Ende: Im Büro (letzte Intro-Szene) liegt neben Henriks Zettel schon ein kleiner Busfahrschein – als hätte man das alles schon einmal erlebt.
- Busfahrt: Die Lichtmotte setzt sich an der Haltestelle kurz auf das gelbe „H“-Schild, bevor sie zur Tür fliegt.
- Theater von außen nach dem Ende: In der Pfütze vor der Tür spiegelt sich der Mond, und eine Welle läuft durch, wenn die Figur hineintritt.
- Zeitungsanzeige nach dem Ende: Am Rand der Zeitung ist eine winzige Mottenzeichnung mit Kuli gekritzelt.
- Henriks Sturmlaterne: Wer im Stromausfall nach dem Ende lange auf sie schaut (Büro nach links geschwenkt), dem leuchtet sie für einen Atemzug etwas heller – als würde Henrik kurz aushelfen (kein Spielvorteil).
- Winter-Menü: Auf Ottos Trommel liegt im Dezember eine kleine Schneehaube / Lichterkette am Fensterrahmen.
- Silvester: Um Mitternacht (12 AM) in einer Nacht am 31.12. hört man durchs Mauerwerk ganz dumpf ein paar Böller – Otto zuckt auf der Kamera.
- Linas Zeichnung im Ostflur: Wenn Eula auf CAM 5 steht, dreht sie den Kopf ganz leicht zur Zeichnung (nur nach dem Ende).
- Linas Zeichnung: Im Stromausfall ist auf CAM 5 nur noch das kleine Glimmen der gemalten Laterne zu sehen (Kamera aus, aber man „weiß“, dass es da ist) – als Schatten im Notlicht-Bild.
- Kinderzeichnungen im Abspann: Die Kärtchen von Otto/Eula/Kasimir wechseln am Schluss kurz in den Wachsmalstil der Ostflur-Bilder.
- Silvester: Bei den Böllern um 12 AM fällt im Büro eine einzelne Luftschlange aus dem Lüftungsgitter (nur 31.12./1.1.).
- Galerie: Linas Wachsmal-Zeichnung als kleines Bild neben dem Polaroid „Die Laterne“, sobald man sie im Ostflur gesehen hat.
- Rundfenster über der Theatertür: Wer im Menü lange wartet, sieht nach dem Ende auch dort (Menüfenster) ganz klein das warme Teichlicht in einem fernen Fenster.
- Morgen-Szene: Kurz bevor der Bus abfährt, flackert das Teichlicht im Rundfenster einmal auf – wie ein Winken.
- Morgen-Szene an Silvester: Ein vergessener Luftballon treibt über die Dächer in den Morgenhimmel, die Lichtmotte begleitet ihn ein Stück.
- Konfetti: Die Silhouette hinterlässt beim Gehen über den Gehweg kleine Wirbel im Konfetti.
- Abspann: Die kleine Laterne in deiner Hand leuchtet heller, je mehr Spuren (`hinweise`) man gefunden hat.
- Morgen-Szene nach Fragment 7: Die Silhouette trägt beim Einsteigen in den Bus die kleine Laterne, die Lichtmotte fliegt daneben her.
- Custom-Night-Auswahl: Wer Fragment 7 kennt, hört beim Einstellen von 20/20/20/5 ganz leise drei Töne der Laternen-Melodie (`LSONG`).
- Menü nach Fragment 7: Neben Linas glimmender Laterne unten im Menü liegt eine kleine rote Haarschleife (wie auf ihrer Zeichnung im Ostflur).
- Neujahrsnacht im Spiel: Auf CAM 1 hängt am 31.12./1.1. eine schiefe Papiergirlande über der Bühne, die bei Ottos Bewegungen schaukelt.
- Zugabe-Fortschritt auch bei Otto zeigen: nach dem Antippen glänzt der Mond auf seiner Trommel kurz golden nach.
- Nach der Zugabe fällt beim nächsten Abspann ein einzelnes Blütenblatt / eine Papierrose von oben auf die Bühne (Publikum bedankt sich).
- Zugabe: Die Lichtmotte macht bei der Verbeugung einen kleinen Looping über der Schnur.
- Galerie: Wer die Zugabe kennt, sieht am Vorhang-Knopf eine winzige goldene Wäscheklammer.

## Log
- 2026-12-07 bis 12-13 (Woche 1, 6 Updates): Spiel veröffentlicht (5 Nächte, Nacht 6, Custom Night, 4 Animatronics, 9 Erfolge), Plan angelegt. Phase 1 fertig: Cutscene-System (`playCutscene(list, onEnd)`, Szenen mit `dur/sub/start/ev/draw`, Halten zum Überspringen), Intro `INTRO` (6 Szenen) = Erinnerung 0 „Wie alles begann“ in der Galerie, Erfolg `mt-intro`. Lautstärke-Optionen (`mondschein_lautstaerke`). Phase 2: Fragment-System (`FRAGS`, `playFragment`, `afterWin`, `frag:true` → `fragFx`, Ton über `csBus()`), Galerie „Erinnerungen“ (`memOpen/memRect`, 6 Plätze n=0–5), Fragment 1 „Eröffnung“, Fragment 2 „Samstagskonzert“ (`SONG`/`eulaSong`, `lina()`, `chairBack()`, `tinyMoth`), Erfolg `mt-erinnerung`. Anruf per Tippen stumm (`TAPE_MUTE`), Touch-Hinweise im Menü. Dazu (13.12.) Fragment 3 „Die Laterne“ (Werkraum, Lina bastelt die Mottenlaterne, riesiger Mottenschatten; Helfer `mothLantern`, `WING_F/WING_H`, `workRoom`, `deskLamp`, `craftLanterns`, `f3Hand`, `f3Room`) und Fix: Anruf-„stumm“-Knopf lag bei offener Kamera über CAM 8 (`tapeMute()`/`TAPE_MUTE_CAM`), lange Anrufzeilen passen sich an.
- 2026-12-14 bis 12-18 (Woche 2, 5 Updates): Fragment 4 „Laternenfest“ (`f4Procession`, `LSONG`, `sideKid`, `paperLantern`, `pondHall`), Fragment 5 „Henriks Lampe“ (`stormLamp`, `henrik`, `subAt/subTo`), Erfolg `mt-ganzes-bild`, End-Cutscene `ENDE`/`playEnding` (Feld `endeGanz`, geheimer Erfolg `mt-ende`, Galerie-Knopf „Das Ende“), geheimes Fragment 6 „Die letzte Schicht“ (`FRAG6`, `f6Note`, `f6Cap`, Erfolg `mt-henrik`, Galerie 2×4 mit `memHint`, „NEU“ im Menü über `memNew`), geheimes Fragment 7 „Mit ihren Augen“ (`FRAG7`, `f7Hands`, `f7Sight`, Erfolg `mt-lina`, Siegel `memSeal`). Dazu viele Touch-Verbesserungen (größere Hinweise/Untertitel/Knöpfe), Galerie-Wackeln bei gesperrten Erinnerungen. Jeweils alle Szenen PC/Handy und Nächte 1–6 + Custom Night ohne Konsolenfehler getestet.
- 2026-12-19 bis 12-23 (Woche 3, 5 Updates): Schritt 15 versteckte Spuren (`HINTS`, `camHints`, `hintTrack`, Feld `hinweise`, Lupe `memLens`, Erfolg `mt-spuren`); Phase 4: Schritt 16 Menü erinnert sich (`menuMem`, `drawMenuMemory`, `MENU_LANT`, Lichtmotte landet auf „Erinnerungen“), 17 Polaroids im Büro (`FOTO_POS`, `fotoBild`, `drawFotos`, zittern bei Kasimir im Schacht), 18 Teichlicht (`pondLight*`, Kasimir schaut nach), 19 Morgen-Szene als 5. Szene von `ENDE` (`morgenStrasse`, `morgenBus`, `csSkipAt`), Otto trommelt nach dem Ende fröhlich (`MENU_DRUM_MEL`). Viele englische Texte behoben (`GWtr`, `en.js`). Jeweils PC/Handy, de/en, Nächte 1–6 + Custom Night ohne Konsolenfehler getestet.
- 2026-12-24 bis 12-28 (5 Updates): Schritt 20 Abspann (`ABSPANN`, `AB_CARDS`, `abCard`), Busfahrschein (`busTicket`); 21 Teichlied (`teichLied*`, Feld `save.teichLied`, Erfolg `mt-teichlied`, `walzerSpieluhr`); 22 Kärtchen reagieren (`abR`, `abHit`, `abReact`), Vorhang-Knopf `MEM_AB`/`playAbspann` (Feld `save.abspann`), `updCursor`; 23 Menü-Wetter (`MW`, `mwet`, `menuWetterUpdate`, `drawMenuWetter`: Regen/Blitz vorher, klare Mondnacht nach dem Ende, `RUHIG` beachtet). Teichlicht weicht bei Anrufen nach hinten aus (`PLB`). „SICHERHEIT“ steckt in `buero.png` (bleibt deutsch). Jeweils PC/Handy, Nächte 1–6 + Custom Night ohne Konsolenfehler. 28.12.: Schritt 24 Lichtmotte im Bus (`busMotte(t)`), Theater von außen nach dem Ende wird klar (`klar` in Szene 4 von `INTRO`).
- 2026-12-29 bis 12-31 (3 Updates): Schritt 25 Henriks Sturmlaterne im Büro (`HL`, `henrikLampe()`, `henrikLampeNach()`, auch im Notlicht), Winter/Silvester im Menüfenster (`mwFest`/`mwF`, `mwFeuerwerk`, `FW_PER`); Schritt 26 Linas Zeichnung im Ostflur (`LB`, `linaBild()`, `linaBildSchein()`), Silvester-Böller in der Nacht (`BOELLER`); Schritt 27 Teichlicht im Rundfenster der Morgen-Szene (`morgenTeichFenster(t)`), Neujahrs-Konfetti (`neujahrKonfetti()`), größerer Steuerhinweis auf dem Handy. Jeweils PC/Handy (hoch/quer), Nächte 1–6 + Custom Night 20/20/20/5/20 bis 6 Uhr mit/ohne Ende ohne Konsolenfehler. Hinweis: Henriks Laterne liegt bei mittiger Büroansicht unter „Usage“ (bewusst so).
- 2027-01-01: Schritt 28 – **Laterne im „Du“-Kärtchen** (`abDuLaterne(t,rk)`): Wer Fragment 7 kennt, sieht im Abspann auf deinem Kärtchen eine winzige, leicht pendelnde Mottenlaterne in der Hand der Silhouette (Arm mit Lichtkante, warmer Schein; beim Antippen leuchtet sie auf und schwingt). Die Lichtmotte setzt sich dann am Schluss direkt über die kleine Laterne statt oben links aufs Kärtchen (`abMoth`, Ziel `Z`). Behoben: **Anruf-Untertitel auf dem Handy liefen über den Rand** (bei offener Kamera links abgeschnitten und über der Kamerakarte): die Handy-Schriftgröße wurde an 18 px statt an der größeren Handy-Schrift gemessen (`fsR` in `drawHUD`); lange Zeilen werden jetzt sauber zweizeilig. Neu geplant: Phase 7 (Schritte 29–32). Getestet: Abspann mit/ohne Fragment 7 zu mehreren Zeitpunkten + Antippen PC 1366x860 und Handy 390x844; Büro und alle 8 Kameras PC und Handy quer 844x390 (Anruf Nacht 4); Galerie und Intro de/en auf dem Handy; Nächte 1–6 + Custom Night 20/20/20/5/20 bis 6 Uhr (Sieg) mit und ohne Ende – ohne Konsolenfehler. Nächster Schritt: 29.
- 2027-01-02: Schritt 29 – **Zugabe im Abspann** (`abTap`, `abZ`, `abBow`, `abZugabePlan`, `abZugabe`): Wer in einem Abspann alle 7 Kärtchen und Otto antippt, bekommt am Schluss eine gemeinsame Verbeugung (Kärtchen kippen an der Klammer nach vorn, dein Kärtchen neigt sich, die Lichtmotte geht mit, Otto verbeugt sich, Publikum klatscht). Kommt das letzte Antippen spät, verlängert sich der Abspann kurz. Neues Feld `save.zugabe`, geheimer Erfolg `mt-zugabe` „Zugabe!“ (leicht). Neuer Cutscene-Haken `tick(t)` in `updateCS`. Verbessert: Angetippte Kärtchen bekommen eine goldene, leuchtende Wäscheklammer (dein Kärtchen einen Goldrand) – wortloser Fortschritt. Behoben: Schnelles Antippen im Abspann konnte als „Halten: Überspringen“ zählen und den Abspann abbrechen; ein kurzer Tipp auf ein Kärtchen zählt jetzt 0,4 s lang nicht mit (`CS.noHold`), langes Halten überspringt weiter. Getestet: Zugabe PC 1366x860, Handy hoch 390x844 (echte Touch-Taps) und quer 844x390, frühes/spätes Antippen, Überspringen durch Halten (Abspann und Intro); Menü/Büro/CAM 7/Galerie PC und Handy quer; Nächte 1–6 + Custom Night 20/20/20/5/20 bis 6 Uhr mit/ohne Ende – ohne Konsolenfehler. Nächster Schritt: 30.
