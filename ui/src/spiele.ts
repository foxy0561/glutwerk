/* Die Spiele-Liste kommt aus der Webseite (GAMES in index.html). So muss nichts doppelt gepflegt werden. */
import { EN, lies, json } from "./kern";

export interface Spiel {
  id: string; titel: string; text: string; tags: string[]; bilder: string[]; farben: [string, string];
  multi: string; online: boolean; beta: boolean; besitzer: boolean; dev: string; dazu: string; url: string; neues: { d: string; t: string }[]; aktualisiert: string; bald: boolean; art?: "karten" | "minecraft";
}
export interface Regeln { newGame: number; daily: number; perMinute: number; minuteCap: number; allGames: number }
export interface Liste { spiele: Spiel[]; regeln: Regeln }

/** Adresse auf der Webseite -> Kennung im Launcher */
export function kennung(url: string): string | null {
  let m = /^([A-Za-z0-9_-][A-Za-z0-9._-]*)\/$/.exec(url);
  if (m) return m[1];
  m = /^https:\/\/foxy0561\.github\.io\/([A-Za-z0-9._-]+)\/$/.exec(url);
  if (m) return m[1] === "glutwerk" ? null : "@" + m[1];
  m = /^https:\/\/github\.com\/foxy0561\/([A-Za-z0-9._-]+)\/releases/.exec(url);
  return m ? "exe:" + m[1] : null;
}

/** Schneidet GLUT und GAMES aus dem Quelltext der Startseite */
export function ausschneiden(html: string): string {
  const teil = (name: string, ende: string): string => { const a = html.indexOf(`const ${name} = `); if (a < 0) throw new Error(name); const b = html.indexOf(ende, a); if (b < 0) throw new Error(name); return html.slice(a, b + ende.length); };
  return teil("GLUT", "\n};") + "\n" + teil("GAMES", "\n];");
}

function lesen(code: string): Promise<{ GLUT: any; GAMES: any[] }> {
  return new Promise((ok, nein) => {
    const f = document.createElement("iframe");
    f.sandbox.add("allow-scripts"); f.hidden = true; f.src = "leser.html";
    const ende = () => { clearTimeout(t); removeEventListener("message", h); f.remove(); };
    const h = (e: MessageEvent) => {
      if (e.source !== f.contentWindow) return;
      if (e.data === "bereit") { f.contentWindow!.postMessage(code, "*"); return; }
      ende(); try { ok(JSON.parse(String(e.data))); } catch (x) { nein(x); }
    };
    const t = setTimeout(() => { ende(); nein(new Error("Zeit abgelaufen")); }, 5000);
    addEventListener("message", h); document.body.appendChild(f);
  });
}

const text = (v: unknown, max = 600): string => (typeof v === "string" ? v.slice(0, max) : "");
const farbe = (v: unknown, sonst: string): string => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : sonst);

export async function laden(): Promise<Liste> {
  const [html, upd] = await Promise.all([fetch("/glutwerk/index.html").then(r => r.text()), fetch("/glutwerk/updates.json").then(r => r.json()).catch(() => ({}))]);
  const { GLUT, GAMES } = await lesen(ausschneiden(html));
  const U = (upd && upd.games) || {};
  const t = (g: any, k: string) => (EN && g[k + "_en"]) || g[k];
  const spiele: Spiel[] = [];
  const dazu = (g: any, art?: Spiel["art"]) => {
    const url = text(g.url), id = kennung(url); if (!id || spiele.some(s => s.id === id)) return;
    const u = U[url] || {}, items: any[] = Array.isArray(u.items) ? u.items : [];
    const news = items.map(i => ({ d: text(i.d, 10), t: text((EN && i.en) || i.t).replace(/^v[\d.]+ · /, "") }));
    (Array.isArray(g.news) ? g.news : []).forEach((n: any) => news.push({ d: text(n.date, 10), t: text((EN && n.en) || n.text) }));
    spiele.push({
      id, url, art, titel: text(g.title, 80), text: text(t(g, "desc")), tags: (Array.isArray(t(g, "tags")) ? t(g, "tags") : []).slice(0, 5).map((x: unknown) => text(x, 30)),
      bilder: (Array.isArray(g.shots) ? g.shots : []).filter((b: unknown) => typeof b === "string" && /^shots\/[\w.-]+$/.test(b)).map((b: string) => "/glutwerk/" + b),
      farben: [farbe(g.colors?.[0], "#2a1a12"), farbe(g.colors?.[1], "#ff6a2b")], multi: text(t(g, "multi"), 60), online: /online/i.test(text(g.multi)), beta: !!g.beta, besitzer: !!g.owner, bald: g.type === "soon",
      dev: text(g.dev, 40), dazu: text(g.added, 10), neues: news.filter(n => /^\d{4}-\d\d-\d\d$/.test(n.d) && n.t).slice(0, 12), aktualisiert: text(u.last || g.updated || g.added, 10),
    });
  };
  GAMES.forEach(g => dazu(g));
  dazu({ title: EN ? "Cards" : "Karten", url: "karten/", desc: "Öffne Packs mit deiner Glut, sammle Karten aus allen Glutwerk-Spielen, bau dir ein Deck und tritt im Duell an.", desc_en: "Open packs with your Glut, collect cards from every Glutwerk game, build a deck and fight duels.", tags: ["Sammelkarten", "Duelle", "Decks"], tags_en: ["Trading cards", "Duels", "Decks"], colors: ["#4a1d5e", "#ffb347"], added: "2026-11-08" }, "karten");
  dazu({ title: "Foxy Launcher", url: "https://github.com/foxy0561/Foxy-Launcher-Releases/releases", desc: "Foxys eigener Minecraft-Launcher. Wird hier heruntergeladen und richtet sich dann selbst ein.", desc_en: "Foxy's own Minecraft launcher. It's downloaded here and then sets itself up.", tags: ["Minecraft"], tags_en: ["Minecraft"], colors: ["#1f5a2e", "#7ed957"], added: "2026-10-24" }, "minecraft");
  const n = (k: string, s: number) => (typeof GLUT?.[k] === "number" ? GLUT[k] : s);
  return { spiele, regeln: { newGame: n("newGame", 100), daily: n("daily", 40), perMinute: n("perMinute", 2), minuteCap: n("minuteCap", 120), allGames: n("allGames", 300) } };
}

/** Beta-Spiele sehen nur Beta-Tester und Admins, eigene Baustellen nur Foxy (wie auf der Webseite) */
export function sichtbar(l: Spiel[]): Spiel[] {
  const tags = json<string[]>("glutwerk-tags", []), admin = tags.includes("admin"), beta = admin || tags.includes("beta");
  return l.filter(s => !s.bald && (!s.beta || beta) && (!s.besitzer || admin || lies("glutwerk-name") === "foxy0561"));
}
/** Kennung, unter der die Webseite zählt (Beliebt, Online) */
export const zaehlId = (s: Spiel): string => s.titel.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
