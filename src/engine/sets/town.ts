// SETS: shopStreet (a cobbled high street of small shops) and park (pond, playground, benches, trees). Ground is y = 0, camera on +Z.
import * as THREE from "three";
import { rng } from "../core/rng";
import { makeCanvas, scatterStrokes, toTexture } from "../tex/textures";
import { box, bump, cyl, foliage, glowMat, mat, prop, tex } from "./kit";

export type ShopParams = { seed: number; glow: number; names: string[]; colors: string[] };
export const SHOP_DEFAULTS: ShopParams = { seed: 4, glow: 0, names: ["BAKERY", "BOOKS", "FLOWERS", "CAFE", "TOYS"], colors: ["#c9a46a", "#6a8aa8", "#a8708a", "#7a9a6a", "#d98a5a"] };

export function buildShopStreet(scene: THREE.Scene, P: ShopParams) {
  const root = new THREE.Group(); scene.add(root);
  const r = rng(P.seed);
  const ground = box(root, 900, 0.2, 900, mat("#ffffff", 0.95, bump(tex.cobble("#8a847a", P.seed, [90, 90]), 1.2)), 0, -0.1, 0); ground.receiveShadow = true;
  box(root, 900, 0.35, 7, mat("#ffffff", 0.95, bump(tex.stoneBlocks("#b8b2a6", 9, [225, 2]), 0.8)), 0, 0.18, -7.5);   // pavement in front of the shops
  box(root, 900, 0.4, 0.5, mat("#8a867e", 0.9), 0, 0.2, -4);
  const n = P.names.length, pitch = 17, x0 = -((n - 1) * pitch) / 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * pitch, w = 15, h = 10.5 + (i % 2) * 2, z = -16, col = P.colors[i % P.colors.length];
    const wall = mat("#ffffff", 0.9, bump(tex.plaster(col, 20 + i, [w / 6, h / 6]), 0.6)), trim = mat("#f1eee8", 0.7);
    box(root, w, h, 12, wall, x, h / 2, z); box(root, w + 0.8, 0.9, 12.8, trim, x, h + 0.45, z); box(root, w + 1, 1.2, 13, mat("#8a4a3a", 0.8, bump(tex.roofTiles("#8a4a3a", 5 + i, [4, 1]), 1)), x, h + 1.5, z);
    // shop front: big window with display, door, awning, sign
    const fz = z + 6.05;
    box(root, 7.4, 5.4, 0.4, trim, x - 2.6, 3.4, fz); box(root, 7, 5, 0.3, mat("#9cc4e0", 0.1, { emissive: new THREE.Color("#ffd98a"), emissiveIntensity: 0.15 + P.glow * 0.9 }), x - 2.6, 3.4, fz + 0.1);
    box(root, 0.2, 5, 0.34, trim, x - 2.6, 3.4, fz + 0.12); box(root, 7, 0.2, 0.34, trim, x - 2.6, 3.4, fz + 0.12);
    for (let k = 0; k < 5; k++) box(root, 0.9 + r() * 0.5, 0.7 + r() * 0.9, 0.8, mat(["#e8554e", "#f2c14e", "#3f8fd2", "#4fb286", "#f4f4f2"][k], 0.8), x - 5 + k * 1.5, 1.1 + 0.4, fz - 0.4);   // things on display
    prop.door(root, x + 4.2, fz - 0.1, 2.8, 5.4, ["#2f4a6a", "#8a2a2a", "#2f6a4a"][i % 3]);
    prop.awning(root, x - 0.4, 6.6, fz + 0.2, 13, 2.8, col === "#c9a46a" ? "#c43d3d" : "#2f4a6a", "#f4f1e8");
    prop.sign(root, x, 8.6, fz + 0.3, P.names[i], 7, 1.7, "#2a1c12", "#f2d9a0");
    for (const sx of [-4.2, 0, 4.2]) prop.window(root, x + sx, h - 2.2, fz, 2.4, 3.2, { shutters: i % 2 ? "#2f4a3a" : "#6a2f2a", glow: P.glow, curtains: i % 2 ? "#e6dcc8" : undefined });
    prop.planter(root, x - 6.2, fz + 1.2, 2.4, undefined, 30 + i); prop.planter(root, x + 6.2, fz + 1.2, 2.4, ["#f08ab4", "#ffffff", "#a56be0"], 40 + i);
    if (i % 2 === 0) prop.crate(root, x + 3.6, fz + 1.4, 1.5, 0.2, 0.35, "#9a7448");
  }
  // street furniture
  for (const lx of [x0 - 6, x0 + pitch * 1.5, x0 + pitch * 3.5]) prop.lamppost(root, lx, -4.6, P.glow, 9);
  prop.bench(root, x0 + pitch * 0.9, -5.4, Math.PI, "#7a5232"); prop.bench(root, x0 + pitch * 2.6, -5.4, Math.PI, "#3f5a4a");
  prop.barrel(root, x0 + pitch * 1.3, -4.9, 1); prop.barrel(root, x0 + pitch * 1.3 + 2, -4.7, 0.9);
  prop.bunting(root, x0 - 8, 9.5, -4.2, x0 + (n - 1) * pitch + 8, 9.5, -4.2);
  prop.clutter(root, [x0 - 10, -6, x0 + n * pitch, 14], 80, ["#8a6a3a", "#a8553a", "#c9b08a", "#d9d4c8"], 8, 0.15);
  const far = new THREE.Group(); root.add(far);
  for (let i = 0; i < 16; i++) { const fx = -120 + i * 16 + r() * 6, fh = 14 + r() * 14, fz = -80 - r() * 30; box(far, 12, fh, 10, mat(P.colors[i % P.colors.length], 1), fx, fh / 2, fz); box(far, 13, 1.5, 11, mat("#7a3a2a", 1), fx, fh + 0.7, fz); }
}

export type ParkParams = { seed: number; glow: number };
export const PARK_DEFAULTS: ParkParams = { seed: 6, glow: 0 };

export function buildPark(scene: THREE.Scene, P: ParkParams) {
  const root = new THREE.Group(); scene.add(root); const r = rng(P.seed);
  const { canvas, ctx } = makeCanvas(256); ctx.fillStyle = "#4f9a2c"; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 24; i++) { const x = r() * 256, y = r() * 256, rad = 50 + r() * 100, gr = ctx.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, r() < 0.5 ? "rgba(255,255,140,0.16)" : "rgba(10,60,10,0.2)"); gr.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = gr; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  scatterStrokes(canvas, r, 3000, "#7cc043", [5, 16], [1, 2], [0.25, 0.7]); scatterStrokes(canvas, r, 2400, "#2f6a1c", [5, 14], [1, 2.4], [0.2, 0.5]);
  const ground = box(root, 900, 0.2, 900, mat("#ffffff", 1, bump(toTexture(canvas, [45, 45]), 0.5)), 0, -0.1, 0); ground.receiveShadow = true;
  // winding stone path
  for (let i = 0; i < 40; i++) { const t = i / 39, x = Math.sin(t * 5) * 9 + (t - 0.5) * 6, z = 16 - t * 46; box(root, 4.4 + (i % 2) * 0.4, 0.2, 2.4, mat(i % 3 ? "#b9b5ac" : "#a9a69e", 0.95), x, 0.1, z, Math.cos(t * 5) * 0.5); }
  // pond with lily pads and a ring of stones
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.12, 40), mat("#4a8aa8", 0.08, { metalness: 0.35 })); pond.position.set(-18, 0.08, -12); pond.scale.z = 0.7; pond.receiveShadow = true; root.add(pond);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, s = box(root, 1.2 + r() * 0.8, 0.7, 1.2 + r() * 0.8, mat("#8a867e", 0.95), -18 + Math.cos(a) * 9.6, 0.3, -12 + Math.sin(a) * 6.9, a); void s; }
  for (let i = 0; i < 9; i++) { const pad = new THREE.Mesh(new THREE.CircleGeometry(0.7, 12), mat("#3f7a2c", 0.9, { side: THREE.DoubleSide })); pad.rotation.x = -Math.PI / 2; pad.position.set(-18 + (r() - 0.5) * 12, 0.16, -12 + (r() - 0.5) * 7); root.add(pad); }
  // playground: swing set, slide, seesaw, sandbox
  const sx = 18, sz = -6, red = mat("#c43d3d", 0.6, { metalness: 0.2 }), steel = mat("#8a8e94", 0.4, { metalness: 0.7 });
  for (const dx of [-4, 4]) for (const dz of [-1.6, 1.6]) { const leg = cyl(root, 0.18, 0.18, 9.4, red, sx + dx, 4.5, sz + dz * 0.6, 8); leg.rotation.z = Math.sign(dx) * 0.0; leg.rotation.x = dz * 0.12; }
  cyl(root, 0.2, 0.2, 9, red, sx, 9, sz, 8).rotation.z = Math.PI / 2;
  for (const dx of [-2, 2]) { for (const cx of [-0.7, 0.7]) cyl(root, 0.03, 0.03, 6.2, steel, sx + dx + cx, 5.8, sz, 4); box(root, 1.9, 0.18, 0.9, mat("#2f4a8a", 0.8), sx + dx, 2.6, sz); }
  box(root, 3, 0.25, 4, mat("#c9a24a", 0.8), sx - 6, 5.6, sz - 11); for (const px of [-1.3, 1.3]) for (const pz of [-1.8, 1.8]) cyl(root, 0.18, 0.18, 5.6, red, sx - 6 + px, 2.8, sz - 11 + pz, 8);
  const ramp = box(root, 2.4, 0.25, 8.5, mat("#2f8a6a", 0.5, { metalness: 0.2 }), sx - 6, 2.7, sz - 5.6); ramp.rotation.x = 0.55; box(root, 0.3, 1.2, 8, steel, sx - 7.1, 3.3, sz - 5.6).rotation.x = 0.55; box(root, 0.3, 1.2, 8, steel, sx - 4.9, 3.3, sz - 5.6).rotation.x = 0.55;
  box(root, 6, 0.2, 6, mat("#e8d6a0", 1), sx + 6, 0.1, sz + 8); for (const [bx, bz] of [[-3, 0], [3, 0], [0, -3], [0, 3]] as const) box(root, bz ? 6.4 : 0.5, 0.9, bz ? 0.5 : 6.4, mat("#8a6240", 0.8), sx + 6 + bx, 0.45, sz + 8 + bz);
  box(root, 7, 0.3, 1, mat("#c9a24a", 0.7), sx + 2, 1.6, sz + 16).rotation.z = 0.12; cyl(root, 0.35, 0.5, 1.6, steel, sx + 2, 0.8, sz + 16, 8);
  // benches, lamps, trees, flower beds, picnic table, hills
  prop.bench(root, -6, 9, Math.PI, "#7a5232"); prop.bench(root, 12, 12, Math.PI - 0.3, "#3f5a4a"); prop.lamppost(root, -9, 6, P.glow, 9); prop.lamppost(root, 7, 4, P.glow, 9);
  for (const [tx, tz, s] of [[-34, -8, 1.3], [-26, -26, 1.2], [4, -30, 1.4], [30, -22, 1.2], [38, -4, 1.3], [-4, -18, 1.1], [24, 6, 1.0], [-40, 12, 1.2]] as const) {
    const g = new THREE.Group(); g.position.set(tx, 0, tz); g.scale.setScalar(s); root.add(g); cyl(g, 0.55, 0.95, 7.5, mat("#5a4030", 1), 0, 3.75, 0, 10);
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2.8, 1), mat("#27501c", 1)); c.position.set((r() - 0.5) * 4, 9.5 + r() * 2.5, (r() - 0.5) * 4); c.castShadow = true; g.add(c); }
    for (let i = 0; i < 7; i++) foliage(g, (r() - 0.5) * 7, 9.2 + r() * 3.6, (r() - 0.5) * 7, 3.7, 90, 100 + i + Math.floor(tx + tz), ["#ffffff", "#e8ffcf", "#cfe8b4"], 0.85);
  }
  prop.planter(root, -12, 14, 5, undefined, 21); prop.planter(root, 2, 15, 5, ["#f08ab4", "#ffffff", "#a56be0"], 22); prop.planter(root, 14, 17, 4, ["#f6c445", "#e84a5f"], 23);
  box(root, 5.6, 0.3, 2.4, mat("#9a7448", 0.8), -26, 2.7, 4); box(root, 5.6, 0.2, 1, mat("#9a7448", 0.8), -26, 1.6, 2.4); box(root, 5.6, 0.2, 1, mat("#9a7448", 0.8), -26, 1.6, 5.6);
  for (const lx of [-28.5, -23.5]) { box(root, 0.3, 2.7, 0.3, mat("#7a5a38", 0.8), lx, 1.35, 4); }
  const far = new THREE.Group(); root.add(far); const forest = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mat("#ffffff", 1), 700), hc = new THREE.Color(), fm = new THREE.Matrix4(); let fi = 0;
  for (let i = 0; i < 4; i++) { const cx = -210 + i * 140, cz = -270 - (i % 2) * 40, rx = 150, rz = 70, ry = 70 + (i % 2) * 26; const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), mat("#6f9a50", 1)); h.position.set(cx, -22, cz); h.scale.set(rx, ry, rz); far.add(h);
    for (let j = 0; j < 175 && fi < 700; j++, fi++) { const a = r() * 6.283, rho = Math.sqrt(r()) * 0.92, x = cx + Math.cos(a) * rho * rx, zz = cz + Math.sin(a) * rho * rz, y = -22 + ry * Math.sqrt(Math.max(0, 1 - rho * rho)), s = 4 + r() * 4.5; fm.compose(new THREE.Vector3(x, y - 1, zz), new THREE.Quaternion(), new THREE.Vector3(s, s * (1.1 + r() * 0.5), s)); forest.setMatrixAt(fi, fm); forest.setColorAt(fi, hc.setHSL(0.27 + r() * 0.05, 0.45 + r() * 0.15, 0.2 + r() * 0.13)); } }
  forest.count = fi; far.add(forest); void glowMat;
}
