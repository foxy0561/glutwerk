/* „Neues im Launcher“: zeigt NEUES.md (Deutsch) oder NEUES-en.md, beide sind fest eingebaut */
import de from "../../NEUES.md";
import en from "../../NEUES-en.md";
import { $, L, EN, esc, icon, lies, schreib } from "./kern";

export interface Ausgabe { version: string; punkte: string[] }
export function lesen(md: string): Ausgabe[] {
  return md.split(/^## /m).slice(1).map(t => { const [v, ...z] = t.split("\n"); return { version: v.trim(), punkte: z.filter(x => x.startsWith("- ")).map(x => x.slice(2).trim()) }; }).filter(a => a.punkte.length);
}
const GESEHEN = "launcher-version";
/** Nach einem Update einmal von selbst zeigen. Beim allerersten Start nicht. */
export function nachUpdate(version: string, neuHier: boolean): boolean { const alt = lies(GESEHEN); schreib(GESEHEN, version); return alt !== version && !(alt === null && neuHier); }

export function neues(version: string): void {
  if (document.querySelector(".lneues")) return;
  const w = document.createElement("div"), vorher = document.activeElement as HTMLElement | null, fokus = vorher?.dataset?.fokus;
  w.className = "lneues"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", L("Neues im Launcher", "What's new in the launcher"));
  w.innerHTML = `<div class="lnbox"><div class="lnkopf"><h2>${L("Neues im Launcher", "What's new in the launcher")}</h2><button type="button" class="knopf klein" data-erst>${icon("x")}<span>${L("Schließen", "Close")}</span></button></div>
    <div class="lnliste" tabindex="0">${lesen(EN ? en : de).map(a => `<section${a.version === version ? ' class="jetzt"' : ""}><h3>${esc(a.version)}${a.version === version ? `<span>${L("deine Version", "your version")}</span>` : ""}</h3><ul>${a.punkte.map(p => `<li>${esc(p)}</li>`).join("")}</ul></section>`).join("")}</div></div>`;
  const ende = () => { document.removeEventListener("keydown", taste); w.remove(); (fokus ? document.querySelector<HTMLElement>(`[data-fokus="${CSS.escape(fokus)}"]`) : vorher)?.focus(); };
  const taste = (e: KeyboardEvent) => {
    if (e.key === "Escape") { ende(); e.preventDefault(); }
    else if (e.key === "Tab" && !e.ctrlKey) { e.preventDefault(); (document.activeElement === $(".lnliste", w) ? $("button", w) : $(".lnliste", w)).focus(); }
  };
  w.addEventListener("click", e => { const t = e.target as Element; if (t === w || t.closest("button")) ende(); });
  document.addEventListener("keydown", taste); document.body.appendChild(w); $("button", w).focus();
}
