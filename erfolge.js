/* =========================================================
   GLUTWERK · Erfolge für alle Spiele
   Wird von den Glutwerk-Seiten UND von den Spielen geladen (alle liegen
   unter foxy0561.github.io und teilen sich denselben Speicher).

   Zwei Arten, wie ein Erfolg freigeschaltet wird:
   1. check: Glutwerk schaut selbst in den Spielstand des Spiels (z. B. Kiko Hüpft).
   2. Ein Spiel meldet ihn direkt:  window.glutwerkErfolg && glutwerkErfolg("ld-jackpot")

   Neuer Erfolg? Einfach unten in ERFOLGE eine Zeile ergänzen.
   - stufe: "leicht" | "mittel" | "schwer" | "legendaer"  → bestimmt die Glut-Belohnung
   - geheim: true → in der Übersicht nur "???", bis man ihn hat
   - name_en / desc_en: englischer Text (sonst wird der deutsche gezeigt)
   Für jedes Spiel gibt es automatisch noch "Alles geschafft" (alle anderen Erfolge des Spiels).
   ========================================================= */
(function () {
  if (window.ERFOLGE) return;
  const GLUT = { leicht: 25, mittel: 60, schwer: 150, legendaer: 400 };
  const KOMPLETT_GLUT = 500;

  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const json = (k, d) => { try { const v = JSON.parse(get(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const num = k => +get(k) || 0;
  const bits = s => typeof s === "string" ? s.split("").filter(x => x === "1").length : 0;
  const allBits = s => typeof s === "string" && s.length > 0 && !s.includes("0");
  const kiko = () => json("kiko-life", {}) || {};
  const sf = () => (json("shardfall.save.v1", {}) || {}).achievements || {};
  const rw = () => new Set(json("td_achievements", []) || []);
  const kw = () => json("klarwasser-v1", {}) || {};
  const gw = () => json("glutwerk-glut-state", {}) || {};
  const cards = () => json("glutwerk-cards", {}) || {};
  const lvl = () => (json("glutwerk-level", {}) || {}).lv || 1;
  // Funkenflug: 3 Speicherplätze, einer davon muss die Bedingung erfüllen
  const ff = f => [1, 2, 3].some(n => { const s = json("funkenflug.slot." + n, null); try { return !!(s && s.stats && f(s)); } catch (e) { return false; } });
  const rg = () => json("rummelgrab", {}) || {};
  const rgS = k => (rg().st || {})[k] || 0;
  const hat = id => !!(json("glutwerk-erfolge", {}) || {})[id];

  const SPIELE = {
    glutwerk: { name: "Glutwerk", c: ["#ff6a2b", "#ffb347"] },
    "letzter-dreh": { name: "Letzter Dreh", c: ["#5a0f12", "#e3443a"] },
    mondschein: { name: "Mondschein-Theater", c: ["#141030", "#e3b341"] },
    funkenflug: { name: "Funkenflug", c: ["#3b3f9a", "#ff8a3c"] },
    rummelgrab: { name: "Rummelgrab", c: ["#1d3738", "#9c3428"] },
    kiko: { name: "Kiko Hüpft", c: ["#ff5f6d", "#ffc371"] },
    ameisenbau: { name: "Ameisenbau", c: ["#8e5a2b", "#d4a056"] },
    klarwasser: { name: "Klarwasser", c: ["#0f6e7a", "#f0b357"] },
    kammerwerk: { name: "Kammerwerk", c: ["#2193b0", "#6dd5ed"] },
    shardfall: { name: "Shardfall", c: ["#3b1d8f", "#b26bff"] },
  };

  const E = [
    // ---------- Glutwerk ----------
    { id: "gw-start", spiel: "glutwerk", stufe: "leicht", name: "Erster Funke", desc: "Starte dein erstes Spiel auf Glutwerk.", name_en: "First Spark", desc_en: "Start your first game on Glutwerk.", check: () => Object.keys(gw().played || {}).length >= 1 },
    { id: "gw-alle-spiele", spiel: "glutwerk", stufe: "mittel", name: "Rundgang", desc: "Spiele jedes Glutwerk-Spiel mindestens einmal.", name_en: "Grand Tour", desc_en: "Play every Glutwerk game at least once.", check: () => !!gw().allBonus },
    { id: "gw-serie7", spiel: "glutwerk", stufe: "mittel", name: "Stammgast", desc: "Schau 7 Tage in Folge vorbei.", name_en: "Regular", desc_en: "Visit 7 days in a row.", check: () => (gw().streak || 0) >= 7 },
    { id: "gw-serie21", spiel: "glutwerk", stufe: "schwer", name: "Drei Wochen Glut", desc: "Schau 21 Tage in Folge vorbei.", name_en: "Three Weeks of Embers", desc_en: "Visit 21 days in a row.", check: () => (gw().streak || 0) >= 21 },
    { id: "gw-serie30", spiel: "glutwerk", stufe: "legendaer", name: "Glut im Blut", desc: "Schau 30 Tage in Folge vorbei.", name_en: "Embers in the Blood", desc_en: "Visit 30 days in a row.", check: () => (gw().streak || 0) >= 30 },
    { id: "gw-tuerchen5", spiel: "glutwerk", stufe: "leicht", name: "Türchen-Öffner", desc: "Öffne 5 Türchen in Event-Kalendern.", name_en: "Door Opener", desc_en: "Open 5 doors in event calendars.", check: () => ((json("glutwerk-event-stats", {}) || {}).tuerchen || 0) >= 5 },
    { id: "gw-tuerchen24", spiel: "glutwerk", stufe: "mittel", name: "Bescherung", desc: "Öffne alle 24 Türchen des Adventskalenders.", name_en: "Gift Time", desc_en: "Open all 24 doors of the Advent calendar.", check: () => ((json("glutwerk-event-stats", {}) || {}).komplett || 0) >= 1 },
    { id: "gw-events3", spiel: "glutwerk", stufe: "schwer", name: "Jahreskreis", desc: "Schließe 3 verschiedene Event-Kalender ab (zum Beispiel Advent, Ostern, Halloween, Sommerfest).", name_en: "Year Round", desc_en: "Complete 3 different event calendars (for example Advent, Easter, Halloween, Summer Fest).", check: () => new Set(Object.keys((json("glutwerk-event-stats", {}) || {}).fertig || {}).map(k => k.replace(/-\d+$/, ""))).size >= 3 },
    { id: "gw-level5", spiel: "glutwerk", stufe: "leicht", name: "Glimmer", desc: "Erreiche Level 5.", name_en: "Glimmer", desc_en: "Reach level 5.", check: () => lvl() >= 5 },
    { id: "gw-level15", spiel: "glutwerk", stufe: "mittel", name: "Feuerhüter", desc: "Erreiche Level 15.", name_en: "Fire Keeper", desc_en: "Reach level 15.", check: () => lvl() >= 15 },
    { id: "gw-level30", spiel: "glutwerk", stufe: "schwer", name: "Flammenmeister", desc: "Erreiche Level 30.", name_en: "Flame Master", desc_en: "Reach level 30.", check: () => lvl() >= 30 },
    { id: "gw-level50", spiel: "glutwerk", stufe: "legendaer", name: "Phönix", desc: "Erreiche Level 50.", name_en: "Phoenix", desc_en: "Reach level 50.", check: () => lvl() >= 50 },
    { id: "gw-rahmen", spiel: "glutwerk", stufe: "schwer", name: "Rahmensammler", desc: "Besitze alle sechs Profilbild-Rahmen aus dem Glut-Shop. Dafür gibt es die Sammlerkrone.", name_en: "Frame Collector", desc_en: "Own all six profile frames from the Glut shop. You also get the Collector's crown.", check: () => { const o = (json("glutwerk-shop", {}) || {}).own || []; return ["f-glut", "f-eis", "f-wald", "f-neon", "f-gold", "f-regen"].every(x => o.includes(x)); } },
    { id: "gw-pack10", spiel: "glutwerk", stufe: "leicht", name: "Packratte", desc: "Öffne 10 Kartenpacks.", name_en: "Pack Rat", desc_en: "Open 10 card packs.", check: () => (cards().packs || 0) >= 10 },
    { id: "gw-pack50", spiel: "glutwerk", stufe: "schwer", name: "Sammelwut", desc: "Öffne 50 Kartenpacks.", name_en: "Collecting Frenzy", desc_en: "Open 50 card packs.", check: () => (cards().packs || 0) >= 50 },
    { id: "gw-set", spiel: "glutwerk", stufe: "mittel", name: "Set komplett", desc: "Sammle alle Karten eines Sets.", name_en: "Set Complete", desc_en: "Collect every card of a set.", check: () => Object.keys(cards().sets || {}).length >= 1 },
    { id: "gw-alle-karten", spiel: "glutwerk", stufe: "legendaer", name: "Vollständig", desc: "Sammle alle Karten.", name_en: "Complete", desc_en: "Collect every card." },
    { id: "gw-glanz", spiel: "glutwerk", stufe: "leicht", name: "Es glänzt!", desc: "Zieh deine erste Glanzkarte.", name_en: "Shiny!", desc_en: "Pull your first shiny card." },
    { id: "gw-mythisch", spiel: "glutwerk", stufe: "schwer", geheim: true, name: "Ein Blick in den Nebel", desc: "Zieh eine mythische Karte.", name_en: "A Glimpse into the Fog", desc_en: "Pull a mythic card." },
    { id: "gw-duell1", spiel: "glutwerk", stufe: "leicht", name: "Erster Sieg", desc: "Gewinne ein Kartenduell.", name_en: "First Victory", desc_en: "Win a card duel.", check: () => num("glutwerk-duell-siege") >= 1 },
    { id: "gw-duell25", spiel: "glutwerk", stufe: "schwer", name: "Duellmeister", desc: "Gewinne 25 Kartenduelle.", name_en: "Duel Master", desc_en: "Win 25 card duels.", check: () => num("glutwerk-duell-siege") >= 25 },
    { id: "gw-alle-gegner", spiel: "glutwerk", stufe: "schwer", name: "Alle bezwungen", desc: "Besiege jeden Gegner im Kartenduell mindestens einmal.", name_en: "All Defeated", desc_en: "Beat every card duel opponent at least once." },
    { id: "gw-feedback", spiel: "glutwerk", stufe: "leicht", geheim: true, name: "Danke!", desc: "Schick dem Entwickler Feedback.", name_en: "Thank You!", desc_en: "Send the developer feedback." },

    // ---------- Funkenflug ----------
    { id: "ff-nest", spiel: "funkenflug", stufe: "leicht", name: "Geschlüpft", desc: "Schließ die Übung im Glutnest ab.", name_en: "Hatched", desc_en: "Finish the training in the Ember Nest.", check: () => ff(s => s.tutorialDone && s.crystals > 0) },
    { id: "ff-boss", spiel: "funkenflug", stufe: "mittel", name: "Flügge", desc: "Besiege deinen ersten Boss und lerne fliegen.", name_en: "Fledged", desc_en: "Defeat your first boss and learn to fly.", check: () => ff(s => s.stats.bosses >= 1) },
    { id: "ff-konter", spiel: "funkenflug", stufe: "leicht", name: "Im letzten Moment", desc: "Weich einem Angriff haarscharf aus.", name_en: "At the Last Moment", desc_en: "Dodge an attack by a hair's breadth.", check: () => ff(s => s.sawPerfect) },
    { id: "ff-hort", spiel: "funkenflug", stufe: "mittel", name: "Kristallhort", desc: "Sammle 400 Kristalle.", name_en: "Crystal Hoard", desc_en: "Collect 400 crystals.", check: () => ff(s => s.crystals >= 400) },
    { id: "ff-siegel", spiel: "funkenflug", stufe: "schwer", name: "Vier Siegel", desc: "Hol alle vier Elementar-Siegel zurück.", name_en: "Four Seals", desc_en: "Recover all four elemental seals.", check: () => ff(s => s.sigils.length >= 4) },
    { id: "ff-vorrak", spiel: "funkenflug", stufe: "legendaer", name: "Nebelhorst ist frei", desc: "Besiege den Aschenkönig Vorrak.", name_en: "Mistperch Is Free", desc_en: "Defeat the Ash King Vorrak.", check: () => ff(s => s.victory) },
    // ---------- Rummelgrab ----------
    { id: "rg-schicht1", spiel: "rummelgrab", stufe: "leicht", name: "Stempelkarte", desc: "Überstehe Schicht 1 in Rummelgrab.", name_en: "Punched In", desc_en: "Survive shift 1 in Rummelgrab.", check: () => (rg().night || 1) >= 2 },
    { id: "rg-schicht3", spiel: "rummelgrab", stufe: "mittel", name: "Nachtmensch", desc: "Überstehe Schicht 3.", name_en: "Night Owl", desc_en: "Survive shift 3.", check: () => (rg().night || 1) >= 4 },
    { id: "rg-schicht4", spiel: "rummelgrab", stufe: "schwer", name: "Letzte Fahrt", desc: "Überstehe alle vier Schichten.", name_en: "Last Ride", desc_en: "Survive all four shifts.", check: () => (rg().night || 1) >= 5 },
    { id: "rg-endlos15", spiel: "rummelgrab", stufe: "legendaer", name: "Überstunden bis Neujahr", desc: "Schaff in einer Endlosnacht 15 Aufgaben.", name_en: "Overtime till New Year's", desc_en: "Finish 15 tasks in the endless shift.", check: () => (rg().best || 0) >= 15 },
    { id: "rg-heil", spiel: "rummelgrab", stufe: "schwer", name: "Kein Kratzer", desc: "Überstehe eine Schicht, ohne getroffen zu werden.", name_en: "Not a Scratch", desc_en: "Survive a shift without being hit.", check: () => rgS("heil") >= 1 },
    { id: "rg-strom", spiel: "rummelgrab", stufe: "leicht", name: "Licht an!", desc: "Bring im Keller den Strom zurück.", name_en: "Lights On!", desc_en: "Restore the power in the basement.", check: () => rgS("strom") >= 1 },
    { id: "rg-tor", spiel: "rummelgrab", stufe: "leicht", name: "Geschlossene Gesellschaft", desc: "Sitz im Büro, während eine Maschine gegen das Rolltor hämmert.", name_en: "Private Party", desc_en: "Sit in the office while a machine hammers on the shutter.", check: () => rgS("tor") >= 1 },
    { id: "rg-auf50", spiel: "rummelgrab", stufe: "mittel", name: "Fleißige Hände", desc: "Erledige im Einzelspieler 50 Aufgaben.", name_en: "Busy Hands", desc_en: "Finish 50 tasks in single player.", check: () => rgS("auf") >= 50 },
    { id: "rg-online", spiel: "rummelgrab", stufe: "mittel", name: "Gemeinsam raus", desc: "Entkomme in einer Online-Runde.", name_en: "Out Together", desc_en: "Escape in an online round.", check: () => rgS("siege") >= 1 },
    { id: "rg-jagd", spiel: "rummelgrab", stufe: "mittel", name: "Jetzt bist du dran", desc: "Gewinne online als Maschine.", name_en: "Your Turn Now", desc_en: "Win online as a machine.", check: () => rgS("jagd") >= 1 },
    { id: "rg-look", spiel: "rummelgrab", stufe: "leicht", name: "Frisch eingekleidet", desc: "Gestalte deinen eigenen Charakter.", name_en: "Dressed for the Shift", desc_en: "Design your own character.", check: () => rgS("look") >= 1 },
    { id: "rg-werk", spiel: "rummelgrab", stufe: "schwer", name: "Meister aller Werkzeuge", desc: "Benutze das Werkzeug von allen vier Überlebenden.", name_en: "Jack of All Tools", desc_en: "Use the tool of all four survivors.", check: () => (rgS("werk") & 15) === 15 },
    { id: "rg-rettung", spiel: "rummelgrab", stufe: "mittel", name: "Nicht heute!", desc: "Vertreibe das Wesen, während es jemanden verschleppt.", name_en: "Not Today!", desc_en: "Drive the thing off while it drags someone away.", check: () => rgS("rett") >= 1 },
    { id: "rg-perfekt", spiel: "rummelgrab", stufe: "mittel", name: "Ruhige Finger", desc: "Triff beim Reparieren 25-mal perfekt.", name_en: "Steady Fingers", desc_en: "Hit 25 perfect reaction tests while repairing.", check: () => rgS("perf") >= 25 },
    { id: "rg-halten", spiel: "rummelgrab", stufe: "mittel", name: "Besetzt!", desc: "Halte fünfmal eine Spind- oder Kostümtür gegen eine Maschine zu.", name_en: "Occupied!", desc_en: "Hold a locker or costume shut against a machine five times.", check: () => rgS("halt") >= 5 },
    { id: "rg-ramm", spiel: "rummelgrab", stufe: "leicht", name: "Tür an Kopf", desc: "Ramm eine Maschine mit der Spindtür.", name_en: "Door to the Face", desc_en: "Ram a machine with a locker door.", check: () => rgS("ramm") >= 1 },
    { id: "rg-falle", spiel: "rummelgrab", stufe: "leicht", geheim: true, name: "Schon bewohnt", desc: "Schlüpf in ein Kostüm, in dem schon etwas steckt.", name_en: "Already Taken", desc_en: "Slip into a costume that wasn't empty." },
    { id: "rg-welle5", spiel: "rummelgrab", stufe: "mittel", name: "Wilde Jagd", desc: "Überstehe in der Endlosnacht fünf Wellen.", name_en: "Wild Hunt", desc_en: "Survive five waves of the endless night.", check: () => rgS("welle") >= 6 },
    { id: "rg-welle10", spiel: "rummelgrab", stufe: "schwer", name: "Morgenmuffel", desc: "Überstehe in der Endlosnacht zehn Wellen.", name_en: "Not a Morning Person", desc_en: "Survive ten waves of the endless night.", check: () => rgS("welle") >= 11 },
    { id: "rg-karten", spiel: "rummelgrab", stufe: "schwer", name: "Auf Tournee", desc: "Entkomme von allen drei Karten.", name_en: "On Tour", desc_en: "Escape from all three maps.", check: () => (rgS("kw") & 7) === 7 },
    { id: "rg-rang10", spiel: "rummelgrab", stufe: "schwer", name: "Alter Hase vom Rummel", desc: "Erreiche Rang 10.", name_en: "Fairground Veteran", desc_en: "Reach rank 10.", check: () => (rg().xp || 0) >= 27000 },
    { id: "rg-talente", spiel: "rummelgrab", stufe: "legendaer", name: "Alles im Koffer", desc: "Besitze alle Talente für Überlebende und Maschinen.", name_en: "All Packed", desc_en: "Own every talent for survivors and machines.", check: () => (rg().frei || []).filter(f => /^[a-r]$/.test(f)).length >= 14 },
    { id: "rg-kamera", spiel: "rummelgrab", stufe: "leicht", name: "Achtung, Aufnahme", desc: "Sieh dir in einer Runde alle acht Kameras an.", name_en: "Rolling", desc_en: "Check all eight cameras in one round.", check: () => rgS("kam") >= 1 },
    { id: "rg-tod-kostuem", spiel: "rummelgrab", stufe: "leicht", geheim: true, name: "Maßgeschneidert", desc: "Lande im Kostüm.", name_en: "Tailor-Made", desc_en: "End up inside the costume." },
    { id: "rg-tod-hauer", spiel: "rummelgrab", stufe: "leicht", geheim: true, name: "Platzkonzert", desc: "Werde von Hauer erwischt.", name_en: "Brass Band", desc_en: "Get caught by Tusker." },
    { id: "rg-tod-stelz", spiel: "rummelgrab", stufe: "leicht", geheim: true, name: "Kurz geblinzelt", desc: "Werde von Stelz erwischt.", name_en: "Just Blinked", desc_en: "Get caught by Stilts." },
    { id: "rg-tod-motte", spiel: "rummelgrab", stufe: "leicht", geheim: true, name: "Lichtgestalt", desc: "Werde von Motte erwischt.", name_en: "Shining Example", desc_en: "Get caught by Moth." },

    // ---------- Letzter Dreh ----------
    { id: "ld-schein", spiel: "letzter-dreh", stufe: "leicht", name: "Unterschrieben", desc: "Unterschreib einen Schuldschein.", name_en: "Signed", desc_en: "Sign a promissory note." },
    { id: "ld-zahltag", spiel: "letzter-dreh", stufe: "leicht", name: "Zahltag überlebt", desc: "Bezahl deine erste Schuld.", name_en: "Survived Payday", desc_en: "Pay off your first debt.", check: () => num("ld_best") >= 2 },
    { id: "ld-level5", spiel: "letzter-dreh", stufe: "schwer", name: "Stammkunde", desc: "Erreiche Tag 5.", name_en: "Regular Customer", desc_en: "Reach day 5.", check: () => num("ld_best") >= 5 },
    { id: "ld-level10", spiel: "letzter-dreh", stufe: "legendaer", name: "Der Keller gehört dir", desc: "Erreiche Tag 10.", name_en: "The Basement Is Yours", desc_en: "Reach day 10.", check: () => num("ld_best") >= 10 },
    { id: "ld-jackpot", spiel: "letzter-dreh", stufe: "mittel", name: "Jackpot", desc: "Dreh einen Jackpot.", name_en: "Jackpot", desc_en: "Hit a jackpot." },
    { id: "ld-tod-schuld", spiel: "letzter-dreh", stufe: "leicht", geheim: true, name: "Zahltag", desc: "Stirb, weil du deine Schulden nicht bezahlen konntest.", name_en: "Payday", desc_en: "Die because you couldn't pay your debt." },
    { id: "ld-tod-strom", spiel: "letzter-dreh", stufe: "mittel", geheim: true, name: "Er gehört mir", desc: "Stirb durch einen Stromschlag am Automaten.", name_en: "He Belongs to Me", desc_en: "Die from an electric shock at the machine." },
    { id: "ld-tod-schuss", spiel: "letzter-dreh", stufe: "mittel", geheim: true, name: "Hör auf zu klopfen", desc: "Stirb, weil du zu oft an die Tür geklopft hast.", name_en: "Stop Knocking", desc_en: "Die because you knocked on the door too often." },
    { id: "ld-tod-blind", spiel: "letzter-dreh", stufe: "schwer", geheim: true, name: "Gar nichts", desc: "Stirb, weil du am Türspion auch dein zweites Auge verloren hast.", name_en: "Nothing at All", desc_en: "Die after losing your second eye at the peephole." },
    { id: "ld-alle-tode", spiel: "letzter-dreh", stufe: "schwer", geheim: true, name: "Viele Wege nach unten", desc: "Stirb auf jede mögliche Art.", name_en: "Many Ways Down", desc_en: "Die in every possible way.", check: () => hat("ld-tod-schuld") && hat("ld-tod-strom") && hat("ld-tod-schuss") && hat("ld-tod-blind") },
    { id: "ld-ausrede", spiel: "letzter-dreh", stufe: "schwer", geheim: true, name: "Eine Runde. Eine.", desc: "Rede dich am Zahltag raus.", name_en: "One Round. Just One.", desc_en: "Talk your way out on payday." },
    { id: "ld-auge", spiel: "letzter-dreh", stufe: "mittel", geheim: true, name: "Neugier kostet", desc: "Verlier ein Auge am Türspion.", name_en: "Curiosity Costs", desc_en: "Lose an eye at the peephole." },
    { id: "ld-ersatzauge", spiel: "letzter-dreh", stufe: "mittel", geheim: true, name: "Wieder klar sehen", desc: "Setz dir ein Ersatzauge ein.", name_en: "Seeing Clearly Again", desc_en: "Insert a replacement eye." },
    { id: "ld-wiederbelebt", spiel: "letzter-dreh", stufe: "mittel", name: "Noch nicht", desc: "Hol deinen toten Partner mit einer Adrenalinspritze zurück.", name_en: "Not Yet", desc_en: "Bring your dead partner back with an adrenaline shot." },
    { id: "ld-verrat", spiel: "letzter-dreh", stufe: "schwer", geheim: true, name: "Frei und allein", desc: "Unterschreib den Zettel und lass deinen Partner zurück.", name_en: "Free and Alone", desc_en: "Sign the note and leave your partner behind." },
    { id: "ld-tod-verrat", spiel: "letzter-dreh", stufe: "mittel", geheim: true, name: "Er hat nicht gezögert", desc: "Stirb, weil dein Partner dich verkauft hat.", name_en: "He Didn't Hesitate", desc_en: "Die because your partner sold you out." },
    { id: "ld-winken", spiel: "letzter-dreh", stufe: "leicht", name: "Noch da?", desc: "Heb im Mehrspieler die Hand, damit dein Partner sie sieht.", name_en: "Still There?", desc_en: "Raise your hand in multiplayer so your partner can see it." },
    { id: "ld-loeten", spiel: "letzter-dreh", stufe: "mittel", name: "Ruhige Hand", desc: "Löte eine Platine ohne einen einzigen matten Punkt.", name_en: "Steady Hand", desc_en: "Solder a circuit board without a single dull joint." },
    { id: "ld-tafel", spiel: "letzter-dreh", stufe: "leicht", name: "Wieder dicht", desc: "Steck die Kabel der rausgesprungenen Anzeige wieder ein und drück sie zurück.", name_en: "Sealed Again", desc_en: "Reconnect the cables of the popped-out display and push it back in." },
    { id: "ld-foxy", spiel: "letzter-dreh", stufe: "mittel", geheim: true, name: "Ein Anruf von Foxy", desc: "Ruf die richtige Nummer an.", name_en: "A Call from Foxy", desc_en: "Dial the right number." },
    { id: "ld-notruf", spiel: "letzter-dreh", stufe: "leicht", geheim: true, name: "Hier hört dich niemand", desc: "Versuch, den Notruf zu wählen.", name_en: "Nobody Hears You Here", desc_en: "Try to call emergency services." },

    // ---------- Mondschein-Theater ----------
    { id: "mt-intro", spiel: "mondschein", stufe: "leicht", name: "Willkommen im Mondschein", desc: "Beginne deine erste Schicht im Mondschein-Theater.", name_en: "Welcome to the Moonlight", desc_en: "Start your first shift at the Moonlight Theater." },
    { id: "mt-erinnerung", spiel: "mondschein", stufe: "leicht", name: "Erinnerung", desc: "Sieh dir dein erstes Erinnerungs-Fragment an.", name_en: "Memory", desc_en: "Watch your first memory fragment.", check: () => (json("mondschein_save_v1", {}).fragmente || []).length >= 1 },
    { id: "mt-ganzes-bild", spiel: "mondschein", stufe: "schwer", name: "Das ganze Bild", desc: "Sieh dir alle fünf Erinnerungs-Fragmente an.", name_en: "The Whole Picture", desc_en: "Watch all five memory fragments.", check: () => [1, 2, 3, 4, 5].every(n => (json("mondschein_save_v1", {}).fragmente || []).includes(n)) },
    { id: "mt-ende", spiel: "mondschein", stufe: "mittel", geheim: true, name: "Heimgeleuchtet", desc: "Sieh dir das Ende des Mondschein-Theaters ganz an, ohne zu überspringen.", name_en: "Lit the Way Home", desc_en: "Watch the ending of the Moonlight Theater all the way through without skipping.", check: () => !!json("mondschein_save_v1", {}).endeGanz },
    { id: "mt-henrik", spiel: "mondschein", stufe: "mittel", geheim: true, name: "Die letzte Schicht", desc: "Finde die geheime Erinnerung nach Nacht 6.", name_en: "The Last Shift", desc_en: "Find the secret memory after night 6.", check: () => (json("mondschein_save_v1", {}).fragmente || []).includes(6) },
    { id: "mt-lina", spiel: "mondschein", stufe: "mittel", geheim: true, name: "Mit ihren Augen", desc: "Finde die geheime Erinnerung nach der Custom Night 20/20/20/5.", name_en: "Through Her Eyes", desc_en: "Find the secret memory after the 20/20/20/5 Custom Night.", check: () => (json("mondschein_save_v1", {}).fragmente || []).includes(7) },
    { id: "mt-spuren", spiel: "mondschein", stufe: "mittel", geheim: true, name: "Spurensucher", desc: "Entdecke alle sieben Spuren der Erinnerungen in den Kameras.", name_en: "Trace Seeker", desc_en: "Spot all seven traces of the memories on the cameras.", check: () => (json("mondschein_save_v1", {}).hinweise || []).length >= 7 },
    { id: "mt-teichlied", spiel: "mondschein", stufe: "leicht", geheim: true, name: "Teichlied", desc: "Schau nach dem Ende dem Licht im Teichraum zu, bis seine Melodie ganz verklungen ist.", name_en: "Pond Song", desc_en: "After the ending, watch the light in the pond room until its melody has faded away.", check: () => !!json("mondschein_save_v1", {}).teichLied },
    { id: "mt-zugabe", spiel: "mondschein", stufe: "leicht", geheim: true, name: "Zugabe!", desc: "Tippe im Abspann alle Kärtchen und Otto an, bis sich alle gemeinsam verbeugen.", name_en: "Encore!", desc_en: "In the credits, tap every card and Otto until they all take a bow together.", check: () => !!json("mondschein_save_v1", {}).zugabe },
    { id: "mt-nacht1", spiel: "mondschein", stufe: "leicht", name: "Erste Schicht", desc: "Überlebe Nacht 1 im Mondschein-Theater.", name_en: "First Shift", desc_en: "Survive night 1 at the Moonlight Theater.", check: () => (json("mondschein_save_v1", {}).night || 1) >= 2 },
    { id: "mt-nacht5", spiel: "mondschein", stufe: "schwer", name: "Die Laterne leuchtet noch", desc: "Überlebe alle fünf Nächte.", name_en: "The Lantern Still Glows", desc_en: "Survive all five nights.", check: () => !!json("mondschein_save_v1", {}).beat5 },
    { id: "mt-nacht6", spiel: "mondschein", stufe: "legendaer", name: "Überstunden", desc: "Überlebe Nacht 6.", name_en: "Overtime", desc_en: "Survive night 6.", check: () => !!json("mondschein_save_v1", {}).beat6 },
    { id: "mt-custom", spiel: "mondschein", stufe: "legendaer", name: "20/20/20/5", desc: "Überlebe die Custom Night auf höchster Stufe.", name_en: "20/20/20/5", desc_en: "Survive the Custom Night on the highest setting.", check: () => !!json("mondschein_save_v1", {}).beatCustom },
    { id: "mt-laden", spiel: "mondschein", stufe: "mittel", name: "Eigener Laden", desc: "Öffne deinen eigenen Laden und bring den ersten Tag zu Ende.", name_en: "Your Own Place", desc_en: "Open your own place and finish your first day." },
    { id: "mt-laden-100", spiel: "mondschein", stufe: "schwer", name: "Stammkundschaft", desc: "Bediene in deinem Laden 100 Gäste.", name_en: "Regulars", desc_en: "Serve 100 guests in your own place.", check: () => ((json("mondschein_save_v1", {}).laden || {}).bedient || 0) >= 100 },
    { id: "mt-laden-karte", spiel: "mondschein", stufe: "mittel", name: "Volle Speisekarte", desc: "Biete in deinem Laden Pizza, Getränke, Eis und Kuchen an.", name_en: "Full Menu", desc_en: "Offer pizza, drinks, ice cream and cake in your own place.", check: () => ["pizza", "drink", "eis", "kuchen"].every(id => (((json("mondschein_save_v1", {}).laden || {}).karte) || []).includes(id)) },
    { id: "mt-laden-figur", spiel: "mondschein", stufe: "leicht", name: "Vorhang auf!", desc: "Stell die erste Figur auf die Bühne deines Ladens.", name_en: "Curtain Up!", desc_en: "Put the first animatronic on the stage of your own place.", check: () => (((json("mondschein_save_v1", {}).laden || {}).figuren) || []).length >= 1 },
    { id: "mt-laden-band", spiel: "mondschein", stufe: "mittel", name: "Die ganze Band", desc: "Hol Otto, Eula und Kasimir auf die Bühne deines Ladens.", name_en: "The Whole Band", desc_en: "Get Otto, Eula and Kasimir onto the stage of your own place.", check: () => ["otto", "eula", "kasi"].every(id => (((json("mondschein_save_v1", {}).laden || {}).figuren) || []).includes(id)) },
    { id: "mt-laden-nacht", spiel: "mondschein", stufe: "mittel", name: "Eigene Nachtschicht", desc: "Überlebe eine Nachtschicht in deinem eigenen Laden.", name_en: "Your Own Night Shift", desc_en: "Survive a night shift in your own place.", check: () => ((json("mondschein_save_v1", {}).laden || {}).naechte || 0) >= 1 },
    { id: "mt-laden-nacht5", spiel: "mondschein", stufe: "schwer", name: "Nachtwächter", desc: "Überlebe 5 Nachtschichten in deinem eigenen Laden.", name_en: "Night Watch", desc_en: "Survive 5 night shifts in your own place.", check: () => ((json("mondschein_save_v1", {}).laden || {}).naechte || 0) >= 5 },
    { id: "mt-laden-erwischt", spiel: "mondschein", stufe: "leicht", geheim: true, name: "Selbst schuld", desc: "Lass dich in deinem eigenen Laden von deiner eigenen Figur erwischen.", name_en: "Your Own Fault", desc_en: "Get caught by your own animatronic in your own place.", check: () => ((json("mondschein_save_v1", {}).laden || {}).nachtFang || 0) >= 1 },
    { id: "mt-laden-personal", spiel: "mondschein", stufe: "leicht", name: "Verstärkung", desc: "Stell in deinem Laden einen Kellner oder Koch ein.", name_en: "Reinforcements", desc_en: "Hire a waiter or a cook for your own place.", check: () => (((json("mondschein_save_v1", {}).laden || {}).personal) || []).length >= 1 },
    { id: "mt-laden-team", spiel: "mondschein", stufe: "mittel", name: "Eingespieltes Team", desc: "Dein Kellner bedient an einem Tag 15 Gäste.", name_en: "Well-Oiled Team", desc_en: "Your waiter serves 15 guests in a single day." },
    { id: "mt-laden-stil", spiel: "mondschein", stufe: "leicht", name: "Innenarchitekt", desc: "Gib deinem Laden eine neue Wandfarbe und einen neuen Boden.", name_en: "Interior Designer", desc_en: "Give your own place new wall paint and a new floor.", check: () => { const h = ((json("mondschein_save_v1", {}).laden || {}).lookHat) || []; return h.some(x => String(x).startsWith("wand:")) && h.some(x => String(x).startsWith("boden:")); } },
    { id: "mt-laden-gross", spiel: "mondschein", stufe: "mittel", name: "Großer Laden", desc: "Bau deinen Laden bis zur größten Stufe aus.", name_en: "Grand Opening", desc_en: "Expand your own place to its largest size.", check: () => (((json("mondschein_save_v1", {}).laden || {}).groesse) || 0) >= 2 },
    { id: "mt-laden-party", spiel: "mondschein", stufe: "leicht", name: "Partyservice", desc: "Bediene in deinem Laden eine ganze Geburtstagsgruppe, ohne dass jemand verärgert geht.", name_en: "Party Service", desc_en: "Serve a whole birthday party in your own place without anyone leaving angry." },
    { id: "mt-laden-klasse", spiel: "mondschein", stufe: "mittel", name: "Klassenausflug", desc: "Bediene in deinem Laden eine ganze Schulklasse samt Lehrerin, ohne dass jemand verärgert geht.", name_en: "School Trip", desc_en: "Serve a whole school class and their teacher in your own place without anyone leaving angry." },
    { id: "mt-laden-liefer", spiel: "mondschein", stufe: "leicht", name: "Frisch geliefert", desc: "Pack in deinem Laden eine verspätete Lieferung selbst aus.", name_en: "Fresh Delivery", desc_en: "Unpack a late delivery yourself in your own place." },
    { id: "mt-laden-regen", spiel: "mondschein", stufe: "mittel", name: "Trockene Füße", desc: "Überstehe in deinem Laden einen Regentag, ohne dass jemand auf einer Pfütze ausrutscht (mindestens 3 Pfützen).", name_en: "Dry Feet", desc_en: "Get through a rainy day in your own place without anyone slipping on a puddle (at least 3 puddles)." },
    { id: "mt-laden-gericht", spiel: "mondschein", stufe: "mittel", name: "Empfehlung des Hauses", desc: "Serviere in deinem Laden an einem Tag achtmal das Gericht des Tages.", name_en: "House Special", desc_en: "Serve the dish of the day eight times in a single day in your own place." },
    { id: "mt-laden-kritik", spiel: "mondschein", stufe: "mittel", name: "Fünf Sterne", desc: "Bekomm vom Kritiker in deinem Laden fünf Sterne.", name_en: "Five Stars", desc_en: "Get five stars from the critic in your own place.", check: () => (((json("mondschein_save_v1", {}).laden || {}).kritik5) || 0) >= 1 },
    { id: "mt-laden-woche", spiel: "mondschein", stufe: "leicht", name: "Wochenziel", desc: "Schaff in deinem Laden ein Wochenziel.", name_en: "Weekly Goal", desc_en: "Complete a weekly goal in your own place.", check: () => (((json("mondschein_save_v1", {}).laden || {}).wochenOk) || 0) >= 1 },
    { id: "mt-laden-woche5", spiel: "mondschein", stufe: "mittel", name: "Fleißige Wochen", desc: "Schaff in deinem Laden 5 Wochenziele.", name_en: "Busy Weeks", desc_en: "Complete 5 weekly goals in your own place.", check: () => (((json("mondschein_save_v1", {}).laden || {}).wochenOk) || 0) >= 5 },
    { id: "mt-laden-jackpot", spiel: "mondschein", stufe: "mittel", name: "Mondfang-Jackpot", desc: "Triff am Spielautomaten in deinem Laden dreimal den Stern.", name_en: "Moon Catch Jackpot", desc_en: "Hit the star three times on the arcade machine in your own place.", check: () => (((json("mondschein_save_v1", {}).laden || {}).jackpots) || 0) >= 1 },
    { id: "mt-laden-lob", spiel: "mondschein", stufe: "mittel", name: "Lob an der Wand", desc: "Sammle in deinem Laden 5 Bewertungs-Zettel mit 5 Sternen.", name_en: "Praise on the Wall", desc_en: "Collect 5 five-star review notes in your own place.", check: () => (((json("mondschein_save_v1", {}).laden || {}).zettel5) || 0) >= 5 },
    { id: "mt-laden-foto", spiel: "mondschein", stufe: "leicht", name: "Schnappschuss", desc: "Mach ein Foto von deinem eigenen Laden.", name_en: "Snapshot", desc_en: "Take a photo of your own place.", check: () => ((json("mondschein_save_v1", {}).laden || {}).fotos || 0) >= 1 },
    { id: "mt-laden-deko", spiel: "mondschein", stufe: "mittel", name: "Festlich geschmückt", desc: "Sammle alle vier Wand-Dekos für deinen Laden.", name_en: "Decked Out", desc_en: "Collect all four wall decorations for your own place.", check: () => (((json("mondschein_save_v1", {}).laden || {}).lookHat) || []).filter(x => String(x).startsWith("deko:")).length >= 4 },
    { id: "mt-stammgast", spiel: "mondschein", stufe: "mittel", name: "Stammgast", desc: "Verbringe insgesamt eine Stunde im Mondschein-Theater (Nächte und eigener Laden).", name_en: "Regular Guest", desc_en: "Spend a total of one hour at the Moonlight Theater (nights and your own place).", check: () => { const s = json("mondschein_save_v1", {}).stat || {}; return (+s.zeitN || 0) + (+s.zeitL || 0) >= 3600; } },
    { id: "mt-nachtschwaermer", spiel: "mondschein", stufe: "schwer", name: "Nachtschwärmer", desc: "Überlebe insgesamt 25 Nächte im Mondschein-Theater.", name_en: "Night Owl", desc_en: "Survive a total of 25 nights at the Moonlight Theater.", check: () => ((json("mondschein_save_v1", {}).stat || {}).siege || 0) >= 25 },
    { id: "mt-tuer-haelt", spiel: "mondschein", stufe: "mittel", name: "Die Tür hält", desc: "Lass in einer Nacht fünfmal gegen dieselbe geschlossene Tür hämmern.", name_en: "The Door Holds", desc_en: "Have the same closed door hammered on five times in one night." },
    { id: "mt-schock-voll", spiel: "mondschein", stufe: "mittel", name: "Volltreffer", desc: "Schick Fidel mit einem Schock aus nächster Nähe ganz zurück hinter den Vorhang.", name_en: "Bullseye", desc_en: "Send Fidel all the way back behind the curtain with a close-range shock." },
    { id: "mt-tod-fidel", spiel: "mondschein", stufe: "leicht", geheim: true, name: "Tadaa!", desc: "Werde von Fidel erwischt.", name_en: "Ta-da!", desc_en: "Get caught by Fidel." },
    { id: "mt-fidel-trick", spiel: "mondschein", stufe: "mittel", geheim: true, name: "Zaubertrick durchschaut", desc: "Triff Fidel mit dem Schock, kurz nachdem er aus dem Nichts wieder aufgetaucht ist.", name_en: "Trick Seen Through", desc_en: "Hit Fidel with the shock right after he reappears out of thin air." },
    { id: "mt-tod-otto", spiel: "mondschein", stufe: "leicht", geheim: true, name: "Zur Bühne begleitet", desc: "Werde von Otto erwischt.", name_en: "Escorted to the Stage", desc_en: "Get caught by Otto." },
    { id: "mt-stolper", spiel: "mondschein", stufe: "mittel", geheim: true, name: "Stolperfalle", desc: "Sieh zu, wie Otto über deinen Bürostuhl stolpert.", name_en: "Tripwire", desc_en: "Watch Otto trip over your office chair." },
    { id: "mt-tod-eula", spiel: "mondschein", stufe: "leicht", geheim: true, name: "Publikum", desc: "Werde von Eula erwischt.", name_en: "Audience", desc_en: "Get caught by Eula." },
    { id: "mt-tod-kasi", spiel: "mondschein", stufe: "mittel", geheim: true, name: "Audienz beim König", desc: "Werde von Kasimir aus der Lüftung erwischt.", name_en: "Audience with the King", desc_en: "Get caught by Kasimir from the vent." },
    { id: "mt-tod-motte", spiel: "mondschein", stufe: "mittel", geheim: true, name: "Zum Licht", desc: "Werde von der Motte erwischt.", name_en: "Into the Light", desc_en: "Get caught by the Moth." },
    { id: "mt-tod-strom", spiel: "mondschein", stufe: "mittel", geheim: true, name: "Spieluhr", desc: "Stirb, nachdem der Strom ausgefallen ist.", name_en: "Music Box", desc_en: "Die after the power runs out." },

    // ---------- Kiko Hüpft (liest den Spielstand) ----------
    { id: "ki-level", spiel: "kiko", stufe: "leicht", name: "Los geht's", desc: "Schaff dein erstes Level.", name_en: "Let's Go", desc_en: "Beat your first level.", check: () => Object.keys(kiko().lv || {}).length >= 1 },
    { id: "ki-welt1", spiel: "kiko", stufe: "mittel", name: "Burgherr", desc: "Schaff Welt 1.", name_en: "Castle Lord", desc_en: "Beat world 1.", check: () => !!(kiko().w || {})[0] },
    { id: "ki-welt3", spiel: "kiko", stufe: "schwer", name: "Ganz durch", desc: "Schaff Welt 3.", name_en: "All the Way", desc_en: "Beat world 3.", check: () => !!(kiko().w || {})[2] },
    { id: "ki-alle", spiel: "kiko", stufe: "legendaer", name: "Jedes Level", desc: "Schaff alle 15 Level.", name_en: "Every Level", desc_en: "Beat all 15 levels.", check: () => Object.keys(kiko().lv || {}).length >= 15 },
    { id: "ki-muenzen", spiel: "kiko", stufe: "schwer", name: "Münzregen", desc: "Sammle insgesamt 1000 Münzen.", name_en: "Coin Shower", desc_en: "Collect 1000 coins in total.", check: () => (kiko().co | 0) >= 1000 },
    { id: "ki-gross", spiel: "kiko", stufe: "mittel", name: "Große Münzen", desc: "Finde 10 große Münzen.", name_en: "Big Coins", desc_en: "Find 10 big coins.", check: () => (kiko().bg | 0) >= 10 },
    { id: "ki-rennen", spiel: "kiko", stufe: "mittel", name: "Schnellster", desc: "Gewinne ein Wettrennen.", name_en: "Fastest", desc_en: "Win a race.", check: () => (kiko().rw | 0) >= 1 },

    // ---------- Ameisenbau (meldet selbst) ----------
    { id: "ab-tutorial", spiel: "ameisenbau", stufe: "leicht", name: "Ausgebildet", desc: "Schaff das Tutorial.", name_en: "Trained", desc_en: "Finish the tutorial." },
    { id: "ab-truhe", spiel: "ameisenbau", stufe: "leicht", name: "Schatzsucher", desc: "Finde eine Schatztruhe.", name_en: "Treasure Hunter", desc_en: "Find a treasure chest." },
    { id: "ab-winter", spiel: "ameisenbau", stufe: "mittel", name: "Winterfest", desc: "Überstehe deinen ersten Winter.", name_en: "Winter-Proof", desc_en: "Survive your first winter." },
    { id: "ab-boss", spiel: "ameisenbau", stufe: "mittel", name: "Riesentöter", desc: "Besiege einen Maulwurf oder Ameisenbären.", name_en: "Giant Slayer", desc_en: "Defeat a mole or anteater." },
    { id: "ab-nest", spiel: "ameisenbau", stufe: "mittel", name: "Nest zerstört", desc: "Zerstöre ein Käfer- oder Skorpionnest.", name_en: "Nest Destroyed", desc_en: "Destroy a beetle or scorpion nest." },
    { id: "ab-koenigin", spiel: "ameisenbau", stufe: "mittel", name: "Zwei Kronen", desc: "Hol eine zweite Königin in die Kolonie.", name_en: "Two Crowns", desc_en: "Get a second queen into the colony." },
    { id: "ab-50", spiel: "ameisenbau", stufe: "mittel", name: "Großfamilie", desc: "Habe 50 Ameisen.", name_en: "Big Family", desc_en: "Have 50 ants." },
    { id: "ab-100", spiel: "ameisenbau", stufe: "schwer", name: "Ameisenstaat", desc: "Habe 100 Ameisen.", name_en: "Ant Nation", desc_en: "Have 100 ants." },
    { id: "ab-glut", spiel: "ameisenbau", stufe: "schwer", name: "Bis zur Glut", desc: "Grab bis in die Glutschicht.", name_en: "Down to the Embers", desc_en: "Dig down to the ember layer." },
    { id: "ab-rot", spiel: "ameisenbau", stufe: "schwer", name: "Rot gesehen", desc: "Besiege die rote Kolonie.", name_en: "Seeing Red", desc_en: "Defeat the red colony." },
    { id: "ab-hunger", spiel: "ameisenbau", stufe: "leicht", geheim: true, name: "Leere Kammern", desc: "Lass eine Ameise verhungern.", name_en: "Empty Pantry", desc_en: "Let an ant starve." },
    { id: "ab-ende", spiel: "ameisenbau", stufe: "leicht", geheim: true, name: "Das Ende der Kolonie", desc: "Verliere deine Kolonie.", name_en: "End of the Colony", desc_en: "Lose your colony." },

    // ---------- Klarwasser (liest den Spielstand) ----------
    { id: "kw-jung", spiel: "klarwasser", stufe: "leicht", name: "Nachwuchs", desc: "Bekomm die ersten Jungfische.", name_en: "Offspring", desc_en: "Get your first fry.", check: () => ((kw().st || {}).births || 0) >= 1 },
    { id: "kw-heilen", spiel: "klarwasser", stufe: "mittel", name: "Fischdoktor", desc: "Heile einen kranken Fisch.", name_en: "Fish Doctor", desc_en: "Heal a sick fish.", check: () => ((kw().st || {}).healed || 0) >= 1 },
    { id: "kw-zwei", spiel: "klarwasser", stufe: "mittel", name: "Zweites Becken", desc: "Stell ein zweites Becken auf.", name_en: "Second Tank", desc_en: "Set up a second tank.", check: () => (kw().tanks || []).length >= 2 },
    { id: "kw-vier", spiel: "klarwasser", stufe: "schwer", name: "Fischzimmer", desc: "Habe 4 Becken.", name_en: "Fish Room", desc_en: "Own 4 tanks.", check: () => (kw().tanks || []).length >= 4 },
    { id: "kw-besucher", spiel: "klarwasser", stufe: "mittel", name: "Schaufenster", desc: "Verdiene 1000 € durch Besucher.", name_en: "Showroom", desc_en: "Earn €1000 from visitors.", check: () => ((kw().st || {}).earned || 0) >= 1000 },
    { id: "kw-ziele", spiel: "klarwasser", stufe: "legendaer", name: "Aquarianer", desc: "Schaff alle 13 Ziele.", name_en: "Aquarist", desc_en: "Complete all 13 goals.", check: () => (kw().q || 0) >= 13 },
    { id: "kw-garten", spiel: "klarwasser", stufe: "mittel", name: "Grüner Daumen", desc: "Setz insgesamt 15 Pflanzen ein.", name_en: "Green Thumb", desc_en: "Plant 15 plants in total.", check: () => ((kw().st || {}).planted || 0) >= 15 },
    { id: "kw-wasser", spiel: "klarwasser", stufe: "mittel", name: "Klares Wasser", desc: "Mach 10 Wasserwechsel.", name_en: "Crystal Clear", desc_en: "Do 10 water changes.", check: () => ((kw().st || {}).wc || 0) >= 10 },
    { id: "kw-futter", spiel: "klarwasser", stufe: "schwer", name: "Futtermeister", desc: "Füttere deine Fische 100-mal.", name_en: "Feeding Master", desc_en: "Feed your fish 100 times.", check: () => ((kw().st || {}).fed || 0) >= 100 },
    { id: "kw-tod", spiel: "klarwasser", stufe: "leicht", geheim: true, name: "Bauch nach oben", desc: "Verlier einen Fisch.", name_en: "Belly Up", desc_en: "Lose a fish." },


    // ---------- Kammerwerk (liest den Spielstand) ----------
    { id: "km-start", spiel: "kammerwerk", stufe: "leicht", name: "Testperson", desc: "Schaff die erste Testkammer.", name_en: "Test Subject", desc_en: "Clear the first test chamber.", check: () => num("kammerwerk.best") >= 1 },
    { id: "km-halb", spiel: "kammerwerk", stufe: "mittel", name: "Halbzeit", desc: "Erreiche Testkammer 5.", name_en: "Halfway", desc_en: "Reach test chamber 5.", check: () => num("kammerwerk.best") >= 4 },
    { id: "km-ende", spiel: "kammerwerk", stufe: "schwer", name: "Letzte Kammer", desc: "Erreiche Testkammer 10.", name_en: "Final Chamber", desc_en: "Reach test chamber 10.", check: () => num("kammerwerk.best") >= 9 },
    { id: "km-tod", spiel: "kammerwerk", stufe: "leicht", geheim: true, name: "Ersatz bereitgestellt", desc: "Lass dich in einer Testkammer auflösen.", name_en: "Replacement Provided", desc_en: "Get dissolved in a test chamber." },
    { id: "km-sauber", spiel: "kammerwerk", stufe: "mittel", name: "Saubere Arbeit", desc: "Schaff fünf Testkammern in Folge, ohne aufgelöst zu werden.", name_en: "Clean Work", desc_en: "Clear five test chambers in a row without being dissolved." },
    { id: "km-fertig", spiel: "kammerwerk", stufe: "schwer", name: "Testreihe abgeschlossen", desc: "Verlass die letzte Testkammer durch den Aufzug.", name_en: "Test Series Complete", desc_en: "Leave the final test chamber through the lift." },

    // ---------- Shardfall (übernimmt die eigenen Erfolge) ----------
    { id: "sf-erster", spiel: "shardfall", stufe: "leicht", name: "Erster Splitter", desc: "Besiege deinen ersten Gegner.", name_en: "First Shard", desc_en: "Defeat your first enemy.", check: () => !!sf().first_blood },
    { id: "sf-boss", spiel: "shardfall", stufe: "mittel", name: "Kolossal", desc: "Besiege einen Riftkoloss.", name_en: "Colossal", desc_en: "Defeat a Rift Colossus.", check: () => !!sf().boss_killer },
    { id: "sf-sieg", spiel: "shardfall", stufe: "mittel", name: "Karte gehalten", desc: "Gewinne auf einer Karte.", name_en: "Map Held", desc_en: "Win on a map.", check: () => !!(sf().win_meadow || sf().win_ashpass || sf().win_frostbreak) },
    { id: "sf-welle30", spiel: "shardfall", stufe: "schwer", name: "Unbeugsam", desc: "Erreiche Welle 30.", name_en: "Unbending", desc_en: "Reach wave 30.", check: () => !!sf().wave_30 },
    { id: "sf-albtraum", spiel: "shardfall", stufe: "legendaer", name: "Albtraumbezwinger", desc: "Gewinne auf Albtraum.", name_en: "Nightmare Breaker", desc_en: "Win on Nightmare.", check: () => !!sf().win_hard },
    { id: "sf-sammler", spiel: "shardfall", stufe: "schwer", name: "Erfolgsjäger", desc: "Schalte 15 Shardfall-Erfolge frei.", name_en: "Achievement Hunter", desc_en: "Unlock 15 Shardfall achievements.", check: () => Object.keys(sf()).length >= 15 },
    { id: "sf-ausloescher", spiel: "shardfall", stufe: "mittel", name: "Auslöscher", desc: "Besiege insgesamt 1.000 Gegner in Shardfall.", name_en: "Annihilator", desc_en: "Defeat 1,000 enemies in total in Shardfall.", check: () => !!sf().hunter_1000 },
    { id: "sf-arsenal", spiel: "shardfall", stufe: "mittel", name: "Breites Arsenal", desc: "Baue in Shardfall alle 7 Turmarten in einem Run.", name_en: "Broad Arsenal", desc_en: "Build all 7 tower types in a single Shardfall run.", check: () => !!sf().arsenal },
    { id: "sf-festung", spiel: "shardfall", stufe: "schwer", name: "Undurchdringlich", desc: "Besitze in Shardfall gleichzeitig 25 Türme.", name_en: "Impenetrable", desc_en: "Own 25 towers at the same time in Shardfall.", check: () => !!sf().fortress_25 },

  ];

  // Für jedes Spiel: alle Erfolge geschafft
  Object.keys(SPIELE).forEach(sp => {
    const ids = E.filter(e => e.spiel === sp).map(e => e.id);
    E.push({ id: sp + "-komplett", spiel: sp, stufe: "komplett", komplett: true, name: "Alles geschafft", desc: "Schalte alle Erfolge von " + SPIELE[sp].name + " frei.", name_en: "All Done", desc_en: "Unlock every " + SPIELE[sp].name + " achievement.", check: () => ids.every(hat) });
  });

  const glutFor = e => e.komplett ? KOMPLETT_GLUT : GLUT[e.stufe] || 0;
  const EN = () => !!window.EN;
  const nameOf = e => EN() && e.name_en ? e.name_en : e.name;
  const descOf = e => EN() && e.desc_en ? e.desc_en : e.desc;

  /* ---------- Freischalten ---------- */
  let queue = [], qT = null;
  function unlock(id, still) {
    const e = E.find(x => x.id === id);
    if (!e) return false;
    const m = json("glutwerk-erfolge", {}) || {};
    if (m[id]) return false;
    m[id] = Date.now();
    set("glutwerk-erfolge", JSON.stringify(m));
    const g = glutFor(e);
    set("glutwerk-glut", String(num("glutwerk-glut") + g));
    if (typeof window.renderGlut === "function") { try { window.renderGlut("bump"); } catch (x) {} }
    if (!still) { queue.push(e); clearTimeout(qT); qT = setTimeout(flush, 350); }
    return true;
  }
  /* Prüft alle Erfolge mit check(), auch "Alles geschafft" (darum zweimal) */
  function pruefen(still) {
    let any = false;
    for (let r = 0; r < 2; r++) E.forEach(e => { if (e.check && !hat(e.id)) { let ok = false; try { ok = e.check(); } catch (x) {} if (ok) any = unlock(e.id, still) || any; } });
    return any;
  }
  window.glutwerkErfolg = function (id) { const ok = unlock(id); if (ok) pruefen(); return ok; };

  /* ---------- Meldung ---------- */
  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement("style");
    s.textContent = `.gw-er{position:fixed;left:50%;top:18px;transform:translate(-50%,-140%);z-index:2147483000;display:flex;align-items:center;gap:12px;min-width:min(340px,92vw);max-width:92vw;padding:12px 18px 12px 12px;border-radius:14px;
  background:linear-gradient(135deg,rgba(28,20,14,.97),rgba(16,18,26,.97));border:1px solid rgba(255,179,71,.55);box-shadow:0 10px 40px rgba(0,0,0,.6),0 0 30px rgba(255,106,43,.25);
  color:#e8ebf2;font:14px/1.3 Inter,system-ui,sans-serif;transition:transform .5s cubic-bezier(.2,1.3,.4,1);pointer-events:none}
.gw-er.on{transform:translate(-50%,0)}
.gw-er .ic{width:46px;height:46px;flex:none;border-radius:12px;display:grid;place-items:center;font-size:24px;background:var(--gc,linear-gradient(135deg,#ff6a2b,#ffb347));box-shadow:0 0 16px rgba(255,179,71,.5)}
.gw-er small{display:block;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#ffb347;font-weight:700}
.gw-er b{display:block;font-size:16px;margin:1px 0}
.gw-er span{color:#c3c9d6;font-size:12.5px}
.gw-er em{margin-left:auto;font-style:normal;font-weight:800;color:#ffb347;white-space:nowrap;padding-left:8px}`;
    document.head.appendChild(s);
  }
  function flush() {
    const list = queue; queue = [];
    if (!list.length || !document.body) return;
    css();
    const sum = list.reduce((a, e) => a + glutFor(e), 0);
    const one = list.length === 1 ? list[0] : null;
    const el = document.createElement("div");
    el.className = "gw-er";
    if (one) el.style.setProperty("--gc", `linear-gradient(135deg,${SPIELE[one.spiel].c[0]},${SPIELE[one.spiel].c[1]})`);
    el.innerHTML = `<div class="ic">${one && one.geheim ? "🗝️" : "🏆"}</div><div><small>${one ? (EN() ? "Achievement unlocked" : "Erfolg freigeschaltet") : (EN() ? list.length + " achievements unlocked" : list.length + " Erfolge freigeschaltet")}</small>
      <b>${esc(one ? nameOf(one) : list.slice(0, 3).map(nameOf).join(" · ") + (list.length > 3 ? " …" : ""))}</b>${one ? `<span>${esc(descOf(one))}</span>` : ""}</div><em>+${sum} Glut</em>`;
    /* Ist noch eine Meldung sichtbar, darunter einreihen statt darüber (sonst liegen zwei Toasts übereinander) */
    let top = 18;
    document.querySelectorAll(".gw-er.on").forEach(o => { const r = o.getBoundingClientRect(); if (r.bottom > 0) top = Math.max(top, r.bottom + 8); });
    if (top > innerHeight - 90) top = 18;
    el.style.top = top + "px";
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on")));
    try { if (window.__sfx) window.__sfx("rare"); } catch (x) {}
    setTimeout(() => { el.classList.remove("on"); setTimeout(() => el.remove(), 600); }, one ? 4200 : 5200);
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* Level und Jahresrückblick (level.js liegt neben dieser Datei) wird in jedem Spiel mitgeladen, damit Spielzeit und XP überall zählen */
  try {
    const cs = document.currentScript;
    if (cs && cs.src && !window.GlutwerkLevel && !window.__gwLevelLoading) {
      window.__gwLevelLoading = 1;
      const sc = document.createElement("script"); sc.src = cs.src.replace(/erfolge\.js(\?.*)?$/, "level.js$1"); sc.async = true;
      (document.head || document.documentElement).appendChild(sc);
    }
    /* Shop-Kosmetik (shop.js) für Spiele: Rahmen in Bestenlisten und Mehrspieler */
    if (cs && cs.src && !window.GlutwerkShop && !window.__gwShopLoading) {
      window.__gwShopLoading = 1;
      ["shop.js", "fassung.js"].forEach(f => { const sc = document.createElement("script"); sc.src = cs.src.replace(/erfolge\.js(\?.*)?$/, f + "$1"); sc.async = true; (document.head || document.documentElement).appendChild(sc); });
    }
  } catch (x) {}
  window.ERFOLGE = E;
  window.Erfolge = { liste: E, spiele: SPIELE, hat, pruefen, glutFor, nameOf, descOf, freigeschaltet: () => json("glutwerk-erfolge", {}) || {} };

  /* Regelmäßig prüfen: Spielstände ändern sich, während gespielt wird */
  const start = () => { pruefen(); setInterval(() => { if (!document.hidden) pruefen(); }, 5000); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(start, 800)); else setTimeout(start, 800);
})();
