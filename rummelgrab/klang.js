// Klänge: echte Aufnahmen aus klang/ (alle CC0, Quellen in klang/QUELLEN.md). Solange eine Datei fehlt, springt ein erzeugter Ton ein.
'use strict';
const SND = (() => {
  let ac, master, noiseBuf, wind, vol = .8;
  const DATEI = { schritt: 5, holz: 5, stapf: 3, stelz: 4, brumm: 3, zirp: 3, fluegel: 3, quak: 2, huepf: 3, ratsche: 3, bumm: 3, stoff: 2, treffer: 2, wesen: 3, schrei: 4 }, EINZEL = ['schreck_hauer', 'schreck_stelz', 'schreck_motte', 'schreck_pfennig', 'klack', 'spind', 'lampe', 'ausloeser', 'klick', 'teil', 'gut', 'rollo', 'torlauf', 'heilung', 'aufziehen', 'wind', 'tropfen', 'wesen_atem', 'packen', 'loslassen', 'stopfen', 'stuhl', 'kamera'], puffer = {}; let zuletzt = {};
  const laden = () => { const l = EINZEL.slice(); for (const k in DATEI) for (let i = 1; i <= DATEI[k]; i++) l.push(k + i); l.forEach(n => fetch('klang/' + n + '.mp3').then(a => a.ok ? a.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(b => { puffer[n] = b; if (n === 'wind') { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = .3; s.connect(g); g.connect(master); s.start(); wind.gain.value = .012; } }).catch(() => { })); };
  // Aufnahme abspielen; bei mehreren Varianten nie zweimal dieselbe. false = (noch) nicht geladen
  const spiel = (n, v = 1, pos, rate = 1, streu = .06, delay = 0) => { if (!ac) return true; if (DATEI[n]) { let i; do i = 1 + (Math.random() * DATEI[n] | 0); while (i === zuletzt[n] && DATEI[n] > 1); zuletzt[n] = i; n += i; } const b = puffer[n]; if (!b) return false; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * streu); g.gain.value = v; s.connect(g); g.connect(out(pos)); s.start(ac.currentTime + delay); return true; };
  const start = () => {
    if (ac) { ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = vol; const cp = ac.createDynamicsCompressor(); master.connect(cp); cp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = 1.2;
    wind = ac.createGain(); wind.gain.value = .05; const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .09; lg.gain.value = 190; l.connect(lg); lg.connect(f.frequency); l.start();
    n.connect(f); f.connect(wind); wind.connect(master); n.start();
    laden(); [41, 41.6, 61.7].forEach(q => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = q; g.gain.value = .05; o.connect(g); g.connect(master); o.start(); });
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
    step: (p, v = .12, holz) => { if (spiel(holz ? 'holz' : 'schritt', v * 4.2, p, 1, .1)) return; noise(.09, v, 190 + Math.random() * 90, 1.4, 'bandpass', p); },
    hauer: p => { if (spiel('stapf', 1, p, 1, .08)) return; tone(62, .3, .75, 'sine', 32, p); noise(.22, .22, 420, .7, 'bandpass', p, 150); },
    orgel: p => { spiel('brumm', .9, p, 1, .08); const i = (Math.random() * 4) | 0; for (let k = 0; k < 3; k++) { tone(motif[i + k], .62, .13, 'sawtooth', motif[i + k] * .985, p, k * .36); tone(motif[i + k] * 2.02, .6, .06, 'square', motif[i + k] * 1.99, p, k * .36); } },
    dampf: p => { noise(1, .4, 2600, .5, 'highpass', p, 900); },
    stelz: p => { if (spiel('stelz', .7, p, 1, .1)) return; tone(1500 + Math.random() * 500, .035, .22, 'square', 700, p); noise(.05, .35, 2800, 5, 'bandpass', p); },
    klack: p => { if (spiel('klack', 1.1, p)) return; for (let i = 0; i < 5; i++) { tone(900, .04, .5, 'square', 380, p, i * .085); } },
    motte: p => { if (spiel('fluegel', .8, p, 1, .15)) return; noise(.075, .3, 240, .9, 'bandpass', p, 120); },
    zirp: p => { if (spiel('zirp', .7, p, 1, .15)) return; for (let i = 0; i < 4; i++) tone(2300 + i * 210, .06, .07, 'sawtooth', 3100, p, i * .055); },
    quak: p => { if (spiel('quak', 1, p, 1, .1)) return; for (let i = 0; i < 6; i++) tone(170 - i * 7, .06, .32, 'sawtooth', 95, p, i * .042); },
    huepf: (p, v = 1) => { if (spiel('huepf', v * .9, p, 1, .08)) return; tone(105, .12, .4 * v, 'sine', 48, p); noise(.07, .16 * v, 300, 1, 'bandpass', p); for (let i = 0; i < 3; i++) { const f = 2100 + Math.random() * 1500; tone(f, .07 + i * .03, .055 * v, 'triangle', f * .97, p, .02 + i * .045); } }, // Pfennig setzt auf, die Münzen klimpern
    ratsche: () => { if (spiel('ratsche', .5)) return; tone(720, .03, .09, 'square', 420); noise(.03, .12, 3000, 3); },
    klick: () => { if (spiel('klick', .5)) return; tone(1100, .03, .1, 'square', 600); },
    metall: p => { if (spiel('spind', .55, p)) return; tone(310, .35, .16, 'triangle', 290, p); tone(823, .25, .08, 'triangle', 800, p); noise(.06, .2, 1900, 1, 'bandpass', p); },
    funke: p => { for (let i = 0; i < 5; i++) noise(.04, .4, 4200, .6, 'highpass', p); tone(120, .2, .3, 'sawtooth', 70, p); },
    gut: () => { if (spiel('gut', .5)) return; tone(523, .16, .14, 'triangle', 523); tone(784, .4, .14, 'triangle', 784, 0, .12); },
    teil: () => { if (spiel('teil', .6)) return; tone(660, .09, .12, 'triangle'); tone(990, .2, .1, 'triangle', 990, 0, .08); },
    strom: () => { tone(220, 1.5, .3, 'sawtooth', 28); noise(.3, .3, 700); },
    stroman: () => { tone(45, 1, .25, 'sawtooth', 110); tone(110, .5, .1, 'square', 112, 0, .7); },
    rollo: p => { if (spiel('rollo', .9, p)) return; for (let i = 0; i < 7; i++) setTimeout(() => { noise(.05, .35, 1500, 1.5, 'bandpass', p); tone(170, .05, .2, 'square', 120, p); }, i * 45); setTimeout(() => { tone(70, .3, .6, 'sine', 38, p); noise(.15, .4, 420, .8, 'bandpass', p); }, 330); },
    tuer: p => { [0, .14, .31, .5].forEach((d, i) => tone(150 + i * 46 + Math.random() * 20, .2, .05, 'sawtooth', 210 + i * 60, p, d)); noise(.75, .1, 900, 6, 'bandpass', p, 1700); setTimeout(() => { tone(82, .22, .4, 'sine', 44, p); noise(.1, .22, 420, .8, 'bandpass', p); }, 760); setTimeout(() => S.klick(), 10); }, // knarrende Holztür
    bumm: p => { if (spiel('bumm', 1.3, p)) return; tone(74, .4, .9, 'sine', 34, p); noise(.3, .5, 620, .7, 'bandpass', p, 200); tone(410, .3, .12, 'triangle', 380, p); },
    herz: v => { tone(58, .13, v, 'sine', 38); tone(52, .15, v * .75, 'sine', 34, 0, .19); },
    tor: p => { if (puffer.torlauf) { for (let i = 0; i < 4; i++) spiel('torlauf', 1, p, 1, .03, i * 2.9); return; } for (let i = 0; i < 24; i++) { setTimeout(() => { noise(.2, .45, 260, 2, 'bandpass', p); tone(95, .15, .3, 'square', 60, p); }, i * 480); tone(i % 2 ? 392 : 466, .4, .17, 'square', i % 2 ? 392 : 466, p, i * .48); } },
    blitz: () => { if (spiel('ausloeser', .8) && (noise(.3, .22, 5200, .5, 'highpass'), 1)) return; noise(.35, .5, 5000, .5, 'highpass'); tone(2400, .4, .12, 'sine', 90); },
    treffer: () => { if (spiel('treffer', .9)) return; noise(.25, .7, 260, .8, 'bandpass', 0, 90); tone(150, .3, .5, 'sawtooth', 45); },
    schreck: (k, soft) => { if (spiel('schreck_' + k, soft ? .3 : 1.15, 0, 1, .03)) return;
      const v = soft ? .16 : .55; noise(1.1, v, 1700, .6, 'bandpass', 0, 500);
      const b = { hauer: 82, stelz: 640, motte: 1250, pfennig: 150 }[k] || 200;
      [1, 1.06, 1.41, 2.02, 2.97].forEach(m => tone(b * m, 1.15, v * .42, 'sawtooth', b * m * (k === 'hauer' ? .5 : 1.7)));
      if (k === 'stelz') S.klack();
    },
    lampe: () => { spiel('lampe', .7) || S.klick(); }, stoff: () => spiel('stoff', .7), auf: () => { spiel('aufziehen', .6) || S.ratsche(); }, heilung: () => { spiel('heilung', .7) || S.gut(); }, tropfen: () => spiel('tropfen', .35),
    spieluhr: (p, i) => { const f = [659, 784, 988, 880, 784, 659, 740, 587][i % 8] * (1 + (Math.random() - .5) * .012); tone(f, .7, .3, 'sine', f, p); tone(f * 3.01, .25, .07, 'sine', f * 3, p); }, // eigene kleine Melodie, leicht verstimmt
    wesen: p => { spiel('wesen', .9, p, 1, .1) || noise(.2, .3, 300, 1, 'bandpass', p); }, atem: p => { spiel('wesen_atem', p ? 1.2 : .8, p, 1, .08); }, schrei: p => { spiel('schrei', 1.3, p, 1, .05) || tone(900, .7, .3, 'sawtooth', 420, p); }, packen: p => { spiel('packen', 1.3, p) || S.treffer(); }, loslassen: p => { spiel('loslassen', 1.2, p) || S.quak(p); }, stuhl: () => { spiel('stuhl', .6); }, kamera: () => { spiel('kamera', .5) || S.klick(); },
    stopfen: p => { const b = puffer.stopfen; if (!ac || !b) { S.treffer(); return () => { }; } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = p ? 1.5 : 1; s.connect(g); g.connect(out(p)); s.start(); return () => { try { g.gain.setTargetAtTime(0, ac.currentTime, .08); s.stop(ac.currentTime + .5); } catch (_) { } }; }, // gibt eine Funktion zum Abbrechen zurück
    dreh: f => tone(f, .28, .1, 'sine', f)
  };
  return { start, S, vol: v => { vol = v; if (master) master.gain.value = v; }, listen(x, z, yaw) {
    if (!ac) return; const L = ac.listener, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (L.positionX) { L.positionX.value = x; L.positionY.value = 1.6; L.positionZ.value = z; L.forwardX.value = fx; L.forwardY.value = 0; L.forwardZ.value = fz; } else { L.setPosition(x, 1.6, z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
  } };
})();
