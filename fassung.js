/* =========================================================
   GLUTWERK · Version im Hauptmenü
   Zeigt klein unten links, welche Version des Spiels läuft (Webseite und PC-Launcher gleich).
   Die Zahl steht in <spiel>/version.js und wird bei jeder Änderung am Spiel von selbst erhöht
   (.github/scripts/versionen.py). erfolge.js lädt diese Datei in jedem Spiel mit.
   Auf der Webseite wird außerdem geprüft, ob online schon eine neuere Version liegt.
   ========================================================= */
(function () {
  "use strict";
  if (window.GlutwerkFassung) return;
  const m = /^(.*\/)([a-z0-9-]+)\/(?:index\.html)?$/.exec(location.pathname); if (!m) return;
  const spiel = m[2], launcher = !!window.__TAURI_INTERNALS__;
  /* Woran man das Hauptmenü erkennt: der Beenden-Knopf ist zu sehen */
  const MENUE = { rummelgrab: "#quitb", kammerwerk: "#quitBtn", ameisenbau: "#tQuit", "letzter-dreh": "[data-act=quit]", shardfall: "#btnQuit", klarwasser: "#quitGw", kriminacht: "#mEnde", funkenflug: "#tQuit", chronicles: ".mm-wrap" };
  const da = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden";
  function imMenue() {
    if (spiel === "mondschein") { try { return scene === "menu"; } catch (e) { return false; } }
    return MENUE[spiel] ? [...document.querySelectorAll(MENUE[spiel])].some(da) : false;
  }
  const en = () => { try { return localStorage.getItem("glutwerk-lang") === "en"; } catch (e) { return false; } };
  const text = v => "Version " + v.nr + " · " + (en() ? v.datum : v.datum.split("-").reverse().join(".").replace(/\.20(\d\d)$/, ".$1"));
  window.GlutwerkFassung = { nr: () => (window.GW_VERSION || {}).nr || 0, imMenue };

  function zeigen() {
    const v = window.GW_VERSION; if (!v || !v.nr) return;
    /* Klarwasser hat unten schon eine eigene Versionszeile */
    if (spiel === "klarwasser") { const f = document.querySelector("footer .ver"); if (f) { f.textContent = "Klarwasser · " + text(v); return; } }
    if (spiel === "karten") { const f = document.querySelector("footer"); if (f) { const s = document.createElement("span"); s.textContent = " · " + text(v); f.appendChild(s); } return; }
    const e = document.createElement("div"); e.id = "gwFassung"; e.setAttribute("translate", "no"); e.textContent = text(v);
    e.style.cssText = "position:fixed;left:max(10px,env(safe-area-inset-left));bottom:max(4px,env(safe-area-inset-bottom));padding:2px 5px;border-radius:5px;background:rgba(0,0,0,.4);z-index:2147483000;pointer-events:none;font:500 12px/1.2 system-ui,'Segoe UI',Roboto,sans-serif;letter-spacing:.02em;color:#fff;opacity:.75;text-shadow:0 1px 2px #000,0 0 4px #000;display:none";
    /* Chronicles hat links unten die Sprachknöpfe, Rummelgrab auf flachen Bildschirmen das Menü */
    if (spiel === "chronicles") { e.style.left = "50%"; e.style.transform = "translateX(-50%)"; }
    if (spiel === "rummelgrab" && innerHeight < 430) { e.style.left = "auto"; e.style.right = "72px"; }
    document.body.appendChild(e);
    const pruef = () => { const s = imMenue() ? "block" : "none"; if (e.style.display !== s) e.style.display = s; };
    pruef(); setInterval(pruef, 400);
  }
  /* Der Browser hebt Dateien bis zu 10 Minuten auf. Liegt online schon eine neuere Version, alles frisch holen und einmal neu laden */
  async function frisch() {
    if (launcher || !/^https:/.test(location.protocol)) return;
    const mein = window.GlutwerkFassung.nr(); if (!mein) return;
    const r = await fetch("version.js", { cache: "no-store" }); if (!r.ok) return;
    const neu = +(/"nr":\s*(\d+)/.exec(await r.text()) || [])[1] || 0; if (neu <= mein) return;
    const key = "gw-fassung:" + spiel; if (sessionStorage.getItem(key) === String(neu)) return;
    sessionStorage.setItem(key, String(neu));
    const nav = performance.getEntriesByType("navigation")[0], ziel = nav && nav.name || location.href;
    const dateien = [...new Set([location.pathname, ...performance.getEntriesByType("resource").map(e => e.name).filter(u => u.startsWith(location.origin + m[1]) && /\.(js|css|json|html)(\?|$)/.test(u))])];
    await Promise.all(dateien.map(u => fetch(u, { cache: "reload" }).catch(() => {})));
    if (spiel === "karten" || imMenue()) location.replace(ziel);      // nie mitten im Spiel
  }
  const s = document.createElement("script"); s.src = "version.js";
  s.onload = () => { const los = () => { zeigen(); frisch().catch(() => {}); }; document.body ? los() : addEventListener("DOMContentLoaded", los); };
  document.head.appendChild(s);
})();
