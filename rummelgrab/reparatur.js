// Reparatur-Aufgaben: vier kaputte Buden-Maschinen. Aktion halten repariert, dazwischen kommt der Reaktionstest.
// Dazu die Spuren am Boden (Fußabdrücke beim Rennen, Tropfen von Verletzten).
'use strict';
const REPS = 'PQRS';
Object.assign(STATION, {
  P: { name: 'Drehorgel reparieren', rep: 1 }, Q: { name: 'Pumpenmotor reparieren', rep: 1 },
  R: { name: 'Zuckerwattemaschine reparieren', rep: 1 }, S: { name: 'Geisterbahnwagen reparieren', rep: 1 }
});
const REPBAU = (() => {
  const { canvasTex, add, grp, mat, cyl, box, sph, tor, cone } = FIG, M = WORLD.M, H = Math.PI / 2, out = {}, rosa = mat(0xe79ab8, .95), holz = mat(0x5b3a24, .8), gummi = mat(0x17181a, .95), kupfer = mat(0xa4592f, .4, .7), weiss = mat(0xe9e3d2, .8), schwarz = mat(0x0c0d0e, .7);
  const streif = (a, b, n) => new T3.MeshStandardMaterial({ map: canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * w / n, 0, w / n + 1, h); } }), roughness: .85, side: 2 });
  const schild = (g, t, y) => { const w = g.userData.w, z = w === null ? -.7 : w + .07; const m = canvasTex(512, 128, (c, a, b) => { c.fillStyle = '#1f4a4a'; c.fillRect(0, 0, a, b); c.strokeStyle = '#e3c17a'; c.lineWidth = 8; c.strokeRect(9, 9, a - 18, b - 18); c.fillStyle = '#f5e4bb'; c.font = '400 66px "Sancreek",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, a / 2, b / 2 + 3, a - 50); }); add(g, new T3.PlaneGeometry(1.5, .38), new T3.MeshStandardMaterial({ map: m, emissive: 0x224444, emissiveIntensity: .7, roughness: .8 }), 0, y, z); add(g, box(1.58, .45, .05), M.dark, 0, y, z - .04); if (w === null) WORLD.halter(g, .72, y, z - .07, null); };
  const speichen = (g, r, n, m) => { for (let i = 0; i < n; i++) add(g, box(.035, r * 2, .03), m, 0, 0, 0, 0, 0, i * Math.PI / n); };
  const rad = (g, x, y, z, r, quer) => { const w = grp(g, x, y, z); if (quer) w.rotation.y = H; const i = grp(w); add(i, tor(r, .035, 26), gummi); add(i, tor(r - .04, .018, 26), M.brass); speichen(i, r - .03, 3, M.red); add(i, cyl(.05, .05, .09, 14), M.brass, 0, 0, 0, H); return i; };
  const BAU = {
    P(g) { // Drehorgel auf ihrem Wagen
      FORM.an(g, 'kasten', 0, 0, 0, .85, .45, 0, 1.75); schild(g, 'Drehorgel', 2.6, -.72);
      add(g, box(1.5, .1, .8), holz, 0, .52, 0); add(g, box(1.4, .82, .7), M.red, 0, .98, 0); add(g, box(1.52, .07, .8), M.brass, 0, 1.41, 0); add(g, box(1.52, .07, .8), M.brass, 0, .59, 0); add(g, box(1.12, .6, .03), M.cream, 0, 1, .36); add(g, box(1, .48, .03), schwarz, 0, 1, .375);
      for (let i = 0; i < 11; i++) { const h = .24 + .2 * Math.sin((i + .5) / 11 * Math.PI); add(g, cyl(.034, .026, h, 12), M.brass, -.42 + i * .084, .78 + h / 2, .41); add(g, box(.03, .02, .02), schwarz, -.42 + i * .084, .86, .443); }
      const r = [-.62, .62].flatMap(x => [rad(g, x, .3, .42, .28), rad(g, x, .3, -.42, .28)]); for (const x of [-.75, .75]) { add(g, cyl(.045, .06, .9, 12), M.brass, x * .93, 1.02, .37); add(g, sph(.07, 14, 10), M.brass, x * .93, 1.52, .37); }
      const k = grp(g, .78, 1.02, 0); add(k, cyl(.03, .03, .2, 10), M.steel, 0, 0, 0, 0, 0, H); add(k, box(.03, .3, .045), M.steel, .1, .13, 0); add(k, cyl(.026, .026, .16, 12), holz, .18, .26, 0, 0, 0, H);
      const t = grp(g, 0, 1.45, 0); add(t, cyl(.24, .28, .06, 26), M.teal, 0, .03, 0); add(t, cyl(.02, .02, .34, 8), M.brass, 0, .22, 0); for (const s of [0, 1, 2]) { const f = grp(t, Math.sin(s * 2.094) * .17, .06, Math.cos(s * 2.094) * .17); add(f, cone(.055, .15, 14), [M.red, M.cream, rosa][s], 0, .075, 0); add(f, sph(.034, 12, 10), weiss, 0, .18, 0); add(f, cone(.025, .05, 10), M.brass, 0, .23, 0); } add(t, cone(.3, .14, 18), streif('#a13a2d', '#dcc99c', 12), 0, .44, 0);
      return (a, z) => { k.rotation.x = a * 3; t.rotation.y = a; r.forEach(w => w.rotation.z = 0); };
    },
    S(g) { // Geisterbahnwagen, aufgebockt
      FORM.an(g, 'kasten', 0, .05, 0, .72, .85, 0, 1.25); schild(g, 'Geisterbahn', 2.4, -.72);
      add(g, box(.5, .24, .5), holz, 0, .12, -.1); add(g, box(1.16, .1, 1.5), schwarz, 0, .36, 0); add(g, box(1.2, .55, .08), M.teal, 0, .72, -.72); for (const s of [-1, 1]) { add(g, box(.08, .5, 1.1), M.teal, s * .57, .66, -.16); add(g, cyl(.05, .05, 1.1, 12), M.brass, s * .57, .93, -.16, H); }
      add(g, box(1.02, .12, .5), M.red, 0, .52, -.42); add(g, box(1.02, .5, .1), M.red, 0, .85, -.65); add(g, cyl(.6, .6, 1.2, 28, false), M.teal, 0, .36, .4, 0, 0, H, 1, 1, .72); add(g, tor(.62, .04, 30, Math.PI), gummi, 0, .3, .32, H, 0, Math.PI, 1, 1, 1);
      const kopf = grp(g, 0, .92, .66); add(kopf, sph(.27, 24, 18), weiss, 0, 0, 0, 0, 0, 0, 1, 1.12, .85); for (const s of [-1, 1]) { add(kopf, sph(.075, 14, 12), schwarz, s * .1, .05, .185, 0, 0, 0, .8, 1.25, .5); add(kopf, sph(.018, 8, 6), M.bulb, s * .1, .05, .225); } add(kopf, sph(.075, 14, 10), schwarz, 0, -.13, .185, 0, 0, 0, .9, 1.1, .5); for (let i = 0; i < 5; i++) add(kopf, sph(.075, 12, 10), weiss, -.2 + i * .1, -.24, .02, 0, 0, 0, 1, 1.2, 1);
      const r = [[-.6, .42], [.6, .42], [-.6, -.5], [.6, -.5]].map(p => rad(g, p[0], .3, p[1], .2, 1));
      return (a, z) => { r.forEach(w => w.rotation.z = a * 2.4); kopf.rotation.y = Math.sin(a * .8) * .5; kopf.position.y = .92 + Math.abs(Math.sin(a * 1.3)) * .05; };
    },
    R(g) { // Zuckerwattemaschine: die Watte wächst mit dem Fortschritt
      FORM.an(g, 'rund', 0, 0, .62, 0, 1.5); schild(g, 'Zuckerwatte', 2.75, -.55);
      add(g, cyl(.52, .58, .82, 28), streif('#d98aa8', '#f0e4cf', 16), 0, .45, 0); add(g, cyl(.6, .6, .06, 28), M.brass, 0, .05, 0); add(g, cyl(.56, .54, .07, 28), M.brass, 0, .87, 0); add(g, new T3.LatheGeometry([[.12, 0], [.42, .02], [.58, .14], [.62, .3], [.6, .31], [.55, .16], [.4, .05], [.12, .03]].map(p => new T3.Vector2(...p)), 34), new T3.MeshStandardMaterial({ color: 0x8b9698, roughness: .25, metalness: .8, side: 2 }), 0, .9, 0);
      const k = grp(g, 0, .98, 0); add(k, cyl(.1, .12, .14, 20), M.steel, 0, .04, 0); add(k, tor(.105, .012, 20), M.brass, 0, .1, 0, H); for (let i = 0; i < 8; i++) add(k, box(.012, .07, .02), schwarz, Math.sin(i * .785) * .115, .04, Math.cos(i * .785) * .115, 0, i * .785); add(k, sph(.03), M.red, 0, .13, 0);
      const w = grp(g, 0, .98, 0); for (let i = 0; i < 9; i++) add(w, sph(.13, 12, 10), rosa, Math.sin(i * .698) * .33, .02 + i % 3 * .035, Math.cos(i * .698) * .33, 0, i, 0, 1.15, .75, 1);
      for (const s of [-1, 1]) { add(g, cyl(.02, .02, 1.25, 10), M.brass, s * .55, 1.5, -.12); } add(g, cone(.92, .36, 20), streif('#d98aa8', '#f0e4cf', 20), 0, 2.26, -.05); add(g, sph(.06), M.brass, 0, 2.46, -.05); add(g, box(.24, .2, .04), M.dark, 0, .5, .565); add(g, cyl(.03, .03, .05, 12), M.red, -.05, .5, .6, H); add(g, cyl(.03, .03, .05, 12), M.brass, .06, .5, .6, H);
      for (let i = 0; i < 3; i++) { const s = grp(g, .5 + i * .02, 1.05, .35 - i * .16); s.rotation.z = -.3; add(s, cyl(.012, .012, .42, 8), weiss); }
      return (a, z) => { k.rotation.y = a * 5; w.rotation.y = a * 1.2; const q = Math.max(.001, z); w.scale.set(.55 + q * .6, q * 2.1, .55 + q * .6); w.position.y = 1 + q * .16; w.visible = z > .02; };
    },
    Q(g) { // Pumpenmotor im Keller
      FORM.an(g, 'kasten', 0, 0, 0, .95, .5, 0, 1.45); schild(g, 'Pumpe', 2.5, -.72);
      add(g, box(1.9, .16, 1), M.dark, 0, .08, 0); add(g, box(.95, .55, .6), M.teal, -.32, .45, 0); for (let i = 0; i < 2; i++) { const x = -.55 + i * .42; add(g, cyl(.15, .15, .5, 20), M.steel, x, .95, 0); for (let n = 0; n < 6; n++) add(g, cyl(.2, .2, .02, 22), M.steel, x, .77 + n * .075, 0); add(g, cyl(.09, .12, .1, 16), M.brass, x, 1.24, 0); add(g, cyl(.016, .016, .12, 8), weiss, x, 1.33, 0); add(g, new T3.TorusGeometry(.17, .028, 8, 16, Math.PI), kupfer, x + .05, 1.02, -.2, 0, H, 0); }
      const f = grp(g, .42, .62, .34); add(f, tor(.4, .055, 34), M.red); add(f, tor(.4, .02, 34), M.brass, 0, 0, .05); speichen(f, .38, 3, M.steel); add(f, cyl(.09, .09, .14, 18), M.brass, 0, 0, 0, H); add(f, cyl(.03, .03, .16, 10), holz, .24, .1, .1, H);
      const p = grp(g, .78, .95, -.2); add(p, cyl(.2, .22, .9, 22), kupfer, 0, -.35, 0); add(p, sph(.2, 20, 12), kupfer, 0, .1, 0); add(p, cyl(.05, .05, 1.6, 12), kupfer, 0, .9, 0); for (const y of [-.7, -.1]) add(p, tor(.215, .02, 24), M.brass, 0, y, 0, H); add(g, cyl(.11, .11, .05, 22), weiss, .78, 1.1, .04, H); const n = grp(g, .78, 1.1, .075); add(n, box(.014, .09, .01), M.red, 0, .035, 0); const st = [-.55, -.13].map(x => add(g, cyl(.03, .03, .16, 10), M.brass, x, 1.32, 0));
      return (a, z) => { f.rotation.z = -a * 3; n.rotation.z = 1.9 - z * 3.6; st.forEach((o, i) => o.position.y = 1.3 + Math.sin(a * 3 + i * Math.PI) * .05); };
    }
  };
  // Funken, solange jemand an einer Maschine schraubt
  const N = 26, fp = new Float32Array(N * 3), fv = [...Array(N)].map(() => ({ t: 0, x: 0, y: 0, z: 0 })), fg = new T3.BufferGeometry(); fp.fill(-50); fg.setAttribute('position', new T3.BufferAttribute(fp, 3)); const funken = new T3.Points(fg, new T3.PointsMaterial({ color: 0xffc164, size: .03, map: canvasTex(32, 32, (g, w, h) => { const q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#ffd890'); q.addColorStop(1, '#ff900000'); g.fillStyle = q; g.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); funken.frustumCulled = false; WORLD.scene.add(funken);
  for (const k of REPS) { const s = SPOTS[k], zur = k === 'R' ? .25 : k === 'S' ? 0 : .35, g = SICHT.add(grp(WORLD.scene, s.x - s.a * zur, gy(s.x, s.z), s.z - s.b * zur), s.x, s.z); g.rotation.y = s.ry; g.userData.w = WORLD.hinten(s, zur); const dreh = BAU[k](g); const l = WORLD.lampMat[k] = new T3.MeshStandardMaterial({ color: 0x221510, emissive: 0xffb43c, emissiveIntensity: 0 }), y = { P: 2.6, Q: 2.5, R: 2.75, S: 2.4 }[k], z = (g.userData.w === null ? -.7 : g.userData.w + .07) + .04; add(g, sph(.1), l, .87, y, z); out[k] = { g, dreh, a: 0, v: 0, z: 0, y: g.position.y, s }; dreh(0, 0); }
  return {
    st: out,
    // z = Fortschritt, an = Zahl der Leute daran, fertig = läuft wieder
    frame(dt, W, an, wackel) {
      for (const k of REPS) { const o = out[k], da = W && W.tasks[k] !== undefined, fertig = !da || W.tasks[k] === 0, ziel = fertig ? 1.6 : an[k] ? .5 : 0; o.v += (ziel - o.v) * Math.min(1, dt * 1.5); o.a += o.v * dt * 2; const z = fertig ? 1 : (W.rep && W.rep[k]) || 0; o.z += (z - o.z) * Math.min(1, dt * 6); o.ruck = Math.max(0, (o.ruck || 0) - dt); o.g.position.y = o.y + (o.ruck > 0 ? Math.abs(Math.sin(o.ruck * 50)) * .03 : 0); o.g.rotation.z = !fertig && an[k] ? Math.sin(o.a * 23) * .0035 * wackel : 0; o.dreh(o.a, o.z); }
      for (let i = 0; i < N; i++) { const q = fv[i]; if (q.t <= 0) { const l = [...REPS].filter(k => an[k] || out[k].ruck > .2); if (l.length && Math.random() < dt * (out[l[0]].ruck > .2 ? 40 : 1.6)) { const o = out[l[Math.random() * l.length | 0]]; q.t = .5 + Math.random() * .3; fp[i * 3] = o.s.x + o.s.a * .4 + Math.random() * .4 - .2; fp[i * 3 + 1] = o.y + .9; fp[i * 3 + 2] = o.s.z + o.s.b * .4 + Math.random() * .4 - .2; q.x = Math.random() * 2 - 1 + o.s.a; q.y = 1 + Math.random() * 1.6; q.z = Math.random() * 2 - 1 + o.s.b; } else fp[i * 3 + 1] = -50; continue; } q.t -= dt; q.y -= 7 * dt; fp[i * 3] += q.x * dt; fp[i * 3 + 1] += q.y * dt; fp[i * 3 + 2] += q.z * dt; } fg.attributes.position.needsUpdate = true;
    },
    knall(k) { out[k].ruck = .5; }
  };
})();

/* ---------- Reaktionstest: Zeiger im Kreis ---------- */
const PROBE = (() => {
  const cv = document.getElementById('probe'), g = cv.getContext('2d'), R = 84; let a = 0, von = 0, breit = 0, top = 0, lauf = false, nach = 0, art = -1;
  const bogen = (x, y, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(110, 110, R, x * Math.PI * 2 - Math.PI / 2, y * Math.PI * 2 - Math.PI / 2); g.stroke(); };
  return {
    start(gross) { breit = .13 * gross; top = .045 * gross; von = .34 + Math.random() * (.5 - breit - top); a = 0; lauf = true; nach = 0; cv.hidden = false; }, get an() { return lauf; }, get ziel() { return [von, top, breit, a]; },
    // 2 = perfekt, 1 = getroffen, 0 = daneben
    treffer() { if (!lauf) return -1; lauf = false; nach = .45; art = a >= von && a <= von + top ? 2 : a > von + top && a <= von + top + breit ? 1 : 0; return art; },
    tick(dt) { if (lauf && (a += dt / 1.3) > von + top + breit + .02) return this.treffer(); return -1; },
    weg() { lauf = false; nach = 0; cv.hidden = true; },
    zeichnen(dt, taste) {
      if (cv.hidden) return; if (!lauf && (nach -= dt) <= 0) { cv.hidden = true; return; } g.clearRect(0, 0, 220, 220); g.fillStyle = '#0b1517b8'; g.beginPath(); g.arc(110, 110, 103, 0, 7); g.fill(); bogen(0, 1, 5, '#f3e4c266'); bogen(von + top, von + top + breit, 17, '#f3e4c2'); bogen(von, von + top, 21, '#ffb52e');
      const w = a * Math.PI * 2 - Math.PI / 2; g.strokeStyle = lauf ? '#ff4a2e' : ['#ff4a2e', '#f3e4c2', '#ffb52e'][art]; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(110 + Math.cos(w) * 44, 110 + Math.sin(w) * 44); g.lineTo(110 + Math.cos(w) * 99, 110 + Math.sin(w) * 99); g.stroke(); g.lineCap = 'butt';
      g.fillStyle = lauf ? '#f3e4c2' : ['#ff7a5e', '#f3e4c2', '#ffc75a'][art]; g.font = '700 24px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lauf ? taste : ['Daneben!', 'Gut', 'Perfekt!'][art], 110, 111, 84);
    }
  };
})();

/* ---------- Spuren am Boden ---------- */
const SPUR = (() => {
  const mk = (geo, n) => { const m = new T3.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, toneMapped: false }), o = new T3.InstancedMesh(geo, m, n), l = [...Array(n)].map(() => ({ b: 0, d: 1 })); o.frustumCulled = false; o.setColorAt(0, new T3.Color(1, 1, 1)); WORLD.scene.add(o); return { o, m, n, l, i: 0 }; };
  // Schuhabdruck: Ballen und Absatz in einem
  const sohle = (() => { const p = [], q = []; const el = (cz, rx, rz) => { const b = p.length / 3; p.push(0, 0, cz); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2; p.push(Math.cos(a) * rx, 0, cz + Math.sin(a) * rz); } for (let i = 1; i <= 14; i++) q.push(b, b + i + 1, b + i); }; el(.055, .05, .095); el(-.1, .038, .045); const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setIndex(q); return g; })();
  const F = mk(sohle, 260), B = mk(new T3.CircleGeometry(1, 12).rotateX(-Math.PI / 2), 160), d = new T3.Object3D(), c = new T3.Color(); let jagd = false, rot = true, t = 0;
  const setz = (P, i, x, z, w, s, u = s) => { d.position.set(x, gy(x, z) + .016 + i % 7 * .001, z); d.rotation.set(0, w, 0); d.scale.set(s, 1, u); d.updateMatrix(); P.o.setMatrixAt(i, d.matrix); P.o.instanceMatrix.needsUpdate = true; };
  const neu = (P, x, z, w, s, u, dauer) => { const i = P.i++ % P.n; P.l[i] = { b: t + dauer, d: dauer, x, z, w, s, u, tot: 0 }; setz(P, i, x, z, w, s, u); };
  const leer = () => [F, B].forEach(P => { P.l.forEach((q, i) => { q.b = 0; q.tot = 1; setz(P, i, 0, 0, 0, 0); }); P.i = 0; }); leer();
  return {
    leer, modus(m, blut) { jagd = m; rot = blut; [F, B].forEach(P => { P.m.blending = m ? T3.AdditiveBlending : T3.NormalBlending; P.m.fog = !m; P.m.opacity = m ? .9 : P === F ? .34 : .8; P.m.needsUpdate = true; }); B.o.visible = m || blut; },
    fuss: (x, z, w, seite, dauer, g = 1) => neu(F, x + Math.cos(w) * seite * .11, z - Math.sin(w) * seite * .11, w, (jagd ? 1.6 : 1) * g, (jagd ? 1.6 : 1) * g, dauer), tropf: (x, z, dauer) => { const r = .035 + Math.random() * .05; neu(B, x + Math.random() * .3 - .15, z + Math.random() * .3 - .15, Math.random() * 6, r, r * (.7 + Math.random() * .6), dauer); },
    get zahl() { return [F, B].map(P => P.l.filter(q => q.b > t).length); },
    frame(zeit) { t = zeit; for (const P of [F, B]) { P.l.forEach((q, i) => { if (q.tot) return; const r = q.b - t; if (r <= 0) { q.tot = 1; return setz(P, i, 0, 0, 0, 0); } const k = Math.min(1, r / q.d * 1.6); if (jagd) c.set(P === F ? 0xff8a2a : rot ? 0xff1f14 : 0x2fd0c4).multiplyScalar(k * k); else { c.set(P === F ? 0x0b0907 : 0x4a0508); if (r < 1.2) setz(P, i, q.x, q.z, q.w, q.s * r / 1.2, q.u * r / 1.2); } P.o.setColorAt(i, c); }); P.o.instanceColor.needsUpdate = true; } }
  };
})();
