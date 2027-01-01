// Glutnest: kleine Übungsinsel vor der Geschichte. Hier schlüpft der Drache und lernt Schritt für Schritt:
// laufen, springen, gleiten, Krallen, Hornsturm, Feueratem. Dann öffnet sich das Portal nach Nebelhorst.
import * as THREE from 'three';
import { getLang } from './i18n.js';
import { seeThrough } from './sight.js';

export const NEST_DEF = {
  sky: ['#3b3f9a', '#ffb07a'], fog: ['#e8a888', 60, 260], light: ['#ffe2c0', '#4a3a6a', '#ffcf9a'], sunDir: [-30, 40, -80],
  pal: { grass: '#5d9a48', grass2: '#86be58', dirt: '#a07a50', rock: '#7a6a66' }, crystal: '#ff9a3c', ambient: 'fireflies',
};

// Schritte: Text kurz halten, Tasten für Tastatur / Handy
export const TUT_STEPS = [
  { id: 'move',   icon: '🕹️', de: ['Laufen', 'WASD / Stick'], en: ['Walk', 'WASD / stick'], touch: { de: 'Joystick links', en: 'Left joystick' } },
  { id: 'jump',   icon: '⤒', de: ['Auf die Kante springen', 'Leertaste / Ⓐ'], en: ['Jump onto the ledge', 'Space / Ⓐ'], touch: { de: '⤒ drücken', en: 'Press ⤒' } },
  { id: 'glide',  icon: '🪂', de: ['Über die Schlucht gleiten', 'Springen und in der Luft halten'], en: ['Glide across the gap', 'Jump, then hold in the air'], touch: { de: '⤒ in der Luft halten', en: 'Hold ⤒ in the air' } },
  { id: 'attack', icon: '⚔️', de: ['Strohpuppen besiegen', 'Linksklick / J / Ⓧ – 3× = Schwanzwirbel'], en: ['Defeat the straw dummies', 'Left click / J / Ⓧ – 3× = tail spin'], touch: { de: '⚔️ drücken, 3× = Wirbel', en: 'Press ⚔️, 3× = spin' } },
  { id: 'charge', icon: '🐏', de: ['Kistenwand durchbrechen', 'Umschalt / Ⓑ halten = Hornsturm, antippen = ausweichen'], en: ['Break the crate wall', 'Hold Shift / Ⓑ = horn charge, tap = dodge'], touch: { de: '💨 halten, antippen = ausweichen', en: 'Hold 💨, tap = dodge' } },
  { id: 'breath', icon: '🔥', de: ['Feuerschale entzünden', 'Rechtsklick / E / RT = Feueratem'], en: ['Light the fire bowl', 'Right click / E / RT = fire breath'], touch: { de: '🔥 halten', en: 'Hold 🔥' } },
  { id: 'portal', icon: '🌀', de: ['Ab ins Portal!', ''], en: ['Into the portal!', ''], touch: { de: '', en: '' } },
];
export function stepText(i, touch) {
  const s = TUT_STEPS[i]; if (!s) return '';
  const L = getLang() === 'en' ? 'en' : 'de';
  const keys = touch ? s.touch[L] : s[L][1];
  return `<span class="ti">${s.icon}</span><b>${s[L][0]}</b>${keys ? `<small>${keys}</small>` : ''}<span class="tn">${i + 1}/${TUT_STEPS.length}</span>`;
}

export function buildNest(state, quality, skyDome) {
  const id = 'nest', def = NEST_DEF;
  const group = new THREE.Group();
  const uniforms = { uTime: { value: 0 } };
  const hi = quality === 'high';
  const hemi = new THREE.HemisphereLight(def.light[0], def.light[1], 1.4);
  const sun = new THREE.DirectionalLight(def.light[2], 2.4);
  const sunOff = new THREE.Vector3(...def.sunDir).normalize().multiplyScalar(80);
  sun.position.copy(sunOff);
  if (hi) {
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 220;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  }
  group.add(hemi, sun, sun.target, skyDome(def.sky[0], def.sky[1], def.sunDir));

  const grass = new THREE.MeshStandardMaterial({ color: def.pal.grass, flatShading: true, roughness: 0.95 });
  const grass2 = new THREE.MeshStandardMaterial({ color: def.pal.grass2, flatShading: true, roughness: 0.95 });
  const rock = new THREE.MeshStandardMaterial({ color: def.pal.rock, flatShading: true });
  const dirt = new THREE.MeshStandardMaterial({ color: def.pal.dirt, flatShading: true });
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5a2a', flatShading: true });
  const straw = new THREE.MeshStandardMaterial({ color: '#e0c060', flatShading: true });

  // Begehbare Flächen (Rechtecke mit Höhe)
  const blocks = [];
  function block(x0, x1, z0, z1, y, mat = grass, depth = 5) {
    blocks.push({ x0, x1, z0, z1, y, y0: y - 0.6 - depth });
    const w = x1 - x0, d = z1 - z0;
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.6, d), mat); top.position.set((x0 + x1) / 2, y - 0.3, (z0 + z1) / 2);
    const side = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, depth, d * 0.96), rock); side.position.set((x0 + x1) / 2, y - 0.6 - depth / 2, (z0 + z1) / 2);
    const under = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * 0.55, Math.min(w, d) * 0.9, 7), rock); under.rotation.x = Math.PI; under.position.set((x0 + x1) / 2, y - 0.6 - depth - Math.min(w, d) * 0.45, (z0 + z1) / 2);
    top.receiveShadow = true; top.castShadow = side.castShadow = true; group.add(top, side, under);
  }
  block(-10, 10, -30, 9, 0);                 // A: Nest und Wiese
  block(-7, 7, -44, -30, 2.2, grass2, 7.2);   // B: Kante (springen)
  block(-11, 11, -78, -58, 0);               // C: Trainingsplatz
  block(-3, 3, -92, -78, 0, dirt, 3);        // Brücke mit Kistenwand
  block(-10, 10, -122, -92, 0);              // D: Feuerschale und Portal
  const groundAt = (x, z, y = Infinity) => { let g = -1000; for (const b of blocks) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && y >= b.y - 0.9 && b.y > g) g = b.y; return g; };
  const terrainAt = (x, z) => groundAt(x, z);
  const solidAt = (x, y, z, pad = 0) => blocks.some((b) => x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad && y < b.y + pad && y > b.y0 - pad);

  // Wolkenmeer unten, ein paar ferne Inseln
  {
    const R = mulberry(7);
    const puff = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#ffe8d8', flatShading: true, roughness: 1, emissive: '#ffb090', emissiveIntensity: 0.25 }), 160);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 160; i++) { const s = 8 + R() * 14; m.compose(new THREE.Vector3((R() - 0.5) * 400, -26 - R() * 8, -60 + (R() - 0.5) * 400), new THREE.Quaternion(), new THREE.Vector3(s, s * 0.4, s)); puff.setMatrixAt(i, m); }
    group.add(puff);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1 + 0.4, d = 90 + R() * 60, x = Math.cos(a) * d, z = -60 + Math.sin(a) * d;
      const isl = new THREE.Mesh(new THREE.ConeGeometry(6 + R() * 6, 14, 7), rock); isl.rotation.x = Math.PI; isl.position.set(x, -4 + R() * 12, z); group.add(isl);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 1, 7), grass2); t.position.set(x, isl.position.y + 7.5, z); group.add(t);
    }
  }

  // Nest mit Eierschalen
  const colliders = [];
  {
    const nest = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.55, 6, 14), wood); nest.rotation.x = Math.PI / 2; nest.position.set(0, 0.35, 2); nest.castShadow = true; group.add(nest);
    const shellM = new THREE.MeshStandardMaterial({ color: '#fff2dc', flatShading: true });
    for (const [x, z, r] of [[0.9, 2.6, 0.3], [-0.8, 1.4, -0.6], [0.2, 1, 2]]) {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), shellM); sh.position.set(x, 0.2, z); sh.rotation.set(r, r, 0.4); group.add(sh);
    }
    const glow = new THREE.PointLight('#ff9040', 4, 8); glow.position.set(0, 1.2, 2); group.add(glow);
  }
  // Bäume und Felsen am Rand (Deko, bleibt aus dem Weg)
  {
    const R = mulberry(3);
    const trunkM = seeThrough(new THREE.MeshStandardMaterial({ color: '#6a4428', flatShading: true })), leafM = seeThrough(new THREE.MeshStandardMaterial({ color: '#4f9a3a', flatShading: true }));
    const spots = [[-8, 6], [8, 4], [-8.5, -10], [8.5, -18], [-9, -24], [9.5, -62], [-9.5, -74], [-8.5, -100], [8.5, -118], [-8.5, -118], [8.5, -96]];
    for (const [x, z] of spots) {
      const y = groundAt(x, z), s = 0.8 + R() * 0.5;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 2.4 * s, 6), trunkM); t.position.set(x, y + 1.2 * s, z);
      const l = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 * s, 0), leafM); l.position.set(x, y + 3 * s, z);
      t.castShadow = l.castShadow = true; group.add(t, l); colliders.push({ x, z, r: 0.5, top: y + 4 });
    }
  }

  // Kristalle zeigen den Weg
  const crystals = new Map();
  const crysGeo = new THREE.OctahedronGeometry(0.42, 0);
  const crysMat = new THREE.MeshStandardMaterial({ color: def.crystal, emissive: def.crystal, emissiveIntensity: 0.9, flatShading: true, roughness: 0.15 });
  let ci = 0;
  function crystal(x, y, z) {
    const cid = id + ':c' + (ci++);
    if (state.collected && state.collected[cid]) return;
    const m = new THREE.Mesh(crysGeo, crysMat); m.position.set(x, y, z); m.scale.set(1, 1.5, 1);
    m.userData = { phase: x * 0.3 + z * 0.2, value: 1, baseY: y }; m.castShadow = true; group.add(m); crystals.set(cid, m);
  }
  for (let z = -4; z >= -26; z -= 3.5) crystal(Math.sin(z * 0.3) * 2, 1, z);        // Wiese
  for (let z = -33; z >= -42; z -= 3) crystal(0, 3.2, z);                              // Kante
  for (let j = 1; j <= 5; j++) { const t = j / 6, z = -44 - t * 14; crystal(0, 2.2 + 1.5 + Math.sin(t * Math.PI) * 2.5 - t * 2.2, z); } // Gleitbogen
  for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2; crystal(Math.cos(a) * 6, 1, -68 + Math.sin(a) * 6); }
  for (let z = -96; z >= -104; z -= 4) crystal(-3, 1, z);

  // Strohpuppen (Gegner ohne Angriff)
  const enemySpawns = [[-4, -67], [0, -70], [4, -67]].map(([x, z], i) => ({ id: id + ':d' + i, type: 'puppe', pos: new THREE.Vector3(x, 0, z) }));

  // Kistenwand auf der Brücke: nur der Hornsturm bricht sie
  const breakables = new Map();
  const crateGeo = new THREE.BoxGeometry(1, 1, 1), crateMat = new THREE.MeshStandardMaterial({ color: '#a07040', flatShading: true });
  const bandMat = new THREE.MeshStandardMaterial({ color: '#5a3a1a', flatShading: true });
  let bi = 0;
  for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
    const bid = id + ':b' + (bi++);
    if (state.broken && state.broken[bid]) continue;
    const x = -2.5 + i, z = -84, y = 0.5 + row;
    const m = new THREE.Mesh(crateGeo, crateMat); m.position.set(x, y, z); m.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.15, 1.02), bandMat); m.add(band);
    group.add(m);
    breakables.set(bid, { id: bid, mesh: m, pos: new THREE.Vector3(x, 0.9, z), heavy: true });
    if (row === 0) colliders.push({ x, z, r: 0.5, top: 2.2, bid });
  }

  // Feuerschale = Rune (Feuer)
  const runes = [];
  {
    const g = new THREE.Group(); g.position.set(0, 0, -100);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.4, 8), rock); st.position.y = 0.7; g.add(st);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4a4048', flatShading: true })); bowl.position.y = 1.7; g.add(bowl);
    const flameMat = new THREE.MeshStandardMaterial({ color: '#ff8a2a', emissive: '#ff5a00', emissiveIntensity: 0.05, transparent: true, opacity: 0.15 });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 7), flameMat); flame.position.y = 2.2; g.add(flame);
    g.traverse((o) => { o.castShadow = true; });
    group.add(g);
    const rid = id + ':r0', lit = !!(state.runes && state.runes[rid]);
    const rune = { id: rid, el: 'fire', group: g, mat: flameMat, flame, lit, pos: new THREE.Vector3(0, 2, -100) };
    if (lit) { flameMat.opacity = 0.95; flameMat.emissiveIntensity = 2.2; }
    runes.push(rune); colliders.push({ x: 0, z: -100, r: 0.9, top: 2.4 });
  }

  // Portal (erscheint erst nach dem letzten Schritt)
  const portals = [];
  const pg = new THREE.Group(); pg.position.set(0, 0, -114); pg.scale.setScalar(0.01);
  {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.35, 8, 28), rock); ring.position.y = 2.8; pg.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2, 28), new THREE.MeshBasicMaterial({ color: '#8ae8ff', transparent: true, opacity: 0.9, side: THREE.DoubleSide })); disc.position.y = 2.8; pg.add(disc);
    pg.userData.disc = disc;
  }
  const portalObj = { to: 'hub', pos: new THREE.Vector3(0, 2, -114), group: pg, disc: pg.userData.disc };
  let portalShown = false;
  function showPortal() { if (portalShown) return; portalShown = true; group.add(pg); portals.push(portalObj); }

  let time = 0;
  return {
    id, def, group, groundAt, terrainAt, solidAt, platforms: [], colliders, crystals, chests: new Map(), runes, portals, enemySpawns, bossSpawn: null,
    spawn: new THREE.Vector3(0, 0, 2), breakables, sun, sunOff, mentorPos: null, arena: new THREE.Vector3(0, 0, -100),
    killY: -14, lavaY: null, waterY: null, bounds: 160, puzzleId: id + ':kp', tutorial: true, showPortal,
    removeCrystal(cid) { const m = crystals.get(cid); if (m) { group.remove(m); crystals.delete(cid); return m; } return null; },
    openChest() { return null; },
    breakObj(bid) {
      const b = breakables.get(bid); if (!b) return null;
      group.remove(b.mesh); breakables.delete(bid);
      const i = colliders.findIndex((c) => c.bid === bid); if (i >= 0) colliders.splice(i, 1);
      // obere Kiste fällt, wenn die untere weg ist
      for (const o of breakables.values()) if (Math.abs(o.mesh.position.x - b.mesh.position.x) < 0.1 && o.mesh.position.y > b.mesh.position.y) { o.mesh.position.y -= 1; o.pos.y -= 1; if (!colliders.some((c) => c.bid === o.id)) colliders.push({ x: o.mesh.position.x, z: o.mesh.position.z, r: 0.5, top: 2.2, bid: o.id }); }
      return b;
    },
    lightRune(rid) { const r = runes.find((x) => x.id === rid); if (!r || r.lit) return false; r.lit = true; r.mat.opacity = 0.95; r.mat.emissiveIntensity = 2.2; return true; },
    update(dt, focus) {
      time += dt; uniforms.uTime.value = time;
      for (const m of crystals.values()) { m.rotation.y += dt * 2; m.position.y = m.userData.baseY + Math.sin(time * 2 + m.userData.phase) * 0.18; }
      for (const r of runes) if (r.lit) { r.flame.scale.set(1 + Math.sin(time * 9) * 0.08, 1 + Math.sin(time * 13) * 0.15, 1); }
      if (portalShown) { portalObj.disc.rotation.z += dt; const s = Math.min(1, pg.scale.x + dt * 1.5); pg.scale.setScalar(Math.max(0.01, s)); }
      if (focus) { sun.target.position.copy(focus); sun.position.copy(focus).add(sunOff); }
    },
  };
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
