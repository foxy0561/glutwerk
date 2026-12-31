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
    { id: "f-l60", de: "Sternenkrone", en: "Star crown", preis: 0, lv: 60 },
    { id: "f-l80", de: "Nebelring", en: "Mist ring", preis: 0, lv: 80 },
    { id: "f-l99", de: "Ewiges Feuer", en: "Eternal fire", preis: 0, lv: 99 },
    { id: "f-e-keller", de: "Kellerkönig", en: "Cellar king", preis: 0, erfolge: ["ld-level10"] },
    { id: "f-e-nacht", de: "Nachtschicht", en: "Night shift", preis: 0, erfolge: ["mt-nacht6", "mt-custom"] },
    { id: "f-e-kiko", de: "Kiko-Krone", en: "Kiko crown", preis: 0, erfolge: ["ki-alle"] },
    { id: "f-e-aqua", de: "Wasserkrone", en: "Water crown", preis: 0, erfolge: ["kw-ziele"] },
    { id: "f-e-kristall", de: "Kristallhort", en: "Crystal hoard", preis: 0, erfolge: ["dr-kristalle"], weg: 1 },
    { id: "f-e-albtraum", de: "Albtraumring", en: "Nightmare ring", preis: 0, erfolge: ["sf-albtraum"] },
    { id: "f-e-riss", de: "Risswächter", en: "Rift warden", preis: 0, erfolge: ["rw-sammler"], weg: 1 },
    { id: "f-e-leg5", de: "Legendenring", en: "Legend ring", preis: 0, legendaer: 5 },
    { id: "f-e-legalle", de: "Legende der Legenden", en: "Legend of legends", preis: 0, legendaer: 999 },
    { id: "f-sammler", de: "Sammlerkrone", en: "Collector's crown", preis: 0, sammler: 1 },
    { id: "f-x-schnee", de: "Schneekranz", en: "Snow wreath", preis: 1500, event: "weihnachten" },
    { id: "f-x-ei", de: "Ostereirand", en: "Easter egg rim", preis: 1500, event: "ostern" },
    { id: "f-x-kuerbis", de: "Kürbisrand", en: "Pumpkin rim", preis: 1500, event: "halloween" },
    { id: "f-x-sonne", de: "Sonnenrand", en: "Sun rim", preis: 1500, event: "sommer" },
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
    { id: "c-l70", de: "Nova", en: "Nova", preis: 0, lv: 70 },
    { id: "c-l90", de: "Urfeuer", en: "Primal fire", preis: 0, lv: 90 },
    { id: "c-x-zucker", de: "Zuckerstange", en: "Candy cane", preis: 1500, event: "weihnachten" },
    { id: "c-x-fruehling", de: "Frühlingswiese", en: "Spring meadow", preis: 1500, event: "ostern" },
    { id: "c-x-spuk", de: "Spukhauch", en: "Spooky haze", preis: 1500, event: "halloween" },
    { id: "c-x-meer", de: "Meeresbrise", en: "Sea breeze", preis: 1500, event: "sommer" },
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
    { id: "t-l60", de: "Glutkönig", en: "Glut king", preis: 0, lv: 60 },
    { id: "t-l80", de: "Flammenfürst", en: "Flame lord", preis: 0, lv: 80 },
    { id: "t-l90", de: "Urfeuer-Meister", en: "Primal fire master", preis: 0, lv: 90 },
    { id: "t-l99", de: "Ewige Glut", en: "Eternal ember", preis: 0, lv: 99 },
    { id: "t-x-wichtel", de: "Wichtel", en: "Elf", preis: 1200, event: "weihnachten" },
    { id: "t-x-hase", de: "Osterhase", en: "Easter bunny", preis: 1200, event: "ostern" },
    { id: "t-x-geist", de: "Hausgeist", en: "House ghost", preis: 1200, event: "halloween" },
    { id: "t-x-sonnig", de: "Sonnenanbeter", en: "Sun lover", preis: 1200, event: "sommer" },
  ];
  /* Rahmen für schwere Spiele-Erfolge: werden automatisch freigeschaltet, sobald die genannten legendären Erfolge da sind */
  const E_LISTE = () => (window.Erfolge && Erfolge.liste) || [];
  const E_HAT = id => !!(jget("glutwerk-erfolge", {}) || {})[id];
  const legendaere = () => E_LISTE().filter(e => e.stufe === "legendaer");
  function erfolgOk(w) {
    if (w.erfolge) return w.erfolge.every(E_HAT);
    if (w.legendaer) { const l = legendaere(); if (!l.length) return false; const n = l.filter(e => E_HAT(e.id)).length; return w.legendaer >= 999 ? n >= l.length : n >= w.legendaer; }
    return false;
  }
  const erfolgText = w => {
    if (w.erfolge) return w.erfolge.map(id => { const e = E_LISTE().find(x => x.id === id); return e ? (window.Erfolge && Erfolge.nameOf ? Erfolge.nameOf(e) : e.name) : id; }).join(" + ");
    return w.legendaer >= 999 ? L("Alle legendären Erfolge", "All legendary achievements") : L(`${w.legendaer} legendäre Erfolge`, `${w.legendaer} legendary achievements`);
  };
  /* Käufliche Profilbilder kommen aus profil.js (AVATARS mit preis) */
  const BILDER = ((window.GlutwerkProfil && GlutwerkProfil.AVATARS) || []).filter(a => a.preis).map(a => ({ id: "a-" + a.id, avId: a.id, de: a.de, en: a.en, preis: a.preis }));
  const KATS = [
    { k: "bild", de: "Profilbilder", en: "Profile pictures", liste: BILDER },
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
    { lv: 60, items: ["f-l60", "t-l60"], glut: 3000, inf: 2 }, { lv: 70, items: ["c-l70"], glut: 3500, inf: 2 },
    { lv: 80, items: ["f-l80", "t-l80"], glut: 4000, inf: 3 }, { lv: 90, items: ["c-l90", "t-l90"], glut: 5000, inf: 3 },
    { lv: 99, items: ["f-l99", "t-l99"], glut: 8000, inf: 5 },
  ];

  /* ---------- Events (nur zeitweise kaufbar, gekauft bleibt es für immer) ---------- */
  const EV = {
    weihnachten: { de: "Weihnachten", en: "Christmas", ico: "🎄", aktiv: d => (d.getMonth() === 11) || (d.getMonth() === 0 && d.getDate() <= 6) },
    ostern: {
      de: "Ostern", en: "Easter", ico: "🐣",
      aktiv: d => { const o = ostern(d.getFullYear()), t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const diff = Math.round((t - o) / 864e5); return diff >= -14 && diff <= 7; },
    },
    halloween: { de: "Halloween", en: "Halloween", ico: "🎃", aktiv: d => (d.getMonth() === 9 && d.getDate() >= 24) || (d.getMonth() === 10 && d.getDate() <= 2) },
    sommer: { de: "Sommerfest", en: "Summer Fest", ico: "☀️", aktiv: d => (d.getMonth() === 6 && d.getDate() >= 18) || (d.getMonth() === 7 && d.getDate() <= 7) },
  };
  function ostern(y) {   // Gaußsche Osterformel
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mo - 1, da);
  }
  const evAktiv = w => !w.event || EV[w.event].aktiv(new Date());
  /* Angebot der Woche: ein dauerhaft kaufbares Stück zum halben Preis (Montag bis Sonntag, für alle gleich) */
  function wochenAngebot() {
    const d = new Date(), mo = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
    const key = mo.getFullYear() + "-" + (mo.getMonth() + 1) + "-" + mo.getDate();
    let h = 2166136261; for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    const pool = ALLE.filter(w => w.preis > 0 && !w.event);
    const bis = new Date(mo.getFullYear(), mo.getMonth(), mo.getDate() + 7);
    return { id: pool[(h >>> 0) % pool.length].id, bis };
  }
  const preisVon = w => (w.preis > 0 && wochenAngebot().id === w.id ? Math.ceil(w.preis / 2) : w.preis);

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
    if (!w || !w.preis || frei(s, w) || !evAktiv(w) || glutGet() < preisVon(w)) return false;
    glutSet(glutGet() - preisVon(w));
    s.own.push(id); if (w.kat !== "bild") s.eq[w.kat] = id; save(s);
    if (w.kat === "bild") setzeBild(w);
    sammler(); erfolgRahmen(); wende(); sync(); event(); return true;
  }
  function setzeBild(w) {
    const P = window.GlutwerkProfil; if (!P) return;
    P.setAvatar(w.avId);
    const el = document.getElementById("nameAv"); if (el) el.innerHTML = P.avatarHTML(null, 26);
    wende(); event();
  }
  function ausruesten(id) {
    const w = ware(id), s = st(); if (!w || !frei(s, w)) return;
    if (w.kat === "bild") { setzeBild(w); return; }
    if (s.eq[w.kat] === id) delete s.eq[w.kat]; else s.eq[w.kat] = id;
    save(s); wende(); sync(); event();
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
    sammler(); event(); return true;
  }
  const SHOPRAHMEN = RAHMEN.filter(w => w.preis > 0 && !w.event).map(w => w.id);
  function sammler() {
    const s = st();
    if (s.own.includes("f-sammler") || !SHOPRAHMEN.every(id => s.own.includes(id))) return;
    s.own.push("f-sammler"); save(s); meldung("👑", L("Alle Rahmen gesammelt!", "All frames collected!"), L("Neu: Sammlerkrone und Erfolg „Rahmensammler“", "New: Collector's crown and “Frame Collector” achievement"));
  }
  function erfolgRahmen() {
    const s = st(); let neu = null;
    ALLE.forEach(w => { if ((w.erfolge || w.legendaer) && !s.own.includes(w.id) && erfolgOk(w)) { s.own.push(w.id); neu = w; } });
    if (neu) { save(s); meldung("🏆", L("Neuer Erfolgs-Rahmen!", "New achievement frame!"), name(neu)); badge(); render(); }
  }
  function meldung(ico, t, u) {
    css(); const el = document.createElement("div");
    el.style.cssText = "position:fixed;top:84px;left:50%;transform:translateX(-50%);z-index:2147483000;display:flex;gap:12px;align-items:center;padding:12px 18px;border-radius:14px;background:#12151d;border:1px solid #ffb347;box-shadow:0 8px 30px rgba(0,0,0,.5);color:#e8ebf2;font-family:Inter,system-ui,sans-serif;max-width:92vw";
    el.innerHTML = `<span style="font-size:28px">${ico}</span><div><b style="display:block">${esc(t)}</b><small style="color:#aeb6c6">${esc(u)}</small></div>`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 4500);
  }
  const event = () => { try { window.dispatchEvent(new Event("glutwerk-shop")); } catch (e) {} badge(); render(); };

  /* ---------- Kosmetik an den Server (nur die drei ausgerüsteten IDs, damit Freunde sie sehen) ---------- */
  const DB_URL = "https://fqidanxjcwdpjdtngimu.supabase.co", DB_KEY = "sb_publishable_BSiWVUEtRP2hE6RL77pI8Q_J57eHlaj";
  let syncT = null;
  function sync() {
    if (!TOP) return; clearTimeout(syncT);
    syncT = setTimeout(() => {
      const dev = get("glutwerk-device"); if (!/^[0-9a-f-]{36}$/i.test(dev || "")) return;
      const e = st().eq;
      try { fetch(`${DB_URL}/rest/v1/rpc/glutwerk_kosmetik_sync`, { method: "POST", headers: { "Content-Type": "application/json", apikey: DB_KEY, Authorization: "Bearer " + DB_KEY }, body: JSON.stringify({ p_device: dev, p_rahmen: e.rahmen || null, p_farbe: e.farbe || null, p_titel: e.titel || null }), keepalive: true }).catch(() => {}); } catch (x) {}
    }, 1500);
  }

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
.sh-f-f-l60{animation:shPho 2.6s ease-in-out infinite;box-shadow:0 0 0 3px #fff,0 0 0 6px #7f8cff,0 0 18px #7f8cff}
.sh-f-f-l80{animation:shEis 3s ease-in-out infinite;box-shadow:0 0 0 3px #d9d2ff,0 0 0 7px #5a3fd1,0 0 20px #8a6bff}
.sh-f-f-l99{animation:shReg 2.4s linear infinite;box-shadow:0 0 0 3px #fff,0 0 0 7px #ff3d00,0 0 24px #ffd54a}
.sh-f-f-sammler{animation:shPho 2.2s ease-in-out infinite;box-shadow:0 0 0 3px #fff6c4,0 0 0 6px #ffd54a,0 0 0 8px #8a5a00,0 0 16px #ffd54a}
.sh-f-f-x-schnee{box-shadow:0 0 0 3px #fff,0 0 0 6px #d33a3a,0 0 12px rgba(255,255,255,.8)}
.sh-f-f-x-kuerbis{box-shadow:0 0 0 3px #ff8a1f,0 0 0 6px #2b1450,0 0 14px #ff8a1f}
.sh-f-f-x-sonne{animation:shPho 2.6s ease-in-out infinite;box-shadow:0 0 0 3px #fff3a8,0 0 0 6px #ffb52e,0 0 16px #ffd54a}
.sh-f-f-x-ei{box-shadow:0 0 0 3px #ffd6f0,0 0 0 6px #9be37a,0 0 12px #ffd6f0}
.sh-f-f-e-keller{box-shadow:0 0 0 3px #b0453a,0 0 0 6px #2b0f0c,0 0 14px #ff5a3a}
.sh-f-f-e-nacht{animation:shEis 3s ease-in-out infinite;box-shadow:0 0 0 3px #bdb4ff,0 0 0 6px #20174f,0 0 16px #8f7bff}
.sh-f-f-e-kiko{animation:shReg 3s linear infinite;box-shadow:0 0 0 3px #ffd54a,0 0 0 6px #e53935,0 0 14px #ffd54a}
.sh-f-f-e-aqua{animation:shEis 2.6s ease-in-out infinite;box-shadow:0 0 0 3px #7ff0ff,0 0 0 6px #0a6c8f,0 0 16px #35c9e8}
.sh-f-f-e-kristall{animation:shPho 2.2s ease-in-out infinite;box-shadow:0 0 0 3px #e9c8ff,0 0 0 6px #8a3fd1,0 0 18px #c06aff}
.sh-f-f-e-albtraum{animation:shPho 1.8s ease-in-out infinite;box-shadow:0 0 0 3px #ff4d4d,0 0 0 6px #1a0000,0 0 20px #ff1a1a}
.sh-f-f-e-riss{animation:shEis 2.4s ease-in-out infinite;box-shadow:0 0 0 3px #9cf,0 0 0 6px #335,0 0 18px #6af}
.sh-f-f-e-leg5{animation:shPho 2s ease-in-out infinite;box-shadow:0 0 0 3px #fff,0 0 0 6px #c0c8d8,0 0 0 8px #667,0 0 16px #e8ecff}
.sh-f-f-e-legalle{animation:shReg 1.8s linear infinite;box-shadow:0 0 0 3px #fff,0 0 0 6px #ffd54a,0 0 0 9px #ff3d00,0 0 26px #ffd54a}
.sh-c-c-orange{color:#ff8a3b!important}.sh-c-c-eis{color:#8fdcff!important}.sh-c-c-minze{color:#6ff0b0!important}.sh-c-c-rosa{color:#ff7aa8!important}
.sh-c-c-gold,.sh-c-c-glut,.sh-c-c-regen,.sh-c-c-l20,.sh-c-c-l35,.sh-c-c-l70,.sh-c-c-l90,.sh-c-c-x-zucker,.sh-c-c-x-fruehling,.sh-c-c-x-spuk,.sh-c-c-x-meer{-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent!important;background-size:200% 100%}
.sh-c-c-gold{background-image:linear-gradient(90deg,#b8860b,#ffe27a,#b8860b)}
.sh-c-c-glut{background-image:linear-gradient(90deg,#ff3d00,#ffb347,#ff3d00)}
.sh-c-c-regen{background-image:linear-gradient(90deg,#f55,#fd5,#5f8,#5df,#a7f,#f55);animation:shText 4s linear infinite}
.sh-c-c-l20{background-image:linear-gradient(90deg,#9fa8ff,#fff,#c79bff,#fff,#9fa8ff);animation:shText 5s linear infinite}
.sh-c-c-l35{background-image:linear-gradient(90deg,#5ff0b8,#6aa8ff,#c06aff,#5ff0b8);animation:shText 5s linear infinite}
.sh-c-c-l70{background-image:linear-gradient(90deg,#fff,#ffd54a,#ff6aa8,#6ad4ff,#fff);animation:shText 3s linear infinite}
.sh-c-c-l90{background-image:linear-gradient(90deg,#ff3d00,#ffd54a,#fff,#ffd54a,#ff3d00);animation:shText 2.5s linear infinite}
.sh-c-c-x-zucker{background-image:linear-gradient(90deg,#e53935,#fff,#e53935,#fff,#e53935);animation:shText 4s linear infinite}
.sh-c-c-x-spuk{background-image:linear-gradient(90deg,#ff8a1f,#b57cff,#ffd9a0,#ff8a1f);animation:shText 4.5s linear infinite}
.sh-c-c-x-meer{background-image:linear-gradient(90deg,#35c9e8,#fff,#7ff0ff,#35c9e8);animation:shText 5s linear infinite}
.sh-c-c-x-fruehling{background-image:linear-gradient(90deg,#9be37a,#ffd6f0,#fff59d,#9be37a);animation:shText 5s linear infinite}
.sh-prev.hell{background-color:#e9edf5;background-image:none;color:#1a1f2b}.sh-prev.hell .sh-go.alt{color:#1a1f2b;background:rgba(0,0,0,.07);border-color:rgba(0,0,0,.25)}.sh-prev.hell small{color:#4b5568}.sh-prev .sh-ti{font:700 11px Inter,sans-serif;padding:1px 7px;border-radius:8px;border:1px solid rgba(128,128,128,.5)}.sh-pr1{display:flex;align-items:center;gap:12px;width:100%}.sh-pr2{display:flex;flex-wrap:wrap;gap:6px;width:100%}.sh-pr2 .sh-go{width:auto;padding:6px 10px;font-size:12px}.sh-kc{display:inline-flex;gap:2px}.sh-pp{width:100%;font-size:13px}.sh-pp .ok{color:#3ddc97;font-weight:800}.sh-pp .no{color:#ff8a7a;font-weight:800}.sh-pp .mut{color:#8d96a8;font-size:12px}.sh-prev{flex-wrap:wrap;position:sticky;top:-14px;z-index:5;background-color:#12151d;background-image:linear-gradient(rgba(255,255,255,.05),rgba(255,255,255,.05));box-shadow:0 8px 14px -6px rgba(0,0,0,.6);display:flex;align-items:center;gap:12px;padding:12px 14px;margin-bottom:12px;border-radius:12px;border:1px dashed rgba(255,179,71,.5)}
.sh-prev .nm{font:800 18px Inter,system-ui,sans-serif}.sh-prev small{display:block;color:#8d96a8;font-size:12px;margin-top:2px}
.sh-deal{display:flex;align-items:center;gap:10px;padding:10px 14px;margin-bottom:12px;border-radius:12px;background:linear-gradient(135deg,rgba(229,72,77,.22),rgba(255,179,71,.12));border:1px solid rgba(255,120,90,.5);font-size:14px}
.sh-it .old{text-decoration:line-through;color:#8d96a8;font-size:12px}.sh-tag{font-size:11px;font-weight:800;padding:1px 7px;border-radius:8px;background:#e5484d;color:#fff}.sh-evt{font-size:11px;font-weight:800;color:#8fdcff}
.sh-go.try{background:transparent;border:1px solid #2a3040;color:#c3c9d6;padding:6px;font-size:12px}.sh-go.try.on{border-color:#ffb347;color:#ffb347}

@keyframes shText{to{background-position:200% 0}}
#shTitel{margin-left:6px;font:700 11px/16px Inter,system-ui,sans-serif;color:#c3c9d6;padding:1px 7px;border-radius:8px;border:1px solid rgba(255,255,255,.18);white-space:nowrap}
@media(max-width:560px){#shTitel{display:none}}
.sh-btn{position:relative;display:inline-grid;place-items:center;width:40px;height:40px;border-radius:12px;border:1px solid #2a3040;background:rgba(255,255,255,.04);color:#ffb347;cursor:pointer;font-size:19px;line-height:1;vertical-align:middle;padding:0}
.sh-btn:hover{border-color:#ff6a2b;background:rgba(255,106,43,.12)}
.sh-btn i{position:absolute;right:-4px;top:-4px;width:12px;height:12px;border-radius:50%;background:#3ddc97;box-shadow:0 0 8px #3ddc97}
.sh-w{position:fixed;inset:0;z-index:2147482000;background:rgba(5,7,12,.78);display:grid;place-items:center;padding:12px;font-family:Inter,system-ui,sans-serif;color:#e8ebf2}
.sh-c{width:min(760px,100%);max-height:calc(100vh - 24px);overflow:auto;background:#12151d;border:1px solid #2a3040;border-radius:18px;padding:18px}
.sh-h{display:flex;align-items:center;gap:10px;margin-bottom:12px}.sh-h h2{margin:0;font-size:22px;flex:1}
.sh-w :focus-visible{outline:2px solid #3ddc97;outline-offset:2px}
.sh-x{width:36px;height:36px;border-radius:10px;border:1px solid #2a3040;background:rgba(255,255,255,.05);color:#e8ebf2;cursor:pointer;font-size:16px}
.sh-gl{padding:6px 12px;border-radius:10px;background:rgba(255,179,71,.12);border:1px solid rgba(255,179,71,.45);color:#ffb347;font-weight:800;white-space:nowrap}
.sh-tabs{display:flex;gap:6px;margin-bottom:14px}.sh-tabs button{flex:1;padding:9px;border-radius:10px;border:1px solid #2a3040;background:rgba(255,255,255,.04);color:#c3c9d6;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;position:relative}
.sh-tabs button.on{background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#1a0f08;border-color:transparent}
.sh-tabs button i{display:inline-block;margin-left:6px;min-width:18px;padding:0 5px;border-radius:9px;background:#3ddc97;color:#06210f;font:800 11px/18px Inter,system-ui,sans-serif;font-style:normal}
.sh-sec{margin:16px 0 8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8d96a8;font-weight:800}
.sh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:8px}
.sh-it{padding:12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center}
.sh-it.on{border-color:#3ddc97;background:rgba(61,220,151,.07)}
.sh-pv .gw-av{transition:transform .25s}.sh-it .gw-av svg *{animation-play-state:paused!important}.sh-it:hover .gw-av svg *,.sh-it:focus-within .gw-av svg *,.sh-it.pv-on .gw-av svg *{animation-play-state:running!important}.sh-it:hover .sh-pv .gw-av,.sh-it.pv-on .sh-pv .gw-av{transform:scale(1.4)}.sh-pv{height:54px;display:grid;place-items:center;font-weight:800;font-size:17px}
.sh-pv .pv-av{width:44px;height:44px;border-radius:50%;background:#1d2230;display:grid;place-items:center;font-size:22px}
.sh-it b{font-size:14px}.sh-it small{color:#8d96a8;font-size:12px}
.sh-go{width:100%;padding:8px;border-radius:9px;border:0;background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#1a0f08;font:800 13px Inter,system-ui,sans-serif;cursor:pointer}
.sh-go[disabled]{opacity:.4;cursor:not-allowed}.sh-go.alt{background:rgba(255,255,255,.08);color:#e8ebf2}.sh-go.arm{background:#e5484d;color:#fff}.sh-go.ok{background:linear-gradient(135deg,#27c46d,#6ff0b0);color:#06210f}
.sh-rw{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);margin-bottom:6px}
.sh-rw.ready{border-color:#3ddc97;background:rgba(61,220,151,.07)}.sh-rw.done{opacity:.55}
.sh-rl{flex:none;width:52px;text-align:center;font-weight:900;font-size:18px;color:#ffb347}.sh-rl small{display:block;font-size:10px;color:#8d96a8;letter-spacing:.08em}
.sh-rt{flex:1;min-width:0;font-size:13.5px;line-height:1.4}.sh-rw .sh-go{width:auto;padding:8px 14px;flex:none}
.sh-act{display:flex;gap:8px;margin-bottom:10px}.sh-act .sh-go{width:auto;flex:1}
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
      const fr = id == null || id === "" ? st().eq.rahmen : null;
      return alt.call(P, id, size, fr ? (cls ? cls + " " : "") + "sh-f-" + fr : cls);
    };
  }

  /* ---------- Fenster ---------- */
  let wrap = null, tab = "shop", arm = null;
  function vorschau(w) {
    if (w.kat === "bild") return window.GlutwerkProfil ? GlutwerkProfil.avatarHTML(w.avId, 48, "") : "";
    if (w.kat === "rahmen") return `<div class="pv-av ${"sh-f-" + w.id}">🦊</div>`;
    if (w.kat === "farbe") return `<span class="sh-c-${w.id}">${esc(L("Dein Name", "Your name"))}</span>`;
    return `<span style="padding:2px 9px;border-radius:9px;border:1px solid rgba(255,255,255,.25);font-size:13px">${esc(name(w))}</span>`;
  }
  let probe = {}, zeigVorher = false, hell = false;
  function itemHtml(w, s) {
    const hat = frei(s, w), an = w.kat === "bild" ? (window.GlutwerkProfil && GlutwerkProfil.getAvatar() === w.avId) : s.eq[w.kat] === w.id, pr = preisVon(w), halb = pr !== w.preis;
    let knopf;
    if (hat) knopf = `<button class="sh-go ${an ? "ok" : "alt"}" data-eq="${w.id}">${an ? "✓ " + esc(L("Ausgerüstet", "Equipped")) : esc(L("Ausrüsten", "Equip"))}</button>`;
    else if (w.sammler) knopf = `<button class="sh-go alt" disabled>👑 ${esc(L("Alle Shop-Rahmen sammeln", "Collect all shop frames"))}</button>`;
    else if (w.erfolge || w.legendaer) knopf = `<button class="sh-go alt" disabled style="font-size:11px;line-height:1.3">🏆 ${esc(erfolgText(w))}</button>`;
    else if (!w.preis) knopf = `<button class="sh-go alt" disabled>🔒 ${esc(L("Level", "Level"))} ${w.lv}</button>`;
    else if (glutGet() < pr) knopf = `<button class="sh-go" disabled>🔥 ${zahl(pr)}</button>`;
    else knopf = `<button class="sh-go ${arm === w.id ? "arm" : ""}" data-buy="${w.id}">${arm === w.id ? esc(L("Sicher? Nochmal tippen", "Sure? Tap again")) : "🔥 " + zahl(pr)}</button>`;
    const probeBtn = !hat && (w.preis || w.lv || w.sammler || w.erfolge || w.legendaer) ? `<button class="sh-go try${probe[w.kat] === w.id ? " on" : ""}" data-try="${w.id}">👁 ${esc(probe[w.kat] === w.id ? L("Vorschau aus", "Preview off") : L("Anprobieren", "Try on"))}</button>` : "";
    const ev = w.event ? `<span class="sh-evt">${EV[w.event].ico} ${esc(L(EV[w.event].de, EV[w.event].en))}</span>` : "";
    return `<div class="sh-it${an ? " on" : ""}"><div class="sh-pv">${vorschau(w)}</div>${ev}${w.kat === "titel" ? "" : `<b>${esc(name(w))}</b>`}${halb ? `<span><span class="sh-tag">−50%</span> <span class="old">🔥 ${zahl(w.preis)}</span></span>` : ""}${!w.preis ? `<small>${esc(w.sammler ? L("Belohnung fürs Sammeln", "Reward for collecting") : (w.erfolge || w.legendaer) ? L("Für schwere Erfolge", "For hard achievements") : L("Nur als Level-Belohnung", "Level reward only"))}</small>` : ""}${knopf}${probeBtn}</div>`;
  }
  /* Gespeicherte Anprobe-Kombis (bis zu 3, nur Kürzel, auch ohne Kauf), Preis der Anprobe */
  const KOMBI_MAX = 3;
  const kombis = () => { const k = st().kombis; return Array.isArray(k) ? k.filter(x => x && typeof x === "object").slice(0, KOMBI_MAX) : []; };
  function kombiSpeichern() {
    const k = {}; ["bild", "rahmen", "farbe", "titel"].forEach(c => { if (probe[c] && ware(probe[c])) k[c] = probe[c]; });
    if (!Object.keys(k).length) return;
    const s = st(), l = kombis(); l.push(k); s.kombis = l.slice(-KOMBI_MAX); save(s);
  }
  function kombiLaden(n) { const k = kombis()[n]; if (!k) return; probe = {}; Object.keys(k).forEach(c => { if (ware(k[c])) probe[c] = k[c]; }); zeigVorher = false; }
  function kombiLoeschen(n) { const s = st(), l = kombis(); l.splice(n, 1); s.kombis = l; save(s); }
  function probePreis() {
    const s = st(); let sum = 0, n = 0, nicht = 0;
    Object.keys(probe).forEach(c => { const w = ware(probe[c]); if (!w || frei(s, w)) return; if (w.preis > 0 && evAktiv(w)) { sum += preisVon(w); n++; } else nicht++; });
    return { sum, n, nicht };
  }
  function vorschauBox() {
    const s = st(), P = window.GlutwerkProfil, e = Object.assign({}, s.eq);
    const an = Object.keys(probe).length, zeigeProbe = an && !zeigVorher;
    if (zeigeProbe) ["rahmen", "farbe", "titel"].forEach(k => { if (probe[k]) e[k] = probe[k]; });
    const n = (P && P.getName && P.getName()) || L("Dein Name", "Your name");
    const pb = zeigeProbe && probe.bild && ware(probe.bild);
    const av = P ? P.avatarHTML(pb ? pb.avId : P.getAvatar(), 48, e.rahmen ? "sh-f-" + e.rahmen : "") : "";
    const ti = e.titel && ware(e.titel);
    const pp = probePreis(), hat = glutGet();
    const preisZeile = an && (pp.n || pp.nicht) ? `<div class="sh-pp">${pp.n ? `🔥 ${esc(L("Zusammen", "Total"))}: <b>${pp.sum.toLocaleString(LANGNOW === "en" ? "en-US" : "de-DE")}</b> · ${hat >= pp.sum ? `<span class="ok">✓ ${esc(L("reicht", "enough"))}</span>` : `<span class="no">${esc(L("dir fehlen", "you need"))} ${(pp.sum - hat).toLocaleString(LANGNOW === "en" ? "en-US" : "de-DE")}</span>`}` : ""}${pp.nicht ? ` <span class="mut">${esc(L(`(${pp.nicht} nur als Belohnung/Erfolg)`, `(${pp.nicht} reward/achievement only)`))}</span>` : ""}</div>` : "";
    const kl = kombis();
    const chips = kl.map((k, i) => `<span class="sh-kc"><button class="sh-go alt" data-kload="${i}">📌 ${esc(L("Kombi", "Set"))} ${i + 1}</button><button class="sh-go alt" data-kdel="${i}" aria-label="${esc(L("Kombi löschen", "Delete set"))}">✕</button></span>`).join("");
    const knoepfe = `${an ? `<button class="sh-go alt" data-vorher="1">${esc(zeigVorher ? L("↔ Nachher", "↔ After") : L("↔ Vorher", "↔ Before"))}</button>` : ""}<button class="sh-go alt" data-hell="1" title="${esc(L("Hintergrund hell/dunkel", "Light/dark background"))}">${hell ? "🌙" : "☀️"}</button>${an && kl.length < KOMBI_MAX ? `<button class="sh-go alt" data-ksave="1">💾 ${esc(L("Kombi speichern", "Save set"))}</button>` : ""}${an ? `<button class="sh-go alt" data-tryoff="1">${esc(L("Zurücksetzen", "Reset"))}</button>` : ""}`;
    return `<div class="sh-prev${hell ? " hell" : ""}"><div class="sh-pr1">${av}<div style="flex:1;min-width:0"><span class="nm${e.farbe ? " sh-c-" + e.farbe : ""}">${esc(n)}</span>${ti ? ` <span class="sh-ti">${esc(name(ti))}</span>` : ""}<small>${esc(an ? (zeigVorher ? L("Vorher: So siehst du jetzt aus.", "Before: this is how you look now.") : L("Nachher: So sähst du aus.", "After: this is how you'd look.")) : L("Tippe bei einem Stück auf „Anprobieren“, um es an dir zu sehen.", "Tap “Try on” on any item to see it on you."))}</small></div></div>${preisZeile}<div class="sh-pr2">${knoepfe}${chips}</div></div>`;
  }
  function shopHtml() {
    const s = st(), w = wochenAngebot(), aw = ware(w.id);
    const tage = Math.max(1, Math.ceil((w.bis - new Date()) / 864e5));
    const deal = `<div class="sh-deal"><span style="font-size:24px">🏷️</span><div style="flex:1"><b>${esc(L("Angebot der Woche", "Deal of the week"))}: ${esc(name(aw))}</b> <span class="sh-tag">−50%</span><br><small style="color:#c3c9d6">${esc(L(`Noch ${tage} Tag(e). Ab Montag gibt es ein neues Angebot.`, `${tage} day(s) left. A new deal starts on Monday.`))}</small></div></div>`;
    return vorschauBox() + deal + KATS.map(k => `<div class="sh-sec">${esc(L(k.de, k.en))}</div><div class="sh-grid">${ALLE.filter(x => x.kat === k.k).filter(x => !x.weg || frei(s, x)).filter(x => (x.preis || x.lv || x.sammler || x.erfolge || x.legendaer) && (!x.event || evAktiv(x) || frei(s, x)) ).filter(x => x.preis || frei(s, x) || x.lv || x.sammler || x.erfolge || x.legendaer).map(x => itemHtml(x, s)).join("")}</div>`).join("") +
      `<div class="sh-note">${esc(L("Die Kosmetik siehst du bei dir und deine Freunde in der Freundesliste (es werden nur die drei ausgerüsteten Stück-Namen als Kürzel an den Server geschickt). Kaufen kostet Glut und lässt sich nicht rückgängig machen. Event-Stücke gibt es nur zur Event-Zeit, gekauft bleiben sie für immer. Einige Stücke bekommst du nur über Level-Belohnungen.", "You see your cosmetics yourself, and your friends see them in the friends list (only the short ids of your three equipped pieces are sent to the server). Buying costs Glut and can't be undone. Event pieces are only sold during the event, but stay yours forever. Some pieces can only be earned through level rewards."))}</div>`;
  }
  function meineHtml() {
    const s = st();
    const kats = KATS.map(k => { const l = ALLE.filter(x => x.kat === k.k && frei(s, x)); return `<div class="sh-sec">${esc(L(k.de, k.en))} · ${l.length}</div>` + (l.length ? `<div class="sh-grid">${l.map(x => itemHtml(x, s)).join("")}</div>` : `<div class="sh-note" style="margin:0">${esc(L("Noch nichts. Schau im Shop oder bei den Belohnungen vorbei.", "Nothing yet. Check the shop or the rewards."))}</div>`); }).join("");
    const gesamt = ALLE.filter(x => x.preis || x.lv || x.sammler || x.erfolge || x.legendaer).length;
    return vorschauBox() + `<div class="sh-act"><button class="sh-go" data-zufall="1">🎲 ${esc(L("Zufällige Kombination", "Random combo"))}</button><button class="sh-go alt" data-nackt="1">${esc(L("Alles abnehmen", "Take everything off"))}</button></div><div class="sh-note" style="margin:0 0 4px">${esc(L(`Du besitzt ${s.own.length} von ${gesamt} Stücken.`, `You own ${s.own.length} of ${gesamt} pieces.`))}</div>` + kats;
  }
  function zufall() {
    const s = st();
    KATS.filter(k => k.k !== "bild").forEach(k => { const l = ALLE.filter(x => x.kat === k.k && frei(s, x)); if (l.length) s.eq[k.k] = l[Math.floor(Math.random() * l.length)].id; });
    save(s); wende(); sync(); event();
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
    /* Fokus merken: Knopf wird nach dem Neuzeichnen über sein data-Attribut wiedergefunden */
    let fk = null; const ae = document.activeElement;
    if (ae && ae !== document.body && wrap.contains(ae) && ae.dataset && !ae.classList.contains("sh-x")) {
      const k = Object.keys(ae.dataset)[0]; if (k) fk = { k, v: ae.dataset[k], t: tab };
    }
    body.innerHTML =tab === "shop" ? shopHtml() : tab === "mine" ? meineHtml() : rewardHtml();
    wrap.querySelector(".sh-gl").textContent = "🔥 " + zahl(glutGet());
    const o = offen();
    wrap.querySelectorAll(".sh-tabs button").forEach(b => { b.classList.toggle("on", b.dataset.t === tab); });
    const rb = wrap.querySelector('[data-t="rw"]'); rb.innerHTML = esc(L("Level-Belohnungen", "Level rewards")) + (o ? `<i>${o}</i>` : "");
    wrap.querySelector(".sh-c").scrollTop = sc;
    if (fk) {
      try {
        const bs = [...wrap.querySelectorAll("button")].filter(b => !b.disabled);
        const ziel = bs.find(b => b.dataset[fk.k] === fk.v)
          || bs.find(b => !b.classList.contains("sh-x") && Object.values(b.dataset).includes(fk.v))
          || wrap.querySelector('.sh-tabs button[data-t="' + tab + '"]');
        if (ziel) ziel.focus({ preventScroll: true });
      } catch (e) {}
    }
  }
  function open(welcher) {
    if (wrap) return;
    css(); tab = welcher === "rw" ? "rw" : welcher === "mine" ? "mine" : "shop"; arm = null; probe = {};
    wrap = document.createElement("div"); wrap.className = "sh-w"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true");
    wrap.innerHTML = `<div class="sh-c"><div class="sh-h"><h2>🛍️ ${esc(L("Glut-Shop", "Glut shop"))}</h2><span class="sh-gl"></span><button class="sh-x" type="button" aria-label="${esc(L("Schließen", "Close"))}">✕</button></div>
      <div class="sh-tabs"><button type="button" data-t="shop">${esc(L("Shop", "Shop"))}</button><button type="button" data-t="mine">${esc(L("Meine Sachen", "My items"))}</button><button type="button" data-t="rw"></button></div><div class="sh-body"></div></div>`;
    document.body.appendChild(wrap);
    wrap.setAttribute("aria-label", L("Glut-Shop", "Glut shop"));
    const vorher = document.activeElement;
    const zu = () => { document.removeEventListener("keydown", onKey, true); wrap.remove(); wrap = null; try { if (vorher && vorher.focus && document.contains(vorher)) vorher.focus({ preventScroll: true }); } catch (e) {} };
    const onKey = e => {
      if (e.key === "Escape") { e.stopPropagation(); zu(); return; }
      if (e.key !== "Tab" || !wrap) return;
      const l = [...wrap.querySelectorAll("button:not([disabled]),input:not([disabled]),a[href]")].filter(x => x.offsetParent !== null); if (!l.length) return;
      const f = l[0], z = l[l.length - 1];
      if (!wrap.contains(document.activeElement)) { e.preventDefault(); f.focus(); }
      else if (e.shiftKey && document.activeElement === f) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); f.focus(); }
    };
    document.addEventListener("keydown", onKey, true);
    wrap.querySelector(".sh-x").onclick = zu;
    try { wrap.querySelector(".sh-x").focus({ preventScroll: true }); } catch (e) {}
    wrap.addEventListener("mousedown", e => { if (e.target === wrap) zu(); });
    wrap.addEventListener("click", e => {
      const t = e.target.closest("button"); if (!t || t.disabled) return;
      if (t.dataset.t) { tab = t.dataset.t; arm = null; render(); return; }
      if (t.dataset.buy) { if (arm === t.dataset.buy) { arm = null; kaufen(t.dataset.buy); } else { arm = t.dataset.buy; render(); } return; }
      if (t.dataset.try) { const w = ware(t.dataset.try); if (probe[w.kat] === w.id) delete probe[w.kat]; else probe[w.kat] = w.id; zeigVorher = false; render(); return; }
      if (t.dataset.zufall) { zufall(); return; }
      if (t.dataset.nackt) { const s = st(); s.eq = {}; save(s); wende(); sync(); event(); return; }
      if (t.dataset.tryoff) { probe = {}; zeigVorher = false; render(); return; }
      if (t.dataset.vorher) { zeigVorher = !zeigVorher; render(); return; }
      if (t.dataset.hell) { hell = !hell; render(); return; }
      if (t.dataset.ksave) { kombiSpeichern(); render(); return; }
      if (t.dataset.kload) { kombiLaden(+t.dataset.kload); render(); return; }
      if (t.dataset.kdel) { kombiLoeschen(+t.dataset.kdel); render(); return; }
      if (t.dataset.eq) { ausruesten(t.dataset.eq); return; }
      if (t.dataset.claim) abholen(+t.dataset.claim);
    });
    render();
  }
  window.addEventListener("glutwerk-level", () => { erfolgRahmen(); badge(); render(); });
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
    sammler(); erfolgRahmen(); badge(); wende();
    try { if (!sessionStorage.getItem("glutwerk-kossync")) { sessionStorage.setItem("glutwerk-kossync", "1"); setTimeout(sync, 7000); } } catch (e) {}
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
  /* ---------- Hilfen für Spiele (Bestenlisten, Mehrspieler) ---------- */
  const kid = v => (typeof v === "string" && /^[a-z0-9-]{1,20}$/.test(v) ? v : "");
  const kosMeine = () => { const e = st().eq; return { rahmen: kid(e.rahmen), farbe: kid(e.farbe), titel: kid(e.titel) }; };
  const kosAvatar = (avatarId, kos, size) => { css(); const P = window.GlutwerkProfil; if (!P) return ""; const r = kos && kid(kos.rahmen || kos); return P.avatarHTML(avatarId || P.getAvatar(), size || 28, r ? "sh-f-" + r : ""); };
  const kosName = (nm, kos) => { css(); const f = kos && kid(kos.farbe); return `<span class="${f ? "sh-c-" + f : ""}">${esc(nm)}</span>`; };
  window.GlutwerkShop = { kosMeine, kosAvatar, kosName, kosCss: css, erfolgRahmen, open, wochenAngebot, preisVon, sammler, st, kaufen, abholen, offen, RAHMEN, FARBEN, TITEL, BELOHNUNGEN };
})();
/* Touch: Antippen einer Karte spielt die Animation der Vorschau ab */
document.addEventListener("click", e => { const c = e.target.closest && e.target.closest(".sh-it"); if (c && !e.target.closest("button")) c.classList.toggle("pv-on"); });
