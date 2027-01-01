// Gegner und Bosse: Aussehen, Animation, Physik (Rückstoß, Hochschleudern) und KI.
// Der Host simuliert; Gäste bekommen Schnappschüsse und animieren selbst.
import * as THREE from 'three';
import { buildDragon } from './dragon.js';
import { ELEMENTS } from './worlds.js';
import { sfx } from './audio.js';

export const TYPES = {
  puppe:      { hp: 3, speed: 0, radius: 0.8, aggro: 0, center: 1.0, mass: 1.4, dummy: true },
  // poise: so viel hält der Gegner aus, bevor ihn Treffer aus dem Tritt bringen
  krabbler:   { hp: 3, speed: 8, radius: 0.6, aggro: 20, center: 0.4, mass: 0.6, poise: 1 },
  hopser:     { hp: 5, speed: 6.5, radius: 0.8, aggro: 20, center: 0.7, mass: 0.8, poise: 1.5 },
  stachler:   { hp: 7, speed: 5, radius: 0.9, aggro: 21, center: 0.8, mass: 1, poise: 2.5 },
  grunz:      { hp: 14, speed: 4.4, radius: 1.0, aggro: 20, center: 1.1, mass: 1.6, poise: 5, heavy: true },
  panzer:     { hp: 9, speed: 3.8, radius: 1.1, aggro: 18, center: 0.8, armor: true, mass: 2, poise: 5, heavy: true },
  werfer:     { hp: 6, speed: 4.4, radius: 0.8, aggro: 27, center: 0.9, mass: 0.9, poise: 1.5 },
  flatter:    { hp: 5, speed: 6.5, radius: 0.8, aggro: 27, center: 0, fly: true, mass: 0.7, poise: 1 },
  barkwarden: { boss: true, hp: 120, speed: 4.8, radius: 2.6, center: 3, aggro: 30, mass: 99 },
  magmatoad:  { boss: true, hp: 150, speed: 5.8, radius: 2.8, center: 1.8, aggro: 30, mass: 99 },
  frostwyrm:  { boss: true, hp: 175, speed: 5.3, radius: 2.4, center: 3, aggro: 30, mass: 99 },
  stormgryph: { boss: true, hp: 180, speed: 8, radius: 2.6, center: 0, aggro: 36, fly: true, mass: 99 },
  vorrak:     { boss: true, hp: 320, speed: 7, radius: 3.4, center: 3, aggro: 28, fly: true, mass: 99 },
};
export const WORLD_WEAK = { hub: null, forest: 'fire', lava: 'earth', ice: 'fire', cloud: 'lightning' };
const TINT = { hub: '#8a5ad0', forest: '#6a8a2a', lava: '#4a2a2a', ice: '#5a8ad0', cloud: '#d0a040' };
const RAIN_FX = { hub: 'meteor', forest: 'root', lava: 'meteor', ice: 'icicle', cloud: 'bolt' };

// Rudel: Nahkämpfer umzingeln den Drachen (Abstand RING) und greifen abgestimmt an
const RING = { krabbler: 4.6, panzer: 4.8, hopser: 5.5, stachler: 7.5, grunz: 4.6 };
// Je Welt werden Gegner zäher und wacher: Lebenskraft +15 % je Stufe, WITZ = Chance, richtig zu reagieren und vorauszuzielen
const TIER = { hub: 0, forest: 0, lava: 1, ice: 2, cloud: 3 }, WITZ = [0.5, 0.62, 0.74, 0.85];
// Wie gern ein Gegner auf Hornsturm, Atem und Krallen reagiert
const REACT = {
  krabbler: { ram: 0.95, breath: 0.7, claw: 0.4 }, hopser: { ram: 1, breath: 0.75, claw: 0.5 }, stachler: { ram: 0.8, breath: 0.55, claw: 0.35 },
  grunz: { ram: 1, breath: 0.8, claw: 0.9 }, panzer: { ram: 0.3, breath: 0, claw: 0 }, werfer: { ram: 1, breath: 0.85, claw: 0.7 }, flatter: { ram: 1, breath: 0.85, claw: 0.6 },
};
// Nicht unterbrechbare Bewegungen (Gegner schieben sich dabei nicht auseinander)
const BUSY = new Set(['windup', 'lunge', 'leap', 'attack', 'charge', 'dodge', 'recover', 'throw']);

// Angriffe der Bosse: Reichweite, Gewicht, ab welcher Phase
const BOSS_AI = {
  barkwarden: { keep: 5, summon: 'hopser', atk: { sweep: [0, 9, 3, 0], stomp: [0, 10, 2, 0], rain: [5, 45, 3, 0], leap: [9, 40, 2, 1], summon: [0, 99, 1, 1] } },
  magmatoad:  { keep: 8, summon: 'stachler', atk: { leap: [5, 40, 4, 0], line: [3, 18, 3, 0], rain: [8, 45, 2, 0], stomp: [0, 9, 2, 1], summon: [0, 99, 1, 1] } },
  frostwyrm:  { keep: 9, summon: 'krabbler', atk: { burrow: [8, 45, 3, 0], breath: [0, 15, 3, 0], rain: [0, 45, 2, 0], sweep: [0, 9, 2, 1], summon: [0, 99, 1, 2] } },
  stormgryph: { keep: 10, summon: 'flatter', atk: { dive: [6, 45, 4, 0], rain: [0, 50, 3, 0], volley: [8, 50, 2, 0], summon: [0, 99, 1, 1] } },
  vorrak:     { keep: 10, summon: 'grunz', atk: { dive: [6, 45, 3, 0], breath: [0, 16, 3, 0], rain: [0, 50, 3, 0], volley: [8, 50, 2, 1], leap: [8, 40, 2, 2], summon: [0, 99, 1, 1] } },
};
const ATK_NAMES = ['', 'sweep', 'stomp', 'rain', 'leap', 'summon', 'line', 'burrow', 'breath', 'dive', 'volley'];
export const ANIMS = ['idle', 'walk', 'windup', 'attack', 'recover', 'hurt', 'air', 'charge', 'hop', 'sleep', 'intro', 'stunned', 'phase', 'burrow', 'dodge', 'guard'];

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
    const shield = new THREE.Group(); shield.position.set(-0.95, 1.15, 0.25); rig.add(shield); parts.shield = shield;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 10), std('#7a5230')); disc.rotation.x = Math.PI / 2; shield.add(disc);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), std('#9a9aa8', { metalness: 0.6, roughness: 0.35 })); boss.position.z = 0.08; shield.add(boss);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 6, 16), std('#9a9aa8', { metalness: 0.6, roughness: 0.35 })); shield.add(rim);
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
// Um Bäume, Felsen und Säulen herum statt hindurch. Gibt true zurück, wenn etwas im Weg stand
function pushOut(world, e) {
  let hit = false;
  for (const c of world.colliders) {
    const dx = e.pos.x - c.x, dz = e.pos.z - c.z, r = c.r + e.def.radius * 0.7;
    if (dx > r || dx < -r || dz > r || dz < -r || e.pos.y > c.top - 0.3) continue;
    const d = Math.hypot(dx, dz); if (d >= r) continue;
    const k = d > 0.01 ? r / d : 1; e.pos.x = c.x + (d > 0.01 ? dx * k : r); e.pos.z = c.z + dz * k; hit = true;
  }
  return hit;
}
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
// Lebensbalken und Ausrufezeichen über dem Kopf
const barBg = new THREE.SpriteMaterial({ color: '#1a0f14', transparent: true, opacity: 0.75, depthTest: false }), barFg = new THREE.SpriteMaterial({ color: '#ff5a3a', depthTest: false }), barArm = new THREE.SpriteMaterial({ color: '#9fb4c8', depthTest: false });
let bangMat = null;
function addBar(e) {
  const g = new THREE.Group(), bg = new THREE.Sprite(barBg), fg = new THREE.Sprite(barFg);
  bg.scale.set(1.5, 0.2, 1); fg.scale.set(1.4, 0.12, 1); fg.center.set(0, 0.5); bg.renderOrder = 8; fg.renderOrder = 9;
  g.add(bg, fg); e.mesh.add(g); e.bar = { g, fg };
}
function addBang(e) {
  if (!bangMat) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = 'bold 58px Trebuchet MS, sans-serif'; x.textAlign = 'center'; x.lineWidth = 10; x.strokeStyle = '#3a0a00'; x.strokeText('!', 32, 53); x.fillStyle = '#ffd23f'; x.fillText('!', 32, 53); bangMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }); }
  e.bang = new THREE.Sprite(bangMat); e.bang.renderOrder = 9; e.mesh.add(e.bang);
}
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

export class Enemies {
  constructor(scene, fx) { this.scene = scene; this.fx = fx; this.list = new Map(); this.time = 0; this.boss = null; this.dying = []; this.track = new Map(); this.squads = new Map(); }

  clear() { for (const e of this.list.values()) this.scene.remove(e.mesh); for (const d of this.dying) this.scene.remove(d.mesh); this.list.clear(); this.dying = []; this.boss = null; this.track.clear(); this.squads.clear(); }

  spawn(id, type, pos, worldId, hpScale = 1) {
    const def = TYPES[type]; if (!def) return null;
    const { g, parts } = buildMesh(type, worldId);
    g.position.copy(pos); this.scene.add(g);
    const hp = Math.round(def.hp * (def.boss ? hpScale : def.dummy ? 1 : 1 + 0.15 * (TIER[worldId] || 0)));
    const e = { id, type, def, mesh: g, parts, pos: pos.clone(), home: pos.clone(), target: pos.clone(), yaw: Math.random() * 6, tyaw: 0,
      hp, maxHp: hp, armor: !!def.armor, alive: true, active: !def.boss, cd: 1 + Math.random() * 2, slowT: 0, flashT: 0,
      kv: new THREE.Vector3(), vy: 0, stun: 0, juggle: 0, anim: def.boss ? 'sleep' : 'idle', animT: 0, st: 0, atk: '', phase: 0,
      weak: WORLD_WEAK[worldId], world: worldId, summoned: 0, aggro: null, lastAtk: '', data: {}, poise: def.poise || 0, poiseT: 0, chain: 0, chainT: 0, steady: 0, va: '' };
    if (def.boss) this.boss = e;
    this.list.set(id, e);
    return e;
  }

  setAnim(e, a) { if (e.anim !== a) { e.anim = a; e.animT = 0; } }

  // ===================== Host-KI =====================
  // Was tun die Spieler gerade? Geschwindigkeit, Blick, Zeit in der Luft (für Vorhalten und Umzingeln)
  watch(dt, players, world) {
    for (const p of players) {
      let w = this.track.get(p.slot);
      if (!w) { w = { x: p.pos.x, z: p.pos.z, vx: 0, vz: 0, air: 0 }; this.track.set(p.slot, w); }
      const dx = p.pos.x - w.x, dz = p.pos.z - w.z, k = Math.min(1, dt * 7);
      if (dt > 0 && Math.hypot(dx, dz) < 8) { w.vx += (dx / dt - w.vx) * k; w.vz += (dz / dt - w.vz) * k; } else w.vx = w.vz = 0;
      w.x = p.pos.x; w.z = p.pos.z; w.y = p.pos.y; w.p = p;
      w.air = p.pos.y - world.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.5) > 2.8 ? w.air + dt : 0;
    }
  }
  // Wo ist der Spieler in t Sekunden? (nur so gut, wie der Gegner schlau ist)
  lead(slot, t, k = 1) {
    const w = this.track.get(slot), sp = Math.hypot(w.vx, w.vz), m = sp > 14 ? 14 / sp : 1;
    return new THREE.Vector3(w.x + w.vx * m * t * k, w.y, w.z + w.vz * m * t * k);
  }

  // Rudel-Plan, zweimal je Sekunde: Plätze rund um den Spieler verteilen. Der schwerste hält
  // seinen Platz und beschäftigt ihn, die flinken laufen außen herum auf die anderen Seiten und in den Rücken.
  plan(players) {
    for (const p of players) {
      const l = [];
      for (const e of this.list.values()) if (e.alive && RING[e.type] && e.data.alert > 0 && e.data.slot === p.slot && e.data.mode !== 'flee') l.push(e);
      let sq = this.squads.get(p.slot); if (!sq) this.squads.set(p.slot, sq = { lastWind: -9 });
      sq.n = l.length;
      let pack = l.length; for (const e of this.list.values()) if (e.alive && !RING[e.type] && e.data.alert > 0 && e.data.slot === p.slot) pack++;
      sq.pack = pack; sq.tank = l.find((e) => e.def.heavy) || null;
      if (!l.length) continue;
      l.sort((a, b) => (b.def.heavy ? 1 : 0) - (a.def.heavy ? 1 : 0) || a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos));
      // Gleichmäßig verteilt, ausgerichtet am schwersten (sonst nächsten) Gegner, damit der Kreis ruhig steht
      const base = yawTo(p.pos, l[0].pos), frei = l.map((_, i) => base + i * Math.PI * 2 / l.length);
      for (const e of l) {
        const mine = yawTo(p.pos, e.pos); let bi = 0, bd = 9;
        if (e !== l[0]) frei.forEach((a, i) => { const d = Math.abs(angDiff(a, mine)); if (d < bd) { bd = d; bi = i; } });
        e.data.place = frei.splice(bi, 1)[0];
      }
    }
  }
  // Einer hat den Drachen gesehen: das Lager weiß Bescheid
  alarm(e, near, emit) {
    emit({ e: 'ruf', id: e.id });
    for (const o of this.list.values()) if (o.alive && !o.def.boss && !o.def.dummy && o.pos.distanceTo(e.pos) < 22 && !(o.data.alert > 0)) { o.data.alert = 7; o.data.slot = near.slot; o.data.rest = 0.3 + Math.random() * 0.7; }
  }

  hostUpdate(dt, players, world, emit) {
    this.time += dt;
    this.watch(dt, players, world);
    if ((this.planT = (this.planT || 0) - dt) <= 0) { this.planT = 0.5; this.plan(players); }
    const tier = TIER[world.id] || 0, witz = WITZ[tier];
    const turns = {}; // Angreifer je Spieler
    for (const e of this.list.values()) if (e.alive && e.data.turn > 0) turns[e.data.slot] = (turns[e.data.slot] || 0) + 1;
    for (const e of this.list.values()) {
      if (!e.alive) continue;
      e.animT += dt; e.slowT -= dt; e.cd -= dt; e.stun -= dt; e.juggle -= dt; e.steady -= dt;
      let near = null, nd = Infinity;
      for (const p of players) { const d = p.pos.distanceTo(e.pos); if (d < nd) { nd = d; near = p; } }
      if (e.def.dummy) { e.pos.addScaledVector(e.kv, dt); e.kv.multiplyScalar(Math.max(0, 1 - dt * 6)); const g = world.groundAt(e.pos.x, e.pos.z, e.pos.y + 1.5); e.vy -= (e.juggle > 0 ? 9 : 28) * dt; e.pos.y += e.vy * dt; if (e.pos.y <= g) { e.pos.y = g; e.vy = 0; } this.setAnim(e, e.stun > 0 || e.pos.y > g + 0.3 ? 'hurt' : 'idle'); if (e.pos.y < world.killY) { e.alive = false; emit({ e: 'kill', id: e.id }); } continue; }
      if (e.def.boss) { this.bossAI(e, dt, players, near, nd, world, emit); e.yaw = lerpAngle(e.yaw, e.tyaw, Math.min(1, dt * 5)); continue; }
      const M = e.data;
      if (e.cancel) { e.cancel = false; emit({ e: 'hzx', id: e.id }); } // aus dem Tritt: angekündigter Schlag fällt aus
      if (!(e.stun > 0) && (e.chainT -= dt) <= 0) e.chain = 0;
      if ((e.poiseT += dt) > 2.5) e.poise = e.def.poise;
      const ground = world.groundAt(e.pos.x, e.pos.z, e.pos.y + 1.5);

      // ---- Sprung: eigene Flugbahn ----
      if (M.mode === 'leap' && !(e.stun > 0)) {
        const t = Math.min(1, (M.t += dt) / M.dur);
        e.pos.lerpVectors(M.from, M.to, t); e.pos.y += Math.sin(t * Math.PI) * M.high; e.vy = 0; e.kv.set(0, 0, 0);
        if (t >= 1) { M.mode = 'recover'; M.t = 0; M.len = 0.65; this.setAnim(e, 'recover'); }
        e.yaw = lerpAngle(e.yaw, e.tyaw, Math.min(1, dt * 8)); continue;
      }
      // ---- Physik: Rückstoß, Schwerkraft, Hochgeschleudert ----
      e.pos.addScaledVector(e.kv, dt); e.kv.multiplyScalar(Math.max(0, 1 - dt * 5));
      const flying = e.def.fly && e.stun <= 0;
      if (!flying) {
        e.vy -= (e.juggle > 0 ? 9 : 28) * dt; e.pos.y += e.vy * dt;
        if (e.pos.y <= ground) { e.pos.y = ground; e.vy = 0; }
      }
      const air = e.pos.y > ground + 0.3 && !e.def.fly;
      // In Lava oder Abgrund gestoßen
      if ((world.lavaY !== null && e.pos.y < world.lavaY + 0.3 && ground < world.lavaY + 0.3) || e.pos.y < world.killY) { e.hp = 0; e.alive = false; emit({ e: 'kill', id: e.id }); continue; }

      M.rest -= dt; M.react = (M.react || 0) - dt; M.thr = (M.thr ?? 1) - dt;
      const endTurn = (rest = (0.6 + Math.random()) * (1.3 - witz * 0.5)) => { M.turn = 0; M.mode = null; M.rest = rest; M.wait = 0; };
      if (M.turn > 0 && !BUSY.has(M.mode) && (M.turn -= dt) <= 0) endTurn(0.3);
      if (e.stun > 0) { if (M.turn > 0 || M.mode) endTurn(0.25); this.setAnim(e, air ? 'air' : 'hurt'); continue; }
      if (air && M.mode !== 'hop' && e.juggle > 0) { this.setAnim(e, 'air'); continue; }
      if (!near) continue;

      // ---- Helfer ----
      const sp = e.def.speed * (e.slowT > 0 ? 0.5 : 1) * (1 + tier * 0.05);
      const P = near, W = this.track.get(P.slot), sq = this.squads.get(P.slot) || { n: 1, pack: 1, lastWind: -9 };
      const hd = Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z), dy = P.pos.y - e.pos.y;
      const step = (dx, dz) => { // ein Schritt, nie über Kanten oder in Lava; gibt false zurück, wenn es nicht weitergeht
        const x = e.pos.x + dx, z = e.pos.z + dz;
        if (!e.def.fly && (!safeStep(world, e, x, z) || world.groundAt(x, z, e.pos.y + 1.5) > e.pos.y + 1.2 && !air)) return false;
        e.pos.x = x; e.pos.z = z; return !pushOut(world, e);
      };
      const moveTo = (tx, tz, speed, keep = 0) => {
        const dx = tx - e.pos.x, dz = tz - e.pos.z, d = Math.hypot(dx, dz);
        if (d > keep + 0.3) { const k = Math.min(d, speed * dt) / d; if (!step(dx * k, dz * k)) M.side = -(M.side || 1); }
        if (d > 0.1) e.tyaw = Math.atan2(dx, dz);
        return d;
      };
      const go = (mode, anim, len) => { M.mode = mode; M.t = 0; M.len = len; this.setAnim(e, anim); };
      // Ausholen: höchstens einer je 0,3 s fängt an, damit jeder Angriff zu sehen ist
      const wind = (len, atk) => { sq.lastWind = this.time; M.turn = 5; M.atk = atk; go('windup', 'windup', len); };
      const mayWind = this.time - sq.lastWind > 0.32;
      const face = () => { e.tyaw = yawTo(e.pos, P.pos); };
      const leapTo = (to, dur, high) => { to.y = world.groundAt(to.x, to.z, Math.max(e.pos.y, to.y) + 1.5); if (to.y < e.pos.y - 6 || (world.lavaY !== null && to.y < world.lavaY + 0.3)) to.copy(e.pos); M.from = e.pos.clone(); M.to = to; M.dur = dur; M.high = high; go('leap', 'hop', dur); };
      const dodge = (yaw, len = 0.28) => { M.dir = yaw; go('dodge', 'dodge', len); M.turn = 0; };

      // ---- Bemerken, Alarm, Rückzug ins Lager ----
      const far = Math.hypot(e.pos.x - e.home.x, e.pos.z - e.home.z);
      if (nd < e.def.aggro && Math.abs(dy) < 14 && far < 55) { if (!(M.alert > 0)) { M.alert = 7; M.slot = P.slot; M.rest = 0.5; this.alarm(e, P, emit); } M.alert = 7; M.slot = P.slot; } else M.alert = (M.alert || 0) - dt;
      if (far > 60) M.alert = 0;
      if (!(M.alert > 0)) {
        M.mode = null; M.turn = 0; M.fled = false;
        if (e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.12 * dt); // erholt sich
        const a = this.time * 0.3 + e.home.x, r = e.def.fly ? 6 : 4;
        moveTo(e.home.x + Math.cos(a) * r, e.home.z + Math.sin(a) * r, far > 8 ? sp : sp * 0.3); if (e.def.fly) e.pos.y += (e.home.y - e.pos.y) * dt;
        this.setAnim(e, 'walk'); e.yaw = lerpAngle(e.yaw, e.tyaw, Math.min(1, dt * 8)); continue;
      }

      // ---- Mitdenken: auf das reagieren, was der Spieler tut ----
      const seen = Math.abs(angDiff(yawTo(P.pos, e.pos), P.yaw || 0)); // 0 = Spieler schaut genau her
      if (M.react <= 0 && (!M.mode || M.mode === 'hop' || M.mode === 'guard')) {
        const threat = P.ram && nd < 9.5 && seen < 0.55 ? 'ram' : P.breath && nd < 13 && seen < 0.4 ? 'breath' : P.atk && hd < 4.4 && Math.abs(dy) < 3 && seen < 1.3 ? 'claw' : '';
        if (threat) {
          M.react = 0.7 + Math.random() * 0.8;
          if (Math.random() < witz * REACT[e.type][threat]) {
            const away = yawTo(P.pos, e.pos);
            if (e.type === 'grunz') { go('guard', 'guard', threat === 'breath' ? 1.5 : 1); M.react = 1.6; }
            else if (threat === 'claw') dodge(away + (Math.random() - 0.5) * 0.9, 0.24);
            else { // quer zur Laufrichtung, auf die Seite, auf der er schon steht
              const s = Math.sign(angDiff(away, P.yaw || 0)) || (Math.random() < 0.5 ? 1 : -1);
              dodge((P.yaw || 0) + s * 1.45, 0.34);
              if (threat === 'ram') { M.rest = 0; e.cd = Math.min(e.cd, 0.3); } // und gleich in den Rücken
            }
          }
        }
      }
      // Schwer verletzt: einmal zurückziehen und die anderen vorschicken
      if (!M.fled && e.hp < e.maxHp * 0.35 && sq.pack > 1 && !BUSY.has(M.mode) && !e.def.heavy) { M.fled = true; if (Math.random() < witz) { M.turn = 0; go('flee', 'walk', 1.8 + Math.random()); } }

      // ---- Darf ich angreifen? Mehr Gegner und spätere Welten: mehr gleichzeitig ----
      const maxTurns = Math.min(tier ? 3 : 2, Math.ceil((sq.n || 1) / 2));
      const ring = (RING[e.type] || 9) + (W.air > 0.8 ? 2.5 : 0), behind = seen > 1.5;
      const myTurn = (reach) => {
        if (M.turn > 0) return true;
        M.wait = (M.wait || 0) + dt;
        if (M.rest > 0 || hd > reach || Math.abs(dy) > 3.5 || (turns[P.slot] || 0) >= maxTurns) return false;
        // Wer im Rücken steht, schlägt zuerst zu; vorn lenken die Schweren ab
        if (sq.n > 1 && !behind && !e.def.heavy && M.wait < 1.4) return false;
        M.turn = 4; M.slot = P.slot; turns[P.slot] = (turns[P.slot] || 0) + 1; return true;
      };
      // Platz im Kreis ansteuern, außen herum statt durch den Drachen
      const circle = () => {
        if (!M.side) M.side = Math.random() < 0.5 ? 1 : -1;
        const now = yawTo(P.pos, e.pos), goal = sq.n > 1 && M.place !== undefined ? M.place : now + M.side * 0.6;
        const d = angDiff(goal, now), a = now + Math.max(-0.7, Math.min(0.7, d));
        const fast = hd > ring + 2 || Math.abs(d) > 0.8;
        if (Math.abs(d) > 0.15 || Math.abs(hd - ring) > 0.7) moveTo(P.pos.x + Math.sin(a) * ring, P.pos.z + Math.cos(a) * ring, fast ? sp * (Math.abs(d) > 0.8 ? 1.3 : 1) : sp * 0.6);
        face(); this.setAnim(e, 'walk');
      };
      const hurl = () => { // Spieler fliegt davon: mit Steinen nach ihm werfen, mit Vorhalt
        M.thr = 2.4 + Math.random() * 2; const from = e.pos.clone(); from.y += e.def.center + 0.8;
        const to = this.lead(P.slot, nd / 12, witz); to.y += 0.9; emit({ e: 'shot', p: v3(from), d: [to.x - from.x, to.y - from.y, to.z - from.z].map((v) => Math.round(v * 100) / 100), c: 1 });
      };

      M.t = (M.t || 0) + dt;
      let busy = true;
      switch (M.mode) {
        case 'dodge': step(Math.sin(M.dir) * 14 * dt, Math.cos(M.dir) * 14 * dt); face(); if (M.t > M.len) { M.mode = null; this.setAnim(e, 'walk'); } break;
        case 'guard': face(); if (M.t > M.len) { M.mode = null; if (hd < 4) { M.turn = 4; e.cd = 0; } } break; // Deckung auf, sofort Gegenschlag
        case 'flee': { // hinter den Schweren oder weg vom Spieler
          const a = yawTo(P.pos, sq.tank && sq.tank.alive ? sq.tank.pos : e.pos); moveTo(P.pos.x + Math.sin(a) * 13, P.pos.z + Math.cos(a) * 13, sp * 1.25); this.setAnim(e, 'walk');
          if (M.t > M.len) { M.mode = null; M.rest = 0; } break;
        }
        case 'throw': face(); if (M.t > M.len) { hurl(); go('recover', 'attack', 0.35); } break;
        case 'recover': if (M.t > M.len) endTurn(M.next); break;
        default: busy = false;
      }
      if (!busy && W.air > 1 && dy > 3 && !e.def.fly && e.type !== 'werfer' && (!M.mode || M.mode === 'hop') && M.thr <= 0 && nd < 26 && mayWind) { sq.lastWind = this.time; face(); go('throw', 'windup', 0.5); busy = true; }

      if (!busy) switch (e.type) {
        case 'krabbler': // Satz nach vorn, in späteren Welten gern zweimal
          if (M.mode === 'windup') { face(); if (M.t > M.len) { const to = this.lead(P.slot, 0.25, witz); M.dir = yawTo(e.pos, to); go('lunge', 'charge', 0.38); } }
          else if (M.mode === 'lunge') { e.tyaw = M.dir; step(Math.sin(M.dir) * 17 * dt, Math.cos(M.dir) * 17 * dt); if (M.t > M.len) { if (tier > 1 && !M.zwei && Math.random() < 0.5) { M.zwei = true; wind(0.28); } else { M.zwei = false; go('recover', 'recover', 0.55); } } }
          else if (myTurn(ring + 3)) { if (hd < 5.2 && mayWind) wind(0.42); else if (hd > 4.5) { moveTo(P.pos.x, P.pos.z, sp, 4); this.setAnim(e, 'walk'); } else { face(); } }
          else circle();
          break;
        case 'hopser': // springt dorthin, wo der Spieler gleich sein wird
          if (M.mode === 'windup') { e.tyaw = yawTo(e.pos, M.goal); if (M.t > M.len) leapTo(M.goal, 0.6, 4.5); }
          else if (M.mode === 'hop') { step(Math.sin(M.dir) * sp * 1.3 * dt, Math.cos(M.dir) * sp * 1.3 * dt); face(); if (M.t > 0.1 && !air) { M.mode = null; e.cd = 0.25 + Math.random() * 0.3; this.setAnim(e, 'idle'); } }
          else if (myTurn(10) && hd < 10 && mayWind) {
            M.goal = this.lead(P.slot, 0.95, witz * 0.8); const g = world.groundAt(M.goal.x, M.goal.z, P.pos.y + 1.5); M.goal.y = g;
            wind(0.45); emit({ e: 'hz', k: 'circle', o: e.id, p: v3(M.goal), r: 2.3, d: 1.05, h: 1.6, fx: 'slam' });
          } else { face(); if (e.cd <= 0) {
            const now = yawTo(P.pos, e.pos), a = now + Math.max(-0.8, Math.min(0.8, angDiff(M.place ?? now + 0.6, now)));
            M.dir = Math.atan2(P.pos.x + Math.sin(a) * ring - e.pos.x, P.pos.z + Math.cos(a) * ring - e.pos.z); e.vy = 7; M.mode = 'hop'; M.t = 0; this.setAnim(e, 'hop');
          } }
          break;
        case 'stachler': // Anlauf mit Vorhalt, lenkt etwas nach. Gegen Baum oder Fels gelockt ist er benommen
          if (M.mode === 'windup') { M.dir = yawTo(e.pos, this.lead(P.slot, hd / 17, witz)); e.tyaw = M.dir; if (M.t > M.len) go('charge', 'charge', 0.95); }
          else if (M.mode === 'charge') {
            M.dir += Math.max(-1, Math.min(1, angDiff(yawTo(e.pos, P.pos), M.dir))) * witz * dt * (hd > 3 ? 1.1 : 0); e.tyaw = M.dir;
            if (!step(Math.sin(M.dir) * 17 * dt, Math.cos(M.dir) * 17 * dt)) { M.next = 0.4; go('recover', 'stunned', 1.7); e.steady = 0; }
            else if (M.t > M.len) { if (tier && !M.zwei && Math.random() < 0.5) { M.zwei = true; wind(0.38); } else { M.zwei = false; go('recover', 'recover', 0.75); } }
          } else if (myTurn(12) && hd < 12 && mayWind) wind(0.62);
          else circle();
          break;
        case 'grunz': // Keule: Schlag, oft ein schneller zweiter oder der große Hieb. Dazwischen Deckung
          if (M.mode === 'windup') { if (M.atk === 'leap') e.tyaw = yawTo(e.pos, M.goal); if (M.t > M.len) { if (M.atk === 'leap') leapTo(M.goal, 0.7, 5); else go('attack', 'attack', 0.32); } }
          else if (M.mode === 'attack') {
            if (M.t > M.len) {
              M.hits = (M.hits || 0) + 1;
              if (M.hits < 2 + (tier > 1 ? 1 : 0) && hd < 5 && Math.random() < 0.55 + tier * 0.1) {
                e.tyaw = yawTo(e.pos, this.lead(P.slot, 0.3, witz)); e.pos.x += Math.sin(e.tyaw) * 0.6; e.pos.z += Math.cos(e.tyaw) * 0.6;
                if (Math.random() < 0.6) { wind(0.45, 'arc'); emit({ e: 'hz', k: 'arc', o: e.id, p: v3(e.pos), yaw: r1(e.tyaw), r: 3.9, arc: 3, d: 0.45, h: 1.8, fx: 'slam' }); }
                else { const c = e.pos.clone().add(new THREE.Vector3(Math.sin(e.tyaw) * 2.2, 0, Math.cos(e.tyaw) * 2.2)); wind(0.8, 'slam'); emit({ e: 'hz', k: 'circle', o: e.id, p: v3(c), r: 3.1, d: 0.8, h: 1.6, fx: 'slam', dmg: tier > 1 ? 2 : 1 }); }
              } else { M.hits = 0; go('recover', 'recover', 0.8); }
            }
          } else if (tier && M.rest <= 0 && hd > 6.5 && hd < 13 && Math.abs(dy) < 3 && e.cd <= 0 && mayWind && myTurn(13)) { // Sprunghieb: niemand rennt einfach weg
            e.cd = 5; M.goal = this.lead(P.slot, 1, witz * 0.8); wind(0.5, 'leap'); emit({ e: 'hz', k: 'circle', o: e.id, p: v3(M.goal.setY(world.groundAt(M.goal.x, M.goal.z, P.pos.y + 1.5))), r: 3.2, d: 1.2, h: 2, fx: 'slam' });
          } else if (myTurn(ring + 3)) {
            const d = moveTo(P.pos.x, P.pos.z, sp * 1.15, 2); this.setAnim(e, 'walk');
            if (d < 3.1 && mayWind) { M.hits = 0; wind(0.6, 'arc'); emit({ e: 'hz', k: 'arc', o: e.id, p: v3(e.pos), yaw: r1(e.tyaw), r: 3.5, arc: 2.3, d: 0.6, h: 1.8, fx: 'slam' }); }
          } else circle();
          break;
        case 'panzer': // Walze: lenkt nach, ohne Panzer schneller und wütender
          if (M.mode === 'windup') { M.dir = yawTo(e.pos, this.lead(P.slot, 0.35, witz)); e.tyaw = M.dir; if (M.t > M.len) go('charge', 'charge', 1); }
          else if (M.mode === 'charge') { const v = e.armor ? 11.5 : 14; M.dir += Math.max(-1, Math.min(1, angDiff(yawTo(e.pos, P.pos), M.dir))) * dt * 1.5; e.tyaw = M.dir; if (!step(Math.sin(M.dir) * v * dt, Math.cos(M.dir) * v * dt) || M.t > M.len) go('recover', 'recover', e.armor ? 1 : 0.6); }
          else if (myTurn(9) && hd < 9 && mayWind) wind(0.58);
          else circle();
          break;
        case 'werfer': { // bleibt hinter den Schweren, hält vor und wirft dorthin, wohin man ausweicht
          face();
          if (M.mode === 'windup') {
            if (M.t > M.len) {
              const n = 1 + (tier > 0 ? 1 : 0) + (tier > 2 ? 1 : 0), from = v3(e.pos.clone().add(new THREE.Vector3(0, 2, 0)));
              [witz * 0.9, 0, -0.7].slice(0, n).forEach((k, i) => { const tp = this.lead(P.slot, 1.15, k); if (i === 2) { tp.x += (Math.random() - 0.5) * 6; tp.z += (Math.random() - 0.5) * 6; } tp.y = world.groundAt(tp.x, tp.z, tp.y + 1); emit({ e: 'hz', k: 'circle', p: v3(tp), r: 2.3, d: 1.15 + i * 0.22, fx: 'bomb', from }); });
              e.cd = 2.5 + Math.random() - tier * 0.15; M.turn = 0; go(null, 'attack', 0); M.mode = null;
            }
          } else if (hd < 6 && M.react <= 0.4) { // zu nah: wegspringen und eine Bombe dalassen
            M.react = 2; const c = e.pos.clone(); c.y = ground; emit({ e: 'hz', k: 'circle', p: v3(c), r: 2.4, d: 0.95, fx: 'bomb', from: v3(c) }); dodge(yawTo(P.pos, e.pos) + (Math.random() - 0.5), 0.45);
          } else {
            const cover = sq.tank && sq.tank.alive ? yawTo(P.pos, sq.tank.pos) : yawTo(P.pos, e.pos) + Math.sin(this.time * 0.7 + e.home.x) * 0.5, now = yawTo(P.pos, e.pos), a = now + Math.max(-0.6, Math.min(0.6, angDiff(cover, now)));
            if (!(e.anim === 'attack' && e.animT < 0.35)) { const d = Math.hypot(P.pos.x + Math.sin(a) * 13 - e.pos.x, P.pos.z + Math.cos(a) * 13 - e.pos.z); if (d > 1) { moveTo(P.pos.x + Math.sin(a) * 13, P.pos.z + Math.cos(a) * 13, sp); this.setAnim(e, 'walk'); } else this.setAnim(e, 'idle'); face(); }
            if (e.cd <= 0 && hd < 23 && mayWind) { sq.lastWind = this.time; go('windup', 'windup', 0.45); }
          }
          break;
        }
        case 'flatter': { // kreist, schießt mit Vorhalt, jeder dritte Angriff ist ein Sturzflug
          if (M.mode === 'windup') { face(); if (M.t > M.len) { if (M.atk === 'dive') { const to = this.lead(P.slot, 0.45, witz); to.y += 0.7; M.v = to.sub(e.pos).normalize().multiplyScalar(18); go('charge', 'charge', Math.min(1, nd / 18 + 0.25)); M.fl = Math.random() < 0.5 ? 1 : -1; } else {
            const from = e.pos.clone(), n = tier > 1 ? 3 : tier ? 2 : 1; for (let i = 0; i < n; i++) { const to = this.lead(P.slot, nd / 12, [witz, 0, -0.6][i]); to.y += 0.9; emit({ e: 'shot', p: v3(from), d: v3(to.sub(from)) }); }
            M.mode = null; M.turn = 0; this.setAnim(e, 'attack'); } } }
          else if (M.mode === 'charge') { e.pos.addScaledVector(M.v, dt); e.pos.y = Math.max(ground + 0.6, e.pos.y); e.tyaw = Math.atan2(M.v.x, M.v.z); if (M.t > M.len) { M.mode = null; M.turn = 0; e.cd = 1.6 + Math.random(); this.setAnim(e, 'idle'); } }
          else {
            const a = yawTo(P.pos, e.pos) + (M.fl || 1) * 0.5; moveTo(P.pos.x + Math.sin(a) * 9, P.pos.z + Math.cos(a) * 9, sp); face();
            e.pos.y += (Math.max(P.pos.y + 4.5, ground + 3) + Math.sin(this.time * 2 + e.home.x) - e.pos.y) * dt * 1.6;
            if (e.anim === 'attack' ? e.animT > 0.4 : e.anim !== 'idle') this.setAnim(e, 'idle');
            if (e.cd <= 0 && nd < 20 && mayWind) { M.cnt = (M.cnt || 0) + 1; e.cd = 2.4 + Math.random(); sq.lastWind = this.time; M.atk = M.cnt % 3 === 0 ? 'dive' : 'shot'; go('windup', 'windup', M.atk === 'dive' ? 0.6 : 0.4); }
          }
          break;
        }
      }
      if (!e.def.fly) pushOut(world, e);
      e.yaw = lerpAngle(e.yaw, e.tyaw, Math.min(1, dt * (M.mode === 'guard' ? 4 : 9)));
    }
    this.spread(dt, players, world);
  }
  // Ist gerade ein Gegner am Spieler? (für die Kampfmusik)
  fighting(pos) { for (const e of this.list.values()) if (e.alive && !e.def.boss && !e.def.dummy && (e.anim === 'windup' || e.anim === 'charge' || e.anim === 'guard' || e.anim === 'attack') && e.pos.distanceTo(pos) < 24) return true; return false; }

  // Abstand halten: Gegner schieben sich auseinander und stehen nicht im Drachen
  spread(dt, players, world) {
    const l = [];
    for (const e of this.list.values()) if (e.alive && !e.def.boss && !e.def.dummy && e.stun <= 0 && !BUSY.has(e.data.mode)) l.push(e);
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
    // Alle geflohen oder gefallen: der Boss erholt sich, aber nur bis zum Anfang seiner Phase
    if (nd > 50) { if ((S.alone = (S.alone || 0) + dt) > 4) e.hp = Math.min(Math.max(e.hp, e.maxHp * [1, 0.66, 0.33][e.phase]), e.hp + e.maxHp * 0.08 * dt); } else S.alone = 0;
    // Wer nur daneben steht und draufhaut, bekommt schneller eine Antwort
    const near2 = Math.hypot(T.x - e.pos.x, T.z - e.pos.z) < e.def.radius + 4.5;
    S.press = Math.max(0, (S.press || 0) + (near2 && tgt.atk ? dt : -dt * 0.5)); S.slot = tgt.slot;
    const dist = Math.hypot(T.x - e.pos.x, T.z - e.pos.z);
    const turnTo = (k = 4) => { e.tyaw = yawTo(e.pos, T); };
    const arenaClamp = () => { const hx = e.pos.x - e.home.x, hz = e.pos.z - e.home.z, hd = Math.hypot(hx, hz); if (hd > 23) { e.pos.x = e.home.x + (hx / hd) * 23; e.pos.z = e.home.z + (hz / hd) * 23; } };
    const settle = () => { if (!fly) e.pos.y = Math.max(ground, e.pos.y - 25 * dt); };
    // Phasenwechsel
    const want = e.hp < e.maxHp * 0.34 ? 2 : e.hp < e.maxHp * 0.67 ? 1 : 0;
    if (want > e.phase && e.anim !== 'phase' && e.anim !== 'burrow' && !(e.anim === 'attack' && (e.atk === 'leap' || e.atk === 'dive'))) {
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
        if (S.press > 1.5) S.idleT = Math.min(S.idleT, 0.15);
        if ((S.idleT -= dt) <= 0) this.chooseAttack(e, AI, dist, T, world, emit);
        break;
      }
      case 'windup': this.windup(e, dt, T, world, emit, ground); break;
      case 'attack': this.attack(e, dt, T, world, emit, ground); arenaClamp(); break;
      case 'recover': settle(); if (e.st > (S.recover || 0.8)) { this.setAnim(e, 'idle'); e.st = 0; S.idleT = e.phase && !S.combo && Math.random() < 0.3 + e.phase * 0.2 ? 0.1 : 1.2 / speedK; S.combo = S.idleT < 0.2; } break; // ab Phase 2 öfter zwei Angriffe direkt nacheinander
      case 'stunned': settle(); if (e.st > 2.1) { this.setAnim(e, 'idle'); e.st = 0; S.idleT = 0.6; } break;
      case 'burrow': this.attack(e, dt, T, world, emit, ground); break;
    }
  }

  chooseAttack(e, AI, dist, T, world, emit) {
    const opts = [];
    for (const [name, [min, max, w, ph]] of Object.entries(AI.atk)) {
      if (ph > e.phase || dist < min || dist > max || name === e.lastAtk) continue;
      if (name === 'summon' && e.summoned > 8) continue;
      opts.push([name, (name === 'sweep' || name === 'stomp') && e.data.press > 1.5 ? w * 5 : w]);
    }
    const W = this.track.get(e.data.slot), klug = 0.45 + e.phase * 0.2;
    if (!e.def.fly && W && W.air > 1.2 && e.lastAtk !== 'volley') opts.push(['volley', 8]); // wer nur fliegt, wird beschossen
    e.data.press = 0;
    if (!opts.length) { e.data.idleT = 0.5; return; }
    let r = Math.random() * opts.reduce((s, o) => s + o[1], 0), pick = opts[0][0];
    for (const [n, w] of opts) { r -= w; if (r <= 0) { pick = n; break; } }
    e.atk = pick; e.lastAtk = pick; this.setAnim(e, 'windup'); e.st = 0;
    const S = e.data, k = Math.pow(0.85, e.phase);
    const wfx = RAIN_FX[e.world];
    S.wind = { sweep: 0.8, stomp: 0.8, rain: 0.6, leap: 0.6, summon: 0.9, line: 0.75, burrow: 0.7, breath: 0.75, dive: 0.8, volley: 0.5 }[pick] * k;
    // Warnzeichen sofort zeigen: Spieler sehen, wohin der Angriff geht
    const P = e.pos, yaw = yawTo(P, pick === 'line' || pick === 'dive' ? this.lead(e.data.slot, S.wind, klug) : T);
    if (pick === 'sweep') emit({ e: 'hz', k: 'arc', p: v3(P), yaw: r1(yaw), r: 8, arc: 2.5, d: S.wind, h: 1.7, fx: 'slam', dmg: 1 });
    if (pick === 'stomp') emit({ e: 'hz', k: 'circle', p: v3(P), r: 6.5, d: S.wind, h: 2, fx: 'slam', dmg: 1 });
    if (pick === 'line') emit({ e: 'hz', k: 'line', p: v3(P), yaw: r1(yaw), len: 18, w: 2.6, d: S.wind, h: 3, fx: 'fire', dmg: 1 });
    if (pick === 'rain') {
      const n = 3 + e.phase * 2;
      for (let i = 0; i < n; i++) {
        const tp = i === 0 ? T.clone() : i === 1 ? this.lead(e.data.slot, S.wind + 1, klug) : T.clone().add(new THREE.Vector3((Math.random() - 0.5) * 16, 0, (Math.random() - 0.5) * 16));
        tp.y = world.groundAt(tp.x, tp.z, T.y + 2);
        emit({ e: 'hz', k: 'circle', p: v3(tp), r: 2.4, d: S.wind + 0.9 + i * 0.12, h: 8, fx: wfx, dmg: 1 });
      }
    }
    if (pick === 'leap') { const tp = this.lead(e.data.slot, S.wind + 1, klug * 0.7); const hx = tp.x - e.home.x, hz = tp.z - e.home.z, h = Math.hypot(hx, hz); if (h > 22) { tp.x = e.home.x + hx / h * 22; tp.z = e.home.z + hz / h * 22; } tp.y = world.groundAt(tp.x, tp.z, T.y + 2); S.from = P.clone(); S.to = tp; emit({ e: 'hz', k: 'circle', p: v3(tp), r: 5.5, d: S.wind + 1.0, h: 3, fx: 'slam', dmg: 2 }); }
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
    const front = () => { const w = this.track.get(o.from); return !w || Math.abs(angDiff(Math.atan2(w.x - e.pos.x, w.z - e.pos.z), e.yaw)) < 1.25; };
    const M = e.data;
    if (!e.def.boss && !e.def.dummy && !(M.alert > 0)) { M.alert = 7; M.slot = o.from; M.rest = 0.3; }
    if (e.armor) {
      if (o.ram || o.breaker || o.el === 'earth') { e.armor = false; if (e.parts.shell) e.parts.shell.visible = false; e.stun = 0.9; e.cancel = true; e.kv.set(o.kx || 0, 0, o.kz || 0); return 'hit'; }
      e.kv.set((o.kx || 0) * 0.15, 0, (o.kz || 0) * 0.15);
      return 'clink';
    }
    // Deckung: von vorn kommt nur Schweres durch (Schwanzwirbel, Stampfer, Erd-Atem, Konter), sonst von hinten angreifen
    if (M.mode === 'guard' && front()) {
      if (o.breaker || o.el === 'earth') { M.mode = null; e.poise = 0; }
      else { e.hp = Math.max(0.1, e.hp - o.dmg * 0.1); M.t = Math.min(M.t, M.len - 0.25); e.kv.set((o.kx || 0) * 0.1, 0, (o.kz || 0) * 0.1); return 'clink'; }
    }
    let d = o.ram ? 1.5 : o.dmg;
    if (o.el && o.el === e.weak) d *= e.def.boss ? 1.6 : 2;
    if (e.def.boss && e.anim === 'stunned') d *= 1.6;
    if (!e.def.boss && e.anim === 'stunned') d *= 1.5;
    if (o.el === 'ice') e.slowT = 2.5;
    e.hp -= d; e.flashT = 0.12;
    if (e.def.dummy) { e.kv.set((o.kx || 0) / e.def.mass, 0, (o.kz || 0) / e.def.mass); if (o.ky) { e.vy = o.ky / 1.2; e.juggle = 1.1; } e.stun = 0.45; }
    else if (!e.def.boss) {
      const m = e.def.mass || 1;
      // Erst wenn die Standfestigkeit weg ist, kommt er aus dem Tritt. Nach fünf Treffern am Stück fängt er sich wieder
      e.poiseT = 0; e.poise -= o.ram ? 2.5 : o.el ? d * 0.5 : d * (o.breaker ? 1.7 : 1);
      if (e.poise <= 0 && e.steady <= 0) {
        e.kv.set((o.kx || 0) / m, 0, (o.kz || 0) / m);
        if (o.ky) { e.vy = o.ky / Math.sqrt(m); e.juggle = 1.1; }
        e.stun = Math.max(e.stun, o.el ? 0.25 : 0.45); e.chainT = 1.2; e.cancel = true;
        if (++e.chain >= (o.el ? 3 : 6)) { e.chain = 0; e.poise = e.def.poise; e.steady = 1.3; M.react = 0; }
      } else if (e.steady <= 0 || !o.el) { e.kv.x += (o.kx || 0) * 0.2 / m; e.kv.z += (o.kz || 0) * 0.2 / m; }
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
      if (e.va !== e.anim) { // Stimmen: bei allen im Raum gleich, aus der Richtung des Gegners
        if (e.anim === 'windup' && !e.def.dummy) sfx('foeCall', e.type, e.pos); else if (e.anim === 'hurt' || (e.anim === 'air' && e.va !== 'hop')) sfx('foeHurt', e.type, e.pos); else if (e.anim === 'dodge') sfx('foeDodge', 0, e.pos);
        e.va = e.anim;
      }
      if (!e.def.boss) {
        const show = e.hp < e.maxHp - 0.05 && !e.def.dummy; if (show && !e.bar) addBar(e);
        if (e.bar) { e.bar.g.visible = show; if (show) { e.bar.g.position.y = e.def.center * 2 + (e.type === 'grunz' ? 0.9 : 0.8); const k = Math.max(0.02, e.hp / e.maxHp); e.bar.fg.scale.x = 1.4 * k; e.bar.fg.center.x = 0.5 / k; e.bar.fg.material = e.armor ? barArm : barFg; } }
        if (e.bangT > 0) { e.bangT -= dt; if (!e.bang) addBang(e); const k = Math.min(1, (0.9 - e.bangT) * 8); e.bang.visible = e.bangT > 0; e.bang.scale.setScalar(1.1 * k); e.bang.position.y = e.def.center * 2 + 1.5; }
      }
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
      else if (a === 'dodge') { const k = Math.sin(Math.min(1, at * 3.2) * Math.PI); rig.position.y = k * 0.35; rig.rotation.x = -0.4 * k; sx = 1 + k * 0.12; sy = 1 - k * 0.18; }
      else if (a === 'guard') { rig.rotation.x = 0.12; sy = 0.92; sx = 1.05; }
      else if (a === 'burrow') { rig.position.y = -9 * Math.min(1, at * 1.5); }
      if (e.flashT > 0) { sx *= 1.15; sy *= 0.88; }
      rig.scale.set(sx, sy, sx);
      // Augen glühen beim Ausholen
      if (P.eyes) for (const m of P.eyes) m.emissiveIntensity = a === 'windup' ? 2.5 + Math.sin(t * 30) : 0.6;
      // Typ-Teile
      if (P.legs) P.legs.forEach((l, i) => { l.rotation.x = a === 'walk' ? Math.sin(t * 20 + i) * 0.6 : 0; });
      if (P.wings) { const sp = e.def.boss ? (a === 'windup' ? 14 : 5) : 14; const w = Math.sin(t * sp + e.home.x) * 0.6; P.wings[0].rotation.z = w; P.wings[1].rotation.z = -w; }
      if (P.arm) P.arm.rotation.x = a === 'windup' ? -2.4 * Math.min(1, at * 2.5) : a === 'attack' ? -2.4 + Math.min(1, at * 6) * 3.4 : Math.sin(t * 4) * 0.1;
      if (P.shield) { const g = a === 'guard' ? 1 : 0, k = Math.min(1, dt * 14), q = P.shield.position; q.x += ((g ? -0.15 : -0.95) - q.x) * k; q.y += ((g ? 1.25 : 1.1) - q.y) * k; q.z += ((g ? 1.05 : 0.25) - q.z) * k; P.shield.rotation.y += ((g ? 0 : -0.9) - P.shield.rotation.y) * k; P.shield.scale.setScalar(g ? 1.25 : 1); }
      if (P.arms) {
        const sw = e.atk === 'sweep' ? (a === 'windup' ? -1.2 : a === 'attack' ? 1.4 : 0) : e.atk === 'stomp' ? (a === 'windup' ? -2.2 : 0) : 0;
        P.arms.forEach((g2, i) => { g2.rotation.x = THREE.MathUtils.lerp(g2.rotation.x, sw + Math.sin(t * 1.5 + i) * 0.1, Math.min(1, dt * 8)); });
      }
      if (P.core) P.core.material.emissiveIntensity = a === 'stunned' ? 3 + Math.sin(t * 12) : 1.2;
      if (P.mouth) P.mouth.scale.y = a === 'windup' && (e.atk === 'line' || e.atk === 'rain') ? 3 : 1;
      if (P.segs) P.segs.forEach((sg, i) => { sg.rotation.x = Math.sin(t * 2 + i) * 0.12 - (a === 'windup' ? 0.15 : 0.05); sg.rotation.z = Math.sin(t * 1.5 + i * 0.8) * (a === 'windup' ? 0.25 : 0.1); });
      if (P.dragon) P.dragon.update(dt, { mode: a === 'stunned' || a === 'sleep' ? 'ground' : a === 'attack' && e.atk === 'dive' ? 'glide' : 'fly', move: 1, breathing: a === 'windup' && e.atk === 'breath' });
      // Sterne über dem Kopf
      P.stars.visible = a === 'stunned' || (a === 'hurt' && !e.def.boss && e.stun > 0.3) ;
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
