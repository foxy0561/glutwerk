// Eigener Drache: laufen, springen, gleiten, fliegen, Sturmangriff, Atem und Nahkampf-Combos.
import * as THREE from 'three';
import { buildDragon } from './dragon.js';
import { ELEM } from './breath.js';
import { sfx } from './audio.js';

const GRAV = 32, WALK = 9, JUMP = 12.5, GLIDE_FALL = -2.6, GLIDE_SPEED = 14, FLY = 17, CHARGE = 19, DODGE = 20;
// Atem-Vorrat: Verbrauch je Sekunde, lädt nach kurzer Pause wieder auf
const GLUT = { fire: 34, ice: 30, lightning: 28, earth: 28 };
export const MODES = ['ground', 'air', 'glide', 'fly', 'ram'];
export const P_ANIMS = ['', 'claw1', 'claw2', 'spin', 'upper', 'airclaw', 'pound', 'hurt'];

// Nahkampf: Kralle, Kralle, Schwanzwirbel | Aufwärtshieb | Luft-Krallen | Stampfer
export const ATTACKS = {
  claw1:   { dur: 0.3, hit: 0.1, range: 3.2, arc: 2.2, dmg: 1, knock: 1.5, next: 'claw2', snd: 'swipe' },
  claw2:   { dur: 0.3, hit: 0.1, range: 3.2, arc: 2.2, dmg: 1, knock: 1.5, next: 'spin', snd: 'swipe' },
  spin:    { dur: 0.5, hit: 0.2, range: 3.5, arc: 7, dmg: 2, knock: 14, breaker: true, snd: 'spin' },
  upper:   { dur: 0.45, hit: 0.1, range: 3.0, arc: 2.4, dmg: 1.5, knock: 2, launch: 13, snd: 'swipe' },
  airclaw: { dur: 0.32, hit: 0.1, range: 3.1, arc: 2.6, dmg: 1, knock: 2, juggle: 4.5, next: 'airclaw', snd: 'swipe' },
  pound:   { dur: 0.3, range: 5, arc: 7, dmg: 2, knock: 9, launch: 7, breaker: true },
};

export class Player {
  constructor(cfg, scene) {
    this.scene = scene;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = 0; this.mode = 'ground'; this.hp = 5; this.maxHp = 5; this.airMax = 3; this.energy = 100;
    this.invuln = 0; this.charging = false; this.chargeT = 0; this.needRelease = false; this.breathT = 0; this.breathing = false;
    this.safe = new THREE.Vector3(); this.safeT = 0; this.bank = 0; this.pitch = 0;
    this.atk = null; this.atkT = 0; this.atkHit = false; this.buffered = false; this.airCombo = 0; this.hurtT = 0; this.landed = false; this.stride = 0;
    this.dodgeT = 0; this.dodgeCd = 0; this.airDodge = false; this.dodgeDir = new THREE.Vector3(); this.side = 0; this.perfected = false; this.perfect = 0; this.justPerfect = false; // Ausweichen und Konter
    this.glut = 100; this.glutWait = 0; this.glutLeer = false;
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.25, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; scene.add(this.shadow);
    this.setDragon(cfg);
  }
  setDragon(cfg) {
    if (this.dragon) { this.scene.remove(this.dragon.group); this.dragon.dispose(); }
    this.dragon = buildDragon(cfg); this.scene.add(this.dragon.group);
  }
  place(v) { this.pos.copy(v); this.vel.set(0, 0, 0); this.mode = 'ground'; this.safe.copy(v); this.atk = null; this.charging = false; this.dodgeT = 0; this.perfect = 0; this.glut = 100; this.glutLeer = false; }
  get ramT() { return this.charging ? 1 : 0; }
  // Hornsturm prallt ab (Wand, Boss)
  bonk() {
    if (!this.charging) return;
    this.charging = false; this.needRelease = true;
    this.vel.x = -Math.sin(this.yaw) * 7; this.vel.z = -Math.cos(this.yaw) * 7; this.vel.y = 6; this.mode = 'air'; sfx('clink');
  }

  startAttack(name, hooks) {
    this.atk = name; this.atkT = 0; this.atkHit = false; this.buffered = false;
    // Magnet: zum nächsten Gegner vor dem Drachen drehen und heranspringen
    const t = hooks.lockTarget && hooks.lockTarget(this.pos, this.yaw, name === 'airclaw' ? 7 : 5.5);
    if (t) this.yaw = Math.atan2(t.x - this.pos.x, t.z - this.pos.z);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    if (name === 'claw1' || name === 'claw2' || name === 'spin') { const lunge = t ? Math.min(8, Math.hypot(t.x - this.pos.x, t.z - this.pos.z) * 2.2) : 5; this.vel.x = fx * lunge; this.vel.z = fz * lunge; }
    if (name === 'upper') { this.vel.y = 11.5; this.mode = 'air'; this.vel.x = fx * 2; this.vel.z = fz * 2; }
    if (name === 'airclaw') { this.vel.y = Math.max(this.vel.y, 3); if (t) { this.vel.x = fx * 6; this.vel.z = fz * 6; } }
    if (name === 'pound') { this.vel.set(0, -32, 0); if (this.mode === 'fly' || this.mode === 'glide') this.mode = 'air'; }
    sfx(ATTACKS[name].snd || 'swipe');
  }

  // cam: {yaw, pitch}; hooks: emitBreath, aim, onRam, onRamStart, lockTarget, melee
  update(dt, input, cam, world, el, hooks) {
    const ev = [];
    this.invuln -= dt; this.hurtT -= dt; this.dodgeT -= dt; this.dodgeCd -= dt; this.perfect -= dt;
    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw);
    const wish = new THREE.Vector3(fx * input.my - fz * input.mx, 0, fz * input.my + fx * input.mx);
    const wl = Math.min(1, wish.length());
    const inAir = this.mode !== 'ground';

    // ---- Nahkampf-Eingabe ----
    if (input.attackP && !this.charging) {
      if (this.atk) { if (ATTACKS[this.atk] && this.atkT > (ATTACKS[this.atk].hit || 0) * 0.5) this.buffered = true; }
      else if (!inAir) this.startAttack(input.jump ? 'upper' : 'claw1', hooks);
      else if (input.descend || (this.mode === 'fly' && input.my < -0.5)) this.startAttack('pound', hooks);
      else if (this.airCombo < this.airMax) { this.airCombo++; this.startAttack('airclaw', hooks); }
    }
    if (this.atk === 'poundEnd') this.atkT += dt;
    else if (this.atk) {
      const A = ATTACKS[this.atk];
      this.atkT += dt;
      if (this.atk === 'pound') {
        this.vel.y = -32;
        if (this.landed) {
          this.landed = false; this.atkT = 0;
          hooks.melee && hooks.melee('pound', A, this.pos, this.yaw); ev.push('pound');
          this.atk = 'poundEnd'; this.atkT = 0;
        }
      } else {
        if (!this.atkHit && this.atkT >= A.hit) { this.atkHit = true; hooks.melee && hooks.melee(this.atk, A, this.pos, this.yaw); }
        if (this.atk === 'airclaw') this.vel.y = Math.max(this.vel.y, -1.5);
        if (this.atkT >= A.dur) {
          if (this.buffered && A.next && (A.next !== 'airclaw' || this.airCombo < this.airMax)) { if (A.next === 'airclaw') this.airCombo++; this.startAttack(A.next, hooks); }
          else this.atk = null;
        }
      }
    }
    if (this.atk === 'poundEnd' && this.atkT > 0.25) this.atk = null;

    // ---- Flug umschalten ----
    if (input.flyP && !this.atk && (!hooks.canFly || hooks.canFly())) {
      if (this.mode === 'fly') this.mode = 'glide';
      else if (this.energy > 12) { this.mode = 'fly'; this.vel.y = Math.max(this.vel.y, 6); sfx('flap'); }
    }
    // ---- Ausweichen: Taste antippen = schneller Satz in Laufrichtung, kurz unverwundbar. Halten geht in den Hornsturm über ----
    if (input.ramP && this.dodgeCd <= 0 && this.mode !== 'fly' && !this.airDodge && this.atk !== 'pound' && this.atk !== 'poundEnd' && (!this.atk || this.atkHit)) {
      this.atk = null; this.dodgeT = 0.27; this.dodgeCd = 0.75; this.perfected = false; this.charging = false; if (inAir) { this.airDodge = true; this.vel.y = Math.max(this.vel.y, 2); }
      if (wl > 0.1) this.dodgeDir.copy(wish).normalize(); else this.dodgeDir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      const ny = Math.atan2(this.dodgeDir.x, this.dodgeDir.z); this.side = Math.sin(ny - this.yaw); this.yaw = ny;
      sfx('dodge'); ev.push('dodge');
    }
    // ---- Hornsturm: Taste halten = mit gesenkten Hörnern losrennen, lenken mit dem Stick ----
    if (!input.ram) this.needRelease = false;
    const wantCharge = input.ram && !this.needRelease && !this.atk && this.dodgeT <= 0 && (this.mode === 'ground' || this.mode === 'fly' || this.charging);
    if (wantCharge && !this.charging) {
      this.charging = true; this.chargeT = 0;
      if (wl > 0.1) this.yaw = Math.atan2(wish.x, wish.z);
      sfx('ram'); ev.push('ram'); hooks.onRamStart && hooks.onRamStart();
    } else if (!wantCharge && this.charging) this.charging = false;
    if (this.mode === 'fly' && this.energy <= 0) this.charging = false;

    const meleeSlow = this.atk && this.atk !== 'airclaw' && this.atk !== 'pound';
    if (this.dodgeT > 0) {
      this.vel.x = this.dodgeDir.x * DODGE; this.vel.z = this.dodgeDir.z * DODGE;
      if (this.mode === 'ground') this.vel.y = 0; else this.vel.y -= GRAV * 0.5 * dt;
    } else if (this.charging) {
      this.chargeT += dt;
      if (wl > 0.1) { let d = Math.atan2(wish.x, wish.z) - this.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; this.yaw += Math.max(-1, Math.min(1, d)) * dt * 3.2; }
      const hx = Math.sin(this.yaw), hz = Math.cos(this.yaw);
      if (this.mode === 'fly') {
        this.energy -= dt * 14;
        const t = new THREE.Vector3(hx * FLY * 1.7, -Math.sin(cam.pitch) * 8, hz * FLY * 1.7);
        this.vel.lerp(t, Math.min(1, dt * 4));
      } else {
        const sp = Math.min(CHARGE, 9 + this.chargeT * 35);
        this.vel.x = hx * sp; this.vel.z = hz * sp;
        if (this.mode === 'ground') { this.vel.y = 0; if (input.jumpP) { this.vel.y = JUMP; this.mode = 'air'; sfx('jump'); } }
        else this.vel.y -= GRAV * dt;
      }
      hooks.onRam && hooks.onRam(this.pos, this.yaw);
    } else if (this.mode === 'ground') {
      const k = Math.min(1, dt * (meleeSlow ? 6 : 12)), sp = meleeSlow ? WALK * 0.15 : WALK;
      this.vel.x += (wish.x * sp - this.vel.x) * k; this.vel.z += (wish.z * sp - this.vel.z) * k;
      if (this.atk !== 'upper') this.vel.y = 0;
      this.energy = Math.min(100, this.energy + dt * 35);
      if (input.jumpP && !this.atk) { this.vel.y = JUMP; this.mode = 'air'; sfx('jump'); }
    } else if (this.mode === 'air' || this.mode === 'glide') {
      const gliding = input.jump && this.vel.y < 0 && !this.atk;
      this.mode = gliding ? 'glide' : 'air';
      if (gliding) {
        this.vel.y = Math.max(this.vel.y - GRAV * 0.25 * dt, GLIDE_FALL);
        const dir = wl > 0.1 ? wish : new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        const k = Math.min(1, dt * 3);
        this.vel.x += (dir.x * GLIDE_SPEED - this.vel.x) * k; this.vel.z += (dir.z * GLIDE_SPEED - this.vel.z) * k;
      } else {
        if (this.atk !== 'pound') this.vel.y -= GRAV * dt;
        const k = Math.min(1, dt * (this.atk ? 2 : 4));
        this.vel.x += (wish.x * WALK - this.vel.x) * k; this.vel.z += (wish.z * WALK - this.vel.z) * k;
      }
    } else if (this.mode === 'fly') {
      this.energy -= dt * 8;
      if (this.energy <= 0) { this.energy = 0; this.mode = 'glide'; }
      const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
      const dir = new THREE.Vector3(fx * cp * input.my - fz * input.mx, -sp * input.my * 0.9, fz * cp * input.my + fx * input.mx);
      const up = (input.jump ? 1 : 0) - (input.descend ? 1 : 0);
      const target = dir.multiplyScalar(FLY); target.y += up * 9;
      this.vel.lerp(target, Math.min(1, dt * 3.5));
    }

    // ---- Bewegung + Kollision ----
    const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
    const ng = world.groundAt(nx, nz, this.pos.y + 0.5);
    if (this.mode === 'ground' && ng > this.pos.y + 1.3) { if (this.charging) this.bonk(); else this.vel.x = this.vel.z = 0; }
    else if (this.mode !== 'ground' && ng > this.pos.y + 2.5) { this.vel.x *= -0.2; this.vel.z *= -0.2; }
    else { this.pos.x = nx; this.pos.z = nz; }
    this.pos.y += this.vel.y * dt;
    for (const c of world.colliders) {
      const dx = this.pos.x - c.x, dz = this.pos.z - c.z, d2 = dx * dx + dz * dz, rr = c.r + 0.6;
      if (d2 < rr * rr && this.pos.y < c.top - 0.3) {
        const d = Math.sqrt(d2) || 0.01; this.pos.x = c.x + (dx / d) * rr; this.pos.z = c.z + (dz / d) * rr;
        if (c.chest && !c.chest.opened) ev.push({ chest: c.chest.id });
        if (this.charging && !c.bid && -(dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / d > 0.6) this.bonk();
      }
    }
    const r = Math.hypot(this.pos.x, this.pos.z);
    if (r > world.bounds) { this.pos.x *= world.bounds / r; this.pos.z *= world.bounds / r; }
    if (this.pos.y > 95) { this.pos.y = 95; this.vel.y = Math.min(0, this.vel.y); }

    const gNow = world.groundAt(this.pos.x, this.pos.z, this.pos.y + 0.5);
    if (this.mode === 'ground') {
      if (gNow < this.pos.y - 0.6) this.mode = 'air';
      else if (this.atk !== 'upper' || this.vel.y <= 0) this.pos.y = gNow;
    } else if (this.pos.y <= gNow) {
      this.pos.y = gNow;
      if (this.atk === 'pound') { this.landed = true; this.mode = 'ground'; this.vel.set(0, 0, 0); }
      else if (this.vel.y <= 0 || this.mode === 'fly') { if (this.mode !== 'fly' || this.vel.y < -1 || input.descend) { if (this.vel.y < -2) sfx('land', Math.max(0.35, Math.min(1, -this.vel.y / 20)), world.id); this.mode = 'ground'; this.vel.y = 0; this.stride = 0; } else this.vel.y = Math.max(0, this.vel.y); }
    }
    if (this.mode === 'ground') { this.airCombo = 0; this.airDodge = false; }
    this.safeT -= dt;
    if (this.mode === 'ground' && this.safeT <= 0 && (world.lavaY === null || gNow > world.lavaY + 0.8) && (world.waterY === null || gNow > world.waterY + 0.3)) { this.safe.copy(this.pos); this.safeT = 0.5; }
    if (world.lavaY !== null && this.pos.y < world.lavaY + 0.2) { this.vel.y = 17; this.mode = 'air'; this.atk = null; this.pos.y = world.lavaY + 0.2; ev.push('lava'); }
    if (world.waterY !== null && this.pos.y < world.waterY - 0.8) { this.place(this.safe); ev.push('fall'); }
    if (this.pos.y < world.killY) { this.place(this.safe); ev.push('fall'); }

    // ---- Blickrichtung ----
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (this.mode === 'ground' && hs > 2 && (this.stride += hs * dt) > 2.5) { this.stride = 0; sfx('step', world.id); }
    let targetYaw = this.yaw;
    if (this.breathing) targetYaw = cam.yaw;
    else if (hs > 1 && !this.atk) targetYaw = Math.atan2(this.vel.x, this.vel.z);
    let dy = targetYaw - this.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    this.yaw += dy * Math.min(1, dt * 12);
    this.bank += ((this.mode === 'fly' || this.mode === 'glide' ? -dy * 1.2 : 0) - this.bank) * Math.min(1, dt * 4);
    this.pitch = this.mode === 'fly' ? THREE.MathUtils.clamp(-this.vel.y / 25, -0.6, 0.6) : 0;

    // ---- Atem (nicht während Nahkampf) ----
    if (this.glutLeer && (!input.breath || this.glut > 45) && this.glut > 25) this.glutLeer = false;
    const wasBreath = this.breathing;
    this.breathing = input.breath && !this.atk && !this.glutLeer && this.dodgeT <= 0;
    if (this.breathing) { this.glut -= dt * (GLUT[el] || 30); this.glutWait = 0.45; if (this.glut <= 0) { this.glut = 0; this.glutLeer = true; this.breathing = false; if (wasBreath) sfx('empty'); } }
    else if ((this.glutWait -= dt) <= 0) this.glut = Math.min(100, this.glut + dt * 42);
    this.breathT -= dt;
    if (this.breathing && this.breathT <= 0) {
      const e = ELEM[el]; this.breathT = e.rate;
      const origin = new THREE.Vector3(); this.dragon.mouth.getWorldPosition(origin);
      const dir = new THREE.Vector3(Math.sin(cam.yaw) * Math.cos(cam.pitch), -Math.sin(cam.pitch) + 0.08, Math.cos(cam.yaw) * Math.cos(cam.pitch)).normalize();
      hooks.aim && hooks.aim(origin, dir);
      hooks.emitBreath(origin, dir, el);
      sfx(e.sound);
    }

    // ---- Darstellung ----
    const shown = this.dodgeT > 0 ? 'air' : this.charging && this.mode !== 'fly' ? 'ram' : this.mode;
    this.dragon.group.position.copy(this.pos);
    this.dragon.group.rotation.y = this.yaw;
    this.dragon.update(dt, { mode: shown, move: Math.min(1, hs / WALK), breathing: this.breathing, bank: this.dodgeT > 0 ? -this.side * 0.9 : this.bank, pitch: this.pitch, ...this.animState() });
    this.dragon.group.visible = this.invuln <= 0 || Math.floor(this.invuln * 12) % 2 === 0;
    this.shadow.position.set(this.pos.x, gNow + 0.05, this.pos.z);
    const hgt = this.pos.y - gNow; this.shadow.material.opacity = Math.max(0, 0.3 - hgt * 0.02); this.shadow.scale.setScalar(1 + hgt * 0.03);
    return ev;
  }

  animState() {
    if (this.atk === 'pound' || this.atk === 'poundEnd') return { anim: 'pound', animT: this.atk === 'pound' ? this.atkT : 0 };
    if (this.atk) return { anim: this.atk, animT: this.atkT / ATTACKS[this.atk].dur };
    if (this.hurtT > 0) return { anim: 'hurt', animT: 1 - this.hurtT / 0.5 };
    return { anim: '', animT: 0 };
  }

  hurt(n = 1) {
    if (this.invuln > 0) return false;
    if (this.dodgeT > -0.05) { if (!this.perfected) { this.perfected = this.justPerfect = true; this.perfect = 2.2; } return false; } // im letzten Moment ausgewichen: Konter bereit
    this.hp -= n; this.invuln = 1.2; this.hurtT = 0.5; this.atk = null; sfx('hurt');
    return true;
  }
  state(elIdx) {
    const r = (v) => Math.round(v * 100) / 100;
    const a = this.animState();
    return [r(this.pos.x), r(this.pos.y), r(this.pos.z), r(this.yaw), MODES.indexOf(this.charging && this.mode !== 'fly' ? 'ram' : this.mode), this.breathing ? elIdx : -1, r(this.bank), r(this.pitch), P_ANIMS.indexOf(a.anim), r(a.animT)];
  }
}
