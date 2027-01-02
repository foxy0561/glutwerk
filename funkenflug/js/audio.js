// Klänge: echte Aufnahmen aus klang/ (alle CC0, Quellen in klang/QUELLEN.md), Liste in klangliste.js.
import { KLANG, SCHLEIFE, INSTRUMENT } from './klangliste.js';

let ctx = null, master = null, amb = null;
export const audio = { ctx: null, music: null, musicLevel: 2, loaded: 0 };
const puffer = {}, URLS = new URL('../klang/', import.meta.url);

export function unlockAudio() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.9;
    const lim = ctx.createDynamicsCompressor(); master.connect(lim); lim.connect(ctx.destination); // gegen Übersteuern
    amb = ctx.createGain(); amb.gain.value = 1; amb.connect(master);
    audio.ctx = ctx; audio.music = ctx.createGain(); audio.music.gain.value = 0; audio.music.connect(lim);
    laden(ctx);
  } catch (e) { ctx = null; }
}

// Erst die Spielklänge, dann Schleifen und Orchester, wenige gleichzeitig
export async function laden(c) {
  const l = [];
  for (const k in KLANG) for (let i = 1; i <= KLANG[k]; i++) l.push(k + i);
  l.push(...Object.keys(SCHLEIFE));
  for (const k in INSTRUMENT) for (const [m] of INSTRUMENT[k]) l.push('m_' + k + m);
  const hol = async () => {
    for (let n; (n = l.shift());) {
      try { const r = await fetch(new URL(n + '.mp3', URLS)); if (r.ok) { const b = await r.arrayBuffer(); puffer[n] = await new Promise((ok, no) => c.decodeAudioData(b, ok, no)); audio.loaded++; } } catch (e) { /* fehlt: dann bleibt es still */ }
    }
  };
  await Promise.all([hol(), hol(), hol(), hol(), hol(), hol(), hol(), hol()]);
}

// Lautstärke 0 bis 2 für Klänge und Musik; im Pausemenü (quiet) wird die Musik leiser
let volKey = '';
export function setVolumes(sound, music, quiet) {
  audio.musicLevel = music;
  const key = sound + '|' + music + '|' + quiet; if (!ctx || key === volKey) return; volKey = key;
  master.gain.setTargetAtTime([0, 0.35, 0.9][sound], ctx.currentTime, 0.05);
  amb.gain.setTargetAtTime(quiet ? 0.3 : 1, ctx.currentTime, 0.2);
  audio.music.gain.setTargetAtTime([0, 0.3, 0.75][music] * (quiet ? 0.4 : 1), ctx.currentTime, 0.2);
}

// Ohr: Kamera. Klänge mit Ort werden mit der Entfernung leiser und kommen von links oder rechts
const ohr = { x: 0, y: 0, z: 0, yaw: 0 };
export function setListener(p, yaw) { ohr.x = p.x; ohr.y = p.y; ohr.z = p.z; ohr.yaw = yaw; }

const zuletzt = {};
// Aufnahme abspielen, bei mehreren Varianten nie zweimal dieselbe
function spiel(name, vol = 1, rate = 1, pos = null, delay = 0, streu = 0.06) {
  const n = KLANG[name]; if (!n || !ctx || ctx.state !== 'running') return;
  let i = 1; if (n > 1) do i = 1 + Math.floor(Math.random() * n); while (i === zuletzt[name]);
  zuletzt[name] = i;
  const b = puffer[name + i]; if (!b) return;
  let ziel = master;
  if (pos) {
    const dx = pos.x - ohr.x, dz = pos.z - ohr.z, d = Math.hypot(dx, pos.y - ohr.y, dz);
    if (d > 75) return;
    vol *= 1 / (1 + Math.pow(Math.max(0, d - 8) / 14, 1.5));
    if (ctx.createStereoPanner && d > 2) { ziel = ctx.createStereoPanner(); ziel.pan.value = Math.max(-0.8, Math.min(0.8, (dz * Math.sin(ohr.yaw) - dx * Math.cos(ohr.yaw)) / d)); ziel.connect(master); }
  }
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * streu); g.gain.value = vol;
  s.connect(g); g.connect(ziel); s.start(ctx.currentTime + delay);
}

// Ein Orchesterton: nächstliegende Aufnahme, auf die Tonhöhe gestimmt
export function ton(c, out, ins, midi, t, dur, vol, leise = 0.35) {
  const L = INSTRUMENT[ins]; let best = L[0];
  for (const e of L) if (Math.abs(e[1] - midi) < Math.abs(best[1] - midi)) best = e;
  const b = puffer['m_' + ins + best[0]]; if (!b) return;
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = b; s.playbackRate.value = Math.pow(2, (midi - best[1]) / 12);
  g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + dur, leise / 3);
  s.connect(g); g.connect(out); s.start(t); s.stop(t + dur + leise * 2);
}
export function schlag(c, out, name, t, vol, rate = 1) {
  const b = puffer[name + '1']; if (!b) return;
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(out); s.start(t);
}
const melodie = (ins, noten, schritt, vol, dur = 0.5) => { const t = ctx.currentTime; noten.forEach((m, i) => ton(ctx, master, ins, m, t + i * schritt, dur, vol)); };

// Schleifen: laufen stumm mit und werden nur ein- und ausgeblendet
const schleifen = {};
function schleife(key, name, rate = 1) {
  if (schleifen[key]) return schleifen[key];
  const b = puffer[name]; if (!b) return null;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.1; s.loopEnd = 0.1 + (SCHLEIFE[name] || REGEN); s.playbackRate.value = rate; g.gain.value = 0;
  s.connect(g); g.connect(key[1] === '_' ? amb : master); s.start(0, 0.1); return (schleifen[key] = { s, g });
}
// Atem klingt weiter, solange er jedes Bild angestoßen wird
function atem(key, name, vol, rate) {
  const l = schleife(key, name, rate); if (!l) return; const t = ctx.currentTime;
  l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(vol, t, 0.05); l.g.gain.setTargetAtTime(0, t + 0.16, 0.08);
}
// Umgebung je Welt: [Schleife, Lautstärke, Tempo]
const UMGEBUNG = { nest: [['l_wind', 0.1, 0.9]], hub: [['l_wind', 0.16, 0.9]], forest: [['l_wind', 0.13, 0.75]], lava: [['l_lava', 0.55, 0.8], ['l_feuer', 0.14, 0.7]], ice: [['l_wind', 0.5, 1.15]], cloud: [['l_wind', 0.34, 1]] };
let umg = null;
export function updateAmbience(id) {
  if (!ctx || ctx.state !== 'running' || umg === id) return;
  const liste = UMGEBUNG[id] || [];
  if (liste.some(([n]) => !puffer[n])) return; // lädt noch
  const t = ctx.currentTime; umg = id;
  for (const k in schleifen) if (k.startsWith('a_')) { const l = schleifen[k]; l.g.gain.setTargetAtTime(0, t, 0.6); l.s.stop(t + 4); delete schleifen[k]; }
  for (const [n, v, r] of liste) { const l = schleife('a_' + n, n, r); if (l) l.g.gain.setTargetAtTime(v, t, 1.2); }
}

// Regen: gerechnetes Rauschen mit einzelnen Tropfen statt einer Aufnahme
const REGEN = 5;
function regenBauen() {
  const rate = ctx.sampleRate, n = Math.ceil(rate * (REGEN + 0.2)), b = ctx.createBuffer(1, n, rate), d = b.getChannelData(0);
  let tief = 0, grund = 0, tropfen = 0;
  for (let i = 0; i < n; i++) {
    const r = Math.random() * 2 - 1;
    tief += (r - tief) * 0.35; grund += (tief - grund) * 0.04; // zwischen Rumpeln und Zischen
    if (Math.random() < 160 / rate) tropfen = 0.3 + Math.random() * 0.5;
    d[i] = (tief - grund) * 0.5 + tropfen * r * 0.5; tropfen *= 0.992;
  }
  return b;
}
// Wetterklang: loop = [Schleife, Lautstärke, Tempo] oder null, s = Stärke 0 bis 1
let wetter = '';
export function updateWeatherSound(loop, s) {
  if (!ctx || ctx.state !== 'running') return;
  const key = loop ? 'w_' + loop[0] + loop[2] : '', vol = loop ? Math.round(s * 20) / 20 * loop[1] : 0;
  if (wetter === key + vol) return;
  if (vol && loop[0] === 'regen' && !puffer.regen) puffer.regen = regenBauen();
  if (vol && !schleife(key, loop[0], loop[2])) return; // lädt noch
  wetter = key + vol;
  for (const k in schleifen) if (k.startsWith('w_')) schleifen[k].g.gain.setTargetAtTime(k === key ? vol : 0, ctx.currentTime, 0.5);
}

const BODEN = { lava: 'fels', ice: 'schnee', cloud: 'wolke' };
const PENTA = [0, 2, 4, 7, 9];
// Bosse brüllen verschieden tief
const BOSS_TON = { barkwarden: 0.8, magmatoad: 0.95, frostwyrm: 1.15, stormgryph: 1.45, vorrak: 0.7 };
const last = {}; let gemN = 0, gemAt = 0, feuerAt = 0;
// v: Zusatzwert je Klang (Kombo bei hit, Stärke bei land, Welt bei step, Art bei Gegnern), pos: Ort in der Welt
export function sfx(name, v = 0, pos = null) {
  if (!ctx) return;
  const now = performance.now(), key = pos && name !== 'land' ? name + v : name;
  if (last[key] && now - last[key] < (name === 'step' ? 90 : 55)) return;
  last[key] = now;
  switch (name) {
    case 'gem': { // Kristallspur: jeder weitere klingt einen Ton höher
      gemN = now - gemAt < 1500 ? Math.min(10, gemN + 1) : 0; gemAt = now;
      ton(ctx, master, 'glock', 79 + PENTA[gemN % 5] + 12 * Math.floor(gemN / 5), ctx.currentTime, 0.5, 0.45, 0.6); spiel('glas', 0.1, 1.5); break;
    }
    case 'step': spiel(BODEN[v] || 'gras', 0.3, 1, null, 0, 0.1); break;
    case 'land': spiel('landen', 0.75 * v); spiel(BODEN[pos] || 'gras', 0.3 * v); break;
    case 'elem': melodie('harfe', [69, 76], 0.07, 0.5, 0.4); break;
    case 'jump': spiel('flatter', 0.5, 1.15); break;
    case 'flap': spiel('flatter', 0.9, 0.8); spiel('ausweichen', 0.3, 0.7); break;
    case 'dodge': spiel('ausweichen', 0.7, 1.1); spiel('flatter', 0.5, 1.3); break;
    case 'perfect': spiel('abwehr', 0.45, 1.5); melodie('harfe', [74, 81, 86], 0.05, 0.5, 0.5); break;
    case 'fire': if (now - feuerAt > 350) spiel('feuer', 0.6); feuerAt = now; atem('feuer', 'l_feuer', 0.75, 1.15); break;
    case 'ice': if (now - feuerAt > 350) spiel('splitter', 0.3, 1.3); feuerAt = now; atem('eis', 'l_hauch', 0.4, 1.1); break;
    case 'lightning': spiel('blitz', 0.9); break;
    case 'earth': spiel('steinwurf', 0.6, 0.8); spiel('erde', 0.5, 0.8); break;
    case 'empty': spiel('flatter', 0.5, 0.6); break;
    case 'ram': spiel('drache_los', 0.7, 1.15); spiel('wirbel', 0.5, 0.75); break;
    case 'hit': { const k = 1 + Math.min(10, v) * 0.02; spiel(v && v % 3 === 0 ? 'wucht' : 'treffer', 0.85, k); spiel('kratz', 0.3, 1.2); break; }
    case 'heavy': spiel('wucht', 1); break;
    case 'hurt': spiel('drache_au', 0.9, 1.2); spiel('wucht', 0.6, 0.8); break;
    case 'heart': melodie('harfe', [72, 76, 79], 0.06, 0.45, 0.5); break;
    case 'chest': spiel('truhe', 0.6); spiel('muenzen', 0.55, 1, null, 0.25); setTimeout(() => melodie('harfe', [62, 66, 69, 74, 78], 0.07, 0.5, 0.8), 350); break;
    case 'rune': spiel('glocke', 0.5, 0.9); melodie('harfe', [69, 76, 81], 0.1, 0.45, 0.9); break;
    case 'portal': spiel('anschwellen', 0.7); spiel('glockenbaum', 0.6, 1, null, 0.3, 0); break;
    case 'boss': spiel('wirbelpauke', 0.9, 1, null, 0, 0); spiel('gong', 0.7, 1, null, 1.1, 0); break;
    case 'win': { const t = ctx.currentTime; [[55, 0], [60, 0.18], [62, 0.36], [67, 0.54]].forEach(([m, d], i) => ton(ctx, master, 'horn', m, t + d, i === 3 ? 1.5 : 0.16, 0.6)); for (const m of [55, 62, 67, 71]) ton(ctx, master, 'geige', m, t + 0.5, 1.6, 0.35); melodie('harfe', [67, 71, 74, 79, 83], 0.09, 0.4, 0.8); ton(ctx, master, 'pauke', 43, t + 0.54, 1.5, 0.7); schlag(ctx, master, 'becken', t + 0.54, 0.35); break; }
    case 'swipe': spiel('wusch', 0.6, 1.05); break;
    case 'spin': spiel('wirbel', 0.8); break;
    case 'pound': spiel('beben', 1, 0.95); spiel('fels_hit', 0.5); break;
    case 'smash': spiel('bruch', 0.8); break;
    case 'clink': spiel('panzer', 0.6); break;
    case 'block': spiel('abwehr', 0.8, 0.95, pos); break;
    case 'roar': spiel('boss_wut', 1.2, BOSS_TON[v] || 0.9, null, 0, 0.02); spiel('beben', 0.6, 0.7); break;
    case 'thunder': spiel('donner', 0.4, 0.6, null, 0.5 + Math.random() * 1.2); break; // fernes Gewitter
    case 'join': melodie('harfe', [67, 74], 0.1, 0.5, 0.5); break;
    // Gegner
    case 'foeCall': if (BOSS_TON[v]) spiel('boss_ruf', 1.1, BOSS_TON[v], pos); else spiel(v + '_ruf', 0.85, 1, pos); break;
    case 'foeHurt': if (v === 'puppe') spiel('bruch', 0.35, 1.3, pos); else spiel(v + '_au', 0.55, 1, pos); break;
    case 'foeDie': if (BOSS_TON[v]) { spiel('boss_wut', 1.3, BOSS_TON[v] * 0.8, pos); spiel('beben', 1, 0.7, null, 1.3); } else if (v === 'puppe') spiel('bruch', 0.9, 0.9, pos); else spiel(v + '_tot', 0.95, 1, pos); break;
    case 'alarm': spiel(v + '_ruf', 1.1, 1.12, pos); break;
    case 'foeDodge': spiel('wusch', 0.45, 0.85, pos); break;
    case 'shot': spiel('spucke', 0.6, 1, pos); break;
    // Einschläge, v = Art des Angriffs (hazards.js)
    case 'impact':
      if (v === 'bomb') spiel('knall', 0.75, 1, pos); else if (v === 'meteor') { spiel('knall', 0.8, 0.7, pos); spiel('fels_hit', 0.5, 0.8, pos); }
      else if (v === 'icicle' || v === 'frost') { spiel('splitter', 0.8, 0.85, pos); spiel('landen', 0.5, 0.8, pos); }
      else if (v === 'bolt') { spiel('donner', 0.9, 1.3, pos); spiel('blitz', 0.9, 0.9, pos); } else if (v === 'root') { spiel('bruch', 0.8, 0.8, pos); spiel('erde', 0.5, 0.8, pos); }
      else if (v === 'fire') spiel('feuer', 1.1, 0.9, pos); else { spiel('beben', 0.9, 1, pos); spiel('fels_hit', 0.4, 1, pos); }
      break;
  }
}
