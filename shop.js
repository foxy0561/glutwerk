/* =========================================================
   GLUTWERK · Glut-Shop und Level-Belohnungen
   - Shop: Kosmetik (Profilbild-Rahmen, Namensfarben, Titel) gegen Glut. Bewusst nicht billig.
   - Belohnungen: je nach Level bis Level 50 zum Abholen (Glut, Packs, Kosmetik nur hier).
   Alles bleibt auf dem Gerät: `glutwerk-shop` = { own:[ids], eq:{rahmen,farbe,titel}, claimed:[level] }.
   Es wird nichts an den Server geschickt (Freunde sehen die Kosmetik nicht).
   Zeigt sich als Knopf 🛍️ links neben ⭐ (nur auf Seiten mit #geBtn).
   ========================================================= */
(function () {
  if (window.GlutwerkShop) return;
  const KEY = "glutwerk-shop";
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const jget = (k, d) => { try { const v = JSON.parse(get(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const LANGNOW = window.LANG || (get("thyrv-lang") === "en" || get("glutwerk-lang") === "en" ? "en" : "de");
  const L = window.L || ((de, en) => (LANGNOW === "en" && en != null ? en : de));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const zahl = n => Math.round(n).toLocaleString(LANGNOW === "en" ? "en-US" : "de-DE");
  const TOP = window.top === window;

  /* ---------- Waren ----------
     preis > 0: im Shop kaufbar. preis 0 + lv: nur als Level-Belohnung. */
  const RAHMEN = [
    { id: "f-glut", de: "Glutring", en: "Glut ring", preis: 800 },
    { id: "f-eis", de: "Eisrand", en: "Ice rim", preis: 1200 },
    { id: "f-wald", de: "Waldkranz", en: "Forest wreath", preis: 1200 },
    { id: "f-neon", de: "Neonring", en: "Neon ring", preis: 2400 },
    { id: "f-gold", de: "Goldrahmen", en: "Gold frame", preis: 3000 },
    { id: "f-regen", de: "Regenbogenring", en: "Rainbow ring", preis: 4500 },
    { id: "f-l10", de: "Funkenring", en: "Spark ring", preis: 0, lv: 10 },
    { id: "f-l30", de: "Flammenkranz", en: "Flame wreath", preis: 0, lv: 30 },
    { id: "f-l45", de: "Eisflamme", en: "Ice flame", preis: 0, lv: 45 },
    { id: "f-l50", de: "Phönixkrone", en: "Phoenix crown", preis: 0, lv: 50 },
  ];
  const FARBEN = [
    { id: "c-orange", de: "Glutorange", en: "Glut orange", preis: 600 },
    { id: "c-eis", de: "Eisblau", en: "Ice blue", preis: 600 },
    { id: "c-minze", de: "Minzgrün", en: "Mint green", preis: 600 },
    { id: "c-rosa", de: "Rosenrot", en: "Rose", preis: 600 },
    { id: "c-gold", de: "Goldglanz", en: "Gold shine", preis: 2000 },
    { id: "c-glut", de: "Glutverlauf", en: "Glut gradient", preis: 2500 },
    { id: "c-regen", de: "Regenbogen", en: "Rainbow", preis: 4000 },
    { id: "c-l20", de: "Sternenstaub", en: "Stardust", preis: 0, lv: 20 },
    { id: "c-l35", de: "Aurora", en: "Aurora", preis: 0, lv: 35 },
  ];
  const TITEL = [
    { id: "t-freund", de: "Glutfreund", en: "Glut friend", preis: 1000 },
    { id: "t-sammler", de: "Sammler", en: "Collector", preis: 1500 },
    { id: "t-eule", de: "Nachteule", en: "Night owl", preis: 1500 },
    { id: "t-hai", de: "Kartenhai", en: "Card shark", preis: 2500 },
    { id: "t-leg", de: "Legende", en: "Legend", preis: 5000 },
    { id: "t-l5", de: "Funkenträger", en: "Spark bearer", preis: 0, lv: 5 },
    { id: "t-l15", de: "Feuerwächter", en: "Fire warden", preis: 0, lv: 15 },
    { id: "t-l25", de: "Flammenhüter", en: "Flame keeper", preis: 0, lv: 25 },
    { id: "t-l40", de: "Phönixbote", en: "Phoenix herald", preis: 0, lv: 40 },
    { id: "t-l50", de: "Urfeuer-Legende", en: "Primal flame legend", preis: 0, lv: 50 },
  ];
  const KATS = [
    { k: "rahmen", de: "Profilbild-Rahmen", en: "Profile frames", liste: RAHMEN },
    { k: "farbe", de: "Namensfarben", en: "Name colours", liste: FARBEN },
    { k: "titel", de: "Titel", en: "Titles", liste: TITEL },
  ];
  const ALLE = KATS.reduce((a, k) => a.concat(k.liste.map(x => Object.assign({ kat: k.k }, x))), []);
  const ware = id => ALLE.find(x => x.id === id);

  /* Belohnungen je Level (bis 50). glut = Glut, gp = Glut-Pack, inf = Inferno-Pack, items = Kosmetik */
  const BELOHNUNGEN = [
    { lv: 3, glut: 150 }, { lv: 5, items: ["t-l5"], glut: 100 }, { lv: 8, gp: 1 }, { lv: 10, items: ["f-l10"], glut: 200 },
    { lv: 12, glut: 300 }, { lv: 15, items: ["t-l15"], gp: 1 }, { lv: 18, inf: 1 }, { lv: 20, items: ["c-l20"], glut: 400 },
    { lv: 23, glut: 500 }, { lv: 25, items: ["t-l25"], inf: 1 }, { lv: 28, glut: 600, gp: 1 }, { lv: 30, items: ["f-l30"], glut: 600 },
    { lv: 33, inf: 1, glut: 500 }, { lv: 35, items: ["c-l35"], glut: 800 }, { lv: 38, inf: 2 }, { lv: 40, items: ["t-l40"], glut: 1000 },
    { lv: 43, glut: 1200 }, { lv: 45, items: ["f-l45"], inf: 1 }, { lv: 48, glut: 1500, inf: 1 }, { lv: 50, items: ["f-l50", "t-l50"], glut: 2500, inf: 2 },
  ];

  /* ---------- Speicher ---------- */
  function st() {
    const s = jget(KEY, null) || {};
    s.own = Array.isArray(s.own) ? s.own : []; s.eq = s.eq && typeof s.eq === "object" ? s.eq : {}; s.claimed = Array.isArray(s.claimed) ? s.claimed : [];
    return s;
  }
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  const glutGet = () => Math.max(0, parseInt(get("glutwerk-glut") || "0", 10) || 0);
  const glutSet = n => { try { localStorage.setItem("glutwerk-glut", String(Math.max(0, Math.round(n)))); } catch (e) {} if (typeof window.renderGlut === "function") { try { window.renderGlut(); } catch (e) {} } };
  const lvNow = () => { const l = jget("glutwerk-level", null); return l && l.lv ? l.lv : 1; };
  const name = w => L(w.de, w.en);
  const frei = (s, w) => s.own.includes(w.id);
  const offen = () => { const s = st(), lv = lvNow(); return BELOHNUNGEN.filter(b => b.lv <= lv && !s.claimed.includes(b.lv)).length; };

  function kaufen(id) {
    const w = ware(id), s = st();
    if (!w || !w.preis || frei(s, w) || glutGet() < w.preis) return false;
    glutSet(glutGet() - w.preis);
    s.own.push(id); s.eq[w.kat] = id; save(s);
    wende(); event(); return true;
  }
  function ausruesten(id) {
    const w = ware(id), s = st(); if (!w || !frei(s, w)) return;
    if (s.eq[w.kat] === id) delete s.eq[w.kat]; else s.eq[w.kat] = id;
    save(s); wende(); event();
  }
  function abholen(lv) {
    const b = BELOHNUNGEN.find(x => x.lv === lv), s = st();
    if (!b || lv > lvNow() || s.claimed.includes(lv)) return false;
    s.claimed.push(lv);
    (b.items || []).forEach(id => { if (!s.own.includes(id)) s.own.push(id); });
    save(s);
    if (b.gp || b.inf) {
      const p = jget("glutwerk-geschenkpacks", {}) || {};
      p.glut = (p.glut | 0) + (b.gp | 0); p.inferno = (p.inferno | 0) + (b.inf | 0);
      try { localStorage.setItem("glutwerk-geschenkpacks", JSON.stringify(p)); } catch (e) {}
    }
    if (b.glut) glutSet(glutGet() + b.glut);
    try { if (window.__sfx) window.__sfx("rare"); } catch (e) {}
    event(); return true;
  }
  const event = () => { try { window.dispatchEvent(new Event("glutwerk-shop")); } catch (e) {} badge(); render(); };

  /* ---------- Anzeige: Rahmen, Namensfarbe, Titel ---------- */
  const CSS = `
.sh-f-f-glut{box-shadow:0 0 0 3px #ff8a3b,0 0 10px rgba(255,138,59,.75)}
.sh-f-f-eis{box-shadow:0 0 0 3px #8fdcff,0 0 10px rgba(143,220,255,.7)}
.sh-f-f-wald{box-shadow:0 0 0 3px #5bd17a,0 0 0 5px #2c7a45,0 0 10px rgba(91,209,122,.5)}
.sh-f-f-neon{box-shadow:0 0 0 2px #0ff,0 0 0 5px #f0f,0 0 12px #f0f}
.sh-f-f-gold{box-shadow:0 0 0 3px #ffd54a,0 0 0 5px #b8860b,0 0 14px rgba(255,213,74,.8)}
.sh-f-f-regen{animation:shReg 3s linear infinite;box-shadow:0 0 0 3px #f55,0 0 12px #f55}
.sh-f-f-l10{box-shadow:0 0 0 3px #ffb347,0 0 0 5px #ff5a1f}
.sh-f-f-l30{box-shadow:0 0 0 3px #ff5a1f,0 0 0 6px #7a1a00,0 0 16px rgba(255,90,31,.85)}
.sh-f-f-l45{animation:shEis 2.4s ease-in-out infinite;box-shadow:0 0 0 3px #bfeaff,0 0 0 6px #ff8a3b,0 0 14px #bfeaff}
.sh-f-f-l50{animation:shPho 2s ease-in-out infinite;box-shadow:0 0 0 3px #fff2b0,0 0 0 6px #ff6a2b,0 0 0 8px #ffd54a,0 0 18px #ff6a2b}
@keyframes shReg{0%{box-shadow:0 0 0 3px #f55,0 0 12px #f55}20%{box-shadow:0 0 0 3px #fd5,0 0 12px #fd5}40%{box-shadow:0 0 0 3px #5f8,0 0 12px #5f8}60%{box-shadow:0 0 0 3px #5df,0 0 12px #5df}80%{box-shadow:0 0 0 3px #a7f,0 0 12px #a7f}100%{box-shadow:0 0 0 3px #f55,0 0 12px #f55}}
@keyframes shEis{50%{box-shadow:0 0 0 3px #ff8a3b,0 0 0 6px #bfeaff,0 0 18px #ff8a3b}}
@keyframes shPho{50%{box-shadow:0 0 0 3px #fff,0 0 0 6px #ffd54a,0 0 0 8px #ff6a2b,0 0 26px #ffd54a}}
.sh-c-c-orange{color:#ff8a3b!important}.sh-c-c-eis{color:#8fdcff!important}.sh-c-c-minze{color:#6ff0b0!important}.sh-c-c-rosa{color:#ff7aa8!important}
.sh-c-c-gold,.sh-c-c-glut,.sh-c-c-regen,.sh-c-c-l20,.sh-c-c-l35{-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent!important;background-size:200% 100%}
.sh-c-c-gold{background-image:linear-gradient(90deg,#b8860b,#ffe27a,#b8860b)}
.sh-c-c-glut{background-image:linear-gradient(90deg,#ff3d00,#ffb347,#ff3d00)}
.sh-c-c-regen{background-image:linear-gradient(90deg,#f55,#fd5,#5f8,#5df,#a7f,#f55);animation:shText 4s linear infinite}
.sh-c-c-l20{background-image:linear-gradient(90deg,#9fa8ff,#fff,#c79bff,#fff,#9fa8ff);animation:shText 5s linear infinite}
.sh-c-c-l35{background-image:linear-gradient(90deg,#5ff0b8,#6aa8ff,#c06aff,#5ff0b8);animation:shText 5s linear infinite}
@keyframes shText{to{background-position:200% 0}}
#shTitel{margin-left:6px;font:700 11px/16px Inter,system-ui,sans-serif;color:#c3c9d6;padding:1px 7px;border-radius:8px;border:1px solid rgba(255,255,255,.18);white-space:nowrap}
@media(max-width:560px){#shTitel{display:none}}
.sh-btn{position:relative;display:inline-grid;place-items:center;width:40px;height:40px;border-radius:12px;border:1px solid #2a3040;background:rgba(255,255,255,.04);color:#ffb347;cursor:pointer;font-size:19px;line-height:1;vertical-align:middle;padding:0}
.sh-btn:hover{border-color:#ff6a2b;background:rgba(255,106,43,.12)}
.sh-btn i{position:absolute;right:-4px;top:-4px;width:12px;height:12px;border-radius:50%;background:#3ddc97;box-shadow:0 0 8px #3ddc97}
.sh-w{position:fixed;inset:0;z-index:2147482000;background:rgba(5,7,12,.78);display:grid;place-items:center;padding:12px;font-family:Inter,system-ui,sans-serif;color:#e8ebf2}
.sh-c{width:min(760px,100%);max-height:calc(100vh - 24px);overflow:auto;background:#12151d;border:1px solid #2a3040;border-radius:18px;padding:18px}
.sh-h{display:flex;align-items:center;gap:10px;margin-bottom:12px}.sh-h h2{margin:0;font-size:22px;flex:1}
.sh-x{width:36px;height:36px;border-radius:10px;border:1px solid #2a3040;background:rgba(255,255,255,.05);color:#e8ebf2;cursor:pointer;font-size:16px}
.sh-gl{padding:6px 12px;border-radius:10px;background:rgba(255,179,71,.12);border:1px solid rgba(255,179,71,.45);color:#ffb347;font-weight:800;white-space:nowrap}
.sh-tabs{display:flex;gap:6px;margin-bottom:14px}.sh-tabs button{flex:1;padding:9px;border-radius:10px;border:1px solid #2a3040;background:rgba(255,255,255,.04);color:#c3c9d6;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;position:relative}
.sh-tabs button.on{background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#1a0f08;border-color:transparent}
.sh-tabs button i{display:inline-block;margin-left:6px;min-width:18px;padding:0 5px;border-radius:9px;background:#3ddc97;color:#06210f;font:800 11px/18px Inter,system-ui,sans-serif;font-style:normal}
.sh-sec{margin:16px 0 8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8d96a8;font-weight:800}
.sh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:8px}
.sh-it{padding:12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center}
.sh-it.on{border-color:#3ddc97;background:rgba(61,220,151,.07)}
.sh-pv{height:54px;display:grid;place-items:center;font-weight:800;font-size:17px}
.sh-pv .pv-av{width:44px;height:44px;border-radius:50%;background:#1d2230;display:grid;place-items:center;font-size:22px}
.sh-it b{font-size:14px}.sh-it small{color:#8d96a8;font-size:12px}
.sh-go{width:100%;padding:8px;border-radius:9px;border:0;background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#1a0f08;font:800 13px Inter,system-ui,sans-serif;cursor:pointer}
.sh-go[disabled]{opacity:.4;cursor:not-allowed}.sh-go.alt{background:rgba(255,255,255,.08);color:#e8ebf2}.sh-go.arm{background:#e5484d;color:#fff}.sh-go.ok{background:linear-gradient(135deg,#27c46d,#6ff0b0);color:#06210f}
.sh-rw{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);margin-bottom:6px}
.sh-rw.ready{border-color:#3ddc97;background:rgba(61,220,151,.07)}.sh-rw.done{opacity:.55}
.sh-rl{flex:none;width:52px;text-align:center;font-weight:900;font-size:18px;color:#ffb347}.sh-rl small{display:block;font-size:10px;color:#8d96a8;letter-spacing:.08em}
.sh-rt{flex:1;min-width:0;font-size:13.5px;line-height:1.4}.sh-rw .sh-go{width:auto;padding:8px 14px;flex:none}
.sh-note{margin-top:14px;font-size:12.5px;color:#8d96a8;line-height:1.5}
`;
  function css() { if (document.getElementById("shCss")) return; const s = document.createElement("style"); s.id = "shCss"; s.textContent = CSS; (document.head || document.documentElement).appendChild(s); }

  let busy = false;
  function wende() {
    if (busy) return; busy = true;
    try {
      css();
      const s = st(), fr = s.eq.rahmen, fa = s.eq.farbe, ti = s.eq.titel && ware(s.eq.titel);
      document.querySelectorAll("#nameAv .gw-av").forEach(e => {
        [...e.classList].filter(c => c.startsWith("sh-f-")).forEach(c => { if (c !== "sh-f-" + fr) e.classList.remove(c); });
        if (fr && !e.classList.contains("sh-f-" + fr)) e.classList.add("sh-f-" + fr);
      });
      const nl = document.getElementById("nameLabel");
      if (nl) {
        [...nl.classList].filter(c => c.startsWith("sh-c-")).forEach(c => { if (c !== "sh-c-" + fa) nl.classList.remove(c); });
        if (fa && !nl.classList.contains("sh-c-" + fa)) nl.classList.add("sh-c-" + fa);
      }
      const nb = document.getElementById("nameBtn");
      if (nb) {
        let t = document.getElementById("shTitel");
        if (ti) { if (!t) { t = document.createElement("span"); t.id = "shTitel"; nb.appendChild(t); } if (t.textContent !== name(ti)) t.textContent = name(ti); }
        else if (t) t.remove();
      }
    } finally { busy = false; }
  }
  /* Eigene Profilbilder bekommen den Rahmen auch, wenn sie später neu gezeichnet werden (Willkommens-Fenster, Tagesbonus …) */
  function patchProfil() {
    const P = window.GlutwerkProfil; if (!P || P.__shPatched || !P.avatarHTML) return;
    const alt = P.avatarHTML; P.__shPatched = true;
    P.avatarHTML = function (id, size, cls) {
      const fr = id ? null : st().eq.rahmen;
      return alt.call(P, id, size, fr ? (cls ? cls + " " : "") + "sh-f-" + fr : cls);
    };
  }

  /* ---------- Fenster ---------- */
  let wrap = null, tab = "shop", arm = null;
  function vorschau(w) {
    if (w.kat === "rahmen") return `<div class="pv-av ${"sh-f-" + w.id}">🦊</div>`;
    if (w.kat === "farbe") return `<span class="sh-c-${w.id}">${esc(L("Dein Name", "Your name"))}</span>`;
    return `<span style="padding:2px 9px;border-radius:9px;border:1px solid rgba(255,255,255,.25);font-size:13px">${esc(name(w))}</span>`;
  }
  function itemHtml(w, s) {
    const hat = frei(s, w), an = s.eq[w.kat] === w.id, lv = lvNow();
    let knopf;
    if (hat) knopf = `<button class="sh-go ${an ? "ok" : "alt"}" data-eq="${w.id}">${an ? "✓ " + esc(L("Ausgerüstet", "Equipped")) : esc(L("Ausrüsten", "Equip"))}</button>`;
    else if (!w.preis) knopf = `<button class="sh-go alt" disabled>🔒 ${esc(L("Level", "Level"))} ${w.lv}</button>`;
    else if (glutGet() < w.preis) knopf = `<button class="sh-go" disabled>🔥 ${zahl(w.preis)}</button>`;
    else knopf = `<button class="sh-go ${arm === w.id ? "arm" : ""}" data-buy="${w.id}">${arm === w.id ? esc(L("Sicher? Nochmal tippen", "Sure? Tap again")) : "🔥 " + zahl(w.preis)}</button>`;
    return `<div class="sh-it${an ? " on" : ""}"><div class="sh-pv">${vorschau(w)}</div>${w.kat === "titel" ? "" : `<b>${esc(name(w))}</b>`}${!w.preis ? `<small>${esc(L("Nur als Level-Belohnung", "Level reward only"))}</small>` : ""}${knopf}</div>`;
  }
  function shopHtml() {
    const s = st();
    return KATS.map(k => `<div class="sh-sec">${esc(L(k.de, k.en))}</div><div class="sh-grid">${k.liste.filter(w => w.preis || frei(s, w)).map(w => itemHtml(w, s)).join("")}</div>`).join("") +
      `<div class="sh-note">${esc(L("Die Kosmetik siehst du bei dir auf der Startseite (Profilbild, Name, Titel). Kaufen kostet Glut und lässt sich nicht rückgängig machen. Es gibt auch Stücke, die du nur über Level-Belohnungen bekommst.", "You see your cosmetics on your own start page (picture, name, title). Buying costs Glut and can't be undone. Some pieces can only be earned through level rewards."))}</div>`;
  }
  function belohnungText(b) {
    const t = [];
    if (b.glut) t.push(`🔥 ${zahl(b.glut)} Glut`);
    if (b.gp) t.push(`🎴 ${b.gp}× ${L("Glut-Pack", "Glut pack")}`);
    if (b.inf) t.push(`🌋 ${b.inf}× Inferno-Pack`);
    (b.items || []).forEach(id => { const w = ware(id); const k = KATS.find(x => x.k === w.kat); t.push(`✨ ${esc(name(w))} <small style="color:#8d96a8">(${esc(L(k.de, k.en))})</small>`); });
    return t.join(" · ");
  }
  function rewardHtml() {
    const s = st(), lv = lvNow();
    return `<div class="sh-note" style="margin:0 0 10px">${esc(L(`Dein Level: ${lv}. Hole dir hier die Belohnungen ab, sobald du das Level erreicht hast. Verpasste bleiben für immer offen.`, `Your level: ${lv}. Claim the rewards here once you reach the level. Missed ones stay open forever.`))}</div>` +
      BELOHNUNGEN.map(b => {
        const da = s.claimed.includes(b.lv), bereit = !da && b.lv <= lv;
        return `<div class="sh-rw${da ? " done" : bereit ? " ready" : ""}"><div class="sh-rl"><small>${esc(L("LEVEL", "LEVEL"))}</small>${b.lv}</div><div class="sh-rt">${belohnungText(b)}</div>${da ? `<button class="sh-go alt" disabled>✓</button>` : bereit ? `<button class="sh-go ok" data-claim="${b.lv}">${esc(L("Abholen", "Claim"))}</button>` : `<button class="sh-go alt" disabled>🔒</button>`}</div>`;
      }).join("");
  }
  function render() {
    if (!wrap) return;
    const body = wrap.querySelector(".sh-body"), sc = wrap.querySelector(".sh-c").scrollTop;
    body.innerHTML = tab === "shop" ? shopHtml() : rewardHtml();
    wrap.querySelector(".sh-gl").textContent = "🔥 " + zahl(glutGet());
    const o = offen();
    wrap.querySelectorAll(".sh-tabs button").forEach(b => { b.classList.toggle("on", b.dataset.t === tab); });
    const rb = wrap.querySelector('[data-t="rw"]'); rb.innerHTML = esc(L("Level-Belohnungen", "Level rewards")) + (o ? `<i>${o}</i>` : "");
    wrap.querySelector(".sh-c").scrollTop = sc;
  }
  function open(welcher) {
    if (wrap) return;
    css(); tab = welcher === "rw" ? "rw" : "shop"; arm = null;
    wrap = document.createElement("div"); wrap.className = "sh-w"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true");
    wrap.innerHTML = `<div class="sh-c"><div class="sh-h"><h2>🛍️ ${esc(L("Glut-Shop", "Glut shop"))}</h2><span class="sh-gl"></span><button class="sh-x" type="button" aria-label="${esc(L("Schließen", "Close"))}">✕</button></div>
      <div class="sh-tabs"><button type="button" data-t="shop">${esc(L("Shop", "Shop"))}</button><button type="button" data-t="rw"></button></div><div class="sh-body"></div></div>`;
    document.body.appendChild(wrap);
    const zu = () => { document.removeEventListener("keydown", onKey, true); wrap.remove(); wrap = null; };
    const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); zu(); } };
    document.addEventListener("keydown", onKey, true);
    wrap.querySelector(".sh-x").onclick = zu;
    wrap.addEventListener("mousedown", e => { if (e.target === wrap) zu(); });
    wrap.addEventListener("click", e => {
      const t = e.target.closest("button"); if (!t || t.disabled) return;
      if (t.dataset.t) { tab = t.dataset.t; arm = null; render(); return; }
      if (t.dataset.buy) { if (arm === t.dataset.buy) { arm = null; kaufen(t.dataset.buy); } else { arm = t.dataset.buy; render(); } return; }
      if (t.dataset.eq) { ausruesten(t.dataset.eq); return; }
      if (t.dataset.claim) abholen(+t.dataset.claim);
    });
    render();
  }
  window.addEventListener("glutwerk-level", () => { badge(); render(); });
  window.addEventListener("storage", e => { if (e.key === KEY || e.key === "glutwerk-glut") { wende(); badge(); render(); } });

  /* ---------- Knopf ---------- */
  function badge() {
    const b = document.getElementById("shBtn"); if (!b) return;
    const i = b.querySelector("i"), o = offen();
    if (o && !i) { const d = document.createElement("i"); b.appendChild(d); } else if (!o && i) i.remove();
  }
  function knopf() {
    const ge = document.getElementById("geBtn"); if (!ge || !ge.parentNode) return;
    css();
    if (!document.getElementById("shBtn")) {
      const b = document.createElement("button");
      b.id = "shBtn"; b.type = "button"; b.className = "sh-btn"; b.textContent = "🛍️";
      b.title = L("Glut-Shop", "Glut shop"); b.setAttribute("aria-label", b.title);
      b.onclick = () => open();
      const vor = document.getElementById("lvBtn") || document.getElementById("evBtn") || document.getElementById("frBtn") || ge;
      vor.parentNode.insertBefore(b, vor);
    }
    badge(); wende();
  }
  patchProfil();
  const start = () => { patchProfil(); knopf(); [400, 1500, 3500].forEach(t => setTimeout(() => { knopf(); }, t)); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  if (document.getElementById && TOP) {
    const nb = () => document.getElementById("nameBtn");
    const mo = new MutationObserver(() => wende());
    const obs = () => { const n = nb(); if (n) mo.observe(n, { childList: true, subtree: true, characterData: true }); else setTimeout(obs, 800); };
    document.addEventListener("DOMContentLoaded", obs);
  }
  window.GlutwerkShop = { open, st, kaufen, abholen, offen, RAHMEN, FARBEN, TITEL, BELOHNUNGEN };
})();
