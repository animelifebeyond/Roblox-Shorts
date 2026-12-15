// Builds every effect of a story once (no rendering) to catch wrong parameter types before a long render.
// usage: npx tsx scripts/vfx_smoke.ts projects/<name>
import fs from "fs";
// no browser here: give canvas-drawing effects a do-nothing canvas so only real parameter mistakes show up
const ctx: any = new Proxy(function () {}, { get: (_t, k) => (k === "canvas" ? {} : ctx), apply: () => ctx, set: () => true });
(globalThis as any).document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx }) };
import { vfx } from "../src/engine/vfx";
const story = JSON.parse(fs.readFileSync(process.argv[2] + "/story.json", "utf8"));
let bad = 0, n = 0;
for (const sh of story.shots) for (const [k, v] of (sh.vfx ?? []).entries()) {
  n++;
  try { const f = vfx.get(v.type); if (!f) throw new Error("unknown effect type " + v.type); f(v, 13 + k * 101); }
  catch (e: any) { bad++; console.log(`PROBLEM shot ${sh.id}, effect ${v.type}: ${e.message}`); }
}
console.log(`${n} effects checked, ${bad} problems`);
if (bad) process.exit(1);
