/* =========================================================
   GLUTWERK · Events
   Saison-Events mit Deko (Thema) und optional einem Türchen-Kalender.
   - Neues Event: einen Eintrag in EVENTS ergänzen (id, name, aktiv(jetzt) → {jahr, ...} oder null, thema, kalender).
   - Themen: "winter" (Schnee, Lichterkette), "fruehling" (Blüten), "halloween" (Glut, Fledermäuse), "sommer" (Glühwürmchen), "feuerwerk" (Silvester/Neujahr, per themaFuer in Weihnachten). Wird bei „Weniger Animationen“,
     bei „Event-Deko aus“ (Einstellungen) und bei prefers-reduced-motion ohne Bewegung gezeigt/abgeschaltet.
   - Kalender: Türchen N öffnet ab dem N. Tag des Events; verpasste Türchen bleiben bis zum Event-Ende offen.
     Belohnungen: Glut, Glutstaub (nur für Zufalls-Packs), Geschenk-Packs (Zufalls-Packs, öffnet man im Karten-Tab).
   - Alles liegt im localStorage (ohne Login): glutwerk-event-<id>-<jahr> = { offen: [1,2,...] },
     glutwerk-geschenkpacks = { glut: n, inferno: n }, glutwerk-event-stats = { tuerchen, komplett }.
   Laden: auf Spieleseite und den Tab-Seiten, nach einstellungen.js (der Knopf wird vor das Freunde-/Zahnrad-Symbol gesetzt).
   ========================================================= */
(function () {
  if (window.GlutwerkEvents) return;
  const SCRIPT = document.currentScript;
  const BASE = SCRIPT && SCRIPT.src ? SCRIPT.src.replace(/events\.js(\?.*)?$/, "") : "";
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  const LANGNOW = window.LANG || (store("thyrv-lang") === "en" || store("glutwerk-lang") === "en" ? "en" : "de");
  const L = window.L || ((de, en) => (LANGNOW === "en" && en != null ? en : de));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = k => Math.max(0, parseInt(store(k) || "0", 10) || 0);
  const OFF_KEY = "glutwerk-events-off";

  /* ---------- Belohnungen der 24 Türchen ---------- */
  const R = (glut, staub, glutpack, inferno) => ({ glut: glut || 0, staub: staub || 0, glutpack: glutpack || 0, inferno: inferno || 0 });
  const WEIHNACHTEN = [
    R(50), R(0, 0, 1), R(0, 30), R(80), R(0, 0, 1), R(60, 0, 1),       // 6: Nikolaus
    R(0, 50), R(120), R(0, 0, 1), R(0, 60), R(150), R(0, 0, 0, 1),     // 12: Inferno
    R(0, 80), R(200), R(0, 0, 2), R(0, 100), R(250), R(0, 0, 0, 1),    // 18: Inferno
    R(0, 120), R(300), R(0, 0, 3), R(0, 150), R(400, 0, 1),            // 21: drei Packs
    R(500, 200, 0, 2),                                                 // 24: Bescherung
  ];

  const OSTERN = [
    R(40), R(0, 0, 1), R(0, 25), R(60), R(0, 0, 1), R(0, 40),           // 6
    R(100), R(0, 0, 1), R(0, 60), R(150), R(0, 0, 0, 1), R(300, 100, 1), // 12: goldenes Ei
  ];
  const HALLOWEEN = [
    R(50), R(0, 0, 1), R(0, 30), R(80), R(0, 50), R(0, 0, 1),           // 6
    R(120), R(0, 0, 0, 1),                                              // 8: 31. Oktober, Inferno
    R(0, 80), R(400, 100, 0, 1),                                        // 10: Allerseelen
  ];
  const SOMMER = [
    R(40), R(0, 0, 1), R(0, 30), R(70), R(0, 0, 1), R(0, 50), R(100),
    R(0, 0, 1), R(0, 70), R(150), R(0, 0, 0, 1), R(0, 100), R(250, 0, 1), R(400, 150, 0, 1),
  ];
  function ostersonntag(y) {   // Gaußsche Osterformel
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
  }

  /* ---------- Events ---------- */
  const EVENTS = [
    {
      id: "weihnachten",
      name: ["Winterzeit", "Winter Time"],
      kalenderName: ["Adventskalender", "Advent Calendar"],
      ico: "🎄",
      fertig: ["Alle 24 Türchen geöffnet. Frohe Weihnachten! 🎄", "All 24 doors opened. Merry Christmas! 🎄"],
      thema: "winter",
      /* Silvester und Neujahr: Feuerwerk statt Schnee */
      themaFuer: j => ((j.getMonth() === 11 && j.getDate() === 31) || (j.getMonth() === 0 && j.getDate() === 1)) ? "feuerwerk" : "winter",
      /* 1. Dezember bis 6. Januar */
      aktiv(jetzt) {
        const m = jetzt.getMonth(), d = jetzt.getDate(), y = jetzt.getFullYear();
        if (m === 11) return { jahr: y, tag: d, start: new Date(y, 11, 1), ende: new Date(y + 1, 0, 7) };
        if (m === 0 && d <= 6) return { jahr: y - 1, tag: 31 + d, start: new Date(y - 1, 11, 1), ende: new Date(y, 0, 7) };
        return null;
      },
      /* Tag im Kalender, ab dem Türchen n offen ist */
      tuerchen: WEIHNACHTEN,
      datum: (jahr, n) => new Date(jahr, 11, n),
    },
    {
      id: "ostern",
      name: ["Osterzeit", "Easter Time"],
      kalenderName: ["Ostereiersuche", "Easter Egg Hunt"],
      ico: "🐣",
      akzent: ["255,214,240", "155,227,122"],
      farben: [["#c25b9a", "#8a3a6e"], ["#4fa83f", "#2f6e26"], ["#d6a21f", "#946d0c"], ["#4a86c9", "#2c5a8f"]],
      fertig: ["Alle 12 Eier gefunden. Frohe Ostern! 🐣", "All 12 eggs found. Happy Easter! 🐣"],
      thema: "fruehling",
      /* 14 Tage vor bis 7 Tage nach Ostersonntag (wie die Oster-Waren im Shop) */
      aktiv(jetzt) {
        const y = jetzt.getFullYear(), o = ostersonntag(y), t = new Date(y, jetzt.getMonth(), jetzt.getDate());
        const diff = Math.round((t - o) / 864e5);
        return diff >= -14 && diff <= 7 ? { jahr: y, tag: diff + 15 } : null;
      },
      tuerchen: OSTERN,
      datum: (jahr, n) => { const o = ostersonntag(jahr); return new Date(jahr, o.getMonth(), o.getDate() - 15 + n); },
    },
    {
      id: "halloween",
      name: ["Gruselzeit", "Spooky Season"],
      kalenderName: ["Gruselnacht", "Spooky Night"],
      ico: "🎃",
      akzent: ["255,140,40", "150,80,255"],
      farben: [["#d9680e", "#8f4106"], ["#6a3fb5", "#41247a"], ["#2b2f3a", "#14161d"], ["#3f8f3a", "#245a21"]],
      fertig: ["Alle 10 Kürbisse geknackt. Happy Halloween! 🎃", "All 10 pumpkins cracked. Happy Halloween! 🎃"],
      thema: "halloween",
      /* 24. Oktober bis 2. November */
      aktiv(jetzt) {
        const m = jetzt.getMonth(), d = jetzt.getDate(), y = jetzt.getFullYear();
        if (m === 9 && d >= 24) return { jahr: y, tag: d - 23 };
        if (m === 10 && d <= 2) return { jahr: y, tag: 8 + d };
        return null;
      },
      tuerchen: HALLOWEEN,
      datum: (jahr, n) => new Date(jahr, 9, 23 + n),
    },
    {
      id: "sommer",
      name: ["Sommerfest", "Summer Fest"],
      kalenderName: ["Sommerfest", "Summer Fest"],
      ico: "☀️",
      akzent: ["255,210,80", "60,200,230"],
      farben: [["#e08a1e", "#a35a07"], ["#1f9bb8", "#126079"], ["#d94f6a", "#8f2c40"], ["#59b04a", "#357a2a"]],
      fertig: ["Alle 14 Überraschungen offen. Schönen Sommer! ☀️", "All 14 surprises opened. Have a great summer! ☀️"],
      thema: "sommer",
      /* 18. Juli bis 7. August */
      aktiv(jetzt) {
        const m = jetzt.getMonth(), d = jetzt.getDate(), y = jetzt.getFullYear();
        if (m === 6 && d >= 18) return { jahr: y, tag: d - 17 };
        if (m === 7 && d <= 7) return { jahr: y, tag: 14 + d };
        return null;
      },
      tuerchen: SOMMER,
      datum: (jahr, n) => new Date(jahr, 6, 17 + n),
    },
  ];

  function aktuell() {
    const jetzt = new Date();
    for (const ev of EVENTS) { const a = ev.aktiv(jetzt); if (a) return { ev, a }; }
    return null;
  }
  const key = (ev, a) => `glutwerk-event-${ev.id}-${a.jahr}`;
  function zustand(ev, a) { try { const s = JSON.parse(store(key(ev, a)) || "null"); if (s && Array.isArray(s.offen)) return s; } catch (e) {} return { offen: [] }; }
  const speichern = (ev, a, s) => store(key(ev, a), JSON.stringify(s));
  function packsGet() { try { const p = JSON.parse(store("glutwerk-geschenkpacks") || "{}") || {}; return { glut: Math.max(0, p.glut | 0), inferno: Math.max(0, p.inferno | 0) }; } catch (e) { return { glut: 0, inferno: 0 }; } }

  function gutschreiben(r) {
    if (r.glut) store("glutwerk-glut", String(num("glutwerk-glut") + r.glut));
    if (r.staub) store("glutwerk-staub", String(num("glutwerk-staub") + r.staub));
    if (r.glutpack || r.inferno) {
      const p = packsGet(); p.glut += r.glutpack; p.inferno += r.inferno;
      store("glutwerk-geschenkpacks", JSON.stringify(p));
    }
  }
  function belohnungText(r) {
    const t = [];
    if (r.glut) t.push(`🔥 ${r.glut} Glut`);
    if (r.staub) t.push(`✦ ${r.staub} ${L("Glutstaub", "Glut dust")}`);
    if (r.glutpack) t.push(`🎁 ${r.glutpack}× ${L("Glut-Pack", "Glut Pack")}`);
    if (r.inferno) t.push(`🎁 ${r.inferno}× ${L("Inferno-Pack", "Inferno Pack")}`);
    return t;
  }
  const symbol = r => r.inferno ? "🎁" : r.glutpack ? "🎁" : r.staub ? "✦" : "🔥";
  /* wie viele Türchen heute (inkl. verpasste) schon aufgehen dürfen */
  const offenBis = (ev, a) => Math.min(ev.tuerchen.length, a.tag);

  /* ---------- Deko: Schnee, Lichterkette ---------- */
  const calm = () => document.documentElement.classList.contains("gw-calm");
  const dekoAus = () => store(OFF_KEY) === "1";
  const reduced = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  let schnee = null;

  function themaCss() {
    if (document.getElementById("evCss")) return;
    const s = document.createElement("style"); s.id = "evCss";
    s.textContent = `
.ev-snow{position:fixed;inset:0;width:100%;height:100%;z-index:12;pointer-events:none}
.ev-lights{position:absolute;top:0;left:0;right:0;height:26px;z-index:25;pointer-events:none;overflow:hidden}
.ev-lights::before{content:"";position:absolute;top:-6px;left:-4px;right:-4px;height:12px;border-bottom:2px solid #1e2a22;border-radius:0 0 50% 50%/0 0 100% 100%;opacity:.9}
.ev-bulb{position:absolute;top:3px;width:8px;height:12px;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;background:var(--c);box-shadow:0 0 10px 2px var(--c);animation:evTwinkle 2.4s ease-in-out infinite;animation-delay:var(--d)}
.ev-bulb::before{content:"";position:absolute;left:2px;top:-4px;width:4px;height:5px;border-radius:1px;background:#2b3a2f}
@keyframes evTwinkle{0%,100%{opacity:1}50%{opacity:.35}}
.ev-frost{position:fixed;left:0;right:0;bottom:0;height:90px;z-index:11;pointer-events:none;background:linear-gradient(to top,rgba(190,225,255,.10),transparent)}
html.ev-winter .logo,html.ev-winter header h1{position:relative}
.ev-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;width:38px;height:38px;border-radius:8px;background:var(--bg2,#12151d);border:1px solid rgba(255,90,90,.45);color:#ffb3b3;cursor:pointer;margin-right:8px;font-size:19px;line-height:1}
.ev-btn:hover{border-color:#ff6a6a;background:rgba(255,80,80,.12)}
.ev-dot{position:absolute;top:-6px;right:-6px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#3ddc97;color:#06130d;font:800 11px/18px Inter,system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #0b0d13}
.ev-dot[hidden]{display:none}
html.gw-calm .ev-bulb{animation:none}
.ev-banner{position:relative;margin:0 0 18px;padding:14px 18px;border-radius:14px;display:flex;align-items:center;gap:14px;color:#e8ebf2;font-family:Inter,system-ui,sans-serif;cursor:pointer;
  background:radial-gradient(circle at 12% 0%,rgba(255,77,77,.28),transparent 55%),radial-gradient(circle at 90% 100%,rgba(61,220,151,.22),transparent 55%),linear-gradient(160deg,#1a1216,#101a16);
  border:1px solid rgba(255,120,120,.4);box-shadow:0 8px 30px rgba(0,0,0,.35);text-align:left;width:100%}
.ev-banner:hover{border-color:#ff8a8a}
.ev-banner .ic{font-size:34px;line-height:1}
.ev-banner b{display:block;font-family:Rajdhani,sans-serif;font-size:22px;letter-spacing:1px;text-transform:uppercase;line-height:1.1}
.ev-banner span{font-size:13.5px;color:#cbd2e0}
.ev-banner .go{margin-left:auto;padding:9px 14px;border-radius:9px;background:linear-gradient(135deg,#ff4d4d,#ff9a4d);color:#1a0505;font:800 14px Inter,system-ui,sans-serif;white-space:nowrap}
@media (max-width:560px){.ev-banner{flex-wrap:wrap}.ev-banner .go{margin-left:0;width:100%;text-align:center}}
.ev-wrap{position:fixed;inset:0;z-index:446;display:flex;align-items:flex-start;justify-content:center;padding:14px;background:rgba(3,6,12,.86);backdrop-filter:blur(5px);overflow:auto;animation:evFade .25s}
@keyframes evFade{from{opacity:0}}
.ev{width:min(700px,100%);margin:auto;padding:20px 18px 16px;border-radius:18px;color:#e8ebf2;font-family:Inter,system-ui,sans-serif;position:relative;overflow:hidden;
  background:radial-gradient(circle at 15% 0%,rgba(255,77,77,.18),transparent 50%),radial-gradient(circle at 90% 10%,rgba(61,220,151,.14),transparent 50%),linear-gradient(170deg,#161a22,#0e1218);border:1px solid rgba(255,130,130,.4);box-shadow:0 20px 60px rgba(0,0,0,.65)}
.ev-head{display:flex;align-items:center;gap:10px}
.ev-head h2{flex:1;font-family:Rajdhani,sans-serif;font-size:32px;text-transform:uppercase;letter-spacing:1.5px;line-height:1}
.ev-x{width:34px;height:34px;border-radius:8px;border:1px solid #2a3040;background:rgba(255,255,255,.05);color:#e8ebf2;font-size:18px;cursor:pointer}
.ev-sub{margin:6px 0 14px;font-size:14px;color:#c3c9d6;line-height:1.5}
.ev-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:9px}
@media (max-width:560px){.ev-grid{grid-template-columns:repeat(4,1fr);gap:7px}}
.ev-door{position:relative;aspect-ratio:1/1.12;perspective:500px;border:none;background:none;padding:0;cursor:pointer;font:inherit;color:inherit}
.ev-door .in{position:absolute;inset:0;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;padding:3px;overflow:hidden}
.ev-door .front{background:linear-gradient(160deg,var(--dc1),var(--dc2));border:1px solid rgba(255,255,255,.18);transform-origin:left center;transition:transform .7s cubic-bezier(.3,1.1,.4,1);backface-visibility:hidden;z-index:2;box-shadow:inset 0 0 0 3px rgba(255,255,255,.08)}
.ev-door .front b{font-family:Rajdhani,sans-serif;font-size:28px;line-height:1;text-shadow:0 2px 6px rgba(0,0,0,.4)}
.ev-door .front i{font-style:normal;font-size:10px;opacity:.85;letter-spacing:.5px}
.ev-door .back{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);font-size:11px;line-height:1.25;color:#e8ebf2}
.ev-door .back .sy{font-size:22px;line-height:1}
.ev-door .back small{display:block;color:#8a93a8;font-size:10px}
.ev-door.auf .front{transform:rotateY(-118deg);pointer-events:none}
.ev-door.jetzt .front{animation:evGlow 1.8s ease-in-out infinite}
@keyframes evGlow{0%,100%{box-shadow:0 0 0 0 rgba(255,215,120,.0),inset 0 0 0 3px rgba(255,255,255,.08)}50%{box-shadow:0 0 18px 3px rgba(255,215,120,.6),inset 0 0 0 3px rgba(255,255,255,.2)}}
html.gw-calm .ev-door.jetzt .front{animation:none}
.ev-door.zu .front{filter:saturate(.45) brightness(.7);cursor:not-allowed}
.ev-door.shake{animation:evShake .4s}
@keyframes evShake{20%,60%{transform:translateX(-5px)}40%,80%{transform:translateX(5px)}}
.ev-msg{min-height:20px;margin:12px 0 0;text-align:center;font-size:14px;color:#9fe8c6}
.ev-msg.err{color:#ffb3a0}
.ev-pop{margin:12px 0 0;padding:14px;border-radius:12px;text-align:center;background:linear-gradient(160deg,rgba(255,215,120,.16),rgba(255,106,43,.08));border:1px solid rgba(255,200,100,.5);animation:evPop .5s cubic-bezier(.2,1.4,.4,1)}
@keyframes evPop{from{transform:scale(.85);opacity:0}}
.ev-pop h3{font-family:Rajdhani,sans-serif;font-size:20px;letter-spacing:1px;text-transform:uppercase;color:#ffd98a}
.ev-pop .r{font-family:Rajdhani,sans-serif;font-weight:700;font-size:26px;color:#fff;margin-top:4px;line-height:1.2}
.ev-pack{margin-top:12px;padding:11px 13px;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);font-size:13.5px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.ev-pack a{padding:8px 14px;border-radius:9px;background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#140800;font-weight:800;text-decoration:none;font-size:13.5px}
.ev-fuss{margin-top:12px;font-size:12px;color:#7d869a;line-height:1.5}
.ev-wrap :focus-visible{outline:2px solid #ffd98a;outline-offset:2px}
`;
    document.head.appendChild(s);
  }

  /* Partikel-Deko: ein Canvas, je nach Thema Schnee, Blüten, Glut und Fledermäuse, Glühwürmchen oder Feuerwerk.
     Hält an, wenn der Tab im Hintergrund ist. */
  const TFARBE = { winter: "190,225,255", fruehling: "150,230,120", halloween: "255,120,0", sommer: "255,210,80", feuerwerk: "120,140,255" };
  let schneeArt = "";
  function schneeStart(art) {
    if (schnee && schneeArt === art) return;
    if (schnee) schnee.stop();
    if (calm() || dekoAus() || reduced()) return;
    schneeArt = art;
    const cv = document.createElement("canvas"); cv.className = "ev-snow"; cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    const ctx = cv.getContext("2d"); if (!ctx) { cv.remove(); return; }
    let W = 0, H = 0, ps = [], raf = 0, last = 0, zeit = 0, naechster = 0;
    const klein = () => window.innerWidth < 640;
    const R_ = (a, b) => a + Math.random() * (b - a);
    const PETAL = ["#ffd6f0", "#fff59d", "#c9f2a8", "#ffffff"];
    function neu(zufallY) {
      if (art === "fruehling") return { x: R_(0, W), y: zufallY ? R_(0, H) : -10, r: R_(2, 4), v: R_(18, 34), ph: R_(0, 6.28), sw: R_(14, 30), c: PETAL[(Math.random() * 4) | 0] };
      if (art === "halloween") {
        if (Math.random() < 0.06) return { fl: 1, x: zufallY ? R_(0, W) : -30, y: R_(30, H * 0.5), v: R_(40, 70), ph: R_(0, 6.28), sw: R_(10, 24) };
        return { x: R_(0, W), y: zufallY ? R_(0, H) : H + 6, r: R_(1, 2.6), v: R_(14, 34), ph: R_(0, 6.28), sw: R_(6, 14), c: Math.random() < .25 ? "#b57cff" : "#ff9a2e" };
      }
      if (art === "sommer") return { x: R_(0, W), y: R_(0, H), r: R_(1.4, 2.8), v: R_(6, 16), ph: R_(0, 6.28), sw: R_(10, 28), c: "#e8ff8a" };
      return { x: R_(0, W), y: zufallY ? R_(0, H) : -8, r: R_(1, 3.6), v: R_(22, 60), ph: R_(0, 6.28), sw: R_(8, 24) };
    }
    function groesse() {
      W = cv.width = window.innerWidth; H = cv.height = window.innerHeight;
      if (art === "feuerwerk") return;
      const n = art === "sommer" ? (klein() ? 14 : 26) : (klein() ? 38 : 80); while (ps.length < n) ps.push(neu(true)); ps.length = n;
    }
    function frame(t) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; zeit += dt;
      ctx.clearRect(0, 0, W, H);
      if (art === "feuerwerk") {
        naechster -= dt;
        if (naechster <= 0 && ps.length < (klein() ? 90 : 220)) {
          naechster = R_(0.7, 1.5);
          const cx = R_(W * .1, W * .9), cy = R_(H * .1, H * .5), hue = (Math.random() * 360) | 0, n = klein() ? 22 : 36;
          for (let k = 0; k < n; k++) { const a = k / n * 6.2832, v = R_(60, 150); ps.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, h: hue }); }
        }
        for (let k = ps.length - 1; k >= 0; k--) {
          const p = ps[k]; p.l -= dt * 0.7; p.vy += 90 * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.l <= 0) { ps.splice(k, 1); continue; }
          ctx.globalAlpha = p.l; ctx.fillStyle = `hsl(${p.h},95%,65%)`; ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, 6.2832); ctx.fill();
        }
        ctx.globalAlpha = 1; return;
      }
      for (const f of ps) {
        f.ph += dt * (art === "sommer" ? 0.6 : 0.9);
        if (f.fl) {   // Fledermaus
          f.x += f.v * dt; const y = f.y + Math.sin(f.ph * 3) * 14;
          if (f.x > W + 30) Object.assign(f, neu(false), { fl: 1 });
          ctx.globalAlpha = .75; ctx.font = "20px serif"; ctx.fillText("🦇", f.x, y); continue;
        }
        if (art === "halloween") { f.y -= f.v * dt; if (f.y < -8) Object.assign(f, neu(false)); }
        else if (art === "sommer") { f.y -= f.v * dt * Math.cos(f.ph); if (f.y < -8 || f.y > H + 8) f.y = R_(0, H); }
        else { f.y += f.v * dt; if (f.y > H + 10) Object.assign(f, neu(false), { x: R_(0, W) }); }
        const x = f.x + Math.sin(f.ph) * f.sw;
        if (art === "sommer") { ctx.globalAlpha = 0.25 + 0.65 * Math.abs(Math.sin(f.ph * 1.7)); ctx.shadowColor = "#e8ff8a"; ctx.shadowBlur = 10; ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.2832); ctx.fill(); ctx.shadowBlur = 0; continue; }
        ctx.globalAlpha = 0.45 + f.r / 6; ctx.fillStyle = f.c || "rgba(255,255,255,.85)";
        ctx.beginPath(); if (art === "fruehling") ctx.ellipse(x, f.y, f.r * 1.5, f.r, f.ph, 0, 6.2832); else ctx.arc(x, f.y, f.r, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    const vis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    groesse(); window.addEventListener("resize", groesse); document.addEventListener("visibilitychange", vis);
    last = performance.now(); raf = requestAnimationFrame(frame);
    schnee = { cv, stop() { cancelAnimationFrame(raf); raf = 0; window.removeEventListener("resize", groesse); document.removeEventListener("visibilitychange", vis); cv.remove(); schnee = null; schneeArt = ""; } };
  }
  function lichterstart() {
    if (document.querySelector(".ev-lights")) return;
    const w = document.createElement("div"); w.className = "ev-lights"; w.setAttribute("aria-hidden", "true");
    const farben = ["#ff4d4d", "#ffd24d", "#3ddc97", "#4da3ff", "#ff7ad9"];
    const n = Math.round(window.innerWidth / 46);
    for (let i = 0; i < n; i++) {
      const b = document.createElement("i"); b.className = "ev-bulb";
      const x = (i + 0.5) / n, y = Math.sin(x * Math.PI * (n / 6)) * 0;   // gerade Kette, leichtes Hängen über die Rundung
      b.style.cssText = `left:${(x * 100).toFixed(2)}%;--c:${farben[i % farben.length]};--d:${((i * 0.37) % 2.4).toFixed(2)}s;margin-top:${Math.round(Math.sin(x * Math.PI) * 9)}px`;
      w.appendChild(b);
    }
    document.body.appendChild(w);
  }
  function frostSetzen(art) {
    let f = document.querySelector(".ev-frost");
    if (!f) { f = document.createElement("div"); f.className = "ev-frost"; f.setAttribute("aria-hidden", "true"); document.body.appendChild(f); }
    f.style.background = `linear-gradient(to top,rgba(${TFARBE[art] || TFARBE.winter},.12),transparent)`;
  }
  function themaFuer(ev) { return ev ? (ev.themaFuer ? ev.themaFuer(new Date()) : ev.thema) : ""; }
  function dekoAnwenden(ev) {
    themaCss();
    const art = themaFuer(ev), an = !!art && !dekoAus();
    ["winter", "fruehling", "halloween", "sommer", "feuerwerk"].forEach(t => document.documentElement.classList.toggle("ev-" + t, an && art === t));
    if (!an) { if (schnee) schnee.stop(); document.querySelectorAll(".ev-lights,.ev-frost").forEach(e => e.remove()); return; }
    if (art === "winter") lichterstart(); else document.querySelectorAll(".ev-lights").forEach(e => e.remove());
    frostSetzen(art);
    if (calm()) { if (schnee) schnee.stop(); return; }
    schneeStart(art);
  }

  /* ---------- Kalender-Fenster ---------- */
  let wrap = null, knopf = null, dot = null;
  function nochOffen(ev, a) { const s = zustand(ev, a); const bis = offenBis(ev, a); let n = 0; for (let i = 1; i <= bis; i++) if (!s.offen.includes(i)) n++; return n; }
  function dotUpdate() {
    const c = aktuell(); if (!dot || !c) return;
    const n = nochOffen(c.ev, c.a); dot.hidden = !n; dot.textContent = n > 9 ? "9+" : String(n);
  }
  const FARBEN = [["#b3202d", "#7a1420"], ["#1f7a4a", "#14502f"], ["#c0841f", "#8a5a10"], ["#2d62b3", "#1c3f7a"]];
  function datumText(ev, a, n) { return ev.datum(a.jahr, n).toLocaleDateString(LANGNOW === "en" ? "en-GB" : "de-DE", { day: "numeric", month: "long" }); }
  function raster(ev, a) {
    const s = zustand(ev, a), bis = offenBis(ev, a);
    return ev.tuerchen.map((r, i) => {
      const n = i + 1, auf = s.offen.includes(n), frei = n <= bis, f = (ev.farben || FARBEN)[(i + (i >> 2)) % (ev.farben || FARBEN).length];
      const txt = belohnungText(r).join("<br>");
      return `<button class="ev-door${auf ? " auf" : ""}${!auf && frei ? " jetzt" : ""}${!frei ? " zu" : ""}" data-n="${n}" style="--dc1:${f[0]};--dc2:${f[1]}" aria-label="${L("Türchen", "Door")} ${n}${auf ? "" : frei ? "" : " (" + datumText(ev, a, n) + ")"}">
        <span class="in back"><span class="sy">${symbol(r)}</span>${txt}</span>
        <span class="in front"><b>${n}</b><i>${frei ? (auf ? "" : "✨") : "🔒 " + ev.datum(a.jahr, n).getDate() + "."}</i></span></button>`;
    }).join("");
  }
  function kopfText(ev, a) {
    const s = zustand(ev, a), bis = offenBis(ev, a), offen = s.offen.length, wartet = nochOffen(ev, a);
    if (offen >= ev.tuerchen.length) return L(ev.fertig[0], ev.fertig[1]);
    if (wartet) return L(`${wartet} Türchen ${wartet === 1 ? "wartet" : "warten"} auf dich! Verpasste Türchen kannst du jederzeit nachholen.`, `${wartet} door${wartet === 1 ? " is" : "s are"} waiting for you! You can catch up on missed doors any time.`);
    return L("Alle heutigen Türchen sind offen. Morgen geht das nächste auf!", "All of today's doors are open. The next one opens tomorrow!");
  }
  function packHinweis() {
    const p = packsGet(), n = p.glut + p.inferno;
    if (!n) return "";
    const t = [p.glut ? `${p.glut}× ${L("Glut-Pack", "Glut Pack")}` : "", p.inferno ? `${p.inferno}× ${L("Inferno-Pack", "Inferno Pack")}` : ""].filter(Boolean).join(" · ");
    return `<div class="ev-pack"><span>🎁 ${L("Deine Event-Packs", "Your event packs")}: <b>${t}</b></span><a href="${BASE}karten/">${L("Im Karten-Tab öffnen", "Open in Cards tab")}</a></div>`;
  }
  /* Eigene Farben für Banner und Fenster eines Events (sonst Weihnachtsfarben aus dem CSS) */
  function akzentStil(ev) {
    if (!ev.akzent) return "";
    const [x, y] = ev.akzent;
    return `background:radial-gradient(circle at 12% 0%,rgba(${x},.26),transparent 55%),radial-gradient(circle at 90% 100%,rgba(${y},.22),transparent 55%),linear-gradient(160deg,#161a22,#0e1218);border-color:rgba(${x},.45)`;
  }
  let vorherFokus = null;
  const FOK = "button:not([disabled]),input:not([disabled]),a[href]";
  function schliessen() { if (!wrap) return; wrap.remove(); wrap = null; document.removeEventListener("keydown", escTaste); dotUpdate(); try { if (vorherFokus && vorherFokus.focus && document.contains(vorherFokus)) vorherFokus.focus({ preventScroll: true }); } catch (e) {} vorherFokus = null; }
  const escTaste = e => {
    if (e.key === "Escape") { schliessen(); return; }
    if (e.key !== "Tab" || !wrap) return;
    const l = [...wrap.querySelectorAll(FOK)].filter(x => x.offsetParent !== null); if (!l.length) return;
    const f = l[0], z = l[l.length - 1];
    if (!wrap.contains(document.activeElement)) { e.preventDefault(); f.focus(); }
    else if (e.shiftKey && document.activeElement === f) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); f.focus(); }
  };
  function oeffnen() {
    const c = aktuell(); if (!c || wrap) return;
    const { ev, a } = c; themaCss(); vorherFokus = document.activeElement;
    wrap = document.createElement("div"); wrap.className = "ev-wrap"; wrap.setAttribute("aria-label", L(ev.kalenderName[0], ev.kalenderName[1])); wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true");
    wrap.innerHTML = `<div class="ev">
      <div class="ev-head"><h2>${ev.ico} ${esc(L(ev.kalenderName[0], ev.kalenderName[1]))}</h2><button class="ev-x" aria-label="${L("Schließen", "Close")}">✕</button></div>
      <div class="ev-sub"></div>
      <div class="ev-grid"></div>
      <div class="ev-msg" role="status"></div>
      <div class="ev-extra"></div>
      <div class="ev-fuss">${L("Hinter jedem Türchen steckt etwas anderes: Glut, Glutstaub oder Packs. Packs sind immer Zufalls-Packs und warten im Karten-Tab auf dich.", "Every door hides something different: Glut, Glut dust or packs. Packs are always random packs and wait for you in the Cards tab.")}</div>
    </div>`;
    document.body.appendChild(wrap);
    if (ev.akzent) wrap.querySelector(".ev").style.cssText = akzentStil(ev);
    const neuZeichnen = () => { wrap.querySelector(".ev-sub").textContent = kopfText(ev, a); wrap.querySelector(".ev-grid").innerHTML = raster(ev, a); wrap.querySelector(".ev-extra").innerHTML = packHinweis(); };
    neuZeichnen();
    wrap.querySelector(".ev-x").onclick = schliessen;
    wrap.addEventListener("mousedown", e => { if (e.target === wrap) schliessen(); });
    document.addEventListener("keydown", escTaste);
    setTimeout(() => { const x = wrap && wrap.querySelector(".ev-x"); if (x) x.focus({ preventScroll: true }); }, 30);
    wrap.querySelector(".ev-grid").addEventListener("click", e => {
      const b = e.target.closest(".ev-door"); if (!b) return;
      const n = +b.dataset.n, s = zustand(ev, a), msg = wrap.querySelector(".ev-msg");
      if (s.offen.includes(n)) return;
      if (n > offenBis(ev, a)) {
        b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake");
        msg.className = "ev-msg err"; msg.textContent = L(`Türchen ${n} geht am ${datumText(ev, a, n)} auf.`, `Door ${n} opens on ${datumText(ev, a, n)}.`);
        return;
      }
      const r = ev.tuerchen[n - 1];
      s.offen.push(n); speichern(ev, a, s);
      gutschreiben(r);
      const st = (() => { try { return JSON.parse(store("glutwerk-event-stats") || "{}") || {}; } catch (e) { return {}; } })();
      st.tuerchen = (st.tuerchen | 0) + 1;
      if (s.offen.length >= ev.tuerchen.length) {
        if (ev.id === "weihnachten") st.komplett = (st.komplett | 0) + 1;
        st.fertig = st.fertig || {}; st.fertig[ev.id + "-" + a.jahr] = 1;
      }
      store("glutwerk-event-stats", JSON.stringify(st));
      b.classList.add("auf"); b.classList.remove("jetzt");
      msg.className = "ev-msg"; msg.innerHTML = `<div class="ev-pop"><h3>🎁 ${L("Türchen", "Door")} ${n}</h3><div class="r">${belohnungText(r).join("<br>")}</div></div>`;
      wrap.querySelector(".ev-sub").textContent = kopfText(ev, a);
      wrap.querySelector(".ev-extra").innerHTML = packHinweis();
      dotUpdate();
      try { window.dispatchEvent(new Event("glutwerk-events")); } catch (er) {}
      try { (window.glutwerkErfolg || function () {})("gw-tuerchen"); } catch (er) {}
    });
  }

  /* ---------- Knopf in der Leiste + Banner auf der Startseite ---------- */
  function ui() {
    const c = aktuell();
    dekoAnwenden(c ? c.ev : null);
    if (!c || !c.ev.tuerchen) return;
    themaCss();
    if (!document.getElementById("evBtn")) {
      const b = document.createElement("button");
      b.id = "evBtn"; b.type = "button"; b.className = "ev-btn";
      b.title = L(c.ev.kalenderName[0], c.ev.kalenderName[1]); b.setAttribute("aria-label", b.title);
      b.innerHTML = `${c.ev.ico}<span class="ev-dot" hidden></span>`;
      dot = b.querySelector(".ev-dot"); knopf = b;
      b.onclick = oeffnen;
      const anker = document.getElementById("frBtn") || document.getElementById("geBtn");
      if (anker && anker.parentNode) anker.parentNode.insertBefore(b, anker);
      else { b.style.cssText += ";position:fixed;top:12px;right:110px;z-index:300"; document.body.appendChild(b); }
    }
    dotUpdate();
    const slot = document.getElementById("evBanner");
    if (slot && !slot.firstChild) {
      const wartet = nochOffen(c.ev, c.a);
      const bn = document.createElement("button"); bn.type = "button"; bn.className = "ev-banner";
      bn.style.cssText = akzentStil(c.ev); bn.innerHTML = `<span class="ic">${c.ev.ico}</span><span><b>${esc(L(c.ev.kalenderName[0], c.ev.kalenderName[1]))}</b><span>${wartet ? L(`${wartet} Türchen warten auf dich: Glut, Glutstaub und Packs!`, `${wartet} door${wartet === 1 ? "" : "s"} waiting for you: Glut, Glut dust and packs!`) : (zustand(c.ev, c.a).offen.length >= c.ev.tuerchen.length ? L(c.ev.fertig[0], c.ev.fertig[1]) : L("Heute schon alles geöffnet. Morgen geht das nächste Türchen auf!", "Everything opened today. Tomorrow the next door opens!"))}</span></span><span class="go">${L("Türchen öffnen", "Open doors")}</span>`;
      bn.onclick = oeffnen;
      slot.appendChild(bn);
    }
  }
  function start() {
    ui();
    /* Neuer Tag um Mitternacht, ohne dass die Seite neu lädt: Knopf-Zahl neu berechnen */
    setInterval(() => { const c = aktuell(); if (c) dotUpdate(); }, 60000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  window.GlutwerkEvents = {
    open: oeffnen, ui, aktuell,
    packs: packsGet,
    packVerbrauchen(art) { const p = packsGet(); if (!p[art]) return false; p[art]--; store("glutwerk-geschenkpacks", JSON.stringify(p)); return true; },
    dekoAn: () => !dekoAus(),
    dekoSetzen(an) { store(OFF_KEY, an ? "0" : "1"); ui(); },
    neuZeichnen: ui,
    EVENTS,
  };
})();
