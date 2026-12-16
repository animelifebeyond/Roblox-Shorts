// Builds crowds of a story (or built-in test crowds) and checks that nobody ever gets closer than 2.2 studs to anybody else.
// usage: npx tsx scripts/crowd_check.ts [projects/<name>]
import fs from "fs";
import { buildCrowd } from "../src/engine/avatar/crowd";
const ctx: any = new Proxy(function () {}, { get: (_t, k) => (k === "canvas" ? {} : ctx), apply: () => ctx, set: () => true });
(globalThis as any).document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx }) };
type Spec = any;
let tests: { name: string; spec: Spec; actors: [number, number][] }[] = [];
if (process.argv[2]) {
  const story = JSON.parse(fs.readFileSync(process.argv[2] + "/story.json", "utf8"));
  for (const sh of story.shots) (sh.crowds ?? []).forEach((c: Spec, k: number) => tests.push({ name: `${sh.id}#${k}`, spec: c, actors: (sh.actors ?? []).map((a: any) => a.pos) }));
} else {
  tests = [
    { name: "standing 40", spec: { palette: "town", count: 40, area: [-14, -8, 14, 8], seed: 1 }, actors: [[0, 0]] },
    { name: "walkers both ways", spec: { palette: "town", count: 40, area: [-30, -4, 30, 8], walk: 0.8, bothWays: true, walkDir: 90, seed: 2 }, actors: [] },
    { name: "running toward camera", spec: { palette: "fire", count: 36, area: [-6, -8, 4, 22], walk: 1, run: true, walkDir: 0, seed: 7 }, actors: [] },
    { name: "mixed with focus", spec: { palette: "cozy", count: 50, area: [-16, -10, 16, 6], walk: 0.3, walkDir: 90, focus: [0, 0], seed: 3 }, actors: [[2, 2], [-3, 1]] },
  ];
}
let bad = 0;
for (const t of tests) {
  const avoid = t.actors.map((a) => [a[0], a[1], 2.4]);
  const cr = buildCrowd({ ...t.spec, avoid });
  let minD = 99, minA = 99;
  for (let f = 0; f <= 600; f += 6) {
    cr.update(f); const P = cr.positions();
    for (let i = 0; i < P.length; i++) {
      for (const a of t.actors) minA = Math.min(minA, Math.hypot(P[i][0] - a[0], P[i][1] - a[1]));
      for (let j = i + 1; j < P.length; j++) minD = Math.min(minD, Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]));
    }
  }
  const ok = minD >= 2.2 && minA >= 2.0;
  if (!ok) bad++;
  console.log(`${ok ? "ok " : "BAD"} ${t.name}: ${cr.positions().length}/${t.spec.count} people, closest two ${minD.toFixed(2)}, closest to a character ${minA > 90 ? "-" : minA.toFixed(2)}`);
}
if (bad) process.exit(1);
