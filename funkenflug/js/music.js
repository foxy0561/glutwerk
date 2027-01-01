// Ruhige Melodie je Welt und eine schnelle Boss-Fassung, selbst komponiert, gespielt mit echten Orchester-Aufnahmen (VSCO 2 CE, CC0).
// Wird jedes Bild aus der Spielschleife aufgerufen und plant immer nur den nächsten Takt.
import { audio, ton, schlag } from './audio.js';

const DUR = [0, 2, 4, 5, 7, 9, 11], MOLL = [0, 2, 3, 5, 7, 8, 10];
// root: Grundton (MIDI), chords: Stufe je Takt, mel: Achtel je Takt als Tonstufen ('.' = Pause)
export const SONGS = {
  nest: { root: 65, scale: DUR, bpm: 70, lead: 'triangle', chords: [0, 5, 3, 4, 0, 5, 4, 0],
    mel: ['2...4.2.', '0...2...', '5.3.5...', '4.......', '2...4.7.', '7...5...', '6.4.1...', '0.......'] },
  hub: { root: 62, scale: [0, 2, 4, 6, 7, 9, 11], bpm: 76, lead: 'triangle', chords: [0, 1, 5, 4, 0, 1, 4, 0],
    mel: ['4...2.4.', '5...3...', '7.5.4.5.', '4.......', '4...7.6.', '5...8...', '6.5.4.1.', '2.......'] },
  forest: { root: 64, scale: [0, 2, 3, 5, 7, 9, 10], bpm: 66, lead: 'sine', chords: [0, 3, 0, 6, 0, 3, 4, 0],
    mel: ['0..2.4..', '5...3...', '4.2.0...', '1.......', '4..5.7..', '7.5.3...', '4.1.....', '0.......'] },
  lava: { root: 60, scale: [0, 1, 3, 5, 7, 8, 10], bpm: 60, lead: 'triangle', chords: [0, 1, 0, 6, 0, 1, 6, 0],
    mel: ['0..1.0..', '3...1...', '4...2...', '3.1.....', '4..5.4..', '5...3...', '1...3...', '0.......'] },
  ice: { root: 69, scale: MOLL, bpm: 58, lead: 'sine', chords: [0, 5, 2, 6, 0, 5, 3, 0],
    mel: ['4.7.9...', '7...5...', '6.4.2...', '8.......', '9.7.4...', '5.7.9...', '7.5.3...', '4.......'] },
  cloud: { root: 67, scale: DUR, bpm: 92, lead: 'triangle', chords: [0, 3, 0, 4, 5, 3, 4, 0],
    mel: ['2.4.7.', '7.5.3.', '4...2.', '4.....', '9.7.5.', '7.5.3.', '6.4.1.', '0.....'] },
};

// Besetzung je Welt: lead = Melodie (Oktave lo), pad = Akkorde, zupf = Harfentupfer
const BAND = {
  nest: { lead: 'harfe', lo: 0, pad: 0.15, zupf: 0 }, hub: { lead: 'floete', lo: 0, pad: 0.2, zupf: 0.24 }, forest: { lead: 'floete', lo: 0, pad: 0.13, zupf: 0.3 },
  lava: { lead: 'horn', lo: -12, pad: 0.12, zupf: 0, pauke: 0.35 }, ice: { lead: 'glock', lo: 12, pad: 0.22, zupf: 0.14 }, cloud: { lead: 'harfe', lo: 0, pad: 0.2, zupf: 0, zwei: 'floete' },
};
const LAUT = { harfe: 0.55, floete: 0.34, horn: 0.34, glock: 0.3 };

// Einen Takt ab Zeit t planen, gibt seine Länge in Sekunden zurück. boss: 0 oder Phase 1 bis 3, kampf: Gegner greifen an
export function playBar(ctx, out, id, boss, bar, t, kampf = false) {
  const S = SONGS[id], B = BAND[id], scale = boss ? MOLL : S.scale, k = bar % 8, verse = Math.floor(bar / 8) % 3;
  const e = 30 / (boss ? 126 + boss * 6 : S.bpm), mel = S.mel[k], n = mel.length, c = S.chords[k];
  const pitch = (d) => S.root + scale[d % 7] + 12 * Math.floor(d / 7);
  const T = (ins, m, i, dur, vol, aus) => ton(ctx, out, ins, m, t + i * e, dur * e, vol, aus);
  const tief = (m, von) => { while (m >= von + 12) m -= 12; while (m < von) m += 12; return m; };
  if (boss) {
    for (let i = 0; i < n; i++) { T('spicc', tief(pitch(i % 4 === 3 ? c + 4 : c), 36), i, 0.9, i % 2 ? 0.4 : 0.6, 0.15); if (boss > 1) T('spicc', tief(pitch(c + [0, 2, 4, 2][i % 4]), 48), i + 0.5, 0.45, 0.3, 0.12); }
    for (let i = 0; i < n; i += 4) { T('pauke', tief(pitch(c), 33), i, 2, 0.75, 0.5); schlag(ctx, out, 'trommel', t + (i + 2) * e, 0.5); if (boss > 1) schlag(ctx, out, 'trommel', t + (i + 3) * e, 0.35); }
    for (const d of [0, 2, 4]) T('geige', tief(pitch(c + d), 60), 0, n - 0.5, boss > 2 ? 0.24 : 0.16, 0.3);
    if (k === 0) schlag(ctx, out, 'becken', t, 0.3);
    if (verse !== 2) for (let i = 0; i < n; i++) if (mel[i] !== '.') T('horn', tief(pitch(Number(mel[i])), 52), i, 1.8, 0.42, 0.25);
  } else {
    for (const d of [0, 2, 4]) T('geige', tief(pitch(c + d), 58), 0, n, B.pad, 1.2);
    T('cello', tief(pitch(c), 40), 0, n, 0.28, 1);
    if (B.pauke && k % 2 === 0) T('pauke', tief(pitch(c), 33), 0, 4, B.pauke, 1);
    if (B.zupf && verse !== 0) for (let i = 0; i < n; i += 2) T('harfe', tief(pitch(c + [0, 2, 4, 2][(i >> 1) % 4]), 52), i + 1, 3, B.zupf, 0.8);
    if (kampf) { for (let i = 0; i < n * 2; i++) T('spicc', tief(pitch(c + (i % 4 === 3 ? 4 : 0)), 38), i / 2, 0.4, i % 4 ? 0.28 : 0.42, 0.12); for (let i = 0; i < n; i += 4) { T('pauke', tief(pitch(c), 33), i, 2, 0.5, 0.5); schlag(ctx, out, 'trommel', t + (i + 2) * e, 0.35); } }
    // Dritte Strophe: Melodie macht Pause, dafür leise Tupfer aus dem Akkord
    if (verse === 2) { for (let i = 1; i < n; i += 2) T('harfe', pitch(c + [0, 2, 4, 7][(i >> 1) % 4]), i, 2.5, 0.3, 0.8); }
    else for (let i = 0; i < n; i++) if (mel[i] !== '.') { let l = 1; while (i + l < n && mel[i + l] === '.') l++; const ins = verse === 1 && B.zwei ? B.zwei : B.lead; T(ins, pitch(Number(mel[i])) + B.lo, i, Math.max(1.5, l), LAUT[ins], 0.5); }
  }
  return n * e;
}

// Ausgang mit weichem Klang und leisem Echo
export function musicOut(ctx, dest) {
  const g = ctx.createGain(), f = ctx.createBiquadFilter(), d = ctx.createDelay(1), fb = ctx.createGain();
  f.type = 'lowpass'; f.frequency.value = 7000; d.delayTime.value = 0.31; fb.gain.value = 0.22;
  g.connect(f); f.connect(dest); f.connect(d); d.connect(fb); fb.connect(d); fb.connect(dest);
  return { g, stop() { f.disconnect(); d.disconnect(); fb.disconnect(); } };
}

let cur = null, bossUntil = 0, kampfBis = 0;
// boss: 0 oder Phase 1 bis 3, kampf: Gegner sind am Drachen
export function updateMusic(id, bossOn, kampf) {
  const ctx = audio.ctx; if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (bossOn) bossUntil = now + 3; // kurz weiterspielen, falls man nur ausweicht
  if (kampf) kampfBis = now + 2.5;
  const boss = now < bossUntil && !!(bossOn || (cur && cur.id === id));
  const on = audio.musicLevel > 0 && SONGS[id];
  if (cur && (!on || cur.id !== id || cur.boss !== boss)) {
    const old = cur; cur = null;
    old.out.g.gain.setTargetAtTime(0, now, 0.25); setTimeout(() => old.out.stop(), 2500);
  }
  if (!on) return;
  if (!cur) cur = { id, boss, bar: 0, next: now + (boss ? 0.1 : 0.7), out: musicOut(ctx, audio.music), ph: 1 };
  if (bossOn) cur.ph = bossOn;
  if (cur.next < now) cur.next = now + 0.05; // Tab war versteckt
  if (cur.next < now + 0.3) cur.next += playBar(ctx, cur.out.g, id, boss ? cur.ph : 0, cur.bar++, cur.next, now < kampfBis);
}
export const musicState = () => cur && { id: cur.id, boss: cur.boss, bar: cur.bar };
