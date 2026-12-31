/* Bilder eines Spiels groß ansehen: Klick, Pfeiltasten, Controller. Liegt nur über dem Launcher, nie über einem Spiel. */
import { $, L, esc, icon } from "./kern";

/** Nächstes Bild, am Ende geht es vorne weiter */
export const weiter = (nr: number, n: number, anzahl: number): number => (anzahl ? (((nr + n) % anzahl) + anzahl) % anzahl : 0);

export function schau(bilder: string[], titel: string, nr: number, zu: (nr: number) => void): void {
  if (!bilder.length || document.querySelector(".schau")) return;
  const viele = bilder.length > 1, w = document.createElement("div");
  w.className = "schau"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", L(`Bilder von ${titel}`, `Pictures of ${titel}`)); w.dataset.blaettern = "";
  const pfeil = (art: string, t: string) => (viele ? `<button type="button" class="pfeil ${art}" aria-label="${t}">${icon("links")}</button>` : "");
  w.innerHTML = `<div class="schaukopf"><b>${esc(titel)}</b><span aria-live="polite"></span><button type="button" class="knopf klein schauzu"${viele ? "" : " data-erst"}>${icon("x")}<span>${L("Schließen", "Close")}</span></button></div>
    ${pfeil("vor", L("Vorheriges Bild", "Previous picture"))}<img alt="" draggable="false">${pfeil("nach", L("Nächstes Bild", "Next picture"))}`;
  const zeig = (n: number) => { nr = weiter(nr, n, bilder.length); const b = $<HTMLImageElement>("img", w); b.src = bilder[nr]; b.alt = L(`Bild ${nr + 1} von ${titel}`, `Picture ${nr + 1} of ${titel}`); $(".schaukopf span", w).textContent = viele ? `${nr + 1} / ${bilder.length}` : ""; };
  const ende = () => { document.removeEventListener("keydown", taste); w.remove(); zu(nr); };
  const taste = (e: KeyboardEvent) => {
    if (e.key === "Escape") ende();
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") zeig(e.key === "ArrowLeft" ? -1 : 1);
    else if (e.key === "Tab" && !e.ctrlKey) {                // Fokus bleibt in der Ansicht
      const k = [...w.querySelectorAll<HTMLElement>("button")], i = k.indexOf(document.activeElement as HTMLElement); k[weiter(i, e.shiftKey ? -1 : 1, k.length)].focus();
    } else return;
    e.preventDefault();
  };
  w.addEventListener("click", e => {
    const t = e.target as Element;
    if (t.closest(".pfeil")) zeig(t.closest(".vor") ? -1 : 1);
    else if (t.closest("img") && viele) zeig(1);
    else if (t === w || t.closest(".schauzu")) ende();
  });
  document.addEventListener("keydown", taste); document.body.appendChild(w); zeig(0);
  (w.querySelector<HTMLElement>(".nach") || $(".schauzu", w)).focus();
}
