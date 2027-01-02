// Türen an allen Eingängen: Wo ein Gebäude an den Schnee grenzt, steht eine zweiflügelige Tür je 2 m Öffnung.
// Zu Beginn einer Runde sind alle zu. Wer sie öffnet (E), lässt sie offen. Maschinen drücken sie von selbst auf. W.tu = Bitmaske der offenen Türen.
'use strict';
const EINGANG = (() => {
  const { box, cyl, sph, merge, grp, add, canvasTex } = FIG, M = WORLD.M, H = 3.16, B = .84, L = [], draussen = (c, r) => zone(c, r) === 'hof', R = zufall(611);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [a, b] of [[1, 0], [0, 1]]) {
    if (ch(c, r) === '#' || ch(c + a, r + b) === '#' || draussen(c, r) === draussen(c + a, r + b)) continue;
    // ry: +z der Tür zeigt ins Haus. Dorthin gehen die Flügel auf, dort liegen sie an der Laibung an
    const s = draussen(c, r) ? 1 : -1; L.push({ x: a ? (c + 1) * CELL : cen(c), z: a ? cen(r) : (r + 1) * CELL, ry: Math.atan2(a * s, b * s), a: a * s, b: b * s, auf: 0, w: 0 });
  }
  const holz = [['#5a2f22', '#6b3a29', '#4b261c'], ['#2c4a47', '#35595a', '#243d3b'], ['#5b4630', '#6a5238', '#4a3826']].map(F => new T3.MeshStandardMaterial({ roughness: .8, map: canvasTex(256, 768, (g, w, h) => {
    for (let i = 0; i < 5; i++) { g.fillStyle = F[i % 3]; g.fillRect(i * w / 5, 0, w / 5, h); g.globalAlpha = .35; g.strokeStyle = '#150b06'; for (let k = 0; k < 9; k++) { g.beginPath(); const x = i * w / 5 + R() * 50; g.moveTo(x, 0); g.bezierCurveTo(x + 7, h * .3, x - 7, h * .6, x, h); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#0d0705'; g.fillRect(i * w / 5, 0, 3, h); }
    for (let i = 0; i < 46; i++) { g.globalAlpha = .5; g.fillStyle = i % 2 ? '#a08a68' : '#1a0f0a'; g.fillRect(R() * w, R() * h, 2 + R() * 16, 1 + R() * 3); } g.globalAlpha = 1; }) }));
  const scheibe = new T3.MeshStandardMaterial({ color: 0x4a3a22, emissive: 0xffa24a, emissiveIntensity: .35, roughness: .25 });
  const G = { blatt: null, rahmen: merge([[box(.18, H + .1, .26), -.91, H / 2 + .05, 0], [box(.18, H + .1, .26), .91, H / 2 + .05, 0], [box(2, .16, .28), 0, H + .1, 0]]), oben: box(2, HIGH - H - .1, .16), eisen: null };
  const teile = s => ({ // s = -1 linker, 1 rechter Flügel; Angel bei x = 0, Blatt geht nach -s
    blatt: merge([[box(B - .01, H - .05, .06), -s * B / 2, H / 2, 0]]), leisten: merge([[box(B - .06, .13, .09), -s * B / 2, .34, 0], [box(B - .06, .13, .09), -s * B / 2, 1.5, 0], [box(B - .06, .13, .09), -s * B / 2, H - .3, 0]]),
    eisen: merge([...[.34, 1.5, H - .3].map(y => [box(.34, .05, .1), -s * .17, y, 0]), ...[.34, 1.5, H - .3].map(y => [cyl(.022, .022, .16, 8), 0, y, 0])]), griff: merge([.06, -.06].flatMap(z => [[cyl(.014, .014, .26, 8), -s * (B - .1), 1.14, z * 1.25], [box(.03, .03, .05), -s * (B - .1), 1.26, z], [box(.03, .03, .05), -s * (B - .1), 1.02, z]])), glas: box(.3, .46, .075) });
  const T = { '-1': teile(-1), 1: teile(1) };
  L.forEach((d, i) => {
    const g = d.g = SICHT.add(grp(WORLD.scene, d.x, gy(d.x - d.a * .5, d.z - d.b * .5), d.z), d.x + d.a * .1, d.z + d.b * .1), m = holz[i % 3]; g.rotation.y = d.ry; add(g, G.rahmen, M.holz); add(g, G.oben, M.holz, 0, (HIGH + H + .1) / 2, 0);
    d.fl = [-1, 1].map(s => { const f = grp(g, s * B, 0, 0), t = T[s]; add(f, t.blatt, m); add(f, t.leisten, M.holz); add(f, t.eisen, M.dark).castShadow = false; add(f, t.griff, M.brass).castShadow = false; add(f, t.glas, scheibe, -s * B / 2, 2.2, 0).castShadow = false; f.s = s; return f; });
    for (const s of [-1, 1]) FORM.an(g, 'kasten', s * .93, 0, 0, .08, .13, 0, H); d.form = FORM.an(g, 'kasten', 0, 0, 0, 1, .07, 0, H, { an: 0 });
    FORM.an(g, 'kasten', 0, 0, 0, 1, .08, H, HIGH, NUR_BLICK); // über der Tür ist zu
  });
  const offen = i => !!((W && W.tu || 0) & 1 << i), nah = (x, z, d) => { let b = -1, e = d; L.forEach((t, i) => { const q = Math.hypot(t.x - x, t.z - z); if (q < e && !offen(i)) { e = q; b = i; } }); return b; };
  const aufmachen = i => { if (offen(i)) return; W.tu = (W.tu || 0) | 1 << i; ev('eing', L[i].x, L[i].z, i); };
  return {
    L, offen, ziele(tryIt) { L.forEach((t, i) => { if (!offen(i)) tryIt(t.x, t.z, 2.1, { t: 'eing', i, s: 'Tür öffnen' }); }); },
    handle(p, a, s) { const t = L[a.i | 0]; if (t && s[1] === 0 && Math.hypot(t.x - p.x, t.z - p.z) < 3.4) aufmachen(a.i | 0); },
    // Host: Maschinen und das Wesen drücken zu, was vor ihnen zu ist
    host(l) { for (const b of l) { const i = nah(b.x, b.z, 1.5); if (i >= 0) aufmachen(i); } },
    stand() { L.forEach((t, i) => { const an = mode === 'play' && !offen(i) ? 1 : 0; t.form.an = an; }); },
    frame(dt) { L.forEach((t, i) => { const z = mode === 'play' && !offen(i) ? 0 : 1; if (t.auf === z) return; t.w = z ? Math.min(1, t.w + dt * 1.3) : 0; if (!z) t.auf = 0; else { const q = 1 - t.w, e = 1 - q * q * q; t.auf = t.w >= 1 ? 1 : e * .999; } for (const f of t.fl) f.rotation.y = f.s * t.auf * 1.5; }); }
  };
})();
