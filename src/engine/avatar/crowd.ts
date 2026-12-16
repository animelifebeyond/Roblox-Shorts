// Instanced crowds: hundreds of simplified avatars (two legs, torso, two arms, head with a drawn face, hair cap) in a
// few draw calls. Members stand, cheer, walk or run; walkers really travel across the ground and wrap around inside
// the crowd's rectangle. Every member has a face (grouped by skin and expression) and blinks.
// Everything is a function of (frame, seed).
import * as THREE from "three";
import { hash01, rng } from "../core/rng";
import { headGeometry } from "./build";
import { headTexture } from "./outfits";

export const PALETTES: Record<string, { shirts: string[]; legs: string[]; flag: string }> = {
  fire: { shirts: ["#b3262a", "#f2d31c", "#1c1a1a", "#7a1218", "#8e1622", "#efe9e2", "#c0502a"], legs: ["#2b2726", "#5a3a22", "#3a3d44", "#7a3d22"], flag: "#c8201c" },
  water: { shirts: ["#35b890", "#178a86", "#7ad0e0", "#f2f2f2", "#6a3f9c", "#a8c9a8", "#2a6aa8"], legs: ["#2b2726", "#0a359c", "#577586", "#6c6768"], flag: "#1f7a70" },
  // everyday modern clothes for towns, streets and parks
  town: { shirts: ["#e8554e", "#3f8fd2", "#f2c14e", "#4fb286", "#f4f4f2", "#8a6bd1", "#f08ab4", "#2c3e5a", "#d9833a"], legs: ["#2f4a7a", "#3a3a44", "#6b5a44", "#8a8a90", "#1c1c20"], flag: "#e8554e" },
  // warm, muted village colours
  cozy: { shirts: ["#a8553a", "#d9b44a", "#6b8a5a", "#c9b08a", "#7a5a7a", "#e6dcc8", "#4a6a8a"], legs: ["#4a3a2e", "#5a4a3a", "#3a3a40", "#6a5a48"], flag: "#a8553a" },
};
const SKINS = ["#e8c6a2", "#d7a07c", "#c98f66", "#8a5a3a", "#f0d2b4", "#4a2c22"];
const HAIRS = ["#17120f", "#3a2418", "#7a3a22", "#c9a878", "#e3cf7a", "#c4201a", "#6a6e74"];
/** the faces a crowd wears, by mood */
export const MOODS: Record<string, string[]> = {
  calm: ["happyArcs", "neutralTalk", "dotSmile", "blank", "bigHappy"],
  worried: ["worried", "blank", "nervous", "neutralTalk"],
  panic: ["scream", "worried", "hollowShock", "nervous", "scream"],
  cheer: ["bigHappy", "laugh", "happyArcs", "bigHappy"],
  stunned: ["blank", "hollowShock", "blank", "worried"],
};

export type CrowdSpec = {
  palette: "fire" | "water" | "town" | "cozy";
  count: number;
  /** ground rectangle [x0, z0, x1, z1] */
  area: [number, number, number, number];
  /** degrees; 0 faces +Z */
  facing?: number;
  /** fraction that cheer (arms-up loop), and fraction carrying spears */
  cheer?: number;
  spears?: number;
  seed?: number;
  /** which faces the members wear (default calm; cheer > 0.4 defaults to cheer) */
  mood?: string;
  /** fraction that walk (0..1). Walkers use their own lanes (3.4 studs apart, 4.6+ studs between neighbours) along walkDir (degrees,
   *  default = facing), alternate lanes go the other way if bothWays, and loop round at the ends of the rectangle (keep the ends off screen) */
  walk?: number;
  walkDir?: number;
  bothWays?: boolean;
  /** studs per frame (walk 0.2, run 0.42) and running pose */
  speed?: number;
  run?: boolean;
  /** ground point [x, z] the crowd pays attention to: bodies and heads turn towards it */
  focus?: [number, number];
  /** fraction of standing members that stand in chatting pairs (default 0.3) */
  pairs?: number;
  /** minimum distance between standing members (default 2.9 studs) */
  sep?: number;
  /** [x, z, radius] circles kept empty (filled automatically with the shot's characters) */
  avoid?: [number, number, number][];
};

const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export const buildCrowd = (spec: CrowdSpec) => {
  const seed = spec.seed ?? 1, r = rng(seed), pal = PALETTES[spec.palette];
  const g = new THREE.Group();
  const [x0, z0, x1, z1] = spec.area, W = Math.max(0.01, x1 - x0), D = Math.max(0.01, z1 - z0);
  const avoid = spec.avoid ?? [], sep = spec.sep ?? 2.9;
  const baseYaw = ((spec.facing ?? 0) * Math.PI) / 180, walkYaw = ((spec.walkDir ?? spec.facing ?? 0) * Math.PI) / 180;
  const speed = spec.speed ?? (spec.run ? 0.42 : 0.2), stride = spec.run ? 6.5 : 4.6;
  const faces = MOODS[spec.mood ?? ((spec.cheer ?? 0) > 0.4 ? "cheer" : "calm")] ?? MOODS.calm;

  type Who = {
    x: number; z: number; yaw: number; kind: "walk" | "cheer" | "talk" | "look" | "point" | "idle"; role: number; partner: number;
    lane: number; s0: number; phase: number; rate: number; spear: boolean; skin: number; face: number; slot: number; i: number;
  };
  const who: Who[] = [];
  const mkWho = (o: Partial<Who>): Who => ({ x: 0, z: 0, yaw: baseYaw, kind: "idle", role: 0, partner: -1, lane: 0, s0: 0, phase: r() * 12, rate: 0.8 + r() * 0.45,
    spear: r() < (spec.spears ?? 0), skin: Math.floor(r() * SKINS.length), face: Math.floor(r() * faces.length), slot: 0, i: 0, ...o });

  // ---- walkers: one lane each, never two walkers closer than a lane gap
  const alongX = Math.abs(Math.sin(walkYaw)) > Math.abs(Math.cos(walkYaw));
  const L = alongX ? W : D, P = alongX ? D : W, a0 = alongX ? x0 : z0, p0 = alongX ? z0 : x0;
  const dirSign = (alongX ? Math.sign(Math.sin(walkYaw)) : Math.sign(Math.cos(walkYaw))) || 1;
  // as few lanes as the walkers need, laid along the far edge of the rectangle so standing people keep the rest of the ground
  const maxLanes = Math.max(1, Math.floor(Math.max(0, P - 2.4) / 3.4) + 1);
  const perLane = Math.max(1, Math.floor(L / 4.6));
  const wantWalk = Math.round(spec.count * (spec.walk ?? 0));
  const need = wantWalk > 0 ? Math.min(maxLanes, Math.ceil(wantWalk / perLane)) : 0;
  const lanes: { p: number; sign: number; speed: number }[] = [];
  for (let j = 0; j < maxLanes && lanes.length < need; j++) {
    const p = Math.max(p0 + 0.6, p0 + P - 1.2 - j * 3.4), pc = (a: [number, number, number]) => (alongX ? a[1] : a[0]);
    if (avoid.some((a) => Math.abs(p - pc(a)) < a[2] + 1.3)) continue;
    lanes.push({ p, sign: dirSign * (spec.bothWays && lanes.length % 2 ? -1 : 1), speed: speed * (0.9 + 0.2 * hash01(j, seed)) });
  }
  const nWalk = lanes.length ? Math.min(wantWalk, lanes.length * perLane) : 0;
  const laneCount = lanes.map((_, j) => Math.floor(nWalk / lanes.length) + (j < nWalk % lanes.length ? 1 : 0));
  const used = lanes.filter((_, j) => laneCount[j] > 0);   // only lanes that really carry walkers keep ground free
  const usedCount = laneCount.filter((k) => k > 0);
  lanes.length = 0; lanes.push(...used);
  lanes.forEach((_ln, j) => {
    const k = usedCount[j], gap = L / Math.max(1, k), off = r() * gap;
    for (let m = 0; m < k; m++) who.push(mkWho({ kind: "walk", lane: j, s0: off + m * gap + (r() - 0.5) * gap * 0.2, phase: r() * 6.28 }));
  });

  // ---- standing members: placed by dart throwing so nobody stands inside anybody else, a lane, or a character
  const stand: [number, number][] = [];
  const okPoint = (x: number, z: number, extra: [number, number][] = []) => {
    if (x < x0 || x > x1 || z < z0 || z > z1) return false;
    if (avoid.some((a) => Math.hypot(x - a[0], z - a[1]) < a[2] + 1.2)) return false;
    if (lanes.some((ln) => Math.abs((alongX ? z : x) - ln.p) < 2.7)) return false;
    return stand.concat(extra).every((q) => Math.hypot(x - q[0], z - q[1]) >= sep);
  };
  const face = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);
  const standN = spec.count - nWalk, pairFrac = spec.pairs ?? 0.3;
  let placed = 0, guard = 0;
  while (placed < standN && guard++ < standN * 60) {
    const wantPair = standN - placed >= 2 && r() < pairFrac;
    const x = x0 + r() * W, z = z0 + r() * D;
    if (wantPair) {
      const ang = r() * Math.PI, ax = Math.cos(ang) * 1.45, az = Math.sin(ang) * 1.45, A: [number, number] = [x - ax, z - az], B: [number, number] = [x + ax, z + az];
      if (!okPoint(A[0], A[1], [B]) || !okPoint(B[0], B[1], [A])) continue;
      const ia = who.length;
      who.push(mkWho({ x: A[0], z: A[1], kind: "talk", role: 0, partner: ia + 1, yaw: face(A[0], A[1], B[0], B[1]) }));
      who.push(mkWho({ x: B[0], z: B[1], kind: "talk", role: 1, partner: ia, yaw: face(B[0], B[1], A[0], A[1]) }));
      stand.push(A, B); placed += 2;
    } else {
      if (!okPoint(x, z)) continue;
      const q = r(), kind: Who["kind"] = r() < (spec.cheer ?? 0.15) ? "cheer" : q < 0.14 ? "point" : q < 0.5 ? "look" : "idle";
      const yaw = spec.focus && r() < 0.75 ? face(x, z, spec.focus[0], spec.focus[1]) + (r() - 0.5) * 0.4 : baseYaw + (r() - 0.5) * 0.6;
      who.push(mkWho({ x, z, kind, yaw })); stand.push([x, z]); placed++;
    }
  }
  who.forEach((w, i) => (w.i = i));
  const n = who.length;
  const m = (roughness = 0.85) => new THREE.MeshStandardMaterial({ roughness });
  const mk = (geo: THREE.BufferGeometry, count = n) => {
    const im = new THREE.InstancedMesh(geo, m(), Math.max(1, count));
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    g.add(im);
    return im;
  };
  const leg = () => new THREE.BoxGeometry(0.975, 2, 1).translate(0, -1, 0); // pivot at the hip
  const legL = mk(leg()), legR = mk(leg()), torso = mk(new THREE.BoxGeometry(2, 2, 1));
  const armL = mk(new THREE.BoxGeometry(1, 2, 1).translate(0.5, -1, 0)), armR = mk(new THREE.BoxGeometry(1, 2, 1).translate(-0.5, -1, 0));
  const hair = mk(new THREE.SphereGeometry(0.68, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1));
  const c = new THREE.Color();
  who.forEach((w, i) => {
    const shirt = pal.shirts[Math.floor(r() * pal.shirts.length)], legc = pal.legs[Math.floor(r() * pal.legs.length)];
    torso.setColorAt(i, c.set(shirt)); armL.setColorAt(i, c.set(shirt)); armR.setColorAt(i, c.set(shirt));
    legL.setColorAt(i, c.set(legc)); legR.setColorAt(i, c.set(legc));
    hair.setColorAt(i, c.set(HAIRS[Math.floor(r() * HAIRS.length)]));
  });
  // heads: one instanced mesh per (skin, face), so every member has a drawn face and the group can blink
  const groups = new Map<string, { im: THREE.InstancedMesh; mat: THREE.MeshStandardMaterial; skin: string; face: string; k: number }>();
  const tally = new Map<string, number>();
  for (const w of who) { const key = w.skin + ":" + w.face; w.slot = tally.get(key) ?? 0; tally.set(key, w.slot + 1); }
  let gi = 0;
  for (const [key, count] of tally) {
    const [s, f] = key.split(":").map(Number), mat = new THREE.MeshStandardMaterial({ roughness: 0.7, map: headTexture(SKINS[s], faces[f]) });
    const im = new THREE.InstancedMesh(headGeometry(), mat, count);
    im.castShadow = true; im.frustumCulled = false; g.add(im);
    groups.set(key, { im, mat, skin: SKINS[s], face: faces[f], k: gi++ });
  }
  // spears: pole + square flag, standing beside the carrier
  const carriers = who.filter((w) => w.spear && w.kind !== "walk");
  if (carriers.length) {
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.09, 8.5, 6).translate(0, 4.25, 0), new THREE.MeshStandardMaterial({ color: "#6a4a32", roughness: 0.8 }), carriers.length);
    const flags = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 0.9, 0.05).translate(0.7, 7.7, 0), new THREE.MeshStandardMaterial({ color: pal.flag, roughness: 0.8 }), carriers.length);
    const tips = new THREE.InstancedMesh(new THREE.ConeGeometry(0.2, 0.8, 5).translate(0, 8.9, 0), new THREE.MeshStandardMaterial({ color: "#2a2422", roughness: 0.5 }), carriers.length);
    const M = new THREE.Matrix4();
    carriers.forEach((w, k) => {
      M.makeRotationY(w.yaw).setPosition(w.x + Math.cos(w.yaw) * 1.6, 0, w.z - Math.sin(w.yaw) * 1.6);
      poles.setMatrixAt(k, M); flags.setMatrixAt(k, M); tips.setMatrixAt(k, M);
    });
    for (const im of [poles, flags, tips]) { im.castShadow = true; im.frustumCulled = false; g.add(im); }
  }

  const base = new THREE.Matrix4(), local = new THREE.Matrix4(), rot = new THREE.Matrix4(), out = new THREE.Matrix4();
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), vp = new THREE.Vector3(), vs = new THREE.Vector3(), AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0);
  const put = (im: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rx = 0) => {
    local.makeTranslation(x, y, z);
    if (rx) local.multiply(rot.makeRotationX(rx));
    im.setMatrixAt(i, out.multiplyMatrices(base, local));
  };
  /** head and hair turn about the neck (ry), nod (rx), and the hair sits dy above the head origin */
  const putHead = (im: THREE.InstancedMesh, i: number, dy: number, ry: number, rx: number) => {
    local.makeTranslation(0, 3.96, 0).multiply(rot.makeRotationY(ry)).multiply(rot.makeRotationX(rx)).multiply(rot.makeTranslation(0, dy, 0));
    im.setMatrixAt(i, out.multiplyMatrices(base, local));
  };
  const pos: [number, number][] = who.map((w) => [w.x, w.z]);
  const TAU = Math.PI * 2;
  const update = (f: number) => {
    const t = f / 30;
    for (const w of who) {
      let up = 0, upR = 0, bob = 0, swing = 0, x = w.x, z = w.z, yaw = w.yaw, hy = 0, hx = 0, sc = 1, lean = 0;
      const ph = w.phase;
      if (w.kind === "walk") {
        const ln = lanes[w.lane], u = (((w.s0 + ln.sign * ln.speed * f) % L) + L) % L;
        if (alongX) { x = a0 + u; z = ln.p + 0.22 * Math.sin(ph + t * 0.7); } else { z = a0 + u; x = ln.p + 0.22 * Math.sin(ph + t * 0.7); }
        yaw = alongX ? (ln.sign > 0 ? Math.PI / 2 : -Math.PI / 2) : ln.sign > 0 ? 0 : Math.PI;
        yaw += 0.06 * Math.sin(ph + t * 1.3);
        const dist = ln.speed * f * Math.abs(ln.sign) + ph * 3, cyc = (dist / stride) * TAU;
        swing = Math.sin(cyc) * (spec.run ? 0.96 : 0.61); bob = 0.08 * Math.abs(Math.sin(cyc));
        up = spec.run ? -0.7 : -swing * 0.85; upR = spec.run ? -0.7 : swing * 0.85;
        hy = 0.25 * Math.sin(ph + t * 0.9); hx = 0.05 * Math.sin(cyc * 2);
        sc = smooth(Math.min(u, L - u) / 2.4); if (spec.run) lean = 0.42;
      } else if (w.kind === "cheer") {
        const k = ((f * w.rate + ph) / 12) * TAU;
        up = (162 + 12 * Math.sin(k)) * (Math.PI / 180); upR = up * 0.93;
        bob = 0.15 * Math.abs(Math.sin(k)); hx = -0.18;
      } else {
        // breathing and weight shifting for everyone who stands
        bob = 0.025 * Math.sin(TAU * 0.27 * t + ph); yaw += 0.035 * Math.sin(TAU * 0.09 * t + ph * 1.7);
        up = 0.05 + 0.05 * Math.sin(TAU * 0.2 * t + ph); upR = 0.05 + 0.05 * Math.sin(TAU * 0.2 * t + ph + 1.3);
        hy = 0.3 * Math.sin(TAU * 0.07 * t + ph) + 0.12 * Math.sin(TAU * 0.19 * t + ph * 2.1);
        if (w.kind === "look") hy = 0.85 * Math.sin(TAU * 0.09 * t + ph) * Math.sin(TAU * 0.05 * t + ph * 0.6 + 1);
        if (w.kind === "point" && spec.focus) {
          const aim = face(w.x, w.z, spec.focus[0], spec.focus[1]) - yaw; hy = Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(aim), Math.cos(aim))));
          upR = 1.5 + 0.04 * Math.sin(t * 5 + ph);
        }
        if (w.kind === "talk") {
          const period = 3.2 + hash01(w.i, seed) * 2.2, talking = (Math.floor((t + w.phase) / period) % 2) === w.role;
          if (talking) { upR = 0.7 + 0.45 * Math.sin(TAU * 1.1 * t + ph); up = 0.25 + 0.2 * Math.sin(TAU * 0.8 * t + ph + 2); hx = 0.07 * Math.sin(TAU * 2.2 * t + ph); hy = 0.18 * Math.sin(TAU * 0.5 * t + ph); }
          else { hx = 0.09 * Math.max(0, Math.sin(TAU * 0.6 * t + ph)); hy = 0.1 * Math.sin(TAU * 0.3 * t + ph); }
        }
      }
      qa.setFromAxisAngle(AY, yaw); if (lean) { qb.setFromAxisAngle(AX, lean); qa.multiply(qb); }
      base.compose(vp.set(x, bob * sc, z), qa, vs.set(sc, sc, sc));
      put(legL, w.i, 0.5, 2, 0, -swing); put(legR, w.i, -0.5, 2, 0, swing);
      put(torso, w.i, 0, 3, 0);
      put(armL, w.i, 1, 4, 0, -up); put(armR, w.i, -1, 4, 0, -upR);
      putHead(hair, w.i, 0.76, hy, hx);
      putHead(groups.get(w.skin + ":" + w.face)!.im, w.slot, 0, hy, hx);
      pos[w.i][0] = x; pos[w.i][1] = z;
    }
    for (const im of [legL, legR, torso, armL, armR, hair]) im.instanceMatrix.needsUpdate = true;
    const k = Math.ceil(f);
    for (const grp of groups.values()) {
      grp.im.instanceMatrix.needsUpdate = true;
      // each face group blinks on its own schedule: 3 frames shut about every 2.5 to 4 seconds
      const period = 75 + Math.floor(hash01(grp.k * 13 + 5, seed) * 45), off = Math.floor(hash01(grp.k * 7 + 1, seed) * period);
      const blink = ((k + off) % period) < 3;
      const map = headTexture(grp.skin, grp.face, blink ? { blink: true } : undefined);
      if (grp.mat.map !== map) { grp.mat.map = map; grp.mat.needsUpdate = true; }
    }
  };
  update(0);
  return { object: g, update, /** ground positions after the last update, for collision checks */ positions: () => pos.map((p) => [p[0], p[1]] as [number, number]) };
};
