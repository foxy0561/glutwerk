// Funkenflug – Start, Bildschirme, Spielschleife, Ereignisse und Mehrspieler-Sitzung.
import * as THREE from 'three';
import { t, toggleLang } from './i18n.js';
import { save, persist, randomNick, slot, SLOTS, slotInfo, useSlot, newGame, deleteSlot, freeSlot } from './save.js';
import { TUT_STEPS, stepText } from './tutorial.js';
import { createEditor } from './editor.js';
import { input, pollInput, setupTouch, lockMouse, freeMouse, mouseWaiting } from './input.js';
import { buildWorld, WORLDS, WORLD_ORDER, ELEMENTS, ELEMENT_ICON, WORLD_ICON } from './worlds.js';
import { Player, MODES, P_ANIMS } from './player.js';
import { FX, ELEM } from './breath.js';
import { Enemies } from './enemies.js';
import { buildDragon, sanitizeDragon } from './dragon.js';
import { createTransport, randomCode, cleanCode, MAX_PLAYERS } from './net.js';
import { ACH, checkAchievements } from './achievements.js';
import { sfx, unlockAudio, setVolumes, setListener, updateAmbience, updateWeatherSound, audio } from './audio.js';
import { updateMusic, musicState } from './music.js';
import { createGfx, Ambient } from './gfx.js';
import { Weather } from './weather.js';
import { Hazards } from './hazards.js';
import { INTRO, OUTRO, BOSS_TEXT, PHASE_TEXT, mentorLine, buildMentor, Cutscene } from './story.js';
import { getLang } from './i18n.js';
import { sightDist, freeDist } from './sight.js';
import { UPGRADES, level, wallet, nextCost, canBuy, buy, maxHearts, breathPower, clawPower, airClaws } from './upgrades.js';

// Schaden pro Atem-Geschoss (Feuer trifft oft, Erde selten aber stark)
const BREATH_DMG = { fire: 0.3, ice: 0.25, lightning: 1.5, earth: 2.5 };

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const NET_KIND = params.get('net') === 'local' ? 'local' : 'peer';
const isTouch = matchMedia('(pointer: coarse)').matches || params.has('touch');

const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 1500);
const fx = new FX(scene);
if (!save.settings.quality) save.settings.quality = isTouch ? 'low' : 'high';
const gfx = createGfx(renderer, scene, camera, save.settings.quality);
const ambient = new Ambient(scene);
const weather = new Weather(scene);
const hazards = new Hazards(scene, fx);
const cutscene = new Cutscene($('story'));
let hitStop = 0, slowmo = 0, pauseWish = false, shake = 0, combo = 0, comboT = 0, mentor = null, mentorN = 0, mentorNear = false;
const enemies = new Enemies(scene, fx);
const editor = createEditor(onEditorDone);

let screen = 'loading', editorReturn = 'title', paused = false;
let world = null, player = null, elIdx = 0;
const cam = { yaw: Math.PI, pitch: 0.28, dist: 7.5, idle: 0, free: 1, lift: 0 };
const pending = new Set();
let travelCd = 2, hurtFlash = 0, saveT = 0, sendT = 0, esT = 0, ramHits = new Map(), ramCounted = false, remoteBreathT = 0;

// ---------- Sitzung ----------
const sess = { role: 'solo', code: null, transport: null, slot: 0, conns: new Map(), hostConn: null, sig: 0 };
const remotes = new Map(); // slot -> Mitspieler
const startWorld = () => (WORLDS[save.world] ? save.world : 'hub');
let trav = null; const tut = { step: 0 };
const isHost = () => sess.role !== 'guest';

// ---------- UI-Helfer ----------
function toast(text, ms = 2600) {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = text;
  $('toasts').appendChild(d); setTimeout(() => d.remove(), ms);
  while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
}
function showScreen(id) {
  for (const s of ['loading', 'title', 'editor', 'pause']) $(s).classList.toggle('show', s === id);
}
function achCheck() { for (const a of checkAchievements(save)) { toast(t('ach_unlocked', { n: a.icon + ' ' + a[document.documentElement.lang] })); sfx('win'); } persist(); }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vec = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const cleanNick = (n) => String(n || '').replace(/[^\p{L}\p{N}\- ]/gu, '').slice(0, 24) || '???';

// ---------- Titel ----------
function renderTitle(view = 'main', status = '') {
  const el = $('title');
  const nick = `<div class="nick">🐲 ${esc(save.nick)} <button class="small ghost" id="tNick" title="🎲">🎲</button></div>`;
  const corner = `<div class="corner"><button class="small ghost" id="tLang">${t('lang')}</button></div>`;
  if (view === 'main') {
    const cur = slotInfo(slot), any = [1, 2, 3].some((k) => slotInfo(k));
    el.innerHTML = `${nick}${corner}<h1>Funkenflug</h1><div class="sub">${t('sub')}</div>
      <div class="col">${cur ? `<button id="tCont">${t('cont')} <small>🔱${cur.sigils.length} · 💎${wallet(cur)}</small></button>` : ''}
      <button id="tNew" class="${cur ? 'ghost' : ''}">${t('newGame')}</button>
      ${any ? `<button class="ghost" id="tLoad">${t('load')}</button>` : ''}
      <button class="ghost" id="tFriends">${t('together')}</button><button class="ghost" id="tEdit">${t('editDragon')}</button><button class="ghost" id="tQuit">${t('quit')}</button></div>`;
    if (cur) $('tCont').onclick = () => withDragon(startSolo);
    $('tNew').onclick = () => { const f = freeSlot(); if (f) beginNew(f); else renderTitle('slots', { mode: 'overwrite' }); };
    if (any) $('tLoad').onclick = () => renderTitle('slots', { mode: 'load' });
    $('tFriends').onclick = () => renderTitle('friends');
    $('tEdit').onclick = () => openEditor('title');
    $('tQuit').onclick = () => { if (window.GlutwerkBeenden) window.GlutwerkBeenden.beenden(); };
  } else if (view === 'slots') {
    const mode = status.mode;
    let rows = '';
    for (let k = 1; k <= SLOTS; k++) {
      const info = slotInfo(k);
      const label = info && mode === 'overwrite' && status.confirm === k ? `${t('slot')} ${k} · ${t('sureNew')}` : info ? `<span class="sdot" style="background:${esc(info.dragon ? info.dragon.body : '#888')}"></span>${t('slot')} ${k} · 🔱${info.sigils.length} · 💎${wallet(info)} · ${WORLD_ICON[info.world] || '🥚'} <small>${info.savedAt ? new Date(info.savedAt).toLocaleDateString() : ''}</small>`
        : `${t('slot')} ${k} <small>${t('empty')}</small>`;
      rows += `<div class="row"><button class="slotbtn ${k === slot && info ? '' : 'ghost'}" data-n="${k}">${label}</button>${info && mode === 'load' ? `<button class="small ghost sdel" data-n="${k}">${status.confirm === k ? t('sure') : t('del')}</button>` : ''}</div>`;
    }
    el.innerHTML = `${nick}${corner}<h1>Funkenflug</h1><div class="sub">${mode === 'overwrite' ? t('overwrite') : t('load')}</div>
      <div class="col">${rows}<button class="ghost" id="tBack">${t('back')}</button></div>`;
    el.querySelectorAll('.slotbtn').forEach((b) => b.onclick = () => {
      const k = Number(b.dataset.n), info = slotInfo(k);
      if (mode === 'load' && info) { useSlot(k); afterSlotChange(); withDragon(startSolo); }
      else if (info && status.confirm !== k) renderTitle('slots', { mode, confirm: k });
      else beginNew(k);
    });
    el.querySelectorAll('.sdel').forEach((b) => b.onclick = () => {
      const k = Number(b.dataset.n);
      if (status.confirm !== k) { renderTitle('slots', { mode, confirm: k }); return; }
      deleteSlot(k);
      if (k === slot) { const d = save.dragon, nk = save.nick; useSlot(k); save.dragon = d; save.nick = nk; }
      renderTitle([1, 2, 3].some((q) => slotInfo(q)) ? 'slots' : 'main', { mode });
    });
    $('tBack').onclick = () => renderTitle('main');
  } else {
    el.innerHTML = `${nick}${corner}<h1>Funkenflug</h1><div class="sub">👥 1–${MAX_PLAYERS}</div>
      <div class="col"><button id="tHost">${t('host')}</button>
      <div class="row"><input id="tCode" maxlength="8" placeholder="${t('code')}" value="${esc(status && status.code || '')}" autocomplete="off"><button id="tJoin">${t('join')}</button></div>
      <div style="min-height:24px;text-align:center" id="tStatus">${esc(status && status.msg || '')}</div>
      <button class="ghost" id="tBack">${t('back')}</button></div>`;
    $('tHost').onclick = () => withDragon(() => { markStarted(); startHosting(true); });
    $('tJoin').onclick = () => { const c = cleanCode($('tCode').value); if (c) withDragon(() => { markStarted(); startJoin(c); }); };
    $('tCode').onkeydown = (e) => { if (e.key === 'Enter') $('tJoin').click(); };
    $('tBack').onclick = () => renderTitle('main');
  }
  $('tLang').onclick = () => { toggleLang(); renderTitle(view, status); };
  $('tNick').onclick = () => { save.nick = randomNick(); persist(); renderTitle(view, status); };
}
// Neues Spiel: Platz vorbereiten, dann Drachen-Editor, dann Übung (Glutnest)
function beginNew(k) { newGame(k); afterSlotChange(); pendingAfterEditor = startSolo; openEditor('title'); }
function afterSlotChange() { elIdx = 0; if (player) player.setDragon(save.dragon); }
// Mit Freunden spielen zählt als begonnenes Spiel (ohne Übung)
function markStarted() { if (!save.started) { save.started = true; save.tutorialDone = true; save.seenIntro = true; persist(true); } }
function withDragon(fn) { unlockAudio(); if (!save.dragon) { pendingAfterEditor = fn; openEditor('title'); } else fn(); }
let pendingAfterEditor = null;

// ---------- Editor ----------
function openEditor(ret) {
  editorReturn = ret; screen = 'editor'; freeMouse();
  showScreen('editor'); $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
  editor.open(save.dragon); onResize();
}
function onEditorDone(cfg) {
  save.dragon = cfg; persist(true); editor.close();
  if (player) player.setDragon(cfg);
  netSendDragon();
  if (editorReturn === 'game') { enterGame(); return; }
  screen = 'title'; showScreen('title'); renderTitle();
  if (pendingAfterEditor) { const f = pendingAfterEditor; pendingAfterEditor = null; f(); }
}

// ---------- Spiel starten ----------
function enterGame() {
  screen = 'game'; paused = false; pauseWish = false; showScreen(null); lockMouse();
  $('hud').classList.remove('hidden');
  if (isTouch) $('touch').classList.remove('hidden');
  if (!player) { player = new Player(save.dragon, scene); applyUpgrades(); player.hp = player.maxHp; }
  player.shadow.visible = true;
  if (!world) loadWorld('hub');
  buildHud(); onResize();
}
function applyUpgrades() { player.maxHp = maxHearts(save); player.airMax = airClaws(save); }
function startSolo() {
  sess.role = 'solo'; elIdx = 0;
  if (player) player.setDragon(save.dragon);
  if (!save.started) { save.started = true; persist(true); }
  if (!save.tutorialDone) { enterGame(); loadWorld('nest'); tut.step = 0; showTut(); return; }
  if (!save.seenIntro) { save.seenIntro = true; save.world = 'hub'; persist(true); loadWorld('hub'); playCutscene(INTRO, () => { enterGame(); flyIn(); }); return; }
  enterGame(); loadWorld(startWorld()); flyIn();
}
// Zurück zum Titel (Spielstand bleibt gespeichert)
function toTitle() {
  if (sess.role !== 'solo') leaveRoom();
  persist(true); trav = null; $('fade').style.opacity = 0; freeMouse();
  if (player) { scene.remove(player.dragon.group); player.dragon.dispose(); scene.remove(player.shadow); player = null; }
  screen = 'title'; $('hud').classList.add('hidden'); $('touch').classList.add('hidden'); showTut();
  loadWorld('hub'); showScreen('title'); renderTitle();
}

async function startHosting(fromTitle) {
  if (fromTitle) renderTitle('friends', { msg: t('joining') });
  const tr = createTransport(NET_KIND);
  let code = null;
  for (let i = 0; i < 3 && !code; i++) {
    const c = randomCode();
    try { await tr.startHost(c, onGuestConn); code = c; }
    catch (e) { if (e.message !== 'taken') { toast(t('netErr')); if (fromTitle) renderTitle('friends', { msg: t('netErr') }); return; } }
  }
  if (!code) return;
  Object.assign(sess, { role: 'host', code, transport: tr, slot: 0 }); paused = false;
  if (fromTitle) { enterGame(); loadWorld(startWorld()); flyIn(); }
  history.replaceState(null, '', roomUrl());
  toast(t('roomCode') + ': ' + code, 5000);
  buildHud();
}
function inviteLink() {
  // Auf Glutwerk: Link über die Startseite (gleiches Format wie einladung.js)
  if (location.hostname === 'foxy0561.github.io') return 'https://foxy0561.github.io/glutwerk/?spiel=funkenflug&raum=' + encodeURIComponent(sess.code) + '&von=' + encodeURIComponent(save.nick.slice(0, 20));
  return roomUrl();
}
function roomUrl() {
  const u = new URL(location.href); u.search = '';
  u.searchParams.set('room', sess.code); if (NET_KIND === 'local') u.searchParams.set('net', 'local');
  return u.toString();
}

async function startJoin(code) {
  renderTitle('friends', { code, msg: t('joining') });
  showScreen('title'); screen = 'title';
  const tr = createTransport(NET_KIND);
  try {
    const conn = await tr.joinRoom(code);
    Object.assign(sess, { role: 'guest', code, transport: tr, hostConn: conn });
    conn.onData = onHostMsg;
    conn.onClose = () => { if (sess.hostConn !== conn) return; toast(t('hostLeft'), 4000); leaveRoom(); };
    conn.send({ t: 'hello', nick: save.nick, dragon: save.dragon, sig: save.sigils.length });
  } catch (e) {
    tr.destroy();
    renderTitle('friends', { code, msg: t(e.message === 'noRoom' ? 'noRoom' : 'netErr') });
  }
}

function leaveRoom() {
  const wasGuest = sess.role === 'guest', tr = sess.transport;
  for (const s of [...remotes.keys()]) removeRemote(s);
  // Erst abmelden, dann trennen: sonst meldet das eigene Schließen "Gastgeber ist weg"
  Object.assign(sess, { role: 'solo', code: null, transport: null, slot: 0, hostConn: null, sig: 0 }); sess.conns.clear();
  if (tr) tr.destroy();
  history.replaceState(null, '', location.pathname + (NET_KIND === 'local' ? '?net=local' : ''));
  if (wasGuest && screen !== 'title') loadWorld('hub');
  buildHud();
}

// ---------- Host: Gäste ----------
function onGuestConn(conn) {
  conn.onData = (m) => {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello' && conn.slot === undefined) {
      let slot = 0; for (let s = 1; s < MAX_PLAYERS; s++) if (!sess.conns.has(s)) { slot = s; break; }
      if (!slot) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 300); return; }
      conn.slot = slot; sess.conns.set(slot, conn);
      const r = addRemote(slot, cleanNick(m.nick), sanitizeDragon(m.dragon));
      r.sig = Math.min(4, Number(m.sig) || 0);
      const players = [{ slot: 0, nick: save.nick, dragon: save.dragon }];
      for (const [s, o] of remotes) if (s !== slot) players.push({ slot: s, nick: o.nick, dragon: o.cfg });
      conn.send({ t: 'welcome', slot, world: world.id, state: worldState(world.id), players });
      broadcast({ t: 'join', p: { slot, nick: r.nick, dragon: r.cfg } }, slot);
      onJoinedPlayer(r);
      return;
    }
    if (conn.slot === undefined) return;
    const r = remotes.get(conn.slot); if (!r) return;
    if (m.t === 'ps' && Array.isArray(m.s)) setRemoteState(r, m.s);
    else if (m.t === 'act' && m.act) hostAction(m.act, conn.slot);
    else if (m.t === 'dragon') { r.cfg = sanitizeDragon(m.dragon); rebuildRemote(r); broadcast({ t: 'dragon', slot: conn.slot, dragon: r.cfg }, conn.slot); }
    else if (m.t === 'sig') r.sig = Math.min(4, Number(m.sig) || 0);
  };
  conn.onClose = () => {
    if (conn.slot === undefined) return;
    sess.conns.delete(conn.slot);
    const r = remotes.get(conn.slot); if (r) toast(t('left', { n: r.nick }));
    removeRemote(conn.slot); broadcast({ t: 'leave', slot: conn.slot });
  };
}
function broadcast(msg, except) { for (const [s, c] of sess.conns) if (s !== except) c.send(msg); }
function onJoinedPlayer(r) {
  toast(t('joined', { n: r.nick })); sfx('join');
  save.stats.coop = Math.max(save.stats.coop, remotes.size); achCheck(); buildHud();
}

// ---------- Gast: Nachrichten vom Host ----------
function onHostMsg(m) {
  if (!m || typeof m !== 'object') return;
  switch (m.t) {
    case 'welcome':
      sess.slot = m.slot;
      for (const p of m.players || []) addRemote(p.slot, cleanNick(p.nick), sanitizeDragon(p.dragon));
      enterGame(); loadWorld(m.world, m.state);
      history.replaceState(null, '', roomUrl());
      save.stats.coop = Math.max(save.stats.coop, remotes.size); achCheck(); sfx('join');
      break;
    case 'full': toast(t('full'), 4000); leaveRoom(); renderTitle('friends', { msg: t('full') }); break;
    case 'join': { const r = addRemote(m.p.slot, cleanNick(m.p.nick), sanitizeDragon(m.p.dragon)); onJoinedPlayer(r); break; }
    case 'leave': { const r = remotes.get(m.slot); if (r) toast(t('left', { n: r.nick })); removeRemote(m.slot); buildHud(); break; }
    case 'pss': sess.sig = Math.min(4, Number(m.sig) || 0); for (const row of m.l || []) { if (row[0] === sess.slot) continue; const r = remotes.get(row[0]); if (r) setRemoteState(r, row.slice(1)); } break;
    case 'es': if (world && (!m.w || m.w === world.id) && Array.isArray(m.l)) enemies.applySnapshot(m.l); break;
    case 'ev': if (m.ev) applyEvent(m.ev); break;
    case 'dragon': { const r = remotes.get(m.slot); if (r) { r.cfg = sanitizeDragon(m.dragon); rebuildRemote(r); } break; }
  }
}
function netSendDragon() {
  if (sess.role === 'guest') sess.hostConn.send({ t: 'dragon', dragon: save.dragon });
  else if (sess.role === 'host') broadcast({ t: 'dragon', slot: 0, dragon: save.dragon });
}

// ---------- Mitspieler-Darstellung ----------
function makeLabel(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); g.font = 'bold 30px Trebuchet MS, sans-serif'; g.textAlign = 'center';
  g.fillStyle = '#000a'; g.beginPath(); g.roundRect(8, 8, 240, 48, 20); g.fill();
  g.fillStyle = color; g.fillText(text, 128, 43);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(3, 0.75, 1); s.renderOrder = 10; return s;
}
function addRemote(slot, nick, cfg) {
  if (remotes.has(slot)) removeRemote(slot);
  const r = { slot, nick, cfg, pos: new THREE.Vector3(0, -100, 0), target: new THREE.Vector3(0, -100, 0), yaw: 0, tyaw: 0, mode: 'ground', el: -1, bank: 0, pitch: 0, anim: 0, animT: 0, sig: 0, seen: false };
  rebuildRemote(r); remotes.set(slot, r); return r;
}
function rebuildRemote(r) {
  if (r.dragon) { scene.remove(r.dragon.group); r.dragon.dispose(); }
  r.dragon = buildDragon(r.cfg);
  if (!r.label) r.label = makeLabel(r.nick, '#ffffff');
  r.dragon.group.add(r.label); r.label.position.y = 2.6;
  scene.add(r.dragon.group);
}
function removeRemote(slot) { const r = remotes.get(slot); if (!r) return; scene.remove(r.dragon.group); r.dragon.dispose(); remotes.delete(slot); }
function setRemoteState(r, s) {
  if (s.length < 8 || s.some((v) => typeof v !== 'number' || !isFinite(v))) return;
  r.target.set(s[0], s[1], s[2]); r.tyaw = s[3]; r.mode = MODES[s[4]] || 'ground'; r.el = s[5]; r.bank = s[6]; r.pitch = s[7]; r.anim = s[8] || 0; r.animT = s[9] || 0;
  if (!r.seen) { r.pos.copy(r.target); r.seen = true; }
}
function updateRemotes(dt) {
  remoteBreathT -= dt;
  const emit = remoteBreathT <= 0; if (emit) remoteBreathT = 0.07;
  for (const r of remotes.values()) {
    if (r.pos.distanceTo(r.target) > 20) r.pos.copy(r.target); else r.pos.lerp(r.target, Math.min(1, dt * 12));
    let d = r.tyaw - r.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; r.yaw += d * Math.min(1, dt * 12);
    r.dragon.group.position.copy(r.pos); r.dragon.group.rotation.y = r.yaw;
    if (r.anim) r.animT += dt * 3;
    r.dragon.update(dt, { mode: r.mode, move: r.mode === 'ground' ? 1 : 0.5, breathing: r.el >= 0, bank: r.bank, pitch: r.pitch, anim: P_ANIMS[r.anim] || '', animT: r.animT });
    if (emit && r.el >= 0 && ELEMENTS[r.el]) {
      const o = new THREE.Vector3(); r.dragon.mouth.getWorldPosition(o);
      fx.breath(o, new THREE.Vector3(Math.sin(r.yaw), -0.05, Math.cos(r.yaw)), ELEMENTS[r.el], r.cfg.breath, 'other');
    }
  }
}

// ---------- Weltzustand / Aktionen / Ereignisse ----------
function roomSigils() { let n = Math.max(save.sigils.length, sess.sig); for (const r of remotes.values()) n = Math.max(n, r.sig || 0); return n; }
function worldState(id) {
  const pick = (obj) => { const o = {}; for (const k in obj) if (k.startsWith(id + ':')) o[k] = 1; return o; };
  return {
    collected: pick(save.collected), chests: pick(save.chests), runes: pick(save.runes), broken: pick(save.broken || {}),
    bossDead: id === 'hub' ? !!save.victory : save.sigils.includes(id),
    vorrak: roomSigils() >= 4, hpScale: 1 + 0.5 * remotes.size,
  };
}
function canEnter(to, sig = 0) { return to === 'hub' || Math.max(roomSigils(), sig) >= (WORLDS[to].requires || 0); }

function requestAction(act) {
  if (isHost()) hostAction(act, sess.slot);
  else sess.hostConn.send({ t: 'act', act });
}
function emitEvent(ev) { applyEvent(ev); broadcast({ t: 'ev', ev }); }

function hostAction(a, from) {
  if (!world || typeof a.a !== 'string') return;
  switch (a.a) {
    case 'pick': if (world.crystals.has(a.id)) emitEvent({ e: 'pick', id: a.id }); break;
    case 'chest': { const c = world.chests.get(a.id); if (c && !c.opened) emitEvent({ e: 'chest', id: a.id, n: c.big ? 25 : 10 }); break; }
    case 'rune': { const r = world.runes.find((x) => x.id === a.id); if (r && !r.lit && r.el === a.el) emitEvent({ e: 'rune', id: a.id }); break; }
    case 'hit': {
      const el = ELEMENTS.includes(a.el) ? a.el : null;
      const cl = (v, m) => Math.max(-m, Math.min(m, Number(v) || 0));
      const res = enemies.damage(a.id, { dmg: Math.min(6.5, Math.max(0, Number(a.dmg) || 0)), el, ram: !!a.ram, breaker: !!a.br, kx: cl(a.kx, 20), kz: cl(a.kz, 20), ky: Math.max(0, cl(a.ky, 15)), from });
      if (res === 'kill') {
        const boss = enemies.list.get(a.id).def.boss;
        emitEvent({ e: 'kill', id: a.id });
        if (boss) emitEvent({ e: 'boss', world: world.id });
      }
      break;
    }
    case 'break': if (world.breakables.has(a.id)) emitEvent({ e: 'break', id: a.id }); break;
    case 'travel':
      if (WORLD_ORDER.includes(a.to) && a.to !== world.id && canEnter(a.to, Math.min(4, Number(a.sig) || 0))) emitEvent({ e: 'travel', world: a.to, state: worldState(a.to) });
      break;
  }
}

function applyEvent(ev) {
  if (!world) return;
  switch (ev.e) {
    case 'pick': {
      const m = world.removeCrystal(ev.id); pending.delete(ev.id);
      if (m) { const v = m.userData.value || 1; fx.burst(m.position, world.def.crystal, v > 1 ? 24 : 10, 5); sfx('gem'); save.crystals += v; save.collected[ev.id] = 1; achCheck(); }
      break;
    }
    case 'chest': {
      const c = world.openChest(ev.id); pending.delete(ev.id);
      if (c) {
        const n = Math.min(25, Number(ev.n) || 10);
        fx.burst(c.group.position.clone().add(new THREE.Vector3(0, 1.2, 0)), '#ffd27a', 30, 8, 0.25, 1);
        sfx('chest'); save.crystals += n; save.chests[ev.id] = 1; save.stats.chests++; toast(t('chest', { n })); achCheck();
      }
      break;
    }
    case 'rune': {
      const r = world.runes.find((x) => x.id === ev.id);
      if (r && world.lightRune(ev.id)) {
        save.runes[ev.id] = 1; sfx('rune'); fx.burst(r.pos, '#ffffff', 16, 5);
        if (world.runes.every((x) => x.lit) && world.id !== 'nest') { toast('🧩 ' + t('puzzle')); save.stats.puzzles++; }
        achCheck();
      }
      break;
    }
    case 'kill': { const e = enemies.kill(ev.id); if (e) { sfx('foeDie', e.type, e.pos.clone()); hazards.cancel(ev.id); dropHeart(e); save.stats.kills++; if (!e.def.boss) save.crystals += 2; achCheck(); } break; }
    case 'boss': reward(ev.world); break;
    case 'ruf': { const e = enemies.list.get(ev.id); if (e) { e.bangT = 0.9; sfx('alarm', e.type, e.pos); } break; }
    case 'hzx': hazards.cancel(ev.id); break;
    case 'bossOn': sfx('roar', WORLDS[world.id].boss); setTimeout(() => sfx('boss'), 300); bossCard(t('b_' + world.id), BOSS_TEXT[world.id][getLang()] || BOSS_TEXT[world.id].de); shake = 0.6; break;
    case 'bossPhase': sfx('roar', WORLDS[world.id].boss); shake = 0.5; bossCard('⚡', PHASE_TEXT[getLang()] || PHASE_TEXT.de); break;
    case 'hz': if (ev.p && ['circle', 'arc', 'line'].includes(ev.k)) hazards.add(ev); break;
    case 'break': {
      const b = world.breakObj(ev.id);
      if (b) { save.broken = save.broken || {}; save.broken[ev.id] = 1; fx.burst(b.pos, '#c89a5a', 14, 6, 0.22, 0.6); fx.burst(b.pos, world.def.crystal, 6, 4); sfx('smash'); save.crystals += 1; }
      break;
    }
    case 'travel': if (WORLD_ORDER.includes(ev.world)) startTravel(ev.world, ev.state); break;
    case 'shot': { const p = vec(ev.p); fx.enemyShot(p, vec(ev.d), !!ev.big, ev.c ? '#8a7a68' : undefined, !!ev.c); sfx(ev.c ? 'foeDodge' : 'shot', 0, p); break; }
    case 'wave': fx.wave(vec(ev.p)); sfx('impact', 'slam', vec(ev.p)); break;
    case 'spawn': if (!enemies.list.has(ev.id)) enemies.spawn(ev.id, ev.type, vec(ev.p), world.id); break;
  }
}

function reward(wid) {
  save.stats.bosses++;
  if (wid === 'hub') { save.victory = true; toast('🐉 ' + t('victory'), 6000); sfx('win'); setTimeout(() => playCutscene(OUTRO), 2500); }
  else {
    if (!save.sigils.includes(wid)) save.sigils.push(wid);
    if (!save.canFly) { save.canFly = true; setTimeout(() => toast(t('flyUnlocked'), 5000), 2200); }
    toast('🔱 ' + t('sigil'), 4000); sfx('win');
    const el = WORLDS[wid].reward;
    if (ELEMENTS.includes(el) && !save.elements.includes(el)) {
      save.elements.push(el); elIdx = save.elements.length - 1;
      setTimeout(() => toast(ELEMENT_ICON[el] + ' ' + t('newElement', { e: t('el_' + el) }), 4000), 900);
    }
    if (sess.role === 'guest') sess.hostConn.send({ t: 'sig', sig: save.sigils.length });
  }
  persist(true); achCheck(); buildHud();
}

// ---------- Welt laden ----------
function loadWorld(id, state) {
  if (world) scene.remove(world.group);
  fx.clear(); enemies.clear(); pending.clear(); hazards.clear(); clearHearts();
  const st = state || worldState(id);
  world = buildWorld(id, st, gfx.quality);
  ambient.set(world.def.ambient);
  mentor = null;
  if (world.mentorPos) { mentor = buildMentor(); mentor.group.position.copy(world.mentorPos); mentor.group.rotation.y = 0.6; world.group.add(mentor.group); }
  scene.add(world.group);
  const d = world.def;
  scene.fog = new THREE.Fog(d.fog[0], d.fog[1], d.fog[2]);
  scene.background = new THREE.Color(d.fog[0]);
  weather.set(world, gfx.quality);
  for (const s of world.enemySpawns) enemies.spawn(s.id, s.type, s.pos, id);
  if (world.bossSpawn && !st.bossDead && (id !== 'hub' || st.vorrak)) {
    const b = world.bossSpawn.pos.clone(); if (id === 'hub') b.y += 6;
    enemies.spawn(world.bossSpawn.id, world.bossSpawn.type, b, id, Number(st.hpScale) || 1);
  }
  if (isHost() && screen === 'game') { save.world = id; persist(); }
  if (player) {
    const sp = world.spawn.clone(); sp.x += sess.slot * 2.5;
    sp.y = world.groundAt(sp.x, sp.z, sp.y + 5);
    player.place(sp); player.hp = player.maxHp; player.energy = 100; player.yaw = Math.PI;
  }
  cam.yaw = Math.PI; cam.pitch = 0.28; cam.free = 1; cam.lift = 0; travelCd = 2.5;
  for (const r of remotes.values()) r.seen = false;
  if (screen === 'game' && !trav) toast(WORLD_ICON[id] + ' ' + t('w_' + id), 2200);
  showTut();
  buildHud();
}

// ---------- HUD ----------
const hud = {};
function buildHud() {
  if (screen !== 'game') return;
  const el = $('hud');
  el.innerHTML = `<div class="tl"><div class="hearts"></div><div class="gems"></div></div>
    <div class="tr"><div class="worldname"></div><div class="room"></div><div class="players"></div></div>
    <div class="boss hidden"><div class="bn"></div><div class="bar"><i></i></div><div class="phase"><span></span><span></span><span></span></div></div><div class="combo"></div>
    <div class="bl"><div><div class="bar"><i></i></div></div><div class="elem"></div><div class="elems"></div></div>
    <div class="hint hidden"></div><div class="cross"></div><div class="flash"></div>`;
  for (const k of ['hearts', 'gems', 'worldname', 'room', 'players', 'boss', 'bn', 'elem', 'elems', 'hint', 'flash', 'combo', 'phase', 'cross']) hud[k] = el.querySelector('.' + k);
  hud.energy = el.querySelector('.bl .bar i'); hud.bossbar = el.querySelector('.boss .bar i');
  hud.cache = {};
  hud.worldname.textContent = world ? WORLD_ICON[world.id] + ' ' + t('w_' + world.id) + '  🔱' + save.sigils.length : '';
  hud.room.innerHTML = sess.code ? `${t('roomCode')}: <b>${sess.code}</b>` : '';
  const dots = [`<span style="background:${save.dragon ? save.dragon.body : '#fff'}"></span>`];
  for (const r of remotes.values()) dots.push(`<span style="background:${r.cfg.body}" title="${esc(r.nick)}"></span>`);
  hud.players.innerHTML = sess.code ? dots.join('') : '';
  el.querySelector('.bl > div').style.visibility = save.canFly ? '' : 'hidden';
  const fb = document.querySelector('#touch [data-b="fly"]'); if (fb) fb.style.visibility = save.canFly ? '' : 'hidden';
  hud.elems.innerHTML = ELEMENTS.map((e) => `<span class="${save.elements.includes(e) ? '' : 'off'}">${ELEMENT_ICON[e]}</span>`).join('');
}
function setHud(key, val, html = false) {
  if (hud.cache[key] === val) return; hud.cache[key] = val;
  if (html) hud[key].innerHTML = val; else hud[key].textContent = val;
}
function bossFight() { const b = enemies.boss; return !!(b && b.active && b.alive && player && b.pos.distanceTo(player.pos) < 80); }
function updateHud(hint) {
  if (!hud.hearts) return;
  hud.hearts.classList.toggle('many', player.maxHp > 5);
  setHud('hearts', '❤️'.repeat(Math.max(0, player.hp)) + '🖤'.repeat(Math.max(0, player.maxHp - player.hp)));
  setHud('gems', '💎 ' + wallet(save));
  setHud('elem', ELEMENT_ICON[save.elements[elIdx]]);
  hud.energy.style.width = player.energy + '%';
  const b = enemies.boss;
  const showBoss = bossFight();
  hud.boss.classList.toggle('hidden', !showBoss);
  if (showBoss) {
    setHud('bn', (b.weak ? ELEMENT_ICON[b.weak] + ' ' : '') + t('b_' + world.id));
    hud.bossbar.style.width = Math.max(0, (b.hp / b.maxHp) * 100) + '%';
    setHud('phase', [0, 1, 2].map((i) => '<span class="' + (i < 3 - b.phase ? '' : 'off') + '"></span>').join(''), true);
  }
  setHud('combo', combo >= 3 ? combo + '×' : '');
  hud.hint.classList.toggle('hidden', !hint);
  if (hint) setHud('hint', hint, true);
  hud.flash.classList.toggle('on', hurtFlash > 0);
  const gl = Math.round(player.glut / 4) * 4; if (hud.cache.glut !== gl + '' + player.glutLeer) { hud.cache.glut = gl + '' + player.glutLeer; hud.elem.style.setProperty('--g', gl + '%'); hud.elem.classList.toggle('leer', player.glutLeer); }
  hud.cross.classList.toggle('konter', player.perfect > 0);
}

// ---------- Pause ----------
const vol = (k) => { const v = save.settings[k]; return v === 0 || v === 1 ? v : 2; };
const volBtn = (id, k, icon) => `<button class="ghost" id="${id}" title="${t(k)}" aria-label="${t(k)} ${vol(k)}/2">${icon} <span class="vol">${[1, 2].map((i) => `<i class="${i <= vol(k) ? 'on' : ''}"></i>`).join('')}</span></button>`;
function cycleVol(k) { unlockAudio(); save.settings[k] = (vol(k) + 2) % 3; persist(true); setVolumes(vol('sound'), vol('music'), true); if (k === 'sound') sfx('elem'); renderPause('main'); }
function openPause(view = 'main') {
  paused = sess.role === 'solo'; freeMouse();
  if (view === 'shop') $('toasts').innerHTML = ''; // Preise nicht verdecken
  showScreen('pause'); renderPause(view);
}
function closePause() { showScreen(null); paused = false; if (screen === 'game') lockMouse(); }
function buyUpgrade(id) {
  if (!buy(save, id)) return;
  applyUpgrades(); if (id === 'hearts') player.hp = player.maxHp;
  persist(true); sfx('chest'); achCheck(); renderPause('shop');
}
function renderPause(view) {
  const el = $('pause');
  if (view === 'ach') {
    el.innerHTML = `<h2>${t('achievements')}</h2><div class="ach">${ACH.map((a) => `<div class="${save.achievements[a.id] ? '' : 'lock'}"><b>${a.icon}</b>${a[document.documentElement.lang] || a.de}</div>`).join('')}</div>
      <button class="ghost" id="pBack">${t('back')}</button>`;
    $('pBack').onclick = () => renderPause('main'); return;
  }
  if (view === 'shop') {
    el.innerHTML = `<h2>⬆️ ${t('shop')}</h2><div class="gemsum">💎 ${wallet(save)}</div><div class="ups">${UPGRADES.map((u) => {
      const c = nextCost(save, u), l = level(save, u.id);
      return `<div class="up"><b>${u.icon}</b><div><div>${t('up_' + u.id)}</div><small>${t('ud_' + u.id)}</small><div class="pips" aria-label="${l}/${u.cost.length}">${u.cost.map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div></div>
        <button class="small" data-up="${u.id}" ${canBuy(save, u) ? '' : 'disabled'}>${c === null ? t('upFull') : '💎 ' + c}</button></div>`;
    }).join('')}</div><button class="ghost" id="pBack">${t('back')}</button>`;
    el.querySelectorAll('[data-up]').forEach((b) => b.onclick = () => buyUpgrade(b.dataset.up));
    $('pBack').onclick = closePause; return;
  }
  if (view === 'invite') {
    el.innerHTML = `<h2>${t('invite')}</h2><div>${t('roomCode')}</div><div class="code">${sess.code}</div>
      <div class="col"><button id="pCopy">${t('copyLink')}</button><button class="ghost" id="pBack">${t('back')}</button></div>`;
    $('pCopy').onclick = () => { navigator.clipboard?.writeText(inviteLink()).then(() => toast(t('copied')), () => prompt('Link', inviteLink())); };
    $('pBack').onclick = () => renderPause('main'); return;
  }
  el.innerHTML = `<h2>⏸</h2><div class="col">
    <button id="pResume">${t('resume')}</button>
    ${sess.role !== 'guest' ? `<button class="ghost" id="pInvite">${t('invite')}</button>` : ''}
    ${mentor ? `<button class="ghost" id="pShop">⬆️ ${t('shop')}</button>` : ''}
    <button class="ghost" id="pEdit">${t('editDragon')}</button>
    <button class="ghost" id="pAch">${t('achievements')}</button>
    ${world && world.id !== 'hub' && sess.role !== 'guest' ? `<button class="ghost" id="pHub">${world.id === 'nest' ? t('skipTut') : t('toHub')}</button>` : ''}
    ${sess.role !== 'guest' ? `<button class="ghost" id="pTitle">${t('toTitle')}</button>` : ''}
    ${sess.role !== 'solo' ? `<button class="ghost" id="pLeave">${t('leaveRoom')}</button>` : ''}
    <div class="row vols">${volBtn('pMusic', 'music', '🎵')}${volBtn('pSound', 'sound', '🔊')}</div>
    <button class="ghost" id="pLang">${t('lang')}</button>
    <button class="ghost" id="pGfx">🎨 ${gfx.quality === 'high' ? '✨✨' : '✨'}</button>
    <div style="opacity:.6;font-size:13px;text-align:center;max-width:320px">${isTouch ? '' : t('help')}</div></div>`;
  $('pResume').onclick = closePause;
  if ($('pInvite')) $('pInvite').onclick = async () => { if (!sess.code) await startHosting(false); if (sess.code) renderPause('invite'); };
  if ($('pShop')) $('pShop').onclick = () => renderPause('shop');
  $('pEdit').onclick = () => openEditor('game');
  $('pAch').onclick = () => renderPause('ach');
  if ($('pHub')) $('pHub').onclick = () => { closePause(); requestAction({ a: 'travel', to: 'hub', sig: save.sigils.length }); };
  if ($('pLeave')) $('pLeave').onclick = () => { leaveRoom(); closePause(); };
  if ($('pTitle')) $('pTitle').onclick = () => { closePause(); toTitle(); };
  $('pMusic').onclick = () => cycleVol('music'); $('pSound').onclick = () => cycleVol('sound');
  $('pLang').onclick = () => { toggleLang(); renderPause('main'); buildHud(); };
  $('pGfx').onclick = () => { save.settings.quality = gfx.quality === 'high' ? 'low' : 'high'; gfx.setQuality(save.settings.quality); persist(); if (world) { world.sun.castShadow = save.settings.quality === 'high'; } renderPause('main'); };
}

// ---------- Kampf-Helfer ----------
const tmpV = new THREE.Vector3();
function enemyCenter(e, out = tmpV) { return out.set(e.pos.x, e.pos.y + e.def.center, e.pos.z); }
const hooks = {
  emitBreath(origin, dir, el) { fx.breath(origin, dir, el, save.dragon.breath, 'me'); },
  aim(origin, dir) {
    let best = null, bestA = 0.35;
    for (const e of enemies.list.values()) {
      if (!e.alive || (e.def.boss && !e.active && e.pos.distanceTo(player.pos) > 40)) continue;
      const to = enemyCenter(e, new THREE.Vector3()).sub(origin); const d = to.length();
      if (d > 34) continue;
      const a = to.normalize().angleTo(dir); if (a < bestA) { bestA = a; best = to; }
    }
    if (best) dir.copy(best);
  },
  onRamStart() { ramHits.clear(); ramCounted = false; },
  canFly() { return !!save.canFly; },
  lockTarget(pos, yaw, maxD) {
    let best = null, bs = Infinity;
    for (const e of enemies.list.values()) {
      if (!e.alive || (e.def.boss && !e.active)) continue;
      const dx = e.pos.x - pos.x, dz = e.pos.z - pos.z, d = Math.hypot(dx, dz) - e.def.radius;
      if (d > maxD || Math.abs(e.pos.y + e.def.center - pos.y - 0.8) > 4) continue;
      let a = Math.atan2(dx, dz) - yaw; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
      if (Math.abs(a) > 1.4 && d > 1.5) continue;
      const score = d + Math.abs(a) * 2; if (score < bs) { bs = score; best = e.pos; }
    }
    return best;
  },
  melee(name, A, pos, yaw) {
    const c = new THREE.Vector3(pos.x, pos.y + 0.8, pos.z);
    let hits = 0; const konter = player.perfect > 0, breaker = A.breaker || konter;
    for (const e of enemies.list.values()) {
      if (!e.alive) continue;
      const ec = enemyCenter(e, new THREE.Vector3());
      const dx = ec.x - c.x, dz = ec.z - c.z, dist = Math.hypot(dx, dz);
      if (dist > A.range + e.def.radius) continue;
      const dy = ec.y - c.y; if (dy > 2.5 + e.def.radius * 0.6 || dy < -3 - e.def.radius * 0.5) continue;
      let a = Math.atan2(dx, dz) - yaw; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
      if (Math.abs(a) > A.arc / 2 && dist > e.def.radius + 0.8) continue;
      const nx = dist > 0.01 ? dx / dist : Math.sin(yaw), nz = dist > 0.01 ? dz / dist : Math.cos(yaw);
      e.flashT = 0.15; hits++;
      fx.burst(ec.clone().lerp(c, 0.4), (e.armor || e.anim === 'guard') && !breaker ? '#cfe6ff' : konter ? '#ffb040' : '#fff2b0', konter ? 18 : 8, konter ? 10 : 7, 0.16, 0.3);
      if (e.armor && !breaker) sfx('clink'); else if (e.anim === 'guard' && !breaker) sfx('block', 0, e.pos);
      requestAction({ a: 'hit', id: e.id, dmg: A.dmg * clawPower(save) * (konter ? 2 : 1), kx: nx * A.knock, kz: nz * A.knock, ky: A.launch || A.juggle || 0, br: breaker ? 1 : 0 });
    }
    for (const b of world.breakables.values()) if (!b.heavy && !pending.has(b.id) && b.pos.distanceTo(c) < A.range + 0.9) { pending.add(b.id); requestAction({ a: 'break', id: b.id }); }
    if (name === 'pound') { fx.wave(new THREE.Vector3(pos.x, pos.y + 0.2, pos.z), save.dragon.breath); fx.burst(c, '#d8c0a0', 20, 8, 0.25, 0.5); sfx('pound'); shake = Math.max(shake, 0.35); }
    if (hits && konter) { player.perfect = 0; sfx('heavy'); }
    if (hits) { sfx('hit', combo); hitStop = name === 'spin' || name === 'pound' ? 0.09 : 0.05; shake = Math.max(shake, name === 'spin' ? 0.25 : 0.12); combo += hits; comboT = 1.6; }
  },
  // Nur die Hörner vorne treffen: Punkt 1,3 m vor dem Kopf, kleiner Radius
  onRam(pos, yaw) {
    const hx = Math.sin(yaw), hz = Math.cos(yaw), now = performance.now();
    const horn = new THREE.Vector3(pos.x + hx * 1.3, pos.y + 0.9, pos.z + hz * 1.3);
    for (const e of enemies.list.values()) {
      if (!e.alive || (ramHits.get(e.id) || 0) > now) continue;
      const c = enemyCenter(e, new THREE.Vector3());
      const dx = c.x - pos.x, dz = c.z - pos.z;
      if (dx * hx + dz * hz < 0) continue; // hinter dem Drachen
      const vy = Math.abs(c.y - horn.y), hd = Math.hypot(c.x - horn.x, c.z - horn.z);
      if (hd > e.def.radius + 0.7 || vy > e.def.radius + 0.9) continue;
      ramHits.set(e.id, now + 700); e.flashT = 0.15; sfx('hit');
      fx.burst(horn, '#fff2b0', 10, 7, 0.18, 0.3);
      if (!ramCounted) { ramCounted = true; save.stats.rams++; }
      requestAction({ a: 'hit', id: e.id, ram: 1, kx: hx * 12, kz: hz * 12, ky: 5 });
      shake = Math.max(shake, 0.15); hitStop = 0.04;
      // Nur durch ganz kleine Gegner rennt man hindurch, an allen anderen prallt man ab
      if (e.def.boss || e.armor || e.anim === 'guard' || e.type !== 'krabbler') { player.bonk(); if (e.anim === 'guard') sfx('block', 0, e.pos); break; }
    }
    for (const b of world.breakables.values()) if (!pending.has(b.id) && b.pos.distanceTo(horn) < 1.4) { pending.add(b.id); requestAction({ a: 'break', id: b.id }); }
  },
};
const fxCallbacks = {
  hitEnemy(p) {
    for (const e of enemies.list.values()) {
      if (!e.alive || p.hit.has(e.id)) continue;
      const c = enemyCenter(e);
      if (c.distanceTo(p.m.position) < e.def.radius + 0.4) {
        p.hit.add(e.id); e.flashT = 0.12;
        requestAction({ a: 'hit', id: e.id, dmg: BREATH_DMG[p.el] * breathPower(save), el: p.el });
        if (p.el === 'earth') for (const b of world.breakables.values()) if (!b.heavy && b.pos.distanceTo(p.m.position) < 2) requestAction({ a: 'break', id: b.id });
        return true;
      }
    }
    return false;
  },
  hitRune(p) {
    for (const r of world.runes) if (!r.lit && r.el === p.el && !pending.has(r.id) && r.pos.distanceTo(p.m.position) < 1.8) { pending.add(r.id); requestAction({ a: 'rune', id: r.id, el: p.el }); setTimeout(() => pending.delete(r.id), 1500); }
  },
  hitMe(p) {
    if (p.m.position.distanceTo(tmpV.set(player.pos.x, player.pos.y + 0.9, player.pos.z)) < 1 + p.size * 0.6) { if (player.hurt(1)) hurtFlash = 0.25; return true; }
    return false;
  },
  waveMe(w) {
    const g = world.groundAt(player.pos.x, player.pos.z, player.pos.y + 0.5);
    if (player.pos.y - g > 1) return false;
    const d = Math.hypot(player.pos.x - w.center.x, player.pos.z - w.center.z);
    if (Math.abs(d - w.r) < 1.3) { if (player.hurt(1)) hurtFlash = 0.25; return true; }
    return false;
  },
};

// ---------- Spiel-Update ----------
function gameUpdate(dt) {
  if (input.pauseP || pauseWish) { pauseWish = !!trav; if (!trav) { openPause(); return; } } // im Portalflug gedrückt: Menü kommt danach
  if (trav) {
    travelUpdate(dt);
    if (isHost()) enemies.hostUpdate(dt, hostPlayers(), world, emitEvent);
    enemies.visualUpdate(dt, isHost()); fx.update(dt, world.groundAt, {}); updateRemotes(dt);
    world.update(dt, player.pos); ambient.update(dt, camera.position);
    return;
  }
  // Bei Brasa öffnet Angriff die Aufwertungen
  const byMentor = mentor && player.mode === 'ground' && !player.charging && mentor.group.position.distanceTo(player.pos) < 5;
  if (byMentor && input.attackP) { input.attackP = false; openPause('shop'); return; }
  if (world.tutorial) tutUpdate();
  const sens = 0.0028 * (save.settings.sens || 1);
  cam.yaw -= input.cx * sens; cam.pitch = THREE.MathUtils.clamp(cam.pitch + input.cy * sens, -0.9, 1.2);
  if (input.cx || input.cy) cam.idle = 0; else cam.idle += dt;
  if (input.elemP) { elIdx = (elIdx + 1) % save.elements.length; sfx('elem'); }
  elIdx = Math.min(elIdx, save.elements.length - 1);
  const el = save.elements[elIdx];

  const evs = player.update(dt, input, cam, world, el, hooks);
  for (const e of evs) {
    if (e === 'dodge') fx.burst(player.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), '#d8c8b0', 7, 4, 0.16, 0.35);
    else if (e === 'lava' || e === 'fall') { if (player.hurt(1)) hurtFlash = 0.25; }
    else if (e.chest && !pending.has(e.chest)) { pending.add(e.chest); requestAction({ a: 'chest', id: e.chest }); }
  }
  if (player.mode === 'fly' || player.mode === 'glide') save.stats.flight += dt;

  // Kristalle einsammeln
  tmpV.set(player.pos.x, player.pos.y + 0.8, player.pos.z);
  for (const [id, m] of world.crystals) if (!pending.has(id) && m.position.distanceTo(tmpV) < 1.9) { pending.add(id); requestAction({ a: 'pick', id }); }

  // Portale
  let hint = '';
  travelCd -= dt;
  for (const p of world.portals) {
    const d = p.pos.distanceTo(tmpV.set(player.pos.x, player.pos.y + 1, player.pos.z));
    if (d < 9) {
      const ok = canEnter(p.to);
      hint = ok ? WORLD_ICON[p.to] + ' ' + t('w_' + p.to) : WORLD_ICON[p.to] + ' ' + t('needSigils', { n: WORLDS[p.to].requires });
      if (ok && d < 2.8 && travelCd <= 0) { travelCd = 3; requestAction({ a: 'travel', to: p.to, sig: save.sigils.length }); }
    }
  }

  // Gegner
  if (isHost()) {
    enemies.hostUpdate(dt, hostPlayers(), world, emitEvent);
  }
  enemies.visualUpdate(dt, isHost());
  for (const e of enemies.list.values()) {
    if (!e.alive) continue;
    // Berührung tut nur bei Stachlern und bei Gegnern weh, die gerade heranstürmen (charge)
    const danger = e.def.boss ? e.anim === 'attack' && (e.atk === 'dive' || e.atk === 'leap')
      : e.type === 'stachler' && e.anim !== 'charge' ? !player.atk && player.ramT <= 0 && ['idle', 'walk', 'windup'].includes(e.anim)
      : e.anim === 'charge';
    if (!danger) continue;
    const dx = e.pos.x - player.pos.x, dz = e.pos.z - player.pos.z, dy = (e.pos.y + e.def.center) - (player.pos.y + 0.8);
    if (Math.hypot(dx, dz) < e.def.radius + 0.6 && Math.abs(dy) < e.def.radius + 1.2) { if (player.hurt(1)) { hurtFlash = 0.25; player.vel.x = -dx * 3; player.vel.z = -dz * 3; } }
  }
  fx.update(dt, world.groundAt, fxCallbacks);
  hazards.update(dt, (h) => {
    const g = world.groundAt(player.pos.x, player.pos.z, player.pos.y + 0.5);
    if (Hazards.contains(h, player.pos, g) && player.hurt(Math.min(2, h.dmg || 1))) {
      hurtFlash = 0.25; const dx = player.pos.x - h.p[0], dz = player.pos.z - h.p[2], d = Math.hypot(dx, dz) || 1;
      player.vel.x = (dx / d) * 9; player.vel.z = (dz / d) * 9; player.vel.y = 7; player.mode = 'air'; player.charging = false; player.needRelease = true; shake = Math.max(shake, 0.3);
    }
    if (h.fx === 'slam' || h.fx === 'meteor') shake = Math.max(shake, 0.15);
  });
  comboT -= dt; if (comboT <= 0) combo = 0;
  if (player.justPerfect) { // Perfekt ausgewichen: kurz Zeitlupe, der nächste Krallenhieb trifft doppelt
    player.justPerfect = false; if (sess.role === 'solo') slowmo = 0.45; sfx('perfect'); fx.burst(tmpV.set(player.pos.x, player.pos.y + 1, player.pos.z).clone(), '#ffd27a', 20, 9, 0.18, 0.5);
    if (!save.sawPerfect) { save.sawPerfect = true; toast('✨ ' + t('perfect'), 3500); }
  }
  updateHearts(dt);
  // Mentorin
  if (mentor) {
    mentor.update(dt, { mode: 'ground', move: 0 });
    const near = mentor.group.position.distanceTo(player.pos) < 9;
    if (near && !mentorNear) { mentorN++; sfx('rune'); }
    mentorNear = near;
    if (near) hint = '🐉 <b>Brasa:</b> ' + esc(mentorLine(save, mentorN - 1)) + (byMentor ? `<br><b>⚔️ ${isTouch ? '' : '(J) '}${t('shop')}</b>` : '');
  }
  hurtFlash -= dt;
  if (player.hp <= 0) {
    fx.burst(player.pos.clone().add(new THREE.Vector3(0, 1, 0)), save.dragon.body, 30, 8, 0.3, 1);
    const sp = world.spawn.clone(); sp.x += sess.slot * 2.5; player.place(sp); player.hp = player.maxHp; player.energy = 100; player.invuln = 2;
  }
  updateRemotes(dt);
  world.update(dt, player.pos);
  ambient.update(dt, camera.position);

  netSend(dt, ELEMENTS.indexOf(el));

  saveT -= dt; if (saveT <= 0) { saveT = 5; persist(); achCheck(); }
  updateCamera(dt);
  updateHud(hint || (mouseWaiting() ? '🖱️ ' + t('clickMouse') : ''));
}

// Netzwerk: eigener Zustand 15/s, Gegner 10/s (nur Host)
function netSend(dt, el = -1) {
  sendT -= dt; esT -= dt;
  if (sess.role !== 'solo' && sendT <= 0) {
    sendT = 1 / 15;
    const s = player.state(el);
    if (sess.role === 'guest') sess.hostConn.send({ t: 'ps', s });
    else {
      const l = [[0, ...s]]; for (const r of remotes.values()) l.push([r.slot, ...[r.target.x, r.target.y, r.target.z, r.tyaw, MODES.indexOf(r.mode), r.el, r.bank, r.pitch, r.anim, r.animT]]);
      broadcast({ t: 'pss', l, sig: roomSigils() });
    }
  }
  if (sess.role === 'host' && esT <= 0) { esT = 0.1; broadcast({ t: 'es', w: world.id, l: enemies.snapshot() }); }
}
// Menü, Editor oder Zwischenbild offen: Der eigene Drache steht, der Raum läuft für die anderen weiter
function idleUpdate(dt) {
  if (isHost()) enemies.hostUpdate(dt, hostPlayers(), world, emitEvent);
  enemies.visualUpdate(dt, isHost());
  updateRemotes(dt); fx.update(dt, world.groundAt, {}); hazards.update(dt, () => {});
  if (!trav) netSend(dt);
}

// Versteckter Tab: Browser pausieren requestAnimationFrame. Damit der Raum für die Gäste
// weiterläuft, simuliert der Host dann Gegner und Netzwerk über einen Timer weiter.
let lastBg = performance.now();
setInterval(() => {
  const now = performance.now(), dt = Math.min(1, (now - lastBg) / 1000); lastBg = now;
  const stalled = now - lastFrame > 300; // rAF läuft nicht (Tab versteckt)
  if (!stalled || screen === 'title' || sess.role !== 'host' || !world || !player) return;
  if (trav) travelUpdate(dt); // Gäste reisen schon: nicht in der alten Welt stehen bleiben
  idleUpdate(dt);
}, 100);

// ---------- Übung im Glutnest ----------
function showTut() {
  let el = $('tut');
  const on = screen === 'game' && world && world.tutorial && tut.step < TUT_STEPS.length;
  if (!on) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'tut'; $('ui').appendChild(el); }
  el.innerHTML = stepText(tut.step, isTouch); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}
function tutUpdate() {
  let moved = false;
  for (;;) {
    const id = TUT_STEPS[tut.step] && TUT_STEPS[tut.step].id; let done = false;
    if (id === 'move') done = Math.hypot(player.pos.x - world.spawn.x, player.pos.z - world.spawn.z) > 5;
    else if (id === 'jump') done = player.pos.y > 1.9 || player.pos.z < -44;
    else if (id === 'glide') done = player.pos.z < -59 && player.mode === 'ground';
    else if (id === 'attack') done = ![...enemies.list.values()].some((e) => e.def.dummy && e.alive);
    else if (id === 'charge') done = player.pos.z < -87 && player.pos.z > -125;
    else if (id === 'breath') { done = world.runes.every((r) => r.lit); if (done) world.showPortal(); }
    if (!done) break;
    tut.step++; moved = true;
  }
  if (moved) { sfx('rune'); toast('✔ ' + t('tutDone'), 1200); showTut(); }
}

// ---------- Flug zur Welt (kleine Zwischensequenz) ----------
function startTravel(to, state) {
  if (screen !== 'game' || !player || !world) { loadWorld(to, state); return; }
  sfx('portal'); // Maus bleibt gefangen
  if ($('pause').classList.contains('show')) closePause(); // die Gruppe reist: Menü zu, sonst bleibt man zurück
  trav = { phase: 'out', t: 0, to, state, from: player.pos.clone(), yaw: player.yaw, camFrom: camera.position.clone() };
  $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
}
function flyIn() {
  if (!player || !world) return;
  trav = { phase: 'in', t: 0 };
  $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
  bossCard(WORLD_ICON[world.id] + ' ' + t('w_' + world.id), '');
}
function poseDragon(dt, p, yaw, pitch, mode = 'fly') {
  player.pos.copy(p); player.vel.set(0, 0, 0);
  const d = player.dragon; d.group.position.copy(p); d.group.rotation.y = yaw; d.group.visible = true;
  d.update(dt, { mode, move: 1, pitch, bank: 0 });
  player.shadow.visible = false;
}
function travelUpdate(dt) {
  const T = trav; T.t += dt;
  const fade = $('fade');
  if (T.phase === 'out') {
    const k = Math.min(1, T.t / 1.5), hx = Math.sin(T.yaw), hz = Math.cos(T.yaw);
    const p = T.from.clone().add(new THREE.Vector3(hx * k * 34, k * k * 26 + k * 3, hz * k * 34));
    poseDragon(dt, p, T.yaw, -0.45 * Math.min(1, k * 3));
    camera.position.copy(T.camFrom); camera.lookAt(p);
    fade.style.opacity = Math.max(0, (k - 0.55) / 0.45);
    if (k >= 1) {
      const fromNest = world.id === 'nest';
      trav = { phase: 'wait' }; loadWorld(T.to, T.state);
      if (fromNest) { save.tutorialDone = true; tut.step = TUT_STEPS.length; persist(true); }
      if (fromNest && !save.seenIntro) { save.seenIntro = true; persist(true); trav = null; fade.style.opacity = 0; playCutscene(INTRO, () => { $('hud').classList.remove('hidden'); flyIn(); }); return; }
      flyIn();
    }
    return;
  }
  const dur = 2.8, k = Math.min(1, T.t / dur), e = 1 - Math.pow(1 - k, 3);
  const sp = world.spawn.clone(); sp.x += sess.slot * 2.5; sp.y = world.groundAt(sp.x, sp.z, sp.y + 5);
  const start = sp.clone().add(new THREE.Vector3(16, 28, 60));
  const p = start.clone().lerp(sp, e); p.y += Math.sin(k * Math.PI) * 3;
  const yaw = Math.atan2(sp.x - start.x, sp.z - start.z);
  poseDragon(dt, p, yaw, 0.35 * (1 - k), k > 0.85 ? 'glide' : 'fly');
  const camP = sp.clone().add(new THREE.Vector3(11 - k * 4, 5 + (1 - k) * 6, -11 + k * 2));
  camera.position.copy(camP); camera.lookAt(p.x, p.y + 1, p.z);
  fade.style.opacity = Math.max(0, 1 - T.t / 0.6);
  if (k >= 1) {
    trav = null; fade.style.opacity = 0;
    player.place(sp); player.yaw = Math.PI; cam.yaw = Math.PI; cam.pitch = 0.28; player.shadow.visible = true;
    if (screen === 'game') { $('hud').classList.remove('hidden'); if (isTouch) $('touch').classList.remove('hidden'); buildHud(); }
    if (mentor && UPGRADES.some((u) => canBuy(save, u))) toast(t('canUp'), 4000);
  }
}
// Was die Gegner über die Spieler wissen dürfen: Ort, Blick, Hornsturm, Krallen, Atem
function hostPlayers() {
  const pl = [{ pos: player.pos, slot: sess.slot, yaw: player.yaw, ram: player.charging, atk: !!player.atk, breath: player.breathing }];
  for (const r of remotes.values()) if (r.seen) pl.push({ pos: r.pos, slot: r.slot, yaw: r.yaw, ram: r.mode === 'ram', atk: r.anim > 0 && P_ANIMS[r.anim] !== 'hurt', breath: r.el >= 0 });
  return pl;
}
// ---------- Herzen: besiegte Gegner lassen manchmal eins fallen, wenn man es braucht (jeder sieht nur seine) ----------
const hearts = []; let heartGeo = null;
function dropHeart(e) {
  if (!player || e.def.dummy || player.hp >= player.maxHp || Math.random() > (e.def.boss ? 1 : player.hp <= 2 ? 0.55 : 0.25)) return;
  if (!heartGeo) { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.35); s.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.5); heartGeo = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }); heartGeo.center(); }
  const m = new THREE.Mesh(heartGeo, new THREE.MeshStandardMaterial({ color: '#ff3a4a', emissive: '#ff1a3a', emissiveIntensity: 0.7, roughness: 0.4 }));
  m.position.copy(e.pos); const g = world.groundAt(e.pos.x, e.pos.z, e.pos.y + 2); if (g > -500) m.position.y = g; m.position.y += 0.9; scene.add(m); hearts.push({ m, t: 0, y: m.position.y });
}
function clearHearts() { for (const h of hearts) scene.remove(h.m); hearts.length = 0; }
function updateHearts(dt) {
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i]; h.t += dt; h.m.rotation.y += dt * 2.5; h.m.visible = h.t < 11 || Math.floor(h.t * 8) % 2 === 0;
    const d = h.m.position.distanceTo(tmpV.set(player.pos.x, player.pos.y + 0.8, player.pos.z)), need = player.hp < player.maxHp;
    if (need && d < 5) h.m.position.lerp(tmpV, Math.min(1, dt * 5)); else h.m.position.y = h.y + Math.sin(h.t * 3) * 0.15;
    if (need && d < 1.5) { player.hp++; sfx('heart'); fx.burst(h.m.position, '#ff6a7a', 10, 5); h.t = 99; }
    if (h.t > 14) { scene.remove(h.m); hearts.splice(i, 1); }
  }
}
function bossCard(name, line) {
  const d = document.createElement('div'); d.className = 'bosscard'; d.innerHTML = '<b>' + esc(name) + '</b><i>' + esc(line) + '</i>';
  $('ui').appendChild(d); setTimeout(() => d.remove(), 3300);
}
function playCutscene(lines, then) {
  const prev = screen; screen = 'cutscene'; freeMouse();
  $('hud').classList.add('hidden'); $('touch').classList.add('hidden'); showScreen(null);
  cutscene.play(lines, () => { screen = prev === 'cutscene' ? 'game' : prev; if (then) { then(); if (screen === 'game') lockMouse(); } else if (screen === 'game') { lockMouse(); $('hud').classList.remove('hidden'); if (isTouch) $('touch').classList.remove('hidden'); } });
}
function updateCamera(dt) {
  // Bei Gamepad/Touch folgt die Kamera sanft hinter dem Drachen
  const hs = Math.hypot(player.vel.x, player.vel.z);
  if (!input.locked && cam.idle > 1.2 && hs > 3 && player.mode !== 'ground') {
    let d = player.yaw - cam.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    cam.yaw += d * Math.min(1, dt * 1.2);
  }
  const want = player.mode === 'fly' || player.mode === 'glide' ? 9.5 : 7.5;
  cam.dist += (want - cam.dist) * Math.min(1, dt * 3);
  const target = new THREE.Vector3(player.pos.x, player.pos.y + 1.7, player.pos.z);
  const cp = Math.cos(cam.pitch);
  const pos = target.clone().add(new THREE.Vector3(-Math.sin(cam.yaw) * cp * cam.dist, Math.sin(cam.pitch) * cam.dist, -Math.cos(cam.yaw) * cp * cam.dist));
  // Sanfter Boden hebt die Kamera an, Steilwände und Inseln schieben sie an den Drachen heran
  const g = Math.max(world.groundAt(pos.x, pos.z, pos.y + 1), (world.lavaY ?? world.waterY ?? -1000) - 0.2);
  const lift = THREE.MathUtils.clamp(g + 0.6 - pos.y, 0, 7);
  cam.lift = lift > cam.lift ? lift : cam.lift + (lift - cam.lift) * Math.min(1, dt * 5); pos.y += cam.lift;
  const len = pos.distanceTo(target), free = freeDist(world, target, pos) / len;
  cam.free = free < cam.free ? free : cam.free + (free - cam.free) * Math.min(1, dt * 4);
  pos.lerpVectors(target, pos, cam.free);
  camera.position.copy(pos); camera.lookAt(target);
  sightDist.value = len * cam.free;
  if (sightDist.value < 1.7) player.dragon.group.visible = false; // Kamera wäre im Drachen
  if (shake > 0) { shake -= dt; const k = Math.min(0.5, shake) * 0.6; camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k; }
}

// ---------- Hauptschleife ----------
let last = performance.now(), titleT = 0, lastFrame = performance.now();
function frame(now) {
  requestAnimationFrame(frame); lastFrame = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  tick(dt);
}
function tick(dt) {
  pollInput(dt);
  setVolumes(vol('sound'), vol('music'), $('pause').classList.contains('show'));
  if (world) {
    const on = screen === 'game' && !trav && player;
    updateMusic(world.id, on && bossFight() ? 1 + enemies.boss.phase : 0, on && enemies.fighting(player.pos));
    updateAmbience(world.id); updateWeatherSound(weather.W && weather.W.loop, weather.s); camera.getWorldDirection(tmpV); setListener(camera.position, Math.atan2(tmpV.x, tmpV.z));
  }
  if (screen !== 'game' || trav) sightDist.value = 0;
  if (hitStop > 0) { hitStop -= dt; dt *= 0.08; } else if (slowmo > 0) { slowmo -= dt; dt *= 0.3; }
  if (sess.role !== 'solo' && player && world && (screen === 'editor' || screen === 'cutscene')) idleUpdate(dt);
  if (screen === 'editor') { editor.update(dt); renderer.render(editor.scene, editor.camera); return; }
  if (screen === 'cutscene' && world) {
    world.update(dt, null); ambient.update(dt, camera.position); if (mentor) mentor.update(dt, { mode: 'ground' });
    cutscene.update(dt, camera, input.jumpP || input.attackP || input.pauseP);
  } else if (screen === 'game' && world && player) {
    if (!paused && !$('pause').classList.contains('show')) gameUpdate(dt);
    else if (!paused) { idleUpdate(dt); if (input.pauseP) closePause(); }
    else if (input.pauseP) closePause();
  } else if (world) {
    titleT += dt * 0.08; world.update(dt, null); ambient.update(dt, camera.position);
    camera.position.set(Math.sin(titleT) * 70, 30, Math.cos(titleT) * 70); camera.lookAt(0, 6, 0);
  }
  if (world && !paused) weather.update(dt, canvas.height, screen !== 'game' || trav || bossFight(), () => sfx('thunder'));
  gfx.render();
}

function onResize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  editor.resize(w, h); gfx.resize(w, h);
}
addEventListener('resize', onResize);
// Browser erlauben Ton erst nach einer Eingabe; am Handy muss er nach einer Unterbrechung neu starten
for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, unlockAudio, true);

// ---------- Start ----------
if (isTouch) setupTouch();
onResize();
loadWorld('hub');
screen = 'title'; showScreen('title'); renderTitle();
const roomParam = cleanCode(params.get('room') || params.get('join'));
if (roomParam) { renderTitle('friends', { code: roomParam }); withDragon(() => { markStarted(); startJoin(roomParam); }); }
requestAnimationFrame(frame);
// Für Tests im Browser
window.__ff = { weather, musicState, audio, hearts,  tut, get trav() { return trav; }, toTitle, tick, get screen() { return screen; }, get hitStop() { return hitStop; }, hazards, gfx, get mentor() { return mentor; }, travel: (w) => emitEvent({ e: 'travel', world: w, state: worldState(w) }), save, get world() { return world; }, get player() { return player; }, enemies, sess, remotes, cam, camera, input };
