/* =========================================================
   GLUTWERK · Level und Jahresrückblick
   Alles bleibt auf dem Gerät (localStorage), es wird nichts an einen Server geschickt.

   Speicher:
   - glutwerk-level = { xp, lv, retro, dz:{d,m}, log:[{lv,t}] }  (Erfahrung und Level)
   - glutwerk-stats = { v, seit, j:{ "<Jahr>": { gs, ga, pk, nk, du, td, xp, zeit:{spiel:Sek}, start:{spiel:n}, tage:["MM-TT"] } } }

   Wie es zählt (ohne dass die Spiele etwas tun müssen):
   - Ein Wächter um localStorage.setItem sieht, wenn sich glutwerk-glut (Glut), glutwerk-cards (Packs, neue Karten),
     glutwerk-duell-siege, glutwerk-erfolge und glutwerk-event-stats ändern, und rechnet Statistik und XP.
   - Spielzeit: Die oberste Seite (Glutwerk oder ein Spiel direkt) zählt alle 10 s, wenn der Tab sichtbar ist und in den
     letzten 2,5 Minuten etwas angeklickt/getippt wurde. Welches Spiel läuft, steht im Player-iframe oder im Pfad.
   - Level und Jahresrückblick sind getrennte Dinge: Das Level (⭐) ist immer da, der Rückblick (📊) nur vom 15. Dez bis 31. Jan.
   - Level (eine Zahl) wird zusätzlich an den Server gemeldet (glutwerk_level_sync), damit Freunde es sehen (Rangliste in freunde.js).
   - Wird von erfolge.js nachgeladen (also in jedem Spiel) und auf den Tab-Seiten direkt eingebunden (nach events.js, erfolge.js).
   Einen Knopf ⭐ gibt es nur auf Seiten mit Zahnrad (#geBtn).
   ========================================================= */
(function () {
  if (window.GlutwerkLevel) return;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const rawSet = Storage.prototype.setItem;
  const put = (k, v) => { try { rawSet.call(localStorage, k, v); } catch (e) {} };
  const jget = (k, d) => { try { const v = JSON.parse(get(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const LANGNOW = window.LANG || (get("thyrv-lang") === "en" || get("glutwerk-lang") === "en" ? "en" : "de");
  const L = window.L || ((de, en) => (LANGNOW === "en" && en != null ? en : de));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const TOP = window.top === window;

  /* ---------- Spiele ---------- */
  const SPIELE = [
    ["kiko-h-pft", "kiko", "Kiko Hüpft", "Kiko Hüpft"],
    ["/kammerwerk/", "kammerwerk", "Kammerwerk", "Kammerwerk"],
    ["/shardfall/", "shardfall", "Shardfall", "Shardfall"],
    ["/ameisenbau/", "ameisenbau", "Ameisenbau", "Ameisenbau"],
    ["/klarwasser/", "klarwasser", "Klarwasser", "Klarwasser"],
    ["/letzter-dreh/", "letzter-dreh", "Letzter Dreh", "Last Spin"],
    ["/mondschein/", "mondschein", "Mondschein-Theater", "Moonlight Theater"],
    ["/funkenflug/", "funkenflug", "Funkenflug", "Funkenflug"],
    ["/rummelgrab/", "rummelgrab", "Rummelgrab", "Rummelgrab"],
    ["/kriminacht/", "kriminacht", "Kriminacht", "Kriminacht"],
    ["/chronicles/", "chronicles", "Chronicles of the Forgotten", "Chronicles of the Forgotten"],
    ["/karten/", "karten", "Kartenspiel & Duelle", "Card game & duels"],
  ];
  const gidVon = u => {
    try { const p = new URL(u, location.href).pathname.toLowerCase(); const s = SPIELE.find(x => p.includes(x[0])); return s ? s[1] : null; } catch (e) { return null; }
  };
  const spielName = id => { const s = SPIELE.find(x => x[1] === id); return s ? L(s[2], s[3]) : id; };

  /* ---------- Level-Rechnung ---------- */
  const MAXLV = 99;
  const xpFor = lv => 50 * lv * (lv - 1);                       // Gesamt-XP, ab der man Level lv hat
  const lvOf = xp => Math.min(MAXLV, Math.max(1, Math.floor((1 + Math.sqrt(1 + Math.max(0, xp) / 12.5)) / 2)));
  const TITEL = [[1, "Funke", "Spark"], [5, "Glimmer", "Glimmer"], [10, "Flamme", "Flame"], [15, "Feuerhüter", "Fire Keeper"], [20, "Glutschmied", "Ember Smith"],
    [30, "Flammenmeister", "Flame Master"], [40, "Aschefürst", "Ash Lord"], [50, "Phönix", "Phoenix"], [70, "Glutlegende", "Ember Legend"], [90, "Urfeuer", "Primal Fire"]];
  const titelVon = lv => { let t = TITEL[0]; TITEL.forEach(x => { if (lv >= x[0]) t = x; }); return L(t[1], t[2]); };
  const belohnung = lv => ({ glut: 20 + 5 * lv, glutPack: lv % 5 === 0 ? 1 : 0, inferno: lv % 10 === 0 ? 1 : 0 });
  const XP = { leicht: 30, mittel: 70, schwer: 150, legendaer: 350, pack: 12, karte: 3, duell: 30, tuerchen: 10, tag: 25, erstesSpiel: 40, minute: 2, tagesMinuten: 120 };
  /* Doppel-XP: Samstag und Sonntag */
  const faktor = () => { const d = heute().getDay(); return d === 0 || d === 6 ? 2 : 1; };
  /* Tagesaufgaben: jeden Tag 3 aus diesem Pool, für alle gleich (nach Datum gemischt) */
  const QUESTS = [
    { id: "min", t: "zeit", n: [10, 15, 20], xp: 40, de: "Spiele {n} Minuten", en: "Play for {n} minutes" },
    { id: "spiele", t: "spiele", n: [2], xp: 50, de: "Spiele {n} verschiedene Spiele", en: "Play {n} different games" },
    { id: "packs", t: "pk", n: [1, 2], xp: 40, de: "Öffne {n} Kartenpack(s)", en: "Open {n} card pack(s)" },
    { id: "duell", t: "du", n: [1], xp: 60, de: "Gewinne ein Kartenduell", en: "Win a card duel" },
    { id: "erfolg", t: "er", n: [1], xp: 60, de: "Schalte einen Erfolg frei", en: "Unlock an achievement" },
    { id: "karten", t: "nk", n: [2, 3], xp: 40, de: "Entdecke {n} neue Karten", en: "Discover {n} new cards" },
    { id: "glut", t: "gs", n: [100, 200], xp: 40, de: "Sammle {n} Glut", en: "Earn {n} Glut" },
  ];
  const QBONUS = 60;
  const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function tagesaufgaben(d) {
    let seed = hash("glutwerk-" + d); const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const pool = QUESTS.slice(), out = [];
    while (out.length < 3 && pool.length) { const q = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; out.push({ id: q.id, n: q.n[Math.floor(rnd() * q.n.length)], p: 0, done: 0 }); }
    return out;
  }
  const questDef = id => QUESTS.find(q => q.id === id);
  const questText = q => { const d = questDef(q.id); return (L(d.de, d.en)).replace("{n}", q.n); };
  function dqHeute(l) {
    const d = datum();
    if (!l.dq || l.dq.d !== d) { l.dq = { d, q: tagesaufgaben(d), g: [], bonus: 0 }; lvlSave(l); }
    return l.dq;
  }
  /* Fortschritt melden: typ = zeit | spiele | pk | du | er | nk | gs */
  function quest(typ, n) {
    const l = ensure(), dq = dqHeute(l); let xp = 0, fertig = [];
    dq.q.forEach(q => {
      const def = questDef(q.id); if (!def || def.t !== typ || q.done) return;
      q.p = Math.min(q.n, q.p + n);
      if (q.p >= q.n) { q.done = 1; xp += def.xp; fertig.push(q); }
    });
    if (!fertig.length) { if (n) lvlSave(l); return; }
    let bonus = 0;
    if (!dq.bonus && dq.q.every(q => q.done)) { dq.bonus = 1; bonus = QBONUS; }
    lvlSave(l);
    kleineMeldung("📋 " + L("Tagesaufgabe geschafft", "Daily task done"), fertig.map(questText).join(" · "), `+${xp + bonus} XP${bonus ? " · " + L("alle drei!", "all three!") : ""}`);
    addXp(xp + bonus, null, true);
  }
  const tierXp = id => { const e = (window.ERFOLGE || []).find(x => x.id === id); return XP[e && e.stufe] || XP.mittel; };

  /* ---------- Speicher ---------- */
  const heute = () => new Date();
  const jahr = () => String(heute().getFullYear());
  const tagKey = d => { const x = d || heute(); return String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const datum = d => { const x = d || heute(); return x.getFullYear() + "-" + tagKey(x); };
  function stats() { const s = jget("glutwerk-stats", null); return s && s.j ? s : { v: 1, seit: datum(), j: {} }; }
  function yr(s, y) {
    const o = s.j[y || jahr()] = s.j[y || jahr()] || {};
    ["gs", "ga", "pk", "nk", "du", "td", "xp"].forEach(k => { o[k] = +o[k] || 0; });
    o.zeit = o.zeit || {}; o.start = o.start || {}; o.tage = o.tage || [];
    return o;
  }
  const statsSave = s => put("glutwerk-stats", JSON.stringify(s));
  const lvlGet = () => { const l = jget("glutwerk-level", null); return l && typeof l.xp === "number" ? l : null; };
  const lvlSave = l => put("glutwerk-level", JSON.stringify(l));

  /* Ersteinrichtung: Was es schon gibt, zählt als Start-XP (ohne Belohnungen und Meldungen) */
  function ensure() {
    let l = lvlGet(); if (l) return l;
    let xp = 0;
    Object.keys(jget("glutwerk-erfolge", {}) || {}).forEach(id => { xp += tierXp(id); });
    const c = jget("glutwerk-cards", {}) || {};
    xp += (c.packs | 0) * XP.pack;
    xp += Object.values(c.c || {}).filter(o => o && (o.n || 0) + (o.f || 0) > 0).length * XP.karte;
    xp += (+get("glutwerk-duell-siege") || 0) * XP.duell;
    xp += ((jget("glutwerk-event-stats", {}) || {}).tuerchen | 0) * XP.tuerchen;
    l = { xp, lv: lvOf(xp), retro: xp > 0 ? 1 : 0, dz: { d: "", m: 0 }, log: [] };
    lvlSave(l);
    const s = stats(); statsSave(s);
    return l;
  }

  /* ---------- XP geben, Level-Aufstieg ---------- */
  function addXp(n, s, roh) {
    if (!(n > 0)) return;
    if (!roh) n = Math.round(n * faktor());   // Wochenende: doppelt
    const l = ensure(), sj = s || stats();
    yr(sj).xp += n;
    l.xp += n;
    const neu = lvOf(l.xp);
    let hoch = [];
    while (l.lv < neu) { l.lv++; hoch.push(l.lv); l.log.push({ lv: l.lv, t: Date.now() }); }
    if (l.log.length > 12) l.log = l.log.slice(-12);
    lvlSave(l); statsSave(sj);
    if (hoch.length) levelUp(hoch);
    try { window.dispatchEvent(new Event("glutwerk-level")); } catch (e) {}
    badge();
  }
  function levelUp(liste) {
    let glut = 0, gp = 0, inf = 0;
    liste.forEach(v => { const b = belohnung(v); glut += b.glut; gp += b.glutPack; inf += b.inferno; });
    if (gp || inf) {
      const p = jget("glutwerk-geschenkpacks", {}) || {};
      p.glut = (p.glut | 0) + gp; p.inferno = (p.inferno | 0) + inf;
      put("glutwerk-geschenkpacks", JSON.stringify(p));
    }
    localStorage.setItem("glutwerk-glut", String((+get("glutwerk-glut") || 0) + glut));   // zählt als gesammelte Glut
    if (typeof window.renderGlut === "function") { try { window.renderGlut("bump"); } catch (e) {} }
    toast(liste[liste.length - 1], glut, gp, inf);
    setTimeout(syncLevel, 3000);
    try { if (window.__sfx) window.__sfx("rare"); } catch (e) {}
  }

  /* ---------- Wächter um localStorage.setItem ---------- */
  const HOOKS = {
    "glutwerk-glut": (alt, neu) => {
      const d = (+neu || 0) - (+alt || 0); if (!d) return;
      const s = stats(), y = yr(s); if (d > 0) y.gs += d; else y.ga += -d; statsSave(s);
      if (d > 0) quest("gs", d);
    },
    "glutwerk-cards": (alt, neu) => {
      ensure();
      const a = (() => { try { return JSON.parse(alt || "{}") || {}; } catch (e) { return {}; } })(), b = (() => { try { return JSON.parse(neu || "{}") || {}; } catch (e) { return {}; } })();
      const cnt = o => Object.values((o && o.c) || {}).filter(x => x && (x.n || 0) + (x.f || 0) > 0).length;
      const dp = Math.max(0, (b.packs | 0) - (a.packs | 0)), dk = Math.max(0, cnt(b) - cnt(a));
      if (!dp && !dk) return;
      const s = stats(), y = yr(s); y.pk += dp; y.nk += dk; addXp(dp * XP.pack + dk * XP.karte, s);
      if (dp) quest("pk", dp); if (dk) quest("nk", dk);
    },
    "glutwerk-duell-siege": (alt, neu) => {
      ensure(); const d = (+neu || 0) - (+alt || 0); if (d <= 0) return;
      const s = stats(); yr(s).du += d; addXp(d * XP.duell, s); quest("du", d);
    },
    "glutwerk-erfolge": (alt, neu) => {
      ensure();
      let a = {}, b = {}; try { a = JSON.parse(alt || "{}") || {}; b = JSON.parse(neu || "{}") || {}; } catch (e) { return; }
      let xp = 0, nEr = 0; Object.keys(b).forEach(id => { if (!a[id]) { xp += tierXp(id); nEr++; } });
      if (xp) addXp(xp);
      if (nEr) quest("er", nEr);
    },
    "glutwerk-event-stats": (alt, neu) => {
      ensure();
      let a = {}, b = {}; try { a = JSON.parse(alt || "{}") || {}; b = JSON.parse(neu || "{}") || {}; } catch (e) { return; }
      const d = (b.tuerchen | 0) - (a.tuerchen | 0); if (d <= 0) return;
      const s = stats(); yr(s).td += d; addXp(d * XP.tuerchen, s);
    },
  };
  ensure();
  if (!Storage.prototype.__gwLv) {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      const h = !window.__gwSilent && this === window.localStorage && HOOKS[k];
      let alt = null; if (h) { try { alt = this.getItem(k); } catch (e) {} }
      orig.apply(this, arguments);
      if (h) { try { h(alt, String(v)); } catch (e) {} }
    };
    Storage.prototype.__gwLv = 1;
  }

  /* ---------- Spielzeit, Tage, Starts (nur auf der obersten Seite) ---------- */
  let lastAct = Date.now();
  if (TOP) {
    ["pointerdown", "keydown", "touchstart", "wheel", "mousemove"].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
    addEventListener("blur", () => { if (document.activeElement && document.activeElement.tagName === "IFRAME") lastAct = Date.now(); });
  }
  const aktuellesSpiel = () => {
    const f = [...document.querySelectorAll("iframe")].find(x => x.offsetParent !== null && x.offsetWidth > 240 && x.offsetHeight > 160);
    if (f) {
      try {   // gleicher Ursprung: Eingaben im Spiel zählen als Aktivität
        const d = f.contentDocument;
        if (d && !d.__gwAct) { d.__gwAct = 1; ["pointerdown", "keydown", "touchstart", "wheel", "mousemove"].forEach(ev => d.addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true })); }
      } catch (e) {}
      return gidVon(f.getAttribute("src") || f.src || "");
    }
    return gidVon(location.href);
  };
  let cur = null, curSeit = 0, gestartet = false, acc = 0, tageGeprueft = "";
  function tick() {
    if (!TOP || document.hidden) return;
    const gid = aktuellesSpiel();
    if (gid !== cur) { cur = gid; curSeit = Date.now(); gestartet = false; }
    /* Besuchstag */
    const dk = datum();
    if (tageGeprueft !== dk) {
      tageGeprueft = dk;
      const s = stats(), y = yr(s), t = tagKey();
      if (!y.tage.includes(t)) {
        y.tage.push(t);
        const st = jget("glutwerk-glut-state", {}) || {};
        addXp(XP.tag + 2 * Math.min(14, st.streak | 0), s);
      }
    }
    if (!gid) return;
    const aktiv = Date.now() - lastAct < 150000 || document.activeElement && document.activeElement.tagName === "IFRAME" && Date.now() - lastAct < 600000;
    if (!aktiv) return;
    const s = stats(), y = yr(s);
    { const l0 = ensure(), dq0 = dqHeute(l0); if (!dq0.g.includes(gid)) { dq0.g.push(gid); lvlSave(l0); quest("spiele", 1); } }
    y.zeit[gid] = (y.zeit[gid] || 0) + 10;
    if (!gestartet && Date.now() - curSeit >= 5000) {
      gestartet = true;
      const frueher = Object.values(s.j).reduce((a, j) => a + Object.values(j.start || {}).reduce((x, z) => x + z, 0), 0);
      const erstes = !Object.values(s.j).some(j => (j.start || {})[gid]);
      y.start[gid] = (y.start[gid] || 0) + 1;
      if (erstes && frueher >= 0 && gid !== "karten") addXp(XP.erstesSpiel, s);
    }
    acc += 10;
    if (acc >= 60) {
      acc = 0; statsSave(s); quest("zeit", 1);
      const l = ensure(), d = datum(), s2 = stats();
      if (l.dz.d !== d) l.dz = { d, m: 0 };
      if (l.dz.m < XP.tagesMinuten) { l.dz.m++; lvlSave(l); addXp(XP.minute, s2); return; }
      return;
    }
    statsSave(s);
  }
  setInterval(tick, 10000);
  setTimeout(tick, 1500);

  /* ---------- Meldung ---------- */
  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement("style");
    s.textContent = `.lv-toast{position:fixed;left:50%;top:18px;transform:translate(-50%,-150%);z-index:2147483000;display:flex;align-items:center;gap:12px;min-width:min(320px,92vw);max-width:92vw;padding:12px 18px;border-radius:14px;background:linear-gradient(135deg,rgba(40,24,10,.97),rgba(16,18,26,.97));border:1px solid rgba(255,179,71,.6);box-shadow:0 10px 40px rgba(0,0,0,.6),0 0 30px rgba(255,106,43,.3);color:#e8ebf2;font:14px/1.3 Inter,system-ui,sans-serif;transition:transform .5s cubic-bezier(.2,1.3,.4,1);pointer-events:none}
.lv-toast.on{transform:translate(-50%,0)}
.lv-toast .n{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:20px;color:#1a0f08;background:linear-gradient(135deg,#ff6a2b,#ffb347);box-shadow:0 0 18px rgba(255,179,71,.6);flex:none}
.lv-toast small{display:block;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#ffb347;font-weight:700}
.lv-toast b{display:block;font-size:16px}.lv-toast span{color:#c3c9d6;font-size:12.5px}
.lv-btn{position:relative;display:inline-grid;place-items:center;width:40px;height:40px;border-radius:12px;border:1px solid #2a3040;background:rgba(255,255,255,.04);color:#ffb347;cursor:pointer;font-size:19px;line-height:1;vertical-align:middle;padding:0}
.lv-btn:hover{border-color:#ff6a2b;background:rgba(255,106,43,.12)}
.lv-btn i{position:absolute;right:-5px;bottom:-5px;min-width:19px;height:19px;padding:0 4px;border-radius:10px;background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#1a0f08;font:800 11px/19px Inter,system-ui,sans-serif;text-align:center;font-style:normal}
.lv-w{position:fixed;inset:0;z-index:2147482000;background:rgba(5,7,12,.78);display:grid;place-items:center;padding:12px;font-family:Inter,system-ui,sans-serif;color:#e8ebf2}
.lv-c{width:min(640px,100%);max-height:min(88vh,860px);overflow:auto;background:#12151d;border:1px solid #2a3040;border-radius:18px;box-shadow:0 20px 70px rgba(0,0,0,.7);padding:18px 18px 16px}
.lv-h{display:flex;align-items:center;gap:10px;margin-bottom:12px}.lv-h h2{flex:1;margin:0;font-size:20px}
.lv-x{border:0;background:rgba(255,255,255,.07);color:#e8ebf2;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:18px}
.lv-tabs{display:flex;gap:6px;margin-bottom:14px}.lv-tabs button{flex:1;padding:9px;border-radius:10px;border:1px solid #2a3040;background:transparent;color:#aeb6c6;font:700 14px Inter,system-ui,sans-serif;cursor:pointer}
.lv-tabs button.on{background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#1a0f08;border-color:transparent}
.lv-big{display:flex;align-items:center;gap:16px;padding:14px;border-radius:14px;background:linear-gradient(135deg,rgba(255,106,43,.16),rgba(255,179,71,.06));border:1px solid rgba(255,179,71,.35);margin-bottom:12px}
.lv-ring{width:84px;height:84px;border-radius:50%;display:grid;place-items:center;flex:none;font-weight:900;font-size:30px;color:#fff;background:conic-gradient(#ffb347 calc(var(--p)*1%),#2a3040 0);position:relative}
.lv-ring::before{content:"";position:absolute;inset:7px;border-radius:50%;background:#12151d}.lv-ring span{position:relative}
.lv-big b{font-size:19px}.lv-big small{display:block;color:#aeb6c6;margin-top:3px;font-size:13px}
.lv-bar{height:10px;border-radius:6px;background:#242a38;overflow:hidden;margin-top:8px}.lv-bar i{display:block;height:100%;background:linear-gradient(90deg,#ff6a2b,#ffb347);border-radius:6px}
.lv-sec{margin:14px 0 6px;font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#8d96a8;font-weight:800}
.lv-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:6px}
.lv-row{display:flex;justify-content:space-between;gap:8px;padding:8px 11px;border-radius:10px;background:rgba(255,255,255,.04);font-size:13.5px}.lv-row b{color:#ffb347;white-space:nowrap}
.lv-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(138px,1fr));gap:8px}
.lv-t{padding:12px;border-radius:12px;background:rgba(255,255,255,.045);border:1px solid #232a38}.lv-t b{display:block;font-size:22px;color:#ffb347;line-height:1.15}.lv-t span{font-size:12.5px;color:#aeb6c6}
.lv-hero{padding:16px;border-radius:14px;background:linear-gradient(135deg,rgba(255,106,43,.22),rgba(255,179,71,.07));border:1px solid rgba(255,179,71,.4);margin-bottom:12px}.lv-hero small{color:#ffb347;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;font-size:11px}.lv-hero b{display:block;font-size:26px;margin:2px 0}.lv-hero span{color:#c3c9d6;font-size:14px}
.lv-g{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,2fr) auto;gap:8px;align-items:center;font-size:13.5px;margin-bottom:5px}.lv-g .t{height:9px;border-radius:5px;background:#242a38;overflow:hidden}.lv-g .t i{display:block;height:100%;background:linear-gradient(90deg,#ff6a2b,#ffb347)}.lv-g em{font-style:normal;color:#aeb6c6;white-space:nowrap}.lv-g span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lv-note{font-size:12.5px;color:#8d96a8;margin-top:10px;line-height:1.5}
.lv-act{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center}.lv-act select,.lv-act button{padding:9px 14px;border-radius:10px;border:1px solid #2a3040;background:#1a1f2b;color:#e8ebf2;font:700 13.5px Inter,system-ui,sans-serif;cursor:pointer}
.lv-toast.lv-qm{top:92px}
.lv-chip{margin-left:6px;padding:1px 7px;border-radius:8px;background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#1a0f08;font:800 11px/16px Inter,system-ui,sans-serif;white-space:nowrap}
.lv-dx{padding:9px 12px;border-radius:10px;background:rgba(255,255,255,.04);font-size:13.5px;color:#aeb6c6;margin-bottom:4px}.lv-dx.on{background:linear-gradient(135deg,rgba(255,106,43,.28),rgba(255,179,71,.12));color:#ffe3bd;border:1px solid rgba(255,179,71,.5)}
.lv-q{padding:9px 11px;border-radius:10px;background:rgba(255,255,255,.04);margin-bottom:6px}.lv-q.ok{opacity:.65}.lv-qt{display:flex;justify-content:space-between;gap:8px;font-size:13.5px}.lv-qt b{color:#ffb347;white-space:nowrap}
.lv-q .lv-bar{height:7px;margin-top:6px}
.lv-banner{display:flex;align-items:center;gap:14px;margin-top:12px;padding:14px 16px;border-radius:14px;background:linear-gradient(135deg,rgba(255,106,43,.2),rgba(255,179,71,.08));border:1px solid rgba(255,179,71,.45)}
.lv-banner b{display:block;font-size:16px}.lv-banner small{display:block;color:#c3c9d6;font-size:13px;margin-top:2px}
.lv-banner button{padding:9px 16px;border-radius:10px;border:0;background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#1a0f08;font:800 14px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
@media (prefers-reduced-motion:reduce){.lv-toast{transition:none}}`;
    document.head.appendChild(s);
  }
  function toast(lv, glut, gp, inf) {
    if (!document.body) return;
    css();
    const el = document.createElement("div");
    el.className = "lv-toast";
    const extra = [`+${glut} Glut`, gp ? `+${gp} ${L("Glut-Pack", "Glut pack")}` : "", inf ? `+${inf} Inferno-Pack` : ""].filter(Boolean).join(" · ");
    el.innerHTML = `<div class="n">${lv}</div><div><small>${esc(L("Level aufgestiegen", "Level up"))}</small><b>${esc(titelVon(lv))}</b><span>${esc(extra)}</span></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on")));
    setTimeout(() => { el.classList.remove("on"); setTimeout(() => el.remove(), 600); }, 4800);
  }

  function kleineMeldung(titel, text, rechts) {
    if (!document.body) return;
    css();
    const el = document.createElement("div");
    el.className = "lv-toast lv-qm";
    el.innerHTML = `<div class="n" style="font-size:22px">📋</div><div><small>${esc(titel)}</small><b style="font-size:14px">${esc(text)}</b><span>${esc(rechts || "")}</span></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on")));
    setTimeout(() => { el.classList.remove("on"); setTimeout(() => el.remove(), 600); }, 3800);
  }

  /* ---------- Fenster ---------- */
  const fmtZeit = s => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} ${L("Std", "h")} ${m % 60} ${L("Min", "min")}` : `${m} ${L("Min", "min")}`; };
  const zahl = n => Math.round(n).toLocaleString(LANGNOW === "en" ? "en-US" : "de-DE");
  let wrap = null, rwrap = null, jahrSicht = null;
  const lokDatum = t => new Date(t).toLocaleDateString(LANGNOW === "en" ? "en-GB" : "de-DE");

  /* ===== Fenster 1: Level (eigenständig, immer da) ===== */
  function levelHtml() {
    const l = ensure(), dq = dqHeute(l), von = xpFor(l.lv), bis = l.lv >= MAXLV ? von : xpFor(l.lv + 1), p = l.lv >= MAXLV ? 100 : Math.round(((l.xp - von) / (bis - von)) * 100);
    const nb = belohnung(l.lv + 1), f = faktor();
    const wege = [
      [L("Erfolg: leicht / mittel", "Achievement: easy / medium"), `${XP.leicht} / ${XP.mittel}`], [L("Erfolg: schwer / legendär", "Achievement: hard / legendary"), `${XP.schwer} / ${XP.legendaer}`],
      [L("Kartenpack geöffnet", "Card pack opened"), XP.pack], [L("Neue Karte entdeckt", "New card discovered"), XP.karte], [L("Kartenduell gewonnen", "Card duel won"), XP.duell],
      [L("Adventstürchen", "Advent door"), XP.tuerchen], [L("Neuer Tag auf Glutwerk (+ Serie)", "New day on Glutwerk (+ streak)"), `${XP.tag}+`],
      [L("Ein Spiel zum ersten Mal spielen", "Play a game for the first time"), XP.erstesSpiel], [L("Pro Minute Spielzeit (bis 2 Std am Tag)", "Per minute played (up to 2 h a day)"), XP.minute],
    ];
    const log = (l.log || []).slice(-5).reverse().map(x => `<div class="lv-row"><span>${esc(L("Level", "Level"))} ${x.lv} · ${esc(titelVon(x.lv))}</span><b>${lokDatum(x.t)}</b></div>`).join("");
    const aufg = dq.q.map(q => { const d = questDef(q.id), pr = Math.round(q.p / q.n * 100); return `<div class="lv-q${q.done ? " ok" : ""}"><div class="lv-qt"><span>${q.done ? "✅" : "⬜"} ${esc(questText(q))}</span><b>+${d.xp} XP</b></div><div class="lv-bar"><i style="width:${pr}%"></i></div></div>`; }).join("");
    const alle = dq.q.every(q => q.done);
    return `<div class="lv-big"><div class="lv-ring" style="--p:${p}"><span>${l.lv}</span></div><div style="flex:1;min-width:0"><b>${esc(titelVon(l.lv))}</b><small>${zahl(l.xp)} XP${l.lv >= MAXLV ? ` · ${esc(L("Höchstes Level!", "Max level!"))}` : ` · ${esc(L("noch", "another"))} ${zahl(bis - l.xp)} XP ${esc(L(`bis Level ${l.lv + 1}`, `to level ${l.lv + 1}`))}`}</small><div class="lv-bar"><i style="width:${p}%"></i></div></div></div>
      <div class="lv-dx${f > 1 ? " on" : ""}">${f > 1 ? `🔥 <b>${esc(L("Doppel-XP-Wochenende!", "Double XP weekend!"))}</b> ${esc(L("Heute bekommst du doppelt so viel XP.", "You get twice the XP today."))}` : `⚡ ${esc(L("Samstag und Sonntag gibt es doppelte XP.", "Double XP on Saturdays and Sundays."))}`}</div>
      <div class="lv-sec">${esc(L("Tagesaufgaben", "Daily tasks"))} · ${dq.q.filter(q => q.done).length}/3</div>${aufg}
      <div class="lv-row" style="margin-top:6px"><span>${alle ? "🎉 " : ""}${esc(L("Bonus, wenn alle drei geschafft sind", "Bonus for completing all three"))}</span><b>${dq.bonus ? "✅ " : ""}+${QBONUS} XP</b></div>
      ${l.lv < MAXLV ? `<div class="lv-sec">${esc(L("Nächste Belohnung", "Next reward"))}</div><div class="lv-row"><span>${esc(L(`Level ${l.lv + 1}`, `Level ${l.lv + 1}`))}</span><b>+${nb.glut} Glut${nb.glutPack ? " · 1 " + esc(L("Glut-Pack", "Glut pack")) : ""}${nb.inferno ? " · 1 Inferno-Pack" : ""}</b></div>` : ""}
      <div class="lv-sec">${esc(L("So bekommst du XP", "How to earn XP"))}</div><div class="lv-list">${wege.map(w => `<div class="lv-row"><span>${w[0]}</span><b>${w[1]} XP</b></div>`).join("")}</div>
      ${log ? `<div class="lv-sec">${esc(L("Zuletzt aufgestiegen", "Recent level-ups"))}</div><div class="lv-list">${log}</div>` : ""}
      <div class="lv-note">${esc(L("Das Level ist unabhängig vom Kartensammeln: Du kannst es auch nur durch Spielen steigern. Alle fünf Level gibt es ein Glut-Pack, alle zehn zusätzlich ein Inferno-Pack (Karten-Shop, Zeile „Geschenk-Packs“). Dein Level sehen deine Freunde.", "The level is independent of collecting cards: you can raise it just by playing. Every five levels you get a Glut pack, every ten an extra Inferno pack (card shop, “Gift packs” row). Your friends can see your level."))}${l.retro ? " " + esc(L("Deine bisherigen Erfolge, Packs, Karten und Duelle wurden als Start-XP angerechnet.", "Your earlier achievements, packs, cards and duels were counted as starting XP.")) : ""}</div>`;
  }
  function modal(cls, titel, body) {
    css();
    const w = document.createElement("div");
    w.className = "lv-w"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true");
    w.innerHTML = `<div class="lv-c"><div class="lv-h"><h2>${titel}</h2><button class="lv-x" type="button" aria-label="${esc(L("Schließen", "Close"))}">✕</button></div><div class="lv-body"></div></div>`;
    document.body.appendChild(w);
    const zu = () => { document.removeEventListener("keydown", onKey, true); w.remove(); if (cls === "l") wrap = null; else rwrap = null; };
    const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); zu(); } };
    document.addEventListener("keydown", onKey, true);
    w.querySelector(".lv-x").onclick = zu;
    w.addEventListener("mousedown", e => { if (e.target === w) zu(); });
    return w;
  }
  const renderLevel = () => { if (wrap) wrap.querySelector(".lv-body").innerHTML = levelHtml(); };
  function open() {
    if (wrap) return;
    ensure();
    wrap = modal("l", "⭐ " + esc(L("Level", "Level")));
    renderLevel();
  }

  /* ===== Fenster 2: Jahresrückblick (nur 15. Dez bis 31. Jan) ===== */
  function rbJahr() {   // welches Jahr gerade zurückgeblickt werden kann, sonst null
    const d = heute(), m = d.getMonth() + 1;
    if (m === 12 && d.getDate() >= 15) return String(d.getFullYear());
    if (m === 1) return String(d.getFullYear() - 1);
    return null;
  }
  function rueckblick(y) {
    const s = stats(), j = s.j[y] || {};
    const zeit = j.zeit || {}, start = j.start || {};
    const gesamt = Object.values(zeit).reduce((a, b) => a + b, 0);
    const top = Object.entries(zeit).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const er = Object.entries(jget("glutwerk-erfolge", {}) || {}).filter(([, t]) => new Date(t).getFullYear() === +y);
    const schwer = er.filter(([id]) => { const e = (window.ERFOLGE || []).find(x => x.id === id); return e && (e.stufe === "schwer" || e.stufe === "legendaer"); }).length;
    const st = jget("glutwerk-glut-state", {}) || {};
    return { j, zeit, start, gesamt, top, gelegt: er.length, schwer, spiele: Object.keys(start).length, serie: st.streak | 0, tage: (j.tage || []).length, seit: s.seit };
  }
  function rueckblickHtml() {
    const s = stats(), erlaubt = rbJahr(), jahre = [...new Set([...Object.keys(s.j), erlaubt].filter(Boolean))].sort().reverse();
    if (!jahre.includes(jahrSicht)) jahrSicht = erlaubt || jahre[0];
    const r = rueckblick(jahrSicht), j = r.j, max = r.top.length ? r.top[0][1] : 1;
    const leer = !r.gesamt && !(j.gs || j.pk || j.du || r.gelegt || j.td);
    const sel = `<select id="lvYear" aria-label="${esc(L("Jahr", "Year"))}">${jahre.map(y => `<option${y === jahrSicht ? " selected" : ""}>${y}</option>`).join("")}</select>`;
    const kopf = r.top.length ? `<div class="lv-hero"><small>${esc(L("Dein Spiel des Jahres", "Your game of the year"))} ${jahrSicht}</small><b>${esc(spielName(r.top[0][0]))}</b><span>${esc(fmtZeit(r.top[0][1]))} · ${r.start[r.top[0][0]] || 1}× ${esc(L("gestartet", "started"))}</span></div>` : "";
    const tile = (v, t) => `<div class="lv-t"><b>${v}</b><span>${esc(t)}</span></div>`;
    return `<div class="lv-act" style="margin:0 0 12px"><b style="font-size:17px;flex:1">${esc(L(`Dein ${jahrSicht} auf Glutwerk`, `Your ${jahrSicht} on Glutwerk`))}</b>${sel}</div>
      ${leer ? `<div class="lv-note" style="font-size:14px;margin:18px 0">${esc(L("Für dieses Jahr gibt es keine Zahlen.", "There are no numbers for this year."))}</div>` : kopf + `
      <div class="lv-tiles">${tile(r.gesamt ? fmtZeit(r.gesamt) : "–", L("Spielzeit", "Time played"))}${tile(zahl(j.gs || 0), L("Glut gesammelt", "Glut earned"))}${tile(zahl(j.ga || 0), L("Glut ausgegeben", "Glut spent"))}${tile(zahl(j.pk || 0), L("Packs geöffnet", "Packs opened"))}${tile(zahl(j.nk || 0), L("Neue Karten", "New cards"))}${tile(zahl(r.gelegt) + (r.schwer ? ` <small style="font-size:13px;color:#aeb6c6">(${r.schwer}★)</small>` : ""), L("Erfolge freigeschaltet", "Achievements unlocked"))}${tile(zahl(j.du || 0), L("Duelle gewonnen", "Duels won"))}${tile(zahl(r.tage), L("Tage auf Glutwerk", "Days on Glutwerk"))}${tile(zahl(r.spiele), L("Spiele gespielt", "Games played"))}${tile(zahl(j.td || 0), L("Türchen geöffnet", "Doors opened"))}${tile(zahl(j.xp || 0), L("XP gesammelt", "XP earned"))}${tile(r.serie, L("Tage Serie gerade", "Day streak right now"))}</div>
      ${r.top.length ? `<div class="lv-sec">${esc(L("Deine meistgespielten Spiele", "Your most played games"))}</div>${r.top.map(([id, sek]) => `<div class="lv-g"><span>${esc(spielName(id))}</span><div class="t"><i style="width:${Math.max(3, Math.round(sek / max * 100))}%"></i></div><em>${esc(fmtZeit(sek))}</em></div>`).join("")}` : ""}`}
      <div class="lv-note">${esc(L(`Gezählt wird seit ${s.seit}. Alles bleibt auf deinem Gerät. Die Spielzeit zählt nur, solange der Tab offen ist und du etwas tust. Den Rückblick gibt es nur rund um den Jahreswechsel (15. Dezember bis 31. Januar).`, `Counting since ${s.seit}. Everything stays on your device. Play time only counts while the tab is open and you are active. The recap is only available around New Year (15 December to 31 January).`))}</div>
      ${leer ? "" : `<div class="lv-act"><button id="lvImg" type="button">🖼️ ${esc(L("Als Bild speichern / teilen", "Save / share as image"))}</button><button id="lvCopy" type="button">📋 ${esc(L("Text kopieren", "Copy text"))}</button><span id="lvCopied" class="lv-note" style="margin:0"></span></div><canvas id="lvPrev" style="display:none;width:100%;max-width:300px;border-radius:12px;margin-top:12px"></canvas>`}`;
  }
  function zusammenfassung() {
    const r = rueckblick(jahrSicht), j = r.j, l = ensure();
    const zeilen = [`🔥 ${L(`Mein ${jahrSicht} auf Glutwerk`, `My ${jahrSicht} on Glutwerk`)}`, `⭐ Level ${l.lv} · ${titelVon(l.lv)}`];
    if (r.top[0]) zeilen.push(`🎮 ${L("Spiel des Jahres", "Game of the year")}: ${spielName(r.top[0][0])} (${fmtZeit(r.top[0][1])})`);
    zeilen.push(`⏱️ ${L("Spielzeit", "Time played")}: ${fmtZeit(r.gesamt)}`, `🔥 ${L("Glut gesammelt", "Glut earned")}: ${zahl(j.gs || 0)}`, `🃏 ${L("Packs geöffnet", "Packs opened")}: ${zahl(j.pk || 0)}`, `🏆 ${L("Erfolge", "Achievements")}: ${r.gelegt}`, `📅 ${L("Tage auf Glutwerk", "Days on Glutwerk")}: ${r.tage}`);
    return zeilen.join("\n");
  }
  /* Teil-Bild (1080×1350) zum Speichern oder Teilen */
  function bildZeichnen(cv) {
    const W = 1080, H = 1350, r = rueckblick(jahrSicht), j = r.j, l = ensure();
    cv.width = W; cv.height = H;
    const c = cv.getContext("2d"), F = "Inter, system-ui, -apple-system, Segoe UI, sans-serif";
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#1b0f0a"); g.addColorStop(.5, "#12151d"); g.addColorStop(1, "#2a1308"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const rg = c.createRadialGradient(W * .8, 120, 20, W * .8, 120, 520); rg.addColorStop(0, "rgba(255,140,60,.35)"); rg.addColorStop(1, "rgba(255,140,60,0)"); c.fillStyle = rg; c.fillRect(0, 0, W, H);
    const txt = (t, x, y, sz, col, w, al) => { c.font = `${w || 700} ${sz}px ${F}`; c.fillStyle = col; c.textAlign = al || "left"; c.fillText(t, x, y); };
    const rr = (x, y, w, h, rad, fill, stroke) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, rad) : c.rect(x, y, w, h); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); } };
    txt("GLUTWERK", 70, 110, 38, "#ffb347", 900); txt(L("JAHRESRÜCKBLICK", "YEAR RECAP"), W - 70, 110, 28, "#aeb6c6", 800, "right");
    txt(String(jahrSicht), 70, 270, 150, "#ffffff", 900);
    const name = (window.GlutwerkProfil && GlutwerkProfil.getName && GlutwerkProfil.getName()) || "";
    if (name) txt(name, 74, 330, 40, "#ffb347", 800);
    rr(W - 70 - 230, 200, 230, 150, 28, "rgba(255,179,71,.14)", "rgba(255,179,71,.6)");
    txt("LEVEL", W - 70 - 115, 245, 24, "#ffb347", 800, "center"); txt(String(l.lv), W - 70 - 115, 322, 78, "#ffffff", 900, "center");
    if (r.top[0]) {
      rr(70, 400, W - 140, 200, 30, "rgba(255,106,43,.16)", "rgba(255,179,71,.5)");
      txt(L("SPIEL DES JAHRES", "GAME OF THE YEAR"), 110, 460, 26, "#ffb347", 800);
      let nm = spielName(r.top[0][0]); c.font = `900 66px ${F}`; while (c.measureText(nm).width > W - 220 && nm.length > 6) nm = nm.slice(0, -2); if (nm !== spielName(r.top[0][0])) nm += "…";
      txt(nm, 110, 540, 66, "#fff", 900); txt(`${fmtZeit(r.top[0][1])} · ${r.start[r.top[0][0]] || 1}× ${L("gestartet", "started")}`, 110, 585, 30, "#c3c9d6", 600);
    }
    const kach = [[r.gesamt ? fmtZeit(r.gesamt) : "–", L("Spielzeit", "Time played")], [zahl(j.gs || 0), L("Glut gesammelt", "Glut earned")], [zahl(j.pk || 0), L("Packs geöffnet", "Packs opened")], [zahl(r.gelegt), L("Erfolge", "Achievements")], [zahl(j.du || 0), L("Duelle gewonnen", "Duels won")], [zahl(r.tage), L("Tage dabei", "Days played")]];
    kach.forEach((k, i) => { const x = 70 + (i % 3) * 313, y = 640 + Math.floor(i / 3) * 175; rr(x, y, 290, 150, 24, "rgba(255,255,255,.05)", "rgba(255,255,255,.1)"); txt(k[0], x + 24, y + 78, k[0].length > 8 ? 40 : 52, "#ffb347", 900); txt(k[1], x + 24, y + 120, 25, "#aeb6c6", 600); });
    const tp = r.top.slice(0, 3), mx = tp.length ? tp[0][1] : 1;
    txt(L("MEISTGESPIELT", "MOST PLAYED"), 70, 1040, 26, "#8d96a8", 800);
    tp.forEach(([id, sek], i) => { const y = 1075 + i * 62; txt(spielName(id).slice(0, 26), 70, y + 30, 28, "#e8ebf2", 700); rr(400, y + 8, 440, 26, 13, "#242a38"); rr(400, y + 8, Math.max(26, 440 * sek / mx), 26, 13, "#ff8a3b"); txt(fmtZeit(sek), W - 70, y + 30, 26, "#c3c9d6", 700, "right"); });
    txt("foxy0561.github.io/glutwerk", W / 2, H - 50, 26, "#6e788c", 700, "center");
  }
  function renderRb() {
    if (!rwrap) return;
    const c = rwrap.querySelector(".lv-body"); c.innerHTML = rueckblickHtml();
    const sel = c.querySelector("#lvYear"); if (sel) sel.onchange = () => { jahrSicht = sel.value; renderRb(); };
    const cp = c.querySelector("#lvCopy");
    if (cp) cp.onclick = async () => { const m = c.querySelector("#lvCopied"); try { await navigator.clipboard.writeText(zusammenfassung()); m.textContent = L("Kopiert!", "Copied!"); } catch (e) { m.textContent = L("Kopieren geht hier nicht.", "Copying isn't possible here."); } };
    const im = c.querySelector("#lvImg");
    if (im) im.onclick = async () => {
      const cv = c.querySelector("#lvPrev"), m = c.querySelector("#lvCopied");
      bildZeichnen(cv); cv.style.display = "block";
      cv.toBlob(async b => {
        if (!b) { m.textContent = L("Das Bild konnte nicht erstellt werden.", "The image could not be created."); return; }
        const f = new File([b], `glutwerk-${jahrSicht}.png`, { type: "image/png" });
        try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: L(`Mein ${jahrSicht} auf Glutwerk`, `My ${jahrSicht} on Glutwerk`) }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
        const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        m.textContent = L("Bild gespeichert.", "Image saved.");
      }, "image/png");
    };
  }
  function openRueckblick() {
    if (rwrap || !rbJahr()) return;
    ensure(); jahrSicht = rbJahr();
    rwrap = modal("r", "📊 " + esc(L("Jahresrückblick", "Year recap")));
    renderRb();
  }
  window.addEventListener("storage", e => { if (e.key === "glutwerk-level" || e.key === "glutwerk-stats") { badge(); renderLevel(); } });
  window.addEventListener("glutwerk-level", () => renderLevel());

  /* ---------- Level an den Server melden (nur die Zahl; Freunde sehen sie in der Rangliste) ---------- */
  const DB_URL = "https://fqidanxjcwdpjdtngimu.supabase.co", DB_KEY = "sb_publishable_BSiWVUEtRP2hE6RL77pI8Q_J57eHlaj";
  function syncLevel() {
    if (!TOP) return;
    const dev = get("glutwerk-device"); if (!/^[0-9a-f-]{36}$/i.test(dev || "")) return;
    try {
      fetch(`${DB_URL}/rest/v1/rpc/glutwerk_level_sync`, { method: "POST", headers: { "Content-Type": "application/json", apikey: DB_KEY, Authorization: "Bearer " + DB_KEY }, body: JSON.stringify({ p_device: dev, p_lv: ensure().lv }), keepalive: true }).catch(() => {});
    } catch (e) {}
  }
  { let done = false; const einmal = () => { if (done) return; done = true; setTimeout(syncLevel, 6000); }; if (TOP) { try { if (!sessionStorage.getItem("glutwerk-lvsync")) { sessionStorage.setItem("glutwerk-lvsync", "1"); einmal(); } } catch (e) { einmal(); } } }

  /* ---------- Knöpfe, Namens-Chip, Banner ---------- */
  let zahlEl = null;
  function badge() {
    const lv = ensure().lv;
    if (zahlEl) zahlEl.textContent = lv;
    const ch = document.getElementById("lvChip"); if (ch) ch.textContent = "Lv " + lv;
  }
  function knopf() {
    const ge = document.getElementById("geBtn"); if (!ge || !ge.parentNode) return;   // nur auf Seiten mit Zahnrad
    css();
    const vor = document.getElementById("evBtn") || document.getElementById("frBtn") || ge;
    if (!document.getElementById("lvBtn")) {
      const b = document.createElement("button");
      b.id = "lvBtn"; b.type = "button"; b.className = "lv-btn";
      b.title = L("Level", "Level"); b.setAttribute("aria-label", b.title);
      b.innerHTML = `⭐<i>${ensure().lv}</i>`;
      zahlEl = b.querySelector("i");
      b.onclick = () => open();
      vor.parentNode.insertBefore(b, vor);
    }
    if (rbJahr() && !document.getElementById("rbBtn")) {
      const b = document.createElement("button");
      b.id = "rbBtn"; b.type = "button"; b.className = "lv-btn"; b.textContent = "📊";
      b.title = L("Jahresrückblick", "Year recap"); b.setAttribute("aria-label", b.title);
      b.onclick = () => openRueckblick();
      document.getElementById("lvBtn").parentNode.insertBefore(b, document.getElementById("lvBtn"));
    }
    /* Level neben dem Namen (Startseite) */
    const nb = document.getElementById("nameBtn");
    if (nb && !document.getElementById("lvChip")) { const ch = document.createElement("span"); ch.id = "lvChip"; ch.className = "lv-chip"; ch.textContent = "Lv " + ensure().lv; nb.appendChild(ch); }
    /* Banner zum Rückblick (Startseite) */
    const ev = document.getElementById("evBanner");
    if (ev && rbJahr() && !document.getElementById("rbBanner")) {
      const bn = document.createElement("div"); bn.id = "rbBanner"; bn.className = "lv-banner";
      bn.innerHTML = `<span style="font-size:30px">📊</span><div style="flex:1;min-width:0"><b>${esc(L(`Dein ${rbJahr()} auf Glutwerk`, `Your ${rbJahr()} on Glutwerk`))}</b><small>${esc(L("Spielzeit, Lieblingsspiel, Glut, Packs und mehr. Nur bis Ende Januar.", "Play time, favourite game, Glut, packs and more. Only until the end of January."))}</small></div><button type="button">${esc(L("Ansehen", "View"))}</button>`;
      bn.querySelector("button").onclick = () => openRueckblick();
      ev.parentNode.insertBefore(bn, ev.nextSibling);
    }
  }
  const start = () => { knopf(); setTimeout(knopf, 600); setTimeout(knopf, 2000); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  window.GlutwerkLevel = { open, openRueckblick, faktor, quest, xpFor, lvOf, state: () => ensure(), addXp: n => addXp(n), SPIELE };
})();
