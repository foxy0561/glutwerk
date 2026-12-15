# Fidel, der Zauberfuchs – Plan (2× täglich)

Wird von der Aufgabe „Mondschein-Theater: Fidel“ zweimal am Tag gelesen und fortgeschrieben.
Zuständig für: **Fidel** (Figur, Aussehen, Animationen, Todes-Animation), **seine Mechanik** (Umdrehen, Licht hinten, Schock-Podest, Balance) und **den hinteren Bereich** (Zauberbühne, Vorhang, Lampe, Podest, Atmosphäre).
Nicht zuständig: andere Animatronics, „Mein Laden“ (→ `VERBESSERUNGEN.md`), Story/Fragmente (→ `PLAN.md`).

## So funktioniert Fidel (Stand 2026-12-15)
- **Foxys Figuren-Bilder** (`img/figuren/otto|eula|kasi|motte|fidel.png`, seit 2026-12-13): Die Animatronics werden standardmäßig als diese Bilder gezeichnet (`SPR`, `SPRIMG`, `useSpr`, `rSprite`, `headY`; Augenleuchten über `SPR[kind].e`). Bilder nie verändern/ersetzen. Die gezeichneten Figuren (`rOtto` usw.) bleiben als Option „Figuren-Stil: Klassisch“ und für Kinderzeichnungen (`flat`). Neue Animationen für Bilder nur über ganze-Figur-Bewegung (Kippen, Atmen, Wackeln, Skalieren) oder neue Einzelteil-Bilder, die Foxy liefert.
- Code-Abschnitte in `index.html`: `rFidel` (Zeichnung), `HINTER DIR: FIDEL` (`FOXP`, `CURT_OPEN`, `PODEST`, `TURNBTN`, `toggleTurn`, `foxShock`, `updateFox`, `drawBackScene`, `drawPodest`, `drawBack`, `drawTurnBtn`), `drawFoxScare` (eigene Todes-Animation, 2,3 s): 0–0,4 s Vorhang fegt übers Bild, 0,4 s schiefes „Tadaa“ (Ton in `update`, Merker `G.foxTadaa`), Augen + Zauber-Puff, 0,75 s Schrei + Bild reißt wie ein Vorhang auf (`foxTear`), Sprung nach vorn, ab 0,8 s hüpft der Zylinder vom Kopf und fällt rechts aus dem Bild (Rig-Parameter `o.hatFly=[Drehung,dx,dy]` in `rigAng`, nur im Bild-Stil) mit Zauberfunken, Spielkarten wirbeln. Hintergrund wird einmal je Nacht klein in `foxBg` (320×180) gerechnet und weich hochskaliert – kein `ctx.filter` pro Bild (war ohne GPU 2–3 s pro Bild, auf iPhones nicht unterstützt).
- **Hinterer Bereich = Rückseite DESSELBEN Büros** (Foxy-Wunsch): gleiche Holzvertäfelung, Fliesenband (y 420–460) und Boden wie `drawOfficeBase`; Zauberbühne nur als schmale Vorhang-Nische `NISCHE` (x 505, y 150, 270×310) mit Wandlampe darüber. Dazu Aktenschrank mit Kassetten, Garderobe mit Wachmann-Jacke, Plakat „Fidels große Show“, Wanduhr, Sicherungskasten, Stuhllehne vorne. Keinen großen separaten Raum daraus machen.
- **Posen (seit 2026-12-14 abends)**: `foxPose(lit)` gibt je Stufe Rig-Werte zurück (`htilt` = Kopf schief, neu in `rigAng`; `arms`, `act`, `scare`, `tilt`, `ph`). Bei jeder Bewegung und nach jedem Schock würfelt `f.pose` (0–1) eine neue Haltung (Seite der Kopfneigung, Takt). Stufe 1 späht schief aus dem Vorhang, 2 hebt die Hand wie zur Vorführung, 3 legt den Kopf schief, 4 ruckt nervös mit dem Kopf und zittert, 5 greift nach dir und zuckt stark. Im Dunkeln unruhiger. Leuchtaugen bekommen dieselben Werte (folgen dem Kopf).
- **Ton-Hinweise (seit 2026-12-15)**: Schaut man nach vorn (`!G.back`) und Fidel ist auf Stufe 1+, spielt `foxSound()` alle `rnd(6,10)−pos·0,9` s (Zähler `f.snd`) einen Hinweis: Stufe 1–2 Vorhangrascheln (2 manchmal leises Kichern), 3–4 leise Schritte (+ Kichern 40 %, auf 4 tiefer), 5 Atmen. Lauter je näher. Stereo über einen festen `StereoPannerNode` (`foxPanTo(x)`, gespiegelt: hinten links = vorne rechts). Nur bei KI > 0.
- **Licht hinten (seit 2026-12-15 abends)**: Hängelampe pendelt leicht (`sw`, Drehpunkt an der Decke über der Nische), mit Lichtkegel und Staub im Licht. `BL_WARN`=1,3 s vor jedem Ausfall flackert sie (`backLampK()` gibt die sichtbare Helligkeit 0–1, je näher am Ausfall desto öfter dunkel) und knistert einmal (`lampBuzz()`, auch hörbar, wenn man nach vorn schaut, dann leiser; Merker `g.blWarned`). Nach dem Ausfall glimmt sie `BL_WARM`=0,9 s wieder an (`g.blWarm`). Nur Optik/Ton: mechanisch gilt weiter allein `g.backLight`.
- Anruf-Untertitel und „stumm“-Knopf nutzen in der Rückansicht das linke Kamera-Layout (`tapeCam()` prüft auch `G.turnA`), damit nichts über dem Podest liegt.
- Umdrehen: Taste S / Knopf unten rechts (`G.back`, Überblendung `G.turnA`). Kamera geht nur nach vorne.
- 6 Stufen `G.fox.pos` 0–5: hinter dem Vorhang → späht → am Vorhang → im Raum → nah → direkt hinter dir; nächste Bewegung = Jumpscare.
- Bewegt sich nur, wenn man nicht hinsieht. Im Licht beobachtet erstarrt er. Licht hinten fällt zufällig aus (`blTimer`, `blOff`): dann bewegt er sich auch beim Hinsehen und doppelt so schnell. Bei Stromausfall ist hinten immer dunkel.
- Schock-Effekt nur AM Animatronic (Foxy-Wunsch): knisternde Entladungen über den Körper, Funken, bläuliches Leuchten; kein Strahl vom Podest zu Fidel. Während des Effekts (0,6 s) bleibt er an der getroffenen Stelle (`shockAt`) und weicht erst danach zurück.
- Schock-Podest `PODEST` (x 1010, y 405, endet über dem Umdreh-Knopf `TURNBTN` y 668; X / anklicken): −8 % Strom, 2,2 s Abklingzeit. Ergebnis zufällig, besser je näher: kein Effekt `0.45−0.35·nah`, ganz zurück `0.10+0.55·nah`, sonst halb zurück.
- KI je Nacht (5. Wert in `NIGHT_AI`): N1 0, N2 2, N3 4, N4 7, N5 10, N6 15; Custom Night 0–20. Steigt ab 2 Uhr wie die anderen.
- Stufen-Positionen `FOXP`: 1 in der Nische, 2 tritt heraus, 3 neben dem Aktenschrank, 4 nah, 5 direkt hinter dir.
- Erfolge: `mt-schock-voll` (Volltreffer aus Stufe 4+), `mt-tod-fidel` (geheim). Einmaliger Hinweis `save.foxHinweis`.

## Fahrplan
- [x] F1. Todes-Animation noch besser: Zylinder fliegt vom Kopf, Funken (statt Zauberstab – Foxys Bild hat keinen), Karten wirbeln, „Tadaa“ vor dem Schrei, Bild reißt wie ein Vorhang auf. (2026-12-14)
- [x] F2. Fidel lebendiger: Kopf neigen, Pose je Stufe und je Bewegung neu, auf Stufe 4–5 nervöses Zittern und Kopfrucken. (2026-12-14) Zauberstab entfällt (Foxys Bild hat keinen).
- [x] F3. Hinweise ohne Hinsehen: leise Schritte/Kichern hinter dir, Vorhangrascheln, je näher desto lauter (ggf. Stereo-Panning nach links/rechts). (2026-12-15)
- [x] F4. Licht hinten: vor dem Ausfall flackert es kurz (Warnung), Lampe schwingt; danach braucht sie einen Moment, um wieder hell zu werden. (2026-12-15)
- [ ] F5. Schock-Rückmeldung: Fidel zuckt, Funken am Fell, kurz Rauch; bei „Kein Effekt“ grinst er und tippt an den Hut. Podest sinkt beim Drücken, Ladebalken als Spule, die sich auflädt.
- [ ] F6. Hinterer Bereich detailreicher: Zauberkiste, Kaninchen-Plüsch im Hut, Spiegel, alte Plakate „Fidels große Show“, Spinnweben, Staub im Licht.
- [ ] F7. Balance: Bot-Simulation je Nacht (mit und ohne andere Animatronics), Ziel: Nacht 2 harmlos, Nacht 5 fordernd; Stromkosten fair.
- [ ] F8. Handy: großer Umdreh-Knopf, Wischen nach unten = umdrehen, Podest gut antippbar.
- [ ] F9. Eigene Fidel-Variante für Nacht 6/Custom 20: Vorhang-Trick (er verschwindet und taucht an anderer Stufe wieder auf).
- [ ] F10. Optional: Admin-Test für Fidel (nur mit sessionStorage `glutwerk-admin`): Stufe setzen, Licht aus, KI wählen.

## Ideen-Speicher
- Zauberspruch-Minispiel: Kartentrick, bei dem man die richtige Karte antippt, statt zu schocken (kostet keinen Strom, ist aber riskant).
- Fidel stiehlt ab und zu die Lampe vom Schreibtisch (Motten-Mechanik wird schwerer).
- Spiegel im hinteren Bereich zeigt manchmal, wo Fidel wirklich steht.
- Nach Fidels Angriff liegt in der nächsten Nacht sein Zylinder hinten auf dem Boden (kleines Detail, verschwindet nach einer Nacht).
- Schock-Podest wird bei Dauerbenutzung heiß (glüht rot, kurz längere Abklingzeit) – Anreiz, den Schock gezielt statt wild einzusetzen.
- Kurz vor dem Lichtausfall hinten hört man das Brummen der Lampe lauter werden (Ton-Hinweis, auch wenn man nach vorne schaut).

- Umdrehen als schneller Schwenk statt Schwarzblende: Bild wischt seitlich mit Bewegungsunschärfe-Streifen (billig: 2–3 versetzte Kopien mit wenig Deckkraft).
- Wenn man Fidel lange im Licht anstarrt, dreht er nur die Augen langsam mit (Kopf bleibt starr) – „er beobachtet dich zurück“.
- Stufe 5 von hinten: sein Atem/Schatten fällt über die Stuhllehne, bevor man ihn sieht.
- Spieluhr-Täuschung: Auf hohen Nächten spielt Fidel manchmal ein falsches Rascheln von der „falschen“ Seite (nur Custom 15+), damit man nicht blind dem Ton vertraut.
- Kopfhörer-Hinweis im Menü (kleines 🎧-Symbol), weil Fidels Töne in Stereo kommen.
- Wenn man sich zu Fidel umdreht, während er gerade kichert, bricht das Kichern abrupt ab (er „ertappt“ sich).
- Fidels Schatten wandert im pendelnden Lichtkegel mit (Schatten an der Wand, der sich gegen die Lampe bewegt).
- Fidel greift auf Stufe 4–5 manchmal nach oben und stupst die Lampe an, damit sie stärker pendelt (er „spielt“ mit dem Licht).
- Motten (von vorne bekannt) sammeln sich im Lichtkegel hinten – Hinweis, dass die Motte und Fidel sich kennen (nur nach Absprache mit PLAN.md).

## Log
- 2026-12-13: Fidel eingebaut (Figur, 6 Stufen, Umdrehen, Licht hinten, Schock-Podest, eigene Todes-Animation, Custom Night, Galerie, 2 Erfolge). Getestet: alle Stufen mit/ohne Licht, Schock, Jumpscare, Nächte 1–7 ohne Fehler.
- 2026-12-13 22:40: Rückansicht umgebaut, damit sie wie die Rückseite des Büros aussieht (vorher wirkte sie wie ein großer eigener Raum). Getestet: alle Stufen, Licht an/aus, Jumpscare.
- 2026-12-13 22:50: Schock-Strahl entfernt, Blitz jetzt nur am Körper sichtbar.
- 2026-12-14 12:22: **F1 fertig.** Neu: Zylinder hüpft beim Angriff vom Kopf und wirbelt rechts aus dem Bild (mit Funken), schiefes „Tadaa“ vor dem Schrei, Bild reißt mit gezackter Kante wie ein Vorhang auf. Behoben: Podest-Beschriftung „SCHOCK / −8 % Strom“ und Ladebalken lagen unter dem Umdreh-Knopf (Podest höher); Todes-Animation weichzeichnete jedes Bild neu (ohne GPU ~2300 ms/Bild, jetzt 8–37 ms; geht jetzt auch auf iPhones weich). Getestet: Stufen 0–5 Licht an/aus, Schock, Umdrehen, Todes-Animation 0–2,3 s (PC + Handy quer), Ton-Ablauf, Nächte 1–6 + Custom [20,20,20,5,20]/[0,0,0,0,20] ohne Fehler. Offen: Im Stil „Klassisch“ fliegt kein Hut (nur Bild-Stil). Nächster Schritt: F2 (Fidel lebendiger).
- 2026-12-14 20:15: **F2 fertig.** Neu: Fidel hat je Stufe eine eigene Haltung und nach jeder Bewegung eine neue (Kopf schief, Hand gehoben, greifende Hand auf Stufe 5), ab Stufe 4 zittert er und reißt ab und zu den Kopf zur Seite; Leuchtaugen folgen dem Kopf. Behoben: Schock-Ergebnis („Kein Effekt!“ usw.) hatte keinen Hintergrund und war über Fidels Kopf schwer lesbar (jetzt dunkles Schild). Getestet: Stufen 0–5 Licht an/aus (PC + Handy quer), extreme Kopfneigung (keine Lücken am Hals), Schock, Todes-Animation 0–2,3 s, Nächte 1–6 + Custom [20,20,20,5,20]/[0,0,0,0,20] ohne Fehler. Offen: Im Stil „Klassisch“ keine Kopfneigung. Nächster Schritt: F3 (Hinweise ohne Hinsehen).
- 2026-12-15 12:30: **F3 fertig.** Neu: Ton-Hinweise, wenn man nach vorn schaut – Vorhangrascheln (Stufe 1–2), leise Schritte (3–4), Atmen (5), ab und zu ein Kichern; je näher desto lauter und in Stereo (links/rechts je nach Standort, gespiegelt). Behoben: In der Rückansicht lagen Anruf-Text und „stumm“-Knopf über dem Schock-Podest – ein Klick aufs Podest schaltete dort den Anruf stumm statt zu schocken (jetzt links). Getestet: Stufen 0–5 Licht an/aus (PC + Handy quer), Schock, Todes-Animation 0,2–2,2 s, Ton-Hinweise (keine bei KI 0, ~6 je 30 s auf Stufe 3), Podest-Klick bei laufendem Anruf, Nächte 1–6 + Custom [20,20,20,5,20]/[0,0,0,0,20] ohne Fehler. Offen: Stereo nur hörbar, wenn der Browser `StereoPanner` kann (sonst mono). Nächster Schritt: F4 (Licht flackert vor dem Ausfall).
- 2026-12-15 20:30: **F4 fertig.** Neu: Lampe hinten hängt jetzt an einem Kabel und pendelt leicht, mit sichtbarem Lichtkegel und Staub darin; 1,3 s vor jedem Lichtausfall flackert sie und knistert (auch von vorne leise hörbar), danach glimmt sie langsam wieder an. Mechanik unverändert (nur Warnung/Optik), daher keine Balance-Simulation nötig. Geprüft: Stufen 0–5 Licht an/aus, Flackern, Anglimmen (PC + Handy quer), Umdrehen, Todes-Animation 0,2–2,2 s – keine neuen Fehler gefunden. Getestet: Nächte 1–6 + Custom [20,20,20,5,20]/[0,0,0,0,20], jeder Lichtausfall kam mit Warnung, keine Konsolenfehler. Nächster Schritt: F5 (Schock-Rückmeldung).
