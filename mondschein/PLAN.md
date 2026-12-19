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
- Eula summt auf der Kamera manchmal zwei Töne aus dem Walzer, wenn man sie lange beobachtet.
- Englische Fassung des Spiels (Menü, Anrufe, Untertitel) über `../lang.js`.
- Die Motte im Spiel trägt sichtbar Linas Laterne mit den zwei Augenflecken und „LINA“ (`mothLantern` aus Fragment 3 in `rMotte` wiederverwenden).
- Riesiger Mottenschatten an der Bürowand, kurz bevor die Motte zuschlägt (wie in Fragment 3).
- Lina summt Eulas Walzer: in Nacht 4–5 hört man manchmal ganz leise ein paar Töne davon aus der Lüftung.
- Galerie: Fragmente zeigen beim Darüberfahren eine kleine bewegte Vorschau statt eines Standbilds.
- Laternen-Melodie (`LSONG`) als Spieluhr im Teichraum-Kamerabild, wenn man Fragment 4 kennt.
- Henriks Sturmlaterne (`stormLamp`) steht ab Nacht 5 dunkel in der linken Bürotür-Ecke, wenn man Fragment 5 kennt (Hinweis für Schritt 15).
- Henriks Mütze hängt im Büro an einem Haken – Klick darauf spielt ganz leise das Ticken aus Fragment 5.
- Galerie: Rückseite des Fotos „Nachtwache, Dezember 1993“ zeigt einen Dienstplan, auf dem nur noch „H.“ steht.
- Fragment-Untertitel auf Englisch (Feld `sub_en`), sobald das Spiel eine englische Fassung bekommt.
- Galerie: Rückseite der Polaroids umdrehen (Klick auf Ecke) – dort steht ein kurzer handschriftlicher Satz (z. B. „Wer hat das Foto gemacht?“).
- Nach dem Ende: Im Büro von Nacht 6 steht die Laterne leuchtend auf dem Schreibtisch statt darunter (Hinweis, dass sie „zu Hause“ ist).
- Teichraum-Kamera nach dem Ende: auf dem Wasser schwimmt ein kleines warmes Licht, Kasimir schaut es an.
- Abspann nach „Das Ende“: Namen der Figuren als gemalte Kärtchen (ohne viel Text), Otto trommelt den Takt dazu.
- Morgen-Szene des Endes: die Spielfigur (Silhouette) steigt in den ersten Bus des Tages – Kreis zur Intro-Busfahrt.
- Henriks Mütze (`f6Cap`) liegt ab Fragment 6 im heutigen Büro rechts auf dem Schreibtisch (Hinweis für Schritt 15); Klick darauf → ganz leises Telefonklingeln.
- Anruf in Nacht 6: kurzes Rauschen, dann nur ein Satz „…bist du noch da?“ – ab Fragment 6 klingt er, als käme er aus dem Teichraum (Hall, Wassertropfen).
- Kamera Teichraum: auf dem Felsrand liegt ab Fragment 6 ein einzelner Wachmann-Handschuh (sehr dunkel, nur mit Kamera-Zoom sichtbar).

- Nach allen 7 Erinnerungen: im Hauptmenü fliegt ab und zu eine kleine leuchtende Motte quer durchs Bild.
- Fragment 7 „Mit ihren Augen“: im Büro-Foto „Heute Nacht“ den Glutwerk-Spielernamen klein auf das Namensschild schreiben (gruselig persönlich).
- Wachmann-Fotowand in der Galerie: Henrik (1993) und „du“ (heute) nebeneinander, erscheint nach Fragment 6 + 7.
- Ich-Sicht-Fragmente: leichtes Kinder-Atmen/Summen als Ton, damit man sofort merkt, durch wessen Augen man sieht.
- Spuren lebendig machen: die Spur bewegt sich ganz kurz, wenn man sie zum ersten Mal findet (Stuhl wackelt, Flügel dreht sich, Schlüssel klirren leise).
- Kamera Ostflur: die Kinderzeichnungen an der Wand tauschen sich nach dem Ende gegen eine Zeichnung von Lina mit Laterne aus.
- Galerie: Klick auf die Lupe zeigt das Kamerabild der Spur als kleines Standbild (wo man sie gefunden hat).
- Phase 4 „Nach dem Ende“: kleine Epilog-Szenen im Menü (Theater bei Tag, Schild repariert), wenn alle Spuren gefunden sind.

## Log
- 2026-12-07 bis 12-13 (Woche 1, 6 Updates): Spiel veröffentlicht (5 Nächte, Nacht 6, Custom Night, 4 Animatronics, 9 Erfolge), Plan angelegt. Phase 1 fertig: Cutscene-System (`playCutscene(list, onEnd)`, Szenen mit `dur/sub/start/ev/draw`, Halten zum Überspringen), Intro `INTRO` (6 Szenen) = Erinnerung 0 „Wie alles begann“ in der Galerie, Erfolg `mt-intro`. Lautstärke-Optionen (`mondschein_lautstaerke`). Phase 2: Fragment-System (`FRAGS`, `playFragment`, `afterWin`, `frag:true` → `fragFx`, Ton über `csBus()`), Galerie „Erinnerungen“ (`memOpen/memRect`, 6 Plätze n=0–5), Fragment 1 „Eröffnung“, Fragment 2 „Samstagskonzert“ (`SONG`/`eulaSong`, `lina()`, `chairBack()`, `tinyMoth`), Erfolg `mt-erinnerung`. Anruf per Tippen stumm (`TAPE_MUTE`), Touch-Hinweise im Menü. Dazu (13.12.) Fragment 3 „Die Laterne“ (Werkraum, Lina bastelt die Mottenlaterne, riesiger Mottenschatten; Helfer `mothLantern`, `WING_F/WING_H`, `workRoom`, `deskLamp`, `craftLanterns`, `f3Hand`, `f3Room`) und Fix: Anruf-„stumm“-Knopf lag bei offener Kamera über CAM 8 (`tapeMute()`/`TAPE_MUTE_CAM`), lange Anrufzeilen passen sich an.
- 2026-12-14 bis 12-18 (Woche 2, 5 Updates): Fragment 4 „Laternenfest“ (`f4Procession`, `LSONG`, `sideKid`, `paperLantern`, `pondHall`), Fragment 5 „Henriks Lampe“ (`stormLamp`, `henrik`, `subAt/subTo`), Erfolg `mt-ganzes-bild`, End-Cutscene `ENDE`/`playEnding` (Feld `endeGanz`, geheimer Erfolg `mt-ende`, Galerie-Knopf „Das Ende“), geheimes Fragment 6 „Die letzte Schicht“ (`FRAG6`, `f6Note`, `f6Cap`, Erfolg `mt-henrik`, Galerie 2×4 mit `memHint`, „NEU“ im Menü über `memNew`), geheimes Fragment 7 „Mit ihren Augen“ (`FRAG7`, `f7Hands`, `f7Sight`, Erfolg `mt-lina`, Siegel `memSeal`). Dazu viele Touch-Verbesserungen (größere Hinweise/Untertitel/Knöpfe), Galerie-Wackeln bei gesperrten Erinnerungen. Jeweils alle Szenen PC/Handy und Nächte 1–6 + Custom Night ohne Konsolenfehler getestet.
- 2026-12-19: Schritt 15 – versteckte Spuren in den Kameras (`HINTS`, `camHints(cam)` am Ende von `drawRoom`, nur sichtbar wenn das Fragment in `fragmente` steht): Bühne – verblichenes Band „ERÖFFNUNG 1987“ (F1) und ein einzelner Kinderstuhl mit roter Schleife vorn links (F2); Werkstatt – Papierflügel mit „LINA“ auf dem Boden (F3); Teichraum – treibender Papierflügel mit Augenfleck (F4) und Henriks Schlüsselbund mit Anhänger „H.“ am hinteren Rand (F6); Westflur – Henriks erloschene Sturmlaterne (F5, über Foxys Bild gezeichnet, Bild unverändert); Speisesaal – kleine glimmende Ball-Laterne auf dem linken Tisch (F7). Neue Helfer `paperWing`, `hintKeys`, `hintTrack(dt)` (in `updatePlay`): Spur 1,5 s auf der Kamera = gefunden, leiser Zwei-Ton-Klang, gespeichert im neuen Feld `hinweise`; Galerie zeigt dann eine kleine Lupe auf dem Polaroid (`memLens`). Geheimer Erfolg „Spurensucher“ (`mt-spuren`, mittel, check liest `hinweise`). en.js: „ERÖFFNUNG 1987“. Behoben: Plakat „LATERNENFEST 1993“ in der Werkstatt lag komplett hinter der Kamera-Karte → nach links unter die Lochwand verschoben. Verbessert: Kasimirs Augen in Fragment 7, Szene 2 glimmen jetzt sichtbar (offener Punkt von gestern). Getestet: alle Kameras mit/ohne Fragmente (PC 1366x860), Spuren-Erkennung + Erfolg (PC und Handy quer 844x390), Galerie PC/Handy, Nächte 1–6 + Custom Night (Sieg ohne KI und Niederlage) ohne Konsolenfehler. Fahrplan Phase 1–3 ist damit fertig. Nächster Schritt: neue Inhalte aus dem Ideen-Speicher wählen und als Phase 4 in den Fahrplan schreiben (Vorschlag: Polaroids an der Büro-Pinnwand, Henriks Mütze im Büro, Motte trägt Linas Laterne).
