import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { documentElement: {} };
Object.defineProperty(globalThis, "navigator", { value: { languages: ["de"], language: "de" }, configurable: true });
const r = await build({ entryPoints: ["ui/src/zeiten.ts"], bundle: true, format: "esm", write: false });
const m = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
const Z = [["kiko-h-pft", "kiko", "Kiko"], ["/rummelgrab/", "rummelgrab", "Rummelgrab"]];

test("Spielzeit über alle Jahre", () => {
  const s = { j: { 2026: { zeit: { rummelgrab: 3600 }, start: { rummelgrab: 2 } }, 2027: { zeit: { rummelgrab: 120, kiko: 50 }, start: { rummelgrab: 1 } } } };
  assert.deepEqual(m.zeiten(s, "rummelgrab", Z), { sekunden: 3720, starts: 3 });
});
test("ohne oder mit kaputter Statistik", () => {
  for (const s of [null, {}, { j: null }, { j: { 2026: null } }, { j: { 2026: { zeit: { rummelgrab: "x" }, start: { rummelgrab: -4 } } } }]) assert.deepEqual(m.zeiten(s, "rummelgrab", Z), { sekunden: 0, starts: 0 });
  for (const id of ["exe:Horror", "@Kiko-H-pft", "unbekannt"]) assert.equal(m.zeiten({}, id, Z), null, id);
});
test("Dauer lesbar", () => {
  assert.deepEqual([20, 60, 3540, 3600, 45300].map(m.dauer), ["Unter 1 Min.", "1 Min.", "59 Min.", "1 Std.", "12 Std. 35 Min."]);
});
