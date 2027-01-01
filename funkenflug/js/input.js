// Gemeinsamer Eingabezustand aus Tastatur+Maus, Gamepad und Touch.
export const input = {
  mx: 0, my: 0,          // Bewegung -1..1 (my>0 = vorwärts)
  cx: 0, cy: 0,          // Kamera-Delta dieses Frames
  jump: false, breath: false, descend: false,       // gehalten
  jumpP: false, attackP: false, ramP: false, flyP: false, elemP: false, pauseP: false, // in diesem Frame gedrückt
  touch: false, locked: false, enabled: true,
};

const keys = new Set();
const pressedQueue = new Set();
let mouseDX = 0, mouseDY = 0, mouseR = false, wheel = 0;
const canvas = document.getElementById('c');

// ---------- Maus fangen ----------
// Beim Fangen verschluckt der Browser (auch im PC-Launcher) das erste Esc und gibt nur die Maus frei.
// Verliert das Spiel die Maus, ohne sie selbst loszulassen, zählt das deshalb wie ein Druck auf Esc.
let want = false, self = false, lostAt = -1e9, escAt = -1e9, wantAt = 0;
export function lockMouse() {
  if (input.touch || input.locked) return;
  if (!want) wantAt = performance.now();
  want = true;
  try { const p = canvas.requestPointerLock && canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* braucht erst Klick oder Taste */ }
}
export function freeMouse() { want = false; if (document.pointerLockElement) { self = true; document.exitPointerLock(); } }
// Maus gewünscht, aber noch frei: kurzer Hinweis
export const mouseWaiting = () => want && !input.locked && !input.touch && performance.now() - wantAt > 400 && performance.now() - wantAt < 6000;

addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Escape') { const now = performance.now(); if (now - lostAt < 400) return; escAt = now; }
  else if (want && !input.locked) lockMouse();
  if (!keys.has(e.code)) pressedQueue.add(e.code);
  keys.add(e.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); mouseR = false; });

canvas.addEventListener('mousedown', (e) => {
  if (input.touch) return;
  if (!input.locked && input.enabled) { lockMouse(); return; }
  if (e.button === 0) pressedQueue.add('Mouse0');
  if (e.button === 2) mouseR = true;
});
addEventListener('mouseup', (e) => { if (e.button === 2) mouseR = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('pointerlockchange', () => {
  const was = input.locked; input.locked = document.pointerLockElement === canvas;
  if (input.locked) { self = false; if (!want) freeMouse(); return; }
  mouseR = false;
  if (was && !self) { want = false; lostAt = performance.now(); if (lostAt - escAt > 400) pressedQueue.add('Escape'); }
  self = false;
});
addEventListener('mousemove', (e) => { if (input.locked) { mouseDX += e.movementX; mouseDY += e.movementY; } });
addEventListener('wheel', (e) => { if (input.locked) wheel += Math.sign(e.deltaY); }, { passive: true });

// ---------- Touch ----------
const touchState = { mx: 0, my: 0, cx: 0, cy: 0, held: {}, pressed: new Set() };
export function setupTouch() {
  input.touch = true; document.body.classList.add('touch');
  const el = document.getElementById('touch');
  el.innerHTML = `<div class="stick"><div class="knob"></div></div>
    <div class="btns">
      <div class="tb" data-b="elem">↻</div><div class="tb" data-b="fly">🪽</div><div class="tb" data-b="descend">⤓</div>
      <div class="tb" data-b="ram">💨</div><div class="tb" data-b="breath">🔥</div><div class="tb" data-b="jump">⤒</div>
      <div></div><div class="tb big" data-b="attack">⚔️</div><div></div>
    </div><button class="tb tpause" data-b="pause">⏸</button>`;
  const stick = el.querySelector('.stick'), knob = el.querySelector('.knob');
  let stickId = null, camId = null, camX = 0, camY = 0;
  stick.addEventListener('touchstart', (e) => { e.preventDefault(); stickId = e.changedTouches[0].identifier; moveStick(e.changedTouches[0]); }, { passive: false });
  function moveStick(tch) {
    const r = stick.getBoundingClientRect();
    let dx = (tch.clientX - r.left - r.width / 2) / (r.width / 2), dy = (tch.clientY - r.top - r.height / 2) / (r.height / 2);
    const len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; }
    touchState.mx = dx; touchState.my = -dy;
    knob.style.transform = `translate(${dx * r.width * 0.32}px,${dy * r.width * 0.32}px)`;
  }
  el.querySelectorAll('.tb').forEach((b) => {
    b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); touchState.held[b.dataset.b] = true; touchState.pressed.add(b.dataset.b); b.classList.add('on'); }, { passive: false });
    const up = (e) => { e.preventDefault(); touchState.held[b.dataset.b] = false; b.classList.remove('on'); };
    b.addEventListener('touchend', up); b.addEventListener('touchcancel', up);
  });
  // Kamera: freie Fläche ziehen
  canvas.addEventListener('touchstart', (e) => { const tc = e.changedTouches[0]; if (camId === null) { camId = tc.identifier; camX = tc.clientX; camY = tc.clientY; } }, { passive: true });
  addEventListener('touchmove', (e) => {
    for (const tc of e.changedTouches) {
      if (tc.identifier === stickId) moveStick(tc);
      else if (tc.identifier === camId) { touchState.cx += (tc.clientX - camX) * 2.2; touchState.cy += (tc.clientY - camY) * 2.2; camX = tc.clientX; camY = tc.clientY; }
    }
  }, { passive: true });
  addEventListener('touchend', (e) => {
    for (const tc of e.changedTouches) {
      if (tc.identifier === stickId) { stickId = null; touchState.mx = touchState.my = 0; knob.style.transform = ''; }
      if (tc.identifier === camId) camId = null;
    }
  });
}

// ---------- Gamepad ----------
const padPrev = {};
function dead(v) { return Math.abs(v) < 0.18 ? 0 : v; }

export function pollInput(dt) {
  const k = (c) => keys.has(c), p = (c) => pressedQueue.has(c);
  let mx = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0);
  let my = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0);
  let cx = mouseDX, cy = mouseDY;
  let jump = k('Space'), breath = k('KeyE') || mouseR, descend = k('KeyC') || k('ControlLeft'), ram = k('ShiftLeft') || k('ShiftRight');
  let jumpP = p('Space'), attackP = p('Mouse0') || p('KeyJ') || p('KeyR'), ramP = p('ShiftLeft') || p('ShiftRight'), flyP = p('KeyF'),
    elemP = p('KeyQ') || wheel !== 0, pauseP = p('Escape') || p('KeyP');

  for (const gp of (navigator.getGamepads ? navigator.getGamepads() : [])) {
    if (!gp || !gp.connected) continue;
    const b = (i) => gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5);
    const bp = (i) => b(i) && !padPrev[gp.index + ':' + i];
    mx += dead(gp.axes[0] || 0); my -= dead(gp.axes[1] || 0);
    cx += dead(gp.axes[2] || 0) * 900 * dt; cy += dead(gp.axes[3] || 0) * 600 * dt;
    jump = jump || b(0); breath = breath || b(7) || b(4); descend = descend || b(6); ram = ram || b(1);
    jumpP = jumpP || bp(0); attackP = attackP || bp(2); ramP = ramP || bp(1); elemP = elemP || bp(3); flyP = flyP || bp(5); pauseP = pauseP || bp(9);
    for (let i = 0; i < gp.buttons.length; i++) padPrev[gp.index + ':' + i] = b(i);
  }
  if (input.touch) {
    mx += touchState.mx; my += touchState.my; cx += touchState.cx; cy += touchState.cy;
    const h = touchState.held, tp = touchState.pressed;
    jump = jump || !!h.jump; breath = breath || !!h.breath; descend = descend || !!h.descend; ram = ram || !!h.ram;
    jumpP = jumpP || tp.has('jump'); attackP = attackP || tp.has('attack'); ramP = ramP || tp.has('ram'); flyP = flyP || tp.has('fly'); elemP = elemP || tp.has('elem'); pauseP = pauseP || tp.has('pause');
    touchState.cx = touchState.cy = 0; tp.clear();
  }
  const len = Math.hypot(mx, my); if (len > 1) { mx /= len; my /= len; }
  Object.assign(input, { mx, my, cx, cy, jump, breath, descend, ram, jumpP, attackP, ramP, flyP, elemP, pauseP });
  mouseDX = mouseDY = 0; wheel = 0; pressedQueue.clear();
}
