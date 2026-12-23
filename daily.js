/* =========================================================
   GLUTWERK · Täglicher Login-Bonus
   Wird auf der Spieleseite und im Karten-Tab geladen.
   Kommt erst, wenn es einen Namen gibt (siehe profil.js), damit neue Besucher
   zuerst das Willkommens-Fenster sehen und nicht zwei Fenster auf einmal.
   Jeden Tag beim ersten Besuch gibt es Glut. Wer jeden Tag kommt,
   baut eine Serie auf: Tag 7 gibt am meisten (Tagesbonus plus großer Wochenbonus),
   danach beginnt die Woche neu. Wer einen Tag auslässt, startet wieder bei Tag 1.
   ========================================================= */
const GW_DAILY_SCRIPT = document.currentScript;
function glutwerkDaily() {
  const BONUS = [30, 40, 50, 60, 80, 100, 200];   // Glut für Tag 1 bis 7
  const WOCHE = 500;                              // Wochenbonus zusätzlich, wenn alle 7 Tage in Folge da waren

  const L = window.L || ((de) => de);
  const KARTEN = (GW_DAILY_SCRIPT && GW_DAILY_SCRIPT.dataset.karten) || "karten/";
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  const day = d => d.toLocaleDateString("sv");   // JJJJ-MM-TT, Ortszeit
  const heute = day(new Date()), gestern = day(new Date(Date.now() - 864e5));

  let st = {};
  try { st = JSON.parse(store("glutwerk-glut-state") || "{}") || {}; } catch (e) { st = {}; }
  if (st.login === heute) return;
  const erster = !st.login;

  const verloren = st.login && st.login !== gestern ? (st.streak || 0) : 0;   // so lang war die Serie, bevor sie riss
  st.streak = st.login === gestern ? (st.streak || 0) + 1 : 1;
  st.login = heute;
  const tag = ((st.streak - 1) % 7) + 1, wochenbonus = tag === 7 ? WOCHE : 0, menge = BONUS[tag - 1] + wochenbonus;
  if (tag === 7) st.wochen = (st.wochen || 0) + 1;   // volle Wochen insgesamt
  store("glutwerk-glut-state", JSON.stringify(st));
  store("glutwerk-glut", String((parseInt(store("glutwerk-glut") || "0", 10) || 0) + menge));
  const freiOffen = store("glutwerk-freepack") !== heute;

  const css = `
.dl-wrap{position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,4,8,.78);backdrop-filter:blur(5px);animation:dlFade .3s}
@keyframes dlFade{from{opacity:0}}
.dl{width:min(460px,100%);text-align:center;padding:26px 22px 22px;border-radius:18px;color:#e8ebf2;font-family:Inter,system-ui,sans-serif;
  background:radial-gradient(circle at 50% 0%,rgba(255,106,43,.35),transparent 60%),linear-gradient(160deg,#1f140e,#12151d);border:1px solid rgba(255,106,43,.45);
  box-shadow:0 20px 60px rgba(0,0,0,.6),0 0 40px rgba(255,106,43,.2);animation:dlPop .5s cubic-bezier(.2,1.4,.4,1)}
@keyframes dlPop{from{transform:scale(.8) translateY(20px);opacity:0}}
.dl h2{font-family:Rajdhani,sans-serif;font-size:30px;text-transform:uppercase;letter-spacing:1px;line-height:1}
.dl .sub{color:#c3c9d6;font-size:14px;margin:6px 0 18px}
.dl-days{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:18px}
.dl-d{border-radius:10px;padding:8px 2px 7px;background:rgba(255,255,255,.04);border:1px solid #2a3040;font-size:11px;color:#8a93a8}
.dl-d b{display:block;font-family:Rajdhani,sans-serif;font-size:17px;color:#c3c9d6;margin-top:2px}
.dl-d.done{background:rgba(255,106,43,.12);border-color:rgba(255,106,43,.35)}
.dl-d.done b{color:#ffb347}
.dl-d.now{background:linear-gradient(160deg,#ff6a2b,#ffb347);border-color:#ffb347;color:#3a1400;transform:scale(1.1);box-shadow:0 0 18px rgba(255,106,43,.6)}
.dl-d.now b{color:#140800}
.dl-d.big b::after{content:"★";font-size:11px;margin-left:1px}
.dl-amt{font-family:Rajdhani,sans-serif;font-weight:700;font-size:54px;line-height:1;color:#ffb347;text-shadow:0 0 24px rgba(255,106,43,.8);margin-bottom:4px}
.dl-amt small{font-size:22px;color:#ffcf9c}
.dl-wk{margin:0 auto 4px;padding:6px 12px;border-radius:999px;display:inline-block;font-size:13px;font-weight:600;color:#ffe9b8;background:rgba(255,179,71,.14);border:1px solid rgba(255,179,71,.5)}
.dl-btns{display:flex;flex-direction:column;gap:8px;margin-top:16px}
.dl-btn{display:block;padding:12px;border-radius:10px;font-family:Rajdhani,sans-serif;font-weight:700;font-size:18px;letter-spacing:1px;text-transform:uppercase;border:none;cursor:pointer;text-decoration:none}
.dl-btn.hot{background:linear-gradient(135deg,#ff6a2b,#ffb347);color:#140800;box-shadow:0 4px 20px rgba(255,106,43,.4)}
.dl-btn.free{background:linear-gradient(135deg,#b26bff,#ff6ad5);color:#1a0b2e;box-shadow:0 4px 20px rgba(178,107,255,.4)}
.dl-btn.ghost{background:rgba(255,255,255,.07);color:#e8ebf2;border:1px solid rgba(255,255,255,.15)}
@media (max-width:420px){.dl-d{font-size:9px}.dl-d b{font-size:14px}}`;

  function zeigen() {
    const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    const P = window.GlutwerkProfil, name = P ? P.getName() : "";
    if (P) P.addCss();
    const imKarten = KARTEN === "./";
    const tage = BONUS.map((n, i) => `<div class="dl-d${i + 1 < tag ? " done" : ""}${i + 1 === tag ? " now" : ""}${i === 6 ? " big" : ""}">${L("Tag", "Day")} ${i + 1}<b>${i === 6 ? n + WOCHE : n}</b></div>`).join("");
    const rest = 7 - tag;
    const untertitel = tag === 7 ? L("Eine ganze Woche am Stück: du bekommst den großen Wochenbonus!", "A whole week in a row: you get the big weekly bonus!")
      : tag === 6 ? L(`Morgen wartet der Wochenbonus (+${WOCHE} Glut). Komm unbedingt wieder!`, `Tomorrow the weekly bonus is waiting (+${WOCHE} Glut). Don't miss it!`)
      : st.streak > 1 ? L(`Noch ${rest} Tage bis zum Wochenbonus (+${WOCHE} Glut). Keinen Tag auslassen!`, `${rest} more days until the weekly bonus (+${WOCHE} Glut). Don't skip a day!`)
      : verloren > 1 ? L(`Deine Serie von ${verloren} Tagen ist gerissen. Ab heute zählst du neu: 7 Tage in Folge geben den Wochenbonus (+${WOCHE} Glut).`, `Your ${verloren}-day streak ended. You start over today: 7 days in a row give the weekly bonus (+${WOCHE} Glut).`)
      : L(`Komm 7 Tage in Folge vorbei für den großen Wochenbonus (+${WOCHE} Glut).`, `Visit 7 days in a row for the big weekly bonus (+${WOCHE} Glut).`);
    const w = document.createElement("div");
    w.className = "dl-wrap";
    const hallo = erster ? L(`Willkommen, ${name || "Gast"}!`, `Welcome, ${name || "guest"}!`) : L(`Willkommen zurück${name ? ", " + name : ""}!`, `Welcome back${name ? ", " + name : ""}!`);
    w.innerHTML = `<div class="dl">
      ${P ? `<div style="margin-bottom:8px">${P.avatarHTML(null, 60)}</div>` : ""}
      <h2>${st.streak > 1 ? L(`${st.streak} Tage in Folge!`, `${st.streak} days in a row!`) : hallo}</h2>
      <div class="sub">${untertitel}</div>
      <div class="dl-days">${tage}</div>
      <div class="dl-amt">+${menge} <small>Glut</small></div>
      ${wochenbonus ? `<div class="dl-wk">🏆 ${BONUS[6]} ${L("Tagesbonus", "daily bonus")} + ${wochenbonus} ${L("Wochenbonus", "weekly bonus")}</div>` : ""}
      <div class="dl-btns">
        ${freiOffen ? (imKarten ? `<button class="dl-btn free" data-x>${L("🎁 Gratis-Pack wartet!", "🎁 Free pack waiting!")}</button>` : `<a class="dl-btn free" href="${KARTEN}">${L("🎁 Gratis-Pack abholen", "🎁 Get free pack")}</a>`) : ""}
        <button class="dl-btn ${freiOffen ? "ghost" : "hot"}" data-x>${L("Einsammeln", "Collect")}</button>
      </div></div>`;
    document.body.appendChild(w);
    const zu = () => { w.remove(); if (typeof renderGlut === "function") renderGlut("bump"); };
    if (P && P.fangen) P.fangen(w, L("Tagesbonus", "Daily bonus"), zu); else { w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); }
    setTimeout(() => { const b = w.querySelector(".dl-btn"); if (b) b.focus({ preventScroll: true }); }, 60);
    w.querySelectorAll("[data-x]").forEach(b => b.onclick = zu);
    w.addEventListener("click", e => { if (e.target === w) zu(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(zeigen, 400));
  else setTimeout(zeigen, 400);
}
if (window.GlutwerkProfil) GlutwerkProfil.onReady(glutwerkDaily); else glutwerkDaily();
