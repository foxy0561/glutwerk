# Rummelgrab: Fehler- und Grafik-Gedächtnis

Gehört der täglichen Fehler- und Grafik-Aufgabe. Die Figuren macht eine andere Aufgabe (Gedächtnis: `plan.json`).

## Offen
Nach Schwere sortiert.
- Bildrate, Klänge und Kurbeln mit zwei Fingern sind auf echten Handys ungeprüft
- Ein offenes Minispiel bleibt online offen, wenn ein Mitspieler dieselbe Aufgabe inzwischen erledigt hat (zählt dann nicht doppelt, gibt aber Lose). Nur im Code gesehen, nicht nachgestellt
- Plan: Punkte liegen manchmal auf den Raumnamen
- Orgelstation (F): Tastenbrett schwebt als glatte Platte vor dem Kasten, wirkt unfertig

## Grafik-Rundgang
Zuletzt geprüft, älteste zuerst dran.
- Lager Ost und Tor: noch nie (Wände, Boden, Dach, Kisten sind am 31.12. mit neu geworden, Regale und Tor nicht geprüft)
- Karussell: noch nie
- Gastraum: noch nie
- Küche: noch nie
- Flur und Büro: noch nie
- Keller und Kostümwerkstatt: noch nie
- Stationen und Reparatur-Maschinen: noch nie
- Hände, Werkzeuge, Spuren: noch nie
- Menüs und HUD: noch nie (am 31.12. nur kurz durchgesehen)
- Lager West: 2026-12-31

## Hinweise
- `welt.js`: `R` ist der Zufall für Bilder, `RL` stellt Kisten und Autoscooter auf. Neue Bilder nur mit `R` malen, dann bleibt der Aufbau gleich
- Entfernte Figuren immer über `wegDamit()` (spiel.js) freigeben. Test: `ren.info.memory` muss nach mehreren Runden gleich bleiben
- Schilder über `FIG.canvasTex` malen, dann werden sie nach dem Laden der Schrift von selbst neu gezeichnet
- Beim Testen `requestPointerLock` abschalten, sonst pausiert das Spiel zwischen zwei Testschritten

## Log
### 2026-12-31
- Behoben: Speicher wuchs mit jeder Runde (rund 200 Formen und 13 Bilder pro Runde blieben liegen)
- Behoben: Esc in den Optionen (aus der Pause heraus) ließ das Spiel hinter dem Menü weiterlaufen
- Behoben: Offener Plan verdeckte den Schreckmoment; Pause während eines Schreckmoments
- Behoben: Schilder und Plakate blieben in Ersatzschrift, wenn die Schrift langsam lud
- Behoben: Handy quer, Knöpfe lagen über dem Plan
- Behoben: Lärm der letzten Runde galt am Anfang der neuen; Werkzeug ließ sich beim Ziehen des Torhebels herausholen
- Grafik Lager West: Wellblech, Betonboden, Dach, Kisten, Autoscooter, Spinde, Schneewehen, runder Staub
- Zeit pro Bild (reine Software-Grafik): 5 bis 10 % mehr im Lager, dafür bis 11 % weniger Zeichenaufrufe
