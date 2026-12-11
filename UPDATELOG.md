# Update-Log (tägliche Aufgabe)

## 2026-12-11 – Schwerpunkt A (Fehler suchen)
- Alle Seiten auf PC (1366x860) und Handy (390x844) geöffnet: keine Skriptfehler, kein Seitenüberlauf außer Ameisenbau.
- Behoben: Ameisenbau, Werkzeugleiste ragte auf schmalen Bildschirmen 64 px über den Rand (Grid mit minmax(0,1fr), Tastenhinweise im Handy-Layout ausgeblendet).
- Getestet: Ameisenbau Titel + Neue-Welt-Fenster auf 390 px, kein Überlauf, keine Konsolenfehler.
- Offen: Kammerwerk meldet "THREE is not defined" nur, wenn das CDN (jsdelivr/cdnjs) nicht erreichbar ist (im Container gesperrt) – kein echter Fehler, aber ohne Netz gibt es keine Rückfallmeldung.

### Für Foxy
- Nichts.

### Ideen für kommende Tage
1. Kammerwerk: freundliche Meldung, wenn three.js nicht lädt.
2. Einstellungen/Startseite auf Handy: Tastatur- und Fokusreihenfolge prüfen (B).
3. Neuer Erfolg oder kleine Komfortfunktion für Klarwasser oder Shardfall (C).
4. Englisch-Lücken in Chronicles/Riftward mit lang.js abgleichen.
