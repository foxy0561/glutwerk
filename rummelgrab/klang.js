// Alle Klänge werden live erzeugt (WebAudio), es gibt keine Audiodateien.
'use strict';
const SND = (() => {
  let ac, master, noiseBuf, wind, vol = .8;
  const start = () => {
    if (ac) { ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = vol; const cp = ac.createDynamicsCompressor(); master.connect(cp); cp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = 1.2;
    wind = ac.createGain(); wind.gain.value = .05; const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .09; lg.gain.value = 190; l.connect(lg); lg.connect(f.frequency); l.start();
    n.connect(f); f.connect(wind); wind.connect(master); n.start();
    [41, 41.6, 61.7].forEach(q => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = q; g.gain.value = .05; o.connect(g); g.connect(master); o.start(); });
  };
  const out = pos => {
    if (!pos) return master;
    const p = ac.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2.2; p.rolloffFactor = 1.5; p.positionX.value = pos[0]; p.positionY.value = 1.4; p.positionZ.value = pos[1]; p.connect(master); return p;
  };
  const env = (g, v, d, a = .008) => { const t = ac.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); };
  const tone = (f, d, v, type = 'sine', to = f, pos, delay = 0) => {
    if (!ac) return; if (delay) { setTimeout(() => tone(f, d, v, type, to, pos), delay * 1000); return; }
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, ac.currentTime); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), ac.currentTime + d); env(g, v, d); o.connect(g); g.connect(out(pos)); o.start(); o.stop(ac.currentTime + d + .05);
  };
  const noise = (d, v, f, q = 1, type = 'bandpass', pos, to = f) => {
    if (!ac) return; const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf; b.type = type; b.frequency.setValueAtTime(f, ac.currentTime); b.frequency.exponentialRampToValueAtTime(to, ac.currentTime + d); b.Q.value = q; env(g, v, d); n.connect(b); b.connect(g); g.connect(out(pos)); n.start(0, Math.random()); n.stop(ac.currentTime + d + .05);
  };
  const motif = [98, 116.5, 92.5, 73.4, 110, 87.3];
  const S = {
    step: (p, v = .12) => noise(.09, v, 190 + Math.random() * 90, 1.4, 'bandpass', p),
    hauer: p => { tone(62, .3, .75, 'sine', 32, p); noise(.22, .22, 420, .7, 'bandpass', p, 150); },
    orgel: p => { const i = (Math.random() * 4) | 0; for (let k = 0; k < 3; k++) { tone(motif[i + k], .62, .13, 'sawtooth', motif[i + k] * .985, p, k * .36); tone(motif[i + k] * 2.02, .6, .06, 'square', motif[i + k] * 1.99, p, k * .36); } },
    dampf: p => noise(1, .4, 2600, .5, 'highpass', p, 900),
    stelz: p => { tone(1500 + Math.random() * 500, .035, .22, 'square', 700, p); noise(.05, .35, 2800, 5, 'bandpass', p); },
    klack: p => { for (let i = 0; i < 5; i++) { tone(900, .04, .5, 'square', 380, p, i * .085); } },
    motte: p => noise(.075, .3, 240, .9, 'bandpass', p, 120),
    zirp: p => { for (let i = 0; i < 4; i++) tone(2300 + i * 210, .06, .07, 'sawtooth', 3100, p, i * .055); },
    quak: p => { for (let i = 0; i < 6; i++) tone(170 - i * 7, .06, .32, 'sawtooth', 95, p, i * .042); },
    huepf: (p, v = 1) => { tone(105, .12, .4 * v, 'sine', 48, p); noise(.07, .16 * v, 300, 1, 'bandpass', p); for (let i = 0; i < 3; i++) { const f = 2100 + Math.random() * 1500; tone(f, .07 + i * .03, .055 * v, 'triangle', f * .97, p, .02 + i * .045); } }, // Pfennig setzt auf, die Münzen klimpern
    ratsche: () => { tone(720, .03, .09, 'square', 420); noise(.03, .12, 3000, 3); },
    klick: () => { tone(1100, .03, .1, 'square', 600); },
    metall: p => { tone(310, .35, .16, 'triangle', 290, p); tone(823, .25, .08, 'triangle', 800, p); noise(.06, .2, 1900, 1, 'bandpass', p); },
    funke: p => { for (let i = 0; i < 5; i++) noise(.04, .4, 4200, .6, 'highpass', p); tone(120, .2, .3, 'sawtooth', 70, p); },
    gut: () => { tone(523, .16, .14, 'triangle', 523); tone(784, .4, .14, 'triangle', 784, 0, .12); },
    teil: () => { tone(660, .09, .12, 'triangle'); tone(990, .2, .1, 'triangle', 990, 0, .08); },
    strom: () => { tone(220, 1.5, .3, 'sawtooth', 28); noise(.3, .3, 700); },
    stroman: () => { tone(45, 1, .25, 'sawtooth', 110); tone(110, .5, .1, 'square', 112, 0, .7); },
    rollo: p => { for (let i = 0; i < 7; i++) setTimeout(() => { noise(.05, .35, 1500, 1.5, 'bandpass', p); tone(170, .05, .2, 'square', 120, p); }, i * 45); setTimeout(() => { tone(70, .3, .6, 'sine', 38, p); noise(.15, .4, 420, .8, 'bandpass', p); }, 330); },
    bumm: p => { tone(74, .4, .9, 'sine', 34, p); noise(.3, .5, 620, .7, 'bandpass', p, 200); tone(410, .3, .12, 'triangle', 380, p); },
    herz: v => { tone(58, .13, v, 'sine', 38); tone(52, .15, v * .75, 'sine', 34, 0, .19); },
    tor: p => { for (let i = 0; i < 24; i++) { setTimeout(() => { noise(.2, .45, 260, 2, 'bandpass', p); tone(95, .15, .3, 'square', 60, p); }, i * 480); tone(i % 2 ? 392 : 466, .4, .17, 'square', i % 2 ? 392 : 466, p, i * .48); } },
    blitz: () => { noise(.35, .5, 5000, .5, 'highpass'); tone(2400, .4, .12, 'sine', 90); },
    treffer: () => { noise(.25, .7, 260, .8, 'bandpass', 0, 90); tone(150, .3, .5, 'sawtooth', 45); },
    schreck: (k, soft) => {
      const v = soft ? .16 : .55; noise(1.1, v, 1700, .6, 'bandpass', 0, 500);
      const b = { hauer: 82, stelz: 640, motte: 1250, pfennig: 150 }[k] || 200;
      [1, 1.06, 1.41, 2.02, 2.97].forEach(m => tone(b * m, 1.15, v * .42, 'sawtooth', b * m * (k === 'hauer' ? .5 : 1.7)));
      if (k === 'stelz') S.klack();
    },
    dreh: f => tone(f, .28, .1, 'sine', f)
  };
  return { start, S, vol: v => { vol = v; if (master) master.gain.value = v; }, listen(x, z, yaw) {
    if (!ac) return; const L = ac.listener, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (L.positionX) { L.positionX.value = x; L.positionY.value = 1.6; L.positionZ.value = z; L.forwardX.value = fx; L.forwardY.value = 0; L.forwardZ.value = fz; } else { L.setPosition(x, 1.6, z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
  } };
})();
