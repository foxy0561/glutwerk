import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { documentElement: {} };
Object.defineProperty(globalThis, "navigator", { value: { languages: ["de"], language: "de" }, configurable: true });
const r = await build({ entryPoints: ["ui/src/spiele.ts"], bundle: true, format: "esm", write: false });
const m = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));

test("Adresse -> Kennung", () => {
  assert.equal(m.kennung("rummelgrab/"), "rummelgrab");
  assert.equal(m.kennung("https://foxy0561.github.io/Kiko-H-pft/"), "@Kiko-H-pft");
  assert.equal(m.kennung("https://github.com/foxy0561/Horror/releases/latest"), "exe:Horror");
  for (const u of ["", "../x/", "a/b/", "https://boese.example/x/", "https://foxy0561.github.io/glutwerk/", "https://github.com/anderer/x/releases", "javascript:alert(1)"]) assert.equal(m.kennung(u), null, u);
});
test("schneidet nur GLUT und GAMES aus", () => {
  const t = m.ausschneiden("x\nconst GLUT = {\n a: 1,\n};\nboese();\nconst GAMES = [\n  { t: [1] },\n];\nmehr();");
  assert.ok(!t.includes("boese") && !t.includes("mehr"));
  assert.deepEqual(new Function(t + ";return {GLUT,GAMES}")(), { GLUT: { a: 1 }, GAMES: [{ t: [1] }] });
});
test("Zähl-Kennung wie auf der Webseite", () => {
  assert.equal(m.zaehlId({ titel: "Fünf Nächte im Mondschein-Theater" }), "fuenf-naechte-im-mondschein-theater");
  assert.equal(m.zaehlId({ titel: "Kiko Hüpft" }), "kiko-huepft");
});
