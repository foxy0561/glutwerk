/* Läuft in jedem Spielfenster vor dem Spiel. Darf nur zwei Dinge: Vollbild umschalten und sich schließen. */
(function () {
  if (window.top !== window) return;
  const ruf = an => { try { window.__TAURI_INTERNALS__.invoke("spiel_vollbild", { an }).catch(() => {}); } catch (e) {} };
  addEventListener("keydown", e => {
    if (e.key === "F11" || (e.key === "Enter" && e.altKey)) { e.preventDefault(); e.stopImmediatePropagation(); ruf(null); }
    /* F5 / Strg+R würden das Spiel neu starten: aus Versehen ist das ärgerlich */
    if (e.key === "F5" || (e.ctrlKey && /^[rR]$/.test(e.key))) e.preventDefault();
  }, true);
  /* „Beenden“ im Spiel schließt hier das Spielfenster */
  const zu = () => { try { window.__TAURI_INTERNALS__.invoke("spiel_beenden").catch(() => {}); } catch (e) {} };
  window.close = zu;
  addEventListener("click", e => { const t = e.target && e.target.closest && e.target.closest("#tQuit"); if (t) { e.stopImmediatePropagation(); zu(); } }, true);
  /* Vollbild-Knöpfe in den Spielen selbst */
  document.addEventListener("fullscreenchange", () => ruf(!!document.fullscreenElement));

  /* Glut für Spielzeit: gleiche Regeln wie auf der Webseite, jede volle Minute mit sichtbarem Spiel */
  const R = window.__GLUT || {}, LS = window.localStorage;
  delete window.__GLUT;
  let s = 0;
  if (R.proMinute > 0) setInterval(() => {
    if (document.visibilityState !== "visible" || ++s < 60) return;
    s = 0;
    try {
      const heute = new Date().toISOString().slice(0, 10), z = JSON.parse(LS.getItem("glutwerk-glut-state") || "{}") || {};
      if (z.minDay !== heute) { z.minDay = heute; z.minGlut = 0; }
      const mehr = Math.min(R.proMinute, R.amTag - (z.minGlut || 0));
      if (mehr <= 0) return;
      z.minGlut = (z.minGlut || 0) + mehr;
      LS.setItem("glutwerk-glut-state", JSON.stringify(z));
      LS.setItem("glutwerk-glut", String((parseInt(LS.getItem("glutwerk-glut") || "0", 10) || 0) + mehr));
    } catch (e) {}
  }, 1000);

  /* Karten: die Leiste mit den Tabs der Webseite braucht es hier nicht */
  addEventListener("DOMContentLoaded", () => {
    if (!/^\/glutwerk\/karten\//.test(location.pathname)) return;
    const c = document.createElement("style");
    c.textContent = "header .nav,header a[href='../'],header a[href='../index.html']{display:none!important}";
    document.head.appendChild(c);
  });
})();
