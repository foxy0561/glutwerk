# Funkenflug – Architektur & Plan

Arbeitstitel: **Funkenflug** (EN: *Sparkflight*). Ein junger Drache fliegt durch das schwebende Reich
**Nebelhorst** und holt die vier Elementar-Siegel zurück, die der **Aschenkönig Vorrak** gestohlen hat.
Alle Namen, Figuren und Welten sind neu erfunden.

## 1. Technik

| Thema | Entscheidung |
|---|---|
| Rendering | three.js r170 als Datei in `lib/three.module.min.js`, eingebunden über eine Import-Map. Kein CDN. |
| Code | Reine ES-Module ohne Build-Schritt → läuft direkt auf GitHub Pages im Unterordner (`/funkenflug/`). |
| Grafik | Prozedural: Drachen, Gegner, Gelände, Bäume aus Grundformen. Keine Bild- oder Modelldateien nötig. |
| Speichern | `localStorage` (Schlüssel `funkenflug.slot.1` bis `.3`): Drache, Kristalle, Siegel, Elemente, Erfolge, Einstellungen. Nur ein zufälliger Spitzname wie „Glutpfote-37“, keine echten Namen. |
| Sprache | `js/i18n.js`, Deutsch/Englisch, wenig Text, viele Symbole. |
| Ton | Echte CC0-Aufnahmen in `klang/` (Quellen in `klang/QUELLEN.md`), Musik selbst komponiert und mit Orchester-Aufnahmen gespielt. |

### Module

```
index.html          Canvas, UI-Container, Import-Map
css/style.css       Oberfläche, Touch-Steuerung
lib/                three.module.min.js, peerjs.min.js (+ Lizenzen)
js/main.js          Start, Bildschirme (Titel, Editor, Spiel, Pause), Spielschleife
js/i18n.js          Texte DE/EN
js/save.js          Spielstand, Spitznamen-Generator
js/dragon.js        baut den Drachen aus einer Konfiguration (Editor, Spieler, Mitspieler)
js/editor.js        Drachen-Editor mit 3D-Vorschau
js/input.js         Tastatur+Maus, Gamepad, Touch → ein gemeinsamer Eingabezustand
js/player.js        Bewegung: laufen, springen, gleiten, fliegen, rammen, Atem
js/breath.js        Atem-Geschosse und Partikel je Element
js/worlds.js        Welt-Daten (Stimmung, Gelände, Gegner, Boss) und Welt-Aufbau
js/enemies.js       Gegnertypen, Bosse, KI
js/net.js           Mehrspieler-Transport (PeerJS online, BroadcastChannel lokal zum Testen)
js/achievements.js  Erfolge
js/klangliste.js    Liste der Aufnahmen (Varianten, Schleifen, Orchestertöne)
js/audio.js         Sound-Effekte mit Ort, Umgebung, Atem-Schleifen, Lautstärke (save.settings.sound / music, je 0 bis 2)
js/music.js         Melodie je Welt (SONGS) und Boss-Fassung, taktweise aus der Spielschleife geplant
js/weather.js       Wetter je Welt (Teilchen, Licht, Himmel, Gewitter)
js/sight.js         Freie Sicht der Kamera
js/upgrades.js      Aufwertungen bei Ahnin Brasa: Preise, Kauf, Wirkung
```

## 2. Welten

| # | Welt | Stimmung | Gegner | Boss (Schwäche) | Belohnung |
|---|---|---|---|---|---|
| 0 | **Nebelhorst** (Hauptwelt) | Wiesen-Insel im Abendnebel, 4 Portale, Arena in der Mitte | wenige | **Aschenkönig Vorrak** (wechselt) – braucht 4 Siegel | Ende / Erfolg |
| 1 | **Moosflüsterwald** | dichter grüner Wald, Glühpilze | Stachler, Panzerkäfer | **Borkenhüter** (Feuer) | Erd-Atem |
| 2 | **Glutinsel** | schwarzer Fels, Lavasee, Vulkan | Stachler, Glutflatterer | **Magmakröte** (Erde) | Eis-Atem |
| 3 | **Frostkluft** | Eisschlucht, Eiszapfen, Schnee | Panzerkäfer, Frostflatterer | **Eiszahnwurm** (Feuer) | Blitz-Atem |
| 4 | **Wolkenzinn** | schwebende Inseln über Wolken, kein Boden | Flatterer | **Sturmgreif** (Blitz) | 4. Siegel |

Jede Welt hat: Kristalle (am Boden und hoch in der Luft → Fliegen lohnt sich), Truhen, ein **Runen-Rätsel**
(drei Runensteine, jeder will ein bestimmtes Element; alle drei aktiv → Schatztruhe erscheint) und einen Boss.
Portal *n* öffnet sich mit *n−1* Siegeln. Gegner sind gegen bestimmte Elemente schwach (doppelter Schaden);
Panzer bricht nur durch Rammen oder Erd-Atem.

## 3. Steuerung

| Aktion | Tastatur/Maus | Gamepad | Handy |
|---|---|---|---|
| Bewegen | WASD / Pfeile | linker Stick | linker Joystick |
| Kamera | Maus (Klick = Maus fangen) | rechter Stick | rechte Bildschirmhälfte ziehen |
| Springen / Gleiten (halten) / Steigen | Leertaste | A | ⤒ |
| Fliegen an/aus | F | RB | 🪽 |
| Sinken (im Flug) | C / Strg | LT | – |
| Ausweichen (antippen) / Hornsturm (halten) | Umschalt | B | 💨 |
| Atem | E / linke Maustaste | X / RT | 🔥 |
| Element wechseln | Q / Mausrad | Y | ↻ |
| Pause | Esc / P | Start | ⏸ |

Fliegen kostet Flugkraft (Leiste), die sich am Boden auflädt. Gleiten ist kostenlos.

## 4. Netzwerk (bis 4 Spieler)

* **Topologie:** Stern, der Gastgeber ist die Autorität (Host). Kein eigener Server nötig.
* **Transport:** WebRTC-Datenkanäle über PeerJS. Nur der Verbindungsaufbau (Signalisierung) läuft über den
  öffentlichen PeerJS-Vermittlungsserver; die Spieldaten gehen direkt von Browser zu Browser.
  Die Bibliothek selbst liegt im Repo. Zum Testen gibt es `?net=local` (BroadcastChannel zwischen Tabs).
* **Raumcode:** 5 Zeichen, z. B. `K7QXM`. Host-Peer-ID = `funkenflug-K7QXM`. Einladungslink: `…/funkenflug/?room=K7QXM`.
* **Nachrichten (JSON):**

| Richtung | Typ | Inhalt |
|---|---|---|
| Gast → Host | `hello` | Spitzname, Drachen-Konfiguration |
| Host → Gast | `welcome` | Spieler-Slot, aktuelle Welt, Weltzustand (eingesammelte Kristalle, Truhen, Runen) |
| Host → alle | `join` / `leave` | Spieler kommt/geht (mit Drachen-Konfiguration → jeder sieht die selbst gebauten Drachen) |
| alle → Host | `ps` (15/s) | eigene Position, Blickrichtung, Modus, Atem |
| Host → alle | `pss` (15/s) | alle Spielerpositionen, `sig` = höchste Siegelzahl im Raum |
| Host → alle | `es` (10/s) | Gegnerpositionen und Lebenspunkte, `w` = Welt (Gäste ignorieren fremde Welten) |
| Gast → Host | `act` | Wunsch-Aktion: Treffer, Aufheben, Truhe, Rune, Reise |
| Host → alle | `ev` | bestätigtes Ereignis: Kristall weg, Gegner besiegt, Rune an, Boss besiegt, Weltwechsel |

* **Regeln:** Der Host simuliert Gegner und entscheidet über Ereignisse. Jeder Spieler bewegt seinen eigenen
  Drachen selbst (kein Verzögerungsgefühl) und erleidet Schaden nur lokal. Gegner-Schüsse werden als Ereignis
  verteilt und überall simuliert. Eingesammeltes zählt für **alle** im Raum (Fokus auf Zusammenspielen).
  Betritt jemand ein Portal, reist die ganze Gruppe.
* Hat jemand Menü, Editor oder ein Zwischenbild offen, läuft der Raum über `idleUpdate()` (main.js) weiter; nur im Einzelspiel hält das Menü die Zeit an.
* Im Einzelspiel ist man einfach Host ohne Gäste – derselbe Code-Pfad.

## 5. Stufen

1. Drachen-Editor + Speichern
2. Bewegung: laufen, springen, gleiten, fliegen, rammen, Atem; Kamera; alle drei Eingabearten
3. Gegner + Boss + Schaden
4. Welten, Portale, Kristalle, Truhen, Rätsel, Erfolge
5. Mehrspieler

## 6. Einbau in Glutwerk

Ordner `funkenflug/` unverändert ins Glutwerk-Repo kopieren und auf der Launcher-Seite auf
`funkenflug/index.html` verlinken. Lokal testen mit `node serve.js` → http://localhost:8080

## Update 2: Grafik, Nahkampf, Gegner, Bosse, Geschichte

- **gfx.js**: ACES-Tone-Mapping, weiche Schatten (Sonne folgt dem Spieler), Bloom über `lib/addons/` (EffectComposer), Stimmungs-Partikel je Welt. Qualität hoch/niedrig im Pausemenü (Handy startet mit niedrig).
- **worlds.js**: Welt entsteht aus Orten (Start, Portale, Truhen, Rätsel, Boss-Arena) und Wegen dazwischen. Kristalle liegen als Spuren auf Wegen und als Bögen über Plattform-Treppen, große Kristalle (5er) auf Belohnungsplattformen, Kisten/Vasen (zerbrechlich) an Wegen und Truhen, Gegnerlager an Wegen.
- **Nahkampf (player.js)**: Kralle → Kralle → Schwanzwirbel, Springen+Angriff = Aufwärtshieb (schleudert hoch), Luft-Krallen (jonglieren, bis 3), Ducken+Angriff in der Luft = Stampfer. Ziel-Magnet, Hit-Stop, Kamerawackeln.
- **Gegner (enemies.js)**: krabbler, hopser, stachler (Anlauf), grunz (Keule mit Warnfächer), panzer, werfer (Bombe mit Warnkreis), flatter. Rückstoß, Hochschleudern, Betäubung, Sterbe-Animation.
- **Rudel (enemies.js, nur Host)**: Nahkämpfer warten im Kreis (`RING`) und brauchen zum Angreifen einen Platz (`myTurn`, höchstens `MAX_TURNS` je Spieler). `spread()` hält Abstand, `safeStep()` verhindert Schritte in Lava oder Abgrund. Gäste sehen es über den normalen Schnappschuss.
- **Bosse**: Intro-Brüllen, 3 Phasen (66 %/33 %), Zielwahl (wer zuletzt traf), Angriffe nach Abstand ohne Wiederholung, Schwächemomente nach Sprung/Sturzflug.
- **hazards.js**: Event `hz` {k: circle|arc|line}. Jeder Client prüft nur seinen eigenen Drachen.
- **story.js**: Intro (5 Bilder, überspringbar), Mentorin Ahnin Brasa im Hub, Boss-Titelkarten, Ende.
- Netz: Spielerzustand hat jetzt 10 Werte (+ Animation), Gegner-Schnappschuss 13 Werte (+ Animation, Angriff, Phase).

## Update 3: Hornsturm, Spielstände, Übung, Weltflug

- **Hornsturm** (player.js): Taste halten = Dauerlauf mit gesenkten Hörnern (Tempo 19, lenkbar, Springen möglich). Prallt an Wänden und Bossen ab (`bonk`). Treffer nur am Hornpunkt 1,3 m vor dem Kopf (main.js `onRam`).
- **Spielstände** (save.js): 3 Plätze `funkenflug.slot.N`, aktiver Platz in `funkenflug.meta`. Alter Spielstand wird in Platz 1 übernommen. Titel: Weiterspielen / Neues Spiel / Laden (mit Löschen).
- **Glutnest** (tutorial.js): Übungsinsel mit 7 Schritten (laufen, springen, gleiten, Krallen an Strohpuppen, Kistenwand nur per Hornsturm, Feuerschale, Portal). Danach Intro-Geschichte, dann Nebelhorst.
- **Fliegen** erst nach dem ersten Boss (`save.canFly`).
- **Weltflug**: Beim Portal fliegt der Drache davon (Blende), in der neuen Welt fliegt er von hinten ein und landet.
- **Beine** (dragon.js): Hüfte im Bauch, Oberschenkel, Knie, Unterschenkel, Fuß mit Krallen.

## Update 4: Drachenkörper aus einem Guss

- **Haut** (dragon.js): Hals, Rumpf und Schwanz sind ein `SkinnedMesh`. `bodyGeometry()` baut es aus Querschnitten (`STATIONS`); die Geometrie teilen sich alle Drachen (je Schwanzlänge, mit/ohne Zacken). Knochen: Rumpf, Hals unten, Hals oben, Schwanzglieder, Kopf, Unterkiefer, zwei Augenlider. `addHead()` hängt Schädel, Kiefer, Zunge, Zähne und Augen an dieselbe Geometrie (je Augenart eine). Hörner bleiben eigene Teile am Kopfknochen.
- **Muster**: Bauchplatten, Streifen und Flecken rechnet der Shader (`skinMaterial`) aus dem Attribut `aBody` (Winkel um den Körper, Länge ab Kopf, Radius, Teil: Haut, Zacken, Gesicht, Maul, Zahn, Auge …).
- Wird ein Drache ersetzt, `dragon.dispose()` aufrufen (gibt Material und Knochen-Textur frei).

## Update 5: Freie Sicht

- **sight.js**: `freeDist()` tastet die Strecke Drache–Kamera ab; `world.solidAt()` (worlds.js, tutorial.js) kennt Gelände und schwebende Inseln. `updateCamera()` (main.js) rückt sofort heran und langsam zurück.
- Kleines blockiert die Kamera nicht, sondern wird durchsichtig: Material mit `seeThrough(mat)` anlegen. Neue Welten brauchen `solidAt`, neue hohe Deko `seeThrough`.

## Update 6: Aufwertungen

- **upgrades.js**: Stufen in `save.up` (`hearts`, `breath`, `claws`, je 0 bis 3). `save.crystals` zählt alles je Gesammelte (Erfolge lesen es) und wird nie kleiner; ausgegeben wird über `save.spent`, angezeigt wird `wallet(save)`.
- Menü: `renderPause('shop')`, geöffnet durch Angriff neben Brasa oder im Pausemenü (nur im Nebelhorst).
- Mehrspieler: Jeder kauft für sich. Der stärkere Schaden steckt in der Aktion `hit`, der Host begrenzt ihn auf 4,5 je Treffer.

## Update 7: Schlaue Gegner, Ausweichen, echte Klänge, Maus

- **Maus** (input.js): `lockMouse()` / `freeMouse()` statt direkter Aufrufe. Der Browser verschluckt beim Fangen das erste Esc (auch im PC-Launcher). Geht die Maus verloren, ohne dass das Spiel sie losgelassen hat, zählt das als Esc. Im Portalflug bleibt sie gefangen; Esc dort öffnet das Menü nach der Landung (`pauseWish`).
- **Host-KI** (enemies.js): `watch()` merkt sich Tempo und Flugzeit der Spieler, `lead()` hält vor, `plan()` verteilt das Rudel rund um den Spieler (schwerster hält die Stellung), `alarm()` ruft das Lager. Ablauf je Gegner über `data.mode` (windup, lunge, charge, leap, attack, recover, dodge, guard, flee, throw). `TIER`/`WITZ` = Zähigkeit und Klugheit je Welt, `REACT` = Reaktion auf Hornsturm, Atem, Krallen. `hostPlayers()` liefert dafür yaw, ram, atk, breath.
- **Standfestigkeit**: `poise` in `TYPES`. Erst wenn sie weg ist, taumelt ein Gegner; dann fällt sein angekündigter Schlag aus (Event `hzx`, `hazards.cancel`, Feld `o` am Event `hz`). Nach mehreren Treffern am Stück fängt er sich (`steady`).
- **Hornsturm** schadet weniger, man prallt an allem außer Krabblern ab und ist dabei nicht mehr unverwundbar.
- **Ausweichen** (player.js): `dodgeT` mit kurzer Unverwundbarkeit. Im letzten Moment (`justPerfect`): Zeitlupe (nur allein) und doppelter, deckungbrechender Hieb (`perfect`).
- **Atem-Vorrat** `glut` (Ring ums Element-Zeichen), lädt nach kurzer Pause auf.
- **Herzen** (`dropHeart`, main.js): jeder Spieler sieht und sammelt nur seine.
- **Bosse** halten vor, beschießen Flieger, wehren sich gegen Dauer-Nahkampf, hängen ab Phase 2 Angriffe aneinander und erholen sich bis zum Phasenanfang, wenn alle weg sind.
- Neue Events `ruf` (Alarm), `hzx`; neue Animationen `dodge`, `guard` hinten an `ANIMS` angehängt.

## Update 8: Wetter

- **weather.js**: `WEATHER` beschreibt das Wetter je Welt, `strengthAt(id, sek)` den Ablauf (klar, aufziehen, Wetter, abziehen). Er hängt nur an der Uhrzeit, darum sehen Host und Gäste dasselbe ohne Netzwerk-Nachricht. Reine Optik, keine Spiellogik.
- `set(world)` in `loadWorld()`, `update()` in `tick()`. Eine Welt mit Wetter muss `sun`, `hemi` und `sky` liefern. Teilchen bewegt der Shader in einem Kasten um die Kamera.
- Klang: `updateWeatherSound()` (audio.js), Regen ist gerechnetes Rauschen. Zum Testen `__ff.weather.force = 1` (0 bis 1, `null` = Uhrzeit).
