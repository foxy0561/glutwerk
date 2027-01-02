// Drachen-Editor mit 3D-Vorschau.
import * as THREE from 'three';
import { buildDragon, OPTIONS, COLORS, PALETTE, randomDragon, sanitizeDragon, defaultDragon } from './dragon.js';
import { t } from './i18n.js';

const PREFIX = { pattern: 'p_', horns: 'h_', wings: 'w_', tail: 't_', eyes: 'e_' };
const BREATHS = ['#ff8a1c', '#ff4b2b', '#ffe14b', '#3cd0ff', '#5cff8a', '#b05cff', '#ff5cc8', '#ffffff'];

export function createEditor(onDone) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#241a3d');
  scene.fog = new THREE.Fog('#241a3d', 8, 18);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight('#ffe9d0', '#3a2a5a', 1.6));
  const sun = new THREE.DirectionalLight('#fff2dd', 2.2); sun.position.set(3, 6, 4); scene.add(sun);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.4, 24), new THREE.MeshStandardMaterial({ color: '#4a3a6a', flatShading: true }));
  ped.position.y = -0.2; scene.add(ped);
  const glow = new THREE.Mesh(new THREE.RingGeometry(1.62, 1.75, 40), new THREE.MeshBasicMaterial({ color: '#ffd27a' }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.01; scene.add(glow);

  let cfg = defaultDragon(), dragon = null, spin = 0.6, dist = 7, dragging = false, lastX = 0, firstTime = false;
  const el = document.getElementById('editor');

  function rebuild() {
    if (dragon) { scene.remove(dragon.group); dragon.dispose(); }
    dragon = buildDragon(cfg); scene.add(dragon.group);
  }

  function render() {
    const opt = (k) => `<div class="opt"><div class="lbl">${t('o_' + k)}</div><div class="chips">${OPTIONS[k].map((v) =>
      `<span class="chip ${cfg[k] === v ? 'on' : ''}" data-k="${k}" data-v="${v}">${t(PREFIX[k] + v)}</span>`).join('')}</div></div>`;
    const col = (k) => {
      const pal = k === 'breath' ? BREATHS : PALETTE;
      return `<div class="opt"><div class="lbl">${t('o_' + k)}</div><div class="swatches">${pal.map((c) =>
        `<span class="sw ${cfg[k] === c ? 'on' : ''}" style="background:${c}" data-c="${k}" data-v="${c}"></span>`).join('')}
        <input type="color" value="${cfg[k]}" data-cc="${k}" aria-label="${t('o_' + k)}"></div></div>`;
    };
    el.innerHTML = `<div class="panel"><h2>${t('editor')}</h2>
      ${col('body')}${opt('pattern')}${col('accent')}${opt('horns')}${opt('wings')}${col('wing')}${opt('tail')}${opt('eyes')}${col('eye')}${col('breath')}
      </div><div class="actions"><button class="ghost" id="edRand">${t('randomize')}</button><button id="edDone">${t('done')}</button></div>`;
    el.querySelectorAll('.chip').forEach((c) => c.onclick = () => { cfg[c.dataset.k] = c.dataset.v; changed(); });
    el.querySelectorAll('.sw').forEach((c) => c.onclick = () => { cfg[c.dataset.c] = c.dataset.v; changed(); });
    el.querySelectorAll('input[type=color]').forEach((c) => c.oninput = () => { cfg[c.dataset.cc] = c.value; rebuild(); });
    el.querySelector('#edRand').onclick = () => { cfg = randomDragon(); changed(); };
    el.querySelector('#edDone').onclick = () => onDone(sanitizeDragon(cfg));
  }
  function changed() { const scroll = el.querySelector('.panel')?.scrollTop || 0; rebuild(); render(); el.querySelector('.panel').scrollTop = scroll; }

  // Vorschau drehen (linker Bereich ziehen)
  el.addEventListener('pointerdown', (e) => { if (e.target === el) { dragging = true; lastX = e.clientX; } });
  window.addEventListener('pointermove', (e) => { if (dragging) { spin += (e.clientX - lastX) * 0.01; lastX = e.clientX; } });
  window.addEventListener('pointerup', () => dragging = false);

  let time = 0;
  return {
    scene, camera,
    open(current) { cfg = sanitizeDragon(current || randomDragon()); firstTime = !current; rebuild(); render(); el.classList.add('show'); },
    close() { el.classList.remove('show'); },
    resize(w, h) {
      camera.aspect = w / h; camera.updateProjectionMatrix();
      // Drache links neben das Panel schieben (Desktop) bzw. nach oben (Handy)
      const narrow = w < 700; dist = narrow ? 11 : 7; // am Handy weiter weg, damit die Flügel ins Bild passen
      camera.setViewOffset(w, h, narrow ? 0 : Math.min(420, w) / 2, narrow ? h * 0.27 : 0, w, h);
    },
    update(dt) {
      time += dt;
      if (!dragging) spin += dt * 0.35;
      camera.position.set(Math.sin(spin) * dist, dist * 0.4, Math.cos(spin) * dist);
      camera.lookAt(0, 0.9, 0);
      if (dragon) dragon.update(dt, { mode: Math.sin(time * 0.5) > 0.6 ? 'fly' : 'ground', move: 0 });
    },
  };
}
