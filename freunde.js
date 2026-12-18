/* =========================================================
   GLUTWERK · Freunde
   Knopf (👥) links neben dem Zahnrad, Fenster mit Freundesliste.
   - Freunde hinzufügen per Namen (Namen sind eindeutig). Der andere kann annehmen, ablehnen oder blockieren.
   - Kein Chat, keine Verlaufsdaten: pro Freundespaar gibt es nur eine kleine Zeile in glutwerk_freunde
     (Funktionen glutwerk_freunde_liste / _freund_anfrage / _freund_aktion, Geräte-ID wie in konto.js).
   - Es wird nur beim Laden der Seite (für die Zahl offener Anfragen) und beim Öffnen/Handeln abgefragt, kein Dauer-Abruf.
   - Wer dich blockiert hat, sieht für dich „Name nicht gefunden“; offene Anfragen verfallen nach 30 Tagen.
   Laden nach einstellungen.js (der Knopf wird vor das Zahnrad gesetzt).
   ========================================================= */
(function () {
  const DB_URL = "https://fqidanxjcwdpjdtngimu.supabase.co";
  const DB_KEY = "sb_publishable_BSiWVUEtRP2hE6RL77pI8Q_J57eHlaj";
  const P = window.GlutwerkProfil;
  if (!P) return;
  function store(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  const LANGNOW = window.LANG || (store("thyrv-lang") === "en" || store("glutwerk-lang") === "en" ? "en" : "de");
  const L = window.L || ((de, en) => (LANGNOW === "en" && en != null ? en : de));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const device = () => { const id = store("glutwerk-device"); return /^[0-9a-f-]{36}$/i.test(id || "") ? id : null; };
  function rpc(fn, body) {
    return fetch(`${DB_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: DB_KEY, Authorization: "Bearer " + DB_KEY },
      body: JSON.stringify(body),
    }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); }).then(t => t ? JSON.parse(t) : null);
  }

  const MELDUNG = {
    gesendet: ["Anfrage gesendet!", "Request sent!"],
    befreundet: ["Ihr seid jetzt Freunde!", "You're friends now!"],
    schon: ["Ihr seid schon Freunde.", "You're already friends."],
    selbst: ["Das bist du selbst 🙂", "That's you 🙂"],
    nicht_gefunden: ["Diesen Namen gibt es nicht. Achte auf die genaue Schreibweise.", "No one has that name. Check the exact spelling."],
    du_blockierst: ["Du hast diese Person blockiert. Heb die Blockierung unten auf, wenn du sie hinzufügen willst.", "You blocked this person. Unblock them below to add them."],
    zu_viele: ["Du hast schon 20 offene Anfragen. Warte, bis jemand antwortet.", "You already have 20 open requests. Wait for replies."],
    ziel_voll: ["Diese Person kann gerade keine weiteren Anfragen bekommen.", "This person can't receive more requests right now."],
    limit_du: ["Du hast schon 50 Freunde, das ist das Maximum.", "You already have 50 friends, the maximum."],
    limit_ziel: ["Diese Person hat schon 50 Freunde.", "This person already has 50 friends."],
    kein_konto: ["Dein Konto ist noch nicht verbunden. Lade die Seite neu und versuche es nochmal.", "Your account isn't connected yet. Reload the page and try again."],
    fehler: ["Keine Verbindung. Bitte später nochmal versuchen.", "No connection. Please try again later."],
  };
  const msgOf = k => { const m = MELDUNG[k] || MELDUNG.fehler; return L(m[0], m[1]); };

  const css = `
.fr-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;width:38px;height:38px;border-radius:8px;background:var(--bg2,#12151d);border:1px solid var(--line,#252b3a);color:var(--muted,#8a93a8);cursor:pointer;margin-right:8px}
.fr-btn:hover{border-color:var(--accent,#ff6a2b);color:var(--text,#e8ebf2)}
.fr-btn svg{width:20px;height:20px}
.fr-dot{position:absolute;top:-6px;right:-6px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#ff4d4d;color:#fff;font:700 11px/18px Inter,system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #0b0d13}
.fr-dot[hidden]{display:none}
.fr-wrap{position:fixed;inset:0;z-index:445;display:flex;align-items:flex-start;justify-content:center;padding:16px;background:rgba(3,4,8,.84);backdrop-filter:blur(5px);overflow:auto;animation:frFade .25s}
@keyframes frFade{from{opacity:0}}
.fr{width:min(520px,100%);margin:auto;padding:20px 20px 16px;border-radius:18px;color:#e8ebf2;font-family:Inter,system-ui,sans-serif;background:linear-gradient(160deg,#141a14,#12151d);border:1px solid rgba(61,220,151,.4);box-shadow:0 20px 60px rgba(0,0,0,.6)}
.fr-head{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.fr-head h2{flex:1;font-family:Rajdhani,sans-serif;font-size:30px;text-transform:uppercase;letter-spacing:1px;line-height:1}
.fr-x{width:34px;height:34px;border-radius:8px;border:1px solid #2a3040;background:rgba(255,255,255,.05);color:#e8ebf2;font-size:18px;cursor:pointer}
.fr-add{display:flex;gap:8px}
.fr-add input{flex:1;min-width:0;padding:11px 12px;border-radius:10px;border:1px solid #2a3040;background:#0d1017;color:#e8ebf2;font:600 15px Inter,system-ui,sans-serif}
.fr-add input:focus{outline:none;border-color:#3ddc97}
.fr-go{padding:0 16px;border-radius:10px;border:none;background:linear-gradient(135deg,#3ddc97,#1fa56f);color:#06130d;font:800 14px Inter,system-ui,sans-serif;cursor:pointer}
.fr-go:disabled{opacity:.6}
.fr-msg{min-height:18px;margin:8px 0 2px;font-size:13px;color:#9fe8c6}
.fr-msg.err{color:#ff8a8a}
.fr h3{margin:14px 0 6px;font:700 12px Inter,system-ui,sans-serif;text-transform:uppercase;letter-spacing:1.2px;color:#8a93a8}
.fr-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);margin-bottom:6px}
.fr-row .nm{flex:1;min-width:0;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fr-lv{flex:none;padding:1px 7px;border-radius:8px;background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#1a0f08;font:800 11px/16px Inter,system-ui,sans-serif}.fr-ti{flex:none;font:700 10px/15px Inter,system-ui,sans-serif;color:#c3c9d6;padding:0 6px;border-radius:7px;border:1px solid rgba(255,255,255,.2);white-space:nowrap}
.fr-rk{width:26px;text-align:center;font-weight:800}.fr-row.me{border-color:rgba(255,179,71,.55);background:rgba(255,179,71,.08)}
.fr-on{display:inline-block;width:9px;height:9px;border-radius:50%;background:#3a4256;flex:none}
.fr-on.on{background:#3ddc97;box-shadow:0 0 8px #3ddc97}
.fr-b{padding:6px 10px;border-radius:8px;border:1px solid #2a3040;background:rgba(255,255,255,.05);color:#e8ebf2;font:700 12.5px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.fr-b.ok{background:#1fa56f;border-color:#1fa56f;color:#06130d}
.fr-b.bad{color:#ff9a9a}
.fr-b.arm{background:#8a2020;border-color:#ff4d4d;color:#fff}
.fr-leer{font-size:13.5px;color:#8a93a8;padding:6px 2px}
.fr-hint{margin-top:12px;font-size:12px;color:#7d869a;line-height:1.5}
.fr-wrap :focus-visible{outline:2px solid #3ddc97;outline-offset:2px}
@media (max-width:640px){.fr-btn{margin-right:6px}}
`;
  function addCss() { if (document.getElementById("frCss")) return; const s = document.createElement("style"); s.id = "frCss"; s.textContent = css; document.head.appendChild(s); }

  let daten = null, dot = null, wrap = null;
  function badge() {
    if (!dot) return;
    const n = daten && daten.eingehend ? daten.eingehend.length : 0;
    dot.hidden = !n; dot.textContent = n > 9 ? "9+" : String(n);
  }
  function laden() {
    const d = device(); if (!d) return Promise.resolve(null);
    return rpc("glutwerk_freunde_liste", { p_device: d }).then(r => { daten = r; badge(); return r; }).catch(() => null);
  }
  const sid = v => (typeof v === "string" && /^[a-z0-9-]{1,20}$/.test(v) ? v : "");
  const av = n => P.avatarHTML(n.avatar, 30, sid(n.rahmen) ? "sh-f-" + sid(n.rahmen) : "");
  const nmHtml = n => `<span class="nm${sid(n.farbe) ? " sh-c-" + sid(n.farbe) : ""}">${esc(n.name)}</span>`;
  const tiHtml = n => { const t = sid(n.titel) && window.GlutwerkShop && GlutwerkShop.TITEL.find(x => x.id === n.titel); return t ? `<span class="fr-ti">${esc(window.EN ? t.en : t.de)}</span>` : ""; };
  const sektion = (titel, arr, zeile, leer) => (arr.length || leer)
    ? `<h3>${titel}${arr.length ? " · " + arr.length : ""}</h3>` + (arr.length ? arr.map(zeile).join("") : `<div class="fr-leer">${leer}</div>`) : "";

  const lvChip = n => n.lv ? `<span class="fr-lv" title="${L("Level", "Level")} ${n.lv}">Lv ${n.lv}</span>` : "";
  const nachLevel = arr => arr.slice().sort((a, b) => (b.lv || 0) - (a.lv || 0) || String(a.name).localeCompare(b.name));
  function rangliste(d) {
    const alle = d.freunde.filter(f => f.lv);
    const ich = d.ich && d.ich.lv ? d.ich : (window.GlutwerkLevel ? { name: L("Du", "You"), avatar: null, lv: GlutwerkLevel.state().lv } : null);
    if (!ich || !alle.length) return "";
    const liste = nachLevel(alle.concat([Object.assign({}, ich, { ich: 1 })])).slice(0, 10);
    const med = ["🥇", "🥈", "🥉"];
    return `<h3>🏆 ${L("Level-Rangliste", "Level leaderboard")}</h3>` + liste.map((n, i) => `<div class="fr-row${n.ich ? " me" : ""}"><span class="fr-rk">${med[i] || i + 1}</span>${n.avatar != null ? av(n) : ""}${n.ich ? `<span class="nm">${esc(L("Du", "You"))}</span>` : nmHtml(n)}<span class="fr-lv">Lv ${n.lv}</span></div>`).join("");
  }
  function render() {
    if (!wrap) return;
    const d = daten || { freunde: [], eingehend: [], gesendet: [], blockiert: [] };
    const nm = n => `data-n="${esc(n.name)}"`;
    wrap.querySelector(".fr-list").innerHTML =
      sektion(L("Anfragen an dich", "Requests to you"), d.eingehend, n =>
        `<div class="fr-row">${av(n)}<span class="nm">${esc(n.name)}</span><button class="fr-b ok" data-a="annehmen" ${nm(n)}>✓ ${L("Annehmen", "Accept")}</button><button class="fr-b" data-a="ablehnen" ${nm(n)}>${L("Ablehnen", "Decline")}</button><button class="fr-b bad" data-a="blockieren" data-arm="1" ${nm(n)} title="${L("Blockieren", "Block")}">🚫</button></div>`) +
      sektion(L("Deine Freunde", "Your friends"), nachLevel(d.freunde), n =>
        `<div class="fr-row">${av(n)}${nmHtml(n)}${tiHtml(n)}${lvChip(n)}<span class="fr-on ${n.online ? "on" : ""}" title="${n.online ? L("gerade online", "online now") : L("offline", "offline")}"></span><button class="fr-b bad" data-a="entfernen" data-arm="1" ${nm(n)}>${L("Entfernen", "Remove")}</button><button class="fr-b bad" data-a="blockieren" data-arm="1" ${nm(n)} title="${L("Blockieren", "Block")}">🚫</button></div>`,
        L("Noch keine Freunde. Gib oben den genauen Namen einer Person ein.", "No friends yet. Enter someone's exact name above.")) +
      rangliste(d) +
      sektion(L("Gesendet", "Sent"), d.gesendet, n =>
        `<div class="fr-row">${av(n)}<span class="nm">${esc(n.name)}</span><span class="fr-leer">${L("wartet …", "waiting …")}</span><button class="fr-b" data-a="zurueckziehen" ${nm(n)}>${L("Zurückziehen", "Withdraw")}</button></div>`) +
      sektion(L("Blockiert", "Blocked"), d.blockiert, n =>
        `<div class="fr-row">${av(n)}<span class="nm">${esc(n.name)}</span><button class="fr-b" data-a="entblocken" ${nm(n)}>${L("Entblocken", "Unblock")}</button></div>`);
  }
  function say(t, err) { const m = wrap && wrap.querySelector(".fr-msg"); if (m) { m.textContent = t; m.className = "fr-msg" + (err ? " err" : ""); } }

  function open() {
    if (wrap) return;
    addCss();
    wrap = document.createElement("div"); wrap.className = "fr-wrap";
    wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true");
    wrap.innerHTML = `<div class="fr">
      <div class="fr-head"><h2>👥 ${L("Freunde", "Friends")}</h2><button class="fr-x" aria-label="${L("Schließen", "Close")}">✕</button></div>
      <div class="fr-add"><input id="frName" maxlength="20" autocomplete="off" spellcheck="false" placeholder="${L("Name der Person", "Person's name")}"><button class="fr-go">${L("Hinzufügen", "Add")}</button></div>
      <div class="fr-msg" role="status"></div>
      <div class="fr-list">${window.GlutwerkLaden ? GlutwerkLaden.zeile(L("Lade Freunde …", "Loading friends …")) : ""}</div>
      <div class="fr-hint">${L("Der andere muss deine Anfrage annehmen. Wer dich blockiert, bekommt von dir nichts mehr mit. Es gibt keinen Chat: Freunde sehen nur Namen, Bild, Level und ob du gerade online bist.", "The other person has to accept your request. Someone who blocks you won't hear from you any more. There's no chat: friends only see your name, picture, level and whether you're online.")}</div>
    </div>`;
    document.body.appendChild(wrap);
    const input = wrap.querySelector("#frName"), go = wrap.querySelector(".fr-go");
    const vorher = document.activeElement;
    const FOK = "button:not([disabled]),input:not([disabled]),a[href]";
    const tabFalle = e => {
      if (e.key !== "Tab" || !wrap) return;
      const l = [...wrap.querySelectorAll(FOK)].filter(x => x.offsetParent !== null); if (!l.length) return;
      const f = l[0], z = l[l.length - 1];
      if (!wrap.contains(document.activeElement)) { e.preventDefault(); f.focus(); }
      else if (e.shiftKey && document.activeElement === f) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); f.focus(); }
    };
    const zu = () => { if (!wrap) return; wrap.remove(); wrap = null; document.removeEventListener("keydown", esc2); badge(); try { if (vorher && vorher.focus && document.contains(vorher)) vorher.focus({ preventScroll: true }); } catch (e) {} };
    const esc2 = e => { if (e.key === "Escape") zu(); else tabFalle(e); };
    document.addEventListener("keydown", esc2);
    wrap.setAttribute("aria-label", L("Freunde", "Friends"));
    wrap.querySelector(".fr-x").onclick = zu;
    wrap.addEventListener("mousedown", e => { if (e.target === wrap) zu(); });

    async function hinzu() {
      const n = (input.value || "").trim(); if (!n) { input.focus(); return; }
      const d = device(); if (!d) { say(msgOf("kein_konto"), true); return; }
      const zurueck = window.GlutwerkLaden ? GlutwerkLaden.knopf(go, "…") : (go.disabled = true, () => { go.disabled = false; });
      let r; try { r = await rpc("glutwerk_freund_anfrage", { p_device: d, p_name: n }); } catch (e) { r = "fehler"; }
      zurueck();
      const gut = r === "gesendet" || r === "befreundet" || r === "schon";
      say(msgOf(r), !gut);
      if (gut) input.value = "";
      if (wrap) { await laden(); render(); }
    }
    go.onclick = hinzu;
    input.addEventListener("keydown", e => { if (e.key === "Enter") hinzu(); });

    wrap.querySelector(".fr-list").addEventListener("click", async e => {
      const b = e.target.closest("button[data-a]"); if (!b) return;
      if (b.dataset.arm && !b.classList.contains("arm")) {   /* gefährliche Knöpfe brauchen einen zweiten Klick */
        const alt = b.textContent; b.classList.add("arm"); b.textContent = L("Sicher?", "Sure?");
        setTimeout(() => { if (b.isConnected) { b.classList.remove("arm"); b.textContent = alt; } }, 3000);
        return;
      }
      const d = device(); if (!d) return;
      b.disabled = true;
      let r; try { r = await rpc("glutwerk_freund_aktion", { p_device: d, p_name: b.dataset.n, p_aktion: b.dataset.a }); } catch (er) { r = "fehler"; }
      if (r === "limit_du" || r === "limit_ziel") say(msgOf(r), true);
      else if (r === "fehler") say(msgOf("fehler"), true);
      else say("");
      await laden(); render();
    });

    laden().then(r => { if (!wrap) return; if (!r) say(msgOf("fehler"), true); render(); });
    setTimeout(() => input.focus({ preventScroll: true }), 80);
  }

  function knopf() {
    if (document.getElementById("frBtn")) return;
    addCss();
    const b = document.createElement("button");
    b.id = "frBtn"; b.type = "button"; b.className = "fr-btn";
    b.title = L("Freunde", "Friends"); b.setAttribute("aria-label", b.title);
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.3c2 .7 3.5 2.5 3.5 5.7"/></svg><span class="fr-dot" hidden></span>`;
    dot = b.querySelector(".fr-dot");
    b.onclick = open;
    const ge = document.getElementById("geBtn");
    if (ge && ge.parentNode) ge.parentNode.insertBefore(b, ge);
    else { b.style.cssText += ";position:fixed;top:12px;right:60px;z-index:300"; document.body.appendChild(b); }
    /* Zahl offener Anfragen einmal beim Laden holen (erst wenn es einen Namen gibt) */
    P.onReady(() => setTimeout(laden, 2500));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", knopf); else knopf();

  window.GlutwerkFreunde = { open, laden };
})();
