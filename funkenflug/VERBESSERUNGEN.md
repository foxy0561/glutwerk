# Funkenflug: Verbesserungen

Protokoll der automatischen Aufgabe (zweimal täglich). Neueste Einträge oben.
Je Lauf eine Verbesserung, getestet, dann erst hochgeladen.

## Ideen (oben = als Nächstes)

1. (Drache: eigene Aufgabe, siehe Abschnitt "Drache")
2. Klänge für Schritte, Treffer, Sammeln und jede Welt eine eigene ruhige Melodie
3. Aufwertungen im Nebelhorst: Kristalle gegen mehr Herzen, stärkeren Atem, längere Kombos
4. Tageszeit und Wetter je Welt (Regen im Wald, Ascheregen auf der Glutinsel)
5. Neue kleine Gegner mit eigenem Verhalten je Welt
6. Ringflug-Rennen mit Bestzeit, auch gegen Freunde
7. Einstellungen: Lautstärke, Kamera-Tempo, Grafikstufe, weniger Wackeln
8. Zielhilfe am Handy und größere, verschiebbare Knöpfe
9. Mehrspieler: gefallene Freunde wiederbeleben statt allein am Start neu beginnen
10. Mehrspieler: kurze Zeichen über dem Kopf (Hallo, Hilfe, Hierher) ohne Chat
11. Namensschilder im Mehrspieler schrumpfen aus der Nähe und zeigen Freunde am Bildschirmrand
12. Knöpfe am Handy vibrieren leicht bei Treffern und zeigen, wenn eine Attacke gerade nicht geht
13. Linkshänder-Modus am Handy: Joystick rechts, Knöpfe links
14. Wegweiser: kleiner Leuchtfunke zeigt den Weg zum nächsten Ziel (Portal, Boss, Rätsel)
15. Perfektes Ausweichen: Wer im letzten Moment wegspringt, bekommt kurz Zeitlupe und einen starken Gegenschlag
16. Anführer im Lager: ein größerer Gegner mit Krone, der die anderen anfeuert und eine Kiste bewacht
17. Gegner laufen um Bäume und Felsen herum, statt hindurch
18. Lager gesäubert: kleiner Jubel und Bonus-Kristalle, wenn alle Gegner eines Lagers besiegt sind
19. Bosse zielen im Mehrspieler abwechselnd auf alle Spieler, mit Zeichen über dem Ziel
20. Große Gegner direkt vor der Kamera werden durchsichtig, damit man im Getümmel den eigenen Drachen sieht
21. Boss-Kamera: rückt im Bosskampf etwas weiter weg und hält Boss und Drache zusammen im Bild

## Drache

Eigene Aufgabe nur für Aussehen und Animation des Drachen. Oben = als Nächstes.

1. Kopf formen: weiche Schnauze statt Kasten, richtiger Kiefer, der beim Atem und Brüllen aufgeht, Brauen und Nüstern
2. Flügel mit Fingerknochen und gewölbter Haut, die sich am Boden richtig zusammenfalten und beim Schlagen nachschwingen
3. Laufbewegung mit Gewicht: Schultern und Hüfte federn, Pfoten rollen ab, eigener Galopp im Hornsturm
4. Feine Schuppen und Farbverlauf auf Rücken, Beinen und Kopf, passend zu den Mustern auf dem Körper
5. Leben im Stand: Blinzeln, Ohren zucken, sich umsehen, nach einer Weile hinsetzen oder gähnen
6. Landung: Beine federn ein, Flügel bremsen, kleine Staubwolke
7. Beine mit Fesselgelenk und breiteren Pfoten mit einzelnen Zehen
8. Neue Teile im Editor: Ohren (Flossen, Fell, keine) und Rückenkamm als Segel

## Gefundene Fehler (zuerst beheben)

- Keine offen

## Noch nicht geprüft

- Echtes Handy, echtes Gamepad, Online-Spiel über zwei verschiedene Internet-Anschlüsse
- Mehrspieler mit 4 Spielern, Eiszahnwurm, Sturmgreif und Vorrak zu zweit

## Erledigt

### 2026-12-30
- Freie Sicht: Vor Bergen und schwebenden Inseln rückt die Kamera an den Drachen heran, statt hineinzusehen, und gleitet danach sanft zurück. Bäume, Felsen, Säulen, Eiszapfen und Leuchtpilze zwischen Kamera und Drache werden durchsichtig. Die Kamera taucht nicht mehr unter Wasser. Stichproben in fünf Welten: vorher war der Blick bei etwa jeder zwanzigsten versperrt, jetzt fast nie.
- Geprüft: Magmakröte zu zweit (lokal), Sieg durch den Gast, Siegel und Weiterreise für beide.
- Drache: Hals, Rumpf und Schwanz sind jetzt ein durchgehender, weicher Körper statt Rohr, Ei und Perlenkette. Der Hals biegt sich (senkt sich im Hornsturm, streckt sich beim Gleiten), der Schwanz schwingt in einer Welle bis zur Spitze. Neue Bauchplatten; Streifen, Flecken und Rückenzacken laufen vom Nacken bis zum Schwanz. Schenkel gehen weich in den Körper über. Gilt auch für Mitspieler, Ahnin Brasa und Vorrak. 4 Drachen: 188 statt 261 Zeichenaufrufe, 25.800 statt 22.200 Dreiecke, gleiche Rechenzeit.
- Gegner im Rudel: Nahkämpfer umkreisen den Drachen und greifen nacheinander an (höchstens zwei je Spieler), statt sich in ihm zu stapeln. Sie halten Abstand zueinander und laufen nicht mehr von selbst in Lava oder Abgrund. Hineinstoßen geht weiter. Gemessen in allen fünf Welten.
- Geprüft: Mehrspieler zu dritt (lokal), Lagerkampf und Borkenhüter zu zweit, Siegel und Weiterreise für alle.

### 2026-12-29
- Handy-Anzeige aufgeräumt: Lange Hinweise brechen um statt abgeschnitten zu sein. Im Hochformat liegen Joystick und Hornsturm-Knopf nicht mehr übereinander, Pause verdeckt keine Herzen mehr. Boss-Lebensleiste am Handy wieder in voller Breite. Im Querformat liegen Hinweise und Übungskasten nicht mehr über den Knöpfen. Geprüft von 320 bis 1024 Pixel Breite.
- Mehrspieler: Die Welt läuft für Gäste weiter, wenn der Gastgeber Menü, Editor oder Zwischenbild offen hat. Reist die Gruppe, schließt sich das Menü. Gäste dürfen durch Portale, die der Gastgeber schon geöffnet hat. Beim eigenen Verlassen kommt nicht mehr "Gastgeber ist weg".
- Speicherplätze: Wer per Einladungslink neu dazukommt, findet sein Spiel danach im Menü (vorher unsichtbar und überschreibbar, alte Stände werden gerettet). Überschreiben fragt einmal nach.

### 2026-12-24
- Funkenflug auf Glutwerk: Spielkarte, Erfolge, Level, Einladungslink, Datenschutz-Hinweis
