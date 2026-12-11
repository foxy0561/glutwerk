# Glutwerk

Launcher-Webseite für Foxys Browser-Spiele (GitHub Pages, ohne Login, alles im localStorage).

## Erfolge (wichtig beim Arbeiten an einem Spiel)

- Alle Erfolge stehen in `erfolge.js` (Liste `E`). Jedes Spiel lädt am Ende von `<body>` `<script src="../erfolge.js"></script>`.
- Spiele melden Ereignisse mit einer Zeile wie `(window.glutwerkErfolg||function(){})('ld-jackpot');`. Diese Zeilen beim Umbauen nicht löschen.
- Andere Erfolge liest `erfolge.js` direkt aus dem Spielstand (`check:`). Wird ein Speicher-Schlüssel oder das Spielstand-Format geändert, die passende `check`-Funktion in `erfolge.js` mitändern.
- Bekommt ein Spiel ein neues großes Feature, gern 1–3 passende Erfolge in `erfolge.js` ergänzen (mit `name_en`/`desc_en`). Geheime Erfolge (`geheim: true`) für Dinge, die man nicht vorher verraten soll, z. B. Todesarten.
- Glut-Belohnung je Stufe: leicht 25, mittel 60, schwer 150, legendär 400, „Alles geschafft“ 500.

## Sonstiges

- Englisch: `lang.js` (`L("deutsch", "english")`, im HTML `data-en="…"`). Kartentexte auf Englisch in `karten/en.js`.
- Commit-Nachrichten beginnen mit dem Spielnamen (`Letzter Dreh: …`). Daraus baut eine GitHub Action `updates.json` für das Update-Fenster auf der Startseite.
- Name und Profilbild liegen in `profil.js` (Willkommens-Fenster beim ersten Besuch, 5 Profilbilder in `AVATARS`). Hat ein neues Spiel ein Namensfeld, seinen Speicher-Schlüssel in `NAME_KEYS` dort eintragen. Tagesbonus (`daily.js`) und Willkommensgeschenk warten über `GlutwerkProfil.onReady`, bis es einen Namen gibt.
- Konten und Postfach: `konto.js` (auf Spieleseite und im Karten-Tab) meldet Geräte-ID (`glutwerk-device`), Name, Profilbild und Glut-Stand an Supabase (`glutwerk_konto_sync`) und zeigt Nachrichten von Foxy (Warnung, Lob, Info, Geschenk). Verwaltet wird alles im Admin-Menü (`admin/index.html`, Tab „Konten“, Passwort-Funktionen `glutwerk_admin_konten/_konto_edit/_konto_delete/_senden/_nachrichten`). Glut-Geschenke schreibt der Server nur einmal gut. Keine E-Mail-Adressen oder Klarnamen senden.
- Einstellungen: `einstellungen.js` (Zahnrad ganz rechts in der Leiste, auf allen Tabs: Spiele, Karten, Minecraft, Foxys Welt) mit Profil (Name bis 20 Zeichen), Sprache, Kartenpack-Ton, „Weniger Animationen“, Sicherung und Gefahrenzone (Fortschritt zurücksetzen, Konto löschen, mit Tipp-Bestätigung). Welche Speicher-Schlüssel zu Glutwerk gehören, steht in `PREFIXES` dort, Einstellungs-Schlüssel, die beim Zurücksetzen bleiben, in `KEEP`. Bekommt ein neues Spiel Speicher-Schlüssel mit neuem Anfang, beides ergänzen. Neue Tab-Seiten laden `lang.js`, `profil.js` (Kopf) und am Ende `konto.js`, `einstellungen.js`. Namen sind höchstens 20 Zeichen (auch in der Datenbank).
- Datenschutz: `datenschutz/index.html` (Deutsch/Englisch) beschreibt, was gespeichert wird. Verlinkt im Willkommens-Fenster (`profil.js`), im Zahnrad (`einstellungen.js`) und im Startseiten-Fuß. Sendet ein neues Feature neue Daten an Supabase oder lädt es neue externe Dienste, den Text dort mitändern. Keine E-Mail-Adresse und keinen Klarnamen auf Seiten schreiben.
- Namensfilter: `GlutwerkProfil.checkName(name)` / `nameMsg(code)` in `profil.js` (Willkommen, Startseite, Einstellungen). Gleiche Listen auf dem Server in `glutwerk_name_ok(text)` mit Triggern (`glutwerk_name_filter`) auf `ameisenbau_week`, `scores`, `shardfall_scores`, `live_players`, `glutwerk_konten`; schlechte Namen werden dort zu „Spieler“. Listen immer in beiden Stellen ändern. Neue Tabelle mit Spielernamen: Trigger `glutwerk_name_trigger('spaltenname')` ergänzen.
- Link-Vorschau: Jede Seite (außer Admin, das `noindex` hat) hat `og:`/`twitter:`-Tags, Favicon, Manifest. Bild `og.png` (1200×630), Icons `favicon.svg`, `apple-touch-icon.png`, `icon-512.png`. Neue Spielseite: Tags von einer bestehenden Seite kopieren (Titel/Beschreibung/URL anpassen).
- Eindeutige Namen: Jeder Name gibt es nur einmal (Vergleich ohne Groß/Klein, Umlaute, Leer- und Sonderzeichen, Spalte `name_key` mit eindeutigem Index in `glutwerk_konten`). Der Browser fragt vor dem Speichern `glutwerk_name_frei` (`GlutwerkProfil.pruefeName`, ohne Verbindung wird nicht blockiert). `glutwerk_konto_sync` meldet `name_problem` (`vergeben`/`ungueltig`), dann zeigt `konto.js` ein nicht wegklickbares Fenster für einen neuen Namen. Admin-Umbenennen prüft ebenfalls. Konto löschen oder Namen ändern gibt den alten Namen frei. Bestenlisten-Tabellen haben keine Geräte-ID und sind nicht eindeutig.
- Tagesbonus und Wochenbonus: `daily.js` gibt täglich Glut (`BONUS`, Tag 1 bis 7). Wer 7 Tage in Folge kommt, bekommt an Tag 7 zusätzlich den Wochenbonus (`WOCHE`, 500 Glut), danach beginnt die Woche neu; ein ausgelassener Tag setzt auf Tag 1 zurück (das Fenster sagt es). Serie, Datum und Anzahl voller Wochen stehen in `glutwerk-glut-state` (`streak`, `login`, `wochen`); die Erfolge `gw-serie7/21/30` lesen das.

