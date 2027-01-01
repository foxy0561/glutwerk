// Atem-Geschosse, Gegner-Geschosse, Schockwellen und Effekt-Partikel (ein gemeinsamer Pool).
import * as THREE from 'three';

export const ELEM = {
  fire:      { speed: 24, life: 0.5, rate: 0.05, dmg: 1, spread: 0.12, size: 0.45, grow: 2.4, color: null, sound: 'fire' },
  earth:     { speed: 28, life: 1.0, rate: 0.3, dmg: 3, spread: 0.02, size: 0.6, grow: 0, color: '#a0703a', gravity: 16, sound: 'earth' },
  ice:       { speed: 22, life: 0.6, rate: 0.06, dmg: 1, spread: 0.08, size: 0.35, grow: 1.3, color: '#a8f0ff', slow: true, sound: 'ice' },
  lightning: { speed: 75, life: 0.3, rate: 0.16, dmg: 2, spread: 0.01, size: 0.28, grow: 0, color: '#fff27a', stretch: 7, sound: 'lightning' },
};

const tmp = new THREE.Vector3();

export class FX {
  constructor(scene) {
    this.scene = scene;
    this.pool = [];
    this.active = [];
    this.waves = [];
    const geo = new THREE.IcosahedronGeometry(1, 0);
    for (let i = 0; i < 420; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.visible = false; m.frustumCulled = false; scene.add(m); this.pool.push(m);
    }
  }
  _get() { return this.pool.pop() || null; }

  // owner: 'me' (macht Schaden an Gegnern), 'other' (nur Optik), 'enemy' (trifft den eigenen Spieler)
  breath(origin, dir, el, breathColor, owner) {
    const e = ELEM[el];
    const m = this._get(); if (!m) return;
    const d = dir.clone();
    d.x += (Math.random() - 0.5) * e.spread * 2; d.y += (Math.random() - 0.5) * e.spread * 2; d.z += (Math.random() - 0.5) * e.spread * 2;
    d.normalize();
    m.material.color.set(el === 'fire' ? breathColor : e.color);
    m.material.blending = el === 'earth' ? THREE.NormalBlending : THREE.AdditiveBlending;
    m.material.opacity = 0.95;
    m.position.copy(origin); m.scale.setScalar(e.size); m.visible = true;
    if (e.stretch) { m.scale.set(e.size, e.size, e.size * e.stretch); m.lookAt(tmp.copy(origin).add(d)); }
    this.active.push({ m, vel: d.multiplyScalar(e.speed), life: e.life, max: e.life, el, owner, kind: 'breath', size: e.size, hit: new Set() });
  }
  enemyShot(origin, dir, big = false, color = '#ff4bd0', stone = false) {
    const m = this._get(); if (!m) return;
    m.material.color.set(color); m.material.blending = stone ? THREE.NormalBlending : THREE.AdditiveBlending; m.material.opacity = 1;
    m.position.copy(origin); m.scale.setScalar(big ? 0.9 : 0.5); m.visible = true;
    this.active.push({ m, vel: dir.clone().normalize().multiplyScalar(big ? 14 : 12), life: 4, max: 4, owner: 'enemy', kind: 'shot', size: big ? 0.9 : 0.5 });
  }
  burst(pos, color, n = 12, speed = 6, size = 0.18, life = 0.6) {
    for (let i = 0; i < n; i++) {
      const m = this._get(); if (!m) return;
      m.material.color.set(color); m.material.blending = THREE.AdditiveBlending; m.material.opacity = 1;
      m.position.copy(pos); m.scale.setScalar(size); m.visible = true;
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.5 + Math.random()));
      this.active.push({ m, vel: v, life, max: life, kind: 'fx', size, gravity: 9 });
    }
  }
  wave(pos, color = '#ffb347') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.25, 6, 40), new THREE.MeshBasicMaterial({ color, transparent: true }));
    ring.rotation.x = Math.PI / 2; ring.position.copy(pos).y += 0.4; this.scene.add(ring);
    this.waves.push({ ring, r: 1, center: pos.clone(), hitMe: false });
  }

  // hitEnemy(p) -> true wenn verbraucht; hitMe(p) -> true wenn verbraucht; hitRune(p)
  update(dt, groundAt, cb) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.life -= dt;
      if (p.gravity || (p.el && ELEM[p.el].gravity)) p.vel.y -= (p.gravity || ELEM[p.el].gravity) * dt;
      p.m.position.addScaledVector(p.vel, dt);
      const k = 1 - p.life / p.max;
      if (p.kind === 'breath') {
        const e = ELEM[p.el];
        if (!e.stretch) p.m.scale.setScalar(p.size * (1 + e.grow * k));
        p.m.material.opacity = (p.el === 'fire' ? 0.55 : 0.9) * (1 - k * 0.8);
      } else if (p.kind === 'fx') { p.m.material.opacity = 1 - k; p.m.scale.setScalar(p.size * (1 - k * 0.6)); }
      let dead = p.life <= 0;
      if (!dead && p.kind !== 'fx' && p.m.position.y < groundAt(p.m.position.x, p.m.position.z, p.m.position.y + 0.5)) {
        dead = true;
        if (p.el === 'earth') this.burst(p.m.position, '#a0703a', 6, 4, 0.2, 0.4);
      }
      if (!dead && p.owner === 'me' && cb.hitEnemy && cb.hitEnemy(p)) dead = p.el !== 'fire';
      if (!dead && p.owner === 'me' && cb.hitRune) cb.hitRune(p);
      if (!dead && p.owner === 'enemy' && cb.hitMe && cb.hitMe(p)) dead = true;
      if (dead) { p.m.visible = false; this.pool.push(p.m); this.active.splice(i, 1); }
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.r += dt * 16; w.ring.scale.set(w.r, w.r, 1); w.ring.material.opacity = Math.max(0, 1 - w.r / 30);
      if (!w.hitMe && cb.waveMe && cb.waveMe(w)) w.hitMe = true;
      if (w.r > 30) { this.scene.remove(w.ring); w.ring.geometry.dispose(); this.waves.splice(i, 1); }
    }
  }
  clear() {
    for (const p of this.active) { p.m.visible = false; this.pool.push(p.m); }
    this.active.length = 0;
    for (const w of this.waves) this.scene.remove(w.ring);
    this.waves.length = 0;
  }
}
