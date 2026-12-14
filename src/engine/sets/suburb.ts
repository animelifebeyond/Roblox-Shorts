// SET: suburb. A sunny American street: mown lawn with tall grass tufts and daisies, a stepping-stone path, brick-and-siding
// houses with porches, trees, a pavement and road, and a distant neighbourhood. Ground is y = 0; houses face +Z (towards a camera
// that looks along -Z). Written to echo the reference gnome-lawn shots; tune the numbers with the Preview workflow.
import * as THREE from "three";
import { rng } from "../core/rng";
import { makeCanvas, scatterStrokes, toTexture } from "../tex/textures";

export type SuburbParams = {
  seed: number;
  lawn: { colorA: string; colorB: string; blades: number; area: [number, number, number, number]; flowers: number };
  houses: { z: number; x0: number; x1: number; count: number; colors: string[]; brick: string; roof: string };
  path: { x: number; z0: number; z1: number } | null;
  /** [x, z, radius] circles kept free of tall grass (under characters, pedestals) */
  clear: [number, number, number][];
  trees: number;
  road: boolean;
};
export const SUBURB_DEFAULTS: SuburbParams = {
  seed: 5,
  lawn: { colorA: "#4f9a2c", colorB: "#7cc043", blades: 5200, area: [-30, -14, 30, 11], flowers: 90 },
  houses: { z: -26, x0: -34, x1: 34, count: 4, colors: ["#7f9f7a", "#8fa8c4", "#d9d0b0", "#9db58a"], brick: "#9b4b3b", roof: "#4b4a52" },
  path: { x: 7, z0: 12, z1: -17 },
  clear: [],
  trees: 6,
  road: true,
};

const std = (color: string, rough = 0.92, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...o });
const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
};

const grassCanvas = (p: SuburbParams, seed: number) => {
  const { canvas, ctx } = makeCanvas(512), r = rng(seed);
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, p.lawn.colorA); g.addColorStop(1, p.lawn.colorB);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  scatterStrokes(canvas, r, 2600, p.lawn.colorB, [5, 16], [1, 2.2], [0.25, 0.7]);
  scatterStrokes(canvas, r, 2200, "#2f6a1c", [5, 14], [1, 2.4], [0.2, 0.55]);
  scatterStrokes(canvas, r, 700, "#a8d65a", [4, 10], [1, 1.8], [0.2, 0.5]);
  return canvas;
};
const brickCanvas = (brick: string, seed: number) => {
  const { canvas, ctx } = makeCanvas(256), r = rng(seed), rows = 16, h = 256 / rows, w = 256 / 6;
  ctx.fillStyle = "#cfc6b8"; ctx.fillRect(0, 0, 256, 256);
  const base = new THREE.Color(brick), c = new THREE.Color();
  for (let row = 0; row < rows; row++) for (let i = -1; i < 7; i++) {
    c.copy(base).multiplyScalar(0.85 + r() * 0.3);
    ctx.fillStyle = "#" + c.getHexString();
    ctx.fillRect(i * w + (row % 2 ? w / 2 : 0) + 1.5, row * h + 1.5, w - 3, h - 3);
  }
  return canvas;
};
const sidingCanvas = () => {
  const { canvas, ctx } = makeCanvas(128);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) { ctx.fillStyle = "rgba(0,0,0,0.16)"; ctx.fillRect(0, i * 16 + 13, 128, 3); ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(0, i * 16, 128, 2); }
  return canvas;
};

const house = (parent: THREE.Object3D, x: number, z: number, w: number, siding: string, P: SuburbParams, r: () => number) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const d = 15, brickH = 3.6, wallH = 6.4, front = d / 2;
  const brickMat = std("#ffffff", 0.95, { map: toTexture(brickCanvas(P.houses.brick, 3), [Math.round(w / 5), 1]) });
  const sideMat = std(siding, 0.9, { map: toTexture(sidingCanvas(), [Math.round(w / 3), 3]) });
  box(w, brickH, d, brickMat, 0, brickH / 2, 0, g);
  box(w, wallH, d, sideMat, 0, brickH + wallH / 2, 0, g);
  // gable roof: triangle (x, y) extruded along z, overhanging
  const rh = 6.5, sh = new THREE.Shape(); sh.moveTo(-w / 2 - 1.2, 0); sh.lineTo(w / 2 + 1.2, 0); sh.lineTo(0, rh); sh.closePath();
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d + 2.4, bevelEnabled: false }), std(P.houses.roof, 0.85));
  roof.position.set(0, brickH + wallH, -d / 2 - 1.2); roof.castShadow = roof.receiveShadow = true; g.add(roof);
  box(1.8, 4.5, 1.8, std(P.houses.brick, 0.95), w * 0.3, brickH + wallH + 3.2, -2, g); // chimney
  // porch: floor, white columns, flat roof
  const pw = w * 0.62, white = std("#f1eee8", 0.8);
  box(pw, 0.7, 5.2, std("#b8b2a6", 0.9), -w * 0.06, 0.35, front + 2.6, g);
  box(pw + 0.8, 0.6, 5.6, white, -w * 0.06, 5.6, front + 2.7, g);
  for (const sx of [-1, 1]) for (const sz of [0, 1]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 4.9, 16), white);
    c.position.set(-w * 0.06 + sx * (pw / 2 - 0.6), 0.7 + 2.45, front + 0.7 + sz * 3.9); c.castShadow = true; g.add(c);
  }
  // door and windows on the front wall
  const dx = -w * 0.06;
  box(3.3, 5.4, 0.2, white, dx, 3.4, front + 0.05, g);
  box(2.6, 4.9, 0.3, std("#a8382a", 0.7), dx, 3.15, front + 0.2, g);
  const glass = std("#8cb9de", 0.2, { metalness: 0.1 });
  for (const wx of [-w * 0.34, w * 0.26]) for (const wy of [2.4, 8.2]) {
    if (wy < 4 && Math.abs(wx - dx) < 3) continue;
    box(3.2, 3.8, 0.2, white, wx, wy + 0.8, front + 0.05, g);
    box(2.6, 3.2, 0.3, glass, wx, wy + 0.8, front + 0.2, g);
  }
  // shrubs by the porch
  for (const sx of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 + r() * 0.5, 1), std(sx > 0 ? "#3f7a2c" : "#4d8a34", 1));
    b.position.set(dx + sx * (pw / 2 + 1.8), 1.1, front + 1.4); b.scale.y = 0.8; b.castShadow = true; g.add(b);
  }
};

const tree = (parent: THREE.Object3D, x: number, z: number, s: number, r: () => number) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 7, 10), std("#5a4030", 1)); trunk.position.y = 3.5; trunk.castShadow = true; g.add(trunk);
  const greens = ["#3d7d2a", "#4a8c32", "#2f6a22"];
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4 + r() * 1.6, 1), std(greens[i % 3], 1));
    b.position.set((r() - 0.5) * 6, 8.5 + r() * 3.5, (r() - 0.5) * 6); b.castShadow = true; g.add(b);
  }
};

export function buildSuburb(scene: THREE.Scene, P: SuburbParams) {
  const r = rng(P.seed), root = new THREE.Group(); scene.add(root);
  // ground
  const gm = std("#ffffff", 1, { map: toTexture(grassCanvas(P, P.seed), [90, 90]) });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), gm); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
  // tall grass tufts (instanced blades, darker at the root)
  const bg = new THREE.BufferGeometry();
  bg.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.13, 0, 0, 0.13, 0, 0, 0, 1, 0]), 3));
  bg.setAttribute("color", new THREE.BufferAttribute(new Float32Array([0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 1.05, 1.05, 1.05]), 3));
  bg.computeVertexNormals();
  const [ax0, az0, ax1, az1] = P.lawn.area, blades: THREE.Matrix4[] = [], cols: THREE.Color[] = [];
  const free = (x: number, z: number) => !P.clear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr) && !(P.path && Math.abs(x - P.path.x) < 2.3 && z < P.path.z0 && z > P.path.z1);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0, tries = 0; i < P.lawn.blades && tries < P.lawn.blades * 4; tries++) {
    // clumps: pick a centre, then a few blades around it
    const cx = ax0 + r() * (ax1 - ax0), cz = az0 + r() * (az1 - az0);
    for (let k = 0; k < 5 && i < P.lawn.blades; k++) {
      const x = cx + (r() - 0.5) * 1.6, z = cz + (r() - 0.5) * 1.6;
      if (!free(x, z)) continue;
      const h = 0.7 + r() * 1.7;
      e.set((r() - 0.5) * 0.5, r() * Math.PI, (r() - 0.5) * 0.45); q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1 + r() * 0.8, h, 1));
      blades.push(m4.clone()); cols.push(new THREE.Color().setHSL(0.24 + r() * 0.05, 0.6, 0.3 + r() * 0.16)); i++;
    }
  }
  const bm = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), blades.length);
  blades.forEach((m, i) => { bm.setMatrixAt(i, m); bm.setColorAt(i, cols[i]); });
  bm.castShadow = false; bm.receiveShadow = true; root.add(bm);
  // daisies
  const dg = new THREE.CircleGeometry(0.34, 7), dm = new THREE.InstancedMesh(dg, new THREE.MeshStandardMaterial({ color: "#fbfbf4", roughness: 0.9, side: THREE.DoubleSide }), P.lawn.flowers);
  for (let i = 0; i < P.lawn.flowers; i++) {
    let x = 0, z = 0; do { x = ax0 + r() * (ax1 - ax0); z = az0 + r() * (az1 - az0); } while (!free(x, z));
    m4.compose(new THREE.Vector3(x, 0.08 + r() * 0.5, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (r() - 0.5) * 0.7, 0, r() * 6)), new THREE.Vector3(1, 1, 1));
    dm.setMatrixAt(i, m4); dm.setColorAt(i, new THREE.Color(r() < 0.8 ? "#fbfbf4" : "#f7d84a"));
  }
  root.add(dm);
  // stepping stones
  if (P.path) {
    const slab = std("#b9b5ac", 0.95);
    for (let z = P.path.z0, i = 0; z > P.path.z1; z -= 2.6, i++) box(3.4 + (i % 2) * 0.3, 0.22, 2.1, std(i % 3 ? "#b9b5ac" : "#a9a69e", 0.95), P.path.x + (r() - 0.5) * 0.4, 0.11, z, root).rotation.y = (r() - 0.5) * 0.08;
    void slab;
  }
  // houses
  const { z, x0, x1, count, colors } = P.houses;
  for (let i = 0; i < count; i++) house(root, x0 + ((x1 - x0) * (i + 0.5)) / count, z, 19 + r() * 4, colors[i % colors.length], P, r);
  // trees
  for (let i = 0; i < P.trees; i++) tree(root, -38 + (76 * i) / Math.max(1, P.trees - 1) + (r() - 0.5) * 6, -12 - r() * 8, 0.85 + r() * 0.5, r);
  // pavement and road on the camera side, a hedge of distance behind the houses
  box(900, 0.3, 4, std("#c2c0ba", 0.95), 0, 0.15, 13.5, root);
  if (P.road) box(900, 0.1, 30, std("#4b4e54", 0.95), 0, 0.05, 31, root);
  const far = new THREE.Group(); root.add(far);
  for (let i = 0; i < 40; i++) {
    const x = -160 + r() * 320, zz = -70 - r() * 60;
    if (i % 3) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(7 + r() * 6, 1), std("#2f6a22", 1)); b.position.set(x, 6, zz); b.scale.y = 1.2; far.add(b); }
    else { box(14, 10, 12, std(colors[i % colors.length], 1), x, 5, zz, far); const rf = new THREE.Mesh(new THREE.ConeGeometry(11, 5, 4), std(P.houses.roof, 1)); rf.position.set(x, 12.5, zz); rf.rotation.y = Math.PI / 4; far.add(rf); }
  }
}
