/* Spielzeit je Spiel. Gezählt wird sie von level.js in den Spielen (glutwerk-stats), hier wird nur gelesen. */
import { L } from "./kern";

export interface Zeiten { sekunden: number; starts: number }
/** Wie level.js: [Teil des Pfads, Kennung in der Statistik, …] */
export type Zuordnung = [string, string, ...string[]][];

/** Alle Jahre zusammen. null = für dieses Spiel wird keine (vollständige) Zeit gezählt */
export function zeiten(stats: any, id: string, zuordnung: Zuordnung): Zeiten | null {
  if (id.startsWith("exe:") || id.startsWith("@")) return null;   // Windows-Programme und Spiele mit eigenem Repo laden level.js nicht
  const g = zuordnung.find(z => `/glutwerk/${id}/`.toLowerCase().includes(z[0]))?.[1]; if (!g) return null;
  const n = (v: unknown): number => (typeof v === "number" && v > 0 && isFinite(v) ? v : 0);
  const r: Zeiten = { sekunden: 0, starts: 0 };
  for (const j of Object.values<any>(stats?.j || {})) { r.sekunden += n(j?.zeit?.[g]); r.starts += n(j?.start?.[g]); }
  return r;
}
export function dauer(sekunden: number): string {
  const m = Math.floor(sekunden / 60), h = Math.floor(m / 60), r = m % 60;
  if (m < 1) return L("Unter 1 Min.", "Under 1 min");
  if (!h) return L(`${m} Min.`, `${m} min`);
  return L(`${h} Std.`, `${h} h`) + (r ? L(` ${r} Min.`, ` ${r} min`) : "");
}
