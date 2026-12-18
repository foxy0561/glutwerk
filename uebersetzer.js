/* Glutwerk · Übersetzer für Spiele (nur Englisch-Modus)
   Spiele, die ihre Texte fest auf Deutsch geschrieben haben, bekommen so Englisch, ohne dass der Code umgebaut wird.
   Einbau im <head> des Spiels (Reihenfolge wichtig):
     <script src="../lang.js"></script><script src="../uebersetzer.js"></script><script src="en.js"></script>
   en.js des Spiels:   window.GW_EN = { exact: { "Deutscher Text": "English text", ... }, pat: [[/regex/, "ersatz $1"], ...] };
   - sub: [["Teiltext", "part"]] ersetzt Teilstücke in zusammengesetzten Texten (längste zuerst).
   - Zahlen im Schlüssel schreibt man als #  ("Welle # von #" → "Wave # of #"), sie werden der Reihe nach wieder eingesetzt.
   - Übersetzt werden Text im Seiteninhalt, title/placeholder/aria-label/alt, Canvas-Text (fillText/strokeText),
     alert/confirm/prompt und der Seitentitel. Eingaben der Spieler (input, textarea) bleiben unberührt.
   - Nicht übersetzte deutsche Texte sammelt window.__gwMiss (für die Prüfung mit Playwright). */
(function () {
  if (window.LANG !== "en") return;
  var cache = new Map(), OUT = new Set(), ALL = false;
  try { ALL = localStorage.getItem('gw-collect-all') === '1'; } catch (e) {}
  var MISS = window.__gwMiss = new Set();
  var DEHINT = /[äöüÄÖÜß]|\b(und|der|die|das|den|dem|nicht|mit|für|auf|zu|ein|eine|ist|du|dein|deine|neu|neue|spiel|start|weiter|zurück|alle|wird|oder|bitte|jetzt|noch|mehr|kein|keine|nach|von|bei|zum|zur|runde|leben|punkte|zeit|ende|welle|geld|gold|stufe)\b/i;

  function dict() { return window.GW_EN || {}; }

  function conv(core) {
    var D = dict(), ex = D.exact || {};
    if (ex[core] != null) return ex[core];
    // Zahlen als # suchen
    var nums = [], key = core.replace(/-?\d+(?:[.,]\d+)?/g, function (m) { nums.push(m); return "#"; });
    if (nums.length && ex[key] != null) {
      var i = 0;
      return ex[key].replace(/#/g, function () { return i < nums.length ? nums[i++] : "#"; });
    }
    var P = D.pat || [];
    for (var k = 0; k < P.length; k++) {
      if (P[k][0].test(core)) return core.replace(P[k][0], P[k][1]);
    }
    // Teilstücke ersetzen (für zusammengesetzte Texte): D.sub = [["Deutsch", "English"], ...], längste zuerst
    var S = D.sub;
    if (S && S.length) {
      if (!S._s) { S._s = S.slice().sort(function (a, b) { return b[0].length - a[0].length; }); }
      var o = core, ch = false;
      for (var q = 0; q < S._s.length; q++) {
        var pair = S._s[q];
        if (o.indexOf(pair[0]) >= 0) { o = o.split(pair[0]).join(pair[1]); ch = true; }
      }
      if (ch) return o;
    }
    return null;
  }

  function tr(s) {
    if (typeof s !== "string" || !s) return s;
    var c = cache.get(s);
    if (c !== undefined) return c;
    var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
    var core = m[2], out = s;
    if (OUT.has(core)) { cache.set(s, s); return s; }
    if (core.length > 1) {
      var r = conv(core);
      if (r != null) { out = m[1] + r + m[3]; OUT.add(r); }
      else if ((ALL || DEHINT.test(core)) && MISS.size < 6000) MISS.add(core);
    }
    if (cache.size > 6000) cache.clear();
    cache.set(s, out);
    return out;
  }
  window.GWtr = tr;

  /* Canvas-Text */
  var P2D = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (P2D) ["fillText", "strokeText", "measureText"].forEach(function (f) {
    var o = P2D[f];
    if (!o) return;
    P2D[f] = function (t) { arguments[0] = tr(String(t)); return o.apply(this, arguments); };
  });

  /* Fenster-Dialoge */
  ["alert", "confirm", "prompt"].forEach(function (f) {
    var o = window[f];
    window[f] = function (a, b) { return o.call(window, tr(String(a)), b != null ? tr(String(b)) : b); };
  });

  /* DOM */
  var ATTR = ["title", "placeholder", "aria-label", "alt"];
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 0 };
  function textNode(n) {
    var p = n.parentNode;
    if (!p || SKIP[p.nodeName] || (p.isContentEditable)) return;
    var v = n.nodeValue;
    if (!v || v.length < 2) return;
    var t = tr(v);
    if (t !== v) n.nodeValue = t;
  }
  function attrs(el) {
    for (var i = 0; i < ATTR.length; i++) {
      var v = el.getAttribute && el.getAttribute(ATTR[i]);
      if (v) { var t = tr(v); if (t !== v) el.setAttribute(ATTR[i], t); }
    }
    if (el.tagName === "INPUT" && (el.type === "button" || el.type === "submit") && el.value) {
      var t2 = tr(el.value); if (t2 !== el.value) el.value = t2;
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { textNode(root); return; }
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    attrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) textNode(n);
      else if (!SKIP[n.nodeName]) attrs(n);
    }
  }
  function start() {
    document.documentElement.lang = "en";
    if (document.title) { var t = tr(document.title); if (t !== document.title) document.title = t; }
    walk(document.body);
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === "characterData") textNode(m.target);
        else if (m.type === "attributes") attrs(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
