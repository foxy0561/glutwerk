// Rummelgrab – Spielablauf. Einzelspieler und Mehrspieler nutzen dieselbe Logik:
// Der "Host" rechnet Aufgaben, Treffer und Bot-Maschinen (Zustand W), alle anderen zeigen ihn nur an.
'use strict';
const $ = i => document.getElementById(i), PI2 = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d = 0) => Number.isFinite(v) ? v : d;
const angD = (a, b) => { let d = (a - b) % PI2; if (d > Math.PI) d -= PI2; if (d < -Math.PI) d += PI2; return d; };
const touch = matchMedia('(pointer:coarse)').matches, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const SAVE = (() => { const d = { night: 1, best: 0, vol: .8, sens: 1, bright: 1.15, high: !touch, soft: still, blut: !still, name: '', looks: ['', '', ''], st: {} }; try { Object.assign(d, JSON.parse(localStorage.getItem('rummelgrab') || '{}')); } catch (_) { } return d; })();
SAVE.st = Object.assign({ auf: 0, tor: 0, strom: 0, siege: 0, jagd: 0, heil: 0, look: 0, rett: 0, kam: 0 }, SAVE.st); SAVE.look = FIG.lookText(FIG.lookListe(SAVE.look)); SAVE.looks = [0, 1, 2].map(i => Array.isArray(SAVE.looks) && SAVE.looks[i] ? FIG.lookText(FIG.lookListe(SAVE.looks[i])) : ''); if (!SAVE.name) try { SAVE.name = (localStorage.getItem('glutwerk-name') || '').slice(0, 14); } catch (_) { }
const save = () => { try { localStorage.setItem('rummelgrab', JSON.stringify(SAVE)); } catch (_) { } };

const MACH = {
  hauer: { name: 'Hauer', d: 'Walross mit eingebauter Dampforgel. Sieht schlecht, hört aber jeden Schritt. Duck dich, wenn die Orgel näher kommt.', tip: 'Hauer jagt Geräusche. Ducken und langsam arbeiten hilft.', sp: 3.35, dmg: 2, cam: 2.9, ab: 'Volldampf', cd: 18, dur: 3, mp: 'Langsam, schlägt doppelt. Hört Lärm.' },
  stelz: { name: 'Stelz', d: 'Klapperdürrer Reiher. Rührt sich nur, wenn niemand hinsieht. Schau ihn lange genug an, dann stakst er davon.', tip: 'Behalte Stelz im Blick. Hörst du es klackern, dreh dich um.', sp: 4.7, dmg: 1, cam: 3.2, ab: 'Blinzeln', cd: 20, dur: 2.5, mp: 'Sehr schnell, aber starr, solange jemand hinsieht.' },
  motte: { name: 'Motte', d: 'Zusammengenäht aus altem Zeltstoff. Sie will ans Licht, und deine Lampe ist das schönste Licht im Lager.', tip: 'Flattert es über dir, mach die Lampe aus und geh weiter.', sp: 3.6, dmg: 1, cam: 2.6, ab: 'Sturzflug', cd: 10, dur: 1.2, mp: 'Sieht eingeschaltete Lampen durch Wände.' },
  pfennig: { name: 'Pfennig', d: 'Kröten-Spardose. Tut dir allein nicht weh, spart aber gern Strom: Er hüpft in den Keller und knipst die Hauptsicherung aus. Leuchte ihn an, dann haut er ab.', tip: 'Leuchte Pfennig an, dann verschwindet er.', sp: 4.1, dmg: 1, cam: 1.5, ab: 'Strom klauen', cd: 50, dur: 0, mp: 'Klein und flink. Knipst den Strom aus.' }
};
const SURV = {
  mech: { name: 'Mechaniker', mp: 'Aufgaben gehen schneller. Baut Spieluhren, die Maschinen anlocken.', d: 'Baut aus Resten kleine Spieluhren. Stell eine ab, und die Maschinen laufen ihr nach.' }, lauf: { name: 'Läuferin', mp: 'Rennt länger. Mit der Stoppuhr sprintet sie leise davon.', d: 'Zieht ihre Stoppuhr auf und sprintet dann sechs Sekunden lang leise und ohne müde zu werden.' },
  blitz: { name: 'Fotograf', mp: 'Der Kamerablitz betäubt Maschinen vor ihm.', d: 'Hält die Kamera vors Auge und blitzt: Maschinen erstarren kurz. Danach muss er den Film aufdrehen.' }, sani: { name: 'Sanitäterin', mp: 'Hilft schneller auf. Ihre Salbe heilt Verletzte.', d: 'Rührt Salbe an und verarztet damit Freunde oder sich selbst. Hilft doppelt so schnell auf.' }
};
// Werkzeuge: vor sich halten, benutzen, mit der Kurbel wieder bereit machen (u = Umdrehungen)
const WERK = { blitz: { n: 'Kamera', tu: 'Blitzen', auf: 'Film aufdrehen', u: 5 }, mech: { n: 'Spieluhr', tu: 'Abstellen', auf: 'Spieluhr bauen', u: 8 }, lauf: { n: 'Stoppuhr', tu: 'Sprint starten', auf: 'Uhr aufziehen', u: 6 }, sani: { n: 'Salbe', tu: 'Verarzten', auf: 'Salbe rühren', u: 8 } };
const isM = r => r in MACH;

/* ---------- Netz ---------- */
const NET = { room: null, api: null, list: [], id: 'me', joined: 0, solo: true, w: null };
let W = null, lastQ = {}, seq = 0, reqs = [], evSeq = 0, host = true, lobbyRole = SAVE.rolle in SURV ? SAVE.rolle : 'mech', wantBots = true, bereit = false, losT = 0; // losT = Countdown (nur beim Host)
const me = { x: 0, z: 0, yaw: 0, pitch: 0, role: 'mech', light: true, crouch: false, hid: -1, mv: 0, step: 0, nz: [0, 0, 0, 0], bat: 1, sta: 1, cd: 0, act: 0, stun: 0, ab: 0, teil: 'leer', will: 'lampe', zug: 0, hoch: 0, dreh: 0, w: 0, lade: 1, kd: 0, sitz: false, cam: -1 };
const myPres = () => ({ n: SAVE.name || 'Gast', r: me.role, x: +me.x.toFixed(2), z: +me.z.toFixed(2), y: +me.yaw.toFixed(2), f: +me.half.toFixed(2), L: me.light ? 1 : 0, c: me.crouch ? 1 : 0, h: me.hid, m: +me.mv.toFixed(2), s: +me.step.toFixed(2), al: me.act > 0 ? 1 : 0, nz: me.nz, q: reqs.slice(-5), j: NET.joined, k: SAVE.look, b: bereit ? 1 : 0, t: me.teil === 'lampe' ? 1 : me.teil === 'werk' ? me.kurbelt ? 4 : me.hoch > .5 ? 3 : 2 : 0, cd: host && losT > 0 ? Math.ceil(losT) : 0, si: me.sitz ? 1 : 0, ca: me.sitz ? me.cam : -1, hz: +(me.hz || 0).toFixed(2) });
me.half = .8;
const clean = (id, p) => ({ id, n: String(p.n || 'Gast').slice(0, 14), r: isM(p.r) || p.r in SURV ? p.r : 'mech', x: num(p.x), z: num(p.z), y: num(p.y), f: clamp(num(p.f, .7), .2, 1.2), L: !!p.L, c: !!p.c, h: num(p.h, -1), m: num(p.m), s: num(p.s), al: num(p.al), nz: Array.isArray(p.nz) ? p.nz.map(v => num(v)) : [0, 0, 0, 0], q: Array.isArray(p.q) ? p.q : [], j: num(p.j, 9e15), k: typeof p.k === 'string' ? FIG.lookText(FIG.lookListe(p.k)) : '', b: !!p.b, t: clamp(num(p.t, 1), 0, 4) | 0, cd: clamp(num(p.cd), 0, 9), si: !!p.si, ca: clamp(num(p.ca, -1), -1, KAM.length - 1) | 0, hz: clamp(num(p.hz), 0, 1), w: p.w });
const peers = () => NET.solo ? [clean('me', myPres())] : NET.list.map(p => p.id === NET.id ? { ...clean(p.id, myPres()), w: p.w } : p);
const req = a => { reqs.push([++seq, a]); if (reqs.length > 8) reqs.shift(); };
const st = id => W && W.p[id] ? W.p[id] : [0, 2, '', 0, 0];
const NETZTEXT = { raum: 'Diesen Raum gibt es nicht. Stimmt der Code?', voll: 'Der Raum ist voll.', belegt: 'Der Code ist gerade belegt. Versuch es nochmal.', netz: 'Keine Verbindung. Prüf dein Internet und versuch es nochmal.', weg: 'Die Verbindung zum Raum ist weg.' };
async function connect(code, neu) {
  $('mpm').textContent = 'Verbinde …'; try { NET.room = await NETZ.join(code.toLowerCase(), neu); } catch (e) { $('mpm').textContent = NETZTEXT[e.art] || NETZTEXT.netz; return false; }
  Object.assign(NET, { solo: false, joined: neu ? 1 : Date.now(), code, id: '', list: [] }); W = null; host = false; reqs = []; lastQ = {}; me.role = lobbyRole; bereit = false; losT = 0;
  NET.room.onPeers(ch => {
    const l = []; for (const p of ch.peers) { if (p.sameTab) NET.id = p.peer; if (p.kind === 'viewer' && p.presence && p.presence.j) l.push(clean(p.peer, p.presence)); }
    NET.list = l; const h = l.slice().sort((a, b) => a.j - b.j || (a.id < b.id ? -1 : 1))[0];
    const was = host; host = !!h && h.id === NET.id; if (h && !host && h.w && typeof h.w === 'object') { W = h.w; NET.hostId = h.id; }
    if (host && !was) { l.forEach(p => { lastQ[p.id] = W ? Math.max(0, ...p.q.map(q => num(q[0]))) : 0; }); if (W && W.ph === 'play') revive(); }
    if (mode === 'lobby') drawLobby();
  }, e => { if (!NET.solo) { paused = false; leave(); menu(); show('mp'); $('mpin').hidden = false; $('lob').hidden = true; $('mpm').textContent = NETZTEXT[e && e.art] || NETZTEXT.weg; } });
  NET.room.presence(myPres()); $('mpm').textContent = ''; return true;
}
function leave() { if (NET.room) try { NET.room.leave(); } catch (_) { } NET.room = null; NET.solo = true; NET.id = 'me'; NET.list = []; host = true; W = null; lastQ = {}; reqs = []; seq = 0; bereit = false; losT = 0; losZeig(0); endRound(); }

/* ---------- Host: Runde ---------- */
let bots = [], hs = {};
const NIGHT = [null, { m: ['hauer'], t: 3, p: 1, v: .85 }, { m: ['hauer', 'stelz'], t: 4, p: 2, v: .95 }, { m: ['hauer', 'stelz', 'motte'], t: 5, p: 3, v: 1 }, { m: ['hauer', 'stelz', 'motte', 'pfennig'], t: 6, p: 4, v: 1.08 }];
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
function newTasks(n, parts) {
  const k = mix([...(W.night === 1 && !W.end ? 'ACDHM' : 'ABCDEFHIJM')]).slice(0, n); W.tasks = {}; W.need = {}; W.items = W.items || []; k.forEach(s => W.tasks[s] = 1);
  mix(k).slice(0, parts).forEach(s => { let p; do p = randFree(START[0], START[1], 9); while (W.items.some(i => Math.hypot(i[1] - p[0], i[2] - p[1]) < 5)); W.need[s] = 1; W.items.push([s + (++evSeq), p[0], p[1], s]); });
}
function mkBot(k) { const [x, z] = SPAWN[k]; return { k, x, z, rot: 0, mv: 0, al: 0, step: 0, stun: 0, rest: 0, mem: 0, wait: 0, watch: 0, flee: 0, clack: 0, t: 0, goal: null, key: '', fd: null, snd: 0 }; }
function startRound(night, endless) {
  const ps = peers(), su = ps.filter(p => !isM(p.r)); W = { rid: Date.now() % 1e9, ph: 'play', night, end: endless ? 1 : 0, sc: 0, pw: 1, gs: 0, dr: [0, 0], dp: 1, gate: 0, items: [], ge: [], p: {}, bots: [], ev: [], t: 0, res: '' };
  const hp = 2; ps.forEach(p => W.p[p.id] = isM(p.r) ? [99, 0, '', 0, 0] : [hp, 0, '', 0, 0]);
  if (NET.solo) { const n = endless ? NIGHT[4] : NIGHT[night]; hs = { v: endless ? .9 : n.v, inv: {} }; newTasks(endless ? 3 : n.t, endless ? 1 : n.p); bots = n.m.map(mkBot); }
  else { hs = { v: 1, inv: {} }; newTasks(clamp(3 + su.length, 4, 6), clamp(1 + su.length, 2, 4)); const hm = ps.filter(p => isM(p.r)).map(p => p.r); bots = wantBots ? ['hauer', 'stelz', 'motte', 'pfennig'].filter(k => !hm.includes(k)).slice(0, clamp(Math.ceil(su.length / 2) + 1 - hm.length, hm.length ? 0 : 1, 3)).map(mkBot) : []; }
  hs.q = {}; hs.out = night === 1 && !endless ? 1e9 : 55 + Math.random() * 60; pubBots();
}
const revive = () => { hs = { v: 1, inv: {}, q: {}, out: W.t + 90 }; bots = (W.bots || []).map(a => Object.assign(mkBot(a[0]), { x: a[1], z: a[2] })); };
const pubBots = () => W.bots = bots.map(b => [b.k, +b.x.toFixed(2), +b.z.toFixed(2), +b.rot.toFixed(2), +b.mv.toFixed(2), +b.al.toFixed(2), +b.step.toFixed(2), b.stun > 0 ? 1 : 0]);
const ev = (k, x = 0, z = 0, who = '') => { W.ev.push([++evSeq, k, +num(x).toFixed(1), +num(z).toFixed(1), who]); if (W.ev.length > 6) W.ev.shift(); };
const seen = (s, x, z) => { if (s.ca >= 0) { const K = KAM[s.ca], ex = x - K.x, ez = z - K.z; return !!W.pw && Math.hypot(ex, ez) < 26 && Math.abs(angD(Math.atan2(-ex, -ez), K.yaw)) < .75 && zuSehen(K.x, K.z, K.y - gy(K.x, K.z), x, z, 'stelz'); } /* auch der Blick durch eine Kamera hält Stelz fest */ const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); if (s.h >= 0 || d > 24) return false; if (Math.abs(angD(Math.atan2(-dx, -dz), s.y)) > s.f + .06 + Math.atan(.6 / Math.max(.3, d))) return false; return zuSehen(s.x, s.z, s.c ? 1.02 : 1.64, x, z, 'stelz'); };
function hurt(id, dmg, by) {
  const p = W.p[id]; if (!p || p[1] !== 0 || (hs.inv[id] || 0) > W.t) return false; p[0] -= dmg; p[2] = by; hs.inv[id] = W.t + 3.5;
  if (p[0] <= 0) { p[0] = 0; p[1] = NET.solo ? 2 : 1; p[3] = 12; } return true;
}
function handle(p, a) {
  if (!a || !W || W.ph !== 'play') return; const s = W.p[p.id]; if (!s) return; const near = (o, d) => Math.hypot(o.x - p.x, o.z - p.z) < d;
  if (a.a === 'done' && SPOTS[a.k] && W.tasks[a.k] === 1 && !W.need[a.k] && s[1] === 0) { W.tasks[a.k] = 0; W.sc++; ev('gut', SPOTS[a.k].x, SPOTS[a.k].z, a.k); if (W.end && Object.values(W.tasks).every(v => !v)) { hs.v = Math.min(1.5, hs.v + .07); newTasks(3, Math.min(3, 1 + W.sc / 6 | 0)); ev('neu'); } }
  if (a.a === 'pick') { const i = W.items.findIndex(q => q[0] === a.i); if (i >= 0) { const k = W.items[i][3]; W.items.splice(i, 1); W.need[k] = 0; ev('teil', p.x, p.z, k); } }
  if (a.a === 'gen' && !W.pw && !W.gs) { W.gs = 1; ev('gen', SPOTS.N.x, SPOTS.N.z); } if (a.a === 'power' && !W.pw && W.gs) { W.pw = 1; W.gs = 0; hs.out = W.t + 110 + Math.random() * 70; ev('an'); }
  const dn = a.d === 0 || a.d === 1; if (a.a === 'door' && dn && !isM(p.r) && s[1] === 0 && (p.si || near(DOORS[a.d], 5))) { const D = DOORS[a.d]; if (W.dr[a.d]) W.dr[a.d] = 0; else if (!W.pw || W.dp < .15) return ev('leer', D.x, D.z, p.id); else if ([...bots, ...ps1()].some(o => Math.abs(o.x - D.x) < (a.d ? 1.35 : .5) && Math.abs(o.z - D.z) < (a.d ? .5 : 1.35))) return ev('klemmt', D.x, D.z, p.id); else W.dr[a.d] = 1; ev('tuer', D.x, D.z); }
  if (a.a === 'bang' && dn && isM(p.r) && W.dr[a.d] && near(DOORS[a.d], 4)) { W.dp -= p.r === 'hauer' ? .13 : .08; ev('bumm', DOORS[a.d].x, DOORS[a.d].z); } if (a.a === 'gate' && allDone() && !W.gate && near(GATE, 6)) { W.gate = .001; ev('tor', GATE.x, GATE.z); }
  if (a.a === 'out' && W.gate * HIGH >= 1.1 && s[1] === 0) { s[1] = 3; ev('raus', 0, 0, p.n); }
  if (a.a === 'up' && W.p[a.t] && W.p[a.t][1] === 1 && !(hs.wz && hs.wz.id === a.t && hs.wz.m > 1 && hs.wz.m < 4)) { Object.assign(W.p[a.t], [1, 0, '', 0, 0]); hs.inv[a.t] = W.t + 4; }
  if (isM(p.r) && s[4] <= 0) { if (a.a === 'off' && p.r === 'pfennig' && W.pw) { W.pw = 0; W.gs = 0; ev('aus'); } const o = a.a === 'hit' && peers().find(q => q.id === a.t); if (o && !isM(o.r) && near(o, 4) && hurt(a.t, MACH[p.r].dmg, p.r)) ev('hit', o.x, o.z); }
  if (a.a === 'uhr' && p.r === 'mech' && s[1] === 0) { const x = num(a.x), z = num(a.z); W.ge = (W.ge || []).filter(g => g[4] !== p.id || W.t < g[3] - 9).slice(-5); if (near({ x, z }, 3)) W.ge.push([++evSeq, +x.toFixed(2), +z.toFixed(2), +(W.t + 15).toFixed(1), p.id]); }
  if (a.a === 'salbe' && p.r === 'sani' && s[1] === 0) { const o = peers().find(q => q.id === a.t), q = W.p[a.t]; if (o && q && q[1] === 0 && q[0] < 2 && near(o, 3.2)) { q[0] = 2; ev('heil', o.x, o.z, a.t); } }
  if (a.a === 'flash' && p.r === 'blitz') { const hit = o => { const d = Math.hypot(o.x - p.x, o.z - p.z); return d < 11 && Math.abs(angD(Math.atan2(-(o.x - p.x), -(o.z - p.z)), p.y)) < .5 + Math.atan(.5 / Math.max(.3, d)) && zuSehen(p.x, p.z, p.c ? 1.02 : 1.64, o.x, o.z, o.k || o.r); }; bots.forEach(b => { if (hit(b)) b.stun = 4.5; }); peers().forEach(o => { if (isM(o.r) && W.p[o.id] && hit(o)) W.p[o.id][4] = 4.5; }); if (hs.wz && hit(hs.wz)) { hs.wz.licht = 9; hs.wz.von = p.id; } ev('blitz', p.x, p.z); }
}
const ps1 = () => peers().filter(p => st(p.id)[1] < 2);
function doorTick(dt) { // geschlossene Tore verbrauchen Druck, offene füllen ihn wieder auf
  const n = W.dr[0] + W.dr[1]; if (n) W.dp -= dt * n / 38; else if (W.pw) W.dp = Math.min(1, W.dp + dt / 45); W.dp = Math.max(0, W.dp);
  if (n && (!W.pw || W.dp <= 0)) W.dr.forEach((v, i) => { if (v) { W.dr[i] = 0; ev('tuer', DOORS[i].x, DOORS[i].z); } }); if (W.pw && W.t > hs.out) { W.pw = 0; W.gs = 0; ev('aus'); } syncDoors();
}
let doorVer = 0; const syncDoors = () => W.dr.forEach((v, i) => { DOORS[i].form.an = v ? 1 : 0; if (shut[i] !== !!v) { shut[i] = !!v; doorVer++; } });
const allDone = () => W && !W.end && Object.values(W.tasks).every(v => !v);
function hostTick(dt) {
  const ps = peers(); ps.forEach(p => { let l = lastQ[p.id] || 0; for (const q of p.q) if (Array.isArray(q) && q[0] > l) { l = q[0]; handle(p, q[1]); } lastQ[p.id] = l; });
  if (!W || W.ph !== 'play') return; W.t += dt; if (W.gate > 0 && W.gate < 1) W.gate = Math.min(1, W.gate + dt / 11); doorTick(dt); if (W.ge && W.ge.length) W.ge = W.ge.filter(g => g[3] > W.t);
  const su = ps.filter(p => !isM(p.r) && W.p[p.id]);
  for (const p of ps) { const s = W.p[p.id]; if (!s) continue; s[4] = Math.max(0, s[4] - dt); if (s[1] === 1) s[3] = Math.max(0, s[3] - dt); }
  const live = su.filter(p => W.p[p.id][1] === 0); if (!NET.solo) wesenTick(dt, live, su); bots.forEach(b => botTick(b, dt, live)); pubBots();
  if (!live.length && W.t > 1) { W.ph = 'end'; const esc = Object.values(W.p).filter(s => s[1] === 3).length; W.res = esc ? 'win' : 'lose'; W.esc = esc; }
}
/* ---------- Host: das Wesen ---------- */
// Holt Liegende nach kurzer Zeit. m: 1 kommt, 2 trägt, 3 näht ein, 4 verschwindet. Licht (1,4 s) oder Kamerablitz vertreibt es
const NAEHZEIT = 8.7;
function wesenTick(dt, live, su) {
  let b = hs.wz; const da = p => p && W.p[p.id] && W.p[p.id][1] === 1;
  if (!b) { const v = su.find(p => da(p) && W.p[p.id][3] <= 0); if (!v || !live.length) { W.wz = 0; return; } let q = null; for (let i = 0; i < 30 && !q; i++) { const c = randFree(v.x, v.z, 8, 20); if (!live.some(p => Math.hypot(p.x - c[0], p.z - c[1]) < 6 || los(p.x, p.z, c[0], c[1], 1.5, 1.8))) q = c; } q = q || randFree(v.x, v.z, 14, 40); b = hs.wz = { k: 'wesen', x: q[0], z: q[1], rot: 0, mv: 0, al: .4, step: 0, m: 1, t: 0, id: v.id, licht: 0, von: '' }; ev('wesen', b.x, b.z, v.id); }
  b.t += dt; const v = su.find(p => p.id === b.id), s = v && W.p[v.id], ruhig = () => b.mv += (0 - b.mv) * Math.min(1, dt * 8), geh = (m, x, z) => { b.m = m; b.t = 0; b.goal = null; b.fd = null; b.key = ''; b.wp = null; };
  if (b.m < 4 && !da(v)) geh(4);
  if (b.m < 4) { const l = live.find(p => p.L && Math.hypot(p.x - b.x, p.z - b.z) < 8.5 && Math.abs(angD(Math.atan2(-(b.x - p.x), -(b.z - p.z)), p.y)) < .38 + Math.atan(.4 / Math.max(.4, Math.hypot(p.x - b.x, p.z - b.z))) && zuSehen(p.x, p.z, p.c ? 1.02 : 1.64, b.x, b.z, 'wesen')); if (l) { b.licht += dt; b.von = l.id; } else if (b.licht < 5) b.licht = Math.max(0, b.licht - dt * .5);
    if (b.licht > 1.4 && !(b.m === 3 && b.t > 6.6)) { if (b.m > 1) ev('laesst', b.x, b.z, b.von); else ev('weg', b.x, b.z); s[3] = 14; b.licht = 0; geh(4); } }
  if (b.m === 1) { const d = go(b, v.x, v.z, 2.7, dt); if (b.t > 50) hs.wz = null; /* kommt nicht hin: neuer Anlauf von woanders */ else if (Math.min(d, Math.hypot(v.x - b.x, v.z - b.z)) < (b.t > 18 ? 2.6 : 1.2)) { geh(2); ev('packt', b.x, b.z, b.id); } }
  else if (b.m === 2) { if (b.t < 1.5) { ruhig(); b.rot = Math.atan2(v.x - b.x, v.z - b.z) || b.rot; } else if (go(b, WERKSTATT.x, WERKSTATT.vor, 2.9, dt) < .5) { geh(3); ev('stopf', WERKSTATT.x, WERKSTATT.z, b.id); } }
  else if (b.m === 3) { b.x = WERKSTATT.x; b.z = WERKSTATT.vor; b.rot += angD(0, b.rot) * Math.min(1, dt * 6); ruhig(); if (b.t > NAEHZEIT) { s[1] = 2; W.ko = (W.ko || 0) + 1; ev('fertig', b.x, b.z, b.id); geh(4); } }
  else { b.goal = b.goal || randFree(b.x, b.z, 12, 34); go(b, b.goal[0], b.goal[1], 4.2, dt); if (b.t > 3.5 && !live.some(p => los(p.x, p.z, b.x, b.z, 1.5, 1.8)) || b.t > 9) hs.wz = null; }
  W.wz = hs.wz ? [+b.x.toFixed(2), +b.z.toFixed(2), +b.rot.toFixed(2), +b.mv.toFixed(2), +b.step.toFixed(2), b.m, b.id, +b.t.toFixed(2), +b.licht.toFixed(1)] : 0;
}
/* ---------- Host: Bot-Maschinen ---------- */
function go(b, x, z, sp, dt) {
  // Weg nur alle 0,15 s neu bestimmen, das spart Rechenzeit
  if ((b.nt = (b.nt || 0) - dt) <= 0 || !b.wp || b.zx !== x || b.zz !== z) {
    b.nt = .15; b.zx = x; b.zz = z; const k = NETZ_W.knoten(x, z); if (Math.hypot(x - b.x, z - b.z) < 20 && NETZ_W.gerade(b.x, b.z, x, z)) b.wp = [x, z, 0];
    else { if (b.key !== k || !b.fd) { b.fd = NETZ_W.feld(k); b.key = k; } b.wp = NETZ_W.naechster(b.fd, b.x, b.z) || [x, z, 0]; if (b.wp[2] === 0) b.wp = [x, z, 0]; } }
  let tx = b.wp[0], tz = b.wp[1]; {
    const door = doorAt(idx(tx), idx(tz)); if (door >= 0 && shut[door] && Math.hypot(DOORS[door].x - b.x, DOORS[door].z - b.z) < 1.9) { // vor dem Rolltor: hämmern, irgendwann aufgeben
      b.mv *= .8; b.rot += angD(Math.atan2(tx - b.x, tz - b.z), b.rot) * Math.min(1, dt * 7); b.bang = (b.bang || 0) + dt; b.al = 1; if ((b.bt = (b.bt || 0) - dt) <= 0) { b.bt = 1.25; W.dp -= b.k === 'hauer' ? .06 : .03; ev('bumm', tx, tz); } if (b.bang > 7) { b.bang = 0; b.rest = 9; b.mem = 0; b.al = 0; b.goal = null; b.wait = 0; } return 99; } }
  const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz), m = Math.min(d, sp * hs.v * dt); if (d < .3) b.nt = 0; if (d > .01) { b.x += dx / d * m; b.z += dz / d * m; FORM.raus(b, .26, 1.7, !gateOpen); b.rot += angD(Math.atan2(dx, dz), b.rot) * Math.min(1, dt * 7); }
  b.mv += ((d > .05 ? 1 : 0) - b.mv) * Math.min(1, dt * 8); b.step += m / (b.k === 'hauer' ? .85 : b.k === 'stelz' ? .8 : .9); return Math.hypot(x - b.x, z - b.z);
}
const sieht = (b, p) => los(b.x, b.z, p.x, p.z, b.k === 'pfennig' ? .6 : 1.9, p.c ? .8 : 1.35); // Wer sich hinter Niedrigem duckt, ist verdeckt
function botTick(b, dt, su) {
  b.t += dt; const idle = () => b.mv += (0 - b.mv) * Math.min(1, dt * 8); if (b.stun > 0) { b.stun -= dt; b.al = 0; return idle(); }
  if (b.t < (NET.solo ? [0, 22, 16, 13, 10][W.night] : 9)) return idle(); if (b.rest > 0) b.rest -= dt;
  const D = p => Math.hypot(p.x - b.x, p.z - b.z), open = su.filter(p => p.h < 0), roam = (sp, bias) => { if (!b.goal || b.wait > 0) { idle(); if ((b.wait -= dt) <= 0) { const t = su[Math.random() * su.length | 0]; b.goal = t && Math.random() < bias ? randFree(t.x, t.z, 3, 13) : randFree(b.x, b.z, 8, 40); } return; } if (go(b, b.goal[0], b.goal[1], sp, dt) < .6) { b.goal = null; b.wait = 1 + Math.random() * 2.5; } };
  const strike = p => { if (hurt(p.id, NET.solo ? 1 : MACH[b.k].dmg, b.k)) { ev('hit', p.x, p.z); b.rest = 9; b.last = ''; b.goal = randFree(b.x, b.z, 12, 40); b.wait = 0; b.mem = 0; b.al = 0; return; b.mem = 0; b.goal = null; b.al = 0; } };
  // Eine Spieluhr lockt an, solange niemand direkt vor der Nase steht. Stelz bleibt trotzdem stehen, wenn man ihn ansieht
  const uhr = b.rest <= 0 && !(b.flee > 0) && (W.ge || []).find(g => Math.hypot(g[1] - b.x, g[2] - b.z) < 18); if (uhr && !open.some(p => D(p) < 2.3) && !(b.k === 'stelz' && su.some(p => seen(p, b.x, b.z)))) { b.al = .35; b.mem = 0; b.goal = null; b.wait = 1; b.clack = 0; if (Math.hypot(uhr[1] - b.x, uhr[2] - b.z) > 1.1) go(b, uhr[1], uhr[2], b.k === 'motte' ? 2.2 : 2.4, dt); else { idle(); b.rot += angD(Math.atan2(uhr[1] - b.x, uhr[2] - b.z), b.rot) * Math.min(1, dt * 4); } return; }
  if (b.k === 'hauer') {
    for (const p of su) { const n = p.nz; if (n[0] !== (hs.q[p.id + b.k] || 0)) { hs.q[p.id + b.k] = n[0]; if (n[3] > 0 && Math.hypot(n[1] - b.x, n[2] - b.z) < n[3] && b.rest <= 0) { b.mem = 7; b.goal = [n[1], n[2]]; b.wait = 0; if (b.snd < W.t) { b.snd = W.t + 6; ev('orgel', b.x, b.z); } } } }
    let t = null, bd = 99; if (b.rest <= 0) for (const p of open) { const d = D(p); if (d < (p.c ? 5.5 : p.L ? 11 : 8) && (d < 2.6 || Math.abs(angD(Math.atan2(p.x - b.x, p.z - b.z), b.rot)) < 1.15) && sieht(b, p) && d < bd) { t = p; bd = d; } }
    if (t) { if (b.al < .5) ev('orgel', b.x, b.z); b.al = 1; b.mem = 4; b.goal = [t.x, t.z]; b.last = t.id; go(b, t.x, t.z, 2.85, dt); if (bd < 1.35) strike(t); return; }
    const lk = su.find(p => p.h >= 0 && p.id === b.last && b.al > .5 && b.mem > 2.6 && D(p) < 3.2); if (lk) return strike(lk);
    if (b.mem > 0 && b.goal) { b.mem -= dt; b.al = Math.max(.3, b.al - dt * .15); if (go(b, b.goal[0], b.goal[1], 2.3, dt) < 1.6) { b.mem -= dt * 2; } if (b.mem <= 0) { b.goal = null; b.wait = 1.5; } } else { b.al = Math.max(0, b.al - dt); roam(1.45, .45); }
  } else if (b.k === 'stelz') {
    const w = su.some(p => seen(p, b.x, b.z)); if (b.flee > 0) { b.flee -= dt; b.al = 0; b.goal = b.goal || randFree(b.x, b.z, 15, 45); if (go(b, b.goal[0], b.goal[1], 3.4, dt) < 1) b.goal = null; if (b.flee <= 0) { b.goal = null; b.watch = 0; } return; }
    if (w) { b.watch += dt; b.clack = 0; b.mv = 0; if (b.watch > 4.2) { b.flee = 8 + Math.random() * 5; b.goal = null; ev('klack', b.x, b.z); } return; }
    b.watch = Math.max(0, b.watch - dt * .3); if (b.rest > 0 || !open.length) { b.al = 0; return roam(2.4, .2); }
    const t = open.slice().sort((p, q) => D(p) - D(q))[0], d = D(t); b.al = d < 5 ? 1 : .2;
    if (d < 1.9 && sieht(b, t)) { idle(); if (!b.clack) ev('klack', b.x, b.z); b.clack += dt; b.rot = Math.atan2(t.x - b.x, t.z - b.z); if (b.clack > 1.3 / hs.v) { strike(t); b.clack = 0; } } else { b.clack = 0; go(b, t.x, t.z, d > 14 ? 2.6 : 2.1, dt); }
  } else if (b.k === 'motte') {
    let t = null, bd = 99; if (b.rest <= 0) for (const p of open) if (p.L) { const d = D(p); if (d < bd && (d < 5 || (d < 14 && sieht(b, p)))) { t = p; bd = d; } }
    if (t) { if (b.al < .4) ev('zirp', b.x, b.z); b.al = Math.min(1, b.al + dt); b.mem = 1.3; b.goal = [t.x, t.z]; go(b, t.x, t.z, b.al < .9 ? 1.6 : 3.1, dt); if (bd < 1.2) strike(t); }
    else if (b.mem > 0 && b.goal) { b.mem -= dt; b.al *= .98; go(b, b.goal[0], b.goal[1], 2, dt); if (b.mem <= 0) { b.goal = randFree(b.x, b.z, 9, 40); b.wait = 0; b.rest = 3; } } else { b.al = Math.max(0, b.al - dt); roam(1.7, .5); }
  } else {
    const lit = open.find(p => p.L && D(p) < 8 && Math.abs(angD(Math.atan2(-(b.x - p.x), -(b.z - p.z)), p.y)) < .4 + Math.atan(.3 / D(p)) && zuSehen(p.x, p.z, p.c ? 1.02 : 1.64, b.x, b.z, 'pfennig')); b.watch = lit ? b.watch + dt : Math.max(0, b.watch - dt);
    if (b.watch > .9) { b.watch = 0; b.flee = 22; b.goal = randFree(b.x, b.z, 16, 50); b.wait = 0; ev('quak', b.x, b.z); }
    if (b.flee > 0) { b.flee -= dt; if (b.goal && go(b, b.goal[0], b.goal[1], 4, dt) < .7) { b.goal = null; b.wait = 3; } else if (!b.goal) idle(); return; }
    const t = open.find(p => D(p) < 1.1); if (t && b.rest <= 0) { ev('biss', t.x, t.z, t.id); if (!NET.solo) hurt(t.id, 1, 'pfennig'); b.rest = 9; b.flee = 14; b.goal = randFree(b.x, b.z, 12, 40); return; }
    const s = SPOTS.O, gx = s.x + s.a * 1.7, gz = s.z + s.b * 1.7; if (W.pw) { if (go(b, gx, gz, 1.8, dt) < .5) { W.pw = 0; W.gs = 0; ev('aus', gx, gz); b.flee = 0; } } else idle();
  }
}

/* ---------- Bild ---------- */
const v3 = new T3.Vector3(), cv = $('c'), ren = new T3.WebGLRenderer({ canvas: cv, antialias: !touch, powerPreference: 'high-performance' }); ren.outputColorSpace = T3.SRGBColorSpace; ren.toneMapping = T3.ACESFilmicToneMapping; ren.shadowMap.type = T3.PCFSoftShadowMap;
const cam = new T3.PerspectiveCamera(72, 1, .08, 90); cam.rotation.order = 'YXZ'; const sc = WORLD.scene; sc.add(cam);
function gfx() { ren.setPixelRatio(Math.min(devicePixelRatio || 1, SAVE.high ? 1.75 : 1)); ren.shadowMap.enabled = SAVE.high; WORLD.torch.castShadow = SAVE.high; ren.toneMappingExposure = SAVE.bright; sc.traverse(o => { if (o.material) o.material.needsUpdate = true; }); size(); }
function size() { const w = innerWidth, h = innerHeight; ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 82 : 70; cam.updateProjectionMatrix(); me.half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect); }
addEventListener('resize', size);

let mode = 'load', paused = false, time = 0, rid = 0, evSeen = 0, ents = new Map(), scareT = 0, scareD = 1, scareFig = {}, scareK = '', scareCb = null, shownItems = '', task = '', revT = 0, killed = false, specI = 0, wasSt = 0, wasHp = 1, stepN = 0, heart = 0, msgT = 0, plan = false, endT = 0;
const msg = (t, s = 3.2) => { $('msg').textContent = t; $('msg').style.opacity = 1; msgT = s; };
const SCR = ['menu', 'figs', 'edit', 'help', 'opt', 'mp', 'pause', 'end']; const show = s => { SCR.forEach(k => $(k).hidden = k !== s); };
let WM = null; const wesenM = () => WM = WM || FIG.wesen(); // das Wesen gibt es nur einmal
function entity(key, kind, rolle) { let e = ents.get(key); if (e && (e.kind !== kind || (rolle && e.rolle !== rolle))) { sc.remove(e.m.root); ents.delete(key); e = null; } if (!e) { const m = kind === 'mensch' ? FIG.mensch(rolle) : kind === 'wesen' ? wesenM() : FIG[kind](); sc.add(m.root); e = { kind, rolle, m, x: null, z: 0, rot: 0, mv: 0, al: 0, step: 0, sn: 0, snd: 0 }; ents.set(key, e); } return e; }
// Überlebende erschrecken sichtbar, wenn eine Maschine nah ist
const angst = (x, z) => { let n = 99; ents.forEach(e => { if (e.kind !== 'mensch' && e.x !== null) n = Math.min(n, Math.hypot(e.x - x, e.z - z)); }); return clamp((7 - n) / 4, 0, 1); };
const aufHolz = (x, z) => ['gast', 'flur'].includes(zone(idx(x), idx(z)));
const clearEnts = () => { ents.forEach(e => sc.remove(e.m.root)); ents.clear(); };
function put(e, dt, x, z, rot, mv, al, step, o) {
  if (e.x === null || Math.hypot(x - e.x, z - e.z) > 5) { e.x = x; e.z = z; e.rot = rot; e.step = step; } const k = Math.min(1, dt * 12); e.x += (x - e.x) * k; e.z += (z - e.z) * k; e.rot += angD(rot, e.rot) * k; e.mv += (mv - e.mv) * k; e.al += (al - e.al) * Math.min(1, dt * 5); e.step += (step - e.step) * k;
  e.m.root.visible = scareT <= 0; e.m.root.position.set(e.x, gy(e.x, e.z), e.z); e.m.root.rotation.y = e.rot; e.m.anim(time + (e.m.root.id % 7), { move: e.mv, alert: e.al, step: e.step, ...o });
  const n = Math.floor(e.step + .5), P = [e.x, e.z]; if (mode === 'play') { if (n !== e.sn) { e.sn = n; if (e.kind === 'hauer') SND.S.hauer(P); else if (e.kind === 'stelz') SND.S.stelz(P); else if (e.kind === 'pfennig') SND.S.huepf(P); else if (e.kind === 'wesen') SND.S.wesen(P); else if (e.kind === 'mensch') SND.S.step(P, .2, aufHolz(e.x, e.z)); } e.snd -= dt; if (e.snd < 0) { if (e.kind === 'motte') { e.snd = .11 - e.al * .035; if (Math.hypot(e.x - me.x, e.z - me.z) < 17) SND.S.motte(P); } else if (e.kind === 'hauer') { e.snd = 7 + Math.random() * 8; SND.S.orgel(P); } else if (e.kind === 'wesen') { e.snd = 3.4 + Math.random() * 2; if (W && W.wz && W.wz[5] === 2) SND.S.schrei(P); else if (!stopf) SND.S.atem(P); } else e.snd = 9; } }
}
// Werde ich gerade getragen (2) oder eingenäht (3)?
const imGriff = id => W && W.wz && W.wz[6] === id && W.wz[5] > 1 && W.wz[5] < 4 ? W.wz[5] : 0;
/* ---------- Eingenäht werden: aus den Augen des Opfers ---------- */
let stopf = null, stopfAus = null;
function stopfStart(cb, t = 0) { if (stopf) { stopf.cb = cb || stopf.cb; return; } stopf = { t, cb, n: -1 }; aufstehen(); closeTask(); me.hid = -1; $('slit').hidden = true; plan = false; document.body.classList.add('kino'); $('skip').hidden = !cb; if (stopfAus) stopfAus(); stopfAus = SND.S.stopfen(0); }
function stopfEnde(fertig) { if (!stopf) return; const c = stopf.cb; if (c || fertig) (window.glutwerkErfolg || function () { })('rg-tod-kostuem'); stopf = null; KOST.kopf.visible = true; if (!fertig && stopfAus) stopfAus(); stopfAus = null; document.body.classList.remove('kino'); $('skip').hidden = true; $('maske').style.opacity = 0; $('black').style.opacity = 0; blutWeg(); WORLD.face.intensity = 0; cam.rotation.z = 0; if (c) c(); }
const bc = $('blut').getContext('2d'); function blutWeg() { bc.clearRect(0, 0, 640, 400); }
function blutBild(n) { if (!SAVE.blut) return; for (let i = 0; i < n; i++) { const x = Math.random() * 640, y = Math.random() * 400, r = 5 + Math.random() * Math.random() * 60; bc.globalAlpha = .75 + Math.random() * .25; bc.fillStyle = ['#5a0507', '#74090b', '#420305'][i % 3]; bc.beginPath(); bc.arc(x, y, r * .72, 0, 7); bc.fill(); for (let a = 0; a < 16; a++) { const q = Math.random() * PI2, k = r * (.45 + Math.random() * .5), z = r * (.12 + Math.random() * .28); bc.beginPath(); bc.arc(x + Math.cos(q) * k, y + Math.sin(q) * k, z, 0, 7); bc.fill(); } for (let k = 0; k < 5; k++) { const a = Math.random() * PI2, e = r * (1.2 + Math.random() * 1.6); bc.beginPath(); bc.arc(x + Math.cos(a) * e, y + Math.sin(a) * e, 1 + Math.random() * r * .16, 0, 7); bc.fill(); } if (r > 14) for (let k = 0; k < 2; k++) { const u = x + (Math.random() - .5) * r, l = r * (1 + Math.random() * 2.6), b = r * (.05 + Math.random() * .07); bc.fillRect(u - b, y, b * 2, l); bc.beginPath(); bc.arc(u, y + l, b * 1.7, 0, 7); bc.fill(); } } }
function stopfFrame(dt) {
  if (!stopf) return; stopf.t = Math.max(stopf.t + dt, !stopf.cb && imGriff(NET.id) === 3 ? W.wz[7] : 0); const t = stopf.t, w = WERKSTATT, ru = SAVE.soft ? .25 : 1, n = Math.floor((t - 3.3) / .45), st = t > 3.3 && t < 6.9 ? Math.pow(1 - ((t - 3.3) % .45) / .45, 3) : 0, kl = [1.3, 2, 2.7].reduce((a, q) => a + (t > q ? Math.exp(-(t - q) * 9) : 0), 0), tief = Math.min(1, t / .9);
  cam.position.set(w.x + (Math.random() - .5) * (.03 * st + .05 * kl) * ru, w.y + 1.3 + tief * .66 + (Math.random() - .5) * .04 * kl * ru, w.z - .02); KOST.kopf.visible = t < 7.1; const ab = clamp((t - .9) / .35, 0, 1) * clamp((3.15 - t) / .4, 0, 1); cam.rotation.set(.3 * (1 - tief) + .03 - ab * .42 + Math.sin(t * 3.1) * .03 * ru + st * .05 * ru, Math.sin(t * 2.3) * .13 * ru * (t < 6.7 ? 1 : .3), Math.sin(t * 1.7) * .06 * ru + kl * .08 * ru);
  WORLD.face.position.set(w.x + .45, w.y + 2.25, w.z - .3); WORLD.face.intensity = 4.2 + Math.sin(time * 21) * 1.2; if (n !== stopf.n && t > 3.3 && t < 6.9) { stopf.n = n; blutBild(3 + n); } if (stopf.k !== (t > 2.7 ? 3 : t > 2 ? 2 : t > 1.3 ? 1 : 0)) { stopf.k = t > 2.7 ? 3 : t > 2 ? 2 : t > 1.3 ? 1 : 0; if (stopf.k) blutBild(2); }
  $('red').style.opacity = SAVE.blut ? clamp(st * .5 + kl * .4, 0, .7) : 0; $('maske').style.opacity = clamp((t - 7) / .7, 0, 1); $('black').style.opacity = clamp((t - 8) / .6, 0, 1); if (t > NAEHZEIT) stopfEnde(true);
}
/* ---------- Am Schreibtisch: Kameras und Tore ---------- */
let kamZu = 0, kamBit = 0; const kn = $('kamn'), kg = kn.getContext('2d');
function hinsetzen() { if (peers().some(p => p.id !== NET.id && p.si)) return msg('Schon besetzt!'); Object.assign(me, { sitz: true, x: STUHL.x, z: STUHL.z, yaw: 0, pitch: .12, crouch: false, mv: 0, cam: W.pw ? kamZu : -1 }); key = {}; joy = null; joyV = [0, 0]; look = null; $('stick').hidden = true; plan = false; SND.S.stuhl(); wasLocked = false; if (document.pointerLockElement) document.exitPointerLock(); $('kam').hidden = false; document.body.classList.add('sitzt'); kamera(me.cam); }
function aufstehen() { if (!me.sitz) return; me.sitz = false; me.cam = -1; me.z = STUHL.z + .75; me.yaw = 0; me.pitch = 0; $('kam').hidden = true; document.body.classList.remove('sitzt', 'kamera'); if (mode === 'play') { SND.S.stuhl(); lock(); } }
function kamera(i) { if (i >= 0 && !(W && W.pw)) { SND.S.klick(); msg('Ohne Strom bleiben die Bildschirme schwarz.'); i = -1; } me.cam = i; if (i >= 0) { kamZu = i; kamBit |= 1 << i; if (kamBit === 255 && !SAVE.st.kam) { SAVE.st.kam = 1; save(); } SND.S.kamera(); me.rausch = .35; } document.body.classList.toggle('kamera', i >= 0); }
const kamTaste = c => { if (/^(Digit|Numpad)[1-8]$/.test(c)) return kamera(+c.slice(-1) - 1); ({ KeyE: aufstehen, KeyS: aufstehen, KeyA() { kamera((kamZu + 7) % 8); }, KeyD() { kamera((kamZu + 1) % 8); }, ArrowLeft() { kamera((kamZu + 7) % 8); }, ArrowRight() { kamera((kamZu + 1) % 8); }, Space() { kamera(me.cam >= 0 ? -1 : kamZu); }, KeyQ() { req({ a: 'door', d: 0 }); }, KeyR() { req({ a: 'door', d: 1 }); } }[c] || (() => { }))(); };
{ const b = (e, t, f) => { const o = document.createElement('button'); o.className = 'b q'; o.textContent = t; o.onclick = () => { if (!paused) f(); }; $(e).append(o); return o; }; KAM.forEach((k, i) => b('kaml', k.n, () => kamera(i)).dataset.k = i + 1); [0, 1].forEach(i => b('kamt', '', () => req({ a: 'door', d: i }))); b('kamu', 'Kamera aus', () => kamera(me.cam >= 0 ? -1 : kamZu)); b('kamu', 'Aufstehen', aufstehen); }
let kamT = 0; function kamFrame(dt) {
  if (!me.sitz) return; if (me.cam >= 0 && !W.pw) kamera(-1); me.rausch = Math.max(0, (me.rausch || 0) - dt); if ((kamT -= dt) > 0) return; kamT = .07; const an = me.cam >= 0;
  if (an) { const g = kg, r = me.rausch > 0 ? .8 : W.wz && Math.hypot(W.wz[0] - KAM[me.cam].x, W.wz[1] - KAM[me.cam].z) < 12 ? .3 : .1; g.clearRect(0, 0, 200, 120); for (let i = 0; i < 900 * r + 60; i++) { const v = Math.random() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},${.25 + r * .6})`; g.fillRect(Math.random() * 200, Math.random() * 120, 1 + Math.random() * 5, 1); } }
  $('kamo').textContent = an ? `KAM ${me.cam + 1}` : ''; [...$('kaml').children].forEach((e, i) => { e.classList.toggle('on', i === me.cam); e.disabled = !W.pw; }); [...$('kamt').children].forEach((e, i) => { const zu = W.dr[i], t = (i ? 'Tor Süd' : 'Tor West') + (zu ? ': zu' : ': offen'); if (e.textContent !== t) e.textContent = t; e.classList.toggle('on', !!zu); }); $('kamd').style.width = W.dp * 100 + '%'; const o = $('kamu').firstElementChild, t = an ? 'Kamera aus' : 'Kamera an'; if (o.textContent !== t) o.textContent = t;
}
// Figuren schon beim Rundenstart bauen und für die Grafikkarte vorbereiten, sonst ruckelt es beim ersten Auftritt
function vorladen() {
  const l = [...new Set([...W.bots.map(b => b[0]), ...peers().filter(p => isM(p.r)).map(p => p.r)])]; l.forEach(n => { if (!scareFig[n]) { scareFig[n] = FIG[n](); sc.add(scareFig[n].root); } });
  // Einmal alles zeichnen, auch was hinter einem oder im Keller liegt. Sonst lädt die Grafikkarte es erst beim ersten Hinsehen, und das Bild hängt
  W.bots.forEach((b, i) => entity('b' + i, b[0])); peers().forEach(p => { if (p.id !== NET.id || isM(p.r)) entity(p.id, isM(p.r) ? p.r : 'mensch', isM(p.r) ? '' : p.r + ':' + p.k); }); // dieselben Figuren, die gleich mitspielen
  const w = wesenM(), leute = Object.keys(SURV).map(n => FIG.mensch(n)), weg = [], frei = []; sc.add(w.root, ...leute.map(m => m.root)); sc.traverse(o => { if (!o.visible) { weg.push(o); o.visible = true; } if (o.frustumCulled) { frei.push(o); o.frustumCulled = false; } });
  try { ren.setScissorTest(true); ren.setScissor(0, 0, 2, 2); ren.render(sc, cam); if (HAND) { const v = HAND.root.visible; HAND.root.visible = true; ren.render(handSz, handCam); HAND.root.visible = v; } } catch (_) { } ren.setScissorTest(false); weg.forEach(o => o.visible = false); frei.forEach(o => o.frustumCulled = true); sc.remove(w.root, ...leute.map(m => m.root)); l.forEach(n => scareFig[n].root.visible = false);
}
function begin() {
  aufstehen(); stopfEnde(false); KOST.leer(); blutWeg(); kamBit = 0; blutX = null; rid = W.rid; mode = 'play'; bereit = false; losT = 0; losZeig(0); paused = false; clearEnts(); WORLD.clearItems(); shownItems = ''; gateOpen = false; shut[0] = shut[1] = false; DOORS.forEach(d => d.form.an = 0); FORM.tor.y0 = 0; doorVer++; WORLD.gate.position.y = 0; evSeen = Math.max(0, ...W.ev.map(e => e[0])); killed = false; endT = 0; scareT = 0; scareCb = null; Object.values(scareFig).forEach(f => f.root.visible = false);
  const M = isM(me.role), s = M ? SPAWN[me.role] : [START[0] + (Math.random() * 2 - 1) * (NET.solo ? 0 : 1), START[1] + (NET.solo ? 0 : Math.random() * 1.6 - .8)];
  Object.assign(me, { x: s[0], z: s[1], yaw: M ? Math.PI : 0, pitch: 0, light: false, crouch: false, hid: -1, mv: 0, step: 0, bat: 1, sta: 1, cd: M ? 5 : 0, teil: 'leer', will: 'lampe', zug: 0, hoch: 0, dreh: 0, lade: 1, kd: 0, rmb: false, hochT: false, kurbelt: false, wund: false, act: 0, atk: 0, hurtT: 0, hebel: false, hz: 0, zug2: 0, unten: 0 }); WORLD.hebel.z = 0; WORLD.hebel.set(0); WORLD.hebel.hand.visible = false; wasSt = 0; wasHp = st(NET.id)[0]; plan = false;
  handBau(M ? null : me.role); vorladen(); WORLD.setPower(1); show(''); $('hud').hidden = false; $('touch').hidden = !touch; $('topb').hidden = false; closeTask(); $('slit').hidden = true; hudRole(); key = {}; if (!W.p[NET.id]) wasSt = 2;
  msg(M ? 'Fang die Überlebenden, bevor sie das Tor öffnen!' : NET.solo ? (W.end ? 'Endlosschicht: Wie viele Aufgaben schaffst du?' : `Schicht ${W.night}: ${NIGHT[W.night].t} Aufgaben, dann ans Tor.`) : 'Erledigt zusammen alle Aufgaben!', 5); lock();
}
function endRound() { if (stopf) { stopf.cb = null; stopfEnde(false); } aufstehen(); closeTask(); geraete([]); handBau(null); $('sucher').hidden = true; document.body.classList.remove('planauf'); clearEnts(); WORLD.clearItems(); WORLD.setPower(1); $('hud').hidden = $('touch').hidden = $('topb').hidden = true; rid = 0; $('red').style.opacity = 0; $('black').style.opacity = 0; scareT = 0; Object.values(scareFig).forEach(f => f.root.visible = false); if (document.pointerLockElement) document.exitPointerLock(); }
function hudRole() { const M = isM(me.role), ab = M ? !NET.solo && MACH[me.role].ab : WERK[me.role].n; $('bars').style.display = M ? 'none' : ''; $('tQ').hidden = !ab; $('tF').hidden = $('tC').hidden = $('tR').hidden = M; $('tE').textContent = M ? 'Angriff' : 'Aktion'; if (ab) $('tQ').textContent = ab.split(' ')[0].slice(0, 9); }

/* ---------- Schreckmoment ---------- */
function scare(k, dur, cb) {
  if (!scareFig[k]) { scareFig[k] = FIG[k](); sc.add(scareFig[k].root); } Object.values(scareFig).forEach(f => f.root.visible = false); scareK = k; scareD = scareT = dur; scareCb = cb; msgT = 0; $('msg').style.opacity = 0; let best = -1, by = me.yaw; // dorthin schauen, wo nach vorn und zu den Seiten Platz ist, sonst verdeckt eine Wand die halbe Figur
  const room = (a, m) => { let d = 0; while (d < m && FORM.frei(me.x - Math.sin(a) * d, me.z - Math.cos(a) * d, .12, 1.7)) d += .2; return d; }; for (let i = 0; i < 24; i++) { const a = me.yaw + i * PI2 / 24, q = room(a, 4) + Math.min(room(a - .45, 3), room(a + .45, 3)) * 1.6 + Math.min(room(a - .85, 2.2), room(a + .85, 2.2)); if (q > best + .05) { best = q; by = a; } } me.yaw = by; me.pitch = 0; closeTask(); me.hid = -1; $('slit').hidden = true; SND.S.schreck(k, SAVE.soft); cam.position.set(me.x, gy(me.x, me.z) + 1.62, me.z);
}
function scareFrame(dt) {
  if (scareT <= 0) return; scareT -= dt; const p = 1 - scareT / scareD, f = scareFig[scareK], q = Math.min(1, p * 4.5), e = 1 - Math.pow(1 - q, 3), d = 3.6 - e * ({ hauer: 2.05, stelz: 1.95, motte: 2.45, pfennig: 2.55 }[scareK]) - p * .15, sh = SAVE.soft ? .01 : .05 * (1 - p * .5);
  cam.rotation.set((Math.random() - .5) * sh, me.yaw + (Math.random() - .5) * sh, (Math.random() - .5) * sh * 1.6); const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw);
  f.root.visible = true; f.root.position.set(cam.position.x + fx * d, cam.position.y - f.face - (scareK === 'stelz' ? .1 : .04), cam.position.z + fz * d); f.root.rotation.y = me.yaw; f.anim(time, { move: .3, alert: 1, step: time * 3, scare: SAVE.soft ? .5 : 1 });
  f.root.updateMatrixWorld(true); f.p.head.getWorldPosition(v3); const D2 = 2.5 - e * ({ hauer: 1.15, stelz: 1.2, motte: 1.45, pfennig: 1.2 }[scareK]) - p * .12, low = { hauer: .22, stelz: .06, motte: .05, pfennig: -.06 }[scareK]; f.root.position.x += cam.position.x + fx * D2 - v3.x; f.root.position.z += cam.position.z + fz * D2 - v3.z; f.root.position.y += cam.position.y - low - v3.y;
  WORLD.face.position.set(cam.position.x + fx * .3, cam.position.y - .5, cam.position.z + fz * .3); WORLD.face.intensity = 7; $('black').style.opacity = p > .82 && scareCb ? (p - .82) * 5.6 : 0;
  if (scareT <= 0) { f.root.visible = false; WORLD.face.intensity = 0; $('black').style.opacity = 0; const c = scareCb; scareCb = null; c && c(); }
}

/* ---------- Eingabe ---------- */
let key = {}, joy = null, look = null, wasLocked = false, joyV = [0, 0], tR = false; const hold = { E: false };
const lock = () => { if (!touch && !task && !me.sitz && !stopf && mode === 'play' && !paused && cv.requestPointerLock) { try { const p = cv.requestPointerLock({ unadjustedMovement: true }); /* rohe Mausdaten: ohne die Sprünge, die Windows beim Zurücksetzen des Zeigers macht */ p && p.catch && p.catch(e => { if (e && e.name === 'NotSupportedError' && !me.sitz && !stopf && mode === 'play' && !paused && !task) { const q = cv.requestPointerLock(); q && q.catch && q.catch(() => { }); } }); } catch (_) { } } };
document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === cv; if (l && (me.sitz || stopf)) return document.exitPointerLock(); mausNeu(); if (l) wasLocked = true; else { if (wasLocked && mode === 'play' && !task && !paused && scareT <= 0 && !me.sitz && !stopf) pause(true); wasLocked = false; } });
// Browser melden bei eingefangener Maus manchmal einen einzelnen Riesensprung, vor allem nach einem Ruckler. Ein Ausreißer wird
// zurückgehalten und zählt nur, wenn die nächste Meldung in dieselbe Richtung weitergeht (echte schnelle Drehung).
const MF = { m: 0, t: 0, x: 0, y: 0, da: false }, mausNeu = () => { MF.m = 0; MF.da = false; };
function mausEcht(x, y, t) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null; const l = Math.hypot(x, y); if (!l) return null; const pause = t - MF.t; MF.t = t; if (pause > 120) MF.m = 0; if (MF.da && pause > 120) MF.da = false;
  if (l > Math.max(45, MF.m * 2.2 + 22)) { const h = Math.hypot(MF.x, MF.y); if (MF.da && l < 700 && h < 700 && (x * MF.x + y * MF.y) / (l * h) > .8) { MF.da = false; MF.m = l; return MF.lag ? [x, y] : [x + MF.x, y + MF.y]; } MF.lag = pause > 60; /* aufgestaut während eines Hängers: wird nie nachgeholt */ MF.da = true; MF.x = x; MF.y = y; return null; }
  if (MF.da) { const h = Math.hypot(MF.x, MF.y), echt = l > h * .3 && h < 700 && (x * MF.x + y * MF.y) / (l * h) > .8; MF.da = false; if (echt && !MF.lag) { MF.m = l; return [x + MF.x, y + MF.y]; } }
  MF.m += (l - MF.m) * .4; return [x, y];
}
const turn = (dx, dy, k) => { if (scareT > 0 || paused || stopf) return; if (me.sitz) { if (me.cam >= 0) return; me.yaw = clamp(me.yaw - dx * k * SAVE.sens, -1.9, 1.9); me.pitch = clamp(me.pitch - dy * k * SAVE.sens, -.8, .8); return; } if (me.hebel) { me.zug2 = clamp((me.zug2 || 0) + dy * k * .85, -.2, .5); return; } if (me.kurbelt) return kreis(dx, dy); me.yaw -= dx * k * SAVE.sens; me.pitch = clamp(me.pitch - dy * k * SAVE.sens, -1.35, 1.35); };
cv.addEventListener('pointerdown', e => {
  SND.start(); maus = e.pointerType === 'mouse'; if (mode !== 'play' || paused) return; if (stopf) { if (stopf.cb && stopf.t > .8) { const q = stopf; setTimeout(() => stopf === q && stopfEnde(false), 380); } return; } /* kurz warten, sonst trifft derselbe Tipp den Knopf dahinter */ if (me.sitz) { if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; } if (maus) { if (document.pointerLockElement !== cv) { lock(); look = { id: e.pointerId, x: e.clientX, y: e.clientY }; } if (isM(me.role) && e.button === 0) attack(); return; }
  try { cv.setPointerCapture(e.pointerId); } catch (_) { } if (e.clientX < innerWidth * .45 && !joy) { joy = { id: e.pointerId, x: e.clientX, y: e.clientY }; const s = $('stick'); s.hidden = false; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
// Rechte Maustaste hält das Werkzeug vor sich, die linke benutzt es. (mousedown, weil Zeiger-Ereignisse nur die erste Taste melden)
let maus = false; addEventListener('mousedown', e => { if (!maus || mode !== 'play' || paused || task || isM(me.role) || document.pointerLockElement !== cv) return; if (e.button === 2) { me.rmb = true; if (alive()) me.will = 'werk'; } if (e.button === 0) benutzen(); }); addEventListener('mouseup', e => { if (e.button === 2) me.rmb = false; });
addEventListener('pointermove', e => {
  if (document.pointerLockElement === cv) { const m = mausEcht(e.movementX, e.movementY, performance.now()); return m && turn(m[0], m[1], .0023); }
  if (joy && e.pointerId === joy.id) { let x = (e.clientX - joy.x) / 50, y = (e.clientY - joy.y) / 50; const l = Math.hypot(x, y); if (l > 1.15) { x /= l / 1.15; y /= l / 1.15; } joyV = [x, y]; $('stick').firstElementChild.style.transform = `translate(${x * 38}px,${y * 38}px)`; } else if (look && e.pointerId === look.id) { turn(e.clientX - look.x, e.clientY - look.y, .0062); look.x = e.clientX; look.y = e.clientY; }
});
const up = e => { if (joy && e.pointerId === joy.id) { joy = null; joyV = [0, 0]; $('stick').hidden = true; $('stick').firstElementChild.style.transform = ''; } if (look && e.pointerId === look.id) look = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return; if (stopf) { if (stopf.cb && stopf.t > .5 && !e.repeat && ['Escape', 'KeyE', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); stopfEnde(false); } return; } if (me.sitz && mode === 'play' && !paused) { if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.code === 'Escape') return aufstehen(); if (!e.repeat) kamTaste(e.code); return; } if (e.code === 'Escape') { if (task) closeTask(true); else if (mode === 'play') pause(!paused); return; } if (mode !== 'play' || paused || e.repeat) return; key[e.code] = 1; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  ({ KeyE() { task ? closeTask(true) : act(); }, KeyF: flash, KeyC: duck, KeyQ: ability, KeyM() { plan = !plan; }, Tab() { plan = !plan; } }[e.code] || (() => { }))(); if (e.code === 'KeyE') hold.E = true;
});
addEventListener('keyup', e => { delete key[e.code]; if (e.code === 'KeyE') hold.E = false; }); addEventListener('blur', () => { key = {}; hold.E = false; me.rmb = false; }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('dragstart', e => e.preventDefault());
const tb = (i, d, u) => { const b = $(i); b.addEventListener('pointerdown', e => { e.preventDefault(); SND.start(); if (!paused) d(); }); if (u) ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => b.addEventListener(n, u)); };
tb('tE', () => { hold.E = true; if (me.hoch > .7 && !isM(me.role)) benutzen(); else act(); }, () => hold.E = false); tb('tQ', () => ability()); tb('tF', () => flash()); tb('tC', () => duck()); tb('tR', () => tR = true, () => tR = false); tb('tM', () => plan = !plan);
const alive = () => mode === 'play' && !!W && st(NET.id)[1] === 0;
function flash() { if (isM(me.role) || !alive() || me.hid >= 0) return; if (me.will === 'lampe') me.will = 'leer'; else { me.will = 'lampe'; me.hochT = false; if (me.bat <= 0) msg('Lampe leer. Halte Kurbel gedrückt.'); } }
function duck() { if (!isM(me.role) && me.hid < 0) me.crouch = !me.crouch; }
function ability() {
  if (!alive()) return; if (!isM(me.role)) { if (me.hid >= 0) return; if (me.will !== 'werk') { me.will = 'werk'; me.hochT = true; } else me.hochT = !me.hochT; return; }
  if (NET.solo || me.cd > 0 || st(NET.id)[4] > 0) return; const R = MACH[me.role]; me.cd = R.cd; me.act = R.dur || 0; if (me.role === 'pfennig') req({ a: 'off' }); if (me.role === 'hauer') SND.S.dampf(); if (me.role === 'motte') SND.S.zirp(); if (me.role === 'stelz') SND.S.klack();
}
/* ---------- Hände: Lampe und Werkzeug ziehen, benutzen, aufkurbeln ---------- */
let HAND = null; const handSz = new T3.Scene(), handCam = new T3.PerspectiveCamera(70, 1, .02, 5), handHimmel = new T3.HemisphereLight(0xcfdde2, 0x4a3a2c, 1), handLicht = new T3.DirectionalLight(0xffe2b8, 1); handLicht.position.set(.6, 1.4, .5); handSz.add(handCam, handHimmel, handLicht);
function handBau(rolle) { if (HAND) handCam.remove(HAND.root); HAND = rolle ? FIG.haende(rolle, SAVE.look) : null; if (HAND) { HAND.root.visible = false; handCam.add(HAND.root); } }
const bild = () => { ren.render(sc, cam); if (HAND && HAND.root.visible && mode === 'play' && scareT <= 0) { ren.autoClear = false; ren.clearDepth(); ren.render(handSz, handCam); ren.autoClear = true; } };
// Kurbeln: Maus oder Finger im Kreis bewegen. Gezählt wird, wie weit sich die Bewegungsrichtung dreht
function kreis(dx, dy) { me.kx = (me.kx || 0) + dx; me.ky = (me.ky || 0) + dy; if (Math.hypot(me.kx, me.ky) < 5) return; const a = Math.atan2(me.ky, me.kx); if (me.ka !== undefined) { const d = Math.abs(angD(a, me.ka)); if (d < 1.7) me.kd += d; } me.ka = a; me.kx = me.ky = 0; }
function benutzen() {
  if (!alive() || me.teil !== 'werk' || me.hoch < .7 || me.kurbelt) return; const R = WERK[me.role]; if (me.lade < 1) { SND.S.klick(); return msg(R.auf + (touch ? ': Kurbel halten und mit dem Finger kreisen' : ': R halten und mit der Maus kreisen')); }
  const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw);
  if (me.role === 'blitz') { req({ a: 'flash' }); }
  if (me.role === 'mech') { let d = 1.3; while (d > .2 && !FORM.frei(me.x + fx * d, me.z + fz * d, .12, 1)) d -= .1; req({ a: 'uhr', x: me.x + fx * d, z: me.z + fz * d }); SND.S.metall(); }
  if (me.role === 'lauf') { me.act = 6; SND.S.klick(); msg('Lauf!', 1.5); }
  if (me.role === 'sani') { let t = null, b = 2.6; for (const p of peers()) if (p.id !== NET.id && !isM(p.r) && st(p.id)[1] === 0 && st(p.id)[0] < 2) { const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); if (d < b && (d < .8 || (dx * fx + dz * fz) / d > .4)) { b = d; t = p.id; } } if (!t && st(NET.id)[0] < 2) t = NET.id; if (!t) return msg('Niemand ist verletzt.'); req({ a: 'salbe', t }); }
  me.lade = 0; HAND && HAND.stoss(); SAVE.st.werk = (SAVE.st.werk | 0) | 1 << Object.keys(WERK).indexOf(me.role); save();
}
function haendeTick(dt, s) {
  const da = s[1] === 0 && me.hid < 0 && !me.sitz && !stopf && !task && scareT <= 0, R = WERK[me.role], r = (key.KeyR || tR) && da && !paused; if (me.will !== 'werk') me.hochT = false;
  if (r && me.will === 'leer') me.will = me.lade < 1 ? 'werk' : 'lampe'; const ziel = da ? me.will : 'leer'; // Beim Basteln an einer Aufgabe steckt man alles weg und holt es danach wieder heraus
  if (me.teil !== ziel) { me.zug -= dt / .36; if (me.zug <= 0 || me.teil === 'leer') { me.zug = 0; me.teil = ziel; if (scareT <= 0) SND.S.stoff(); } } else if (me.teil !== 'leer') me.zug = Math.min(1, me.zug + dt / .5);
  const fest = me.teil === ziel && me.zug >= 1, leer = me.teil === 'werk' ? me.lade < 1 : me.teil === 'lampe' && me.bat < 1; me.kurbelt = !!(r && fest && leer);
  const an = me.teil === 'lampe' && me.zug > .92 && me.bat > 0 && da; if (an !== me.light) { me.light = an; SND.S.lampe(); }
  me.hoch = clamp(me.hoch + ((me.rmb || me.hochT) && fest && me.teil === 'werk' && !me.kurbelt ? dt : -dt) / .22, 0, 1); me.dreh = clamp(me.dreh + (me.kurbelt ? dt : -dt) / .28, 0, 1);
  if (me.kurbelt && me.dreh >= 1) { const q = Math.min(me.kd, dt * 10.5), d = q + dt * 2.2; me.kd = Math.min(me.kd - q, 1.2); const vor = Math.floor(me.w / .8); me.w += d; if (Math.floor(me.w / .8) !== vor) { SND.S.ratsche(); if (time > (me.kl || 0)) { me.kl = time + .3; makeNoise(6.5); } }
    if (me.teil === 'lampe') me.bat = Math.min(1, me.bat + d / (PI2 * 3)); else { me.lade += d / (PI2 * R.u); if (me.lade >= 1) { me.lade = 1; SND.S.auf(); msg(R.n + ' ist bereit', 1.6); } } } else { me.kd = 0; me.ka = undefined; }
  $('sucher').hidden = !(me.role === 'blitz' && me.hoch > .6);
  if (HAND) { HAND.anim(time, dt, { teil: me.teil, zug: me.zug, hoch: me.hoch, dreh: me.dreh, w: me.w, an: me.light, voll: me.lade >= 1, lade: me.lade, act: me.act, move: me.mv, step: me.step }); if (scareT > 0 || stopf || s[1] !== 0) HAND.root.visible = false; }
  const hell = (W.pw ? 1.5 : .6) + (me.light ? .6 : 0); handHimmel.intensity += (hell - handHimmel.intensity) * .1; handLicht.intensity += (hell * .9 - handLicht.intensity) * .1;
  const f = innerWidth < innerHeight ? 82 : 70, F = f * (me.role === 'blitz' ? 1 - .26 * me.hoch : 1); if (Math.abs(cam.fov - F) > .05) { cam.fov = F; cam.updateProjectionMatrix(); me.half = Math.atan(Math.tan(F * Math.PI / 360) * cam.aspect); } if (handCam.aspect !== cam.aspect || handCam.fov !== f) { handCam.aspect = cam.aspect; handCam.fov = f; handCam.updateProjectionMatrix(); }
}
// Abgestellte Spieluhren
const uhren = new Map(); function geraete(l) {
  uhren.forEach((u, k) => { if (!l.some(g => g[0] === k)) { sc.remove(u.m.root); uhren.delete(k); } });
  for (const g of l) { let u = uhren.get(g[0]); if (!u) { u = { m: FIG.werkzeug('mech'), n: -1, a: Math.random() * 6 }; u.m.root.scale.setScalar(1.5); u.m.root.rotation.y = u.a; sc.add(u.m.root); uhren.set(g[0], u); } const rest = g[3] - W.t, n = Math.floor(time / .34); u.m.kurbel.rotation.y = -time * 5; u.m.root.position.set(g[1], gy(g[1], g[2]) + .07 + Math.abs(Math.sin(time * 9.2)) * .02, g[2]); if (n !== u.n && rest > .4) { u.n = n; SND.S.spieluhr([g[1], g[2]], n); } }
}
function attack() { if (!alive() || me.atk > 0 || st(NET.id)[4] > 0 || W.t < 9) return; me.atk = 1.4; const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw); let t = null, b = 2.5; for (const p of peers()) if (!isM(p.r) && st(p.id)[1] === 0) { const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); if (d < b && ray(me.x, me.z, p.x, p.z, blocked) && (d < 1 || (dx * fx + dz * fz) / d > .3)) { t = p; b = d; } } SND.S[{ hauer: 'dampf', stelz: 'klack', motte: 'zirp', pfennig: 'quak' }[me.role]](); if (t) req({ a: 'hit', t: t.id }); else { const i = DOORS.findIndex((d, i) => shut[i] && Math.hypot(d.x - me.x, d.z - me.z) < 3); if (i >= 0) req({ a: 'bang', d: i }); } }
const makeNoise = r => { me.nz = [me.nz[0] + 1, +me.x.toFixed(1), +me.z.toFixed(1), r]; };
function target() {
  if (!alive() || isM(me.role) || scareT > 0 || me.sitz || me.hebel) return null; if (me.hid >= 0) return { t: 'leave', s: 'Spind verlassen' }; const L = [], fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), tryIt = (x, z, r, o) => { const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); if (d < r && (d < 1 || (dx * fx + dz * fz) / d > .35)) L.push([d, o]); };
  for (const p of peers()) if (st(p.id)[1] === 1 && !imGriff(p.id)) tryIt(p.x, p.z, 2.2, { t: 'up', id: p.id, s: 'Halten: aufhelfen' }); W.items.forEach(i => tryIt(i[1], i[2], 1.9, { t: 'pick', i: i[0], s: STATION[i[3]].part + ' nehmen' }));
  for (const k in SPOTS) { const p = SPOTS[k]; if (k === 'N' || k === 'O') { if (!W.pw) { if (k === 'N' && !W.gs) tryIt(p.x, p.z, 2.4, { t: 'gen', s: STATION.N.name }); if (k === 'O') tryIt(p.x, p.z, 2.4, W.gs ? { t: 'power', s: STATION.O.name } : { t: 'need', s: 'Erst den Generator anwerfen' }); } } else if (W.tasks[k] === 1) tryIt(p.x, p.z, 2.4, W.need[k] ? { t: 'need', s: 'Es fehlt: ' + STATION[k].part } : { t: 'task', k, s: STATION[k].name }); }
  if (zone(idx(me.x), idx(me.z)) === 'buero') (() => { const dx = STUHL.x - me.x, dz = STUHL.z - me.z, d = Math.hypot(dx, dz); if (d < 1.9 && (dx * fx + dz * fz) / d > .55) L.push([d * .3, { t: 'sitz', s: 'Hinsetzen' }]); })(), DOORS.forEach((d, i) => tryIt(d.lx, d.lz, 2.3, { t: 'door', d: i, s: W.dr[i] ? 'Rolltor öffnen' : 'Rolltor schließen' }));
  LOCKERS.forEach((l, i) => tryIt(l.x, l.z, 2.2, { t: 'hide', i, s: 'Verstecken' })); if (!W.gate && !W.end) tryIt(HEBEL.x - .2, HEBEL.z, 2, allDone() ? { t: 'gate', s: 'Halten: Hebel greifen' } : { t: 'zu', s: 'Hebel ist noch verriegelt' }); L.sort((a, b) => a[0] - b[0]); return L.length ? L[0][1] : null;
}
function act() {
  if (isM(me.role)) return attack(); const g = target(); if (!g) return;
  if (g.t === 'leave') { const l = LOCKERS[me.hid]; me.hid = -1; me.x = l.x + l.a * .6; me.z = l.z + l.b * .6; $('slit').hidden = true; SND.S.metall(); }
  if (g.t === 'hide') { const l = LOCKERS[g.i]; if (peers().some(p => p.id !== NET.id && p.h === g.i)) return msg('Schon besetzt!'); me.hid = g.i; me.will = 'leer'; me.x = l.x; me.z = l.z; me.yaw = Math.atan2(-l.a, -l.b); me.pitch = 0; me.crouch = false; $('slit').hidden = false; SND.S.metall(); }
  if (g.t === 'sitz') hinsetzen(); if (g.t === 'pick') req({ a: 'pick', i: g.i }); if (g.t === 'door') req({ a: 'door', d: g.d }); if (g.t === 'gen') openTask('N', 'gen'); if (g.t === 'need') msg(g.s + '. Schau auf den Plan.'); if (g.t === 'task') openTask(g.k); if (g.t === 'power') openTask('O', 'power'); if (g.t === 'gate') { me.hebel = true; me.zug2 = 0; me.hochT = me.rmb = false; if (me.will === 'werk') me.will = 'leer'; SND.S.stoff(); } if (g.t === 'zu') { me.klemmt = .35; SND.S.metall(); makeNoise(5); msg('Erst alle Aufgaben erledigen.'); }
}
function openTask(k, a) {
  task = k; key = {}; $('hud').classList.add('busy'); if (document.pointerLockElement) document.exitPointerLock(); $('mini').hidden = false; $('mh').textContent = STATION[k].name + ': ' + STATION[k].hint;
  MINI.open(k, me.role === 'mech' || (NET.solo && W.night === 1 && !W.end), { noise: makeNoise, done() { SND.S.gut(); req(a ? { a } : { a: 'done', k }); if (a === 'power') { SAVE.st.strom++; save(); } closeTask(true); } });
}
function closeTask(l) { if (!task) return; task = ''; $('hud').classList.remove('busy'); MINI.close(); $('mini').hidden = true; if (l) lock(); }
$('mx').onclick = () => closeTask(true); MINI.init($('mc'));

/* ---------- Eigene Figur ---------- */
function control(dt) {
  const s = st(NET.id), M = isM(me.role); me.cd = Math.max(0, me.cd - dt); me.act = Math.max(0, me.act - dt); me.atk = Math.max(0, (me.atk || 0) - dt); me.froz = false; let x = 0, y = 0;
  if (me.sitz && (s[1] !== 0 || task)) aufstehen(); const gr = imGriff(NET.id); if (gr || me.sitz || stopf || me.hebel) { me.mv *= .8; if (gr === 2) { me.x = W.wz[0]; me.z = W.wz[1]; } if (gr === 3) { me.x = WERKSTATT.x; me.z = WERKSTATT.vor + .2; if (!stopf) stopfStart(null, W.wz[7]); } if (!M) haendeTick(dt, s); return; } 
  if (!task && scareT <= 0 && !paused && s[1] === 0) { x = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + joyV[0]; y = (key.KeyS || key.ArrowDown ? 1 : 0) - (key.KeyW || key.ArrowUp ? 1 : 0) + joyV[1]; }
  let l = Math.hypot(x, y); const run = !M && (key.ShiftLeft || key.ShiftRight || l > 1.08 && joy) && l > .3 && (me.sta > .02 && !me.tired || me.act > 0) && !me.crouch && me.hoch < .3 && !me.kurbelt; if (l > 1) { x /= l; y /= l; l = 1; }
  const L = me.role === 'lauf', turbo = L && me.act > 0; let sp = M ? MACH[me.role].sp : me.crouch ? 1.45 : run ? (turbo ? 6 : L ? 4.8 : 4.5) : me.kurbelt ? 1.5 : me.hoch > .3 ? 1.9 : 2.7;
  if (M) { if (me.act > 0) sp *= me.role === 'motte' ? 2 : me.role === 'hauer' ? 1.7 : 1; if (s[4] > 0 || W.t < 8 || me.atk > .7) sp = 0; if (me.role === 'stelz' && me.act <= 0 && peers().some(p => !isM(p.r) && st(p.id)[1] === 0 && seen(p, me.x, me.z))) { sp = 0; me.froz = true; } }
  if (me.hid >= 0) sp = 0; const cy = Math.cos(me.yaw), sy = Math.sin(me.yaw), dx = (x * cy + y * sy) * sp * dt, dz = (-x * sy + y * cy) * sp * dt, r = M ? .38 : .27, big = M ? 1.9 : me.crouch ? 1.1 : 1.72, ax = me.x, az = me.z; let mvd = 0;
  if (me.hid < 0) { const n = Math.ceil(Math.hypot(dx, dz) / .12) || 1; for (let i = 0; i < n; i++) { me.x += dx / n; me.z += dz / n; FORM.raus(me, r, big, M); } } mvd = Math.hypot(me.x - ax, me.z - az); if (!l) mvd = 0; me.mv += ((mvd > .001 ? 1 : 0) - me.mv) * Math.min(1, dt * 9); me.step += mvd / (run ? 1.05 : .8);
  const n = Math.floor(me.step + .5); const zo = zone(idx(me.x), idx(me.z)); if (zo !== me.zone && ZONES[zo]) { if (me.zone && msgT <= 0) msg(ZONES[zo], 1.6); me.zone = zo; }
  if (n !== stepN) { stepN = n; if (!M) { SND.S.step(0, me.crouch ? .035 : run ? turbo ? .09 : .2 : .1, aufHolz(me.x, me.z)); if (!me.crouch) makeNoise(run && !turbo ? 14 : 5.5); } else SND.S[{ hauer: 'hauer', stelz: 'stelz', pfennig: 'huepf', motte: 'motte' }[me.role]]([me.x, me.z]); }
  if (M) return; me.sta = clamp(me.sta + (run && !turbo ? -dt / (L ? 7 : 4.5) : dt / 7), 0, 1); if (me.sta <= .02) me.tired = true; if (me.sta > .25) me.tired = false;
  haendeTick(dt, s); if (me.light) { me.bat -= dt / 95; if (me.bat <= 0) { me.bat = 0; msg('Lampe leer. Halte Kurbel gedrückt.'); } }
  const g = hold.E && target(); if (g && g.t === 'up') { revT += dt * (me.role === 'sani' ? 2 : 1); if (revT > 5) { revT = 0; req({ a: 'up', t: g.id }); SND.S.gut(); } } else revT = 0;
  if (me.z > GATE.z + .15 && s[1] === 0 && !me.sent) { me.sent = 1; req({ a: 'out' }); } if (me.z < GATE.z) me.sent = 0;
}
/* ---------- Torhebel: greifen und mit der Maus nach unten ziehen ---------- */
function hebelTick(dt) {
  const L = WORLD.hebel, s = st(NET.id), M = isM(me.role); me.klemmt = Math.max(0, (me.klemmt || 0) - dt); me.hz = me.hz || 0;
  if (me.hebel && (!hold.E || M || s[1] !== 0 || task || scareT > 0 || paused || W.gate || me.hurtT > .9)) { me.hebel = false; if (!W.gate) SND.S.stoff(); }
  if (me.hebel) { // Mausweg zählt, nur festhalten zieht langsam. Je weiter unten, desto schwerer
    const alt = Math.floor(me.hz * 11), z = clamp(me.zug2 || 0, -dt * 1.2, dt * (1.25 - me.hz * .55)); me.zug2 = (me.zug2 || 0) - z; me.hz = clamp(me.hz + z + dt * (key.KeyS || key.ArrowDown ? .42 : .15), 0, 1); if (Math.floor(me.hz * 11) > alt) { SND.S.ratsche(); makeNoise(7); }
    const e = Math.min(1, dt * 7), gx = HEBEL.x - .2 - Math.sin(L.arm.rotation.x) * .7, gyy = 1.4 + Math.cos(L.arm.rotation.x) * .7; me.x += (HEBEL.x - 1.62 - me.x) * e; me.z += (HEBEL.z - .22 - me.z) * e; me.yaw += angD(Math.atan2(-(gx + .25 - me.x), -(HEBEL.z - me.z)), me.yaw) * e; me.pitch += (clamp(Math.atan2(gyy * .55 + .62 - (me.hy || 1.64), 1.15), -.75, .4) - me.pitch) * e; me.crouch = false;
    if (me.hz >= 1) { me.hebel = false; SND.S.bumm(0); makeNoise(20); req({ a: 'gate' }); me.unten = 1.2; }
  } else if (!W.gate && !((me.unten = Math.max(0, (me.unten || 0) - dt)) > 0)) me.hz = Math.max(0, me.hz - dt * .7);
  let z = W.gate ? 1 : me.hz; if (!W.gate) for (const p of peers()) if (p.id !== NET.id && p.hz > z) z = p.hz; if (!me.hebel || W.gate) L.z = (L.z || 0) + (z - (L.z || 0)) * Math.min(1, dt * 14); else L.z = z; L.set(L.z + (me.klemmt > 0 ? Math.sin(time * 55) * .025 : 0) + (me.hebel ? Math.sin(time * 31) * .003 : 0));
  L.hand.visible = !!me.hebel; if (me.hebel) { const w = FIG.lookWert(me.role, FIG.lookListe(SAVE.look)); L.am.color.set(w.c); L.am.emissive.set(w.c).multiplyScalar(.16); L.hm.color.set(w.hand); L.hm.emissive.set(w.hand).multiplyScalar(.1); L.griff.updateWorldMatrix(true, false); v3.copy(cam.position); v3.y -= .62; v3.x += Math.sin(me.yaw - .9) * -.1; v3.z -= .28; L.hand.worldToLocal(v3); L.hand.rotation.y += angD(Math.atan2(v3.x, v3.z), 0) * .5; L.unter.lookAt(cam.position.x - .1, cam.position.y - .85, cam.position.z - .5); }
}
const name = id => { const p = peers().find(q => q.id === id); return p ? p.n : 'Jemand'; };
function watchMe() {
  if (!W) return; const s = st(NET.id), M = isM(me.role);
  if (!M && W.p[NET.id]) { if (s[1] !== wasSt || s[0] < wasHp) { if (s[1] === 0 && s[0] < wasHp) { closeTask(); aufstehen(); me.wund = true; SND.S.treffer(); me.hurtT = 1; if (me.hid >= 0) act(); msg(NET.solo ? 'Getroffen! Noch ein Treffer, und es ist vorbei. Lauf!' : 'Getroffen! Lauf!'); } if (s[1] === 1 && wasSt === 0) { scare(s[2] || 'hauer', 1.5); msg('Du liegst am Boden. Etwas hat dich gehört …', 6); } if (s[1] === 2 && wasSt < 2) { closeTask(); if (NET.solo) { killed = s[2] || 'hauer'; scare(killed, 1.9, () => stopfStart(() => finish(false))); } } if (s[1] === 0 && wasSt === 1) msg('Wieder auf den Beinen!'); if (s[1] === 3 && !NET.solo) msg('Geschafft, du bist draußen!'); wasSt = s[1]; wasHp = s[0]; } }
  for (const e of W.ev) if (e[0] > evSeen) { evSeen = e[0]; const P = [e[2], e[3]], k = e[1]; if (k === 'gut') { SND.S.gut(); msg('Erledigt: ' + (STATION[e[4]] || {}).name); if (allDone()) msg('Alles erledigt. Zieh den Hebel am Tor!', 6); } if (k === 'teil') { SND.S.teil(); msg((STATION[e[4]] || {}).part + ' gefunden'); } if (k === 'aus') { SND.S.strom(); msg('Stromausfall! Wirf im Keller den Generator an.'); } if (k === 'an') { SND.S.stroman(); msg('Der Strom ist wieder da!'); } if (k === 'gen') { SND.S.stroman(); msg('Generator läuft. Jetzt die Hauptsicherung hochschalten!', 5); } if (k === 'tuer') SND.S.rollo(P); if (k === 'heil') { SND.S.heilung(); if (e[4] === NET.id) msg('Verarztet! Du bist wieder fit.'); } if (k === 'bumm') { SND.S.bumm(P); if (!M && s[1] === 0 && zone(idx(me.x), idx(me.z)) === 'buero' && !SAVE.st.tor) { SAVE.st.tor = 1; save(); } } if (k === 'leer' && e[4] === NET.id) { SND.S.klick(); msg(W.pw ? 'Zu wenig Druck. Kurz warten.' : 'Ohne Strom geht das Tor nicht zu.'); } if (k === 'klemmt' && e[4] === NET.id) { SND.S.klick(); msg('Da steht etwas im Tor!'); } if (k === 'tor') { SND.S.tor(P); msg('Das Tor geht auf. Halte durch!', 6); } if (k === 'neu') msg('Neue Aufgaben!'); if (k === 'blitz') { SND.S.blitz(); $('black').style.background = '#fff'; $('black').style.opacity = .8; me.white = .5; } if (k === 'raus') msg(String(e[4]).slice(0, 14) + ' ist entkommen'); if (k === 'biss' && e[4] === NET.id) { me.bat = Math.max(0, me.bat - .5); SND.S.treffer(); SND.S.quak(); makeNoise(20); msg('Pfennig hat deine Batterie angeknabbert!'); } if (k === 'hit') { if (!me.hurtT) SND.S.treffer(); if (SAVE.blut) KOST.fleck(P[0], P[1], .22 + Math.random() * .2); } if (k === 'wesen') { SND.S.atem(e[4] === NET.id ? 0 : P); msg(e[4] === NET.id ? 'Etwas kommt.' : M ? 'Etwas ist aufgewacht.' : 'Etwas holt sich ' + name(e[4]) + '!', 4); } if (k === 'packt') { SND.S.packen(P); SND.S.schrei(P); if (!M) msg(e[4] === NET.id ? 'Es schleppt dich weg!' : name(e[4]) + ' wird verschleppt! Leuchte es an!', 5); } if (k === 'stopf' && e[4] !== NET.id) { if (stopfAus) stopfAus(); stopfAus = SND.S.stopfen(P); } if (k === 'laesst' || k === 'weg') { if (k === 'laesst') { if (stopfAus) { stopfAus(); stopfAus = null; } if (stopf && !stopf.cb) stopfEnde(false); if (e[4] === NET.id) { SAVE.st.rett++; save(); msg('Es hat losgelassen!'); } } SND.S.loslassen(P); } if (k === 'fertig' && e[4] !== NET.id) { stopfAus = null; msg(name(e[4]) + ' steckt jetzt im Kostüm.', 5); } if (['orgel', 'klack', 'zirp', 'quak'].includes(k)) SND.S[k](P); }
  syncDoors(); WORLD.setPower(W.pw); FORM.tor.y0 = W.gate * HIGH; if (W.gate * HIGH > 2 && !gateOpen) gateOpen = true; WORLD.gate.position.y = W.gate * HIGH; const it = W.items.map(i => i[0]).join(); if (it !== shownItems) { shownItems = it; for (const k in WORLD.items) if (!W.items.some(i => i[0] === k)) WORLD.dropItem(k); W.items.forEach(i => { if (!WORLD.items[i[0]]) WORLD.item(i[0], i[1], i[2]); }); }
  if (W.ph === 'end' && !endT) { endT = 1; if (!NET.solo && !M && s[1] === 1) { stopfStart(() => finish(W.res === 'win')); } else if (NET.solo) { if (W.res === 'win') finish(true); } else setTimeout(() => { if (mode === 'play') finish(W.res === 'win'); }, 1800); }
}
function finish(win) {
  const solo = NET.solo, w = W, ich = st(NET.id), T = SAVE.st; if (solo) { T.auf += w.sc; if (win && !w.end && ich[0] === 2 && !me.wund) T.heil++; if (killed) (window.glutwerkErfolg || function () { })('rg-tod-' + killed); } else { if (ich[1] === 3) T.siege++; if (isM(me.role) && !win) T.jagd++; } save();
  endRound(); mode = 'end'; let h, p, a;
  if (solo) { if (w.end) { SAVE.best = Math.max(SAVE.best, w.sc); h = `${w.sc} Aufgaben`; p = `Dein Rekord: ${SAVE.best}. ${MACH[killed].tip}`; a = 'Nochmal'; } else if (win) { h = 'Schicht geschafft'; const l = w.night >= 4; if (!l) { SAVE.night = Math.max(SAVE.night, w.night + 1); p = `Neu in Schicht ${w.night + 1}: ${MACH[NIGHT[w.night + 1].m.at(-1)].name}. ${MACH[NIGHT[w.night + 1].m.at(-1)].d}`; } else { SAVE.night = 5; p = 'Alle vier Schichten überstanden. Die Endlosschicht ist jetzt offen.'; } a = l ? 'Endlosschicht' : `Schicht ${w.night + 1} beginnen`; } else { h = `Erwischt von ${MACH[killed].name}`; p = MACH[killed].tip; a = 'Nochmal versuchen'; } save(); }
  else { const M = isM(me.role); h = win !== M ? 'Gewonnen!' : 'Verloren'; p = win ? `${num(w.esc)} Überlebende sind entkommen.` : 'Niemand hat es aus dem Lager geschafft.'; a = 'Zurück in den Raum'; }
  $('eh').textContent = h; $('ep').textContent = p; $('e1').textContent = a; $('e1').onclick = () => { SND.start(); if (!solo) return lobby(); if (w.end || (win && w.night >= 4)) solo_(4, true); else solo_(win ? w.night + 1 : w.night); }; $('e2').hidden = !solo; show('end');
}
const solo_ = (n, e) => { if (!NET.solo) leave(); me.role = SAVE.rolle in SURV ? SAVE.rolle : 'mech'; startRound(n, e); begin(); };
function pause(p) { paused = p; $('pause').hidden = !p; key = {}; if (p) { if (document.pointerLockElement) document.exitPointerLock(); } else lock(); }

/* ---------- HUD ---------- */
const plc = $('plan').getContext('2d'); let hudT = 0;
function drawPlan() { // im Hochformat wird der Plan um 90 Grad gedreht, damit er groß bleibt
  const g = plc, S = 24, t = innerWidth < innerHeight, H = ROWS * S, cw = t ? H : COLS * S, chh = t ? COLS * S : H, cv2 = $('plan'); if (cv2.width !== cw || cv2.height !== chh) { cv2.width = cw; cv2.height = chh; } cv2.style.width = t ? 'min(86vw, 33vh)' : 'min(96vw, 200vh)'; g.clearRect(0, 0, cw, chh);
  const pt = (x, z) => t ? [H - z * S, x * S] : [x * S, z * S], tint = { lager: '#d9c79d', gast: '#dfb497', flur: '#a9c2bd', kueche: '#d6d8c6', buero: '#bccbb0', keller: '#a8a097', treppe: '#8f8172' };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const k = ch(c, r); g.fillStyle = k === '#' ? '#4a2a20' : 'osuhax'.includes(k) ? '#9c7f55' : 'tckdfl'.includes(k) ? '#b99a6c' : k === 'K' || k === 'D' ? '#c98c68' : k === 'L' ? '#5f8580' : k === 'G' ? '#9c3428' : tint[zone(c, r)]; const p = pt(c, r); g.fillRect(p[0] - (t ? S : 0), p[1], S, S); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3a2016cc'; g.font = '400 34px "Sancreek",serif'; [['Lager', 14.5, 9.5], ['Gastraum', 38.5, 13.2], ['Küche', 38, 2.5], ['Büro', 52, 2.6], ['Keller', 50.5, 16.6]].forEach(a => { const p = pt(a[1], a[2]); g.fillText(a[0], p[0], p[1]); });
  const dot = (x, z, q, c) => { const [X, Y] = pt(x / 2, z / 2); g.fillStyle = c; g.beginPath(); g.arc(X, Y, 19, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 27px "Barlow Condensed",sans-serif'; g.fillText(q, X, Y + 1); };
  for (const k in W.tasks) if (W.tasks[k]) dot(SPOTS[k].x, SPOTS[k].z, W.need[k] ? '×' : '!', W.need[k] ? '#7a6a58' : '#9c3428'); if (!W.pw) { const p = W.gs ? SPOTS.O : SPOTS.N; dot(p.x, p.z, 'S', '#c2410c'); } DOORS.forEach((d, i) => { const p = pt(d.x / 2, d.z / 2); g.fillStyle = shut[i] ? '#9c3428' : '#3f8a5a'; g.fillRect(p[0] - S / 2, p[1] - S / 2, S, S); }); if (!isM(me.role)) W.items.forEach(i => dot(i[1], i[2], '?', '#b07a10')); if (allDone()) dot(GATE.x, GATE.z - 1, '!', '#9c3428');
  for (const p of peers()) if (isM(p.r) === isM(me.role) && st(p.id)[1] < 2) { const [X, Y] = pt(p.x / 2, p.z / 2); g.save(); g.translate(X, Y); g.rotate(-p.y + (t ? Math.PI / 2 : 0)); g.fillStyle = p.id === NET.id ? '#0c3b46' : '#3b7d8c'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -22); g.lineTo(15, 17); g.lineTo(0, 9); g.lineTo(-15, 17); g.closePath(); g.stroke(); g.fill(); g.restore(); }
}
function hud(dt) {
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').style.opacity = 0; if (me.white > 0) { me.white -= dt; $('black').style.opacity = Math.max(0, me.white * 1.6); if (me.white <= 0) $('black').style.background = '#000'; }
  me.hurtT = Math.max(0, (me.hurtT || 0) - dt * .6); const s = st(NET.id), M = isM(me.role); let nd = 99; if (!M) ents.forEach(e => { if (e.kind !== 'mensch') nd = Math.min(nd, Math.hypot(e.x - me.x, e.z - me.z)); }); const fear = M ? 0 : clamp(1 - nd / 9, 0, 1); heart -= dt; if (fear > .05 && heart <= 0 && s[1] === 0) { heart = 1.05 - fear * .55; SND.S.herz(.15 + fear * .5); }
  $('tasks').style.opacity = $('bars').style.opacity = $('touch').style.opacity = $('dot').style.opacity = scareT > 0 ? 0 : 1; // im Schreckmoment freie Sicht
  $('red').style.opacity = Math.max(me.hurtT, s[1] === 1 ? .55 : 0, fear * .25); const g = target(), a = $('ask'); let q = ''; if (M) { q = s[4] > 0 ? 'Geblendet!' : W.t < 8 ? `Los in ${Math.ceil(8 - W.t)}` : me.froz ? 'Jemand sieht dich an' : !touch ? `${MACH[me.role].ab}: ${me.cd > 0 ? Math.ceil(me.cd) + ' s' : 'Q'}` : ''; } else if (s[1] === 1) q = stopf ? '' : imGriff(NET.id) ? 'Ruf um Hilfe! Licht vertreibt es' : s[3] > 0 ? `Es kommt in ${Math.ceil(s[3])} s` : 'Es ist ganz nah'; else if (s[1] > 1) q = 'Du schaust zu'; else if (me.hebel) q = `Nach unten ziehen! ${Math.round(me.hz * 100)} %`; else if (me.teil === 'werk' && (me.kurbelt || me.hoch > .3 || !g) && !task) q = me.kurbelt ? `${WERK[me.role].auf} ${Math.round(me.lade * 100)} %` : me.lade < 1 ? `${touch ? 'Kurbel halten und kreisen' : 'R halten und kreisen'}: ${WERK[me.role].auf}` : me.act > 0 ? `Sprint ${Math.ceil(me.act)}` : me.hoch > .3 ? `${touch ? 'Aktion' : 'Klick'}: ${WERK[me.role].tu}` : `${touch ? WERK[me.role].n : 'Rechtsklick'}: vor dich halten`; else if (me.kurbelt) q = `Lampe ${Math.round(me.bat * 100)} %`; else if (g && !task) q = (touch || g.t === 'need' || g.t === 'zu' ? '' : 'E  ') + g.s + (revT > 0 ? ` ${Math.round(revT * 20)} %` : ''); a.hidden = !q || scareT > 0 || me.sitz; a.className = me.teil === 'werk' && (me.hoch > .3 || me.kurbelt) || me.kurbelt ? 'tief' : ''; if (a.textContent !== q) a.textContent = q;
  $('bat').style.width = me.bat * 100 + '%'; $('sta').style.width = me.sta * 100 + '%'; $('tQ').classList.toggle('on', M ? me.cd <= 0 : me.will === 'werk'); $('tF').classList.toggle('on', me.light); $('tC').classList.toggle('on', me.crouch); $('tE').classList.toggle('on', !!g);
  if ((hudT -= dt) > 0) return; hudT = .2; $('plan').hidden = !plan; document.body.classList.toggle('planauf', plan); if (plan) drawPlan(); const T = $('tasks'); T.textContent = ''; const head = document.createElement('b'); head.textContent = W.end ? `Geschafft: ${W.sc}` : NET.solo ? `Schicht ${W.night}` : 'Aufgaben'; T.append(head);
  const ln = (t, d) => { const e = document.createElement('div'); e.textContent = t; if (d) e.className = 'd'; T.append(e); }; for (const k in W.tasks) ln(STATION[k].name + (W.tasks[k] && W.need[k] ? ` (${STATION[k].part} suchen)` : ''), !W.tasks[k]); if (!W.pw) ln(W.gs ? 'Strom: Hauptsicherung (Keller)' : 'Strom: Generator (Keller)'); if (!M && (W.dr[0] || W.dr[1] || zone(idx(me.x), idx(me.z)) === 'buero')) ln(`Tordruck ${Math.round(W.dp * 100)} %`); if (allDone()) ln(W.gate * HIGH > 1.75 ? 'Raus hier!' : W.gate * HIGH > 1.12 ? 'Duck dich unterm Tor durch!' : W.gate ? 'Tor geht auf …' : 'Hebel am Tor ziehen');
  const tm = $('team'); tm.textContent = ''; if (!NET.solo) peers().forEach(p => { const e = document.createElement('div'), z = st(p.id); e.textContent = p.n + (isM(p.r) ? ` (${MACH[p.r].name})` : z[1] === 1 ? (imGriff(p.id) === 3 ? ' wird eingenäht!' : imGriff(p.id) ? ' wird verschleppt!' : ' liegt am Boden') : z[1] === 2 ? ' ist raus' : z[1] === 3 ? ' entkommen' : z[0] < 2 ? ' verletzt' : ''); tm.append(e); });
}
let marks = [];
function markers() { const el = $('marks'), L = []; if (mode === 'play' && isM(me.role)) for (const p of peers()) if (!isM(p.r) && st(p.id)[1] < 2) { if (me.role === 'motte' && p.L) L.push([p.x, p.z, '']); if (me.role === 'hauer') { const n = p.nz, k = p.id; marks[k] = marks[k] || [n[0], 0, 0, 0]; if (marks[k][0] !== n[0]) { marks[k] = [n[0], n[1], n[2], Math.hypot(n[1] - me.x, n[2] - me.z) < n[3] * 1.7 ? time + 1.4 : 0]; } if (marks[k][3] > time) L.push([marks[k][1], marks[k][2], 'n']); } } while (el.children.length < L.length) el.append(document.createElement('i')); [...el.children].forEach((c, i) => { const m = L[i]; if (!m) return c.hidden = true; v3.set(m[0], gy(m[0], m[1]) + 1.2, m[1]).project(cam); c.hidden = v3.z > 1; c.className = m[2]; c.style.left = (v3.x * .5 + .5) * 100 + '%'; c.style.top = (.5 - v3.y * .5) * 100 + '%'; }); }

/* ---------- Menü ---------- */
let figI = 0, figScare = 0, figYaw = 0, figTurn = 0, figDrag = null; const FK = [...Object.keys(MACH), ...Object.keys(SURV)];
function menu() { mode = 'menu'; show('menu'); clearEnts(); $('play').textContent = SAVE.night > 4 ? 'Schicht 4 beginnen' : `Schicht ${SAVE.night} beginnen`; const n = $('nights'); n.textContent = ''; const b = (t, f) => { const e = document.createElement('button'); e.className = 'b q'; e.textContent = t; e.onclick = f; n.append(e); }; if (SAVE.night > 1) for (let i = 1; i <= Math.min(4, SAVE.night); i++) b(i, () => { SND.start(); solo_(i); }); if (SAVE.night > 4) b(`Endlos (Rekord ${SAVE.best})`, () => { SND.start(); solo_(4, true); }); }
$('play').onclick = () => { SND.start(); solo_(Math.min(4, SAVE.night)); }; document.querySelectorAll('[data-menu]').forEach(b => b.onclick = menu); $('e2').onclick = menu; $('helpb').onclick = () => show('help'); let optBack = 'menu'; $('optb').onclick = () => { optBack = 'menu'; show('opt'); }; $('po').onclick = () => { optBack = 'pause'; show('opt'); }; $('oX').onclick = () => { save(); optBack === 'menu' ? menu() : show('pause'); };
const figShow = i => { figI = (i + FK.length) % FK.length; const F = MACH[FK[figI]] || SURV[FK[figI]]; figYaw = 0; figTurn = 0; clearEnts(); $('fn').textContent = F.name; $('fd').textContent = F.d; }; $('figb').onclick = () => { SND.start(); mode = 'figs'; show('figs'); figShow(0); }; $('fp').onclick = () => figShow(figI - 1); $('fx').onclick = () => figShow(figI + 1); $('fs').onclick = () => { figScare = 1.2; isM(FK[figI]) ? SND.S.schreck(FK[figI], true) : SND.S.herz(.6); };
$('pc').onclick = () => pause(false); $('topb').onclick = () => pause(!paused); $('pq').onclick = () => { paused = false; if (NET.solo) { W = null; endRound(); menu(); } else { leave(); menu(); } };
$('oV').value = SAVE.vol; $('oS').value = SAVE.sens; $('oB').value = SAVE.bright; SND.vol(SAVE.vol); $('oV').oninput = e => { SAVE.vol = +e.target.value; SND.vol(SAVE.vol); }; $('oS').oninput = e => SAVE.sens = +e.target.value; $('oB').oninput = e => { SAVE.bright = +e.target.value; ren.toneMappingExposure = SAVE.bright; };
const optT = () => { $('oG').textContent = 'Grafik: ' + (SAVE.high ? 'hoch, mit Schatten' : 'schnell'); $('oJ').textContent = 'Schreckmomente: ' + (SAVE.soft ? 'sanft' : 'voll'); }; optT(); $('oG').onclick = () => { SAVE.high = !SAVE.high; gfx(); optT(); }; $('oJ').onclick = () => { SAVE.soft = !SAVE.soft; optT(); }; const blT = () => $('oU').textContent = 'Blut: ' + (SAVE.blut ? 'an' : 'aus'); blT(); $('oU').onclick = () => { SAVE.blut = !SAVE.blut; blT(); };
// Figuren-Ansicht: mit Finger oder Maus drehen
['figs', 'edit'].forEach(n => { $(n).style.touchAction = 'pan-y'; $(n).addEventListener('pointerdown', e => { if (!e.target.closest('button,.zeile')) { figDrag = { id: e.pointerId, x: e.clientX }; if (!figTurn) { const e = ents.get('ich'); figYaw = e ? e.rot : Math.sin(time * .5) * .7; } figTurn = 1; } }); });
addEventListener('pointermove', e => { if (figDrag && e.pointerId === figDrag.id) { figYaw += (e.clientX - figDrag.x) * .011; figDrag.x = e.clientX; } }); ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (figDrag && e.pointerId === figDrag.id) figDrag = null; }));
// Charakter-Editor: gilt für alle Rollen, das Werkzeug kommt von der Rolle. Gespeichert wird sofort.
const REITER = [['Kopf', ['hut', 'fris', 'haar']], ['Gesicht', ['haut', 'auge', 'brille', 'bart']], ['Kleidung', ['c', 'hose', 'schuh', 'ruck']], ['Meine', []]]; let edTab = 0, edBack = 'menu', edRole = 'mech', edNah = 1; const RK = Object.keys(SURV);
function edOpen(von) { SND.start(); edBack = von; edRole = isM(lobbyRole) ? (SAVE.rolle in SURV ? SAVE.rolle : 'mech') : lobbyRole; if (von === 'lobby') setReady(false); mode = 'edit'; figYaw = 0; figTurn = 0; clearEnts(); show('edit'); edDraw(); $('edit').scrollTop = 0; }
function edSet(i, v) { const l = FIG.lookListe(SAVE.look); l[i] = v; SAVE.look = FIG.lookText(l); SAVE.st.look = 1; save(); edDraw(); }
function edDraw() {
  const l = FIG.lookListe(SAVE.look), basis = FIG.lookWert(edRole, l.map(() => 0)), css = c => '#' + c.toString(16).padStart(6, '0'), mk = (t, c, txt, f) => { const e = document.createElement(t); if (c) e.className = c; e.textContent = txt; if (f) e.onclick = f; return e; }, fokus = document.activeElement && document.activeElement.dataset.f;
  $('rn').textContent = SURV[edRole].name; const R = $('reiter'), F = $('eform'); R.textContent = F.textContent = ''; REITER.forEach((x, i) => { const b = mk('button', 'b q' + (i === edTab ? ' on' : ''), x[0], () => { edTab = i; edDraw(); }); b.dataset.f = 't' + i; R.append(b); });
  REITER[edTab][1].forEach(k => { const i = FIG.AUSSEHEN.findIndex(a => a.k === k), A = FIG.AUSSEHEN[i], z = mk('div', 'zeile', ''), n = A.f ? A.f.length + 1 : A.o.length; z.append(mk('span', '', A.n));
    if (A.f) { const w = mk('div', 'farben', ''); for (let v = 0; v < n; v++) { const b = mk('button', (v ? '' : 'auto') + (l[i] === v ? ' on' : ''), '', () => edSet(i, v)); b.style.background = css(v ? A.f[v - 1] : basis[k]); b.setAttribute('aria-label', v ? `${A.n}: ${v}` : `${A.n}: Wie die Rolle`); if (!v) b.title = 'Wie die Rolle'; b.dataset.f = k + v; w.append(b); } z.append(w); }
    else { const w = mk('div', 'wahl', ''), v = mk('button', 'b q', '‹', () => edSet(i, (l[i] + n - 1) % n)), x = mk('button', 'b q', '›', () => edSet(i, (l[i] + 1) % n)); v.setAttribute('aria-label', 'Vorige'); x.setAttribute('aria-label', 'Nächste'); v.dataset.f = k + '-'; x.dataset.f = k + '+'; w.append(v, mk('span', '', A.o[l[i]]), x); z.append(w); } F.append(z); });
  // Drei Plätze zum Speichern eigener Charaktere
  if (edTab === 3) SAVE.looks.forEach((t, i) => { const z = mk('div', 'zeile', ''), w = mk('div', 'row', ''), an = mk('button', 'b q' + (t && t === SAVE.look ? ' on' : ''), t ? 'Anziehen' : 'Leer', () => { SAVE.look = t; save(); edDraw(); }), sp = mk('button', 'b q', 'Speichern', () => { SAVE.looks[i] = SAVE.look; save(); edDraw(); }); an.disabled = !t; an.dataset.f = 'an' + i; sp.dataset.f = 'sp' + i; w.append(an, sp); z.append(mk('span', '', `Platz ${i + 1}`), w); F.append(z); });
  if (fokus) { const e = document.querySelector(`#edit [data-f="${fokus}"]`); e && e.focus(); }
}
const edRolle = d => { edRole = RK[(RK.indexOf(edRole) + d + RK.length) % RK.length]; SAVE.rolle = edRole; save(); if (!isM(lobbyRole)) lobbyRole = edRole; edDraw(); };
$('edb').onclick = () => edOpen('menu'); $('edl').onclick = () => edOpen('lobby'); $('rl').onclick = () => edRolle(-1); $('rr').onclick = () => edRolle(1); $('eok').onclick = () => { if (edBack === 'lobby' && !NET.solo) { clearEnts(); lobby(); } else menu(); };
$('ezuf').onclick = () => { SAVE.look = FIG.lookText(FIG.AUSSEHEN.map(a => 1 + Math.random() * (a.f ? a.f.length : a.o.length - 1) | 0)); SAVE.st.look = 1; save(); edDraw(); }; $('eweg').onclick = () => { SAVE.look = FIG.lookText(FIG.lookListe('')); save(); edDraw(); };
// Bereit und Countdown: Alle außer dem Gastgeber melden sich bereit, dann startet er, und es zählt für alle herunter
const LOS = 5, alleBereit = () => peers().every(p => p.id === NET.id || p.b), rolleOk = () => { const ps = peers(), su = ps.filter(p => !isM(p.r)).length; return su > 0 && (wantBots || su < ps.length); };
function setReady(v) { bereit = v; if (!NET.solo && NET.room) NET.room.presence(myPres()); if (mode === 'lobby') drawLobby(); }
let losAlt = 0; function losZeig(n) { if (n === losAlt) return; losAlt = n; $('los').hidden = !n; $('losn').textContent = n || ''; if (n) SND.S.dreh(n === 1 ? 660 : 440); }
function losTick(dt) {
  if (host && losT > 0) { if (mode !== 'lobby' || !alleBereit() || !rolleOk()) { losT = 0; drawLobby(); } else if ((losT -= dt) <= 0) { losT = 0; losZeig(0); startRound(0); return begin(); } }
  if (mode === 'lobby' || mode === 'edit') { const h = NET.list.reduce((a, p) => !a || p.j < a.j ? p : a, null); losZeig(host ? Math.ceil(losT) : h ? h.cd : 0); } else losZeig(0);
}
// Raum
$('nm').value = SAVE.name; $('mpb').onclick = () => { SND.start(); show('mp'); $('mpin').hidden = false; $('lob').hidden = true; $('mpm').textContent = ''; }; const nick = () => { SAVE.name = $('nm').value.trim().slice(0, 14) || 'Gast ' + (Math.random() * 90 + 10 | 0); $('nm').value = SAVE.name; save(); };
const enter = async (c, neu) => { nick(); $('mk').disabled = $('jn').disabled = true; const ok = await connect(c, neu); $('mk').disabled = $('jn').disabled = false; if (ok) lobby(); }; $('mk').onclick = () => enter([...Array(4)].map(() => 'ABCDEFGHKLMNPRSTUVWXYZ'[Math.random() * 22 | 0]).join(''), true); $('jn').onclick = () => { const c = $('cd').value.toUpperCase().replace(/[^A-Z]/g, ''); c.length === 4 ? enter(c) : $('mpm').textContent = 'Der Code hat vier Buchstaben.'; };
function lobby() { mode = 'lobby'; me.role = lobbyRole; lobK = ''; if (NET.room) NET.room.presence(myPres()); if (host && W && W.ph === 'end') W = null; show('mp'); $('mpin').hidden = true; $('lob').hidden = false; $('code').textContent = NET.code; drawLobby(); }
let lobK = ''; function drawLobby() {
  const ps = peers(), k = JSON.stringify([ps.map(p => [p.id, p.n, p.r, p.b]), me.role, host, wantBots, W && W.ph, bereit, losT > 0, losAlt > 0]); if (k === lobK) return; lobK = k; const l = $('plist'); l.textContent = ''; ps.forEach(p => { const d = document.createElement('div'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = p.n + (p.id === NET.id ? ' (du)' : ''); b.textContent = (isM(p.r) ? MACH : SURV)[p.r].name; const c = document.createElement('span'), chef = p.j === Math.min(...ps.map(q => q.j)); c.textContent = chef ? 'Gastgeber' : p.b ? 'Bereit' : 'Noch nicht bereit'; c.style.cssText = `margin-left:auto;font-weight:700;color:${chef ? 'var(--brass)' : p.b ? '#7fcf9a' : '#e08a72'}`; d.append(a, b, c); l.append(d); });
  const fill = (id, O) => { const e = $(id); e.textContent = ''; for (const r in O) { const b = document.createElement('button'), s = document.createElement('small'); b.className = 'b q' + (me.role === r ? ' on' : ''); b.textContent = O[r].name; s.textContent = O[r].mp; b.append(s); b.disabled = losAlt > 0 || (isM(r) && ps.some(p => p.id !== NET.id && p.r === r)); b.onclick = () => { me.role = lobbyRole = r; if (!isM(r)) { SAVE.rolle = r; save(); } lobK = ''; NET.room && NET.room.presence(myPres()); drawLobby(); }; e.append(b); } }; fill('ps', SURV); fill('pm', MACH);
  const su = ps.filter(p => !isM(p.r)).length, zahl = losT > 0, da = alleBereit(), laeuft = W && W.ph === 'play'; $('bots').hidden = $('go').hidden = !host; $('rdy').hidden = host; $('bots').disabled = zahl; $('edl').disabled = losAlt > 0; $('bots').textContent = 'Bot-Maschinen: ' + (wantBots ? 'an' : 'aus');
  $('go').textContent = zahl ? 'Abbrechen' : 'Runde starten'; $('go').disabled = !zahl && (!rolleOk() || !da); $('rdy').textContent = bereit ? 'Doch nicht bereit' : 'Bereit'; $('rdy').className = 'b' + (bereit ? ' q' : '');
  $('lm').textContent = !su ? 'Mindestens eine Person muss überleben spielen.' : host ? (!da ? 'Warte, bis alle bereit sind.' : ps.length > 1 ? 'Alle sind bereit. Du kannst starten.' : 'Du startest die Runde.') : laeuft ? 'Es läuft noch eine Runde. Du bist bei der nächsten dabei.' : bereit ? 'Warte, bis die Runde startet.' : 'Drück auf Bereit, wenn es losgehen kann.';
}
$('inv').onclick = async () => { const E = window.GlutwerkEinladung; if (!E) return; const r = await E.teilen('Rummelgrab', NET.code, SAVE.name); $('inv').textContent = r === 'kopiert' ? 'Link kopiert!' : 'Freunde einladen'; setTimeout(() => $('inv').textContent = 'Freunde einladen', 2500); };
$('bots').onclick = () => { wantBots = !wantBots; drawLobby(); }; $('go').onclick = () => { SND.start(); losT = losT > 0 ? 0 : rolleOk() && alleBereit() ? LOS : 0; drawLobby(); }; $('rdy').onclick = () => { SND.start(); setReady(!bereit); }; $('mpx').onclick = () => { if (!NET.solo) leave(); menu(); };

/* ---------- Hauptschleife ---------- */
const S2 = (o, x, z, y) => { cam.position.set(x, o, z); cam.rotation.set(0, y, 0); }; let pubT = 0, last = 0, blutX = null;
function frame(dt) {
  time += dt; const play = mode === 'play' && W; if (!paused || !NET.solo) { if (play || !NET.solo) { if (host && (W || !NET.solo)) hostTick(dt); }
    if (!NET.solo && W && W.ph === 'play' && W.rid !== rid && (mode === 'lobby' || mode === 'edit' || mode === 'end') && W.p[NET.id]) begin(); if (!NET.solo) losTick(dt);
    if (play) { control(dt); watchMe(); if (mode === 'play' && W) hebelTick(dt); } if (!NET.solo && NET.room && (pubT -= dt) <= 0) { pubT = .05; const p = myPres(); p.w = host ? W : null; NET.room.presence(p).catch(() => { }); } }
  if (mode === 'play' && W) {
    const s = st(NET.id), M = isM(me.role), live = new Set(); let vx = me.x, vz = me.z;
    if (scareT <= 0) { if (M) { const h = MACH[me.role].cam, fx = Math.sin(me.yaw), fz = Math.cos(me.yaw); let d = .3; while (d < 3.4 && FORM.strahl(me.x, gy(me.x, me.z) + h * .8, me.z, me.x + fx * (d + .35), gy(me.x, me.z) + h, me.z + fz * (d + .35))) d += .1; cam.position.set(me.x + fx * d, (q => q + Math.min(zone(idx(me.x), idx(me.z)) === 'keller' ? 3.2 : HIGH - .3, h - me.pitch * .8))(gy(me.x, me.z)), me.z + fz * d); cam.rotation.set(clamp(me.pitch - .16, -1.2, 1), me.yaw, 0); }
      else if (s[1] >= 2 && !NET.solo) { const L = peers().filter(p => !isM(p.r) && st(p.id)[1] < 2), p = L[0]; if (p) { const e = ents.get(p.id); if (e) { vx = e.x; vz = e.z; cam.position.set(e.x + Math.sin(me.yaw) * 1.2, gy(e.x, e.z) + 2.3, e.z + Math.cos(me.yaw) * 1.2); cam.rotation.set(-.35, me.yaw, 0); } } }
      else if (me.sitz && me.cam >= 0) { const K = KAM[me.cam]; vx = K.x; vz = K.z; cam.position.set(K.x, K.y, K.z); cam.rotation.set(K.pitch, K.yaw + Math.sin(time * .35) * .14, 0); }
      else if (imGriff(NET.id) === 2) { me.hy = .4; cam.position.set(me.x - Math.sin(W.wz[2]) * .1, gy(me.x, me.z) + 1.75 + Math.sin(time * 5) * .04, me.z - Math.cos(W.wz[2]) * .1); cam.rotation.set(me.pitch * .6 - .15, me.yaw, .55 + Math.sin(time * 2.4) * .08); }
      else { const hy = s[1] === 1 ? .4 : me.sitz ? 1.24 : me.crouch ? 1.02 : 1.64, b = Math.sin(me.step * Math.PI) * .035 * me.mv; me.hy = (me.hy || 1.64) + (hy - (me.hy || 1.64)) * Math.min(1, dt * 9); let x = me.x, z = me.z; if (me.hid >= 0) { const l = LOCKERS[me.hid]; x += l.a * .95; z += l.b * .95; } cam.position.set(x + Math.cos(me.yaw) * Math.sin(me.step * Math.PI * .5) * .02 * me.mv, gy(me.x, me.z) + me.hy + b, z); cam.rotation.set(me.pitch, me.yaw, s[1] === 1 ? .5 : 0); } }
    W.bots.forEach((b, i) => { const k = 'b' + i; live.add(k); put(entity(k, b[0]), dt, b[1], b[2], b[3], b[4], b[5], b[6], {}); });
    for (const p of peers()) { const z = st(p.id); if (z[1] > 1 || (p.id === NET.id && !M)) continue; live.add(p.id); const e = entity(p.id, isM(p.r) ? p.r : 'mensch', isM(p.r) ? '' : p.r + ':' + p.k); put(e, dt, p.x, p.z, p.y + Math.PI, p.m, isM(p.r) ? (p.id === NET.id && me.atk > .7 ? 1 : p.al) : angst(p.x, p.z), p.s, { light: p.L, hand: p.t, crouch: p.c, down: z[1] === 1 && imGriff(p.id) !== 3, sitz: p.si, hurt: !isM(p.r) && z[0] < 2, scare: p.id === NET.id && me.atk > .7 ? .7 : 0 }); e.m.root.visible = !(p.h >= 0) && !(p.id === NET.id && scareT > 0); }
    const wz = W.wz || (stopf ? [WERKSTATT.x, WERKSTATT.vor, 0, 0, 0, 3, NET.id, stopf.t] : 0), nt = stopf ? stopf.t : wz && wz[5] === 3 ? wz[7] : -1;
    if (wz) { live.add('wz'); const e = entity('wz', 'wesen'), m = stopf ? 3 : wz[5]; if (stopf) { e.x = WERKSTATT.x + Math.sin(time * 1.3) * .07; e.z = WERKSTATT.vor - .42 + Math.min(.12, stopf.t * .02); e.rot = 0; } put(e, dt, stopf ? e.x : wz[0], stopf ? e.z : wz[1], stopf ? 0 : wz[2], stopf ? 0 : wz[3], m === 3 ? 1 : .4, wz[4], { trag: m === 2, naeh: m === 3 && nt > .9 && nt < 6.9, nt: nt - 3.3 });
      const o = m > 1 && m < 4 && ents.get(wz[6]); if (o && !stopf) { const r = o.m.root; if (m === 2) { r.position.set(e.x + Math.sin(e.rot) * .42, gy(e.x, e.z) + .95, e.z + Math.cos(e.rot) * .42); r.rotation.y = e.rot + Math.PI / 2; } else { r.position.set(WERKSTATT.x, WERKSTATT.y + .1, WERKSTATT.z + .05); r.rotation.y = Math.PI; } o.x = e.x; o.z = e.z; }
      if (m === 2 && SAVE.blut) { if (!blutX || Math.hypot(e.x - blutX[0], e.z - blutX[1]) > .8) { blutX = [e.x, e.z]; KOST.fleck(e.x + Math.random() * .4 - .2, e.z + Math.random() * .4 - .2, .06 + Math.random() * .16); } } }
    KOST.frame(time, dt, nt, num(W.ko), SAVE.blut); MONITOR.frame(time, dt, me.x, me.z, !!W.pw);
    ents.forEach((e, k) => { if (!live.has(k)) { sc.remove(e.m.root); ents.delete(k); } });
    const T = WORLD.torch, F = v3.set(0, 0, -1).applyEuler(cam.rotation); T.intensity += ((me.light && !M && s[1] === 0 && scareT <= 0 ? (me.hebel ? 24 : 75) * (me.bat < .15 && Math.random() < .2 ? .3 : 1) : 0) - T.intensity) * .4; T.position.copy(cam.position); T.position.y -= .22; T.position.x += Math.cos(me.yaw) * .2; T.position.z -= Math.sin(me.yaw) * .2; T.target.position.copy(cam.position).addScaledVector(F, 8);
    WORLD.hemi.intensity = Math.max(WORLD.hemi.intensity, M ? 1.5 : 0); const R = peers().filter(p => p.id !== NET.id && !isM(p.r) && p.L && st(p.id)[1] === 0).sort((a, b) => Math.hypot(a.x - vx, a.z - vz) - Math.hypot(b.x - vx, b.z - vz)); WORLD.spots.forEach((l, i) => { const p = R[i], e = p && ents.get(p.id); l.intensity = e ? 45 : 0; if (e) { const a = e.rot; l.position.set(e.x, gy(e.x, e.z) + 1.3, e.z); l.target.position.set(e.x + Math.sin(a) * 6, gy(e.x, e.z) + 1, e.z + Math.cos(a) * 6); } });
    for (const k in WORLD.lampMat) WORLD.lampMat[k].emissiveIntensity = (k === 'G' ? allDone() && !W.gate : W.tasks[k] === 1 || (k === 'N' && !W.pw && !W.gs) || (k === 'O' && !W.pw && W.gs)) ? 2.5 + Math.sin(time * 5) * 2 : 0;
    WORLD.haus.doors.forEach((d, i) => { d.y += ((shut[i] ? 0 : 3.25) - d.y) * Math.min(1, dt * 11); d.slats.position.y = d.y; d.slats.scale.y = Math.max(.05, 1 - d.y / 3.4); d.arm.rotation.x = shut[i] ? .7 : -.7; d.needle.rotation.z = 2.1 - W.dp * 4.2; let n = 99; ents.forEach(e => { if (e.kind !== 'mensch') n = Math.min(n, Math.hypot(e.x - DOORS[i].x, e.z - DOORS[i].z)); }); d.warn.emissiveIntensity = W.pw && n < 7 ? 1.5 + Math.sin(time * 9) * 1.4 : 0; });
    geraete(W.ge || []); scareFrame(dt); hud(dt); stopfFrame(dt); if (stopf) { vx = WERKSTATT.x; vz = WERKSTATT.vor; } if (mode === 'play' && W) kamFrame(dt); markers(); if (task) MINI.frame(dt); if (mode === 'play') { SND.listen(vx, vz, me.yaw); WORLD.frame(time, dt, vx, vz, W.tasks.D === 0 && W.pw); sc.fog.density = me.sitz && me.cam >= 0 ? .022 : .045; if (me.sitz && me.cam >= 0) WORLD.hemi.intensity = 2.1; }
  } else {
    WORLD.torch.intensity = 0; WORLD.spots.forEach(l => l.intensity = 0); const port = innerWidth < innerHeight;
    if (mode === 'edit') { const nah = edTab < 2 ? 0 : 1, e = entity('ich', 'mensch', edRole + ':' + SAVE.look); edNah += (nah - edNah) * Math.min(1, dt * 7); const d = 1.3 + edNah * (port ? 3 : 2.1), y = 1.6 - edNah * .68, rand = clamp(($('eok').getBoundingClientRect().right + 10) / innerWidth, 0, .74), schub = port ? 0 : rand * d * .86 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect; put(e, dt, 27, 35, figTurn ? figYaw : Math.sin(time * .5) * .55 - Math.atan(schub / d), 0, 0, 0, {}); S2(y, 27 - schub, 35 + d * .86, 0); if (port) cam.position.y -= d * .2; const f = WORLD.face; f.position.set(27.9, 2.1, 36.9); f.intensity = 17; }
    else if (mode === 'figs') { figScare = Math.max(0, figScare - dt); const k = FK[figI], M = isM(k), e = entity('f' + k, M ? k : 'mensch', M ? '' : k), geht = Math.sin(time * .45) > -.2, h = e.m.h, d = ((port ? 1.15 : .95) * h + 1.7) * (M ? 1 : .86); put(e, dt, 27, 35, figScare > 0 ? 0 : figTurn ? figYaw : Math.sin(time * .5) * .7, figScare ? 0 : M ? .5 : geht ? 1 : 0, figScare > 0 ? 1 : 0, time * (M ? .7 : 1.5), { scare: Math.min(1, figScare * 2), light: !M }); if (!M) e.m.p.cone.visible = false; S2(h * .55 + .1, port ? 27 : 27 - d * .3, 35 + d * .86, 0); if (port) cam.position.y -= h * .1; const f = WORLD.face; f.position.set(28, h * .8 + .5, 37); f.intensity = k === 'motte' ? 24 : M ? 45 : 26; }
    else { [['hauer', 25.2, 32.3, .1], ['stelz', 27.4, 31.4, -.1], ['motte', 29.6, 31.2, -.4], ['pfennig', 27.1, 33.9, 0]].forEach(a => put(entity('m' + a[0], a[0]), dt, a[1], a[2], a[3], a[0] === 'motte' ? .4 : 0, 0, a[0] === 'stelz' ? Math.floor(time / 4) : 0, {})); S2(1.5, port ? 26.6 : 25.6 + Math.sin(time * .15) * .3, port ? 38.6 : 37, port ? -.02 : .06); if (port) cam.rotation.x = -.22; WORLD.face.position.set(27.2, 2.6, 35.2); WORLD.face.intensity = 34; }
    WORLD.frame(time, dt, cam.position.x, cam.position.z - 3, true);
  }
}
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (window.RG_STOP) return; frame(dt); bild(); }
addEventListener('beforeunload', () => { if (NET.room) try { NET.room.leave(); } catch (_) { } });
gfx(); menu(); $('load').remove(); requestAnimationFrame(loop);
{ const q = (new URLSearchParams(location.search).get('join') || '').toUpperCase().replace(/[^A-Z]/g, ''); if (q.length === 4) { show('mp'); $('cd').value = q; try { history.replaceState(null, '', location.pathname); } catch (_) { } enter(q); } } // Einladungslink
// Prüfzugang für Tests in der Konsole
window.RG = { me, get W() { return W; }, set W(v) { W = v; }, frame, render: bild, get mode() { return mode; }, get bots() { return bots; }, req, solo: solo_, get host() { return host; }, get ents() { return ents; }, NET, scare, act, get task() { return task; }, get stopf() { return stopf; }, stopfStart, hinsetzen, aufstehen, kamera, get hs() { return hs; } };
