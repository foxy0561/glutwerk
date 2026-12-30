// Gegner und Bosse: Aussehen, Animation, Physik (Rückstoß, Hochschleudern) und KI.
// Der Host simuliert; Gäste bekommen Schnappschüsse und animieren selbst.
import * as THREE from 'three';
import { buildDragon } from './dragon.js';
import { ELEMENTS } from './worlds.js';

export const TYPES = {
  puppe:      { hp: 3, speed: 0, radius: 0.8, aggro: 0, center: 1.0, mass: 1.4, dummy: true },
  krabbler:   { hp: 1.5, speed: 7.5, radius: 0.6, aggro: 16, center: 0.4, contact: 1, mass: 0.6 },
  hopser:     { hp: 2.5, speed: 6, radius: 0.8, aggro: 17, center: 0.7, contact: 1, mass: 0.8 },
  stachler:   { hp: 3, speed: 4.5, radius: 0.9, aggro: 18, center: 0.8, contact: 1, mass: 1 },
  grunz:      { hp: 6, speed: 3.6, radius: 1.0, aggro: 16, center: 1.1, mass: 1.6 },
  panzer:     { hp: 4, speed: 3, radius: 1.1, aggro: 14, center: 0.8, contact: 1, armor: true, mass: 2 },
  werfer:     { hp: 3, speed: 3.2, radius: 0.8, aggro: 26, center: 0.9, mass: 0.9 },
  flatter:    { hp: 2, speed: 5, radius: 0.8, aggro: 26, center: 0, fly: true, mass: 0.7 },
  barkwarden: { boss: true, hp: 70, speed: 4.5, radius: 2.6, center: 3, aggro: 30, mass: 99 },
  magmatoad:  { boss: true, hp: 80, speed: 5.5, radius: 2.8, center: 1.8, aggro: 30, mass: 99 },
  frostwyrm:  { boss: true, hp: 90, speed: 5, radius: 2.4, center: 3, aggro: 30, mass: 99 },
  stormgryph: { boss: true, hp: 95, speed: 8, radius: 2.6, center: 0, aggro: 36, fly: true, mass: 99 },
  vorrak:     { boss: true, hp: 160, speed: 7, radius: 3.4, center: 3, aggro: 28, fly: true, mass: 99 },
};
export const WORLD_WEAK = { hub: null, forest: 'fire', lava: 'earth', ice: 'fire', cloud: 'lightning' };
const TINT = { hub: '#8a5ad0', forest: '#6a8a2a', lava: '#4a2a2a', ice: '#5a8ad0', cloud: '#d0a040' };
const RAIN_FX = { hub: 'meteor', forest: 'root', lava: 'meteor', ice: 'icicle', cloud: 'bolt' };

// Rudel: Nahkämpfer warten im Kreis um den Drachen und greifen nacheinander an
const RING = { krabbler: 4.2, panzer: 4.2, hopser: 4.2, stachler: 7, grunz: 4.6 };
const MAX_TURNS = 2; // so viele greifen einen Spieler gleichzeitig an

// Angriffe der Bosse: Reichweite, Gewicht, ab welcher Phase
const BOSS_AI = {
  barkwarden: { keep: 5, summon: 'hopser', atk: { sweep: [0, 9, 3, 0], stomp: [0, 10, 2, 0], rain: [5, 45, 3, 0], leap: [9, 40, 2, 1], summon: [0, 99, 1, 1] } },
  magmatoad:  { keep: 8, summon: 'stachler', atk: { leap: [5, 40, 4, 0], line: [3, 18, 3, 0], rain: [8, 45, 2, 0], stomp: [0, 9, 2, 1], summon: [0, 99, 1, 1] } },
  frostwyrm:  { keep: 9, summon: 'krabbler', atk: { burrow: [8, 45, 3, 0], breath: [0, 15, 3, 0], rain: [0, 45, 2, 0], sweep: [0, 9, 2, 1], summon: [0, 99, 1, 2] } },
  stormgryph: { keep: 10, summon: 'flatter', atk: { dive: [6, 45, 4, 0], rain: [0, 50, 3, 0], volley: [8, 50, 2, 0], summon: [0, 99, 1, 1] } },
  vorrak:     { keep: 10, summon: 'grunz', atk: { dive: [6, 45, 3, 0], breath: [0, 16, 3, 0], rain: [0, 50, 3, 0], volley: [8, 50, 2, 1], leap: [8, 40, 2, 2], summon: [0, 99, 1, 1] } },
};
const ATK_NAMES = ['', 'sweep', 'stomp', 'rain', 'leap', 'summon', 'line', 'burrow', 'breath', 'dive', 'volley'];
export const ANIMS = ['idle', 'walk', 'windup', 'attack', 'recover', 'hurt', 'air', 'charge', 'hop', 'sleep', 'intro', 'stunned', 'phase', 'burrow'];

const std = (c, e = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.7, ...e });
function addEyes(g, y, z, sep = 0.25, r = 0.13, glow = '#ffffff', parts) {
  for (const s of [1, -1]) {
    const mat = new THREE.MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: 0.6 });
    const w = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat); w.position.set(sep * s, y, z); g.add(w);
    const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 6, 4), new THREE.MeshBasicMaterial({ color: '#111' })); p.position.set(sep * s, y, z + r * 0.75); g.add(p);
    if (parts) (parts.eyes = parts.eyes || []).push(mat);
  }
}
function shadowAll(g) { g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }

// ---------- Aussehen ----------
function buildMesh(type, world) {
  const g = new THREE.Group(), rig = new THREE.Group(), tint = TINT[world] || '#888';
  g.add(rig);
  const parts = { rig };
  if (type === 'puppe') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.2, 6), std('#6a4428')); post.position.y = 1.1; rig.add(post);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.4, 1.0, 8), std('#e0c060')); body.position.y = 1.2; rig.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), std('#e8d080')); head.position.y = 2.0; rig.add(head);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 5), std('#c8a050')); arm.rotation.z = Math.PI / 2; arm.position.y = 1.45; rig.add(arm);
    const target = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 14), std('#d02a2a')); target.position.set(0, 1.25, 0.43); rig.add(target);
  } else if (type === 'krabbler') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 6), std(tint)); b.scale.set(1.2, 0.6, 1); b.position.y = 0.42; rig.add(b);
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), std('#f0d070', { metalness: 0.3 })); back.position.y = 0.45; back.scale.set(1.2, 0.8, 1); rig.add(back);
    addEyes(rig, 0.55, 0.38, 0.15, 0.08, '#ff5a3a', parts);
    parts.legs = [];
    for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5), std('#2a1a1a')); l.position.set(i % 2 ? 0.45 : -0.45, 0.2, -0.25 + Math.floor(i / 2) * 0.25); l.rotation.z = i % 2 ? 0.8 : -0.8; rig.add(l); parts.legs.push(l); }
  } else if (type === 'hopser') {
    const body = new THREE.Group(); body.position.y = 0.6; rig.add(body); parts.body = body;
    const stemC = world === 'ice' ? '#e8f6ff' : world === 'lava' ? '#3a2a2a' : '#f0e6c8', capC = world === 'ice' ? '#9ad8ff' : world === 'lava' ? '#ff6a2a' : '#d04040';
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.8, 8), std(stemC)); body.add(s);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), std(capC, world === 'lava' ? { emissive: '#ff3a00', emissiveIntensity: 0.6 } : {})); cap.position.y = 0.3; body.add(cap);
    for (let i = 0; i < 5; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.1, 5, 4), std('#ffffff')); const a = i * 1.3; d.position.set(Math.cos(a) * 0.45, 0.75, Math.sin(a) * 0.45); body.add(d); }
    addEyes(body, 0.05, 0.42, 0.16, 0.1, '#ffffff', parts);
  } else if (type === 'stachler') {
    const body = new THREE.Group(); body.position.y = 0.8; rig.add(body); parts.body = body;
    body.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), std(tint)));
    for (let i = 0; i < 12; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.55, 5), std('#f2e6c8'));
      const v = new THREE.Vector3().setFromSphericalCoords(0.75, Math.acos(1 - (i / 12) * 1.6), i * 2.4);
      c.position.copy(v); c.lookAt(v.clone().multiplyScalar(2)); c.rotateX(Math.PI / 2); body.add(c);
    }
    addEyes(rig, 0.95, 0.62, 0.25, 0.13, '#ffffff', parts);
  } else if (type === 'grunz') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), std(tint)); b.scale.set(1, 1.15, 0.9); b.position.y = 1.1; rig.add(b);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), std('#d8c0a0')); belly.position.set(0, 0.95, 0.35); rig.add(belly);
    const helm = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.6, 6), std('#7a7a8a', { metalness: 0.5 })); helm.position.y = 2.05; rig.add(helm);
    addEyes(rig, 1.55, 0.62, 0.25, 0.12, '#ffd040', parts);
    for (const s of [1, -1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.6), std('#3a2a1a')); l.position.set(0.35 * s, 0.3, 0); rig.add(l); }
    const arm = new THREE.Group(); arm.position.set(0.85, 1.4, 0.1); rig.add(arm); parts.arm = arm;
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.8), std(tint)); a.position.y = -0.3; arm.add(a);
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.12, 1.4, 6), std('#6a4428')); club.position.set(0, -0.6, 0.6); club.rotation.x = Math.PI / 2; arm.add(club);
  } else if (type === 'panzer') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), std('#c8a070')); b.scale.set(1, 0.7, 1.2); b.position.y = 0.6; rig.add(b);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), std('#4a5a6a', { metalness: 0.7, roughness: 0.3 }));
    sh.scale.set(1.05, 0.9, 1.35); sh.position.y = 0.65; rig.add(sh); parts.shell = sh;
    addEyes(rig, 0.75, 0.9, 0.3, 0.12, '#ffd040', parts);
    parts.legs = [];
    for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6), std('#3a2a1a')); l.position.set((i % 2 ? 0.75 : -0.75), 0.25, -0.5 + Math.floor(i / 2) * 0.5); l.rotation.z = i % 2 ? 0.6 : -0.6; rig.add(l); parts.legs.push(l); }
  } else if (type === 'werfer') {
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 7), std(tint)); b.position.y = 0.7; rig.add(b);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), std(tint)); hd.position.y = 1.55; rig.add(hd);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.8, 6), std('#5a3a8a')); hat.position.y = 2.1; hat.rotation.z = 0.2; rig.add(hat);
    addEyes(rig, 1.6, 0.36, 0.14, 0.09, '#9aff6a', parts);
    const arm = new THREE.Group(); arm.position.set(0.5, 1.2, 0); rig.add(arm); parts.arm = arm;
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.7), std(tint)); a.position.y = 0.3; arm.add(a);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), std('#ff9a2a', { emissive: '#ff6a00', emissiveIntensity: 1.5 })); orb.position.y = 0.7; arm.add(orb);
  } else if (type === 'flatter') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), std(tint)); rig.add(b);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffe85a', emissive: '#ffe85a', emissiveIntensity: 0.8 })); eye.position.set(0, 0.1, 0.42); rig.add(eye);
    parts.eyes = [eye.material];
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 4), new THREE.MeshBasicMaterial({ color: '#111' })); pupil.position.set(0, 0.1, 0.65); rig.add(pupil);
    parts.wings = [];
    for (const s of [1, -1]) {
      const wg = new THREE.Group(); wg.position.x = 0.4 * s; rig.add(wg);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), std('#2a1a3a', { side: THREE.DoubleSide })); w.rotation.x = -Math.PI / 2; w.position.x = 0.6 * s; wg.add(w);
      parts.wings.push(wg);
    }
  } else if (type === 'barkwarden') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.8, 5, 8), std('#6a4428')); trunk.position.y = 2.5; rig.add(trunk);
    for (const [x, y, z, r] of [[0, 6, 0, 2.4], [1.6, 5.2, 0.4, 1.6], [-1.6, 5.4, -0.2, 1.7], [0, 6.8, -1, 1.6]]) {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), std('#3f8a30')); c.position.set(x, y, z); rig.add(c);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), std('#ffb020', { emissive: '#ff9000', emissiveIntensity: 1.5 })); core.position.set(0, 2.3, 1.45); rig.add(core); parts.core = core;
    addEyes(rig, 3.6, 1.3, 0.5, 0.28, '#ffb020', parts);
    parts.arms = [];
    for (const s of [1, -1]) {
      const ag = new THREE.Group(); ag.position.set(1.5 * s, 3.6, 0.2); rig.add(ag);
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 3.4, 6), std('#5a3a20')); a.position.y = -1.6; ag.add(a);
      const hand = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), std('#4a2a18')); hand.position.y = -3.3; ag.add(hand);
      ag.rotation.z = 0.35 * s; parts.arms.push(ag);
    }
  } else if (type === 'magmatoad') {
    const body = new THREE.Group(); rig.add(body); parts.body = body;
    const b = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 10), std('#2a1e22')); b.scale.set(1.3, 0.75, 1.15); b.position.y = 1.9; body.add(b);
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.35 + (i % 3) * 0.12, 6, 4), std('#ff6a10', { emissive: '#ff4a00', emissiveIntensity: 1.6 }));
      const v = new THREE.Vector3().setFromSphericalCoords(2.4, 0.3 + (i % 4) * 0.3, i * 0.7); s.position.set(v.x * 1.3, 1.9 + v.y * 0.75, v.z * 1.15); body.add(s);
    }
    addEyes(body, 3.5, 1.6, 1.0, 0.45, '#ffcc30', parts);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 0.3), std('#ff4a00', { emissive: '#ff3a00', emissiveIntensity: 1.5 })); mouth.position.set(0, 1.6, 2.9); body.add(mouth); parts.mouth = mouth;
    for (const s of [1, -1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), std('#2a1e22')); l.scale.set(1, 0.6, 1.4); l.position.set(2.6 * s, 0.4, 0.8); rig.add(l); }
  } else if (type === 'frostwyrm') {
    let prev = rig; parts.segs = [];
    for (let i = 0; i < 7; i++) {
      const sg = new THREE.Group(); sg.position.set(0, i === 0 ? 0.8 : 1.1, i === 0 ? 0 : 0.25); prev.add(sg);
      sg.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 - i * 0.1, 1), std(i % 2 ? '#7ab8e8' : '#a8dcff')));
      for (const s of [1, -1]) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1, 4), std('#e8f8ff', { emissive: '#8ad8ff', emissiveIntensity: 0.3 })); sp.position.set(1.1 * s, 0.4, -0.3); sp.rotation.z = -0.8 * s; sg.add(sp); }
      parts.segs.push(sg); prev = sg;
    }
    const head = new THREE.Group(); head.position.set(0, 1, 0.6); prev.add(head); parts.head = head;
    const h = new THREE.Mesh(new THREE.ConeGeometry(1, 2.4, 6), std('#a8dcff')); h.rotation.x = Math.PI / 2; h.position.z = 0.8; head.add(h);
    addEyes(head, 0.4, 0.6, 0.55, 0.25, '#4af0ff', parts);
  } else if (type === 'stormgryph') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8), std('#e8c860')); b.scale.set(1, 0.9, 1.6); rig.add(b);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), std('#f8f0e0')); hd.position.set(0, 1, 2.2); rig.add(hd);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.2, 5), std('#ff9a2a')); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.9, 3.3); rig.add(beak);
    addEyes(rig, 1.3, 2.9, 0.45, 0.2, '#8af0ff', parts);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.5, 5), std('#f0d880')); tail.rotation.x = -Math.PI / 2; tail.position.set(0, 0.2, -3); rig.add(tail);
    parts.wings = [];
    for (const s of [1, -1]) {
      const wg = new THREE.Group(); wg.position.set(1 * s, 0.5, 0); rig.add(wg);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.2), std('#f0d880', { side: THREE.DoubleSide })); w.rotation.x = -Math.PI / 2; w.position.x = 2.5 * s; wg.add(w);
      parts.wings.push(wg);
    }
  } else if (type === 'vorrak') {
    const d = buildDragon({ body: '#2a2030', accent: '#ff3a2a', wing: '#5a1a2a', eye: '#ff2a00', breath: '#ff3a00', pattern: 'crest', horns: 'crown', wings: 'blade', tail: 'spike', eyes: 'glow' });
    d.group.scale.setScalar(3.4); d.group.position.y = -2; rig.add(d.group); parts.dragon = d;
  }
  // Betäubungs-Sterne
  const stars = new THREE.Group(); stars.visible = false;
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), new THREE.MeshBasicMaterial({ color: '#ffe85a' })); const a = i * Math.PI / 2; s.position.set(Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7); stars.add(s); }
  g.add(stars); parts.stars = stars;
  shadowAll(g);
  return { g, parts };
}

const r1 = (v) => Math.round(v * 10) / 10;
export const v3 = (v) => [r1(v.x), r1(v.y), r1(v.z)];
function lerpAngle(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }
// Kein Schritt über eine Kante oder in die Lava
function safeStep(world, e, x, z) {
  const g = world.groundAt(x, z, e.pos.y + 1.5);
  return g > e.pos.y - 2.5 && (world.lavaY === null || g > world.lavaY + 0.3);
}
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

export class Enemies {
  constructor(scene, fx) { this.scene = scene; this.fx = fx; this.list = new Map(); this.time = 0; this.boss = null; this.dying = []; }

  clear() { for (const e of this.list.values()) this.scene.remove(e.mesh); for (const d of this.dying) this.scene.remove(d.mesh); this.list.clear(); this.dying = []; this.boss = null; }

  spawn(id, type, pos, worldId, hpScale = 1) {
    const def = TYPES[type]; if (!def) return null;
    const { g, parts } = buildMesh(type, worldId);
    g.position.copy(pos); this.scene.add(g);
    const hp = Math.round(def.hp * (def.boss ? hpScale : 1));
    const e = { id, type, def, mesh: g, parts, pos: pos.clone(), home: pos.clone(), target: pos.clone(), yaw: Math.random() * 6, tyaw: 0,
      hp, maxHp: hp, armor: !!def.armor, alive: true, active: !def.boss, cd: 1 + Math.random() * 2, slowT: 0, flashT: 0,
      kv: new THREE.Vector3(), vy: 0, stun: 0, juggle: 0, anim: def.boss ? 'sleep' : 'idle', animT: 0, st: 0, atk: '', phase: 0,
      weak: WORLD_WEAK[worldId], world: worldId, summoned: 0, aggro: null, lastAtk: '', data: {} };
    if (def.boss) this.boss = e;
    this.list.set(id, e);
    return e;
  }

  setAnim(e, a) { if (e.anim !== a) { e.anim = a; e.animT = 0; } }

  // ===================== Host-KI =====================
  hostUpdate(dt, players, world, emit) {
    this.time += dt;
    const turns = {}; // Angreifer je Spieler
    for (const e of this.list.values()) if (e.alive && e.data.turn > 0) turns[e.data.slot] = (turns[e.data.slot] || 0) + 1;
    for (const e of this.list.values()) {
      if (!e.alive) continue;
      e.animT += dt; e.slowT -= dt; e.cd -= dt; e.stun -= dt; e.juggle -= dt;
      let near = null, nd = Infinity;
      for (const p of players) { const d = p.pos.distanceTo(e.pos); if (d < nd) { nd = d; near = p; } }
      if (e.def.dummy) { e.pos.addScaledVector(e.kv, dt); e.kv.multiplyScalar(Math.max(0, 1 - dt * 6)); const g = world.groundAt(e.pos.x, e.pos.z, e.pos.y + 1.5); e.vy -= (e.juggle > 0 ? 9 : 28) * dt; e.pos.y += e.vy * dt; if (e.pos.y <= g) { e.pos.y = g; e.vy = 0; } this.setAnim(e, e.stun > 0 || e.pos.y > g + 0.3 ? 'hurt' : 'idle'); if (e.pos.y < world.killY) { e.alive = false; emit({ e: 'kill', id: e.id }); } continue; }
      if (e.def.boss) { this.bossAI(e, dt, players, near, nd, world, emit); e.yaw = lerpAngle(e.yaw, e.tyaw, Math.min(1, dt * 5)); continue; }
      // Physik: Rückstoß, Schwerkraft, Hochgeschleudert
      e.pos.addScaledVector(e.kv, dt); e.kv.multiplyScalar(Math.max(0, 1 - dt * 5));
      const ground = world.groundAt(e.pos.x, e.pos.z, e.pos.y + 1.5);
      const flying = e.def.fly && e.stun <= 0;
      if (!flying) {
        e.vy -= (e.juggle > 0 ? 9 : 28) * dt; e.pos.y += e.vy * dt;
        if (e.pos.y <= ground) { e.pos.y = ground; e.vy = 0; }
      }
      const air = e.pos.y > ground + 0.3 && !e.def.fly;
      // In Lava oder Abgrund gestoßen
      if ((world.lavaY !== null && e.pos.y < world.lavaY + 0.3 && ground < world.lavaY + 0.3) || e.pos.y < world.killY) { e.hp = 0; e.alive = false; emit({ e: 'kill', id: e.id }); continue; }
      const M = e.data;
      M.rest -= dt;
      const endTurn = (rest = 1.2 + Math.random() * 1.2) => { M.turn = 0; M.touch = 0; M.rest = rest; M.dir = Math.random() < 0.5 ? 1 : -1; };
      if (M.turn > 0 && ((M.turn -= dt) <= 0 || e.stun > 0)) endTurn();
      if (e.stun > 0 || air) { this.setAnim(e, air ? 'air' : 'hurt'); M.mode = null; continue; }
      const sp = e.def.speed * (e.slowT > 0 ? 0.45 : 1);
      const moveTo = (tx, tz, speed, keep = 0) => {
        const dx = tx - e.pos.x, dz = tz - e.pos.z, d = Math.hypot(dx, dz);
        if (d > keep + 0.3) {
          const k = Math.min(d, speed * dt) / d, nx = e.pos.x + dx * k, nz = e.pos.z + dz * k;
          if (e.def.fly || safeStep(world, e, nx, nz)) { e.pos.x = nx; e.pos.z = nz; } else M.dir = -(M.dir || 1); // Kante: andersherum
        }
        if (d > 0.1) e.tyaw = Math.atan2(dx, dz);
        return d;
      };
      const chasing = near && nd < e.def.aggro && Math.abs(near.pos.y - e.pos.y) < 12;
      const idle = () => { const a = this.time * 0.3 + e.home.x; moveTo(e.home.x + Math.cos(a) * 4, e.home.z + Math.sin(a) * 4, sp * 0.3); this.setAnim(e, 'walk'); };
      const ring = RING[e.type];
      // Darf ich angreifen? Nur wenige gleichzeitig, der Rest wartet im Kreis
      const myTurn = (secs) => {
        if (M.turn > 0) return true;
        if (M.rest > 0 || nd > ring + 4 || Math.abs(near.pos.y - e.pos.y) > 3 || (turns[near.slot] || 0) >= MAX_TURNS) return false;
        M.turn = secs; M.slot = near.slot; turns[near.slot] = (turns[near.slot] || 0) + 1;
        return true;
      };
      const ringPoint = () => {
        if (!M.dir) M.dir = Math.random() < 0.5 ? 1 : -1;
        const a = Math.atan2(e.pos.z - near.pos.z, e.pos.x - near.pos.x) + M.dir * 0.5;
        return [near.pos.x + Math.cos(a) * ring, near.pos.z + Math.sin(a) * ring];
      };
      const circle = () => {
        const [x, z] = ringPoint();
        moveTo(x, z, nd > ring + 2 ? sp : sp * 0.6); e.tyaw = yawTo(e.pos, near.pos); this.setAnim(e, 'walk');
      };
      switch (e.type) {
        case 'krabbler': case 'panzer':
          if (!chasing) idle();
          else if (myTurn(4)) {
            // Heranlaufen, kurz berühren, dann zurück in den Kreis
            const d = moveTo(near.pos.x, near.pos.z, sp, e.def.radius + 0.1); this.setAnim(e, 'walk');
            if (d < e.def.radius + 0.6 && (M.touch = (M.touch || 0) + dt) > 0.25) endTurn();
          } else circle();
          break;
        case 'hopser':
          if (!chasing) { idle(); break; }
          e.tyaw = yawTo(e.pos, near.pos);
          if (e.cd <= 0) {
            let a = e.tyaw;
            if (!myTurn(5)) { const [x, z] = ringPoint(); a = nd > ring + 2 ? e.tyaw : Math.atan2(x - e.pos.x, z - e.pos.z); }
            else if (nd < e.def.radius + 0.7) { endTurn(); a += Math.PI; } // getroffen: wegspringen
            e.cd = 1.1 + Math.random() * 0.4;
            if (!safeStep(world, e, e.pos.x + Math.sin(a) * 1.3, e.pos.z + Math.cos(a) * 1.3)) { M.dir = -(M.dir || 1); break; }
            e.vy = 9; e.kv.set(Math.sin(a) * sp, 0, Math.cos(a) * sp); this.setAnim(e, 'hop');
          }
          break;
        case 'stachler':
          if (M.mode === 'windup') { e.tyaw = yawTo(e.pos, near ? near.pos : e.pos); if (e.animT > 0.7) { M.mode = 'charge'; M.dir = e.tyaw; this.setAnim(e, 'charge'); } }
          else if (M.mode === 'charge') { e.pos.x += Math.sin(M.dir) * 15 * dt; e.pos.z += Math.cos(M.dir) * 15 * dt; e.tyaw = M.dir; if (e.animT > 0.9) { M.mode = 'recover'; this.setAnim(e, 'recover'); } }
          else if (M.mode === 'recover') { if (e.animT > 1.0) { M.mode = null; endTurn(); } }
          else if (chasing) { circle(); if (nd < 10 && e.cd <= 0 && myTurn(4)) { e.cd = 3; M.mode = 'windup'; this.setAnim(e, 'windup'); } }
          else idle();
          break;
        case 'grunz':
          if (M.mode === 'windup') { if (e.animT > 0.65) { M.mode = 'attack'; this.setAnim(e, 'attack'); } }
          else if (M.mode === 'attack') { if (e.animT > 0.7) { M.mode = null; e.cd = 1.6; endTurn(); } }
          else if (chasing && !myTurn(5)) circle();
          else if (chasing) {
            const d = moveTo(near.pos.x, near.pos.z, sp, 1.8); this.setAnim(e, 'walk');
            if (d < 3 && e.cd <= 0) { M.turn = 3; M.mode = 'windup'; this.setAnim(e, 'windup'); emit({ e: 'hz', k: 'arc', p: v3(e.pos), yaw: r1(e.tyaw), r: 3.2, arc: 2.2, d: 0.65, h: 1.8, fx: 'slam' }); }
          } else idle();
          break;
        case 'werfer':
          if (M.mode === 'windup') { if (e.animT > 0.5) { M.mode = null; this.setAnim(e, 'attack'); } }
          else if (chasing) {
            const dx = near.pos.x - e.pos.x, dz = near.pos.z - e.pos.z, d = Math.hypot(dx, dz);
            e.tyaw = Math.atan2(dx, dz);
            if (d < 9) { e.pos.x -= (dx / d) * sp * dt; e.pos.z -= (dz / d) * sp * dt; this.setAnim(e, 'walk'); }
            else if (d > 16) moveTo(near.pos.x, near.pos.z, sp);
            if (e.cd <= 0 && d < 22) {
              e.cd = 2.8; M.mode = 'windup'; this.setAnim(e, 'windup');
              const tp = near.pos.clone(); tp.y = world.groundAt(tp.x, tp.z, tp.y + 1);
              emit({ e: 'hz', k: 'circle', p: v3(tp), r: 2.2, d: 1.3, fx: 'bomb', from: v3(e.pos.clone().add(new THREE.Vector3(0, 2, 0))) });
            }
          } else idle();
          break;
        case 'flatter':
          if (chasing) {
            moveTo(near.pos.x, near.pos.z, sp, 9); e.pos.y += ((near.pos.y + 5) - e.pos.y) * dt;
            if (e.cd <= 0) { e.cd = 2.8; this.setAnim(e, 'attack'); emit({ e: 'shot', p: v3(e.pos), d: v3(near.pos.clone().add(new THREE.Vector3(0, 1, 0)).sub(e.pos)) }); }
          } else { const a = this.time * 0.6 + e.home.z; moveTo(e.home.x + Math.cos(a) * 6, e.home.z + Math.sin(a) * 6, sp * 0.6); e.pos.y += (e.home.y - e.pos.y) * dt; }
          if (e.anim === 'attack' && e.animT > 0.4) this.setAnim(e, 'idle');
          break;
      }
      e.yaw = lerpAngle(e.yaw, e.tyaw, Math.min(1, dt * 8));
    }
    this.spread(dt, players, world);
  }

  // Abstand halten: Gegner schieben sich auseinander und stehen nicht im Drachen
  spread(dt, players, world) {
    const l = [];
    for (const e of this.list.values()) if (e.alive && !e.def.boss && !e.def.dummy && e.stun <= 0 && !e.data.mode) l.push(e);
    const push = (e, dx, dz) => { const x = e.pos.x + dx, z = e.pos.z + dz; if (e.def.fly || safeStep(world, e, x, z)) { e.pos.x = x; e.pos.z = z; } };
    const k = Math.min(1, dt * 6) / 2;
    for (let i = 0; i < l.length; i++) {
      const a = l[i];
      for (let j = i + 1; j < l.length; j++) {
        const b = l[j], min = a.def.radius + b.def.radius + 0.7;
        let dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz);
        if (d >= min || Math.abs(a.pos.y - b.pos.y) > 2.5) continue;
        if (d < 0.01) { dx = Math.sin(i); dz = Math.cos(i); d = 1; }
        const m = (min - Math.min(d, min)) * k / d;
        push(a, -dx * m, -dz * m); push(b, dx * m, dz * m);
      }
      if (a.def.fly) continue;
      for (const p of players) {
        const dx = a.pos.x - p.pos.x, dz = a.pos.z - p.pos.z, d = Math.hypot(dx, dz), min = a.def.radius + 0.35; // knapp unter der Berührungsweite
        if (d < min && d > 0.01 && Math.abs(a.pos.y - p.pos.y) < 1.5) push(a, dx / d * (min - d), dz / d * (min - d));
      }
    }
  }

  // ===================== Boss-KI =====================
  bossAI(e, dt, players, near, nd, world, emit) {
    const AI = BOSS_AI[e.type];
    const S = e.data; e.st += dt;
    const ground = world.groundAt(e.pos.x, e.pos.z, e.pos.y + 4);
    const fly = e.def.fly;
    const speedK = 1 + e.phase * 0.18;
    if (e.anim === 'sleep') {
      if (near && nd < e.def.aggro) { e.active = true; this.setAnim(e, 'intro'); e.st = 0; emit({ e: 'bossOn', id: e.id }); }
      return;
    }
    // Ziel wählen: wer zuletzt getroffen hat, sonst der Nächste
    let tgt = near;
    if (S.tgtT === undefined || (S.tgtT -= dt) <= 0) { S.tgtT = 6; S.tgtSlot = e.aggro ?? (near ? near.slot : 0); e.aggro = null; }
    for (const p of players) if (p.slot === S.tgtSlot) tgt = p;
    if (!tgt) return;
    const T = tgt.pos;
    const dist = Math.hypot(T.x - e.pos.x, T.z - e.pos.z);
    const turnTo = (k = 4) => { e.tyaw = yawTo(e.pos, T); };
    const arenaClamp = () => { const hx = e.pos.x - e.home.x, hz = e.pos.z - e.home.z, hd = Math.hypot(hx, hz); if (hd > 23) { e.pos.x = e.home.x + (hx / hd) * 23; e.pos.z = e.home.z + (hz / hd) * 23; } };
    const settle = () => { if (!fly) e.pos.y = Math.max(ground, e.pos.y - 25 * dt); };
    // Phasenwechsel
    const want = e.hp < e.maxHp * 0.34 ? 2 : e.hp < e.maxHp * 0.67 ? 1 : 0;
    if (want > e.phase && e.anim !== 'phase') {
      e.phase = want; this.setAnim(e, 'phase'); e.st = 0; emit({ e: 'bossPhase', id: e.id, ph: e.phase });
      return;
    }
    switch (e.anim) {
      case 'intro': turnTo(); if (fly) e.pos.y += ((ground + 7) - e.pos.y) * dt; if (e.st > 2.4) { this.setAnim(e, 'idle'); e.st = 0; S.idleT = 1.2; } break;
      case 'phase':
        turnTo();
        if (e.st > 0.8 && !S.phaseSummoned) { S.phaseSummoned = true; this.summon(e, world, emit, 2 + e.phase); emit({ e: 'wave', p: v3(e.pos) }); }
        if (e.st > 2.2) { S.phaseSummoned = false; this.setAnim(e, 'idle'); e.st = 0; S.idleT = 0.8; }
        break;
      case 'idle': case 'walk': {
        turnTo();
        const keep = AI.keep;
        if (fly) {
          const a = this.time * 0.6; const tx = T.x + Math.cos(a) * keep, tz = T.z + Math.sin(a) * keep;
          e.pos.x += (tx - e.pos.x) * dt * 0.8; e.pos.z += (tz - e.pos.z) * dt * 0.8;
          e.pos.y += ((Math.max(T.y, ground) + 7 + Math.sin(this.time * 2) * 1.2) - e.pos.y) * dt * 1.5;
        } else if (dist > keep) {
          const k = e.def.speed * speedK * (e.slowT > 0 ? 0.5 : 1) * dt;
          e.pos.x += Math.sin(e.tyaw) * k; e.pos.z += Math.cos(e.tyaw) * k; this.setAnim(e, 'walk');
        } else if (dist < keep * 0.5 && !fly) { // zu nah: zurückweichen
          const k = e.def.speed * 0.6 * dt; e.pos.x -= Math.sin(e.tyaw) * k; e.pos.z -= Math.cos(e.tyaw) * k;
        }
        e.slowT -= dt; settle(); arenaClamp();
        if ((S.idleT -= dt) <= 0) this.chooseAttack(e, AI, dist, T, world, emit);
        break;
      }
      case 'windup': this.windup(e, dt, T, world, emit, ground); break;
      case 'attack': this.attack(e, dt, T, world, emit, ground); arenaClamp(); break;
      case 'recover': settle(); if (e.st > (S.recover || 0.8)) { this.setAnim(e, 'idle'); e.st = 0; S.idleT = 1.4 / speedK; } break;
      case 'stunned': settle(); if (e.st > 2.3) { this.setAnim(e, 'idle'); e.st = 0; S.idleT = 0.6; } break;
      case 'burrow': this.attack(e, dt, T, world, emit, ground); break;
    }
  }

  chooseAttack(e, AI, dist, T, world, emit) {
    const opts = [];
    for (const [name, [min, max, w, ph]] of Object.entries(AI.atk)) {
      if (ph > e.phase || dist < min || dist > max || name === e.lastAtk) continue;
      if (name === 'summon' && e.summoned > 8) continue;
      opts.push([name, w]);
    }
    if (!opts.length) { e.data.idleT = 0.5; return; }
    let r = Math.random() * opts.reduce((s, o) => s + o[1], 0), pick = opts[0][0];
    for (const [n, w] of opts) { r -= w; if (r <= 0) { pick = n; break; } }
    e.atk = pick; e.lastAtk = pick; this.setAnim(e, 'windup'); e.st = 0;
    const S = e.data, k = Math.pow(0.85, e.phase);
    const wfx = RAIN_FX[e.world];
    S.wind = { sweep: 0.8, stomp: 0.8, rain: 0.6, leap: 0.6, summon: 0.9, line: 0.75, burrow: 0.7, breath: 0.75, dive: 0.8, volley: 0.5 }[pick] * k;
    // Warnzeichen sofort zeigen: Spieler sehen, wohin der Angriff geht
    const P = e.pos, yaw = yawTo(P, T);
    if (pick === 'sweep') emit({ e: 'hz', k: 'arc', p: v3(P), yaw: r1(yaw), r: 8, arc: 2.5, d: S.wind, h: 1.7, fx: 'slam', dmg: 1 });
    if (pick === 'stomp') emit({ e: 'hz', k: 'circle', p: v3(P), r: 6.5, d: S.wind, h: 2, fx: 'slam', dmg: 1 });
    if (pick === 'line') emit({ e: 'hz', k: 'line', p: v3(P), yaw: r1(yaw), len: 18, w: 2.6, d: S.wind, h: 3, fx: 'fire', dmg: 1 });
    if (pick === 'rain') {
      const n = 3 + e.phase * 2;
      for (let i = 0; i < n; i++) {
        const tp = i === 0 ? T.clone() : T.clone().add(new THREE.Vector3((Math.random() - 0.5) * 16, 0, (Math.random() - 0.5) * 16));
        tp.y = world.groundAt(tp.x, tp.z, T.y + 2);
        emit({ e: 'hz', k: 'circle', p: v3(tp), r: 2.4, d: S.wind + 0.9 + i * 0.12, h: 8, fx: wfx, dmg: 1 });
      }
    }
    if (pick === 'leap') { const tp = T.clone(); tp.y = world.groundAt(tp.x, tp.z, T.y + 2); S.from = P.clone(); S.to = tp; emit({ e: 'hz', k: 'circle', p: v3(tp), r: 5.5, d: S.wind + 1.0, h: 3, fx: 'slam', dmg: 2 }); }
    if (pick === 'breath') for (let i = 0; i < 3; i++) emit({ e: 'hz', k: 'arc', p: v3(P), yaw: r1(yaw + (i - 1) * 0.65), r: 14, arc: 0.85, d: S.wind + i * 0.3, h: 4, fx: e.world === 'ice' ? 'frost' : 'fire', dmg: 1 });
    if (pick === 'dive') { S.dir = yaw; S.from = P.clone(); emit({ e: 'hz', k: 'line', p: v3(new THREE.Vector3(P.x, world.groundAt(P.x, P.z, P.y), P.z)), yaw: r1(yaw), len: 30, w: 3.6, d: S.wind + 0.35, h: 4, fx: 'slam', dmg: 1 }); }
  }

  windup(e, dt, T, world, emit, ground) {
    const S = e.data;
    if (e.atk !== 'dive' && e.atk !== 'leap') e.tyaw = lerpAngle(e.tyaw, yawTo(e.pos, T), dt * 2);
    if (e.atk === 'dive') e.pos.y += ((ground + 12) - e.pos.y) * dt * 3;
    if (e.st < S.wind) return;
    this.setAnim(e, 'attack'); e.st = 0;
    const P = e.pos;
    switch (e.atk) {
      case 'stomp': emit({ e: 'wave', p: v3(P) }); S.recover = 0.9; break;
      case 'summon': this.summon(e, world, emit, 2 + e.phase); S.recover = 0.8; break;
      case 'volley': {
        const from = P.clone(); from.y += e.def.center + 1;
        const base = T.clone().add(new THREE.Vector3(0, 1, 0)).sub(from), n = 5 + e.phase * 2;
        for (let i = 0; i < n; i++) { const dir = base.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (i - (n - 1) / 2) * 0.15); emit({ e: 'shot', p: v3(from), d: v3(dir), big: 1 }); }
        S.recover = 0.7; break;
      }
      case 'burrow': this.setAnim(e, 'burrow'); e.st = 0; S.to = null; break;
      default: S.recover = 0.7;
    }
  }

  attack(e, dt, T, world, emit, ground) {
    const S = e.data;
    switch (e.atk) {
      case 'leap': {
        const t = Math.min(1, e.st / 1.0);
        e.pos.x = THREE.MathUtils.lerp(S.from.x, S.to.x, t); e.pos.z = THREE.MathUtils.lerp(S.from.z, S.to.z, t);
        e.pos.y = THREE.MathUtils.lerp(S.from.y, S.to.y, t) + Math.sin(t * Math.PI) * 11;
        if (t >= 1) { emit({ e: 'wave', p: v3(e.pos) }); this.setAnim(e, 'stunned'); e.st = 0; } // Landung: kurze Schwäche
        return;
      }
      case 'dive': {
        const t = Math.min(1, e.st / 0.75);
        const gx = S.from.x + Math.sin(S.dir) * 30 * t, gz = S.from.z + Math.cos(S.dir) * 30 * t;
        e.pos.x = gx; e.pos.z = gz; e.pos.y += ((world.groundAt(gx, gz, e.pos.y) + 1.2) - e.pos.y) * Math.min(1, dt * 10);
        if (t >= 1) { this.setAnim(e, 'stunned'); e.st = 0; e.pos.y = world.groundAt(gx, gz, e.pos.y + 2); }
        return;
      }
      case 'burrow': {
        if (!S.to) {
          // unter der Erde zum Ziel graben, Warnkreis erscheint am Ziel
          if (e.st > 0.4 && !S.marked) { S.marked = true; const tp = T.clone(); tp.y = world.groundAt(tp.x, tp.z, T.y + 2); S.to = tp; S.from = e.pos.clone(); emit({ e: 'hz', k: 'circle', p: v3(tp), r: 4.5, d: 1.4, h: 5, fx: 'icicle', dmg: 2 }); e.st = 0; }
          return;
        }
        const t = Math.min(1, e.st / 1.4);
        e.pos.x = THREE.MathUtils.lerp(S.from.x, S.to.x, t); e.pos.z = THREE.MathUtils.lerp(S.from.z, S.to.z, t);
        if (t >= 1) { S.marked = false; S.to = null; this.setAnim(e, 'recover'); e.st = 0; S.recover = 1.4; emit({ e: 'wave', p: v3(e.pos) }); }
        return;
      }
      default:
        if (e.st > 0.4) { this.setAnim(e, 'recover'); e.st = 0; }
    }
  }

  summon(e, world, emit, n) {
    const type = BOSS_AI[e.type].summon;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, x = e.pos.x + Math.cos(a) * 7, z = e.pos.z + Math.sin(a) * 7;
      emit({ e: 'spawn', id: e.id + ':m' + (e.summoned++), type, p: [r1(x), r1(world.groundAt(x, z, e.pos.y + 5) + (type === 'flatter' ? 5 : 0.5)), r1(z)] });
    }
  }

  // Schaden (nur Host). o: {dmg, el, ram, breaker, kx, kz, ky, from}
  damage(id, o) {
    const e = this.list.get(id);
    if (!e || !e.alive) return null;
    if (e.def.boss) {
      if (e.anim === 'sleep' || e.anim === 'intro' || e.anim === 'phase' || e.anim === 'burrow') return 'clink';
      e.aggro = o.from;
    }
    if (e.armor) {
      if (o.ram || o.breaker || o.el === 'earth') { e.armor = false; if (e.parts.shell) e.parts.shell.visible = false; e.stun = 0.8; e.kv.set(o.kx || 0, 0, o.kz || 0); return 'hit'; }
      e.kv.set((o.kx || 0) * 0.3, 0, (o.kz || 0) * 0.3);
      return 'clink';
    }
    let d = o.ram ? 3 : o.dmg;
    if (o.el && o.el === e.weak) d *= 2;
    if (e.def.boss && e.anim === 'stunned') d *= 1.6;
    if (o.el === 'ice') e.slowT = 2.5;
    e.hp -= d; e.flashT = 0.12;
    if (!e.def.boss) {
      const m = e.def.mass || 1;
      e.kv.set((o.kx || 0) / m, 0, (o.kz || 0) / m);
      if (o.ky) { e.vy = o.ky / Math.sqrt(m); e.juggle = 1.1; }
      e.stun = Math.max(e.stun, o.el ? 0.15 : 0.45);
      if (e.data.mode === 'windup') e.data.mode = null; // Angriff unterbrochen
    }
    if (e.hp <= 0) { e.alive = false; return 'kill'; }
    return 'hit';
  }

  kill(id) {
    const e = this.list.get(id); if (!e) return null;
    e.alive = false; this.list.delete(id);
    if (this.boss === e) this.boss = null;
    e.dieT = 0; e.dieV = new THREE.Vector3((Math.random() - 0.5) * 4, e.def.boss ? 0 : 9, (Math.random() - 0.5) * 4);
    e.parts.stars.visible = false;
    this.dying.push(e);
    return e;
  }

  snapshot() {
    const out = [];
    for (const e of this.list.values()) if (e.alive) out.push([e.id, r1(e.pos.x), r1(e.pos.y), r1(e.pos.z), r1(e.yaw), r1(e.hp), e.armor ? 1 : 0, e.active ? 1 : 0, e.weak ? ELEMENTS.indexOf(e.weak) : -1, ANIMS.indexOf(e.anim), r1(e.animT), ATK_NAMES.indexOf(e.atk), e.phase]);
    return out;
  }
  applySnapshot(arr) {
    const seen = new Set();
    for (const row of arr) {
      const [id, x, y, z, yaw, hp, armor, active, weak, anim, animT, atk, phase] = row;
      const e = this.list.get(id); if (!e) continue;
      seen.add(id);
      e.target.set(x, y, z); e.tyaw = yaw; if (hp < e.hp) e.flashT = 0.12; e.hp = hp;
      if (e.armor && !armor && e.parts.shell) e.parts.shell.visible = false;
      e.armor = !!armor; e.active = !!active; e.weak = weak >= 0 ? ELEMENTS[weak] : null;
      const a = ANIMS[anim] || 'idle'; if (a !== e.anim) { e.anim = a; e.animT = animT; }
      e.atk = ATK_NAMES[atk] || ''; e.phase = phase || 0;
    }
    for (const [id, e] of this.list) if (!seen.has(id)) { this.scene.remove(e.mesh); this.list.delete(id); if (this.boss === e) this.boss = null; }
  }

  // ===================== Animation (alle) =====================
  visualUpdate(dt, isHost) {
    if (!isHost) this.time += dt;
    const t = this.time;
    for (const e of this.list.values()) {
      if (!isHost) { e.pos.lerp(e.target, Math.min(1, dt * 10)); e.yaw = lerpAngle(e.yaw, e.tyaw, Math.min(1, dt * 8)); e.animT += dt; }
      e.mesh.position.copy(e.pos); e.mesh.rotation.y = e.yaw;
      e.flashT -= dt;
      const P = e.parts, rig = P.rig, a = e.anim, at = e.animT;
      // Grundhaltung
      rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0);
      let sx = 1, sy = 1;
      if (a === 'walk') { rig.position.y = Math.abs(Math.sin(t * 10 + e.home.x)) * 0.12; rig.rotation.z = Math.sin(t * 10) * 0.06; }
      else if (a === 'idle' || a === 'sleep') { sy = 1 + Math.sin(t * 2 + e.home.z) * 0.03; }
      else if (a === 'windup') { rig.rotation.x = -0.3 * Math.min(1, at * 3); rig.position.x = Math.sin(t * 60) * 0.06; sx = 1.08; sy = 0.94; }
      else if (a === 'attack') { rig.rotation.x = 0.35 * Math.max(0, 1 - at * 3); }
      else if (a === 'recover') { rig.rotation.x = 0.15; }
      else if (a === 'hurt') { sx = 1.2; sy = 0.8; rig.rotation.x = -0.3; }
      else if (a === 'air') { rig.rotation.x = t * 12; }
      else if (a === 'charge') { if (P.body) P.body.rotation.x += dt * 18; rig.rotation.x = 0.15; }
      else if (a === 'hop') { const k = Math.min(1, at * 2); sy = 1 + Math.sin(k * Math.PI) * 0.25; sx = 1 - Math.sin(k * Math.PI) * 0.12; }
      else if (a === 'intro' || a === 'phase') { rig.rotation.x = -0.35 * Math.min(1, at * 2); rig.position.x = Math.sin(t * 40) * 0.12; sx = sy = 1 + Math.sin(Math.min(1, at) * Math.PI) * 0.12; }
      else if (a === 'stunned') { rig.rotation.z = Math.sin(t * 5) * 0.18; rig.rotation.x = 0.25; }
      else if (a === 'burrow') { rig.position.y = -9 * Math.min(1, at * 1.5); }
      if (e.flashT > 0) { sx *= 1.15; sy *= 0.88; }
      rig.scale.set(sx, sy, sx);
      // Augen glühen beim Ausholen
      if (P.eyes) for (const m of P.eyes) m.emissiveIntensity = a === 'windup' ? 2.5 + Math.sin(t * 30) : 0.6;
      // Typ-Teile
      if (P.legs) P.legs.forEach((l, i) => { l.rotation.x = a === 'walk' ? Math.sin(t * 20 + i) * 0.6 : 0; });
      if (P.wings) { const sp = e.def.boss ? (a === 'windup' ? 14 : 5) : 14; const w = Math.sin(t * sp + e.home.x) * 0.6; P.wings[0].rotation.z = w; P.wings[1].rotation.z = -w; }
      if (P.arm) P.arm.rotation.x = a === 'windup' ? -2.4 * Math.min(1, at * 2.5) : a === 'attack' ? -2.4 + Math.min(1, at * 6) * 3.4 : Math.sin(t * 4) * 0.1;
      if (P.arms) {
        const sw = e.atk === 'sweep' ? (a === 'windup' ? -1.2 : a === 'attack' ? 1.4 : 0) : e.atk === 'stomp' ? (a === 'windup' ? -2.2 : 0) : 0;
        P.arms.forEach((g2, i) => { g2.rotation.x = THREE.MathUtils.lerp(g2.rotation.x, sw + Math.sin(t * 1.5 + i) * 0.1, Math.min(1, dt * 8)); });
      }
      if (P.core) P.core.material.emissiveIntensity = a === 'stunned' ? 3 + Math.sin(t * 12) : 1.2;
      if (P.mouth) P.mouth.scale.y = a === 'windup' && (e.atk === 'line' || e.atk === 'rain') ? 3 : 1;
      if (P.segs) P.segs.forEach((sg, i) => { sg.rotation.x = Math.sin(t * 2 + i) * 0.12 - (a === 'windup' ? 0.15 : 0.05); sg.rotation.z = Math.sin(t * 1.5 + i * 0.8) * (a === 'windup' ? 0.25 : 0.1); });
      if (P.dragon) P.dragon.update(dt, { mode: a === 'stunned' || a === 'sleep' ? 'ground' : a === 'attack' && e.atk === 'dive' ? 'glide' : 'fly', move: 1, breathing: a === 'windup' && e.atk === 'breath' });
      // Sterne über dem Kopf
      P.stars.visible = a === 'stunned' || (a === 'hurt' && !e.def.boss && e.stun > 0.3) || a === 'recover' && e.type === 'stachler';
      if (P.stars.visible) { P.stars.position.y = e.def.center * 2 + (e.def.boss ? 3 : 1.4); P.stars.rotation.y += dt * 4; P.stars.scale.setScalar(e.def.boss ? 3 : 1); }
      if (e.def.boss && a === 'sleep') e.mesh.position.y += Math.sin(t * 1.5) * 0.15;
    }
    // Sterbe-Animation: hochfliegen, drehen, schrumpfen, Puff
    for (let i = this.dying.length - 1; i >= 0; i--) {
      const d = this.dying[i]; d.dieT += dt;
      const dur = d.def.boss ? 1.8 : 0.55;
      if (d.def.boss) { d.mesh.position.x = d.pos.x + Math.sin(d.dieT * 50) * 0.3; d.parts.rig.rotation.z = Math.sin(d.dieT * 20) * 0.2; if (Math.random() < dt * 20) this.fx.burst(d.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, d.def.center + Math.random() * 3, (Math.random() - 0.5) * 4)), '#ffd27a', 4, 5, 0.3, 0.5); }
      else { d.dieV.y -= 25 * dt; d.mesh.position.addScaledVector(d.dieV, dt); d.mesh.rotation.x += dt * 14; d.mesh.scale.setScalar(Math.max(0.01, 1 - d.dieT / dur)); }
      if (d.dieT >= dur) {
        const p = d.mesh.position.clone(); p.y += d.def.center + 0.3;
        this.fx.burst(p, d.def.boss ? '#ffd27a' : '#ffffff', d.def.boss ? 80 : 14, d.def.boss ? 16 : 6, d.def.boss ? 0.5 : 0.2, 1);
        this.scene.remove(d.mesh); this.dying.splice(i, 1);
      }
    }
  }
}
