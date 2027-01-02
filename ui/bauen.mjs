// Baut die Oberfläche nach ui/dist
import { build } from "esbuild";
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const hier = dirname(fileURLToPath(import.meta.url)), ziel = join(hier, "dist"), mod = join(hier, "../node_modules/@fontsource");
rmSync(ziel, { recursive: true, force: true });
mkdirSync(join(ziel, "schrift"), { recursive: true });
cpSync(join(hier, "public"), ziel, { recursive: true });
let css = "";
for (const [name, dicken] of [["rajdhani", [500, 600, 700]], ["inter", [400, 500, 600, 700]]])
  for (const d of dicken) for (const satz of ["latin", "latin-ext"]) {
    const f = `${name}-${satz}-${d}-normal.woff2`;
    cpSync(join(mod, name, "files", f), join(ziel, "schrift", f));
    const bereich = satz === "latin" ? "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" : "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0";
    css += `@font-face{font-family:${name === "inter" ? "Inter" : "Rajdhani"};font-weight:${d};font-display:block;src:url(schrift/${f}) format("woff2");unicode-range:${bereich}}\n`;
  }
writeFileSync(join(ziel, "stil.css"), css + readFileSync(join(hier, "src/stil.css"), "utf8"));
await build({ entryPoints: [join(hier, "src/haupt.ts")], bundle: true, format: "iife", target: "es2022", minify: true, loader: { ".md": "text" }, outfile: join(ziel, "app.js"), logLevel: "warning" });
console.log("Oberfläche gebaut");
