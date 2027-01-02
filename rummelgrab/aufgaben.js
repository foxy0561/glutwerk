// Aufgaben zum Selbermachen: drehen, ziehen, pumpen, stecken. Hier stehen die Regeln und die Teile, arbeit.js stellt sie ans Gerät und führt Kamera und Hand.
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
  // Jede Aufgabe rechnet auf einer gedachten Fläche von 360 x 400 Punkten. bau(B) stellt dazu echte Teile auf das Gerät und gibt eine
  // Funktion zurück, die sie bewegt. hand() sagt, wo die Hand ist und ob sie zugreift: [x, y, Abstand in m, Griff 0..1, Drehung]
  let cur = null, api = {}; const warn = t => api.warn && api.warn(t);
  const ROHR = (T, a, b, c, d) => new T.CubicBezierCurve3(new T.Vector3(...a), new T.Vector3(...b), new T.Vector3(...c), new T.Vector3(...d)), H2 = Math.PI / 2, P2 = Math.PI * 2;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const G = {
    A(easy) {
      const need = (easy ? 2 : 3.2) * Math.PI * 2; let ang = 0, tot = 0, last = null, speed = 0, hiss = 0;
      return {
        down(x, y) { last = Math.atan2(y - 215, x - 180); }, up() { last = null; },
        move(x, y) { if (last === null) return; const a = Math.atan2(y - 215, x - 180); let d = a - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last = a; if (Math.abs(d) > 1) return; const o = Math.floor(tot / .4); ang += d; tot = Math.max(0, tot + d); speed += Math.abs(d); if (Math.floor(tot / .4) !== o) SND.S.ratsche(); if (tot >= need) api.done(); },
        tick(dt) { hiss -= dt; if (speed / dt > 11 && hiss <= 0) { hiss = 1; warn('ZISCH! Langsamer!'); SND.S.dampf(); api.noise(12); } speed = 0; },
        hand: () => last === null ? null : [180 + Math.cos(last) * 104, 215 + Math.sin(last) * 104, .14, 1],
        bau(B) {
          B.add(B.cyl(30, 34, .05), B.M.brass, 180, 215, .025, H2); B.add(B.cyl(13, 13, .12), B.M.steel, 180, 215, .06, H2); const L = [...Array(16)].map((_, i) => B.lampe(180 + Math.sin(i * P2 / 16) * 150, 215 - Math.cos(i * P2 / 16) * 150, 8)); B.add(B.ring(150, 5), B.M.dark, 180, 215, .004);
          const w = B.grp(180, 215, .12); w.add(B.neu(B.ring(104, 11), B.M.red)); for (let i = 0; i < 5; i++) { const a = i * P2 / 5; w.add(B.neu(B.box(13, 100, .022), B.M.red, Math.sin(a) * 50, Math.cos(a) * 50, 0, 0, 0, -a)); w.add(B.neu(B.kugel(12), B.M.brass, Math.sin(a) * 104, Math.cos(a) * 104, 0)); } w.add(B.neu(B.cyl(25, 25, .06), B.M.brass, 0, 0, 0, H2));
          const u = B.uhr(310, 60, 36); return () => { w.rotation.z = -ang; const q = tot / need; L.forEach((l, i) => l(i < q * 16 ? 1 : 0)); u(q); };
        }
      };
    },
    B(easy) {
      const n = easy ? 3 : 4, ord = shuffle([...Array(n).keys()]), v = Array(n).fill(0); let step = 0, g = -1, t = 0, bad = 0; const X = i => 180 + (i - (n - 1) / 2) * 78;
      return {
        down(x, y) { for (let i = 0; i < n; i++) if (Math.abs(x - X(i)) < 36 && y > 90 && y < 370 && v[i] < 1) g = i; }, up() { if (g >= 0 && v[g] < 1) v[g] = 0; g = -1; },
        move(x, y) { if (g < 0) return; v[g] = Math.max(0, Math.min(1, (320 - y) / 170)); if (v[g] > .97) { const i = g; g = -1; v[i] = 1; if (ord[step] === i) { step++; SND.S.metall(); if (step === n) api.done(); } else { SND.S.funke(); api.noise(11); step = 0; v.fill(0); bad = 1; warn('Kurzschluss! Von vorn.'); } } },
        tick(dt) { t += dt; bad -= dt; },
        hand: () => g < 0 ? null : [X(g), 235 - Math.sin((v[g] * 2 - 1) * 1.3) * 88, .03 + Math.cos((v[g] * 2 - 1) * 1.3) * 88 * .0024 + .02, 1],
        bau(B) {
          B.platte(180, 210, n * 78 + 34, 350, B.M.dark); const T = [...Array(n)].map((_, i) => { const x = X(i), l = B.lampe(x, 62, 13); B.add(B.box(30, 176, .03), B.M.steel, x, 235, .02); B.add(B.box(14, 160, .034), B.M.schwarz, x, 235, .021); const h = B.grp(x, 235, .03); h.add(B.neu(B.cyl(6, 7, 88 * B.s), B.M.brass, 0, 0, 44 * B.s, H2)); const k = B.neu(B.kugel(17), B.M.red, 0, 0, 88 * B.s); h.add(k); for (const y of [-1, 1]) B.add(B.kugel(5), B.M.brass, x, 235 + y * 96, .034); return { l, h, k }; });
          return () => T.forEach((q, i) => { q.h.rotation.x = -(v[i] * 2 - 1) * 1.3; q.l(v[i] === 1 ? 1 : ord[step] === i && t % .8 < .5 ? 2 : 0); q.k.material = v[i] === 1 ? B.M.an : B.M.red; });
        }
      };
    },
    C(easy) {
      const n = easy ? 3 : 5, cs = [...Array(n)].map((_, i) => ({ x: 60 + i * (240 / Math.max(1, n - 1)), y: 335, vy: 0, r: Math.random() * 6 })); let g = null, inn = 0;
      return {
        down(x, y) { g = cs.find(c => !c.in && Math.hypot(c.x - x, c.y - y) < 40) || null; }, move(x, y) { if (g) { g.x = x; g.y = y; g.vy = 0; } },
        up() { if (g && Math.abs(g.x - 180) < 34 && Math.abs(g.y - 118) < 48) { g.in = 1; inn++; SND.S.metall(); if (inn === n) api.done(); } g = null; },
        tick(dt) { for (const c of cs) if (c !== g && !c.in && c.y < 335) { c.vy += 1400 * dt; c.y += c.vy * dt; if (c.y >= 335) { c.y = 335; if (c.vy > 350) { SND.S.metall(); api.noise(9); } c.vy = 0; } } },
        hand: () => g ? [g.x + 16, g.y + 14, .14, .8] : null,
        bau(B) {
          B.platte(180, 118, 190, 190, B.M.red); for (const [x, y] of [[92, 30], [268, 30], [92, 206], [268, 206]]) B.add(B.kugel(6), B.M.brass, x, y, .02); B.add(B.box(34, 96, .03), B.M.brass, 180, 118, .02); B.add(B.box(13, 76, .034), B.M.schwarz, 180, 118, .021); B.schrift('EINWURF', 180, 188, 120, 26, .022); B.add(B.box(350, 12, .17), B.M.holz, 180, 372, .07); B.add(B.box(350, 26, .012), B.M.holz, 180, 362, .155); const L = cs.map((_, i) => B.lampe(180 + (i - (n - 1) / 2) * 30, 48, 9));
          const mz = cs.map(() => { const k = B.grp(0, 0, .09); k.add(B.neu(B.cyl(27, 27, .014, 30), B.M.muenze, 0, 0, 0, H2)); k.add(B.neu(B.ring(23, 2), B.M.brass, 0, 0, .008)); k.add(B.neu(B.box(9, 24, .018), B.M.brass)); return k; });
          return dt => { mz.forEach((k, i) => { const c = cs[i]; if (c.in) { c.in = Math.min(2, c.in + dt * 4); B.setz(k, 180, 118, .09 - (c.in - 1) * .12); k.rotation.y = H2; k.visible = c.in < 2; } else { B.setz(k, c.x, c.y, c === g ? .12 : .09); const nah = c === g && Math.abs(c.x - 180) < 60 && Math.abs(c.y - 118) < 80; k.rotation.y += ((nah ? H2 : 0) - k.rotation.y) * .3; } }); L.forEach((l, i) => l(i < inn ? 1 : 0)); };
        }
      };
    },
    D(easy) {
      const need = easy ? 5 : 8; let v = 0, n = 0, g = false, dir = 1, last = 0, t = 0, warn = 0;
      return {
        down(x, y) { g = true; this.move(x, y); }, up() { g = false; },
        move(x, y) { if (!g) return; v = Math.max(0, Math.min(1, (y - 110) / 190)); if ((dir > 0 && v > .93) || (dir < 0 && v < .07)) { dir = -dir; if (dir > 0) { n++; SND.S.ratsche(); if (t - last < .42) { api.warn('Quiiietsch! Ruhiger!'); warn = 1; SND.S.quak(); api.noise(11); } last = t; if (n >= need) api.done(); } else SND.S.step(); } },
        tick(dt) { t += dt; warn -= dt; },
        hand: () => g ? [236, 110 + v * 190, .03, 1] : null,
        bau(B) {
          B.add(B.cyl(38, 46, .10), B.M.dark, 180, 330, 0); B.add(B.cyl(34, 34, 110 * B.s), B.M.steel, 180, 362, 0); B.add(B.cyl(42, 42, .02), B.M.brass, 180, 312, 0); const st = B.add(B.cyl(7, 7, 230 * B.s), B.M.steel, 180, 200, 0), h = B.grp(180, 110, 0); h.add(B.neu(B.cyl(14, 14, 170 * B.s), B.M.holz, 0, 0, 0, 0, 0, H2)); for (const q of [-1, 1]) h.add(B.neu(B.kugel(18), B.M.brass, q * 86, 0, 0)); h.add(B.neu(B.cyl(18, 18, .05), B.M.brass, 0, -8, 0));
          B.add(B.cyl(17, 17, 280 * B.s), B.M.glas, 318, 230, 0); for (const y of [88, 372]) B.add(B.cyl(21, 21, .02), B.M.brass, 318, y, 0); const oel = B.add(B.cyl(13, 13, 1), B.M.oel, 318, 300, 0), pf = B.schrift('▼', 50, 205, 60, 60, .02), ph = B.schrift('▲', 50, 205, 60, 60, .02); B.add(B.box(70, 70, .02), B.M.dark, 50, 205, .005);
          return () => { const y = 110 + v * 190; B.setz(h, 180, y, 0); B.setz(st, 180, y + 115, 0); const q = Math.max(.02, n / need); oel.scale.y = 270 * B.s * q; B.setz(oel, 318, 366 - 135 * q, 0); pf.visible = dir > 0; ph.visible = dir < 0; };
        }
      };
    },
    E(easy) {
      const cl = ['#d9503c', '#e3b341', '#58b4a6', '#c58bd0'].slice(0, easy ? 3 : 4), n = cl.length, r = shuffle([...Array(n).keys()]), ok = Array(n).fill(false); let g = -1, m = [0, 0], bad = 0; const Y = i => 95 + i * 80;
      return {
        down(x, y) { for (let i = 0; i < n; i++) if (!ok[i] && x < 110 && Math.abs(y - Y(i)) < 36) { g = i; m = [x, y]; } }, move(x, y) { m = [x, y]; },
        up() { if (g < 0) return; for (let j = 0; j < n; j++) if (m[0] > 250 && Math.abs(m[1] - Y(j)) < 38) { if (r[j] === g) { ok[g] = true; SND.S.metall(); if (ok.every(Boolean)) api.done(); } else { SND.S.funke(); api.noise(11); bad = 1; warn('Falsche Farbe!'); } } g = -1; },
        tick(dt) { bad -= dt; },
        hand: () => g >= 0 ? [m[0] + 4, m[1] + 6, .1, .9] : null,
        bau(B) {
          B.platte(180, 215, 352, n * 80 + 60, B.M.steel); const F = cl.map(c => B.farbe(c)), dose = (x, y, m, q) => { B.add(B.box(54, 48, .05), m, x, y, .03); B.add(B.cyl(13, 13, .03), B.M.schwarz, x + q * 27, y, .035, 0, 0, H2); for (const k of [-15, 15]) B.add(B.kugel(4), B.M.brass, x, y + k, .056); }; for (let i = 0; i < n; i++) { dose(36, Y(i), F[i], 1); dose(324, Y(i), F[r[i]], -1); }
          const kab = [...Array(n)].map((_, i) => { const m = B.add(new THREE.BufferGeometry(), F[i], 180, 200, 0), s = B.add(B.cyl(12, 12, .05), B.M.brass, 0, 0, 0, 0, 0, H2); return { m, s, a: '' }; });
          return () => kab.forEach((k, i) => { const z = g === i, x = ok[i] ? 300 : z ? m[0] - 16 : 92, y = ok[i] ? Y(r.indexOf(i)) : z ? m[1] : Y(i) + 26, a = (x | 0) + '_' + (y | 0), tz = ok[i] ? .035 : .075; if (a !== k.a) { k.a = a; k.m.geometry.dispose(); const p = (X, Y0, Z) => [(X - 180) * B.s, (200 - Y0) * B.s, Z], w = Math.min(110, Math.max(20, Math.abs(x - 62) * .5)); k.m.geometry = new THREE.TubeGeometry(ROHR(THREE, p(62, Y(i), .035), p(62 + w, Y(i) + 26, .09), p(x - w, y + 34, .09), p(x - 10, y, tz)), 22, 7.5 * B.s, 8); B.setz(k.s, x, y, tz); } });
        }
      };
    },
    F(easy) {
      const n = easy ? 2 : 3; let i = 0, v = .1, goal = .3 + Math.random() * .6, g = false, hold = 0, t = 0, beep = 0;
      return {
        down(x, y) { if (y > 280) { g = true; this.move(x, y); } }, up() { g = false; }, move(x) { if (g) v = Math.max(0, Math.min(1, (x - 40) / 280)); },
        tick(dt) { t += dt; beep -= dt; if (g && beep <= 0) { beep = .22; SND.S.dreh(180 + v * 420); } if (Math.abs(v - goal) < .035) { hold += dt; if (hold > .8) { hold = 0; i++; SND.S.teil(); if (i >= n) return api.done(); let q; do q = .05 + Math.random() * .9; while (Math.abs(q - v) < .25); goal = q; } } else hold = 0; },
        hand: () => g ? [40 + v * 280, 330, .09, .9] : null,
        bau(B) {
          B.platte(180, 200, 350, 380, B.M.holz); B.add(B.box(330, 190, .03), B.M.brass, 180, 150, .02); const W = B.tafel(330, 184, 180, 150, .037, 320, 180), L = [...Array(n)].map((_, k) => B.lampe(180 + (k - (n - 1) / 2) * 34, 32, 10)); B.add(B.box(300, 22, .03), B.M.dark, 180, 322, .018); B.add(B.box(284, 8, .034), B.M.schwarz, 180, 322, .019); for (let i = 0; i < 15; i++) B.add(B.box(2, i % 7 ? 9 : 16, .01), B.M.cream, 40 + i * 20, 350, .012); const k = B.grp(180, 322, .04); k.add(B.neu(B.box(30, 52, .04), B.M.brass)); k.add(B.neu(B.box(36, 8, .05), B.M.red));
          return () => { B.setz(k, 40 + v * 280, 322, .05); L.forEach((l, q) => l(q < i ? 1 : 0)); W((c, w, h) => { c.fillStyle = '#06120f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1d4a3c'; c.lineWidth = 1; for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } const nah = Math.abs(v - goal) < .035; [[goal, '#cfe9dc55', 9], [v, nah ? '#9fe0a0' : '#ffc24a', 4]].forEach(a => { c.strokeStyle = a[1]; c.lineWidth = a[2]; c.beginPath(); for (let x = 0; x <= w; x += 3) c.lineTo(x, h / 2 + Math.sin(x * (.03 + a[0] * .11) + t * 3) * 62); c.stroke(); }); }); };
        }
      };
    },
    H(easy) {
      const n = easy ? 2 : 3; let i = 0, g = false, l = [0, 0], v = 0, warn = 0, spots; const neu = () => spots = [...Array(15)].map(() => { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * 104; return { x: 180 + Math.cos(a) * r, y: 215 + Math.sin(a) * r, r: 15 + Math.random() * 17, d: 1, c: Math.random() < .5 ? '#6b4a26' : '#7d2f2a' }; }); neu();
      return {
        down(x, y) { g = true; l = [x, y]; }, up() { g = false; },
        move(x, y) { if (!g) return; const d = Math.hypot(x - l[0], y - l[1]); l = [x, y]; v += d; let left = 0; for (const s of spots) { if (s.d > 0 && Math.hypot(s.x - x, s.y - y) < s.r + 24) s.d -= d / 170; if (s.d > 0) left++; } if (!left) { i++; SND.S.teil(); if (i >= n) return api.done(); neu(); } },
        tick(dt) { warn -= dt; if (v / dt > 2600 && warn <= 0) { warn = 1; api.warn('Klapper! Sanfter!'); SND.S.metall(); api.noise(11); } v = 0; },
        hand: () => g ? [l[0] + 6, l[1] + 4, .09, .7] : null,
        bau(B) {
          const T = B.grp(180, 215, 0); T.add(B.neu(B.dreh([[0, 0], [88, .004], [100, .012], [138, .034], [140, .03], [102, 0], [88, -.008], [0, -.01]]), B.M.cream, 0, 0, 0, H2)); T.add(B.neu(B.ring(98, 1.6), B.M.red, 0, 0, .014)); T.add(B.neu(B.ring(128, 1.6), B.M.red, 0, 0, .031)); const L = [...Array(n)].map((_, k) => B.lampe(180 + (k - (n - 1) / 2) * 34, 34, 10)); let alt = null, fl = []; const schw = B.grp(300, 330, .05); schw.add(B.neu(B.box(68, 32, .03), B.M.gelb)); schw.add(B.neu(B.box(68, 32, .012), B.M.rost, 0, 0, -.02));
          return () => { if (alt !== spots) { alt = spots; fl.forEach(o => { T.remove(o); o.geometry.dispose(); }); fl = spots.map(q => { const d = Math.hypot(q.x - 180, q.y - 215), o = B.neu(B.fleck(q.r), q.c === '#6b4a26' ? B.M.sosse : B.M.punsch, q.x - 180, 215 - q.y, d < 90 ? .015 : .015 + (d - 90) / 48 * .02); T.add(o); return o; }); } fl.forEach((o, k) => { const d = Math.max(0, spots[k].d); o.visible = d > 0; o.scale.setScalar(.35 + .65 * d); }); L.forEach((l, k) => l(k < i ? 1 : 0)); B.setz(schw, g ? l[0] : 310, g ? l[1] : 345, .055); schw.rotation.z = g ? Math.sin(l[0] * .05) * .3 : .2; };
        }
      };
    },
    I(easy) {
      const n = easy ? 2 : 3; let i = 0, ang = 0, last = null, hold = 0, v = 0, warn = 0, goal = 8 + (Math.random() * 25 | 0); const at = () => ((Math.round(ang / (Math.PI * 2) * 40) % 40) + 40) % 40;
      return {
        down(x, y) { last = Math.atan2(y - 225, x - 180); }, up() { last = null; }, move(x, y) { if (last === null) return; const a = Math.atan2(y - 225, x - 180); let d = a - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last = a; const o = at(); ang -= d; v += Math.abs(d); if (at() !== o) SND.S.klick(); },
        tick(dt) { warn -= dt; if (v / dt > 13 && warn <= 0) { warn = 1; api.warn('Das rattert! Langsamer!'); SND.S.metall(); api.noise(10); } if (at() === goal && v < .02) { hold += dt; if (hold > .6) { hold = 0; i++; SND.S.metall(); if (i >= n) return api.done(); goal = (goal + 9 + (Math.random() * 22 | 0)) % 40; } } else hold = 0; v = 0; },
        hand: () => last === null ? null : [180 + Math.cos(last) * 64, 225 + Math.sin(last) * 64, .1, 1],
        bau(B) {
          const zettel = B.tafel(150, 62, 92, 26, .012, 256, 106), L = [...Array(n)].map((_, k) => B.lampe(300 + (k - n + 1) * 26 + 26, 30, 9)); B.add(B.cyl(150, 156, .03, 48), B.M.brass, 180, 225, .012, H2); const d = B.grp(180, 225, .045); d.add(B.neu(B.cyl(132, 136, .03, 48), B.M.schwarz, 0, 0, -.012, H2)); d.add(B.scheibe(131, 512, (c, w) => { c.translate(w / 2, w / 2); for (let k = 0; k < 40; k++) { c.save(); c.rotate(k / 40 * P2); c.fillStyle = '#f3e4c2'; c.fillRect(-2.5, -250, 5, k % 5 ? 20 : 36); if (k % 5 === 0) { c.font = '700 48px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, 0, -184); } c.restore(); } })); d.add(B.neu(B.cyl(52, 60, .05, 30), B.M.steel, 0, 0, .025, H2)); for (let k = 0; k < 14; k++) { const a = k * P2 / 14; d.add(B.neu(B.box(7, 12, .05), B.M.dark, Math.sin(a) * 54, Math.cos(a) * 54, .026, 0, 0, -a)); } B.add(B.kegel(13, 30), B.M.red, 180, 78, .06, 0, 0, Math.PI); let alt = '';
          return () => { d.rotation.z = ang; L.forEach((l, k) => l(k < i ? 1 : 0)); const a = goal + '_' + (at() === goal) + '_' + at(); if (a !== alt) { alt = a; zettel((c, w, h) => { c.fillStyle = '#e6d9b4'; c.fillRect(0, 0, w, h); c.fillStyle = at() === goal ? '#1f6a35' : '#6a1f18'; c.font = '700 66px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Zahl ' + goal, w / 2, h * .42); c.fillStyle = '#4a3a24'; c.font = '600 28px "Barlow Condensed",sans-serif'; c.fillText('jetzt ' + at(), w / 2, h * .84); }); } };
        }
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
        hand: () => null,
        bau(B) {
          B.platte(180, 200, 330, 310, B.M.dark); const R = Q * .15, K = m.map((b0, k) => { const c = k % N, r = k / N | 0, x = 40 + c * Q + Q / 2, y = 60 + r * Q + Q / 2; B.add(B.box(Q - 5, Q - 5, .02), B.M.schwarz, x, y, .018); const o = B.grp(x, y, .05), T = []; const rohr = (d, e) => { const a = B.neu(B.cyl(R, R, (Q / 2 - 3) * B.s, 14), B.M.kupfer, d[0] * (Q / 4 - 1), -d[1] * (Q / 4 - 1), 0, 0, 0, d[0] ? H2 : 0), f = B.neu(B.cyl(R * 1.3, R * 1.3, 8 * B.s, 14), B.M.brass, d[0] * (Q / 2 - 8), -d[1] * (Q / 2 - 8), 0, 0, 0, d[0] ? H2 : 0); o.add(a, f); T.push(a); }; D.forEach(d => { if (b0 & d[2]) rohr(d); }); const m0 = B.neu(B.kugel(R * 1.12), B.M.kupfer); o.add(m0); T.push(m0); return { o, T, b: b0, z: 0 }; });
          B.add(B.cyl(R, R, 50 * B.s), B.M.wasser, 18, 60 + Q / 2, .05, 0, 0, H2); const aus = B.add(B.cyl(R, R, 50 * B.s), B.M.kupfer, 342, 340 - Q / 2, .05, 0, 0, H2); for (const [x, y] of [[36, 60 + Q / 2], [324, 340 - Q / 2]]) B.add(B.ring(R * 1.5, 3), B.M.red, x, y, .05, 0, H2);
          return dt => { K.forEach((k, i) => { if (k.b !== m[i]) { let n = 0, b = k.b; while (b !== m[i] && n < 4) { b = rot(b); n++; } k.z -= n * H2; k.b = m[i]; } k.o.rotation.z += (k.z - k.o.rotation.z) * Math.min(1, dt * 16); const w = wet.has(i); k.T.forEach(t => t.material = w ? B.M.wasser : B.M.kupfer); }); aus.material = done ? B.M.wasser : B.M.kupfer; };
        }
      };
    },
    M(easy) {
      const n = easy ? 2 : 3; let i = 0, v = 0, g = false, goal = .55 + Math.random() * .3, warn = 0, snd = 0; const tol = easy ? .07 : .05;
      return {
        down() { g = true; }, move() { }, up() { if (!g) return; g = false; if (v < .1) return; if (Math.abs(v - goal) <= tol) { i++; SND.S.teil(); if (i >= n) return api.done(); v = 0; goal = .45 + Math.random() * .42; } else if (v > goal) { warn = 1.1; api.warn('Übergelaufen!'); v = 0; SND.S.metall(); api.noise(11); } },
        tick(dt) { warn -= dt; snd -= dt; if (g) { v += dt * (.24 + v * .22); if (snd <= 0) { snd = .13; SND.S.dreh(210 + v * 330); } if (v > 1) { v = 0; g = false; warn = 1.1; api.warn('Übergelaufen!'); SND.S.metall(); api.noise(12); } } },
        hand: () => g ? [188, 38, .09, 1] : null,
        bau(B) {
          const L = [...Array(n)].map((_, k) => B.lampe(180 + (k - (n - 1) / 2) * 34, 14, 10)); B.add(B.cyl(17, 17, .2), B.M.brass, 180, 84, -.06, H2); B.add(B.cyl(11, 13, 46 * B.s), B.M.brass, 180, 104, .03); const hb = B.grp(180, 74, .03); hb.add(B.neu(B.cyl(6, 6, 54 * B.s), B.M.brass, 0, 27, 0)); hb.add(B.neu(B.cyl(11, 9, 40 * B.s), B.M.holz, 0, 60, 0));
          B.add(B.cyl(76, 70, 224 * B.s, 30, true), B.M.glas, 180, 246, .03); B.add(B.cyl(70, 70, .012, 30), B.M.glas, 180, 356, .03); B.add(B.ring(76, 2.5), B.M.glas, 180, 134, .03, H2); B.add(B.ring(30, 7, 3.4), B.M.glas, 262, 246, .03, 0, 0, -1.7); const fl = B.add(B.cyl(70, 66, 1, 26), B.M.punsch, 180, 300, .03), str = B.add(B.cyl(6, 5, 1, 10), B.M.punsch, 180, 200, .03), ma = B.add(B.ring(75, 2.6), B.M.an, 180, 200, .03, H2), mb = B.add(B.cyl(76.5, 76.5, tol * 424 * B.s, 30, true), B.M.ziel, 180, 200, .03);
          return dt => { const h = Math.max(.005, v * 212); fl.scale.y = h * B.s; B.setz(fl, 180, 352 - h / 2, .03); str.visible = g; const l = 352 - h - 126; str.scale.y = l * B.s; B.setz(str, 180, 126 + l / 2, .03); const y = 352 - goal * 212; B.setz(ma, 180, y, .03); B.setz(mb, 180, y, .03); hb.rotation.x += ((g ? .95 : 0) - hb.rotation.x) * Math.min(1, dt * 14); L.forEach((q, k) => q(k < i ? 1 : 0)); };
        }
      };
    },
    N(easy) {
      const need = easy ? 3 : 5; let v = 0, g = false, n = 0, t = 0, t0 = 0, armed = true, slow = 0, shake = 0;
      return {
        down(x, y) { g = Math.abs(y - (100 + v * 230)) < 70 && Math.abs(x - 180) < 110; t0 = t; }, up() { g = false; },
        move(x, y) { if (!g) return; const o = v; v = Math.max(0, Math.min(1, (y - 100) / 230)); if (v < .12) { armed = true; t0 = t; } if ((v * 14 | 0) !== (o * 14 | 0)) SND.S.ratsche(); if (armed && v > .93) { armed = false; if (t - t0 < .75) { n++; shake = .4; SND.S.dampf(); api.noise(9); if (n >= need) api.done(); } else { slow = 1; warn('Schneller ziehen!'); } } },
        tick(dt) { t += dt; slow -= dt; shake -= dt; if (!g && v > 0) { v = Math.max(0, v - dt * 3.5); if (v < .12) armed = true; } },
        hand: () => g ? [196, 100 + v * 230, .07 + v * .1, 1] : null,
        bau(B) {
          const ge = B.grp(180, 78, 0); ge.add(B.neu(B.cyl(66, 66, .07, 30), B.M.red, 0, 0, -.005, H2)); ge.add(B.neu(B.ring(64, 5), B.M.brass, 0, 0, .03)); for (let i = 0; i < 9; i++) ge.add(B.neu(B.box(5, 56, .01), B.M.schwarz, -32 + i * 8, 0, .032)); const sp = B.grp(180, 78, .045); sp.add(B.neu(B.cyl(20, 20, .03, 20), B.M.steel, 0, 0, 0, H2)); sp.add(B.neu(B.box(30, 6, .034), B.M.dark)); const L = [...Array(need)].map((_, k) => B.lampe(180 + (k - (need - 1) / 2) * 34, -4, 9)), seil = B.add(B.cyl(3, 3, 1, 8), B.M.cream, 180, 100, .05), h = B.grp(180, 100, .05); h.add(B.neu(B.cyl(13, 13, 118 * B.s), B.M.holz, 0, 0, 0, 0, 0, H2)); for (const q of [-1, 1]) h.add(B.neu(B.cyl(16, 16, .016), B.M.brass, q * 60, 0, 0, 0, 0, H2));
          return () => { const s = shake > 0 ? Math.sin(t * 90) * 4 : 0, y = 100 + v * 230; B.setz(ge, 180 + s, 78, 0); B.setz(h, 180, y, .05 + v * .1); const l = Math.max(4, y - 82); seil.scale.y = Math.hypot(l * B.s, v * .1); B.setz(seil, 180, 82 + l / 2, .05 + v * .05); seil.rotation.x = -Math.atan2(v * .1, l * B.s); sp.rotation.z = v * 14; L.forEach((q, k) => q(k < n ? 1 : 0)); };
        }
      };
    },
    O(easy) {
      const end = api.done; let part = 0, v = 0, g = false; api = { ...api, done() { part = 1; api.warn('Jetzt den großen Schalter hoch!'); SND.S.teil(); } }; const first = G.B(easy);
      return {
        down(x, y) { if (!part) return first.down(x, y); g = Math.abs(y - (330 - v * 220)) < 60; }, up() { if (!part) return first.up(); g = false; if (v < 1) v = 0; },
        move(x, y) { if (!part) return first.move(x, y); if (!g) return; const o = v; v = Math.min(v + .08, Math.max(0, Math.min(1, (330 - y) / 220))); if ((v * 10 | 0) !== (o * 10 | 0)) SND.S.ratsche(); if (v > .97) { SND.S.metall(); end(); } },
        tick(dt) { if (!part) first.tick(dt); }, hand: () => !part ? (q => q && [q[0], q[1], q[2] + .08, q[3]])(first.hand()) : g ? [200, 330 - v * 220, .1, 1] : null,
        bau(B) {
          B.platte(180, 210, 340, 372, B.M.steel); B.add(B.box(60, 280, .03), B.M.dark, 180, 220, .01); B.add(B.box(26, 262, .034), B.M.schwarz, 180, 220, .011); B.schrift('AN', 180, 50, 70, 40, .02); B.schrift('AUS', 180, 384, 70, 34, .02); const h = B.grp(180, 330, .05); h.add(B.neu(B.cyl(17, 17, 190 * B.s), B.M.red, 0, 0, .03, 0, 0, H2)); for (const q of [-1, 1]) { h.add(B.neu(B.cyl(21, 21, .02), B.M.brass, q * 96, 0, .03, 0, 0, H2)); h.add(B.neu(B.box(12, 14, .06), B.M.steel, q * 40, 0, 0)); }
          const tuer = B.grp(6, 200, .1), B2 = B.in(tuer, -(6 - 180), 0); const f = first.bau(B2); let w = 0; return dt => { if (!part) f(dt); else w = Math.min(1, w + dt * 2.2); tuer.rotation.y = -2 * w * w * (3 - 2 * w); B.setz(h, 180, 330 - v * 220, .05); };
        }
      };
    }
  };
  return {
    open(k, easy, a) { api = { noise: a.noise, warn: a.warn, done: () => { if (cur) { cur = null; a.done(); } } }; return cur = G[k](easy); }, close() { cur = null; }, get active() { return !!cur; },
    probe: (k, easy = false) => { const a = api; api = { noise() { }, warn() { }, done() { } }; const g = G[k](easy); api = a; return g; }, // nur zum Ansehen, steht in Ruhe am Gerät
    zeig(n, x, y) { if (cur) cur[n](x, y); }, tick(dt) { if (cur) cur.tick(dt); }, get cur() { return cur; }
  };
})();
