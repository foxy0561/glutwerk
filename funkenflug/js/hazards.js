// Warnzeichen am Boden (Kreis, Fächer, Linie). Sie füllen sich, dann schlägt der Angriff ein.
// Jeder Spieler prüft nur sich selbst -> fair und netzwerkfreundlich.
import * as THREE from 'three';
import { sfx } from './audio.js';

const RED = '#ff3a1a';
const outlineMat = new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
const fillMat = new THREE.MeshBasicMaterial({ color: '#ff6a2a', transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
const FX_COL = { slam: '#d8c0a0', root: '#6a8a2a', meteor: '#ff6a1a', icicle: '#bfe8ff', bolt: '#fff27a', fire: '#ff7a1a', frost: '#9ae8ff', bomb: '#ffb040' };

export class Hazards {
  constructor(scene, fx) { this.scene = scene; this.fx = fx; this.list = []; this.temps = []; }

  add(h) {
    const g = new THREE.Group(); g.position.set(h.p[0], h.p[1] + 0.1, h.p[2]);
    let outline, fill;
    if (h.k === 'circle') {
      outline = new THREE.Mesh(new THREE.RingGeometry(h.r - 0.18, h.r, 40).rotateX(-Math.PI / 2), outlineMat);
      fill = new THREE.Mesh(new THREE.CircleGeometry(h.r, 40).rotateX(-Math.PI / 2), fillMat);
    } else if (h.k === 'arc') {
      const geo = new THREE.CircleGeometry(h.r, 28, -h.arc / 2, h.arc).rotateX(-Math.PI / 2);
      outline = new THREE.Mesh(geo, outlineMat.clone()); outline.material.opacity = 0.25;
      fill = new THREE.Mesh(geo, fillMat);
      g.rotation.y = h.yaw - Math.PI / 2;
    } else {
      const geo = new THREE.PlaneGeometry(h.len, h.w).rotateX(-Math.PI / 2).translate(h.len / 2, 0, 0);
      outline = new THREE.Mesh(geo, outlineMat.clone()); outline.material.opacity = 0.25;
      fill = new THREE.Mesh(geo, fillMat);
      g.rotation.y = h.yaw - Math.PI / 2;
    }
    outline.renderOrder = fill.renderOrder = 2;
    fill.scale.setScalar(0.01); g.add(outline, fill); this.scene.add(g);
    const item = { ...h, g, fill, t: 0, fired: false, center: new THREE.Vector3(...h.p) };
    // Fallende Dinge sieht man schon während der Warnzeit
    if (h.fx === 'meteor' || h.fx === 'icicle' || h.fx === 'bomb') {
      const m = new THREE.Mesh(h.fx === 'icicle' ? new THREE.ConeGeometry(0.6, 2.4, 5).rotateX(Math.PI) : new THREE.IcosahedronGeometry(h.fx === 'bomb' ? 0.4 : 0.9, 0),
        new THREE.MeshStandardMaterial({ color: FX_COL[h.fx], emissive: FX_COL[h.fx], emissiveIntensity: h.fx === 'icicle' ? 0.3 : 1.5, flatShading: true }));
      this.scene.add(m); item.faller = m;
      item.fallFrom = h.from ? new THREE.Vector3(...h.from) : item.center.clone().add(new THREE.Vector3(6, 26, 4));
    }
    this.list.push(item);
  }

  // Angreifer aus dem Tritt oder besiegt: sein angekündigter Schlag fällt aus (owner = Gegner-ID)
  cancel(owner) {
    for (let i = this.list.length - 1; i >= 0; i--) { const h = this.list[i]; if (h.o !== owner || h.fired) continue; this.scene.remove(h.g); if (h.faller) this.scene.remove(h.faller); this.list.splice(i, 1); }
  }

  static contains(h, pos, groundY) {
    if (pos.y - groundY > (h.h ?? 3)) return false; // hoch genug gesprungen/geflogen
    const dx = pos.x - h.p[0], dz = pos.z - h.p[2];
    if (h.k === 'circle') return dx * dx + dz * dz < h.r * h.r;
    const fx = Math.sin(h.yaw), fz = Math.cos(h.yaw);
    if (h.k === 'arc') {
      const d = Math.hypot(dx, dz); if (d > h.r) return false;
      if (d < 1) return true;
      const dot = (dx * fx + dz * fz) / d; return Math.acos(Math.max(-1, Math.min(1, dot))) < h.arc / 2;
    }
    const along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
    return along > -0.5 && along < h.len && side < h.w / 2;
  }

  update(dt, onTrigger) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const h = this.list[i]; h.t += dt;
      const k = Math.min(1, h.t / h.d);
      h.fill.scale.setScalar(Math.max(0.01, k));
      if (h.faller && !h.fired) {
        const p = h.fallFrom.clone().lerp(h.center, k); if (h.fx === 'bomb') p.y += Math.sin(k * Math.PI) * 6;
        h.faller.position.copy(p); h.faller.rotation.x += dt * 5;
      }
      if (!h.fired && h.t >= h.d) {
        h.fired = true; this.effect(h); onTrigger(h);
        if (h.faller) { this.scene.remove(h.faller); h.faller = null; }
      }
      if (h.fired) {
        h.fill.material = h.fill.material === fillMat ? fillMat.clone() : h.fill.material;
        h.fill.material.opacity = Math.max(0, 0.6 - (h.t - h.d) * 3);
        if (h.t > h.d + 0.25) { this.scene.remove(h.g); this.list.splice(i, 1); }
      }
    }
    for (let i = this.temps.length - 1; i >= 0; i--) {
      const m = this.temps[i]; m.userData.t += dt;
      const t = m.userData.t;
      if (m.userData.kind === 'spike') m.scale.y = t < 0.15 ? t / 0.15 : Math.max(0.01, 1 - (t - 0.6) * 3);
      else { m.material.opacity = Math.max(0, 1 - t * 4); m.scale.x = m.scale.z = 1 + t * 2; }
      if (t > 1) { this.scene.remove(m); this.temps.splice(i, 1); }
    }
  }

  effect(h) {
    sfx('impact', h.fx, h.center);
    const c = h.center, col = FX_COL[h.fx] || '#ffffff';
    const pts = [];
    if (h.k === 'circle') { pts.push(c.clone()); for (let i = 0; i < 6; i++) { const a = i * 1.05; pts.push(c.clone().add(new THREE.Vector3(Math.cos(a) * h.r * 0.6, 0, Math.sin(a) * h.r * 0.6))); } }
    else { const n = h.k === 'line' ? Math.ceil(h.len / 3) : 5; for (let i = 0; i < n; i++) { const along = h.k === 'line' ? (i + 0.5) * (h.len / n) : h.r * 0.6; const yy = h.yaw + (h.k === 'arc' ? (i / (n - 1) - 0.5) * h.arc : 0); pts.push(c.clone().add(new THREE.Vector3(Math.sin(yy) * along, 0, Math.cos(yy) * along))); } }
    for (const p of pts) this.fx.burst(p.clone().add(new THREE.Vector3(0, 0.5, 0)), col, 5, h.fx === 'slam' ? 5 : 7, 0.3, 0.6);
    if (h.fx === 'root' || h.fx === 'icicle' || h.fx === 'frost') {
      for (const p of pts) {
        const m = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.6, 5).translate(0, 1.3, 0), new THREE.MeshStandardMaterial({ color: h.fx === 'root' ? '#5a3a20' : '#bfe8ff', flatShading: true }));
        m.position.copy(p); m.rotation.set((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5); m.userData = { t: 0, kind: 'spike' };
        this.scene.add(m); this.temps.push(m);
      }
    }
    if (h.fx === 'bolt') {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 40, 6).translate(0, 20, 0), new THREE.MeshBasicMaterial({ color: '#fff7a0', transparent: true, blending: THREE.AdditiveBlending }));
      m.position.copy(c); m.userData = { t: 0, kind: 'beam' }; this.scene.add(m); this.temps.push(m);
    }
  }

  clear() { for (const h of this.list) { this.scene.remove(h.g); if (h.faller) this.scene.remove(h.faller); } for (const m of this.temps) this.scene.remove(m); this.list = []; this.temps = []; }
}
