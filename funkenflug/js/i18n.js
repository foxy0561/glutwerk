// Texte Deutsch / Englisch. Wenig Text, viele Symbole.
const STR = {
  de: {
    sub: 'Ein junger Drache. Vier gestohlene Siegel. Ein Himmel voller Freunde.',
    quit: 'Beenden', music: 'Musik', sound: 'Klänge', play: '▶ Spielen', solo: '▶ Allein spielen', editDragon: '🎨 Mein Drache', together: '👥 Mit Freunden',
    host: '🏠 Raum erstellen', join: '🔑 Beitreten', back: '← Zurück', code: 'Code', joining: 'Verbinde …',
    editor: 'Dein Drache', randomize: '🎲 Zufall', done: '✔ Fertig',
    o_body: 'Körper', o_accent: 'Muster-Farbe', o_wing: 'Flügel-Farbe', o_eye: 'Augen-Farbe', o_breath: 'Atem-Farbe',
    o_pattern: 'Muster', o_horns: 'Hörner', o_wings: 'Flügel', o_tail: 'Schwanz', o_eyes: 'Augen',
    p_none: 'keins', p_stripes: 'Streifen', p_spots: 'Flecken', p_belly: 'Bauch', p_crest: 'Kamm',
    h_none: 'keine', h_straight: 'gerade', h_curved: 'gebogen', h_ram: 'Widder', h_crown: 'Krone',
    w_bat: 'Haut', w_feather: 'Feder', w_round: 'rund', w_blade: 'Klinge',
    t_spike: 'Stachel', t_club: 'Keule', t_fin: 'Flosse', t_whip: 'Peitsche',
    e_round: 'rund', e_slit: 'Schlitz', e_glow: 'leuchtend', e_sleepy: 'verschlafen',
    resume: '▶ Weiter', achievements: '🏆 Erfolge', invite: '👥 Freunde einladen', toHub: '🏝 Zur Hauptwelt', lang: '🌐 English',
    copyLink: '📋 Link kopieren', copied: 'Link kopiert!', roomCode: 'Raumcode', leaveRoom: '🚪 Raum verlassen',
    w_nest: 'Glutnest', cont: '▶ Weiterspielen', newGame: '✨ Neues Spiel', load: '📂 Spielstand laden', slot: 'Platz', empty: '— leer —', del: '🗑', sure: 'Wirklich löschen?', sureNew: 'Wirklich überschreiben?', overwrite: 'Alle Plätze belegt – welchen überschreiben?', toTitle: '🏠 Zum Titel', flyUnlocked: '🪽 Du kannst jetzt fliegen! (F / RB)', tutDone: 'Gut gemacht!', skipTut: 'Übung überspringen',
    w_hub: 'Nebelhorst', w_forest: 'Moosflüsterwald', w_lava: 'Glutinsel', w_ice: 'Frostkluft', w_cloud: 'Wolkenzinn',
    b_hub: 'Aschenkönig Vorrak', b_forest: 'Borkenhüter', b_lava: 'Magmakröte', b_ice: 'Eiszahnwurm', b_cloud: 'Sturmgreif',
    needSigils: '🔒 {n} Siegel nötig', newElement: 'Neuer Atem: {e}', sigil: 'Siegel erhalten!', chest: '+{n} 💎',
    joined: '{n} ist da!', left: '{n} ist weg', full: 'Raum ist voll (4/4)', noRoom: 'Raum nicht gefunden', netErr: 'Verbindung fehlgeschlagen',
    hostLeft: 'Gastgeber hat den Raum verlassen', victory: 'Vorrak ist besiegt! Nebelhorst ist frei!', puzzle: 'Rätsel gelöst!',
    el_fire: 'Feuer', el_earth: 'Erde', el_ice: 'Eis', el_lightning: 'Blitz',
    clickMouse: 'Klick oder Taste fängt die Maus', perfect: 'Perfekt ausgewichen! Dein nächster Krallenhieb trifft doppelt.',
    shop: 'Aufwertungen', up_hearts: 'Mehr Herzen', up_breath: 'Stärkerer Atem', up_claws: 'Stärkere Krallen', ud_hearts: '+1 Herz', ud_breath: '+20 % Schaden', ud_claws: '+15 % Schaden, +1 Luft-Kralle', upFull: 'Voll', canUp: '⬆️ Brasa kann dich stärker machen!',
    enter: 'Betreten', ach_unlocked: '🏆 {n}',
    help: 'WASD laufen · Leertaste springen/gleiten · F fliegen · Linksklick/J Krallen (3× = Schwanzwirbel) · Springen+Angriff = Aufwärtshieb · in der Luft C+Angriff = Stampfer · Rechtsklick/E Atem · Q Element · Umschalt antippen = ausweichen, halten = Hornsturm',
  },
  en: {
    sub: 'A young dragon. Four stolen seals. A sky full of friends.',
    quit: 'Quit', music: 'Music', sound: 'Sounds', play: '▶ Play', solo: '▶ Play solo', editDragon: '🎨 My dragon', together: '👥 With friends',
    host: '🏠 Create room', join: '🔑 Join', back: '← Back', code: 'Code', joining: 'Connecting …',
    editor: 'Your dragon', randomize: '🎲 Random', done: '✔ Done',
    o_body: 'Body', o_accent: 'Pattern colour', o_wing: 'Wing colour', o_eye: 'Eye colour', o_breath: 'Breath colour',
    o_pattern: 'Pattern', o_horns: 'Horns', o_wings: 'Wings', o_tail: 'Tail', o_eyes: 'Eyes',
    p_none: 'none', p_stripes: 'stripes', p_spots: 'spots', p_belly: 'belly', p_crest: 'crest',
    h_none: 'none', h_straight: 'straight', h_curved: 'curved', h_ram: 'ram', h_crown: 'crown',
    w_bat: 'skin', w_feather: 'feather', w_round: 'round', w_blade: 'blade',
    t_spike: 'spike', t_club: 'club', t_fin: 'fin', t_whip: 'whip',
    e_round: 'round', e_slit: 'slit', e_glow: 'glowing', e_sleepy: 'sleepy',
    resume: '▶ Resume', achievements: '🏆 Achievements', invite: '👥 Invite friends', toHub: '🏝 Back to hub', lang: '🌐 Deutsch',
    copyLink: '📋 Copy link', copied: 'Link copied!', roomCode: 'Room code', leaveRoom: '🚪 Leave room',
    w_nest: 'Ember Nest', cont: '▶ Continue', newGame: '✨ New game', load: '📂 Load game', slot: 'Slot', empty: '— empty —', del: '🗑', sure: 'Really delete?', sureNew: 'Really overwrite?', overwrite: 'All slots used – which one to overwrite?', toTitle: '🏠 To title', flyUnlocked: '🪽 You can fly now! (F / RB)', tutDone: 'Well done!', skipTut: 'Skip training',
    w_hub: 'Mistperch', w_forest: 'Whispermoss Wood', w_lava: 'Cinder Isle', w_ice: 'Rime Chasm', w_cloud: 'Cloudspire',
    b_hub: 'Ash King Vorrak', b_forest: 'Barkwarden', b_lava: 'Magma Toad', b_ice: 'Frostfang Wyrm', b_cloud: 'Storm Gryph',
    needSigils: '🔒 needs {n} seals', newElement: 'New breath: {e}', sigil: 'Seal earned!', chest: '+{n} 💎',
    joined: '{n} joined!', left: '{n} left', full: 'Room is full (4/4)', noRoom: 'Room not found', netErr: 'Connection failed',
    hostLeft: 'The host left the room', victory: 'Vorrak is defeated! Mistperch is free!', puzzle: 'Puzzle solved!',
    el_fire: 'Fire', el_earth: 'Earth', el_ice: 'Ice', el_lightning: 'Lightning',
    clickMouse: 'Click or press a key to grab the mouse', perfect: 'Perfect dodge! Your next claw hit deals double damage.',
    shop: 'Upgrades', up_hearts: 'More hearts', up_breath: 'Stronger breath', up_claws: 'Stronger claws', ud_hearts: '+1 heart', ud_breath: '+20% damage', ud_claws: '+15% damage, +1 air claw', upFull: 'Max', canUp: '⬆️ Brasa can make you stronger!',
    enter: 'Enter', ach_unlocked: '🏆 {n}',
    help: 'WASD move · Space jump/glide · F fly · Left click/J claws (3× = tail spin) · jump+attack = uppercut · in air C+attack = ground pound · Right click/E breath · Q element · tap Shift = dodge, hold = horn charge',
  },
};

let lang = localStorage.getItem('funkenflug.lang') || { de: 'de', en: 'en' }[localStorage.getItem('glutwerk-lang')] || ((navigator.language || 'de').startsWith('de') ? 'de' : 'en');

export function t(key, vars) {
  let s = (STR[lang] && STR[lang][key]) ?? STR.de[key] ?? key;
  if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
  return s;
}
export function getLang() { return lang; }
export function setLang(l) { lang = l; localStorage.setItem('funkenflug.lang', l); document.documentElement.lang = l; }
export function toggleLang() { setLang(lang === 'de' ? 'en' : 'de'); }
document.documentElement.lang = lang;
