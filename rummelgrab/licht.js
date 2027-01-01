// Lampenlicht in der Ferne. Echte Lichtquellen sind teuer, deshalb leuchten nur die nächsten paar Lampen wirklich (pool in welt.js).
// Alle anderen stehen vorberechnet in einer Lichtkarte von oben, mit Schatten der Wände. Jedes Material liest sie mit.
// Was die echten Lichter gerade beitragen, wird abgezogen. So bleibt die Helligkeit gleich, egal wie nah man ist, und nichts geht erst beim Hinlaufen an.
'use strict';
const LICHT = (() => {
  const MX = MAP[0].length * 2, MZ = MAP.length * 2, Q = 3, W = MX * Q, H = MZ * Q, WEIT = 15, ABF = 1.6, STARK = z => z === 'keller' ? 22 : 34, N = 4; // Q = Bildpunkte je Meter
  const U = { lampT: { value: null }, lampK: { value: 0 }, lampG: { value: new THREE.Vector2(MX, MZ) }, lampP: { value: [...Array(N)].map(() => new THREE.Vector4(0, 0, 3, 0)) }, lampC: { value: [...Array(N)].map(() => new THREE.Color(0)) } };
  const kraft = (r, h) => { const d = Math.hypot(r, h), f = Math.max(0, 1 - (d / WEIT) ** 4); return f * f / Math.max(.01, d ** ABF); }, boden = (r, h) => kraft(r, h) * h / Math.hypot(r, h), wand = (r, h) => { const q = Math.max(.3, h - 1.3); return kraft(r, q) * .62 * r / Math.hypot(r, q); };
  function backen(lampen, farbe) {
    const a = new Float32Array(W * H * 4), fest = new Uint8Array(COLS * ROWS), c = new THREE.Color(); for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) fest[r * COLS + k] = ch(k, r) === '#' ? 1 : 0;
    const zu = (x, z) => fest[(z / CELL | 0) * COLS + (x / CELL | 0)];
    for (const [lx, ly, lz, zn] of lampen) { c.setHex(farbe[zn]); const h = ly - .2 - gy(lx, lz), I = STARK(zn), x0 = Math.max(0, Math.floor((lx - WEIT) * Q)), x1 = Math.min(W - 1, Math.ceil((lx + WEIT) * Q)), z0 = Math.max(0, Math.floor((lz - WEIT) * Q)), z1 = Math.min(H - 1, Math.ceil((lz + WEIT) * Q));
      for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const x = (i + .5) / Q, z = (j + .5) / Q, r = Math.hypot(x - lx, z - lz); if (r > WEIT || zu(x, z)) continue; const n = Math.ceil(r / .4); let frei = true; for (let k = 1; k < n; k++) if (zu(lx + (x - lx) * k / n, lz + (z - lz) * k / n)) { frei = false; break; } if (!frei) continue;
        const q = (j * W + i) * 4, b = boden(r, h) * I; a[q] += c.r * b; a[q + 1] += c.g * b; a[q + 2] += c.b * b; a[q + 3] += wand(r, h) * I; } }
    // Schattenkanten weich machen, dabei nichts durch Wände mischen. Danach die Wandpunkte vom Nachbarn füllen, sonst gäbe es dunkle Säume
    const sauber = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) sauber[j * W + i] = zu((i + .5) / Q, (j + .5) / Q) ? 0 : 1; let b = a;
    const lauf = (nurWand, m) => { const o = new Float32Array(b), neu = new Uint8Array(m); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const q = j * W + i; if (nurWand ? m[q] : !m[q]) continue; let s = [0, 0, 0, 0], n = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const k = q + y * W + x; if (!m[k]) continue; n++; for (let t = 0; t < 4; t++) s[t] += b[k * 4 + t]; } if (n) { for (let t = 0; t < 4; t++) o[q * 4 + t] = s[t] / n; neu[q] = 1; } } b = o; return neu; };
    lauf(false, sauber); lauf(false, sauber); let m = lauf(true, sauber); m = lauf(true, m);
    const d = new Uint16Array(W * H * 4); for (let i = 0; i < d.length; i++) d[i] = THREE.DataUtils.toHalfFloat(b[i]); const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.lampT.value = t;
  }
  // Gilt für alle Standard-Materialien auf einmal
  THREE.MeshStandardMaterial.prototype.onBeforeCompile = function (s) {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vLampP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 lampQ = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nlampQ = instanceMatrix * lampQ;\n#endif\nvLampP = (modelMatrix * lampQ).xyz;');
    s.fragmentShader = `varying vec3 vLampP; uniform sampler2D lampT; uniform float lampK; uniform vec2 lampG; uniform vec4 lampP[${N}]; uniform vec3 lampC[${N}];
float lampF(float a) { float q = a * .0044444, f = max(0., 1. - q * q); return f * f * exp2(-1.3 * log2(max(a, .02))); } // a = Abstand im Quadrat
vec3 lampLicht(vec3 n) { vec2 p = vLampP.xz + n.xz * .3; vec4 b = texture2D(lampT, p / lampG); if (b.a < .004 && b.g < .004) return vec3(0.); vec3 bo = b.rgb, w = b.rgb / max(.001, max(b.r, max(b.g, b.b))) * b.a;
  for (int i = 0; i < ${N}; i++) { float I = lampP[i].w; vec2 v = p - lampP[i].xy; float a = dot(v, v); if (I <= 0. || a > 225.) continue; float h = lampP[i].z, q = max(.3, h - 1.3); bo -= lampC[i] * I * lampF(a + h * h) * h; w -= lampC[i] * I * lampF(a + q * q) * .62 * sqrt(a); }
  return (max(bo, 0.) * max(n.y, 0.) + max(w, 0.) * (1. - abs(n.y)) + max(w, 0.) * .2 * max(-n.y, 0.)) * lampK * 1.25; }
` + s.fragmentShader.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined( RE_IndirectDiffuse )\nirradiance += lampLicht(inverseTransformDirection(normal, viewMatrix));\n#endif');
  };
  return { U, N, WEIT, ABF, STARK, backen };
})();
