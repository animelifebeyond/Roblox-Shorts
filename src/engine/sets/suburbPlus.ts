// Extra realism for the suburb set: textured asphalt and pavement, driveways with parked cars, utility poles with sagging wires,
// bins, a basketball hoop, a hydrant, a street sign, chalk drawings, door wreaths and house numbers.
import * as THREE from "three";
import { rng } from "../core/rng";
import { makeCanvas, scatterStrokes, toTexture } from "../tex/textures";
import { box, bump, cyl, glowMat, mat, prop } from "./kit";

export const asphaltTex = () => {
  const { canvas, ctx } = makeCanvas(256), r = rng(21);
  ctx.fillStyle = "#4b4e54"; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 14; i++) { ctx.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.07)"; ctx.fillRect(r() * 256, r() * 256, 40 + r() * 90, 30 + r() * 80); }
  scatterStrokes(canvas, r, 2500, "#8a8d94", [1, 3], [1, 2], [0.1, 0.4]); scatterStrokes(canvas, r, 2000, "#1c1d20", [1, 3], [1, 2], [0.15, 0.5]);
  ctx.strokeStyle = "rgba(10,10,12,0.7)"; ctx.lineWidth = 1.4;
  for (let c = 0; c < 4; c++) { let x = r() * 256, y = r() * 256; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.4) * 22; y += (r() - 0.5) * 18; ctx.lineTo(x, y); } ctx.stroke(); }
  return toTexture(canvas, [60, 4]);
};
export const pavementTex = () => {
  const { canvas, ctx } = makeCanvas(128), r = rng(22);
  ctx.fillStyle = "#c4c2bb"; ctx.fillRect(0, 0, 128, 128);
  scatterStrokes(canvas, r, 700, "#8a8780", [1, 3], [1, 2], [0.1, 0.3]); scatterStrokes(canvas, r, 400, "#f2f0ea", [1, 3], [1, 2], [0.1, 0.3]);
  ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.fillRect(0, 0, 128, 3); ctx.fillRect(0, 0, 3, 128); ctx.fillStyle = "rgba(255,255,255,0.3)"; ctx.fillRect(0, 3, 128, 1.5);
  return toTexture(canvas, [225, 1]);
};
const concreteTex = () => { const { canvas, ctx } = makeCanvas(128), r = rng(23); ctx.fillStyle = "#b9b6ae"; ctx.fillRect(0, 0, 128, 128); scatterStrokes(canvas, r, 600, "#7a7872", [1, 3], [1, 2], [0.1, 0.3]); ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.fillRect(0, 62, 128, 3); return toTexture(canvas, [2, 8]); };

const chalkTex = () => {
  const { canvas, ctx } = makeCanvas(256); ctx.clearRect(0, 0, 256, 256); ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.8)"; for (let i = 0; i < 6; i++) { ctx.strokeRect(96, 16 + i * 36, 64, 34); } ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.font = "bold 22px sans-serif"; ctx.textAlign = "center"; for (let i = 0; i < 6; i++) ctx.fillText(String(6 - i), 128, 42 + i * 36);
  ctx.strokeStyle = "rgba(255,214,70,0.85)"; ctx.beginPath(); ctx.arc(30, 40, 14, 0, 7); ctx.stroke(); for (let a = 0; a < 8; a++) { ctx.beginPath(); ctx.moveTo(30 + Math.cos(a * 0.785) * 20, 40 + Math.sin(a * 0.785) * 20); ctx.lineTo(30 + Math.cos(a * 0.785) * 30, 40 + Math.sin(a * 0.785) * 30); ctx.stroke(); }
  ctx.strokeStyle = "rgba(255,120,170,0.85)"; ctx.beginPath(); ctx.moveTo(215, 190); ctx.bezierCurveTo(180, 150, 220, 130, 215, 160); ctx.bezierCurveTo(210, 130, 250, 150, 215, 190); ctx.stroke();
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; return t;
};

export const car = (p: THREE.Object3D, x: number, z: number, ry: number, color: string, glow = 0) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const body = mat(color, 0.35, { metalness: 0.35 }), glass = mat("#1d2a38", 0.1, { metalness: 0.4 }), dark = mat("#1c1c20", 0.7);
  box(g, 4.2, 1.1, 9, body, 0, 1.2, 0); box(g, 3.6, 0.9, 4.4, body, 0, 2.2, -0.5); box(g, 3.7, 0.62, 3.9, glass, 0, 2.28, -0.5); box(g, 3.5, 0.12, 3.6, body, 0, 2.74, -0.5);
  box(g, 4.3, 0.5, 0.5, dark, 0, 0.9, 4.45); box(g, 4.3, 0.5, 0.5, dark, 0, 0.9, -4.45);
  for (const sx of [-1, 1]) { box(g, 0.8, 0.3, 0.15, glowMat("#fff2c0", 0.8 + glow * 3), sx * 1.5, 1.45, 4.55); box(g, 0.8, 0.3, 0.15, glowMat("#ff2a2a", 0.5 + glow * 1.5), sx * 1.5, 1.45, -4.55); }
  box(g, 1.1, 0.4, 0.1, mat("#f4f4f2", 0.5), 0, 1.0, -4.55);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const tire = cyl(g, 0.78, 0.78, 0.55, dark, sx * 2.05, 0.78, sz * 2.8, 18); tire.rotation.z = Math.PI / 2;
    const hub = cyl(g, 0.42, 0.42, 0.58, mat("#b8bcc4", 0.3, { metalness: 0.7 }), sx * 2.05, 0.78, sz * 2.8, 12); hub.rotation.z = Math.PI / 2;
  }
};

const pole = (p: THREE.Object3D, x: number, z: number) => {
  const wood = mat("#5a4636", 0.95); cyl(p, 0.4, 0.55, 23, wood, x, 11.5, z, 8); box(p, 8, 0.45, 0.45, wood, x, 21, z); box(p, 5.6, 0.4, 0.4, wood, x, 18.2, z);
  for (const sx of [-3.4, -1.2, 1.2, 3.4]) cyl(p, 0.14, 0.14, 0.6, mat("#3a6a66", 0.4), x + sx, 21.5, z, 6);
  const tr = cyl(p, 0.9, 0.9, 2.4, mat("#6a6e74", 0.5, { metalness: 0.4 }), x + 1.4, 16, z - 0.9, 12); void tr;
};
const wires = (p: THREE.Object3D, xs: number[], z: number) => {
  const m = mat("#16161a", 0.6);
  for (let i = 0; i + 1 < xs.length; i++) for (const [dx, y] of [[-3.4, 21.5], [-1.2, 21.5], [1.2, 21.5], [3.4, 21.5], [-2.4, 18.8], [2.4, 18.8]] as const) {
    const pts: THREE.Vector3[] = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(new THREE.Vector3(xs[i] + dx + (xs[i + 1] - xs[i]) * t, y - Math.sin(t * Math.PI) * 1.6, z)); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.045, 4), m); tube.castShadow = true; p.add(tube);
  }
};
const bin = (p: THREE.Object3D, x: number, z: number, color: string) => { box(p, 1.9, 3, 1.7, mat(color, 0.7), x, 1.6, z); box(p, 2.05, 0.3, 1.85, mat(color, 0.7).clone(), x, 3.2, z); box(p, 1.9, 0.12, 0.2, mat("#1a1a1a", 0.8), x, 3.0, z + 0.9); for (const sx of [-1, 1]) { const w = cyl(p, 0.3, 0.3, 0.2, mat("#1a1a1a", 0.8), x + sx * 0.8, 0.3, z - 0.7, 10); w.rotation.z = Math.PI / 2; } };

/** driveway slab centres (x) so the lawn grass can keep clear of them */
export const DRIVEWAYS = [-20, 20];
export function addSuburbDetail(root: THREE.Group, glow: number) {
  const r = rng(31);
  // driveways with parked cars
  for (const [i, x] of DRIVEWAYS.entries()) {
    box(root, 5.6, 0.2, 27, mat("#ffffff", 0.95, { map: concreteTex() }), x, 0.1, -0.5);
    box(root, 5.6, 0.34, 0.4, mat("#a8a6a0", 0.95), x, 0.17, 13.1);
    car(root, x + (r() - 0.5) * 0.5, 4 - i * 1.5, (r() - 0.5) * 0.06, ["#b3262a", "#2a5fb0", "#e8e4d8", "#2f6a4a"][i * 2 + (r() < 0.5 ? 0 : 1)], glow);
    bin(root, x + (i ? -3.6 : 3.6), -8, i ? "#2f6a4a" : "#2a5fb0"); bin(root, x + (i ? -3.6 : 3.6), -10.2, "#3a3a40");
  }
  // basketball hoop beside the right driveway
  cyl(root, 0.22, 0.28, 11, mat("#2a2a30", 0.5), 23.2, 5.5, 7, 8); box(root, 5, 3.4, 0.18, mat("#f4f4f2", 0.6), 23.2, 10.6, 5.4); box(root, 1.9, 1.4, 0.2, mat("#c43d3d", 0.6), 23.2, 10.2, 5.28);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 6, 18), mat("#e8602a", 0.4)); rim.rotation.x = Math.PI / 2; rim.position.set(23.2, 9.3, 4.4); root.add(rim); box(root, 0.14, 0.14, 1.2, mat("#2a2a30", 0.5), 23.2, 9.3, 5.1);
  // utility poles and wires along the street side
  const px = [-60, -30, 0, 30, 60].map((x) => x + 14);
  for (const x of px) pole(root, x, 15.4); wires(root, px, 15.4);
  // street furniture
  cyl(root, 0.5, 0.6, 1.2, mat("#c43d3d", 0.5), -9, 0.6, 12.4, 10); cyl(root, 0.65, 0.65, 0.3, mat("#c43d3d", 0.5), -9, 1.35, 12.4, 10); cyl(root, 0.3, 0.3, 0.5, mat("#c43d3d", 0.5), -9, 1.75, 12.4, 8);
  box(root, 0.2, 9, 0.2, mat("#3a3a40", 0.5), -15, 4.5, 12.6); prop.sign(root, -15, 9.2, 12.6, "ELM ST", 4.6, 1.1, "#1f6a3a", "#f4f4f2");
  prop.lamppost(root, 14, 12.4, glow, 9);
  // chalk drawings on the pavement and small things lying around
  const ch = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: chalkTex(), transparent: true, depthWrite: false })); ch.rotation.x = -Math.PI / 2; ch.position.set(-6, 0.32, 13.6); ch.renderOrder = 3; root.add(ch);
  prop.clutter(root, [-34, 9.5, 34, 12], 60, ["#8a6a3a", "#6a7a3a", "#a8553a", "#c9b08a"], 5, 0.18);   // fallen leaves on the pavement edge
  prop.clutter(root, [-34, -12, 34, 9], 40, ["#8a6a3a", "#a8553a", "#d9b44a"], 6, 0.16);            // leaves on the lawn
}
