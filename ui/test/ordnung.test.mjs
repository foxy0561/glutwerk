import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const r = await build({ entryPoints: ["ui/src/ordnung.ts"], bundle: true, format: "esm", write: false });
const m = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));
const S = [
  { titel: "Zirkus", dazu: "2026-10-01", da: true, zuletzt: 50, sekunden: 10 },
  { titel: "ameise", dazu: "", da: false, zuletzt: 0, sekunden: 0 },
  { titel: "Öfen", dazu: "2026-12-20", da: false, zuletzt: 0, sekunden: 900 },
  { titel: "Burg", dazu: "2026-12-01", da: true, zuletzt: 0, sekunden: 0 },
];
const reihe = wie => m.ordnen(S, wie, s => s).map(s => s.titel);

test("Bibliothek sortieren", () => {
  assert.deepEqual(reihe("zuletzt"), ["Zirkus", "Burg", "Öfen", "ameise"]);
  assert.deepEqual(reihe("name"), ["ameise", "Burg", "Öfen", "Zirkus"]);
  assert.deepEqual(reihe("zeit"), ["Öfen", "Zirkus", "Burg", "ameise"]);
  assert.deepEqual(reihe("neu"), ["Öfen", "Burg", "Zirkus", "ameise"]);
  assert.equal(S[0].titel, "Zirkus", "die Liste selbst bleibt, wie sie ist");
});
test("gespeicherte Reihenfolge", () => { assert.deepEqual([null, "", "quatsch", "zeit"].map(m.ordnungAus), ["zuletzt", "zuletzt", "zuletzt", "zeit"]); });
