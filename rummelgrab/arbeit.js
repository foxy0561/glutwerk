// Arbeiten an einem Gerät: Man steht fest davor, greift mit der eigenen Hand in der Ich-Ansicht zu (openTask) oder kniet sich an eine
// kaputte Maschine und sieht sich dabei von außen (repStart). Solange kann man weder laufen noch sich wegdrehen.
// PULT sagt, wo am Gerät die Arbeitsfläche liegt: [x, Mitte y, z, Maßstab m je Punkt, Neigung, Kamerahöhe]
'use strict';
const PULT = { A: [0, 1.32, .7, .0024, 0, .1], B: [0, 1.32, .55, .0025, 0, .08], C: [0, 1.32, .58, .0025, 0, .1], D: [0, 1.42, .52, .0024, 0, .1], E: [0, 1.32, .5, .0026, 0, .06], F: [0, 1.5, .24, .0026, -.06, .06], H: [-.1, 1.24, .3, .0021, -.5, .3], I: [0, 1.06, .43, .0024, 0, .12], J: [0, 1.32, .44, .0026, 0, .06], M: [0, 1.353, .46, .0016, 0, .05], N: [-.25, 1.02, .46, .0023, -.1, .2], O: [0, 1.42, -.37, .0026, 0, .05] };
const ARBEIT = (() => {
  const { cyl, box, sph, tor, cone, canvasTex, mat, grp } = FIG, H2 = Math.PI / 2, W0 = WORLD.M, v1 = new T3.Vector3(), v2 = new T3.Vector3(), q1 = new T3.Quaternion();
  const leucht = (c, e, i) => new T3.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, roughness: .4 });
  const M = { ...W0, schwarz: mat(0x14181a, .8, .1), muenze: mat(0xd9a93f, .35, .7), oel: mat(0xc98a22, .25, .1), glas: new T3.MeshStandardMaterial({ color: 0xa9c8c0, roughness: .08, metalness: .1, transparent: true, opacity: .28, side: 2, depthWrite: false }), ziel: new T3.MeshStandardMaterial({ color: 0x3fae5a, emissive: 0x2f8a45, emissiveIntensity: .8, transparent: true, opacity: .4, side: 2, depthWrite: false }), punsch: mat(0x8f1f30, .25, .05), sosse: mat(0x6b4a26, .6, 0), gelb: mat(0xe0b040, .95, 0), rost: mat(0x6f4a22, .95, 0), kupfer: mat(0xa5683f, .4, .7), wasser: leucht(0x2f8fa6, 0x1f7f9a, .7), an: leucht(0x9fe0a0, 0x58d070, 1.3), aus: mat(0x2b3836, .5, .2), blink: leucht(0xffd257, 0xffb52e, 1.6) };
  const farben = {}; let warnT = 0;
  // Baukasten: rechnet die 360 x 400 Punkte einer Aufgabe in Meter auf der Arbeitsfläche um
  function kasten(ziel, s, dx = 0, dy = 0) {
    const B = { s, M, neu(ge, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const o = new T3.Mesh(ge, m); o.position.set(x * s, y * s, z); o.rotation.set(rx, ry, rz); o.castShadow = false; o.receiveShadow = true; return o; } };
    return Object.assign(B, {
      setz(o, x, y, z) { o.position.set((x - 180 + dx) * s, (200 - y + dy) * s, z); return o; }, add(ge, m, x, y, z = 0, rx = 0, ry = 0, rz = 0) { const o = B.neu(ge, m, 0, 0, 0, rx, ry, rz); ziel.add(o); return B.setz(o, x, y, z); },
      grp(x, y, z = 0) { const g = new T3.Group(); ziel.add(g); return B.setz(g, x, y, z); }, in: (g, a, b) => kasten(g, s, a, b),
      cyl: (a, b, h, n = 18, o = false) => new T3.CylinderGeometry(a * s, b * s, h, n, 1, o), box: (w, h, d) => new T3.BoxGeometry(w * s, h * s, d), kugel: r => new T3.SphereGeometry(r * s, 16, 12), ring: (r, t, bogen = Math.PI * 2) => new T3.TorusGeometry(r * s, t * s, 8, 40, bogen), kegel: (r, h) => new T3.ConeGeometry(r * s, h * s, 4), fleck: r => { const g = new T3.SphereGeometry(r * s, 12, 6); g.scale(1, 1, .003 / (r * s)); return g; }, dreh: l => new T3.LatheGeometry(l.map(([r, y]) => new T3.Vector2(r * s, y)), 48),
      farbe: c => farben[c] || (farben[c] = mat(new T3.Color(c).getHex(), .55, .05)),
      platte(x, y, w, h, m) { B.add(B.box(w, h, .03), m, x, y, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) B.add(B.kugel(5), M.brass, x + a * (w / 2 - 12), y + b * (h / 2 - 12), .016); },
      lampe(x, y, r) { B.add(B.ring(r + 1, 3), M.brass, x, y, .02); const o = B.add(B.kugel(r), M.aus, x, y, .018); return k => o.material = k === 1 ? M.an : k === 2 ? M.blink : M.aus; },
      uhr(x, y, r) { B.add(B.cyl(r, r, .04, 28), M.cream, x, y, .02, H2); B.add(B.ring(r, 4), M.brass, x, y, .04); for (let i = 0; i < 9; i++) { const a = 2.2 - i * .55; B.add(B.box(3, 9, .01), i > 6 ? M.red : M.schwarz, x - Math.sin(a) * (r - 8), y - Math.cos(a) * (r - 8), .038, 0, 0, a); } const z = B.grp(x, y, .046); z.add(B.neu(B.box(3.5, r - 8, .004), M.red, 0, (r - 8) / 2 - 4, 0)); z.add(B.neu(B.kugel(5), M.brass)); return q => z.rotation.z = 2.2 - q * 4.4; },
      tafel(w, h, x, y, z, pw, ph) { let g = null; const t = canvasTex(pw, ph, c => g = c), m = new T3.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .35, roughness: .7 }); m.userData.eigen = 1; const o = B.neu(new T3.PlaneGeometry(w * s, h * s), m); ziel.add(o); B.setz(o, x, y, z); return f => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; f(g, pw, ph); g.restore(); t.needsUpdate = true; }; },
      schrift(tx, x, y, w, h, z) { const m = new T3.MeshStandardMaterial({ transparent: true, roughness: .7, emissive: 0x554422, emissiveIntensity: .5, map: canvasTex(Math.round(w * 3), Math.round(h * 3), (c, a, b) => { c.fillStyle = '#f5e4bb'; c.font = `700 ${b * .8}px "Barlow Condensed",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tx, a / 2, b / 2 + b * .04, a); }) }); m.userData.eigen = 1; const o = B.neu(new T3.PlaneGeometry(w * s, h * s), m); ziel.add(o); return B.setz(o, x, y, z); },
      scheibe(r, px, f) { const m = new T3.MeshStandardMaterial({ transparent: true, roughness: .5, metalness: .2, map: canvasTex(px, px, f) }); m.userData.eigen = 1; const o = B.neu(new T3.CircleGeometry(r * s, 48), m, 0, 0, .0045); return o; }
    });
  }
  const leer = g => { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.userData.eigen) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); g.clear(); };
  // Jedes Gerät hat seine Bedienteile immer dran, auch wenn niemand daran arbeitet
  const P = {}; for (const k in PULT) { const S = SPOTS[k]; if (!S) continue; const G = WORLD.statG[k], [x, y, z, s, n] = PULT[k], g = new T3.Group(); g.position.set(x, y, z); g.rotation.x = n; G.add(g); P[k] = { g, s, k, S }; bauen(k, MINI.probe(k)); }
  function bauen(k, spiel) { const p = P[k]; leer(p.g); p.zeig = spiel.bau(kasten(p.g, p.s)); p.zeig(.001); }

  /* ---------- Die eigene Hand ---------- */
  let hand = null, handK = '';
  function handBauen() {
    const key = me.role + SAVE.look; if (handK === key && hand) return; if (hand) { WORLD.scene.remove(hand.g); } handK = key; const A = FIG.arbeitshand(me.role, SAVE.look), g = new T3.Group(); g.add(A.root); WORLD.scene.add(g); g.visible = false; hand = { g, A, p: new T3.Vector3(), zu: 0, neu: true };
  }
  // Ellbogen kommt von unten rechts aus dem Bild, die Finger zeigen zum Griffpunkt
  function handFuehren(dt) {
    const p = P[dock.k], h = MINI.cur && MINI.cur.hand ? MINI.cur.hand() : null, x = h ? h[0] : zeiger[0], y = h ? h[1] : zeiger[1], z = h ? h[2] : .13 - (zeiger[2] ? .05 : 0), zu = h ? h[3] : zeiger[2] ? .55 : .12;
    v1.set((clamp(x, -60, 420) - 180) * p.s, (200 - clamp(y, -40, 460)) * p.s, z); p.g.localToWorld(v1); if (hand.neu) { hand.p.copy(v1); hand.neu = false; } hand.p.lerp(v1, Math.min(1, dt * (h ? 30 : 22))); hand.zu += (zu - hand.zu) * Math.min(1, dt * 16); hand.A.griff(hand.zu);
    v2.set(.62, -.82, .05).applyQuaternion(cam.quaternion).add(cam.position); const auf = v2.sub(hand.p).normalize(), rechts = new T3.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), vor = new T3.Vector3().crossVectors(rechts, auf).normalize(); rechts.crossVectors(auf, vor); const m = new T3.Matrix4().makeBasis(rechts, auf, vor); hand.g.quaternion.setFromRotationMatrix(m); hand.g.position.copy(hand.p); hand.g.visible = true;
  }
  /* ---------- Andocken ---------- */
  let dock = null, zeiger = [300, 360, 0]; const fahrt = { t: 0, d: .01, p: new T3.Vector3(), q: new T3.Quaternion() };
  const losfahren = d => { fahrt.t = fahrt.d = d; fahrt.p.copy(cam.position); fahrt.q.copy(cam.quaternion); };
  function weite(p) { const t = Math.tan(cam.fov * Math.PI / 360), h = 400 * p.s / 2, w = 360 * p.s / 2; return Math.max(h * 1.16 / t, w * 1.12 / (t * cam.aspect)); }
  const el = document.getElementById('mc'), strahlen = new T3.Raycaster(), eb = new T3.Plane(), nd = new T3.Vector2();
  function punkt(e) { const r = el.getBoundingClientRect(), p = P[dock.k]; nd.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); cam.updateMatrixWorld(); strahlen.setFromCamera(nd, cam); p.g.updateWorldMatrix(true, false); eb.setFromNormalAndCoplanarPoint(v1.set(0, 0, 1).transformDirection(p.g.matrixWorld), v2.setFromMatrixPosition(p.g.matrixWorld)); const o = strahlen.ray.intersectPlane(eb, v1); if (!o) return null; p.g.worldToLocal(o); return [180 + o.x / p.s, 200 - o.y / p.s]; }
  const auf = n => e => { if (!dock || paused) return; e.preventDefault(); if (n === 'down') try { el.setPointerCapture(e.pointerId); } catch (_) { } const q = punkt(e); if (!q) return; zeiger = [q[0], q[1], n === 'down' ? 1 : n === 'move' ? zeiger[2] : 0]; if (dock.t > .3) MINI.zeig(n, q[0], q[1]); };
  el.addEventListener('pointerdown', auf('down')); el.addEventListener('pointermove', auf('move')); el.addEventListener('pointerup', auf('up')); el.addEventListener('pointercancel', auf('up'));

  /* ---------- Draußen zusehen: Kamera um die eigene Figur ---------- */
  const orb = { y: 0, p: -.3, d: 3, z: 3 };
  // Freier Platz an der Maschine: bis zu drei Leute knien nebeneinander davor
  function platz(k) { const S = SPOTS[k], l = []; for (const q of [0, .85, -.85]) { let x = 0, z = 0, ok = false; for (let d = 2; d > .55; d -= .05) { const a = S.x + S.a * d + S.b * q, b = S.z + S.b * d - S.a * q; if (!FORM.frei(a, b, .3, 1.2)) break; x = a; z = b; ok = true; } if (ok && !peers().some(p => p.id !== NET.id && p.rp === k && Math.hypot(p.x - x, p.z - z) < .6)) l.push([x, z]); } l.sort((a, b) => Math.hypot(a[0] - me.x, a[1] - me.z) - Math.hypot(b[0] - me.x, b[1] - me.z)); return l[0]; }

  return {
    P, orb, get dock() { return dock; }, losfahren,
    an(k, spiel) { const p = P[k], S = p.S; handBauen(); hand.neu = true; hand.zu = 0; bauen(k, spiel); losfahren(.42); dock = { k, t: 0 }; zeiger = [300, 380, 0]; me.crouch = false; me.mv = 0; me.yaw = Math.atan2(S.a, S.b); me.pitch = 0;
      p.g.updateWorldMatrix(true, false); v1.set(0, 0, Math.min(1.1, weite(p) + .1)); p.g.localToWorld(v1); const o = { x: v1.x, z: v1.z }; FORM.raus(o, .27, 1.72, false); dock.x = o.x; dock.z = o.z; },
    aus() { if (!dock) return; const k = dock.k; dock = null; losfahren(.3); if (hand) hand.g.visible = false; WORLD.face.intensity = 0; $('mh').textContent = ''; if (!this.lass) bauen(k, MINI.probe(k)); this.lass = false; /* fertige Geräte bleiben, wie man sie verlässt */ },
    warn(t) { warnT = 1.3; const e = $('mh'); e.textContent = t; e.classList.add('rot'); },
    runde() { for (const k in P) bauen(k, MINI.probe(k)); },
    tick(dt) { if (!dock) return; dock.t += dt; const e = Math.min(1, dt * 9); me.x += (dock.x - me.x) * e; me.z += (dock.z - me.z) * e; if (warnT > 0 && (warnT -= dt) <= 0) { const h = $('mh'); h.classList.remove('rot'); h.textContent = STATION[dock.k].hint; } },
    // Ich-Ansicht am Gerät. Der Kopf geht ein kleines bisschen mit der Hand mit
    sicht() { const p = P[dock.k], d = weite(p), h = PULT[dock.k][5], g = SAVE.soft ? 0 : 1; v2.set(0, -6 * p.s, 0); p.g.updateWorldMatrix(true, false); p.g.localToWorld(v2); v1.set((clamp(zeiger[0], 0, 360) - 180) * .00016 * g, h + (200 - clamp(zeiger[1], 0, 400)) * .0001 * g, d); p.g.localToWorld(v1); cam.position.copy(v1); cam.lookAt(v2); cam.rotation.z += Math.sin(time * .9) * .003 * g; },
    bild(dt) { const kn = !!me.rep && mode === 'play'; if (kn !== this.kn) document.body.classList.toggle('kniet', this.kn = kn); for (const k in P) P[k].g.visible = Math.hypot(P[k].S.x - cam.position.x, P[k].S.z - cam.position.z) < 17; /* Kleinteile von Weitem sparen */ if (!dock) return; MINI.tick(dt); if (!dock) return; P[dock.k].zeig(dt); handFuehren(dt); const f = WORLD.face; v1.set(-.25, .3, .55); P[dock.k].g.localToWorld(v1); f.position.copy(v1); f.intensity += (1.5 - f.intensity) * .2; },
    // Nach der eigentlichen Kameraeinstellung: weich von der alten Stelle herüberfahren
    nach(dt) { if (fahrt.t <= 0) return; fahrt.t -= dt; const q = clamp(fahrt.t / fahrt.d, 0, 1), e = q * q * (3 - 2 * q); cam.position.lerp(fahrt.p, e); q1.copy(cam.quaternion).slerp(fahrt.q, e); cam.quaternion.copy(q1); },
    fahrtWeg() { fahrt.t = 0; },
    platz, knie(k) { const q = platz(k); if (!q) return false; me.kx0 = q[0]; me.kz0 = q[1]; losfahren(.55); orb.y = Math.atan2(SPOTS[k].a, SPOTS[k].b) + .6; orb.p = -.32; orb.z = 1.2; return true; },
    dreh(dx, dy, k) { orb.y -= dx * k * SAVE.sens; orb.p = clamp(orb.p - dy * k * SAVE.sens, -1.15, .22); },
    // Kamera im Kreis um die kniende Figur, Wände schieben sie näher heran
    kreis(dt) { const y0 = gy(me.x, me.z), py = y0 + 1.02, c = Math.cos(orb.p), fx = Math.sin(orb.y) * c, fy = -Math.sin(orb.p), fz = Math.cos(orb.y) * c, decke = zone(idx(me.x), idx(me.z)) === 'keller' ? y0 + 2.9 : HIGH - .35; let d = .5; while (d < 3.3 && FORM.strahl(me.x, py, me.z, me.x + fx * (d + .3), py + fy * (d + .3), me.z + fz * (d + .3)) && py + fy * (d + .1) < decke && py + fy * (d + .1) > y0 + .15) d += .1; orb.z += (d - orb.z) * (d < orb.z ? 1 : Math.min(1, dt * 5)); cam.position.set(me.x + fx * orb.z, py + fy * orb.z, me.z + fz * orb.z); cam.rotation.set(orb.p, orb.y, 0); }
  };
})();
