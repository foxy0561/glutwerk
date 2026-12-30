// Raster, Höhe, Sichtlinien, Wegsuche und 3D-Kulisse. Lager hier, Einrichtung des Gasthauses in gasthaus.js
'use strict';
const T3 = THREE, CELL = 2, ROWS = MAP.length, COLS = MAP[0].length, HIGH = 4.6;
const cen = i => i * CELL + CELL / 2, idx = v => Math.floor(v / CELL);
const ch = (c, r) => (r < 0 || c < 0 || r >= ROWS || c >= COLS) ? '#' : MAP[r][c];
let gateOpen = false;
const shut = [false, false], DOORS = [{ x: 97, z: 7, lx: 98.1, lz: 9 }, { x: 103, z: 13, lx: 105, lz: 11.9 }]; // Rolltore des Büros, lx/lz = Hebel innen
const doorAt = (c, r) => { const k = ch(c, r); return k === '1' ? 0 : k === '2' ? 1 : -1; }, blocked = (c, r) => { const d = doorAt(c, r); return d >= 0 && shut[d]; };
const solid = (c, r) => { const k = ch(c, r); return k === 'G' ? !gateOpen : r >= ROWS && gateOpen ? false : k === '1' || k === '2' ? blocked(c, r) : k !== '.'; };
const zufall = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; // fester Zufall: Alle im Raum haben dieselbe Einrichtung
/* Echte Formen statt voller Zellen: Kreise (r) und gedrehte Kästen (hw, hd, ry) mit Unter- und Oberkante (y0, y1).
   geh = stößt beim Laufen an, blick = verdeckt die Sicht. Wände (#) bleiben ganze Zellen. */
const FORM = (() => {
  const netz = new Map(), alle = []; let marke = 0; const leer = [];
  const rein = (o, w) => { o.id = 0; alle.push(o); for (let c = idx(o.x - w); c <= idx(o.x + w); c++) for (let r = idx(o.z - w); r <= idx(o.z + w); r++) { const k = r * 1000 + c; netz.has(k) ? netz.get(k).push(o) : netz.set(k, [o]); } return o; };
  const zelle = (c, r) => netz.get(r * 1000 + c) || leer;
  const rund = (x, z, r, y0, y1, o) => rein({ x, z, r, y0, y1, geh: 1, blick: 1, an: 1, ...o }, r), kasten = (x, z, ry, hw, hd, y0, y1, o) => rein({ x, z, hw, hd, c: Math.cos(ry), s: Math.sin(ry), y0, y1, geh: 1, blick: 1, an: 1, ...o }, Math.hypot(hw, hd));
  // Körper aus Formen herausschieben: an Rundem gleitet man vorbei. big = Körpergröße, box sind Wände
  const wand = (c, r, tor) => { const k = ch(c, r); return k === '#' ? r < ROWS || c !== 12 && c !== 13 : k === 'G' && tor; };
  function raus(o, rad, big, tor) {
    const y = gy(o.x, o.z); let hit = false;
    for (let n = 0; n < 4; n++) {
      let tief = 1e-4, px = 0, pz = 0; const c0 = idx(o.x), r0 = idx(o.z), max = (d, x, z) => { if (d > tief) { tief = d; px = x; pz = z; } };
      for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) {
        if (wand(c, r, tor)) { const ex = o.x - clampF(o.x, c * CELL, c * CELL + CELL), ez = o.z - clampF(o.z, r * CELL, r * CELL + CELL), d = Math.hypot(ex, ez); if (d > 1e-6) max(rad - d, ex / d, ez / d); else { const a = o.x - cen(c), b = o.z - cen(r); Math.abs(a) > Math.abs(b) ? max(rad + 1 - Math.abs(a), Math.sign(a) || 1, 0) : max(rad + 1 - Math.abs(b), 0, Math.sign(b) || 1); } }
        for (const f of zelle(c, r)) { if (!f.geh || !f.an || f.y0 >= y + big || f.y1 <= y + .12) continue; const dx = o.x - f.x, dz = o.z - f.z;
          if (f.r) { const d = Math.hypot(dx, dz); d > 1e-6 ? max(rad + f.r - d, dx / d, dz / d) : max(rad + f.r, 1, 0); continue; }
          const u = dx * f.c - dz * f.s, v = dx * f.s + dz * f.c, eu = u - clampF(u, -f.hw, f.hw), ev = v - clampF(v, -f.hd, f.hd), d = Math.hypot(eu, ev); let nu, nv, t; if (d > 1e-6) { nu = eu / d; nv = ev / d; t = rad - d; } else { const a = f.hw - Math.abs(u), b = f.hd - Math.abs(v); a < b ? (nu = Math.sign(u) || 1, nv = 0, t = rad + a) : (nu = 0, nv = Math.sign(v) || 1, t = rad + b); } max(t, nu * f.c + nv * f.s, -nu * f.s + nv * f.c); }
      }
      if (tief <= 1e-4) break; hit = true; o.x += px * tief; o.z += pz * tief;
    } return hit;
  }
  const frei = (x, z, rad, big = 1.7, tor = true) => { const o = { x, z }; return !raus(o, rad, big, tor); };
  // Sichtstrahl in 3D: true, wenn nichts dazwischen ist
  function strahl(x1, y1, z1, x2, y2, z2) {
    marke++; const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1; let c = idx(x1), r = idx(z1); const ce = idx(x2), re = idx(z2), sc = Math.sign(dx), sr = Math.sign(dz), tdc = dx ? CELL / Math.abs(dx) : 9, tdr = dz ? CELL / Math.abs(dz) : 9; let tc = dx ? ((sc > 0 ? (c + 1) * CELL : c * CELL) - x1) / dx : 9, tr = dz ? ((sr > 0 ? (r + 1) * CELL : r * CELL) - z1) / dz : 9;
    for (let n = 0; n < 90; n++) {
      if (ch(c, r) === '#' && r < ROWS) return false;
      for (const f of zelle(c, r)) { if (f.id === marke || !f.blick || !f.an) continue; f.id = marke; const ox = x1 - f.x, oz = z1 - f.z; let a = 0, b = 1;
        if (f.r) { const A = dx * dx + dz * dz, B = ox * dx + oz * dz, D = B * B - A * (ox * ox + oz * oz - f.r * f.r); if (D <= 0 || A < 1e-9) continue; const q = Math.sqrt(D); a = Math.max(0, (-B - q) / A); b = Math.min(1, (-B + q) / A); }
        else { const u = ox * f.c - oz * f.s, v = ox * f.s + oz * f.c, du = dx * f.c - dz * f.s, dv = dx * f.s + dz * f.c; let ok = true; for (const [p, d, h] of [[u, du, f.hw], [v, dv, f.hd]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p) > h) ok = false; } else { const q = (-h - p) / d, w = (h - p) / d; a = Math.max(a, Math.min(q, w)); b = Math.min(b, Math.max(q, w)); } } if (!ok) continue; }
        if (a >= b) continue; const ya = y1 + dy * a, yb = y1 + dy * b; if (Math.max(ya, yb) > f.y0 && Math.min(ya, yb) < f.y1) return false; }
      if (c === ce && r === re) return true; if (tc < tr) { c += sc; tc += tdc; } else { r += sr; tr += tdr; }
    } return true;
  }
  return { alle, rund, kasten, raus, frei, strahl, an: (g, f, x, z, ...a) => { const w = g.rotation.y, X = g.position.x + x * Math.cos(w) + z * Math.sin(w), Z = g.position.z - x * Math.sin(w) + z * Math.cos(w), y = g.position.y; return f === 'rund' ? rund(X, Z, a[0], y + a[1], y + a[2], a[3]) : kasten(X, Z, w + a[0], a[1], a[2], y + a[3], y + a[4], a[5]); } };
})();
const clampF = (v, a, b) => v < a ? a : v > b ? b : v;
const NUR_BLICK = { geh: 0 }, NUR_GEH = { blick: 0 };
// Kann man von (a, b) nach (c, d) sehen? ha, hb = Augen- und Zielhöhe über dem Boden
const los = (a, b, c, d, ha = 1.55, hb = 1.25) => FORM.strahl(a, gy(a, b) + ha, b, c, gy(c, d) + hb, d);
// Sieht man irgendetwas von einer Figur? Prüft Punkte von den Füßen bis zum Kopf, links, Mitte und rechts
const GROSS = { hauer: [2.4, .55], stelz: [2.95, .42], motte: [2.6, .8], pfennig: [.8, .35], mensch: [1.7, .2] };
const zuSehen = (x, z, h, tx, tz, k) => { const [H, w] = GROSS[k] || GROSS.mensch, d = Math.hypot(tx - x, tz - z) || 1, nx = -(tz - z) / d * w, nz = (tx - x) / d * w, y = gy(x, z) + h, g = gy(tx, tz); for (const s of [0, 1, -1]) for (const q of [.55, .93, .22]) if (FORM.strahl(x, y, z, tx + nx * s, g + H * q, tz + nz * s)) return true; return false; };
const ray = (x1, z1, x2, z2, test) => { const d = Math.hypot(x2 - x1, z2 - z1), n = Math.ceil(d / .35); for (let i = 1; i < n; i++) if (test(idx(x1 + (x2 - x1) * i / n), idx(z1 + (z2 - z1) * i / n))) return false; return true; };
/* Wegnetz der Maschinen: halbe Meter, daraus kürzeste Wege auch zwischen Tischen und Stühlen */
const NETZ_W = (() => {
  const Q = .5, C = COLS * 4, R = ROWS * 4; let eng = null, weit = null; const i = v => Math.floor(v / Q), m = v => v * Q + Q / 2;
  const bau = () => { eng = new Uint8Array(C * R); weit = new Uint8Array(C * R); for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const x = m(c), z = m(r); if (ch(idx(x), idx(z)) === '#' || !FORM.frei(x, z, .27, 1.7, true)) continue; eng[r * C + c] = 1; if (FORM.frei(x, z, .4, 1.7, true)) weit[r * C + c] = 1; } };
  const zu = (c, r) => blocked(c >> 2, r >> 2);
  const knoten = (x, z) => { const c0 = i(x), r0 = i(z); let b = -1, bd = 9; for (let r = r0 - 2; r <= r0 + 2; r++) for (let c = c0 - 2; c <= c0 + 2; c++) if (c >= 0 && r >= 0 && c < C && r < R && eng[r * C + c]) { const d = Math.hypot(m(c) - x, m(r) - z); if (d < bd) { bd = d; b = r * C + c; } } return b; };
  const feld = k => { const f = new Int16Array(C * R).fill(-1); if (k < 0) return f; const q = new Int32Array(C * R); let h = 0, n = 0; q[n++] = k; f[k] = 0; while (h < n) { const p = q[h++], d = f[p] + 1; for (const s of [1, -1, C, -C]) { const y = p + s; if (y >= 0 && y < C * R && eng[y] && f[y] < 0) { f[y] = d; q[n++] = y; } } } return f; };
  const gerade = (x1, z1, x2, z2) => { const d = Math.hypot(x2 - x1, z2 - z1), n = Math.ceil(d / .2); for (let k = 1; k < n; k++) { const c = i(x1 + (x2 - x1) * k / n), r = i(z1 + (z2 - z1) * k / n), rand = k * .2 < .5 || d - k * .2 < .7; if (!(rand ? eng : weit)[r * C + c] || zu(c, r)) return false; } return true; };
  // Nächster Wegpunkt: so weit voraus, wie der Weg gerade und frei ist
  const naechster = (f, x, z) => { let p = knoten(x, z), t = p; if (p < 0) return null; for (let n = 0; n < 12; n++) { let q = p; for (const s of [1, -1, C, -C]) { const y = p + s; if (f[y] >= 0 && f[y] < f[q]) q = y; } if (q === p) break; p = q; const px = m(p % C), pz = m(p / C | 0); if (zu(p % C, p / C | 0)) { if (n < 2) t = p; break; } if (n < 1 || gerade(x, z, px, pz)) t = p; } return [m(t % C), m(t / C | 0), f[t]]; };
  return { bau, knoten, feld, gerade, naechster };
})();
// Bereiche und Höhe: Der Keller liegt DEEP Meter unter dem Rest, zwei Treppen führen hinunter
const DEEP = 3.4, LAGER_W = 31;
const zone = (c, r) => c < LAGER_W ? 'lager' : (c === 46 || c === 47) && r >= 9 && r <= 12 || r >= 19 && c >= 32 && c <= 35 ? 'treppe' : c >= 46 && r >= 13 || c >= 36 && r >= 19 ? 'keller' : c <= 45 && r <= 6 || c >= 49 && r >= 9 && r <= 11 ? 'kueche' : c >= 49 && r <= 5 ? 'buero' : c >= 46 && r <= 8 ? 'flur' : 'gast';
const ZONES = { lager: 'Winterlager', gast: 'Gastraum', kueche: 'Küche', flur: 'Flur', buero: 'Büro', keller: 'Keller' };
const gy = (x, z) => { const c = idx(x), r = idx(z), q = zone(c, r); return q === 'keller' ? -DEEP : q !== 'treppe' ? 0 : -DEEP * (r >= 19 ? (x - 64) / 8 : (z - 18) / 8); };
const FREE = [], SPOTS = {}, LOCKERS = [], GATE = { x: 26, z: (ROWS - 1) * 2 + 1 }; const HEBEL = { x: 28, z: 42.3 }; // Torhebel an der Ostwand vor dem Tor
const front = (c, r) => { for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (ch(c + a, r + b) === '.' && ch(c - a, r - b) === '#') return [a, b]; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (ch(c + a, r + b) === '.') return [a, b]; return [0, 1]; };
MAP.forEach((row, r) => [...row].forEach((k, c) => {
  if (k === '.') FREE.push([c, r]);
  if ('ABCDEFHIJMNOPQRS'.includes(k)) { const [a, b] = front(c, r); SPOTS[k] = { x: cen(c), z: cen(r), a, b, ry: Math.atan2(a, b) }; }
  if (k === 'L') { const [a, b] = front(c, r); LOCKERS.push({ x: cen(c), z: cen(r), a, b, ry: Math.atan2(a, b) }); }
}));
const START = [cen(12), cen(19)], SPAWN = { hauer: [cen(12), cen(2)], stelz: [cen(43), cen(9)], motte: [cen(50), cen(15)], pfennig: [cen(39), cen(2)] };
const randFree = (x, z, min = 0, max = 99) => { for (let i = 0; i < 80; i++) { const [c, r] = FREE[Math.random() * FREE.length | 0], d = Math.hypot(cen(c) - x, cen(r) - z); if (d >= min && d <= max) return [cen(c), cen(r)]; } return [cen(9), cen(17)]; };

const clamp2 = (v, a) => v <= a ? a + .001 : a + 1.999; // Eckpunkt sicher in seiner Zelle halten
const WORLD = (() => {
  const scene = new T3.Scene(); scene.background = new T3.Color(0x05090c); scene.fog = new T3.FogExp2(0x071014, .045);
  const { canvasTex, add, grp, mat, cyl, box, sph, tor, cone } = FIG, R = zufall(7301);
  const grime = (g, w, h, n, c = '#000', a = .16) => { for (let i = 0; i < n; i++) { g.globalAlpha = R() * a; const x = R() * w, y = R() * h, q = 6 + R() * w * .1, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, c); d.addColorStop(1, c + (c.length === 4 ? '0' : '00')); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); } g.globalAlpha = 1; };
  const floorT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6d6a62'; g.fillRect(0, 0, w, h); grime(g, w, h, 240, '#1c1a18', .3); grime(g, w, h, 60, '#a89f8c', .2); g.strokeStyle = '#34322e'; g.lineWidth = 5; g.strokeRect(0, 0, w, h); g.lineWidth = 1.4; for (let i = 0; i < 8; i++) { g.beginPath(); let x = R() * w, y = R() * h; g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo(x += R() * 70 - 35, y += R() * 70 - 35); g.stroke(); } });
  
  const wallT = canvasTex(256, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { const q = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0); q.addColorStop(0, '#5f7470'); q.addColorStop(.5, '#7f938c'); q.addColorStop(1, '#475a57'); g.fillStyle = q; g.fillRect(i * 32, 0, 33, h); } g.fillStyle = '#7a3028'; g.globalAlpha = .82; g.fillRect(0, h * .66, w, h * .34); g.globalAlpha = 1; g.fillStyle = '#c4a262'; g.fillRect(0, h * .645, w, 9); grime(g, w, h, 90, '#1a120d', .4); for (let i = 0; i < 12; i++) { const x = R() * w; g.globalAlpha = .22; g.fillStyle = '#4a2615'; g.fillRect(x, R() * h * .6, 3 + R() * 7, 60 + R() * 200); } g.globalAlpha = 1; });
  const crateT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a6540'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#7a5835' : '#93704a'; g.fillRect(0, i * 43, w, 41); } grime(g, w, h, 60, '#20120a', .35); g.strokeStyle = '#4f3720'; g.lineWidth = 26; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#2a1a10'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('RUMMEL', 128, 120); g.fillText('▲  ▲', 128, 164); });
  const M = { wall: new T3.MeshStandardMaterial({ map: wallT, roughness: .8, metalness: .2 }), crate: new T3.MeshStandardMaterial({ map: crateT, roughness: .95 }), steel: mat(0x5c666a, .5, .6), dark: mat(0x15191b, .9), red: mat(0x96342a, .6, .2), brass: mat(0xb98a3a, .35, .8), teal: mat(0x2f6a68, .6, .3), cream: mat(0xd8c7a0, .8), bulb: new T3.MeshStandardMaterial({ color: 0x332a18, emissive: 0xffa53a, emissiveIntensity: 1.6 }), locker: mat(0x40605f, .55, .45) };
  const inst = (geo, m, list) => { const o = new T3.InstancedMesh(geo, m, list.length), d = new T3.Object3D(); list.forEach((a, i) => { d.position.set(a[0], a[1], a[2]); d.rotation.set(0, a[3] || 0, 0); d.scale.set(a[4] || 1, a[5] || 1, a[6] || 1); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; };
  // Neue Bereiche: eigene Wände, Böden und Decken
  const tapete = (a, b, holz) => canvasTex(256, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = b; g.fillRect(i * 32 + 13, 0, 6, h); g.globalAlpha = .7; for (let y = 16; y < h; y += 48) { g.beginPath(); g.moveTo(i * 32, y - 9); g.lineTo(i * 32 + 6, y); g.lineTo(i * 32, y + 9); g.lineTo(i * 32 - 6, y); g.fill(); } g.globalAlpha = 1; } g.fillStyle = holz; g.fillRect(0, h * .7, w, h * .3); g.fillStyle = '#0005'; for (let i = 0; i < 2; i++) { g.fillRect(i * 128 + 14, h * .75, 100, h * .19); } g.fillStyle = holz; for (let i = 0; i < 2; i++) g.fillRect(i * 128 + 21, h * .765, 86, h * .16); g.fillStyle = '#b08d50'; g.fillRect(0, h * .69, w, 8); grime(g, w, h, 90, '#150c08', .4); });
  const brick = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2c2622'; g.fillRect(0, 0, w, h); for (let y = 0; y < 12; y++) for (let x = -1; x < 6; x++) { g.fillStyle = ['#6b4236', '#5c382f', '#74503f', '#4f342c'][R() * 4 | 0]; g.fillRect(x * 51.2 + (y % 2) * 25.6 + 2, y * 21.33 + 2, 47, 17.5); } grime(g, w, h, 90, '#0a0d0a', .45); });
  const tiles = (a, b, n, fuge) => canvasTex(256, 256, (g, w, h) => { const q = w / n; for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { g.fillStyle = (i + k) % 2 ? a : b; g.fillRect(i * q, k * q, q, q); } g.strokeStyle = fuge; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.strokeRect(i * q, -2, .1, h + 4); g.strokeRect(-2, i * q, w + 4, .1); } grime(g, w, h, 70, '#1a130c', .4); });
  const planks = canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { const o = (i * 97) % 256; [0, 128, 256].forEach((y, k) => { g.fillStyle = ['#5d3a24', '#6d452b', '#533220', '#754c30'][(i * 3 + k) % 4]; g.fillRect(i * 32, y - o % 128, 31, 127); }); } grime(g, w, h, 90, '#120a06', .4); });
  const carpet = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#4b1f1d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8d6a3c'; g.lineWidth = 3; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const x = i * 64 + 32, y = k * 64 + 32; g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x + 20, y); g.lineTo(x, y + 20); g.lineTo(x - 20, y); g.closePath(); g.stroke(); } grime(g, w, h, 80, '#0c0606', .4); });
  const SM = (t, r = .85, m = .05) => { if (t.isTexture) { t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 4; } const o = t.isTexture ? new T3.MeshStandardMaterial({ map: t, roughness: r, metalness: m }) : mat(t, r, m); o.shadowSide = T3.DoubleSide; return o; };
  const LOOK = { lager: [SM(wallT, .8, .2), SM(floorT, .7, .12), SM(0x1c2526, 1)], gast: [SM(tapete('#5a1f20', '#8b4a35', '#4a2b1b')), SM(planks, .55), SM(0x2c1a14, 1)], kueche: [SM(tiles('#c9cbbd', '#b5bdb0', 8, '#5a5f56'), .35), SM(tiles('#c8bfa6', '#2a3130', 4, '#191c1b'), .3), SM(0x4a4c48, 1)], flur: [SM(tapete('#234446', '#3f6a68', '#3a2419')), SM(planks, .55), SM(0x1a2323, 1)], buero: [SM(tapete('#2c4236', '#47614c', '#43291b')), SM(carpet, 1), SM(0x241c17, 1)], keller: [SM(brick, .95), SM(tiles('#4a4640', '#3f3c38', 4, '#1d1b19'), .5), SM(0x1e1916, 1)] }; LOOK.treppe = [LOOK.keller[0], LOOK.keller[1], LOOK.keller[2]];
  const Z = {}, quad = (k, i, p, n, uv) => { const q = Z[k + i] = Z[k + i] || { m: LOOK[k][i], p: [], n: [], u: [], x: [] }, b = q.p.length / 3, s = (a, c) => a.map((v, j) => v - c[j]), e = s(p[1], p[0]), f = s(p[2], p[0]), d = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2]; p.forEach((v, j) => { q.p.push(...v); q.n.push(...n); q.u.push(...uv[j]); }); q.x.push(...(d > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(v => v + b)); };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (ch(c, r) === '#') continue; const k = zone(c, r), low = k === 'keller' || k === 'treppe', y0 = low ? -DEEP : 0, y1 = k === 'keller' ? .1 : HIGH, x = c * 2, z = r * 2, H = low ? 3.5 : HIGH, e = .001, Y = (a, b) => k === 'treppe' ? gy(clamp2(a, x), clamp2(b, z)) - .28 : y0;
    const sq = [[x, z], [x + 2, z], [x + 2, z + 2], [x, z + 2]], s = k === 'lager' ? 4 : 2; quad(k, 1, sq.map(a => [a[0], Y(...a), a[1]]), [0, 1, 0], sq.map(a => [a[0] / s, a[1] / s])); quad(k, 2, sq.map(a => [a[0], y1, a[1]]), [0, -1, 0], sq.map(a => [a[0] / 4, a[1] / 4]));
    const face4 = (a, b, n, lo, hi) => quad(k, 0, [[a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], hi, b[1]], [a[0], hi, a[1]]], n, [[(a[0] + a[1]) / 2, (lo - y0) / H], [(b[0] + b[1]) / 2, (lo - y0) / H], [(b[0] + b[1]) / 2, (hi - y0) / H], [(a[0] + a[1]) / 2, (hi - y0) / H]]);
    for (const [a, b, p, q] of [[0, -1, sq[0], sq[1]], [0, 1, sq[3], sq[2]], [-1, 0, sq[0], sq[3]], [1, 0, sq[1], sq[2]]]) { if (ch(c + a, r + b) === '#') { if (r + b < ROWS) face4(p, q, [-a, 0, -b], y0, y1); } else if (k === 'treppe' && zone(c + a, r + b) === 'keller') face4(p, q, [-a, 0, -b], .1, HIGH); }
  }
  for (const k in Z) { const q = Z[k], g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(q.n, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(q.u, 2)); g.setIndex(q.x); const o = new T3.Mesh(g, q.m); o.receiveShadow = true; o.castShadow = k.endsWith('0'); scene.add(o); }
  const Cr = [], Ps = [], Bd = [], Bx = [], beams = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const k = ch(c, r), x = cen(c), z = cen(r);
    if (k === 'o') { const s = 1.65 + R() * .2, w = R() * .2 - .1, t = 1 + R() * .45, X = x + R() * .3 - .15, Z = z + R() * .3 - .15, v = R() * 1.5; Cr.push([x, s / 2, z, w, s, s, s], [X, s + t / 2, Z, v, t, t, t]); FORM.kasten(x, z, w, s / 2, s / 2, 0, s); FORM.kasten(X, Z, v, t / 2, t / 2, s, s + t, NUR_BLICK); }
    if (k === 's') { FORM.kasten(x, z, 0, .975, .975, 0, 3.2, NUR_GEH); for (const y of [.25, 1.15, 2.05, 2.95]) FORM.kasten(x, z, 0, .975, .975, y - .03, y + .03, NUR_BLICK); for (const a of [-.9, .9]) for (const b of [-.9, .9]) Ps.push([x + a, 1.6, z + b]); for (const y of [.25, 1.15, 2.05, 2.95]) { Bd.push([x, y, z]); for (let i = 0; i < 3; i++) if (R() < .9) { const h = .35 + R() * .4; const bz = z + R() * .5 - .25, w = R() * .5, bt = .5 + R() * .7; Bx.push([x - .6 + i * .6, y + h / 2 + .03, bz, w, .5, h, bt]); FORM.kasten(x - .6 + i * .6, bz, w, .25, bt / 2, y, y + h + .03, NUR_BLICK); } } }
  }
  for (let r = 2; r < ROWS; r += 4) beams.push([LAGER_W, HIGH - .18, r * 2]);
  inst(new T3.BoxGeometry(1, 1, 1), M.crate, Cr); inst(new T3.BoxGeometry(.1, 3.2, .1), M.red, Ps); inst(new T3.BoxGeometry(1.95, .06, 1.95), M.steel, Bd); inst(new T3.BoxGeometry(1, 1, 1), M.crate, Bx); inst(new T3.BoxGeometry(LAGER_W * 2, .3, .3), M.steel, beams);
  // Abgedeckte Fahrgeschäft-Wagen als niedrige Hindernisse
  MAP.forEach((row, r) => [...row].forEach((k, c) => { if (k !== 'l') return; const g = grp(scene, cen(c), 0, cen(r)); g.rotation.y = R() * 6; for (const q of [-.2, .2]) FORM.an(g, 'rund', 0, q, .89, 0, .8); add(g, sph(.8), [M.teal, M.red, M.cream][(r + c) % 3], 0, .42, 0, 0, 0, 0, .95, .55, 1.15); add(g, tor(.82, .09), M.dark, 0, .24, 0, Math.PI / 2, 0, 0, .98, 1.2, 1); add(g, box(.7, .4, .12), M.cream, 0, .82, -.35, -.3); add(g, cyl(.02, .02, .4), M.steel, 0, .85, .25, .5); add(g, tor(.16, .025), M.dark, 0, 1.03, .15, 1); }));
  // Spinde
  LOCKERS.forEach(l => { const g = grp(scene, l.x, gy(l.x, l.z), l.z); g.rotation.y = l.ry; FORM.an(g, 'kasten', 0, -.5, 0, .92, .4, 0, 2.3); for (let i = -1; i < 2; i++) { const t = grp(g, i * .62, 0, 0); if (!i) l.mitte = t; add(t, box(.6, 2.3, .8), M.locker, 0, 1.15, -.5); add(t, box(.53, 2.1, .03), M.teal, 0, 1.15, -.09); for (let k = 0; k < 5; k++) add(t, box(.36, .025, .02), M.dark, 0, 1.52 + k * .08, -.07); add(t, box(.04, .16, .05), M.brass, .18, 1.1, -.06); } });
  // Ein hohler Spind mit echter Tür und Schlitzen. Er ersetzt den mittleren, sobald man selbst drinsteckt (spindFrame in spiel.js)
  const spind = (() => {
    const g = grp(scene); g.visible = false; const innen = mat(0x34504f, .7, .3), rost = mat(0x5a3a26, .95), stoff = mat(0x4a3b52, .98), papier = mat(0xcbbb92, .95);
    for (const x of [-.29, .29]) add(g, box(.02, 2.3, .8), innen, x, 1.15, -.5); add(g, box(.6, 2.3, .02), innen, 0, 1.15, -.89); add(g, box(.6, .02, .8), innen, 0, 2.29, -.5); add(g, box(.6, .04, .8), rost, 0, .02, -.5); add(g, box(.56, .02, .3), innen, 0, 2.02, -.73);
    add(g, cyl(.012, .012, .56, 10), M.steel, 0, 1.94, -.7, 0, 0, Math.PI / 2); for (const x of [-.17, -.08]) { add(g, tor(.03, .005, 12), M.steel, x, 1.93, -.7, 0, Math.PI / 2, 0); add(g, cyl(.1, .17, .72, 18), x < -.1 ? stoff : rost, x, 1.45, -.72, 0, 0, 0, .3, 1, 1); add(g, sph(.1, 18, 10), x < -.1 ? stoff : rost, x, 1.81, -.72, 0, 0, 0, .3, .5, 1); for (const s of [-1, 1]) add(g, cyl(.036, .044, .6, 12), x < -.1 ? stoff : rost, x, 1.47, -.72 + s * .13, s * -.1, 0, 0, .8, 1, 1); add(g, cyl(.004, .004, .1, 6), M.steel, x, 1.88, -.72); } for (const x of [-.265, .265]) add(g, box(.05, 2.26, .03), innen, x, 1.15, -.125); add(g, box(.56, .1, .03), innen, 0, 2.24, -.125); add(g, box(.004, .2, .15), papier, .278, 1.56, -.42, .06); add(g, box(.004, .13, .1), papier, -.278, 1.7, -.34, -.08);
    const tuer = grp(g, -.27, 0, -.09); const T = (w, h, x, y) => add(tuer, box(w, h, .025), M.teal, .27 + x, y, 0); T(.54, 1.36, 0, .78); T(.54, .36, 0, 2.04); for (const x of [-.225, .225]) T(.09, .42, x, 1.66); for (let k = 0; k < 5; k++) add(tuer, box(.38, .042, .012), M.teal, .27, 1.5 + k * .08, 0, .5); for (const y of [.5, 1.2]) add(tuer, box(.46, .05, .02), innen, .27, y, -.022); add(tuer, box(.03, .22, .03), M.steel, .47, 1.12, -.03); add(tuer, cyl(.009, .009, 1.9, 8), M.steel, .47, 1.15, -.03); add(tuer, box(.04, .16, .05), M.brass, .45, 1.1, .03);
    return { g, tuer };
  })();
  // Stationen
  const lampMat = {}, wheels = {};
  const sign = (s, w = 512) => canvasTex(w, 128, (g, a, b) => { g.fillStyle = '#7a2820'; g.fillRect(0, 0, a, b); g.strokeStyle = '#e3c17a'; g.lineWidth = 8; g.strokeRect(9, 9, a - 18, b - 18); g.fillStyle = '#f5e4bb'; g.font = 'bold 58px "Sancreek",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, a / 2, b / 2 + 3, a - 50); });
  const names = { A: 'Kessel', B: 'Lampen', C: 'Kasse', D: 'Karussell', E: 'Kabel', F: 'Orgel' };
  for (const k in SPOTS) {
    if (!names[k]) continue; // H, I, J, M stehen in gasthaus.js
    const s = SPOTS[k], zur = { B: .95, E: .95, F: .35 }[k] || 0, g = grp(scene, s.x - s.a * zur, 0, s.z - s.b * zur); g.rotation.y = s.ry; // B, E und F stehen ganz an der Wand
    ({ A: () => FORM.an(g, 'rund', 0, -.1, .8, 0, 2.3), B: () => FORM.an(g, 'kasten', 0, .3, 0, .75, .3, .2, 2.25), C: () => FORM.an(g, 'kasten', 0, 0, 0, .81, .625, 0, 2.18), D: () => FORM.an(g, 'kasten', 0, .3, 0, .65, .45, 0, 1), E: () => FORM.an(g, 'kasten', 0, .3, 0, .8, .28, .2, 2.15), F: () => FORM.an(g, 'kasten', 0, .1, 0, .85, .45, 0, 1.6) })[k]();
    if (k !== 'D') { const pl = add(g, new T3.PlaneGeometry(1.7, .43), new T3.MeshStandardMaterial({ map: sign(names[k]), emissive: 0x442211, emissiveIntensity: .7, roughness: .8 }), 0, 2.75, .72); add(g, box(1.78, .5, .06), M.dark, 0, 2.75, .68); }
    if (k === 'A') { add(g, cyl(.78, .78, 2.2, 24), M.teal, 0, 1.2, -.1);[.4, 1.2, 2].forEach(y => add(g, tor(.79, .04), M.brass, 0, y, -.1, Math.PI / 2)); add(g, cyl(.16, .16, 2.4), M.steel, -.4, 3.3, -.1); wheels.A = add(g, tor(.32, .045), M.red, .1, 1.3, .8); add(g, cyl(.04, .04, .2), M.brass, .1, 1.3, .7, Math.PI / 2); add(g, cyl(.15, .15, .06, 20), M.cream, -.4, 1.75, .56, Math.PI / 2 - .1); }
    if (k === 'B') { add(g, box(1.5, 1.9, .5), M.steel, 0, 1.3, .3); for (let i = 0; i < 4; i++) { add(g, box(.12, .5, .05), M.dark, -.5 + i * .33, 1.3, .57); add(g, box(.18, .12, .16), M.red, -.5 + i * .33, 1.15, .62); add(g, sph(.045), M.bulb, -.5 + i * .33, 1.8, .57); } for (let i = 0; i < 3; i++) add(g, cyl(.05, .05, 2.4, 8), M.dark, -.4 + i * .4, 3.4, .2); }
    if (k === 'C') { add(g, box(1.5, 2.1, 1.1), M.red, 0, 1.05, 0); add(g, box(1.62, .12, 1.25), M.brass, 0, 2.12, 0); add(g, box(1.1, .7, .06), M.dark, 0, 1.55, .55); add(g, box(.08, .26, .05), M.brass, .45, .95, .57); add(g, box(.5, .2, .1), M.dark, -.1, .5, .56); }
    if (k === 'D') { add(g, box(1.3, 1, .9), M.red, 0, .5, .3); add(g, cyl(.12, .16, .6), M.steel, 0, 1.2, .3); add(g, cyl(.035, .035, 1.1), M.brass, 0, 1.55, .5, 1.15); const p = add(g, new T3.PlaneGeometry(1.2, .3), new T3.MeshStandardMaterial({ map: sign(names.D), emissive: 0x442211, emissiveIntensity: .7 }), 0, .7, .76); }
    if (k === 'E') { add(g, box(1.6, 1.7, .4), M.dark, 0, 1.3, .3);[0xd9503c, 0xe3b341, 0x58b4a6, 0xc58bd0].forEach((c, i) => { add(g, tor(.3 + i * .05, .03, 20, 3.4), mat(c, .6), -.2 + i * .1, 1.35, .53, 0, 0, i); }); }
    if (k === 'F') { add(g, box(1.7, 1.1, .9), M.crate, 0, .55, .1); for (let i = 0; i < 9; i++) { const h = .8 + .7 * Math.sin((i + .5) / 9 * Math.PI); add(g, cyl(.075, .05, h, 12), M.brass, -.68 + i * .17, 1.1 + h / 2, .1); } add(g, box(1.4, .06, .35), M.cream, 0, .95, .65); }
    lampMat[k] = new T3.MeshStandardMaterial({ color: 0x221510, emissive: 0xffb43c, emissiveIntensity: 0 }); add(g, sph(.11), lampMat[k], k === 'D' ? .5 : .98, k === 'D' ? 1.1 : 2.75, k === 'D' ? .5 : .74);
  }
  // Karussell
  FORM.rund(cen(13), 26, 4.3, 0, .34); FORM.rund(cen(13), 26, 1, .3, 3.6, NUR_BLICK);
  const car = grp(scene, cen(13), 0, 26), stripes = canvasTex(1024, 64, (g, w, h) => { for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#a13a2d' : '#dcc99c'; g.fillRect(i * w / 24, 0, w / 24 + 1, h); } grime(g, w, h, 80, '#1a0f0a', .3); });
  add(car, cyl(4.2, 4.3, .3, 40), M.crate, 0, .15, 0); add(car, cyl(4.22, 4.22, .08, 40), M.brass, 0, .3, 0); add(car, cyl(.9, 1, 3.4, 12), M.teal, 0, 1.9, 0); add(car, new T3.ConeGeometry(4.4, .9, 40, 1, true), new T3.MeshStandardMaterial({ map: stripes, side: 2, roughness: .95 }), 0, 4.05, 0); add(car, cyl(4.4, 4.4, .42, 40, true), new T3.MeshStandardMaterial({ map: stripes, side: 2, roughness: .9 }), 0, 3.42, 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(car, box(.36, 1.7, .04), mat(0x9db3b5, .08, .95), Math.sin(a) * .97, 1.9, Math.cos(a) * .97, 0, a); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; add(car, sph(.06, 8, 6), M.bulb, Math.sin(a) * 4.44, 3.42, Math.cos(a) * 4.44); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, g = grp(car, Math.sin(a) * 3.1, 1, Math.cos(a) * 3.1); g.rotation.y = a + Math.PI / 2; add(g, cyl(.03, .03, 3), M.brass, 0, .9, 0); if (i % 2) { add(g, tor(.55, .19, 20, Math.PI), M.cream, 0, .28, 0, 0, 0, Math.PI); add(g, box(.5, .06, .3), M.red, 0, -.06, 0); } else { add(g, sph(.5, 16, 10), M.teal, 0, 0, 0, 0, 0, 0, 1.4, .5, .6); add(g, cone(.18, .5, 8), M.brass, .72, .2, 0, 0, 0, -.6); add(g, box(.4, .4, .05), M.red, -.35, .3, 0); } }
  // Lampen + Lichterketten
  const LAMPS = [[7, 7], [14, 8], [22, 7], [3, 3], [11, 4], [20, 3], [27, 4], [2, 12], [8, 13], [19, 13], [26, 13], [7, 17], [16, 17], [25, 17], [5, 20], [12, 20], [18, 20], [26, 20], [28, 8], [2, 8], [33, 9], [42, 9], [38, 12], [33, 15], [42, 15], [32, 17], [33, 2], [38, 2], [43, 4], [50, 3], [53, 3], [46.5, 2], [46.5, 5], [52, 7], [51, 10], [46.5, 10], [48, 15], [52, 16], [52, 19], [47, 19], [42, 20], [37, 19], [33, 20]].map(a => { const q = zone(Math.floor(a[0]), a[1]); return [cen(a[0]), q === 'keller' ? -.65 : HIGH - .95, cen(a[1]), q]; });
  const TINT = { flur: 0xffcf9a, lager: 0xffb566, gast: 0xffc288, kueche: 0xe6f0d8, buero: 0xffd29a, keller: 0xffb27c, treppe: 0xffba86 }, haus = GASTHAUS(scene, { M, sign, grime, lampMat, stripes, brick });
  inst(cyl(.12, .5, .28, 16), M.teal, LAMPS.map(l => [l[0], l[1] + .1, l[2]])); inst(cyl(.015, .015, .9, 6), M.dark, LAMPS.map(l => [l[0], l[1] + .6, l[2]])); inst(sph(.13, 10, 8), M.bulb, LAMPS.map(l => [l[0], l[1] - .03, l[2]]));
  const g2 = []; [[[2, 14.6], [60, 14.6]], [[2, 34.6], [60, 34.6]]].forEach(([a, b]) => { for (let i = 0; i <= 90; i++) { const q = i / 90; g2.push([a[0] + (b[0] - a[0]) * q, HIGH - .35 - Math.abs(Math.sin(q * Math.PI * 9)) * .4, a[1]]); } }); inst(sph(.045, 6, 5), M.bulb, g2);
  // Plakate
  [['HAUER', 'spielt auf!', '#3d5b3f'], ['STELZ', 'Bitte ansehen!', '#2b5661'], ['MOTTE', 'Nur bei Licht', '#6d3853'], ['PFENNIG', 'Spar mit ihm', '#935432']].forEach((p, i) => { const t = canvasTex(256, 360, (g, w, h) => { g.fillStyle = '#d9c79d'; g.fillRect(0, 0, w, h); g.fillStyle = p[2]; g.fillRect(14, 14, w - 28, h - 28); g.fillStyle = '#ecd9a8'; for (let k = 0; k < 14; k++) { g.save(); g.translate(128, 175); g.rotate(k * Math.PI / 7); g.globalAlpha = .28; g.beginPath(); g.moveTo(0, 0); g.lineTo(-26, -260); g.lineTo(26, -260); g.fill(); g.restore(); } g.globalAlpha = 1; g.textAlign = 'center'; g.font = '54px "Sancreek",serif'; g.fillText(p[0], 128, 180, 215); g.font = '600 27px "Barlow Condensed",sans-serif'; g.fillText(p[1], 128, 300); grime(g, w, h, 60, '#1a0f08', .35); }); const s = [[17, 14.02], [35, 14.02], [9, 34.02], [47, 34.02]][i]; const o = add(scene, new T3.PlaneGeometry(1.3, 1.83), new T3.MeshStandardMaterial({ map: t, roughness: 1 }), s[0], 2, s[1]); });
  // Tor und Schnee draußen
  const gate = grp(scene, GATE.x, 0, GATE.z - .3); for (let i = 0; i < 9; i++) add(gate, box(4, .48, .1), i % 2 ? M.red : M.cream, 0, .26 + i * .5, 0);
  FORM.tor = FORM.kasten(GATE.x, GATE.z - .3, 0, 2, .06, 0, HIGH); // y0 steigt mit dem Tor (spiel.js)
  const out = add(scene, new T3.PlaneGeometry(4, HIGH), new T3.MeshBasicMaterial({ color: 0xb9d6e6, fog: false }), GATE.x, HIGH / 2, GATE.z + 1.4, 0, Math.PI);
  // Torhebel: hängt rechts neben dem Tor an der Wand. hebel.arm dreht sich, z = 0 (oben) bis 1 (unten)
  const hebel = (() => {
    const g = grp(scene, HEBEL.x, 0, HEBEL.z); g.rotation.y = -Math.PI / 2; const H = Math.PI / 2, streif = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#d8a634'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1613'; for (let i = -1; i < 9; i++) { c.beginPath(); c.moveTo(i * 36, h); c.lineTo(i * 36 + 18, h); c.lineTo(i * 36 + 50, 0); c.lineTo(i * 36 + 32, 0); c.fill(); } grime(c, w, h, 40, '#1a120d', .4); });
    add(g, box(.62, 1.5, .07), M.dark, 0, 1.4, .04); add(g, box(.54, 1.42, .05), M.steel, 0, 1.4, .07); for (const y of [.76, 2.04]) add(g, box(.54, .14, .02), new T3.MeshStandardMaterial({ map: streif, roughness: .7 }), 0, y, .1); for (const a of [-.22, .22]) for (const y of [.88, 1.4, 1.92]) add(g, sph(.022, 10, 8), M.brass, a, y, .1);
    for (const a of [-.075, .075]) { add(g, box(.03, .95, .1), M.dark, a, 1.4, .13); add(g, cyl(.13, .13, .03, 22), M.brass, a, 1.4, .2, 0, 0, H); } for (let i = 0; i < 9; i++) add(g, box(.05, .02, .05), M.brass, .115, 1.05 + i * .085, .13);
    const arm = grp(g, 0, 1.4, .2); add(arm, cyl(.075, .075, .2, 20), M.steel, 0, 0, 0, 0, 0, H); add(arm, cyl(.026, .034, .62, 14), M.steel, 0, .31, 0); add(arm, tor(.04, .012, 16), M.brass, 0, .56, 0, H); const griff = grp(arm, 0, .7, 0); add(griff, cyl(.043, .038, .24, 16), M.red, 0, 0, 0); add(griff, sph(.05, 14, 10), M.red, 0, .13, 0); add(griff, cyl(.047, .047, .02, 16), M.brass, 0, -.12, 0);
    // Kette mit Gegengewicht, sie läuft über Rollen zum Tor
    const kette = grp(g, -.42, 0, .12), glied = new T3.TorusGeometry(.028, .009, 6, 10); for (let i = 0; i < 34; i++) add(kette, glied, M.steel, 0, 1.15 + i * .1, 0, 0, i % 2 * H, 0, 1, 1.5, 1); add(kette, cyl(.09, .1, .34, 16), M.dark, 0, .95, 0); add(kette, tor(.095, .012, 18), M.brass, 0, 1.08, 0, H); add(g, cyl(.13, .13, .06, 22), M.brass, -.42, 4.38, .12, H); add(g, box(.06, .5, .06), M.dark, -.42, 4.4, .05);
    const quer = grp(scene, HEBEL.x - .12, 4.44, HEBEL.z); for (let i = 0; i < 22; i++) add(quer, glied, M.steel, 0, 0, -.42 + (HEBEL.z < GATE.z ? 1 : -1) * i * .1, 0, H, i % 2 * H, 1, 1, 1);
    add(g, new T3.PlaneGeometry(.86, .22), new T3.MeshStandardMaterial({ map: sign('Tor'), emissive: 0x442211, emissiveIntensity: .8, roughness: .8 }), 0, 2.42, .08); lampMat.G = new T3.MeshStandardMaterial({ color: 0x221510, emissive: 0xffb43c, emissiveIntensity: 0 }); add(g, sph(.1), lampMat.G, 0, 2.68, .12); add(g, cyl(.12, .12, .03, 18), M.dark, 0, 2.68, .05, H);
    // Linke Hand am Griff (nur in der eigenen Ansicht)
    const hand = grp(griff, 0, .02, 0), hm = mat(0x4a3527, .9), am = mat(0x2f6f86, .9); hand.visible = false; add(hand, sph(.062, 16, 12), hm, 0, 0, .045, 0, 0, 0, .8, 1.2, .75); for (let i = 0; i < 4; i++) add(hand, new T3.TorusGeometry(.049, .0185, 10, 18, 4.9), hm, 0, .05 - i * .031, 0, H, 0, 2.0); add(hand, new T3.TorusGeometry(.048, .016, 8, 12, 2.6), hm, 0, .075, 0, H, 0, -.4); const unter = grp(hand, 0, -.01, .05); add(unter, cyl(.034, .038, .1, 14), hm, 0, 0, .05, H); add(unter, cyl(.075, .046, 1.5, 20), am, 0, 0, .87, H); add(unter, tor(.049, .012, 20), am, 0, 0, .13); for (let i = 0; i < 9; i++) add(unter, tor(.051 + i * .0021, .009, 20), am, 0, 0, .2 + i * .11); add(unter, cyl(.0585, .057, .05, 20), mat(0xe9e2b0, .5, .1, 0x8a8455, .4), 0, 0, .42, H);
    return { arm, griff, hand, unter, hm, am, kette, set(z) { arm.rotation.x = .38 + z * 2.2; kette.position.y = z * .85; } };
  })(); hebel.set(0);
  // Licht
  const hemi = new T3.HemisphereLight(0x8fb4c4, 0x3a2418, .5); scene.add(hemi);
  const pool = [...Array(4)].map(() => { const l = new T3.PointLight(0xffb566, 0, 15, 1.6); scene.add(l); return l; });
  const torch = new T3.SpotLight(0xfff0d0, 0, 26, .5, .55, 1.3); torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.camera.near = .3; torch.shadow.bias = -.002; scene.add(torch, torch.target);
  const spots = [0, 1].map(() => { const l = new T3.SpotLight(0xffe6bc, 0, 18, .45, .6, 1.4); scene.add(l, l.target); return l; });
  const face = new T3.PointLight(0xffe2c0, 0, 9, 1.4); scene.add(face);
  const dustG = new T3.BufferGeometry(), dp = new Float32Array(500 * 3); for (let i = 0; i < 500; i++) { dp[i * 3] = R() * 24 - 12; dp[i * 3 + 1] = R() * 4; dp[i * 3 + 2] = R() * 24 - 12; } dustG.setAttribute('position', new T3.BufferAttribute(dp, 3)); const dust = new T3.Points(dustG, new T3.PointsMaterial({ color: 0xd9c9a0, size: .022, transparent: true, opacity: .5 })); dust.frustumCulled = false; scene.add(dust);
  // Staub schwebt fest in der Welt. Nur Körner, die weiter als 12 m weg sind, tauchen auf der anderen Seite wieder auf
  const dv = [...Array(500)].map(() => [R() * .12 - .06, R() * .06 - .035, R() * .12 - .06]);
  const staub = (x, y, z, dt) => { const wrap = (v, m, h) => { const d = v - m; return d > h || d < -h ? m + ((d + h) % (2 * h) + 2 * h) % (2 * h) - h : v; }; for (let i = 0; i < 500; i++) { const k = i * 3, v = dv[i]; dp[k] = wrap(dp[k] + v[0] * dt, x, 12); dp[k + 1] = wrap(dp[k + 1] + v[1] * dt, y + 2, 2); dp[k + 2] = wrap(dp[k + 2] + v[2] * dt, z, 12); } dustG.attributes.position.needsUpdate = true; };
  let power = 1, flick = 1, timer = 0;
  return {
    scene, torch, spots, face, lampMat, gate, hemi, M, haus, hebel, spind, setPower(p) { power = p; },
    items: {}, item(id, x, z) { const g = grp(scene, x, .55, z); g.userData.y = gy(x, z); add(g, tor(.2, .06), M.brass); add(g, cyl(.05, .05, .5), M.brass, 0, 0, 0, 0, 0, .8); const l = add(g, sph(.07), new T3.MeshBasicMaterial({ color: 0xffd05a }), 0, .42, 0); this.items[id] = g; }, clearItems() { for (const k in this.items) scene.remove(this.items[k]); this.items = {}; }, dropItem(id) { if (this.items[id]) { scene.remove(this.items[id]); delete this.items[id]; } },
    frame(t, dt, x, z, carSpin) {
      flick += ((Math.random() < .015 ? .25 : 1) - flick) * .25; const k = power * flick; M.bulb.emissiveIntensity = .05 + 1.5 * k; hemi.intensity += ((.22 + .5 * power) - hemi.intensity) * .05;
      const here = zone(idx(x), idx(z)), deep = here === 'keller', y = gy(x, z); haus.wheel.rotation.y = t * .05; haus.see(x, z, y < -1.2); if (deep) hemi.intensity = Math.min(hemi.intensity, .34);
      const near = LAMPS.map(l => [l, Math.hypot(l[0] - x, l[2] - z) + (here !== 'treppe' && l[3] !== 'treppe' && (l[3] === 'keller') !== deep ? 14 : 0) + (l[3] !== here ? 2.5 : 0)]).sort((a, b) => a[1] - b[1]); pool.forEach((l, i) => { const [p, d] = near[i]; l.position.set(p[0], p[1] - .2, p[2]); l.color.setHex(TINT[p[3]]); l.intensity = (deep ? 22 : 34) * k * Math.max(0, Math.min(1, (20 - d) / 8)); });
      car.rotation.y += dt * (carSpin ? .35 : .02); staub(x, y, z, dt); for (const i in this.items) { this.items[i].rotation.y = t * 1.6; this.items[i].position.y = this.items[i].userData.y + .6 + Math.sin(t * 2.4) * .08; }
    }
  };
})();
NETZ_W.bau();
