/* =========================================================
   GLUTWERK · Melden
   Schwebender Knopf unten rechts auf jeder Seite („Fehler / Idee melden“) und das Fenster dazu.
   - Sendet an die Tabelle bug_reports (wie bisher, ohne Anmeldung), Name aus GlutwerkProfil.
   - Der Ort der Meldung kommt aus window.glutwerkMeldenOrt() (z. B. das Spiel, das gerade läuft),
     sonst aus dem Seitentitel.
   - GlutwerkMelden.open(ort?) öffnet das Fenster auch aus anderem Code (Fußzeile, Spielkarte).
   Wird am Ende von <body> geladen (nach profil.js, laden.js, lang.js).
   ========================================================= */
(function () {
  if (window.GlutwerkMelden) return;
  const URL_ = "https://fqidanxjcwdpjdtngimu.supabase.co";
  const KEY = "sb_publishable_BSiWVUEtRP2hE6RL77pI8Q_J57eHlaj";
  const L = (de, en) => (window.L ? window.L(de, en) : (store("glutwerk-lang") === "en" && en != null ? en : de));
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const P = () => window.GlutwerkProfil;

  const css = `
.mld-fab{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:55;display:flex;align-items:center;gap:8px;height:48px;padding:0 18px 0 14px;border-radius:99px;border:1px solid rgba(255,179,71,.55);
  background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#140800;font:700 15px Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 22px rgba(0,0,0,.5),0 0 0 3px rgba(255,106,43,.18);transition:transform .15s,box-shadow .15s,opacity .2s}
.mld-fab:hover{transform:translateY(-2px);box-shadow:0 10px 26px rgba(0,0,0,.55),0 0 0 4px rgba(255,106,43,.28)}
.mld-fab:active{transform:scale(.96)}
.mld-fab svg{width:21px;height:21px;flex:none}
.mld-fab.im-spiel{opacity:.6;height:42px;padding:0 12px}
.mld-fab.im-spiel span{display:none}
.mld-fab.im-spiel:hover,.mld-fab.im-spiel:focus-visible{opacity:1}
@media (max-width:640px){.mld-fab{height:46px;width:46px;padding:0;justify-content:center}.mld-fab span{display:none}}
.mld-wrap{position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.75);display:none;place-items:center;padding:16px;font-family:Inter,system-ui,sans-serif}
.mld-wrap.open{display:grid}
.mld{width:min(460px,100%);max-height:92vh;overflow:auto;background:#12151d;border:1px solid #262c3b;border-radius:16px;padding:22px;color:#e8ebf2}
.mld h3{font:700 26px Rajdhani,sans-serif;text-transform:uppercase;margin:0 0 6px}
.mld p{margin:0 0 14px;color:#8a93a8;font-size:14px;line-height:1.45}
.mld-kinds{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}
.mld-kind{padding:8px 14px;border-radius:8px;background:#0b0d12;border:1px solid #262c3b;font:600 14px Inter,system-ui,sans-serif;color:#8a93a8;cursor:pointer}
.mld-kind.on{color:#e8ebf2;border-color:#ff6a2b;background:rgba(255,106,43,.12)}
.mld-text{width:100%;box-sizing:border-box;min-height:120px;resize:vertical;background:#0b0d12;border:1px solid #262c3b;border-radius:8px;padding:12px 14px;color:#e8ebf2;font:15px/1.4 Inter,system-ui,sans-serif;outline:none}
.mld-text:focus{border-color:#ff6a2b}
.mld-hint{min-height:1.3em;margin:8px 0 12px;font-size:12.5px;color:#8a93a8}
.mld-hint.bad{color:#ff7b6b}
.mld-act{display:flex;gap:10px;justify-content:flex-end}
.mld-act button{padding:11px 18px;border-radius:10px;border:1px solid #262c3b;background:#12151d;color:#8a93a8;font:700 15px Inter,system-ui,sans-serif;cursor:pointer}
.mld-act .go{border:none;color:#140800;background:linear-gradient(135deg,#ff6a2b,#ffb347)}
.mld-done{text-align:center;padding:10px 0 4px}
.mld-done .big{font-size:44px;margin-bottom:8px}
`;
  function cssAn() { if (document.getElementById("mld-css")) return; const s = document.createElement("style"); s.id = "mld-css"; s.textContent = css; document.head.appendChild(s); }

  let kind = "Bug", ort = "Glutwerk", wrap = null, fab = null, vorher = null;
  const $ = s => wrap.querySelector(s);

  function seitenOrt() {
    try { const o = window.glutwerkMeldenOrt && window.glutwerkMeldenOrt(); if (o) return String(o); } catch (e) {}
    const p = location.pathname;
    if (/\/karten\//.test(p)) return L("Karten", "Cards");
    if (/\/minecraft\//.test(p)) return "Minecraft";
    if (/\/thyrvenna\//.test(p)) return L("Foxys Welt", "Foxy's World");
    return "Glutwerk";
  }

  function bauen() {
    cssAn();
    wrap = document.createElement("div"); wrap.className = "mld-wrap"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true");
    wrap.innerHTML = '<div class="mld"></div>';
    document.body.appendChild(wrap);
    wrap.addEventListener("click", e => { if (e.target === wrap) schliessen(); });
    document.addEventListener("keydown", e => {
      if (!wrap.classList.contains("open")) return;
      if (e.key === "Escape") { schliessen(); return; }
      if (e.key === "Tab") {   // Tab bleibt im Fenster
        const f = [...wrap.querySelectorAll("button, textarea, a[href], input")].filter(x => !x.disabled && x.getClientRects().length > 0);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (!wrap.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
  function formular() {
    wrap.firstChild.innerHTML = `<h3 class="mld-titel"></h3>
      <p>${esc(L("Was ist dir aufgefallen? Deine Nachricht geht direkt an den Entwickler.", "What did you notice? Your message goes straight to the developer."))}</p>
      <div class="mld-kinds">
        <button type="button" class="mld-kind on" data-kind="Bug">${esc(L("🐞 Fehler", "🐞 Bug"))}</button>
        <button type="button" class="mld-kind" data-kind="Idee">${esc(L("💡 Idee", "💡 Idea"))}</button>
        <button type="button" class="mld-kind" data-kind="Lob">${esc(L("❤️ Lob", "❤️ Praise"))}</button>
      </div>
      <textarea class="mld-text" maxlength="1000"></textarea>
      <div class="mld-hint"></div>
      <div class="mld-act"><button type="button" class="ab">${esc(L("Abbrechen", "Cancel"))}</button><button type="button" class="go">${esc(L("Senden", "Send"))}</button></div>`;
    $(".mld-titel").textContent = ort + ": " + L("Feedback", "Feedback");
    kind = "Bug"; platzhalter();
    wrap.querySelectorAll(".mld-kind").forEach(b => b.onclick = () => {
      wrap.querySelectorAll(".mld-kind").forEach(x => x.classList.remove("on")); b.classList.add("on"); kind = b.dataset.kind; platzhalter();
    });
    $(".ab").onclick = schliessen; $(".go").onclick = senden;
    const n = P() && P().getName ? P().getName() : "";
    $(".mld-hint").textContent = L("Gesendet als: ", "Sent as: ") + (n || L("Anonym", "Anonymous")) + L(" · ohne Anmeldung", " · no login needed");
  }
  function platzhalter() {
    $(".mld-text").placeholder = kind === "Bug" ? L("z.B. In Level 3 falle ich durch den Boden, wenn ich …", "e.g. In level 3 I fall through the floor when I …")
      : kind === "Idee" ? L("z.B. Es wäre cool, wenn man …", "e.g. It would be cool if you could …") : L("Was gefällt dir besonders?", "What do you like most?");
  }
  function oeffnen(o) {
    if (!wrap) bauen();
    ort = o || seitenOrt();
    vorher = document.activeElement;
    wrap.setAttribute("aria-label", L("Fehler oder Idee melden", "Report a bug or idea"));
    formular(); wrap.classList.add("open");
    setTimeout(() => { const t = $(".mld-text"); t && t.focus(); }, 50);
  }
  function schliessen() {
    if (!wrap) return;
    const warOffen = wrap.classList.contains("open");
    wrap.classList.remove("open");
    try { if (warOffen && vorher && vorher.focus && document.contains(vorher)) vorher.focus({ preventScroll: true }); } catch (e) {}
    vorher = null;
  }

  function senden() {
    const text = $(".mld-text").value.trim(), hint = $(".mld-hint");
    hint.classList.remove("bad");
    if (text.length < 3) { $(".mld-text").focus(); hint.classList.add("bad"); hint.textContent = L("Schreib bitte kurz, was los ist.", "Please write a few words about what happened."); return; }
    if (Date.now() - (+store("glutwerk-fb-last") || 0) < 30000) { hint.classList.add("bad"); hint.textContent = L("Kurz warten, du hast gerade schon etwas gesendet.", "Wait a moment, you just sent something."); return; }
    const btn = $(".go"), zurueck = window.GlutwerkLaden ? GlutwerkLaden.knopf(btn, L("Sendet…", "Sending…")) : (btn.disabled = true, () => { btn.disabled = false; });
    const mobile = window.matchMedia("(pointer: coarse)").matches;
    const name = (P() && P().getName && P().getName()) || "Anonym";
    fetch(`${URL_}/rest/v1/bug_reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + KEY, Prefer: "return=minimal" },
      body: JSON.stringify({
        player_name: name.slice(0, 40),
        report_text: (`[GLUTWERK] [${kind}] ${ort}: ${text}\n— ${mobile ? "Handy" : "PC"}, ${innerWidth}×${innerHeight}`).slice(0, 1500),
        game_version: ("Glutwerk · " + ort).slice(0, 80),
      }),
    }).then(r => {
      if (!r.ok) throw 0;
      store("glutwerk-fb-last", String(Date.now()));
      if (window.glutwerkErfolg) window.glutwerkErfolg("gw-feedback");
      wrap.firstChild.innerHTML = `<div class="mld-done"><div class="big">${kind === "Lob" ? "❤️" : kind === "Idee" ? "💡" : "🛠️"}</div><h3>${esc(L("Danke!", "Thank you!"))}</h3>
        <p style="margin:6px 0 20px">${esc(L("Deine Nachricht ist angekommen.", "Your message arrived."))}</p>
        <div class="mld-act" style="justify-content:center"><button type="button" class="go" id="mldZu">${esc(L("Weiterspielen", "Keep playing"))}</button></div></div>`;
      wrap.querySelector("#mldZu").onclick = schliessen; wrap.querySelector("#mldZu").focus({ preventScroll: true });
    }).catch(() => {
      zurueck(); hint.classList.add("bad");
      hint.textContent = L("Senden hat nicht geklappt. Bist du online? Versuch es gleich nochmal.", "Sending failed. Are you online? Try again in a moment.");
    });
  }

  function knopf() {
    cssAn();
    fab = document.createElement("button"); fab.type = "button"; fab.className = "mld-fab"; fab.id = "mldFab";
    fab.setAttribute("aria-label", L("Fehler oder Idee melden", "Report a bug or idea"));
    fab.title = L("Fehler oder Idee melden", "Report a bug or idea");
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M12 8v4.5M12 16h.01"/></svg><span>' + esc(L("Melden", "Report")) + "</span>";
    fab.onclick = () => oeffnen();
    document.body.appendChild(fab);
  }
  function start() { knopf(); }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);

  window.GlutwerkMelden = {
    open: oeffnen, close: schliessen,
    /* im Spiel (Player offen) wird der Knopf kleiner und blasser, damit er Spielfeld und Tasten weniger stört */
    imSpiel(an) { fab && fab.classList.toggle("im-spiel", !!an); },
  };
})();
