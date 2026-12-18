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
- Laternen-Melodie (`LSONG`) als Spieluhr im Teichraum-Kamerabild, wenn man Fragment 4 kennt.
- Kamera Teichraum: auf dem Wasser treibt ab Nacht 5 ein Papierflügel mit Augenfleck (Hinweis auf Fragment 4, Schritt 15).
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

- Kamera Speisesaal: ab Fragment 7 steht auf einem Tisch eine kleine Papierlaterne in Ball-Form, die vorher nicht da war (Hinweis für Schritt 15).
- Nach allen 7 Erinnerungen: im Hauptmenü fliegt ab und zu eine kleine leuchtende Motte quer durchs Bild.
- Fragment 7 „Mit ihren Augen“: im Büro-Foto „Heute Nacht“ den Glutwerk-Spielernamen klein auf das Namensschild schreiben (gruselig persönlich).
- Wachmann-Fotowand in der Galerie: Henrik (1993) und „du“ (heute) nebeneinander, erscheint nach Fragment 6 + 7.
- Ich-Sicht-Fragmente: leichtes Kinder-Atmen/Summen als Ton, damit man sofort merkt, durch wessen Augen man sieht.

## Log
- 2026-12-07 bis 12-13 (Woche 1, 6 Updates): Spiel veröffentlicht (5 Nächte, Nacht 6, Custom Night, 4 Animatronics, 9 Erfolge), Plan angelegt. Phase 1 fertig: Cutscene-System (`playCutscene(list, onEnd)`, Szenen mit `dur/sub/start/ev/draw`, Halten zum Überspringen), Intro `INTRO` (6 Szenen) = Erinnerung 0 „Wie alles begann“ in der Galerie, Erfolg `mt-intro`. Lautstärke-Optionen (`mondschein_lautstaerke`). Phase 2: Fragment-System (`FRAGS`, `playFragment`, `afterWin`, `frag:true` → `fragFx`, Ton über `csBus()`), Galerie „Erinnerungen“ (`memOpen/memRect`, 6 Plätze n=0–5), Fragment 1 „Eröffnung“, Fragment 2 „Samstagskonzert“ (`SONG`/`eulaSong`, `lina()`, `chairBack()`, `tinyMoth`), Erfolg `mt-erinnerung`. Anruf per Tippen stumm (`TAPE_MUTE`), Touch-Hinweise im Menü. Dazu (13.12.) Fragment 3 „Die Laterne“ (Werkraum, Lina bastelt die Mottenlaterne, riesiger Mottenschatten; Helfer `mothLantern`, `WING_F/WING_H`, `workRoom`, `deskLamp`, `craftLanterns`, `f3Hand`, `f3Room`) und Fix: Anruf-„stumm“-Knopf lag bei offener Kamera über CAM 8 (`tapeMute()`/`TAPE_MUTE_CAM`), lange Anrufzeilen passen sich an.
- 2026-12-14: Fragment 4 „Laternenfest“ (Nacht 4, Polaroid „Laternenfest, November 1993“, ~30 s): (1) Laternenumzug durch den dunklen Speisesaal als Schattenriss-Prozession, Kinder von der Seite mit leuchtenden Papierlaternen (Ball/Stern/Mond), Lina mit ihrer Mottenlaterne, Girlanden, links die Tür „TEICHRAUM“ mit grün schimmernden Bullaugen; eigene Laternen-Melodie (`LSONG`/`laternSong`, Glockenspiel + Summen) und Schritte. (2) Nahaufnahme: Lina bleibt stehen, die anderen ziehen weiter, eine kleine leuchtende Motte (`lightMoth`) kreist um ihre Laterne, Lina dreht sich um und folgt ihr zur Teichraum-Tür; Musik wird leiser. (3) Flur zum Teichraum von hinten: Lina geht zur Tür, ein Flügel öffnet sich, Wasserlicht, sie geht hinein, die Tür fällt zu, kurz warmes Laternenlicht im Bullauge, dann wird es dunkel → Blitz → Foto vom Umzug: in der Reihe fehlt ein Kind, ganz klein steht Lina mit ihrer Laterne vor der Teichraum-Tür. Zwei kurze Untertitel. Neue Helfer: `sideKid` (Kind seitlich, Blickrichtung `fx`, gibt Laternen-Aufhängung zurück), `f4Kid`, `paperLantern`, `glowAt`, `floorGlow`, `festHall`, `pondPort`, `pondHall` (gap/port/warm), `linaBack`, `linaBackLantern`, `crownIcon`, `f4Procession` (`noLina`, `photoLina`). Verbessert: Galerie – gesperrte Erinnerung antippen lässt sie wackeln und hebt „Überlebe Nacht N“ hervor (vorher passierte nichts); Beschriftungen und „Halten: Überspringen“ auf Touch-Geräten größer. Getestet: alle Szenen als Screenshot (PC 1366x860, Handy quer 844x390), Ablauf Nacht 4 → Fragment 4 → Nacht 5, Galerie mit Touch (Antippen, Halten zum Überspringen), Nächte 1–6 + Custom Night Sieg und Niederlage simuliert, keine Konsolenfehler. Nächster Schritt: Fragment 5 (Henrik allein im Büro 1993, stellt seine Lampe vor die Tür), danach Erfolg „Das ganze Bild“.
- 2026-12-15: Fragment 5 „Henriks Lampe“ (nach Nacht 5, vor dem Ende, ~33 s, Polaroid „Nachtwache, Dezember 1993“): (1) Henrik sitzt nachts allein im Büro (Foxys `buero.png`, abgedunkelt), Monitor flimmert, eine Motte umkreist seine Sturmlaterne, er greift nach der Lampe; „Winter 1993. Einer blieb.“ (2) Er trägt sie zur linken Tür, kniet sich hin, stellt sie auf die Schwelle, tritt zurück; Motten sammeln sich, tief im Flur zwei schwache Augen und große Flügel; „Er gab ihr sein Licht.“ (3) Weite Einstellung: Henrik schaut zur Tür, ein riesiger Mottenschatten zieht über die Wand, die Lampe flackert hell auf und geht aus, dann der Monitor, Dunkelheit, ein einzelnes Licht flattert weg; „Es war nicht genug.“ → Blitz → Foto vom leeren Büro mit erloschener Lampe. Ticken, Wind, Flügelschlag per WebAudio. Neue Helfer: `stormLamp`, `henrik` (Silhouette mit Mütze, crouch/sit/hand), `officeChair`, `f5Corridor`, `mothShade`, `farEyes`, `lampMoths`, `f5Dark`, `f5Mon`, `f5Tick`; Szenen können Untertitel jetzt zeitlich steuern (`subAt`/`subTo`). Erfolg „Das ganze Bild“ (`mt-ganzes-bild`, schwer, check liest `fragmente`). Verbessert: Untertitel in Cutscenes auf Touch-Geräten größer (26 statt 20); Galerie zeigt nach allen 5 Fragmenten „Alle Erinnerungen gefunden … fast alle.“ (Hinweis auf geheime Fragmente). Getestet: alle Szenen als Screenshot (PC 1366x860, Handy quer 844x390), Sieg Nacht 5 → Fragment 5 → Ende, Galerie mit 6 Einträgen, Nächte 1–6 + Custom Night (20/20/20/5) simuliert (Niederlage und Sieg ohne KI), keine Konsolenfehler. Nächster Schritt: Phase 3, Schritt 12 – End-Cutscene nach Nacht 5 (Laterne zum Teich tragen; Idee: Henriks Lampe taucht mit auf).
- 2026-12-16: End-Cutscene „Das Ende“ (`ENDE`, ~43 s, `playEnding(onEnd)`) nach Nacht 5 (nach Fragment 5) statt des Text-Endes: (1) 06:00 auf dem Monitor, Glockenschlag, Kamera fährt unter den Schreibtisch, dort liegt Linas Mottenlaterne und glimmt, deine Hand hebt sie auf („06:00 Uhr. Du lebst.“). (2) Ich-Sicht: du trägst sie durch den Flur zum Teichraum, die Tür öffnet sich von selbst, Wasserlicht. (3) Teichraum (neu: `pondRoom`, `EPOND`, Kasimir auf seinem Felsen): du setzt die Laterne aufs Wasser, eine leuchtende Motte kreist und fliegt hinein, Blitz, die Laterne leuchtet, die Laternen-Melodie kommt zurück, kleine Lichter steigen auf, am anderen Ufer leuchtet Henriks Sturmlaterne („Sie hat ihr Licht gefunden.“). (4) Morgendämmerung vor dem Theater, das Schild geht Buchstabe für Buchstabe aus, ein Licht fliegt in den Morgen. Danach kurze Karte mit leuchtender Laterne und „★ Nacht 6 und Custom Night freigeschaltet“ (jetzt nach 3,8 s statt 10 s wegklickbar). Helfer: `endArm`, `E1L`, `f6Rise`; `csSkipped` merkt, ob übersprungen wurde. Neues Feld `endeGanz` im Spielstand, geheimer Erfolg „Heimgeleuchtet“ (`mt-ende`, mittel, ohne Überspringen ansehen). Galerie: Knopf „Das Ende“ (ab Sieg Nacht 5) zum erneuten Ansehen. Verbessert: Touch-Hinweise „Tippen zum Weitermachen/Starten“ statt „Klicken“ und größer; Animatronics-Hinweis auf Touch größer. Getestet: alle Szenen als Screenshot (PC 1366x860, Handy quer 844x390), Sieg Nacht 5 → Fragment 5 → Ende → Karte → Menü, Galerie-Knopf + Überspringen (kein Erfolg), erneuter Sieg Nacht 5 → Ende direkt, Nächte 1–6 + Custom Night (20/20/20/5/20 und 0er) simuliert, keine Konsolenfehler. Nächster Schritt: Schritt 13 – geheimes Fragment 6 nach Nacht 6 (Henriks letzte Nacht); Galerie braucht dafür Platz (z. B. zweite Reihe oder Polaroids kleiner).
- 2026-12-17: Geheimes Fragment 6 „Die letzte Schicht“ (`FRAG6`, ~33 s, nur nach Sieg in Nacht 6, Polaroid „Letzte Schicht, Januar 1994“): (1) Henrik schreibt im Büro bei Schreibtischlampe den Zettel aus der Intro („Ruf mich nicht an. Ich ruf DICH an. – H.“, Buchstabe für Buchstabe, Kamera fährt heran), nimmt seine Mütze ab und legt sie auf den Tisch („Januar 1994. Die letzte Schicht.“). (2) Flur zum Teichraum: ein Licht fliegt voraus, Henrik geht ohne Mütze von hinten zur Tür, sie öffnet sich, er geht hinein, die Tür fällt zu, leise summt die Laternen-Melodie („Diesmal folgte er dem Licht.“). (3) 06:00, Morgenlicht, leeres Büro: Zettel und Mütze auf dem Tisch, Stuhl verschoben, das Telefon klingelt dreimal, niemand geht ran, Rauschen → Blitz → Foto. Helfer: `f6Note(p)` (gibt Stiftspitze zurück), `f6Cap`, `f6DeskLamp`, `f6Ring`, `ease`; `henrik()` kann jetzt `noCap` und `hand2` (rechter Arm). `FRAGS[6]` mit `geheim:true, frei:()=>save.beat6`, `fragOpen` nutzt `frei`; `afterWin` spielt es nach Nacht 6. Galerie in zwei Reihen à 4 (`memRect`, Platz 7 für Fragment 7 schon da, „Geheim“), Beschriftung über `memHint` (geheime verraten nichts; „Überlebe Nacht 6“ erst nach Nacht 5). Geheimer Erfolg „Die letzte Schicht“ (`mt-henrik`, mittel, check liest `fragmente`). Verbessert: Hauptmenü zeigt „NEU“ neben „Erinnerungen“, wenn eine freigeschaltete Erinnerung noch nicht angesehen ist (`memNew`; wer Nacht 6 schon vorher geschafft hat, findet so Fragment 6). Getestet: alle Szenen als Screenshot (PC 1366x860, Handy quer 844x390 mit Touch), Sieg Nacht 6 → Fragment 6 → Menü, zweiter Sieg → direkt Menü, Spielstand speichert `fragmente` [1–6], Galerie PC/Handy, Cutscene komplett durchgelaufen (33,6 s), Nächte 1–6 + Custom Night (20/20/20/5/20 und 0er) simuliert, keine Konsolenfehler. Nächster Schritt: Schritt 14 – geheimes Fragment 7 (Custom Night 20/20/20/5, Linas Sicht), Platz 7 in der Galerie ist vorbereitet (in `FRAGS[7]` mit `geheim:true, frei:()=>save.beatCustom`).
- 2026-12-18: Geheimes Fragment 7 „Mit ihren Augen“ (`FRAG7`, ~34,5 s, nur nach Sieg in der Custom Night 20/20/20/5, `frei:()=>save.beatCustom`, `afterWin` spielt es nach Nacht 7 = Custom Night): (1) Laternenfest 1993 in Ich-Sicht auf Kinderhöhe: Linas Hände halten die Mottenlaterne am Stab, die anderen Kinder ziehen vorbei, ein Licht kreist um ihre Laterne und fliegt zur Teichraum-Tür, der Blick schwenkt mit („Diesmal mit ihren Augen.“). (2) Teichraum: Kasimir auf seinem Felsen schaut zu (Augen glimmen), Eulas Walzer leise gesummt, kleine Lichter steigen aus dem Wasser, sie hebt die Laterne, das Licht fliegt hinein, alles wird weiß („Sie hatte keine Angst.“) – nichts Explizites. (3) Heute, durch die Augen der Motte (Facetten-Wabenmuster, Flügelschatten, bläulich, ohne Sepia): hinter dir ins Büro, du sitzt am Monitor, sie gleitet hinunter zur glimmenden Laterne unter dem Tisch („Sie sucht ihr Licht. Nicht dich.“) → Blitz → Foto „Heute Nacht“. Helfer: `f7Hands` (Kinderhände mit Laternenstab), `f7Eye`/`f7Sight` (Facettenauge), `f7Scr`. Galerie: Platz 7 heißt „Mit ihren Augen“ / „Custom Night“, gesperrt mit Hinweis „20/20/20/5“ (erst nach Nacht 6), „Alle Erinnerungen gefunden.“ wenn 1–7 gesehen. Geheimer Erfolg „Mit ihren Augen“ (`mt-lina`, mittel, check liest `fragmente`). Verbessert: gesperrtes Fragment 7 zeigt nach Fragment 6 ein verschnürtes rotes Mottensiegel statt „?“ (`memSeal`); Galerie-Zurück-Knopf auf Touch-Geräten größer (`memBack`). Getestet: alle Szenen als Screenshot (PC 1366x860, Handy quer 844x390), Sieg Custom 20/20/20/5 → Fragment 7 komplett durchgelaufen → Menü, Spielstand `fragmente` [1–7], Galerie PC/Handy (Siegel, Hinweis), Nächte 1–6 + Custom Night simuliert (Sieg ohne KI und Niederlage), keine Konsolenfehler; Szene 2 zeichnet ohne GPU ~28 ms (Kasimir-Augen nur noch als `renderEyes`, vorher 55 ms). Offen: Kasimirs Augen in Szene 2 im Sepia kaum sichtbar. Nächster Schritt: Schritt 15 – versteckte Hinweise in den Kameras (nur sichtbar, wenn man das Fragment kennt).
