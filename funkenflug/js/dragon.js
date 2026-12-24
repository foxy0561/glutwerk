// Baut einen Drachen prozedural aus einer Konfiguration. Blickrichtung +Z, Füße bei y=0.
import * as THREE from 'three';

export const OPTIONS = {
  pattern: ['none', 'stripes', 'spots', 'belly', 'crest'],
  horns: ['none', 'straight', 'curved', 'ram', 'crown'],
  wings: ['bat', 'feather', 'round', 'blade'],
  tail: ['spike', 'club', 'fin', 'whip'],
  eyes: ['round', 'slit', 'glow', 'sleepy'],
};
export const COLORS = ['body', 'accent', 'wing', 'eye', 'breath'];
export const PALETTE = ['#e8452c', '#ff8c2b', '#ffd23f', '#9be04a', '#3fae5a', '#2fb5a0', '#3c8dde', '#5a5fe0', '#9a4fd6', '#e05a9a',
  '#f2efe6', '#9aa3ad', '#3a3340', '#7a4a2a'];

export function defaultDragon() {
  return { body: '#e8452c', accent: '#ffd23f', wing: '#ff8c2b', eye: '#3cd0ff', breath: '#ff8a1c',
    pattern: 'belly', horns: 'curved', wings: 'bat', tail: 'spike', eyes: 'round' };
}
export function randomDragon() {
  const r = (a) => a[Math.floor(Math.random() * a.length)];
  const d = {};
  for (const c of COLORS) d[c] = r(PALETTE);
  d.breath = r(['#ff8a1c', '#ff4b2b', '#3cd0ff', '#b05cff', '#5cff8a', '#ffe14b', '#ff5cc8']);
  for (const k in OPTIONS) d[k] = r(OPTIONS[k]);
  return d;
}
// Prüft fremde (Netzwerk-)Daten, damit nur gültige Werte benutzt werden.
export function sanitizeDragon(cfg) {
  const d = defaultDragon();
  if (!cfg || typeof cfg !== 'object') return d;
  for (const c of COLORS) if (typeof cfg[c] === 'string' && /^#[0-9a-f]{6}$/i.test(cfg[c])) d[c] = cfg[c];
  for (const k in OPTIONS) if (OPTIONS[k].includes(cfg[k])) d[k] = cfg[k];
  return d;
}

const geoCache = {};
const G = (key, make) => geoCache[key] || (geoCache[key] = make());
const SPH = (r, w = 12, h = 10) => G('s' + r + w + h, () => new THREE.SphereGeometry(r, w, h));

function wingShape(kind) {
  const shapes = [];
  if (kind === 'feather') {
    for (let i = 0; i < 5; i++) {
      const a = -0.3 + i * 0.22, L = 1.55 - i * 0.17, W = 0.17;
      const s = new THREE.Shape();
      for (let k = 0; k <= 16; k++) {
        const u = (k / 16) * Math.PI * 2, ex = (Math.cos(u) + 1) * L / 2, ey = Math.sin(u) * W;
        const x = ex * Math.cos(a) - ey * Math.sin(a), y = ex * Math.sin(a) + ey * Math.cos(a);
        k ? s.lineTo(x, y) : s.moveTo(x, y);
      }
      shapes.push(s);
    }
    return shapes;
  }
  const s = new THREE.Shape();
  const pts = {
    bat: [[0, 0], [0.55, -0.16], [1.55, -0.25], [1.25, 0.32], [1.0, 0.2], [0.8, 0.55], [0.55, 0.36], [0.32, 0.62], [0, 0.45]],
    blade: [[0, 0], [1.75, -0.12], [0.7, 0.28], [0.25, 0.58], [0, 0.4]],
  }[kind];
  if (pts) { s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); }
  else s.absellipse(0.72, 0.15, 0.74, 0.42, 0, Math.PI * 2, false, 0); // rund
  shapes.push(s);
  return shapes;
}

export function buildDragon(cfgIn) {
  const cfg = sanitizeDragon(cfgIn);
  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, flatShading: true, ...extra });
  const body = mat(cfg.body), acc = mat(cfg.accent), dark = mat('#1d161d'), white = mat('#ffffff');
  const light = mat(new THREE.Color(cfg.body).lerp(new THREE.Color('#fff6d8'), 0.4));
  const wingM = mat(cfg.wing, { side: THREE.DoubleSide });
  const M = (geo, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; if (parent) parent.add(o); return o; };

  const root = new THREE.Group();
  // pivot sitzt in der Körpermitte: Drehungen (Salto, Wirbel) laufen um den Bauch
  const pivot = new THREE.Group(); pivot.position.y = 0.85; root.add(pivot);
  const rig = new THREE.Group(); rig.position.y = -0.85; pivot.add(rig);

  // Rumpf
  const torso = M(SPH(0.5, 14, 10), body, 0, 0.85, 0, rig); torso.scale.set(0.8, 0.75, 1.25);
  const belly = M(SPH(0.5, 14, 10), cfg.pattern === 'belly' ? acc : light, 0, 0.74, 0.06, rig); belly.scale.set(0.64, 0.56, 1.05);
  const neck = M(G('neck', () => new THREE.CylinderGeometry(0.19, 0.27, 0.62, 8)), body, 0, 1.2, 0.6, rig); neck.rotation.x = 0.7;

  // Kopf
  const head = new THREE.Group(); head.position.set(0, 1.52, 0.86); rig.add(head);
  M(SPH(0.3), body, 0, 0, 0, head).scale.set(1.1, 1, 1.15);
  M(G('snout', () => new THREE.BoxGeometry(0.36, 0.24, 0.42)), body, 0, -0.07, 0.3, head);
  M(G('jaw', () => new THREE.BoxGeometry(0.3, 0.08, 0.36)), light, 0, -0.2, 0.26, head);
  M(SPH(0.03, 6, 4), dark, 0.08, 0.02, 0.51, head); M(SPH(0.03, 6, 4), dark, -0.08, 0.02, 0.51, head);
  for (const sx of [1, -1]) {
    const eg = new THREE.Group(); eg.position.set(0.17 * sx, 0.08, 0.17); eg.rotation.y = 0.5 * sx; head.add(eg);
    if (cfg.eyes === 'glow') {
      M(SPH(0.1), new THREE.MeshBasicMaterial({ color: cfg.eye }), 0, 0, 0, eg);
    } else if (cfg.eyes === 'slit') {
      M(SPH(0.088), mat(cfg.eye), 0, 0, 0, eg);
      M(G('slit', () => new THREE.BoxGeometry(0.02, 0.12, 0.03)), dark, 0, 0, 0.075, eg);
    } else {
      M(SPH(0.088), white, 0, 0, 0, eg);
      M(SPH(0.05), mat(cfg.eye), 0, 0.005, 0.055, eg);
      M(SPH(0.025, 6, 4), dark, 0, 0.005, 0.095, eg);
      if (cfg.eyes === 'sleepy') {
        const lid = M(G('lid', () => new THREE.SphereGeometry(0.096, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)), body, 0, 0, 0, eg);
        lid.rotation.x = 0.55;
      }
    }
  }
  // Hörner
  const hornM = mat(new THREE.Color(cfg.accent).lerp(new THREE.Color('#fff1d0'), 0.5));
  for (const sx of [1, -1]) {
    if (cfg.horns === 'straight') {
      const h = M(G('hornS', () => new THREE.ConeGeometry(0.065, 0.5, 6)), hornM, 0.13 * sx, 0.32, -0.12, head);
      h.rotation.set(-0.95, 0, -0.25 * sx);
    } else if (cfg.horns === 'curved') {
      const h = M(G('hornC', () => new THREE.TorusGeometry(0.2, 0.045, 6, 12, Math.PI)), hornM, 0.13 * sx, 0.2, -0.2, head);
      h.rotation.y = Math.PI / 2;
    } else if (cfg.horns === 'ram') {
      const h = M(G('hornR', () => new THREE.TorusGeometry(0.14, 0.06, 6, 14, Math.PI * 1.6)), hornM, 0.3 * sx, 0.12, -0.06, head);
      h.rotation.y = Math.PI / 2; h.rotation.z = 0.6;
    } else if (cfg.horns === 'crown' && sx === 1) {
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.45;
        const c = M(G('hornK', () => new THREE.ConeGeometry(0.045, 0.26, 5)), hornM, Math.sin(a) * 0.22, 0.28, -0.08 - Math.cos(a) * 0.12, head);
        c.rotation.x = -0.5; c.rotation.z = -a * 0.6;
      }
    }
  }

  // Beine
  // Beine: Hüfte sitzt im Bauch, Oberschenkel, Knie, Unterschenkel, Fuß mit Krallen
  const legs = [], knees = [];
  const clawM = mat('#f4ead2');
  for (const [x, z, back] of [[0.24, 0.36, 0], [-0.24, 0.36, 0], [0.26, -0.34, 1], [-0.26, -0.34, 1]]) {
    const lg = new THREE.Group(); lg.position.set(x, 0.72, z); rig.add(lg);
    const thigh = M(SPH(back ? 0.2 : 0.16, 12, 10), body, 0, -0.02, 0, lg); thigh.scale.set(0.85, 1.1, 1.05);
    M(G('upleg' + back, () => new THREE.CylinderGeometry(back ? 0.12 : 0.1, 0.085, 0.36, 10)), body, 0, -0.2, 0, lg);
    const knee = new THREE.Group(); knee.position.y = -0.36; lg.add(knee);
    M(SPH(0.085, 10, 8), body, 0, 0, 0, knee);
    M(G('lowleg', () => new THREE.CylinderGeometry(0.08, 0.07, 0.3, 10)), body, 0, -0.15, 0, knee);
    const foot = M(SPH(0.1, 10, 8), light, 0, -0.3, 0.05, knee); foot.scale.set(1.1, 0.55, 1.5);
    for (const cx of [-0.05, 0, 0.05]) { const c = M(G('toe', () => new THREE.ConeGeometry(0.025, 0.09, 6)), clawM, cx, -0.31, 0.19, knee); c.rotation.x = Math.PI / 2; }
    legs.push(lg); knees.push(knee);
  }

  // Flügel
  const wingGeo = G('wing' + cfg.wings, () => {
    const g = new THREE.ShapeGeometry(wingShape(cfg.wings)); g.rotateX(-Math.PI / 2); return g;
  });
  const wings = [];
  for (const sx of [1, -1]) {
    const p = new THREE.Group(); p.position.set(0.26 * sx, 1.12, 0.2); p.scale.x = sx; rig.add(p);
    M(wingGeo, wingM, 0, 0, 0, p);
    const bone = M(G('bone', () => new THREE.CylinderGeometry(0.035, 0.02, 1.3, 5)), body, 0.65, 0.01, -0.06, p);
    bone.rotation.z = Math.PI / 2;
    wings.push(p);
  }

  // Schwanz (Gliederkette)
  const tailSegs = [];
  let parent = rig, n = cfg.tail === 'whip' ? 8 : 5;
  for (let i = 0; i < n; i++) {
    const seg = new THREE.Group();
    seg.position.set(0, i === 0 ? 0.82 : 0, i === 0 ? -0.58 : -0.3);
    if (i === 0) seg.rotation.x = -0.25;
    parent.add(seg);
    const r = Math.max(0.05, 0.22 - i * (cfg.tail === 'whip' ? 0.022 : 0.035));
    M(SPH(Math.round(r * 100) / 100, 8, 6), body, 0, 0, -0.12, seg).scale.set(1, 1, 1.6);
    tailSegs.push(seg); parent = seg;
  }
  const tip = new THREE.Group(); tip.position.z = -0.3; parent.add(tip);
  if (cfg.tail === 'spike' || cfg.tail === 'whip') {
    const c = M(G('tspike' + cfg.tail, () => new THREE.ConeGeometry(cfg.tail === 'whip' ? 0.07 : 0.13, 0.38, 6)), acc, 0, 0, -0.05, tip);
    c.rotation.x = -Math.PI / 2;
  } else if (cfg.tail === 'club') {
    M(SPH(0.17, 10, 8), acc, 0, 0, -0.05, tip);
    for (let i = 0; i < 4; i++) {
      const c = M(G('tstud', () => new THREE.ConeGeometry(0.05, 0.16, 5)), hornM, 0, 0, -0.05, tip);
      const a = i * Math.PI / 2; c.position.x += Math.cos(a) * 0.16; c.position.y += Math.sin(a) * 0.16; c.rotation.z = a - Math.PI / 2;
    }
  } else {
    const fin = M(G('tfin', () => {
      const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.28, 0.35); s.lineTo(0, 0.75); s.lineTo(-0.28, 0.35); s.lineTo(0, 0);
      const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.rotateZ(Math.PI / 2); return g;
    }), wingM, 0, 0, 0.05, tip);
  }

  // Muster
  if (cfg.pattern === 'stripes') {
    for (const z of [-0.32, -0.05, 0.22]) {
      const f = Math.sqrt(1 - (z / 0.63) ** 2);
      const ring = M(G('ring', () => new THREE.TorusGeometry(1, 0.07, 5, 20)), acc, 0, 0.85, z, rig);
      ring.scale.set(0.41 * f, 0.385 * f, 1);
    }
  } else if (cfg.pattern === 'spots') {
    const sp = [[0.15, 0.2], [-0.2, 0.1], [0.05, -0.2], [-0.12, -0.38], [0.22, -0.1], [-0.05, 0.35], [0.18, -0.42], [-0.25, -0.2]];
    for (const [x, z] of sp) {
      const yy = 0.375 * Math.sqrt(Math.max(0, 1 - (x / 0.4) ** 2 - (z / 0.625) ** 2));
      const s = M(SPH(0.075, 8, 6), acc, x, 0.85 + yy - 0.01, z, rig); s.scale.set(1, 0.35, 1);
    }
  } else if (cfg.pattern === 'crest') {
    for (let i = 0; i < 6; i++) {
      const z = 0.4 - i * 0.18, yy = 0.375 * Math.sqrt(Math.max(0, 1 - (z / 0.625) ** 2));
      const c = M(G('crest', () => new THREE.ConeGeometry(0.06, 0.2, 4)), acc, 0, 0.85 + yy + 0.05, z, rig);
      c.rotation.x = -0.4;
    }
  }

  const mouth = new THREE.Object3D(); mouth.position.set(0, -0.1, 0.6); head.add(mouth);

  let time = Math.random() * 10;
  const lerp = THREE.MathUtils.lerp;
  const wingState = { z: 1, y: 0.9, s: 0.7 };
  function update(dt, st = {}) {
    time += dt;
    const mode = st.mode || 'ground', move = st.move || 0;
    let wz, wy, ws;
    if (mode === 'fly') { wz = 0.15 + Math.sin(time * 9) * 0.8; wy = 0.1; ws = 1; }
    else if (mode === 'glide') { wz = 0.1 + Math.sin(time * 2) * 0.05; wy = 0.15; ws = 1; }
    else if (mode === 'air') { wz = 0.5 + Math.sin(time * 12) * 0.6; wy = 0.3; ws = 0.9; }
    else if (mode === 'ram') { wz = 1.3; wy = 1.1; ws = 0.6; }
    else { wz = 0.55 + Math.sin(time * 2) * 0.04; wy = 1.2; ws = 0.62; }
    const k = Math.min(1, dt * (mode === 'fly' ? 30 : 10));
    wingState.z = lerp(wingState.z, wz, k); wingState.y = lerp(wingState.y, wy, k); wingState.s = lerp(wingState.s, ws, k);
    wings[0].rotation.set(0, wingState.y, wingState.z); wings[1].rotation.set(0, -wingState.y, -wingState.z);
    for (const w of wings) { const s = wingState.s; w.scale.set(Math.sign(w.scale.x) * s, s, s); }

    const onGround = mode === 'ground' || mode === 'ram';
    const an = st.anim || '', at = st.animT || 0, sp = Math.sin(Math.min(1, at) * Math.PI);
    legs.forEach((l, i) => {
      let target = onGround ? Math.sin(time * (mode === 'ram' ? 18 : 11) + (i === 0 || i === 3 ? 0 : Math.PI)) * (mode === 'ram' ? 1 : 0.7) * Math.max(move, mode === 'ram' ? 1 : 0) : (i < 2 ? -0.6 : 0.9);
      if ((an === 'claw1' && i === 0) || (an === 'claw2' && i === 1) || (an === 'airclaw' && i < 2)) target = -2.3 * sp;
      if (an === 'upper' && i < 2) target = -2.6 * sp;
      if (an === 'pound') target = i < 2 ? -1.2 : 1.2;
      l.rotation.x = lerp(l.rotation.x, target, Math.min(1, dt * (an ? 30 : 15)));
      // Knie beugt sich beim Zurückschwingen, damit der Fuß nicht über den Boden schleift
      const kt = onGround ? Math.max(0, Math.sin(time * (mode === 'ram' ? 18 : 11) + (i === 0 || i === 3 ? 0 : Math.PI) + 1.2)) * 0.9 * move : (i < 2 ? 0.9 : -0.6) * (mode === 'ground' ? 0 : 1);
      knees[i].rotation.x = lerp(knees[i].rotation.x, i < 2 ? kt : -kt * 0.8, Math.min(1, dt * 15));
    });
    const bob = onGround ? Math.abs(Math.sin(time * 11)) * 0.06 * move : Math.sin(time * 3) * 0.05;
    pivot.position.y = 0.85 + bob;
    const pitch = mode === 'fly' ? (st.pitch || 0) : mode === 'ram' ? 0.25 : 0;
    // Angriffs-Posen
    let rx = null, ry = 0, rz = null;
    if (an === 'claw1') { rx = 0.18 * sp; ry = -0.45 * sp; }
    else if (an === 'claw2') { rx = 0.18 * sp; ry = 0.45 * sp; }
    else if (an === 'spin') { ry = -Math.min(1, at) * Math.PI * 2; rx = 0.05; }
    else if (an === 'upper') { rx = -0.9 * sp; }
    else if (an === 'airclaw') { rx = Math.min(1, at) * Math.PI * 2; }
    else if (an === 'pound') { rx = at * 16; }
    else if (an === 'hurt') { rz = Math.sin(at * 30) * 0.25 * (1 - Math.min(1, at)); }
    if (rx !== null) pivot.rotation.x = rx; else pivot.rotation.x = lerp(pivot.rotation.x % (Math.PI * 2), pitch, Math.min(1, dt * 8));
    pivot.rotation.y = ry;
    pivot.rotation.z = rz !== null ? rz : lerp(pivot.rotation.z, st.bank || 0, Math.min(1, dt * 5));
    tailSegs.forEach((s, i) => { s.rotation.y = an === 'spin' ? 0.05 : Math.sin(time * 3 - i * 0.7) * (0.12 + move * 0.08); s.rotation.x = an === 'spin' && i === 0 ? 0.2 : (i === 0 ? -0.25 : 0); });
    head.rotation.x = st.breathing ? -0.15 + Math.sin(time * 30) * 0.03 : an === 'upper' ? -0.5 * sp : Math.sin(time * 1.5) * 0.04;
  }
  return { group: root, update, mouth, head, cfg };
}
