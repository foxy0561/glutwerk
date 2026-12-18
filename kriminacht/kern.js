/* =========================================================
   KRIMINACHT · Kern (Rätsel-Erzeugung und Löser)
   Läuft im Browser und in Node (zum Testen).

   Regeln:
   - N Personen auf einem N×N-Grundriss, jede Reihe und jede Spalte genau eine Person.
   - Niemand steht auf großen Möbeln (blockiert). Stühle, Sessel und Teppiche sind erlaubt.
   - Alle Hinweise stimmen.
   - Das Opfer war mit genau einer Person allein im Raum: das ist der Mörder.
   Jeder Fall entsteht aus einem Seed (Fallnummer oder Datum) und hat genau eine Lösung.
   ========================================================= */
(function (root) {
  "use strict";

  /* ---------- Zufall mit Seed ---------- */
  function hash(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0; }; }
  function rngFrom(seed) {
    let a = hash(String(seed))();
    const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    r.int = n => Math.floor(r() * n);
    r.pick = arr => arr[Math.floor(r() * arr.length)];
    r.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
    return r;
  }

  /* ---------- Personen ---------- */
  const PEOPLE = [
    { id: "adelheid", n: "Adelheid", rde: "Gräfin", ren: "Countess", skin: "#f1c9a5", hair: "#a7adb5", hs: "dutt", cloth: "#6b2a5a", acc: ["perlen"], bg: "#4a2a50" },
    { id: "bruno", n: "Bruno", rde: "Butler", ren: "Butler", skin: "#e8b48f", hair: "#3a2a20", hs: "glatze", cloth: "#1d1d26", acc: ["fliege", "schnurrbart"], bg: "#2b3448" },
    { id: "clara", n: "Clara", rde: "Köchin", ren: "Cook", skin: "#f3d0b0", hair: "#b5542c", hs: "kurz", cloth: "#efeadf", acc: ["kochmuetze"], bg: "#4a3622" },
    { id: "dietrich", n: "Dietrich", rde: "Doktor", ren: "Doctor", skin: "#d9a27e", hair: "#2b2b2b", hs: "kurz", cloth: "#dfe6ee", acc: ["brille"], bg: "#1f4444" },
    { id: "elsa", n: "Elsa", rde: "Gärtnerin", ren: "Gardener", skin: "#f0c7a0", hair: "#e0b24a", hs: "zopf", cloth: "#4e7d3a", acc: ["strohhut"], bg: "#2f4224" },
    { id: "ferdinand", n: "Ferdinand", rde: "Fürst", ren: "Prince", skin: "#f2cfb2", hair: "#d8d8d8", hs: "kurz", cloth: "#2c3e7a", acc: ["zylinder", "monokel"], bg: "#2a2f52" },
    { id: "greta", n: "Greta", rde: "Zofe", ren: "Maid", skin: "#f5d6bd", hair: "#5a3a22", hs: "dutt", cloth: "#2a2a30", acc: ["haube"], bg: "#47302f" },
    { id: "hugo", n: "Hugo", rde: "Jäger", ren: "Hunter", skin: "#c98d68", hair: "#6b4a2a", hs: "kurz", cloth: "#5f4e2a", acc: ["muetze", "bart"], bg: "#2d3a22" },
    { id: "ida", n: "Ida", rde: "Sängerin", ren: "Singer", skin: "#8d5a3c", hair: "#1a1414", hs: "lang", cloth: "#a3203a", acc: ["blume"], bg: "#4a1d30" },
    { id: "konrad", n: "Konrad", rde: "Kapitän", ren: "Captain", skin: "#e0a884", hair: "#e8e8e8", hs: "kurz", cloth: "#1f2f55", acc: ["kapitaen", "bart"], bg: "#1d2d44" },
    { id: "lotte", n: "Lotte", rde: "Malerin", ren: "Painter", skin: "#f2c4a8", hair: "#2a1c14", hs: "lang", cloth: "#d68a2a", acc: ["barett"], bg: "#4a3618" },
    { id: "max", n: "Max", rde: "Neffe", ren: "Nephew", skin: "#f0c2a0", hair: "#e8c050", hs: "stachel", cloth: "#3a6a8a", acc: [], bg: "#21384a" },
  ];

  /* ---------- Möbel ---------- */
  // block: man kann dort nicht stehen. de/en: „neben …“
  const FURN = {
    tisch: { block: true, de: "einem Tisch", en: "a table" },
    regal: { block: true, de: "einem Bücherregal", en: "a bookshelf" },
    klavier: { block: true, de: "dem Klavier", en: "the piano" },
    bett: { block: true, de: "einem Bett", en: "a bed" },
    wanne: { block: true, de: "der Badewanne", en: "the bathtub" },
    pflanze: { block: true, de: "einer Pflanze", en: "a plant" },
    herd: { block: true, de: "dem Herd", en: "the stove" },
    schreibtisch: { block: true, de: "einem Schreibtisch", en: "a desk" },
    statue: { block: true, de: "einer Statue", en: "a statue" },
    fass: { block: true, de: "einem Weinfass", en: "a wine barrel" },
    kamin: { block: true, de: "dem Kamin", en: "the fireplace" },
    stuhl: { sit: true },
    sessel: { sit: true },
    teppich: { rug: true },
  };

  /* ---------- Räume ---------- */
  const ROOMS = [
    { id: "kueche", de: "Küche", en: "Kitchen", inde: "in der Küche", inen: "in the kitchen", floor: "fliesen", c: "#7c8a5c", block: ["herd", "tisch"], sit: ["stuhl"], rug: false },
    { id: "bibliothek", de: "Bibliothek", en: "Library", inde: "in der Bibliothek", inen: "in the library", floor: "holz", c: "#8a5a3a", block: ["regal", "regal", "tisch"], sit: ["sessel"], rug: true },
    { id: "salon", de: "Salon", en: "Parlour", inde: "im Salon", inen: "in the parlour", floor: "parkett", c: "#9a4a4a", block: ["klavier", "kamin", "pflanze"], sit: ["sessel"], rug: true },
    { id: "speisesaal", de: "Speisesaal", en: "Dining Hall", inde: "im Speisesaal", inen: "in the dining hall", floor: "parkett", c: "#9a7a3a", block: ["tisch", "tisch", "kamin"], sit: ["stuhl"], rug: true },
    { id: "schlafzimmer", de: "Schlafzimmer", en: "Bedroom", inde: "im Schlafzimmer", inen: "in the bedroom", floor: "dielen", c: "#5a5a9a", block: ["bett", "regal"], sit: ["sessel"], rug: true },
    { id: "bad", de: "Bad", en: "Bathroom", inde: "im Bad", inen: "in the bathroom", floor: "kacheln", c: "#4a8a9a", block: ["wanne", "pflanze"], sit: [], rug: true },
    { id: "wintergarten", de: "Wintergarten", en: "Conservatory", inde: "im Wintergarten", inen: "in the conservatory", floor: "gras", c: "#4a8a4a", block: ["pflanze", "pflanze", "statue"], sit: ["stuhl"], rug: false },
    { id: "arbeitszimmer", de: "Arbeitszimmer", en: "Study", inde: "im Arbeitszimmer", inen: "in the study", floor: "holz", c: "#7a4a7a", block: ["schreibtisch", "regal", "kamin"], sit: ["stuhl", "sessel"], rug: true },
    { id: "halle", de: "Halle", en: "Hall", inde: "in der Halle", inen: "in the hall", floor: "marmor", c: "#8a8a8a", block: ["statue", "pflanze"], sit: ["sessel"], rug: true },
    { id: "weinkeller", de: "Weinkeller", en: "Wine Cellar", inde: "im Weinkeller", inen: "in the wine cellar", floor: "stein", c: "#5a4a3a", block: ["fass", "fass", "regal"], sit: ["stuhl"], rug: false },
  ];

  /* ---------- Schwierigkeit ---------- */
  function stufeFall(n) {
    if (n <= 3) return { N: 5, R: 4, extra: 2, stufe: 0 };
    if (n <= 12) return { N: 6, R: 5, extra: 1, stufe: 1 };
    if (n <= 30) return { N: 7, R: 6, extra: 0, stufe: 2 };
    return { N: 8, R: 7, extra: 0, stufe: 3 };
  }
  function stufeTag(datum) {   // Mo/Di leicht … Sa/So schwer
    const wt = new Date(datum + "T12:00:00").getDay();   // 0 = So
    if (wt === 1 || wt === 2) return { N: 6, R: 5, extra: 1, stufe: 1 };
    if (wt === 0 || wt === 6) return { N: 8, R: 7, extra: 0, stufe: 3 };
    return { N: 7, R: 6, extra: 0, stufe: 2 };
  }

  /* ---------- Grundriss ---------- */
  function grundriss(rng, N, R) {
    for (let versuch = 0; versuch < 400; versuch++) {
      const room = new Array(N * N).fill(-1), size = new Array(R).fill(0);
      const seeds = rng.shuffle([...Array(N * N).keys()]).slice(0, R);
      seeds.forEach((c, i) => { room[c] = i; size[i] = 1; });
      let frei = N * N - R;
      while (frei > 0) {
        // kleine Räume wachsen bevorzugt
        const opts = [];
        for (let c = 0; c < N * N; c++) {
          if (room[c] !== -1) continue;
          const r = (c / N) | 0, k = c % N;
          [[r - 1, k], [r + 1, k], [r, k - 1], [r, k + 1]].forEach(([a, b]) => {
            if (a < 0 || b < 0 || a >= N || b >= N) return;
            const o = room[a * N + b]; if (o >= 0) opts.push([c, o, 1 / (size[o] * size[o])]);
          });
        }
        let sum = opts.reduce((s, x) => s + x[2], 0), t = rng() * sum, w = opts[0];
        for (const o of opts) { t -= o[2]; if (t <= 0) { w = o; break; } }
        room[w[0]] = w[1]; size[w[1]]++; frei--;
      }
      const avg = N * N / R;
      if (size.every(s => s >= 3 && s <= avg * 1.9)) return room;
    }
    return null;
  }

  function moebel(rng, N, room, types) {
    const furn = new Array(N * N).fill(null);
    types.forEach((T, i) => {
      const cells = rng.shuffle(room.map((x, c) => x === i ? c : -1).filter(c => c >= 0));
      const s = cells.length;
      let nb = Math.max(1, Math.round(s * (0.22 + rng() * 0.1)));
      let ns = T.sit.length ? Math.max(1, Math.round(s * 0.16)) : 0;
      let nr = T.rug ? Math.max(1, Math.round(s * 0.14)) : 0;
      let j = 0;
      for (let k = 0; k < nb && j < s - 1; k++) furn[cells[j++]] = T.block[k % T.block.length === 0 ? 0 : rng.int(T.block.length)];
      for (let k = 0; k < ns && j < s; k++) furn[cells[j++]] = rng.pick(T.sit);
      for (let k = 0; k < nr && j < s; k++) furn[cells[j++]] = "teppich";
    });
    return furn;
  }

  function loesungsPerm(rng, N, walk) {
    const perm = new Array(N), usedC = new Array(N).fill(false);
    function rec(r) {
      if (r === N) return true;
      for (const c of rng.shuffle([...Array(N).keys()])) {
        if (usedC[c] || !walk[r * N + c]) continue;
        usedC[c] = true; perm[r] = c;
        if (rec(r + 1)) return true;
        usedC[c] = false;
      }
      return false;
    }
    return rec(0) ? perm.map((c, r) => r * N + c) : null;
  }

  /* ---------- Hinweise ---------- */
  // unär: (cell) → bool ; binär: (cellA, cellB) → bool
  function testUnary(cl, P, cell) {
    const N = P.N, r = (cell / N) | 0, c = cell % N;
    switch (cl.t) {
      case "room": return P.room[cell] === cl.v;
      case "notroom": return P.room[cell] !== cl.v;
      case "sit": return P.furn[cell] === cl.v;
      case "rug": return P.furn[cell] === "teppich";
      case "next": return nachbarn(N, cell).some(n => P.furn[n] === cl.v);
      case "row": return r === cl.v;
      case "col": return c === cl.v;
      case "rand": return r === 0 || c === 0 || r === N - 1 || c === N - 1;
      case "nichtrand": return !(r === 0 || c === 0 || r === N - 1 || c === N - 1);
    }
    return true;
  }
  function testBinary(cl, P, a, b) {
    const N = P.N, ra = (a / N) | 0, ca = a % N, rb = (b / N) | 0, cb = b % N;
    switch (cl.t) {
      case "same": return P.room[a] === P.room[b];
      case "diff": return P.room[a] !== P.room[b];
      case "left": return ca < cb;
      case "above": return ra < rb;
      case "diag": return Math.abs(ra - rb) === 1 && Math.abs(ca - cb) === 1;
    }
    return true;
  }
  const BIN = { same: 1, diff: 1, left: 1, above: 1, diag: 1 };
  const LEAF = { alone: 1 };
  function nachbarn(N, cell) {
    const r = (cell / N) | 0, c = cell % N, o = [];
    if (r > 0) o.push(cell - N); if (r < N - 1) o.push(cell + N); if (c > 0) o.push(cell - 1); if (c < N - 1) o.push(cell + 1);
    return o;
  }

  /* Löser: zählt Lösungen bis limit. Gibt {count, sol} zurück. */
  function loese(P, clues, limit) {
    const N = P.N, walk = P.walk;
    const cand = [], bin = [...Array(N)].map(() => []), leaf = [];
    for (let p = 0; p < N; p++) {
      const un = clues.filter(cl => cl.p === p && !BIN[cl.t] && !LEAF[cl.t]);
      const l = [];
      for (let cell = 0; cell < N * N; cell++) if (walk[cell] && un.every(cl => testUnary(cl, P, cell))) l.push(cell);
      cand.push(l);
    }
    clues.forEach(cl => { if (BIN[cl.t]) { bin[cl.p].push(cl); bin[cl.q].push(cl); } else if (LEAF[cl.t]) leaf.push(cl); });
    const order = [...Array(N).keys()].sort((a, b) => cand[a].length - cand[b].length);
    const pos = new Array(N).fill(-1), rowU = new Array(N).fill(false), colU = new Array(N).fill(false);
    let count = 0, sol = null;
    function leafOk() {
      // Opfer: genau eine andere Person im Raum
      const vr = P.room[pos[P.victim]];
      let n = 0; for (let p = 0; p < N; p++) if (P.room[pos[p]] === vr) n++;
      if (n !== 2) return false;
      for (const cl of leaf) {
        if (cl.t === "alone") { const rr = P.room[pos[cl.p]]; for (let p = 0; p < N; p++) if (p !== cl.p && P.room[pos[p]] === rr) return false; }
      }
      return true;
    }
    function rec(i) {
      if (count >= limit) return;
      if (i === N) { if (leafOk()) { count++; if (!sol) sol = pos.slice(); } return; }
      const p = order[i];
      for (const cell of cand[p]) {
        const r = (cell / N) | 0, c = cell % N;
        if (rowU[r] || colU[c]) continue;
        pos[p] = cell;
        let ok = true;
        for (const cl of bin[p]) {
          const a = pos[cl.p], b = pos[cl.q];
          if (a < 0 || b < 0) continue;
          if (!testBinary(cl, P, a, b)) { ok = false; break; }
        }
        if (ok) { rowU[r] = colU[c] = true; rec(i + 1); rowU[r] = colU[c] = false; }
        pos[p] = -1;
        if (count >= limit) return;
      }
    }
    rec(0);
    return { count, sol };
  }

  function alleFakten(rng, P) {
    const N = P.N, S = P.sol, out = [];
    const push = (cl, w) => { cl.w = w; out.push(cl); };
    for (let p = 0; p < N; p++) {
      const cell = S[p], r = (cell / N) | 0, c = cell % N, f = P.furn[cell];
      push({ t: "room", p, v: P.room[cell] }, 3);
      const andere = rng.shuffle(P.rooms.map((x, i) => i).filter(i => i !== P.room[cell]));
      push({ t: "notroom", p, v: andere[0] }, 1.2);
      if (andere[1] != null) push({ t: "notroom", p, v: andere[1] }, 0.6);
      if (f === "stuhl" || f === "sessel") push({ t: "sit", p, v: f }, 3.2);
      if (f === "teppich") push({ t: "rug", p }, 2.6);
      const kinds = [...new Set(nachbarn(N, cell).map(n => P.furn[n]).filter(k => k && FURN[k].block))];
      kinds.forEach(k => push({ t: "next", p, v: k }, 2.6));
      push({ t: "row", p, v: r }, 0.35);
      push({ t: "col", p, v: c }, 0.35);
      const rand = r === 0 || c === 0 || r === N - 1 || c === N - 1;
      push({ t: rand ? "rand" : "nichtrand", p }, 0.7);
      if (p !== P.victim && p !== P.murderer) {
        let allein = true; for (let q = 0; q < N; q++) if (q !== p && P.room[S[q]] === P.room[cell]) allein = false;
        if (allein) push({ t: "alone", p }, 1.2);
      }
    }
    for (let p = 0; p < N; p++) for (let q = 0; q < N; q++) {
      if (p === q) continue;
      const a = S[p], b = S[q];
      const ra = (a / N) | 0, ca = a % N, rb = (b / N) | 0, cb = b % N;
      if (p < q) {
        const sm = P.room[a] === P.room[b];
        const opfer = p === P.victim || q === P.victim;
        if (sm && !opfer) push({ t: "same", p, q }, 1.4);
        if (!sm && !(opfer && (p === P.murderer || q === P.murderer))) push({ t: "diff", p, q }, 0.5);
        if (Math.abs(ra - rb) === 1 && Math.abs(ca - cb) === 1) push({ t: "diag", p, q }, 1.6);
      }
      if (ca < cb && rng() < 0.5) push({ t: "left", p, q }, 0.55);
      if (ra < rb && rng() < 0.5) push({ t: "above", p, q }, 0.55);
    }
    return out;
  }

  function gewichtetMischen(rng, list) {
    return list.map(x => [x, Math.pow(rng(), 1 / x.w)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  }

  function erzeuge(seed, cfg) {
    const rng = rngFrom(seed);
    const { N, R } = cfg;
    for (let versuch = 0; versuch < 300; versuch++) {
      const room = grundriss(rng, N, R);
      if (!room) continue;
      const types = rng.shuffle(ROOMS.slice()).slice(0, R);
      const furn = moebel(rng, N, room, types);
      const walk = furn.map(f => !(f && FURN[f].block));
      let perm = null, victimCell = -1;
      for (let t = 0; t < 40 && victimCell < 0; t++) {
        perm = loesungsPerm(rng, N, walk);
        if (!perm) break;
        const cnt = {}; perm.forEach(c => cnt[room[c]] = (cnt[room[c]] || 0) + 1);
        const opts = perm.filter(c => cnt[room[c]] === 2);
        if (opts.length) victimCell = rng.pick(opts);
      }
      if (victimCell < 0) continue;
      const people = rng.shuffle(PEOPLE.slice()).slice(0, N);
      const cells = rng.shuffle(perm.slice());
      const victim = cells.indexOf(victimCell);
      const murderer = cells.findIndex((c, i) => i !== victim && room[c] === room[victimCell]);
      const P = { seed: String(seed), N, room, rooms: types, furn, walk, people, sol: cells, victim, murderer, stufe: cfg.stufe };

      // Hinweise: zufällig (gewichtet) hinzufügen, bis die Lösung eindeutig ist, dann überflüssige streichen
      const pool = gewichtetMischen(rng, alleFakten(rng, P));
      const clues = [];
      let eindeutig = false;
      for (const cl of pool) {
        clues.push(cl);
        if (clues.length < N) continue;
        if (loese(P, clues, 2).count === 1) { eindeutig = true; break; }
      }
      if (!eindeutig) continue;
      for (const cl of rng.shuffle(clues.slice())) {
        const i = clues.indexOf(cl); clues.splice(i, 1);
        if (loese(P, clues, 2).count !== 1) clues.splice(i, 0, cl);
      }
      // höchstens 1 Reihen-/Spalten-Hinweis, sonst ist es zu einfach
      if (clues.filter(c => c.t === "row" || c.t === "col").length > 1) continue;
      // Leichte Fälle: ein paar hilfreiche Hinweise zusätzlich
      if (cfg.extra) {
        const rest = pool.filter(c => !clues.includes(c) && (c.t === "room" || c.t === "sit" || c.t === "rug" || c.t === "next"));
        rng.shuffle(rest).slice(0, cfg.extra).forEach(c => clues.push(c));
      }
      // Reihenfolge: nach Person gruppiert wirkt aufgeräumter, Opfer zuerst
      const prio = p => p === victim ? -1 : p;
      clues.sort((a, b) => prio(a.p) - prio(b.p) || (BIN[a.t] ? 1 : 0) - (BIN[b.t] ? 1 : 0));
      P.clues = clues.map(({ w, ...x }) => x);
      return P;
    }
    return null;
  }

  /* ---------- Hinweis-Texte ---------- */
  const SP = "ABCDEFGHIJ";
  function text(cl, P, en) {
    const nm = i => `<b class="pn" data-p="${i}">${P.people[i].n}${i === P.victim ? " †" : ""}</b>`;
    const a = nm(cl.p), b = cl.q != null ? nm(cl.q) : "";
    const R = i => P.rooms[i];
    if (en) switch (cl.t) {
      case "room": return `${a} was ${R(cl.v).inen}.`;
      case "notroom": return `${a} was <u>not</u> ${R(cl.v).inen}.`;
      case "sit": return cl.v === "stuhl" ? `${a} sat on a chair.` : `${a} sat in an armchair.`;
      case "rug": return `${a} stood on a rug.`;
      case "next": return `${a} was right next to ${FURN[cl.v].en}.`;
      case "row": return `${a} was in row ${cl.v + 1}.`;
      case "col": return `${a} was in column ${SP[cl.v]}.`;
      case "rand": return `${a} was at the edge of the house.`;
      case "nichtrand": return `${a} was <u>not</u> at the edge of the house.`;
      case "alone": return `${a} was all alone in the room.`;
      case "same": return `${a} and ${b} were in the same room.`;
      case "diff": return `${a} and ${b} were in <u>different</u> rooms.`;
      case "left": return `${a} was further left than ${b}.`;
      case "above": return `${a} was further up than ${b}.`;
      case "diag": return `${a} stood diagonally next to ${b}.`;
    }
    switch (cl.t) {
      case "room": return `${a} war ${R(cl.v).inde}.`;
      case "notroom": return `${a} war <u>nicht</u> ${R(cl.v).inde}.`;
      case "sit": return cl.v === "stuhl" ? `${a} saß auf einem Stuhl.` : `${a} saß in einem Sessel.`;
      case "rug": return `${a} stand auf einem Teppich.`;
      case "next": return `${a} stand direkt neben ${FURN[cl.v].de}.`;
      case "row": return `${a} war in Reihe ${cl.v + 1}.`;
      case "col": return `${a} war in Spalte ${SP[cl.v]}.`;
      case "rand": return `${a} war am Rand des Hauses.`;
      case "nichtrand": return `${a} war <u>nicht</u> am Rand des Hauses.`;
      case "alone": return `${a} war ganz allein im Raum.`;
      case "same": return `${a} und ${b} waren im selben Raum.`;
      case "diff": return `${a} und ${b} waren in <u>verschiedenen</u> Räumen.`;
      case "left": return `${a} stand weiter links als ${b}.`;
      case "above": return `${a} stand weiter oben als ${b}.`;
      case "diag": return `${a} stand schräg neben ${b}.`;
    }
    return "";
  }

  /* Status eines Hinweises bei einer (teilweisen) Aufstellung: 1 stimmt, -1 falsch, 0 offen */
  function status(cl, P, pos) {
    if (BIN[cl.t]) {
      if (pos[cl.p] == null || pos[cl.q] == null) return 0;
      return testBinary(cl, P, pos[cl.p], pos[cl.q]) ? 1 : -1;
    }
    if (pos[cl.p] == null) return 0;
    if (cl.t === "alone") {
      const rr = P.room[pos[cl.p]];
      for (let q = 0; q < P.N; q++) if (q !== cl.p && pos[q] != null && P.room[pos[q]] === rr) return -1;
      return pos.filter(x => x != null).length === P.N ? 1 : 0;
    }
    return testUnary(cl, P, pos[cl.p]) ? 1 : -1;
  }

  const api = { rngFrom, PEOPLE, FURN, ROOMS, stufeFall, stufeTag, erzeuge, loese, text, status, nachbarn, SP };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Krimi = api;
})(typeof window !== "undefined" ? window : globalThis);
