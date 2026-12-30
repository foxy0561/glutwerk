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
  /* ---------- Beenden-Knopf in jedem Spiel ----------
     Kleine Lasche oben in der Mitte. Sichtbar am Anfang, wenn die Maus oben anstößt und wenn ein 3D-Spiel die Maus freigibt (Esc).
     Eigener abgeschotteter Bereich (Shadow DOM) in der obersten Ebene, damit das Aussehen der Spiele nichts verändert. */
  const EN = (() => { let l = null; try { l = localStorage.getItem("glutwerk-lang"); } catch (e) {} return l === "en" || (l !== "de" && !(navigator.languages || [navigator.language]).some(x => /^de/i.test(x))); })();
  let wirt = null, wurzel = null, offen = false, uhr = 0;
  const knoten = w => wurzel.querySelector(w);
  function bauen() {
    if (wirt || !document.body) return;
    wirt = document.createElement("glutwerk-beenden");
    wirt.setAttribute("popover", "manual");
    wirt.style.cssText = "all:initial;position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:none;overflow:hidden;pointer-events:none;display:block;z-index:2147483647";
    wurzel = wirt.attachShadow({ mode: "closed" });
    wurzel.innerHTML = `<style>
*{box-sizing:border-box;margin:0;font-family:Inter,"Segoe UI",system-ui,sans-serif}button{cursor:pointer;border:0;font-weight:600}
#l{position:absolute;top:0;left:50%;transform:translate(-50%,-110%);opacity:0;transition:transform .18s,opacity .18s;height:32px;padding:0 16px 2px 12px;display:flex;align-items:center;gap:8px;border-radius:0 0 12px 12px;background:#12151df2;color:#eef0f6;font-size:13.5px;box-shadow:0 4px 18px #0009}
#l.da{transform:translate(-50%,0);opacity:1;pointer-events:auto}#l:hover,#l:focus-visible{background:#ff6a2b;color:#1c0a00;outline:none}svg{width:13px;height:13px;stroke:currentColor;stroke-width:2.2;fill:none;stroke-linecap:round}
#f{position:absolute;inset:0;display:none;place-items:center;background:#07080ccc;pointer-events:auto}#f.da{display:grid}
#k{width:min(400px,90vw);padding:26px;border-radius:18px;background:#12151d;color:#eef0f6;box-shadow:0 20px 70px #000b}
h2{font-size:23px;line-height:1.2;margin-bottom:8px}p{font-size:14.5px;line-height:1.5;color:#aab2c4;margin-bottom:20px}
#k button{display:block;width:100%;height:46px;border-radius:12px;font-size:15px;margin-top:9px;background:#232938;color:#eef0f6}#k button:hover{background:#30384c}#k #z{background:linear-gradient(180deg,#ff8743,#f45a1a);color:#1c0a00}#k #z:hover{background:#ff8743}#k button:focus-visible{outline:3px solid #ffb347;outline-offset:2px}
@media (prefers-reduced-motion:reduce){#l{transition:none}}</style>
<button id="l" type="button"><svg viewBox="0 0 12 12"><path d="M1.5 1.5l9 9m0-9l-9 9"/></svg><span>${EN ? "Quit game" : "Beenden"}</span></button>
<div id="f" role="dialog" aria-modal="true" aria-labelledby="h"><div id="k"><h2 id="h">${EN ? "Quit game?" : "Spiel beenden?"}</h2><p>${EN ? "Your saved progress is kept and synced. A round in progress may start over." : "Dein gespeicherter Fortschritt bleibt und wird abgeglichen. Eine laufende Runde beginnt eventuell neu."}</p><button id="z" type="button">${EN ? "Quit game" : "Spiel beenden"}</button><button id="v" type="button">${EN ? "Toggle full screen (F11)" : "Vollbild an/aus (F11)"}</button><button id="w" type="button">${EN ? "Keep playing" : "Weiterspielen"}</button></div></div>`;
    document.documentElement.appendChild(wirt);
    nachOben(); lasche(7000);
  }
  /* Oberste Ebene: auch über einem Spiel, das selbst Vollbild macht */
  function nachOben() { if (!wirt) return; try { if (wirt.matches(":popover-open")) wirt.hidePopover(); wirt.showPopover(); } catch (e) {} }
  function lasche(ms) { if (!wirt || document.pointerLockElement) return; knoten("#l").classList.add("da"); clearTimeout(uhr); uhr = setTimeout(() => knoten("#l").classList.remove("da"), ms); }
  function frage(an) {
    if (!wirt) return; offen = an;
    knoten("#f").classList.toggle("da", an); knoten("#l").classList.remove("da");
    if (an) { if (document.pointerLockElement) document.exitPointerLock(); if (!wirt.isConnected) document.documentElement.appendChild(wirt); nachOben(); knoten("#w").focus(); } else if (wurzel.activeElement) wurzel.activeElement.blur();
  }
  function tun(b) {
    if (!b) return;
    if (b.id === "l") frage(true); else if (b.id === "w") frage(false); else if (b.id === "v") { frage(false); ruf(null); }
    else if (b.id === "z") { b.textContent = EN ? "Saving …" : "Wird gespeichert …"; b.disabled = true; zu(); }
  }
  /* Klicks auf unseren Knopf bekommt das Spiel nicht mit (sonst schießt oder läuft es dabei los) */
  for (const art of ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick", "touchstart", "touchend", "contextmenu", "wheel"]) addEventListener(art, e => {
    if (!wirt || e.target !== wirt) return;
    e.stopImmediatePropagation();
    if (art === "click") { const t = e.detail === 0 ? wurzel.activeElement : wurzel.elementFromPoint(e.clientX, e.clientY); tun(t && t.closest("button")); }
  }, { capture: true, passive: false });
  addEventListener("mousemove", e => { if (!offen && e.clientY < 6) lasche(2500); }, true);
  document.addEventListener("pointerlockchange", () => { if (!wirt) return; if (document.pointerLockElement) knoten("#l").classList.remove("da"); else if (!offen) lasche(5000); });
  for (const art of ["keydown", "keyup", "keypress"]) addEventListener(art, e => {
    if (e.key === "F10") { e.preventDefault(); e.stopImmediatePropagation(); if (art === "keydown" && !e.repeat) frage(!offen); return; }
    if (!offen) return;
    e.stopImmediatePropagation();                            // solange gefragt wird, steuert die Tastatur nicht das Spiel
    if (art !== "keydown") return;
    if (e.key === "Escape") frage(false);
    else if (/^(Tab|ArrowDown|ArrowUp)$/.test(e.key)) { e.preventDefault(); const l = [...wurzel.querySelectorAll("#k button")], i = l.indexOf(wurzel.activeElement); l[(i + (e.key === "ArrowUp" || e.shiftKey ? l.length - 1 : 1)) % l.length].focus(); }
  }, true);
  if (document.body) bauen(); else addEventListener("DOMContentLoaded", bauen);

  /* Vollbild-Knöpfe in den Spielen selbst */
  document.addEventListener("fullscreenchange", () => { ruf(!!document.fullscreenElement); nachOben(); });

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
