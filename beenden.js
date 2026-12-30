/* Beenden-Knopf für Spiel-Hauptmenüs (Glutwerk). Im Spiel-Player schließt er das Spiel
   (auch im Vollbild), im PC-Launcher das Spielfenster, allein geöffnet führt er zur Glutwerk-Startseite. */
(function () {
  var HOME = "https://foxy0561.github.io/glutwerk/";
  var W = window.GlutwerkBeenden = {
    en: function () {
      try { return (localStorage.getItem("glutwerk-lang") || "") === "en"; } catch (e) { return false; }
    },
    text: function () { return W.en() ? "Quit" : "Beenden"; },
    /* läuft das Spiel im PC-Launcher (eigenes Spielfenster)? */
    launcher: function () { return !!window.__TAURI_INTERNALS__ && window.top === window; },
    beenden: function () {
      if (W.launcher()) { window.close(); return; }   // der Launcher lässt speichern und schließt das Spielfenster
      try {
        if (window.parent && window.parent !== window) { window.parent.postMessage({ glutwerk: "beenden" }, "*"); return; }
      } catch (e) {}
      location.href = HOME;
    },
    /* Knopf bauen: cls = CSS-Klassen des Spiels */
    knopf: function (cls) {
      var b = document.createElement("button");
      b.type = "button"; b.className = cls || ""; b.textContent = W.text();
      b.setAttribute("data-gw-beenden", "1");
      b.addEventListener("click", function (e) { e.stopPropagation(); W.beenden(); });
      return b;
    }
  };
})();
