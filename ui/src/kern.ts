/* Verbindung zum Rust-Teil, gemeinsame Typen und kleine Helfer */
export interface Stand { id: string; installiert: boolean; update: boolean; laden: number; groesse: number; commit: string; zeit: number; zurueck: boolean; angehalten: boolean }
export interface Programm { tag: string; start: string; installer: boolean; groesse: number; zeit: number }
export interface ProgrammStand { id: string; installiert: Programm | null; neu: string; groesse: number; fehler: string }
export interface Uebersicht { online: boolean; fehler: string; spiele: Stand[]; programme: ProgrammStand[] }
export interface Einstellungen { tempo_mb: number; beim_spielen: "minimieren" | "offen"; auto_update: boolean; spiel_vollbild: boolean; selbst_update: boolean }
export interface Lauf { id: string; titel: string; seit: number }
export interface StartInfo { version: string; basis: boolean; einstellungen: Einstellungen; laeuft: Lauf | null; ordner: string; belegt: number; selbst: boolean }
export interface Fortschritt { id: string; phase: "laden" | "pruefen" | "fertig" | "fehler" | "abgebrochen"; fertig: number; gesamt: number; datei: string; fehler: string }

const T = (window as any).__TAURI__;
export const ruf = <A = void>(befehl: string, daten?: Record<string, unknown>): Promise<A> => T.core.invoke(befehl, daten);
export const hoer = <A>(ereignis: string, fn: (d: A) => void): void => { T.event.listen(ereignis, (e: { payload: A }) => fn(e.payload)); };

export function lies(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } }
export function schreib(k: string, v: string): void { try { localStorage.setItem(k, v); } catch { /* voll */ } }
export function json<A>(k: string, sonst: A): A { try { return (JSON.parse(lies(k) || "null") as A) ?? sonst; } catch { return sonst; } }

/* Sprache: gleiche Regel wie lang.js auf der Webseite */
const gewaehlt = lies("glutwerk-lang");
export const EN = gewaehlt === "en" || (gewaehlt !== "de" && !(navigator.languages || [navigator.language]).some(l => l.toLowerCase().startsWith("de")));
export const L = (de: string, en: string): string => (EN ? en : de);
document.documentElement.lang = EN ? "en" : "de";

export const esc = (s: unknown): string => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const $ = <E extends HTMLElement = HTMLElement>(w: string, in_: ParentNode = document): E => in_.querySelector<E>(w)!;
export const zahl = (n: number): string => n.toLocaleString(EN ? "en-US" : "de-DE");
export function bytes(n: number): string {
  if (n < 1000) return `${n} B`;
  if (n < 1e6) return `${Math.round(n / 1e3)} KB`;
  const m = n / 1e6;
  return m < 1000 ? `${m.toLocaleString(EN ? "en-US" : "de-DE", { maximumFractionDigits: m < 10 ? 1 : 0 })} MB` : `${(m / 1000).toLocaleString(EN ? "en-US" : "de-DE", { maximumFractionDigits: 1 })} GB`;
}
export function tag(d: string): string {
  const t = Math.round((new Date(new Date().toDateString()).getTime() - new Date(d.slice(0, 10) + "T00:00").getTime()) / 864e5);
  return t <= 0 ? L("Heute", "Today") : t === 1 ? L("Gestern", "Yesterday") : t < 7 ? L(`Vor ${t} Tagen`, `${t} days ago`) : new Date(d.slice(0, 10) + "T00:00").toLocaleDateString(EN ? "en-US" : "de-DE", { day: "numeric", month: "long" });
}
export const ruhig = (): boolean => lies("glutwerk-calm") === "1" || matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Zeichen (24er-Raster, Linien) */
const Z: Record<string, string> = {
  start: "M4 11.5 12 4l8 7.5M6.5 10v9.5h11V10", bib: "M4 5h5v14H4zM10.5 5h4v14h-4zM16.5 5.5l3.5-.8 2.6 13.7-3.6.8z", laden: "M12 4v11m-5-4.5 5 5 5-5M5 20h14", opt: "M4 7h9m5 0h2M4 17h2m5 0h9M15.5 7a2 2 0 1 0 0-.01M8.5 17a2 2 0 1 0 0-.01",
  pause: "M8.5 5v14M15.5 5v14", hoch: "M6 14.5l6-6 6 6", runter: "M6 9.5l6 6 6-6", zuerst: "M12 20V9m-5 4.500 5-5 5 5M5 4.500h14",
  melden: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12zM12 8v4.5m0 3v.5", spiel: "M7 4.5v15l12.5-7.5z", x: "M6 6l12 12M18 6 6 18", info: "M12 11v6m0-10v.5M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18", suche: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 21 21", leute: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.3M18 14.5c2.2.8 3.5 2.6 3.5 5.5", pokal: "M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 3 1 5 3.5 5M17 5h3c0 3-1 5-3.5 5M12 14v4m-4 2.5h8", werkzeug: "M14.5 6.5a4 4 0 0 1 5-1l-2.7 2.7 1.5 1.5L21 7a4 4 0 0 1-5.5 5L8 19.5a2 2 0 0 1-3-3L12.500 9a4 4 0 0 1 2-2.500", zurueck: "M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500", weg: "M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13", neu: "M20 12a8 8 0 1 1-2.500-5.800M20 4v4.500h-4.500", haken: "M5 12.500l4.500 4.500L19 7.500", links: "M15 5l-7 7 7 7", raus: "M10 5H5v14h14v-5M14 4h6v6M20 4l-9 9",
};
export const icon = (n: string): string => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${Z[n]}"/></svg>`;
export const FLAMME = `<svg class="ic voll" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 10.5A5 5 0 0 1 7 12.5c0-2 1-3.500 2-4.500 0 2 1 3 2 3 0-3-1-6 1-9z"/></svg>`;
