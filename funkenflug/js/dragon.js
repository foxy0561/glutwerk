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

// ---------- Körper aus einem Guss: Hals, Rumpf und Schwanz sind eine Haut über Knochen ----------
// Querschnitte vom Kopf zum Schwanz: [z, y, halbe Breite, halbe Höhe]
const TAIL_Z = -0.58, SEG = 0.3, TAIL_Y = 0.82;
const NECK1 = [0, 0.98, 0.46], NECK2 = [0, 1.24, 0.68], HEAD = [0, 1.52, 0.86];
const STATIONS = [[0.88, 1.5, 0.15, 0.15], [0.77, 1.33, 0.165, 0.18], [0.66, 1.16, 0.2, 0.225], [0.51, 1.0, 0.285, 0.3], [0.3, 0.885, 0.365, 0.38],
  [0.05, 0.85, 0.375, 0.365], [-0.2, 0.86, 0.33, 0.315], [-0.42, 0.86, 0.315, 0.3], [-0.64, 0.83, 0.225, 0.235], [-0.88, TAIL_Y, 0.17, 0.18]];
const RADIAL = 18;

// ---------- Kopf: Schädel mit Schnauze und Unterkiefer, gehört zur selben Haut ----------
// Was die Grafikkarte wie färbt (aBody.w)
const SKIN = 0, ACCENT = 1, FACE = 2, MOUTH = 3, TONGUE = 4, TOOTH = 5, DARK = 6, WHITE = 7, IRIS = 8, GLOW = 9, SHINE = 10;
const JAW = [0, -0.13, 0], EYE = [0.205, 0.105, 0.185], EYE_YAW = 0.72, EYE_R = 0.095;
// Querschnitte von hinten nach vorn: [z, oben, unten, halbe Breite, breiteste Höhe, Rundung oben, Rundung unten] (1 = rund, kleiner = kantiger)
const SKULL = [[-0.35, 0.001, -0.001, 0.001, 0, 1, 1], [-0.31, 0.15, -0.13, 0.16, 0, 1, 1], [-0.2, 0.255, -0.21, 0.265, 0, 1, 1], [-0.05, 0.3, -0.245, 0.31, 0, 1, 1],
  [0.08, 0.29, -0.205, 0.305, 0, 1, 0.85], [0.19, 0.23, -0.125, 0.255, 0, 1, 0.55], [0.29, 0.15, -0.1, 0.2, 0, 0.9, 0.45], [0.39, 0.108, -0.096, 0.172, 0, 0.8, 0.45],
  [0.48, 0.095, -0.1, 0.155, -0.005, 0.8, 0.5], [0.535, 0.05, -0.085, 0.115, -0.01, 0.9, 0.7], [0.557, -0.024, -0.026, 0.001, -0.025, 1, 1]];
const LOWER = [[-0.06, -0.13, -0.16, 0.02, -0.145, 1, 1], [-0.02, -0.11, -0.2, 0.17, -0.15, 0.5, 0.9], [0.1, -0.106, -0.235, 0.2, -0.15, 0.4, 0.9], [0.22, -0.108, -0.215, 0.185, -0.145, 0.4, 0.9],
  [0.34, -0.106, -0.195, 0.158, -0.14, 0.4, 0.9], [0.44, -0.108, -0.18, 0.135, -0.14, 0.4, 0.9], [0.495, -0.114, -0.16, 0.085, -0.135, 0.6, 1], [0.512, -0.135, -0.137, 0.001, -0.136, 1, 1]];
const LICK = [[0.06, -0.11, -0.12, 0.01, -0.115, 1, 1], [0.1, -0.09, -0.12, 0.07, -0.11, 0.8, 1], [0.24, -0.082, -0.12, 0.08, -0.105, 0.8, 1], [0.38, -0.088, -0.12, 0.062, -0.108, 0.8, 1], [0.425, -0.105, -0.115, 0.01, -0.11, 1, 1]];
// Wölbungen: Brauen, Nüstern, Wangen [x, y, z, Höhe, Größe]
const BUMPS = [[0.185, 0.2, 0.13, 0.042, 0.085], [0.085, 0.09, 0.46, 0.03, 0.042], [0.29, -0.1, 0.02, 0.025, 0.08]];
const catmull = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);

// put(x, y, z, a, s, r, Farbe, Gewichte) kommt vom Körper; Knochen ab `b0`: Kopf, Kiefer, Lid links, Lid rechts
function addHead(eyes, b0, pos, idx, seams, put) {
  const bone = (i) => [b0 + i, b0 + i, 1, 0], P = (x, y, z, a, s, r, c, w) => put(HEAD[0] + x, HEAD[1] + y, HEAD[2] + z, a, s, r, c, w);
  const surf = (st, k, a, bumps) => { // Punkt auf der Oberfläche: k = Stelle auf der Länge, a = -1..1 rundherum, 0 = unten
    const i = Math.min(st.length - 2, Math.floor(k)), g = (q, f) => st[Math.max(0, Math.min(st.length - 1, q))][f];
    const [z, top, bot, hw, mid, et, eb] = [0, 1, 2, 3, 4, 5, 6].map((f) => catmull(g(i - 1, f), g(i, f), g(i + 1, f), g(i + 2, f), k - i));
    const sn = Math.sin(a * Math.PI), cs = -Math.cos(a * Math.PI), e = cs > 0 ? et : eb;
    let x = Math.sign(sn) * Math.abs(sn) ** e * hw, y = mid + (cs > 0 ? (top - mid) * cs ** e : (bot - mid) * (-cs) ** e);
    if (bumps) for (const b of BUMPS) {
      const h = b[3] * Math.exp(-((Math.abs(x) - b[0]) ** 2 + (y - b[1]) ** 2 + (z - b[2]) ** 2) / (2 * b[4] ** 2)), l = Math.hypot(x, y) || 1;
      x += (x / l) * h; y += (y / l) * h;
    }
    return [x, y, z, hw];
  };
  const loft = (st, N, R, code, w, bumps) => {
    const base = pos.length / 3, row = R + 1;
    for (let i = 0; i <= N; i++) {
      for (let j = 0; j <= R; j++) { const a = (j / R) * 2 - 1, [x, y, z, r] = surf(st, (i / N) * (st.length - 1), a, bumps); P(x, y, z, Math.max(bumps && (z > 0.12 || z < -0.2) ? 0.36 : 0, Math.abs(a)), z, r, code, w); }
      seams.push([base + i * row, base + i * row + R]);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = base + i * row + j, b = a + row; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  };
  // Innenseite des Mauls: liegt hauchdünn auf Gaumen (dir -1) und Kiefer (dir 1)
  const lining = (st, k0, k1, a0, a1, dir, w) => {
    const base = pos.length / 3, N = 9, R = 6;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= R; j++) { const [x, y, z] = surf(st, k0 + (k1 - k0) * (i / N), a0 + (a1 - a0) * (j / R)); P(x, y + 0.004 * dir, z + (dir < 0 ? 0.003 : 0), 0.5, 0, 0.1, MOUTH, w); }
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = base + i * (R + 1) + j, b = a + R + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  };
  const v = new THREE.Vector3(), mx = new THREE.Matrix4(), my = new THREE.Matrix4();
  const add = (geo, m, code, w) => {
    const base = pos.length / 3, q = geo.attributes.position;
    for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(m); P(v.x, v.y, v.z, 0.4, 0.5, 0.1, code, w); }
    for (const i of geo.index.array) idx.push(base + i);
  };
  loft(SKULL, 24, 22, FACE, bone(0), true);
  loft(LOWER, 11, 14, FACE, bone(1));
  loft(LICK, 6, 8, TONGUE, bone(1));
  lining(SKULL, 3.6, 8.5, -0.36, 0.36, -1, bone(0));
  lining(LOWER, 1, 6, 0.68, 1.32, 1, bone(1));
  // Zähne: oben hängen sie über die Lippe, unten stehen sie innen
  const tooth = new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0); // Wurzel bei 0, Spitze oben
  for (const sx of [1, -1]) {
    for (const [x, z, h] of [[0.105, 0.485, 0.062], [0.15, 0.4, 0.04], [0.166, 0.33, 0.034]]) add(tooth, mx.makeRotationX(Math.PI).scale(v.set(h * 0.32, h, h * 0.32)).setPosition(x * sx, -0.082, z), TOOTH, bone(0));
    for (const [x, z, h] of [[0.075, 0.455, 0.045], [0.118, 0.37, 0.036]]) add(tooth, mx.makeScale(h * 0.32, h, h * 0.32).setPosition(x * sx, -0.112, z), TOOTH, bone(1));
    add(new THREE.SphereGeometry(1, 6, 5), mx.makeRotationY(0.55 * sx).scale(v.set(0.026, 0.017, 0.014)).setPosition(0.096 * sx, 0.083, 0.507), DARK, bone(0));
    // Auge: Kugel mit aufgelegter Iris, Pupille und Glanzpunkt, dazu ein Lid zum Blinzeln
    const at = mx.makeRotationY(EYE_YAW * sx).setPosition(EYE[0] * sx, EYE[1], EYE[2]).clone();
    const cap = (r, th, code, kx = 1, dx = 0, dy = 0) => add(new THREE.SphereGeometry(r, 12, 3, 0, Math.PI * 2, 0, th).rotateX(Math.PI / 2), my.copy(at).multiply(mx.makeRotationY(dx)).multiply(mx.makeRotationX(-dy)).scale(v.set(kx, 1, 1)), code, bone(0));
    add(new THREE.SphereGeometry(EYE_R, 12, 8), at, eyes === 'glow' ? GLOW : eyes === 'slit' ? IRIS : WHITE, bone(0));
    if (eyes === 'slit') cap(EYE_R + 0.002, 0.72, DARK, 0.3);
    else if (eyes !== 'glow') { cap(EYE_R + 0.0015, 0.66, IRIS); cap(EYE_R + 0.003, 0.36, DARK); }
    if (eyes !== 'glow') cap(EYE_R + 0.0045, 0.13, SHINE, 1, 0.22, 0.3);
    add(new THREE.SphereGeometry(EYE_R + 0.011, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), at, FACE, bone(sx > 0 ? 2 : 3));
  }
}

// Knochen: 0 Rumpf, 1 Hals unten, 2 Hals oben, 3.. Schwanzglieder, danach Kopf, Kiefer, Lider. Die Geometrie teilen sich alle Drachen.
function bodyGeometry(segs, crest, eyes) {
  const end = TAIL_Z - segs * SEG, st = STATIONS.slice(), rest = 6;
  for (let i = 1; i <= rest; i++) { const k = i / rest, r = 0.165 * (1 - k) ** 0.9 + 0.045; st.push([-0.88 + (end + 0.88) * k, TAIL_Y, r, r * 1.05]); }
  const path = new THREE.CatmullRomCurve3(st.map((q) => new THREE.Vector3(0, q[1], q[0])), false, 'centripetal');
  const at = (k, f) => { const i = Math.min(st.length - 2, Math.floor(k)), g = (q) => st[Math.max(0, Math.min(st.length - 1, q))][f]; return catmull(g(i - 1), g(i), g(i + 1), g(i + 2), k - i); };
  const pos = [], info = [], si = [], sw = [], idx = [], seams = [];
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
      put(x, r.p.y + h * r.d.z * -1, r.p.z + h * r.d.y, a, r.s, r.rx, SKIN, w);
    }
  }
  const row = RADIAL + 1;
  for (let i = 0; i < N; i++) for (let j = 0; j < RADIAL; j++) { const a = i * row + j, b = a + row; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const last = rings[N], tipI = pos.length / 3;
  put(0, last.p.y, last.p.z - 0.04, 1, last.s, last.rx, SKIN, weights(last));
  for (let j = 0; j < RADIAL; j++) idx.push(N * row + j, tipI, N * row + j + 1);
  for (let i = 0; i <= N; i++) seams.push([i * row, i * row + RADIAL]);
  addHead(eyes, 3 + segs, pos, idx, seams, put);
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
      for (const f of [[A, B, T], [B, C, T], [C, D, T], [D, A, T]]) for (const v of f) { idx.push(pos.length / 3); put(...v, 1, r.s, r.rx, ACCENT, w); }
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
  for (const [a, b] of seams) { // Naht glätten
    v.fromBufferAttribute(nr, a).add(v2.fromBufferAttribute(nr, b)).normalize(); nr.setXYZ(a, v.x, v.y, v.z); nr.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

// Bauchplatten, Streifen, Flecken, Maul und Augen rechnet die Grafikkarte direkt auf die Haut: nichts steht ab, keine Extra-Teile.
const PATTERN_ID = { none: 0, stripes: 1, spots: 2, belly: 3, crest: 0 };
function skinMaterial(body, acc, light, pattern, eye) {
  const m = body.clone(), u = { uAcc: { value: acc.color }, uLight: { value: light.color }, uPat: { value: PATTERN_ID[pattern] }, uEye: { value: new THREE.Color(eye) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aBody; varying vec4 vBody;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBody = aBody;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vBody; uniform vec3 uAcc, uLight, uEye; uniform int uPat;
float ffHash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float ffSpot(float row, float side, float s, float a, float r, float lo, float hi, float size, float px) {
  float h = ffHash(row * 3.1 + side * 7.7), rad = size * (0.75 + 0.5 * ffHash(row + side * 5.3)) * min(1.0, 0.35 + r * 2.2);
  float c = min(mix(lo, hi, h), 1.0 - rad / (3.1416 * r) - 0.02), d = length(vec2((a - c) * 3.1416 * r, s)) / rad, w = min(0.5, px / rad);
  return 1.0 - smoothstep(1.0 - w, 1.0 + w, d);
}`).replace('#include <color_fragment>', `#include <color_fragment>
{
  float a = abs(vBody.x), s = vBody.y, e = fwidth(a) + 0.001, px = fwidth(s);
  int part = int(vBody.w + 0.5);
  if (part == 1) diffuseColor.rgb = uAcc;
  else if (part == 2) { // Gesicht: Muster vom Nacken bis zur Stirn, Kinn und Lippe hell
    float back = (1.0 - smoothstep(-0.02, 0.16, s)) * step(-0.3, s);
    if (uPat == 1) {
      float q = abs(fract((s + 0.285) / 0.17) - 0.5) * 0.17, hw = 0.042 * clamp((a - 0.5) / 0.35, 0.0, 1.0) * back;
      diffuseColor.rgb = mix(diffuseColor.rgb, uAcc, (1.0 - smoothstep(hw - px, hw + px, q)) * step(0.5, a) * step(0.015, hw));
    } else if (uPat == 2) {
      float r1 = floor(s / 0.15);
      diffuseColor.rgb = mix(diffuseColor.rgb, uAcc, ffSpot(r1 + 9.0, 0.0, s - (r1 + 0.5) * 0.15, a, vBody.z, 0.62, 0.92, 0.055, px) * step(0.001, back));
    }
    diffuseColor.rgb = mix(diffuseColor.rgb, uPat == 3 ? uAcc : uLight, 1.0 - smoothstep(0.27 - e, 0.27 + e, a));
  } else if (part == 3) diffuseColor.rgb = vec3(0.16, 0.015, 0.025);
  else if (part == 4) diffuseColor.rgb = vec3(0.72, 0.13, 0.17);
  else if (part == 5) diffuseColor.rgb = vec3(0.9, 0.82, 0.64);
  else if (part == 6) diffuseColor.rgb = vec3(0.012, 0.008, 0.012);
  else if (part == 8) diffuseColor.rgb = uEye;
  else if (part == 9) diffuseColor.rgb = vec3(0.0);
  else if (part > 6) diffuseColor.rgb = vec3(1.0);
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
}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (vBody.w > 8.5) totalEmissiveRadiance += vBody.w > 9.5 ? vec3(0.8) : uEye;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vBody.w > 6.5) roughnessFactor = 0.25;');
  };
  m.customProgramCacheKey = () => 'ff-drachenhaut-2';
  return m;
}

// ---------- Flügel: Oberarm, Unterarm und Finger als Knochen, dazwischen Haut oder Federn. Beide Flügel sind ein Netz ----------
// Ausgebreitet, [außen, vorn] ab der Schulter: Ellbogen, Handgelenk, Fingerspitzen, Ansatz am Rücken. bay: Hinterrand eingebuchtet (+) oder rund (-)
const WING_AT = [0.2, 1.08, 0.24];
const WINGS = {
  bat: { elbow: [0.48, -0.2], wrist: [0.9, 0.2], tips: [[2.1, -0.16], [1.93, -0.78], [1.48, -1.14], [0.92, -1.2]], back: [-0.08, -0.66], bay: 0.2, bow: 0.12, dome: 0.085 },
  blade: { elbow: [0.5, -0.14], wrist: [1.0, 0.16], tips: [[2.35, -0.46], [1.72, -0.72], [1.1, -0.86]], back: [-0.08, -0.6], bay: 0.3, bow: 0.16, dome: 0.06 },
  round: { elbow: [0.44, -0.16], wrist: [0.8, 0.2], tips: [[1.78, 0.16], [1.86, -0.46], [1.5, -0.98], [0.92, -1.18]], back: [-0.08, -0.66], bay: -0.13, bow: 0.05, dome: 0.1 },
  feather: { elbow: [0.46, -0.18], wrist: [0.88, 0.16], tips: [[2.1, -0.22], [1.86, -0.8], [1.42, -1.08], [0.92, -1.12]], back: [-0.08, -0.64], bay: -0.03, bow: 0.1, dome: 0.03 },
};
const W_SKIN = 0, W_ARM = 1, W_CLAW = 2, W_QUILL = 3, W_COVER = 4;
const ELBOW_U = 0.5, step01 = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);

// Fingerlinie: v = 0 Handgelenk, 1 Spitze (auch etwas darüber hinaus)
function fingerPoint(w, i, v) {
  const [x0, z0] = w.wrist, [x1, z1] = w.tips[i], dx = x1 - x0, dz = z1 - z0, b = w.bow * 2 * v * (1 - v);
  return [x0 + dx * v - dz * b, 0.14 * v * (1 - v) * 2 - 0.1 * v * v, z0 + dz * v + dx * b];
}
// Knochen ab b0 je Seite: Oberarm, Unterarm, dann je Finger Grundglied und Endglied. Knochen 0 = Rumpf
function wingGeometry(w, b0) {
  const pos = [], info = [], si = [], sw = [], idx = [], n = w.tips.length, per = 2 + n * 2, feather = w === WINGS.feather;
  const E = [w.elbow[0], 0.05, w.elbow[1]], H = [w.wrist[0], 0, w.wrist[1]], mix = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);
  const fingerW = (i, v, k) => { const t = step01(v, 0.32, 0.68); return [[3 + i * 2, k * (1 - t)], [4 + i * 2, k * t]]; };
  const armW = (u, k) => { const t = step01(u, ELBOW_U - 0.12, ELBOW_U + 0.12); return [[2, k * (1 - t)], [1, k * t]]; }; // u: 0 Hand, 1 Schulter
  const armP = (u) => (u < ELBOW_U ? mix(H, E, u / ELBOW_U) : mix(E, [0, 0, 0], (u - ELBOW_U) / (1 - ELBOW_U)));
  // Fläche: t läuft vom vordersten Finger (0) bis zum Rücken (n), v vom Arm zum Hinterrand
  const surf = (t, v) => {
    const i = Math.max(0, Math.min(n - 1, Math.floor(t))), u = Math.max(0, Math.min(1, t - i)), q = v * (1 - (i === n - 1 ? Math.max(w.bay, w.bay * 0.3) : w.bay) * 4 * u * (1 - u) * v);
    let p, g;
    if (i < n - 1) { p = mix(fingerPoint(w, i, q), fingerPoint(w, i + 1, q), u); g = [...fingerW(i, q, 1 - u), ...fingerW(i + 1, q, u)]; } else {
      const f = fingerPoint(w, i, q), s = mix(H, [w.tips[i][0], -0.1, w.tips[i][1]], q), e = mix([w.tips[i][0], -0.1, w.tips[i][1]], [w.back[0], -0.07, w.back[1]], u), k = (1 - u) ** 2;
      p = mix(armP(u), e, q).map((x, j) => x + (f[j] - s[j]) * k);
      const arm = (1 - Math.min(1, q)) ** 1.5 * step01(u, 0, 0.25);
      g = [...fingerW(i, q, (1 - u) * (1 - arm)), [0, u * (1 - arm)], ...armW(u, arm)];
    }
    const bulge = 4 * u * (1 - u) * Math.sin(Math.PI * Math.min(1, v * 0.82 + 0.06));
    p[1] += w.dome * bulge;
    return { p, g, u, bulge };
  };
  for (const sx of [1, -1]) {
    const off = b0 - 1 + (sx < 0 ? per : 0);
    const put = (p, g, code, u, v, bulge) => {
      pos.push(WING_AT[0] * sx + p[0] * sx, WING_AT[1] + p[1], WING_AT[2] + p[2]); info.push(code, u, v, bulge);
      const best = g.slice().sort((a, b) => b[1] - a[1]).slice(0, 4), sum = best.reduce((a, b) => a + b[1], 0);
      for (let k = 0; k < 4; k++) { const b = best[k] || [0, 0]; si.push(b[0] ? b[0] + off : 0); sw.push(b[1] / sum); }
      return pos.length / 3 - 1;
    };
    const tri = (a, b, c) => (sx > 0 ? idx.push(a, b, c) : idx.push(a, c, b));
    const grid = (N, M, fn) => { // N Schritte nach innen, M Schritte nach hinten
      const base = pos.length / 3;
      for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) fn(i / N, j / M);
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = base + i * (M + 1) + j, b = a + M + 1; tri(a, a + 1, b); tri(b, a + 1, b + 1); }
    };
    const tube = (N, R, at, rad, code, wt) => {
      const base = pos.length / 3, d = new THREE.Vector3(), s = new THREE.Vector3(), y = new THREE.Vector3(0, 1, 0);
      const rings = [[0, -1, 0], [0, -0.6, 0.8]]; // Enden sind rund geschlossen: [Stelle, Versatz, Dicke]
      for (let i = 0; i <= N; i++) rings.push([i / N, 0, 1]);
      rings.push([1, 0.6, 0.8], [1, 1, 0]);
      for (const [k, o, th] of rings) {
        const r0 = rad(k), r = r0 * th, p = at(k), a = at(Math.max(0, k - 0.02)), b = at(Math.min(1, k + 0.02));
        d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); s.crossVectors(y, d).normalize(); const up = new THREE.Vector3().crossVectors(d, s); p[0] += d.x * o * r0; p[1] += d.y * o * r0; p[2] += d.z * o * r0;
        for (let j = 0; j < R; j++) { const c = Math.cos(j / R * Math.PI * 2) * r, e = Math.sin(j / R * Math.PI * 2) * r; put([p[0] + s.x * c + up.x * e, p[1] + s.y * c + up.y * e, p[2] + s.z * c + up.z * e], wt(k), code, 0, k, 0); }
      }
      for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < R; j++) { const a = base + i * R + j, b = base + i * R + (j + 1) % R; tri(a, b, a + R); tri(b, b + R, a + R); }
    };
    // Arm von der Schulter bis zur Hand, am Ellbogen rund
    tube(10, 7, (k) => { const u = 1 - k, r = 0.1, a = armP(Math.max(0, u - r)), b = armP(Math.min(1, u + r)), m = armP(u), f = Math.max(0, 1 - Math.abs(u - ELBOW_U) / r) * 0.5; return mix(m, mix(a, b, 0.5), f); },
      (k) => 0.085 - 0.042 * step01(k, 0, 0.5) + 0.012 * Math.exp(-(((k - 0.5) / 0.07) ** 2)) + 0.014 * step01(k, 0.9, 1), W_ARM, (k) => armW(1 - k, 1));
    // kleine Haut vor dem Ellbogen
    grid(6, 2, (a, b) => { const m = armP(a), c = mix(H, [0, 0, 0], a), p = mix(c, m, b); p[2] += 0.05 * Math.sin(a * Math.PI) * (1 - b); put(p, armW(a, 1), feather ? W_COVER : W_SKIN, 0.5, b * 0.3, 0); });
    if (feather) {
      // Lange Schwungfedern, darüber kurze Deckfedern; jede liegt wie ein Dachziegel leicht schräg
      const feathers = (list, len, lift, code) => list.forEach(([t, hw], i) => {
        const L = len * (i % 2 ? 0.965 : 1);
        grid(2, 7, (a, b0) => {
          const b = 1 - (1 - b0) ** 1.7, v = 0.04 + b * (L - 0.04), c = a * 2 - 1, wd = b > 0.7 ? Math.sqrt(Math.max(0.03, 1 - ((b - 0.7) / 0.3) ** 2)) : 1, s = surf(Math.max(0, Math.min(n, t + c * hw * wd)), v);
          s.p[1] += lift + c * 0.014 * b + (1 - c * c) * 0.012;
          put(s.p, s.g, code, a, b, s.bulge * 0.4);
        });
      });
      const row = (k, m) => { const l = []; for (let i = 0; i < k * (n - 1); i++) l.push([(i + 0.35) / k, 0.72 / k]); for (let i = 0; i < m; i++) l.push([n - 1 + (i + 0.4) / m, 0.78 / m]); return l; };
      feathers(row(3, 8), 1, 0, W_QUILL); feathers(row(2, 7), 0.56, 0.03, W_COVER);
    } else {
      for (let i = 0; i < n; i++) grid(i < n - 1 ? 6 : 10, 7, (a, b) => { const s = surf(i + Math.min(a, 0.99999), b); put(s.p, s.g, W_SKIN, a, b, s.bulge); });
      for (let i = 0; i < n; i++) tube(6, 5, (k) => fingerPoint(w, i, k * 1.03), (k) => 0.031 * (1 - k) ** 0.8 + 0.006 + 0.008 * Math.exp(-(((k - 0.5) / 0.05) ** 2)), W_ARM, (k) => fingerW(i, k, 1));
      // Daumenkralle am Handgelenk
      tube(3, 5, (k) => [H[0] + 0.02 + 0.05 * k, 0.02 + 0.05 * Math.sin(k * 2.4), H[2] + 0.02 + 0.17 * k], (k) => 0.032 * (1 - k) + 0.001, W_CLAW, () => [[2, 1]]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aWing', new THREE.Float32BufferAttribute(info, 4));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Adern, Saum, Federkiele und Farbverlauf rechnet die Grafikkarte. uWind wölbt die Haut beim Schlagen.
function wingMaterial(wing, body, claw) {
  const m = new THREE.MeshStandardMaterial({ color: wing, roughness: 0.6, side: THREE.DoubleSide });
  const u = { uWind: { value: 0 }, uSkin: { value: body.color }, uClaw: { value: claw.color } };
  m.userData.wind = u.uWind;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aWing; varying vec3 vWing; uniform float uWind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWing = aWing.xyz; transformed += normal * sign(normal.y) * aWing.w * uWind;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWing; uniform vec3 uSkin, uClaw;')
      .replace('#include <color_fragment>', `#include <color_fragment>
float thin = 0.0;
{
  int part = int(vWing.x + 0.5); float u = vWing.y, v = vWing.z, c = abs(u - 0.5) * 2.0;
  if (part == 1) diffuseColor.rgb = uSkin;
  else if (part == 2) diffuseColor.rgb = uClaw;
  else if (part == 0) { // Flughaut: am Arm dunkel, zum Rand hell, feine Adern schräg von den Fingern weg
    float q = v * 5.0 - c * 1.3, w = fwidth(q) + 0.001, d = abs(fract(q) - 0.5);
    float vein = (1.0 - smoothstep(0.03, 0.05 + w, d)) * clamp(1.2 - w * 2.5, 0.0, 1.0) * smoothstep(0.12, 0.3, v);
    diffuseColor.rgb *= mix(0.62, 1.08, smoothstep(0.0, 0.95, v)) * (1.0 - 0.2 * vein) * (1.0 - 0.16 * c * c);
    diffuseColor.rgb *= 1.0 - 0.38 * smoothstep(0.945, 0.965, v);
    thin = 1.0;
  } else { // Federn: heller Kiel, feine Äste, Deckfedern in Körperfarbe
    float q = v * 26.0 - c * 5.0, w = fwidth(q);
    diffuseColor.rgb = mix(diffuseColor.rgb, uSkin, part == 4 ? 1.0 : 0.0) * mix(0.72, 1.12, v) * (1.0 - 0.1 * clamp(1.0 - w, 0.0, 1.0) * step(0.5, fract(q)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), (part == 4 ? 0.12 : 0.3) * (1.0 - smoothstep(0.05, 0.09 + fwidth(c), c)) * (1.0 - v));
    diffuseColor.rgb *= 1.0 - 0.28 * smoothstep(0.72, 1.0, c);
    thin = 0.6;
  }
}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * thin * (gl_FrontFacing ? 0.04 : 0.2);'); // Licht scheint durch die Haut
  };
  m.customProgramCacheKey = () => 'ff-drachenfluegel-1';
  return m;
}

export function buildDragon(cfgIn) {
  const cfg = sanitizeDragon(cfgIn);
  const mat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, flatShading: true, ...extra });
  const body = mat(cfg.body, { flatShading: false }), acc = mat(cfg.accent);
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

  // Kopf: Unterkiefer und Augenlider sind eigene Knochen
  const head = bone(neck2, 0, HEAD[1] - NECK2[1], HEAD[2] - NECK2[2]), jaw = bone(head, ...JAW);
  const lids = [1, -1].map((sx) => { const l = bone(head, EYE[0] * sx, EYE[1], EYE[2]); l.rotation.set(0, EYE_YAW * sx, 0, 'YXZ'); return l; });

  // Haut: Kopf, Hals, Rumpf und Schwanz in einem Stück
  const crest = cfg.pattern === 'crest';
  const skin = new THREE.SkinnedMesh(G('body' + segN + crest + cfg.eyes, () => bodyGeometry(segN, crest, cfg.eyes)), skinMaterial(body, acc, light, cfg.pattern, cfg.eye));
  skin.castShadow = true; rig.add(skin);

  // Flügelknochen: Oberarm, Unterarm, Finger. fold = Drehung, die den Flügel zusammenfaltet
  const W = WINGS[cfg.wings], bodyBones = [spine, neck1, neck2, ...tailSegs, head, jaw, ...lids], wings = [];
  const back = (a, b) => Math.atan2(a[1] - b[1], b[0] - a[0]); // Winkel in der Flügelfläche: 0 = nach außen, + = nach hinten
  for (const sx of [1, -1]) {
    const arm = bone(spine, WING_AT[0] * sx, WING_AT[1], WING_AT[2]), fore = bone(arm, W.elbow[0] * sx, 0.05, W.elbow[1]);
    const a0 = back([0, 0], W.elbow), a1 = back(W.elbow, W.wrist), armF = 1.3 - a0, foreF = -1.2 - a1 - armF;
    const fingers = W.tips.map((t, i) => {
      const m = fingerPoint(W, i, 0.5), a = back(W.wrist, t), base = bone(fore, (W.wrist[0] - W.elbow[0]) * sx, -0.05, W.wrist[1] - W.elbow[1]);
      const end = bone(base, (m[0] - W.wrist[0]) * sx, m[1], m[2] - W.wrist[1]);
      return { base, end, fold: 1.6 + i * 0.02 - a - armF - foreF, sin: Math.sin(a), cos: Math.cos(a) };
    });
    for (const b of [arm, fore, ...fingers.map((f) => f.base)]) b.rotation.order = 'XZY';
    wings.push({ sx, arm, fore, fingers, armF, foreF, bones: [arm, fore, ...fingers.flatMap((f) => [f.base, f.end])] });
  }
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton([...bodyBones, ...wings[0].bones, ...wings[1].bones]);
  skin.bind(skeleton, skin.matrixWorld);
  skin.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, -0.6), segN > 5 ? 3 : 2.3); // fest, gilt für jede Pose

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

  // Flügel: ein Netz für beide Seiten, hängt am selben Skelett wie der Körper
  const wingSkin = new THREE.SkinnedMesh(G('wing' + cfg.wings + bodyBones.length, () => wingGeometry(W, bodyBones.length)), wingMaterial(cfg.wing, body, clawM));
  wingSkin.castShadow = true; rig.add(wingSkin); wingSkin.updateMatrixWorld(true);
  wingSkin.bind(skeleton, wingSkin.matrixWorld);
  wingSkin.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, -0.2), 3);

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
  const lidOpen = cfg.eyes === 'sleepy' ? 0.18 : -0.62, lidTilt = cfg.eyes === 'sleepy' ? -0.12 : 0.2;
  let blink = 1 + Math.random() * 3;
  // z = Schlag (+ = hoch), fold = 1 zusammengefaltet, x = Neigung; lag1/lag2 hinken hinterher: Hand, Fingerspitzen und Haut schwingen nach
  const wing = { z: 0.55, fold: 1, x: -0.25, lag1: 0.55, lag2: 0.55 };
  function moveWings(dt, mode, move, an, sp, bank) {
    let z, fold, x = 0, speed = 10;
    if (mode === 'fly') { const p = time * 9; z = 0.2 + Math.sin(p) * 0.72; fold = 0.05 + Math.max(0, Math.cos(p)) * 0.2; x = Math.cos(p) * -0.16; speed = 30; } // beim Hochziehen halb eingeklappt
    else if (mode === 'glide') { z = 0.16 + Math.sin(time * 2) * 0.05; fold = 0; x = 0.05; speed = 8; }
    else if (mode === 'air') { z = 0.4 + Math.sin(time * 12) * 0.5; fold = 0.16; speed = 16; }
    else if (mode === 'ram') { z = 0.5 + Math.sin(time * 18) * 0.04; fold = 1; x = -0.1; }
    else { z = 0.55 + Math.sin(time * 1.5) * 0.03 + Math.sin(time * 22) * 0.05 * move; fold = 1 - 0.03 * move; x = -0.25; }
    // Angriffe: Flügel helfen beim Ausholen und Abstützen
    if (an === 'claw1' || an === 'claw2') { fold -= 0.35 * sp; z += 0.25 * sp; }
    else if (an === 'spin') { fold = 0.45; z = 0.35; x = 0; speed = 16; }
    else if (an === 'upper') { fold = 0.1; z = 0.9 - 1.3 * sp; speed = 20; }
    else if (an === 'pound') { fold = 0.55; z = 1; speed = 16; }
    else if (an === 'hurt') { fold = Math.min(fold, 0.6); z += 0.3 * sp; speed = 16; }
    const to = (r) => 1 - Math.exp(-r * dt);
    wing.z = lerp(wing.z, z, to(speed)); wing.fold = lerp(wing.fold, fold, to(mode === 'fly' ? 14 : 9)); wing.x = lerp(wing.x, x, to(10));
    wing.lag1 = lerp(wing.lag1, wing.z, to(13)); wing.lag2 = lerp(wing.lag2, wing.lag1, to(12));
    const f = wing.fold, clamp = THREE.MathUtils.clamp, hand = clamp((wing.lag1 - wing.z) * 0.9, -0.7, 0.7), tipB = clamp((wing.lag2 - wing.lag1) * 1.1, -0.6, 0.6) + 0.1 * (1 - f);
    wingSkin.material.userData.wind.value = clamp((wing.lag1 - wing.z) * 0.45, -0.16, 0.16) * (1 - f);
    for (const w of wings) {
      const s = w.sx, g = clamp(f + (mode === 'glide' ? Math.max(0, bank * -s) * 0.25 : 0), 0, 1.1); // in der Kurve zieht er den inneren Flügel etwas ein
      w.arm.rotation.set(wing.x, w.armF * g * s, wing.z * s);
      w.fore.rotation.set(0, w.foreF * g * s, hand * s);
      for (const q of w.fingers) {
        q.base.rotation.set(tipB * 0.4 * q.sin, q.fold * g * s, tipB * 0.4 * q.cos * s);
        q.end.rotation.set(tipB * q.sin, 0, tipB * q.cos * s);
      }
    }
  }
  function update(dt, st = {}) {
    time += dt;
    const mode = st.mode || 'ground', move = st.move || 0;
    const onGround = mode === 'ground' || mode === 'ram';
    const an = st.anim || '', at = st.animT || 0, sp = Math.sin(Math.min(1, at) * Math.PI);
    moveWings(dt, mode, onGround ? move : 0, an, sp, st.bank || 0);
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
    // Maul: weit auf beim Atem, fauchend beim Zuschlagen, sonst fast zu und ruhig atmend
    const gape = st.breathing ? 0.5 + Math.sin(time * 30) * 0.03 : an === 'hurt' ? 0.4 * (1 - Math.min(1, at)) : an === 'pound' || an === 'spin' ? 0.3 : an ? 0.42 * sp : mode === 'ram' ? 0.12 : move > 0.5 && onGround ? 0.07 + Math.sin(time * 11) * 0.03 : 0.012 + Math.sin(time * 1.5) * 0.012;
    jaw.rotation.x = lerp(jaw.rotation.x, gape, Math.min(1, dt * 18));
    // Blinzeln alle paar Sekunden, manchmal doppelt; bei einem Treffer kneift er die Augen zu
    blink -= dt;
    if (blink < -0.16) blink = Math.random() < 0.2 ? 0.12 : 2 + Math.random() * 3.5;
    const shut = an === 'hurt' ? 0.8 : blink < 0 ? Math.sin((-blink / 0.16) * Math.PI) : 0, squint = st.breathing || mode === 'ram' || an ? 0.3 : 0;
    for (let i = 0; i < 2; i++) lids[i].rotation.set( Math.max(lidOpen + squint, lerp(lidOpen, 1.35, shut)), lids[i].rotation.y, (i ? -1 : 1) * (lidTilt + squint * 0.5) * (1 - shut));
  }
  function dispose() { skeleton.dispose(); skin.material.dispose(); wingSkin.material.dispose(); }
  return { group: root, update, dispose, mouth, head, cfg };
}
