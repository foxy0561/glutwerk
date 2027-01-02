# Rummelgrab: Fehler- und Grafik-Gedächtnis

Gehört der täglichen Fehler- und Grafik-Aufgabe. Die Figuren macht eine andere Aufgabe (Gedächtnis: `plan.json`).

## Offen
Nach Schwere sortiert.
- Bildrate, Klänge und Kurbeln mit zwei Fingern sind auf echten Handys ungeprüft
- Bühnenshow lockt nur Hauer an (nur er hört Lärm), laut `AUSBRUCH.md` sollen es alle Maschinen sein. Ist eine Spielregel, deshalb hier nicht geändert
- Theater: Lampen hängen groß im Bild von KAM 1 und 2; Gebäude haben von außen keine Dächer; Plan-Namen Ostflur/Speisesaal eng beieinander (beim jeweiligen Rundgang)
- Figuren-Ansicht im Handy-Querformat: Knöpfe liegen halb über der Figur
- Stationen Kasse (C) und Kabel (E) sind glatte Kästen ohne Details (beim Rundgang „Stationen“ mitmachen)

## Grafik-Rundgang
Zuletzt geprüft, älteste zuerst dran. Theater-Karte (Hauptkarte seit 02.01.2027) hat Vorrang, bis jeder Bereich einmal dran war.
- Theater: Speisesaal, Werkstatt, Küche: noch nie
- Theater: West- und Ostflur, Eingang, Büro, Zauberbühne: noch nie
- Theater: Gelände (Garten, Parkplatz, Lieferhof, Zaun, Tor): noch nie
- Theater: Altes Lager: noch nie
- Karussell: noch nie
- Gastraum: noch nie
- Küche: noch nie
- Flur und Büro: noch nie
- Keller und Kostümwerkstatt: noch nie
- Stationen und Reparatur-Maschinen: noch nie
- Hände, Werkzeuge, Spuren: noch nie
- Menüs und HUD: noch nie (am 31.12. nur kurz durchgesehen)
- Lager West: 2026-12-31
- Lager Ost und Tor: 2027-01-01
- Theater: Bühne und Teichraum: 2027-01-02 (im Büro und an der Kellertreppe nur Fehler behoben, der Rundgang dort steht noch aus)

## Hinweise
- Seit 2027-01-02: `arbeit.js` führt Kamera und Hand an den Geräten. `PULT` legt fest, wo die Arbeitsfläche am Gerät liegt, `aufgaben.js` enthält je Aufgabe Regeln und `bau(B)` (echte 3D-Teile, Maße in Punkten von 360 x 400). `eingang.js` stellt Türen an jede Grenze zwischen `hof` und drinnen (`W.tu`), Übergänge müssen dafür frei bleiben
- Nichts darf in der Luft hängen: Schilder über `WORLD.halter` befestigen, Lampen im `hof` bekommen Seil oder Mast von selbst (`kulisse.js`), Lichterketten Haken oder Masten (`welt.js`). Schnee fällt nur im Bereich `hof`, Staub nur drinnen
- Seit 2027-01-02 gibt es die Theater-Karte `theater` (erste Karte, Plan und Geschichte in `AUSBRUCH.md`). Testen mit `localStorage.rummelgrab = {"karte":"theater"}`. Die Raumlage muss zur Kamera-Karte aus Teil 1 passen und bleibt, wie sie ist.
- Seit 2027-01-01 gibt es drei Karten (`map.js`, `KARTEN`). Zum Testen `localStorage.rummelgrab = {"karte":"lager|platz|variete"}` vor dem Laden setzen. Feste Orte nie als Zahl schreiben: `BX`/`BZ` (Büro-Keller-Block), `TX`/`TZ` (Torgang), `START`, `GATE`, `SPOTS`
- Neue feste Dinge in der Szene bei `SICHT.add(objekt, x, z)` anmelden oder über `zusammen()` bauen, sonst werden sie immer gezeichnet. Nichts darf `.visible` angemeldeter Dinge selbst setzen
- Neue Bereiche für den Grafik-Rundgang: Schneehof/Festplatz, Zirkuszelt, Spiegelkabinett, Geisterbahn, Garderobe, Varieté (Saal, Bühne, Eingangshalle)
- `welt.js`: `R` ist der Zufall für Bilder, `RL` stellt Kisten und Autoscooter auf. Neue Bilder nur mit `R` malen, dann bleibt der Aufbau gleich
- Entfernte Figuren immer über `wegDamit()` (spiel.js) freigeben. Test: `ren.info.memory` muss nach mehreren Runden gleich bleiben
- Schilder über `FIG.canvasTex` malen, dann werden sie nach dem Laden der Schrift von selbst neu gezeichnet
- Beim Testen `requestPointerLock` abschalten, sonst pausiert das Spiel zwischen zwei Testschritten

- `theaterraum.js` richtet Bühne und Teichraum ein (lädt vor spiel.js, tut auf anderen Karten nichts). Festes in `stat`, Hindernisse in `FORM`, Breites mit `weit()` statt SICHT, Bewegtes in `frame`. theater.js baut das Büro gleich beim Laden und streicht danach zugestellte Felder aus `FREE`
- Auf der Theater-Karte liegen Türen und Treppe im Büro-Keller-Block anders als auf den Extra-Karten: Feste Dinge aus gasthaus.js (Rahmen, Schilder, Uhr) dort immer mitprüfen

## Log
### 2027-01-02
- Behoben (Theater): Man lief durch Schock-Podest, Zauberkiste, Aktenschrank, Garderobe und Show-Pult hindurch
- Behoben: Freunde galten bei den Schneespuren als Maschine (große Abdrücke, lösten Lärm an der eigenen Stelle aus)
- Behoben (Theater): Linkes Bürotor ging zu, obwohl jemand darin stand; Tore hießen am Schreibtisch „West“ und „Süd“, jetzt „links“ und „rechts“
- Behoben (Theater): Büro und Vorhang wurden erst nach dem Rundenstart gebaut (17 Bilder nachgeladen, Ruckler), jetzt 0
- Behoben (Theater): Türrahmen steckten in Flurwänden oder standen im Schnee, große Wanduhr ragte ins linke Tor, Schilder „Büro“ und „Keller“ hingen falsch, „KASSETTEN“ war abgeschnitten, Raumnamen und Kartentext fehlten auf Englisch
- Grafik: Bühne und Teichraum nach Teil 1 eingerichtet, Kacheln nicht mehr verzerrt, Boden blendet weniger
- Geprüft: Theater und Winterlager je 4 Schichten auf PC, Handy hoch (Englisch) und quer, Festplatz und Varieté auf PC, 4 Schreckmomente, Kameras, Menüs, Mehrspieler mit zwei Browsern. Endlosnacht nicht geprüft
- Zeit pro Bild (reine Software-Grafik, große Schwankung): Büro gleich, draußen rund 20 % weniger (Wände werden zuletzt gezeichnet), Bühne rund 20 bis 35 % mehr, Teichraum 25 bis 60 % mehr (war vorher leer, liegt weiter unter dem Büro)
### 2027-01-01
- Behoben: Wer im Spind oder Kostüm das letzte Leben verlor, sah statt des Schreckmoments nur die Tür oder den Kostümkopf von innen. `scare()` zieht einen jetzt vor das Versteck
- Behoben: Offenes Minispiel schließt sich, wenn jemand anderes die Aufgabe, den Generator oder die Sicherung schon erledigt hat (`watchMe`)
- Behoben: Regalkisten steckten ineinander; Plan: Raumnamen waren im Hochformat abgeschnitten oder lagen unter Punkten; Hinweis im Spind klebte zusammen
- Grafik: Rolltor mit Lamellen, Schienen, Rollenkasten und Schwelle; draußen Schneelandschaft mit Riesenrad und Schneefall (`aus`, nur bei offenem Tor sichtbar); Schwerlastregale; Kabel an den Lichterketten; Orgel mit richtiger Tastatur
- Geprüft: 4 Schichten auf PC, Handy hoch (Englisch) und quer, 4 Schreckmomente, alle 24 Verstecke, Mehrspieler mit zwei Browsern
- Zeit pro Bild (reine Software-Grafik): meist 1 bis 7 % mehr, direkt vor dem Tor rund 10 %
### 2026-12-31
- Behoben: Speicher wuchs mit jeder Runde (rund 200 Formen und 13 Bilder pro Runde blieben liegen)
- Behoben: Esc in den Optionen (aus der Pause heraus) ließ das Spiel hinter dem Menü weiterlaufen
- Behoben: Offener Plan verdeckte den Schreckmoment; Pause während eines Schreckmoments
- Behoben: Schilder und Plakate blieben in Ersatzschrift, wenn die Schrift langsam lud
- Behoben: Handy quer, Knöpfe lagen über dem Plan
- Behoben: Lärm der letzten Runde galt am Anfang der neuen; Werkzeug ließ sich beim Ziehen des Torhebels herausholen
- Grafik Lager West: Wellblech, Betonboden, Dach, Kisten, Autoscooter, Spinde, Schneewehen, runder Staub
- Zeit pro Bild (reine Software-Grafik): 5 bis 10 % mehr im Lager, dafür bis 11 % weniger Zeichenaufrufe
