/* Pfeiltasten und Controller: springt zum nächsten bedienbaren Element in der gedrückten Richtung */
import { $, L } from "./kern";
type Richtung = "links" | "rechts" | "hoch" | "runter";
export interface Aktionen { zurueck(): void; details(): void; blaettern(n: 1 | -1): void }

/** War beim Druck auf Esc noch ein Fenster offen? Dann schließt Esc nur das Fenster (das passiert vor unserem eigenen keydown). */
let fensterOffen = false;
addEventListener("keydown", () => { fensterOffen = bereich() !== document.body; }, true);
function bereich(): HTMLElement { const l = [...document.querySelectorAll<HTMLElement>(".ge-cw,.ge-wrap,.kp-wrap,.dl-wrap,.lv-wrap,.fr-wrap,.sh-wrap,[aria-modal=true]")].filter(e => e.getClientRects().length); return l[l.length - 1] || document.body; }
/** Lässt sich das Element in diese Richtung (-1 hoch, 1 runter) noch scrollen? */
function rollt(e: HTMLElement, n: number): boolean {
  if (e.scrollHeight <= e.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(e).overflowY)) return false;
  return n < 0 ? e.scrollTop > 0 : e.scrollTop + e.clientHeight < e.scrollHeight - 1;
}
/** Rechter Stick: erst die Liste unter dem Fokus, dann das offene Fenster, sonst die Seite. Nie etwas hinter einem Fenster. */
function rollen(n: number): void {
  const raum = bereich(); let e = document.activeElement as HTMLElement | null;
  if (e && raum.contains(e)) for (; e && e !== document.body; e = e === raum ? null : e.parentElement) if (rollt(e, n)) { e.scrollTop += n; return; }
  const ziel = raum === document.body ? $("#inhalt") : [raum, ...raum.querySelectorAll<HTMLElement>("*")].find(x => x.getClientRects().length && rollt(x, n));
  if (ziel) ziel.scrollTop += n;
}
export function bewegen(r: Richtung): boolean {
  const raum = bereich(), jetzt = document.activeElement as HTMLElement | null;
  if (jetzt?.matches(".erfolge") && raum.contains(jetzt) && (r === "hoch" || r === "runter")) {   // Liste ohne Knöpfe: erst bis zum Ende scrollen, dann weiter
    const n = r === "hoch" ? -1 : 1; if (rollt(jetzt, n)) { jetzt.scrollTop += n * 96; return true; }
  }
  const alle = [...raum.querySelectorAll<HTMLElement>("button,a[href],input,select,summary,[tabindex='0']")].filter(e => !(e as HTMLButtonElement).disabled && e.tabIndex >= 0 && e.getClientRects().length > 0);
  if (!alle.length) return false;
  if (!jetzt || !raum.contains(jetzt) || jetzt === document.body || !alle.includes(jetzt)) { (raum.querySelector<HTMLElement>("[data-erst]") || alle[0]).focus(); return true; }
  const a = jetzt.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let beste: HTMLElement | null = null, wert = Infinity;
  for (const e of alle) {
    if (e === jetzt) continue;
    const b = e.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
    const vor = r === "rechts" ? b.left - a.right : r === "links" ? a.left - b.right : r === "runter" ? b.top - a.bottom : a.top - b.bottom;
    if (vor < -4) continue;
    const quer = r === "links" || r === "rechts" ? Math.max(0, Math.abs(dy) - (a.height + b.height) / 2) : Math.max(0, Math.abs(dx) - (a.width + b.width) / 2);
    const w = Math.max(0, vor) + quer * 3 + (r === "links" || r === "rechts" ? Math.abs(dy) : Math.abs(dx)) * 0.15 + (e.closest("#leiste,.knoepfe") && !jetzt.closest("#leiste,.knoepfe") ? 500 : 0);
    if (w < wert) { wert = w; beste = e; }
  }
  if (!beste) return false;
  beste.focus(); beste.scrollIntoView({ block: "nearest", inline: "nearest" });
  return true;
}
/** Auswahlfelder klappen mit dem Controller nicht auf: A (und die Eingabetaste) nimmt stattdessen den nächsten Eintrag */
function druecken(e: HTMLElement | null): void {
  if (!(e instanceof HTMLSelectElement)) { e?.click(); return; }
  if (e.options.length < 2) return;
  e.selectedIndex = (e.selectedIndex + 1) % e.options.length;
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true }));
}
const offen = (e: HTMLElement): boolean => { try { return e.matches(":open"); } catch { return false; } };   // aufgeklappte Auswahl bedient der Browser
const taste = (key: string): void => { document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); };
export function steuerungAn(a: Aktionen): void {
  const pfeile: Record<string, Richtung> = { ArrowLeft: "links", ArrowRight: "rechts", ArrowUp: "hoch", ArrowDown: "runter" };
  addEventListener("keydown", e => {
    if (e.defaultPrevented) return;
    const ziel = e.target as HTMLElement, feld = ziel.tagName === "SELECT"; if (feld && offen(ziel)) return;
    const tippt = /^(INPUT|TEXTAREA)$/.test(ziel.tagName) && !/^(checkbox|radio)$/.test((ziel as HTMLInputElement).type);
    if (e.key in pfeile && !e.ctrlKey && !e.altKey) { if (tippt && !(/Up|Down/.test(e.key) && ziel.tagName === "INPUT" && (ziel as HTMLInputElement).type !== "range")) return; if (bewegen(pfeile[e.key])) e.preventDefault(); }
    else if (feld && e.key === "Enter") { e.preventDefault(); if (!e.repeat) druecken(ziel); }   // Pfeile gehen weiter statt den Wert zu verstellen, Leertaste klappt auf
    else if (e.key === "Escape") { if (!fensterOffen) a.zurueck(); }
    else if (e.ctrlKey && e.key === "Tab") { e.preventDefault(); if (!fensterOffen) a.blaettern(e.shiftKey ? -1 : 1); }
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Tab"].includes(e.key)) document.body.classList.add("tasten");
  });
  addEventListener("pointerdown", () => { document.body.classList.remove("tasten", "pad"); });

  let vorher: boolean[] = [], halten = 0, richtung: Richtung | null = null;
  const frei = () => bereich() === document.body, bilder = () => "blaettern" in bereich().dataset;   // Fenster offen? Bilderansicht offen?
  const lauf = () => {
    const g = navigator.getGamepads?.().find(x => x && x.connected);
    if (!g) { an = 0; document.body.classList.remove("pad"); return; }
    an = requestAnimationFrame(lauf);
    const k = g.buttons.map(b => b.pressed), neu = (i: number) => k[i] && !vorher[i];
    if (document.hasFocus()) {
      const x = g.axes[0] || 0, y = g.axes[1] || 0;
      const r: Richtung | null = k[14] || x < -0.55 ? "links" : k[15] || x > 0.55 ? "rechts" : k[12] || y < -0.55 ? "hoch" : k[13] || y > 0.55 ? "runter" : null, t = performance.now();
      if (r && (r !== richtung || t > halten)) { halten = t + (r !== richtung ? 380 : 120); if (bilder() && (r === "links" || r === "rechts")) taste(r === "links" ? "ArrowLeft" : "ArrowRight"); else bewegen(r); document.body.classList.add("pad", "tasten"); }
      richtung = r;
      if (k.some((b, i) => b && !vorher[i])) document.body.classList.add("pad", "tasten");
      if (neu(0)) druecken(document.activeElement as HTMLElement | null);
      if (neu(1)) { const m = bereich(); if (m === document.body) a.zurueck(); else taste("Escape"); }
      if (neu(2) && frei()) a.details();
      if (neu(4)) { if (bilder()) taste("ArrowLeft"); else if (frei()) a.blaettern(-1); }
      if (neu(5)) { if (bilder()) taste("ArrowRight"); else if (frei()) a.blaettern(1); }
      const s = g.axes[3] || 0; if (Math.abs(s) > 0.2) rollen(s * 18);
    }
    vorher = k;
  };
  let an = 0; const los = () => { if (!an) { vorher = navigator.getGamepads?.().find(x => x)?.buttons.map(b => b.pressed) || []; an = requestAnimationFrame(lauf); } };
  addEventListener("gamepadconnected", los); los();
  $("#hilfe").innerHTML = `<span><i>A</i>${L("Auswählen", "Select")}</span><span><i>B</i>${L("Zurück", "Back")}</span><span><i>X</i>Details</span><span><i class="b">LB</i><i class="b">RB</i>${L("Bereich", "Section")}</span>`;
}
