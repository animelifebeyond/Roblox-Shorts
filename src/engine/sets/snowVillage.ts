// SET: snowVillage. A snowy Japanese mountain village at the turn of winter: timber houses with tiled, snow-capped roofs, glowing paper-screen
// windows, rows of paper lanterns, stone lanterns, bamboo fences, a shrine gate far off, and the village's yuzu trees heavy with yellow fruit.
// The main tree stands at (0, 0, -6); its LAST fruit hangs at (0.9, 5.4, -1.9). Houses face +Z at z = -16. Camera on +Z.
// setParams: hero false removes the last fruit (after it is picked), lanterns 0..1 (paper lanterns and stone lanterns lit), shoji 0..1 (window glow), lastGlow 0..1 (the last yuzu glows), snow true/false.
import * as THREE from "three";
import { rng } from "../core/rng";
import { makeCanvas, scatterStrokes, toTexture } from "../tex/textures";
import { box, bump, cyl, foliage, glowMat, mat, prop, tex } from "./kit";

export type SnowVillageParams = { seed: number; lanterns: number; shoji: number; lastGlow: number; snow: boolean; hero: boolean };
export const SNOW_VILLAGE_DEFAULTS: SnowVillageParams = { seed: 8, lanterns: 1, shoji: 0.7, lastGlow: 0, snow: true, hero: true };

const SNOW = "#eef4fb";
const snowMat = () => mat(SNOW, 0.95);

const chochin = (p: THREE.Object3D, x: number, y: number, z: number, lit: number, color = "#d9402e") => {
  const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); const dark = mat("#1c1410", 0.7);
  cyl(g, 0.78, 0.78, 1.5, glowMat(color, 0.12 + lit * 1.7), 0, 0, 0, 14).scale.set(1, 1, 1); for (const dy of [-0.45, 0, 0.45]) cyl(g, 0.8, 0.8, 0.05, dark, 0, dy, 0, 14);
  cyl(g, 0.5, 0.5, 0.14, dark, 0, 0.82, 0, 10); cyl(g, 0.5, 0.5, 0.14, dark, 0, -0.82, 0, 10); cyl(g, 0.02, 0.02, 0.9, dark, 0, 1.3, 0, 4);
};
const toro = (p: THREE.Object3D, x: number, z: number, lit: number, snow: boolean) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); const st = mat("#8a8a88", 0.95);
  cyl(g, 1.3, 1.5, 0.6, st, 0, 0.3, 0, 8); cyl(g, 0.5, 0.55, 2.4, st, 0, 1.8, 0, 8); cyl(g, 1.0, 0.8, 0.4, st, 0, 3.15, 0, 8);
  box(g, 1.3, 1.1, 1.3, mat("#6a6a68", 0.95), 0, 3.9, 0); box(g, 0.9, 0.8, 1.34, glowMat("#ffcf7a", 0.1 + lit * 2.2), 0, 3.9, 0); box(g, 1.34, 0.8, 0.9, glowMat("#ffcf7a", 0.1 + lit * 2.2), 0, 3.9, 0);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.1, 4), st); roof.position.y = 5.0; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
  if (snow) { const sc = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.7, 4), snowMat()); sc.position.y = 5.2; sc.rotation.y = Math.PI / 4; g.add(sc); }
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), st); top.position.y = 5.7; g.add(top);
};
const fenceRun = (p: THREE.Object3D, x0: number, x1: number, z: number, snow: boolean) => {
  const bam = mat("#b8a86a", 0.8);
  for (let x = x0; x <= x1; x += 0.8) { const h = 2.4 + ((x * 7) % 3) * 0.12; cyl(p, 0.13, 0.13, h, bam, x, h / 2, z, 6); }
  for (const y of [0.9, 1.8]) box(p, x1 - x0, 0.18, 0.16, mat("#8a6a3a", 0.8), (x0 + x1) / 2, y, z + 0.18);
  if (snow) box(p, x1 - x0, 0.18, 0.5, snowMat(), (x0 + x1) / 2, 2.6, z);
};
const house = (P: SnowVillageParams, p: THREE.Object3D, x: number, w: number, r: () => number) => {
  const g = new THREE.Group(); g.position.set(x, 0, -16); p.add(g);
  const h = 6.4, d = 9, front = d / 2, wood = mat("#ffffff", 0.9, bump(tex.planks("#4a3426", Math.floor(x) + 50, [w / 3, 2]), 0.9)), post = mat("#2a1c12", 0.85);
  box(g, w + 0.6, 1.0, d + 0.6, mat("#ffffff", 0.95, bump(tex.stoneBlocks("#7a7a76", 60, [w / 5, 1]), 1.1)), 0, 0.5, 0);
  box(g, w, h, d, wood, 0, 1.0 + h / 2, 0);
  // timber frame: vertical posts and horizontal beams on the front
  for (let i = 0; i <= Math.round(w / 3.2); i++) box(g, 0.34, h, 0.3, post, -w / 2 + (i * w) / Math.round(w / 3.2), 1.0 + h / 2, front + 0.1);
  for (const y of [1.2, 4.3, 7.2]) box(g, w, 0.34, 0.3, post, 0, y, front + 0.1);
  // paper-screen windows (shoji) with a grid of bars, and a sliding door with a short noren curtain
  const paper = glowMat("#ffe2a8", 0.08 + P.shoji * 1.5);
  for (const wx of [-w * 0.3, w * 0.3]) { box(g, 3.4, 2.6, 0.15, paper, wx, 5.5, front + 0.2); for (let k = -1; k <= 1; k++) box(g, 0.1, 2.7, 0.2, post, wx + k * 1.1, 5.5, front + 0.24); for (const ky of [-0.43, 0.43]) box(g, 3.5, 0.1, 0.2, post, wx, 5.5 + ky * 1.5, front + 0.24); box(g, 3.7, 0.2, 0.26, post, wx, 6.9, front + 0.22); box(g, 3.7, 0.2, 0.26, post, wx, 4.1, front + 0.22); }
  box(g, 3.2, 4.3, 0.25, mat("#6a4a2e", 0.85), 0, 3.2, front + 0.2); for (const k of [-1, 0, 1]) box(g, 0.08, 4.2, 0.28, post, k * 0.8, 3.2, front + 0.26);
  box(g, 3.4, 1.6, 0.1, mat("#243a5a", 0.9), 0, 4.9, front + 0.5);
  // double-pitched tiled roof with deep eaves and a snow blanket
  const s = w / 2 + 2.4, rh = 4.4, L = Math.hypot(s, rh), ang = Math.atan2(rh, s), roofMat = mat("#ffffff", 0.8, bump(tex.roofTiles("#3a3a42", 70, [w / 3, 2]), 1.4));
  for (const sx of [-1, 1]) {
    const slab = box(g, L, 0.55, d + 3.2, roofMat, sx * (s / 2), 1.0 + h + rh / 2, 0); slab.rotation.z = -sx * ang;
    if (P.snow) { const sn = box(g, L * 0.96, 0.45, d + 2.6, snowMat(), sx * (s / 2) + sx * 0.0, 1.0 + h + rh / 2 + 0.42, 0); sn.rotation.z = -sx * ang; }
  }
  cyl(g, 0.4, 0.4, d + 3.4, mat("#2a2a30", 0.7), 0, 1.0 + h + rh + 0.2, 0, 8).rotation.x = Math.PI / 2;
  // a row of paper lanterns under the eave
  for (let i = 0; i < 4; i++) chochin(g, -w / 2 + 1.6 + (i * (w - 3.2)) / 3, 1.0 + h - 0.6, front + 1.3, P.lanterns, i % 2 ? "#d9402e" : "#f2e6c8");
};

export function buildSnowVillage(scene: THREE.Scene, P: SnowVillageParams) {
  const root = new THREE.Group(); scene.add(root); const r = rng(P.seed);
  // ground: snow, a trodden earth lane across the middle, stepping stones, snow banks
  const gc = makeCanvas(256); gc.ctx.fillStyle = "#e9f0f7"; gc.ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 20; i++) { const x = r() * 256, y = r() * 256, rad = 40 + r() * 90, g = gc.ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, "rgba(150,180,220,0.18)"); g.addColorStop(1, "rgba(0,0,0,0)"); gc.ctx.fillStyle = g; gc.ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  scatterStrokes(gc.canvas, r, 1400, "#ffffff", [2, 8], [1, 2], [0.2, 0.6]);
  const ground = box(root, 900, 0.2, 900, mat("#ffffff", 1, bump(toTexture(gc.canvas, [60, 60]), 0.4)), 0, -0.1, 0); ground.receiveShadow = true;
  const lc = makeCanvas(256); lc.ctx.fillStyle = "#6a5a4c"; lc.ctx.fillRect(0, 0, 256, 256); scatterStrokes(lc.canvas, r, 3000, "#3a2e26", [1, 4], [1, 2], [0.1, 0.4]); scatterStrokes(lc.canvas, r, 1800, "#9a8a7a", [1, 4], [1, 2], [0.1, 0.4]); scatterStrokes(lc.canvas, r, 600, "#eef4fb", [2, 8], [1, 2], [0.2, 0.5]);
  const lane = box(root, 160, 0.12, 17, mat("#ffffff", 1, bump(toTexture(lc.canvas, [24, 3]), 0.9)), 0, 0.02, 5); lane.receiveShadow = true;
  for (let i = 0; i < 16; i++) box(root, 2.6 + r() * 1.2, 0.18, 2 + r() * 0.8, mat("#8a8a88", 0.95), -34 + i * 4.6 + r(), 0.1, -3.6 + r() * 0.8, (r() - 0.5) * 0.3);
  for (let i = 0; i < 30; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1 + r() * 1.6, 10, 6), snowMat()); b.position.set(-60 + r() * 120, 0, -12 + r() * 3); b.scale.y = 0.35 + r() * 0.2; b.receiveShadow = true; root.add(b); }
  // houses, fences, lanterns
  const xs = [-36, -12, 12, 36]; for (const [i, x] of xs.entries()) house(P, root, x, 13 + (i % 2) * 2, r);
  fenceRun(root, -44, -22, -9.6, P.snow); fenceRun(root, -4, 4, -9.6, P.snow); fenceRun(root, 22, 46, -9.6, P.snow);
  for (const tx of [-16, 14, 30]) toro(root, tx, 1.2, P.lanterns, P.snow);
  for (let i = 0; i < 11; i++) { const x = -48 + i * 9.6; chochin(root, x, 8.4 + Math.sin(i * 1.7) * 0.5, 2.2, P.lanterns, i % 3 ? "#d9402e" : "#f2e6c8"); }
  cyl(root, 0.06, 0.06, 110, mat("#1c1410", 0.8), 0, 9.2, 2.2, 4).rotation.z = Math.PI / 2;
  // yuzu trees; the middle one holds THE LAST FRUIT
  const tree = (cx: number, cz: number, s: number, seed: number, hero: boolean) => {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); g.scale.setScalar(s); root.add(g); const bark = mat("#4a3a30", 1);
    cyl(g, 0.5, 0.85, 5, bark, 0, 2.5, 0, 9); for (const [bx, bz, rz] of [[-1.3, 0.3, 0.7], [1.3, -0.2, -0.7], [0.2, 1.2, 0.5]] as const) { const br = cyl(g, 0.2, 0.34, 3.2, bark, bx * 0.6, 5.8, bz * 0.6, 6); br.rotation.z = rz; br.rotation.x = bz * 0.3; }
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2.8, 1), mat("#1f4a2c", 1)); c.position.set((r() - 0.5) * 3.4, 7.2 + r() * 1.6, (r() - 0.5) * 3.4); c.castShadow = true; g.add(c); }
    for (let i = 0; i < 6; i++) foliage(g, (r() - 0.5) * 6.4, 7.0 + r() * 2.4, (r() - 0.5) * 6.4, 3.3, 85, seed + i, ["#c4e8b8", "#a8d8a0", "#d6f0c4"], 0.85);
    // fruit: little yellow spheres on the outside of the canopy
    const fr = new THREE.InstancedMesh(new THREE.SphereGeometry(0.4, 10, 8), mat("#ffffff", 0.55), 46), fm = new THREE.Matrix4(), fc = new THREE.Color();
    for (let i = 0; i < 46; i++) { const a = r() * 6.283, b = Math.acos(1 - r() * 1.4), R = 3.7; fm.compose(new THREE.Vector3(Math.sin(b) * Math.cos(a) * R, 7.3 + Math.cos(b) * R * 0.75 - 0.6, Math.sin(b) * Math.sin(a) * R), new THREE.Quaternion(), new THREE.Vector3(1, 0.92, 1)); fr.setMatrixAt(i, fm); fr.setColorAt(i, fc.set(["#f2b824", "#e8a020", "#f7c63a"][i % 3])); }
    fr.castShadow = true; fr.userData.noAO = true; g.add(fr);
    if (P.snow) for (let i = 0; i < 6; i++) { const sn = new THREE.Mesh(new THREE.SphereGeometry(1.4 + r(), 8, 5), snowMat()); sn.position.set((r() - 0.5) * 5, 9.4 + r() * 1.4, (r() - 0.5) * 5); sn.scale.y = 0.3; g.add(sn); }
    if (hero && P.hero) {
      const twig = cyl(g, 0.07, 0.12, 2.4, mat("#4a3a30", 1), 0.7, 5.9, 3.2, 5); twig.rotation.x = 1.25; twig.rotation.z = 0.15;   // a twig carries it out of the leaves
      cyl(g, 0.04, 0.05, 0.5, mat("#5a7a2a", 1), 0.9, 5.9, 4.1, 4);
      for (const [fx, fy, fz] of [[-0.9, 6.3, 3.9], [2.1, 6.0, 3.8], [0.1, 6.9, 3.7], [1.7, 5.2, 3.9], [-0.4, 5.6, 4.0]] as const) { const sf = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), mat(["#f2b824", "#e8a020", "#f7c63a"][Math.abs(Math.round(fx * 7)) % 3], 0.55)); sf.position.set(fx, fy, fz); sf.scale.y = 0.92; sf.castShadow = true; sf.userData.noAO = true; g.add(sf); cyl(g, 0.03, 0.03, 0.4, mat("#5a7a2a", 1), fx, fy + 0.45, fz, 4); }
      const gm = new THREE.MeshStandardMaterial({ color: "#f6b81c", roughness: 0.4, emissive: new THREE.Color("#ffb020"), emissiveIntensity: P.lastGlow * 2.6 });
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.66, 16, 12), gm); f.position.set(0.9, 5.4, 4.1); f.scale.y = 0.9; f.castShadow = true; g.add(f); f.userData.noAO = true;
      if (P.lastGlow > 0) { const lt = new THREE.PointLight("#ffb347", 70 * P.lastGlow, 26, 1.6); lt.position.set(0.9, 5.6, 4.7); g.add(lt); }
    }
  };
  tree(0, -6, 1, 300, true); tree(-20, -8, 0.95, 400, false); tree(21, -7, 1.05, 500, false);
  // the village rule, on a wooden board beside the main tree (centre at (-3.8, 3.2, -1.6))
  for (const sx of [-1.9, 1.9]) cyl(root, 0.16, 0.2, 3.4, mat("#5a4030", 0.9), -3.8 + sx, 1.7, -1.6, 6);
  prop.sign(root, -3.8, 3.3, -1.5, "LAST YUZU STAYS", 4.6, 1.7, "#3a2a1c", "#f2d9a0"); if (P.snow) box(root, 4.8, 0.2, 0.6, snowMat(), -3.8, 4.2, -1.5);
  // far away: shrine gate, snowy mountains and dark pines
  const far = new THREE.Group(); root.add(far); const red = mat("#c4382a", 0.7);
  for (const gx of [-2.4, 2.4]) cyl(far, 0.5, 0.55, 9, red, 58 + gx, 4.5, -38, 8); box(far, 8.4, 0.7, 0.9, red, 58, 8.8, -38); box(far, 9.8, 0.5, 1.1, mat("#1c1c20", 0.7), 58, 9.7, -38); box(far, 7, 0.45, 0.6, red, 58, 7.2, -38);
  for (let i = 0; i < 6; i++) { const mx = -300 + i * 120, mh = 80 + (i % 3) * 30; const m = new THREE.Mesh(new THREE.ConeGeometry(100, mh, 7), mat("#5a6a8a", 1)); m.position.set(mx, mh / 2 - 6, -330 - (i % 2) * 40); far.add(m); const cap = new THREE.Mesh(new THREE.ConeGeometry(100 * 0.42, mh * 0.42, 7), snowMat()); cap.position.set(mx, mh * 0.79 - 6, -330 - (i % 2) * 40); far.add(cap); }
  const pines = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 2.4, 6), mat("#ffffff", 1), 520), pm = new THREE.Matrix4(), pc = new THREE.Color();
  for (let i = 0; i < 520; i++) { const s = 4 + r() * 5; pm.compose(new THREE.Vector3(-260 + r() * 520, s * 1.1, -150 - r() * 110), new THREE.Quaternion(), new THREE.Vector3(s, s * (1 + r() * 0.5), s)); pines.setMatrixAt(i, pm); pines.setColorAt(i, pc.setHSL(0.38 + r() * 0.06, 0.35, 0.12 + r() * 0.1)); }
  far.add(pines);
}
