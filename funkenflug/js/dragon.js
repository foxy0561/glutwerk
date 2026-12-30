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

// ---------- Körper aus einem Guss: Hals, Rumpf und Schwanz sind eine Haut über Knochen ----------
// Querschnitte vom Kopf zum Schwanz: [z, y, halbe Breite, halbe Höhe]
const TAIL_Z = -0.58, SEG = 0.3, TAIL_Y = 0.82;
const NECK1 = [0, 0.98, 0.46], NECK2 = [0, 1.24, 0.68], HEAD = [0, 1.52, 0.86];
const STATIONS = [[0.88, 1.5, 0.15, 0.15], [0.77, 1.33, 0.165, 0.18], [0.66, 1.16, 0.2, 0.225], [0.51, 1.0, 0.285, 0.3], [0.3, 0.885, 0.365, 0.38],
  [0.05, 0.85, 0.375, 0.365], [-0.2, 0.86, 0.33, 0.315], [-0.42, 0.86, 0.315, 0.3], [-0.64, 0.83, 0.225, 0.235], [-0.88, TAIL_Y, 0.17, 0.18]];
const RADIAL = 18;

// Knochen: 0 Rumpf, 1 Hals unten, 2 Hals oben, 3.. Schwanzglieder. Die Geometrie teilen sich alle Drachen.
function bodyGeometry(segs, crest) {
  const end = TAIL_Z - segs * SEG, st = STATIONS.slice(), rest = 6;
  for (let i = 1; i <= rest; i++) { const k = i / rest, r = 0.165 * (1 - k) ** 0.9 + 0.045; st.push([-0.88 + (end + 0.88) * k, TAIL_Y, r, r * 1.05]); }
  const path = new THREE.CatmullRomCurve3(st.map((q) => new THREE.Vector3(0, q[1], q[0])), false, 'centripetal');
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  const at = (k, f) => { const i = Math.min(st.length - 2, Math.floor(k)), g = (q) => st[Math.max(0, Math.min(st.length - 1, q))][f]; return cr(g(i - 1), g(i), g(i + 1), g(i + 2), k - i); };
  const pos = [], info = [], si = [], sw = [], idx = [];
  const rings = [], N = segs > 5 ? 52 : 44;
  let len = 0, prev = null;
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = path.getPoint(t), k = t * (st.length - 1);
    if (prev) len += p.distanceTo(prev);
    prev = p; rings.push({ p, d: path.getTangent(t), s: len, rx: at(k, 2), ry: at(k, 3) });
  }
  const arc = (j) => rings.reduce((a, r) => { const d = Math.hypot(r.p.y - j[1], r.p.z - j[2]); return d < a[0] ? [d, r.s] : a; }, [9, 0])[1];
  const n1 = arc(NECK1), n2 = arc(NECK2);
  const weights = (r) => {
    if (r.p.z < TAIL_Z + SEG / 2) { // Schwanz: weich von Glied zu Glied
      const q = Math.min(segs, (TAIL_Z - r.p.z) / SEG + 0.5), b = Math.floor(q), f = q - b, id = (g) => (g < 1 ? 0 : 2 + g);
      return b >= segs ? [id(segs), id(segs), 1, 0] : [id(b), id(b + 1), 1 - f, f];
    }
    const u = (j, w) => THREE.MathUtils.smoothstep(j - r.s, -w, w), a = u(n1, 0.2), b = u(n2, 0.16);
    return b > 0 ? [1, 2, 1 - b, b] : [0, 1, 1 - a, a];
  };
  const put = (x, y, z, i0, i1, i2, i3, w) => { pos.push(x, y, z); info.push(i0, i1, i2, i3); si.push(w[0], w[1], 0, 0); sw.push(w[2], w[3], 0, 0); };
  for (const r of rings) {
    const w = weights(r);
    for (let j = 0; j <= RADIAL; j++) { // Naht oben auf dem Rücken, 0 = Bauchmitte
      const a = (j / RADIAL) * 2 - 1, x = Math.sin(a * Math.PI) * r.rx, h = -Math.cos(a * Math.PI) * r.ry;
      put(x, r.p.y + h * r.d.z * -1, r.p.z + h * r.d.y, a, r.s, r.rx, 0, w);
    }
  }
  const row = RADIAL + 1;
  for (let i = 0; i < N; i++) for (let j = 0; j < RADIAL; j++) { const a = i * row + j, b = a + row; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const last = rings[N], tipI = pos.length / 3;
  put(0, last.p.y, last.p.z - 0.04, 1, last.s, last.rx, 0, weights(last));
  for (let j = 0; j < RADIAL; j++) idx.push(N * row + j, tipI, N * row + j + 1);
  if (crest) { // Zacken vom Nacken bis zum Schwanz, nach hinten geneigt
    let gap = 0, old = null;
    for (const r of rings) {
      const top = [r.p.y - r.d.z * r.ry, r.p.z + r.d.y * r.ry];
      if (old) gap -= Math.hypot(top[0] - old[0], top[1] - old[1]);
      old = top;
      if (r.s < 0.2 || gap > 0 || r.s > len - 0.12) continue;
      const w = weights(r), u = r.s / len, h = 0.1 + 0.13 * Math.sin(Math.PI * Math.min(1, u * 1.25 + 0.12)), l = h * 0.62, wd = h * 0.24;
      const up = [-r.d.z, r.d.y], bk = [r.d.y, r.d.z], base = r.ry - 0.035;
      const V = (x, b, o) => [x, r.p.y + up[0] * o + bk[0] * b, r.p.z + up[1] * o + bk[1] * b];
      const A = V(0, -l, base), B = V(wd, 0, base - 0.01), C = V(0, l, base), D = V(-wd, 0, base - 0.01), T = V(0, l * 0.75, base + h);
      for (const f of [[A, T, B], [B, T, C], [C, T, D], [D, T, A]]) for (const v of f) { idx.push(pos.length / 3); put(...v, 1, r.s, r.rx, 1, w); }
      gap = l * 2.05;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aBody', new THREE.Float32BufferAttribute(info, 4));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx); g.computeVertexNormals();
  const nr = g.attributes.normal, v = new THREE.Vector3(), v2 = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { // Naht glätten
    const a = i * row, b = a + RADIAL;
    v.fromBufferAttribute(nr, a).add(v2.fromBufferAttribute(nr, b)).normalize(); nr.setXYZ(a, v.x, v.y, v.z); nr.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

// Bauchplatten, Streifen und Flecken rechnet die Grafikkarte direkt auf die Haut: nichts steht ab, keine Extra-Teile.
const PATTERN_ID = { none: 0, stripes: 1, spots: 2, belly: 3, crest: 0 };
function skinMaterial(body, acc, light, pattern) {
  const m = body.clone(), u = { uAcc: { value: acc.color }, uLight: { value: light.color }, uPat: { value: PATTERN_ID[pattern] } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aBody; varying vec4 vBody;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBody = aBody;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vBody; uniform vec3 uAcc, uLight; uniform int uPat;
float ffHash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float ffSpot(float row, float side, float s, float a, float r, float lo, float hi, float size, float px) {
  float h = ffHash(row * 3.1 + side * 7.7), rad = size * (0.75 + 0.5 * ffHash(row + side * 5.3)) * min(1.0, 0.35 + r * 2.2);
  float c = min(mix(lo, hi, h), 1.0 - rad / (3.1416 * r) - 0.02), d = length(vec2((a - c) * 3.1416 * r, s)) / rad, w = min(0.5, px / rad);
  return 1.0 - smoothstep(1.0 - w, 1.0 + w, d);
}`).replace('#include <color_fragment>', `#include <color_fragment>
{
  float a = abs(vBody.x), s = vBody.y, e = fwidth(a) + 0.001, px = fwidth(s);
  if (vBody.w > 0.5) diffuseColor.rgb = uAcc;
  else {
    if (uPat == 1) {
      float q = abs(fract(s / 0.27) - 0.5) * 0.27, hw = 0.062 * clamp((a - 0.42) / 0.4, 0.0, 1.0), w = px;
      diffuseColor.rgb = mix(diffuseColor.rgb, uAcc, (1.0 - smoothstep(hw - w, hw + w, q)) * step(0.42, a));
    } else if (uPat == 2) {
      float sd = step(0.0, vBody.x), r1 = floor(s / 0.21), r2 = floor(s / 0.16 + 0.5);
      float k = max(ffSpot(r1, sd, s - (r1 + 0.5) * 0.21, a, vBody.z, 0.56, 0.74, 0.085, px), ffSpot(r2 + 40.0, sd, s - r2 * 0.16, a, vBody.z, 0.8, 0.95, 0.055, px));
      diffuseColor.rgb = mix(diffuseColor.rgb, uAcc, k);
    }
    float p = fract(s / 0.115), wd = (uPat == 3 ? 0.36 : 0.29) + 0.035 * sin(p * 3.1416);
    float b = 1.0 - smoothstep(wd - e, wd + e, a), lw = px / 0.115;
    float line = (1.0 - smoothstep(0.07, 0.12 + lw, min(p, 1.0 - p))) * clamp(1.4 - lw * 2.0, 0.0, 1.0);
    vec3 plate = (uPat == 3 ? uAcc : uLight) * (1.0 - 0.38 * line);
    diffuseColor.rgb = mix(diffuseColor.rgb, plate, b);
  }
}`);
  };
  m.customProgramCacheKey = () => 'ff-drachenhaut';
  return m;
}

export function buildDragon(cfgIn) {
  const cfg = sanitizeDragon(cfgIn);
  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, flatShading: true, ...extra });
  const body = mat(cfg.body, { flatShading: false }), acc = mat(cfg.accent), dark = mat('#1d161d'), white = mat('#ffffff');
  const light = mat(new THREE.Color(cfg.body).lerp(new THREE.Color('#fff6d8'), 0.4));
  const wingM = mat(cfg.wing, { side: THREE.DoubleSide });
  const M = (geo, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; if (parent) parent.add(o); return o; };

  const root = new THREE.Group();
  // pivot sitzt in der Körpermitte: Drehungen (Salto, Wirbel) laufen um den Bauch
  const pivot = new THREE.Group(); pivot.position.y = 0.85; root.add(pivot);
  const rig = new THREE.Group(); rig.position.y = -0.85; pivot.add(rig);

  // Knochen: der Hals trägt den Kopf, der Schwanz ist eine Gliederkette
  const bone = (p, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); p.add(b); return b; };
  const spine = bone(rig, 0, 0, 0);
  const neck1 = bone(spine, ...NECK1), neck2 = bone(neck1, 0, NECK2[1] - NECK1[1], NECK2[2] - NECK1[2]);
  const tailSegs = [], segN = cfg.tail === 'whip' ? 8 : 5;
  for (let i = 0; i < segN; i++) tailSegs.push(i ? bone(tailSegs[i - 1], 0, 0, -SEG) : bone(spine, 0, TAIL_Y, TAIL_Z));

  // Haut: Hals, Rumpf und Schwanz in einem Stück
  const crest = cfg.pattern === 'crest';
  const skin = new THREE.SkinnedMesh(G('body' + segN + crest, () => bodyGeometry(segN, crest)), skinMaterial(body, acc, light, cfg.pattern));
  skin.castShadow = true; rig.add(skin);
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton([spine, neck1, neck2, ...tailSegs]);
  skin.bind(skeleton, skin.matrixWorld);
  skin.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, -0.6), segN > 5 ? 3 : 2.3); // fest, gilt für jede Pose

  // Kopf
  const head = new THREE.Group(); head.position.set(0, HEAD[1] - NECK2[1], HEAD[2] - NECK2[2]); neck2.add(head);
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
    M(G('thigh' + back, () => { // Schenkel in Tropfenform, oben im Körper, unten schmal am Knie
      const q = back ? [[0, 0.2], [0.09, 0.18], [0.155, 0.1], [0.175, 0], [0.155, -0.12], [0.11, -0.25], [0.082, -0.37]] : [[0, 0.2], [0.08, 0.17], [0.12, 0.08], [0.13, -0.03], [0.115, -0.15], [0.09, -0.27], [0.082, -0.37]];
      return new THREE.LatheGeometry(new THREE.SplineCurve(q.map((v) => new THREE.Vector2(...v)).reverse()).getPoints(12), 14).scale(0.93, 1, 1.05);
    }), body, 0, 0, 0, lg);
    const knee = new THREE.Group(); knee.position.y = -0.36; lg.add(knee);
    M(SPH(0.074, 12, 8), body, 0, 0, 0, knee);
    M(G('lowleg', () => new THREE.CylinderGeometry(0.078, 0.066, 0.3, 14)), body, 0, -0.15, 0, knee);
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
    const arm = M(G('bone', () => new THREE.CylinderGeometry(0.035, 0.02, 1.3, 5)), body, 0.65, 0.01, -0.06, p);
    arm.rotation.z = Math.PI / 2;
    wings.push(p);
  }

  // Schwanzspitze
  const tip = new THREE.Group(); tip.position.z = -SEG; tailSegs[segN - 1].add(tip);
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
    // Schwanz: hängt in einem Bogen, streckt sich in der Luft, die Welle läuft bis zur Spitze durch
    const air = !onGround, kt2 = Math.min(1, dt * 12), spin = an === 'spin';
    tailSegs.forEach((s, i) => {
      const u = i / (segN - 1), rest = i === 0 ? -0.28 : -0.14 + u * 0.36;
      const wave = Math.sin(time * (move > 0.1 ? 6 : 2.4) - i * 0.75) * (0.06 + u * 0.09 + move * 0.05);
      const ty = spin ? 0.08 : wave, tx = spin ? (i === 0 ? 0.15 : 0) : rest * (air ? 0.35 : 1) + Math.sin(time * 1.7 - i * 0.6) * 0.025 + (an === 'upper' ? 0.2 * sp : 0);
      s.rotation.y = lerp(s.rotation.y, ty, kt2); s.rotation.x = lerp(s.rotation.x, tx, kt2);
    });
    // Hals: atmet im Stand, federt beim Laufen, senkt sich im Hornsturm, streckt sich in der Luft. Der Kopf gleicht aus.
    let nx = Math.sin(time * 1.5) * 0.025 + Math.sin(time * 22) * 0.035 * (onGround ? move : 0), hx = Math.sin(time * 1.5) * 0.04;
    if (mode === 'ram') { nx = 0.3; hx = 0.3; }
    else if (st.breathing) { nx = 0.06; hx = -0.15 + Math.sin(time * 30) * 0.03; }
    else if (an === 'upper') { nx = -0.12 * sp; hx = -0.5 * sp; }
    else if (mode === 'glide' || mode === 'fly') nx = 0.2;
    const ny = move < 0.1 && onGround && !an && !st.breathing ? Math.sin(time * 0.6) * 0.1 : 0, kn = Math.min(1, dt * 12);
    neck1.rotation.x = lerp(neck1.rotation.x, nx, kn); neck2.rotation.x = lerp(neck2.rotation.x, nx, kn);
    neck1.rotation.y = lerp(neck1.rotation.y, ny, kn); neck2.rotation.y = neck1.rotation.y;
    head.rotation.x = hx - neck1.rotation.x - neck2.rotation.x;
  }
  function dispose() { skeleton.dispose(); skin.material.dispose(); }
  return { group: root, update, dispose, mouth, head, cfg };
}
