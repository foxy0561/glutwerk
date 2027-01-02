// Nur auf der Theater-Karte (Teil 2 „Ausbruch“): Bühnenshow als Falle, Spuren im Schnee, Henriks Taschenlampe
'use strict';
const THEATER = (() => {
  const an = KARTE_ID === 'theater', P2 = Math.PI * 2;
  const KNOPF = { x: 89, z: 17.2 }, BUEHNE = { x: 98, z: 20 }, VORHANG = { x0: 92, x1: 106, z: 28.6 }, LAMPE = { x: 101.5, z: 55.6 };
  const SHOW = 14, PAUSE = 75;
  let showT = 0, sperre = 0, ton = 0, laerm = 0, vorhang = null, tisch = null, spuren = [], wittern = 0, letzt = new Map();
  const teil1 = () => { try { const s = JSON.parse(localStorage.getItem('mondschein_save_v1') || 'null'); return !!(s && (s.beat5 || s.night > 5)); } catch (_) { return false; } };
  function bauen() {
    if (!an || vorhang) return; const sc = WORLD.scene;
    // Samtvorhang in der Bühnenöffnung: zwei Bahnen, die sich bei der Show schließen und wieder öffnen
    const stoff = new T3.MeshStandardMaterial({ color: 0x6e1418, roughness: .9, side: T3.DoubleSide }), w = (VORHANG.x1 - VORHANG.x0) / 2;
    const geo = (() => { const g = new T3.PlaneGeometry(w, 3.4, 24, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 5) * .12); g.computeVertexNormals(); return g; })();
    vorhang = [-1, 1].map(s => { const m = new T3.Mesh(geo, stoff); m.position.set(s < 0 ? VORHANG.x0 + w / 2 : VORHANG.x1 - w / 2, 1.7, VORHANG.z); m.userData.s = s; sc.add(m); if (typeof SICHT !== 'undefined') SICHT.add(m, m.position.x, VORHANG.z); return m; });
    const stange = new T3.Mesh(new T3.CylinderGeometry(.05, .05, VORHANG.x1 - VORHANG.x0 + 1, 8), new T3.MeshStandardMaterial({ color: 0x8a6a2a, metalness: .6, roughness: .4 })); stange.rotation.z = Math.PI / 2; stange.position.set((VORHANG.x0 + VORHANG.x1) / 2, 3.45, VORHANG.z); sc.add(stange); if (typeof SICHT !== 'undefined') SICHT.add(stange, stange.position.x, VORHANG.z);
    // Vorhang zu Fidels Zauberbühne direkt hinter dem Bürostuhl (wie in Teil 1), halb offen
    [-1, 1].forEach(s => { const m = new T3.Mesh(geo, stoff); m.scale.x = .55; m.scale.y = .95; m.position.set(s < 0 ? 100 + w * .55 / 2 : 108 - w * .55 / 2, 1.62, 65.2); sc.add(m); if (typeof SICHT !== 'undefined') SICHT.add(m, m.position.x, 65.2); });
    { const st2 = stange.clone(); st2.scale.y = 8.6 / (VORHANG.x1 - VORHANG.x0 + 1); st2.position.set(104, 3.2, 65.2); sc.add(st2); if (typeof SICHT !== 'undefined') SICHT.add(st2, 104, 65.2); }
    // Showknopf: kleines Pult mit rotem Knopf am Bühnenrand
    const pult = new T3.Group(); pult.position.set(KNOPF.x, 0, KNOPF.z); sc.add(pult); if (typeof SICHT !== 'undefined') SICHT.add(pult, KNOPF.x, KNOPF.z);
    const holz = new T3.MeshStandardMaterial({ color: 0x3a2416, roughness: .8 });
    const k1 = new T3.Mesh(new T3.BoxGeometry(.6, 1, .4), holz); k1.position.y = .5; pult.add(k1);
    const k2 = new T3.Mesh(new T3.CylinderGeometry(.09, .09, .06, 16), new T3.MeshStandardMaterial({ color: 0xc01818, emissive: 0x400404, roughness: .4 })); k2.position.set(0, 1.03, 0); pult.add(k2); pult.userData.knopf = k2;
    vorhang.pult = pult;
    // Henriks Taschenlampe auf dem Bürotisch (nur für Spieler, die Teil 1 durchgespielt haben)
    if (teil1()) { tisch = new T3.Group(); tisch.position.set(LAMPE.x, 1.27, LAMPE.z); tisch.rotation.y = .6; const m = new T3.MeshStandardMaterial({ color: 0x2b2b2b, metalness: .5, roughness: .5 }); const a = new T3.Mesh(new T3.CylinderGeometry(.035, .035, .26, 10), m); a.rotation.z = Math.PI / 2; tisch.add(a); const b = new T3.Mesh(new T3.CylinderGeometry(.055, .04, .07, 12), new T3.MeshStandardMaterial({ color: 0xb08a3a, metalness: .7, roughness: .35 })); b.rotation.z = Math.PI / 2; b.position.x = .16; tisch.add(b); sc.add(tisch); }
  }
  function show() {
    if (showT > 0) return; if (sperre > 0) return msg('Der Showknopf klemmt noch …', 1.6);
    showT = SHOW; sperre = PAUSE; ton = 0; laerm = 0; msg('Vorhang auf!', 2.4); SND.S.metall && SND.S.metall();
  }
  function frame(t) {
    if (!an) return; if (!vorhang) bauen(); const dt = Math.min(.1, Math.max(0, t - (frame.t || t))); frame.t = t;
    if (typeof W === 'undefined' || !W || W.ph !== 'play') { showT = 0; return; }
    if (sperre > 0) sperre -= dt;
    // Vorhang: ruht halb offen, bei der Show schwingt er zu und wieder auf
    const k = showT > 0 ? Math.abs(Math.sin((SHOW - showT) / SHOW * Math.PI * 2)) : .0, w = (VORHANG.x1 - VORHANG.x0) / 2;
    vorhang.forEach(m => { const s = m.userData.s, offen = 1 - k; m.scale.x = .35 + .65 * (1 - offen); m.position.x = s < 0 ? VORHANG.x0 + w * m.scale.x / 2 : VORHANG.x1 - w * m.scale.x / 2; });
    if (vorhang.pult) vorhang.pult.userData.knopf.material.emissive.setHex(sperre > 0 ? 0x100000 : (Math.sin(t * 3) > 0 ? 0x700808 : 0x300404));
    if (showT > 0) {
      showT -= dt; ton -= dt; laerm -= dt;
      if (ton <= 0) { ton = .36; SND.S.spieluhr && SND.S.spieluhr([BUEHNE.x, BUEHNE.z], (show.i = (show.i || 0) + 1)); }
      // Lärm auf der Bühne: lockt die Maschinen dorthin
      if (laerm <= 0) { laerm = 2; me.nz = [me.nz[0] + 1, BUEHNE.x, BUEHNE.z, 95]; }
    }
    spurenSchnee(t, dt);
  }
  // Spuren im Schnee: alle hinterlassen draußen Abdrücke; Maschinen nahe an deiner frischen Spur wittern dich
  function spurenSchnee(t, dt) {
    const draussen = (x, z) => zone(idx(x), idx(z)) === 'hof';
    const tritt = (id, x, z, gross) => { const q = letzt.get(id); if (!q) { letzt.set(id, { x, z, s: 1 }); return false; } const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); if (d > 4) { q.x = x; q.z = z; return false; } if (d < (gross ? 1.1 : .7)) return false; q.s = -q.s; if (draussen(x, z)) SPUR.fuss(x, z, Math.atan2(dx, dz), q.s * (gross ? 2 : 1), gross ? 40 : 30, gross ? 2.1 : 1); q.x = x; q.z = z; return draussen(x, z); };
    if (!isM(me.role) && me.hid < 0 && tritt('ich', me.x, me.z, false)) { spuren.push([me.x, me.z, t]); if (spuren.length > 60) spuren.shift(); }
    if (typeof ents !== 'undefined') for (const [id, e] of ents) if (e && e.x !== undefined) tritt('m' + id, e.x, e.z, true);
    spuren = spuren.filter(s => t - s[2] < 20); wittern -= dt;
    if (wittern <= 0 && spuren.length && typeof ents !== 'undefined' && !isM(me.role)) for (const e of ents.values()) { if (!e || e.x === undefined) continue; if (spuren.some(s => Math.hypot(s[0] - e.x, s[1] - e.z) < 6)) { wittern = 6; me.nz = [me.nz[0] + 1, +me.x.toFixed(1), +me.z.toFixed(1), 12]; break; } }
  }
  function ziele(tryIt) {
    if (!an || isM(me.role)) return;
    tryIt(KNOPF.x, KNOPF.z, 2, { t: 'show', s: showT > 0 ? 'Die Show läuft' : sperre > 0 ? 'Showknopf klemmt' : 'Show starten' });
    if (tisch && !me.henrik) tryIt(LAMPE.x, LAMPE.z, 1.8, { t: 'henrik', s: 'Henriks Taschenlampe nehmen' });
  }
  function act(g) {
    if (g.t === 'show') { show(); return true; }
    if (g.t === 'henrik') { me.henrik = true; if (tisch) tisch.visible = false; msg('Henriks Taschenlampe: heller und hält länger', 3); SND.S.teil && SND.S.teil(); return true; }
    return false;
  }
  function runde() { showT = 0; sperre = 0; spuren = []; letzt.clear(); me.henrik = false; if (tisch) tisch.visible = true; }
  return { an, frame, ziele, act, runde, get show() { return showT; }, teil1 };
})();
