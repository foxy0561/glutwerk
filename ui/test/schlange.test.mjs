import test from "node:test"; import assert from "node:assert/strict"; import { build } from "esbuild"; import { readFileSync } from "node:fs";
const hole = async f => import("data:text/javascript;base64," + Buffer.from((await build({ entryPoints: [f], bundle: true, format: "esm", write: false })).outputFiles[0].text).toString("base64"));
const s = await hole("ui/src/schlange.ts");
const a = (id, phase = "wartet", art = "update") => ({ id, art, phase, fertig: 0, gesamt: 0, tempo: 0, zeit: 0, mark: 0 }), ids = l => l.map(x => x.id).join("");
test("Reihenfolge ändern, der laufende Download zählt nicht mit", () => {
  const l = [a("a", "laden"), a("b"), a("c"), a("d")];
  assert.equal(ids(s.schiebe(l, "c", -1, "a")), "acbd"); assert.equal(ids(s.schiebe(l, "b", -1, "a")), "abcd"); assert.equal(ids(s.schiebe(l, "d", 1, "a")), "abcd");
  assert.equal(ids(s.schiebe([a("b"), a("a", "laden"), a("c")], "c", -1, "a")), "cab"); assert.equal(ids(s.nachVorn(l, "d")), "dabc"); assert.equal(ids(l), "abcd");
});
test("Wer ist dran?", () => {
  const l = [a("a", "pausiert"), a("b", "netz"), a("c"), a("d")];
  assert.equal(s.naechster(l).id, "c"); assert.equal(s.naechster(l, "c").id, "d"); assert.equal(s.naechster([a("a", "fehler")]), undefined);
});
test("Merken und wieder lesen", () => {
  const t = s.sichern([a("a", "pausiert"), a("b", "laden", "neu"), a("r", "wartet", "reparieren"), { ...a("w", "laden"), halt: "weg" }, { ...a("p", "laden"), halt: "pausiert" }]);
  assert.deepEqual(s.lesen(t), [{ id: "a", art: "update", p: true }, { id: "b", art: "neu", p: false }, { id: "p", art: "update", p: true }]);
  for (const k of [null, "", "{", "5", '[1,{"id":3}]']) assert.deepEqual(s.lesen(k), []);
  assert.deepEqual([0, 1, 2, 9].map(s.warteZeit), [10000, 20000, 40000, 120000]);
});
test("Neuigkeiten: Deutsch und Englisch haben dieselben Versionen, die aktuelle steht oben", () => {
  const v = f => [...readFileSync(f, "utf8").matchAll(/^## (\d+\.\d+\.\d+)\r?$/gm)].map(x => x[1]);
  assert.deepEqual(v("NEUES.md"), v("NEUES-en.md")); assert.equal(v("NEUES.md")[0], JSON.parse(readFileSync("package.json", "utf8")).version);
});
