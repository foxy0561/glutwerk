// Aufgaben zum Selbermachen: drehen, ziehen, pumpen, stecken. Läuft auf einer 360x400-Fläche, während die Welt weiterläuft.
'use strict';
const STATION = {
  A: { name: 'Kessel entlüften', part: 'Ventilrad', hint: 'Dreh das Rad im Kreis. Langsam ist leise.' },
  B: { name: 'Lagerlampen schalten', part: 'Sicherung', hint: 'Zieh die Hebel in der Reihenfolge der Lampen nach oben.' },
  C: { name: 'Kasse füllen', part: 'Münzrolle', hint: 'Steck die Münzen in den Schlitz. Fallenlassen scheppert.' },
  D: { name: 'Karussell schmieren', part: 'Ölkanne', hint: 'Pump den Griff ganz hoch und ganz runter. Hastig quietscht es.' },
  E: { name: 'Kabel verbinden', part: 'Kabelrolle', hint: 'Zieh jedes Kabel zur gleichen Farbe.' },
  F: { name: 'Orgelpfeifen stimmen', part: 'Orgelpfeife', hint: 'Schieb jeden Regler, bis beide Wellen gleich sind.' },
  H: { name: 'Teller schrubben', part: 'Spülbürste', hint: 'Reib den Schmutz weg. Zu wild klappert es.' },
  I: { name: 'Tresor öffnen', part: 'Tresorzettel', hint: 'Dreh das Rad auf die Zahl und halt es dort kurz still.' },
  J: { name: 'Rohre verbinden', part: 'Rohrzange', hint: 'Tipp auf Rohre, um sie zu drehen, bis das Wasser durchläuft.' },
  M: { name: 'Punsch zapfen', part: 'Punschkelle', hint: 'Gedrückt halten zum Zapfen. Lass am Strich los.' },
  N: { name: 'Generator anwerfen', hint: 'Zieh den Griff mit Schwung ganz nach unten. Mehrmals!' },
  O: { name: 'Hauptsicherung hochschalten', hint: 'Erst die Hebel in Lampen-Reihenfolge, dann den großen Schalter hoch.' },
  G: { name: 'Tor öffnen', hint: 'Zieh den Hebel ganz nach unten. Das wird laut!' }
};
const MINI = (() => {
  let cur = null, ctx = null, cv = null, api = {};
  const col = { bg: '#1d2f2f', line: '#c9a45a', ink: '#f3e4c2', red: '#b8402f', dark: '#0f1a1b', steel: '#8b9698', on: '#9fe0a0' };
  const txt = (s, x, y, z = 17, c = col.ink, a = 'center') => { ctx.fillStyle = c; ctx.font = `600 ${z}px "Barlow Condensed",sans-serif`; ctx.textAlign = a; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); };
  const disc = (x, y, r, c, s) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); if (c) { ctx.fillStyle = c; ctx.fill(); } if (s) { ctx.strokeStyle = s; ctx.lineWidth = 3; ctx.stroke(); } };
  const rr = (x, y, w, h, r, c, s) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (c) { ctx.fillStyle = c; ctx.fill(); } if (s) { ctx.strokeStyle = s; ctx.lineWidth = 2; ctx.stroke(); } };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const G = {
    A(easy) {
      const need = (easy ? 2 : 3.2) * Math.PI * 2; let ang = 0, tot = 0, last = null, speed = 0, hiss = 0;
      return {
        down(x, y) { last = Math.atan2(y - 215, x - 180); }, up() { last = null; },
        move(x, y) { if (last === null) return; const a = Math.atan2(y - 215, x - 180); let d = a - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last = a; if (Math.abs(d) > 1) return; const o = Math.floor(tot / .4); ang += d; tot = Math.max(0, tot + d); speed += Math.abs(d); if (Math.floor(tot / .4) !== o) SND.S.ratsche(); if (tot >= need) api.done(); },
        tick(dt) { hiss -= dt; if (speed / dt > 11 && hiss <= 0) { hiss = 1; SND.S.dampf(); api.noise(12); } speed = 0; },
        draw() {
          const q = Math.min(1, tot / need); ctx.lineWidth = 16; ctx.strokeStyle = col.dark; ctx.beginPath(); ctx.arc(180, 215, 146, -Math.PI / 2, Math.PI * 1.5); ctx.stroke(); ctx.strokeStyle = col.on; ctx.beginPath(); ctx.arc(180, 215, 146, -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2); ctx.stroke();
          ctx.save(); ctx.translate(180, 215); ctx.rotate(ang); disc(0, 0, 112, null, col.red); ctx.lineWidth = 24; ctx.strokeStyle = col.red; ctx.beginPath(); ctx.arc(0, 0, 104, 0, 7); ctx.stroke(); for (let i = 0; i < 5; i++) { ctx.rotate(Math.PI * .4); ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -100); ctx.stroke(); disc(0, -104, 9, col.ink); } disc(0, 0, 26, col.line, col.dark); ctx.restore();
          txt('↻', 180, 215, 28, col.dark); if (hiss > 0) txt('ZISCH! Langsamer!', 180, 40, 22, '#ff9b7d');
        }
      };
    },
    B(easy) {
      const n = easy ? 3 : 4, ord = shuffle([...Array(n).keys()]), v = Array(n).fill(0); let step = 0, g = -1, t = 0, bad = 0; const X = i => 180 + (i - (n - 1) / 2) * 78;
      return {
        down(x, y) { for (let i = 0; i < n; i++) if (Math.abs(x - X(i)) < 36 && y > 90 && y < 370 && v[i] < 1) g = i; }, up() { if (g >= 0 && v[g] < 1) v[g] = 0; g = -1; },
        move(x, y) { if (g < 0) return; v[g] = Math.max(0, Math.min(1, (320 - y) / 170)); if (v[g] > .97) { const i = g; g = -1; v[i] = 1; if (ord[step] === i) { step++; SND.S.metall(); if (step === n) api.done(); } else { SND.S.funke(); api.noise(11); step = 0; v.fill(0); bad = 1; } } },
        tick(dt) { t += dt; bad -= dt; },
        draw() { for (let i = 0; i < n; i++) { const x = X(i); disc(x, 72, 15, v[i] === 1 ? col.on : ord[step] === i && t % .8 < .5 ? '#ffd257' : '#33413f', col.line); rr(x - 9, 130, 18, 210, 9, col.dark); const y = 320 - v[i] * 170; rr(x - 28, y - 19, 56, 38, 8, v[i] === 1 ? col.on : col.red, col.dark); ctx.fillStyle = col.dark; for (let k = -1; k < 2; k++) ctx.fillRect(x - 16, y + k * 9 - 1, 32, 3); } if (bad > 0) txt('Kurzschluss! Von vorn.', 180, 28, 21, '#ff9b7d'); }
      };
    },
    C(easy) {
      const n = easy ? 3 : 5, cs = [...Array(n)].map((_, i) => ({ x: 60 + i * (240 / Math.max(1, n - 1)), y: 335, vy: 0, r: Math.random() * 6 })); let g = null, inn = 0;
      return {
        down(x, y) { g = cs.find(c => !c.in && Math.hypot(c.x - x, c.y - y) < 40) || null; }, move(x, y) { if (g) { g.x = x; g.y = y; g.vy = 0; } },
        up() { if (g && Math.abs(g.x - 180) < 34 && Math.abs(g.y - 118) < 48) { g.in = 1; inn++; SND.S.metall(); if (inn === n) api.done(); } g = null; },
        tick(dt) { for (const c of cs) if (c !== g && !c.in && c.y < 335) { c.vy += 1400 * dt; c.y += c.vy * dt; if (c.y >= 335) { c.y = 335; if (c.vy > 350) { SND.S.metall(); api.noise(9); } c.vy = 0; } } },
        draw() { rr(95, 30, 170, 180, 16, col.red, col.line); txt(`${inn} / ${n}`, 180, 62, 26); rr(172, 82, 16, 74, 6, col.dark, col.line); txt('EINWURF', 180, 180, 17); ctx.fillStyle = col.dark; ctx.fillRect(20, 362, 320, 8); cs.forEach(c => { if (c.in) return; disc(c.x, c.y, 27, '#d9a93f', '#7d5b18'); disc(c.x, c.y, 19, null, '#7d5b18'); txt('R', c.x, c.y + 1, 22, '#7d5b18'); }); }
      };
    },
    D(easy) {
      const need = easy ? 5 : 8; let v = 0, n = 0, g = false, dir = 1, last = 0, t = 0, warn = 0;
      return {
        down(x, y) { g = true; this.move(x, y); }, up() { g = false; },
        move(x, y) { if (!g) return; v = Math.max(0, Math.min(1, (y - 110) / 190)); if ((dir > 0 && v > .93) || (dir < 0 && v < .07)) { dir = -dir; if (dir > 0) { n++; SND.S.ratsche(); if (t - last < .42) { warn = 1; SND.S.quak(); api.noise(11); } last = t; if (n >= need) api.done(); } else SND.S.step(); } },
        tick(dt) { t += dt; warn -= dt; },
        draw() { const y = 110 + v * 190; rr(140, 250, 80, 120, 10, col.red, col.line); ctx.fillStyle = col.steel; ctx.fillRect(174, y, 12, 262 - y + 10 > 0 ? 262 - y + 10 : 0); rr(95, y - 17, 170, 34, 17, col.line, col.dark); rr(300, 90, 30, 280, 10, col.dark, col.line); const h = 272 * n / need; rr(304, 366 - h, 22, h, 6, '#e0a63a'); txt(dir > 0 ? '▼' : '▲', 50, 210, 40, col.line); if (warn > 0) txt('Quiiietsch! Ruhiger!', 180, 40, 22, '#ff9b7d'); }
      };
    },
    E(easy) {
      const cl = ['#d9503c', '#e3b341', '#58b4a6', '#c58bd0'].slice(0, easy ? 3 : 4), n = cl.length, r = shuffle([...Array(n).keys()]), ok = Array(n).fill(false); let g = -1, m = [0, 0], bad = 0; const Y = i => 95 + i * 80;
      const wire = (x1, y1, x2, y2, c) => { ctx.strokeStyle = '#0008'; ctx.lineWidth = 17; ctx.lineCap = 'round'; for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.bezierCurveTo(x1 + 110, y1 + 30, x2 - 90, y2 + 30, x2, y2); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 11; } };
      return {
        down(x, y) { for (let i = 0; i < n; i++) if (!ok[i] && x < 110 && Math.abs(y - Y(i)) < 36) { g = i; m = [x, y]; } }, move(x, y) { m = [x, y]; },
        up() { if (g < 0) return; for (let j = 0; j < n; j++) if (m[0] > 250 && Math.abs(m[1] - Y(j)) < 38) { if (r[j] === g) { ok[g] = true; SND.S.metall(); if (ok.every(Boolean)) api.done(); } else { SND.S.funke(); api.noise(11); bad = 1; } } g = -1; },
        tick(dt) { bad -= dt; },
        draw() { for (let i = 0; i < n; i++) { rr(10, Y(i) - 22, 52, 44, 8, cl[i], col.dark); rr(298, Y(i) - 22, 52, 44, 8, cl[r[i]], col.dark); } for (let i = 0; i < n; i++) if (ok[i]) wire(58, Y(i), 302, Y(r.indexOf(i)), cl[i]); if (g >= 0) wire(58, Y(g), m[0], m[1], cl[g]); if (bad > 0) txt('Falsche Farbe!', 180, 36, 22, '#ff9b7d'); }
      };
    },
    F(easy) {
      const n = easy ? 2 : 3; let i = 0, v = .1, goal = .3 + Math.random() * .6, g = false, hold = 0, t = 0, beep = 0;
      return {
        down(x, y) { if (y > 280) { g = true; this.move(x, y); } }, up() { g = false; }, move(x) { if (g) v = Math.max(0, Math.min(1, (x - 40) / 280)); },
        tick(dt) { t += dt; beep -= dt; if (g && beep <= 0) { beep = .22; SND.S.dreh(180 + v * 420); } if (Math.abs(v - goal) < .035) { hold += dt; if (hold > .8) { hold = 0; i++; SND.S.teil(); if (i >= n) return api.done(); let q; do q = .05 + Math.random() * .9; while (Math.abs(q - v) < .25); goal = q; } } else hold = 0; },
        draw() { rr(20, 60, 320, 180, 12, col.dark, col.line);[[goal, '#ffffff44', 9], [v, Math.abs(v - goal) < .035 ? col.on : '#e3b341', 4]].forEach(a => { ctx.strokeStyle = a[1]; ctx.lineWidth = a[2]; ctx.beginPath(); for (let x = 26; x < 334; x += 3) ctx.lineTo(x, 150 + Math.sin(x * (.03 + a[0] * .11) + t * 3) * 62); ctx.stroke(); }); for (let k = 0; k < n; k++) disc(180 + (k - (n - 1) / 2) * 34, 32, 10, k < i ? col.on : '#33413f', col.line); rr(40, 316, 280, 12, 6, col.dark); rr(40 + v * 280 - 20, 294, 40, 56, 10, col.line, col.dark); }
      };
    },
    H(easy) {
      const n = easy ? 2 : 3; let i = 0, g = false, l = [0, 0], v = 0, warn = 0, spots; const neu = () => spots = [...Array(15)].map(() => { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * 104; return { x: 180 + Math.cos(a) * r, y: 215 + Math.sin(a) * r, r: 15 + Math.random() * 17, d: 1, c: Math.random() < .5 ? '#6b4a26' : '#7d2f2a' }; }); neu();
      return {
        down(x, y) { g = true; l = [x, y]; }, up() { g = false; },
        move(x, y) { if (!g) return; const d = Math.hypot(x - l[0], y - l[1]); l = [x, y]; v += d; let left = 0; for (const s of spots) { if (s.d > 0 && Math.hypot(s.x - x, s.y - y) < s.r + 24) s.d -= d / 170; if (s.d > 0) left++; } if (!left) { i++; SND.S.teil(); if (i >= n) return api.done(); neu(); } },
        tick(dt) { warn -= dt; if (v / dt > 2600 && warn <= 0) { warn = 1; SND.S.metall(); api.noise(11); } v = 0; },
        draw() { for (let k = 0; k < n; k++) disc(180 + (k - (n - 1) / 2) * 34, 34, 10, k < i ? col.on : '#33413f', col.line); disc(180, 215, 138, '#e8e0cd', '#b9ad92'); disc(180, 215, 98, null, '#c9bda0'); spots.forEach(s => { if (s.d <= 0) return; ctx.globalAlpha = Math.min(1, s.d); disc(s.x, s.y, s.r, s.c); ctx.globalAlpha = 1; }); if (g) { rr(l[0] - 34, l[1] - 15, 68, 30, 9, '#d9a93f', col.dark); for (let k = -3; k < 4; k++) disc(l[0] + k * 9, l[1] + 13, 4, '#8f6a22'); } if (warn > 0) txt('Klapper! Sanfter!', 180, 378, 22, '#ff9b7d'); }
      };
    },
    I(easy) {
      const n = easy ? 2 : 3; let i = 0, ang = 0, last = null, hold = 0, v = 0, warn = 0, goal = 8 + (Math.random() * 25 | 0); const at = () => ((Math.round(ang / (Math.PI * 2) * 40) % 40) + 40) % 40;
      return {
        down(x, y) { last = Math.atan2(y - 225, x - 180); }, up() { last = null; }, move(x, y) { if (last === null) return; const a = Math.atan2(y - 225, x - 180); let d = a - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last = a; const o = at(); ang -= d; v += Math.abs(d); if (at() !== o) SND.S.klick(); },
        tick(dt) { warn -= dt; if (v / dt > 13 && warn <= 0) { warn = 1; SND.S.metall(); api.noise(10); } if (at() === goal && v < .02) { hold += dt; if (hold > .6) { hold = 0; i++; SND.S.metall(); if (i >= n) return api.done(); goal = (goal + 9 + (Math.random() * 22 | 0)) % 40; } } else hold = 0; v = 0; },
        draw() { txt('Zahl ' + goal, 180, 34, 34, at() === goal ? col.on : '#ffd257'); for (let k = 0; k < n; k++) disc(300 + (k - n + 1) * 26 + 26, 34, 9, k < i ? col.on : '#33413f', col.line); disc(180, 225, 150, '#2a3c3a', col.line); ctx.save(); ctx.translate(180, 225); ctx.rotate(-ang); disc(0, 0, 130, '#11191a', '#8b9698'); for (let k = 0; k < 40; k++) { ctx.save(); ctx.rotate(k / 40 * Math.PI * 2); ctx.fillStyle = col.ink; ctx.fillRect(-1.5, -128, 3, k % 5 ? 10 : 18); if (k % 5 === 0) txt(k, 0, -96, 23); ctx.restore(); } ctx.restore(); disc(180, 225, 58, col.line, '#7d5b18'); disc(180, 225, 44, null, '#7d5b18'); ctx.fillStyle = '#ff6a4a'; ctx.beginPath(); ctx.moveTo(180, 100); ctx.lineTo(169, 76); ctx.lineTo(191, 76); ctx.fill(); txt(at(), 180, 226, 34, col.dark); if (warn > 0) txt('Das rattert! Langsamer!', 180, 386, 20, '#ff9b7d'); }
      };
    },
    J(easy) {
      // Seiten: 1 oben, 2 rechts, 4 unten, 8 links. Erst ein sicherer Weg, dann alles verdrehen
      const N = easy ? 3 : 4, Q = 280 / N, D = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]], m = Array(N * N).fill(0), rot = b => ((b << 1) & 15) | (b >> 3), seen = new Set(), path = [];
      const go = (x, y) => { const k = y * N + x; if (x < 0 || y < 0 || x >= N || y >= N || seen.has(k)) return false; seen.add(k); path.push([x, y]); if (x === N - 1 && y === N - 1) return true; for (const d of shuffle(D.slice())) if (go(x + d[0], y + d[1])) return true; path.pop(); return false; }; go(0, 0);
      path.forEach(([x, y], i) => { let b = i ? 0 : 8; if (i === path.length - 1) b |= 2; for (const o of [path[i - 1], path[i + 1]]) if (o) b |= D.find(d => d[0] === o[0] - x && d[1] === o[1] - y)[2]; m[y * N + x] = b; }); for (let i = 0; i < m.length; i++) { if (!m[i]) m[i] = Math.random() < .5 ? 3 : 5; for (let k = Math.random() * 4 | 0; k--;) m[i] = rot(m[i]); }
      let wet = new Set(), done = false, t = 0; const flow = () => { wet = new Set(); let x = 0, y = 0, from = 8; for (let s = 0; s < 40; s++) { const b = m[y * N + x]; if (!(b & from)) return false; wet.add(y * N + x); const d = D.find(q => q[2] === (b & ~from)); if (!d) return false; x += d[0]; y += d[1]; if (y === N - 1 && x === N) return true; if (x < 0 || y < 0 || x >= N || y >= N) return false; from = d[3]; } return false; }; while (flow()) m[0] = rot(m[0]);
      return {
        down(x, y) { if (done) return; const c = Math.floor((x - 40) / Q), r = Math.floor((y - 60) / Q); if (c < 0 || r < 0 || c >= N || r >= N) return; m[r * N + c] = rot(m[r * N + c]); SND.S.ratsche(); api.noise(3.5); if (flow()) { done = true; t = .5; SND.S.dampf(); } }, up() { }, move() { }, tick(dt) { if (done && (t -= dt) <= 0) api.done(); },
        draw() { ctx.lineCap = 'butt'; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const x = 40 + c * Q, y = 60 + r * Q, b = m[r * N + c], w = wet.has(r * N + c); rr(x + 2, y + 2, Q - 4, Q - 4, 7, col.dark, '#35504e'); for (const [lw, cl] of [[Q * .36, '#5d4030'], [Q * .22, w ? '#56b6c4' : '#a5754c']]) { ctx.strokeStyle = cl; ctx.lineWidth = lw; D.forEach(d => { if (b & d[2]) { ctx.beginPath(); ctx.moveTo(x + Q / 2, y + Q / 2); ctx.lineTo(x + Q / 2 + d[0] * (Q / 2 - 2), y + Q / 2 + d[1] * (Q / 2 - 2)); ctx.stroke(); } }); disc(x + Q / 2, y + Q / 2, lw / 2, cl); } } txt('▶', 20, 60 + Q / 2, 26, '#56b6c4'); txt('▶', 342, 340 - Q / 2, 26, done ? col.on : col.line); }
      };
    },
    M(easy) {
      const n = easy ? 2 : 3; let i = 0, v = 0, g = false, goal = .55 + Math.random() * .3, warn = 0, snd = 0; const tol = easy ? .07 : .05;
      return {
        down() { g = true; }, move() { }, up() { if (!g) return; g = false; if (v < .1) return; if (Math.abs(v - goal) <= tol) { i++; SND.S.teil(); if (i >= n) return api.done(); v = 0; goal = .45 + Math.random() * .42; } else if (v > goal) { warn = 1.1; v = 0; SND.S.metall(); api.noise(11); } },
        tick(dt) { warn -= dt; snd -= dt; if (g) { v += dt * (.24 + v * .22); if (snd <= 0) { snd = .13; SND.S.dreh(210 + v * 330); } if (v > 1) { v = 0; g = false; warn = 1.1; SND.S.metall(); api.noise(12); } } },
        draw() { for (let k = 0; k < n; k++) disc(180 + (k - (n - 1) / 2) * 34, 26, 10, k < i ? col.on : '#33413f', col.line); rr(120, 48, 120, 40, 8, '#b26a40', col.line); rr(168, 86, 24, 34, 4, col.line, col.dark); if (g) { ctx.fillStyle = '#b5283c'; ctx.fillRect(175, 120, 10, 230 - v * 210); } rr(104, 134, 152, 224, 14, '#ffffff14', '#9fb3b3'); const h = v * 212; rr(110, 352 - h, 140, h, 8, '#8f1f30'); const y = 352 - goal * 212; ctx.fillStyle = '#9fe0a055'; ctx.fillRect(104, y - tol * 212, 152, tol * 424); ctx.fillStyle = col.on; ctx.fillRect(96, y - 1.5, 168, 3); if (warn > 0) txt('Übergelaufen!', 180, 384, 22, '#ff9b7d'); }
      };
    },
    N(easy) {
      const need = easy ? 3 : 5; let v = 0, g = false, n = 0, t = 0, t0 = 0, armed = true, slow = 0, shake = 0;
      return {
        down(x, y) { g = Math.abs(y - (100 + v * 230)) < 70 && Math.abs(x - 180) < 110; t0 = t; }, up() { g = false; },
        move(x, y) { if (!g) return; const o = v; v = Math.max(0, Math.min(1, (y - 100) / 230)); if (v < .12) { armed = true; t0 = t; } if ((v * 14 | 0) !== (o * 14 | 0)) SND.S.ratsche(); if (armed && v > .93) { armed = false; if (t - t0 < .75) { n++; shake = .4; SND.S.dampf(); api.noise(9); if (n >= need) api.done(); } else slow = 1; } },
        tick(dt) { t += dt; slow -= dt; shake -= dt; if (!g && v > 0) { v = Math.max(0, v - dt * 3.5); if (v < .12) armed = true; } },
        draw() { const s = shake > 0 ? Math.sin(t * 90) * 4 : 0; for (let k = 0; k < need; k++) disc(180 + (k - (need - 1) / 2) * 34, 30, 10, k < n ? col.on : '#33413f', col.line); rr(100 + s, 52, 160, 58, 14, col.red, col.line); disc(180 + s, 82, 20, col.dark, col.line); const y = 100 + v * 230; ctx.strokeStyle = col.ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(180 + s, 84); ctx.lineTo(180, y); ctx.stroke(); rr(118, y - 17, 124, 34, 17, col.line, col.dark); txt('▼', 60, 215, 40, armed ? col.line : '#33413f'); if (slow > 0) txt('Schneller ziehen!', 180, 384, 22, '#ff9b7d'); }
      };
    },
    O(easy) {
      const end = api.done; let part = 0, v = 0, g = false; api = { ...api, done() { part = 1; SND.S.teil(); } }; const first = G.B(easy);
      return {
        down(x, y) { if (!part) return first.down(x, y); g = Math.abs(y - (330 - v * 220)) < 60; }, up() { if (!part) return first.up(); g = false; if (v < 1) v = 0; },
        move(x, y) { if (!part) return first.move(x, y); if (!g) return; const o = v; v = Math.min(v + .08, Math.max(0, Math.min(1, (330 - y) / 220))); if ((v * 10 | 0) !== (o * 10 | 0)) SND.S.ratsche(); if (v > .97) { SND.S.metall(); end(); } },
        tick(dt) { if (!part) first.tick(dt); }, draw() { if (!part) return first.draw(); rr(160, 95, 40, 260, 14, col.dark, col.line); txt('AN', 180, 60, 28, col.on); txt('AUS', 180, 380, 22, '#ff9b7d'); const y = 330 - v * 220; rr(75, y - 26, 210, 52, 26, col.red, col.line); txt('HAUPTSTROM', 180, y, 24); }
      };
    },
    G() {
      let v = 0, g = false;
      return { down(x, y) { g = Math.abs(y - (90 + v * 220)) < 60; }, up() { g = false; }, move(x, y) { if (!g) return; const o = v; v = Math.max(v, Math.min(v + .05, Math.min(1, (y - 90) / 220))); if ((v * 12 | 0) !== (o * 12 | 0)) SND.S.ratsche(); if (v >= .99) api.done(); }, tick() { }, draw() { rr(165, 80, 30, 260, 12, col.dark, col.line); const y = 90 + v * 220; rr(80, y - 24, 200, 48, 24, col.red, col.line); txt('TOR', 180, y, 26); } };
    }
  };
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 360, (e.clientY - r.top) / r.height * 400]; };
  return {
    init(c) { cv = c; ctx = c.getContext('2d'); const f = n => e => { if (!cur) return; e.preventDefault(); if (n === 'down') try { cv.setPointerCapture(e.pointerId); } catch (_) { } cur[n](...pos(e)); }; cv.addEventListener('pointerdown', f('down')); cv.addEventListener('pointermove', f('move')); cv.addEventListener('pointerup', f('up')); cv.addEventListener('pointercancel', f('up')); },
    open(k, easy, a) { api = { noise: a.noise, done: () => { if (cur) { cur = null; a.done(); } } }; cur = G[k](easy); }, close() { cur = null; }, get active() { return !!cur; },
    frame(dt) { if (!cur) return; cur.tick(dt); if (!cur) return; const s = cv.width / 360; ctx.setTransform(s, 0, 0, s, 0, 0); ctx.fillStyle = col.bg; ctx.fillRect(0, 0, 360, 400); cur.draw(); }
  };
})();
