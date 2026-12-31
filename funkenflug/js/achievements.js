// Erfolge. test(save) -> true, wenn erreicht.
import { UPGRADES } from './upgrades.js';
export const ACH = [
  { id: 'gem1', icon: '💎', de: 'Erster Funke', en: 'First spark', test: (s) => s.crystals >= 1 },
  { id: 'gem100', icon: '💰', de: '100 Kristalle', en: '100 crystals', test: (s) => s.crystals >= 100 },
  { id: 'gem400', icon: '👑', de: 'Kristallhort (400)', en: 'Crystal hoard (400)', test: (s) => s.crystals >= 400 },
  { id: 'chest5', icon: '🧰', de: '5 Truhen geöffnet', en: '5 chests opened', test: (s) => s.stats.chests >= 5 },
  { id: 'puzzle', icon: '🧩', de: 'Runenleser', en: 'Rune reader', test: (s) => s.stats.puzzles >= 1 },
  { id: 'puzzle4', icon: '🔮', de: '4 Rätsel gelöst', en: '4 puzzles solved', test: (s) => s.stats.puzzles >= 4 },
  { id: 'kills25', icon: '⚔️', de: '25 Gegner besiegt', en: '25 foes defeated', test: (s) => s.stats.kills >= 25 },
  { id: 'ram15', icon: '💥', de: 'Dickschädel (15× rammen)', en: 'Hard head (15 rams)', test: (s) => s.stats.rams >= 15 },
  { id: 'fly120', icon: '🪽', de: '2 Minuten in der Luft', en: '2 minutes airborne', test: (s) => s.stats.flight >= 120 },
  { id: 'boss1', icon: '🏆', de: 'Erster Boss', en: 'First boss', test: (s) => s.stats.bosses >= 1 },
  { id: 'elements', icon: '🌈', de: 'Alle vier Atem', en: 'All four breaths', test: (s) => s.elements.length >= 4 },
  { id: 'sigils', icon: '🔱', de: 'Vier Siegel', en: 'Four seals', test: (s) => s.sigils.length >= 4 },
  { id: 'vorrak', icon: '🐉', de: 'Aschenkönig besiegt', en: 'Ash King defeated', test: (s) => !!s.victory },
  { id: 'upAll', icon: '⬆️', de: 'Alles aufgewertet', en: 'Fully upgraded', test: (s) => UPGRADES.every((u) => s.up[u.id] >= u.cost.length) },
  { id: 'coop', icon: '👥', de: 'Mit Freunden geflogen', en: 'Flew with friends', test: (s) => s.stats.coop >= 1 },
  { id: 'coop4', icon: '🎉', de: 'Volle Gruppe (4)', en: 'Full party (4)', test: (s) => s.stats.coop >= 3 },
];

export function checkAchievements(save) {
  const fresh = [];
  for (const a of ACH) if (!save.achievements[a.id] && a.test(save)) { save.achievements[a.id] = Date.now(); fresh.push(a); }
  return fresh;
}
