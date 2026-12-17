// SET: suburb (v2). A sunny American street: mown lawn with fine tall-grass tufts and daisies, stepping stones, houses with brick bases,
// shingle roofs, shutters, porches with steps and railings, flower beds, trees, hedges, mailboxes, a lamp post, pavement, road and a
// distant neighbourhood. Ground is y = 0; houses face +Z (towards a camera that looks along -Z). Nothing overlaps: houses sit on a fixed
// pitch wider than the widest house, trees stand in the gaps. Fake contact shadows ground everything.
import * as THREE from "three";
import { rng } from "../core/rng";
import { cyl } from "./kit";
import { makeCanvas, scatterStrokes, toTexture } from "../tex/textures";
import { addSuburbDetail, asphaltTex, DRIVEWAYS, pavementTex } from "./suburbPlus";
import { bump, daisies, foliage } from "./kit";
import { roundedBox } from "../avatar/rounded";

export type SuburbParams = {
  seed: number;
  lawn: { colorA: string; colorB: string; blades: number; area: [number, number, number, number]; flowers: number; carpet?: number };
  houses: { z: number; x0: number; x1: number; count: number; colors: string[]; shutters: string[]; brick: string; roof: string };
  path: { x: number; z0: number; z1: number } | null;
  /** [x, z, radius] circles kept free of tall grass (under characters, pedestals) */
  clear: [number, number, number][];
  /** [x, z, scale] trees; the defaults stand in the gaps between houses and at the far sides */
  trees: [number, number, number][];
  road: boolean;
  fence: boolean;
  /** 0..1 window glow (evening and night looks) */
  glow: number;
};
export const SUBURB_DEFAULTS: SuburbParams = {
  seed: 5,
  lawn: { colorA: "#4f9a2c", colorB: "#7cc043", blades: 15000, area: [-34, -14, 34, 10], flowers: 110 },
  houses: { z: -26, x0: -40, x1: 40, count: 4, colors: ["#7f9f7a", "#8fa8c4", "#d9d0b0", "#9db58a"], shutters: ["#2f4a3a", "#2c3e5a", "#6a2f2a", "#3a3a44"], brick: "#9b4b3b", roof: "#6e625c" },
  path: { x: 9, z0: 12, z1: -14 },
  clear: [],
  trees: [[-20, -23, 1], [0, -24, 1.15], [20, -23, 1], [-46, -12, 1.25], [46, -14, 1.15], [-34, -3, 1.05], [36, -5, 1.1]],
  road: true,
  fence: false,
  glow: 0,
};

const std = (color: string, rough = 0.92, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...o });
const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
};

const grassCanvas = (p: SuburbParams, seed: number) => {
  const { canvas, ctx } = makeCanvas(512), r = rng(seed);
  ctx.fillStyle = p.lawn.colorA; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { // big soft patches so the lawn is not one flat colour
    const x = r() * 512, y = r() * 512, rad = 60 + r() * 120, gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() < 0.5 ? "rgba(255,255,140,0.16)" : "rgba(10,60,10,0.2)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gr; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  scatterStrokes(canvas, r, 3200, p.lawn.colorB, [5, 16], [1, 2.2], [0.25, 0.7]);
  scatterStrokes(canvas, r, 2600, "#2f6a1c", [5, 14], [1, 2.4], [0.2, 0.55]);
  scatterStrokes(canvas, r, 900, "#b4de62", [4, 10], [1, 1.8], [0.2, 0.5]);
  return canvas;
};
const brickCanvas = (brick: string, seed: number) => {
  const { canvas, ctx } = makeCanvas(256), r = rng(seed), rows = 16, h = 256 / rows, w = 256 / 6;
  ctx.fillStyle = "#cfc6b8"; ctx.fillRect(0, 0, 256, 256);
  const base = new THREE.Color(brick), c = new THREE.Color();
  for (let row = 0; row < rows; row++) for (let i = -1; i < 7; i++) {
    c.copy(base).multiplyScalar(0.82 + r() * 0.36); ctx.fillStyle = "#" + c.getHexString();
    ctx.fillRect(i * w + (row % 2 ? w / 2 : 0) + 1.5, row * h + 1.5, w - 3, h - 3);
  }
  return canvas;
};
const sidingCanvas = () => {
  const { canvas, ctx } = makeCanvas(128);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) { ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(0, i * 16 + 13, 128, 3); ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.fillRect(0, i * 16, 128, 2); }
  return canvas;
};
const shingleCanvas = (seed: number) => {
  const { canvas, ctx } = makeCanvas(256), r = rng(seed);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 12; row++) for (let i = -1; i < 9; i++) {
    const v = 200 + r() * 55; ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(i * 32 + (row % 2 ? 16 : 0) + 1, row * 21.3 + 1, 30, 19);
  }
  return canvas;
};
const leafCanvas = (seed: number) => {
  const { canvas, ctx } = makeCanvas(256), r = rng(seed);
  ctx.fillStyle = "#4a8c32"; ctx.fillRect(0, 0, 256, 256);
  for (const [c, n] of [["#2f6a22", 700], ["#66a843", 600], ["#3a7a2a", 500]] as const) for (let i = 0; i < n; i++) { ctx.fillStyle = c; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(r() * 256, r() * 256, 4 + r() * 6, 2 + r() * 3, r() * 6, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1; return canvas;
};
const blobTex = (() => { let t: THREE.Texture | null = null; return () => t ??= (() => { const { canvas, ctx } = makeCanvas(128), g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, "rgba(0,0,0,0.5)"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(canvas); tx.colorSpace = THREE.SRGBColorSpace; return tx; })(); })();
/** soft dark disc on the ground: fake contact shadow / ambient occlusion */
const blob = (parent: THREE.Object3D, x: number, z: number, rx: number, rz: number, op = 1) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, opacity: op, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, z); m.renderOrder = 2; parent.add(m);
};

const house = (parent: THREE.Object3D, x: number, z: number, w: number, siding: string, shutter: string, P: SuburbParams, r: () => number) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const d = 15, brickH = 3.6, wallH = 6.4, front = d / 2, white = std("#f1eee8", 0.8), dx = -w * 0.06;
  const brickMat = std("#ffffff", 0.95, bump(toTexture(brickCanvas(P.houses.brick, 3), [Math.round(w / 5), 1]), 1.6));
  const sideMat = std(siding, 0.9, bump(toTexture(sidingCanvas(), [Math.round(w / 3), 3]), 1.4));
  box(w, brickH, d, brickMat, 0, brickH / 2, 0, g);
  box(w, wallH, d, sideMat, 0, brickH + wallH / 2, 0, g);
  box(w + 0.3, 0.25, d + 0.3, std("#e6e1d6", 0.9), 0, brickH, 0, g); // sill line between brick and siding
  // gable roof with shingles and a ridge cap
  const rh = 6.5, sh = new THREE.Shape(); sh.moveTo(-w / 2 - 1.2, 0); sh.lineTo(w / 2 + 1.2, 0); sh.lineTo(0, rh); sh.closePath();
  const roofMat = std(P.houses.roof, 0.85, bump(toTexture(shingleCanvas(7), [Math.round(w / 3), 2]), 1.5));
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d + 2.4, bevelEnabled: false }), roofMat);
  roof.position.set(0, brickH + wallH, -d / 2 - 1.2); roof.castShadow = roof.receiveShadow = true; g.add(roof);
  // white fascia boards along the roof edges and the eave line
  const ang = Math.atan2(rh, w / 2 + 1.2), rl = Math.hypot(w / 2 + 1.2, rh);
  for (const sx of [-1, 1]) { const fb = box(rl, 0.45, 0.32, white, sx * ((w / 2 + 1.2) / 2), brickH + wallH + rh / 2, front + 1.3, g); fb.rotation.z = -sx * ang; }
  box(w + 2.6, 0.45, 0.34, white, 0, brickH + wallH + 0.1, front + 1.3, g);
  box(1.9, 4.6, 1.9, std(P.houses.brick, 0.95, { map: toTexture(brickCanvas(P.houses.brick, 4), [1, 2]) }), w * 0.3, brickH + wallH + 3.2, -2, g);
  box(2.3, 0.3, 2.3, std("#9a948a", 0.9), w * 0.3, brickH + wallH + 5.6, -2, g); // chimney cap
  // porch: floor, steps, columns, railing, flat roof
  const pw = w * 0.62, px = dx;
  box(pw, 0.7, 5.2, std("#b8b2a6", 0.9), px, 0.35, front + 2.6, g);
  box(3.4, 0.35, 1.4, std("#c4beb2", 0.9), dx, 0.18, front + 5.9, g);
  box(3.6, 0.3, 1.2, std("#bdb7ab", 0.9), dx, 0.15, front + 5.8, g);
  box(pw + 0.8, 0.6, 5.6, white, px, 5.6, front + 2.7, g);
  for (const sx of [-1, 1]) for (const sz of [0, 1]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 4.9, 16), white);
    c.position.set(px + sx * (pw / 2 - 0.6), 0.7 + 2.45, front + 0.7 + sz * 3.9); c.castShadow = true; g.add(c);
  }
  for (const sx of [-1, 1]) { // railing on both sides of the steps
    const rx0 = px + sx * 2.2, rx1 = px + sx * (pw / 2 - 0.6), cx = (rx0 + rx1) / 2, len = Math.abs(rx1 - rx0);
    box(len, 0.16, 0.18, white, cx, 2.0, front + 4.6, g);
    for (let i = 0; i <= Math.round(len / 0.7); i++) box(0.12, 1.3, 0.12, white, rx0 + (sx * i * len) / Math.round(len / 0.7), 1.35, front + 4.6, g);
  }
  box(3.3, 5.4, 0.2, white, dx, 3.4, front + 0.05, g);
  box(2.6, 4.9, 0.3, std("#a8382a", 0.7), dx, 3.15, front + 0.2, g);
  box(2.0, 1.6, 0.05, std("#8d2c20", 0.7), dx, 4.2, front + 0.38, g);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), std("#d9b44a", 0.3, { metalness: 0.6 })); knob.position.set(dx + 0.9, 3.0, front + 0.42); g.add(knob);
  box(2.8, 0.1, 1.2, std("#6b5a3c", 1), dx, 0.76, front + 0.8, g); // doormat
  const glass = std("#8cb9de", 0.2, { metalness: 0.1, emissive: new THREE.Color("#ffd98a"), emissiveIntensity: P.glow * 1.1 });
  for (const wx of [-w * 0.34, w * 0.26]) for (const wy of [2.4, 8.2]) {
    if (wy < 4 && Math.abs(wx - dx) < 3) continue;
    box(3.2, 3.8, 0.2, white, wx, wy + 0.8, front + 0.05, g);
    box(2.6, 3.2, 0.3, glass, wx, wy + 0.8, front + 0.2, g);
    box(0.1, 3.2, 0.34, white, wx, wy + 0.8, front + 0.22, g); box(2.6, 0.1, 0.34, white, wx, wy + 0.8, front + 0.22, g); // window bars
    for (const sx of [-1, 1]) box(0.8, 3.8, 0.16, std(shutter, 0.85), wx + sx * 2.1, wy + 0.8, front + 0.1, g);
    box(3.6, 0.3, 0.55, white, wx, wy - 1.25, front + 0.3, g); // sill
  }
  // flower bed along the brick and shrubs by the porch
  box(w * 0.34, 0.3, 1.2, std("#4a3524", 1), -w * 0.34, 0.15, front + 0.8, g);
  const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 6, 5), std("#ffffff", 0.8), 18), m4 = new THREE.Matrix4(), cols = ["#e84a5f", "#f6c445", "#f08ab4", "#ffffff", "#a56be0"];
  for (let i = 0; i < 18; i++) { m4.makeTranslation(-w * 0.34 + (r() - 0.5) * w * 0.3, 0.45 + r() * 0.25, front + 0.8 + (r() - 0.5) * 0.9); fl.setMatrixAt(i, m4); fl.setColorAt(i, new THREE.Color(cols[Math.floor(r() * cols.length)])); }
  g.add(fl);
  for (const sx of [-1, 1]) {
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), std("#2f5f22", 1)); core.position.set(dx + sx * (pw / 2 + 1.8), 1.0, front + 1.4); core.scale.y = 0.8; core.castShadow = true; g.add(core);
    foliage(g, dx + sx * (pw / 2 + 1.8), 1.2, front + 1.4, 1.7, 55, 40 + sx + Math.floor(x), ["#ffffff", "#e6ffd0", "#d6f0bc"], 0.7);
    blob(parent, x + dx + sx * (pw / 2 + 1.8), z + front + 1.4, 2.6, 2.4, 0.7);
  }
  blob(parent, x, z + front + 1, w / 2 + 2, 4.5, 0.55);
};

const tree = (parent: THREE.Object3D, x: number, z: number, s: number, r: () => number) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 7.5, 10), std("#5a4030", 1)); trunk.position.y = 3.75; trunk.castShadow = true; g.add(trunk);
  for (const sx of [-1, 1]) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.35, 3, 6), std("#5a4030", 1)); br.position.set(sx * 1.1, 7.4, 0); br.rotation.z = -sx * 0.7; br.castShadow = true; g.add(br); }
  // a dark inner mass for depth, then six leafy clusters of cards around it
  for (let i = 0; i < 3; i++) { const core = new THREE.Mesh(new THREE.IcosahedronGeometry(2.8, 1), std("#27501c", 1)); core.position.set((r() - 0.5) * 4, 9.5 + r() * 2.5, (r() - 0.5) * 4); core.castShadow = true; g.add(core); }
  for (let i = 0; i < 7; i++) foliage(g, (r() - 0.5) * 7, 9.2 + r() * 3.6, (r() - 0.5) * 7, 3.7, 90, 100 + i + Math.floor(x * 3 + z), ["#ffffff", "#e8ffcf", "#cfe8b4"], 0.85);
  blob(parent, x, z, 6.5 * s, 6.5 * s, 0.6);
};

export function buildSuburb(scene: THREE.Scene, P: SuburbParams) {
  const r = rng(P.seed), root = new THREE.Group(); scene.add(root);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), std("#ffffff", 1, bump(toTexture(grassCanvas(P, P.seed), [45, 45]), 0.5)));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
  // fine tall grass: bent two-part blades, darker at the root
  const bg = new THREE.BufferGeometry();
  bg.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.03, 0, 0, 0.03, 0, 0, -0.024, 0.55, 0.03, 0.024, 0.55, 0.03, 0.04, 1, 0.14]), 3));
  bg.setAttribute("color", new THREE.BufferAttribute(new Float32Array([0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1.1, 1.1, 1.1]), 3));
  bg.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4]); bg.computeVertexNormals();
  const [ax0, az0, ax1, az1] = P.lawn.area, blades: THREE.Matrix4[] = [], cols: THREE.Color[] = [];
  const free = (x: number, z: number) => !P.clear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr) && !(P.path && Math.abs(x - P.path.x) < 2.3 && z < P.path.z0 && z > P.path.z1) && !DRIVEWAYS.some((d) => Math.abs(x - d) < 3.6);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0, tries = 0; i < P.lawn.blades && tries < P.lawn.blades; tries++) {
    const cx = ax0 + r() * (ax1 - ax0), cz = az0 + r() * (az1 - az0);
    for (let k = 0; k < 9 && i < P.lawn.blades; k++) {
      const x = cx + (r() - 0.5) * 1.3, z = cz + (r() - 0.5) * 1.3;
      if (!free(x, z)) continue;
      const h = 0.45 + r() * 0.95;
      e.set(0, r() * Math.PI * 2, 0); q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1 + r() * 0.6, h, 1 + r() * 0.8));
      blades.push(m4.clone()); cols.push(new THREE.Color().setHSL(0.235 + r() * 0.05, 0.62, 0.3 + r() * 0.17)); i++;
    }
  }
  const bm = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), blades.length);
  blades.forEach((m, i) => { bm.setMatrixAt(i, m); bm.setColorAt(i, cols[i]); });
  bm.receiveShadow = true; root.add(bm);
  // a dense carpet of short fine blades where the action happens, so close shots never show bare, flat ground
  const carpet: THREE.Matrix4[] = [], ccols: THREE.Color[] = [], cN = P.lawn.carpet ?? 16000;
  for (let i = 0, tries = 0; i < cN && tries < cN * 3; tries++) {
    const x = -13 + r() * 26, z = -10 + r() * 20; if (!free(x, z)) continue;
    e.set(0, r() * Math.PI * 2, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(0.8 + r() * 0.5, 0.16 + r() * 0.32, 1));
    carpet.push(m4.clone()); ccols.push(new THREE.Color().setHSL(0.23 + r() * 0.05, 0.6, 0.26 + r() * 0.17)); i++;
  }
  const cm = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), carpet.length);
  carpet.forEach((m, i) => { cm.setMatrixAt(i, m); cm.setColorAt(i, ccols[i]); }); cm.receiveShadow = true; root.add(cm);
  daisies(root, [ax0, az0, ax1, az1], P.lawn.flowers, (x, z) => !free(x, z), P.seed + 4);
  // clipped hedges along the pavement at both ends of the street (the middle stays open for the action)
  const hedgeMat = std("#ffffff", 1, bump(toTexture(leafCanvas(5), [8, 1]), 1.2));
  for (const [hx0, hx1] of [[-34, -24], [24, 34]]) { const m = new THREE.Mesh(roundedBox(hx1 - hx0, 2.4, 1.8, 0.6), hedgeMat); m.position.set((hx0 + hx1) / 2, 1.2, 9.7); m.castShadow = m.receiveShadow = true; root.add(m); }
  if (P.path) for (let z = P.path.z0, i = 0; z > P.path.z1; z -= 2.6, i++) {
    box(3.4 + (i % 2) * 0.3, 0.22, 2.1, std(i % 3 ? "#b9b5ac" : "#a9a69e", 0.95), P.path.x + (r() - 0.5) * 0.4, 0.11, z, root).rotation.y = (r() - 0.5) * 0.08;
  }
  // houses: fixed pitch wider than any house, so none overlap
  const { z, x0, x1, count, colors, shutters } = P.houses, pitch = (x1 - x0) / count;
  for (let i = 0; i < count; i++) house(root, x0 + pitch * (i + 0.5), z, Math.min(14 + r() * 2.5, pitch - 4), colors[i % colors.length], shutters[i % shutters.length], P, r);
  for (const [tx, tz, ts] of P.trees) tree(root, tx, tz, ts, r);
  // pavement, kerb, road, mailboxes, a lamp post
  box(900, 0.3, 4, std("#ffffff", 0.95, bump(pavementTex(), 0.8)), 0, 0.15, 13.5, root); box(900, 0.34, 0.35, std("#a8a6a0", 0.95), 0, 0.17, 15.6, root);
  if (P.road) {
    box(900, 0.1, 30, std("#ffffff", 0.95, bump(asphaltTex(), 1.2)), 0, 0.05, 31, root);
    for (let x = -100; x < 100; x += 8) box(3.4, 0.02, 0.35, std("#e8d36a", 0.9), x, 0.11, 31, root);
    for (const zz of [17.4, 44.6]) box(900, 0.02, 0.25, std("#f2f0e8", 0.9), 0, 0.11, zz, root);
    for (const mx of [-12, 26]) cyl(root, 1.1, 1.1, 0.04, std("#3a3a3e", 0.6), mx, 0.12, 24, 18);
  }
  addSuburbDetail(root, P.glow);
  for (const mx of [-16, 4, 24]) { box(0.2, 2.2, 0.2, std("#4a3a2a", 1), mx, 1.1, 11.6, root); box(0.9, 0.7, 1.4, std("#2d3a5a", 0.6), mx, 2.4, 11.6, root); }
  const lampX = -6; box(0.3, 8, 0.3, std("#2a2a30", 0.6), lampX, 4, 12.2, root);
  box(1.3, 0.9, 1.3, std("#fff2c0", 0.4, { emissive: new THREE.Color("#ffe9a0"), emissiveIntensity: 0.25 + P.glow * 2 }), lampX, 8.3, 12.2, root);
  if (P.fence) for (let x = -34; x < 34; x += 0.9) if (Math.abs(x - (P.path?.x ?? 99)) > 2.2) box(0.22, 1.8, 0.1, std("#f4f2ec", 0.8), x, 0.9, 9.2, root);
  // far neighbourhood: tree blobs, small houses and hills
  const far = new THREE.Group(); root.add(far);
  for (let i = 0; i < 46; i++) {
    const x = -170 + r() * 340, zz = -75 - r() * 70;
    if (i % 3) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(7 + r() * 6, 1), std("#2f6a22", 1)); b.position.set(x, 6, zz); b.scale.y = 1.2; far.add(b); }
    else { box(14, 10, 12, std(colors[i % colors.length], 1), x, 5, zz, far); const rf = new THREE.Mesh(new THREE.ConeGeometry(11, 5, 4), std(P.houses.roof, 1)); rf.position.set(x, 12.5, zz); rf.rotation.y = Math.PI / 4; far.add(rf); }
  }
  // wooded hills: big grassy swells with a few hundred tree blobs sitting on their slopes
  const forest = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std("#ffffff", 1), 900), hc = new THREE.Color(), fm = new THREE.Matrix4();
  let fi = 0;
  for (let i = 0; i < 4; i++) {
    const cx = -210 + i * 140, cz = -290 - (i % 2) * 40, rx = 150, rz = 70, ry = 70 + (i % 2) * 26;
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), std("#6f9a50", 1)); h.position.set(cx, -22, cz); h.scale.set(rx, ry, rz); far.add(h);
    for (let j = 0; j < 220 && fi < 900; j++, fi++) {
      const a = r() * 6.283, rho = Math.sqrt(r()) * 0.92, x = cx + Math.cos(a) * rho * rx, zz = cz + Math.sin(a) * rho * rz, y = -22 + ry * Math.sqrt(Math.max(0, 1 - rho * rho)), s = 4 + r() * 4.5;
      fm.compose(new THREE.Vector3(x, y - 1, zz), new THREE.Quaternion(), new THREE.Vector3(s, s * (1.1 + r() * 0.5), s)); forest.setMatrixAt(fi, fm);
      forest.setColorAt(fi, hc.setHSL(0.27 + r() * 0.05, 0.45 + r() * 0.15, 0.2 + r() * 0.13));
    }
  }
  forest.count = fi; forest.castShadow = false; far.add(forest);
}
