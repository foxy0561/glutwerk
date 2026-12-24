// Grafik: Tone-Mapping, Schatten, Bloom (Leuchten) und Stimmungs-Partikel pro Welt.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function createGfx(renderer, scene, camera, quality) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  let composer = null, bloom = null;
  function setup(q) {
    quality = q;
    renderer.shadowMap.enabled = q === 'high';
    if (q === 'high' && !composer) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.45, 0.55, 0.88);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
    }
  }
  setup(quality);
  return {
    get quality() { return quality; },
    setQuality(q) { setup(q); },
    resize(w, h) { if (composer) { composer.setSize(w, h); composer.setPixelRatio(renderer.getPixelRatio()); } },
    render() { if (quality === 'high' && composer) composer.render(); else renderer.render(scene, camera); },
  };
}

function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

const KINDS = {
  pollen:    { n: 260, color: '#fff2b0', size: 0.25, vel: [0.3, 0.15, 0.2], spread: [40, 14, 40] },
  fireflies: { n: 300, color: '#c8ff6a', size: 0.35, vel: [0.6, 0.3, 0.6], spread: [40, 8, 40], blink: true },
  embers:    { n: 420, color: '#ff8a2a', size: 0.3, vel: [0.4, 2.2, 0.4], spread: [40, 20, 40], rise: true },
  snow:      { n: 700, color: '#ffffff', size: 0.28, vel: [0.6, -2.0, 0.3], spread: [40, 22, 40] },
  wind:      { n: 260, color: '#ffffff', size: 0.2, vel: [9, 0, 2], spread: [50, 20, 50] },
};

// Partikel schweben in einem Kasten um die Kamera und wickeln sich herum
export class Ambient {
  constructor(scene) {
    this.scene = scene; this.points = null; this.tex = dotTexture(); this.t = 0;
  }
  set(kind) {
    if (this.points) { this.scene.remove(this.points); this.points.geometry.dispose(); }
    const K = KINDS[kind]; this.K = K; if (!K) { this.points = null; return; }
    const pos = new Float32Array(K.n * 3), seed = new Float32Array(K.n);
    for (let i = 0; i < K.n; i++) { pos[i * 3] = (Math.random() - 0.5) * K.spread[0] * 2; pos[i * 3 + 1] = (Math.random() - 0.5) * K.spread[1] * 2; pos[i * 3 + 2] = (Math.random() - 0.5) * K.spread[2] * 2; seed[i] = Math.random() * 10; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.seed = seed;
    const mat = new THREE.PointsMaterial({ color: K.color, size: K.size, map: this.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    this.points = new THREE.Points(geo, mat); this.points.frustumCulled = false; this.scene.add(this.points);
  }
  update(dt, center) {
    if (!this.points) return;
    this.t += dt;
    const K = this.K, p = this.points.geometry.attributes.position.array, n = K.n;
    for (let i = 0; i < n; i++) {
      const s = this.seed[i], j = i * 3;
      p[j] += (K.vel[0] + Math.sin(this.t * 0.7 + s) * K.vel[0] * 0.6) * dt;
      p[j + 1] += (K.vel[1] + Math.sin(this.t * 1.1 + s * 2) * 0.3) * dt;
      p[j + 2] += (K.vel[2] + Math.cos(this.t * 0.5 + s) * K.vel[2]) * dt;
      for (let a = 0; a < 3; a++) { const sp = K.spread[a], c = a === 0 ? center.x : a === 1 ? center.y : center.z, d = p[j + a] - c; if (d > sp) p[j + a] -= sp * 2; else if (d < -sp) p[j + a] += sp * 2; }
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    if (K.blink) this.points.material.opacity = 0.65 + Math.sin(this.t * 3) * 0.35;
  }
}
