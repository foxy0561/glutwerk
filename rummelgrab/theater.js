// Nur auf der Theater-Karte (Teil 2 „Ausbruch“): Bühnenshow als Falle, Spuren im Schnee, Henriks Taschenlampe
'use strict';
const THEATER = (() => {
  const an = KARTE_ID === 'theater', P2 = Math.PI * 2;
  const KNOPF = { x: 89, z: 17.2 }, BUEHNE = { x: 98, z: 20 }, VORHANG = { x0: 92, x1: 106, z: 28.6 }, LAMPE = { x: 108.25, z: 63.45 };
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
    bueroBauen(sc, stoff, geo);
    // Showknopf: kleines Pult mit rotem Knopf am Bühnenrand
    const pult = new T3.Group(); pult.position.set(KNOPF.x, 0, KNOPF.z); sc.add(pult); if (typeof SICHT !== 'undefined') SICHT.add(pult, KNOPF.x, KNOPF.z);
    const holz = new T3.MeshStandardMaterial({ color: 0x3a2416, roughness: .8 });
    const k1 = new T3.Mesh(new T3.BoxGeometry(.6, 1, .4), holz); k1.position.y = .5; pult.add(k1);
    const k2 = new T3.Mesh(new T3.CylinderGeometry(.09, .09, .06, 16), new T3.MeshStandardMaterial({ color: 0xc01818, emissive: 0x400404, roughness: .4 })); k2.position.set(0, 1.03, 0); pult.add(k2); pult.userData.knopf = k2;
    vorhang.pult = pult;
    // Henriks Taschenlampe auf dem Bürotisch (nur für Spieler, die Teil 1 durchgespielt haben)
    if (teil1()) { tisch = new T3.Group(); tisch.position.set(LAMPE.x, 1.53, LAMPE.z); tisch.rotation.y = .6; const m = new T3.MeshStandardMaterial({ color: 0x2b2b2b, metalness: .5, roughness: .5 }); const a = new T3.Mesh(new T3.CylinderGeometry(.035, .035, .26, 10), m); a.rotation.z = Math.PI / 2; tisch.add(a); const b = new T3.Mesh(new T3.CylinderGeometry(.055, .04, .07, 12), new T3.MeshStandardMaterial({ color: 0xb08a3a, metalness: .7, roughness: .35 })); b.rotation.z = Math.PI / 2; b.position.x = .16; tisch.add(b); sc.add(tisch); }
  }
  // Das Büro genau wie in Teil 1: dunkle Holzwand, Karo-Band, vorne Schreibtisch zwischen den Toren mit Plakaten aus Foxys Bürobild,
  // hinten Aktenschrank, Garderobe, Nische mit Vorhang und Schild, Zauberkiste, Spiegel, Uhr, Sicherungskasten und das Schock-Podest
  function bueroBauen(sc, stoff, vgeo) {
    const X0 = 98, X1 = 110, ZV = 54, ZH = 64, HO = typeof HIGH === 'number' ? HIGH : 4.6;
    const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; return t; };
    const M = (t, o = {}) => new T3.MeshStandardMaterial({ map: t, roughness: .85, ...o });
    const flach = (mat, w, h, x, y, z, ry = 0) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; sc.add(m); if (typeof SICHT !== 'undefined') SICHT.add(m, x, z); return m; };
    const kasten = (mat, w, h, d, x, y, z, ry = 0) => { const m = new T3.Mesh(new T3.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; sc.add(m); if (typeof SICHT !== 'undefined') SICHT.add(m, x, z); return m; };
    // dunkle, senkrechte Holzbretter mit Karo-Band auf Brusthöhe
    const holzT = tex(512, 512, (g, w, h) => { g.fillStyle = '#24170f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const x = i * 64, v = 24 + (i * 37) % 14; g.fillStyle = `rgb(${v + 14},${v},${v - 8})`; g.fillRect(x + 2, 0, 60, h); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x, 0, 3, h); for (let k = 0; k < 14; k++) { g.strokeStyle = 'rgba(0,0,0,.18)'; g.beginPath(); const yy = (k * 73 + i * 29) % h; g.moveTo(x + 6, yy); g.bezierCurveTo(x + 20, yy + 30, x + 40, yy - 20, x + 58, yy + 14); g.stroke(); } } });
    holzT.wrapS = holzT.wrapT = T3.RepeatWrapping;
    const wandM = (w, h) => { const t = holzT.clone(); t.needsUpdate = true; t.repeat.set(w / 3, h / 3); return M(t, { roughness: .9 }); };
    const karoT = tex(256, 32, (g, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#1c1a18' : '#8d8578'; g.fillRect(i * 16, j * 16, 16, 16); } });
    karoT.wrapS = T3.RepeatWrapping;
    const band = (w, x, z, ry) => { const t = karoT.clone(); t.needsUpdate = true; t.repeat.set(w / 1.6, 1); flach(M(t, { roughness: .5 }), w, .32, x, 1.0, z, ry); };
    // Vorderwand zwischen den Toren und über den Toren, Rückwand neben und über der Nische, Seitenwände
    flach(wandM(8, HO), 8, HO, 104, HO / 2, ZV + .02); [99, 109].forEach(x => flach(wandM(2, HO - 3.3), 2, HO - 3.3, x, 3.3 + (HO - 3.3) / 2, ZV + .02));
    [[100, 4], [108, 4]].forEach(([x, w]) => flach(wandM(w, HO), w, HO, x, HO / 2, ZH - .02, Math.PI)); flach(wandM(4, HO - 3.7), 4, HO - 3.7, 104, 3.7 + (HO - 3.7) / 2, ZH - .02, Math.PI);
    flach(wandM(10, HO), 10, HO, X0 + .02, HO / 2, 59, Math.PI / 2); flach(wandM(10, HO), 10, HO, X1 - .02, HO / 2, 59, -Math.PI / 2);
    band(8, 104, ZV + .03, 0); band(4, 100, ZH - .03, Math.PI); band(4, 108, ZH - .03, Math.PI); band(10, X0 + .03, 59, Math.PI / 2); band(10, X1 - .03, 59, -Math.PI / 2);
    // graue Metallrahmen um die beiden Tore wie in Teil 1
    const rahmenGrau = new T3.MeshStandardMaterial({ color: 0x4a4d50, metalness: .55, roughness: .5 });
    [99, 109].forEach(x => { [-1, 1].forEach(s2 => kasten(rahmenGrau, .2, 3.5, .16, x + s2 * 1.08, 1.75, ZV + .08)); kasten(rahmenGrau, 2.36, .2, .16, x, 3.5, ZV + .08); });
    // Plakate und Schild aus Foxys Bürobild (Teil 1)
    const bild = new Image(); bild.src = '../mondschein/img/buero.png';
    const ausschnitt = (sx, sy, sw, sh, w, x, y, z, ry = 0) => { const c = document.createElement('canvas'); c.width = sw; c.height = sh; const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; const m = flach(new T3.MeshStandardMaterial({ map: t, roughness: .9, transparent: true }), w, w * sh / sw, x, y, z, ry); const mal = () => { c.getContext('2d').drawImage(bild, sx, sy, sw, sh, 0, 0, sw, sh); t.needsUpdate = true; }; if (bild.complete && bild.naturalWidth) mal(); else bild.addEventListener('load', mal); return m; };
    const zv = ZV + .04, sk = 12 / 1700;
    ausschnitt(684, 64, 342, 132, 342 * sk * 1.1, 104, 3.75, zv);          // Schild „Mondschein – wo Träume singen“
    ausschnitt(440, 78, 128, 160, 128 * sk * 1.15, 101.55, 3.4, zv);       // Otto
    ausschnitt(552, 204, 130, 150, 130 * sk * 1.15, 102.35, 2.35, zv);     // Eula
    ausschnitt(1048, 188, 130, 160, 130 * sk * 1.15, 105.8, 2.4, zv);      // Kasimir
    ausschnitt(1200, 76, 135, 162, 135 * sk * 1.15, 106.85, 3.35, zv);     // durchgestrichenes ???-Plakat
    ausschnitt(364, 234, 74, 86, 74 * sk * 1.2, 100.85, 2.35, zv);         // Notizzettel
    // Lüftungsöffnung unter dem Schreibtisch (vorne Mitte)
    const rahmenM = new T3.MeshStandardMaterial({ color: 0x55585c, metalness: .6, roughness: .5 });
    kasten(rahmenM, 1.3, .9, .06, 104, .5, ZV + .04); flach(new T3.MeshBasicMaterial({ color: 0x030303 }), 1.14, .76, 104, .5, ZV + .08);
    // Sachen auf dem Schreibtisch: Ventilator links, rote Tasse, Papiere, grüne Lampe rechts
    const dunkelM = new T3.MeshStandardMaterial({ color: 0x3a3c3f, metalness: .5, roughness: .45 });
    const luefter = new T3.Group(); luefter.position.set(102.35, .82, 55.1); sc.add(luefter); if (typeof SICHT !== 'undefined') SICHT.add(luefter, 102.35, 55.1);
    { const f = new T3.Mesh(new T3.CylinderGeometry(.11, .14, .03, 16), dunkelM); luefter.add(f); const st = new T3.Mesh(new T3.CylinderGeometry(.018, .018, .22, 8), dunkelM); st.position.y = .12; luefter.add(st); const kopf = new T3.Group(); kopf.position.y = .32; luefter.add(kopf); const ring = new T3.Mesh(new T3.TorusGeometry(.16, .008, 6, 28), dunkelM); kopf.add(ring); const rotor = new T3.Group(); kopf.add(rotor); for (let i = 0; i < 3; i++) { const b = new T3.Mesh(new T3.BoxGeometry(.055, .14, .005), new T3.MeshStandardMaterial({ color: 0xb8bcc0, metalness: .4 })); b.position.y = .07; const h = new T3.Group(); h.rotation.z = i * 2.094; h.add(b); rotor.add(h); } luefter.userData.rotor = rotor; }
    vorhang && (vorhang.luefter = luefter);
    const tasse = new T3.Mesh(new T3.CylinderGeometry(.045, .04, .11, 14), new T3.MeshStandardMaterial({ color: 0x9a1c18, roughness: .4 })); tasse.position.set(104.95, .875, 55.15); sc.add(tasse);
    kasten(new T3.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 1 }), .34, .012, .24, 105.4, .826, 55.2, .12);
    const gruen = new T3.MeshStandardMaterial({ color: 0x2f5a3e, roughness: .5, emissive: 0x0c2414 });
    const lampe = new T3.Group(); lampe.position.set(106.35, .82, 55.05); sc.add(lampe); if (typeof SICHT !== 'undefined') SICHT.add(lampe, 106.35, 55.05);
    { const f = new T3.Mesh(new T3.CylinderGeometry(.09, .1, .025, 16), dunkelM); lampe.add(f); const a = new T3.Mesh(new T3.CylinderGeometry(.012, .012, .42, 6), dunkelM); a.position.set(-.06, .2, 0); a.rotation.z = .35; lampe.add(a); const s2 = new T3.Mesh(new T3.CylinderGeometry(.07, .2, .14, 18, 1, true), gruen); s2.position.set(-.15, .42, 0); s2.rotation.z = .25; s2.material.side = T3.DoubleSide; lampe.add(s2); }
    // Rückwand: Plakat „Zaubernacht“, Aktenschrank mit Kassetten-Kiste, Garderobe mit Wächterjacke
    const plakat = (w, h, f) => new T3.MeshStandardMaterial({ map: tex(w, h, f), roughness: 1 });
    const zh = ZH - .05, PI = Math.PI;
    flach(plakat(200, 270, (g, w, h) => { g.fillStyle = '#ece3c9'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2a5a'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.fillText('ZAUBER', w / 2, 52); g.fillText('NACHT', w / 2, h - 30); g.beginPath(); g.arc(w / 2, h / 2, 42, .6, PI * 2 - .6); g.arc(w / 2 + 24, h / 2 - 8, 36, PI * 2 - .9, .9, true); g.fill(); g.fillStyle = '#c9a23a'; [[40, 90], [160, 110], [60, 190], [150, 200]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }); }), .82, 1.1, 109.1, 2.75, zh, PI);
    const blechM = new T3.MeshStandardMaterial({ color: 0x59625f, metalness: .45, roughness: .55 });
    kasten(blechM, 1.3, 1.5, .62, 107.7, .75, ZH - .33);
    [.3, .75, 1.2].forEach(y => { kasten(new T3.MeshStandardMaterial({ color: 0x4d5552, metalness: .4, roughness: .6 }), 1.16, .38, .02, 107.7, y, ZH - .65); kasten(new T3.MeshStandardMaterial({ color: 0xb9b9b0, metalness: .8, roughness: .3 }), .3, .04, .04, 107.7, y + .06, ZH - .68); });
    kasten(new T3.MeshStandardMaterial({ map: tex(128, 48, (g, w, h) => { g.fillStyle = '#8a6034'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1a0c'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('KASSETTEN', w / 2, 32); }), roughness: .9 }), .9, .32, .45, 107.7, 1.66, ZH - .35);
    const stange = new T3.Group(); stange.position.set(106.45, 0, ZH - .45); sc.add(stange); if (typeof SICHT !== 'undefined') SICHT.add(stange, 106.45, ZH - .45);
    { const st = new T3.Mesh(new T3.CylinderGeometry(.03, .04, 1.9, 8), dunkelM); st.position.y = .95; stange.add(st); const fuss = new T3.Mesh(new T3.CylinderGeometry(.22, .25, .04, 14), dunkelM); stange.add(fuss); const jacke = new T3.Mesh(new T3.CylinderGeometry(.18, .3, 1.1, 10, 1, true), new T3.MeshStandardMaterial({ color: 0x3c4a63, roughness: 1, side: T3.DoubleSide })); jacke.position.y = 1.25; stange.add(jacke); const kappe = new T3.Mesh(new T3.CylinderGeometry(.13, .14, .1, 14), new T3.MeshStandardMaterial({ color: 0x2b3448 })); kappe.position.y = 1.98; stange.add(kappe); const schirm = new T3.Mesh(new T3.BoxGeometry(.2, .015, .12), new T3.MeshStandardMaterial({ color: 0x1d2332 })); schirm.position.set(0, 1.94, .14); stange.add(schirm); const schild = new T3.Mesh(new T3.PlaneGeometry(.18, .06), new T3.MeshStandardMaterial({ map: tex(96, 32, (g, w, h) => { g.fillStyle = '#c9a23a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillText('WACHE', w / 2, 23); }) })); schild.position.set(0, 1.45, .31); stange.add(schild); stange.rotation.y = PI; }
    // Nische mit Rahmen, Vorhang, Schild und grüner Lampe darüber
    const goldM = new T3.MeshStandardMaterial({ color: 0x8c6a34, metalness: .5, roughness: .45 });
    [102, 106].forEach(x => kasten(goldM, .16, 3.7, .2, x, 1.85, ZH - .05)); kasten(goldM, 4.3, .16, .2, 104, 3.7, ZH - .05);
    flach(plakat(512, 64, (g, w, h) => { g.fillStyle = '#6a5428'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a23a'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#f0d27a'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.fillText('✦ FIDELS ZAUBERBÜHNE ✦', w / 2, 43); }), 2.6, .33, 104, 4.05, zh, PI);
    [-1, 1].forEach(s => { const m = new T3.Mesh(vgeo, stoff); m.scale.set(.29, 1.05, 1); m.position.set(104 + s * 1.42, 1.78, ZH + .25); sc.add(m); if (typeof SICHT !== 'undefined') SICHT.add(m, m.position.x, ZH + .25); });
    const bb = new T3.Mesh(new T3.PlaneGeometry(3.9, .45, 20, 1), stoff); bb.position.set(104, 3.45, ZH + .2); sc.add(bb);
    const schirmL = new T3.Mesh(new T3.CylinderGeometry(.12, .3, .2, 16, 1, true), new T3.MeshStandardMaterial({ color: 0x2f5a3e, emissive: 0x1c4a2a, side: T3.DoubleSide })); schirmL.position.set(104, 4.38, ZH - .6); sc.add(schirmL);
    // rechts: Plakat „Fidels große Show“, Zauberkiste mit Hase im Zylinder, ovaler Spiegel, Uhr, Sicherungskasten
    flach(plakat(220, 300, (g, w, h) => { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a1418'; g.font = 'bold 30px serif'; g.textAlign = 'center'; ['FIDELS', 'GROSSE', 'SHOW'].forEach((t, i) => g.fillText(t, w / 2, 48 + i * 36)); g.fillStyle = '#151515'; g.fillRect(w / 2 - 40, 190, 80, 56); g.fillRect(w / 2 - 60, 244, 120, 12); g.fillStyle = '#d2562a'; g.beginPath(); g.moveTo(w / 2 - 16, 266); g.lineTo(w / 2 + 16, 266); g.lineTo(w / 2, 286); g.fill(); }), .92, 1.25, 101.4, 2.75, zh, PI);
    const lilaM = new T3.MeshStandardMaterial({ map: tex(256, 160, (g, w, h) => { g.fillStyle = '#4a2a6a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0b83c'; [[40, 50], [120, 100], [200, 40], [170, 130], [70, 120]].forEach(([x, y]) => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 7 : 16, a = i * PI / 5 - PI / 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }); }), roughness: .8 });
    kasten(lilaM, 1.05, .78, .7, 101.1, .39, ZH - .55);
    const zyl = new T3.Mesh(new T3.CylinderGeometry(.14, .14, .24, 16), new T3.MeshStandardMaterial({ color: 0x141414 })); zyl.position.set(101.1, .9, ZH - .55); sc.add(zyl);
    const hase = new T3.Group(); hase.position.set(101.1, 1.02, ZH - .55); sc.add(hase); { const w2 = new T3.MeshStandardMaterial({ color: 0xf2f0ea, roughness: .9 }); const k = new T3.Mesh(new T3.SphereGeometry(.09, 12, 10), w2); k.position.y = .06; hase.add(k); [-1, 1].forEach(s => { const o = new T3.Mesh(new T3.CapsuleGeometry(.025, .16, 4, 8), w2); o.position.set(s * .04, .22, 0); o.rotation.z = -s * .25; hase.add(o); }); }
    const spiegel = new T3.Mesh(new T3.CircleGeometry(.3, 24), new T3.MeshStandardMaterial({ color: 0x2b3a44, metalness: .9, roughness: .15 })); spiegel.scale.y = 1.55; spiegel.position.set(99.75, 2.15, zh); spiegel.rotation.y = PI; sc.add(spiegel);
    const sr = new T3.Mesh(new T3.TorusGeometry(.3, .035, 8, 28), goldM); sr.scale.y = 1.55; sr.position.set(99.75, 2.15, zh); sc.add(sr);
    const uhr = new T3.Mesh(new T3.CircleGeometry(.24, 24), new T3.MeshStandardMaterial({ map: tex(128, 128, (g, w, h) => { g.fillStyle = '#e9e4d8'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 5; g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 24); g.moveTo(64, 64); g.lineTo(90, 70); g.stroke(); }) })); uhr.position.set(99.1, 3.6, zh); uhr.rotation.y = PI; sc.add(uhr);
    kasten(new T3.MeshStandardMaterial({ map: tex(128, 160, (g, w, h) => { g.fillStyle = '#3d4246'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8b43a'; g.beginPath(); g.moveTo(70, 20); g.lineTo(40, 88); g.lineTo(64, 88); g.lineTo(52, 140); g.lineTo(92, 68); g.lineTo(68, 68); g.fill(); }), metalness: .4, roughness: .6 }), .02, 1.0, .8, X0 + .03, 2.4, ZH - 1.2);
    // Schock-Podest vorne rechts hinter dem Stuhl (wie in Teil 1, hier ohne Funktion)
    const pod = new T3.Group(); pod.position.set(99.7, 0, 61.6); sc.add(pod); if (typeof SICHT !== 'undefined') SICHT.add(pod, 99.7, 61.6);
    { const k = new T3.Mesh(new T3.CylinderGeometry(.34, .38, 1.0, 20), new T3.MeshStandardMaterial({ color: 0x5c6468, metalness: .55, roughness: .45 })); k.position.y = .5; pod.add(k); [.06, .94].forEach(y => { const r = new T3.Mesh(new T3.CylinderGeometry(.4, .4, .06, 20), goldM); r.position.y = y; pod.add(r); }); const knopf = new T3.Mesh(new T3.SphereGeometry(.25, 20, 12, 0, PI * 2, 0, PI / 2), new T3.MeshStandardMaterial({ color: 0xd01a14, emissive: 0x3a0404, roughness: .3 })); knopf.position.y = .97; pod.add(knopf); const b = new T3.Mesh(new T3.PlaneGeometry(.2, .3), new T3.MeshStandardMaterial({ map: tex(64, 96, (g, w, h) => { g.fillStyle = '#5c6468'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0b83c'; g.beginPath(); g.moveTo(38, 8); g.lineTo(18, 52); g.lineTo(32, 52); g.lineTo(24, 88); g.lineTo(48, 40); g.lineTo(34, 40); g.fill(); }), transparent: true })); b.position.set(0, .55, -.382); b.rotation.y = PI; pod.add(b); }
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
    if (vorhang.luefter) vorhang.luefter.userData.rotor.rotation.z += dt * 14;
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
