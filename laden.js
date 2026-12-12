/* =========================================================
   GLUTWERK · Laden
   Gemeinsame Lade-Anzeigen für alle Seiten:
   - kleiner Lade-Kreis für kleine Bereiche
     GlutwerkLaden.kreis()            → HTML eines Kreises (für innerHTML)
     GlutwerkLaden.zeile("Text")      → HTML einer Zeile mit Kreis und Text
     GlutwerkLaden.knopf(button,"…")  → Knopf sperren + Kreis, gibt eine Funktion zum Zurücksetzen zurück
     GlutwerkLaden.bilder(element)    → Platzhalter, bis die Bilder darin geladen sind
     CSS-Klasse "gl-lade" an ein Element: setzt einen Kreis vor den Text (ohne Markup)
   - Ladebildschirm für längere Ladevorgänge
     GlutwerkLaden.frame(iframe, {titel, parent, unter, url, minimum, verzoegerung})
     GlutwerkLaden.seite()            → ganze Seite, erscheint nur, wenn das Laden lange dauert
   Hält sich an „Weniger Animationen“ (der Kreis dreht sich dann langsam weiter, damit man sieht, dass etwas passiert).
   Wird nach lang.js geladen (im <head>, damit der Ladebildschirm früh startet).
   ========================================================= */
(function () {
  if (window.GlutwerkLaden) return;
  const store = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  /* window.L kommt von lang.js; Foxys Welt hat keine lang.js, sondern eine eigene Sprachwahl (thyrv-lang) */
  const L = (de, en) => (window.L ? window.L(de, en) : ((store("thyrv-lang") === "en" || store("glutwerk-lang") === "en") && en != null ? en : de));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const FLAMME = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 4 5 5.5 5 10.5A5 5 0 0 1 7 12.5c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9z"/></svg>';

  const css = `
@keyframes glDreh{to{transform:rotate(360deg)}}
@keyframes glSchimmer{to{background-position:-200% 0}}
@keyframes glAtmen{0%,100%{transform:scale(1);filter:drop-shadow(0 0 10px rgba(255,106,43,.5))}50%{transform:scale(1.1);filter:drop-shadow(0 0 22px rgba(255,179,71,.85))}}
@keyframes glRein{from{opacity:0}}
.gl-kreis,.gl-lade::before{display:inline-block;box-sizing:border-box;width:1em;height:1em;vertical-align:-.17em;border-radius:50%;border:.14em solid rgba(255,179,71,.22);border-top-color:#ffb347;animation:glDreh .8s linear infinite;flex:none}
.gl-lade::before{content:"";margin-right:.55em}
.gl-kreis.gross{font-size:30px;border-width:4px}
.gl-zeile{display:flex;align-items:center;justify-content:center;gap:12px;padding:20px 12px;color:#8a93a8;font:500 14px/1.4 Inter,system-ui,sans-serif;text-align:center}
.gl-knopf{display:inline-flex;align-items:center;justify-content:center;gap:.55em;cursor:wait!important}
.gl-knopf .gl-kreis{border-color:rgba(128,128,128,.35);border-top-color:currentColor}
html.gw-calm .gl-kreis,html.gw-calm .gl-lade::before{animation-duration:1.8s!important;animation-iteration-count:infinite!important}
.gl-skel{background:linear-gradient(100deg,#151923 30%,#242b3b 50%,#151923 70%)!important;background-size:200% 100%!important;animation:glSchimmer 1.4s linear infinite}
html.gw-calm .gl-skel{animation:none}
.gl-screen{position:absolute;inset:0;z-index:5;display:grid;place-items:center;padding:20px;color:#e8ebf2;font-family:Inter,system-ui,sans-serif;text-align:center;
  background:radial-gradient(ellipse at 50% 38%,#1d1611 0%,#0b0d12 62%);animation:glRein .2s;transition:opacity .3s}
.gl-screen.gl-fix{position:fixed;z-index:2147483000}
.gl-screen.aus{opacity:0;pointer-events:none}
.gl-mitte{width:min(340px,100%);display:flex;flex-direction:column;align-items:center;gap:10px}
.gl-logo{width:62px;height:62px;color:#ff8a3d;animation:glAtmen 1.8s ease-in-out infinite}
.gl-logo svg{width:100%;height:100%}
html.gw-calm .gl-logo{animation:none;filter:drop-shadow(0 0 14px rgba(255,106,43,.6))}
.gl-titel{font:700 28px/1.1 Rajdhani,sans-serif;text-transform:uppercase;letter-spacing:1.5px;max-width:100%;overflow-wrap:anywhere}
.gl-sub{font-size:13px;color:#8a93a8;min-height:1.3em}
.gl-bar{width:100%;height:6px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:6px}
.gl-bar i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#ff6a2b,#ffb347);transition:width .35s ease-out}
.gl-tipp{margin-top:14px;min-height:3.4em;font-size:12.5px;line-height:1.45;color:#a9b1c4;transition:opacity .35s}
.gl-tipp.weg{opacity:0}
.gl-tipp b{color:#ffb347}
.gl-hinweis{margin-top:4px;padding:10px 12px;border-radius:10px;background:rgba(255,106,43,.1);border:1px solid rgba(255,106,43,.35);font-size:13px;line-height:1.4;display:flex;flex-direction:column;gap:8px;align-items:center}
.gl-hinweis[hidden]{display:none}
.gl-hinweis button{padding:7px 16px;border-radius:8px;border:none;cursor:pointer;font:700 13px Inter,system-ui,sans-serif;color:#140800;background:linear-gradient(135deg,#ff6a2b,#ffb347)}
`;
  function cssAn() {
    if (document.getElementById("gl-css")) return;
    const s = document.createElement("style"); s.id = "gl-css"; s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }
  cssAn();

  const TIPPS = () => [
    L("Dein Fortschritt liegt nur auf diesem Gerät. Im Zahnrad kannst du eine Sicherung speichern.", "Your progress is stored on this device only. You can save a backup from the gear."),
    L("Komm jeden Tag vorbei: Der Tagesbonus gibt Glut, und wer 7 Tage in Folge da ist, bekommt einen großen Wochenbonus.", "Come back every day: the daily bonus gives Glut, and 7 days in a row earn a big weekly bonus."),
    L("Erfolge bringen dir Glut. Manche sind geheim.", "Achievements earn you Glut. Some of them are secret."),
    L("Mit Glut kannst du im Karten-Tab Kartenpacks öffnen.", "You can spend Glut on card packs in the Cards tab."),
    L("Im Zahnrad schaltest du „Weniger Animationen“ ein, wenn dir die Seite zu unruhig ist.", "Turn on “Fewer animations” in the gear if the page feels too busy."),
  ];

  /* ---------- Kleine Anzeigen ---------- */
  const kreis = gross => `<span class="gl-kreis${gross ? " gross" : ""}" aria-hidden="true"></span>`;
  const zeile = text => `<div class="gl-zeile" role="status">${kreis(true)}<span>${esc(text)}</span></div>`;

  function knopf(btn, text) {
    if (!btn) return () => {};
    const html = btn.innerHTML, breite = btn.style.minWidth, war = btn.disabled;
    btn.style.minWidth = btn.offsetWidth + "px";
    btn.disabled = true; btn.classList.add("gl-knopf");
    btn.innerHTML = kreis() + (text ? `<span>${esc(text)}</span>` : "");
    return function zurueck(bleibtGesperrt) {
      btn.innerHTML = html; btn.style.minWidth = breite; btn.classList.remove("gl-knopf");
      btn.disabled = bleibtGesperrt === true ? true : war;
    };
  }

  /* Platzhalter, solange ein Bild noch nicht da ist */
  function bilder(root) {
    (root || document).querySelectorAll("img").forEach(img => {
      if (img.complete) return;
      const p = img.parentElement; if (!p || p.classList.contains("gl-skel")) return;
      p.classList.add("gl-skel");
      const ende = () => p.classList.remove("gl-skel");
      img.addEventListener("load", ende, { once: true });
      img.addEventListener("error", ende, { once: true });
      setTimeout(ende, 9000);
    });
  }

  /* ---------- Ladebildschirm ---------- */
  function bildschirm(o) {
    o = o || {};
    cssAn();
    const parent = o.parent || document.documentElement;
    const el = document.createElement("div");
    el.className = "gl-screen" + (o.fix ? " gl-fix" : "");
    el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
    el.innerHTML = `<div class="gl-mitte"><div class="gl-logo">${FLAMME}</div><div class="gl-titel"></div><div class="gl-sub"></div>
      <div class="gl-bar"><i></i></div><div class="gl-tipp"></div>
      <div class="gl-hinweis" hidden><span></span><button type="button"></button></div></div>`;
    const q = s => el.querySelector(s);
    q(".gl-titel").textContent = o.titel || "Glutwerk";
    q(".gl-sub").textContent = o.sub || L("Wird geladen …", "Loading …");
    q(".gl-hinweis span").textContent = L("Das dauert länger als sonst. Prüf bitte deine Verbindung.", "This is taking longer than usual. Please check your connection.");
    const knopfNochmal = q(".gl-hinweis button");
    knopfNochmal.textContent = L("Nochmal versuchen", "Try again");
    if (!o.nochmal) knopfNochmal.hidden = true;

    let sichtbar = false, fertig = false, t0 = 0, fort = 0;
    let tZeigen, tLangsam, ivBalken, ivTipp, tipps, tippNr = 0;

    function oben() { if (o.unter) el.style.top = (o.unter.offsetHeight || 0) + "px"; }
    function balken() { fort += (92 - fort) * 0.07; q(".gl-bar i").style.width = fort.toFixed(1) + "%"; }
    function tipp() {
      const t = q(".gl-tipp"); t.classList.add("weg");
      setTimeout(() => { t.textContent = tipps[tippNr++ % tipps.length]; t.classList.remove("weg"); }, 300);
    }
    function aufraeumen() { clearTimeout(tZeigen); clearTimeout(tLangsam); clearInterval(ivBalken); clearInterval(ivTipp); }
    function zeigen() {
      if (fertig || sichtbar) return;
      sichtbar = true; t0 = Date.now(); fort = 6;
      if (parent !== document.documentElement && getComputedStyle(parent).position === "static") parent.style.position = "relative";
      oben(); parent.appendChild(el);
      balken(); ivBalken = setInterval(balken, 250);
      if (o.tipps !== false) {
        tipps = TIPPS(); tippNr = Math.floor(Math.random() * tipps.length);
        q(".gl-tipp").textContent = tipps[tippNr++ % tipps.length];
        ivTipp = setInterval(tipp, 4500);
      } else q(".gl-tipp").style.display = "none";
      tLangsam = setTimeout(() => { q(".gl-hinweis").hidden = false; }, o.langsam || 12000);
    }
    const ctl = {
      /* nach „verzoegerung“ ms einblenden (0 = sofort) */
      start() { if (o.verzoegerung) tZeigen = setTimeout(zeigen, o.verzoegerung); else zeigen(); return ctl; },
      /* Laden fertig: Balken füllen, ausblenden (mindestens „minimum“ ms sichtbar, damit es nicht flackert) */
      zu() {
        if (fertig) return; fertig = true; aufraeumen();
        if (!sichtbar) return;
        const rest = Math.max(0, (o.minimum || 0) - (Date.now() - t0));
        setTimeout(() => { q(".gl-bar i").style.width = "100%"; el.classList.add("aus"); setTimeout(() => el.remove(), 350); }, rest);
      },
      /* sofort weg (zum Beispiel wenn das Fenster geschlossen wird) */
      abbrechen() { fertig = true; aufraeumen(); el.remove(); },
      /* Neu starten (Nochmal-Knopf) */
      neu() { q(".gl-hinweis").hidden = true; fort = 6; clearTimeout(tLangsam); tLangsam = setTimeout(() => { q(".gl-hinweis").hidden = false; }, o.langsam || 12000); },
    };
    knopfNochmal.onclick = () => { ctl.neu(); o.nochmal && o.nochmal(); };
    return ctl;
  }

  /* Ladebildschirm über einem iframe (Spiel, Erfolge-Fenster): geht weg, sobald der Frame fertig geladen ist */
  function frame(iframe, o) {
    o = o || {};
    const url = o.url || null;
    const ctl = bildschirm(Object.assign({}, o, {
      parent: o.parent || iframe.parentElement,
      nochmal() { iframe.src = "about:blank"; setTimeout(() => { iframe.src = url || o.url; }, 60); },
    }));
    function fertig() {
      const s = iframe.getAttribute("src") || "";
      if (!s || s === "about:blank") return;
      iframe.removeEventListener("load", fertig); ctl.zu();
    }
    iframe.addEventListener("load", fertig);
    const abbr = ctl.abbrechen;
    ctl.abbrechen = () => { iframe.removeEventListener("load", fertig); abbr(); };
    return ctl.start();
  }

  /* Ganze Seite: erscheint nur, wenn das Laden länger als ~1,5 s dauert */
  function seite(o) {
    o = o || {};
    if (document.readyState === "complete" || window.top !== window) return null;
    const ctl = bildschirm({ fix: true, titel: o.titel || "Glutwerk", verzoegerung: 1500, minimum: 0, langsam: 9000, nochmal: () => location.reload() });
    ctl.start();
    /* weg, sobald die Seite benutzbar ist (muss nicht auf alle Bilder warten) */
    document.addEventListener("DOMContentLoaded", () => ctl.zu());
    window.addEventListener("load", () => ctl.zu());
    setTimeout(() => ctl.zu(), 20000);   // Sicherheit: nie dauerhaft die Seite verdecken
    return ctl;
  }

  window.GlutwerkLaden = { kreis, zeile, knopf, bilder, bildschirm, frame, seite, esc };
})();
