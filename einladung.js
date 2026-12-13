/* =========================================================
   GLUTWERK · Einladung
   Einladungslinks für Mehrspieler-Spiele:
     https://foxy0561.github.io/glutwerk/?spiel=<spiel-kurzname>&raum=<code>&von=<name>
   - Ein Spiel baut den Link mit GlutwerkEinladung.link(spielTitel, raumCode, hostName) und
     verteilt ihn mit GlutwerkEinladung.teilen(...) (Teilen-Menü am Handy, sonst Zwischenablage).
   - Die Startseite (index.html) liest den Link, legt bei Neuen über das Willkommens-Fenster Name und
     Profilbild an (GlutwerkProfil) und öffnet danach das Spiel mit ?join=<code> (das Spiel tritt selbst bei).
   - Hier im <head> VOR profil.js laden, damit das Willkommens-Fenster die Einladung anzeigen kann.
   Es wird nur der Raumcode und der Anzeigename des Hosts im Link mitgegeben (keine E-Mail, kein Klarname).
   ========================================================= */
(function () {
  if (window.GlutwerkEinladung) return;
  const BASE = "https://foxy0561.github.io/glutwerk/";
  const RAUM = /^[a-z0-9][a-z0-9_.-]{0,47}$/i;
  const KEY = "glutwerk-einladung";
  const slug = t => String(t || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const clean = s => String(s || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 20);
  function link(spielTitel, raum, von) {
    return BASE + "?spiel=" + encodeURIComponent(slug(spielTitel)) + "&raum=" + encodeURIComponent(raum) + (von ? "&von=" + encodeURIComponent(clean(von)) : "");
  }
  async function teilen(spielTitel, raum, von) {
    const url = link(spielTitel, raum, von);
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ title: spielTitel, text: "Komm in meine Runde " + spielTitel + "!", url }); return "geteilt"; }
    } catch (e) { if (e && e.name === "AbortError") return "abgebrochen"; }
    try { await navigator.clipboard.writeText(url); return "kopiert"; } catch (e) {}
    try { window.prompt("Einladungslink kopieren:", url); return "angezeigt"; } catch (e) {}
    return "fehler";
  }
  /* Eingehende Einladung lesen (und aus der Adresse entfernen); bleibt kurz in der Sitzung, falls die Seite neu lädt */
  function lesen() {
    let q; try { q = new URLSearchParams(location.search); } catch (e) { return null; }
    const sp = slug(q.get("spiel")), raum = q.get("raum") || "";
    if (sp && RAUM.test(raum)) {
      const inv = { spiel: sp.slice(0, 40), raum, von: clean(q.get("von")), t: Date.now() };
      try { sessionStorage.setItem(KEY, JSON.stringify(inv)); } catch (e) {}
      try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
      return inv;
    }
    try {
      const o = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (o && Date.now() - o.t < 15 * 60 * 1000 && RAUM.test(o.raum)) return o;
    } catch (e) {}
    return null;
  }
  function erledigt() { try { sessionStorage.removeItem(KEY); } catch (e) {} window.glutwerkEinladung = null; }
  const offen = lesen();
  window.glutwerkEinladung = offen;
  window.GlutwerkEinladung = { link, teilen, slug, erledigt, RAUM, offen };
})();
