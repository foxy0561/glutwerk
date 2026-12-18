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
    ["/drako/", "drako", "Drako", "Drako"],
    ["/riftward/", "riftward", "Riftward Defense", "Riftward Defense"],
    ["/shardfall/", "shardfall", "Shardfall", "Shardfall"],
    ["/ameisenbau/", "ameisenbau", "Ameisenbau", "Ameisenbau"],
    ["/klarwasser/", "klarwasser", "Klarwasser", "Klarwasser"],
    ["/letzter-dreh/", "letzter-dreh", "Letzter Dreh", "Last Spin"],
    ["/mondschein/", "mondschein", "Mondschein-Theater", "Moonlight Theater"],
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
  function addXp(n, s) {
    if (!(n > 0)) return;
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
    try { if (window.__sfx) window.__sfx("rare"); } catch (e) {}
  }

  /* ---------- Wächter um localStorage.setItem ---------- */
  const HOOKS = {
    "glutwerk-glut": (alt, neu) => {
      const d = (+neu || 0) - (+alt || 0); if (!d) return;
      const s = stats(), y = yr(s); if (d > 0) y.gs += d; else y.ga += -d; statsSave(s);
    },
    "glutwerk-cards": (alt, neu) => {
      ensure();
      const a = (() => { try { return JSON.parse(alt || "{}") || {}; } catch (e) { return {}; } })(), b = (() => { try { return JSON.parse(neu || "{}") || {}; } catch (e) { return {}; } })();
      const cnt = o => Object.values((o && o.c) || {}).filter(x => x && (x.n || 0) + (x.f || 0) > 0).length;
      const dp = Math.max(0, (b.packs | 0) - (a.packs | 0)), dk = Math.max(0, cnt(b) - cnt(a));
      if (!dp && !dk) return;
      const s = stats(), y = yr(s); y.pk += dp; y.nk += dk; addXp(dp * XP.pack + dk * XP.karte, s);
    },
    "glutwerk-duell-siege": (alt, neu) => {
      ensure(); const d = (+neu || 0) - (+alt || 0); if (d <= 0) return;
      const s = stats(); yr(s).du += d; addXp(d * XP.duell, s);
    },
    "glutwerk-erfolge": (alt, neu) => {
      ensure();
      let a = {}, b = {}; try { a = JSON.parse(alt || "{}") || {}; b = JSON.parse(neu || "{}") || {}; } catch (e) { return; }
      let xp = 0; Object.keys(b).forEach(id => { if (!a[id]) xp += tierXp(id); });
      if (xp) addXp(xp);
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
      acc = 0;
      const l = ensure(), d = datum();
      if (l.dz.d !== d) l.dz = { d, m: 0 };
      if (l.dz.m < XP.tagesMinuten) { l.dz.m++; lvlSave(l); addXp(XP.minute, s); return; }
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

  /* ---------- Fenster ---------- */
  const fmtZeit = s => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} ${L("Std", "h")} ${m % 60} ${L("Min", "min")}` : `${m} ${L("Min", "min")}`; };
  const zahl = n => Math.round(n).toLocaleString(LANGNOW === "en" ? "en-US" : "de-DE");
  let wrap = null, tab = "level", jahrSicht = jahr();

  function levelHtml() {
    const l = ensure(), von = xpFor(l.lv), bis = l.lv >= MAXLV ? von : xpFor(l.lv + 1), p = l.lv >= MAXLV ? 100 : Math.round(((l.xp - von) / (bis - von)) * 100);
    const nb = belohnung(l.lv + 1);
    const wege = [
      [L("Erfolg: leicht / mittel", "Achievement: easy / medium"), `${XP.leicht} / ${XP.mittel}`], [L("Erfolg: schwer / legendär", "Achievement: hard / legendary"), `${XP.schwer} / ${XP.legendaer}`],
      [L("Kartenpack geöffnet", "Card pack opened"), XP.pack], [L("Neue Karte entdeckt", "New card discovered"), XP.karte], [L("Kartenduell gewonnen", "Card duel won"), XP.duell],
      [L("Adventstürchen", "Advent door"), XP.tuerchen], [L("Neuer Tag auf Glutwerk (+ Serie)", "New day on Glutwerk (+ streak)"), `${XP.tag}+`],
      [L("Ein Spiel zum ersten Mal spielen", "Play a game for the first time"), XP.erstesSpiel], [L("Pro Minute Spielzeit (bis 2 Std am Tag)", "Per minute played (up to 2 h a day)"), XP.minute],
    ];
    const log = (l.log || []).slice(-5).reverse().map(x => `<div class="lv-row"><span>${esc(L("Level", "Level"))} ${x.lv} · ${esc(titelVon(x.lv))}</span><b>${new Date(x.t).toLocaleDateString(LANGNOW === "en" ? "en-GB" : "de-DE")}</b></div>`).join("");
    return `<div class="lv-big"><div class="lv-ring" style="--p:${p}"><span>${l.lv}</span></div><div style="flex:1;min-width:0"><b>${esc(titelVon(l.lv))}</b><small>${zahl(l.xp)} XP${l.lv >= MAXLV ? ` · ${esc(L("Höchstes Level!", "Max level!"))}` : ` · ${esc(L("noch", "another"))} ${zahl(bis - l.xp)} XP ${esc(L(`bis Level ${l.lv + 1}`, `to level ${l.lv + 1}`))}`}</small><div class="lv-bar"><i style="width:${p}%"></i></div></div></div>
      ${l.lv < MAXLV ? `<div class="lv-row"><span>${esc(L(`Belohnung für Level ${l.lv + 1}`, `Reward for level ${l.lv + 1}`))}</span><b>+${nb.glut} Glut${nb.glutPack ? " · 1 " + esc(L("Glut-Pack", "Glut pack")) : ""}${nb.inferno ? " · 1 Inferno-Pack" : ""}</b></div>` : ""}
      <div class="lv-sec">${esc(L("So bekommst du XP", "How to earn XP"))}</div><div class="lv-list">${wege.map(w => `<div class="lv-row"><span>${w[0]}</span><b>${w[1]} XP</b></div>`).join("")}</div>
      ${log ? `<div class="lv-sec">${esc(L("Zuletzt aufgestiegen", "Recent level-ups"))}</div><div class="lv-list">${log}</div>` : ""}
      <div class="lv-note">${esc(L("Alle fünf Level gibt es ein Glut-Pack als Geschenk, alle zehn Level zusätzlich ein Inferno-Pack. Die Packs öffnest du im Karten-Shop in der Zeile „Geschenk-Packs“.", "Every five levels you get a Glut pack as a gift, every ten levels an extra Inferno pack. Open them in the card shop in the “Gift packs” row."))}${l.retro ? " " + esc(L("Deine bisherigen Erfolge, Packs, Karten und Duelle wurden als Start-XP angerechnet.", "Your earlier achievements, packs, cards and duels were counted as starting XP.")) : ""}</div>`;
  }

  function rueckblick(y) {
    const s = stats(), j = s.j[y] || {};
    const zeit = j.zeit || {}, start = j.start || {};
    const gesamt = Object.values(zeit).reduce((a, b) => a + b, 0);
    const top = Object.entries(zeit).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const er = Object.entries(jget("glutwerk-erfolge", {}) || {}).filter(([, t]) => new Date(t).getFullYear() === +y);
    const gelegt = er.length;
    const schwer = er.filter(([id]) => { const e = (window.ERFOLGE || []).find(x => x.id === id); return e && (e.stufe === "schwer" || e.stufe === "legendaer"); }).length;
    const spiele = Object.keys(start).length;
    const st = jget("glutwerk-glut-state", {}) || {};
    return { j, zeit, start, gesamt, top, gelegt, schwer, spiele, serie: st.streak | 0, tage: (j.tage || []).length, seit: s.seit };
  }
  function rueckblickHtml() {
    const s = stats(), jahre = [...new Set([...Object.keys(s.j), jahr()])].sort().reverse();
    if (!jahre.includes(jahrSicht)) jahrSicht = jahre[0];
    const r = rueckblick(jahrSicht), j = r.j, max = r.top.length ? r.top[0][1] : 1;
    const leer = !r.gesamt && !(j.gs || j.pk || j.du || r.gelegt || j.td);
    const sel = `<select id="lvYear" aria-label="${esc(L("Jahr", "Year"))}">${jahre.map(y => `<option${y === jahrSicht ? " selected" : ""}>${y}</option>`).join("")}</select>`;
    const kopf = r.top.length ? `<div class="lv-hero"><small>${esc(L("Dein Spiel des Jahres", "Your game of the year"))} ${jahrSicht}</small><b>${esc(spielName(r.top[0][0]))}</b><span>${esc(fmtZeit(r.top[0][1]))} · ${r.start[r.top[0][0]] || 1}× ${esc(L("gestartet", "started"))}</span></div>` : "";
    const tile = (v, t) => `<div class="lv-t"><b>${v}</b><span>${esc(t)}</span></div>`;
    return `<div class="lv-act" style="margin:0 0 12px"><b style="font-size:17px;flex:1">${esc(L(`Dein ${jahrSicht} auf Glutwerk`, `Your ${jahrSicht} on Glutwerk`))}</b>${sel}</div>
      ${leer ? `<div class="lv-note" style="font-size:14px;margin:18px 0">${esc(L("Für dieses Jahr gibt es noch keine Zahlen. Spiel ein bisschen, öffne Packs oder knack Erfolge, dann füllt sich dein Rückblick.", "There are no numbers for this year yet. Play a bit, open packs or unlock achievements and your recap fills up."))}</div>` : kopf + `
      <div class="lv-tiles">${tile(r.gesamt ? fmtZeit(r.gesamt) : "–", L("Spielzeit", "Time played"))}${tile(zahl(j.gs || 0), L("Glut gesammelt", "Glut earned"))}${tile(zahl(j.ga || 0), L("Glut ausgegeben", "Glut spent"))}${tile(zahl(j.pk || 0), L("Packs geöffnet", "Packs opened"))}${tile(zahl(j.nk || 0), L("Neue Karten", "New cards"))}${tile(zahl(r.gelegt) + (r.schwer ? ` <small style="font-size:13px;color:#aeb6c6">(${r.schwer}★)</small>` : ""), L("Erfolge freigeschaltet", "Achievements unlocked"))}${tile(zahl(j.du || 0), L("Duelle gewonnen", "Duels won"))}${tile(zahl(r.tage), L("Tage auf Glutwerk", "Days on Glutwerk"))}${tile(zahl(r.spiele), L("Spiele gespielt", "Games played"))}${tile(zahl(j.td || 0), L("Türchen geöffnet", "Doors opened"))}${tile(zahl(j.xp || 0), L("XP gesammelt", "XP earned"))}${tile(r.serie, L("Tage Serie gerade", "Day streak right now"))}</div>
      ${r.top.length ? `<div class="lv-sec">${esc(L("Deine meistgespielten Spiele", "Your most played games"))}</div>${r.top.map(([id, sek]) => `<div class="lv-g"><span>${esc(spielName(id))}</span><div class="t"><i style="width:${Math.max(3, Math.round(sek / max * 100))}%"></i></div><em>${esc(fmtZeit(sek))}</em></div>`).join("")}` : ""}`}
      <div class="lv-note">${esc(L(`Gezählt wird seit ${s.seit}. Alles bleibt auf deinem Gerät. Die Spielzeit zählt nur, solange der Tab offen ist und du etwas tust.`, `Counting since ${s.seit}. Everything stays on your device. Play time only counts while the tab is open and you are active.`))}</div>
      <div class="lv-act"><button id="lvCopy" type="button">📋 ${esc(L("Zusammenfassung kopieren", "Copy summary"))}</button><span id="lvCopied" class="lv-note" style="margin:0"></span></div>`;
  }
  function zusammenfassung() {
    const r = rueckblick(jahrSicht), j = r.j, l = ensure();
    const zeilen = [`🔥 ${L(`Mein ${jahrSicht} auf Glutwerk`, `My ${jahrSicht} on Glutwerk`)}`, `⭐ Level ${l.lv} · ${titelVon(l.lv)}`];
    if (r.top[0]) zeilen.push(`🎮 ${L("Spiel des Jahres", "Game of the year")}: ${spielName(r.top[0][0])} (${fmtZeit(r.top[0][1])})`);
    zeilen.push(`⏱️ ${L("Spielzeit", "Time played")}: ${fmtZeit(r.gesamt)}`, `🔥 ${L("Glut gesammelt", "Glut earned")}: ${zahl(j.gs || 0)}`, `🃏 ${L("Packs geöffnet", "Packs opened")}: ${zahl(j.pk || 0)}`, `🏆 ${L("Erfolge", "Achievements")}: ${r.gelegt}`, `📅 ${L("Tage auf Glutwerk", "Days on Glutwerk")}: ${r.tage}`);
    return zeilen.join("\n");
  }
  function render() {
    if (!wrap) return;
    const c = wrap.querySelector(".lv-body");
    c.innerHTML = tab === "level" ? levelHtml() : rueckblickHtml();
    wrap.querySelectorAll(".lv-tabs button").forEach(b => b.classList.toggle("on", b.dataset.t === tab));
    const sel = wrap.querySelector("#lvYear"); if (sel) sel.onchange = () => { jahrSicht = sel.value; render(); };
    const cp = wrap.querySelector("#lvCopy");
    if (cp) cp.onclick = async () => {
      const t = zusammenfassung(), m = wrap.querySelector("#lvCopied");
      try { await navigator.clipboard.writeText(t); m.textContent = L("Kopiert!", "Copied!"); } catch (e) { m.textContent = L("Kopieren geht hier nicht.", "Copying isn't possible here."); }
    };
  }
  function open(welcher) {
    if (wrap) return;
    css();
    ensure();
    if (welcher) tab = welcher;
    wrap = document.createElement("div");
    wrap.className = "lv-w"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true");
    wrap.innerHTML = `<div class="lv-c"><div class="lv-h"><h2>⭐ ${esc(L("Level & Rückblick", "Level & recap"))}</h2><button class="lv-x" type="button" aria-label="${esc(L("Schließen", "Close"))}">✕</button></div>
      <div class="lv-tabs"><button type="button" data-t="level">${esc(L("Level", "Level"))}</button><button type="button" data-t="rueck">${esc(L("Jahresrückblick", "Year recap"))}</button></div><div class="lv-body"></div></div>`;
    document.body.appendChild(wrap);
    const zu = () => { document.removeEventListener("keydown", onKey, true); if (wrap) wrap.remove(); wrap = null; };
    const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); zu(); } };
    document.addEventListener("keydown", onKey, true);
    wrap.querySelector(".lv-x").onclick = zu;
    wrap.addEventListener("mousedown", e => { if (e.target === wrap) zu(); });
    wrap.querySelectorAll(".lv-tabs button").forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
    render();
  }
  window.addEventListener("storage", e => { if (e.key === "glutwerk-level" || e.key === "glutwerk-stats") { badge(); if (wrap) render(); } });
  window.addEventListener("glutwerk-level", () => { if (wrap) render(); });

  /* ---------- Knopf in der Kopfleiste ---------- */
  let zahlEl = null;
  function badge() { if (zahlEl) zahlEl.textContent = ensure().lv; }
  function knopf() {
    if (document.getElementById("lvBtn")) return;
    const ge = document.getElementById("geBtn"); if (!ge || !ge.parentNode) return;   // nur auf Seiten mit Zahnrad
    css();
    const b = document.createElement("button");
    b.id = "lvBtn"; b.type = "button"; b.className = "lv-btn";
    b.title = L("Level & Rückblick", "Level & recap"); b.setAttribute("aria-label", b.title);
    b.innerHTML = `⭐<i>${ensure().lv}</i>`;
    zahlEl = b.querySelector("i");
    b.onclick = () => open();
    const vor = document.getElementById("evBtn") || document.getElementById("frBtn") || ge;
    vor.parentNode.insertBefore(b, vor);
  }
  const start = () => { knopf(); setTimeout(knopf, 600); setTimeout(knopf, 2000); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  window.GlutwerkLevel = { open, xpFor, lvOf, state: () => ensure(), addXp: n => addXp(n), SPIELE };
})();
