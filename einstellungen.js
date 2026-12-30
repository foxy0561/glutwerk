/* =========================================================
   GLUTWERK · Einstellungen (Zahnrad-Knopf oben in der Leiste)
   Wird auf allen Tabs geladen (Spiele, Karten, Minecraft, Foxys Welt), nach profil.js und konto.js.

   Enthält: Profil (Name bis 20 Zeichen, Profilbild), Sprache, Lautstärke der Kartenpacks,
   weniger Animationen, Sicherung speichern/laden und die Gefahrenzone
   (Fortschritt zurücksetzen, Konto löschen) mit mehrfacher Bestätigung.

   Welche Speicher-Schlüssel zu Glutwerk gehören, steht in PREFIXES. Bekommt ein neues Spiel
   einen Speicher-Schlüssel mit neuem Anfang, dort eintragen, sonst wird er beim Zurücksetzen
   und Sichern übersehen. Schlüssel, die beim Zurücksetzen bleiben sollen (Ton, Tasten, Sprache),
   kommen in KEEP.
   ========================================================= */
(function () {
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  const DB_URL = "https://fqidanxjcwdpjdtngimu.supabase.co";
  const DB_KEY = "sb_publishable_BSiWVUEtRP2hE6RL77pI8Q_J57eHlaj";
  const P = window.GlutwerkProfil;
  if (!P) return;
  /* Foxys Welt hat keine lang.js, sondern eine eigene Sprachwahl (thyrv-lang): beides berücksichtigen */
  const LANGNOW = window.LANG || (store("thyrv-lang") === "en" || store("glutwerk-lang") === "en" ? "en" : "de");
  const L = window.L || ((de, en) => (LANGNOW === "en" && en != null ? en : de));

  /* Alles, was dieser Webseite gehört (localStorage ist auf github.io mit anderen Projekten geteilt) */
  const PREFIXES = ["glutwerk", "kiko", "td_", "rd_", "ld_", "drako", "ameisenbau", "kammerwerk", "thyrv", "shardfall", "cotf", "chronicles", "klarwasser", "riftward", "mondschein", "kriminacht", "funkenflug", "rummelgrab"];
  const KEEP = ["glutwerk-device", "glutwerk-tags", "glutwerk-lang", "glutwerk-cards-vol", "glutwerk-cards-mute", "glutwerk-calm", "glutwerk-events-off",
    "ld_settings", "ld_muted", "drako-vol", "drako-cfg", "drako-keybinds-v2", "ameisenbau-snd", "ameisenbau-opts",
    "td_audio", "td_display", "rd_music_track", "rd_music_muted", "thyrv-lang", "mondschein_lautstaerke", "mondschein_figurstil", "funkenflug.lang"];
  const IDB_NAMES = ["chronicles_of_the_forgotten"];

  const ACC = "glutwerk-acc";   // Konten-Verwaltung (Liste + Zwischenspeicher): nie in Sicherung, nie beim Zurücksetzen
  const isOwn = k => PREFIXES.some(p => String(k).startsWith(p)) && !String(k).startsWith(ACC);
  function ownKeys() { const r = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (isOwn(k)) r.push(k); } } catch (e) {} return r; }
  function rpc(fn, body) {
    return fetch(`${DB_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: DB_KEY, Authorization: "Bearer " + DB_KEY },
      body: JSON.stringify(body),
    }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); });
  }
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- Weniger Animationen ---------- */
  const CALM_KEY = "glutwerk-calm";
  function applyCalm() { document.documentElement.classList.toggle("gw-calm", store(CALM_KEY) === "1"); }
  applyCalm();

  const css = `
html.gw-calm *,html.gw-calm *::before,html.gw-calm *::after{animation-duration:.001s!important;animation-iteration-count:1!important;transition-duration:.001s!important;scroll-behavior:auto!important}
.ge-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:38px;height:38px;border-radius:8px;background:var(--bg2,#12151d);border:1px solid var(--line,#252b3a);color:var(--muted,#8a93a8);cursor:pointer;transition:border-color .15s,color .15s}
.ge-btn:hover{border-color:var(--accent,#ff6a2b);color:var(--text,#e8ebf2)}
.ge-btn svg{width:20px;height:20px;transition:transform .3s}
.ge-btn:hover svg{transform:rotate(45deg)}
.ge-wrap{position:fixed;inset:0;z-index:440;display:flex;align-items:flex-start;justify-content:center;padding:16px;background:rgba(3,4,8,.84);backdrop-filter:blur(5px);overflow:auto;animation:geFade .25s}
@keyframes geFade{from{opacity:0}}
.ge{width:min(560px,100%);margin:auto;padding:22px 22px 18px;border-radius:18px;color:#e8ebf2;font-family:Inter,system-ui,sans-serif;background:linear-gradient(160deg,#1a1410,#12151d);border:1px solid rgba(255,106,43,.4);box-shadow:0 20px 60px rgba(0,0,0,.6)}
.ge-head{display:flex;align-items:center;gap:10px;margin-bottom:6px}
.ge-head h2{flex:1;font-family:Rajdhani,sans-serif;font-size:30px;text-transform:uppercase;letter-spacing:1px;line-height:1}
.ge-wrap :focus-visible{outline:2px solid #ffb347;outline-offset:2px}
.ge-x{width:34px;height:34px;border-radius:8px;border:1px solid #2a3040;background:rgba(255,255,255,.05);color:#e8ebf2;font-size:18px;cursor:pointer}
.ge-sec{padding:14px 0;border-top:1px solid rgba(255,255,255,.08)}
.ge-sec h3{font-family:Rajdhani,sans-serif;font-size:15px;letter-spacing:1.5px;text-transform:uppercase;color:#ffb347;margin-bottom:8px}
.ge-note{font-size:12.5px;color:#8a93a8;line-height:1.5;margin-top:6px}
.ge-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.ge-in{flex:1;min-width:150px;background:#0b0d12;border:1px solid #2a3040;border-radius:10px;padding:11px 13px;color:#e8ebf2;font:600 16px Inter,sans-serif;outline:none}
.ge-in:focus{border-color:#ff6a2b}
.ge-b{padding:10px 16px;border-radius:10px;border:1px solid #2a3040;background:rgba(255,255,255,.06);color:#e8ebf2;font:700 14px Inter,sans-serif;cursor:pointer}
.ge-b:hover{border-color:#ff6a2b}
.ge-b.hot{background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#140800;border-color:transparent}
.ge-b.red{background:#c92f3f;border-color:#ff6a78;color:#fff}
.ge-b:disabled{opacity:.4;cursor:not-allowed}
.ge-b.on{border-color:#ff6a2b;background:rgba(255,106,43,.16)}
.ge-msg{font-size:13px;min-height:18px;margin-top:6px;color:#3ddc97}
.ge-msg.err{color:#ff8a8a}
.ge-line{display:flex;align-items:center;gap:12px;justify-content:space-between;padding:6px 0}
.ge-line span{font-size:14px}
.ge-range{flex:1;max-width:260px;accent-color:#ff6a2b}
.ge input[type=checkbox]{width:20px;height:20px;accent-color:#ff6a2b}
.ge details{border:1px solid rgba(255,77,94,.35);border-radius:12px;padding:0 14px;background:rgba(255,77,94,.05)}
.ge summary{cursor:pointer;padding:12px 0;font-weight:700;color:#ff8a8a;list-style:none}
.ge summary::-webkit-details-marker{display:none}
.ge details[open] summary{border-bottom:1px solid rgba(255,77,94,.25);margin-bottom:12px}
.ge-danger{padding:0 0 14px}
.ge-danger b{display:block;margin-bottom:4px}
.ge-danger p{font-size:13px;color:#c3c9d6;line-height:1.5;margin-bottom:8px}
.ge-cw{position:fixed;inset:0;z-index:450;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(20,2,6,.88);overflow:auto}
.ge-c{width:min(460px,100%);margin:auto;padding:22px;border-radius:16px;background:#1b1014;border:2px solid #ff4d5e;color:#e8ebf2;font-family:Inter,system-ui,sans-serif;box-shadow:0 0 50px rgba(255,77,94,.3)}
.ge-c.gw-neutral{background:#14110f;border:2px solid #ff6a2b;box-shadow:0 0 50px rgba(255,106,43,.25)}
.ge-c.gw-neutral h2{color:#ffb347}
.ge-acc{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border:1px solid #2a3040;border-radius:10px;margin-bottom:6px;background:rgba(255,255,255,.03)}
.ge-acc.on{border-color:#ff6a2b;background:rgba(255,106,43,.1)}
.ge-acc b{flex:1;min-width:100px;font-size:14px;overflow:hidden;text-overflow:ellipsis}
.ge-acc .ge-b{padding:6px 12px;font-size:13px}
.ge-c h2{font-family:Rajdhani,sans-serif;font-size:28px;text-transform:uppercase;color:#ff6a78;margin-bottom:8px}
.ge-c ul{margin:10px 0 12px 18px;font-size:14px;line-height:1.6;color:#d6dae4}
.ge-c .ge-warn{font-weight:700;color:#ffb347;margin:6px 0 12px;font-size:14px}
.ge-c label{display:block;font-size:13px;color:#c3c9d6;margin-bottom:6px}
@media (max-width:480px){.ge{padding:18px 14px 14px}.ge-line{flex-wrap:wrap}.ge-range{max-width:none;width:100%}}`;
  function addCss() { if (document.getElementById("geCss")) return; const s = document.createElement("style"); s.id = "geCss"; s.textContent = css; document.head.appendChild(s); }

  /* ---------- Löschen / Zurücksetzen ---------- */
  function wipeKeys(alles) {
    ownKeys().forEach(k => { if (alles || !KEEP.includes(k)) { try { localStorage.removeItem(k); } catch (e) {} } });
  }
  function wipeIdb() {
    return Promise.all(IDB_NAMES.map(n => new Promise(res => {
      try { const r = indexedDB.deleteDatabase(n); r.onsuccess = r.onerror = r.onblocked = () => res(); setTimeout(res, 1500); } catch (e) { res(); }
    })));
  }
  /* Nach dem Löschen schreiben manche Spiele beim Verlassen der Seite noch etwas zurück: danach nochmal räumen */
  function wipeAndReload(alles) {
    window.__gwGone = true;
    wipeKeys(alles);
    const again = () => wipeKeys(alles);
    window.addEventListener("pagehide", again);
    window.addEventListener("beforeunload", again);
    wipeIdb().then(() => { wipeKeys(alles); location.reload(); });
  }
  async function kontoLoeschen() {
    const dev = store("glutwerk-device");
    if (/^[0-9a-f-]{36}$/i.test(dev || "")) await rpc("glutwerk_konto_loeschen", { p_device: dev });   // schlägt das fehl, wird nichts gelöscht
    if (window.GlutwerkLogin) GlutwerkLogin.vergessen(dev);
    lokalEntfernen();
  }
  /* Das aktive Konto von diesem Gerät nehmen (beim Löschen und beim Abmelden) */
  function lokalEntfernen() {
    const m = metaGet();
    if (m && m.list.length > 1) {   // es gibt noch ein anderes Konto: nur dieses hier entfernen und zum anderen wechseln
      m.list = m.list.filter(a => a.id !== m.active);
      const next = m.list[0]; m.active = next.id; metaSet(m);
      const data = stashGet(next.id); try { localStorage.removeItem(STASH + next.id); } catch (e) {}
      accReload(data);
      return;
    }
    try { localStorage.removeItem(META); } catch (e) {}
    wipeAndReload(true);
  }

  /* ---------- Sicherung ---------- */
  function sicherungSpeichern() {
    const keys = {};
    ownKeys().filter(k => k !== "glutwerk-device").forEach(k => { const v = store(k); if (v !== null) keys[k] = v; });
    herunterladen(JSON.stringify({ format: "glutwerk-sicherung", v: 1, erstellt: new Date().toISOString(), keys }), "glutwerk-sicherung-" + new Date().toLocaleDateString("sv") + ".json");
  }
  function herunterladen(text, name) {
    const blob = new Blob([text], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function sicherungLesen(text) {
    let o; try { o = JSON.parse(text); } catch (e) { throw new Error(L("Das ist keine gültige Sicherungsdatei.", "That is not a valid backup file.")); }
    if (!o || o.format !== "glutwerk-sicherung" || !o.keys || typeof o.keys !== "object") throw new Error(L("Das ist keine Glutwerk-Sicherung.", "That is not a Glutwerk backup."));
    const out = {}; let n = 0, size = 0;
    for (const [k, v] of Object.entries(o.keys)) {
      if (typeof v !== "string" || !isOwn(k) || k === "glutwerk-device") continue;
      size += k.length + v.length; if (size > 4e6) throw new Error(L("Die Sicherung ist zu groß.", "The backup is too large."));
      out[k] = v; n++;
    }
    if (!n) throw new Error(L("In der Sicherung steht nichts, was geladen werden kann.", "There is nothing in the backup that can be loaded."));
    return out;
  }


  /* ---------- Mehrere Konten auf einem Gerät ----------
     Es gibt kein Login. Ein Konto ist hier der komplette Satz Speicher-Schlüssel dieses Geräts (Glut, Karten, Erfolge, Spielstände,
     Name, Profilbild und die Geräte-ID glutwerk-device). Beim Wechseln wird der Satz des aktiven Kontos in "glutwerk-acc-s-<id>" abgelegt
     und der des anderen geladen. Einstellungen aus KEEP (Sprache, Ton …) gelten für alle Konten. Das Passwort ist nur lokal (PBKDF2-Hash
     in "glutwerk-accs"), es verlässt das Gerät nie. Es schützt vor versehentlichem/neugierigem Wechseln, nicht vor jemandem, der den Browser-Speicher lesen kann. */
  const META = ACC + "s", STASH = ACC + "-s-";
  const accKeys = () => ownKeys().filter(k => !KEEP.includes(k) || k === "glutwerk-device");
  function metaGet() { try { const m = JSON.parse(store(META)); if (m && Array.isArray(m.list) && m.list.length && m.list.some(a => a.id === m.active)) return m; } catch (e) {} return null; }
  function metaSet(m) { store(META, JSON.stringify(m)); }
  function stashGet(id) { try { return JSON.parse(store(STASH + id)) || {}; } catch (e) { return {}; } }
  function accSnapshot() { const o = {}; accKeys().forEach(k => { const v = store(k); if (v !== null) o[k] = v; }); return o; }
  function accApply(data) {
    window.__gwSilent = true;   // Wechsel ist kein Verdienst für Glut-Statistik und XP
    accKeys().forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
    Object.entries(data || {}).forEach(([k, v]) => { if (typeof v === "string" && isOwn(k)) store(k, v); });
  }
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  const unhex = h => new Uint8Array((h.match(/../g) || []).map(x => parseInt(x, 16)));
  async function pwHash(pw, salt) {
    if (!(window.crypto && crypto.subtle)) throw new Error(L("Dieser Browser kann keine Passwörter prüfen.", "This browser cannot check passwords."));
    const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: unhex(salt), iterations: 100000, hash: "SHA-256" }, k, 256));
  }
  async function pwNeu(pw) { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); return { salt, hash: await pwHash(pw, salt) }; }
  async function pwOk(acc, pw) { return !!acc && !!acc.hash && (await pwHash(pw, acc.salt)) === acc.hash; }
  /* Nach dem Wechsel schreiben manche Spiele beim Verlassen der Seite noch ihren alten Stand zurück: dann nochmal den richtigen Satz setzen */
  function accReload(data) {
    window.__gwGone = true;
    accApply(data);
    const again = () => accApply(data);
    window.addEventListener("pagehide", again); window.addEventListener("beforeunload", again);
    location.reload();
  }
  function accName(a, aktiv) {
    const n = aktiv ? P.getName() : (stashGet(a.id)["glutwerk-name"] || "");
    return n || L("Konto ohne Namen", "Account without name");
  }
  /* Wechsel zu einem vorhandenen oder neuen (data = {}) Konto */
  function accWechseln(meta, zielId, data) {
    store(STASH + meta.active, JSON.stringify(accSnapshot()));
    meta.active = zielId; metaSet(meta);
    try { localStorage.removeItem(STASH + zielId); } catch (e) {}
    accReload(data || {});
  }
  /* Kleines Eingabe-Fenster mit Passwort-Feldern */
  function dialog(opt) {
    addCss();
    const w = document.createElement("div");
    w.className = "ge-cw";
    w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true");
    w.innerHTML = `<div class="ge-c gw-neutral"><h2>${opt.titel}</h2>${opt.html || ""}
      ${opt.felder.map((f, i) => `<label for="geF${i}">${f.label}</label><input class="ge-in" id="geF${i}" type="${f.typ || "password"}" maxlength="64" autocomplete="${f.auto || "off"}" spellcheck="false" style="width:100%;margin-bottom:10px">`).join("")}
      <label style="display:${opt.felder.some(f => !f.typ) ? "flex" : "none"};gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="geShow"> ${L("Passwörter anzeigen", "Show passwords")}</label>
      <div class="ge-msg err" id="geDErr"></div>
      <div class="ge-row" style="margin-top:12px;justify-content:flex-end">${opt.vergessen ? `<button class="ge-b" id="geDVerg" type="button" style="margin-right:auto">${L("Passwort vergessen?", "Forgot password?")}</button>` : ""}<button class="ge-b" id="geDNein" type="button">${L("Abbrechen", "Cancel")}</button><button class="ge-b hot" id="geDJa" type="button">${opt.knopf}</button></div></div>`;
    document.body.appendChild(w);
    const ins = [...w.querySelectorAll("input.ge-in")], err = w.querySelector("#geDErr"), ja = w.querySelector("#geDJa");
    const zu = () => { w.remove(); document.removeEventListener("keydown", onKey, true); };
    const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); zu(); } else if (e.key === "Enter" && !ja.disabled) { e.stopPropagation(); ja.click(); } };
    document.addEventListener("keydown", onKey, true);
    w.querySelector("#geShow").onchange = e => ins.filter((_, n) => !opt.felder[n].typ).forEach(i => { i.type = e.target.checked ? "text" : "password"; });
    w.querySelector("#geDNein").onclick = zu;
    const vg = w.querySelector("#geDVerg");
    if (vg) vg.onclick = async () => {
      err.textContent = ""; vg.disabled = true;
      const zurueck = window.GlutwerkLaden ? GlutwerkLaden.knopf(vg, L("Prüfe …", "Checking …")) : () => {};
      try { await opt.vergessen(); zurueck(); vg.disabled = false; zu(); } catch (e) { zurueck(); vg.disabled = false; err.textContent = e && e.message ? e.message : ""; }
    };
    w.addEventListener("mousedown", e => { if (e.target === w) zu(); });
    ja.onclick = async () => {
      err.textContent = ""; ja.disabled = true;
      const zurueck = window.GlutwerkLaden ? GlutwerkLaden.knopf(ja, L("Einen Moment …", "One moment …")) : () => {};
      try {
        const vals = ins.map(i => i.value);
        const bad = await opt.pruefen(vals);
        if (bad) { err.textContent = bad; zurueck(); ja.disabled = false; return; }
        await opt.aktion(vals); zurueck(); ja.disabled = false; zu();
      } catch (e) { zurueck(); ja.disabled = false; err.textContent = e && e.message ? e.message : L("Das hat nicht geklappt.", "That didn't work."); }
    };
    setTimeout(() => ins[0] && ins[0].focus({ preventScroll: true }), 50);
  }
  /* Passwort vergessen: Foxy gibt im Admin-Menü einen Reset frei (3 Tage, einmalig). Dann geht das Konto ohne Passwort auf und bekommt ein neues. */
  const UUID = /^[0-9a-f-]{36}$/i;
  async function resetFrei(dev) {
    if (!UUID.test(dev || "")) throw new Error(L("Dieses Konto hat noch keine Verbindung zum Server. Ein Reset ist deshalb nicht möglich.", "This account has no connection to the server yet, so it cannot be reset."));
    let r; try { r = JSON.parse(await rpc("glutwerk_pw_reset_frei", { p_devices: [dev] })); } catch (e) { throw new Error(L("Keine Verbindung. Bitte später nochmal versuchen.", "No connection. Please try again later.")); }
    if (!(Array.isArray(r) && r.includes(dev))) throw new Error(L("Für dieses Konto ist kein Passwort-Reset freigegeben. Schreib Foxy (Melden-Knopf) und beweise, dass es dein Konto ist.", "No password reset has been approved for this account. Contact Foxy (report button) and prove it is your account."));
    return true;
  }
  async function resetEinloesen(meta, id, dev) {   // Hash entfernen und beim Server als erledigt melden
    await rpc("glutwerk_pw_reset_erledigt", { p_device: dev }).catch(() => {});
    const a = meta.list.find(x => x.id === id); if (a) { delete a.hash; delete a.salt; } metaSet(meta);
  }
  const PW_MIN = 4;
  const pwSchwach = (a, b) => (a.length < PW_MIN ? L(`Das Passwort braucht mindestens ${PW_MIN} Zeichen.`, `The password needs at least ${PW_MIN} characters.`) : a !== b ? L("Die beiden Passwörter sind nicht gleich.", "The two passwords do not match.") : "");

  /* ---------- Bestätigungs-Fenster für gefährliche Aktionen ---------- */
  function bestaetigen(opt) {
    const w = document.createElement("div");
    w.className = "ge-cw";
    w.setAttribute("role", "alertdialog"); w.setAttribute("aria-modal", "true");
    w.innerHTML = `<div class="ge-c"><h2>⚠️ ${opt.titel}</h2>${opt.html}
      <div class="ge-warn">${L("Das kann nicht rückgängig gemacht werden.", "This cannot be undone.")}</div>
      <label>${L("Zum Bestätigen tippe das Wort", "To confirm, type the word")} <b>${opt.wort[0]}</b></label>
      <input class="ge-in" id="geWort" style="width:100%" autocomplete="off" spellcheck="false">
      <div class="ge-msg err" id="geErr"></div>
      <div class="ge-row" style="margin-top:12px;justify-content:flex-end"><button class="ge-b hot" id="geNein" type="button">${L("Abbrechen", "Cancel")}</button><button class="ge-b red" id="geJa" type="button" disabled>${opt.knopf}</button></div></div>`;
    document.body.appendChild(w);
    const inp = w.querySelector("#geWort"), ja = w.querySelector("#geJa"), err = w.querySelector("#geErr");
    let ok = false, sek = 3, busy = false;
    const passt = () => opt.wort.some(x => inp.value.trim().toLowerCase() === x.toLowerCase());
    const refresh = () => { ja.disabled = busy || !passt() || sek > 0; ja.textContent = passt() && sek > 0 ? `${opt.knopf} (${sek})` : opt.knopf; };
    const t = setInterval(() => { if (sek > 0) { sek--; refresh(); } }, 1000);
    const zu = () => { clearInterval(t); w.remove(); document.removeEventListener("keydown", onKey, true); };
    const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); zu(); } };
    document.addEventListener("keydown", onKey, true);
    inp.addEventListener("input", refresh);
    w.querySelector("#geNein").onclick = zu;
    w.addEventListener("mousedown", e => { if (e.target === w) zu(); });
    ja.onclick = async () => {
      if (!passt() || sek > 0 || busy) return;
      busy = true; refresh(); err.textContent = "";
      const zurueck = window.GlutwerkLaden ? GlutwerkLaden.knopf(ja, L("Einen Moment …", "One moment …")) : () => {};
      try { await opt.aktion(); }
      catch (e) { zurueck(); busy = false; sek = 0; refresh(); err.textContent = opt.fehler || L("Das hat nicht geklappt. Bitte nochmal versuchen.", "That didn't work. Please try again."); }
    };
    setTimeout(() => inp.focus({ preventScroll: true }), 50);
  }

  /* ---------- Das Fenster ---------- */
  let offen = null;
  function open() {
    if (offen) return;
    addCss(); P.addCss();
    const w = document.createElement("div");
    w.className = "ge-wrap";
    w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true");
    offen = w;
    let vol = parseInt(store("glutwerk-cards-vol"), 10); if (!isFinite(vol)) vol = 40;
    const muted = store("glutwerk-cards-mute") === "1";
    w.innerHTML = `<div class="ge">
      <div class="ge-head"><h2>⚙ ${L("Einstellungen", "Settings")}</h2><button class="ge-x" id="geX" type="button" aria-label="${L("Schließen", "Close")}">✕</button></div>

      <div class="ge-sec"><h3>${L("Profil", "Profile")}</h3>
        <div id="gePicks"></div>
        <div class="ge-row"><input class="ge-in" id="geName" maxlength="20" autocomplete="off" spellcheck="false" placeholder="${L("Dein Name", "Your name")}" value="${esc(P.getName())}"><button class="ge-b hot" id="geNameGo" type="button">${L("Übernehmen", "Apply")}</button></div>
        <div class="ge-note">${L("Bis zu 20 Zeichen. Der Name gilt in allen Spielen.", "Up to 20 characters. The name is used in every game.")}</div>
        <div class="ge-msg" id="geProfMsg"></div></div>

      ${window.GlutwerkLogin && GlutwerkLogin.sichtbar() ? `<div class="ge-sec" id="geLogin"></div>` : ""}

      <div class="ge-sec"><h3>${L("Konten auf diesem Gerät", "Accounts on this device")}</h3>
        <div id="geAccs"></div>
        <div class="ge-row"><button class="ge-b" id="geAccPw" type="button">🔑 ${L("Passwort festlegen", "Set password")}</button><button class="ge-b" id="geAccNew" type="button">➕ ${L("Zweites Konto erstellen", "Create second account")}</button></div>
        <div class="ge-note">${L("Jedes Konto hat eigene Glut, Karten, Erfolge, Spielstände und einen eigenen Namen. Hast du mehrere Konten, braucht jedes ein Passwort. Das Passwort bleibt nur auf diesem Gerät und kann nicht zurückgesetzt werden. Es schützt vor versehentlichem Wechseln, ist aber kein Schutz gegen jemanden, der sich mit dem Browser auskennt. Der Chronicles-Spielstand gilt für alle Konten.", "Each account has its own Glut, cards, achievements, game saves and its own name. With several accounts, every account needs a password. The password stays on this device only and cannot be reset. It protects against switching by accident, but not against someone who knows their way around the browser. The Chronicles save is shared by all accounts.")}</div>
        <div class="ge-msg" id="geAccMsg"></div></div>

      <div class="ge-sec"><h3>${L("Sprache", "Language")}</h3>
        <div class="ge-row"><button class="ge-b${LANGNOW === "de" ? " on" : ""}" data-l="de" type="button">Deutsch</button><button class="ge-b${LANGNOW === "en" ? " on" : ""}" data-l="en" type="button">English</button></div></div>

      <div class="ge-sec"><h3>${L("Ton", "Sound")}</h3>
        <div class="ge-line"><span>${L("Lautstärke der Kartenpacks", "Card pack volume")}</span><input class="ge-range" id="geVol" type="range" min="0" max="100" value="${muted ? 0 : vol}"></div>
        <div class="ge-line"><span>${L("Kartenpacks stumm", "Mute card packs")}</span><input type="checkbox" id="geMute"${muted || vol === 0 ? " checked" : ""}></div>
        <div class="ge-note">${L("Die Spiele haben ihre eigenen Tonregler direkt im Spiel.", "The games have their own sound controls inside the game.")}</div></div>

      <div class="ge-sec"><h3>${L("Anzeige", "Display")}</h3>
        ${window.GlutwerkEvents && GlutwerkEvents.aktuell() ? `<div class="ge-line"><span>${L("Event-Deko (Schnee, Blüten, Lichter …)", "Event decoration (snow, petals, lights …)")}</span><input type="checkbox" id="geEv"${GlutwerkEvents.dekoAn() ? " checked" : ""}></div>` : ""}
        <div class="ge-line"><span>${L("Weniger Animationen", "Fewer animations")}</span><input type="checkbox" id="geCalm"${store(CALM_KEY) === "1" ? " checked" : ""}></div>
        <div class="ge-note">${L("Macht Fenster und Effekte auf der Seite ruhiger. Gut für schwächere Geräte.", "Makes windows and effects on the site calmer. Good for slower devices.")}</div></div>

      <div class="ge-sec"><h3>${L("Sicherung", "Backup")}</h3>
        <div class="ge-row"><button class="ge-b" id="geSave" type="button">⬇ ${L("Sicherung speichern", "Save backup")}</button><button class="ge-b" id="geLoad" type="button">⬆ ${L("Sicherung laden", "Load backup")}</button><input type="file" id="geFile" accept=".json,application/json" hidden></div>
        <div class="ge-note">${L("Speichert Glut, Karten, Erfolge und Spielstände als Datei, zum Beispiel für ein neues Gerät. Der Spielstand von Chronicles ist nicht dabei.", "Saves Glut, cards, achievements and game saves as a file, for example for a new device. The Chronicles save is not included.")}</div>
        <div class="ge-msg" id="geBackMsg"></div></div>

      <div class="ge-sec"><h3>${L("Datenschutz", "Privacy")}</h3>
        <div class="ge-row"><a class="ge-b" href="${(P.base || "")}datenschutz/" target="_blank" rel="noopener" style="text-decoration:none;display:inline-block">🔒 ${L("Was wird gespeichert?", "What is saved?")}</a></div></div>
      <div class="ge-sec"><details><summary>⚠ ${L("Gefahrenzone", "Danger zone")}</summary>
        <div class="ge-danger"><b>${L("Fortschritt zurücksetzen", "Reset progress")}</b>
          <p>${L("Du fängst wieder bei 0 an: Glut, Karten, Erfolge, Spielstände, Name und Profilbild werden gelöscht. Dein Konto und deine Einstellungen bleiben.", "You start over from 0: Glut, cards, achievements, game saves, name and profile picture are deleted. Your account and settings stay.")}</p>
          <button class="ge-b red" id="geReset" type="button">${L("Zurücksetzen…", "Reset…")}</button></div>
        <div class="ge-danger"><b>${L("Konto löschen", "Delete account")}</b>
          <p>${L("Dein Konto wird gelöscht und alles auf diesem Gerät entfernt. Danach bist du wie ein neuer Besucher und hast kein Konto mehr.", "Your account is deleted and everything on this device is removed. Afterwards you are like a new visitor with no account.")}</p>
          <button class="ge-b red" id="geDel" type="button">${L("Konto löschen…", "Delete account…")}</button></div>
      </details></div>
    </div>`;
    document.body.appendChild(w);

    const $ = id => w.querySelector("#" + id);
    const vorher = document.activeElement;
    const zu = () => { w.remove(); offen = null; document.removeEventListener("keydown", onKey); try { if (vorher && vorher.focus && document.contains(vorher)) vorher.focus({ preventScroll: true }); } catch (e) {} };
    const onKey = e => {
      if (document.querySelector(".ge-cw")) return;
      if (e.key === "Escape") { zu(); return; }
      if (e.key === "Tab") {   // Tab bleibt im Fenster
        const f = [...w.querySelectorAll("button, a[href], input, summary")].filter(x => !x.disabled && x.getClientRects().length > 0 && (x.tagName === "SUMMARY" || !x.closest("details:not([open])")));
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (!w.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    w.setAttribute("aria-label", L("Einstellungen", "Settings"));
    const mt = w.querySelector("#geMute"), cm = w.querySelector("#geCalm"), vl = w.querySelector("#geVol");
    if (mt) mt.setAttribute("aria-label", L("Kartenpacks stumm", "Mute card packs"));
    if (cm) cm.setAttribute("aria-label", L("Weniger Animationen", "Fewer animations"));
    if (vl) vl.setAttribute("aria-label", L("Lautstärke der Kartenpacks", "Card pack volume"));
    setTimeout(() => { const x = w.querySelector("#geX"); if (x && offen === w) x.focus({ preventScroll: true }); }, 30);
    $("geX").onclick = zu;
    w.addEventListener("mousedown", e => { if (e.target === w) zu(); });

    /* Profil */
    const pk = P.picker($("gePicks"), P.getAvatar());
    const pm = $("geProfMsg");
    $("geName").addEventListener("keydown", e => { if (e.key === "Enter") $("geNameGo").click(); });
    $("geNameGo").onclick = async () => {
      const n = P.cleanName($("geName").value);
      if (!n) { pm.className = "ge-msg err"; pm.textContent = L("Bitte gib einen Namen ein.", "Please enter a name."); return; }
      const gb = $("geNameGo"); const zurueck = window.GlutwerkLaden ? GlutwerkLaden.knopf(gb, L("Prüfe …", "Checking …")) : (gb.disabled = true, () => { gb.disabled = false; });
      const bad = await P.pruefeName(n);
      zurueck();
      if (bad) { pm.className = "ge-msg err"; pm.textContent = P.nameMsg(bad); return; }
      P.setName(n); P.setAvatar(pk.get());
      try { window.dispatchEvent(new CustomEvent("glutwerk-profil")); } catch (e) {}
      $("geName").value = n; pm.className = "ge-msg"; pm.textContent = L("Gespeichert!", "Saved!");
    };

    if ($("geLogin")) GlutwerkLogin.abschnitt($("geLogin"));

    /* Konten */
    const am = $("geAccMsg");
    const zeigeAcc = () => {
      const m = metaGet(), box = $("geAccs");
      const list = m ? m.list : [{ id: "a" }], akt = m ? m.active : "a", hat = m ? m.list.find(a => a.id === m.active) : null;
      box.innerHTML = list.map(a => `<div class="ge-acc${a.id === akt ? " on" : ""}"><b>${a.hash ? "🔒 " : ""}${esc(accName(a, a.id === akt))}</b>${a.id === akt ? `<span class="ge-note" style="margin:0">${L("aktiv", "active")}</span>` : `<button class="ge-b hot" data-sw="${esc(a.id)}" type="button">${L("Wechseln", "Switch")}</button><button class="ge-b" data-rm="${esc(a.id)}" type="button">${L("Entfernen", "Remove")}</button>`}</div>`).join("");
      /* Hat Foxy für ein Konto einen Reset freigegeben? Dann Knopf direkt dort anzeigen */
      if (m) {
        const devs = {}; m.list.forEach(a => { const d = a.id === akt ? store("glutwerk-device") : stashGet(a.id)["glutwerk-device"]; if (UUID.test(d || "") && a.hash) devs[a.id] = d; });
        const ids = Object.values(devs);
        if (ids.length) rpc("glutwerk_pw_reset_frei", { p_devices: ids }).then(t => {
          let fr; try { fr = JSON.parse(t); } catch (e) { return; }
          if (!Array.isArray(fr) || !fr.length || !box.isConnected) return;
          [...box.querySelectorAll(".ge-acc")].forEach((row, i) => {
            const a = m.list[i]; if (!a || !fr.includes(devs[a.id]) || row.querySelector("[data-rs]")) return;
            const b = document.createElement("button"); b.className = "ge-b hot"; b.dataset.rs = a.id; b.type = "button";
            b.textContent = "🔑 " + L("Passwort zurücksetzen", "Reset password");
            b.onclick = async () => {
              b.disabled = true;
              try {
                const mm = metaGet(), id = a.id, dev = devs[id];
                await resetEinloesen(mm, id, dev);
                if (id === mm.active) { am.className = "ge-msg"; am.textContent = L("Das Passwort wurde zurückgesetzt. Lege jetzt ein neues fest.", "The password was reset. Set a new one now."); zeigeAcc(); setTimeout(() => $("geAccPw").click(), 50); }
                else accWechseln(mm, id, stashGet(id));
              } catch (e) { b.disabled = false; am.className = "ge-msg err"; am.textContent = e.message; }
            };
            row.appendChild(b);
          });
        }).catch(() => {});
      }
      $("geAccPw").textContent = "🔑 " + (hat && hat.hash ? L("Passwort ändern", "Change password") : L("Passwort festlegen", "Set password"));
      $("geAccNew").disabled = list.length >= 5; if (list.length >= 5) $("geAccNew").title = L("Höchstens 5 Konten", "At most 5 accounts");
      box.querySelectorAll("[data-sw]").forEach(b => b.onclick = () => {
        const mm = metaGet(), ziel = mm.list.find(a => a.id === b.dataset.sw); if (!ziel) return;
        dialog({ titel: L("Konto wechseln", "Switch account"), html: `<p style="font-size:14px;margin-bottom:10px">${L("Passwort für", "Password for")} <b>${esc(accName(ziel, false))}</b></p>`, felder: [{ label: L("Passwort", "Password") }], knopf: L("Wechseln", "Switch"),
          vergessen: async () => { await resetFrei(stashGet(ziel.id)["glutwerk-device"]); await resetEinloesen(mm, ziel.id, stashGet(ziel.id)["glutwerk-device"]); accWechseln(mm, ziel.id, stashGet(ziel.id)); },
          pruefen: async v => (await pwOk(ziel, v[0])) ? "" : L("Falsches Passwort.", "Wrong password."),
          aktion: async () => accWechseln(mm, ziel.id, stashGet(ziel.id)) });
      });
      box.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => {
        const mm = metaGet(), ziel = mm.list.find(a => a.id === b.dataset.rm); if (!ziel) return;
        dialog({ titel: L("Konto entfernen", "Remove account"), html: `<p style="font-size:14px;margin-bottom:10px">${L("Das Konto", "The account")} <b>${esc(accName(ziel, false))}</b> ${L("wird gelöscht (Glut, Karten, Spielstände, auch beim Server). Das kann nicht rückgängig gemacht werden.", "will be deleted (Glut, cards, game saves, also on the server). This cannot be undone.")}</p>`, felder: [{ label: L("Passwort dieses Kontos", "Password of this account") }], knopf: L("Endgültig entfernen", "Remove for good"),
          pruefen: async v => (await pwOk(ziel, v[0])) ? "" : L("Falsches Passwort.", "Wrong password."),
          aktion: async () => {
            const dev = stashGet(ziel.id)["glutwerk-device"];
            if (/^[0-9a-f-]{36}$/i.test(dev || "")) await rpc("glutwerk_konto_loeschen", { p_device: dev }).catch(() => { throw new Error(L("Keine Verbindung: Es wurde nichts gelöscht.", "No connection: nothing was deleted.")); });
            mm.list = mm.list.filter(a => a.id !== ziel.id); try { localStorage.removeItem(STASH + ziel.id); } catch (e) {}
            if (window.GlutwerkLogin) GlutwerkLogin.vergessen(dev);
            metaSet(mm); am.className = "ge-msg"; am.textContent = L("Konto entfernt.", "Account removed."); zeigeAcc();
          } });
      });
    };
    zeigeAcc();
    { const h = e => { if (!w.isConnected) removeEventListener("glutwerk-login", h); else zeigeAcc(); }; addEventListener("glutwerk-login", h); }
    { const m0 = metaGet(); if (m0 && m0.list.length > 1 && !m0.list.find(a => a.id === m0.active).hash) setTimeout(() => { am.className = "ge-msg err"; am.textContent = L("Dein Passwort wurde zurückgesetzt. Mit mehreren Konten braucht jedes Konto ein Passwort, bitte lege eins fest.", "Your password was reset. With several accounts each one needs a password, please set one."); $("geAccPw").click(); }, 200); }
    $("geAccPw").onclick = () => {
      if (window.GlutwerkLogin && GlutwerkLogin.aktiv()) { GlutwerkLogin.pwAendern(() => { am.className = "ge-msg"; am.textContent = L("Passwort gespeichert.", "Password saved."); }); return; }
      const m = metaGet(), cur = m ? m.list.find(a => a.id === m.active) : null;
      const felder = [];
      if (cur && cur.hash) felder.push({ label: L("Aktuelles Passwort", "Current password") });
      felder.push({ label: L("Neues Passwort", "New password") }, { label: L("Neues Passwort wiederholen", "Repeat new password") });
      const n = felder.length;
      dialog({ titel: L("Passwort für dieses Konto", "Password for this account"), html: `<p style="font-size:13px;color:#c3c9d6;margin-bottom:10px">${L("Mindestens 4 Zeichen. Es gibt keine Wiederherstellung, merk es dir gut.", "At least 4 characters. There is no recovery, so remember it.")}</p>`, felder, knopf: L("Speichern", "Save"),
        vergessen: cur && cur.hash ? async () => { await resetFrei(store("glutwerk-device")); const mm = metaGet(); await resetEinloesen(mm, mm.active, store("glutwerk-device")); am.className = "ge-msg"; am.textContent = L("Das Passwort wurde zurückgesetzt. Lege jetzt ein neues fest.", "The password was reset. Set a new one now."); zeigeAcc(); setTimeout(() => $("geAccPw").click(), 50); } : null,
        pruefen: async v => { if (cur && cur.hash && !(await pwOk(cur, v[0]))) return L("Das aktuelle Passwort stimmt nicht.", "The current password is wrong."); return pwSchwach(v[n - 2], v[n - 1]); },
        aktion: async v => {
          const mm = metaGet() || { v: 1, active: "a", list: [{ id: "a" }] };
          Object.assign(mm.list.find(a => a.id === mm.active), await pwNeu(v[n - 2])); metaSet(mm);
          am.className = "ge-msg"; am.textContent = L("Passwort gespeichert.", "Password saved."); zeigeAcc();
        } });
    };
    $("geAccNew").onclick = () => {
      const m = metaGet(), cur = m ? m.list.find(a => a.id === m.active) : null, hatPw = !!(cur && cur.hash);
      const felder = [];
      if (!hatPw) felder.push({ label: L("Passwort für dein jetziges Konto", "Password for your current account") }, { label: L("… wiederholen", "… repeat") });
      felder.push({ label: L("Passwort für das neue Konto", "Password for the new account") }, { label: L("… wiederholen", "… repeat") });
      dialog({ titel: L("Zweites Konto erstellen", "Create second account"), html: `<p style="font-size:13px;color:#c3c9d6;margin-bottom:10px">${L("Das neue Konto startet bei 0 und bekommt einen eigenen Namen. Mit mehreren Konten braucht jedes ein Passwort (mindestens 4 Zeichen, keine Wiederherstellung). Zurück kommst du über Einstellungen → Konten.", "The new account starts at 0 and gets its own name. With several accounts every account needs a password (at least 4 characters, no recovery). You get back via Settings → Accounts.")}</p>`, felder, knopf: L("Konto erstellen", "Create account"),
        pruefen: async v => pwSchwach(v[felder.length - 2], v[felder.length - 1]) || (!hatPw ? pwSchwach(v[0], v[1]) : ""),
        aktion: async v => {
          const mm = m || { v: 1, active: "a", list: [{ id: "a" }] };
          if (!hatPw) Object.assign(mm.list.find(a => a.id === mm.active), await pwNeu(v[0]));
          const id = "k" + Date.now().toString(36), neu = Object.assign({ id }, await pwNeu(v[felder.length - 2]));
          mm.list.push(neu);
          accWechseln(mm, id, {});
        } });
    };

    /* Sprache */
    w.querySelectorAll("[data-l]").forEach(b => b.onclick = () => {
      const l = b.dataset.l; if (l === LANGNOW) return;
      store("glutwerk-lang", l); store("thyrv-lang", l); location.reload();   // gilt für die ganze Seite und Foxys Welt
    });

    /* Ton */
    const vr = $("geVol"), vm = $("geMute");
    const tell = () => { try { window.dispatchEvent(new CustomEvent("glutwerk-settings")); } catch (e) {} };
    vr.oninput = () => { const v = +vr.value; vm.checked = v === 0; store("glutwerk-cards-vol", String(v)); store("glutwerk-cards-mute", v === 0 ? "1" : "0"); tell(); };
    vm.onchange = () => {
      let v = parseInt(store("glutwerk-cards-vol"), 10); if (!isFinite(v)) v = 40;
      if (!vm.checked && v === 0) { v = 40; store("glutwerk-cards-vol", "40"); }
      store("glutwerk-cards-mute", vm.checked ? "1" : "0"); vr.value = vm.checked ? 0 : v; tell();
    };

    /* Anzeige */
    $("geCalm").onchange = e => { store(CALM_KEY, e.target.checked ? "1" : "0"); applyCalm(); if (window.GlutwerkEvents) GlutwerkEvents.neuZeichnen(); };
    if ($("geEv")) $("geEv").onchange = e => GlutwerkEvents.dekoSetzen(e.target.checked);

    /* Sicherung */
    const bm = $("geBackMsg");
    $("geSave").onclick = () => { sicherungSpeichern(); bm.className = "ge-msg"; bm.textContent = L("Sicherung gespeichert (Download).", "Backup saved (download)."); };
    $("geLoad").onclick = () => $("geFile").click();
    $("geFile").onchange = e => {
      const f = e.target.files[0]; e.target.value = ""; if (!f) return;
      if (f.size > 5e6) { bm.className = "ge-msg err"; bm.textContent = L("Die Datei ist zu groß.", "The file is too large."); return; }
      f.text().then(t => {
        const keys = sicherungLesen(t); bm.textContent = "";
        bestaetigen({
          titel: L("Sicherung laden?", "Load backup?"),
          html: `<ul><li>${L("Dein aktueller Fortschritt auf diesem Gerät wird durch die Sicherung ersetzt.", "Your current progress on this device is replaced by the backup.")}</li><li>${Object.keys(keys).length} ${L("Einträge werden geladen.", "entries will be loaded.")}</li></ul>`,
          wort: [L("LADEN", "LOAD"), "LADEN", "LOAD"], knopf: L("Sicherung laden", "Load backup"),
          aktion: async () => { window.__gwGone = true; window.__gwSilent = true; wipeKeys(false); Object.entries(keys).forEach(([k, v]) => store(k, v)); location.reload(); },
        });
      }).catch(err => { bm.className = "ge-msg err"; bm.textContent = err.message; });
    };

    /* Gefahrenzone */
    const sicherungHinweis = L("Tipp: Speichere vorher oben eine Sicherung.", "Tip: save a backup above first.");
    $("geReset").onclick = () => bestaetigen({
      titel: L("Fortschritt zurücksetzen?", "Reset progress?"),
      html: `<ul><li>${L("Glut, Staub, Karten und Decks sind weg.", "Glut, dust, cards and decks are gone.")}</li><li>${L("Erfolge und Spielstände aller Spiele sind weg.", "Achievements and game saves of all games are gone.")}</li><li>${L("Name und Profilbild werden gelöscht, du wählst sie neu aus.", "Name and profile picture are deleted, you pick them again.")}</li><li>${L("Bleiben: dein Konto, Sprache und Tonregler.", "Stays: your account, language and sound settings.")}</li>${window.GlutwerkLogin && GlutwerkLogin.aktiv() ? `<li><b>${L("Du bist angemeldet: Das gilt auf allen deinen Geräten.", "You are signed in: this applies to all your devices.")}</b></li>` : ""}</ul><p style="font-size:13px;color:#c3c9d6">${sicherungHinweis}</p>`,
      wort: [L("ZURÜCKSETZEN", "RESET"), "ZURÜCKSETZEN", "RESET"], knopf: L("Alles zurücksetzen", "Reset everything"),
      aktion: async () => wipeAndReload(false),
    });
    $("geDel").onclick = () => bestaetigen({
      titel: L("Konto löschen?", "Delete account?"),
      html: `<ul><li>${L("Dein Konto bei Foxy wird gelöscht, auch Nachrichten an dich.", "Your account at Foxy is deleted, including messages to you.")}</li><li>${L("Alles auf diesem Gerät wird entfernt: Glut, Karten, Erfolge, Spielstände, Name, Bild und Einstellungen.", "Everything on this device is removed: Glut, cards, achievements, game saves, name, picture and settings.")}</li><li>${L("Du bist danach ein neuer Besucher und startest bei 0.", "Afterwards you are a new visitor starting from 0.")}</li>${window.GlutwerkLogin && GlutwerkLogin.aktiv() ? `<li><b>${L("Auch der Fortschritt im Konto wird gelöscht. Willst du nur dieses Gerät abmelden, nimm „Abmelden“.", "The progress in your account is deleted too. To only sign out this device, use “Sign out”.")}</b></li>` : ""}</ul><p style="font-size:13px;color:#c3c9d6">${sicherungHinweis}</p>`,
      wort: [L("LÖSCHEN", "DELETE"), "LÖSCHEN", "DELETE"], knopf: L("Konto endgültig löschen", "Delete account for good"),
      fehler: L("Keine Verbindung: Das Konto konnte nicht gelöscht werden, es wurde nichts verändert. Bitte nochmal versuchen.", "No connection: the account could not be deleted and nothing was changed. Please try again."),
      aktion: kontoLoeschen,
    });
  }

  /* ---------- Zahnrad-Knopf in der Leiste ---------- */
  function knopf() {
    if (document.getElementById("geBtn")) return;
    addCss();
    const b = document.createElement("button");
    b.id = "geBtn"; b.type = "button"; b.className = "ge-btn";
    b.title = L("Einstellungen", "Settings"); b.setAttribute("aria-label", b.title);
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`;
    b.onclick = open;
    /* Immer ganz rechts in der Glutwerk-Leiste: hinter dem Namens-Knopf (Spiele), sonst am Ende der Leiste
       (Foxys Welt hat die Leiste als .gw-bar). */
    const nb = document.getElementById("nameBtn"), bar = document.querySelector(".gw-bar"), h = document.querySelector("header");
    if (nb && nb.parentNode) nb.parentNode.insertBefore(b, nb.nextSibling);
    else if (bar) { b.style.marginLeft = "auto"; bar.appendChild(b); }
    else if (h) h.appendChild(b);
    else { b.style.cssText = "position:fixed;top:12px;right:12px;z-index:300"; document.body.appendChild(b); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", knopf); else knopf();

  window.GlutwerkEinst = { open, PREFIXES, KEEP, L,
    konten: { esc, addCss, isOwn, ownKeys, metaGet, metaSet, stashGet, pwNeu, pwOk, accWechseln, dialog, lokalEntfernen, herunterladen } };   // für anmelden.js
})();
