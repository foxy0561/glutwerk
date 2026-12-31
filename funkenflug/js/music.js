// Ruhige Melodie je Welt und eine schnelle Boss-Fassung, live erzeugt per WebAudio (keine Dateien, alles selbst komponiert).
// Wird jedes Bild aus der Spielschleife aufgerufen und plant immer nur den nächsten Takt.
import { audio } from './audio.js';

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

function note(ctx, out, type, midi, t, dur, vol, attack = 0.02) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.setTargetAtTime(0, t + attack, dur / 4);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + attack);
}
function drum(ctx, out, t) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2);
}

// Einen Takt ab Zeit t planen, gibt seine Länge in Sekunden zurück
export function playBar(ctx, out, id, boss, bar, t) {
  const S = SONGS[id], scale = boss ? MOLL : S.scale, k = bar % 8, verse = Math.floor(bar / 8) % 3;
  const e = 30 / (boss ? 132 : S.bpm), mel = S.mel[k], n = mel.length, c = S.chords[k];
  const pitch = (d) => S.root + scale[d % 7] + 12 * Math.floor(d / 7);
  if (boss) {
    for (let i = 0; i < n; i++) note(ctx, out, 'sawtooth', pitch(i % 4 === 3 ? c + 4 : c) - 24, t + i * e, e * 0.9, 0.13, 0.005);
    for (let i = 0; i < n; i += 2) drum(ctx, out, t + i * e);
    for (const d of [0, 2, 4]) note(ctx, out, 'triangle', pitch(c + d) - 12, t, n * e, 0.05, 0.05);
  } else {
    for (const d of [0, 2, 4]) note(ctx, out, 'triangle', pitch(c + d) - 12, t, n * e * 1.5, 0.06, 0.5);
    note(ctx, out, 'sine', pitch(c) - 24, t, n * e, 0.16, 0.05);
  }
  // Dritte Strophe: Melodie macht Pause, dafür leise Tupfer aus dem Akkord
  if (verse === 2 && !boss) { for (let i = 1; i < n; i += 2) note(ctx, out, S.lead, pitch(c + [0, 2, 4, 7][(i >> 1) % 4]), t + i * e, e * 2.5, 0.07); }
  else for (let i = 0; i < n; i++) if (mel[i] !== '.') note(ctx, out, boss ? 'square' : S.lead, pitch(Number(mel[i])), t + i * e, e * (boss ? 1.5 : 4), boss ? 0.06 : 0.16, boss ? 0.01 : 0.03);
  return n * e;
}

// Ausgang mit weichem Klang und leisem Echo
export function musicOut(ctx, dest) {
  const g = ctx.createGain(), f = ctx.createBiquadFilter(), d = ctx.createDelay(1), fb = ctx.createGain();
  f.type = 'lowpass'; f.frequency.value = 2200; d.delayTime.value = 0.38; fb.gain.value = 0.3;
  g.connect(f); f.connect(dest); f.connect(d); d.connect(fb); fb.connect(d); fb.connect(dest);
  return { g, stop() { f.disconnect(); d.disconnect(); fb.disconnect(); } };
}

let cur = null, bossUntil = 0;
export function updateMusic(id, bossOn) {
  const ctx = audio.ctx; if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (bossOn) bossUntil = now + 3; // kurz weiterspielen, falls man nur ausweicht
  const boss = now < bossUntil && (bossOn || (cur && cur.id === id));
  const on = audio.musicLevel > 0 && SONGS[id];
  if (cur && (!on || cur.id !== id || cur.boss !== boss)) {
    const old = cur; cur = null;
    old.out.g.gain.setTargetAtTime(0, now, 0.25); setTimeout(() => old.out.stop(), 2500);
  }
  if (!on) return;
  if (!cur) cur = { id, boss, bar: 0, next: now + (boss ? 0.1 : 0.7), out: musicOut(ctx, audio.music) };
  if (cur.next < now) cur.next = now + 0.05; // Tab war versteckt
  if (cur.next < now + 0.3) cur.next += playBar(ctx, cur.out.g, id, boss, cur.bar++, cur.next);
}
export const musicState = () => cur && { id: cur.id, boss: cur.boss, bar: cur.bar };
