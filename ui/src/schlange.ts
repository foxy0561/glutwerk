/* Die Download-Warteschlange: Zustände und Reihenfolge. Ohne Oberfläche, damit sie sich einzeln testen lässt. */
export type Art = "neu" | "update" | "reparieren";
/** wartet, laden, pruefen, fertig: geht von selbst weiter · pausiert: bis der Spieler weitermacht · netz, fehler: wird später von selbst nochmal versucht */
export type Phase = "wartet" | "laden" | "pruefen" | "fertig" | "pausiert" | "netz" | "fehler";
export interface Auftrag { id: string; art: Art; fertig: number; gesamt: number; phase: Phase; tempo: number; zeit: number; mark: number; fehler?: string; /** Was nach dem Anhalten passieren soll */ halt?: "pausiert" | "wartet" | "weg" }

/** Steht gerade still und hält niemanden vom Spielen ab */
export const ruht = (a: Auftrag): boolean => a.phase === "pausiert" || a.phase === "netz" || a.phase === "fehler";
/** Der nächste, der dran ist. Ein Spiel, das gerade läuft, wird nicht ausgetauscht. */
export const naechster = (l: Auftrag[], laeuft?: string): Auftrag | undefined => l.find(a => a.phase === "wartet" && a.id !== laeuft);
export function schiebe(l: Auftrag[], id: string, um: -1 | 1, fest?: string): Auftrag[] {
  const o = [...l], i = o.findIndex(a => a.id === id); let j = i + um;
  if (i < 0) return o;
  while (o[j] && o[j].id === fest) j += um;                    // am laufenden Download vorbei
  if (o[j]) [o[i], o[j]] = [o[j], o[i]];
  return o;
}
export const nachVorn = (l: Auftrag[], id: string): Auftrag[] => [...l.filter(a => a.id === id), ...l.filter(a => a.id !== id)];
/** So lange bis zum nächsten eigenen Versuch: 10 s, 20 s, 40 s … höchstens 2 Minuten */
export const warteZeit = (n: number): number => Math.min(120, 10 * 2 ** Math.max(0, n)) * 1000;

/* Merken, damit es nach einem Neustart weitergeht */
export const sichern = (l: Auftrag[]): string => JSON.stringify(l.filter(a => a.art !== "reparieren" && a.halt !== "weg").map(a => ({ id: a.id, art: a.art, p: a.phase === "pausiert" || a.halt === "pausiert" ? 1 : 0 })));
export function lesen(t: string | null): { id: string; art: Art; p: boolean }[] {
  try {
    const l = JSON.parse(t || "[]"); if (!Array.isArray(l)) return [];
    return l.filter(x => x && typeof x.id === "string" && (x.art === "neu" || x.art === "update")).slice(0, 200).map(x => ({ id: x.id, art: x.art, p: !!x.p }));
  } catch { return []; }
}
