# Mondschein-Theater: Ausbruch (Teil 2, 3D)

Von Foxy am 02.01.2027 beschlossen. Dieses Dokument gilt für alle, die am 3D-Spiel (Ordner `rummelgrab/`) arbeiten, auch für die täglichen Aufgaben.

## Idee
- Teil 1 = „Fünf Nächte im Mondschein-Theater“ (2D, Ordner `mondschein/`): nur das Büro, Kameras, Türen, Strom.
- Teil 2 = „Mondschein-Theater: Ausbruch“ (3D, Ordner `rummelgrab/`): spielt ein paar Jahre später. Man läuft frei durch alle Räume, die man aus Teil 1 nur von den Kameras kennt, dazu ein Außengelände. Ziel: vom Gelände ausbrechen.
- Die bisherigen Rummelgrab-Karten (Winterlager, Festplatz, Varieté) bleiben als Extra-Karten. Die neue Hauptkarte ist das Theater.

## Geschichte
- Du spielst eine neue Figur, die nachts auf das verlassene Gelände kommt (Grund noch offen, Vorschlag: Mutprobe, die Suche nach Linas Laterne aus Teil 1 oder ein Auftrag der Abrissfirma).
- Im Theater: die Truppe aus Teil 1, Otto, Eula, Kasimir, Fidel und die Motte.
- Im Lager auf dem Gelände: die älteren Modelle (die bisherigen Rummelgrab-Figuren Hauer, Stelz, Pfennig und die alte mechanische Motte). Sie waren jahrelang weggesperrt und sind jetzt frei. Die alte Motte ist das Vorbild, nach dem Lina ihre Laterne gebastelt hat; die Motte aus Teil 1 ist kein Animatronic, sondern etwas Unheimliches rund um die Laterne (Henrik in Nacht 3: „Wir hatten DREI Animatronics“). Deshalb darf sie fliegen. Eula ist eine Maschine und fliegt nicht (höchstens Sprung, Flattern).
- Henriks Kassetten aus Teil 1 tauchen wieder auf und erzählen, was nach Nacht 5 passiert ist.

## Hauptkarte (1:1 wie Teil 1)
Raster wie in `map.js` (1 Zeichen = 2 x 2 m). Lage der Räume genau wie auf der Kamera-Karte in `mondschein/index.html` (`CAMS` und die Verbindungen in der Kamera-Karte):
- Norden: Bühne (CAM 1, Mitte) und Teichraum (CAM 7, rechts daneben, mit Teich).
- Mitte: Werkstatt (CAM 3, links), Speisesaal (CAM 2, Mitte, unter der Bühne), Küche (CAM 6, rechts).
- Süden: Westflur (CAM 4) von der Werkstatt hinunter zur linken Bürotür, Ostflur (CAM 5) von der Küche hinunter zur rechten Bürotür, Lüftungsschacht (CAM 8) vom Teichraum außen an der Ostseite entlang und dann über dem Büro hinein (kriechbar).
- Büro (Mitte unten) 1:1 wie in Teil 1 (Vorlage: Foxys `mondschein/img/buero.png` und die Rückansicht in `mondschein/index.html`, drawBackScene): beide Rolltore VORNE in der Vorderwand, links und rechts vom Schreibtisch (links zum Westflur, rechts zum Ostflur, über zwei vordere Gänge), Schreibtisch vorne in der Mitte mit Lüftung darunter, Plakate und Schild an der Vorderwand sind Ausschnitte aus Foxys Bürobild. Hinter dem Stuhl die Rückwand wie in Teil 1: links Plakat, Aktenschrank mit Kassetten-Kiste, Garderobe mit Wächterjacke; Mitte Nische mit Vorhang, Schild „Fidels Zauberbühne“ und grüner Lampe (Fidels flache Zauberbühne); rechts Plakat „Fidels große Show“, Zauberkiste mit Hase, Spiegel, Uhr, Sicherungskasten, vorne das Schock-Podest. Aufbau in `theater.js` (bueroBauen), Tore in `KARTE.tueren`, Stuhl in `KARTE.stuhl`. Das Büro ist der wichtigste Raum: Änderungen immer mit Teil 1 vergleichen.
- Türen, die in Teil 1 zu waren (Bürotüren, Lüftungsklappe, Lieferanten- und Eingangstüren), sind in Teil 2 offen oder lassen sich öffnen.
- Im Büro kann man sich hinsetzen und die Kameras von damals benutzen (CAM 1–8, zeigen die echte 3D-Welt).
- Keller mit Generator und Hauptsicherung (Strom wiederherstellen) unter der Werkstatt, Treppe im Westflur.

## Außengelände
- Vorplatz und Parkplatz im Südwesten mit dem Haupttor (Kette, braucht Strom und Code aus dem Büro).
- Lieferhof im Osten (Küchen-Hintertür), dahinter das Lager mit den alten Modellen.
- Garten im Norden hinter der Bühne, Zaun ums ganze Gelände.
- Ausgänge: Haupttor (Mehrspieler-Ziel nach den Stationen) und der Weg durch das Lager zum Zaunloch (Finale im Story-Modus).

## Spielweise
- Story-Modus (allein): mehr Action. Man kann sich wehren und Figuren kurz lahmlegen (Taschenlampen-Blitz mit Batterien, Elektroschocker aus Fidels Podest-Teilen, wenige Ladungen). Jede Figur behält ihre Eigenart aus Teil 1: Eula bewegt sich nicht, solange man sie ansieht; Otto läuft seine Wege; Kasimir kommt durch Lüftung und Wasser; die Motte wird von Licht angelockt (Taschenlampe an = Gefahr); Fidel kommt nur näher, wenn man ihm den Rücken zudreht.
- Mehrspieler: wie bisher im Stil von Dead by Daylight (Stationen, Tor, Animatronic-Modus).

## Eingebaut am 02.01.2027 (theater.js)
- Bühnenshow als Falle: Pult mit rotem Knopf hinten links auf der Bühne. Drücken = Vorhang schwingt zu und auf, Spieluhr-Musik, 14 s lang Lärm auf der Bühne (lockt alle Maschinen im Gebäude an), danach 75 s Sperre. Offen: Musik hören bisher nur der Drückende, im Mehrspieler sollten alle sie hören.
- Spuren im Schnee: draußen (Bereich `hof`) hinterlassen Spieler und Maschinen Abdrücke (Maschinen größer, 40 s sichtbar). Kommt eine Maschine einer frischen Spur von dir (unter 20 s alt) näher als 6 m, wittert sie dich (Lärm an deiner Stelle, höchstens alle 6 s).
- Henriks Taschenlampe: liegt auf dem Aktenschrank im Büro, nur wenn Teil 1 durchgespielt ist (`mondschein_save_v1`: `beat5` oder Nacht > 5). Nehmen = Lampe 35 % heller, Akku hält 60 % länger (gilt für die Runde).

## Sammelsachen
- Versteckte Foxy-Karten (nur Karten mit Foxy), gut versteckt auf der Theater-Karte. Sammlung im Menü. Ob sie auch in der Glutwerk-Kartensammlung freigeschaltet werden, entscheidet Foxy später.

## Geheimes Teich-Ende (von Foxy gewünscht)
- Nur wer Teil 1 gespielt hat (im Browser liegt `mondschein_save_v1` mit mindestens einer geschafften Nacht, gleicher Ursprung foxy0561.github.io), kann im Teichraum in den Teich tauchen. Alle anderen sehen nur dunkles Wasser.
- Unter Wasser führt Kasimirs Weg aus Teil 1 (Teich → Lüftung) in einen engen, dunklen Kanal. Die Taschenlampe flackert, Luftblasen, man verliert die Richtung, irgendwo leuchtet Linas Laterne und lockt weiter.
- Ende: Man findet nicht mehr zurück. Kasimir packt einen von hinten und zieht einen in die Tiefe, die Laterne erlischt. Extra-Ende „Verschluckt“ mit eigenem Abspann-Bild. Hart und verstörend, aber ohne ausgeschmückte Verletzungen; ist Blut (SAVE.blut) an, färbt sich das Wasser dunkelrot, sonst schwarz.
- Zählt als geheimes Ende (später geheimer Erfolg in erfolge.js, sobald das Spiel nicht mehr Beta ist).

## Reihenfolge
1. [x] Geschichte und Karte festlegen (dieses Dokument), Foxy zeigen
2. [~] Neue Hauptkarte in `map.js` (`theater`, steht als erste Karte, Bau mit dem Plan oben): begehbar seit 02.01.2027 (alle Räume, Block Büro/Keller, Tor, 16 Stationen, Kameras CAM 1–7). Bühne und Teich sind seit 02.01.2027 eingerichtet (`theaterraum.js`). Offen: schön machen (Lüftungs-Einstiege im Teichraum und Büro, Garten, Parkplatz mit alten Autos, Zaun, Lager-Einrichtung, Zauberbühne mit Vorhang hinter dem Büro), Zaunloch am Lager
3. [ ] Otto, Eula, Kasimir, Fidel, Motte als 3D-Figuren nach Foxys Designs (`mondschein/img/figuren/`)
4. [ ] Story-Modus mit Wehren, Büro-Kameras, Lager-Finale, Foxy-Karten
5. [ ] Name „Mondschein-Theater: Ausbruch“ im Spiel und auf Glutwerk, Teil 1 als „Teil 1“ kennzeichnen, tägliche Aufgaben anpassen

## Regeln
- Die Theater-Karte ist die Hauptkarte. Raumlage nicht verändern (muss zur Kamera-Karte aus Teil 1 passen); Einrichtung, Aussehen und kleine Wege dürfen besser werden. Neue Bereichsnamen: `werkstatt`, `teich` (welt.js `ZONES`, `LOOK`, `TINT`, spiel.js Plan-Farben).
- Foxys Bilder und Teile nie verändern (`mondschein/img/`, `mondschein/werkzeug/rig/teile/`).
- Keine originalen FNAF-Figuren oder -Namen.
- Die Extra-Karten dürfen nicht kaputtgehen (alle drei weiter testen).
