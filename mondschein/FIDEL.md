# Fidel, der Zauberfuchs – Plan (2× täglich)

Wird von der Aufgabe „Mondschein-Theater: Fidel“ zweimal am Tag gelesen und fortgeschrieben.
Zuständig für: **Fidel** (Figur, Aussehen, Animationen, Todes-Animation), **seine Mechanik** (Umdrehen, Licht hinten, Schock-Podest, Balance) und **den hinteren Bereich** (Zauberbühne, Vorhang, Lampe, Podest, Atmosphäre).
Nicht zuständig: andere Animatronics, „Mein Laden“ (→ `VERBESSERUNGEN.md`), Story/Fragmente (→ `PLAN.md`).

## So funktioniert Fidel (Stand 2026-12-13)
- **Foxys Figuren-Bilder** (`img/figuren/otto|eula|kasi|motte|fidel.png`, seit 2026-12-13): Die Animatronics werden standardmäßig als diese Bilder gezeichnet (`SPR`, `SPRIMG`, `useSpr`, `rSprite`, `headY`; Augenleuchten über `SPR[kind].e`). Bilder nie verändern/ersetzen. Die gezeichneten Figuren (`rOtto` usw.) bleiben als Option „Figuren-Stil: Klassisch“ und für Kinderzeichnungen (`flat`). Neue Animationen für Bilder nur über ganze-Figur-Bewegung (Kippen, Atmen, Wackeln, Skalieren) oder neue Einzelteil-Bilder, die Foxy liefert.
- Code-Abschnitte in `index.html`: `rFidel` (Zeichnung), `HINTER DIR: FIDEL` (`FOXP`, `CURT_OPEN`, `PODEST`, `TURNBTN`, `toggleTurn`, `foxShock`, `updateFox`, `drawBackScene`, `drawPodest`, `drawBack`, `drawTurnBtn`), `drawFoxScare` (eigene Todes-Animation, 2,3 s, Schrei bei 0,75 s).
- **Hinterer Bereich = Rückseite DESSELBEN Büros** (Foxy-Wunsch): gleiche Holzvertäfelung, Fliesenband (y 420–460) und Boden wie `drawOfficeBase`; Zauberbühne nur als schmale Vorhang-Nische `NISCHE` (x 505, y 150, 270×310) mit Wandlampe darüber. Dazu Aktenschrank mit Kassetten, Garderobe mit Wachmann-Jacke, Plakat „Fidels große Show“, Wanduhr, Sicherungskasten, Stuhllehne vorne. Keinen großen separaten Raum daraus machen.
- Umdrehen: Taste S / Knopf unten rechts (`G.back`, Überblendung `G.turnA`). Kamera geht nur nach vorne.
- 6 Stufen `G.fox.pos` 0–5: hinter dem Vorhang → späht → am Vorhang → im Raum → nah → direkt hinter dir; nächste Bewegung = Jumpscare.
- Bewegt sich nur, wenn man nicht hinsieht. Im Licht beobachtet erstarrt er. Licht hinten fällt zufällig aus (`blTimer`, `blOff`): dann bewegt er sich auch beim Hinsehen und doppelt so schnell. Bei Stromausfall ist hinten immer dunkel.
- Schock-Effekt nur AM Animatronic (Foxy-Wunsch): knisternde Entladungen über den Körper, Funken, bläuliches Leuchten; kein Strahl vom Podest zu Fidel. Während des Effekts (0,6 s) bleibt er an der getroffenen Stelle (`shockAt`) und weicht erst danach zurück.
- Schock-Podest (X / anklicken): −8 % Strom, 2,2 s Abklingzeit. Ergebnis zufällig, besser je näher: kein Effekt `0.45−0.35·nah`, ganz zurück `0.10+0.55·nah`, sonst halb zurück.
- KI je Nacht (5. Wert in `NIGHT_AI`): N1 0, N2 2, N3 4, N4 7, N5 10, N6 15; Custom Night 0–20. Steigt ab 2 Uhr wie die anderen.
- Stufen-Positionen `FOXP`: 1 in der Nische, 2 tritt heraus, 3 neben dem Aktenschrank, 4 nah, 5 direkt hinter dir.
- Erfolge: `mt-schock-voll` (Volltreffer aus Stufe 4+), `mt-tod-fidel` (geheim). Einmaliger Hinweis `save.foxHinweis`.

## Fahrplan
- [ ] F1. Todes-Animation noch besser: Zylinder fliegt vom Kopf, Zauberstab-Funken, Karten wirbeln, kurzer „Tadaa“-Akkord vor dem Schrei, Bildschirm reißt wie ein Vorhang auf.
- [ ] F2. Fidel lebendiger: atmen, Kopf neigen, Zauberstab bewegen; auf Stufe 4–5 wackelt er nervös. Kleine Pose-Unterschiede je Stufe.
- [ ] F3. Hinweise ohne Hinsehen: leise Schritte/Kichern hinter dir, Vorhangrascheln, je näher desto lauter (ggf. Stereo-Panning nach links/rechts).
- [ ] F4. Licht hinten: vor dem Ausfall flackert es kurz (Warnung), Lampe schwingt; danach braucht sie einen Moment, um wieder hell zu werden.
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

## Log
- 2026-12-13: Fidel eingebaut (Figur, 6 Stufen, Umdrehen, Licht hinten, Schock-Podest, eigene Todes-Animation, Custom Night, Galerie, 2 Erfolge). Getestet: alle Stufen mit/ohne Licht, Schock, Jumpscare, Nächte 1–7 ohne Fehler.
- 2026-12-13 22:40: Rückansicht umgebaut, damit sie wie die Rückseite des Büros aussieht (vorher wirkte sie wie ein großer eigener Raum). Getestet: alle Stufen, Licht an/aus, Jumpscare.
- 2026-12-13 22:50: Schock-Strahl entfernt, Blitz jetzt nur am Körper sichtbar.
