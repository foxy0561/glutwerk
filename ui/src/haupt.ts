/* Glutwerk Launcher: Ansichten und Ablauf */
import { ruf, hoer, L, EN, esc, $, icon, FLAMME, bytes, zahl, tag, lies, schreib, Stand, ProgrammStand, Uebersicht, Einstellungen, StartInfo, Lauf, Fortschritt } from "./kern";
import { laden as listeLaden, sichtbar, zaehlId, Spiel, Liste } from "./spiele";
import * as konto from "./konto";
import { funkenAn, glutKraft } from "./funken";
import { steuerungAn } from "./steuerung";
import { dauer } from "./zeiten";
import { schau } from "./schau";
import { ordnen, ordnungAus, Ordnung } from "./ordnung";

type Ansicht = "start" | "bib" | "laden" | "opt" | "spiel";
interface Auftrag { id: string; art: "neu" | "update" | "reparieren"; fertig: number; gesamt: number; phase: string; tempo: number; zeit: number; mark: number }

const BASIS = "_basis";
let info: StartInfo, liste: Liste = { spiele: [], regeln: { newGame: 0, daily: 0, perMinute: 0, minuteCap: 0, allGames: 0 } };
let spiele: Spiel[] = [];
let stand: Record<string, Stand> = {}, prog: Record<string, ProgrammStand> = {};
let online = true, netzfehler = "", geprueft = 0, prueft = false;
let laeuft: Lauf | null = null;
let ansicht: Ansicht = "start", davor: Ansicht = "start", wahl = "";
let schlange: Auftrag[] = [], arbeitet = false;
const erledigt: { id: string; art: string; zeit: number; fehler?: string }[] = [];
let spielen: Record<string, number> = {};
let suche = "", nur: "alle" | "da" | "online" = "alle";
/* Gilt nur für diesen PC. Der Name fängt absichtlich nicht mit „glutwerk“ an, sonst würde der Kontoabgleich ihn mitnehmen. */
const ORDNUNG = "launcher-ordnung";
let ordnung: Ordnung = ordnungAus(lies(ORDNUNG));

/* ---------- Daten ---------- */
const spiel = (id: string): Spiel | undefined => spiele.find(s => s.id === id);
const istExe = (id: string): boolean => id.startsWith("exe:");
const da = (id: string): boolean => (istExe(id) ? !!prog[id]?.installiert : !!stand[id]?.installiert);
const hatUpdate = (id: string): boolean => (istExe(id) ? !!prog[id]?.installiert && !!prog[id].neu && prog[id].neu !== prog[id].installiert!.tag : !!stand[id]?.update);
const auftrag = (id: string): Auftrag | undefined => schlange.find(a => a.id === id);
const ladeGroesse = (id: string): number => (istExe(id) ? prog[id]?.groesse || 0 : stand[id]?.laden || 0);
const titelVon = (id: string): string => (id === BASIS ? "Glutwerk" : spiel(id)?.titel || id);
function sortiert(wie: Ordnung = "zuletzt"): Spiel[] {
  const z = konto.zuletztGespielt();
  return ordnen(spiele, wie, s => ({ titel: s.titel, dazu: s.dazu, da: da(s.id), zuletzt: z[s.id] || 0, sekunden: wie === "zeit" ? konto.spielzeit(s)?.sekunden || 0 : 0 }));
}
async function pruefen(sofort: boolean): Promise<void> {
  if (prueft) return; prueft = true; knopfZustand();
  try {
    const u = await ruf<Uebersicht>("stand", { ids: [BASIS, SELBST, ...liste.spiele.map(s => s.id)], sofort });
    online = u.online; netzfehler = u.fehler; if (online) geprueft = Date.now();
    stand = Object.fromEntries(u.spiele.map(s => [s.id, s])); prog = Object.fromEntries(u.programme.map(p => [p.id, p]));
  } catch (e) { netzfehler = String(e); } finally { prueft = false; }
}
/** Der Launcher selbst: neueste Version aus den Releases (Marke „launcher-v1.2.3“), sonst leer */
const SELBST = "exe:glutwerk", LADEN = "https://github.com/foxy0561/glutwerk/releases/latest/download/Glutwerk-Setup.exe";
function neuerLauncher(): string {
  const v = /^launcher-v(\d+)\.(\d+)\.(\d+)$/.exec(prog[SELBST]?.neu || "")?.slice(1).map(Number), h = info.version.split(".").map(Number);
  if (!v) return "";
  for (let i = 0; i < 3; i++) if (v[i] !== h[i]) return v[i] > h[i] ? v.join(".") : "";
  return "";
}
const launcherHinweis = (): string => { const v = neuerLauncher(); return v ? `<div class="lneu"><span>${L(`Launcher ${v} ist da`, `Launcher ${v} is out`)}</span><button type="button" class="knopf klein" data-tu="link" data-id="${LADEN}" data-fokus="lneu">${L("Herunterladen", "Download")}</button></div>` : ""; };
/** Updates von selbst laden, außer bei Spielen, die absichtlich auf einer alten Version stehen */
function autoUpdates(): void {
  if (stand[BASIS]?.update) einreihen(BASIS, "update");
  if (!info.einstellungen.auto_update) return;
  for (const s of Object.values(stand)) if (s.id !== BASIS && s.update && !s.angehalten && laeuft?.id !== s.id) einreihen(s.id, "update");
}

/* ---------- Downloads ---------- */
function einreihen(id: string, art: Auftrag["art"]): void {
  if (auftrag(id)) return;
  schlange.push({ id, art, fertig: 0, gesamt: ladeGroesse(id), phase: "wartet", tempo: 0, zeit: 0, mark: 0 });
  zeichne(); void abarbeiten();
}
async function abarbeiten(): Promise<void> {
  if (arbeitet) return; arbeitet = true; glutKraft(1);
  while (schlange.length) {
    const a = schlange[0]; a.phase = "laden"; a.zeit = performance.now(); let fehler = "";
    zeichne();
    try {
      if (a.art === "reparieren") { const n = await ruf<number>("reparieren", { id: a.id }); melde(n ? L(`${titelVon(a.id)}: ${n} kaputte Dateien ersetzt.`, `${titelVon(a.id)}: replaced ${n} broken files.`) : L(`${titelVon(a.id)}: Alles in Ordnung.`, `${titelVon(a.id)}: everything is fine.`)); }
      else await ruf("installieren", { id: a.id });
    } catch (e) { fehler = String(e); }
    schlange.shift();
    if (fehler !== "abgebrochen") { erledigt.unshift({ id: a.id, art: a.art, zeit: Date.now(), fehler: fehler || undefined }); erledigt.length = Math.min(erledigt.length, 20); }
    if (fehler && fehler !== "abgebrochen") melde(`${titelVon(a.id)}: ${fehler}`, true);
    else if (!fehler && a.art === "neu") melde(L(`${titelVon(a.id)} ist bereit.`, `${titelVon(a.id)} is ready.`));
    if (a.id === BASIS && !fehler) await neuLesen().catch(e => console.warn(e));
    await pruefen(false); zeichne();
  }
  arbeitet = false; glutKraft(0.25); zeichne();
}
function abbrechen(id: string): void {
  if (schlange[0]?.id === id && arbeitet) void ruf("abbrechen"); else { schlange = schlange.filter(a => a.id !== id); zeichne(); }
}
function fortschritt(f: Fortschritt): void {
  const a = schlange[0]; if (!a || a.id !== f.id) { if (f.id === BASIS) torFortschritt(f); return; }
  const t = performance.now(), dt = (t - a.zeit) / 1000;
  if (f.phase === "laden" && dt > 0.7) { const n = Math.max(0, f.fertig - a.mark) / dt; a.tempo = a.tempo ? a.tempo * 0.6 + n * 0.4 : n; a.mark = f.fertig; a.zeit = t; }
  a.phase = f.phase; a.fertig = f.fertig; a.gesamt = f.gesamt || a.gesamt;
  if (!malt) { malt = true; requestAnimationFrame(() => { malt = false; balken(); }); }
}
let malt = false;
const anteil = (a: Auftrag): number => (a.phase === "fertig" ? 1 : a.gesamt ? Math.min(1, a.fertig / a.gesamt) : 0);
/** Nur Zahlen und Balken anfassen, nicht die ganze Ansicht neu zeichnen */
function balken(): void {
  const a = schlange[0]; if (!a) return; const p = anteil(a), pz = Math.round(p * 100) + " %";
  document.querySelectorAll<HTMLElement>(`[data-lauf="${CSS.escape(a.id)}"]`).forEach(e => { e.style.setProperty("--p", String(p)); const z = e.querySelector(".pz"); if (z) z.textContent = pz; });
  const o = document.getElementById("ofen"); if (o) { o.style.setProperty("--p", String(p)); $("#ofenZahl").textContent = pz; $("#ofenText").textContent = phasenText(a); }
}
function phasenText(a: Auftrag): string {
  if (a.phase === "wartet") return L("Wartet", "Waiting");
  if (a.phase === "pruefen") return L("Dateien werden geprüft", "Checking files");
  if (!a.gesamt) return L("Wird vorbereitet", "Preparing");
  return `${bytes(a.fertig)} ${L("von", "of")} ${bytes(a.gesamt)}${a.tempo > 1000 ? ` · ${bytes(a.tempo)}/s` : ""}`;
}

/* ---------- Spielen ---------- */
async function starten(id: string, raum?: string): Promise<void> {
  const s = spiel(id); if (!s) return;
  if (laeuft) { melde(L(`${laeuft.titel} läuft noch.`, `${laeuft.titel} is still running.`), true); return; }
  if (auftrag(id) || startet) return;
  try {
    const r = liste.regeln;
    if (!istExe(id)) { startet = id; zeichne(); await Promise.all([konto.vorSpielstart(), neuesteFassung(id)]); }
    await ruf("spielen", { id, titel: s.titel, raum: raum || null, glut: { proMinute: s.art === "karten" ? 0 : r.perMinute, amTag: r.minuteCap } });
    if (istExe(id) && prog[id]?.installiert?.installer) { melde(L("Die Einrichtung wurde gestartet.", "Setup has been started.")); return; }
    laeuft = { id, titel: s.titel, seit: Date.now() / 1000 };
    konto.gestartet(s, spiele, r, (n, t) => meldeGlut(n, t));
  } catch (e) { melde(String(e), true); } finally { startet = ""; zeichne(); }
}
let startet = "";
/** Vor dem Start nachsehen, ob es eine neuere Version des Spiels gibt, und sie gleich holen: Webseite und Launcher sollen immer dieselbe haben.
    Ohne Internet, bei angehaltenem Update (alte Version behalten) oder abgeschalteten Updates startet, was da ist. */
async function neuesteFassung(id: string): Promise<void> {
  if (!info.einstellungen.auto_update || stand[id]?.angehalten) return;
  const kurz = <T,>(p: Promise<T>, ms: number): Promise<T | null> => Promise.race([p.catch(() => null), new Promise<null>(r => setTimeout(() => r(null), ms))]);
  const u = await kurz(ruf<Uebersicht>("stand", { ids: [BASIS, id], sofort: true }), 5000);
  if (!u || !u.online) return;
  for (const n of u.spiele) if (n.installiert) stand[n.id] = n;
  const neu = [BASIS, id].filter(i => stand[i]?.update && !stand[i]?.angehalten); if (!neu.length) return;
  neu.forEach(i => einreihen(i, "update"));
  const ende = Date.now() + 90000; while (neu.some(i => auftrag(i)) && Date.now() < ende) await new Promise(r => setTimeout(r, 150));
}
function haupt(id: string): void {
  if (auftrag(id)) { gehe("laden"); return; }
  if (laeuft?.id === id) { void ruf("spiel_beenden"); return; }
  if (!da(id)) { if (!online) { melde(L("Zum Installieren brauchst du Internet.", "You need internet to install."), true); return; } einreihen(id, "neu"); return; }
  void starten(id);
}

/* ---------- Meldungen ---------- */
function melde(text: string, schlimm = false): void { kasten(`<span>${esc(text)}</span>`, schlimm ? "schlimm" : "", schlimm ? 8000 : 4200); }
function meldeGlut(n: number, t: string): void { kasten(`<b>+${n}</b><span>${esc(t)}</span>`, "glut", 5000); }
function kasten(html: string, art: string, ms: number): void {
  const e = document.createElement("div"); e.className = "meldung " + art; e.innerHTML = html; $("#meldungen").appendChild(e);
  setTimeout(() => { e.classList.add("weg"); setTimeout(() => e.remove(), 350); }, ms);
}

/* ---------- Bausteine der Ansichten ---------- */
const flaeche = (s: Spiel): string => `background:linear-gradient(140deg,${s.farben[0]},${s.farben[1]})`;
const cover = (s: Spiel): string => (s.bilder[0] ? `<img src="${esc(s.bilder[0])}" alt="" draggable="false">` : s.art === "karten" ? `<svg class="motiv" viewBox="0 0 160 90" aria-hidden="true"><g stroke="#ffcf9c" stroke-width="1.500"><rect x="62" y="18" width="36" height="52" rx="4" transform="rotate(-16 80 70)" fill="#7a2f1a"/><rect x="62" y="16" width="36" height="52" rx="4" transform="rotate(14 80 70)" fill="#3b1d8f"/><rect x="62" y="14" width="36" height="52" rx="4" fill="#1f140e"/></g><path d="M81 26c1.500 6 8 8 8 16a8.500 8.500 0 0 1-17 0c0-3 1.500-5 3-7 0 3 1.500 4.500 3 4.500 0-4.500-1.500-9 3-13.500z" fill="#ff8a3c"/></svg>` : `<b class="motiv t">${esc(s.titel)}</b>`);

function marke(s: Spiel): string {
  const a = auftrag(s.id);
  if (a) return `<span class="marke-k lauf" data-lauf="${esc(s.id)}" style="--p:${anteil(a)}"><span class="pz">${a.phase === "wartet" ? L("Wartet", "Waiting") : Math.round(anteil(a) * 100) + " %"}</span></span>`;
  if (laeuft?.id === s.id) return `<span class="marke-k an">${L("Läuft", "Running")}</span>`;
  if (hatUpdate(s.id)) return `<span class="marke-k neu">Update</span>`;
  if (!da(s.id) && s.dazu && Date.now() - Date.parse(s.dazu) < 14 * 864e5) return `<span class="marke-k neu">${L("Neu", "New")}</span>`;
  return "";
}
function hauptknopf(s: Spiel, gross = true): string {
  const a = auftrag(s.id), kl = `class="knopf heiss${gross ? " gross" : ""}`, d = `type="button" data-tu="haupt" data-id="${esc(s.id)}" data-fokus="haupt" data-erst`;
  if (a) return `<button ${kl} lauf" ${d} data-lauf="${esc(s.id)}" style="--p:${anteil(a)}"><span>${a.art === "reparieren" ? L("Wird geprüft", "Checking") : a.art === "update" ? L("Update lädt", "Updating") : L("Lädt", "Downloading")} <span class="pz">${Math.round(anteil(a) * 100)} %</span></span></button>`;
  if (laeuft?.id === s.id) return `<button ${kl} aus" ${d}>${icon("x")}<span>${L("Beenden", "Close game")}</span></button>`;
  if (!da(s.id)) return `<button ${kl}" ${d}${!online ? " aria-disabled=true" : ""}>${icon("laden")}<span>${L("Installieren", "Install")}</span>${ladeGroesse(s.id) ? `<small>${bytes(ladeGroesse(s.id))}</small>` : ""}</button>`;
  if (startet === s.id) return `<button ${kl}" ${d} aria-disabled="true">${icon("neu")}<span>${L("Startet", "Starting")}</span></button>`;
  return `<button ${kl}" ${d}${laeuft ? " aria-disabled=true" : ""}>${icon("spiel")}<span>${prog[s.id]?.installiert?.installer ? L("Einrichtung starten", "Run setup") : L("Spielen", "Play")}</span></button>`;
}
const updateknopf = (s: Spiel): string => (hatUpdate(s.id) && !auftrag(s.id) ? `<button type="button" class="knopf" data-tu="update" data-id="${esc(s.id)}" data-fokus="update">${icon("neu")}<span>Update</span>${ladeGroesse(s.id) ? `<small>${bytes(ladeGroesse(s.id))}</small>` : ""}</button>` : "");
function fakten(s: Spiel): string {
  const n = spielen[zaehlId(s)] || 0;
  return `<ul class="fakten">${n ? `<li class="live">${n === 1 ? L("1 spielt gerade", "1 playing now") : L(`${n} spielen gerade`, `${n} playing now`)}</li>` : ""}${s.beta ? `<li>Beta</li>` : ""}${s.tags.slice(0, 3).map(t => `<li>${esc(t)}</li>`).join("")}${s.multi ? `<li>${icon("leute")}${esc(s.multi)}</li>` : ""}</ul>`;
}
const kachel = (s: Spiel, an: boolean, tu: string, erst = false): string => `<button type="button"${erst ? " data-erst" : ""} class="kachel${an ? " an" : ""}${da(s.id) ? "" : " fern"}" data-tu="${tu}" data-id="${esc(s.id)}" data-fokus="k-${esc(s.id)}" aria-label="${esc(s.titel)}"><span class="kb" style="${flaeche(s)}">${cover(s)}${marke(s)}</span><span class="kt">${esc(s.titel)}</span></button>`;

/* ---------- Ansicht: Start ---------- */
function start(): string {
  const l = sortiert(); if (!l.length) return leer(L("Noch keine Spiele", "No games yet"), L("Sobald du Internet hast, erscheinen sie hier.", "They will appear here once you're online."));
  const s = spiel(wahl) || l[0]; wahl = s.id; const n = s.neues[0];
  return `<section class="held">${launcherHinweis()}
      <h1${s.titel.length > 20 ? ' class="lang"' : ""}>${esc(s.titel)}</h1>${fakten(s)}
      <p>${esc(s.text)}</p>
      <div class="reihe">${hauptknopf(s)}${updateknopf(s)}<button type="button" class="knopf" data-tu="details" data-id="${esc(s.id)}" data-fokus="details">${icon("info")}<span>Details</span></button></div>
      ${n ? `<div class="neulich"><b>${tag(n.d)}</b><span>${esc(n.t)}</span></div>` : ""}
    </section>
    <div class="band" id="band">${l.map(x => kachel(x, x.id === s.id, "waehlen")).join("")}</div>`;
}
/* ---------- Ansicht: Bibliothek ---------- */
function gefiltert(): Spiel[] {
  const q = suche.trim().toLowerCase();
  return sortiert(ordnung).filter(s => (!q || (s.titel + " " + s.tags.join(" ")).toLowerCase().includes(q)) && (nur === "alle" || (nur === "da" ? da(s.id) : s.online)));
}
const raster = (): string => { const l = gefiltert(); return l.length ? `<div class="raster">${l.map((s, i) => kachel(s, false, "details", !i)).join("")}</div>` : leer(L("Nichts gefunden", "Nothing found"), L("Probier einen anderen Namen oder Filter.", "Try another name or filter.")); };
function bib(): string {
  const f = (k: typeof nur, t: string) => `<button type="button" class="wahl${nur === k ? " an" : ""}" data-tu="filter" data-id="${k}" data-fokus="f-${k}" aria-pressed="${nur === k}">${t}</button>`;
  const o: [Ordnung, string][] = [["zuletzt", L("Zuletzt gespielt", "Last played")], ["zeit", L("Meiste Spielzeit", "Most played")], ["name", L("Name (A bis Z)", "Name (A to Z)")], ["neu", L("Neueste Spiele", "Newest games")]];
  return `<div class="kopf"><h1>${L("Bibliothek", "Library")}</h1><label class="suche">${icon("suche")}<input id="suche" type="search" placeholder="${L("Spiel suchen", "Search games")}" value="${esc(suche)}" data-fokus="suche" autocomplete="off" spellcheck="false"></label></div>
    <div class="reihe eng">${f("alle", L("Alle", "All"))}${f("da", L("Installiert", "Installed"))}${f("online", L("Online spielbar", "Online play"))}<label class="ordnung"><span>${L("Sortieren", "Sort by")}</span><select id="ordnung" data-fokus="ordnung">${o.map(([k, t]) => `<option value="${k}"${k === ordnung ? " selected" : ""}>${t}</option>`).join("")}</select></label></div><div id="raster">${raster()}</div>`;
}
/* ---------- Ansicht: Downloads ---------- */
function ofen(): string {
  const a = schlange[0], p = a ? anteil(a) : 0;
  return `<div class="ofenreihe"><div id="ofen" class="${a ? "an" : ""}" style="--p:${p}" aria-hidden="true"><div class="feuer"><i></i><i></i><i></i></div><svg viewBox="0 0 220 200"><path class="stein" fill-rule="evenodd" d="M10 200V92C10 38 52 6 110 6s100 32 100 86v108zM40 178V98c0-40 30-62 70-62s70 22 70 62v80z"/><path class="fuge" d="M10 128h30m140 0h30M14 78l30 8m132 0 30-8M46 32l20 24m88 0 20-24M110 6v30M10 178h200"/><path class="rost" d="M64 178v-26m23 26v-32m23 32v-34m23 34v-32m23 32v-26"/></svg></div>
    <div class="ofentext">${a ? `<h2>${esc(titelVon(a.id))}</h2><div id="ofenZahl" class="riesig">${Math.round(p * 100)} %</div><p id="ofenText">${phasenText(a)}</p><button type="button" class="knopf" data-tu="abbrechen" data-id="${esc(a.id)}" data-fokus="abbr">${icon("x")}<span>${L("Abbrechen", "Cancel")}</span></button>` : `<h2>${L("Der Ofen ist aus", "The furnace is cold")}</h2><p>${online ? L("Gerade lädt nichts.", "Nothing is downloading.") : L("Keine Verbindung. Installierte Spiele laufen trotzdem.", "No connection. Installed games still work.")}</p>`}</div></div>`;
}
function downloads(): string {
  const offen = spiele.filter(s => hatUpdate(s.id) && !auftrag(s.id));
  const zeile = (id: string, rechts: string, unten: string) => { const s = spiel(id); return `<li><span class="mini" style="${s ? flaeche(s) : "background:linear-gradient(140deg,#ff6a2b,#ffb347)"}">${s?.bilder[0] ? `<img src="${esc(s.bilder[0])}" alt="">` : ""}</span><div><b>${esc(titelVon(id))}</b><small>${unten}</small></div>${rechts}</li>`; };
  return `<div class="kopf"><h1>Downloads</h1><button type="button" class="knopf" data-tu="suchen" data-fokus="suchen" id="suchen">${icon("neu")}<span>${L("Nach Updates suchen", "Check for updates")}</span></button></div>${launcherHinweis()}${ofen()}
    ${schlange.length > 1 ? `<h3>${L("Warteschlange", "Queue")}</h3><ul class="zeilen">${schlange.slice(1).map(a => zeile(a.id, `<button type="button" class="knopf klein" data-tu="abbrechen" data-id="${esc(a.id)}" aria-label="${L("Entfernen", "Remove")}">${icon("x")}</button>`, a.gesamt ? bytes(a.gesamt) : L("Wartet", "Waiting"))).join("")}</ul>` : ""}
    ${offen.length ? `<div class="kopf zwei"><h3>${L("Updates verfügbar", "Updates available")}</h3>${offen.length > 1 ? `<button type="button" class="knopf klein" data-tu="alle" data-fokus="alle">${L("Alle aktualisieren", "Update all")}</button>` : ""}</div><ul class="zeilen">${offen.map(s => zeile(s.id, `<button type="button" class="knopf klein heiss" data-tu="update" data-id="${esc(s.id)}">Update</button>`, `${ladeGroesse(s.id) ? bytes(ladeGroesse(s.id)) : ""}${stand[s.id]?.angehalten ? ` · ${L("angehalten, weil du die alte Version nutzt", "paused because you're using the old version")}` : ""}`)).join("")}</ul>` : ""}
    ${erledigt.length ? `<h3>${L("Zuletzt", "Recent")}</h3><ul class="zeilen">${erledigt.map(e => zeile(e.id, `<span class="${e.fehler ? "rot" : "gruen"}">${e.fehler ? icon("x") : icon("haken")}</span>`, e.fehler ? esc(e.fehler) : e.art === "neu" ? L("Installiert", "Installed") : e.art === "update" ? L("Aktualisiert", "Updated") : L("Geprüft", "Checked"))).join("")}</ul>` : ""}
    <p class="leise">${geprueft ? L(`Zuletzt nach Updates gesucht: ${new Date(geprueft).toLocaleTimeString("de-DE", { timeStyle: "short" })} Uhr`, `Last checked for updates: ${new Date(geprueft).toLocaleTimeString("en-US", { timeStyle: "short" })}`) : esc(netzfehler)}</p>`;
}
/* ---------- Ansicht: Optionen ---------- */
function optionen(): string {
  const e = info.einstellungen;
  const schalter = (k: string, an: boolean, t: string, u: string) => `<label class="opt"><span><b>${t}</b><small>${u}</small></span><input type="checkbox" class="schalter" data-opt="${k}" data-fokus="o-${k}"${an ? " checked" : ""}></label>`;
  const auswahl = (k: string, wert: string, l: [string, string][], t: string, u: string) => `<label class="opt"><span><b>${t}</b><small>${u}</small></span><select data-opt="${k}" data-fokus="o-${k}">${l.map(([v, n]) => `<option value="${v}"${v === wert ? " selected" : ""}>${n}</option>`).join("")}</select></label>`;
  return `<div class="kopf"><h1>${L("Optionen", "Options")}</h1></div><div class="optionen">
    <h3>${L("Spielen", "Playing")}</h3>
    ${auswahl("beim_spielen", e.beim_spielen, [["minimieren", L("Minimieren", "Minimise")], ["offen", L("Offen lassen", "Keep open")]], L("Launcher beim Spielen", "Launcher while playing"), L("Minimiert braucht er am wenigsten Leistung.", "Minimised, it uses the least power."))}
    ${schalter("spiel_vollbild", e.spiel_vollbild, L("Spiele im Vollbild starten", "Start games in full screen"), L("Umschalten geht im Spiel jederzeit mit F11.", "Press F11 in a game to switch at any time."))}
    <h3>Downloads</h3>
    ${schalter("auto_update", e.auto_update, L("Updates automatisch laden", "Download updates automatically"), L("Spiele sind dann beim Öffnen schon aktuell.", "Games are already up to date when you open them."))}
    ${auswahl("tempo_mb", String(e.tempo_mb), [["0", L("Volles Tempo", "Full speed")], ["1", "1 MB/s"], ["2", "2 MB/s"], ["5", "5 MB/s"], ["10", "10 MB/s"], ["25", "25 MB/s"]], L("Download-Bremse", "Download limit"), L("Damit nichts ruckelt, wenn jemand nebenbei online spielt.", "So nothing lags when someone plays online at the same time."))}
    <h3>${L("Anzeige", "Display")}</h3>
    ${auswahl("sprache", EN ? "en" : "de", [["de", "Deutsch"], ["en", "English"]], L("Sprache", "Language"), L("Gilt auch in den Spielen.", "Also used in the games."))}
    ${schalter("ruhe", lies("glutwerk-calm") === "1", L("Weniger Animationen", "Fewer animations"), L("Keine Funken, ruhigere Übergänge.", "No sparks, calmer transitions."))}
    <h3>${L("Speicher", "Storage")}</h3>
    <div class="opt"><span><b>${L("Belegt", "Used")}: ${bytes(info.belegt)}</b><small class="pfad">${esc(info.ordner)}</small></span><button type="button" class="knopf klein" data-tu="ordner">${L("Ordner öffnen", "Open folder")}</button></div>
    <div class="opt"><span><b>${L("Alle Spiele reparieren", "Repair all games")}</b><small>${L("Prüft jede Datei und lädt kaputte neu.", "Checks every file and downloads broken ones again.")}</small></span><button type="button" class="knopf klein" data-tu="allesrep">${L("Prüfen", "Check")}</button></div>
    <h3>${L("Konto", "Account")}</h3>
    <div class="opt"><span><b>${esc(konto.name())}</b><small>${L("Name, Bild, Passwort, Geräte und Sicherung.", "Name, picture, password, devices and backup.")}</small></span><button type="button" class="knopf klein" data-tu="konto">${L("Konto öffnen", "Open account")}</button></div>
    <p class="leise">Glutwerk Launcher ${esc(info.version)} · <button type="button" class="link" data-tu="link" data-id="https://foxy0561.github.io/glutwerk/">${L("Webseite", "Website")}</button> · <button type="button" class="link" data-tu="link" data-id="https://foxy0561.github.io/glutwerk/datenschutz/">${L("Datenschutz", "Privacy")}</button></p></div>`;
}
/* ---------- Ansicht: Spiel-Details ---------- */
function deineZeit(s: Spiel): string {
  const z = konto.spielzeit(s), t = konto.zuletztGespielt()[s.id], w: [string, string][] = [];
  if (z?.sekunden) w.push([L("Gespielt", "Played"), dauer(z.sekunden)]);
  if (z?.starts) w.push([L("Gestartet", "Started"), z.starts === 1 ? L("1-mal", "once") : L(`${zahl(z.starts)}-mal`, `${zahl(z.starts)} times`)]);
  if (t) { const d = new Date(t); w.push([L("Zuletzt auf diesem PC", "Last on this PC"), tag(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`)]); }
  return w.length ? `<h3>${L("Deine Spielzeit", "Your playtime")}</h3><dl class="werte">${w.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>` : "";
}
function details(): string {
  const s = spiel(wahl); if (!s) return start();
  const x = stand[s.id], p = prog[s.id], e = konto.erfolge(s), hat = e.filter(i => i.da).length;
  const groesse = istExe(s.id) ? p?.installiert?.groesse || p?.groesse || 0 : x?.groesse || 0;
  const verw = da(s.id) && !auftrag(s.id) ? `<h3>${L("Verwalten", "Manage")}</h3><div class="reihe eng">
      ${istExe(s.id) ? "" : `<button type="button" class="knopf klein" data-tu="rep" data-id="${esc(s.id)}" data-fokus="rep">${icon("werkzeug")}<span>${L("Reparieren", "Repair")}</span></button>`}
      ${x?.zurueck ? `<button type="button" class="knopf klein" data-tu="zurueckv" data-id="${esc(s.id)}" data-fokus="zurueckv">${icon("zurueck")}<span>${L("Alte Version", "Previous version")}</span></button>` : ""}
      <button type="button" class="knopf klein${sicher === s.id ? " rot" : ""}" data-tu="weg" data-id="${esc(s.id)}" data-fokus="weg">${icon("weg")}<span>${sicher === s.id ? L("Wirklich entfernen?", "Really remove?") : L("Deinstallieren", "Uninstall")}</span></button></div>
      <p class="leise">${groesse ? bytes(groesse) + " · " : ""}${L("Spielstände bleiben beim Deinstallieren erhalten.", "Your saves are kept when you uninstall.")}</p>` : p?.fehler ? `<p class="leise">${esc(p.fehler)}</p>` : "";
  return `<button type="button" class="zurueck" data-tu="zurueck" data-fokus="zurueck">${icon("links")}<span>${L("Zurück", "Back")}</span></button>
    <section class="held flach"><h1${s.titel.length > 20 ? ' class="lang"' : ""}>${esc(s.titel)}</h1>${fakten(s)}<p>${esc(s.text)}</p>
      <div class="reihe">${hauptknopf(s)}${updateknopf(s)}</div>
      ${s.online && da(s.id) && !istExe(s.id) ? `<form class="raum" id="raum"><label for="code">${L("Raumcode von Freunden", "Room code from friends")}</label><input id="code" maxlength="40" autocomplete="off" spellcheck="false" data-fokus="code"><button class="knopf klein">${L("Beitreten", "Join")}</button></form>` : ""}</section>
    <div class="spalten"><div>
      ${s.bilder.length ? `<div class="galerie">${s.bilder.map((b, i) => `<button type="button" data-tu="bild" data-id="${i}" data-fokus="b-${i}" aria-label="${L(`Bild ${i + 1} groß ansehen`, `View picture ${i + 1} in large`)}"><img src="${esc(b)}" alt=""></button>`).join("")}</div>` : ""}
      ${s.neues.length ? `<h3>${L("Neuigkeiten", "News")}</h3><ul class="news">${s.neues.slice(0, 8).map(n => `<li><b>${tag(n.d)}</b>${esc(n.t)}</li>`).join("")}</ul>` : ""}</div>
      <div>${deineZeit(s)}${e.length ? `<h3>${L("Erfolge", "Achievements")} <span>${hat}/${e.length}</span></h3><div class="fort" style="--p:${hat / e.length}"></div><ul class="erfolge" tabindex="0" data-fokus="erfolge" aria-label="${L("Erfolge", "Achievements")}">${[...e].sort((a, b) => Number(b.da) - Number(a.da)).map(i => `<li class="${i.da ? "da " : ""}${esc(i.stufe)}">${icon("pokal")}<div><b>${esc(i.name)}</b><small>${esc(i.text)}</small></div></li>`).join("")}</ul>` : ""}${verw}</div></div>`;
}
const leer = (t: string, u: string): string => `<div class="leer">${FLAMME}<h2>${t}</h2><p>${u}</p></div>`;

/* ---------- Zeichnen ---------- */
const NAV: [Ansicht, string, string][] = [["start", "start", L("Start", "Home")], ["bib", "bib", L("Bibliothek", "Library")], ["laden", "laden", "Downloads"], ["opt", "opt", L("Optionen", "Options")]];
function navi(): void {
  const n = schlange.length || spiele.filter(s => hatUpdate(s.id)).length;
  $("#nav").innerHTML = NAV.map(([a, i, t]) => `<button type="button" data-tu="gehe" data-id="${a}" data-fokus="n-${a}" class="${ansicht === a || (ansicht === "spiel" && davor === a) ? "an" : ""}"${ansicht === a ? ' aria-current="page"' : ""}>${icon(i)}<span>${t}</span>${a === "laden" && n ? `<em>${n}</em>` : ""}</button>`).join("") + `<button type="button" data-tu="melden" data-fokus="n-melden" title="${L("Fehler oder Idee melden", "Report a bug or idea")}">${icon("melden")}<span>${L("Melden", "Report")}</span></button>`;
}
let gezeichnet = "";                                         // zuletzt gezeichnete Ansicht und Spiel
function zeichne(): void {
  if (!info || document.body.classList.contains("laden")) return;
  const vorher = document.activeElement as HTMLElement | null, schreibt = vorher?.id === "suche" || vorher?.id === "code" ? [(vorher as HTMLInputElement).selectionStart, (vorher as HTMLInputElement).selectionEnd] : null;
  const m = $("#inhalt"), alt = vorher?.dataset?.fokus, oben = m.scrollTop, band = document.getElementById("band")?.scrollLeft || 0, code = (document.getElementById("code") as HTMLInputElement | null)?.value;
  const hier = ansicht + "/" + wahl, liste = hier === gezeichnet ? $(".erfolge", m)?.scrollTop || 0 : 0; gezeichnet = hier;
  navi();
  m.className = "v-" + ansicht;
  m.innerHTML = { start, bib, laden: downloads, opt: optionen, spiel: details }[ansicht]();
  m.scrollTop = oben; if (liste) { const e = $(".erfolge", m); if (e) e.scrollTop = liste; }
  const b = document.getElementById("band"); if (b) { b.scrollLeft = band; $(".kachel.an", b)?.scrollIntoView({ inline: "nearest", block: "nearest" }); }
  if (code) { const c = document.getElementById("code") as HTMLInputElement | null; if (c) c.value = code; }
  if (alt) document.querySelector<HTMLElement>(`[data-fokus="${CSS.escape(alt)}"]`)?.focus({ preventScroll: true });
  if (schreibt && /^(suche|code)$/.test(document.activeElement?.id || "")) (document.activeElement as HTMLInputElement).setSelectionRange(schreibt[0], schreibt[1]);   // Schreibmarke bleibt, wo sie war
  hintergrund(); ich(); knopfZustand();
}
function knopfZustand(): void { const b = document.getElementById("suchen") as HTMLButtonElement | null; if (b) { b.disabled = prueft; $("span", b).textContent = prueft ? L("Suche läuft", "Checking") : L("Nach Updates suchen", "Check for updates"); } }
let hg = "";
function hintergrund(): void {                              // Bild 2 zeigt meist das Spiel selbst, Bild 1 oft nur den Titel
  const s = spiel(wahl), b = s?.bilder[1] || s?.bilder[0] || "", key = s ? b || s.id : "";
  document.body.dataset.ansicht = ansicht;
  if (key === hg) return; hg = key;
  const [weg, neu] = document.querySelectorAll<HTMLElement>("#bild .b.a").length ? [$("#bild .b.a"), $("#bild .b:not(.a)")] : [$("#bild .b"), $("#bild .b")];
  neu.style.background = s ? (b ? `url("${b}") center/cover` : `linear-gradient(140deg,${s.farben[0]},${s.farben[1]})`) : "";
  neu.classList.add("a"); if (weg !== neu) weg.classList.remove("a");
  if (s) document.documentElement.style.setProperty("--spiel", s.farben[1]);
}
function ich(): void {
  const b = $("#ich"); b.hidden = !konto.angemeldet(); b.innerHTML = `${konto.bild(26)}<span>${esc(konto.name())}</span>`; b.title = L("Konto", "Account");
  const g = $("#glut"); g.hidden = b.hidden; if (!g.firstChild) g.innerHTML = `${FLAMME}<b></b>`; g.title = L("Deine Glut", "Your Glut"); konto.zeigGlut();
}
let bibOben = 0;                                            // so weit war die Bibliothek gescrollt
function gehe(a: Ansicht): void {
  const heim = a === "bib" && ansicht === "spiel"; if (a === "spiel" && ansicht === "bib") bibOben = $("#inhalt").scrollTop;
  if (a === "spiel" && ansicht !== "spiel") davor = ansicht;
  ansicht = a; sicher = ""; $("#inhalt").scrollTop = 0; zeichne();
  const kachelVon = heim ? document.querySelector<HTMLElement>(`#raster [data-fokus="${CSS.escape("k-" + wahl)}"]`) : null;
  if (heim) $("#inhalt").scrollTop = bibOben;                 // zurück an die alte Stelle
  if (document.body.classList.contains("tasten")) (kachelVon || $("#inhalt [data-erst]") || $("#inhalt button"))?.focus();
  if (a === "opt") void ruf<StartInfo>("start").then(i => { info.belegt = i.belegt; if (ansicht === "opt") zeichne(); });
}
const zurueck = (): void => { if ([...document.querySelectorAll(".ge-cw,.ge-wrap,.kp-wrap,.dl-wrap,[aria-modal=true]")].some(e => e.getClientRects().length)) return; if (ansicht === "spiel") gehe(davor); else if (ansicht !== "start") gehe("start"); };

/* ---------- Klicks ---------- */
let sicher = "";
document.addEventListener("click", e => {
  const f = (e.target as Element).closest<HTMLElement>("[data-fenster]"); if (f) { void ruf("fenster", { aktion: f.dataset.fenster }); return; }
  if ((e.target as Element).closest("#ich")) { konto.kontoFenster(); return; }
  const l = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
  if (l) {                                                   // Links aus den Bausteinen der Webseite (z. B. „Gratis-Pack abholen“)
    e.preventDefault(); const u = new URL(l.href);
    if (/\/karten\//.test(u.pathname)) { document.querySelectorAll(".dl-wrap").forEach(x => x.remove()); wahl = "karten"; if (da("karten")) haupt("karten"); else gehe("spiel"); }
    else if (u.protocol === "https:") void ruf("link_oeffnen", { url: u.href }).catch(() => {});
    else void ruf("link_oeffnen", { url: "https://foxy0561.github.io" + u.pathname }).catch(() => {});
    return;
  }
  const b = (e.target as Element).closest<HTMLElement>("[data-tu]"); if (!b) return;
  const id = b.dataset.id || "", tu = b.dataset.tu;
  if (tu !== "weg") sicher = "";
  switch (tu) {
    case "gehe": gehe(id as Ansicht); break;
    case "waehlen": if (wahl === id) { if (e.detail === 0) haupt(id); else gehe("spiel"); } else { wahl = id; zeichne(); } break;
    case "details": wahl = id; gehe("spiel"); break;
    case "haupt": wahl = id; haupt(id); break;
    case "update": einreihen(id, "update"); break;
    case "alle": spiele.filter(s => hatUpdate(s.id)).forEach(s => einreihen(s.id, "update")); break;
    case "abbrechen": abbrechen(id); break;
    case "suchen": void pruefen(true).then(() => { if (!online) melde(netzfehler, true); else if (!spiele.some(s => hatUpdate(s.id)) && !stand[BASIS]?.update) melde(L("Alles ist aktuell.", "Everything is up to date.")); autoUpdates(); zeichne(); }); break;
    case "filter": nur = id as typeof nur; zeichne(); break;
    case "zurueck": zurueck(); break;
    case "bild": { const s = spiel(wahl); if (s) schau(s.bilder, s.titel, Number(id), n => document.querySelector<HTMLElement>(`[data-fokus="b-${n}"]`)?.focus()); break; }
    case "rep": einreihen(id, "reparieren"); break;
    case "allesrep": Object.values(stand).filter(s => s.installiert).forEach(s => einreihen(s.id, "reparieren")); gehe("laden"); break;
    case "zurueckv": void ruf("zurueck", { id }).then(() => { melde(L("Die alte Version ist aktiv. Updates sind für dieses Spiel angehalten.", "The previous version is active. Updates are paused for this game.")); return pruefen(false); }).catch(x => melde(String(x), true)).then(zeichne); break;
    case "weg":
      if (sicher !== id) { sicher = id; zeichne(); break; }
      sicher = ""; void ruf("entfernen", { id }).then(() => pruefen(false)).catch(x => melde(String(x), true)).then(zeichne); break;
    case "ordner": void ruf("ordner_oeffnen"); break;
    case "konto": konto.kontoFenster(); break;
    case "melden": konto.meldeFenster(ansicht === "spiel" ? titelVon(wahl) : `Launcher ${info.version}`); break;
    case "link": void ruf("link_oeffnen", { url: id }); break;
    case "anmelden": konto.anmelden(); break;
    case "nochmal": location.reload(); break;
  }
});
document.addEventListener("focusin", e => {                  // mit Tasten durchs Band blättern wählt gleich aus
  const k = (e.target as HTMLElement).closest<HTMLElement>("#band .kachel"); if (k && document.body.classList.contains("tasten") && wahl !== k.dataset.id) { wahl = k.dataset.id!; zeichne(); }
});
document.addEventListener("input", e => { const t = e.target as HTMLInputElement; if (t.id === "suche") { suche = t.value; $("#raster").innerHTML = raster(); } });
document.addEventListener("submit", e => { const f = e.target as HTMLElement; if (f.id !== "raum") return; e.preventDefault(); const c = $<HTMLInputElement>("#code").value.trim(); if (c) void starten(wahl, c); });
document.addEventListener("change", e => {
  const t = e.target as HTMLInputElement, k = t.dataset.opt;
  if (t.id === "ordnung") { ordnung = ordnungAus(t.value); schreib(ORDNUNG, ordnung); $("#raster").innerHTML = raster(); return; }
  if (!k) return;
  if (k === "sprache") { schreib("glutwerk-lang", t.value); schreib("thyrv-lang", t.value); location.reload(); return; }
  if (k === "ruhe") { schreib("glutwerk-calm", t.checked ? "1" : "0"); document.documentElement.classList.toggle("gw-calm", t.checked); return; }
  const n: any = { ...info.einstellungen, [k]: t.type === "checkbox" ? t.checked : k === "tempo_mb" ? Number(t.value) : t.value };
  void ruf<Einstellungen>("einstellungen_setzen", { neu: n }).then(r => { info.einstellungen = r; autoUpdates(); }).catch(x => melde(String(x), true));
});
document.addEventListener("contextmenu", e => { if (!(e.target as Element).closest("input")) e.preventDefault(); });
document.addEventListener("wheel", e => { const b = (e.target as Element).closest<HTMLElement>("#band"); if (b && !e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) b.scrollLeft += e.deltaY; }, { passive: true });

/* ---------- Tor: erster Start und Anmeldung ---------- */
const tor = (html: string): void => { $("#tor").innerHTML = html ? `<div class="torbox">${html}</div>` : ""; document.body.classList.toggle("tor", !!html); };
function torFortschritt(f: Fortschritt): void { const o = document.getElementById("torp"); if (o && f.gesamt) o.style.setProperty("--p", String(f.fertig / f.gesamt)); }
const kopfTor = `<div class="torflamme">${FLAMME}</div>`;
function torAnmelden(): void {
  const n = konto.name();
  tor(`${kopfTor}<h1>${n ? L(`Willkommen zurück, ${esc(n)}`, `Welcome back, ${esc(n)}`) : L("Willkommen bei Glutwerk", "Welcome to Glutwerk")}</h1>
    <p>${n ? L("Dieser PC wurde abgemeldet. Melde dich wieder an, dein Fortschritt ist noch da.", "This PC was signed out. Sign in again, your progress is still here.") : L("Melde dich mit deinem Glutwerk-Namen und Passwort an. Dein Fortschritt kommt von selbst mit.", "Sign in with your Glutwerk name and password. Your progress comes along by itself.")}</p>
    <button type="button" class="knopf heiss gross" data-tu="anmelden" data-erst>${L("Anmelden", "Sign in")}</button>
    <p class="leise">${L("Noch kein Passwort? Öffne Glutwerk im Browser, dann Zahnrad und „Dieses Konto einrichten“.", "No password yet? Open Glutwerk in your browser, then the gear and “Set up this account”.")}<br><button type="button" class="link" data-tu="link" data-id="https://foxy0561.github.io/glutwerk/">${L("Glutwerk im Browser öffnen", "Open Glutwerk in browser")}</button></p>`);
  $("#tor [data-erst]").focus();
}
async function neuLesen(): Promise<void> { liste = await listeLaden(); spiele = sichtbar(liste.spiele); }

async function los(): Promise<void> {
  funkenAn($<HTMLCanvasElement>("#funken"));
  document.documentElement.classList.toggle("gw-calm", lies("glutwerk-calm") === "1");
  document.querySelectorAll<HTMLElement>("[data-fenster]").forEach(b => b.setAttribute("aria-label", { klein: L("Minimieren", "Minimise"), gross: L("Maximieren", "Maximise"), zu: L("Schließen", "Close") }[b.dataset.fenster!]!));
  hoer<Fortschritt>("fortschritt", fortschritt);
  hoer<Lauf>("spiel-ende", () => { laeuft = null; konto.beendet(); autoUpdates(); zeichne(); });
  steuerungAn({ zurueck, details: () => { if (ansicht === "start") gehe("spiel"); }, blaettern: n => { const i = NAV.findIndex(x => x[0] === (ansicht === "spiel" ? davor : ansicht)); gehe(NAV[(i + n + NAV.length) % NAV.length][0]); } });
  info = await ruf<StartInfo>("start"); laeuft = info.laeuft;
  if (!info.basis) {
    tor(`${kopfTor}<h1>${L("Glutwerk wird angefeuert", "Firing up Glutwerk")}</h1><p>${L("Beim ersten Start holt sich der Launcher Bilder und Spiele-Liste.", "On first start the launcher fetches pictures and the game list.")}</p><div class="fort gross" id="torp" style="--p:0"></div>`);
    try { await ruf("installieren", { id: BASIS }); }
    catch (e) { tor(`${kopfTor}<h1>${L("Das hat nicht geklappt", "That didn't work")}</h1><p>${esc(e)}</p><button type="button" class="knopf heiss gross" data-tu="nochmal" data-erst>${L("Nochmal versuchen", "Try again")}</button>`); return; }
  }
  await konto.bausteine();
  if (!konto.angemeldet()) { torAnmelden(); window.addEventListener("glutwerk-login", () => { if (konto.angemeldet()) location.reload(); }); return; }
  await neuLesen();
  tor(""); document.body.classList.remove("laden");
  await pruefen(false); wahl = sortiert()[0]?.id || ""; zeichne();
  void konto.extras().then(() => zeichne());
  autoUpdates();
  const zahlen = () => { if (!document.hidden) void konto.onlineZahlen().then(z => { if (JSON.stringify(z) !== JSON.stringify(spielen)) { spielen = z; if (ansicht === "start" || ansicht === "spiel") zeichne(); } }); };
  zahlen(); setInterval(zahlen, 60000);
  setInterval(() => { if (!laeuft) void pruefen(false).then(() => { autoUpdates(); if (!document.activeElement?.matches("input,select")) zeichne(); }); }, 30 * 60000);
  /* Zurück im Launcher (z. B. vom Browser): gleich nachsehen, ob es woanders weiterging */
  let geholt = Date.now();
  addEventListener("focus", () => { if (!laeuft && !startet && Date.now() - geholt > 10000) { geholt = Date.now(); void konto.abgleich().catch(() => {}); } });
  addEventListener("storage", e => { if (e.key === "glutwerk-glut") konto.zeigGlut(); });
  sessionStorage.removeItem("gw-repariert");
  addEventListener("glutwerk-tags", () => { spiele = sichtbar(liste.spiele); zeichne(); });
  addEventListener("glutwerk-profil", ich); addEventListener("glutwerk-abgeglichen", () => zeichne()); addEventListener("glutwerk-login", () => { if (!konto.angemeldet()) location.reload(); });
}
void los().catch(async e => {
  console.error(e);
  /* Eigene Dateien kaputt (z. B. nach einem Absturz)? Einmal selbst reparieren und neu starten */
  if (info?.basis && !sessionStorage.getItem("gw-repariert")) {
    sessionStorage.setItem("gw-repariert", "1");
    tor(`${kopfTor}<h1>${L("Einen Moment", "One moment")}</h1><p>${L("Der Launcher repariert sich gerade selbst.", "The launcher is repairing itself.")}</p>`);
    try { if (await ruf<number>("reparieren", { id: BASIS })) { location.reload(); return; } } catch { /* offline */ }
  }
  tor(`${kopfTor}<h1>${L("Der Launcher konnte nicht starten", "The launcher couldn't start")}</h1><p>${esc(e?.message || e)}</p><button type="button" class="knopf heiss gross" data-tu="nochmal" data-erst>${L("Nochmal versuchen", "Try again")}</button>`);
  sessionStorage.removeItem("gw-repariert");
});
