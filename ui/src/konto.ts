/* Konto, Glut und Zählung: benutzt dieselben Bausteine wie die Webseite (profil.js, konto.js, anmelden.js …) */
import { lies, schreib, json, L, $ } from "./kern";
import { Spiel, Regeln, zaehlId } from "./spiele";
import { zeiten, Zeiten } from "./zeiten";

const W = window as any;
const DB = "https://fqidanxjcwdpjdtngimu.supabase.co/rest/v1/rpc/", KEY = "sb_publishable_BSiWVUEtRP2hE6RL77pI8Q_J57eHlaj";
const rpc = (fn: string, daten: unknown): Promise<Response> => fetch(DB + fn, { method: "POST", headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + KEY }, body: JSON.stringify(daten) });

function skript(n: string): Promise<void> {
  return new Promise((ok, nein) => { const s = document.createElement("script"); s.src = "/glutwerk/" + n; s.async = false; s.onload = () => ok(); s.onerror = () => nein(new Error(n)); document.body.appendChild(s); });
}
export const angemeldet = (): boolean => !!W.GlutwerkLogin?.aktiv();
export const name = (): string => W.GlutwerkProfil?.getName() || "";
export const bild = (g: number): string => W.GlutwerkProfil?.avatarHTML(null, g) || "";

/** Lädt die Bausteine der Webseite. Reihenfolge wie dort. */
export async function bausteine(): Promise<void> {
  for (const n of ["lang.js", "laden.js", "profil.js", "konto.js", "einstellungen.js", "anmelden.js", "melden.js"]) await skript(n);
  W.GlutwerkProfil?.addCss(); W.GlutwerkEinst?.konten?.addCss();
  /* Das Willkommens-Fenster der Webseite („Such dir einen Namen aus“) braucht es hier nicht: der Launcher hat eine eigene Anmeldung */
  document.querySelectorAll(".gw-wrap").forEach(e => e.remove());
}
/** Nach der Anmeldung: Tagesbonus, Freunde, Level, Shop, Erfolge */
export async function extras(): Promise<void> {
  W.renderGlut = zeigGlut;
  for (const n of ["daily.js", "freunde.js", "erfolge.js", "level.js", "shop.js"]) await skript(n).catch(e => console.warn("Baustein fehlt:", e));
}
export const anmelden = (): void => W.GlutwerkLogin?.anmelden();
/** Fehler, Idee oder Lob schicken: gleiches Fenster und gleicher Eingang (Admin-Menü) wie auf der Webseite */
export const meldeFenster = (ort: string): void => W.GlutwerkMelden?.open(ort);
export const kontoFenster = (): void => W.GlutwerkEinst?.open();

/* ---------- Glut ---------- */
export const glut = (): number => Math.max(0, parseInt(lies("glutwerk-glut") || "0", 10) || 0);
let zuletzt = -1;
export function zeigGlut(): void {
  const g = glut(), e = $("#glut"); if (g === zuletzt) return;
  const mehr = zuletzt >= 0 && g > zuletzt; zuletzt = g;
  $("b", e).textContent = g.toLocaleString();
  if (mehr) { e.classList.remove("huepf"); void e.offsetWidth; e.classList.add("huepf"); }
}
const heute = (): string => new Date().toISOString().slice(0, 10);

/** Glut fürs Starten (gleiche Regeln wie auf der Webseite), dazu „Beliebt“ und „Gerade online“ */
export function gestartet(s: Spiel, alle: Spiel[], r: Regeln, melde: (n: number, t: string) => void): void {
  const id = zaehlId(s), st = json<any>("glutwerk-glut-state", {});
  const gibt = (n: number, t: string) => { schreib("glutwerk-glut", String(glut() + n)); melde(n, t); };
  if (!s.art) {
    st.played = st.played || {};
    if (!st.played[id]) {
      st.played[id] = heute(); gibt(r.newGame, L("Neues Spiel entdeckt", "New game discovered"));
      if (!st.allBonus && alle.filter(x => !x.art && !x.beta && !x.besitzer).every(x => st.played[zaehlId(x)])) { st.allBonus = true; gibt(r.allGames, L("Alle Spiele gespielt!", "Played every game!")); }
    }
    if (st.daily !== heute()) { st.daily = heute(); gibt(r.daily, L("Danke, dass du heute spielst!", "Thanks for playing today!")); }
    schreib("glutwerk-glut-state", JSON.stringify(st));
    const gez = json<Record<string, string>>("glutwerk-tracked", {});
    if (gez[id] !== heute()) rpc("glutwerk_track", { p_game: id, p_device: lies("glutwerk-device") }).then(a => { if (a.ok) { gez[id] = heute(); schreib("glutwerk-tracked", JSON.stringify(gez)); } }).catch(() => {});
    const seen = json<Record<string, string>>("glutwerk-seen", {}); seen[s.titel] = heute(); schreib("glutwerk-seen", JSON.stringify(seen));
    ping(id); clearInterval(uhr); uhr = window.setInterval(() => ping(id), 30000);
  }
  const z = json<Record<string, number>>("glutwerk-accstarts", {}); z[s.id] = Date.now(); schreib("glutwerk-accstarts", JSON.stringify(z));   // „zuletzt gespielt“, nur auf diesem PC
  zeigGlut();
}
let uhr = 0;
const ping = (id: string | null): void => { rpc("glutwerk_ping", { p_device: lies("glutwerk-device"), p_game: id }).catch(() => {}); };
export function beendet(): void { if (uhr) { clearInterval(uhr); uhr = 0; ping(null); } zeigGlut(); void abgleich(); }
export const spielzeit = (s: Spiel): Zeiten | null => zeiten(json<any>("glutwerk-stats", null), s.id, W.GlutwerkLevel?.SPIELE || []);
export const zuletztGespielt = (): Record<string, number> => json("glutwerk-accstarts", {});

/** Fortschritt hochladen und holen. true = die Oberfläche wird gerade neu geladen */
export async function abgleich(): Promise<void> {
  if (!angemeldet()) return;
  const s = await W.GlutwerkLogin.sync({ anwenden: true }); zeigGlut();
  if (s?.angewendet?.length) window.dispatchEvent(new Event("glutwerk-abgeglichen"));
}
/** Vor dem Spielstart den neuesten Stand holen (vom Handy, aus dem Browser). Ohne Netz höchstens 4 Sekunden warten. */
export async function vorSpielstart(): Promise<void> {
  if (!angemeldet()) return;
  let fertig = false; const p = abgleich().catch(() => {}).then(() => { fertig = true; }), t0 = Date.now();
  while (!fertig && (Date.now() - t0 < 4000 || W.__gwLoginFrage)) await Promise.race([p, new Promise(r => setTimeout(r, 150))]);
}
export async function onlineZahlen(): Promise<Record<string, number>> {
  try { const a = await rpc("glutwerk_online_counts", {}); if (!a.ok) return {}; const o: Record<string, number> = {}; for (const z of (await a.json()) || []) o[String(z.game)] = Number(z.players) || 0; return o; } catch { return {}; }
}

/* ---------- Erfolge ---------- */
export interface Erfolg { name: string; text: string; da: boolean; geheim: boolean; stufe: string }
export function erfolge(s: Spiel): Erfolg[] {
  const X = W.Erfolge; if (!X) return [];
  const t = s.titel.toLowerCase(), k = Object.keys(X.spiele).find(k => { const n = String(X.spiele[k].name).toLowerCase(); return t === n || t.startsWith(n) || n.startsWith(t) || t.endsWith(n); });
  if (!k) return [];
  return X.liste.filter((e: any) => e.spiel === k).map((e: any) => { const da = !!X.hat(e.id), zu = e.geheim && !da; return { name: zu ? "???" : X.nameOf(e), text: zu ? L("Geheimer Erfolg", "Secret achievement") : X.descOf(e), da, geheim: !!e.geheim, stufe: e.stufe }; });
}
