// Welt-Daten und Welt-Aufbau.
// Aufbau-Logik: Erst werden Orte festgelegt (Start, Boss-Arena, Rätsel, Truhen, Lager), dann Pfade
// dazwischen. Gelände, Bäume, Kristall-Spuren, Laternen und Gegner-Lager richten sich nach Pfaden und Orten.
import * as THREE from 'three';
import { buildNest } from './tutorial.js';
import { seeThrough } from './sight.js';

export const WORLD_ORDER = ['hub', 'forest', 'lava', 'ice', 'cloud'];
export const ELEMENTS = ['fire', 'earth', 'ice', 'lightning'];
export const ELEMENT_ICON = { fire: '🔥', earth: '🪨', ice: '❄️', lightning: '⚡' };
export const WORLD_ICON = { nest: '🥚', hub: '🏝', forest: '🌲', lava: '🌋', ice: '🧊', cloud: '☁️' };

export const WORLDS = {
  hub: {
    size: 120, sky: ['#4b5bc4', '#ffc09a'], fog: ['#f3c2a4', 70, 300], light: ['#ffe8cc', '#5a4a7a', '#ffd8b0'], sunDir: [60, 70, 40],
    pal: { grass: '#5d9a48', grass2: '#8cc45a', dirt: '#b08a5a', sand: '#e2cf96', rock: '#8f8478', high: '#a8b07a' },
    water: { level: -1.5, color: '#4f8fd0' }, crystal: '#ff5ce0', ambient: 'pollen',
    trees: { density: 0.55, kinds: ['round', 'pine'], colors: ['#3f8a3a', '#7ac94e'], max: 260 }, flowers: 260, grass: 1.0,
    rocks: 40, chests: 3, camps: 3, campSize: [2, 3], mix: ['krabbler', 'hopser'], flyers: 0,
    boss: 'vorrak', bossPos: [0, 0], runes: ['fire', 'ice', 'lightning'], spawn: [0, 36], platformSteps: 2, lanterns: true,
  },
  forest: {
    size: 140, sky: ['#2f6e5c', '#dcf2bc'], fog: ['#a9d29a', 30, 190], light: ['#efffe0', '#2a4a2a', '#fff2c8'], sunDir: [40, 80, 60],
    pal: { grass: '#3a6e2c', grass2: '#6faa40', dirt: '#8a6a40', sand: '#a89a6a', rock: '#6e6a5e', high: '#55803a' },
    water: { level: -3, color: '#3f8f8f' }, crystal: '#5cf0ff', ambient: 'fireflies',
    trees: { density: 0.25, kinds: ['pine', 'round', 'pine'], colors: ['#24602c', '#4f9a3a'], max: 900 }, mushrooms: 120, flowers: 120, grass: 1.2,
    rocks: 50, chests: 4, camps: 7, campSize: [3, 5], mix: ['hopser', 'krabbler', 'stachler', 'grunz', 'panzer'], flyers: 3,
    boss: 'barkwarden', bossPos: [0, -98], reward: 'earth', runes: ['fire', 'fire', 'fire'], spawn: [0, 104], platformSteps: 3, lanterns: true,
    requires: 0,
  },
  lava: {
    size: 130, sky: ['#250c12', '#ff7a3a'], fog: ['#6a2a1a', 35, 200], light: ['#ffcfa8', '#3a1010', '#ffb070'], sunDir: [-40, 60, 30],
    pal: { grass: '#3a2e2e', grass2: '#5a4844', dirt: '#6a4a36', sand: '#4a3a34', rock: '#2a2226', high: '#7a5a46' },
    water: { level: 0, color: '#ff5a10', lava: true }, crystal: '#ffe14b', ambient: 'embers', volcano: [0, -55],
    trees: { density: 0.75, kinds: ['dead'], colors: ['#3a2a24', '#5a3a2a'], max: 70 }, grass: 0,
    rocks: 90, chests: 4, camps: 7, campSize: [3, 5], mix: ['stachler', 'krabbler', 'werfer', 'grunz'], flyers: 4,
    boss: 'magmatoad', bossPos: [52, -72], reward: 'ice', runes: ['earth', 'fire', 'earth'], spawn: [0, 98], platformSteps: 3, lanterns: true,
    requires: 1,
  },
  ice: {
    size: 130, sky: ['#3d63a8', '#e8f8ff'], fog: ['#d8eef8', 30, 190], light: ['#f0f8ff', '#5a7aa8', '#ffffff'], sunDir: [30, 50, -60],
    pal: { grass: '#cfe2ee', grass2: '#f4fbff', dirt: '#9ab8cc', sand: '#bcd4e2', rock: '#7f9fbf', high: '#ffffff' },
    water: { level: -2, color: '#6fb6e0' }, crystal: '#b05cff', ambient: 'snow',
    trees: { density: 0.45, kinds: ['pine'], colors: ['#2f5f5a', '#dff2fa'], max: 260 }, spikes: 110, grass: 0,
    rocks: 40, chests: 4, camps: 7, campSize: [3, 5], mix: ['panzer', 'hopser', 'werfer', 'grunz', 'krabbler'], flyers: 4,
    boss: 'frostwyrm', bossPos: [0, -96], reward: 'lightning', runes: ['ice', 'fire', 'earth'], spawn: [0, 102], platformSteps: 3, lanterns: true,
    requires: 2,
  },
  cloud: {
    size: 130, sky: ['#2f7fe0', '#fff2dc'], fog: ['#eef4ff', 80, 320], light: ['#fff8ec', '#7aa0d0', '#fff4e0'], sunDir: [50, 90, 20],
    pal: { grass: '#7fc86a', grass2: '#b6e68a', dirt: '#c8b088', sand: '#e8d8a8', rock: '#b8a48a', high: '#c8f09a' },
    water: null, crystal: '#ff8a3c', noTerrain: true, killY: -25, ambient: 'wind', flowers: 80, grass: 0.6,
    rocks: 0, chests: 4, camps: 6, campSize: [2, 4], mix: ['krabbler', 'grunz', 'stachler'], flyers: 8,
    boss: 'stormgryph', bossPos: [0, -92], reward: 'sigil', runes: ['lightning', 'ice', 'fire'], spawn: [0, 96],
    requires: 3,
  },
};

// ---------- Zufall & Rauschen (deterministisch: alle Spieler sehen dieselbe Welt) ----------
export function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function makeNoise(seed) {
  const r = rng(seed), p = new Uint8Array(512), perm = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const val = (x, z) => p[(p[x & 255] + z) & 255] / 127.5 - 1;
  const n = (x, z) => {
    const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    const a = val(xi, zi), b = val(xi + 1, zi), c = val(xi, zi + 1), d = val(xi + 1, zi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return (x, z, oct = 4) => { let s = 0, amp = 1, f = 1, norm = 0; for (let i = 0; i < oct; i++) { s += n(x * f, z * f) * amp; norm += amp; amp *= 0.5; f *= 2; } return s / norm; };
}
const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const lerp = THREE.MathUtils.lerp;

function baseHeight(id, def, n) {
  return (x, z) => {
    const r = Math.hypot(x, z);
    let h;
    if (id === 'hub') {
      h = 3 + n(x * 0.02, z * 0.02) * 7 + n(x * 0.07, z * 0.07, 2) * 1.2;
      if (r > 90) h -= (r - 90) * 0.75;
    } else if (id === 'forest') {
      h = 3 + n(x * 0.022, z * 0.022) * 10 + n(x * 0.08, z * 0.08, 2) * 1.5;
      if (r > 116) h += (r - 116) * 1.8;
    } else if (id === 'lava') {
      h = 1.5 + n(x * 0.03, z * 0.03) * 7 + n(x * 0.09, z * 0.09, 2) * 1.5;
      const [vx, vz] = def.volcano, d = Math.hypot(x - vx, z - vz);
      h += Math.max(0, 34 - d * 1.0);
      if (d < 8) h -= (8 - d) * 3;
      if (r > 112) h += (r - 112) * 2;
    } else if (id === 'ice') {
      const cx = x + Math.sin(z * 0.025) * 16;
      h = 1.5 + n(x * 0.04, z * 0.04) * 3 + Math.min(42, Math.max(0, Math.abs(cx) - 28) * 1.5);
      if (Math.abs(z) > 114) h += (Math.abs(z) - 114) * 2;
    } else h = -1000;
    return h;
  };
}

// Himmel mit Farbverlauf und Sonne
function skyDome(top, bottom, sunDir) {
  const g = new THREE.SphereGeometry(800, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) }, sun: { value: new THREE.Vector3(...sunDir).normalize() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform vec3 sun; varying vec3 vP;
      void main(){ float y = max(vP.y, 0.0); vec3 c = mix(bottom, top, pow(y, 0.55));
        float s = max(dot(vP, sun), 0.0); c += vec3(1.0,0.9,0.7) * (pow(s, 600.0) * 3.0 + pow(s, 12.0) * 0.25);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  return new THREE.Mesh(g, mat);
}

// Wellen per Vertex-Shader (Wasser/Lava)
function waveMat(mat, amp, uniforms) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       transformed.y += sin(position.x * 0.15 + uTime * 1.3) * ${amp.toFixed(2)} + cos(position.z * 0.12 + uTime * 0.9) * ${amp.toFixed(2)};`);
  };
  return mat;
}
// Gras/Blumen wiegen im Wind
function windMat(mat, uniforms, strength = 0.2) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       #ifdef USE_INSTANCING
       vec4 ip = instanceMatrix[3];
       float hh = max(position.y, 0.0);
       transformed.x += sin(uTime * 2.1 + ip.x * 0.35 + ip.z * 0.2) * ${strength.toFixed(2)} * hh;
       transformed.z += cos(uTime * 1.7 + ip.z * 0.3) * ${(strength * 0.7).toFixed(2)} * hh;
       #endif`);
  };
  return mat;
}

// ---------- Welt bauen ----------
export function buildWorld(id, state = {}, quality = 'high') {
  if (id === 'nest') return buildNest(state, quality, skyDome);
  const def = WORLDS[id];
  const R = rng('world-' + id);
  const noise = makeNoise(id), dens = makeNoise(id + '-dens');
  const group = new THREE.Group();
  const S = def.size;
  const base = baseHeight(id, def, noise);
  const uniforms = { uTime: { value: 0 } };
  const minLand = def.water ? def.water.level + (def.water.lava ? 1.6 : 1.0) : -1000;
  const [spx, spz] = def.spawn, [bx, bz] = def.bossPos;
  const hi = quality === 'high';

  // ===== 1. Orte festlegen =====
  const pois = []; // {kind, x, z, r, h}
  const addPoi = (kind, x, z, r) => { const p = { kind, x, z, r, h: Math.max(minLand, base(x, z)) }; pois.push(p); return p; };
  const okSpot = (x, z, minDist = 30) => {
    if (Math.hypot(x, z) > S * 0.72) return false;
    const h = base(x, z); if (h < minLand - 2 || h > 16) return false;
    for (const p of pois) if (Math.hypot(x - p.x, z - p.z) < minDist + p.r) return false;
    return true;
  };
  const pickSpot = (minDist, tries = 200) => {
    for (let i = 0; i < tries; i++) { const a = R() * Math.PI * 2, d = S * (0.2 + R() * 0.5), x = Math.cos(a) * d, z = Math.sin(a) * d; if (okSpot(x, z, minDist)) return [x, z]; }
    for (let i = 0; i < tries; i++) { const x = (R() * 2 - 1) * S * 0.7, z = (R() * 2 - 1) * S * 0.7; if (okSpot(x, z, minDist * 0.5)) return [x, z]; }
    return [(R() - 0.5) * 40, (R() - 0.5) * 40];
  };
  const spawnPoi = addPoi('spawn', spx, spz, 12);
  const arena = addPoi('arena', bx, bz, 22);
  const portalPois = [];
  if (id === 'hub') {
    ['forest', 'lava', 'ice', 'cloud'].forEach((w, i) => { const a = -Math.PI / 4 - i * Math.PI / 2; const p = addPoi('portal', Math.cos(a) * 52, Math.sin(a) * 52, 6); p.to = w; portalPois.push(p); });
  } else { const p = addPoi('portal', spx + 10, spz + 2, 5); p.to = 'hub'; portalPois.push(p); }
  let runePoi, chestPois = [];
  if (!def.noTerrain) {
    runePoi = addPoi('rune', ...pickSpot(32), 10);
    for (let i = 0; i < def.chests; i++) chestPois.push(addPoi('chest', ...pickSpot(26), 6));
  }

  // ===== 2. Pfade =====
  const paths = []; // Liste von Punkten [{x,z,h}]
  function makePath(ax, az, bx2, bz2) {
    let best = null, bestScore = Infinity;
    for (let c = 0; c < 5; c++) {
      const amp = (R() - 0.5) * 30, k = 1 + Math.floor(R() * 2), ph = R() * 6;
      const len = Math.hypot(bx2 - ax, bz2 - az), steps = Math.max(4, Math.ceil(len / 6));
      const px = -(bz2 - az) / len, pz = (bx2 - ax) / len;
      const pts = [];
      let score = 0;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, off = Math.sin(t * Math.PI * k + ph) * amp * Math.sin(t * Math.PI);
        const x = lerp(ax, bx2, t) + px * off, z = lerp(az, bz2, t) + pz * off;
        const h = base(x, z); pts.push({ x, z, h });
        score += Math.max(0, h - 10) * 2 + Math.max(0, minLand - h) * 1.5;
        if (i) score += Math.abs(h - pts[i - 1].h) * 1.2;
      }
      if (score < bestScore) { bestScore = score; best = pts; }
    }
    // Höhe entlang des Pfades glätten
    const hs = best.map((p) => p.h);
    for (let pass = 0; pass < 4; pass++) for (let i = 1; i < hs.length - 1; i++) hs[i] = (hs[i - 1] + hs[i] * 2 + hs[i + 1]) / 4;
    best.forEach((p, i) => { p.h = Math.max(minLand + 0.2, hs[i]); });
    paths.push(best); return best;
  }
  const pathPoint = (path, t) => path[Math.min(path.length - 1, Math.floor(t * (path.length - 1)))];
  let mainPath = null;
  if (!def.noTerrain) {
    if (id === 'hub') {
      for (const p of portalPois) makePath(spx, spz - 6, p.x, p.z);
      makePath(spx, spz - 6, runePoi.x, runePoi.z);
      for (const c of chestPois) { let near = null, nd = Infinity; for (const p of portalPois) { const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < nd) { nd = d; near = p; } } makePath(near.x, near.z, c.x, c.z); }
    } else {
      mainPath = makePath(spx, spz - 6, bx, bz + 20);
      const from = (x, z) => { let best = mainPath[0], bd = Infinity; for (const p of mainPath) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } } return best; };
      const rp = from(runePoi.x, runePoi.z); makePath(rp.x, rp.z, runePoi.x, runePoi.z);
      for (const c of chestPois) { const p = from(c.x, c.z); makePath(p.x, p.z, c.x, c.z); }
    }
  }
  const PW = 2.6; // halbe Pfadbreite
  function nearestPath(x, z) {
    let best = Infinity, bh = 0;
    for (const path of paths) for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
      let t = ((x - a.x) * dx + (z - a.z) * dz) / l2; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
      if (d < best) { best = d; bh = a.h + (b.h - a.h) * t; }
    }
    return [best, bh];
  }

  // ===== 3. Gelände =====
  const N = 150, step = (S * 2) / N, W1 = N + 1;
  const grid = new Float32Array(W1 * W1), pmask = new Float32Array(W1 * W1);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = -S + i * step, z = -S + j * step;
    let h = base(x, z);
    const [pd, ph] = nearestPath(x, z);
    pmask[j * W1 + i] = pd;
    if (pd < PW + 6) h = lerp(h, ph, smooth(PW + 6, PW, pd) * 0.92);
    for (const p of pois) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 9) h = lerp(h, p.h, smooth(p.r + 9, p.r, d)); }
    grid[j * W1 + i] = h;
  }
  const sample = (arr, x, z) => {
    const fx = (x + S) / step, fz = (z + S) / step;
    const i = Math.max(0, Math.min(N - 1, Math.floor(fx))), j = Math.max(0, Math.min(N - 1, Math.floor(fz)));
    const u = Math.min(1, Math.max(0, fx - i)), v = Math.min(1, Math.max(0, fz - j));
    const a = arr[j * W1 + i], b = arr[j * W1 + i + 1], c = arr[(j + 1) * W1 + i], d = arr[(j + 1) * W1 + i + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };
  const terrainAt = (x, z) => def.noTerrain ? -1000 : sample(grid, x, z);
  const pathAt = (x, z) => def.noTerrain ? 99 : sample(pmask, x, z);
  const slopeAt = (x, z) => { const e = 1.2; const gx = (terrainAt(x + e, z) - terrainAt(x - e, z)) / (2 * e), gz = (terrainAt(x, z + e) - terrainAt(x, z - e)) / (2 * e); return 1 / Math.sqrt(1 + gx * gx + gz * gz); };

  // Licht & Himmel
  const hemi = new THREE.HemisphereLight(def.light[0], def.light[1], 1.4);
  const sun = new THREE.DirectionalLight(def.light[2], 2.4);
  const sunOff = new THREE.Vector3(...def.sunDir).normalize().multiplyScalar(80);
  sun.position.copy(sunOff);
  if (hi) {
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 220;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  }
  const sky = skyDome(def.sky[0], def.sky[1], def.sunDir);
  group.add(hemi, sun, sun.target, sky);

  // Wolken am Horizont
  {
    const n = id === 'cloud' ? 0 : 26;
    if (n) {
      const cm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.25, fog: false }), n * 4);
      const m = new THREE.Matrix4(); let k = 0;
      for (let i = 0; i < n; i++) {
        const a = R() * Math.PI * 2, d = 260 + R() * 220, y = 90 + R() * 70;
        for (let j = 0; j < 4; j++) {
          const s = 14 + R() * 16;
          m.compose(new THREE.Vector3(Math.cos(a) * d + (j - 1.5) * 16, y + R() * 6, Math.sin(a) * d + R() * 10), new THREE.Quaternion(), new THREE.Vector3(s, s * 0.45, s * 0.8));
          cm.setMatrixAt(k++, m);
        }
      }
      group.add(cm);
    }
  }

  if (!def.noTerrain) {
    const geo = new THREE.PlaneGeometry(S * 2, S * 2, N, N); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) pos.setY(k, grid[k]);
    geo.computeVertexNormals();
    const nrm = geo.attributes.normal, cols = [], P = {}, tmp = new THREE.Color();
    for (const k in def.pal) P[k] = new THREE.Color(def.pal[k]);
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k), z = pos.getZ(k), h = grid[k], ny = nrm.getY(k);
      tmp.copy(P.grass).lerp(P.grass2, Math.min(1, Math.max(0, dens(x * 0.05, z * 0.05) * 1.2 + 0.5)));
      if (h > 12) tmp.lerp(P.high, Math.min(1, (h - 12) / 10));
      if (def.water && h < def.water.level + 1.2) tmp.lerp(P.sand, smooth(def.water.level + 1.2, def.water.level + 0.3, h));
      tmp.lerp(P.rock, smooth(0.86, 0.66, ny));
      const pd = pmask[k]; tmp.lerp(P.dirt, smooth(PW + 1.2, PW - 0.6, pd) * 0.9);
      const v = 0.92 + R() * 0.12; cols.push(tmp.r * v, tmp.g * v, tmp.b * v);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
    terrain.receiveShadow = true; group.add(terrain);
  }
  if (def.water) {
    const lava = def.water.lava;
    const wm = lava
      ? new THREE.MeshStandardMaterial({ color: def.water.color, emissive: '#ff4000', emissiveIntensity: 1.4, flatShading: true, roughness: 0.6 })
      : new THREE.MeshStandardMaterial({ color: def.water.color, transparent: true, opacity: 0.78, roughness: 0.08, metalness: 0.1, flatShading: true });
    waveMat(wm, lava ? 0.25 : 0.12, uniforms);
    const wg = new THREE.PlaneGeometry(1400, 1400, 120, 120); wg.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(wg, wm); water.position.y = def.water.level; water.receiveShadow = !lava; group.add(water);
  }
  if (id === 'cloud') {
    const puff = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 1, emissive: '#dde8ff', emissiveIntensity: 0.3 }), 220);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 220; i++) { const s = 8 + R() * 16; m.compose(new THREE.Vector3((R() - 0.5) * 520, -22 - R() * 8, (R() - 0.5) * 520), new THREE.Quaternion(), new THREE.Vector3(s, s * 0.45, s)); puff.setMatrixAt(i, m); }
    group.add(puff);
  }

  // ===== 4. Schwebende Inseln: Sprung-/Gleitpfade =====
  const platforms = [];
  const platMat = new THREE.MeshStandardMaterial({ color: def.pal.grass2, flatShading: true });
  const platRock = new THREE.MeshStandardMaterial({ color: def.pal.rock, flatShading: true });
  function addPlatform(x, y, z, r) {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, 1.2, 12), platMat); top.position.set(x, y - 0.6, z);
    const bot = new THREE.Mesh(new THREE.ConeGeometry(r * 0.92, r * 1.4, 12), platRock); bot.rotation.x = Math.PI; bot.position.set(x, y - 1.2 - r * 0.7, z);
    top.castShadow = bot.castShadow = true; top.receiveShadow = true;
    group.add(top, bot); const p = { x, y, z, r }; platforms.push(p); return p;
  }
  const routes = []; // Kristall-Bögen (Gleitwege) [{from:Vector3, to:Vector3}]
  if (id === 'cloud') {
    let prev = addPlatform(spx, 12, spz, 15);
    const steps = 12;
    for (let i = 1; i < steps; i++) {
      const t = i / steps, x = spx + (bx - spx) * t + Math.sin(t * 8 + 1) * 30, z = spz + (bz - spz) * t;
      const p = addPlatform(x, 12 + t * 18 + (R() - 0.5) * 2, z, 7 + R() * 5);
      routes.push([prev, p]); prev = p;
      if (i % 3 === 1) { const side = addPlatform(x + (R() < 0.5 ? -1 : 1) * (24 + R() * 10), p.y + 3 + R() * 5, z + (R() - 0.5) * 10, 6); side.side = true; routes.push([p, side]); }
    }
    const bp = addPlatform(bx, 32, bz, 22); routes.push([prev, bp]);
    arena.h = 32;
    const rp = addPlatform(spx - 40, 15, spz - 26, 11); routes.push([platforms[0], rp]);
    runePoi = { kind: 'rune', x: rp.x, z: rp.z, r: 10, h: rp.y };
    chestPois = platforms.filter((p) => p.side).slice(0, def.chests).map((p) => ({ kind: 'chest', x: p.x, z: p.z, r: 4, h: p.y }));
  } else if (def.platformSteps) {
    // Treppen aus schwebenden Inseln neben dem Pfad, oben eine Belohnung
    const anchors = paths.map((p) => pathPoint(p, 0.55)).slice(0, def.platformSteps);
    anchors.forEach((a, k) => {
      const ang = R() * Math.PI * 2;
      let px = a.x + Math.cos(ang) * 9, pz = a.z + Math.sin(ang) * 9, py = Math.max(minLand, terrainAt(px, pz)) + 4.5;
      let prev = { x: a.x, y: a.h, z: a.z };
      for (let s = 0; s < 3; s++) {
        const p = addPlatform(px, py, pz, 3.2 - s * 0.3 + (s === 2 ? 1.2 : 0));
        routes.push([prev, p]); prev = p;
        const a2 = ang + (s + 1) * 0.9; px += Math.cos(a2) * 8; pz += Math.sin(a2) * 8; py += 4.2;
      }
      prev.reward = true;
    });
  }
  const groundAt = (x, z, y = Infinity) => {
    let g = terrainAt(x, z);
    for (const p of platforms) if ((x - p.x) ** 2 + (z - p.z) ** 2 < p.r * p.r && y >= p.y - 0.9 && p.y > g) g = p.y;
    return g;
  };
  // Für die Kamera: steckt der Punkt im Gelände oder in einer schwebenden Insel (Scheibe + Kegel darunter)?
  const solidAt = (x, y, z, pad = 0) => {
    if (y < terrainAt(x, z) + pad * 0.5) return true;
    for (const p of platforms) {
      const below = p.y - y; if (below < -pad || below > 1.2 + p.r * 1.4 + pad) continue;
      const r = (below < 1.2 ? p.r : p.r * 0.92 * Math.max(0, 1 - (below - 1.2) / (p.r * 1.4))) + pad;
      if ((x - p.x) ** 2 + (z - p.z) ** 2 < r * r) return true;
    }
    return false;
  };
  const isBlocked = (x, z, pad = 0) => {
    for (const p of pois) if (Math.hypot(x - p.x, z - p.z) < p.r + pad) return true;
    return false;
  };

  // ===== 5. Pflanzen und Deko =====
  const colliders = [];
  const UP = new THREE.Vector3(0, 1, 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler();
  const landOK = (x, z) => { const h = terrainAt(x, z); return h > minLand - 0.4 && Math.hypot(x, z) < S * 0.97; };
  if (def.trees && !def.noTerrain) {
    const T = def.trees, spots = [];
    for (let gz = -S; gz < S; gz += 4.2) for (let gx = -S; gx < S; gx += 4.2) {
      const x = gx + R() * 3.5, z = gz + R() * 3.5;
      const d = dens(x * 0.03, z * 0.03) * 0.5 + 0.5 + (Math.hypot(x, z) > S * 0.8 ? 0.35 : 0);
      if (d < 1 - T.density || !landOK(x, z)) continue;
      if (pathAt(x, z) < PW + 2.5 || isBlocked(x, z, 4) || slopeAt(x, z) < 0.78) continue;
      spots.push([x, z]);
      if (spots.length >= T.max) break;
    }
    const kinds = {};
    for (const [x, z] of spots) { const k = T.kinds[Math.floor(R() * T.kinds.length)]; (kinds[k] = kinds[k] || []).push([x, z]); }
    const trunkMat = seeThrough(new THREE.MeshStandardMaterial({ color: id === 'lava' ? '#2a1e1a' : '#5a3a24', flatShading: true }));
    const leafMat = seeThrough(new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 0.9 }));
    const c0 = new THREE.Color(T.colors[0]), c1 = new THREE.Color(T.colors[1]), tc = new THREE.Color();
    for (const [kind, list] of Object.entries(kinds)) {
      const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.42, 2.6, 6), trunkMat, list.length);
      const crownGeo = kind === 'pine' ? new THREE.ConeGeometry(1.7, 4.6, 7) : kind === 'round' ? new THREE.IcosahedronGeometry(1.9, 0) : new THREE.ConeGeometry(0.6, 2.2, 4);
      const crown = new THREE.InstancedMesh(crownGeo, leafMat, list.length);
      const crown2 = kind === 'pine' ? new THREE.InstancedMesh(new THREE.ConeGeometry(1.3, 3.2, 7), leafMat, list.length) : null;
      list.forEach(([x, z], i) => {
        const y = terrainAt(x, z), s = 0.75 + R() * 0.8, rot = R() * 6;
        M4.compose(V.set(x, y + 1.2 * s, z), Q.setFromAxisAngle(UP, rot), SC.set(s, s * (kind === 'dead' ? 1.6 : 1), s)); trunk.setMatrixAt(i, M4);
        const cy = kind === 'pine' ? 4.2 : kind === 'round' ? 4.0 : 3.6;
        M4.compose(V.set(x, y + cy * s, z), Q.setFromAxisAngle(UP, rot), SC.set(s, s, s)); crown.setMatrixAt(i, M4);
        crown.setColorAt(i, tc.copy(c0).lerp(c1, R()));
        if (crown2) { M4.compose(V.set(x, y + 6.2 * s, z), Q, SC.set(s, s, s)); crown2.setMatrixAt(i, M4); crown2.setColorAt(i, tc); }
        colliders.push({ x, z, r: 0.55 * s, top: y + 7 * s });
      });
      for (const m of [trunk, crown, crown2]) if (m) { m.castShadow = true; m.receiveShadow = true; group.add(m); }
    }
  }
  if (def.mushrooms) {
    const cap = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), seeThrough(new THREE.MeshStandardMaterial({ color: '#7af0ff', emissive: '#2ad0f0', emissiveIntensity: 1.2 })), def.mushrooms);
    const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.16, 0.6, 6), seeThrough(new THREE.MeshStandardMaterial({ color: '#f0ead8' })), def.mushrooms);
    let k = 0;
    // Pilze wachsen in Gruppen am Fuß von Bäumen
    for (let tries = 0; tries < 2000 && k < def.mushrooms; tries++) {
      const c = colliders[Math.floor(R() * colliders.length)]; if (!c) break;
      const n = 2 + Math.floor(R() * 4);
      for (let j = 0; j < n && k < def.mushrooms; j++) {
        const x = c.x + (R() - 0.5) * 3, z = c.z + (R() - 0.5) * 3, y = terrainAt(x, z), s = 0.4 + R() * 0.9;
        if (pathAt(x, z) < PW) continue;
        M4.compose(V.set(x, y + 0.55 * s, z), Q.identity(), SC.set(s, s, s)); cap.setMatrixAt(k, M4);
        M4.compose(V.set(x, y + 0.3 * s, z), Q, SC.set(s, s, s)); stem.setMatrixAt(k, M4); k++;
      }
    }
    cap.count = stem.count = k; group.add(cap, stem);
  }
  if (def.grass && !def.noTerrain) {
    const max = Math.round((hi ? 5000 : 1600) * def.grass);
    const bladeGeo = new THREE.ConeGeometry(0.09, 0.8, 3); bladeGeo.translate(0, 0.4, 0);
    const grassM = windMat(new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 1 }), uniforms, 0.22);
    const blades = new THREE.InstancedMesh(bladeGeo, grassM, max);
    const g0 = new THREE.Color(def.pal.grass).multiplyScalar(1.1), g1 = new THREE.Color(def.pal.grass2).multiplyScalar(1.2), tc = new THREE.Color();
    let k = 0;
    for (let t = 0; t < max * 4 && k < max; t++) {
      const cx = (R() * 2 - 1) * S * 0.9, cz = (R() * 2 - 1) * S * 0.9;
      if (!landOK(cx, cz) || pathAt(cx, cz) < PW + 0.5 || slopeAt(cx, cz) < 0.85 || terrainAt(cx, cz) < minLand + 0.3) continue;
      if (dens(cx * 0.08, cz * 0.08) < -0.1) continue;
      for (let j = 0; j < 6 && k < max; j++) {
        const x = cx + (R() - 0.5) * 1.6, z = cz + (R() - 0.5) * 1.6, s = 0.6 + R() * 0.9;
        M4.compose(V.set(x, terrainAt(x, z), z), Q.setFromEuler(E.set((R() - 0.5) * 0.4, R() * 6, (R() - 0.5) * 0.4)), SC.set(s, s, s));
        blades.setMatrixAt(k, M4); blades.setColorAt(k, tc.copy(g0).lerp(g1, R())); k++;
      }
    }
    blades.count = k; blades.receiveShadow = true; group.add(blades);
  }
  if (def.flowers) {
    const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), windMat(new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.15 }), uniforms, 0.1), def.flowers);
    const fc = ['#ff6a8a', '#ffd24a', '#ffffff', '#b78aff', '#ff9a4a'].map((c) => new THREE.Color(c));
    let k = 0;
    for (let t = 0; t < 3000 && k < def.flowers; t++) {
      let cx, cz, cy;
      if (def.noTerrain) { const p = platforms[Math.floor(R() * platforms.length)]; const a = R() * 6.3, d = R() * p.r * 0.85; cx = p.x + Math.cos(a) * d; cz = p.z + Math.sin(a) * d; cy = p.y; }
      else { cx = (R() * 2 - 1) * S * 0.85; cz = (R() * 2 - 1) * S * 0.85; if (!landOK(cx, cz) || pathAt(cx, cz) < PW + 0.6 || slopeAt(cx, cz) < 0.9) continue; cy = terrainAt(cx, cz); }
      const col = fc[Math.floor(R() * fc.length)];
      for (let j = 0; j < 5 && k < def.flowers; j++) {
        const x = cx + (R() - 0.5) * 2.2, z = cz + (R() - 0.5) * 2.2, y = def.noTerrain ? cy : terrainAt(x, z);
        M4.compose(V.set(x, y + 0.25, z), Q.identity(), SC.set(1, 1, 1)); fl.setMatrixAt(k, M4); fl.setColorAt(k, col); k++;
      }
    }
    fl.count = k; group.add(fl);
  }
  if (def.rocks && !def.noTerrain) {
    const rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), seeThrough(new THREE.MeshStandardMaterial({ color: def.pal.rock, flatShading: true, roughness: 0.9 })), def.rocks);
    let k = 0;
    for (let t = 0; t < def.rocks * 30 && k < def.rocks; t++) {
      const x = (R() * 2 - 1) * S * 0.9, z = (R() * 2 - 1) * S * 0.9;
      if (!landOK(x, z) || isBlocked(x, z, 2)) continue;
      const pd = pathAt(x, z), sl = slopeAt(x, z);
      // Felsen liegen an Hängen oder säumen den Pfad
      if (!((sl < 0.86 && sl > 0.5) || (pd > PW + 1.5 && pd < PW + 3.5 && R() < 0.25))) continue;
      const s = 0.6 + R() * 1.6, y = terrainAt(x, z);
      M4.compose(V.set(x, y + 0.15 * s, z), Q.setFromEuler(E.set(R() * 3, R() * 3, 0)), SC.set(s, s * 0.7, s)); rock.setMatrixAt(k++, M4);
      colliders.push({ x, z, r: s * 0.85, top: y + s * 0.8 });
    }
    rock.count = k; rock.castShadow = rock.receiveShadow = true; group.add(rock);
  }
  if (def.spikes) {
    const sp = new THREE.InstancedMesh(new THREE.ConeGeometry(0.8, 4, 5), seeThrough(new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.85, roughness: 0.05, emissive: '#4aa8e0', emissiveIntensity: 0.25, flatShading: true })), def.spikes);
    let k = 0;
    // Eiszapfen wachsen aus den Schluchtwänden und in Gruppen
    for (let t = 0; t < 4000 && k < def.spikes; t++) {
      const x = (R() * 2 - 1) * S * 0.9, z = (R() * 2 - 1) * S * 0.9;
      if (!landOK(x, z) || pathAt(x, z) < PW + 2 || isBlocked(x, z, 3)) continue;
      const sl = slopeAt(x, z); if (sl > 0.92 && R() < 0.85) continue;
      const s = 0.5 + R() * 1.6, y = terrainAt(x, z);
      M4.compose(V.set(x, y + 1.5 * s, z), Q.setFromEuler(E.set((R() - 0.5) * 0.5, 0, (R() - 0.5) * 0.5)), SC.set(s, s, s)); sp.setMatrixAt(k++, M4);
      colliders.push({ x, z, r: 0.7 * s, top: y + 3.5 * s });
    }
    sp.count = k; sp.castShadow = true; group.add(sp);
  }
  // Laternen säumen die Pfade
  if (def.lanterns && !def.noTerrain) {
    const lampCol = id === 'ice' ? '#8ae8ff' : id === 'lava' ? '#ff6a2a' : '#ffcf6a';
    const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.14, 2.4, 5), new THREE.MeshStandardMaterial({ color: '#3a2a22', flatShading: true }), 80);
    const lamp = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: lampCol, emissive: lampCol, emissiveIntensity: 2.2 }), 80);
    let k = 0;
    for (const path of paths) for (let i = 3; i < path.length - 2 && k < 80; i += 4) {
      const a = path[i], b = path[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z) || 1, side = (i / 4) % 2 ? 1 : -1;
      const x = a.x - ((b.z - a.z) / len) * (PW + 0.9) * side, z = a.z + ((b.x - a.x) / len) * (PW + 0.9) * side, y = terrainAt(x, z);
      M4.compose(V.set(x, y + 1.2, z), Q.identity(), SC.set(1, 1, 1)); post.setMatrixAt(k, M4);
      M4.compose(V.set(x, y + 2.55, z), Q, SC.set(1, 1.3, 1)); lamp.setMatrixAt(k, M4); k++;
      colliders.push({ x, z, r: 0.25, top: y + 2.6 });
    }
    post.count = lamp.count = k; post.castShadow = true; group.add(post, lamp);
  }

  // ===== 6. Kristalle: Spuren, Ringe, Gleitbögen =====
  const crystals = new Map();
  const crysGeo = new THREE.OctahedronGeometry(0.42, 0);
  const crysMat = new THREE.MeshStandardMaterial({ color: def.crystal, emissive: def.crystal, emissiveIntensity: 0.9, flatShading: true, roughness: 0.15 });
  const bigMat = new THREE.MeshStandardMaterial({ color: '#ffe680', emissive: '#ffc020', emissiveIntensity: 1.2, flatShading: true, roughness: 0.1, metalness: 0.3 });
  let ci = 0;
  function crystal(x, y, z, big = false) {
    const cid = id + ':c' + (ci++);
    if (state.collected && state.collected[cid]) return;
    const m = new THREE.Mesh(crysGeo, big ? bigMat : crysMat); m.position.set(x, y, z);
    m.scale.set(big ? 1.8 : 1, big ? 2.6 : 1.5, big ? 1.8 : 1); m.userData = { phase: x * 0.3 + z * 0.2, value: big ? 5 : 1, baseY: y };
    m.castShadow = true; group.add(m); crystals.set(cid, m);
  }
  // Spuren entlang der Pfade: Gruppen von 5 mit Abstand
  for (const path of paths) {
    for (let i = 2; i < path.length - 2; i += 5) {
      for (let j = 0; j < 5 && i + j * 0.35 < path.length - 1; j++) {
        const f = i + j * 0.35, a = path[Math.floor(f)], b = path[Math.floor(f) + 1], t = f - Math.floor(f);
        const x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t);
        crystal(x, Math.max(terrainAt(x, z), minLand) + 1.0, z);
      }
    }
  }
  // Bögen zu den schwebenden Inseln (zeigen den Sprung-/Gleitweg)
  for (const [a, b] of routes) {
    for (let j = 1; j <= 4; j++) {
      const t = j / 5, x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t);
      crystal(x, lerp(a.y, b.y, t) + 1.2 + Math.sin(t * Math.PI) * 3.5, z);
    }
    if (b.reward) crystal(b.x, b.y + 1.3, b.z, true);
    else if (b.r > 5) for (let j = 0; j < 3; j++) { const ang = j * 2.1; crystal(b.x + Math.cos(ang) * b.r * 0.5, b.y + 1, b.z + Math.sin(ang) * b.r * 0.5); }
  }
  // Ring ums Rätsel, Gipfel-Kristalle
  if (runePoi) for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2; crystal(runePoi.x + Math.cos(a) * 9.5, (def.noTerrain ? runePoi.h : terrainAt(runePoi.x + Math.cos(a) * 9.5, runePoi.z + Math.sin(a) * 9.5)) + 1, runePoi.z + Math.sin(a) * 9.5); }
  if (!def.noTerrain) {
    const tops = [];
    for (let t = 0; t < 400; t++) { const x = (R() * 2 - 1) * S * 0.75, z = (R() * 2 - 1) * S * 0.75; const h = terrainAt(x, z); if (h > 8 && h < 40) tops.push([h, x, z]); }
    tops.sort((a, b) => b[0] - a[0]);
    const picked = [];
    for (const [h, x, z] of tops) { if (picked.length >= 3) break; if (picked.some(([px, pz]) => Math.hypot(px - x, pz - z) < 30)) continue; picked.push([x, z]); crystal(x, h + 1.5, z, true); }
  }

  // ===== 7. Truhen, Vasen/Kisten =====
  const chests = new Map();
  const chestBox = new THREE.BoxGeometry(1.4, 0.9, 1), lidGeo = new THREE.BoxGeometry(1.5, 0.35, 1.1);
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5a2a', flatShading: true }), gold = new THREE.MeshStandardMaterial({ color: '#ffcf4a', metalness: 0.6, roughness: 0.3, flatShading: true, emissive: '#6a4a00', emissiveIntensity: 0.3 });
  const stoneMat = seeThrough(new THREE.MeshStandardMaterial({ color: '#6a6470', flatShading: true }));
  let chestN = 0;
  function makeChest(cid, p, big = false, faceTo = null) {
    const g = new THREE.Group(); g.position.copy(p);
    const b = new THREE.Mesh(chestBox, wood); b.position.y = 0.45; g.add(b);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.15, 1.05), gold); band.position.y = 0.6; g.add(band);
    const lid = new THREE.Group(); lid.position.set(0, 0.9, -0.5); g.add(lid);
    const l = new THREE.Mesh(lidGeo, big ? gold : wood); l.position.set(0, 0.17, 0.5); lid.add(l);
    g.traverse((o) => { o.castShadow = true; });
    if (faceTo) g.lookAt(faceTo.x, p.y, faceTo.z); else g.rotation.y = R() * 6;
    if (big) g.scale.setScalar(1.4);
    const opened = !!(state.chests && state.chests[cid]);
    if (opened) lid.rotation.x = -1.9;
    group.add(g);
    const c = { id: cid, group: g, lid, opened, big, open: opened ? 1 : 0 };
    chests.set(cid, c); colliders.push({ x: p.x, z: p.z, r: 0.9, top: p.y + 1.2, chest: c });
    return c;
  }
  for (const cp of chestPois) makeChest(id + ':k' + chestN++, new THREE.Vector3(cp.x, def.noTerrain ? cp.h : terrainAt(cp.x, cp.z), cp.z), false, spawnPoi);
  for (const p of platforms) if (p.reward) makeChest(id + ':k' + chestN++, new THREE.Vector3(p.x + 1, p.y, p.z), false);

  const breakables = new Map();
  const vaseGeo = new THREE.LatheGeometry([[0, 0], [0.35, 0.05], [0.5, 0.4], [0.42, 0.8], [0.22, 1.0], [0.28, 1.15], [0, 1.15]].map(([x, y]) => new THREE.Vector2(x, y)), 8);
  const vaseMat = new THREE.MeshStandardMaterial({ color: id === 'ice' ? '#7aa8d0' : id === 'lava' ? '#6a3a2a' : '#c0784a', flatShading: true });
  const crateGeo = new THREE.BoxGeometry(1, 1, 1), crateMat = new THREE.MeshStandardMaterial({ color: '#a07040', flatShading: true });
  let bi = 0;
  function breakable(x, z, y) {
    const bid = id + ':b' + (bi++);
    if (state.broken && state.broken[bid]) return;
    const crate = R() < 0.4;
    const m = new THREE.Mesh(crate ? crateGeo : vaseGeo, crate ? crateMat : vaseMat);
    const yy = y ?? terrainAt(x, z);
    m.position.set(x, yy + (crate ? 0.5 : 0), z); m.rotation.y = R() * 6; m.castShadow = true; group.add(m);
    breakables.set(bid, { id: bid, mesh: m, pos: new THREE.Vector3(x, yy + 0.5, z) });
    colliders.push({ x, z, r: 0.6, top: yy + 1.1, bid });
  }
  // Vasen stehen bei Truhen, am Rätsel und an Pfad-Rändern
  for (const cp of chestPois) for (let j = 0; j < 3; j++) { const a = R() * 6.3; breakable(cp.x + Math.cos(a) * 2.6, cp.z + Math.sin(a) * 2.6, def.noTerrain ? cp.h : undefined); }
  if (!def.noTerrain) for (const path of paths) for (let i = 6; i < path.length - 3; i += 9) {
    const a = path[i], b = path[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    for (let j = 0; j < 2; j++) { const x = a.x + ((b.z - a.z) / len) * (PW + 0.6) + (R() - 0.5), z = a.z - ((b.x - a.x) / len) * (PW + 0.6) + j * 1.1; if (landOK(x, z)) breakable(x, z); }
  }

  // ===== 8. Runen-Rätsel =====
  const runes = [];
  const elColor = { fire: '#ff6a1c', earth: '#b0763a', ice: '#7ae0ff', lightning: '#ffe94b' };
  const rp = new THREE.Vector3(runePoi.x, def.noTerrain ? runePoi.h : terrainAt(runePoi.x, runePoi.z), runePoi.z);
  def.runes.forEach((el, i) => {
    const a = (i / 3) * Math.PI * 2, x = rp.x + Math.cos(a) * 6, z = rp.z + Math.sin(a) * 6, y = groundAt(x, z, rp.y + 2);
    const g = new THREE.Group(); g.position.set(x, y, z);
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.6, 0.8), stoneMat); st.position.y = 1.3; st.castShadow = true; g.add(st);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.3, 1.1), stoneMat); cap.position.y = 2.7; g.add(cap);
    const glyphMat = new THREE.MeshStandardMaterial({ color: elColor[el], emissive: elColor[el], emissiveIntensity: 0.15 });
    const gl = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.09, 6, 12), glyphMat); gl.position.set(0, 1.7, 0.42); g.add(gl);
    const gl2 = gl.clone(); gl2.position.z = -0.42; g.add(gl2);
    g.lookAt(rp.x, y, rp.z); group.add(g);
    const rid = id + ':r' + i, lit = !!(state.runes && state.runes[rid]);
    const rune = { id: rid, el, group: g, mat: glyphMat, lit, pos: new THREE.Vector3(x, y + 1.6, z) };
    if (lit) glyphMat.emissiveIntensity = 2.2;
    runes.push(rune); colliders.push({ x, z, r: 0.9, top: y + 2.8 });
  });
  let puzzleChest = null;
  const puzzleId = id + ':kp';
  function spawnPuzzleChest() { if (!puzzleChest) puzzleChest = makeChest(puzzleId, new THREE.Vector3(rp.x, groundAt(rp.x, rp.z, rp.y + 2), rp.z), true, spawnPoi); }
  if (runes.every((r) => r.lit)) spawnPuzzleChest();

  // ===== 9. Portale, Arena =====
  const portals = [];
  const portalColor = { hub: '#ffd27a', forest: '#5cf08a', lava: '#ff6a2a', ice: '#7ae0ff', cloud: '#ffffff' };
  for (const pp of portalPois) {
    const y = groundAt(pp.x, pp.z, 100);
    const g = new THREE.Group(); g.position.set(pp.x, y, pp.z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.35, 8, 28), stoneMat); ring.position.y = 2.8; ring.castShadow = true; g.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2, 28), new THREE.MeshBasicMaterial({ color: portalColor[pp.to], transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
    disc.position.y = 2.8; g.add(disc);
    const baseM = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.2, 0.6, 12), stoneMat); baseM.position.y = 0.3; baseM.receiveShadow = true; g.add(baseM);
    g.lookAt(spx, y, spz - 6); group.add(g);
    portals.push({ to: pp.to, pos: new THREE.Vector3(pp.x, y + 2, pp.z), group: g, disc });
  }
  // Steinkreis um jede Boss-Arena
  {
    const ay = def.noTerrain ? arena.h : terrainAt(arena.x, arena.z), rr = id === 'hub' ? 17 : 21;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, x = arena.x + Math.cos(a) * rr, z = arena.z + Math.sin(a) * rr;
      if (mainPath && Math.abs(Math.atan2(z - arena.z, x - arena.x) - Math.atan2(spz - arena.z, spx - arena.x)) < 0.3) continue; // Eingang frei
      const y = groundAt(x, z, ay + 3);
      const s = new THREE.Mesh(new THREE.BoxGeometry(1.3, 4 + (i % 3), 1.3), stoneMat); s.position.set(x, y + 2, z); s.rotation.y = -a; s.castShadow = true; group.add(s);
      colliders.push({ x, z, r: 0.95, top: y + 5 });
    }
  }

  // ===== 10. Gegner-Lager =====
  const enemySpawns = [];
  let ei = 0;
  const campCenters = [];
  if (def.noTerrain) {
    for (const p of platforms) if (p.r > 6 && Math.hypot(p.x - spx, p.z - spz) > 20 && Math.hypot(p.x - bx, p.z - bz) > 25) campCenters.push({ x: p.x, z: p.z, y: p.y, r: p.r * 0.5 });
  } else {
    for (const cp of chestPois) campCenters.push({ x: cp.x, z: cp.z, r: 5 });
    for (const path of paths) { const p = pathPoint(path, 0.5); campCenters.push({ x: p.x, z: p.z, r: 4 }); }
    if (runePoi) campCenters.push({ x: runePoi.x, z: runePoi.z, r: 7 });
  }
  const camps = campCenters.filter((c) => Math.hypot(c.x - spx, c.z - spz) > 28).slice(0, def.camps);
  for (const c of camps) {
    const n = def.campSize[0] + Math.floor(R() * (def.campSize[1] - def.campSize[0] + 1));
    const t0 = def.mix[Math.floor(R() * def.mix.length)];
    for (let j = 0; j < n; j++) {
      const type = j === 0 && R() < 0.5 && def.mix.includes('grunz') ? 'grunz' : (R() < 0.6 ? t0 : def.mix[Math.floor(R() * def.mix.length)]);
      const a = R() * 6.3, d = R() * c.r, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
      enemySpawns.push({ id: id + ':e' + ei++, type, pos: new THREE.Vector3(x, c.y ?? groundAt(x, z, 100), z) });
    }
  }
  for (let j = 0; j < (def.flyers || 0); j++) {
    const path = paths.length ? paths[j % paths.length] : null;
    let p;
    if (path) { const q = pathPoint(path, 0.3 + R() * 0.5); p = new THREE.Vector3(q.x, q.h + 7, q.z); }
    else { const pl = platforms[1 + Math.floor(R() * (platforms.length - 1))]; p = new THREE.Vector3(pl.x, pl.y + 7, pl.z); }
    enemySpawns.push({ id: id + ':e' + ei++, type: 'flatter', pos: p });
  }

  const bossSpawn = { id: id + ':boss', type: def.boss, pos: new THREE.Vector3(arena.x, def.noTerrain ? arena.h : terrainAt(arena.x, arena.z), arena.z) };
  const spawn = new THREE.Vector3(spx, groundAt(spx, spz, 100) + 0.1, spz);
  const mentorPos = id === 'hub' ? new THREE.Vector3(spx - 7, terrainAt(spx - 7, spz - 4), spz - 4) : null;

  let time = 0;
  return {
    id, def, group, groundAt, terrainAt, solidAt, platforms, colliders, crystals, chests, runes, portals, enemySpawns, bossSpawn, spawn, breakables,
    sun, hemi, sky, sunOff, mentorPos, arena: new THREE.Vector3(arena.x, bossSpawn.pos.y, arena.z),
    killY: def.killY ?? (def.water ? def.water.level - 6 : -30),
    lavaY: def.water && def.water.lava ? def.water.level : null,
    waterY: def.water && !def.water.lava ? def.water.level : null,
    bounds: S * 0.95, puzzleId,
    removeCrystal(cid) { const m = crystals.get(cid); if (m) { group.remove(m); crystals.delete(cid); return m; } return null; },
    openChest(cid) { const c = chests.get(cid); if (c && !c.opened) { c.opened = true; return c; } return null; },
    breakObj(bid) {
      const b = breakables.get(bid); if (!b) return null;
      group.remove(b.mesh); breakables.delete(bid);
      const ci2 = colliders.findIndex((c) => c.bid === bid); if (ci2 >= 0) colliders.splice(ci2, 1);
      return b;
    },
    lightRune(rid) {
      const r = runes.find((x) => x.id === rid); if (!r || r.lit) return false;
      r.lit = true; r.mat.emissiveIntensity = 2.2;
      if (runes.every((x) => x.lit)) spawnPuzzleChest();
      return true;
    },
    update(dt, focus) {
      time += dt; uniforms.uTime.value = time;
      for (const m of crystals.values()) { m.rotation.y += dt * 2; m.position.y = m.userData.baseY + Math.sin(time * 2 + m.userData.phase) * 0.18; }
      for (const c of chests.values()) if (c.opened && c.open < 1) { c.open = Math.min(1, c.open + dt * 2); c.lid.rotation.x = -1.9 * c.open; }
      for (const p of portals) p.disc.rotation.z += dt;
      if (focus) { sun.target.position.copy(focus); sun.position.copy(focus).add(sunOff); }
    },
  };
}
