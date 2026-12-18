// SET: room. A furnished home interior (living room or bedroom), open towards +Z where the camera stands.
// Back wall at z = -depth/2, left wall (with the window) at x = -width/2, right wall at x = +width/2. Floor y = 0.
import * as THREE from "three";
import { rng } from "../core/rng";
import { makeCanvas } from "../tex/textures";
import { armchair, bed, bookshelf, coffeeTable, curtains, desk, floorLamp, nightstand, picture, plant, rug, sofa, tvUnit, wardrobe } from "./furniture";
import { box, bump, mat, prop, tex } from "./kit";

export type RoomParams = { style: "living" | "bedroom"; width: number; depth: number; height: number; wall: string; floor: string; trim: string; sofa: string; accent: string; glow: number; seed: number };
export const ROOM_DEFAULTS: RoomParams = { style: "living", width: 34, depth: 26, height: 13, wall: "#d9cdb8", floor: "#a8794a", trim: "#f1eee8", sofa: "#5a7aa8", accent: "#a8553a", glow: 0, seed: 3 };

export function buildRoom(scene: THREE.Scene, P: RoomParams) {
  const root = new THREE.Group(); scene.add(root);
  const W = P.width, D = P.depth, H = P.height, r = rng(P.seed);
  const wallMat = mat("#ffffff", 0.95, bump(tex.plaster(P.wall, P.seed, [W / 10, H / 10]), 0.5)), trim = mat(P.trim, 0.7);
  // floor and a rug-free border of dark wood skirting
  const floor = box(root, W + 2, 0.4, D + 2, mat("#ffffff", 0.55, bump(tex.planks(P.floor, P.seed + 1, [W / 5, D / 5]), 0.6)), 0, -0.2, 0); floor.receiveShadow = true;
  // walls: back, right, and left with a window opening
  box(root, W + 1, H, 0.5, wallMat, 0, H / 2, -D / 2 - 0.25); box(root, 0.5, H, D + 1, wallMat, W / 2 + 0.25, H / 2, 0);
  const wz = -D * 0.12, ww = 8, wh = 6.4, sill = 3.2;       // window: centre z, width, height, sill height (on the left wall)
  const lx = -W / 2 - 0.25;
  box(root, 0.5, sill, D + 1, wallMat, lx, sill / 2, 0); box(root, 0.5, H - sill - wh, D + 1, wallMat, lx, sill + wh + (H - sill - wh) / 2, 0);
  const side0 = (wz - ww / 2) - (-D / 2 - 0.5), side1 = (D / 2 + 0.5) - (wz + ww / 2);
  box(root, 0.5, wh, side0, wallMat, lx, sill + wh / 2, -D / 2 - 0.5 + side0 / 2); box(root, 0.5, wh, side1, wallMat, lx, sill + wh / 2, wz + ww / 2 + side1 / 2);
  // the view outside: a bright sky pane with a hint of trees, plus frame, bars and sill
  const { canvas, ctx } = makeCanvas(128); const g = ctx.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "#9cc8f4"); g.addColorStop(0.55, "#dff0ff"); g.addColorStop(0.62, "#7fb05a"); g.addColorStop(1, "#4f8a3a"); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 14; i++) { ctx.fillStyle = "rgba(40,100,40,0.55)"; ctx.beginPath(); ctx.arc(r() * 128, 70 + r() * 20, 10 + r() * 14, 0, 7); ctx.fill(); }
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace;
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.6, 1.6, 1.6) })); pane.rotation.y = Math.PI / 2; pane.position.set(-W / 2 - 0.3, sill + wh / 2, wz); root.add(pane);
  for (const [dy, dz, bh, bd] of [[0, 0, wh + 0.5, 0.35], [0, ww / 2, wh, 0.35], [0, -ww / 2, wh, 0.35]] as const) box(root, 0.4, bh, bd, trim, -W / 2 + 0.1, sill + wh / 2 + dy, wz + dz);
  box(root, 0.4, 0.35, ww + 0.5, trim, -W / 2 + 0.1, sill + wh, wz); box(root, 0.4, 0.35, ww + 0.5, trim, -W / 2 + 0.1, sill, wz); box(root, 0.4, wh, 0.18, trim, -W / 2 + 0.1, sill + wh / 2, wz); box(root, 0.4, 0.18, ww, trim, -W / 2 + 0.1, sill + wh / 2, wz);
  box(root, 1.2, 0.3, ww + 1.2, trim, -W / 2 + 0.7, sill - 0.2, wz);
  curtains(root, -W / 2 + 0.9, sill + wh / 2 + 0.2, wz, ww + 1.6, wh + 1.2, Math.PI / 2, P.style === "bedroom" ? "#c8b8a0" : "#b89a7a");
  // skirting boards and crown moulding
  for (const [w, d, x, z] of [[W, 0.3, 0, -D / 2 + 0.1], [0.3, D, W / 2 - 0.1, 0]] as const) { box(root, w, 0.9, d, trim, x, 0.45, z); box(root, w, 0.5, d, trim, x, H - 0.25, z); }
  box(root, 0.3, 0.9, D, trim, -W / 2 + 0.1, 0.45, 0);
  prop.door(root, W / 4, -D / 2 + 0.1, 3.2, 7, P.accent);
  const A = P.accent;
  if (P.style === "living") {
    rug(root, 0, 3, 16, 10, A); sofa(root, -1, -D / 2 + 3.4, 0, P.sofa); coffeeTable(root, -1, -0.8);
    armchair(root, -10, 1.5, 0.9, "#c9a24a"); tvUnit(root, W / 2 - 1.4, 0, -Math.PI / 2); bookshelf(root, -W / 2 + 3.6, -D / 2 + 1, 0, 6, 9.5, 4);
    floorLamp(root, 5, -D / 2 + 2, 1 + P.glow); plant(root, W / 2 - 3, -D / 2 + 2.2, 1.2, 7); plant(root, -W / 2 + 2, 7, 0.9, 8);
    picture(root, -1, 8.2, -D / 2 + 0.2, 4.6, 3, 0, 1); picture(root, -6, 8.6, -D / 2 + 0.2, 2.6, 3.4, 0, 2); picture(root, 4, 8.6, -D / 2 + 0.2, 2.6, 3.4, 0, 3);
  } else {
    rug(root, 0, 2, 15, 11, "#5a7a9a"); bed(root, -3, -D / 2 + 4.9, 0, "#5a8a9a"); nightstand(root, -8, -D / 2 + 1.3); nightstand(root, 2.2, -D / 2 + 1.3);
    wardrobe(root, W / 2 - 1.5, -4, -Math.PI / 2); desk(root, -W / 2 + 2, 8.5, Math.PI / 2); floorLamp(root, 8, -D / 2 + 1.6, 1 + P.glow); plant(root, W / 2 - 2.6, 6, 1.1, 9);
    picture(root, -3, 8.6, -D / 2 + 0.2, 5, 3, 0, 4); picture(root, 9, 7.8, -D / 2 + 0.2, 2.4, 3.2, 0, 5);
  }
}
