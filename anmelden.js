/* =========================================================
   GLUTWERK · Anmelden auf mehreren Geräten (Testphase: nur Beta/Admin)
   Wird auf allen Tabs nach einstellungen.js geladen.

   - Ein Konto kann ein Passwort beim Server bekommen. Danach reichen Name + Passwort, um auf jedem Gerät weiterzuspielen.
   - Angemeldete Geräte teilen sich dieselbe Konto-ID (glutwerk-device), deshalb kommen Freunde, Nachrichten und Tags von selbst mit.
   - Abgeglichen werden alle Konto-Schlüssel (PREFIXES ohne KEEP aus einstellungen.js) und die Chronicles-Spielstände (IndexedDB, "idb:…").
   - Stand je Konto in "glutwerk-accsync-<Konto-ID>": { t: Sitzung, rev, b: { schluessel: [fassung, grundlage] }, alt }.
     "grundlage" ist bei zusammenführbaren Schlüsseln (ZUSAMMEN) der ganze letzte gemeinsame Wert, sonst nur eine Prüfsumme.
   - Haben zwei Geräte denselben Schlüssel geändert: Glut, Karten, Erfolge usw. werden zusammengerechnet, bei Spielständen wird gefragt.
   - Übernommen wird nur beim Laden der Seite (vor dem Tagesbonus, siehe profil.js „freigeben“) oder auf Knopfdruck, nie mitten im Spiel.
   ========================================================= */
(function () {
  const P = window.GlutwerkProfil, E = window.GlutwerkEinst;
  if (!P || !E || !E.konten) return;
  const DB_URL = "https://fqidanxjcwdpjdtngimu.supabase.co";
  const DB_KEY = "sb_publishable_BSiWVUEtRP2hE6RL77pI8Q_J57eHlaj";
  const K = E.konten, L = E.L, esc = K.esc;
  const UUID = /^[0-9a-f-]{36}$/i, SYNC = "glutwerk-accsync-", TEST = "glutwerk-acctest", NM = "glutwerk-accname", VORHER = "glutwerk-accvorher";
  const MAX = 1400000, PW_MIN = 8;
  /* Nur für dieses Gerät, wird nie abgeglichen */
  const NIE = ["glutwerk-device", "glutwerk-lvsync", "glutwerk-kossync", "glutwerk-fb-last", "glutwerk-tracked", "ld_mp_dev"];

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  const dev = () => get("glutwerk-device") || "";
  const metaGet = id => { try { const m = JSON.parse(get(SYNC + (id || dev()))); return m && m.t ? m : null; } catch (e) { return null; } };
  /* Auch nach dem Abmelden durch ein anderes Gerät bleibt "b" liegen, damit beim Neu-Anmelden nichts doppelt gezählt wird */
  const metaRoh = id => { try { return JSON.parse(get(SYNC + id)) || {}; } catch (e) { return {}; } };
  const metaSet = (id, m) => set(SYNC + id, m ? JSON.stringify(m) : null);
  function rpc(fn, body, keepalive) {
    return fetch(`${DB_URL}/rest/v1/rpc/${fn}`, { method: "POST", keepalive: !!keepalive, headers: { "Content-Type": "application/json", apikey: DB_KEY, Authorization: "Bearer " + DB_KEY }, body: JSON.stringify(body) })
      .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }
  const NETZ = () => new Error(L("Keine Verbindung. Bitte später nochmal versuchen.", "No connection. Please try again later."));
  function fehlerText(r) {
    return ({
      falsch: L("Name oder Passwort stimmt nicht.", "Name or password is wrong."),
      gesperrt: L(`Zu viele Versuche. Bitte warte ${r.minuten || 15} Minuten.`, `Too many attempts. Please wait ${r.minuten || 15} minutes.`),
      pw_laenge: L(`Das Passwort braucht mindestens ${PW_MIN} Zeichen und darf nicht zu lang sein.`, `The password needs at least ${PW_MIN} characters and must not be too long.`),
      vorhanden: L("Dieses Konto hat schon ein Passwort. Melde dich damit an.", "This account already has a password. Sign in with it."),
      test: L("Die Anmeldung ist noch in der Testphase.", "Sign-in is still being tested."),
      kein_konto: L("Dein Konto ist noch nicht beim Server. Lade die Seite neu und versuch es nochmal.", "Your account isn't on the server yet. Reload the page and try again."),
      code: L("Name oder Code stimmt nicht, oder der Code ist abgelaufen.", "Name or code is wrong, or the code has expired."),
      abgemeldet: L("Dieses Gerät wurde abgemeldet. Bitte melde dich neu an.", "This device was signed out. Please sign in again."),
    })[r.fehler] || L("Das hat nicht geklappt.", "That didn't work.");
  }
  async function ruf(fn, body) { let r; try { r = await rpc(fn, body); } catch (e) { throw NETZ(); } if (r && r.fehler) { const e = new Error(fehlerText(r)); e.code = r.fehler; throw e; } return r; }
  function geraet() {
    const u = navigator.userAgent, os = /Android/.test(u) ? "Android" : /iPhone|iPad/.test(u) ? "iPhone/iPad" : /Windows/.test(u) ? "Windows" : /Mac/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux" : "";
    const br = /Edg\//.test(u) ? "Edge" : /OPR\//.test(u) ? "Opera" : /Firefox\//.test(u) ? "Firefox" : /Chrome\//.test(u) ? "Chrome" : /Safari\//.test(u) ? "Safari" : "Browser";
    return (os.replace("/", "-") + " · " + br).slice(0, 40);
  }

  /* ---------- Testphase: wer sieht die Anmeldung? ---------- */
  if (/[?&]konto=test\b/.test(location.search)) { set(TEST, "1"); try { const u = new URL(location.href); u.searchParams.delete("konto"); history.replaceState(null, "", u); } catch (e) {} }
  const tags = () => { try { return JSON.parse(get("glutwerk-tags") || "[]") || []; } catch (e) { return []; } };
  const sichtbar = () => get(TEST) === "1" || !!metaGet() || tags().some(t => t === "beta" || t === "admin");

  /* ---------- Zusammenführen: g = letzter gemeinsamer Wert (oder null), a = dieses Gerät, b = Konto ---------- */
  const js = s => { try { return s == null ? null : JSON.parse(s); } catch (e) { return null; } };
  const obj = x => x && typeof x === "object" && !Array.isArray(x);
  const prim = x => x === null || typeof x !== "object";
  const gleich = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const num = x => (typeof x === "number" && isFinite(x) ? x : 0);
  const plus = (g, a, b) => Math.max(0, num(b) + num(a) - num(g));
  /* art: "plus" = Zahlen zusammenrechnen, "max" = der größere Wert zählt */
  function mix(g, a, b, art) {
    if (a === undefined) return b; if (b === undefined) return a;
    if (gleich(a, b) && (art === "max" || (prim(a) && typeof a !== "number"))) return a;   // gleiche Zahlen können zwei Änderungen sein (beide −200)
    if (typeof a === "number" && typeof b === "number") return art === "max" ? Math.max(a, b) : plus(g, a, b);
    if (typeof a === "boolean" && typeof b === "boolean") return a || b;
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.every(prim) && b.every(prim)) return [...new Set([...b, ...a])];
      return gleich(a, g) ? b : a;
    }
    if (obj(a) && obj(b)) { const r = {}; new Set([...Object.keys(b), ...Object.keys(a)]).forEach(k => { r[k] = mix(obj(g) ? g[k] : undefined, a[k], b[k], art); }); return r; }
    if (typeof a === "string" && typeof b === "string" && art === "max") return a > b ? a : b;
    return gleich(a, g) ? b : a;
  }
  const mixJson = art => (g, a, b) => { const x = js(a), y = js(b); if (!obj(x)) return b; if (!obj(y)) return a; return JSON.stringify(mix(js(g), x, y, art)); };
  const zahl = (g, a, b) => String(Math.max(0, (parseInt(b, 10) || 0) + (parseInt(a, 10) || 0) - (parseInt(g, 10) || 0)));
  const groesser = (g, a, b) => { const x = +a, y = +b; return isFinite(x) && isFinite(y) ? String(Math.max(x, y)) : (a > b ? a : b); };
  const wahl = (g, a, b) => (g == null || a === g ? b : a);   // selbst geändert: dieses Gerät, sonst das Konto
  const ZUSAMMEN = [
    [/^glutwerk-(glut|staub|duell-siege)$/, zahl],
    [/^glutwerk-duell-\d/, groesser], [/^glutwerk-freepack$/, groesser],
    [/^glutwerk-(cards|geschenkpacks|event-stats|duell-besiegt)$/, mixJson("plus")],
    [/^glutwerk-event-/, mixJson("max")], [/^glutwerk-seen$/, mixJson("max")],
    [/^glutwerk-erfolge$/, (g, a, b) => { const x = js(a) || {}, y = js(b) || {}, r = Object.assign({}, x, y); Object.keys(x).forEach(k => { if (y[k] && typeof x[k] === "number" && typeof y[k] === "number") r[k] = Math.min(x[k], y[k]); }); return JSON.stringify(r); }],
    [/^glutwerk-stats$/, (g, a, b) => { const x = js(a), y = js(b), z = js(g); if (!obj(x)) return b; if (!obj(y)) return a; const r = Object.assign({}, y, x); r.seit = [x.seit, y.seit].filter(Boolean).sort()[0]; r.j = mix(z && z.j, x.j || {}, y.j || {}, "plus"); return JSON.stringify(r); }],
    [/^glutwerk-level$/, (g, a, b) => {
      const x = js(a), y = js(b), z = js(g) || {}; if (!obj(x)) return b; if (!obj(y)) return a;
      const r = Object.assign({}, y, x); r.xp = plus(z.xp, x.xp, y.xp); r.lv = Math.max(num(x.lv), num(y.lv));
      ["dz", "dq"].forEach(k => { const p = x[k], q = y[k]; if (obj(p) && obj(q)) r[k] = String(p.d || "") === String(q.d || "") ? mix(null, p, q, "max") : (String(p.d || "") > String(q.d || "") ? p : q); else r[k] = p || q; if (r[k] === undefined) delete r[k]; });
      const lg = {}; [...(y.log || []), ...(x.log || [])].forEach(e => { if (e && (!lg[e.lv] || e.t < lg[e.lv].t)) lg[e.lv] = e; }); r.log = Object.values(lg).sort((p, q) => p.lv - q.lv).slice(-12);
      return JSON.stringify(r);
    }],
    [/^glutwerk-glut-state$/, (g, a, b) => {
      const x = js(a), y = js(b); if (!obj(x)) return b; if (!obj(y)) return a;
      const r = mix(null, x, y, "max"), neu = String(x.login || "") > String(y.login || "") ? x : y;
      if (String(x.login || "") !== String(y.login || "")) r.streak = neu.streak;
      if (String(x.minDay || "") !== String(y.minDay || "")) r.minGlut = (String(x.minDay || "") > String(y.minDay || "") ? x : y).minGlut;
      return JSON.stringify(r);
    }],
    [/^glutwerk-shop$/, (g, a, b) => {
      const x = js(a), y = js(b), z = js(g); if (!obj(x)) return b; if (!obj(y)) return a;
      const r = mix(z, x, y, "max"), eig = k => (z && !gleich(x[k], z[k]) ? x[k] : y[k] !== undefined ? y[k] : x[k]);
      ["eq", "kombis"].forEach(k => { r[k] = eig(k); if (r[k] === undefined) delete r[k]; });
      return JSON.stringify(r);
    }],
    [/^glutwerk-decks$/, (g, a, b) => {
      const x = js(a), y = js(b), z = js(g); if (!obj(x) || !Array.isArray(x.liste)) return b; if (!obj(y) || !Array.isArray(y.liste)) return a;
      const alt = z && Array.isArray(z.liste) ? z.liste : null, liste = y.liste.map(d => d);
      x.liste.forEach(d => {
        const i = liste.findIndex(q => q.id === d.id), v = alt && alt.find(q => q.id === d.id);
        if (i < 0) { if (!v || !gleich(v, d)) liste.push(d); return; }                 // im Konto gelöscht und hier unverändert: bleibt gelöscht
        if (gleich(liste[i], d)) return;
        if (alt) { if (!v || !gleich(v, d)) liste[i] = d; }
        else if ((d.karten || []).length) liste.push(Object.assign({}, d, { id: "z" + Math.random().toString(36).slice(2, 8) }));
      });
      const weg = alt ? alt.filter(d => !x.liste.some(q => q.id === d.id) && gleich(d, y.liste.find(q => q.id === d.id))).map(d => d.id) : [];
      const l2 = liste.filter(d => !weg.includes(d.id)), akt = z && x.aktiv !== z.aktiv ? x.aktiv : y.aktiv;
      return JSON.stringify(Object.assign({}, y, { liste: l2.length ? l2 : liste, aktiv: akt }));
    }],
    [/^glutwerk-/, wahl],
  ];
  const mischer = k => { if (P.NAME_KEYS.includes(k)) return wahl; const z = ZUSAMMEN.find(x => x[0].test(k)); return z ? z[1] : null; };
  function pruef(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return "#" + s.length.toString(36) + "." + (a >>> 0).toString(36) + (b >>> 0).toString(36); }
  const grund = (k, v) => (v === null ? null : mischer(k) ? v : pruef(v));

  const SPIEL = [[/^idb:chronicles|^cotf|^chronicles/, "Chronicles"], [/^kiko|^td_|^rd_/, null], [/^ld_/, "Letzter Dreh"], [/^ameisenbau/, "Ameisenbau"], [/^kammerwerk/, "Kammerwerk"], [/^thyrv/, "Foxys Welt"], [/^shardfall/, "Shardfall"], [/^klarwasser/, "Klarwasser"], [/^mondschein/, "Mondschein-Theater"], [/^kriminacht/, "Kriminacht"], [/^funkenflug/, "Funkenflug"], [/^rummelgrab/, "Rummelgrab"], [/^kiko/, "Kiko Hüpft"]];
  const spielVon = k => { const s = SPIEL.find(x => x[1] && x[0].test(k)); return s ? s[1] : k.split(/[-_.:]/)[0]; };

  /* Spielstände, in denen erst der Name steht (setName schreibt ihn überall hinein), sind keine echten Spielstände: "hier" / "konto" = dort ist nichts drin */
  function nurName(k, hier, konto) {
    const n = P.NAME_JSON_KEYS.find(x => x[0] === k); if (!n) return null;
    const ohne = t => { const o = Object.assign({}, js(t) || {}); delete o[n[1]]; return JSON.stringify(o); }, a = ohne(hier), b = ohne(konto);
    return a === "{}" || a === b ? "hier" : b === "{}" ? "konto" : null;
  }

  /* ---------- Chronicles (IndexedDB) ---------- */
  const IDB = "chronicles_of_the_forgotten", PLAETZE = ["auto", "slot1", "slot2", "slot3"], IK = "idb:chronicles:";
  const einzeln = () => { const m = K.metaGet(); return !m || m.list.length < 2; };   // der Chronicles-Stand gilt für alle Konten eines Geräts: bei mehreren nicht mischen
  function idbAuf() {
    return new Promise((res, rej) => {
      const r = indexedDB.open(IDB, 1);
      r.onupgradeneeded = () => { ["saves", "meta"].forEach(s => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); }); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error("blocked")); setTimeout(() => rej(new Error("timeout")), 2000);
    });
  }
  async function idbLesen() {
    if (indexedDB.databases) { const l = await indexedDB.databases(); if (!l.some(d => d.name === IDB)) return {}; }
    const db = await idbAuf(), o = {};
    try {
      await Promise.all(PLAETZE.map(p => new Promise((res, rej) => { const q = db.transaction("saves").objectStore("saves").get(p); q.onsuccess = () => { if (q.result) o[IK + p] = JSON.stringify(q.result); res(); }; q.onerror = () => rej(q.error); })));
    } finally { db.close(); }
    return o;
  }
  async function idbSetzen(liste) {
    if (!liste.length) return;
    const db = await idbAuf();
    try { await new Promise((res, rej) => { const t = db.transaction("saves", "readwrite"), s = t.objectStore("saves"); liste.forEach(([k, v]) => { const p = k.slice(IK.length); if (!PLAETZE.includes(p)) return; if (v === null) s.delete(p); else s.put(JSON.parse(v), p); }); t.oncomplete = res; t.onerror = t.onabort = () => rej(t.error); }); }
    finally { db.close(); }
  }

  const erlaubt = k => K.isOwn(k) && !E.KEEP.includes(k) && !NIE.includes(k);
  let zuGross = [];
  async function lesen() {
    const o = {}; zuGross = [];
    K.ownKeys().filter(erlaubt).forEach(k => { const v = get(k); if (v !== null) o[k] = v; });
    let idb = false;
    if (einzeln()) { try { Object.assign(o, await idbLesen()); idb = true; } catch (e) {} }
    Object.keys(o).forEach(k => { if (o[k].length > MAX) zuGross.push(k); });
    return { o, idb };
  }

  /* ---------- Abgleich ---------- */
  let zustand = "ok", neues = false, letzter = 0;
  const melde = z => { zustand = z; try { window.dispatchEvent(new CustomEvent("glutwerk-login")); } catch (e) {} };
  const sperre = fn => (navigator.locks ? navigator.locks.request("glutwerk-sync", fn) : fn());

  /* Eine Runde. opt.anwenden: Änderungen anderer Geräte übernehmen. Ergebnis { angewendet:[schlüssel], offen, wartet } */
  async function runde(opt) {
    const id = dev(), m = metaGet(id);
    if (!m) return null;
    const { o: ist, idb } = await lesen();
    const kennt = k => m.b[k];
    const mitmachen = k => (k.startsWith("idb:") ? idb : true) && !zuGross.includes(k);
    const alle = [];
    Object.keys(ist).filter(mitmachen).forEach(k => { const b = kennt(k); if (!b || b[1] !== grund(k, ist[k])) alle.push(k); });
    Object.keys(m.b).filter(k => mitmachen(k) && !(k in ist) && m.b[k][1] !== null).forEach(k => alle.push(k));
    if (opt.nurSenden && !alle.length) return { angewendet: [], offen: 0 };
    /* in Paketen bis ~1,5 MB / 400 Schlüssel */
    const teil = []; let gr = 0;
    for (const k of alle) { const l = (ist[k] || "").length + k.length; if (teil.length && (gr + l > MAX || teil.length >= 400)) break; teil.push(k); gr += l; }
    if (opt.keepalive && gr > 55000) opt.keepalive = false;
    const r = await rpc("glutwerk_stand_sync", { p_token: m.t, p_rev: m.rev || 0, p_nur_senden: !!opt.nurSenden, p_neu: teil.map(k => ({ k, v: k in ist ? ist[k] : null, b: kennt(k) ? kennt(k)[0] : 0 })) }, opt.keepalive);
    if (window.__gwGone || dev() !== id) return null;      // inzwischen Konto gewechselt oder Seite geht
    if (r.fehler === "abgemeldet") { metaSet(id, Object.assign(m, { t: "" })); melde("abgemeldet"); return { abgemeldet: true, angewendet: [], offen: 0 }; }
    if (r.fehler) throw new Error(r.fehler + (r.k ? " " + r.k : ""));
    Object.entries(r.ok || {}).forEach(([k, rev]) => { m.b[k] = [rev, grund(k, k in ist ? ist[k] : null)]; });

    const setzen = {}, frage = {};
    let kommt = 0;
    (r.zeilen || []).forEach(z => {
      if (!(erlaubt(z.k) || (z.k.startsWith(IK) && idb))) return;
      const b = kennt(z.k); if (b && b[0] === z.rev) return;
      const hier = z.k in ist ? ist[z.k] : null, dreckig = alle.includes(z.k) && !(r.ok && z.k in r.ok);
      if (hier === z.v && !(dreckig && mischer(z.k))) { m.b[z.k] = [z.rev, grund(z.k, z.v)]; return; }
      kommt++;
      if (!opt.anwenden) return;
      if (!dreckig) { setzen[z.k] = [z.v, z]; return; }
      const mi = mischer(z.k);
      if (mi) {
        let v; const basis = b ? b[1] : null;
        if (z.v === null) v = b && b[1] !== null ? null : hier; else if (hier === null) v = b ? null : z.v; else v = mi(basis, hier, z.v);
        setzen[z.k] = [v, z]; return;
      }
      if (hier === null && !b) { setzen[z.k] = [z.v, z]; return; }
      const leer = nurName(z.k, hier, z.v); if (leer) { setzen[z.k] = [leer === "hier" ? z.v : hier, z]; return; }
      const s = spielVon(z.k); (frage[s] = frage[s] || []).push(z);
    });
    if (Object.keys(frage).length) {
      const w = await fragen(frage);
      if (!w || window.__gwGone || dev() !== id) return null;
      Object.entries(frage).forEach(([s, zz]) => zz.forEach(z => { setzen[z.k] = [w[s] === "konto" ? z.v : (z.k in ist ? ist[z.k] : null), z]; }));
    }
    const angewendet = [], jetztIdb = [];
    let verschoben = 0;
    const still = window.__gwSilent; window.__gwSilent = true;   // zählt nicht als Verdienst
    try {
      for (const [k, [v, z]] of Object.entries(setzen)) {
        const hier = k in ist ? ist[k] : null;
        if (k.startsWith("idb:")) { if (v !== hier) jetztIdb.push([k, v]); m.b[k] = [z.rev, grund(k, z.v)]; continue; }
        if (get(k) !== hier) { verschoben++; continue; }         // hat sich gerade geändert: nächste Runde
        if (v !== hier) { if (!set(k, v)) throw new Error("voll"); angewendet.push(k); if (k === "glutwerk-name") set(NM, v); }
        m.b[k] = [z.rev, grund(k, z.v)];
      }
      if (jetztIdb.length) { await idbSetzen(jetztIdb); jetztIdb.forEach(x => angewendet.push(x[0])); }
      if (opt.anwenden && !verschoben) m.rev = r.rev;
    } finally {
      window.__gwSilent = still;
      if (dev() === id && !window.__gwGone && !metaSet(id, m)) throw new Error("voll");
    }
    const offen = alle.length - teil.length + verschoben + Object.entries(setzen).filter(([k, [v, z]]) => v !== z.v).length;
    return { angewendet, offen, wartet: !opt.anwenden && !opt.nurSenden ? kommt : 0 };
  }

  let laeuft = null;
  function sync(opt) {
    opt = opt || {};
    if (laeuft) return laeuft.then(() => sync(opt));
    if (!metaGet() || window.__gwGone) return Promise.resolve(null);
    laeuft = sperre(async () => {
      const alles = []; let fertig = false, r = null;
      melde("laedt");
      try {
        for (let i = 0; i < 8; i++) {
          r = await runde(Object.assign({}, opt));
          if (!r) return null;
          alles.push(...r.angewendet);
          if (r.abgemeldet) return r;
          if (!r.offen) { fertig = true; break; }
        }
        letzter = Date.now();
        if (r && r.wartet) neues = true; else if (opt.anwenden) neues = false;
        melde(zuGross.length ? "gross" : "ok");
        if (fertig && opt.anwenden) await altesKontoWeg();
        return { angewendet: alles, fertig };
      } catch (e) { console.warn("Glutwerk-Abgleich:", e); melde(e.message === "voll" ? "voll" : "offline"); return { angewendet: alles, fertig: false, fehler: e }; }
    }).finally(() => { laeuft = null; });
    return laeuft;
  }
  /* Nach dem Zusammenlegen: das alte Konto dieses Geräts beim Server löschen (gibt den Namen frei) */
  async function altesKontoWeg() {
    const id = dev(), m = metaGet(id);
    if (!m || !m.alt || m.alt === id) return;
    await rpcLeer("glutwerk_konto_loeschen", { p_device: m.alt }); const n = metaGet(id); if (n) { delete n.alt; metaSet(id, n); }
  }
  function rpcLeer(fn, body) { return fetch(`${DB_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: { "Content-Type": "application/json", apikey: DB_KEY, Authorization: "Bearer " + DB_KEY }, body: JSON.stringify(body) }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); }); }

  /* Übernommenes sichtbar machen: neu laden, außer es betrifft nur stille Zähler */
  const STILL = ["glutwerk-stats", "glutwerk-seen", "glutwerk-level", "glutwerk-erfolge"];
  function zeigen(liste) {
    if (!liste.length) return false;
    if (liste.every(k => STILL.includes(k))) { liste.forEach(k => { try { window.dispatchEvent(new StorageEvent("storage", { key: k, newValue: get(k) })); } catch (e) {} }); return false; }
    let z = {}; try { z = JSON.parse(sessionStorage.getItem("gw-login-neu") || "{}"); } catch (e) {}
    const n = Date.now() - (z.t || 0) < 20000 ? (z.n || 0) + 1 : 1;
    if (n > 3) return false;                               // nie in einer Schleife neu laden
    try { sessionStorage.setItem("gw-login-neu", JSON.stringify({ t: Date.now(), n })); } catch (e) {}
    window.__gwGone = true; location.reload(); return true;
  }

  /* ---------- Fenster: zwei verschiedene Spielstände ---------- */
  function fragen(gruppen) {
    window.__gwLoginFrage = true;
    return new Promise(res => {
      K.addCss(); anCss();
      const w = document.createElement("div"); w.className = "ge-cw"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", L("Spielstand wählen", "Choose a save"));
      const wahlen = {}; Object.keys(gruppen).forEach(s => { wahlen[s] = "konto"; });
      const zeit = t => { try { return new Date(t).toLocaleString(window.EN ? "en-US" : "de-DE", { dateStyle: "short", timeStyle: "short" }); } catch (e) { return ""; } };
      w.innerHTML = `<div class="ge-c gw-neutral"><h2>${L("Welcher Spielstand?", "Which save?")}</h2><p class="an-p">${L("Diese Spiele hast du auf zwei Geräten gespielt. Wähle, welcher Stand weitergehen soll. Glut, Karten und Erfolge werden immer zusammengerechnet.", "You played these games on two devices. Choose which save to continue. Glut, cards and achievements are always combined.")}</p>
        ${Object.entries(gruppen).map(([s, zz]) => { const n = zz.reduce((a, b) => (a.zeit > b.zeit ? a : b)); return `<div class="an-w"><b>${esc(s)}</b><div class="ge-row"><button type="button" class="ge-b on" data-s="${esc(s)}" data-w="konto" aria-pressed="true">☁ ${L("Aus dem Konto", "From the account")}<small>${esc([n.geraet, zeit(n.zeit)].filter(Boolean).join(", "))}</small></button><button type="button" class="ge-b" data-s="${esc(s)}" data-w="hier" aria-pressed="false">💻 ${L("Von diesem Gerät", "From this device")}<small>${L("jetziger Stand hier", "current save here")}</small></button></div></div>`; }).join("")}
        <div class="ge-row" style="margin-top:14px;justify-content:flex-end"><button class="ge-b hot" type="button" id="anOk">${L("So übernehmen", "Apply")}</button></div></div>`;
      document.body.appendChild(w); P.fangen(w, L("Spielstand wählen", "Choose a save"));
      w.querySelectorAll("[data-w]").forEach(b => b.onclick = () => { wahlen[b.dataset.s] = b.dataset.w; w.querySelectorAll("[data-w]").forEach(x => { if (x.dataset.s === b.dataset.s) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); } }); });
      w.querySelector("#anOk").onclick = () => { w.remove(); window.__gwLoginFrage = false; res(wahlen); };
      setTimeout(() => w.querySelector("#anOk").focus({ preventScroll: true }), 50);
    });
  }

  const css = `
.an-p{font-size:14px;line-height:1.5;color:#c3c9d6;margin-bottom:12px}
.an-w{padding:10px 0;border-top:1px solid rgba(255,255,255,.08)}.an-w b{display:block;margin-bottom:6px}
.an-w .ge-b{flex:1;min-width:150px;text-align:left}.an-w small{display:block;font-weight:500;font-size:12px;color:#8a93a8;margin-top:2px}
.an-st{display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:10px}.an-st i{width:10px;height:10px;border-radius:50%;background:#3ddc97;flex:none}
.an-st.laedt i{background:#ffb347}.an-st.offline i,.an-st.abgemeldet i,.an-st.voll i,.an-st.gross i{background:#ff6a5e}
.an-g{display:flex;align-items:center;gap:8px;font-size:13.5px;padding:6px 0;border-top:1px solid rgba(255,255,255,.06)}.an-g span{flex:1}.an-g .ge-b{padding:5px 10px;font-size:12.5px}
.an-toast{position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:390;display:flex;gap:10px;align-items:center;width:max-content;max-width:calc(100vw - 24px);padding:10px 12px 10px 16px;border-radius:12px;background:#1a1410;border:1px solid #ff6a2b;color:#e8ebf2;font:500 14px Inter,system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.6)}
.an-toast button{padding:8px 12px;border:0;border-radius:8px;cursor:pointer;font:700 13px Inter,sans-serif;background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#140800;white-space:nowrap}
.an-toast button.x{background:none;color:#8a93a8;padding:8px 4px}
.an-ein{display:block;width:100%;margin-top:10px;padding:11px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.05);color:#e8ebf2;font:600 14px Inter,sans-serif;cursor:pointer}
.an-ein:hover{border-color:#ff6a2b}`;
  function anCss() { if (document.getElementById("anCss")) return; const s = document.createElement("style"); s.id = "anCss"; s.textContent = css; document.head.appendChild(s); }

  function toast(text, knopf, fn) {
    const alt = document.querySelector(".an-toast"); if (alt) alt.remove();
    anCss();
    const t = document.createElement("div"); t.className = "an-toast"; t.setAttribute("role", "status");
    t.innerHTML = `<span></span><button type="button">${esc(knopf)}</button><button type="button" class="x" aria-label="${L("Schließen", "Close")}">✕</button>`;
    t.querySelector("span").textContent = text; document.body.appendChild(t);
    t.querySelector("button").onclick = () => { t.remove(); fn(); }; t.querySelector(".x").onclick = () => t.remove();
  }

  /* ---------- Anmelden, Einrichten, Abmelden ---------- */
  const pwBad = (a, b) => (a.length < PW_MIN ? L(`Das Passwort braucht mindestens ${PW_MIN} Zeichen.`, `The password needs at least ${PW_MIN} characters.`) : a !== b ? L("Die beiden Passwörter sind nicht gleich.", "The two passwords do not match.") : "");
  /* Dasselbe Passwort gilt auch beim Wechseln zwischen Konten auf diesem Gerät */
  async function lokalesPw(pw) { try { const m = K.metaGet() || { v: 1, active: "a", list: [{ id: "a" }] }; Object.assign(m.list.find(a => a.id === m.active), await K.pwNeu(pw)); K.metaSet(m); } catch (e) {} }
  function vorherSichern() { const o = {}; K.ownKeys().forEach(k => { if (k !== "glutwerk-device") { const v = get(k); if (v !== null) o[k] = v; } }); const t = JSON.stringify({ format: "glutwerk-sicherung", v: 1, erstellt: new Date().toISOString(), keys: o }); return t.length < 1200000 && set(VORHER, t); }   // nicht zu groß, der Browser-Speicher ist auf 5 MB begrenzt

  function einrichten(fertig) {
    const m = K.metaGet(), cur = m ? m.list.find(a => a.id === m.active) : null, hat = !!(cur && cur.hash);
    const felder = []; if (hat) felder.push({ label: L("Jetziges Passwort auf diesem Gerät", "Current password on this device") });
    felder.push({ label: L("Passwort für alle Geräte", "Password for all devices") }, { label: L("Passwort wiederholen", "Repeat password") });
    const n = felder.length;
    K.dialog({ titel: L("Auf allen Geräten spielen", "Play on every device"), html: `<p class="an-p">${L(`Dein Fortschritt kommt ins Konto <b>${esc(P.getName())}</b>. Danach meldest du dich überall mit Name und Passwort an. Mindestens ${PW_MIN} Zeichen, bitte kein Passwort, das du woanders benutzt.`, `Your progress moves into the account <b>${esc(P.getName())}</b>. Then you sign in anywhere with name and password. At least ${PW_MIN} characters, please don't reuse a password from elsewhere.`)}</p>`, felder, knopf: L("Einrichten", "Set up"),
      pruefen: async v => { if (hat && !(await K.pwOk(cur, v[0]))) return L("Das jetzige Passwort stimmt nicht.", "The current password is wrong."); return pwBad(v[n - 2], v[n - 1]); },
      aktion: async v => {
        const id = dev(), r = await ruf("glutwerk_login_einrichten", { p_device: id, p_pw: v[n - 2], p_geraet: geraet() });
        metaSet(id, { t: r.token, rev: 0, b: {} }); set(NM, P.getName()); await lokalesPw(v[n - 2]);
        const s = await sync({ anwenden: true });
        fertig && fertig(s && s.fertig);
      } });
  }

  /* Ohne Namen gibt es hier noch kein Konto: dann kommt Vorhandenes einfach dazu */
  const hatEigenes = () => !!P.getName();

  function anmelden(code) {
    const felder = [{ label: L("Name", "Name"), typ: "text", auto: "username" }];
    if (code) felder.push({ label: L("Code von Foxy", "Code from Foxy"), typ: "text" }, { label: L("Neues Passwort", "New password") }, { label: L("Neues Passwort wiederholen", "Repeat new password") });
    else felder.push({ label: L("Passwort", "Password"), auto: "current-password" });
    K.dialog({ titel: code ? L("Passwort vergessen", "Forgot password") : L("Anmelden", "Sign in"), felder, knopf: code ? L("Neues Passwort setzen", "Set new password") : L("Anmelden", "Sign in"),
      html: `<p class="an-p">${code ? L("Schreib Foxy, dass du dein Passwort vergessen hast. Du bekommst einen Code, der 3 Tage gilt.", "Tell Foxy that you forgot your password. You'll get a code that is valid for 3 days.") : L("Mit deinem Glutwerk-Namen und Passwort. Dein Fortschritt kommt automatisch auf dieses Gerät.", "With your Glutwerk name and password. Your progress comes to this device automatically.")}</p>`,
      vergessen: code ? null : async () => { setTimeout(() => anmelden(true), 30); },
      pruefen: async v => (!v[0].trim() ? L("Bitte gib deinen Namen ein.", "Please enter your name.") : code ? pwBad(v[2], v[3]) : !v[1] ? L("Bitte gib dein Passwort ein.", "Please enter your password.") : ""),
      aktion: async v => {
        const r = code ? await ruf("glutwerk_login_code_einloesen", { p_name: v[0], p_code: v[1], p_pw: v[2], p_geraet: geraet() }) : await ruf("glutwerk_login_anmelden", { p_name: v[0], p_pw: v[1], p_geraet: geraet() });
        const pw = code ? v[2] : v[1], m = K.metaGet();
        if (m && m.list.some(a => a.id !== m.active && K.stashGet(a.id)["glutwerk-device"] === r.device)) {   // liegt schon als zweites Konto hier
          metaSet(r.device, Object.assign({ rev: 0, b: {} }, metaRoh(r.device), { t: r.token }));
          throw new Error(L("Dieses Konto ist schon auf diesem Gerät. Tippe unter „Konten auf diesem Gerät“ auf „Wechseln“.", "This account is already on this device. Use “Switch” under “Accounts on this device”."));
        }
        if (r.device === dev()) { metaSet(r.device, Object.assign({ rev: 0, b: {} }, metaRoh(r.device), { t: r.token })); await lokalesPw(pw); return neuStart(); }
        if (!hatEigenes()) return uebernehmen(r, pw, null);
        setTimeout(() => wohin(r, pw), 30);
      } });
  }
  function neuStart() { window.__gwGone = true; location.reload(); }

  /* Das Konto wird das aktive Konto dieses Geräts. alt = Konto-ID, deren Fortschritt dazukommt (oder null) */
  async function uebernehmen(r, pw, alt) {
    vorherSichern();
    window.__gwSilent = true;
    if (!metaSet(r.device, { t: r.token, rev: 0, b: {}, alt: alt || undefined })) throw new Error(L("Der Speicher dieses Browsers ist voll.", "This browser's storage is full."));
    if (alt) metaSet(alt, null);
    set("glutwerk-device", r.device); set("glutwerk-name", r.name); set(NM, r.name); if (r.avatar) set("glutwerk-avatar", r.avatar); set("glutwerk-tags", JSON.stringify(r.tags || []));
    /* Name und Bild kommen aus dem Konto, nicht von hier */
    P.NAME_KEYS.forEach(k => { if (k !== "glutwerk-name" && get(k) !== null) set(k, null); });
    if (pw) await lokalesPw(pw);
    neuStart();
  }

  /* Auf dem Gerät liegt schon Fortschritt: dazulegen oder getrennt behalten */
  function wohin(r, pw) {
    K.addCss(); anCss();
    const m = K.metaGet(), cur = m ? m.list.find(a => a.id === m.active) : null, voll = m && m.list.length >= 5;
    const w = document.createElement("div"); w.className = "ge-cw"; const hier = P.getName() || L("ohne Namen", "without a name");
    w.innerHTML = `<div class="ge-c gw-neutral"><h2>${L("Auf diesem Gerät ist schon etwas", "This device already has progress")}</h2>
      <p class="an-p">${L(`Hier liegt Fortschritt von <b>${esc(hier)}</b>. Was soll damit passieren?`, `There is progress from <b>${esc(hier)}</b> here. What should happen to it?`)}</p>
      <div class="an-w"><button class="ge-b hot" type="button" id="anZu" style="width:100%">${L(`In ${esc(r.name)} zusammenlegen`, `Merge into ${esc(r.name)}`)}</button><div class="ge-note">${L(`Glut, Karten und XP werden addiert, Erfolge zusammengezählt. Das Konto „${esc(hier)}“ gibt es danach nicht mehr, seine Freunde musst du neu hinzufügen.`, `Glut, cards and XP are added up, achievements are combined. The account “${esc(hier)}” will no longer exist, and you'll have to add its friends again.`)}</div></div>
      <div class="an-w"><button class="ge-b" type="button" id="anGe" style="width:100%"${voll ? " disabled" : ""}>${L("Getrennt behalten", "Keep separate")}</button><div class="ge-note">${L(`„${esc(hier)}“ bleibt als zweites Konto auf diesem Gerät. Du wechselst in den Einstellungen.`, `“${esc(hier)}” stays as a second account on this device. Switch in the settings.`)}</div></div>
      <div class="ge-msg err" id="anErr"></div><div class="ge-row" style="justify-content:flex-end"><button class="ge-b" type="button" id="anNein">${L("Abbrechen", "Cancel")}</button></div></div>`;
    document.body.appendChild(w);
    const zu = () => { w.remove(); ruf("glutwerk_login_abmelden", { p_token: r.token, p_id: null }).catch(() => {}); };
    P.fangen(w, L("Vorhandener Fortschritt", "Existing progress"), zu);
    const err = w.querySelector("#anErr"), alle = [...w.querySelectorAll("button")];
    w.querySelector("#anNein").onclick = zu;
    const tu = async (b, fn) => { alle.forEach(x => { x.disabled = true; }); err.textContent = ""; try { await fn(); } catch (e) { alle.forEach(x => { x.disabled = false; }); err.textContent = e.message; } };
    w.querySelector("#anZu").onclick = e => tu(e.target, async () => { if (metaGet()) { const s = await sync({}); if (!s || !s.fertig) throw NETZ(); } await uebernehmen(r, pw, dev() || null); });
    w.querySelector("#anGe").onclick = () => {
      const los = async neu => {
        const mm = K.metaGet() || { v: 1, active: "a", list: [{ id: "a" }] };
        if (neu) Object.assign(mm.list.find(a => a.id === mm.active), await K.pwNeu(neu));
        const id = "k" + Date.now().toString(36); mm.list.push(Object.assign({ id }, await K.pwNeu(pw)));
        metaSet(r.device, { t: r.token, rev: 0, b: {} }); set(NM, r.name); set("glutwerk-tags", JSON.stringify(r.tags || []));
        const daten = { "glutwerk-device": r.device, "glutwerk-name": r.name }; if (r.avatar) daten["glutwerk-avatar"] = r.avatar;
        K.accWechseln(mm, id, daten);
      };
      if (cur && cur.hash) return tu(null, () => los(null));
      K.dialog({ titel: L("Passwort fürs andere Konto", "Password for the other account"), html: `<p class="an-p">${L(`Damit du später zu „${esc(hier)}“ zurückwechseln kannst (mindestens 4 Zeichen).`, `So you can switch back to “${esc(hier)}” later (at least 4 characters).`)}</p>`, felder: [{ label: L("Passwort", "Password") }, { label: L("Passwort wiederholen", "Repeat password") }], knopf: L("Weiter", "Continue"),
        pruefen: async v => (v[0].length < 4 ? L("Mindestens 4 Zeichen.", "At least 4 characters.") : v[0] !== v[1] ? L("Die beiden Passwörter sind nicht gleich.", "The two passwords do not match.") : ""), aktion: v => los(v[0]) });
    };
  }

  function pwAendern(fertig) {
    K.dialog({ titel: L("Passwort ändern", "Change password"), html: `<p class="an-p">${L("Gilt für alle Geräte. Andere Geräte werden dabei abgemeldet.", "Applies to all devices. Other devices will be signed out.")}</p>`, felder: [{ label: L("Aktuelles Passwort", "Current password") }, { label: L("Neues Passwort", "New password") }, { label: L("Neues Passwort wiederholen", "Repeat new password") }], knopf: L("Speichern", "Save"),
      pruefen: async v => pwBad(v[1], v[2]),
      aktion: async v => { try { await ruf("glutwerk_login_pw", { p_token: metaGet().t, p_alt: v[0], p_neu: v[1] }); } catch (e) { if (e.code === "falsch") throw new Error(L("Das aktuelle Passwort stimmt nicht.", "The current password is wrong.")); throw e; } await lokalesPw(v[1]); fertig && fertig(); } });
  }

  function abmelden() {
    K.dialog({ titel: L("Auf diesem Gerät abmelden", "Sign out on this device"), html: `<p class="an-p">${L("Dein Fortschritt wird vorher hochgeladen und danach von diesem Gerät entfernt. Im Konto bleibt alles erhalten.", "Your progress is uploaded first and then removed from this device. Everything stays in your account.")}</p>`, felder: [], knopf: L("Abmelden", "Sign out"), pruefen: async () => "",
      aktion: async () => {
        const s = await sync({});
        if (!s || !s.fertig) throw new Error(L("Der Fortschritt konnte nicht hochgeladen werden. Es wurde nichts verändert, bitte später nochmal.", "Your progress could not be uploaded. Nothing was changed, please try again later."));
        if (zuGross.length) throw new Error(L("Ein Spielstand ist zu groß für das Konto und würde verloren gehen. Speichere zuerst unten eine Sicherung.", "One save is too large for the account and would be lost. Save a backup below first."));
        const id = dev(), m = metaGet(id);
        await ruf("glutwerk_login_abmelden", { p_token: m.t, p_id: null }).catch(e => { if (e.code !== "abgemeldet") throw e; });
        window.__gwGone = true; metaSet(id, null); set(TEST, "1"); set(VORHER, null);
        K.lokalEntfernen();
      } });
  }

  /* ---------- Abschnitt in den Einstellungen ---------- */
  function abschnitt(el) {
    anCss();
    const zeichne = () => {
      if (!el.isConnected) return;
      const m = metaGet();
      if (!m) {
        el.innerHTML = `<h3>${L("Auf allen Geräten spielen", "Play on every device")} <span style="color:#8a93a8">· Test</span></h3>${zustand === "abgemeldet" ? `<div class="ge-msg err">${L("Dieses Gerät wurde abgemeldet. Dein Fortschritt hier ist noch da, wird aber nicht mehr abgeglichen.", "This device was signed out. Your progress here is still there but no longer synced.")}</div>` : ""}
          <div class="ge-row">${P.getName() ? `<button class="ge-b hot" type="button" id="anNeu">☁ ${L("Dieses Konto einrichten", "Set up this account")}</button>` : ""}<button class="ge-b" type="button" id="anLog">${L("Mit anderem Konto anmelden", "Sign in to another account")}</button></div>
          <div class="ge-note">${L("Einmal ein Passwort festlegen, danach überall mit Name und Passwort anmelden. Dein Fortschritt gleicht sich von selbst ab, ganz ohne Datei.", "Set a password once, then sign in anywhere with name and password. Your progress syncs by itself, no file needed.")}</div>`;
        const n = el.querySelector("#anNeu"); if (n) n.onclick = () => einrichten(zeichne);
        el.querySelector("#anLog").onclick = () => anmelden();
        return;
      }
      const text = { ok: L("Alles gespeichert", "Everything saved"), laedt: L("Wird abgeglichen …", "Syncing …"), offline: L("Gerade keine Verbindung, wird später nachgeholt", "No connection right now, will catch up later"), voll: L("Der Speicher dieses Browsers ist voll", "This browser's storage is full"), gross: L("Ein Spielstand ist zu groß und bleibt nur auf diesem Gerät", "One save is too large and stays on this device only") }[zustand] || "";
      el.innerHTML = `<h3>${L("Auf allen Geräten", "On every device")} <span style="color:#8a93a8">· Test</span></h3>
        <div class="an-st ${zustand}" role="status"><i></i><span>${L("Angemeldet als", "Signed in as")} <b>${esc(P.getName())}</b> · ${text}</span></div>
        <div class="ge-row"><button class="ge-b hot" type="button" id="anSync"${zustand === "laedt" ? " disabled" : ""}>↻ ${L("Jetzt abgleichen", "Sync now")}</button><button class="ge-b" type="button" id="anPw">🔑 ${L("Passwort ändern", "Change password")}</button><button class="ge-b" type="button" id="anAus">${L("Abmelden", "Sign out")}</button></div>
        <details class="an-dev" style="border-color:#2a3040;background:none;margin-top:10px"><summary style="color:#c3c9d6">${L("Angemeldete Geräte", "Signed-in devices")}</summary><div id="anGer" style="padding-bottom:10px"></div></details>
        ${get(VORHER) ? `<div class="ge-note"><button class="ge-b" type="button" id="anVor" style="padding:6px 10px;font-size:12.5px">⬇ ${L("Stand von vor der Anmeldung speichern", "Save the state from before signing in")}</button></div>` : ""}
        <div class="ge-msg" id="anMsg"></div>`;
      const msg = (t, f) => { const x = el.querySelector("#anMsg"); if (x) { x.className = "ge-msg" + (f ? " err" : ""); x.textContent = t; } };
      el.querySelector("#anSync").onclick = async () => { const s = await sync({ anwenden: true }); if (s && s.angewendet) zeigen(s.angewendet); };
      el.querySelector("#anPw").onclick = () => pwAendern(() => msg(L("Passwort geändert.", "Password changed.")));
      el.querySelector("#anAus").onclick = abmelden;
      const v = el.querySelector("#anVor"); if (v) v.onclick = () => K.herunterladen(get(VORHER), "glutwerk-vor-anmeldung.json");
      const d = el.querySelector(".an-dev"); if (geraeteOffen) { d.open = true; geraeteLaden(); }
      d.addEventListener("toggle", () => { if (d.open !== geraeteOffen) { geraeteOffen = d.open; if (d.open) geraeteLaden(); } });
      async function geraeteLaden() {
        const box = el.querySelector("#anGer"); box.innerHTML = window.GlutwerkLaden ? GlutwerkLaden.zeile(L("Lade …", "Loading …")) : "…";
        try {
          const r = await ruf("glutwerk_login_geraete", { p_token: metaGet().t });
          box.innerHTML = r.geraete.map(g => `<div class="an-g"><span>${esc(g.geraet || L("Gerät", "Device"))}${g.ich ? ` <b>(${L("dieses", "this one")})</b>` : ""}<br><small style="color:#8a93a8">${L("zuletzt", "last used")} ${esc(new Date(g.zuletzt).toLocaleString(window.EN ? "en-US" : "de-DE", { dateStyle: "short", timeStyle: "short" }))}</small></span>${g.ich ? "" : `<button class="ge-b" type="button" data-g="${+g.id}">${L("Abmelden", "Sign out")}</button>`}</div>`).join("");
          box.querySelectorAll("[data-g]").forEach(b => b.onclick = async () => { b.disabled = true; try { await ruf("glutwerk_login_abmelden", { p_token: metaGet().t, p_id: +b.dataset.g }); geraeteLaden(); } catch (e) { b.disabled = false; msg(e.message, true); } });
        } catch (e) { box.textContent = e.message; }
      }
    };
    zeichne();
    const h = () => { if (!el.isConnected) return window.removeEventListener("glutwerk-login", h); zeichne(); };
    window.addEventListener("glutwerk-login", h);
  }
  let geraeteOffen = false;

  /* ---------- Willkommens-Fenster: „Ich habe schon ein Konto“ ---------- */
  function willkommenKnopf() {
    const box = document.querySelector(".gw-wrap .gw-box"); if (!box || !sichtbar() || box.querySelector(".an-ein")) return;
    anCss(); K.addCss();
    const b = document.createElement("button"); b.type = "button"; b.className = "an-ein"; b.textContent = L("Ich habe schon ein Konto: anmelden", "I already have an account: sign in"); b.onclick = () => anmelden();
    box.querySelector("#gwGo").insertAdjacentElement("afterend", b);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(willkommenKnopf, 0)); else setTimeout(willkommenKnopf, 0);

  /* ---------- Ablauf ---------- */
  const imSpiel = () => !!document.querySelector("#player.open");
  function hinweis() { if (neues && !imSpiel() && !document.querySelector(".ge-cw")) toast(L("Neuer Fortschritt von einem anderen Gerät", "New progress from another device"), L("Übernehmen", "Apply"), async () => { const s = await sync({ anwenden: true }); if (s && s.angewendet) zeigen(s.angewendet); }); }
  if (metaGet()) {
    const start = Date.now();
    sync({ anwenden: true }).then(s => {
      const l = (s && s.angewendet) || [];
      if (l.length && Date.now() - start > 15000 && !window.__gwLoginWar) { /* sehr langsame Verbindung: trotzdem neu laden, solange kein Spiel läuft */ if (imSpiel()) { neues = true; P.freigeben(); return; } }
      if (!zeigen(l)) P.freigeben();
    });
    /* Wer das Fenster verlässt (anderes Programm, Launcher, anderer Tab), hat sofort alles hochgeladen. Wer zurückkommt, bekommt den neuen Stand angeboten.
       hasFocus() statt blur: ein Klick ins Spiel (iframe) zählt nicht als Verlassen. */
    let weg = 0, da = document.hasFocus();
    const raus = () => { weg = Date.now(); sync({ nurSenden: true, keepalive: document.hidden }); };
    const rein = () => { if (weg && Date.now() - weg > 10e3) sync({}).then(hinweis); };
    document.addEventListener("visibilitychange", () => { if (document.hidden) raus(); });
    setInterval(() => { const f = document.hasFocus() && !document.hidden; if (f === da) return; da = f; if (f) rein(); else if (!document.hidden) raus(); }, 1000);
    window.addEventListener("pagehide", () => { if (!laeuft) sync({ nurSenden: true, keepalive: true }); });
    window.addEventListener("online", () => sync({}).then(hinweis));
    setInterval(() => { if (!document.hidden && Date.now() - letzter > 15e3) sync({ nurSenden: true }); }, 5e3);
  }

  window.GlutwerkLogin = {
    sichtbar, abschnitt, anmelden, pwAendern, sync, aktiv: () => !!metaGet(),
    /* konto.js: Name nur mitschicken, wenn er auf DIESEM Gerät geändert wurde (sonst überschreibt ein altes Gerät den neuen Namen) */
    nameSenden: n => (metaGet() && get(NM) === n ? "" : n), nameGesendet: n => { if (metaGet()) set(NM, n); },
    vergessen: id => metaSet(id, null), _mischen: (k, g, a, b) => { const m = mischer(k); return m ? m(g, a, b) : undefined; },
  };
})();
