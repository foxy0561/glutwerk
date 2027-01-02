// Wetter je Welt: zieht langsam auf, bleibt eine Weile und zieht wieder ab. Nur Stimmung, kein Einfluss auf den Kampf.
// Der Ablauf hängt an der Uhrzeit, darum sehen alle im Raum dasselbe Wetter, ohne dass etwas gesendet wird.
import * as THREE from 'three';

// n: Teilchen, box: halbe Kantenlängen um die Kamera, vel: m/s, len: Strichlänge (0 = Flocke), size: Größe der Flocke
// fog: Farbe und Anteil von Nah/Fern, sky: oben/unten, sun/hemi: Resthelligkeit, loop: Klang [Name, Lautstärke, Tempo]
export const WEATHER = {
  hub: { n: 46, box: [46, 9, 46], vel: [1.6, 0, 0.7], len: 0, size: 15, color: '#f6dccb', alpha: 0.11, fog: ['#dcb6ac', 0.55, 0.75], sky: ['#54598f', '#e8b7a4'], sun: 0.75, hemi: 1, loop: null },
  forest: { n: 2200, box: [20, 13, 20], vel: [1.5, -21, 0.8], len: 0.75, color: '#dff2f4', alpha: 0.42, fog: ['#7f9f8c', 0.8, 0.85], sky: ['#3d5a5c', '#a9c0b0'], sun: 0.45, hemi: 0.95, loop: ['regen', 0.3, 1] },
  lava: { n: 1300, box: [26, 15, 26], vel: [1.4, -2.4, 0.9], len: 0, size: 0.14, color: '#7d7270', alpha: 0.85, fog: ['#5a302a', 0.85, 0.85], sky: ['#1c1013', '#a84a2c'], sun: 0.75, hemi: 1, loop: ['l_wind', 0.16, 0.7] },
  ice: { n: 3000, box: [22, 13, 22], vel: [10, -4.5, 3], len: 0, size: 0.17, color: '#ffffff', alpha: 0.9, fog: ['#b4cbdc', 0.6, 0.75], sky: ['#587296', '#c6d9e6'], sun: 0.55, hemi: 1, loop: ['l_wind', 0.5, 1.45] },
  cloud: { n: 2000, box: [22, 14, 22], vel: [6, -19, 2], len: 0.7, color: '#e6f0ff', alpha: 0.5, fog: ['#a3b2cc', 0.75, 0.85], sky: ['#35507f', '#bcc6d8'], sun: 0.5, hemi: 0.95, loop: ['regen', 0.22, 1.15], thunder: true },
};

// Ablauf in Sekunden: klar, aufziehen, Wetter, abziehen
const CLEAR = 120, RISE = 20, STAY = 80, FALL = 30, CYCLE = CLEAR + RISE + STAY + FALL;
const SHIFT = { hub: 0, forest: 110, lava: 60, ice: 170, cloud: 20 };
export function strengthAt(id, sec) {
  const s = (sec + (SHIFT[id] || 0)) % CYCLE;
  if (s < CLEAR) return 0;
  if (s < CLEAR + RISE) return (s - CLEAR) / RISE;
  if (s < CLEAR + RISE + STAY) return 1;
  return 1 - (s - CLEAR - RISE - STAY) / FALL;
}

// Blitzlicht nur, wenn nichts dagegen spricht
const calm = () => document.documentElement.classList.contains('gw-calm') || localStorage.getItem('glutwerk-calm') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;

// Die Grafikkarte bewegt die Teilchen: Jedes wandert in einem Kasten um die Kamera im Kreis
const VERT = `attribute vec2 aR; uniform vec3 uOff, uBox, uTail; uniform float uS, uSize, uH; varying float vA;
  void main(){
    vec3 p = mod(position + uOff - cameraPosition + uBox, uBox * 2.0) - uBox;
    vec3 q = abs(p) / uBox;
    vA = step(aR.x, uS) * smoothstep(1.0, 0.75, max(q.x, max(q.y, q.z)));
    vec4 mv = viewMatrix * vec4(p + cameraPosition + uTail * aR.y, 1.0);
    vA *= smoothstep(0.8, 2.5 + uSize * 0.5, -mv.z);
    gl_PointSize = min(uH, uSize * (0.6 + aR.x * 0.8) * uH * projectionMatrix[1][1] / max(0.1, -mv.z));
    gl_Position = projectionMatrix * mv;
  }`;
const FRAG = (dot) => `uniform vec3 uColor; uniform float uAlpha; varying float vA;
  void main(){ float a = vA * uAlpha; ${dot ? 'a *= smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5));' : ''}
    if (a < 0.004) discard; gl_FragColor = vec4(uColor, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class Weather {
  constructor(scene) { this.scene = scene; this.mesh = null; this.W = null; this.s = 0; this.force = null; this.flash = 0; this.next = 9; }
  target() { return this.force ?? (this.W ? strengthAt(this.id, Date.now() / 1000) : 0); }
  // Nach jedem Weltwechsel: world liefert Licht und Himmel, scene.fog ist schon gesetzt
  set(world, quality) {
    if (this.mesh) { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh = null; }
    const W = this.W = WEATHER[world.id] || null; this.id = world.id; this.world = world; this.flash = 0; this.next = 9; this.s = this.target();
    if (!W) return;
    const n = Math.round(W.n * (quality === 'high' ? 1 : 0.5)), v = W.len ? 2 : 1;
    const pos = new Float32Array(n * v * 3), rnd = new Float32Array(n * v * 2);
    for (let i = 0; i < n; i++) {
      const p = W.box.map((b) => (Math.random() * 2 - 1) * b), r = Math.random();
      for (let k = 0; k < v; k++) { pos.set(p, (i * v + k) * 3); rnd[(i * v + k) * 2] = r; rnd[(i * v + k) * 2 + 1] = k; }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aR', new THREE.BufferAttribute(rnd, 2));
    const vel = new THREE.Vector3(...W.vel);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG(!W.len), transparent: true, depthWrite: false,
      uniforms: { uOff: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(...W.box) }, uTail: { value: vel.clone().setLength(W.len) }, uS: { value: 0 }, uSize: { value: W.size || 0 }, uH: { value: 400 }, uColor: { value: new THREE.Color(W.color) }, uAlpha: { value: W.alpha } },
    });
    this.mesh = W.len ? new THREE.LineSegments(geo, mat) : new THREE.Points(geo, mat);
    this.mesh.frustumCulled = false; this.scene.add(this.mesh); this.vel = vel;
    const d = world.def, c = (x) => new THREE.Color(x);
    this.base = { fog: c(d.fog[0]), near: d.fog[1], far: d.fog[2], top: c(d.sky[0]), bottom: c(d.sky[1]), sun: world.sun.intensity, hemi: world.hemi.intensity };
    this.to = { fog: c(W.fog[0]), top: c(W.sky[0]), bottom: c(W.sky[1]) };
    this.apply();
  }
  apply() {
    const { base: B, to: T, W, s } = this, { lerp } = THREE.MathUtils, fog = this.scene.fog, sky = this.world.sky.material.uniforms;
    fog.color.lerpColors(B.fog, T.fog, s); fog.near = B.near * lerp(1, W.fog[1], s); fog.far = B.far * lerp(1, W.fog[2], s);
    if (this.scene.background) this.scene.background.copy(fog.color);
    sky.top.value.lerpColors(B.top, T.top, s); sky.bottom.value.lerpColors(B.bottom, T.bottom, s);
    this.world.sun.intensity = B.sun * lerp(1, W.sun, s);
    this.world.hemi.intensity = B.hemi * lerp(1, W.hemi, s) * (1 + this.flash * 0.9);
    this.mesh.visible = s > 0.01; this.mesh.material.uniforms.uS.value = s;
  }
  // onThunder(): Donner spielen. quiet = Bosskampf, dann kein fernes Gewitter, das mit Angriffen verwechselt wird
  update(dt, height, quiet, onThunder) {
    if (!this.W) return;
    const d = this.target() - this.s; this.s += Math.sign(d) * Math.min(Math.abs(d), dt * 0.12);
    const u = this.mesh.material.uniforms, o = u.uOff.value; u.uH.value = height / 2;
    o.addScaledVector(this.vel, dt);
    for (const a of ['x', 'y', 'z']) o[a] %= u.uBox.value[a] * 2; // bleibt klein und damit genau
    this.flash = Math.max(0, this.flash - dt * 2.5);
    if (this.W.thunder && this.s > 0.7 && !quiet && (this.next -= dt) <= 0) { this.next = 11 + Math.random() * 14; if (!calm()) this.flash = 1; onThunder(); }
    this.apply();
  }
}
