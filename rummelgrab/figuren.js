// Rummelgrab – Figuren. Jede Figur besteht aus Einzelteilen (Gruppen), die in anim() bewegt werden.
'use strict';
const FIG = (() => {
  const T = THREE;
  const mat = (c, r = .55, m = .25, e = 0, ei = 1) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: e, emissiveIntensity: ei });
  const grp = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const add = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => {
    const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o;
  };
  const sph = (r, a = 20, b = 14) => new T.SphereGeometry(r, a, b);
  const cyl = (a, b, h, s = 16, open = false) => new T.CylinderGeometry(a, b, h, s, 1, open);
  const box = (a, b, c) => new T.BoxGeometry(a, b, c);
  const cone = (r, h, s = 12) => new T.ConeGeometry(r, h, s);
  const tor = (r, t, s = 24, arc = Math.PI * 2) => new T.TorusGeometry(r, t, 8, s, arc);
  // Schilder mit eigener Schrift: Ist sie beim Malen noch nicht geladen, wird das Bild danach einmal neu gemalt
  const SCHRIFT = ['400 20px Sancreek', '600 20px "Barlow Condensed"'], daSchrift = () => { try { return !document.fonts || SCHRIFT.every(s => document.fonts.check(s)); } catch (_) { return true; } }; let warten = daSchrift() ? null : [];
  if (warten) Promise.all(SCHRIFT.map(s => document.fonts.load(s))).catch(() => { }).then(() => { const l = warten; warten = null; l.forEach(f => f()); });
  const canvasTex = (w, h, fn) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; fn(g, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (warten && /Sancreek|Barlow/.test(g.font)) warten.push(() => { g.globalAlpha = 1; g.clearRect(0, 0, w, h); fn(g, w, h); t.needsUpdate = true; }); return t; };
  const worn = (base, dark) => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.globalAlpha = Math.random() * .35; g.fillStyle = dark; const s = Math.random() * 26; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, s, s * .3, Math.random() * 3, 0, 7); g.fill(); }
    g.globalAlpha = .5; g.strokeStyle = '#1a1210'; for (let i = 0; i < 14; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += Math.random() * 40 - 20, y += Math.random() * 40 - 20); g.stroke(); }
  });
  // Genietete Federplatten für Vogelkörper
  const plates = (base, dark, hell) => canvasTex(256, 256, (g, w, h) => {
    g.drawImage(worn(base, dark).image, 0, 0); g.lineWidth = 2.5;
    for (let r = 9; r >= 0; r--) for (let c = -1; c < 9; c++) { const x = c * 32 + (r % 2) * 16 + 16, y = r * 28; g.strokeStyle = dark; g.globalAlpha = .85; g.beginPath(); g.arc(x, y, 17, .1, Math.PI - .1); g.stroke(); g.strokeStyle = hell; g.globalAlpha = .3; g.beginPath(); g.arc(x, y, 14.5, .3, Math.PI - .3); g.stroke(); }
    g.globalAlpha = 1;
  });
  // Mehrere Formen zu einer Geometrie verbinden: [geo, x, y, z, rx, ry, rz]. Spart Zeichenaufrufe.
  const merge = l => {
    const P = [], N = [], U = [], I = []; for (const [g, x = 0, y = 0, z = 0, a = 0, b = 0, c = 0] of l) {
      const o = P.length / 3; g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(a, b, c)), new T.Vector3(1, 1, 1)));
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); for (const i of g.index.array) I.push(i + o);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
  };
  const S = Math.sin, C = Math.cos;

  // Lichtfleck des Kamerablitzes (einmal für alle Fotografen)
  let blitzT = null; const BLITZ = () => blitzT = blitzT || canvasTex(64, 64, g => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, '#ffffff'); d.addColorStop(.25, '#fff4d0aa'); d.addColorStop(1, '#fff4d000'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });

  /* HAUER – Walross, eine laufende Dampforgel */
  function hauer() {
    const root = new T.Group(), p = {}, PI = Math.PI, R = Math.random;
    // Weiche Flecken und feine Falten statt grober Tarnflecken
    const blot = (g, w, h, n, c, a, z) => { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, q = z * (.4 + R()), d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, c); d.addColorStop(1, c + '00'); g.globalAlpha = R() * a; g.fillStyle = d; for (const o of [-w, 0, w]) g.setTransform(1, 0, 0, 1, o, 0), g.fillRect(x - q, y - q, q * 2, q * 2); g.setTransform(1, 0, 0, 1, 0, 0); } g.globalAlpha = 1; };
    const hide = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#85604f'; g.fillRect(0, 0, w, h); blot(g, w, h, 70, '#3d251e', .55, 60); blot(g, w, h, 50, '#b48a72', .4, 45);
      g.lineWidth = 1.6; for (let i = 0; i < 420; i++) { const x = R() * w, y = R() * h, a = R() * PI, q = 6 + R() * 13, u = C(a) * q, v = S(a) * q; g.strokeStyle = i % 3 ? '#3a221b' : '#b58d77'; g.globalAlpha = .08 + R() * .16; g.beginPath(); g.moveTo(x - u, y - v); g.quadraticCurveTo(x + v * .4, y - u * .4, x + u, y + v); g.stroke(); } g.globalAlpha = 1;
    });
    const boiler = canvasTex(1024, 512, (g, w, h) => {
      g.fillStyle = '#4b6b4b'; g.fillRect(0, 0, w, h); blot(g, w, h, 60, '#1c2b1e', .55, 90); blot(g, w, h, 30, '#7d9a72', .35, 70);
      // verblasstes Rautenband wie an einer Kirmesbude
      for (let i = 0; i < 24; i++) { const x = i * w / 24 + w / 48; g.fillStyle = i % 2 ? '#a3392c' : '#d8c390'; g.globalAlpha = .72; g.beginPath(); g.moveTo(x, 118); g.lineTo(x + 19, 146); g.lineTo(x, 174); g.lineTo(x - 19, 146); g.fill(); } g.strokeStyle = '#c9a55c'; g.lineWidth = 4; g.globalAlpha = .6; for (const y of [108, 184]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.globalAlpha = .7; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const x = i * 128 + 64; g.strokeStyle = '#17231a'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); for (let y = 12; y < h; y += 26) { g.fillStyle = '#17231a'; g.beginPath(); g.arc(x + 11, y + 1.5, 4.5, 0, 7); g.fill(); g.fillStyle = '#8fa584'; g.beginPath(); g.arc(x + 10, y, 3, 0, 7); g.fill(); } }
      blot(g, w, h, 40, '#5b2f18', .6, 34); for (let i = 0; i < 26; i++) { g.globalAlpha = .1 + R() * .2; g.fillStyle = '#4f2a16'; g.fillRect(R() * w, R() * h * .8, 2 + R() * 6, 30 + R() * 110); } g.globalAlpha = 1;
    });
    const green = new T.MeshStandardMaterial({ map: boiler, roughness: .55, metalness: .3 }), coat = new T.MeshStandardMaterial({ map: worn('#4a6848', '#26382a'), roughness: .8, metalness: .1 }), skin = new T.MeshStandardMaterial({ map: hide, roughness: .7 });
    const brass = mat(0xc4964a, .36, .6), dark = mat(0x1a1512, .85, .1), ivory = mat(0xe2d3ac, .4, .05), felt = mat(0x22342e, .85, 0), maw = new T.MeshStandardMaterial({ color: 0x4a1418, roughness: .5, side: 2 }), tongueM = mat(0xa8484e, .4, 0), padM = mat(0x2e1d18, .92, 0), iron = mat(0x2a2420, .6, .55);
    const eye = mat(0x331800, .3, 0, 0xff8a18, 3), glow = mat(0x1a0a04, .9, 0, 0xff5a14, 1);
    const flat = (g, x, y, z) => g.scale(x, y, z);
    // Orgelpfeife: Fuß im Ursprung, mit Kragen, Mundstück und dunkler Öffnung
    const pipe = (r, h) => merge([[cyl(r, r * .96, h * .82, 14), 0, h * .59], [cyl(r * .96, r * .4, h * .18, 14), 0, h * .09], [new T.TorusGeometry(r * 1.02, r * .16, 5, 14), 0, h, 0, PI / 2], [new T.TorusGeometry(r, r * .12, 5, 14), 0, h * .19, 0, PI / 2]]);
    const lip = (r, h) => merge([[flat(sph(r * .62, 10, 6), 1, .55, .4), 0, h * .27, r * .82], [cyl(r * .86, r * .86, .012, 14), 0, h + .002]]);

    // Beine mit Knien. Die Füße werden in anim() auf den Boden gerechnet.
    const L1 = .37, L2 = .35, FH = .13; p.hip = grp(root, 0, .77, 0);
    const thigh = merge([[sph(.2, 16, 10)], [cyl(.19, .145, .34, 16), 0, -.18]]), kneeG = merge([[sph(.135, 14, 10)], [cyl(.05, .05, .3, 10), 0, 0, 0, 0, 0, PI / 2]]), cap = flat(new T.SphereGeometry(.12, 14, 6, 0, PI * 2, 0, PI / 2), 1, .5, 1).rotateX(PI / 2);
    const shin = merge([[cyl(.13, .15, .28, 16), 0, -.17]]), boot = merge([[cyl(.165, .17, .13, 16), 0, .04], [tor(.165, .022, 18), 0, .1, 0, PI / 2], [flat(new T.SphereGeometry(.18, 18, 8, 0, PI * 2, 0, PI / 2), 1, 1.05, 1.5), 0, -.09, .09]]);
    const sole = merge([[flat(cyl(.195, .2, .045, 22), 1, 1, 1.48), 0, -.1075, .09], [flat(new T.SphereGeometry(.186, 16, 6, PI, PI, 0, .8).rotateX(PI / 2), 1, 1.06, 1.5), 0, -.088, .09]]);
    p.legs = [-1, 1].map(s => { const a = grp(p.hip, s * .3, 0, 0); a.rotation.order = 'ZXY'; add(a, thigh, coat); const b = grp(a, 0, -L1, 0); add(b, kneeG, dark); add(b, cap, brass, 0, 0, .1); add(b, shin, coat); const f = grp(b, 0, -L2, 0); add(f, boot, dark); add(f, sole, brass); return { a, b, f, s }; });

    // Kessel: glatte Bauchform, Naht nach hinten gedreht
    p.body = grp(p.hip, 0, -.12, 0);
    const prof = new T.SplineCurve([[.03, .0], [.4, .02], [.66, .2], [.775, .58], [.725, .96], [.52, 1.25], [.3, 1.37]].map(a => new T.Vector2(a[0], a[1]))).getPoints(26), rad = y => { const i = Math.max(1, prof.findIndex(q => q.y >= y)), a = prof[i - 1], b = prof[i]; return a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y); };
    add(p.body, new T.LatheGeometry(prof, 36).rotateY(PI), green);
    add(p.body, merge([...[.2, .98].map(y => [tor(rad(y) + .006, .03, 40), 0, y, 0, PI / 2]), [tor(.33, .045, 28), 0, 1.35, 0, PI / 2]]), brass);
    // Orgelfront mit Bogenrahmen, Glut dahinter und Tasten
    const arch = (w, h) => { const s = new T.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.absarc(0, h, w, 0, PI, false); s.lineTo(-w, 0); return s; }, fr = arch(.36, .34); fr.holes.push(arch(.3, .34));
    add(p.body, new T.ExtrudeGeometry(fr, { depth: .16, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 2, curveSegments: 14 }), brass, 0, .3, .67); add(p.body, new T.ShapeGeometry(arch(.31, .34), 14), dark, 0, .3, .755); p.glow = add(p.body, new T.ShapeGeometry(arch(.26, .3), 14), glow, 0, .33, .765);
    p.pipes = []; const lips = []; for (let i = 0; i < 6; i++) { const h = .32 + .24 * S((i + .5) / 6 * PI), g = grp(p.body, -.24 + i * .096, .36, .815); add(g, pipe(.04, h), brass); lips.push([lip(.04, h), -.24 + i * .096, .36, .815]); p.pipes.push(g); } add(p.body, merge(lips), dark);
    add(p.body, box(.8, .07, .2), dark, 0, .275, .78); const keyG = o => merge([...Array(5)].map((_, i) => [box(.062, .03, .13), -.306 + (i * 2 + o) * .068, 0, .065])); p.keys = [0, 1].map(o => add(p.body, keyG(o), ivory, 0, .325, .755));
    // Druckmesser: der Zeiger steigt, wenn er dich jagt
    const ga = grp(p.body, .475, 1.02, .53); ga.rotation.set(-.42, .72, 0, 'YXZ'); add(ga, merge([[cyl(.095, .095, .05, 22), 0, 0, 0, PI / 2], [tor(.095, .016, 22), 0, 0, .025]]), brass); add(ga, new T.CircleGeometry(.086, 22), ivory, 0, 0, .027); p.needle = grp(ga, 0, 0, .034); add(p.needle, box(.012, .075, .004), dark, 0, .03, 0); add(ga, new T.RingGeometry(.06, .08, 12, 1, -.9, .9), tongueM, 0, 0, .029);
    // Rückenorgel auf einer Windlade
    add(p.body, box(1.14, .17, .3), coat, 0, 1.0, -.62); add(p.body, merge([[box(1.2, .035, .34), 0, 1.09, -.62], [box(1.2, .035, .34), 0, .91, -.62], ...[-1, 1].flatMap(q => [[cyl(.035, .04, .34, 10), q * .4, .76, -.665, .1], [box(.11, .11, .035), q * .4, .6, -.676, 0, Math.atan2(q * .4, -.68)], [sph(.018, 8, 6), q * .43, .63, -.705], [sph(.018, 8, 6), q * .37, .57, -.705]])]), brass);
    // Feuerluke hinten: Glut zwischen den Schlitzen, Scharniere und Riegel
    const fb = grp(p.body, 0, .47, -rad(.47) - .03); fb.rotation.set(.22, PI, 0); add(fb, merge([[cyl(.2, .2, .05, 28), 0, 0, 0, PI / 2], ...[-1, 1].map(q => [cyl(.03, .03, .09, 10), -.21, q * .1, 0])]), iron);
    add(fb, merge([[tor(.2, .022, 30)], ...[...Array(8)].map((_, i) => [sph(.017, 8, 6), C(i * PI / 4) * .2, S(i * PI / 4) * .2, .02])]), brass, 0, 0, .025);
    add(fb, merge([-.1, -.035, .035, .1].map(x => [box(.032, .2 - Math.abs(x) * .6, .02), x, .02, .02])), glow, 0, 0, .02); add(fb, merge([[box(.08, .022, .03), .17, 0, .04], [cyl(.016, .016, .07, 8), .2, 0, .055, PI / 2]]), brass);
    p.back = []; for (let i = 0; i < 7; i++) { const h = .62 + .17 * (3 - Math.abs(i - 3)), g = grp(p.body, (i - 3) * .157, 1.1, -.64); g.rotation.x = -.1; add(g, pipe(.066, h), brass); add(g, lip(.066, h), dark, 0, 0, 0, 0, PI); if (i === 5) g.rotation.z = -.16; g.userData.h = h; p.back.push(g); }
    // Dampf: vier weiche Wolken, die aus den Pfeifen steigen
    const puffT = canvasTex(64, 64, g => { const d = g.createRadialGradient(32, 32, 2, 32, 32, 31); d.addColorStop(0, '#ffffffcc'); d.addColorStop(.5, '#ffffff55'); d.addColorStop(1, '#ffffff00'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
    p.breath = [-1, 1].map(i => { const q = new T.Sprite(new T.SpriteMaterial({ map: puffT, color: 0xc9d2d6, transparent: true, opacity: 0, depthWrite: false })); q.userData.s = i; return q; });
    p.puffs = [0, 1, 2, 3].map(i => { const q = new T.Sprite(new T.SpriteMaterial({ map: puffT, color: 0x9fb0b2, transparent: true, opacity: 0, depthWrite: false })); p.body.add(q); q.userData.b = p.back[[1, 4, 2, 6][i]]; return q; });

    // Arme: Schulterkappe, Ärmel, Ellbogenscharnier, Unterarm mit Manschette, Pranke
    const fing = [-1, 0, 1], fore = new T.LatheGeometry(new T.SplineCurve([[.095, -.5], [.115, -.42], [.155, -.24], [.15, -.08], [.1, 0]].map(a => new T.Vector2(a[0], a[1]))).getPoints(12), 18);
    // Pranke: Handballen mit Knöcheln und Lederpolster, drei Finger aus zwei Gliedern, Krallen in Messinghülsen. Die Finger krümmen sich als Ganzes.
    const palm = merge([[flat(sph(.19, 18, 12), .9, .84, .5), 0, -.13, 0], ...fing.map(i => [flat(sph(.058, 10, 8), 1, .8, .9), i * .1, -.245 + Math.abs(i) * .02, .032])]), pad = merge([[flat(sph(.13, 14, 8), 1, .82, .32), 0, -.15, -.07]]);
    const fin = g => fing.map(i => [g.clone().rotateZ(i * .16).translate(i * .1, Math.abs(i) * .02, 0)]), part = (...l) => fin(merge(l));
    const kn = .105, dl = .085, dA = -.42, dz = -S(dA) * dl, dy = -C(dA) * dl;
    const fingerG = merge(part([cyl(.05, .055, kn, 12).translate(0, -kn / 2, 0)], [flat(sph(.054, 12, 8), 1, 1, .9), 0, -kn, 0], [cyl(.04, .049, dl, 12).translate(0, -dl / 2, 0), 0, -kn, 0, dA]));
    const sheath = merge(part([cyl(.045, .041, .035, 12).translate(0, -dl * .8, 0), 0, -kn, 0, dA])), claw = merge(part([cone(.036, .15, 8).translate(0, .075, 0), 0, -kn + dy, dz, PI - .62]));
    p.arms = [-1, 1].map(s => {
      const a = grp(p.body, s * .74, 1.02, .05); add(a, sph(.19), brass); add(p.body, new T.SphereGeometry(.23, 20, 8, 0, PI * 2, 0, 1.1), coat, s * .735, 1.03, .05, 0, 0, -s * .35); add(p.body, new T.TorusGeometry(.205, .014, 6, 24), brass, s * (.735 + .036), 1.03 + .098, .05, PI / 2, -s * .35, 0); add(a, merge([[cyl(.13, .148, .42, 16), 0, -.27]]), coat);
      const f = grp(a, 0, -.56, 0); add(f, merge([[sph(.15, 16, 12)], [cyl(.06, .06, .33, 12), 0, 0, 0, 0, 0, PI / 2]]), brass); add(f, fore, skin, 0, -.04, 0); add(f, merge([[cyl(.118, .124, .08, 18), 0, -.5]]), dark);
      const h = grp(f, 0, -.53, 0); add(h, palm, skin); add(h, pad, padM); const g = grp(h, 0, -.27, .01); add(g, fingerG, skin); add(g, sheath, brass); add(g, claw, ivory); return { a, f, h, g, s };
    });

    // Hals aus Faltenbalg, Kopf sitzt weiter vorn, damit Zähne und Maul frei sind
    p.neck = grp(p.body, 0, 1.3, .02); p.neck.rotation.x = .5; add(p.body, new T.CircleGeometry(.33, 24), dark, 0, 1.352, 0, -PI / 2); add(p.neck, merge([0, 1, 2, 3].map(i => [tor(.235 - i * .012, .06, 24), 0, .04 + i * .075, 0, PI / 2])), dark);
    p.head = grp(p.body, 0, 1.52, .24); const H = p.head;
    add(H, sph(.4, 28, 20), skin, 0, .2, -.02, 0, 0, 0, 1, .95, .98);
    add(H, sph(.235, 22, 16), skin, -.155, .055, .33, 0, 0, 0, 1, .8, .9); add(H, sph(.235, 22, 16), skin, .155, .055, .33, 0, 0, 0, 1, .8, .9);
    add(H, flat(sph(.2, 16, 10), .95, .5, 1.1), skin, 0, .2, .3); p.nose = add(H, merge([[flat(sph(.095, 16, 10), 1.3, .8, .9), 0, .2, .5]]), dark); p.breath.forEach(q => H.add(q));
    // Offene Stelle am Hinterkopf: Messingplatte mit Nieten
    add(H, merge([[new T.SphereGeometry(.392, 14, 8, 2.35, 1.0, .75, .8), 0, .2, -.02], ...[[2.42, .85], [3.28, .85], [2.42, 1.46], [3.28, 1.46], [2.85, .85], [2.85, 1.46]].map(([f, h]) => [sph(.016, 8, 6), -.4 * C(f) * S(h), .2 + .39 * C(h), -.02 + .4 * S(f) * S(h)])]), brass, 0, .008, 0, 0, 0, 0, 1.018, .985, 1.0);
    // Schnurrhaare: gebogene Borsten
    const wh = []; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const c = i % 3, r = (i / 3) | 0, x = s * (.17 + c * .062), y = .03 - r * .055, z = .53 - c * .045 - r * .015, o = .09 + c * .05; wh.push([new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(x, y, z), new T.Vector3(x + s * o, y + .01 - r * .02, z + .07), new T.Vector3(x + s * o * 1.7, y - .13 - r * .03, z + .05)), 5, .0065, 4)]); } p.whisk = add(H, merge(wh), ivory);
    // Stoßzähne: gebogen, vor dem Bauch. Links gesplittert mit Messingring
    const tusk = (end, r) => {
      const c = new T.QuadraticBezierCurve3(new T.Vector3(0, .06, 0), new T.Vector3(0, -.24, .1), new T.Vector3(0, -.56, .03)), n = 12, cc = { getPoint: (u, v) => c.getPoint(u * end, v) }, q = new T.CatmullRomCurve3([...Array(n + 1)].map((_, i) => cc.getPoint(i / n))), g = new T.TubeGeometry(q, n, r, 12), P = g.attributes.position, m = new T.Vector3();
      for (let i = 0; i < P.count; i++) { const u = ((i / 13) | 0) / n; q.getPointAt(u, m); const z = Math.sqrt(1 - Math.pow(u * end, 1.7) * .985); P.setXYZ(i, m.x + (P.getX(i) - m.x) * z, m.y + (P.getY(i) - m.y) * z, m.z + (P.getZ(i) - m.z) * z); } g.computeVertexNormals(); return g;
    };
    add(H, tusk(1, .066), ivory, -.17, -.1, .42, 0, 0, -.06); add(H, merge([[tusk(.62, .066)], [cone(.05, .1, 6), .006, -.355, .05, PI + .22, 0, .12]]), ivory, .17, -.1, .42, 0, 0, .06); add(H, tor(.062, .015, 18), brass, .182, -.27, .478, PI / 2 + .1);
    // Maul: dunkelroter Rachen, Unterkiefer mit Zunge und Zähnen
    add(H, flat(sph(.2, 16, 12), 1, .75, 1.05), maw, 0, -.04, .22); add(H, merge([...Array(4)].map((_, i) => [cone(.022, .07, 6), -.075 + i * .05, -.135, .43, PI])), ivory);
    p.jaw = grp(H, 0, -.02, .06); add(p.jaw, new T.SphereGeometry(.235, 22, 10, 0, PI * 2, PI / 2, PI / 2), skin, 0, -.09, .19, 0, 0, 0, .92, .6, 1.02); add(p.jaw, new T.CircleGeometry(.225, 22).rotateX(-PI / 2), maw, 0, -.092, .19, 0, 0, 0, .94, 1, 1.02); p.tongue = add(p.jaw, flat(sph(.12, 14, 8), .9, .3, 1.35), tongueM, 0, -.085, .2);
    add(p.jaw, merge([...Array(7)].map((_, i) => { const a = (i - 3) * .3; return [cone(.022, .075, 6), S(a) * .185, -.065, .19 + C(a) * .205]; })), ivory);
    // Augen mit Pupille, Lid und schwerer Braue
    p.eyes = [-1, 1].map(s => {
      const e = grp(H, s * .19, .31, .3); e.rotation.y = s * .22; add(e, flat(sph(.112, 18, 12), 1, 1, .7), dark, 0, 0, -.005); const b = grp(e, 0, 0, .012); add(b, sph(.082, 20, 14), eye); add(b, flat(sph(.03, 12, 8), .8, 1.2, .5), dark, 0, 0, .074);
      const l = add(e, new T.SphereGeometry(.1, 20, 8, 0, PI * 2, 0, PI / 2), skin, 0, 0, .006); const br = add(e, merge([[flat(sph(.1, 14, 8), 1.35, .42, .75), 0, .1, .045]]), skin); return { e, b, l, br, s };
    });
    // Schaffnermütze mit Signalhorn
    p.cap = grp(H, .02, .5, -.04); p.cap.rotation.set(-.1, 0, -.09); add(p.cap, merge([[cyl(.31, .315, .1, 26), 0, .04], [cyl(.375, .31, .1, 26), 0, .135], [flat(sph(.375, 26, 8), 1, .16, 1), 0, .185]]), felt); add(p.cap, flat(sph(.3, 22, 8), .98, .09, .95), dark, 0, -.005, .13, .3); add(p.cap, merge([[tor(.316, .014, 28), 0, .07, 0, PI / 2], [flat(sph(.055, 12, 8), 1, 1, .4), 0, .115, .335]]), brass);
    p.horn = grp(p.cap, .15, .19, 0); p.horn.rotation.z = -.7; const hl = new T.LatheGeometry([[.022, 0], [.026, .12], [.04, .2], [.075, .27], [.13, .31]].map(a => new T.Vector2(a[0], a[1])), 18); add(p.horn, hl, new T.MeshStandardMaterial({ color: 0xc4964a, roughness: .36, metalness: .6, side: 2 })); add(p.horn, sph(.035, 10, 8), dark, 0, .19, 0);

    const v = new T.Vector3(), Q = new T.Quaternion(), QP = new T.Quaternion(), X = new T.Vector3(1, 0, 0);
    return { root, p, h: 2.6, face: 2.2, anim(t, o) {
      const k = o.scare || 0, al = o.alert, w = Math.min(1, o.move * 2) * (1 - k), st = o.step, s = S(st * PI), hit = Math.pow(Math.abs(S(st * PI)), 6) * w, br = S(t * 1.7);
      // Watschelgang: Gewicht auf das Standbein, Aufsetzen genau dann, wenn der Schritt zu hören ist
      p.hip.position.set(C(st * PI) * -.055 * w, .77 + (C(st * PI * 2) * .028 - .012) * w - k * .03, 0); p.hip.rotation.y = s * .16 * w;
      p.legs.forEach((l, i) => {
        const u = (((st + .5) / 2 + i / 2) % 1 + 1) % 1; let z, th, up = 0;
        if (u < .5) { const q = u * 2; z = .425 - .85 * q; th = q < .22 ? -.3 * (1 - q / .22) : q > .62 ? .6 * Math.pow((q - .62) / .38, 1.4) : 0; } else { const q = (u - .5) * 2, e = q * q * (3 - 2 * q); z = -.425 + .85 * e; th = .6 - .9 * e; up = S(q * PI) * .1; }
        z = z * w + (i ? -.03 : .05) * (1 - w) + (i ? -.12 : .1) * k; th *= w; const c = Math.abs(th), sn = S(c), cs = C(c), r = th > 0 ? .385 : .205;
        v.set(l.s * .3, r * sn + FH * cs + up * w, z + (th > 0 ? 1 : -1) * (r - r * cs + FH * sn)).sub(p.hip.position).applyQuaternion(Q.copy(p.hip.quaternion).invert()); v.x -= l.s * .3;
        const dn = Math.hypot(v.x, v.y), d = Math.min(L1 + L2 - .004, Math.hypot(dn, v.z)); l.a.rotation.z = Math.atan2(v.x, -v.y); l.a.rotation.x = Math.atan2(-v.z, dn) - Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)); l.b.rotation.x = PI - Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2));
        l.f.quaternion.copy(p.hip.quaternion).multiply(l.a.quaternion).multiply(l.b.quaternion).invert().multiply(QP.setFromAxisAngle(X, th));
      });
      p.body.rotation.set(.02 + .1 * al * (1 - k) + hit * .025, -s * .22 * w, C(st * PI) * .075 * w); p.body.scale.set(1 + br * .01 + hit * .012, 1 - hit * .018, 1 + br * .014 + hit * .012);
      p.arms.forEach(a => {
        const sw = a.s * s * .42 * w, j = S(t * 23 + a.s) * .07 * k; a.a.rotation.set((-.05 - sw) * (1 - al * .5) - al * .75 * (1 - k) - k * .5 + j, 0, a.s * (.17 + al * .1 * (1 - k) + k * .85));
        a.f.rotation.set(-.28 - Math.max(0, -sw) * .5 - al * .65 * (1 - k) + k * .5, 0, a.s * k * (2.05 + S(t * 19 + a.s) * .08)); a.h.rotation.set(-.12 - al * .35 - k * .3 + S(t * 1.3 + a.s) * .05, 0, 0); a.g.rotation.x = -.12 - al * .38 * (1 - k) - k * (.75 + S(t * 17 + a.s) * .12) - Math.max(0, -a.s * s) * .15 * w;
      });
      // Horchen: hält alle paar Sekunden den Kopf schief und schnuppert
      const c = (t % 7.5) / 2.4, li = c < 1 ? S(c * PI) * (1 - al) * (1 - k) : 0, sn2 = S(t * 15) * li;
      H.rotation.set(.04 - al * .06 - k * .12 - hit * .03, S(t * .6) * .3 * (1 - al) * (1 - li), S(t * .43) * .06 * (1 - k) + li * .3 + k * S(t * 40) * .06 - p.body.rotation.z * .7); p.nose.position.y = sn2 * .006; p.whisk.rotation.z = sn2 * .025 + k * S(t * 33) * .03;
      p.jaw.rotation.x = .03 + Math.max(0, S(t * 1.7)) * .03 + al * .2 * (1 - k) + k * (.72 + S(t * 27) * .1); p.tongue.rotation.x = -k * (.12 + S(t * 21) * .1);
      const bl = t % 4.3 < .14 ? 1 : 0; p.eyes.forEach(e => { e.l.rotation.x = bl && !k ? 1.2 : -.42 + al * .1 - k * .5 + li * .3; e.b.rotation.y = S(t * .6) * .25 * (1 - al) + li * e.s * .1; e.br.rotation.z = e.s * (.1 + al * .22 + k * .1); e.br.position.y = -al * .012 + k * .014 + li * .02; });
      p.horn.rotation.z = -.7 + S(t * 9) * .04 * al; p.horn.scale.setScalar(1 + Math.max(0, S(t * 9)) * .07 * al); p.cap.position.y = .5 + hit * .012 + k * (.05 + S(t * 36) * .015);
      const wind = Math.min(1, w * .6 + al); p.pipes.forEach((q, i) => q.scale.y = 1 + .05 * S(t * 6 + i * 1.3) * wind); p.keys.forEach((q, i) => q.rotation.x = Math.max(0, S(t * 6 + i * PI)) * .13 * wind); p.back.forEach((q, i) => { q.position.y = 1.1 + Math.max(0, S(t * 9 + i * 2)) * .014 * wind; });
      p.needle.rotation.z = 1.7 - al * 2.6 - k * .4 - w * .3 + S(t * 19) * .05 * (.4 + al);
      p.puffs.forEach((q, i) => { const e = ((t * (.28 + al * .22) + i * .25) % 1 + 1) % 1, b = q.userData.b, h = b.userData.h + .05 + e * .75; q.position.set(b.position.x - b.rotation.z * h + S(e * 5 + i) * .05, b.position.y + h, b.position.z - .1 * h - e * .15); q.scale.setScalar(.12 + e * .5); q.material.opacity = (.12 + wind * .2) * Math.min(1, e * 6) * (1 - e); });
      const bp = ((t * (.21 + al * .35) + li * .1) % 1 + 1) % 1, be = bp / .4; p.breath.forEach(q => { const e = Math.min(1, be), u = q.userData.s; q.position.set(u * (.05 + e * .07), .16 - e * .12, .6 + e * .3); q.scale.setScalar(.07 + e * .32); q.material.opacity = be < 1 ? (.2 + al * .15) * Math.min(1, be * 7) * (1 - e) * (1 - k) : 0; });
      eye.emissiveIntensity = 1.5 + al * .9 + k * .5; glow.emissiveIntensity = .5 + al * 1.1 + k * .6 + S(t * 3.1) * .12 + S(t * 7.7) * .08;
    } };
  }

  /* STELZ – Reiher aus Schirmstoff und Stahl, bewegt sich nur, wenn niemand hinsieht */
  function stelz() {
    const root = new T.Group(), p = {}, PI = Math.PI;
    const plate = new T.MeshStandardMaterial({ map: plates('#2d5d68', '#0d2229', '#7fb0b4'), roughness: .5, metalness: .4 }), petrol = new T.MeshStandardMaterial({ map: worn('#2d5d68', '#0d2229'), roughness: .5, metalness: .4 });
    const steel = mat(0x7a8288, .35, .85), dark = mat(0x0c0d10, .8), bone = mat(0xd9c9a4, .5), red = mat(0x9c2b27, .9, 0), eye = mat(0x222222, .2, 0, 0xc9dcff, 4);
    const cloth = c => new T.MeshStandardMaterial({ color: c, side: 2, roughness: .95, vertexColors: true }), cl = [cloth(0xd8c79f), cloth(0xa52f2a)], blue = cloth(0x3f7480);
    // Schirmbahn: oben schmal, unten zwei Bögen; zum Ansatz hin dunkler
    const panel = (w, h) => {
      const s = new T.Shape(); s.moveTo(-.02, 0); s.lineTo(-w, -h * .88); s.quadraticCurveTo(-w * .4, -h * .88, 0, -h); s.quadraticCurveTo(w * .4, -h * .88, w, -h * .88); s.lineTo(.02, 0);
      const g = new T.ShapeGeometry(s, 5), y = g.attributes.position, c = []; for (let i = 0; i < y.count; i++) { const v = .35 + .65 * Math.min(1, -y.getY(i) / h); c.push(v, v, v); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g.rotateY(PI / 2);
    };
    // Beine: Hüfte, Fersengelenk (knickt nach hinten wie beim Vogel), Fuß
    const L1 = .8, L2 = .79, HIP = 1.5; p.hip = grp(root, 0, HIP, 0);
    const thigh = merge([[cyl(.028, .024, .8, 10), 0, -.4], [cyl(.05, .034, .05, 10), 0, -.36], [cyl(.034, .046, .06, 10), 0, -.74]]), sleeve = merge([[sph(.1, 14, 10)], [cyl(.095, .045, .34, 12), 0, -.17]]);
    const knee = merge([[cyl(.062, .062, .07, 14), 0, 0, 0, 0, 0, PI / 2], [cyl(.03, .03, .1, 8), 0, 0, 0, 0, 0, PI / 2]]), shin = merge([[cyl(.022, .026, .78, 10), 0, -.4], [cyl(.036, .028, .1, 10), 0, -.09], [sph(.04, 10, 8), 0, -.77]]);
    const toe = (l, a) => [[cone(.026, l, 8), S(a) * l / 2, 0, C(a) * l / 2, PI / 2, 0, -a]], foot = merge([...toe(.4, 0), ...toe(.36, .55), ...toe(.36, -.55), ...toe(.24, PI), [sph(.045, 10, 8)], [sph(.03, 8, 6), 0, 0, .16], [sph(.028, 8, 6), .08, 0, .13], [sph(.028, 8, 6), -.08, 0, .13]]);
    p.legs = [-1, 1].map(s => {
      const a = grp(p.hip, s * .17, 0, 0); add(a, thigh, steel); add(a, sleeve, petrol);
      const b = grp(a, 0, -L1, 0); add(b, knee, petrol); add(b, shin, steel); const f = grp(b, 0, -L2, 0); add(f, foot, bone); return { a, b, f };
    });
    // Rumpf: Tropfenform, Brust vorn oben, Schwanz hinten unten
    p.body = grp(p.hip, 0, .2, 0); const tilt = grp(p.body); tilt.rotation.x = -.24;
    const cur = new T.SplineCurve([[.012, -.66], [.13, -.54], [.25, -.3], [.325, -.02], [.325, .2], [.25, .4], [.12, .51], [.004, .54]].map(a => new T.Vector2(a[0], a[1]))), pr = cur.getPoints(26), rad = z => { const i = pr.findIndex(q => q.y >= z), a = pr[i - 1], b = pr[i]; return a.x + (b.x - a.x) * (z - a.y) / (b.y - a.y); };
    add(tilt, new T.LatheGeometry(pr, 26).rotateX(PI / 2), plate);
    add(tilt, merge([-.4, -.16, .1, .34].map(z => [tor(rad(z) + .004, .013, 30), 0, 0, z])), steel);
    p.tail = grp(tilt, 0, .02, -.5); const tp = panel(.1, .52).rotateY(PI / 2).rotateX(PI / 2); for (let i = 0; i < 5; i++) { const q = add(p.tail, tp, i % 2 ? cl[1] : blue, 0, .012 * (2 - Math.abs(i - 2)), 0, 0, (i - 2) * .24); }
    // Flügel: sieben Schirmbahnen, jede in eigener Ebene, damit nichts flimmert
    const pan = panel(.14, .98), cov = panel(.13, .5), cane = merge([[cyl(.009, .006, 1.06, 6), 0, -.53], [sph(.015, 8, 6), 0, -1.06]]), hub = merge([[cyl(.075, .075, .1, 16), 0, 0, 0, 0, 0, PI / 2], [cyl(.035, .035, .16, 8), 0, 0, 0, 0, 0, PI / 2]]);
    p.wings = [-1, 1].map(s => {
      const w = grp(p.body, s * .315, .15, .16); add(w, hub, steel, s * .03);
      const ribs = [...Array(7)].map((_, i) => { const r = grp(w, s * (6 - i) * .013); add(r, pan, cl[i % 2]); add(r, cane, steel, s * .004); return r; }), covs = [...Array(4)].map((_, i) => { const r = grp(w, s * (.09 + (3 - i) * .012)); add(r, cov, i % 2 ? blue : cl[0]); return r; });
      return { w, ribs, covs, s };
    });
    p.neck = []; let par = grp(p.body, 0, .24, .33); add(par, merge([[cyl(.075, .16, .16, 16), 0, .03], [tor(.078, .016, 20), 0, .11, 0, PI / 2]]), steel);
    const ball = merge([[cyl(.069, .069, .05, 16)], [sph(.052, 12, 8)]]);
    for (let i = 0; i < 6; i++) { const n = grp(par, 0, i ? .21 : .06, 0); add(n, cyl(.055 - i * .004, .065 - i * .004, .2, 16), i % 2 ? steel : petrol, 0, .1, 0); add(n, ball, dark, 0, 0, 0, 0, 0, 0, 1.04 - i * .06); p.neck.push(n); par = n; }
    // Schal: Wulst und zwei Tuchteile, die über den Rücken fallen
    add(p.neck[2], merge([[tor(.08, .036), 0, .1, 0, PI / 2], [tor(.074, .032), 0, .15, 0, PI / 2 + .2], [sph(.05, 10, 8), .04, .1, -.08]]), red);
    // Schalenden: gewölbter Stoff statt flacher Bretter, unten Fransen. Sie hängen immer nach unten (anim rechnet die Halsneigung heraus)
    const redC = new T.MeshStandardMaterial({ color: 0x9c2b27, roughness: .92, side: 2 }), strip = (w, h, c) => { const g = new T.PlaneGeometry(w, h, 4, 6).translate(0, -h / 2, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / w * 2, y = -P.getY(i) / h; P.setZ(i, -c * x * x + S(y * 7 + x) * .006); P.setX(i, P.getX(i) * (1 + y * .12)); } g.computeVertexNormals(); return g; };
    p.scarf = grp(p.neck[2], .04, .1, -.1); add(p.scarf, strip(.1, .25, .022), redC); p.scarf2 = grp(p.scarf, 0, -.24, .004); add(p.scarf2, merge([[strip(.11, .28, .026)], ...[-2, -1, 0, 1, 2].map(i => [cyl(.006, .004, .05, 5), i * .026, -.305 + Math.abs(i) * .004, -.026 * (i * i / 4)])]), redC);
    p.head = grp(par, 0, .22, 0);
    add(p.head, sph(.15), petrol, 0, .04, .02, 0, 0, 0, .85, .85, 1.3); add(p.head, cyl(.055, .098, .13, 16), steel, 0, .02, .18, PI / 2); add(p.head, sph(.056, 14, 8), dark, 0, .02, .24, 0, 0, 0, 1, 1, .3);
    // Schnabel: Grat aus Stahl, Nasenschlitze, Gelenkbolzen am Unterschnabel. Ein Nietband läuft über den Schädel
    p.beakT = grp(p.head, 0, .03, .16); add(p.beakT, cone(.06, .8, 8), bone, 0, .015, .42, PI / 2, 0, 0, 1, 1, .7);
    add(p.beakT, merge([[box(.014, .01, .74), 0, .041, .4, .053], [cyl(.012, .012, .016, 8), 0, .062, .045, 0, 0, 0]]), steel); add(p.beakT, merge([-1, 1].map(q => [box(.005, .008, .07), q * .041, .022, .19, 0, q * .06])), dark);
    add(p.head, merge([[tor(.126, .008, 18, PI), 0, .04, -.03], ...[.35, .8, 1.25, 1.9, 2.35, 2.8].map(a => [sph(.011, 6, 5), C(a) * .13, .04 + S(a) * .13, -.03]), ...[-1, 1].flatMap(q => [[cyl(.024, .024, .02, 12), q * .088, 0, .15, 0, 0, PI / 2], [cyl(.01, .01, .03, 6), q * .092, 0, .15, 0, 0, PI / 2]])]), steel);
    p.beakB = grp(p.head, 0, 0, .15); add(p.beakB, cone(.05, .72, 8), bone, 0, -.02, .38, PI / 2, 0, 0, 1, 1, .5);
    add(p.beakB, merge([...Array(18)].map((_, j) => { const i = j >> 1, q = j % 2 ? 1 : -1; return [cone(.009, .045, 5), q * (.036 - i * .003), .004 - i * .001, .14 + i * .06]; })), steel);
    // Eine große Linse mit Lid und Blende, daneben eine leere Fassung mit losen Drähten
    p.lens = grp(p.head, .105, .07, .1); p.lens.rotation.y = .95; add(p.lens, merge([[cyl(.09, .075, .1, 20), 0, 0, 0, PI / 2], [tor(.088, .013, 24), 0, 0, .052]]), steel); add(p.lens, sph(.076), eye, 0, 0, .04, 0, 0, 0, 1, 1, .5);
    p.iris = add(p.lens, merge([[tor(.034, .006, 18), 0, 0, .068], [sph(.017, 10, 8), 0, 0, .072]]), dark); p.lid = add(p.lens, new T.SphereGeometry(.086, 20, 8, 0, PI * 2, 0, PI / 2), petrol, 0, 0, .035);
    // Blende aus sechs Lamellen: zieht sich bei Gefahr zusammen, im Schreckmoment bis auf ein Nadelloch
    const bG = new T.RingGeometry(.05, .074, 30, 1), bP = bG.attributes.position; p.blende = add(p.lens, bG, new T.MeshStandardMaterial({ color: 0x9aa0a6, roughness: .45, metalness: .35, map: canvasTex(128, 128, g => { g.fillStyle = '#4a4f55'; g.fillRect(0, 0, 128, 128); g.lineWidth = 2.5; for (let i = 0; i < 6; i++) { const a = i * PI / 3; g.strokeStyle = '#15171a'; g.beginPath(); g.moveTo(64 + C(a) * 30, 64 + S(a) * 30); g.quadraticCurveTo(64 + C(a + .5) * 52, 64 + S(a + .5) * 52, 64 + C(a + 1.1) * 66, 64 + S(a + 1.1) * 66); g.stroke(); g.strokeStyle = '#8a9096'; g.globalAlpha = .5; g.beginPath(); g.moveTo(64 + C(a + .06) * 31, 64 + S(a + .06) * 31); g.quadraticCurveTo(64 + C(a + .56) * 53, 64 + S(a + .56) * 53, 64 + C(a + 1.16) * 66, 64 + S(a + 1.16) * 66); g.stroke(); g.globalAlpha = 1; } }) }), 0, 0, .079);
    const blende = (r, w) => { for (let i = 0; i <= 30; i++) { const f = i / 30 * PI * 2, q = ((f - w) % (PI / 3) + PI / 3) % (PI / 3) - PI / 6, h = r * .866 / C(q); bP.setXY(i, C(f) * h, S(f) * h); } bP.needsUpdate = true; };
    const soc = grp(p.head, -.1, .07, .1); soc.rotation.y = -.95; add(soc, tor(.056, .014, 18), steel, 0, 0, .03); add(soc, sph(.054), dark, 0, 0, .005); add(soc, sph(.014, 8, 6), eye, 0, 0, .055); add(soc, merge([[cyl(.004, .004, .11, 5), .02, -.06, .05, .5, 0, .2], [cyl(.004, .004, .08, 5), -.02, -.05, .05, .7, 0, -.3]]), red);
    // Schopf: sitzt im Kopf und stellt sich auf
    // Schmuckfedern an der Brust: Stoffstreifen, die nur mit dem Schritt schwingen (steht er, hängen sie still)
    const leaf = (w, h) => { const g = new T.PlaneGeometry(w * 2, h, 2, 8).translate(0, -h / 2, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = -P.getY(i) / h; P.setX(i, P.getX(i) * (1 - u * .5 + S(u * PI) * .25)); P.setZ(i, -.16 * h * u * u + (u > .97 ? Math.abs(P.getX(i)) * -.8 : 0)); } g.computeVertexNormals(); return g; };
    p.plume = grp(p.body, 0, .235, .48); const pl = [[], []]; [-3, -2, -1, 0, 1, 2, 3].forEach(i => pl[i % 2 ? 1 : 0].push([leaf(.024, .3 + (3 - Math.abs(i)) * .045), i * .028, 0, -Math.abs(i) * .006, 0, i * .2, i * .1]));
    add(p.plume, merge(pl[0]), new T.MeshStandardMaterial({ color: 0xcdbd96, roughness: .95, side: 2 })); add(p.plume, merge(pl[1]), new T.MeshStandardMaterial({ color: 0x3f7480, roughness: .95, side: 2 }));
    const cf = cone(.02, .52, 6).translate(0, .26, 0); p.crest = [0, 1, 2, 3].map(i => add(p.head, cf, i % 2 ? red : dark, (i - 1.5) * .03, .125, -.06 - i * .012, 0, 0, 0, 1, 1 - Math.abs(i - 1.5) * .18, 1));
    const PLX = -.62;
    return { root, p, h: 3.2, face: 2.75, anim(t, o) {
      const k = o.scare || 0, st = o.step, al = o.alert, bob = S(st * PI * 2);
      // Die Beinhaltung hängt nur am Schrittzähler: Schaut jemand hin, erstarrt er mitten im Schritt.
      p.legs.forEach((l, i) => {
        const u = ((st / 2 + i / 2) % 1 + 1) % 1, sw = u < .5 ? 0 : (u - .5) * 2, e = sw * sw * (3 - 2 * sw), up = S(sw * PI);
        const z = u < .5 ? .4 - u * 1.6 : -.4 + e * .8, y = .03 + up * .42 - p.hip.position.y, d = Math.min(L1 + L2 - .002, Math.hypot(z, y)), f = Math.atan2(-z, -y);
        l.a.rotation.x = f + Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)); l.b.rotation.x = Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)) - PI; l.f.rotation.x = -l.a.rotation.x - l.b.rotation.x + up * .75;
      });
      p.body.rotation.z = S(st * PI) * .035; p.body.rotation.x = .1 * al + .05 * k; p.tail.rotation.x = bob * .05 - k * .5;
      const strike = al * .5 + k * .55; let sum = 0, s3 = 0;
      p.neck.forEach((n, i) => { n.rotation.x = (i < 2 ? -.32 : i < 4 ? .3 : .22) + strike * (i < 3 ? .42 : -.05) + bob * [.07, .04, 0, -.06, -.05, 0][i] * (1 - k); n.rotation.z = Math.sign(S(st * 2.3 + i)) * .05; sum += n.rotation.x; if (i < 3) s3 += n.rotation.x; });
      p.head.rotation.x = k ? .12 - sum - p.body.rotation.x : .1 - strike * .75; p.head.rotation.z = Math.round(S(st * .9) * 2) * .22 * (1 - k * .5) + k * S(t * 38) * .05;
      p.beakB.rotation.x = .04 + al * .16 + k * (.5 + S(t * 31) * .14); p.beakT.rotation.x = -k * .25;
      p.scarf.rotation.x = -s3 - p.body.rotation.x - .05 + S(t * 1.3) * .04 - k * .25; p.scarf2.rotation.x = -.35 + S(t * 1.3 - .8) * .07 - k * .3; p.scarf2.rotation.z = S(t * .9) * .08;
      p.plume.rotation.x = PLX - bob * .05 * (1 - k) - al * .12 - k * (.55 + S(t * 29) * .06); p.plume.rotation.z = S(st * PI) * .06;
      const bl = .052 - al * .016 - k * .017; if (Math.abs(bl - (p.blende.userData.r || 0)) > .0005) { p.blende.userData.r = bl; blende(bl, bl * 14); }
      p.lid.rotation.x = -.35 - al * .3 - k * .8; p.iris.scale.setScalar(1.25 - al * .35 - k * .3); p.iris.scale.z = 1; p.crest.forEach((c, i) => { c.rotation.x = -1.85 + al * .45 + k * .6 + i * .05; c.rotation.z = (1.5 - i) * (.05 + al * .1 + k * .22); });
      // Flügel: angelegt, bei Gefahr leicht offen, im Schreckmoment als Schirm aufgespannt
      p.wings.forEach(v => { v.w.rotation.y = -v.s * 1.3 * k; v.w.rotation.z = v.s * (.09 + al * .16 * (1 - k)); v.ribs.forEach((r, i) => r.rotation.x = .5 + i * (.115 + al * .05) + k * (.35 + i * .2) + bob * .008 * i); v.covs.forEach((r, i) => r.rotation.x = .55 + i * (.2 + al * .06) + k * (.4 + i * .36)); });
      eye.emissiveIntensity = 1.5 + k;
    } };
  }

  /* MOTTE – Zeltstoff-Motte, will ans Licht */
  function motte() {
    const root = new T.Group(), p = {}, PI = Math.PI, R = Math.random, V = (x, y, z) => new T.Vector3(x, y, z), col = c => new T.Color(c);
    const cream = col(0xa68d6e), pale = col(0xcbb694), plum = col(0x5d3a4d), deep = col(0x24141f), wood = col(0x4a3022), mauve = col(0x83596c);
    const furM = new T.MeshStandardMaterial({ vertexColors: true, side: 2, roughness: 1, metalness: 0 }), steel = mat(0x868b8c, .35, .8), dark = mat(0x18121a, .75, 0), maw = mat(0x4a1018, .5, 0), pink = mat(0x9a4450, .4, 0);
    // Fell: Grundkörper und viele weiche Strähnen in einer einzigen Geometrie (ein Zeichenaufruf)
    const fell = () => {
      const P = [], N = [], K = [], I = [], a = V(), q = V(), b = V();
      const F = {
        geo(g, c, x = 0, y = 0, z = 0) { const o = P.length / 3, ps = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < ps.count; i++) { P.push(ps.getX(i) + x, ps.getY(i) + y, ps.getZ(i) + z); N.push(n.getX(i), n.getY(i), n.getZ(i)); K.push(c.r, c.g, c.b); } for (const i of g.index.array) I.push(i + o); return F; },
        // Strähne: Wurzel, Flächennormale, Richtung, Länge, halbe Breite, Farbe Wurzel und Spitze
        t(r, n, d, l, w, c0, c1, sag = .25) {
          const o = P.length / 3, e = .82 + R() * .36; a.crossVectors(d, n).normalize(); b.copy(n).add(q.set(R() - .5, R() - .5, R() - .5).multiplyScalar(.5)).normalize();
          for (const [u, k] of [[0, -1], [0, 1], [.5, -.8], [.5, .8], [1, 0]]) { q.copy(r).addScaledVector(d, l * u).addScaledVector(a, w * k); P.push(q.x, q.y - sag * l * u * u, q.z); N.push(b.x, b.y, b.z); for (const f of ['r', 'g', 'b']) K.push((c0[f] + (c1[f] - c0[f]) * u) * e); }
          I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); return F;
        },
        // Strähnen gleichmäßig auf einem Ellipsoid; fn(Normale) liefert [Länge, Breite, Farbe, Farbe, Abstehen] oder nichts
        on(c, r, n, fn, down = V(0, -1, 0)) { for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, h = Math.sqrt(1 - y * y), f = i * 2.39996 + R() * .3, u = V(C(f) * h, y, S(f) * h), k = fn(u); if (!k) continue; const m = V(u.x / r.x, u.y / r.y, u.z / r.z).normalize(), d = down.clone().addScaledVector(m, -down.dot(m)); if (d.lengthSq() < .01) d.set(R() - .5, 0, R() - .5); d.normalize().add(q.set(R() - .5, 0, R() - .5).multiplyScalar(.5)).addScaledVector(m, k[4] || .5).normalize(); F.t(u.multiply(r).multiplyScalar(.97).add(c), m, d.clone(), k[0] * (.8 + R() * .4), k[1], k[2], k[3]); } return F; },
        get n() { return P.length / 3; },
        done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I); return g; }
      }; return F;
    };
    const ell = (r, a = 18, b = 12) => { const g = sph(1, a, b); g.scale(r.x, r.y, r.z); return g; };
    // Spitz zulaufender Haken entlang einer Kurve
    const hook = (pts, r, n = 9) => { const c = new T.CatmullRomCurve3(pts.map(a => V(...a))), g = new T.TubeGeometry(c, n, r, 7), P = g.attributes.position, m = V(); for (let i = 0; i < P.count; i++) { const u = ((i / 8) | 0) / n, z = Math.sqrt(1 - u * .985); c.getPointAt(u, m); P.setXYZ(i, m.x + (P.getX(i) - m.x) * z, m.y + (P.getY(i) - m.y) * z, m.z + (P.getZ(i) - m.z) * z); } g.computeVertexNormals(); return g; };

    // Brust mit dichtem Kragen
    p.body = grp(root, 0, 2.3, 0); const tr = V(.25, .28, .23), tc = V(0, .06, 0), tf = fell().geo(ell(tr), plum, 0, .06, 0).geo(sph(.14, 14, 10), deep, 0, .35, .06);
    tf.on(tc, tr, 1000, u => u.z > .1 && Math.abs(u.x) < .75 ? [.15, .0095, cream, pale, .4] : [.14, .01, plum, u.y > .2 && u.z > -.2 ? cream : mauve, .4]);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 92; i++) { const a = (i + k / 3 + R() * .4) / 92 * PI * 2, n = V(C(a), .45, S(a)).normalize(), r = .13 + k * .035; tf.t(V(C(a) * r, .34 - k * .045, .03 + S(a) * r), n, V(C(a), (S(a) > 0 ? .2 : .75) - k * .45 + R() * .25, S(a)).normalize(), .19 + R() * .08 - k * .02, .0115, k && S(a) > -.3 ? cream : plum, S(a) > -.2 ? pale : mauve, .35); }
    tf.on(V(0, .35, .06), V(.14, .14, .14), 170, u => u.z < .3 && u.y > -.5 ? [.1, .0095, plum, mauve, .35] : null); add(p.body, tf.done(), furM);
    // Hinterleib: sieben Glieder, die nacheinander schwingen
    p.abd = []; let q = grp(p.body, 0, -.12, -.03); [.215, .22, .21, .19, .16, .125, .085].forEach((r, i, l) => {
      const e = V(r, r * .62, r * .95), c = i % 2 ? cream : plum, c1 = i % 2 ? pale : mauve, f = fell().geo(ell(e, 16, 9), c); f.on(V(0, 0, 0), e, 70 + r * 900 | 0, u => u.y < .75 ? [.055 + r * .28, .0095, c, c1, .28] : null);
      if (i === 6) for (let k = 0; k < 26; k++) { const a = k * 2.4; f.t(V(C(a) * .04, -.03, S(a) * .04), V(C(a), 0, S(a)), V(C(a) * .35, -1, S(a) * .35).normalize(), .16 + R() * .06, .014, plum, pale, 0); }
      const g = grp(q, 0, i ? -(l[i - 1] + r) * .36 : -.06, 0); add(g, f.done(), furM); p.abd.push(g); q = g;
    });

    // Flügel: Stoffbahnen zwischen Zeltstangen. th/r: Winkel und Länge je Stange, bow: Wölbung der Vorderkante
    const wing = (ths, rs, bow, spots, B) => {
      const n = ths.length, D = PI / 180, lo = ths[0], hi = ths[n - 1], at = (i, f, u) => { const h = (ths[i] + (ths[Math.min(n - 1, i + 1)] - ths[i]) * f) * D, a = rs[Math.max(0, i - 1)], b = rs[i], c = rs[Math.min(n - 1, i + 1)], d = rs[Math.min(n - 1, i + 2)], r = (b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))) * (1 - .055 * S(f * PI)) * u, k = h + bow * (1 - u) * (h / D - lo) / (hi - lo); return [C(k) * r, S(k) * r]; };
      const sc = 400, X = x => (x - B[0]) * sc, Y = y => (B[3] - y) * sc, w = (B[2] - B[0]) * sc | 0, h = (B[3] - B[1]) * sc | 0;
      const tex = canvasTex(w, h, g => {
        const path = (i, a, b) => { g.beginPath(); for (let k = 0; k <= 12; k++) { const [x, y] = at(i, a, k / 12 * 1.02); g.lineTo(X(x), Y(y)); } for (let k = 0; k <= 8; k++) { const [x, y] = at(i, a + (b - a) * k / 8, 1.02); g.lineTo(X(x), Y(y)); } for (let k = 12; k >= 0; k--) { const [x, y] = at(i, b, k / 12 * 1.02); g.lineTo(X(x), Y(y)); } };
        const line = (u0, c, z, dash) => { g.strokeStyle = c; g.lineWidth = z; g.setLineDash(dash || []); g.beginPath(); for (let i = 0; i < n - 1; i++) for (let k = 0; k <= 8; k++) { const [x, y] = at(i, k / 8, u0); g.lineTo(X(x), Y(y)); } g.stroke(); g.setLineDash([]); };
        g.fillStyle = '#7a3450'; g.fillRect(0, 0, w, h); for (let i = 0; i < n - 1; i++) { path(i, 0, 1); g.fillStyle = i % 2 ? '#c9b48c' : '#74304a'; g.fill(); }
        // Webmuster, Stockflecken, zum Ansatz hin dunkler
        g.globalAlpha = .07; for (let i = 0; i < w + h; i += 4) { g.fillStyle = i % 8 ? '#000' : '#fff'; g.fillRect(i, 0, 1.5, h); g.fillRect(0, i, w, 1.5); }
        for (let i = 0; i < 70; i++) { const x = R() * w, y = R() * h, z = 14 + R() * 46, d = g.createRadialGradient(x, y, 0, x, y, z); d.addColorStop(0, '#2a1510'); d.addColorStop(1, '#2a151000'); g.globalAlpha = R() * .42; g.fillStyle = d; g.fillRect(x - z, y - z, z * 2, z * 2); } g.globalAlpha = 1;
        const d = g.createRadialGradient(X(0), Y(0), 10, X(0), Y(0), sc * .75); d.addColorStop(0, '#1c0c16ee'); d.addColorStop(1, '#1c0c1600'); g.fillStyle = d; g.fillRect(0, 0, w, h);
        // Saum mit Naht, Nähte neben den Stangen
        line(.985, '#2c1622', 34); line(.93, '#b98a4a', 5); line(.965, '#e6d5ae', 2.5, [9, 7]);
        for (let i = 1; i < n - 1; i++) for (const o of [.94, 1.06]) { g.strokeStyle = o < 1 ? '#1d0f17' : '#e6d5ae'; g.globalAlpha = .75; g.lineWidth = 2; g.setLineDash([8, 7]); g.beginPath(); for (let k = 2; k <= 11; k++) { const [x, y] = o < 1 ? at(i - 1, .93, k / 12) : at(i, .07, k / 12); g.lineTo(X(x), Y(y)); } g.stroke(); } g.setLineDash([]); g.globalAlpha = 1;
        // Augenflecken, Flicken und Mottenlöcher
        spots.forEach(([k, x, y, z]) => {
          g.save(); g.translate(X(x), Y(y)); if (k === 'eye') {
            for (const [r, c] of [[1.32, '#e6d5ae'], [1.2, '#20101b'], [.86, '#dd9c2c']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * PI * 2, e = z * r * (1 + (i % 2) * .035); g.lineTo(C(a) * e, S(a) * e); } g.fill(); }
            g.strokeStyle = '#6d3312'; g.lineWidth = 1.6; g.globalAlpha = .6; for (let i = 0; i < 54; i++) { const a = i / 54 * PI * 2, e = z * (.45 + R() * .16); g.beginPath(); g.moveTo(C(a) * e, S(a) * e); g.lineTo(C(a) * z * .84, S(a) * z * .84); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#150a12'; g.beginPath(); g.ellipse(0, 0, z * .24, z * .7, 0, 0, 7); g.fill(); g.fillStyle = '#f7ecd0'; g.beginPath(); g.ellipse(z * .34, -z * .36, z * .13, z * .09, -.6, 0, 7); g.fill();
          } else if (k === 'patch') { g.rotate(.3); g.fillStyle = '#6a7f74'; g.fillRect(-z, -z * .8, z * 2, z * 1.6); g.strokeStyle = '#1d0f17'; g.lineWidth = 3; for (let i = 0; i < 24; i++) { const s = i % 4, f = ((i >> 2) + .5) / 3 - 1, [a, b] = s < 2 ? [f * z, (s ? 1 : -1) * z * .8] : [(s === 2 ? 1 : -1) * z, f * z * .8]; g.beginPath(); g.moveTo(a - 5, b - 6); g.lineTo(a + 5, b + 6); g.stroke(); } }
          else { const o = [...Array(14)].map((_, i) => { const a = i / 14 * PI * 2, e = z * (.72 + R() * .42); return [C(a) * e, S(a) * e]; }), dr = m => { g.beginPath(); o.forEach(a => g.lineTo(a[0] * m, a[1] * m)); g.closePath(); g.fill(); }; g.fillStyle = '#2a1510'; dr(1.35); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; dr(1); }
          g.restore();
        });
      }); tex.anisotropy = 4;
      // Stoff als Gitter, damit er sich biegt. W: je Punkt [Biegung, Bauschen]
      const M = 9, K = 4, L = (n - 1) * K, P = [], U = [], W = [], I = []; for (let i = 0; i <= L; i++) for (let j = 0; j <= M; j++) { const a = Math.min(n - 2, i / K | 0), f = i / K - a, u = .03 + .97 * j / M, [x, y] = at(a, f, u); P.push(x, y, 0); U.push((x - B[0]) / (B[2] - B[0]), (y - B[1]) / (B[3] - B[1])); W.push(u * u, S(f * PI) * u); if (i < L && j < M) { const o = i * (M + 1) + j; I.push(o, o + 1, o + M + 1, o + 1, o + M + 2, o + M + 1); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
      // Stangen mit Hülsen und ausgefranster Saum
      const f = fell(), W2 = []; ths.forEach((_, i) => { const N = 10, a = Math.min(i, n - 2), e = i > a ? 1 : 0, c = [...Array(N + 1)].map((_, j) => V(...at(a, e, j / N * 1.03), 0)), t = new T.TubeGeometry(new T.CatmullRomCurve3(c), N, i === n - 1 ? .019 : .011, 6), A = t.attributes.position; f.geo(t, wood); for (let k = 0; k < A.count; k++) { const u = (k / 7 | 0) / N * 1.03; W2.push(u * u, 0); } });
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < 15; k++) { const u = (k + R()) / 15, [x, y] = at(i, u, .99), m = Math.hypot(x, y); f.t(V(x, y, 0), V(0, 0, 1), V(x / m + (R() - .5) * .7, y / m + (R() - .5) * .7, 0).normalize(), .035 + R() * .06, .007, plum, k % 3 ? plum : cream, .2); for (let v = 0; v < 5; v++) W2.push(1, S(u * PI)); }
      const g2 = f.done(), all = [[g, W], [g2, W2]]; all.forEach(([o]) => { o.computeBoundingSphere(); o.boundingSphere.radius += .5; });
      const m = new T.MeshStandardMaterial({ map: tex, side: 2, roughness: 1, metalness: 0, alphaTest: .5, emissive: 0x24161c, emissiveMap: tex });
      return { g, g2, m, bend(b, z) { for (const [o, w] of all) { const a = o.attributes.position; for (let i = 0; i < a.count; i++) a.array[i * 3 + 2] = w[i * 2] * b + w[i * 2 + 1] * z; a.needsUpdate = true; } g.computeVertexNormals(); } };
    };
    const WU = wing([-11, 2, 11, 27, 35, 41], [.98, 1.2, 1.42, 1.7, 1.86, 1.6], .5, [['eye', .99, .43, 60], ['hole', .62, -.02, 15], ['hole', 1.42, .72, 13], ['hole', 1.24, .86, 8], ['patch', .62, .36, 34]], [-.05, -.35, 1.75, 1.35]);
    const WL = wing([-92, -76, -58, -38, -16, 2], [.72, 1.12, 1.2, 1.08, 1.06, .9], .15, [['hole', .5, -.86, 19], ['hole', .66, -.72, 10], ['patch', .74, -.34, 30], ['hole', .9, -.2, 9]], [-.1, -1.3, 1.15, .2]);
    p.wings = [-1, 1].map(s => { const w = grp(p.body, s * .13, .14, -.15); w.scale.x = s; const a = grp(w), b = grp(w, 0, -.06, -.05); add(a, WU.g, WU.m); add(a, WU.g2, furM); add(b, WL.g, WL.m); add(b, WL.g2, furM); return { a, b }; });

    // Drei Beinpaare: vorn Greifarme, mittig gespreizt, hinten hängend
    const lf = fell().geo(cyl(.032, .02, .3, 8).translate(0, -.15, 0), deep).on(V(0, -.12, 0), V(.034, .14, .034), 70, () => [.07, .012, plum, cream, .35]).done(), shin = merge([[cyl(.017, .012, .34, 7), 0, -.17], [sph(.025, 8, 6)], ...[0, 1, 2].map(i => [cone(.006, .05, 4), 0, -.1 - i * .08, -.025, -2.1])]), claw = merge([[sph(.019, 8, 6)], [hook([[0, 0, 0], [.022, -.09, .035], [.012, -.17, .01], [.0, -.2, -.05]], .014)], [hook([[0, 0, 0], [-.03, -.07, .03], [-.03, -.13, .0], [-.02, -.15, -.045]], .012)]]);
    p.limbs = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = grp(p.body, s * (.15 - i * .015), -.02 - i * .075, .13 - i * .06); a.scale.setScalar(i === 1 ? .92 : 1); add(a, lf, furM); const b = grp(a, 0, -.29, 0); add(b, shin, dark); const c = grp(b, 0, -.335, 0); add(c, claw, steel); p.limbs.push({ a, b, c, s, i }); }

    // Kopf: kurzes Fell, um die Augen frei
    p.head = grp(p.body, 0, .42, .1); const H = p.head, hr = V(.17, .165, .155), ED = [-1, 1].map(s => V(s * .72, .16, .68).normalize()), hf = fell().geo(ell(hr), plum);
    hf.on(V(0, 0, 0), hr, 760, u => ED.some(e => e.dot(u) > .8) || (u.z > .5 && u.y < -.25 && u.y > -.85 && Math.abs(u.x) < .5) ? null : u.y > .35 ? [.1, .009, plum, u.z > .1 ? cream : mauve, .6] : u.z > 0 ? [.075, .0085, cream, pale, .45] : [.12, .0095, plum, mauve, .4], V(0, -.6, -.6).normalize());
    for (let i = 0; i < 34; i++) { const x = (R() - .5) * .13; hf.t(V(x, .15 - x * x * 3, .05 + R() * .05), V(0, .3, 1), V(x * 5 + (R() - .5) * .5, 1, .15 - R() * .5).normalize(), .1 + R() * .07, .012, cream, pale, .1); } add(H, hf.done(), furM);
    // Facettenaugen mit wandernder Pupille, dazu Stofflider
    const facT = canvasTex(256, 256, g => { g.fillStyle = '#010807'; g.fillRect(0, 0, 256, 256); const z = 7.4; for (let r = -1; r < 24; r++) for (let c = -1; c < 21; c++) { const x = c * z * 1.76 + (r % 2 ? z * .88 : 0), y = r * z * 1.52, d = Math.hypot((x - 128), (y - 128) * .82) / 128, k = d < .2 ? .02 : d < .3 ? .4 : Math.max(.05, 1.02 - Math.abs(d - .4) * 1.5); g.fillStyle = `rgb(${k * k * 120 | 0},${k * 232 | 0},${k * 186 | 0})`; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + S(i * PI / 3) * z * .9, y + C(i * PI / 3) * z * .9); g.fill(); } });
    const eye = new T.MeshStandardMaterial({ color: 0x0a1512, roughness: .12, metalness: 0, emissive: 0xffffff, emissiveMap: facT }), er = .108, eg = sph(er, 28, 20), eu = eg.attributes.uv, ep = eg.attributes.position; for (let i = 0; i < eu.count; i++) eu.setXY(i, .5 + ep.getX(i) / er / 2.05, .5 + ep.getY(i) / er / 2.05);
    const lidF = fell().geo(new T.SphereGeometry(.118, 20, 7, 0, PI * 2, 0, PI / 2), plum); for (let i = 0; i < 30; i++) { const a = (i + .5) / 30 * PI, x = C(a), z = S(a); lidF.t(V(x * .117, .004, z * .117), V(x, .3, z).normalize(), V(x * .8, -.35, z * .8).normalize(), .03 + R() * .012, .008, deep, cream, 0); } lidF.on(V(0, 0, 0), V(.118, .118, .118), 520, u => u.y > .06 && u.z > -.3 ? [.045, .007, plum, mauve, .16] : null, V(0, -.7, .5).normalize()); const lidG = lidF.done();
    p.eyes = [-1, 1].map(s => { const e = grp(H, s * .108, .026, .083); e.rotation.y = s * .42; add(e, tor(.104, .017, 24), dark, 0, 0, .012); const b = grp(e); add(b, eg, eye); const l = add(e, lidG, furM); return { e, b, l, s }; });
    // Gefiederte Fühler
    const sf = fell(), sc = new T.CatmullRomCurve3([V(0, 0, 0), V(.05, .2, .06), V(.14, .4, .07), V(.27, .54, .0)]); sf.geo(new T.TubeGeometry(sc, 12, .009, 5), deep); for (let i = 0; i < 27; i++) { const u = .1 + i / 27 * .9, c = sc.getPointAt(u), t = sc.getTangentAt(u), n = V(0, -.1, 1).normalize(), o = V().crossVectors(t, n).normalize(), l = .035 + .12 * S(Math.pow(u, .7) * PI * .93); for (const s of [-1, 1]) sf.t(c, n, o.clone().multiplyScalar(s).addScaledVector(t, .55).normalize(), l, .0075, plum, pale, 0); }
    const fg = sf.done(); p.ant = [-1, 1].map(s => { const f = grp(H, s * .06, .13, .05), g = add(f, fg, furM); g.scale.x = s; return { f, s }; });
    // Maul: Rachen, zwei Zangenpaare aus Zelthaken, Taster und Rollrüssel
    add(H, sph(.09, 16, 10), maw, 0, -.092, .103, 0, 0, 0, 1, .85, .75); add(H, merge([...Array(7)].map((_, i) => { const a = (i / 6 - .5) * 2.4; return [cone(.007, .04, 5), S(a) * .055, -.05 - C(a) * .01, .15, PI]; })), steel);
    const hg = [-1, 1].map(s => hook([[0, 0, 0], [s * .07, -.05, .035], [s * .065, -.13, .06], [-s * .008, -.185, .07]], .021)); p.jaws = []; for (const s of [-1, 1]) for (const k of [0, 1]) { const m = grp(H, s * (k ? .03 : .062), k ? -.055 : -.075, k ? .15 : .12); add(m, hg[s > 0 ? 1 : 0], k ? dark : steel, 0, 0, 0, 0, 0, 0, k ? .55 : 1); p.jaws.push({ m, s, k }); }
    const pf = fell().geo(ell(V(.026, .06, .03), 10, 8), plum, 0, -.04, 0).on(V(0, -.04, 0), V(.027, .062, .031), 60, () => [.055, .01, cream, pale, .45]).done(); p.palp = [-1, 1].map(s => { const m = grp(H, s * .085, -.095, .085); add(m, pf, furM); return { m, s }; });
    p.tongue = []; q = grp(H, 0, -.085, .15); for (let i = 0; i < 10; i++) { const n = grp(q, 0, i ? -.048 : 0, 0), r = .0165 - i * .0011; add(n, merge([[cyl(r, r * .93, .05, 8), 0, -.024], [sph(r * 1.12, 8, 6)]]), pink); p.tongue.push(n); q = n; }
    // Flügelstaub, der langsam herabrieselt
    const DN = 26, ds = [...Array(DN)].map(() => [R(), R(), R(), R()]), dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(DN * 3), 3)); p.dust = new T.Points(dg, new T.PointsMaterial({ color: 0xd9bd84, map: canvasTex(16, 16, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(8, 8, 6, 0, 7); g.fill(); }), size: .024, transparent: true, opacity: .55, depthWrite: false })); p.dust.frustumCulled = false; root.add(p.dust);
    p.eyes.forEach(e => e.l.castShadow = false); p.tongue.forEach(n => n.children[0].castShadow = false);
    //            Oberschenkel x, z   Schiene  Haken      vorn, mitte, hinten
    const REST = [[-.75, .3, -1.45, 1.75], [-.75, .7, -.35, .7], [.1, .4, .55, -.5]], GRAB = [[-1.25, .45, -.75, .75], [-1.15, .85, -.4, .8], [-.45, .75, -.3, .5]], SCARE = [[-1.0, 1.15, -1.15, .75], [-.7, 1.35, -.8, .9], [-.3, 1.0, -.4, .6]];
    let ks0 = -1, tl = -9; const sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
    return { root, p, h: 3, face: 2.72, anim(t, o) {
      const k = o.scare || 0, al = o.alert * (1 - k), mv = o.move * (1 - k), tw = S(t * 47) * .07 * k;
      // Schreckmoment in Stufen: se = Sekunden seit Beginn, wr = wie weit sich die Flügel schon um das Opfer schließen
      if (k > .3 && t - tl < .5) { if (ks0 < 0 || t < ks0) ks0 = t; } else ks0 = k > .3 ? t : -1; tl = t; const se = ks0 < 0 ? 0 : t - ks0, wr = sm((se - .12) / .55) * k * (Math.abs(k - .7) < .01 ? .3 : 1) /* beim Angriff einer gesteuerten Motte (scare .7) nur angedeutet, sonst sieht der Spieler nichts */, hol = sm(se / .18) * (1 - sm((se - .22) / .2)) * k;
      // Leerlauf: Alle elf Sekunden gleitet sie ein Stück mit ausgebreiteten Flügeln und sinkt dabei leicht
      const gw = t % 11 - 5, gl = gw > 0 && gw < 1.8 ? Math.min(1, S(gw / 1.8 * PI) * 1.7) * (1 - o.alert) * (1 - k) * (1 - o.move * .6) : 0;
      const ph = t * 12.5 + S(t * 2.3) * .5 * (1 - k), f = S(ph) * (1 - gl * .88), am = .62 + mv * .1 + al * .1;
      // Flügelschlag: Die Spitzen biegen sich gegen die Bewegung, die Hinterflügel folgen und bleiben immer dahinter
      const wa = (.18 - gl * .2 + f * am) * (1 - k) + (-.12 + hol * .3 - wr * .5 + tw) * k, wl = (1 - S(ph - .6)) * .11 * (1 - k) * (1 - gl * .8); p.wings.forEach(w => { w.a.rotation.set(-.05 - wr * .12, wa, C(ph) * .1 * (1 - k) * (1 - gl) + .1 * k + tw * .5 - wr * .1); w.b.rotation.set(-.05 + wr * .1, wa + .07 + wl + wr * .18, -C(ph) * .06 * (1 - k) * (1 - gl) + .12 * k); });
      const lag = C(ph) * -(1 - k) * (1 - gl * .8); WU.bend(lag * .3 - .1 + gl * .06 + k * (.28 + wr * .3) + tw, .05 - lag * .06 + wr * .05); WL.bend(lag * .2 - .1 + k * (.12 + wr * .2) + tw, .04 - lag * .05);
      p.body.position.set(S(t * .9) * .05 * (1 - k), 2.3 + S(t * 2.1) * .1 * (1 - k) - f * .035 * (1 - k) - gl * .07 + hol * .12, -hol * .1); p.body.rotation.set(.06 + mv * .3 + al * .1 - k * .12, S(t * .7) * .05 * (1 - k), S(t * 1.1) * .09 * (1 - k));
      p.abd.forEach((g, i) => { g.rotation.set((i ? .045 : .3) + mv * .03 - al * .05 + S(t * 2.1 - i * .5) * .035 - k * (.1 + S(t * 15 - i) * .03), 0, S(t * 1.6 - i * .55) * .045); });
      // Leerlauf: Alle paar Sekunden zieht sie einen Fühler durch die Vorderklaue
      const n = Math.floor(t / 9), c = (t % 9) / 2.6, cl = c < 1 ? S(c * PI) * (1 - o.alert) * (1 - k) : 0, cs = n % 2 ? 1 : -1, rub = S(t * 11) * cl;
      p.limbs.forEach(l => { const A = REST[l.i], G = GRAB[l.i], X = SCARE[l.i], v = j => (A[j] + (G[j] - A[j]) * al) * (1 - k) + X[j] * k, j = S(t * 3.1 + l.i * 1.9 + l.s) * .06 + S(t * 31 + l.i * 2 + l.s) * .05 * k, u = l.i === 0 && l.s === cs ? cl : 0; l.a.rotation.set(v(0) + j + mv * .25 - u * .95, 0, l.s * (v(1) - u * .1)); l.b.rotation.x = v(2) + S(t * 2.7 + l.i + l.s) * .07 - u * .15 + rub * .06 * (u ? 1 : 0); l.c.rotation.x = v(3) + S(t * 2.2 + l.i * 2) * .1 + al * S(t * 9 + l.i) * .15 - u * .5; });
      const look = S(t * .8) * .3 * (1 - o.alert) * (1 - cl); H.rotation.set(-p.body.rotation.x * .8 + S(t * 1.9) * .06 * (1 - k) + k * .05 + cl * .15, look + cl * cs * .12, S(t * .67) * .13 * (1 - k) + cl * cs * .22 + k * S(t * 37) * .06);
      p.ant.forEach(a => { const u = a.s === cs ? cl : 0; a.f.rotation.set(.12 + S(t * 1.7 + a.s) * .08 + al * (.25 + S(t * 26 + a.s) * .05) - k * .35 + u * .75 + mv * -.2, 0, a.s * (.05 - al * .12 - k * .3) + S(t * 1.3 + a.s * 2) * .05); });
      const bl = t % 5.1 < .16 ? 1 : 0; p.eyes.forEach(e => { e.l.rotation.x = bl && !k ? 1.15 : -.08 - o.alert * .28 + cl * .16 - k * .04 - hol * .3; e.e.rotation.z = -e.s * (-.14 + o.alert * .34 + k * .16); e.b.rotation.set(S(t * .53) * .1, -e.s * .24 + S(t * .8) * .28 * (1 - o.alert), 0); });
      p.jaws.forEach(j => { const w = .5 + .5 * S(t * (5 + al * 6) + j.k * 2); j.m.rotation.set(-.1 - k * .35, 0, j.s * (.04 + w * (.05 + al * .22) + k * (j.k ? .65 : .82) + k * S(t * 29 + j.k * 2) * .12)); }); p.palp.forEach(m => m.m.rotation.set(-.25 - k * .3 + S(t * 4 + m.s) * .08, 0, m.s * (.12 + al * .15 + k * .7)));
      // Rüssel: eingerollt; bei Gefahr tastet er, im Schreckmoment schnellt er vor
      // Im Schreckmoment rollt er sich ganz aus und zielt nach vorn aufs Gesicht des Opfers
      const uc = Math.max(k, al * .45), ex = sm((se - .05) / .35) * k; p.tongue.forEach((g, i) => { g.rotation.x = i ? (.62 + i * .075) * (1 - uc) + S(t * (5 + k * 14) - i * .75) * .16 * uc * (1 - ex * .55) - ex * (.012 + i * .006) : -1.05 - uc * .1 - ex * .22; g.rotation.z = i ? S(t * 3.3 - i * .6) * .09 * uc : 0; });
      // Flügelstaub: rieselt sonst herab, im Schreckmoment stäubt er in einer Wolke nach vorn ins Gesicht
      const a = dg.attributes.position.array, sk = k > .3 ? 1 : 0; ds.forEach((d, i) => { const x = (d[0] - .5) * 2.4; if (sk) { const u = Math.min(1, se * (.8 + d[3] * .9)), r = 1 - u * .8; a[i * 3] = x * r + S(t * 6 + i) * .04; a[i * 3 + 1] = 2.45 + (d[1] - .5) * 1.1 * r + u * .25; a[i * 3 + 2] = .05 + u * (.9 + d[2] * .6); return; } const u = (t * (.16 + d[3] * .12) + d[2]) % 1; a[i * 3] = x + S(t * 1.4 + i) * .07; a[i * 3 + 1] = 2.75 - d[1] * .7 - u * u * 1.7; a[i * 3 + 2] = -.15 - Math.abs(x) * wa * .3 + C(t + i) * .06; }); dg.attributes.position.needsUpdate = true; p.dust.visible = k < .1 || (sk && se < 1.6); p.dust.material.size = sk ? .03 : .024; p.dust.material.opacity = sk ? .7 * (1 - sm((se - .9) / .7)) : .55;
      eye.emissiveIntensity = .75 + o.alert * .35 + k * .3 + hol * .9 + S(t * 3) * .06;
    } };
  }

  /* PFENNIG – Kröten-Spardose, klaut den Strom */
  function pfennig() {
    const root = new T.Group(), p = {}, PI = Math.PI, R = Math.random, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), col = c => new T.Color(c), sst = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
    const COP = col(0xa9603a), HELL = col(0xe09a62), TIEF = col(0x43210f), PAT = col(0x3f8a72), BEIN = col(0xc9a06a), LED = col(0x8d5a34), GUM = col(0x1b1512);
    // Ein Material für alle Kupferteile: helle Gussflecken als Karte, die Farbe steckt in den Eckpunkten
    const grain = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#f2ece2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 520; i++) { const x = R() * w, y = R() * h, z = 1 + R() * R() * 20; g.globalAlpha = .05 + R() * .16; g.fillStyle = i % 3 ? '#5a4030' : i % 2 ? '#5f9c86' : '#fff'; for (const a of [-w, 0, w]) for (const b of [-h, 0, h]) { g.beginPath(); g.ellipse(x + a, y + b, z, z * (.5 + R() * .1), i, 0, 7); g.fill(); } }
      g.lineWidth = 1; for (let i = 0; i < 50; i++) { const x = R() * w, y = R() * h; g.globalAlpha = .25; g.strokeStyle = i % 2 ? '#3a2418' : '#fff'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R() * 26 - 13, y + R() * 26 - 13); g.stroke(); }
    }); grain.wrapS = grain.wrapT = T.RepeatWrapping;
    const cop = new T.MeshStandardMaterial({ map: grain, vertexColors: true, roughness: .5, metalness: .4 }), brass = mat(0xc99a44, .34, .65), steel = mat(0x59605d, .5, .7), dark = mat(0x0d0908, .9, 0), maw = new T.MeshStandardMaterial({ color: 0x4d1417, roughness: .5, side: 2 }), wet = mat(0x9c3842, .3, 0), ivory = mat(0xd8c69c, .4, .1);
    const nz = q => S(q.x * 9 + 1.3) * S(q.y * 11 + .4) * S(q.z * 8 + 2.1) + .5 * S(q.x * 23 + q.y * 17) * S(q.z * 21 - q.y * 9), mix = (a, b, u) => a.clone().lerp(b, u);
    // Patina sammelt sich in Mulden und unten, blankes Kupfer an den Höhen
    const metal = (q, n) => mix(mix(COP, HELL, sst(.35, 1, n.y) * .35), PAT, sst(.12, .5, nz(q)) * .75).lerp(TIEF, sst(-.1, -.9, n.y) * .45);
    // Baukasten: sammelt Flächen und Formen mit Farbe in einer Geometrie (ein Zeichenaufruf je bewegtem Teil)
    const kit = () => {
      const P = [], N = [], U = [], K = [], I = [], a = V(), b = V(), m4 = new T.Matrix4(); const put = (q, n, u, v, c) => { P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); U.push(u, v); K.push(c.r, c.g, c.b); };
      const F = {
        // Fläche f(u, v); die Normalen kommen aus der Fläche selbst, also keine sichtbare Naht
        surf(f, nu, nv, c, su = 2, sv = 2, inv = 0) {
          const o = P.length / 3, e = 1e-3; if (!inv) { const m = V(), L = []; for (let j = 1; j < 8; j++) for (let i = 0; i < 8; i++) { const u = (i + .5) / 8, w = j / 8; L.push([u, w, f(u, w)]); m.add(L[L.length - 1][2]); } m.divideScalar(L.length); let h = 0; for (const [u, w, q] of L) { a.copy(f(u + e, w)).sub(f(u - e, w)); b.copy(f(u, w + e)).sub(f(u, w - e)); h += V().crossVectors(b, a).normalize().dot(q.clone().sub(m)); } inv = h < 0 ? -1 : 1; } // nach außen drehen
           for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = Math.max(.004, Math.min(.996, j / nv)), q = f(u, j / nv); a.copy(f(u + e, v)).sub(f(u - e, v)); b.copy(f(u, v + e)).sub(f(u, v - e)); const n = V().crossVectors(b, a).multiplyScalar(inv).normalize(); put(q, n, ...(typeof su === 'function' ? su(q) : [u * su, v * sv]), typeof c === 'function' ? c(q, n, u, v) : c); if (i < nu && j < nv) { const s = o + j * (nu + 1) + i, t = s + nu + 1; inv > 0 ? I.push(s, t, s + 1, s + 1, t, t + 1) : I.push(s, s + 1, t, s + 1, t + 1, t); } } return F; },
        geo(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { return F.at(g, c, m4.compose(a.set(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), b.set(sx, sy, sz))); },
        at(g, c, m) { g = g.clone().applyMatrix4(m); const o = P.length / 3, A = g.attributes; for (let i = 0; i < A.position.count; i++) { const q = V().fromBufferAttribute(A.position, i), n = V().fromBufferAttribute(A.normal, i); put(q, n, A.uv.getX(i), A.uv.getY(i), typeof c === 'function' ? c(q, n) : c); } for (const i of g.index.array) I.push(i + o); return F; },
        done() { const g = new T.BufferGeometry(); [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', K, 3]].forEach(([k, d, n]) => g.setAttribute(k, new T.Float32BufferAttribute(d, n))); g.setIndex(I); return g; }
      }; return F;
    };
    const tube = (pts, r, n = 24, k = 6, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts, closed), n, r, k, closed), YU = V(0, 1, 0);
    // Knochen mit Muskelform: Kreisprofil entlang -y. pr: [Radius x, Radius z, Versatz z]
    const bone = (F, l, pr, c, n = 14) => F.surf((u, v) => { const i = Math.min(pr.length - 2, Math.floor(v * (pr.length - 1))), f = v * (pr.length - 1) - i, g = j => pr[Math.max(0, Math.min(pr.length - 1, j))], h = k => { const A = g(i - 1)[k], B = g(i)[k], D = g(i + 1)[k], E = g(i + 2)[k]; return B + .5 * f * (D - A + f * (2 * A - 5 * B + 4 * D - E + f * (3 * (B - D) + E - A))); }; const w = u * PI * 2; return V(-S(w) * Math.max(0, h(0)), -v * l, C(w) * Math.max(0, h(1)) + h(2)); }, n, 12, c, 1, 1);

    // Rumpf: Ringe von hinten nach vorn [z, Mitte y, Breite, oben, unten]. at() liefert Punkte auf der Haut, damit alles bündig sitzt
    p.body = grp(root, 0, .36, 0); const RG = [[-.575, -.07, 0, 0, 0], [-.54, -.07, .15, .125, .115], [-.42, -.05, .295, .25, .2], [-.22, -.015, .385, .325, .26], [0, -.01, .39, .32, .28], [.12, -.05, .33, .15, .255], [.19, -.115, .25, .07, .195], [.24, -.145, .145, .04, .115], [.255, -.15, 0, 0, 0]];
    const ring = (s, k) => { const x = Math.max(0, Math.min(.9999, s)) * 8, i = x | 0, f = x - i, g = j => RG[Math.max(0, Math.min(8, j))][k], A = g(i - 1), B = g(i), D = g(i + 1), E = g(i + 2), r = B + .5 * f * (D - A + f * (2 * A - 5 * B + 4 * D - E + f * (3 * (B - D) + E - A))); return k > 1 ? Math.max(0, r) : r; };
    const skin = (s, a) => { const c = C(a); return V(ring(s, 2) * S(a), ring(s, 1) + (c > 0 ? ring(s, 3) : ring(s, 4)) * c + .012 * nz(V(S(a), c, s * 4)) * S(Math.max(0, Math.min(1, s)) * PI) * sst(.96, .82, c), ring(s, 0)); }, nrm = (s, a) => V().crossVectors(skin(s + .002, a).sub(skin(s - .002, a)), skin(s, a + .002).sub(skin(s, a - .002))).normalize(), at = (s, a, h) => skin(s, a).addScaledVector(nrm(s, a), h);
    const frame = (s, a) => { const y = nrm(s, a), x = V().crossVectors(y, V(0, 0, 1)).normalize(); return new T.Matrix4().makeBasis(x, y, V().crossVectors(x, y)).setPosition(at(s, a, 0)); };
    const B = kit(); B.surf((u, v) => skin(v, (u - .5) * 2 * PI), 38, 28, (q, n, u) => { const a = Math.abs(u - .5) * 2 * PI; return mix(metal(q, n), BEIN, sst(1.6, 2.0, a + nz(q) * .25)); }, 3, 2);
    const wart = sph(1, 10, 6), wc = (q, n) => mix(metal(q, n), HELL, .25 + sst(.2, .9, n.y) * .4); // Warzen: große auf dem Rücken, kleine zur Seite hin
    for (let i = 0; i < 58; i++) { const s = .16 + ((i * .618) % 1) * .5, a = (i % 2 ? 1 : -1) * (.36 + ((i * .387) % 1) * 1.15), r = (.012 + ((i * .271) % 1) * .024) * (1.25 - Math.abs(a) * .4); B.at(wart, wc, frame(s, a).multiply(new T.Matrix4().makeScale(r, r * .72, r * 1.1))); }
    B.geo(tube([...Array(9)].map((_, i) => at(.1 + i * .0195, 0, .001)), .0075, 24), mix(COP, TIEF, .45)); add(p.body, B.done(), cop);
    // Münzschlitz: gebogenes Schild, das der Rückenform folgt, Schrauben an den Enden
    const SM = .352, SL = .092, pad = (w, l, h) => (u, v) => { const k = (v - .5) * 2, b = w * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k), 6)), .5); return at(SM + k * l, (u - .5) * 2 * b, h); };
    const plate = kit().surf(pad(.17, SL, .009), 8, 16, COP, 1, 1, 1).geo(tube([...Array(28)].map((_, i) => { const w = i / 28 * PI * 2, c = C(w), s = S(w); return at(SM + SL * Math.sign(c) * Math.pow(Math.abs(c), .45), .17 * Math.sign(s) * Math.pow(Math.abs(s), .45), .007); }), .009, 56, 6, true), COP); for (const k of [-1, 1]) plate.at(sph(.013, 9, 6), COP, frame(SM + k * SL * .82, 0).multiply(new T.Matrix4().makeTranslation(0, .009, 0).scale(V(1, .5, 1))));
    add(p.body, plate.done(), brass); add(p.body, kit().surf(pad(.034, SL * .68, .015), 4, 14, GUM, 1, 1, 1).done(), dark);
    // Schloss an der Brust und Schlüssel am Rücken
    const lock = add(p.body, merge([[cyl(.052, .06, .03, 20)], [tor(.05, .008, 20), 0, .014, 0, PI / 2]]), mat(0x86642c, .5, .5)), hole = add(p.body, merge([[cyl(.013, .013, .008, 10), 0, .014, .008], [box(.012, .008, .032), 0, .014, -.01]]), dark); for (const m of [lock, hole]) { const g = frame(.85, PI); g.decompose(m.position, m.quaternion, m.scale); }
    add(p.body, merge([[cyl(.075, .085, .03, 22), 0, 0, 0, PI / 2], ...[0, 1, 2, 3].map(i => [sph(.012, 8, 6), .057 * C(i * PI / 2 + .8), .057 * S(i * PI / 2 + .8), -.018])]), brass, 0, -.055, -.553, .06);
    p.key = grp(p.body, 0, -.055, -.56); add(p.key, merge([[cyl(.017, .02, .15, 12), 0, 0, -.07, PI / 2], [tor(.022, .009, 14), 0, 0, -.035], [tor(.058, .015, 22), .07, 0, -.165, PI / 2 - PI / 2], [tor(.058, .015, 22), -.07, 0, -.165], [box(.05, .05, .022), 0, 0, -.155]]), steel);

    // Kopf: Ober- und Unterkiefer teilen sich eine Maullinie, die zu den Winkeln hin abfällt
    p.head = grp(p.body, 0, .1, .08); const OZ = .1, lip = z => -.035 + .06 * sst(-.1, .5, z), out = (f, k) => { const s = S(f), c = C(f); return [.385 * k * Math.sign(s) * Math.pow(Math.abs(s), .86), OZ + k * (c > 0 ? .43 : .25) * Math.sign(c) * Math.pow(Math.abs(c), .92)]; };
    const dome = (k, H, e, pw) => (u, v) => { const t = v * PI / 2, [x, z] = out((u - .5) * 2 * PI + PI, k * Math.pow(Math.max(0, C(t)), pw)); return V(x, lip(z) + H(z) * Math.pow(S(t), e), z); };
    const HU = z => .27 - .15 * sst(.12, .5, z) - .05 * sst(-.02, -.2, z), HJ = z => -(.135 - .05 * sst(.2, .5, z)); p.up = grp(p.head); p.jaw = grp(p.head);
    const crown = (q, n) => mix(metal(q, n), HELL, sst(.3, .5, q.z) * .3), chin = (q, n) => mix(mix(BEIN, LED, sst(.1, .7, nz(q)) * .6), COP, sst(-.045, .0, q.y - lip(q.z)) * .7), rim = (k, dy, a = 2.35) => [...Array(31)].map((_, i) => { const [x, z] = out((i / 15 - 1) * a, k); return V(x, lip(z) + dy, z); });
    const nose = (() => { const f = dome(1, HU, .82, .62); let b = null, m = 9; for (let i = 0; i < 24; i++) for (let j = 0; j < 60; j++) { const q = f(.5 + .5 * ((i / 23) - .5) + .5, .2 + j / 75), w = Math.hypot(q.x - .068, q.z - .43); if (w < m) m = w, b = q; } return b; })(); // Punkt auf der Schnauze
    const HK = kit().surf(dome(1, HU, .82, .62), 44, 18, crown, q => [q.x * 2.3, (q.z - q.y * .9) * 2.3]).geo(tube(rim(1.0, .006), .0145, 48, 6), mix(COP, HELL, .35));
    for (const s of [-1, 1]) { // Augenwülste, Ohrdrüsen, Nasenlöcher, Wangenwarzen
      HK.geo(new T.SphereGeometry(.125, 20, 9, 0, PI * 2, 0, PI * .56), metal, s * .205, .205, .12, 0, 0, 0, 1.0, .95, 1.05).geo(new T.SphereGeometry(.075, 16, 7, 0, PI * 2, 0, PI * .55), wc, s * .262, .165, -.055, .25, s * .45, s * -.55, .72, .62, 1.55).geo(new T.TorusGeometry(.016, .0085, 7, 14), wc, s * nose.x, nose.y + .002, nose.z, -.95, s * .3, 0);
      for (let i = 0; i < 9; i++) { const [x, z] = out(s * (.75 + i * .155), .985), r = .011 + ((i * .37) % 1) * .011; HK.geo(wart, wc, x, lip(z) + .05 + ((i * .61) % 1) * .035, z, 0, 0, 0, r); }
    }
    for (let i = 0; i < 9; i++) HK.geo(wart, wc, ((i * .618) % 1 - .5) * .15, .235 + .004 * (i % 2) - i * .0125, .1 + i * .032, 0, 0, 0, .01 + (i % 3) * .004); add(p.up, HK.done(), cop);
    const teeth = (k, dy, d, n) => merge([...Array(n)].map((_, i) => { const f = (i / (n - 1) - .5) * 3.3, [x, z] = out(f, k); return [cone(.0135, .05 + (i % 2) * .012, 6), x, lip(z) + dy, z, d > 0 ? 0 : PI]; }));
    add(p.up, kit().surf(dome(.955, z => HU(z) * .46, .7, .6), 26, 8, COP).done(), maw); add(p.up, teeth(.925, -.012, -1, 19), ivory); add(p.up, merge([-1, 1].map(s => [sph(.0125, 8, 6), s * nose.x, nose.y - .003, nose.z])), dark);
    add(p.jaw, kit().surf(dome(.985, HJ, .75, .62), 40, 12, chin, 3, 1).geo(tube(rim(.985, -.006), .0135, 48, 6), mix(BEIN, COP, .55)).done(), cop); add(p.jaw, kit().surf(dome(.94, z => HJ(z) * .72, .7, .6), 26, 8, COP).done(), maw); add(p.jaw, teeth(.895, .006, 1, 18), ivory);
    p.throat = add(p.head, sph(1, 22, 16), maw, 0, .03, .0, 0, 0, 0, .335, .165, .15); add(p.throat, sph(1, 26, 18), new T.MeshBasicMaterial({ color: 0x070203 }), 0, .12, .8, 0, 0, 0, .3, .3, .27); add(p.head, sph(1, 20, 12), mat(0x2a1710, .85, 0), 0, .07, -.07, 0, 0, 0, .315, .165, .16); add(p.head, merge([-1, 1].map(s => [cyl(.042, .042, .05, 16), s * .36, -.015, -.01, 0, 0, PI / 2])), brass); add(p.head, merge([-1, 1].map(s => [box(.012, .05, .011), s * .3825, -.015, -.01, .6])), dark);
    // Schallblase unter dem Kinn: bläht sich beim Quaken
    p.sac = grp(p.jaw, 0, -.17, .13); add(p.sac, kit().geo(sph(1, 24, 16), (q, n) => mix(mix(BEIN, HELL, .35), LED, .5 + .5 * S(Math.atan2(q.x, q.z) * 9) * .5)).done(), cop, 0, 0, 0, 0, 0, 0, .25, .078, .2);
    // Zunge: ein durchgehender Schlauch, der in anim() gelegt wird. Vorn klebt die Münze
    const TN = 14, TK = 12, tg = new T.BufferGeometry(), tp = new Float32Array((TN + 1) * (TK + 1) * 3), ti = []; tg.setAttribute('position', new T.BufferAttribute(tp, 3)); for (let i = 0; i < TN; i++) for (let j = 0; j < TK; j++) { const s = i * (TK + 1) + j, t = s + TK + 1; ti.push(s, s + 1, t, s + 1, t + 1, t); } tg.setIndex(ti); p.tongue = add(p.jaw, tg, wet); p.tongue.frustumCulled = false;
    const coinT = canvasTex(128, 128, g => { g.fillStyle = '#d8a93c'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#6b4710'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 49, 0, 7); g.stroke(); g.fillStyle = '#6b4710'; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(64 + C(i * PI / 15) * 55, 64 + S(i * PI / 15) * 55, 2, 0, 7); g.fill(); } g.font = '700 64px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 64, 60); g.lineWidth = 4; for (const s of [-1, 1]) { g.beginPath(); g.arc(64, 64, 38, PI / 2 + s * .25, PI / 2 + s * 1.5, s < 0); g.stroke(); } });
    const gold = mat(0xe0b040, .3, .75, 0x4a3000, .6); p.coin = grp(p.jaw); add(p.coin, merge([[cyl(.082, .082, .015, 30)], [new T.TorusGeometry(.079, .009, 6, 30), 0, .003, 0, PI / 2], [new T.TorusGeometry(.079, .009, 6, 30), 0, -.003, 0, PI / 2]]), gold); add(p.coin, merge([[new T.CircleGeometry(.074, 26), 0, .0085, 0, -PI / 2], [new T.CircleGeometry(.074, 26), 0, -.0085, 0, PI / 2]]), new T.MeshStandardMaterial({ map: coinT, roughness: .35, metalness: .5, emissive: 0x3a2600, emissiveMap: coinT }));

    // Augen: Iris wie eine geriffelte Münze, liegende Pupille, schwere Lider
    const irisT = canvasTex(256, 256, g => {
      g.fillStyle = '#140a04'; g.fillRect(0, 0, 256, 256); const d = g.createRadialGradient(128, 128, 14, 128, 128, 96); d.addColorStop(0, '#ffdf7a'); d.addColorStop(.55, '#e2a126'); d.addColorStop(1, '#8a4a0c'); g.fillStyle = d; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.fill();
      for (let i = 0; i < 190; i++) { const a = R() * 7, r = 34 + R() * 26; g.globalAlpha = .1 + R() * .35; g.strokeStyle = i % 2 ? '#5c2c06' : '#fff0a8'; g.lineWidth = .8 + R() * 1.4; g.beginPath(); g.moveTo(128 + C(a) * r, 128 + S(a) * r); g.lineTo(128 + C(a + .1) * (r + 14 + R() * 24), 128 + S(a + .1) * (r + 14 + R() * 24)); g.stroke(); } g.globalAlpha = 1;
      g.strokeStyle = '#6b3507'; g.lineWidth = 7; g.setLineDash([5, 4]); g.beginPath(); g.arc(128, 128, 91, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = '#ffe9a0'; g.beginPath(); g.ellipse(128, 128, 66, 29, 0, 0, 7); g.fill(); g.fillStyle = '#080403'; g.beginPath(); g.ellipse(128, 128, 61, 24, 0, 0, 7); g.fill();
    });
    const eye = new T.MeshStandardMaterial({ map: irisT, roughness: .12, metalness: 0, emissive: 0xffffff, emissiveMap: irisT, emissiveIntensity: .5 }), eg = sph(.1, 26, 18), eu = eg.attributes.uv, ep = eg.attributes.position; for (let i = 0; i < eu.count; i++) eu.setXY(i, ep.getZ(i) < 0 ? .01 : .5 + ep.getX(i) / .215, ep.getZ(i) < 0 ? .01 : .5 + ep.getY(i) / .215);
    const lidU = kit().geo(new T.SphereGeometry(.108, 24, 9, 0, PI * 2, 0, PI / 2), metal).geo(new T.TorusGeometry(.107, .011, 7, 26, PI), mix(COP, TIEF, .35), 0, 0, 0, PI / 2).done(), lidL = kit().geo(new T.SphereGeometry(.106, 24, 9, 0, PI * 2, PI / 2, PI / 2), metal).geo(new T.TorusGeometry(.105, .009, 7, 26, PI), mix(BEIN, COP, .5), 0, 0, 0, PI / 2).done();
    p.eyes = [-1, 1].map(s => { const e = grp(p.up, s * .215, .222, .148); e.rotation.set(-.08, s * .5, 0); const b = add(e, eg, eye), l = add(e, lidU, cop), d = add(e, lidL, cop); return { e, b, l, d, s }; });

    // Gliedmaßen: zwei Knochen und ein Fuß, Ziele werden in anim() gerechnet
    const toes = (l, r, web) => { // l: [Winkel, Länge]
      const F = kit(), tip = l.map(([a, q]) => V(S(a) * q, 0, C(a) * q)), by = -.0;
      l.forEach(([a, q], i) => { const m = V(S(a) * q * .5, r * 1.5, C(a) * q * .5); F.geo(tube([V(0, r * 1.2, 0), m, V(tip[i].x * .93, r * .75, tip[i].z * .93)], r, 8, 7), metal).geo(sph(r * 1.0, 8, 6), wc, m.x, m.y, m.z, 0, 0, 0, 1.15).geo(sph(r * 1.55, 10, 7), mix(GUM, COP, .22), tip[i].x, r * .8, tip[i].z, 0, a, 0, 1, .52, 1.25); });
      F.geo(sph(r * 2.3, 12, 8), metal, 0, r * 1.3, .01, 0, 0, 0, 1.15, .62, 1.3); if (web) for (let i = 0; i < l.length - 1; i++) for (const inv of [1, -1]) F.surf((u, v) => { const a = tip[i], b = tip[i + 1], k = v * (.86 - .3 * S(u * PI)); return V((a.x + (b.x - a.x) * u) * k, r * .8 - S(u * PI) * r * .45 + inv * .0015 * -1 + S(v * PI) * r * .3, (a.z + (b.z - a.z) * u) * k); }, 6, 5, mix(LED, PAT, .3), 1, 1, inv); return F;
    };
    const limb = (s, hip, L1, L2, up1, lo, joint, foot) => { const a = grp(p.body, s * hip[0], hip[1], hip[2]); add(a, up1, cop); const b = grp(a, 0, -L1, 0); add(b, lo, cop); add(b, joint, steel); const f = grp(b, 0, -L2, 0); const m = add(f, foot, cop); m.scale.x = 1; return { a, b, f, s, L1, L2, hip: V(s * hip[0], hip[1], hip[2]), k: V(), q: new T.Quaternion() }; };
    const HL1 = .29, HL2 = .285, AL1 = .175, AL2 = .175, FH = .058, AH = .048;
    const thigh = kit(); bone(thigh, HL1 + .03, [[0, 0, 0], [.105, .125, 0], [.125, .15, -.005], [.098, .115, 0], [.06, .066, 0], [0, 0, 0]], metal, 18); for (let i = 0; i < 12; i++) { const y = .05 + (i * .618 % 1) * .13, a = i * 2.4, w = .92 + .2 * S(y * 15); thigh.geo(wart, wc, S(a) * .108 * w, -y - .02, C(a) * .13 * w, 0, 0, 0, .011 + (i % 3) * .004); } const TH = thigh.done();
    const shank = kit(); bone(shank, HL2, [[.03, .03, 0], [.052, .06, -.008], [.056, .066, -.014], [.042, .046, -.006], [.032, .034, 0], [.03, .03, 0]], metal); const SH = shank.done(), KN = merge([[cyl(.038, .038, .054, 16), 0, 0, 0, 0, 0, PI / 2], [cyl(.018, .018, .064, 8), 0, 0, 0, 0, 0, PI / 2], [cyl(.026, .026, .06, 12), 0, -HL2, 0, 0, 0, PI / 2]]);
    const FT = [-1, 1].map(s => toes([[-.62, .2], [-.3, .27], [.02, .31], [.34, .27], [.7, .19]].map(([a, l]) => [a * s, l]).sort((a, b) => a[0] - b[0]), .0165, 1).geo(cyl(.024, .032, .05, 10), metal, 0, FH - .02, 0).done().translate(0, -FH, 0));
    const uarm = kit(); bone(uarm, AL1 + .02, [[0, 0, 0], [.072, .078, 0], [.07, .076, 0], [.05, .053, 0], [.034, .036, 0], [0, 0, 0]], metal); const UA = uarm.done(), farm = kit(); bone(farm, AL2, [[.026, .026, 0], [.05, .054, .006], [.05, .055, .008], [.036, .04, .003], [.027, .028, 0], [.025, .025, 0]], metal); const FA = farm.done(), EL = merge([[cyl(.03, .03, .044, 14), 0, 0, 0, 0, 0, PI / 2], [cyl(.013, .013, .052, 8), 0, 0, 0, 0, 0, PI / 2], [cyl(.024, .024, .05, 12), 0, -AL2, 0, 0, 0, PI / 2]]);
    const HD = toes([[-.75, .115], [-.26, .15], [.26, .15], [.75, .115]], .0145, 0).geo(cyl(.02, .027, .045, 10), metal, 0, AH - .018, 0).done().translate(0, -AH, 0);
    p.legs = [-1, 1].map((s, i) => limb(s, [.25, -.09, -.27], HL1, HL2, TH, SH, KN, FT[i])); p.arms = [-1, 1].map(s => limb(s, [.255, -.11, .1], AL1, AL2, UA, FA, EL, HD));

    const v = V(), d = V(), n = V(), y = V(), x = V(), z = V(), kn = V(), Q = new T.Quaternion(), QB = new T.Quaternion(), QT = new T.Quaternion(), M = new T.Matrix4(), E = new T.Euler(0, 0, 0, 'YXZ');
    // Knochen ausrichten: Ziel t (im Raum der Figur), Knierichtung pole, Fußdrehung yaw/pitch/roll
    const aim = (l, t, pole, yaw, pitch, roll) => {
      v.copy(t).sub(p.body.position).applyQuaternion(QB); d.copy(v).sub(l.hip); const D = Math.max(.06, Math.min(l.L1 + l.L2 - .003, d.length())); d.normalize(); n.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); x.crossVectors(d, n).normalize(); // Beugeachse
      const ca = (l.L1 * l.L1 + D * D - l.L2 * l.L2) / (2 * l.L1 * D), sa = Math.sqrt(Math.max(0, 1 - ca * ca)); kn.copy(d).multiplyScalar(ca).addScaledVector(n, sa); y.copy(kn).negate(); z.crossVectors(x, y); l.a.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z));
      v.copy(d).multiplyScalar(D).addScaledVector(kn, -l.L1).normalize(); y.copy(v).negate(); z.crossVectors(x, y); Q.setFromRotationMatrix(M.makeBasis(x, y, z)); l.b.quaternion.copy(l.a.quaternion).invert().multiply(Q);
      l.f.quaternion.copy(p.body.quaternion).multiply(Q).invert().multiply(QT.setFromEuler(E.set(pitch, yaw, roll)));
    };
    // Ein Sprung ist ein Schritt (0,9 m). Aufsetzen bei halben Schritten, genau dann kommt auch der Ton
    const G = .44, STR = .9, tgt = V(), pole = V(), ctr = V(), wv = V(), arc = f => 4 * f * (1 - f);
    return { root, p, h: .85, face: .5, anim(t, o) {
      const k = o.scare || 0, w = Math.min(1, o.move * 1.6) * (1 - k), al = o.alert * (1 - k), q = ((o.step - .5) % 1 + 1) % 1, gr = q < G, e = gr ? q / G : 0, f = gr ? 0 : (q - G) / (1 - G), sm = f * f * (3 - 2 * f), br = S(t * 2.4);
      const by = gr ? -.05 * S(e * PI) * (1 - e * .4) + .1 * e * e * e : .1 * (1 - f) + arc(f) * .24, bz = gr ? .09 * (1 - 2 * e) : -.09 + .18 * sm, pt = gr ? .16 * (1 - e) * (1 - e) - .36 * e * e : -.36 * (1 - sm) + .16 * sm;
      // Quaken: im Leerlauf ab und zu dreimal, bei Gefahr schnell
      const c1 = (t + 2.2) % 7, qk = Math.max(c1 < 1.8 ? Math.pow(Math.abs(S(c1 / .6 * PI)), 1.4) * (1 - w) : 0, al * (.35 + .35 * S(t * 11)), k * (.8 + .2 * S(t * 23))), c = (t % 5.5) / .9, lick = c < 1 ? S(c * PI) * (1 - o.alert) * (1 - w) : 0;
      p.body.position.set(S(t * .9) * .008 * (1 - w) * (1 - k), .378 + by * w + br * .005 * (1 - w) + k * .19 - al * .012 * (1 - w), bz * w + k * .06); p.body.rotation.set(pt * w - k * .4 + qk * .02, 0, S(t * .9) * .02 * (1 - w) + k * S(t * 37) * .025); p.body.scale.set(1, 1, 1); QB.copy(p.body.quaternion).invert();
      // Hinterbeine: stehen fest, stoßen sich über die Zehen ab, ziehen im Flug nach und kommen vorn wieder auf
      p.legs.forEach(l => {
        const th = gr ? 1.0 * Math.pow(Math.max(0, e - .5) * 2, 1.6) : f < .35 ? 1 + .45 * S(f / .35 * PI / 2) : 1.45 - 1.6 * sst(.35, .85, f) + .15 * sst(.85, 1, f), oz = gr ? STR * G * (.5 - e) : STR * G * (-.5 + sst(.12, .95, f)), T1 = th * w, yaw = l.s * (.55 - .3 * S(Math.min(1, gr ? Math.max(0, e - .5) * 2 : 1 - f) * PI / 2) * w), r = .325, fw = T1 > 0 ? r - r * C(T1) + FH * S(T1) : 0, hh = T1 > 0 ? FH * C(T1) + r * S(T1) : FH;
        const air = gr ? 0 : S(f * PI) * .17; tgt.set(l.s * (.385 + k * .05) + S(yaw) * fw, hh + air * w, -.3 + (oz - (gr ? 0 : S(Math.min(1, f * 1.5) * PI) * .1)) * w + C(yaw) * fw); aim(l, tgt, pole.set(l.s * .75, .45, 1), yaw, T1, 0);
      });
      p.arms.forEach(l => {
        const GA = .3, on = q < GA, u = on ? q / GA : (q - GA) / (1 - GA), oz = on ? STR * GA * (.62 - u) : STR * GA * (-.38 + sst(.1, .95, u)), up = on ? 0 : Math.pow(S(u * PI), .8), cr = l.s > 0 ? S(t * 24) : C(t * 21);
        tgt.set(l.s * .3, AH + up * .25 * w, .235 + (oz - up * .07) * w); let pi = (on ? 0 : .9 * S(u * PI) * (1 - u * .5)) * w, ya = l.s * -.12, ro = 0; if (k) { ctr.set(l.s * (.52 + cr * .012), .66 + cr * .015, .33); tgt.lerp(ctr, k); pi = pi * (1 - k) - 1.35 * k; ro = -l.s * .35 * k; }
        aim(l, tgt, pole.set(l.s * 1, .1 - k * .8, -.55), ya, pi, ro);
      });
      // Maul und Zunge
      const ou = Math.max(k, lick * .55, al * .28), open = .012 + Math.max(0, br) * .008 + ou * .6; p.up.rotation.x = -open * (.4 + k * .12); const J = p.jaw.rotation.x = open * (.6 + k * .45); p.head.position.set(0, .1 + k * .11, .08 + k * .15); p.throat.scale.set(.335 + ou * .02, .165 + ou * .05 + k * .09, .15 + ou * .06 + k * .06); p.throat.position.y = .03 - k * .11; p.head.rotation.set(-pt * w * .7 + k * .62 - al * .06, S(t * .55) * .1 * (1 - w) * (1 - o.alert), k * S(t * 31) * .05);
      const sw = qk * (1 - lick); p.sac.scale.set(1 + sw * .22, 1 + sw * .75, 1 + sw * .22); p.sac.position.y = -.128 - .078 * p.sac.scale.y; // wächst nur nach unten, nie in den Mund
      const Lg = .25 + ou * (.42 + k * .1); let a = 0, cy = -.045, cz = .1; for (let i = 0; i <= TN; i++) {
        const u = i / TN; a = (J * (1 - k * .55 * u) + .12 + ou * (.34 - k * .2 - u * .75) - k * 1.2 * sst(.4, .95, u)) * Math.min(1, ou * 3) - (1 - Math.min(1, ou * 3)) * (u - .4) * .12 + S(t * (k ? 17 : 8) - u * 4) * .16 * ou * u; if (i) { cy += S(a) * Lg / TN; cz += C(a) * Lg / TN; } const cx = S(t * 6 - u * 3) * .03 * ou * u;
        const b = i === TN ? .0 : (.078 - .03 * S(Math.min(1, u * 1.35) * PI) * Math.min(1, ou * 1.4) + (u > .8 ? .012 : 0)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, u - .82) / .18, 2))), h = i === TN ? 0 : .02 * Math.min(1, b / .05);
        for (let j = 0; j <= TK; j++) { const g = j / TK * PI * 2, s = S(g), q2 = C(g), hy = h * s * (s > 0 ? 1 - .55 * Math.exp(-q2 * q2 * 14) : 1), m = (i * (TK + 1) + j) * 3; tp[m] = cx + b * q2; tp[m + 1] = cy + hy * C(a); tp[m + 2] = cz - hy * S(a); }
        if (i === TN - 2) p.coin.position.set(cx, cy + .023 * C(a), cz - .023 * S(a)), p.coin.rotation.set(-a, 0, 0);
      } tg.attributes.position.needsUpdate = true; tg.computeVertexNormals();
      // Augen: links blinzelt einen Tick später
      p.eyes.forEach(l => { const b = (t + l.s * .035) % 3.7 < .17 && !k ? 1 : 0, gx = S(t * .8) * .32 * (1 - k) * (1 - o.alert); l.b.rotation.set(k * .05, gx - l.s * .42 * (al * .7 + k), 0); l.l.rotation.x = b ? 1.0 : -.3 - al * .2 - k * .32 + lick * .3 + S(t * .37) * .06 * (1 - k); l.d.rotation.x = b ? -.25 + .4 : .34 + k * .24 - lick * .15; l.e.scale.setScalar(1 + k * .1 + al * .03); l.e.position.y = .222 - lick * .02 + k * .012; });
      const tk = t * 1.6 + w * o.step * 2, tf = tk % 1; p.key.rotation.z = (Math.floor(tk) + sst(.0, .45, tf)) * PI / 4 + k * S(t * 40) * .1; eye.emissiveIntensity = .42 + al * .35 + k * .35;
    } };
  }

  /* ÜBERLEBENDE – vier Rollen, gleicher Körperbau, eigene Kleidung und eigenes Werkzeug. Formen je Rolle nur einmal gebaut. */
  const LEUTE = {
    mech: { c: 0x2f6f86, hose: 0x3a3f46, haut: 0xd9a27e, haar: 0x4b3020, schuh: 0x4a3526, sohle: 0x15120f, hand: 0x7a5a34, w: 1.04 },
    lauf: { c: 0xb0722a, hose: 0x2a2d38, haut: 0x94603f, haar: 0x1c1310, schuh: 0xc9ccc4, sohle: 0xd8622c, hand: 0x2b2e36, w: .92 },
    blitz: { c: 0x7a3f63, hose: 0x4a4438, haut: 0xe0b394, haar: 0x9a6030, schuh: 0x3b3029, sohle: 0x15120f, hand: 0x3a3440, w: .98 },
    sani: { c: 0x8c2f2a, hose: 0x39404a, haut: 0xc58d66, haar: 0x2b1912, schuh: 0x2d3238, sohle: 0x111315, hand: 0xd6d2c6, w: .95 }
  };
  // Charakter-Editor: Auswahl je Teil, 0 = wie die Rolle. Der Code hat eine Stelle je Teil (Basis 36), so geht er kurz übers Netz.
  const HOLZ = [0x1c1310, 0x4b3020, 0x9a6030, 0xc9962e, 0xb8421f, 0x9b9790, 0xe6e0d2, 0x2f7f86, 0xc2557f, 0x5a4a9c];
  const AUSSEHEN = [
    { k: 'hut', n: 'Kopfbedeckung', o: ['Wie die Rolle', 'Ohne', 'Schiebermütze', 'Pudelmütze', 'Stirnband', 'Ohrenschützer', 'Zylinder', 'Krone', 'Bauhelm', 'Tierohren', 'Zauberhut', 'Kapitänsmütze', 'Propellermütze', 'Hörnchen'] },
    { k: 'fris', n: 'Frisur', o: ['Wie die Rolle', 'Kurz', 'Pferdeschwanz', 'Dutt', 'Zwei Zöpfe', 'Glatze', 'Lang', 'Locken', 'Irokese'] },
    { k: 'haar', n: 'Haarfarbe', f: HOLZ },
    { k: 'haut', n: 'Hautfarbe', f: [0xf0cbb0, 0xe0b394, 0xd9a27e, 0xc58d66, 0xad7650, 0x94603f, 0x6f452d, 0x4d2f20] },
    { k: 'auge', n: 'Augenfarbe', f: [0x4a2f1c, 0x8a5a24, 0x4f6b4a, 0x3f6f86, 0x6b7680, 0x7a3f86] },
    { k: 'brille', n: 'Brille', o: ['Wie die Rolle', 'Ohne', 'Rund', 'Sonnenbrille', 'Eckig', 'Augenklappe', 'Monokel'] },
    { k: 'bart', n: 'Bart', o: ['Wie die Rolle', 'Ohne', 'Schnurrbart', 'Vollbart', 'Stoppeln'] },
    { k: 'c', n: 'Jacke', f: [0x2f6f86, 0xb0722a, 0x7a3f63, 0x8c2f2a, 0x3f6e45, 0x2f3f6e, 0xc9a227, 0x33373c, 0xcfc4a8, 0xb85a7c, 0xf2efe6, 0x17181c, 0xe2601e, 0x4fd6b0] },
    { k: 'hose', n: 'Hose', f: [0x3a3f46, 0x2a2d38, 0x4a4438, 0x2f4a6e, 0x5a3a2a, 0x3f5240, 0x6e2f35, 0x8a8474] },
    { k: 'schuh', n: 'Schuhe', f: [0x4a3526, 0x2d3238, 0xc9ccc4, 0xa8352a, 0xc9a227, 0x2f6f86, 0x3f6e45] },
    { k: 'ruck', n: 'Rucksack', o: ['Wie die Rolle', 'Ohne', 'Rucksack', 'Mit Schlafrolle', 'Luftballons', 'Flügel'] }
  ];
  const ROLLE = { mech: { hut: 2, fris: 1, brille: 1, bart: 3, auge: 0x4f6b4a }, lauf: { hut: 4, fris: 2, brille: 1, bart: 1, auge: 0x4a2f1c }, blitz: { hut: 3, fris: 1, brille: 2, bart: 1, auge: 0x3f6f86 }, sani: { hut: 5, fris: 3, brille: 1, bart: 1, auge: 0x4a2f1c } };
  const lookListe = t => AUSSEHEN.map((a, i) => { const v = parseInt(String(t || '')[i], 36) || 0; return v <= (a.f ? a.f.length : a.o.length - 1) ? v : 0; }), lookText = l => l.map(v => v.toString(36)).join('');
  const lookWert = (r, l) => { const L = { ...LEUTE[r], ...ROLLE[r] }; AUSSEHEN.forEach((a, i) => { if (l[i]) L[a.k] = a.f ? a.f[l[i] - 1] : l[i]; }); return L; };
  const clampT = v => Math.max(0, Math.min(1, v)), weich = (a, b, v) => { v = clampT((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  let menschMat = null; const menschGeo = new Map();
  // Formen mit Farbe zu einer Geometrie sammeln: [geo, farbe, x, y, z, rx, ry, rz, sx, sy, sz]
  const bunt = l => {
    const P = [], N = [], K = [], I = [], c = new T.Color(), m = new T.Matrix4(), v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3();
    for (const [g, f, x = 0, y = 0, z = 0, a = 0, b = 0, e = 0, sx = 1, sy = sx, sz = sx] of l) {
      const o = P.length / 3, A = g.attributes; m.compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(a, b, e)), new T.Vector3(sx, sy, sz)); nm.getNormalMatrix(m);
      for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(m); n.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); c.set(typeof f === 'function' ? f(v) : f); const d = .93 + .07 * S(v.x * 61 + v.y * 23) * S(v.y * 47 + v.z * 38); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); K.push(c.r * d, c.g * d, c.b * d); }
      if (g.index) for (const i of g.index.array) I.push(i + o); else for (let i = 0; i < A.position.count; i++) I.push(i + o);
    }
    const g = new T.BufferGeometry(); [['position', P], ['normal', N], ['color', K]].forEach(([k, d]) => g.setAttribute(k, new T.Float32BufferAttribute(d, 3))); g.setIndex(I); return g;
  };
  const drehform = (pts, n = 20) => new T.LatheGeometry(pts.map(a => new T.Vector2(a[0], a[1])), n), schnur = (pts, r, n = 24, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a => new T.Vector3(...a)), closed), n, r, 6, closed);
  const herz = r => { const s = new T.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 1.7, r * .1, -r * .9, r * 1.25, 0, r * .45); s.bezierCurveTo(r * .9, r * 1.25, r * 1.7, r * .1, 0, -r); return new T.ShapeGeometry(s, 8); };
  // Jacke: Halbmesser nach Höhe, vorn und hinten flacher
  const JK = [[-.09, .196], [-.05, .206], [.04, .2], [.12, .194], [.24, .206], [.36, .214], [.44, .208], [.5, .188], [.545, .142], [.58, .095], [.61, .075]], JZ = .74;
  const jr = y => { let i = 0; while (i < JK.length - 2 && y > JK[i + 1][0]) i++; return JK[i][1] + (JK[i + 1][1] - JK[i][1]) * weich(JK[i][0], JK[i + 1][0], y); };
  const jp = (y, a, h = 0) => [(jr(y) + h) * S(a), y, (jr(y) + h) * C(a) * JZ + h * .2];
  // Kopf: Kugel mit schmalerem Kinn; k(n) verschiebt die Haut nach außen (Haare, Mütze) oder nach innen (dann verdeckt)
  const kopf = (k, a = 34, b = 24) => {
    const g = sph(1, a, b).rotateY(-Math.PI / 2), q = g.attributes.position, n = new T.Vector3(); for (let i = 0; i < q.count; i++) { n.fromBufferAttribute(q, i); const f = k(n), u = weich(.05, -1, n.y); q.setXYZ(i, n.x * .121 * (1 - .24 * u) * f, n.y * .152 * f + .115, (n.z * .132 + (n.z > 0 ? .012 * u : 0)) * f); }
    g.computeVertexNormals(); return g;
  };
  // Haare mit Physik: Jede Strähne ist eine Kette aus Punkten, die Schwerkraft, Schwung und den Kopf spürt. Gerechnet wird in der Welt, gezeichnet am Kopf
  let HAARM = null; function haarPhysik(kopfG, ST) { const PI = Math.PI, S = Math.sin, C = Math.cos;
    HAARM = HAARM || new T.MeshStandardMaterial({ color: 0xffffff, roughness: .72, vertexColors: true, side: T.DoubleSide }); const E = 6, SUB = ST.map(s => s.perle ? 4 : 2), RI = ST.map((s, i) => s.n * SUB[i] + 1), n = RI.reduce((a, r) => a + r * E, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [];
    const V = () => new T.Vector3(); let q = 0; const K = ST.map((s, e) => { const d = V().set(...s.d).normalize(), r = [V().set(...s.a)]; for (let i = 0; i < s.n; i++) { const e = d.clone().add(V().set(0, -i * (s.fest > 20 ? .12 : .35), 0)).normalize(); r.push(r[i].clone().addScaledVector(e, s.l)); }
      for (let i = 0; i < RI[e]; i++) { const c = s.c(Math.min(s.n - 1, i / SUB[e] | 0)); for (let j = 0; j < E; j++) { col.set([c.r, c.g, c.b], (q + i * E + j) * 3); if (i < RI[e] - 1) { const x = q + i * E + j, y = q + i * E + (j + 1) % E; idx.push(x, x + E, y, y, x + E, y + E); } } } q += RI[e] * E; return { s, r, p: r.map(V), v: r.map(V), h: r.map(V) }; });
    const geo = new T.BufferGeometry(), aP = new T.BufferAttribute(pos, 3), aN = new T.BufferAttribute(nor, 3); geo.setAttribute('position', aP); geo.setAttribute('normal', aN); geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.setIndex(idx); const m = new T.Mesh(geo, HAARM); m.frustumCulled = false; m.castShadow = false; m.userData.haar = true; kopfG.add(m);
    const inv = new T.Matrix4(), a = V(), b = V(), t = V(), u = V(), w = V(), ort = V(); let neu = true, da = false;
    return dt => {
      let o = kopfG; while (o) { if (!o.visible) { neu = true; return; } o = o.parent; } kopfG.updateWorldMatrix(true, false); const W = kopfG.matrixWorld; inv.copy(W).invert(); a.set(0, .1, 0).applyMatrix4(W); if (!da || dt >= .4 || a.distanceTo(ort) > 1.2) neu = true; da = true; ort.copy(a);
      if (neu) { K.forEach(k => k.r.forEach((r, i) => { k.p[i].copy(r).applyMatrix4(W); k.v[i].copy(k.p[i]); })); neu = false; } const N = Math.max(1, Math.min(3, Math.ceil(dt / .018))), h = Math.min(.05, dt) / N, br = Math.pow(.05, h); let j = 0;
      for (let e = 0; e < K.length; e++) { const k = K[e], s = k.s, P = k.p, A = k.v, H = k.h; for (let z = 0; z < N; z++) { A[0].copy(P[0]); a.copy(k.r[0]).applyMatrix4(W); P[0].lerp(a, 1 / (N - z));
          for (let i = 1; i <= s.n; i++) { const p = P[i], v = A[i]; t.subVectors(p, v).multiplyScalar(br); v.copy(p); p.add(t); p.y -= 7.5 * h * h; a.copy(k.r[i]).applyMatrix4(W); p.lerp(a, 1 - Math.exp(-s.fest * h * (i === 1 ? 2.2 : 1)));
            // nicht durch Kopf und Schultern
            t.copy(p).applyMatrix4(inv); const rr = s.r0 * .55; let ex = t.x / (.123 + rr), ey = (t.y - .115) / (.154 + rr), ez = t.z / (.137 + rr), l = ex * ex + ey * ey + ez * ez, x = false; if (l < 1) { l = 1 / Math.sqrt(l + 1e-9); t.set(t.x * l, .115 + (t.y - .115) * l, t.z * l); x = true; } ex = t.x / .215; ey = (t.y + .29) / .16; ez = (t.z + .01) / .15; l = ex * ex + ey * ey + ez * ez; if (l < 1) { l = 1 / Math.sqrt(l + 1e-9); t.set(t.x * l, -.29 + (t.y + .29) * l, -.01 + (t.z + .01) * l); x = true; } if (x) p.copy(t.applyMatrix4(W));
            t.subVectors(p, P[i - 1]); const d = t.length() || 1e-6; p.addScaledVector(t, s.l / d - 1); } }
        // Schlauch um die Kette legen, am Kopf gerechnet
        for (let i = 0; i <= s.n; i++) H[i].copy(P[i]).applyMatrix4(inv); const S0 = SUB[e], R = RI[e];
        for (let i = 0; i < R; i++) { const f = i / S0, g = Math.min(s.n - 1, f | 0), x = f - g, p0 = H[Math.max(0, g - 1)], p1 = H[g], p2 = H[g + 1], p3 = H[Math.min(s.n, g + 2)], x2 = x * x, x3 = x2 * x; for (const c of ['x', 'y', 'z']) { a[c] = .5 * (2 * p1[c] + (p2[c] - p0[c]) * x + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * x2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * x3); t[c] = .5 * (p2[c] - p0[c] + 2 * (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * x + 3 * (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * x2); }
          t.normalize(); b.set(a.x, (a.y - .1) * .3, a.z); if (s.fest === 34) b.set(1, 0, 0); u.crossVectors(t, b); if (u.lengthSq() < 1e-8) u.set(1, 0, 0); u.normalize(); w.crossVectors(u, t); const v = f / s.n; let r = i === R - 1 ? .0012 : s.r0 + (s.r1 - s.r0) * v; if (s.perle) r *= i === R - 1 ? 1 : .55 + .45 * Math.sin(Math.PI * Math.min(.999, x || (i ? .02 : .3))); if (!i && s.breit || !i && s.r0 < .02) r *= .25; const br2 = s.breit || 1;
          for (let c = 0; c < E; c++) { const y = c / E * PI * 2, cu = C(y), su = S(y), n3 = j * 3; pos[n3] = a.x + (u.x * cu * br2 + w.x * su) * r; pos[n3 + 1] = a.y + (u.y * cu * br2 + w.y * su) * r; pos[n3 + 2] = a.z + (u.z * cu * br2 + w.z * su) * r; nor[n3] = u.x * cu + w.x * su * br2; nor[n3 + 1] = u.y * cu + w.y * su * br2; nor[n3 + 2] = u.z * cu + w.z * su * br2; j++; } } }
      aP.needsUpdate = aN.needsUpdate = true;
    };
  }
  function menschBau(r, look) {
    const key = r + ':' + look; if (menschGeo.has(key)) { const g = menschGeo.get(key); menschGeo.delete(key); menschGeo.set(key, g); return g; }
    const L = lookWert(r, lookListe(look)), VB = L.bart === 3, MZ = L.hut === 2 || L.hut === 3 || L.hut === 6 || L.hut === 8 || L.hut > 9 && L.hut < 13, PI = Math.PI, c = new T.Color(L.c), ton = f => c.clone().multiplyScalar(f), hell = ton(1.3), tief = ton(.6), G = {}, HO = L.hose, HT = L.haut, HA = L.haar, HAT = new T.Color(HA).multiplyScalar(.8), HK = new T.Color(HO).multiplyScalar(.65), ROT = new T.Color(HT).lerp(new T.Color(0xb0493a), .35);
    // Beine
    G.becken = bunt([[sph(.15, 20, 12), HO, 0, -.015, 0, 0, 0, 0, 1.18, .72, .84], [cyl(.186, .186, .036, 22, true), 0x2a1d14, 0, .03, 0, 0, 0, 0, 1, 1, .78]]);
    G.schenkel = bunt([[drehform([[0, .06], [.06, .05], [.092, 0], [.094, -.08], [.084, -.2], [.07, -.34], [.066, -.41], [.05, -.46], [0, -.475]].reverse(), 16), HO], ...[-.33, -.365].map(y => [new T.TorusGeometry(.067, .007, 6, 16), HK, 0, y, 0, PI / 2, .1])]);
    const lauf = r === 'lauf'; G.wade = bunt([[drehform([[0, .066], [.045, .052], [.067, 0], [.07, -.09], [.066, -.17], [lauf ? .046 : .064, -.29], [lauf ? .044 : .066, -.335], [.04, -.35]].reverse(), 16), HO], [sph(.05, 12, 8), HK, 0, -.015, .028, 0, 0, 0, .95, 1.15, .85], ...(lauf ? [[cyl(.05, .05, .045, 14), 0xd8d2c0, 0, -.345]] : [[cyl(.071, .066, .11, 14), L.schuh, 0, -.335], [new T.TorusGeometry(.07, .01, 6, 16), new T.Color(L.schuh).multiplyScalar(1.4), 0, -.282, 0, PI / 2]])]);
    const so = new T.Shape(); so.moveTo(-.044, -.08); so.bezierCurveTo(-.044, -.115, .044, -.115, .044, -.08); so.bezierCurveTo(.044, .0, .058, .06, .054, .12); so.bezierCurveTo(.05, .2, -.05, .2, -.054, .12); so.bezierCurveTo(-.058, .06, -.044, 0, -.044, -.08); const sg = new T.ExtrudeGeometry(so, { depth: .026, bevelEnabled: false, curveSegments: 7 }).rotateX(PI / 2); // Sohle: Oberkante y = 0
    G.fuss = bunt([[sg, L.sohle, 0, -.064], [sph(1, 16, 10), L.schuh, 0, -.05, .1, 0, 0, 0, .052, .046, .075], [sph(1, 16, 10), L.schuh, 0, -.03, .02, .28, 0, 0, .049, .056, .09], [sph(1, 14, 10), L.schuh, 0, -.02, -.045, 0, 0, 0, .046, .064, .052], ...[0, 1, 2].map(i => [cyl(.004, .004, .056, 5), lauf ? L.sohle : 0xc9b98e, 0, .012 - i * .012, .055 + i * .025, 0, 0, PI / 2])]);
    // Jacke mit Steppnähten, Kragen, Reißverschluss, Taschen
    const J = [[0, -.075], [.18, -.085]]; for (let y = -.09; y <= .5; y += .0118) J.push([jr(y) + .009 * Math.sqrt(Math.abs(S((y + .09) * PI / .098))) - .004, y]); J.push([jr(.52), .52], [jr(.545), .545], [jr(.58), .58], [.07, .62], [0, .62]);
    const rumpf = [[drehform(J, 30), c, 0, 0, 0, 0, 0, 0, 1, 1, JZ], [new T.TorusGeometry(.088, .034, 9, 22), tief, 0, .585, -.006, PI / 2 + .12, 0, 0, 1, .92, 1.2], [schnur([...Array(9)].map((_, i) => jp(-.08 + i * .0775, 0, .007)), .006, 24), 0x1d1a18], [box(.012, .03, .008), 0xb9b4a4, 0, .47, .158, -.3]];
    for (const s of [-1, 1]) rumpf.push([schnur([0, 1, 2, 3].map(i => jp(.115 - i * .036, s * (.66 + i * .1), .002)), .0065, 10), 0x1d1a18], [sph(1, 8, 6), 0xb9b4a4, ...jp(.112, s * .67, .01), 0, 0, 0, .006, .012, .006]);
    if (r !== 'blitz') rumpf.push([sph(1, 18, 10), tief, 0, .53, -.125, .35, 0, 0, .125, .062, .06]); // Kapuze hinten
    const glanz = []; let quer = null;
    if (r === 'mech') {
      rumpf.push([cyl(.214, .214, .042, 24, true), 0x50341c, 0, -.03, 0, 0, 0, 0, 1, 1, JZ + .02], [box(.085, .1, .045), 0x5d3d22, ...jp(-.06, 1.15, .018), 0, 1.0], [box(.09, .03, .05), 0x3f2816, ...jp(-.018, 1.15, .02), 0, 1.0], [box(.05, .075, .03), 0x5d3d22, ...jp(-.05, -.75, .014), 0, -.75]);
      const W = jp(-.09, -1.45, .02); rumpf.push([box(.035, .03, .05), 0x3f2816, W[0] + .012, -.03, W[2]]); glanz.push([box(.018, .15, .009), 0x9aa3a8, W[0], W[1], W[2], 0, 1.57], [new T.TorusGeometry(.019, .0075, 6, 14, 4.5), 0x9aa3a8, W[0], W[1] + .092, W[2], 0, 1.57, 2.45], [new T.TorusGeometry(.013, .006, 6, 14), 0x9aa3a8, W[0], W[1] - .082, W[2], 0, 1.57]); // Schraubenschlüssel
      glanz.push([box(.04, .034, .008), 0xc99a44, ...jp(-.03, 0, .014)], [cyl(.007, .007, .06, 8), 0xc0432f, ...jp(.02, 1.05, .022)], [cyl(.007, .007, .05, 8), 0xd8a93c, ...jp(.015, 1.3, .024)]);
    }
    if (r === 'lauf') { // Stoppuhr am Band, schräge Streifen
      rumpf.push([schnur([jp(.53, -.75, .02), jp(.46, -.3, .006), jp(.36, -.04, .008)], .004, 14), 0xe4dcc4], [schnur([jp(.53, .75, .02), jp(.46, .3, .006), jp(.36, .04, .008)], .004, 14), 0xe4dcc4]);
      for (const s of [-1, 1]) rumpf.push([schnur([...Array(7)].map((_, i) => jp(.44 - i * .055, s * (1.35 - i * .12), .004)), .009, 18), 0xf0e2bd]);
      const U = jp(.33, 0, .014); glanz.push([cyl(.028, .028, .014, 20), 0xc9ccd0, ...U, PI / 2], [cyl(.022, .022, .003, 18), 0xf3efe0, U[0], U[1], U[2] + .008, PI / 2], [cyl(.006, .006, .014, 8), 0xc9ccd0, U[0], U[1] + .033, U[2]], [box(.003, .017, .002), 0x20242a, U[0], U[1] + .006, U[2] + .0105]);
    }
    if (r === 'blitz') { // Kamera vor der Brust, Schal
      rumpf.push([schnur([jp(.54, -.8, .03), jp(.44, -.55, .008), jp(.3, -.36, .012)], .007, 14), 0x2a211c], [schnur([jp(.54, .8, .03), jp(.44, .55, .008), jp(.3, .36, .012)], .007, 14), 0x2a211c], [new T.TorusGeometry(.088, .038, 9, 22), 0xc9a24c, 0, .6, 0, PI / 2 + .16, 0, 0, 1.02, .98, 1.3], [box(.06, .18, .02), 0xc9a24c, .072, .436, .146, -.2, .35, .06], ...[0, 1, 2].map(i => [box(.062, .013, .022), 0x7c4a2c, .0725, .368 + i * .027, .162 - i * .0045, -.17, .35, .06]), ...[0, 1, 2, 3].map(i => [box(.007, .024, .008), 0xc9a24c, .056 + i * .0135, .343, .168 - i * .005, -.17, .35, .06]));
    }
    if (r === 'sani') { // Umhängetasche mit Herz
      quer = [...Array(11)].map((_, i) => { const u = i / 10; return jp(.525 - .5 * u, -.62 + 2.7 * u, .012); }); rumpf.push([schnur(quer, .011, 30), 0xcfc9b6], [schnur(quer.map((q, i) => jp(q[1], PI + .62 - 1.66 * i / 10, .012)), .011, 30), 0xcfc9b6]);
      const BW = 2.08, b = (g, f, x, y, z, rx = 0, ry = 0) => { const q = jp(-.03, BW, .03), e = BW - PI / 2; rumpf.push([g.rotateX(rx).rotateY(ry).translate(x, y, z), f, ...q, 0, e]); };
      b(box(.07, .15, .19), 0xd9d4c4, 0, 0, 0); b(box(.078, .085, .196), 0xb9b29d, .001, .036, 0); b(herz(.032), 0xb5322c, .0415, .03, 0, 0, PI / 2); b(cyl(.011, .011, .1, 10), 0xf0ece0, 0, .085, 0, PI / 2);
    }
    if (L.ruck === 4) for (const [i, f] of [0xc2402f, 0xd9a93f, 0x3f8f8a, 0xc06a94].entries()) { const bx = (i - 1.5) * .15, by = 1.06 + (i % 2) * .16, bz = -.3 - (i % 3) * .05; rumpf.push([sph(1, 18, 14), f, bx, by, bz, 0, 0, 0, .1, .122, .1], [cone(.018, .025, 8), f, bx, by - .13, bz], [sph(.02, 8, 6), 0xffffff, bx + .035, by + .05, bz + .078, 0, 0, 0, 1, 1.4, .4], [schnur([[0, .3, -.14], [bx * .4, .6, -.24], [bx, by - .14, bz]], .0035, 14), 0xe8dcc0]); }
    if (L.ruck === 5) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const w = .35 + i * .2, l = .4 - i * .024; rumpf.push([sph(1, 12, 8).translate(0, 1, 0), i % 2 ? 0xdcd5c2 : 0xf2ecdc, s * (.05 + i * .006), .37 - i * .012, -.17 - i * .007, -.16, 0, -s * w, .034, l / 2, .012]); }
    if (L.ruck === 2 || L.ruck === 3) { // Rucksack mit Trägern, auf Wunsch mit Schlafrolle
      rumpf.push([sph(1, 20, 14), 0x6b5a36, 0, .25, -.205, 0, 0, 0, .14, .185, .085], [sph(1, 16, 10), 0x57482a, 0, .17, -.262, 0, 0, 0, .1, .085, .05], [sph(1, 18, 8, 0, PI * 2, 0, PI / 2), 0x57482a, 0, .33, -.208, 0, 0, 0, .143, .115, .09], [box(.03, .05, .012), 0xc99a44, 0, .315, -.297]);
      for (const s of [-1, 1]) rumpf.push([schnur([[s * .085, .4, -.17], jp(.535, s * 2.2, .016), jp(.545, s * 1.2, .02), jp(.45, s * .78, .016), jp(.32, s * .82, .016), jp(.18, s * 1.15, .016), jp(.11, s * 1.9, .014), [s * .1, .13, -.18]], .0135, 40), 0x4a2f1c]);
      if (L.ruck === 3) { rumpf.push([cyl(.052, .052, .29, 16), 0x3f6e6a, 0, .455, -.225, 0, 0, PI / 2]); for (const s of [-1, 1]) rumpf.push([new T.TorusGeometry(.053, .0075, 6, 18), 0x4a2f1c, s * .085, .455, -.225, 0, PI / 2]); }
    }
    G.rumpf = bunt(rumpf); if (glanz.length) G.glanz = bunt(glanz); const band = y => drehform([[jr(y - .018) + .009, y - .018], [jr(y) + .012, y], [jr(y + .018) + .009, y + .018]], 30); G.refl = bunt([[band(.19), 0xffffff, 0, 0, 0, 0, 0, 0, 1, 1, JZ + .005]]);
    // Arme: Schulterkugel sitzt in der Jacke, Ellbogen schließt in jeder Beuge
    G.arm = bunt([[drehform([[0, .078], [.045, .068], [.078, .03], [.083, -.01], [.074, -.05], [.077, -.09], [.068, -.135], [.071, -.18], [.062, -.23], [.056, -.275], [.035, -.315], [0, -.325]].reverse(), 16), c]].concat(r === 'sani' ? [[cyl(.081, .077, .055, 18, true), 0xeee9dc, 0, -.12]] : [])); G.binde = r === 'sani' ? bunt([[herz(.02), 0xb5322c, 0, -.12, .0825], [herz(.02), 0xb5322c, .0825, -.12, 0, 0, PI / 2], [herz(.02), 0xb5322c, -.0825, -.12, 0, 0, -PI / 2]]) : null;
    G.unterarm = bunt([[drehform([[0, .058], [.036, .046], [.057, 0], [.061, -.05], [.053, -.1], [.056, -.14], [.046, -.195], [.044, -.21], [0, -.21]].reverse(), 16), c], [cyl(.05, .048, .035, 16), tief, 0, -.205], [cyl(.038, .034, .03, 14), L.hand, 0, -.232]]); G.armrefl = bunt([[cyl(.0605, .056, .024, 18, true), 0xffffff, 0, -.082]]);
    // Hand: Handfläche, vier gebogene Finger, Daumen. zu = um den Lampengriff
    const hand = (s, zu) => { const l = [[sph(1, 14, 10), L.hand, 0, -.035, 0, 0, 0, 0, .023, .042, .038]]; for (let i = 0; i < 4; i++) { const z = .026 - i * .0175, k = i === 3 ? .85 : 1; if (zu) l.push([new T.TorusGeometry(.027, .0092, 6, 10, 4.2), L.hand, s * .012, -.028 - i * .0165, .004, PI / 2, 0, s < 0 ? -.4 : 2.4]); else l.push([sph(1, 8, 6), L.hand, s * -.002, -.078, z, 0, 0, s * -.12, .0095, .024 * k, .0095], [sph(1, 8, 6), L.hand, s * -.01, -.107 * (k * .1 + .9), z, 0, 0, s * -.5, .0088, .021 * k, .0088]); } l.push([sph(1, 8, 6), L.hand, s * -.01, zu ? -.03 : -.045, zu ? -.034 : .042, zu ? .3 : -.45, 0, 0, .0105, .029, .0105]); return bunt(l); };
    G.hand = [hand(-1, true), hand(1, false)];
    // Lampe: Griff in der Faust, Kopf vorn (zeigt nach -y)
    G.lampe = bunt([[cyl(.0165, .0165, .15, 14), 0x2c3034, 0, -.05], [cyl(.0175, .0175, .012, 14), 0xc99a44, 0, .02], [cyl(.0165, .034, .04, 18), 0x3a4046, 0, -.143], [cyl(.034, .034, .03, 18), 0xb23c2c, 0, -.176], [cyl(.012, .012, .006, 10), 0xd8a93c, 0, -.09, .015, PI / 2]]); G.linse = new T.CircleGeometry(.0305, 18).rotateX(PI / 2);
    // Kopf
    const N = [[kopf(() => 1, 44, 32), v => new T.Color(HT).lerp(ROT, VB ? 0 : .8 * weich(.034, .008, Math.hypot(Math.abs(v.x) - .066, (v.y - .072) * 1.25)) * weich(0, .05, v.z)).lerp(new T.Color(HA), L.bart === 4 ? .5 * weich(.078, .04, v.y) * weich(-.02, .05, v.z) : 0)], [cyl(.052, .06, .12, 14), HT, 0, -.03, -.012], [sph(1, 12, 8), HT, 0, .092, .137, -.25, 0, 0, .0135, .025, .016], [sph(1, 12, 8), ROT, 0, .078, .147, 0, 0, 0, .0175, .0135, .013]]; for (const s of [-1, 1]) N.push([sph(1, 12, 8), HT, s * .119, .105, -.004, 0, s * .35, 0, .013, .032, .022]);
    const haar = (y0, dick) => kopf(n => { const h = y0 - .5 * n.x * n.x * n.x * n.x * (n.z > 0 ? 1 : 0) - 1.12 * weich(.22, -.45, n.z), u = weich(h - .09, h + .09, n.y); return .95 + (dick - .95) * u; }, 48, 36), muetze = (y0, dick, kipp = .25) => kopf(n => .93 + (dick - .93) * weich(-.03, .05, n.y - y0 - n.z * kipp));
    if (L.fris === 8) N.push([haar(.59, 1.018), new T.Color(HA).lerp(new T.Color(HT), .4)]); else if (L.fris !== 5) N.push([haar(.59, 1.065), HA]);
    // Lose Strähnen mit eigener Bewegung (haarPhysik): a = Ansatz am Kopf, d = Richtung, n Glieder der Länge l, r Dicke, fest = wie stark sie in Form bleiben
    const ST = G.str = [], HC = new T.Color(HA), frei = !MZ && L.hut !== 4, str = (a, d, n, l, r0, r1, fest, c, x) => ST.push({ a, d, n, l, r0, r1, fest, ...x, c: c || (i => ST.length % 2 ? HAT : HC) }), am = (w, h, f = 1.05) => { const q = Math.sqrt(Math.max(0, 1 - h * h)); return [S(w) * q * .121 * f, .115 + h * .152 * f, C(w) * q * .135 * f]; };
    if (L.fris === 1 || L.fris === 3) { if (frei) for (let i = 0; i < 7; i++) { const w = (i - 3) * .25; str(am(w, .78), [S(w) * .6 + .25, -.45, C(w)], 3, .026, .019, .006, 26, 0, { breit: 1.5 }); } for (let i = 0; i < 11; i++) { const w = PI + (i - 5) * .2; str(am(w, L.fris === 3 ? .0 : -.2, 1.03), [S(w) * .25, -1, C(w) * .3], 3, .022, .016, .004, 20, 0, { breit: 1.7 }); } if (frei && L.fris === 1) for (let i = 0; i < 4; i++) str(am(PI + i * 1.5, .97), [S(i * 1.7) * .5, 1, -.5 + C(i) * .3], 2, .026, .015, .006, 22); }
    if (L.fris === 2 || L.fris === 3 || L.fris === 4) for (const s of [-1, 1]) str(am(s * 1.0, MZ ? .12 : .42), [s * .35, -1, .25], 5, .03, .0085, .003, 5);
    if (L.fris === 6) for (let i = 0; i < 31; i++) { const w = 1.2 + i / 30 * (PI * 2 - 2.4); str(am(w, MZ ? .05 : .6, i % 2 ? .97 : 1.03), [S(w) * .25, -1, C(w) * .25], 6, .053 + (i * 7 % 5) * .002, .017, .008, 7, 0, { breit: 2.5 }); }
    if (L.fris === 7) for (let i = 0; i < 20; i++) { const w = i / 20 * PI * 2, v = Math.cos(w) > .35; if (v && !frei) continue; str(am(w, v ? .62 : -.05 - .28 * (C(w) < 0 ? 1 : 0), 1.12), [S(w) * .5, -1, C(w) * .5], 3, .027, .021, .015, 12, 0, { perle: 1 }); }
    if (L.fris === 6) N.push([new T.LatheGeometry([[.13, .0], [.139, .02], [.137, .05], [.134, .13], ...(MZ ? [] : [[.124, .185]])].map(a => new T.Vector2(...a)), 40, PI - 1.8, 3.6), v => S(Math.atan2(v.x, v.z) * 26) > .2 ? HAT : HA, 0, 0, -.006, 0, 0, 0, 1, 1, 1.1]);
    if (L.fris === 7) for (let i = 0; i < 170; i++) { // Locken über dem Haaransatz, unter Mützen nur der Rand
      const y = 1 - 2 * (i + .5) / 170, w = Math.sqrt(1 - y * y), a = i * 2.39996, x = S(a) * w, z = C(a) * w; if (y < .62 - .5 * x ** 4 * (z > 0 ? 1 : 0) - 1.12 * weich(.22, -.45, z) || (MZ && y > .22) || (L.hut === 4 && Math.abs(y - .41 - z * .1) < .16)) continue;
      const k = MZ ? .017 : .027; N.push([sph(1, 7, 5), i % 3 ? HA : HAT, x * .128, y * .16 + .115, z * .139, 0, 0, 0, k]); }
    if (L.fris === 8 && !MZ) for (let i = 0; i < 16; i++) { const w = 1.0 - i * .17; if (L.hut === 4 && w > .75) continue; str([0, .115 + C(w) * .148, S(w) * .132], [0, C(w), S(w)], 4, .027 - Math.abs(i - 5) * .001, .024, .007, 34, 0, { breit: .6 }); }
    if (VB) N.push([kopf(n => .95 + .12 * weich(-.2, -.46, n.y - n.x * n.x * .55) * weich(-.2, .15, n.z), 56, 44), HA]);
    if (L.bart === 2 || VB) for (const s of [-1, 1]) N.push([sph(1, 10, 8), HA, s * .021, .057, VB ? .14 : .134, 0, s * .35, s * -.28, .027, .0095, .011]);
    const gummi = L.hut === 5 || r === 'sani' ? 0xeee9dc : 0xd8622c, ZY = MZ ? .085 : .168, ZZ = MZ ? -.128 : -.15; // Mit Mütze sitzen Zopf und Dutt tiefer
    if (L.fris === 3) N.push([sph(.052, 14, 10), HA, 0, MZ ? .07 : .215, MZ ? -.145 : -.122, 0, 0, 0, 1, .92, .9], [new T.TorusGeometry(.03, .009, 6, 14), gummi, 0, MZ ? .08 : .192, MZ ? -.118 : -.106, MZ ? .15 : .85]);
    if (L.fris === 2) { N.push([new T.TorusGeometry(.02, .01, 6, 12), gummi, 0, ZY, ZZ, .35]); for (const [x, y, k] of [[0, 0, 1], [.011, -.006, .72], [-.011, -.004, .78]]) str([x, ZY + y, ZZ - .012], [x * 9, -.35, -1], 6, .047 * (.8 + k * .2), .03 * k, .008, 3.2, 0, { breit: 1.15 }); }
    if (L.fris === 4) for (const s of [-1, 1]) { const GU = new T.Color(gummi); str([s * .118, .06, -.052], [s * .35, -1, -.1], 9, .027, .025, .016, 3.4, i => i === 7 ? GU : i % 2 ? HAT : HC, { perle: 1 }); }
    if (L.hut === 2) { const F = 0x4d4a42; N.push([muetze(.42, 1.15, .1), F, 0, .012, -.004, 0, 0, 0, 1.06, .93, 1.07], [sph(1, 18, 8), F, 0, .196, .125, .22, 0, 0, .088, .009, .07], [sph(.012, 8, 6), F, 0, .283, -.004]); }
    if (L.hut === 3) { const F = 0x35566b; N.push([muetze(.42, 1.13, .16), F, 0, .004], [new T.TorusGeometry(1, .15, 8, 30), 0xc9a24c, 0, .184, 0, PI / 2 - .13, 0, 0, .12, .134, .14], [sph(.034, 12, 8), 0xe4dcc4, 0, .305, -.012]); for (const [x, y, z] of [[.014, .32, 0], [-.018, .315, .006], [0, .312, -.036], [.02, .298, .014], [-.022, .296, -.02]]) N.push([sph(.018, 8, 6), 0xe4dcc4, x, y, z]); }
    if (L.hut === 4) N.push([new T.TorusGeometry(1, .1, 8, 30), 0xe8dcc0, 0, .178, -.002, PI / 2 - .1, 0, 0, .118, .131, .16]);
    if (L.hut === 5) { for (const s of [-1, 1]) N.push([sph(1, 12, 8), 0xeee9dc, s * .13, .108, -.004, 0, 0, 0, .021, .043, .04]); N.push([new T.TorusGeometry(.131, .0085, 6, 26, PI), 0xeee9dc, 0, .128, -.004, 0, 0, 0, 1, 1.12, 1.6]); }
    if (L.hut === 6) { const F = 0x24262c; N.push([drehform([[.098, -.004], [.178, -.012], [.186, .002], [.178, .008], [.104, .01], [.101, .05], [.112, .165], [.105, .172], [0, .172]], 28), F, 0, .208, -.006, -.07, 0, .05, .95, 1, 1.06], [cyl(.1045, .1035, .032, 28, true), 0x9c3428, .001, .235, -.007, -.07, 0, .05, .965, 1, 1.075], [sph(.012, 10, 8), 0xd6ac5c, 0, .238, .104]); }
    if (L.hut === 7) { const F = 0xd6a93a; N.push([cyl(.124, .118, .046, 28, true), F, 0, .213, -.004, -.05, 0, 0, 1, 1, 1.1], [new T.TorusGeometry(.12, .006, 6, 28), 0xf0cf74, 0, .192, -.003, PI / 2 - .05, 0, 0, 1, 1.1, 1]); for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2; N.push([cone(.03, .05, 4), F, S(w) * .121, .254, C(w) * .133 - .006, 0, w, 0, 1, 1, .22], [sph(.0085, 8, 6), i % 2 ? 0x9c3428 : 0x3f8a86, S(w) * .121, .283, C(w) * .133 - .007]); } }
    if (L.hut === 8) { const F = 0xd9a52a, FD = 0xb07f18; N.push([muetze(.42, 1.19, .1), F, 0, .008], [sph(1, 18, 8), F, 0, .196, .13, .2, 0, 0, .092, .009, .07], [new T.TorusGeometry(1, .07, 6, 30), FD, 0, .186, 0, PI / 2 - .1, 0, 0, .137, .15, .14], [new T.TorusGeometry(.156, .011, 6, 24, PI * .8).rotateY(PI / 2), FD, 0, .13, 0, PI * -.1], [cyl(.024, .027, .026, 16), 0x23262a, 0, .232, .148, 1.35], [cyl(.02, .02, .004, 16), 0xf4efda, 0, .235, .162, 1.35]); }
    if (L.hut === 9) { const IN = new T.Color(HA).lerp(new T.Color(0xffe6d2), .65), SP = new T.Color(HA).multiplyScalar(.3); for (const s of [-1, 1]) N.push([cone(.043, .12, 16).translate(0, .06, 0), v => v.y > .325 ? SP : HA, s * .066, .232, -.012, 0, s * -.15, s * -.24, 1, 1, .5], [cone(.028, .084, 14).translate(0, .042, 0), IN, s * .067, .238, .006, 0, s * -.15, s * -.24, 1, 1, .4]); N.push([new T.TorusGeometry(.131, .0065, 6, 26, PI), SP, 0, .128, -.004, 0, 0, 0, 1, 1.12, 1.4]); }
    if (L.hut === 10) { const F = 0x3b2f66; N.push([drehform([[.1, -.006], [.2, -.022], [.21, -.004], [.2, .004], [.112, .02], [.088, .1], [.062, .19], [.036, .27], [0, .32]], 28), F, 0, .2, -.006, -.1, 0, .04, 1, 1, 1.05], [cyl(.114, .118, .032, 28, true), 0xc9a24c, 0, .222, -.008, -.1, 0, .04, 1, 1, 1.05], [sph(.022, 10, 8), 0xc9a24c, -.014, .51, -.04]); for (const [x, y, z] of [[.05, .3, .078], [-.045, .37, .058], [.005, .27, .102], [-.075, .28, .065]]) N.push([cone(.013, .02, 4), 0xf0d58a, x, y, z, 0, .7, 0, 1, 1, .5]); }
    if (L.hut === 11) { const F = 0xefe9da, D = 0x1d2536; N.push([cyl(.128, .122, .05, 30), D, 0, .198, -.004, -.06, 0, 0, 1, 1, 1.1], [sph(1, 24, 12), F, 0, .24, -.012, -.08, 0, 0, .165, .05, .175], [sph(1, 18, 8), D, 0, .176, .128, .24, 0, 0, .085, .009, .062], [new T.TorusGeometry(.128, .006, 6, 30), 0xd6ac5c, 0, .18, -.003, PI / 2 - .06, 0, 0, 1, 1.1, 1], [sph(.02, 12, 8), 0xd6ac5c, 0, .208, .138, 0, 0, 0, 1, 1.2, .5]); }
    if (L.hut === 12) { const FA = [0xc2402f, 0xe0b23c, 0x3f8f8a]; N.push([muetze(.42, 1.13, .1), v => FA[((Math.floor(Math.atan2(v.x, v.z) / PI * 3 + 6)) % 3)], 0, .006], [sph(1, 18, 8), 0x3f8f8a, 0, .19, .125, .22, 0, 0, .08, .009, .06], [cyl(.006, .006, .07, 8), 0x8b9698, 0, .31, -.004], [sph(.013, 10, 8), 0xd6ac5c, 0, .348, -.004]); for (const s of [-1, 1]) N.push([sph(1, 14, 6), s > 0 ? 0xe0b23c : 0xc2402f, s * .06, .343, -.004, s * .5, .5, 0, .06, .005, .02]); }
    if (L.hut === 13) for (const s of [-1, 1]) for (let i = 0; i < 7; i++) N.push([sph(1, 12, 8), i > 4 ? 0x2a1412 : 0xa82f24, s * (.068 + Math.sin(i * .42) * .034), .225 + i * .02, .035 - i * .004, 0, 0, 0, .026 - i * .0034, .02, .026 - i * .0034]);
    G.kopf = bunt(N);
    const auge = [], lid = [], EX = .0435; for (const s of [-1, 1]) { auge.push([sph(.0205, 14, 10), 0xf1ece0, s * EX, 0, 0]); lid.push([new T.SphereGeometry(.0225, 14, 7, 0, PI * 2, 0, PI / 2), new T.Color(HT).multiplyScalar(.86), s * EX, 0, 0]); } G.auge = bunt(auge); G.lid = bunt(lid);
    G.iris = bunt([-1, 1].flatMap(s => [[sph(1, 12, 6), L.auge, s * EX, 0, .0165, 0, 0, 0, .0105, .0105, .0056], [sph(1, 10, 6), 0x080808, s * EX, 0, .0198, 0, 0, 0, .0055, .0055, .0034], [sph(.0022, 6, 4), 0xffffff, s * EX + .003, .004, .0226]])); G.braue = bunt([[sph(1, 10, 6), HA, 0, 0, 0, 0, 0, 0, .023, VB ? .0065 : .0046, .006]]); G.mund = bunt([[sph(1, 14, 8), 0x3b1514, 0, 0, 0, 0, 0, 0, .023, .0042, .008]]);
    if (L.brille === 5) G.brille = bunt([[sph(1, 18, 12), 0x141416, EX, .002, -.002, 0, .16, 0, .031, .029, .009], [schnur([[EX + .02, .02, 0], [.1, .045, -.04], [.128, .05, -.13]], .0032, 8), 0x141416], [schnur([[EX - .02, .02, .002], [-.03, .058, .004], [-.095, .085, -.04], [-.128, .085, -.12]], .0032, 10), 0x141416]]);
    else if (L.brille === 6) G.brille = bunt([[new T.TorusGeometry(.0285, .0036, 8, 26), 0xd6ac5c, EX, 0, .002, 0, .12, 0], [schnur([[EX + .028, -.004, 0], [EX + .036, -.05, -.004], [EX + .022, -.1, -.01]], .0016, 10), 0xd6ac5c]]);
    else if (L.brille > 1) G.brille = bunt([-1, 1].flatMap(s => [[L.brille === 4 ? new T.TorusGeometry(.036, .0034, 6, 4).rotateZ(PI / 4).scale(1.1, .82, 1) : new T.TorusGeometry(.0275, .0028, 6, 22), L.brille === 4 ? 0x5a2320 : 0x2a2320, s * EX, 0, .0, 0, s * .12], [schnur([[s * .07, .004, 0], [s * .1, .006, -.045], [s * .122, .004, -.135]], .0026, 8), 0x2a2320]]).concat([[cyl(.0026, .0026, .034, 5), 0x2a2320, 0, .006, .001, 0, 0, PI / 2]], L.brille === 3 ? [-1, 1].map(s => [sph(1, 16, 10), 0x14181d, s * EX, 0, 0, 0, s * .12, 0, .0275, .0275, .004]) : []));
    G.vb = VB; menschGeo.set(key, G); if (menschGeo.size > 24) { const [alt, g] = menschGeo.entries().next().value; menschGeo.delete(alt); Object.values(g).flat().forEach(x => x && x.dispose && x.dispose()); } // selten genutzte Formen freigeben
    return G;
  }
  /* WERKZEUG je Rolle: a = matte Teile, b = glänzende, k = Kurbel (dreht um die Hochachse) an kp. Vorderseite zeigt nach +z. */
  const werkGeo = {}, H2 = Math.PI / 2;
  const kurbel = (len, f = 0xb98a3a) => [[cyl(.009, .009, .024, 10), f, 0, .012], [box(len, .006, .012), f, len / 2, .024], [cyl(.0035, .0035, .03, 8), f, len, .036], [sph(.0095, 10, 8), 0x9c3428, len, .052]];
  function werkForm(r) {
    if (werkGeo[r]) return werkGeo[r]; const G = {};
    if (r === 'blitz') { G.a = bunt([[box(.15, .088, .052), 0x23262a], [box(.152, .034, .054), 0x8b6844, 0, -.003], [box(.05, .026, .045), 0x23262a, 0, .056], [box(.03, .02, .006), 0x0c0e10, 0, .057, -.024], [box(.034, .05, .008), 0x33373c, .045, -.004, -.028]]); G.b = bunt([[cyl(.032, .036, .05, 20), 0x34383d, 0, -.005, .047, H2], [new T.TorusGeometry(.03, .005, 6, 20), 0xb9bec2, 0, -.005, .072], [sph(.026, 14, 8), 0x1a2c48, 0, -.005, .064, 0, 0, 0, 1, 1, .5], [box(.036, .018, .006), 0xf4efda, 0, .057, .024], [cyl(.009, .009, .012, 10), 0xc0432f, .055, .049], [cyl(.014, .015, .008, 14), 0xb9bec2, -.05, .047]]); G.k = bunt(kurbel(.034, 0xb9bec2)); G.kp = [-.05, .05, 0]; }
    if (r === 'mech') { const z = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const w of [-1, 1]) z.push([sph(.011, 8, 6), 0xc99a44, x * .062, y * .044, w * .05]); G.a = bunt([[box(.13, .092, .105), 0x7a3428], [box(.134, .012, .109), 0x50341c, 0, .046], [box(.134, .012, .109), 0x50341c, 0, -.046], [box(.09, .05, .004), 0xe8d2a0, 0, 0, .054], [new T.TorusGeometry(.012, .004, 6, 12, 3.6), 0x9c3428, -.018, .004, .057], [new T.TorusGeometry(.012, .004, 6, 12, 3.6), 0x2f6a68, .018, -.002, .057, 0, 0, 2]]); G.b = bunt([...z, [cone(.034, .055, 16), 0xc99a44, .036, .082, .01, Math.PI - .5], [cyl(.006, .006, .04, 8), 0xc99a44, .036, .06, 0]]); G.k = bunt(kurbel(.04)); G.kp = [-.03, .052, 0]; }
    if (r === 'lauf') { G.a = bunt([[cyl(.043, .043, .006, 26), 0xf3efe0, 0, 0, -.0095, H2], ...[...Array(12)].map((_, i) => [box(.003, i % 3 ? .006 : .012, .002), 0x20242a, S(i / 6 * Math.PI) * .035, C(i / 6 * Math.PI) * .035, -.0135, 0, 0, -i / 6 * Math.PI])]); G.b = bunt([[cyl(.05, .05, .018, 28), 0xc9ccd0, 0, 0, 0, H2], [new T.TorusGeometry(.049, .005, 8, 28), 0xe8eaec, 0, 0, -.009], [cyl(.008, .008, .02, 10), 0xc9ccd0, 0, .058], [cyl(.005, .005, .016, 8), 0xc9ccd0, .036, .042, 0, 0, 0, -.7]]); G.k = bunt([[cyl(.014, .014, .013, 16), 0xe0a83c, 0, .008], ...[...Array(8)].map((_, i) => [box(.004, .013, .004), 0x9c7426, S(i * .785) * .014, .008, C(i * .785) * .014])]); G.kp = [0, .066, 0]; G.z = bunt([[box(.0035, .036, .002), 0xc0432f, 0, .014], [sph(.005, 8, 6), 0xc0432f]]); }
    if (r === 'sani') { G.a = bunt([[cyl(.043, .038, .062, 22, true), 0xf0ece0], [cyl(.038, .038, .004, 22), 0xf0ece0, 0, -.03], [cyl(.0415, .0415, .004, 22), 0xe8c9a0, 0, .02], [new T.TorusGeometry(.043, .004, 6, 22), 0xffffff, 0, .031, 0, H2], [herz(.017), 0xb5322c, 0, 0, -.0425, 0, Math.PI], [herz(.017), 0xb5322c, 0, 0, .0425], [cyl(.022, .022, .05, 18), 0xf6f2e8, .072, -.008, .01, 0, 0, H2], [cyl(.008, .008, .052, 10), 0xc9b98e, .072, -.008, .01, 0, 0, H2]]); G.k = bunt([[cyl(.004, .005, .12, 8), 0x8a5a34, .017, .058, 0, 0, 0, -.16], [sph(1, 10, 8), 0x8a5a34, .008, .0, 0, 0, 0, 0, .01, .016, .005]]); G.kp = [0, .02, 0]; }
    return werkGeo[r] = G;
  }
  const matMensch = () => menschMat = menschMat || { stoff: new T.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, side: 2 }), glatt: new T.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .3 }), refl: new T.MeshStandardMaterial({ color: 0xe9e2b0, roughness: .5, metalness: .1, emissive: 0x8a8455, emissiveIntensity: .5, side: 2 }), aus: new T.MeshStandardMaterial({ color: 0x6d6a5c, roughness: .2, metalness: .3 }), an: new T.MeshBasicMaterial({ color: 0xfff0c8 }), kegel: new T.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: .07, depthWrite: false, side: 2, blending: T.AdditiveBlending, fog: false }), kg: cone(1.5, 6, 20) };
  function werkzeug(r, M = matMensch()) { const G = werkForm(r), root = new T.Group(); if (G.a) add(root, G.a, M.stoff); if (G.b) add(root, G.b, M.glatt); const k = grp(root, ...G.kp); add(k, G.k, r === 'sani' ? M.stoff : M.glatt); const z = G.z ? add(root, G.z, M.glatt, 0, 0, -.014) : null; return { root, kurbel: k, zeiger: z }; }
  /* EIGENE HÄNDE in der Ich-Ansicht: hängt an der Kamera. Klein und nah gebaut, damit nichts in Wände ragt.
     o: { teil: 'leer'|'lampe'|'werk', zug 0..1 (gezogen), hoch 0..1 (vors Auge), dreh 0..1 (kurbeln), w = Kurbelwinkel, an, voll, move, step } */
  let handMat = null;
  function haende(rolle, look) {
    const r = LEUTE[rolle] ? rolle : 'mech', G = menschBau(r, lookText(lookListe(look))), M = handMat = handMat || Object.fromEntries(Object.entries(matMensch()).map(([k, m]) => [k, m.isMaterial ? m.clone() : m])), root = new T.Group(), K = .42, PI = Math.PI, in1 = grp(root); in1.scale.setScalar(K);
    const arm = i => { const g = grp(in1), a = grp(g); a.rotation.order = 'YXZ'; a.position.y = 0; add(a, G.unterarm, M.stoff, 0, .235); add(a, G.armrefl, M.refl, 0, .235); add(a, G.hand[i], M.stoff); return { g, a }; }; const re = arm(0), li = arm(1);
    const lampe = grp(re.a, .012, -.05, .004); add(lampe, G.lampe, M.glatt); const linse = add(lampe, G.linse, M.aus, 0, -.1915), lk = grp(lampe, 0, -.045, .017); lk.rotation.x = H2; add(lk, bunt(kurbel(.03)), M.glatt);
    const W = werkzeug(r, M), wg = grp(in1); wg.add(W.root); W.root.rotation.y = PI; root.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.frustumCulled = false; } });
    const zu = (a, b, u) => a + (b - a) * u, v = new T.Vector3(), e = u => u * u * (3 - 2 * u); let kick = 0;
    return { root, werk: W, stoss() { kick = 1; }, anim(t, dt, o) {
      kick = Math.max(0, kick - dt * 4); const z = e(clampT(o.zug)), h = e(clampT(o.hoch)), d = e(clampT(o.dreh)), sx = S(o.step * PI) * .012 * o.move, sy = -Math.abs(C(o.step * PI)) * .014 * o.move + S(t * 1.6) * .003, mitLampe = o.teil === 'lampe';
      root.visible = o.teil !== 'leer' && z > .01; if (!root.visible) return; lampe.visible = mitLampe; wg.visible = !mitLampe; linse.material = o.an ? M.an : M.aus;
      if (mitLampe) { // kommt von der rechten Hüfte; beim Kurbeln vor den Bauch, die linke Hand dreht
        re.g.position.set(zu(zu(.42, .23, z), .1, d) + sx, zu(zu(-.62, -.235, z), -.165, d) + sy, zu(zu(-.1, -.4, z), -.4, d)); re.a.rotation.set(zu(zu(.2, H2 + .03, z), H2 + .3, d), zu(zu(-.5, .09, z), .62, d), zu(0, -.25, d)); lk.rotation.z = -o.w;
        li.g.visible = d > .02; re.a.updateMatrix(); re.g.updateMatrix(); lampe.updateMatrix(); lk.updateMatrix(); v.set(.03, .05, 0).applyMatrix4(lk.matrix).applyMatrix4(lampe.matrix).applyMatrix4(re.a.matrix).applyMatrix4(re.g.matrix); li.g.position.set(zu(-.35, v.x - .03, d), zu(-.6, v.y, d), v.z + .05); li.a.rotation.set(H2 + .42, -.6, .5); return; }
      // Werkzeug: Hüfte -> tief gehalten -> vors Auge oder geneigt zum Aufkurbeln
      const ruhX = r === 'lauf' ? .16 : .13; wg.position.set(zu(zu(zu(.4, ruhX, z), 0, h), 0, d) + sx, zu(zu(zu(-.62, -.24, z), r === 'blitz' ? -.135 : -.1, h), -.155, d) + sy - kick * .012, zu(zu(zu(-.15, -.4, z), -.36, h), -.36, d) + kick * .03); wg.rotation.set(zu(zu(zu(-.6, .22, z), 0, h), .8, d) + kick * .12, zu(zu(zu(-.7, r === 'lauf' ? .15 : -.28, z), 0, h), 0, d), 0);
      W.kurbel.rotation.y = -o.w; if (W.zeiger) W.zeiger.rotation.z = (o.voll ? 0 : o.lade || 0) * PI * 2 + (o.act > 0 ? -t * 6 : 0);
      wg.updateMatrix(); W.root.updateMatrix(); W.kurbel.updateMatrix(); const halb = { blitz: .085, mech: .078, lauf: .045, sani: .045 }[r];
      // linke Hand hält, rechte Hand hält oder folgt der Kurbel
      v.set(-halb, r === 'lauf' ? -.03 : -.012, .03).applyMatrix4(wg.matrix); li.g.visible = r !== 'lauf' || d > .02 || true; li.g.position.copy(v); li.g.position.x -= .012; li.a.rotation.set(H2 + .42, -.5, .5);
      const l = { blitz: .034, mech: .04, lauf: .0, sani: .024 }[r]; v.set(l, r === 'sani' ? .11 : .045, 0).applyMatrix4(W.kurbel.matrix).applyMatrix4(W.root.matrix).applyMatrix4(wg.matrix); const kx = v.x + .055, ky = v.y - .016, kz = v.z + .005; v.set(halb + (r === 'sani' ? .05 : 0), -.012, .03).applyMatrix4(wg.matrix); re.g.position.set(zu(v.x + .012, kx, d), zu(v.y, ky, d), zu(v.z, kz, d)); re.g.visible = r !== 'lauf' || d > .3; re.a.rotation.set(H2 + .42, zu(.5, .75, d), -.5);
    } };
  }
  // Rechte Hand mit beweglichen Fingern für die Arbeit am Gerät. Ursprung = Griffpunkt zwischen den Fingern, der Arm geht nach +y
  function arbeitshand(rolle, look) {
    const r = LEUTE[rolle] ? rolle : 'mech', l = lookListe(look), L = lookWert(r, l), G = menschBau(r, lookText(l)), M = matMensch(), root = new T.Group(), HM = mat(new T.Color(L.hand).getHex(), .8, 0), K = 1, a = grp(root, -.01, .09, .01); a.scale.setScalar(K);
    const arm = add(a, G.unterarm, M.stoff, 0, .235, 0); add(a, G.armrefl, M.refl, 0, .235); add(a, cyl(.054, .066, 1.3, 16), HM, 0, .87, 0).material = new T.MeshStandardMaterial({ color: L.c, roughness: .9 });
    add(a, sph(1, 18, 12), HM, 0, -.032, 0, 0, 0, 0, .021, .046, .041); const F = []; const glied = (p, l, d) => { const g = grp(p); add(g, new T.CapsuleGeometry(d, l, 4, 10), HM, 0, -l / 2 - d * .4, 0); return g; };
    for (let i = 0; i < 4; i++) { const k = [.92, 1, .95, .78][i], w = grp(a, 0, -.066 + (i === 3 ? .008 : 0), .028 - i * .0188); w.rotation.x = (1.5 - i) * -.05; const g1 = glied(w, .03 * k, .0102), g2 = glied(g1, .022 * k, .0095), g3 = glied(g2, .014 * k, .0088); g2.position.y = -.04 * k; g3.position.y = -.031 * k; F.push([g1, g2, g3, i]); }
    const dw = grp(a, -.004, -.03, .036), d1 = glied(dw, .026, .0115), d2 = glied(d1, .018, .0105); d2.position.y = -.034; root.traverse(o => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } });
    return { root, griff(z) { F.forEach(([a, b, c, i]) => { a.rotation.z = -.12 - z * (.95 + i * .05); b.rotation.z = -.16 - z * 1.15; c.rotation.z = -.1 - z * .7; }); dw.rotation.set(-.75 + z * .35, 0, -.35 - z * .75); d2.rotation.z = -z * .6; } };
  }
  function mensch(rolle = 'mech') { // 'rolle' oder 'rolle:aussehen'
    const [r0, look] = String(rolle).split(':'), r = LEUTE[r0] ? r0 : 'mech', G = menschBau(r, lookText(lookListe(look))), L = LEUTE[r], root = new T.Group(), p = {}, PI = Math.PI;
    const M = matMensch();
    const L1 = .41, L2 = .4, HOCH = .918, BALL = .163, FERSE = .106, SOHLE = .09;
    p.hip = grp(root, 0, HOCH, 0); add(p.hip, G.becken, M.stoff, 0, 0, 0, 0, 0, 0, L.w, 1, 1);
    p.legs = [-1, 1].map(s => { const a = grp(p.hip, s * .092, -.02, 0); a.rotation.order = 'ZXY'; add(a, G.schenkel, M.stoff); const b = grp(a, 0, -L1, 0); add(b, G.wade, M.stoff); const f = grp(b, 0, -L2, 0); add(f, G.fuss, M.stoff); return { a, b, f, s }; });
    p.body = grp(p.hip); const J = grp(p.body); J.scale.x = L.w; add(J, G.rumpf, M.stoff); add(J, G.refl, M.refl); if (G.glanz) add(J, G.glanz, M.glatt);
    p.arms = [-1, 1].map((s, i) => { const a = grp(p.body, s * .2 * L.w, .458, 0); a.rotation.order = 'ZXY'; add(a, G.arm, M.stoff); if (G.binde) add(a, G.binde, M.stoff); const b = grp(a, 0, -.27, 0); add(b, G.unterarm, M.stoff); add(b, G.armrefl, M.refl); const h = grp(b, 0, -.235, 0); add(h, G.hand[i], M.stoff); return { a, b, h, s }; });
    p.torch = grp(p.arms[0].h, .012, -.05, .004); add(p.torch, G.lampe, M.glatt); p.lens = add(p.torch, G.linse, M.aus, 0, -.1915); p.cone = new T.Mesh(M.kg, M.kegel); p.cone.position.y = -3.2; p.torch.add(p.cone);
    const WZ = werkzeug(r); p.werk = grp(p.body); p.werk.add(WZ.root); let fl = 0, flT = 0; if (r === 'blitz') { p.blitz = new T.Sprite(new T.SpriteMaterial({ map: BLITZ(), color: 0xfff3d6, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); p.blitz.position.set(0, .057, .045); p.blitz.visible = false; WZ.root.add(p.blitz); } p.neck = grp(p.body, 0, .655, 0); p.head = p.neck; add(p.head, G.kopf, M.stoff); p.eyes = grp(p.head, 0, .118, .106); add(p.eyes, G.auge, M.glatt); p.iris = add(p.eyes, G.iris, M.glatt); p.lid = add(p.eyes, G.lid, M.stoff); if (G.brille) add(p.eyes, G.brille, M.glatt, 0, 0, .031);
    p.brow = [-1, 1].map(s => add(p.head, G.braue, M.stoff, s * .044, .152, .123)); p.mouth = add(p.head, G.mund, M.stoff, 0, .04, G.vb ? .1385 : .1295); const haar = G.str.length ? haarPhysik(p.head, G.str) : null;
    root.traverse(o => { if (o.isMesh && (o.material === M.kegel || o.parent === p.eyes || o === p.lens)) o.castShadow = false; });
    let hu = 0, sz = 0, ar = 0, wh = 0, wk = 0, lt = null, d = 0, k = 0, li = 0, sch = .8, px = 0, pz = 0, ps = 0, dx = 0, dz = 1; const zu = (a, b, u) => a + (b - a) * u;
    // Bein auf den Knöchelpunkt rechnen (z vor, y hoch, ab Boden), pit = Neigung der Hüfte, fw = Neigung des Fußes
    const bein = (l, hy, pit, x, y, z, fw) => {
      const ox = -.02, hY = hy + ox * C(pit), hZ = ox * S(pit), vy = y - hY, vz = z - hZ, D = Math.max(.12, Math.min(L1 + L2 - .002, Math.hypot(vy, vz, x))), al = Math.acos((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)), kn = PI - Math.acos((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2)), th = Math.atan2(-vz, -vy) - al;
      l.a.rotation.x = th - pit; l.a.rotation.z = Math.atan2(x, Math.max(.2, -vy)); l.b.rotation.x = kn; l.f.rotation.x = fw - th - kn;
    };
    return { root, p, h: 1.8, face: 1.63, rolle: r, blitz() { fl = 1; }, anim(t, o) {
      if (p.blitz) { fl = Math.max(0, fl - Math.max(0, t - flT) * 3.2); flT = t; p.blitz.visible = fl > 0; p.blitz.material.opacity = Math.min(1, fl * 1.6); p.blitz.scale.setScalar(.25 + (1 - fl) * 1.1); }
      let dt = lt === null ? 1 : t - lt; lt = t; if (dt < 0 || dt > .4) dt = 1; const e = Math.min(1, dt * 9), w = clampT(o.move), sc = o.scare || 0, al = Math.max(o.alert || 0, sc);
      d += ((o.down ? 1 : 0) - d) * Math.min(1, dt * 6); k += ((o.crouch && !o.down ? 1 : 0) - k) * e; li += ((o.light && !o.down ? 1 : 0) - li) * e; hu += ((o.hurt && !o.down ? 1 : 0) - hu) * e; sz += ((o.sitz && !o.down ? 1 : 0) - sz) * e; ar += ((o.arbeit && !o.down ? 1 : 0) - ar) * e;
      // Schrittlänge und Laufrichtung aus der echten Bewegung, damit der Standfuß nicht gleitet
      const q = root.position, mx = q.x - px, mz = q.z - pz, ds = o.step - ps, m = Math.hypot(mx, mz), ry = root.rotation.y; px = q.x; pz = q.z; ps = o.step;
      if (m > .002 && m < 1 && ds > .002) { sch += (Math.max(.5, Math.min(1.1, m / ds)) - sch) * Math.min(1, dt * 6); dx += ((mx * C(ry) - mz * S(ry)) / m - dx) * e; dz += ((mx * S(ry) + mz * C(ry)) / m - dz) * e; } else if (m < 1e-5) { dx -= dx * e; dz += (1 - dz) * e; sch += (.8 - sch) * e; }
      const st = Math.min(1, .8 / sch), A = sch * st / 2 * w, renn = weich(.88, 1.02, sch) * w, kopfruck = S(t * 23) * .02 * al, atem = S(t * (1.5 + al * 3));
      const hoehe = zu(zu(HOCH - .012 + atem * .002, HOCH - .092 - .02 * renn + .018 * C((o.step) * PI * 2) * w, w), .5 + .012 * C(o.step * PI * 2) * w, k), hy = zu(zu(hoehe, .57, sz), .18, d), pit = zu(.03 * w + .1 * renn + k * .3 - sc * .08, -1.42, d);
      p.hip.position.y = hy; p.hip.rotation.x = pit; /* pit, hy bleiben für die Beine gleich */ const fz = [0, 0];
      p.legs.forEach((l, i) => {
        const f = ((o.step - .5 - (i ? 0 : 1)) % 2 + 2) % 2; let z, wi, he = 0, u = f / st;
        if (f < st) { z = A - 2 * A * u; wi = u < .16 ? -.34 * (1 - u / .16) : u > .6 ? .62 * weich(.6, 1.1, u) * 1.2 : 0; } else { u = (f - st) / (2 - st); const g = u * u * (3 - 2 * u); z = -A + 2 * A * g; wi = zu(.65, -.34, weich(.1, .95, u)) + .35 * S(PI * u) * (1 - u); he = (.075 + .1 * renn) * S(PI * u); }
        const vor = dz < -.3 ? -.3 : 1; wi *= w * vor * (1 - .5 * k); he *= w; fz[i] = z * dz; const ruhe = (1 - w) * (i ? .035 : -.03) + k * (1 - w) * (i ? .12 : -.13); if (k > .01 && !i) wi += .5 * k * (1 - w);
        let zz = z * dz + ruhe, xx = z * dx * .8 + l.s * (.012 + .03 * k), yy; const cw = C(wi), swi = S(wi); // Abrollen um Ballen oder Ferse
        if (wi > 0) { yy = SOHLE * cw + BALL * swi; zz += BALL + SOHLE * swi - BALL * cw; } else { yy = SOHLE * cw - FERSE * swi; zz += -FERSE + SOHLE * swi + FERSE * cw; } yy += he;
        const dy = i ? .092 : .125, dzz = i ? .46 + .02 * S(t * 1.7) : .795, dw = i ? 0 : -1.25; zz = zu(zz, .4, sz); bein(l, hy, pit, zu(xx, l.s * .05, d), zu(yy, dy, d), zu(zz, dzz, d), zu(wi, dw, d)); l.f.rotation.y = l.s * .12 * (1 - w);
      });
      // Oberkörper dreht gegen das Becken, Arme schwingen gegen die Beine
      const tw = (fz[1] - fz[0]) * .28; p.hip.rotation.y = -tw * .35 * (1 - d); p.body.rotation.y = tw * .9; p.body.rotation.x = k * (.14 + .17 * w) + .012 * atem + d * .1 - sc * .1 + hu * (.16 + .05 * w * S(o.step * PI)); p.body.rotation.z = hu * .06; const RX = pit + p.body.rotation.x, [a0, a1] = p.arms;
      const s0 = fz[1] * -1.5 * (1 - k * .5), s1 = fz[0] * -1.5 * (1 - k * .5), hoch = sc * (1 - d);
      a0.a.rotation.x = zu(zu(s0 + .06 - k * .3 - renn * .1, -.62 - RX * .8 + S(t * .9) * .02, li), .1, d) - hoch * .5; a0.a.rotation.z = zu(-.13, -.05, li) - d * .28; a0.b.rotation.x = zu(zu(-.22 - renn * .9 - w * .15, -.72, li), -.34, d) - hoch * .5;
      a0.h.rotation.x = zu(0, -PI / 2 - RX - a0.a.rotation.x - a0.b.rotation.x + atem * .01, li); a0.h.rotation.z = zu(.02, .05 + S(t * .7) * .03 * (1 - al), li);
      a1.a.rotation.x = zu(s1 + .05 - k * .55 - renn * .1, -1.75 + S(t * 3) * .16, d) - hoch * 1.7; a1.a.rotation.z = .13 + d * .2 + S(t * 3 + 1) * .12 * d - hoch * .35; a1.b.rotation.x = zu(-.24 - renn * .9 - w * .15 - k * .5, -.35 + S(t * 3 - .6) * .25, d) - hoch * 1.35; a1.h.rotation.x = d * -.25 - hoch * .5;
      { const b = hu * (1 - hoch) * (1 - .4 * renn); a1.a.rotation.x = zu(a1.a.rotation.x, -.42, b); a1.a.rotation.y = -.95 * b; a1.a.rotation.z = zu(a1.a.rotation.z, .3, b); a1.b.rotation.x = zu(a1.b.rotation.x, -1.45, b); } // verletzt: Hand auf den Bauch
      // Werkzeug: hand 1 = Lampe, 2 = Werkzeug in der Hand, 3 = vor dem Gesicht, 4 = aufkurbeln
      const hd = d > .5 ? 0 : o.hand; wh += ((hd === 3 ? 1 : 0) - wh) * e; wk += ((hd === 4 ? 1 : hd === 2 ? .6 : 0) - wk) * e; const wb = Math.max(wh, wk); p.torch.visible = hd === undefined || hd === 1; p.werk.visible = r === 'blitz' || wb > .15;
      p.werk.position.set(0, zu(zu(.265, .2, wk), .7, wh), zu(zu(.188, .37, wk), .36, wh)); p.werk.rotation.x = -.5 * wk * (1 - wh); if (hd === 4) WZ.kurbel.rotation.y = t * 9;
      if (wb > .02) { const vz = [a0, a1]; vz.forEach((q, i) => { const s = i ? 1 : -1, kr = i === 0 && hd === 4 ? 1 : 0; q.a.rotation.x = zu(q.a.rotation.x, zu(-.75, -1.5, wh) - RX + kr * S(t * 9) * .08, wb); q.a.rotation.z = zu(q.a.rotation.z, -s * .1 + kr * C(t * 9) * .06, wb); q.b.rotation.x = zu(q.b.rotation.x, zu(-1.0, -1.15, wh), wb); q.b.rotation.z = zu(0, -s * .55, wb); q.h.rotation.x = zu(q.h.rotation.x, .3, wb); }); } else { a0.b.rotation.z = a1.b.rotation.z = 0; }
      if (ar > .02) for (const [q, s, f] of [[a0, -1, 0], [a1, 1, 1.9]]) { q.a.rotation.x = zu(q.a.rotation.x, -.95 - RX + S(t * 5.3 + f) * .14, ar); q.a.rotation.z = zu(q.a.rotation.z, s * .1 + C(t * 3.7 + f) * .07, ar); q.b.rotation.x = zu(q.b.rotation.x, -.75 + C(t * 5.3 + f) * .2, ar); q.b.rotation.z = zu(q.b.rotation.z, s * -.25, ar); q.h.rotation.x = zu(q.h.rotation.x, -.25 + S(t * 6.1 + f) * .3, ar); q.h.rotation.z = zu(q.h.rotation.z, 0, ar); }
      p.cone.visible = li > .6 && p.torch.visible; p.lens.material = li > .6 ? M.an : M.aus;
      // Blick: im Leerlauf umschauen, bei Gefahr hastig; Blinzeln
      const um = S(t * .53) * S(t * .31 + 1), ha = S(t * 2.7) * S(t * 1.9 + .6); p.head.rotation.y = (um * .5 * (1 - w * .6) * (1 - al) + ha * .45 * al * (1 - sc)) * (1 - .6 * d) - tw * .55; p.head.rotation.x = zu(-RX * .85 + .03 * S(t * .7), .42, d) + kopfruck - sc * .06; p.head.rotation.z = d * .12 * S(t * .8) + um * .05;
      const bl = (t * .37) % 1, bz = bl > .955 && al < .9 ? S((bl - .955) / .045 * PI) : 0; p.lid.rotation.x = zu(zu(-.42, -.95, al), .1 + .2 * S(t * .9), d) + bz * 1.6; p.iris.position.x = (um * (1 - al) + ha * al) * .0055; p.iris.position.y = -.002 * d;
      p.brow.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.set(0, s * .3, s * (-.07 - .36 * Math.max(al, d * .8))); b.position.y = .152 + .011 * al - .002 * d; }); p.mouth.scale.set(1 - .3 * al - .1 * d, 1 + 3.2 * al + 1.2 * d * (.6 + .4 * atem), 1);
      if (haar) haar(dt);
    } };
  }
  return { AUSSEHEN, lookListe, lookText, lookWert, werkzeug, haende, arbeitshand, mensch, hauer, stelz, motte, pfennig, canvasTex, merge, add, grp, mat, sph, cyl, box, cone, tor };
})();
