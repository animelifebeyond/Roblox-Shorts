// Interior furniture and decor for rooms: every piece stands on the floor (y = 0) at (x, z) and is turned by ry radians.
import * as THREE from "three";
import { rng } from "../core/rng";
import { makeCanvas } from "../tex/textures";
import { box, cyl, foliage, glowMat, mat, tex } from "./kit";

const grp = (p: THREE.Object3D, x: number, z: number, ry: number) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); return g; };
const fab = (color: string) => mat(color, 1);

export const sofa = (p: THREE.Object3D, x: number, z: number, ry = 0, color = "#5a7aa8", w = 8) => {
  const g = grp(p, x, z, ry), f = fab(color), dark = mat("#2a2a30", 0.7);
  box(g, w, 1.1, 3.2, f, 0, 1.2, 0); box(g, w, 2.4, 0.9, f, 0, 2.6, -1.15); for (const sx of [-1, 1]) box(g, 0.9, 1.9, 3.2, f, sx * (w / 2 - 0.45), 1.9, 0);
  const n = 3, cw = (w - 1.8) / n; for (let i = 0; i < n; i++) { box(g, cw - 0.08, 0.7, 2.5, fab(color), -((n - 1) / 2) * cw + i * cw, 2.05, 0.3); box(g, cw - 0.2, 1.8, 0.7, fab(color), -((n - 1) / 2) * cw + i * cw, 3.0, -0.75).rotation.x = -0.18; }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.3, 0.6, 0.3, dark, sx * (w / 2 - 0.3), 0.3, sz * 1.3);
  box(g, 1.2, 1.2, 0.5, fab("#e6c46a"), -w / 2 + 1.7, 2.9, 0.2).rotation.z = 0.3;
  return g;
};
export const armchair = (p: THREE.Object3D, x: number, z: number, ry = 0, color = "#a8553a") => sofa(p, x, z, ry, color, 3.8);
export const coffeeTable = (p: THREE.Object3D, x: number, z: number, ry = 0) => {
  const g = grp(p, x, z, ry), wood = mat("#ffffff", 0.7, { map: tex.planks("#8a5a36", 31, [1, 1]) });
  box(g, 5, 0.3, 2.6, wood, 0, 1.6, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.3, 1.5, 0.3, wood, sx * 2.2, 0.75, sz * 1.0);
  box(g, 4.4, 0.12, 2, wood, 0, 0.7, 0);
  box(g, 1.2, 0.18, 0.9, mat("#a8383a", 0.8), -1.2, 1.84, 0.2); box(g, 1.1, 0.15, 0.8, mat("#2f6a5a", 0.8), -1.2, 2.0, 0.2);
  cyl(g, 0.3, 0.26, 0.45, mat("#f4f1ea", 0.4), 1.1, 1.97, -0.3, 12); return g;
};
export const tvUnit = (p: THREE.Object3D, x: number, z: number, ry = 0, w = 9) => {
  const g = grp(p, x, z, ry), wood = mat("#ffffff", 0.7, { map: tex.planks("#6a4a30", 33, [2, 1]) });
  box(g, w, 1.8, 1.8, wood, 0, 0.9, 0); box(g, 0.1, 1.5, 0.1, mat("#1a1a1c", 0.5), 0, 0.9, 0.92);
  box(g, w * 0.62, 3.6, 0.3, mat("#0e0e12", 0.3), 0, 4.0, -0.2); box(g, w * 0.62 - 0.3, 3.3, 0.06, glowMat("#6aa0ff", 0.55), 0, 4.0, -0.02); box(g, 1.6, 0.3, 0.8, mat("#1a1a1c", 0.5), 0, 2.0, 0);
  for (const sx of [-1, 1]) { box(g, 0.9, 3.4, 0.9, mat("#26262c", 0.6), sx * (w / 2 + 0.2), 1.7, 0); }
  return g;
};
export const bookshelf = (p: THREE.Object3D, x: number, z: number, ry = 0, w = 6, h = 9, seed = 3) => {
  const g = grp(p, x, z, ry), wood = mat("#ffffff", 0.75, { map: tex.planks("#7a5232", 35, [1, 2]) }), r = rng(seed);
  box(g, 0.35, h, 1.5, wood, -w / 2, h / 2, 0); box(g, 0.35, h, 1.5, wood, w / 2, h / 2, 0); box(g, w, h, 0.2, wood, 0, h / 2, -0.65);
  const rows = Math.floor(h / 1.9), colors = ["#a8383a", "#2f5f8a", "#d9b44a", "#2f6a4a", "#7a4a7a", "#e8e4d8", "#c4602a"];
  for (let i = 0; i <= rows; i++) { const y = i * (h / rows); box(g, w, 0.28, 1.5, wood, 0, y + 0.14, 0); if (i === rows) break;
    let bx = -w / 2 + 0.5; while (bx < w / 2 - 0.5) { const bw = 0.22 + r() * 0.25, bh = 1.1 + r() * 0.6; if (r() < 0.12) { bx += 0.5; continue; } box(g, bw, bh, 1.0, mat(colors[Math.floor(r() * colors.length)], 0.85), bx + bw / 2, y + 0.28 + bh / 2, 0.05); bx += bw + 0.03; } }
  return g;
};
export const rug = (p: THREE.Object3D, x: number, z: number, w = 12, d = 8, color = "#a8553a", border = "#e6dcc8") => {
  const { canvas, ctx } = makeCanvas(256); ctx.fillStyle = border; ctx.fillRect(0, 0, 256, 256); ctx.fillStyle = color; ctx.fillRect(16, 16, 224, 224); ctx.strokeStyle = border; ctx.lineWidth = 4;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(128, 30 + i * 6); ctx.lineTo(226 - i * 6, 128); ctx.lineTo(128, 226 - i * 6); ctx.lineTo(30 + i * 6, 128); ctx.closePath(); ctx.stroke(); }
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), mat("#ffffff", 1, { map: t })); m.position.set(x, 0.06, z); m.receiveShadow = true; p.add(m); return m;
};
export const floorLamp = (p: THREE.Object3D, x: number, z: number, glow = 1) => {
  const g = grp(p, x, z, 0), d = mat("#2a2a30", 0.5, { metalness: 0.4 }); cyl(g, 0.6, 0.7, 0.2, d, 0, 0.1, 0, 14); cyl(g, 0.08, 0.08, 7, d, 0, 3.6, 0, 6);
  const sh = cyl(g, 0.9, 1.5, 1.6, mat("#f4e6c8", 0.9, { emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0.5 * glow, side: THREE.DoubleSide }), 0, 7.4, 0, 16); sh.castShadow = false; return g;
};
export const plant = (p: THREE.Object3D, x: number, z: number, s = 1, seed = 5) => {
  const g = grp(p, x, z, 0); g.scale.setScalar(s); cyl(g, 0.9, 0.65, 1.3, mat("#c4602a", 0.8), 0, 0.65, 0, 12); cyl(g, 0.8, 0.8, 0.12, mat("#3a2818", 1), 0, 1.28, 0, 12);
  cyl(g, 0.06, 0.1, 2.2, mat("#4a6a2a", 1), 0, 2.2, 0, 5); foliage(g, 0, 3.6, 0, 1.5, 38, seed, ["#ffffff", "#d6f0bc"], 1.1); return g;
};
export const picture = (p: THREE.Object3D, x: number, y: number, z: number, w = 3, h = 2.2, ry = 0, seed = 1) => {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); const r = rng(seed), { canvas, ctx } = makeCanvas(128);
  const gr = ctx.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, ["#6aa0d8", "#e89a5a", "#8a6ad8"][seed % 3]); gr.addColorStop(1, ["#2f6a4a", "#5a3a6a", "#2a4a6a"][seed % 3]); ctx.fillStyle = gr; ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.2})`; ctx.beginPath(); ctx.arc(r() * 128, r() * 128, 10 + r() * 24, 0, 7); ctx.fill(); }
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace;
  box(g, w + 0.4, h + 0.4, 0.18, mat("#2a1c12", 0.6), 0, 0, 0); box(g, w, h, 0.2, mat("#ffffff", 0.7, { map: t }), 0, 0, 0.02); return g;
};
export const curtains = (p: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, ry = 0, color = "#c4a888") => {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); const m = fab(color);
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) box(g, w * 0.11, h, 0.35, fab(i % 2 ? color : "#b89878"), sx * (w * 0.37 + (i - 1.5) * w * 0.045), 0, i % 2 ? 0.1 : 0);
  cyl(g, 0.12, 0.12, w * 1.15, mat("#3a2a1c", 0.5), 0, h / 2 + 0.3, 0.2, 8).rotation.z = Math.PI / 2; void m; return g;
};
export const bed = (p: THREE.Object3D, x: number, z: number, ry = 0, blanket = "#5a8a9a") => {
  const g = grp(p, x, z, ry), wood = mat("#ffffff", 0.7, { map: tex.planks("#6a4a30", 37, [2, 1]) });
  box(g, 6.4, 1.2, 8.6, wood, 0, 0.9, 0); box(g, 6, 1.0, 8.2, fab("#f4f1ea"), 0, 1.9, 0.1); box(g, 6.2, 0.9, 5.4, fab(blanket), 0, 2.45, 1.4); box(g, 6.2, 0.3, 1.2, fab("#f4f1ea"), 0, 2.95, -0.7);
  box(g, 6.6, 4.6, 0.5, wood, 0, 2.6, -4.5); for (const sx of [-1.5, 1.5]) box(g, 2.3, 0.7, 1.3, fab("#ffffff"), sx, 2.7, -3.2).rotation.x = -0.12;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.4, 0.5, 0.4, wood, sx * 3, 0.25, sz * 4); return g;
};
export const nightstand = (p: THREE.Object3D, x: number, z: number, ry = 0) => {
  const g = grp(p, x, z, ry), wood = mat("#ffffff", 0.7, { map: tex.planks("#6a4a30", 39, [1, 1]) }); box(g, 2.2, 2.2, 2, wood, 0, 1.1, 0); box(g, 1.8, 0.7, 0.1, mat("#4a3220", 0.7), 0, 1.5, 1.02); box(g, 0.4, 0.12, 0.1, mat("#d9b44a", 0.3), 0, 1.5, 1.1);
  cyl(g, 0.45, 0.55, 0.25, mat("#2a2a30", 0.5), 0, 2.32, 0, 10); cyl(g, 0.7, 0.9, 0.9, mat("#f4e6c8", 0.9, { emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0.5, side: THREE.DoubleSide }), 0, 3.0, 0, 12); return g;
};
export const wardrobe = (p: THREE.Object3D, x: number, z: number, ry = 0) => {
  const g = grp(p, x, z, ry), wood = mat("#ffffff", 0.7, { map: tex.planks("#8a6240", 41, [1, 2]) }); box(g, 6.2, 9.4, 2.4, wood, 0, 4.7, 0);
  for (const sx of [-1, 1]) { box(g, 2.9, 8.6, 0.12, mat("#9a7048", 0.7), sx * 1.5, 4.7, 1.22); box(g, 0.14, 1.2, 0.14, mat("#d9b44a", 0.3), sx * 0.3, 4.6, 1.34); } return g;
};
export const desk = (p: THREE.Object3D, x: number, z: number, ry = 0) => {
  const g = grp(p, x, z, ry), wood = mat("#ffffff", 0.7, { map: tex.planks("#b08a5a", 43, [1, 1]) }), dark = mat("#26262c", 0.5);
  box(g, 6.4, 0.28, 2.8, wood, 0, 3.0, 0); for (const sx of [-1, 1]) box(g, 0.3, 3, 2.6, wood, sx * 3, 1.5, 0); box(g, 2.2, 1.7, 0.15, dark, 0.4, 4.3, -0.5); box(g, 2.0, 1.5, 0.05, glowMat("#8ab4ff", 0.5), 0.4, 4.3, -0.4); box(g, 0.2, 0.9, 0.2, dark, 0.4, 3.5, -0.5);
  box(g, 1.7, 0.1, 0.7, mat("#c8c8d0", 0.5), 0.2, 3.1, 0.6); const ch = grp(g, 0, 2.6, 0); box(ch, 2, 0.3, 2, fab("#3a3a44"), 0, 2, 0); box(ch, 2, 2.2, 0.3, fab("#3a3a44"), 0, 3.3, 1); cyl(ch, 0.12, 0.12, 1.8, dark, 0, 1, 0, 6); return g;
};
