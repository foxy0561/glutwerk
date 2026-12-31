import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { documentElement: {} };
Object.defineProperty(globalThis, "navigator", { value: { languages: ["de"], language: "de" }, configurable: true });
const r = await build({ entryPoints: ["ui/src/schau.ts"], bundle: true, format: "esm", write: false });
const m = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64"));

test("Bilder blättern im Kreis", () => {
  assert.equal(m.weiter(0, 1, 3), 1); assert.equal(m.weiter(2, 1, 3), 0); assert.equal(m.weiter(0, -1, 3), 2);
  assert.equal(m.weiter(0, 1, 1), 0); assert.equal(m.weiter(0, 1, 0), 0);
});
