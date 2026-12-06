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

