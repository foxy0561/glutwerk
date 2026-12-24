// Winzige Synth-Soundeffekte per WebAudio (keine Dateien).
let ctx = null, master = null;
export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.25; master.connect(ctx.destination);
  } catch (e) { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 1, slide = 0) {
  if (!ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur);
}
function noise(dur, vol = 1, freq = 800) {
  if (!ctx) return;
  const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(master); s.start();
}

const last = {};
export function sfx(name) {
  if (!ctx) return;
  const now = performance.now();
  if (last[name] && now - last[name] < 60) return;
  last[name] = now;
  switch (name) {
    case 'gem': tone(880, 0.12, 'triangle', 0.6); setTimeout(() => tone(1320, 0.15, 'triangle', 0.5), 60); break;
    case 'jump': tone(300, 0.15, 'square', 0.2, 2); break;
    case 'flap': noise(0.12, 0.25, 400); break;
    case 'fire': noise(0.18, 0.25, 1200); break;
    case 'ice': tone(1800, 0.12, 'sine', 0.15, 0.7); break;
    case 'lightning': noise(0.1, 0.5, 4000); tone(90, 0.15, 'sawtooth', 0.2); break;
    case 'earth': tone(110, 0.2, 'square', 0.3, 0.5); break;
    case 'ram': noise(0.25, 0.6, 300); tone(160, 0.2, 'sawtooth', 0.3, 0.5); break;
    case 'hit': tone(220, 0.1, 'square', 0.3, 0.6); break;
    case 'hurt': tone(180, 0.3, 'sawtooth', 0.4, 0.4); break;
    case 'kill': tone(520, 0.1, 'square', 0.3); setTimeout(() => tone(260, 0.2, 'square', 0.3, 0.5), 80); break;
    case 'chest': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.5), i * 90)); break;
    case 'rune': tone(660, 0.4, 'sine', 0.5, 1.5); break;
    case 'portal': tone(200, 0.8, 'sine', 0.5, 4); break;
    case 'boss': [196, 147, 98].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sawtooth', 0.35), i * 200)); break;
    case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.5), i * 130)); break;
    case 'swipe': noise(0.09, 0.35, 2500); tone(500, 0.08, 'triangle', 0.15, 1.6); break;
    case 'spin': noise(0.25, 0.4, 1800); tone(300, 0.25, 'triangle', 0.2, 2); break;
    case 'pound': noise(0.4, 0.9, 250); tone(70, 0.4, 'sine', 0.6, 0.5); break;
    case 'smash': noise(0.15, 0.6, 1400); tone(240, 0.1, 'square', 0.25, 0.5); break;
    case 'clink': tone(1500, 0.12, 'square', 0.2, 0.8); break;
    case 'roar': noise(0.9, 0.7, 500); tone(80, 0.9, 'sawtooth', 0.4, 0.6); break;
    case 'join': tone(660, 0.12, 'sine', 0.4); setTimeout(() => tone(990, 0.2, 'sine', 0.4), 100); break;
  }
}
