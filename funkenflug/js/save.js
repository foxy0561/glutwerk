// Spielstände im localStorage: 3 Plätze. Keine echten Namen, keine E-Mail – nur ein Zufalls-Spitzname.
import { cleanUpgrades } from './upgrades.js';
const OLD_KEY = 'funkenflug.save.v1';
const slotKey = (n) => 'funkenflug.slot.' + n;
const META = 'funkenflug.meta';
export const SLOTS = 3;

const A = ['Glut', 'Funken', 'Moos', 'Frost', 'Wolken', 'Stern', 'Donner', 'Asche', 'Nebel', 'Kiesel', 'Flammen', 'Silber'];
const B = ['pfote', 'schwinge', 'zahn', 'schuppe', 'kralle', 'horn', 'flügel', 'schweif', 'auge', 'feder'];
export function randomNick() {
  const r = (a) => a[Math.floor(Math.random() * a.length)];
  return r(A) + r(B) + '-' + (10 + Math.floor(Math.random() * 90));
}

function defaults() {
  return {
    v: 1, nick: randomNick(), dragon: null,
    crystals: 0, spent: 0, up: cleanUpgrades(), collected: {}, chests: {}, runes: {}, sigils: [], elements: ['fire'],
    achievements: {}, stats: { kills: 0, rams: 0, chests: 0, flight: 0, bosses: 0, coop: 0, puzzles: 0 },
    broken: {}, seenIntro: false, tutorialDone: false, canFly: false, started: false, playTime: 0, savedAt: 0,
    world: 'hub', settings: { sens: 1, invertY: false, quality: null, sound: 2, music: 2 },
  };
}
function fix(raw) {
  const d = defaults();
  const s = { ...d, ...raw, stats: { ...d.stats, ...raw.stats }, settings: { ...d.settings, ...raw.settings } };
  s.up = cleanUpgrades(s.up); s.spent = Math.max(0, Number(s.spent) || 0);
  if (s.sigils.length > 0) s.canFly = true;
  // Frühere Einladungslink-Spiele galten als nicht begonnen und fehlten im Menü
  if (!s.started && (s.crystals > 0 || s.sigils.length > 0)) s.started = s.tutorialDone = s.seenIntro = true;
  return s;
}
function readSlot(n) {
  try { const raw = JSON.parse(localStorage.getItem(slotKey(n))); if (raw && raw.v === 1) return fix(raw); } catch (e) { /* kaputt */ }
  return null;
}

// Alten Einzel-Spielstand in Platz 1 übernehmen
try {
  const old = localStorage.getItem(OLD_KEY);
  if (old && !localStorage.getItem(slotKey(1))) { const o = JSON.parse(old); Object.assign(o, { started: true, tutorialDone: true, seenIntro: true }); localStorage.setItem(slotKey(1), JSON.stringify(o)); }
  if (old) localStorage.removeItem(OLD_KEY);
} catch (e) { /* egal */ }

let meta = { slot: 1 };
try { meta = { ...meta, ...JSON.parse(localStorage.getItem(META)) }; } catch (e) { /* neu */ }
export let slot = Math.min(SLOTS, Math.max(1, meta.slot | 0 || 1));

export const save = readSlot(slot) || defaults();

let timer = 0;
export function persist(now = false) {
  clearTimeout(timer);
  const w = () => { try { save.savedAt = Date.now(); localStorage.setItem(slotKey(slot), JSON.stringify(save)); localStorage.setItem(META, JSON.stringify({ slot })); } catch (e) { /* voll */ } };
  if (now) w(); else timer = setTimeout(w, 400);
}

// Übersicht für das Lade-Menü (nur begonnene Spiele)
export function slotInfo(n) { const s = readSlot(n); return s && s.started ? s : null; }

// Platz laden: Inhalt wird in das gemeinsame save-Objekt kopiert
export function useSlot(n) {
  clearTimeout(timer);
  slot = n;
  const s = readSlot(n) || defaults();
  for (const k of Object.keys(save)) delete save[k];
  Object.assign(save, s);
  try { localStorage.setItem(META, JSON.stringify({ slot })); } catch (e) { /* egal */ }
}
// Neues Spiel auf Platz n: Drache, Spitzname und Einstellungen bleiben
export function newGame(n) {
  const keep = { dragon: save.dragon, nick: save.nick, settings: save.settings };
  clearTimeout(timer);
  slot = n;
  const s = { ...defaults(), ...keep, started: true };
  for (const k of Object.keys(save)) delete save[k];
  Object.assign(save, s);
  persist(true);
}
export function deleteSlot(n) { try { localStorage.removeItem(slotKey(n)); } catch (e) { /* egal */ } }
export function freeSlot() { for (let n = 1; n <= SLOTS; n++) if (!slotInfo(n)) return n; return 0; }
