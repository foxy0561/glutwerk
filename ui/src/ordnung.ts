/* Reihenfolge der Spiele in der Bibliothek. Ohne Zugriff auf Speicher oder Seite, damit es sich leicht prüfen lässt. */
export type Ordnung = "zuletzt" | "name" | "zeit" | "neu";
export interface Angaben { titel: string; dazu: string; da: boolean; zuletzt: number; sekunden: number }
/** Unbekanntes (leer, kaputt, aus einer anderen Version) wird zu „zuletzt gespielt“ */
export const ordnungAus = (s: string | null): Ordnung => (s === "name" || s === "zeit" || s === "neu" ? s : "zuletzt");

export function ordnen<A>(l: A[], wie: Ordnung, angaben: (a: A) => Angaben): A[] {
  const name = (a: Angaben, b: Angaben) => a.titel.localeCompare(b.titel, undefined, { sensitivity: "base", numeric: true }), neu = (a: Angaben, b: Angaben) => b.dazu.localeCompare(a.dazu);
  const zuletzt = (a: Angaben, b: Angaben) => b.zuletzt - a.zuletzt || Number(b.da) - Number(a.da) || neu(a, b);
  const regel = { zuletzt, name, zeit: (a: Angaben, b: Angaben) => b.sekunden - a.sekunden || zuletzt(a, b), neu: (a: Angaben, b: Angaben) => neu(a, b) || name(a, b) }[wie];
  return l.map(x => ({ x, a: angaben(x) })).sort((p, q) => regel(p.a, q.a)).map(p => p.x);
}
