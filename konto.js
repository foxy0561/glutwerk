/* =========================================================
   GLUTWERK · Konto und Postfach
   Wird auf der Spieleseite und im Karten-Tab geladen (nach profil.js).

   - Es gibt kein Login. Ein „Konto“ ist nur Geräte-ID (glutwerk-device) + Name + Profilbild.
   - Beim Besuch meldet das Gerät Name, Profilbild und Glut-Stand an die Datenbank (Funktion
     glutwerk_konto_sync). So sieht Foxy im Admin-Bereich, wer da ist. Es werden keine
     E-Mail-Adressen oder anderen persönlichen Daten gesendet.
   - Zurück kommen: ein neuer Name (wenn Foxy jemanden umbenannt hat) und ungelesene
     Nachrichten (Warnung, Lob, Info, Geschenk). Sie erscheinen als Fenster; bei einem Geschenk
     wird die Glut erst nach „Danke“ vom Server gutgeschrieben, jede Nachricht nur einmal.
   - Offline oder Fehler: es passiert einfach nichts, beim nächsten Besuch klappt es wieder.
   ========================================================= */
(function () {
  const DB_URL = "https://fqidanxjcwdpjdtngimu.supabase.co";
  const DB_KEY = "sb_publishable_BSiWVUEtRP2hE6RL77pI8Q_J57eHlaj";
  const L = window.L || ((de) => de);
  const P = window.GlutwerkProfil;
  if (!P) return;

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function deviceId() {
    let id = store("glutwerk-device");
    if (!/^[0-9a-f-]{36}$/i.test(id || "")) {
      id = crypto.randomUUID ? crypto.randomUUID() :
        "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
      store("glutwerk-device", id);
    }
    return id;
  }
  const glutGet = () => Math.max(0, parseInt(store("glutwerk-glut") || "0", 10) || 0);
  function rpc(fn, body) {
    return fetch(`${DB_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: DB_KEY, Authorization: "Bearer " + DB_KEY },
      body: JSON.stringify(body),
    }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); }).then(t => t ? JSON.parse(t) : null);
  }

  const ARTEN = {
    warnung: { icon: "⚠️", col: "#ff6a5e", de: "Warnung von Foxy", en: "Warning from Foxy", ok: ["Verstanden", "Understood"] },
    lob: { icon: "💚", col: "#3ddc97", de: "Lob von Foxy", en: "Praise from Foxy", ok: ["Danke!", "Thanks!"] },
    info: { icon: "✉️", col: "#4da3ff", de: "Nachricht von Foxy", en: "Message from Foxy", ok: ["Alles klar", "Got it"] },
    geschenk: { icon: "🎁", col: "#ffb347", de: "Geschenk von Foxy", en: "Gift from Foxy", ok: ["Annehmen", "Accept"] },
  };

  const css = `
.kp-wrap{position:fixed;inset:0;z-index:420;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,4,8,.82);backdrop-filter:blur(5px);animation:kpFade .3s;overflow:auto}
@keyframes kpFade{from{opacity:0}}
.kp{--c:#4da3ff;width:min(460px,100%);margin:auto;text-align:center;padding:24px 22px 20px;border-radius:18px;color:#e8ebf2;font-family:Inter,system-ui,sans-serif;
  background:radial-gradient(circle at 50% 0%,color-mix(in srgb,var(--c) 32%,transparent),transparent 62%),linear-gradient(160deg,#181420,#12151d);
  border:1px solid color-mix(in srgb,var(--c) 60%,transparent);box-shadow:0 20px 60px rgba(0,0,0,.6),0 0 40px color-mix(in srgb,var(--c) 22%,transparent);animation:kpPop .45s cubic-bezier(.2,1.3,.4,1)}
@keyframes kpPop{from{transform:scale(.86) translateY(18px);opacity:0}}
.kp-ic{font-size:44px;line-height:1;margin-bottom:6px}
.kp h2{font-family:Rajdhani,sans-serif;font-size:27px;text-transform:uppercase;letter-spacing:1px;line-height:1.05;color:var(--c)}
.kp-cnt{font-size:12px;color:#8a93a8;margin-top:4px}
.kp-text{margin:16px 0 4px;padding:14px 16px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);font-size:15.5px;line-height:1.55;text-align:left;white-space:pre-wrap;word-break:break-word}
.kp-glut{font-family:Rajdhani,sans-serif;font-weight:700;font-size:46px;line-height:1;color:#ffb347;text-shadow:0 0 24px rgba(255,106,43,.7);margin:14px 0 0}
.kp-glut small{font-size:20px;color:#ffcf9c}
.kp-err{color:#ff8a8a;font-size:12.5px;min-height:16px;margin-top:8px}
.kp-go{display:block;width:100%;margin-top:10px;padding:12px;border-radius:10px;border:none;cursor:pointer;font-family:Rajdhani,sans-serif;font-weight:700;font-size:19px;letter-spacing:1px;text-transform:uppercase;background:var(--c);color:#10131a;transition:opacity .15s}
.kp-go:disabled{opacity:.5;cursor:wait}
.kp-in{width:100%;margin-top:14px;padding:12px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:#0b0d12;color:#e8ebf2;font-size:17px;font-family:inherit}
.kp-in:focus{outline:2px solid var(--c);outline-offset:1px}`;
  function addCss() { if (document.getElementById("kpCss")) return; const s = document.createElement("style"); s.id = "kpCss"; s.textContent = css; document.head.appendChild(s); }

  function credit(n) {
    if (!(n > 0)) return;
    store("glutwerk-glut", String(glutGet() + n));
    try { if (typeof window.renderGlut === "function") window.renderGlut("bump"); } catch (e) {}
  }

  /* Tastatur: Tab bleibt im Fenster, Fenster hat einen Namen für Screenreader, Fokus kehrt zurück */
  function fangen(w, name) {
    const vorher = document.activeElement;
    w.setAttribute("aria-label", name);
    const h = e => {
      if (!document.body.contains(w)) { document.removeEventListener("keydown", h, true); try { if (vorher && vorher.focus && document.contains(vorher) && vorher !== document.body) vorher.focus({ preventScroll: true }); } catch (x) {} return; }
      if (e.key !== "Tab") return;
      const f = [...w.querySelectorAll("button, input, a[href]")].filter(x => !x.disabled && x.getClientRects().length > 0);
      if (!f.length) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1];
      if (!w.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", h, true);
  }

  /* Ein Fenster nach dem anderen */
  let zeigtGerade = false;
  function zeigen(liste) {
    if (zeigtGerade || !liste.length) return;
    zeigtGerade = true;
    addCss();
    let i = 0;
    const w = document.createElement("div");
    w.className = "kp-wrap";
    w.setAttribute("role", "dialog");
    w.setAttribute("aria-modal", "true");
    document.body.appendChild(w);
    fangen(w, L("Nachricht von Foxy", "Message from Foxy"));
    function bild() {
      const m = liste[i], a = ARTEN[m.art] || ARTEN.info;
      w.innerHTML = `<div class="kp" style="--c:${a.col}">
        <div class="kp-ic">${a.icon}</div>
        <h2>${L(a.de, a.en)}</h2>
        ${liste.length > 1 ? `<div class="kp-cnt">${i + 1} / ${liste.length}</div>` : ""}
        ${m.text ? `<div class="kp-text"></div>` : ""}
        ${m.glut > 0 ? `<div class="kp-glut">+${m.glut.toLocaleString(window.EN ? "en-US" : "de-DE")} <small>Glut</small></div>` : ""}
        <div class="kp-err"></div>
        <button class="kp-go" type="button">${L(a.ok[0], a.ok[1])}</button>
      </div>`;
      if (m.text) w.querySelector(".kp-text").textContent = m.text;   // nie als HTML einfügen
      const go = w.querySelector(".kp-go"), err = w.querySelector(".kp-err");
      go.onclick = () => {
        const zurueck = window.GlutwerkLaden ? GlutwerkLaden.knopf(go) : (go.disabled = true, () => { go.disabled = false; });
        rpc("glutwerk_nachricht_gelesen", { p_device: deviceId(), p_ids: [m.id] }).then(n => {
          credit(Number(n) || 0);
          i++;
          if (i < liste.length) bild(); else { w.remove(); zeigtGerade = false; }
        }).catch(() => { zurueck(); err.textContent = L("Keine Verbindung. Bitte nochmal versuchen.", "No connection. Please try again."); });
      };
      setTimeout(() => go.focus({ preventScroll: true }), 60);
    }
    bild();
  }

  /* Erst zeigen, wenn kein anderes Fenster (Tagesbonus, Willkommen) offen ist */
  function wennFrei(fn, n) {
    if (n === undefined) { setTimeout(() => wennFrei(fn, 0), 900); return; }   // der Tagesbonus kommt mit ~0,4 s Verzögerung
    if (document.querySelector(".dl-wrap, .gw-wrap") && n < 240) { setTimeout(() => wennFrei(fn, n + 1), 500); return; }
    fn();
  }


  /* Name beim Server schon vergeben (oder nicht erlaubt): neuen Namen verlangen, nicht wegklickbar */
  let nameFensterOffen = false;
  function nameFenster(problem) {
    if (nameFensterOffen) return;
    nameFensterOffen = true;
    addCss();
    const w = document.createElement("div");
    w.className = "kp-wrap";
    w.setAttribute("role", "dialog");
    w.setAttribute("aria-modal", "true");
    w.innerHTML = `<div class="kp" style="--c:#ff6a5e">
      <div class="kp-ic">🪪</div>
      <h2>${problem === "vergeben" ? L("Name schon vergeben", "Name already taken") : L("Name nicht erlaubt", "Name not allowed")}</h2>
      <div class="kp-text">${problem === "vergeben"
        ? L("Jeder Name gibt es bei Glutwerk nur einmal, und jemand anderes hat diesen schon. Such dir bitte einen neuen aus. Dein Fortschritt bleibt erhalten.", "Every name can only be used once on Glutwerk, and someone else already has this one. Please pick a new one. Your progress is kept.")
        : L("Dieser Name ist nicht erlaubt. Such dir bitte einen neuen aus. Dein Fortschritt bleibt erhalten.", "This name isn't allowed. Please pick a new one. Your progress is kept.")}</div>
      <input class="kp-in" maxlength="20" autocomplete="off" spellcheck="false" placeholder="${L("Neuer Name", "New name")}">
      <div class="kp-err"></div>
      <button class="kp-go" type="button" disabled>${L("Speichern", "Save")}</button>
    </div>`;
    document.body.appendChild(w);
    fangen(w, L("Neuen Namen wählen", "Choose a new name"));
    const inp = w.querySelector(".kp-in"), go = w.querySelector(".kp-go"), err = w.querySelector(".kp-err");
    inp.addEventListener("input", () => { go.disabled = !P.cleanName(inp.value); err.textContent = ""; });
    inp.addEventListener("keydown", e => { if (e.key === "Enter" && !go.disabled) go.click(); });
    go.onclick = async () => {
      const n = P.cleanName(inp.value);
      if (!n) return;
      const zurueck = window.GlutwerkLaden ? GlutwerkLaden.knopf(go, L("Prüfe …", "Checking …")) : (go.disabled = true, () => { go.disabled = false; });
      const bad = await P.pruefeName(n);
      if (bad) { err.textContent = P.nameMsg(bad); zurueck(); return; }
      P.setName(n);
      try { window.dispatchEvent(new CustomEvent("glutwerk-profil")); } catch (e) {}
      w.remove(); nameFensterOffen = false;
    };
    setTimeout(() => inp.focus({ preventScroll: true }), 80);
  }

  /* Tags (Beta-Tester, Admin): vom Server, hier zwischengespeichert für die Spieleliste.
     Versteckte Spiele prüfen beim Start nochmal selbst beim Server (glutwerk_meine_tags). */
  function getTags() { try { return JSON.parse(store("glutwerk-tags") || "[]") || []; } catch (e) { return []; } }
  function setzeTags(t) {
    t = t.filter(x => typeof x === "string");
    const alt = JSON.stringify(getTags()), neu = JSON.stringify(t);
    if (alt === neu) return;
    store("glutwerk-tags", neu);
    try { window.dispatchEvent(new CustomEvent("glutwerk-tags", { detail: t })); } catch (e) {}
  }

  let letzter = 0, laeuft = false;
  function sync() {
    const name = P.getName();
    if (!name || laeuft) return;
    laeuft = true;
    const G = window.GlutwerkLogin;
    rpc("glutwerk_konto_sync", { p_device: deviceId(), p_name: G ? G.nameSenden(name) : name, p_avatar: P.getAvatar(), p_glut: glutGet() }).then(res => {
      letzter = Date.now();
      if (!res) return;
      if (G && !res.name_problem) G.nameGesendet(res.name || name);
      if (res.name && res.name !== name) {
        P.setName(res.name);
        try { window.dispatchEvent(new CustomEvent("glutwerk-profil")); } catch (e) {}
      }
      if (Array.isArray(res.tags)) setzeTags(res.tags);
      if (res.name_problem) wennFrei(() => nameFenster(res.name_problem));
      const liste = (res.nachrichten || []).filter(m => m && m.id);
      if (liste.length && !res.name_problem) wennFrei(() => zeigen(liste));
    }).catch(() => {}).then(() => { laeuft = false; });
  }

  P.onReady(sync);
  /* Wer die Seite lange offen lässt, bekommt neue Nachrichten beim Zurückkehren */
  document.addEventListener("visibilitychange", () => { if (!document.hidden && P.ready && Date.now() - letzter > 3 * 60e3) sync(); });
  setInterval(() => { if (!document.hidden && P.ready && Date.now() - letzter > 5 * 60e3) sync(); }, 60e3);
  /* Name oder Bild später geändert: beim nächsten Mal mitschicken */
  window.addEventListener("glutwerk-profil", () => { setTimeout(sync, 1500); });
  window.GlutwerkKonto = { sync, getTags, hatZugang: () => getTags().some(t => t === "beta" || t === "admin") };
})();
