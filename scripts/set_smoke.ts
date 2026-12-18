// Builds a set once in Node (no rendering) to catch crashes: npx tsx scripts/set_smoke.ts suburb
import * as THREE from "three";
const ctx: any = new Proxy(function () {}, { get: (_t, k) => (k === "canvas" ? {} : ctx), apply: () => ctx, set: () => true });
(globalThis as any).document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx }) };
import { sets } from "../src/engine/sets";
const scene = new THREE.Scene();
const f = sets.get(process.argv[2] ?? "suburb"); if (!f) { console.log("unknown set"); process.exit(1); }
const t0 = Date.now(); f(scene, process.argv[3] ? JSON.parse(process.argv[3]) : {}, 5);
let meshes = 0, tris = 0; scene.traverse((o: any) => { if (o.isMesh) { meshes++; const g = o.geometry; const n = g.index ? g.index.count / 3 : g.attributes.position.count / 3; tris += n * (o.isInstancedMesh ? o.count : 1); } });
console.log(`set built in ${Date.now() - t0} ms: ${meshes} meshes, ${Math.round(tris / 1000)}k triangles`);
