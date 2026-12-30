/* Beenden-Knopf für Spiel-Hauptmenüs (Glutwerk). Im Spiel-Player schließt er das Spiel
   (auch im Vollbild), allein geöffnet führt er zur Glutwerk-Startseite. */
(function () {
  var HOME = "https://foxy0561.github.io/glutwerk/";
  var W = window.GlutwerkBeenden = {
    en: function () {
      try { return (localStorage.getItem("glutwerk-lang") || "") === "en"; } catch (e) { return false; }
    },
    text: function () { return W.en() ? "Quit" : "Beenden"; },
    beenden: function () {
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
