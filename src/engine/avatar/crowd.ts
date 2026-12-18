// Instanced crowds: hundreds of simplified avatars (two legs, torso, two arms, head with a drawn face, hair cap) in a
// few draw calls. Members stand, cheer, walk or run; walkers really travel across the ground and wrap around inside
// the crowd's rectangle. Every member has a face (grouped by skin and expression) and blinks.
// Everything is a function of (frame, seed).
import * as THREE from "three";
import { hash01, rng } from "../core/rng";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { CharacterDef } from "../../schema/cast";
import { HAIR_STYLES } from "../../schema/cast";
import { Avatar } from "./build";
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
    lane: number; s0: number; phase: number; rate: number; spear: boolean; skin: number; face: number; slot: number; i: number; v: number; ks: number;
  };
  const who: Who[] = [];
  const mkWho = (o: Partial<Who>): Who => ({ x: 0, z: 0, yaw: baseYaw, kind: "idle", role: 0, partner: -1, lane: 0, s0: 0, phase: r() * 12, rate: 0.8 + r() * 0.45,
    spear: r() < (spec.spears ?? 0), skin: 0, face: 0, slot: 0, i: 0, v: 0, ks: 1, ...o });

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
  // ---- outfit variants: every member wears one of V complete outfits built by the same avatar code as the main characters
  // (printed hoodies, jeans, laced shoes, hair styles, glasses, backpacks...). Each variant becomes instanced meshes per body part.
  const V = Math.min(20, Math.max(6, Math.ceil(n / 2)));
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  const SHOES = ["#f4f4f2", "#2a2a2e", "#d9542c", "#4a3a2a", "#3f8fd2", "#c43d3d"];
  const mkDef = (): CharacterDef => {
    const skin = pick(SKINS), sc = pick(pal.shirts), sc2 = pick(pal.shirts), alt = sc2 === sc ? "#f4f4f2" : sc2, roll = r();
    let torso: any;
    if (roll < 0.25) torso = { kind: "hoodie", color: sc, trim: "#f4f4f2" };
    else if (roll < 0.45) torso = { kind: "graphic", color: sc, emblem: pick(["star", "heart", "bolt", "smile", "skull"] as const), emblemColor: alt };
    else if (roll < 0.6) torso = { kind: "jacket", color: sc, shirt: alt, trim: "#f2c14e" };
    else if (roll < 0.72) torso = { kind: "overalls", color: "#3a5a8a", shirt: sc };
    else if (roll < 0.82) torso = { kind: "dress", color: sc, trim: alt };
    else if (roll < 0.9) torso = { kind: "coat", color: sc, trim: "#c9a24a" };
    else torso = { kind: "plain", color: sc };
    const style = pick(HAIR_STYLES), acc: any[] = [], q = r();
    if (torso.kind === "dress") acc.push({ kind: "skirt", color: torso.color, color2: torso.trim });
    if (q < 0.2) acc.push({ kind: "glasses", color: "#1f1f24", shape: r() < 0.5 ? "round" : "square" });
    else if (q < 0.26) acc.push({ kind: "sunglasses" });
    else if (q < 0.36 && (style === "bald" || style === "buzz")) acc.push({ kind: "cap", color: pick(pal.shirts), brim: "#f4f4f2" });
    else if (q < 0.44) acc.push({ kind: "headphones", color: pick(pal.shirts) });
    if (r() < 0.2) acc.push({ kind: "backpack", color: pick(pal.shirts) });
    if (r() < 0.1) acc.push({ kind: "scarf", color: pick(pal.shirts), color2: "#f4f4f2" });
    if (r() < 0.14) acc.push({ kind: "watch", color: "#2a2a2e" });
    const face: any = { brows: r() < 0.7 ? pick(["#2a1a12", "#4a2c1a", "#1a1a1a", "#7a4a22", "#8a8a8e"]) : undefined, freckles: r() < 0.16, lashes: r() < 0.2, wrinkles: r() < 0.25 ? 0.3 + r() * 0.6 : undefined, mole: r() < 0.06, blush: r() < 0.4 ? 0.7 : undefined, stubble: r() < 0.12 ? "#3a2a22" : undefined };
    return { skin, face, hair: { style, color: pick(HAIRS) }, outfit: { torso, sleeves: { color: torso.kind === "overalls" ? torso.shirt : torso.color },
      legs: { color: torso.kind === "dress" ? skin : pick(pal.legs), shoes: pick(SHOES), detail: pick(["plain", "jeans", "cargo", "track", "slacks"] as const) } }, accessories: acc.slice(0, 6) } as CharacterDef;
  };
  const REST = { body: new THREE.Matrix4(), legL: new THREE.Matrix4().makeTranslation(0.5, 2, 0), legR: new THREE.Matrix4().makeTranslation(-0.5, 2, 0),
    armL: new THREE.Matrix4().makeTranslation(1, 4, 0), armR: new THREE.Matrix4().makeTranslation(-1, 4, 0), head: new THREE.Matrix4().makeTranslation(0, 3.96, 0),
    elbowL: new THREE.Matrix4(), elbowR: new THREE.Matrix4(), kneeL: new THREE.Matrix4(), kneeR: new THREE.Matrix4() };
  type Joint = keyof typeof REST;
  const memberCount = new Array(V).fill(0);
  who.forEach((w) => { w.v = Math.floor(r() * V); w.slot = memberCount[w.v]++; w.ks = r() < 0.14 ? 0.78 + r() * 0.06 : 0.95 + r() * 0.1; });
  type Variant = { parts: { joint: Joint; im: THREE.InstancedMesh }[]; headMat: THREE.MeshStandardMaterial; skin: string; face: string; k: number; extras: any };
  const variants: (Variant | null)[] = [];
  for (let v = 0; v < V; v++) {
    if (!memberCount[v]) { variants.push(null); continue; }
    const def = mkDef(), face = pick(faces), av = new Avatar(def, face), rig = av.rig;
    av.root.updateMatrixWorld(true);
    const J: Record<Joint, THREE.Object3D> = { body: rig.lean, legL: rig.hip.L, legR: rig.hip.R, armL: rig.shoulder.L, armR: rig.shoulder.R, head: rig.head, elbowL: rig.elbow.L, elbowR: rig.elbow.R, kneeL: rig.knee.L, kneeR: rig.knee.R };
    const jointOf = (o: THREE.Object3D): Joint => { for (let p = o.parent; p; p = p.parent) for (const k of ["head", "legL", "legR", "armL", "armR", "elbowL", "elbowR", "kneeL", "kneeR"] as Joint[]) if (J[k] === p) return k; return "body"; };
    const merge = new Map<string, { joint: Joint; mat: THREE.Material; geos: THREE.BufferGeometry[] }>();
    const parts: { joint: Joint; im: THREE.InstancedMesh }[] = [];
    const make = (joint: Joint, geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[]) => {
      const im = new THREE.InstancedMesh(geo, mat, memberCount[v]); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; g.add(im); parts.push({ joint, im });
    };
    av.root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const joint = jointOf(o), rel = new THREE.Matrix4().copy(J[joint].matrixWorld).invert().multiply(o.matrixWorld), geo = o.geometry.clone().applyMatrix4(rel);
      if (Array.isArray(o.material)) make(joint, geo, o.material);
      else { const key = joint + o.material.uuid; if (!merge.has(key)) merge.set(key, { joint, mat: o.material, geos: [] }); merge.get(key)!.geos.push(geo.index ? geo.toNonIndexed() : geo); }
    });
    for (const m of merge.values()) { const mg = mergeGeometries(m.geos.map((x) => { const y = x.clone(); for (const k of Object.keys(y.attributes)) if (!["position", "normal", "uv"].includes(k)) y.deleteAttribute(k); return y; })); if (mg) make(m.joint, mg, m.mat); }
    variants.push({ parts, headMat: rig.headMat, skin: def.skin, face, k: v, extras: def.face });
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

  const base = new THREE.Matrix4(), tmp = new THREE.Matrix4(), rx = new THREE.Matrix4(), ry = new THREE.Matrix4();
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), vp = new THREE.Vector3(), vs = new THREE.Vector3(), AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0);
  const JM: Record<Joint, THREE.Matrix4> = { body: new THREE.Matrix4(), legL: new THREE.Matrix4(), legR: new THREE.Matrix4(), armL: new THREE.Matrix4(), armR: new THREE.Matrix4(), head: new THREE.Matrix4(), elbowL: new THREE.Matrix4(), elbowR: new THREE.Matrix4(), kneeL: new THREE.Matrix4(), kneeR: new THREE.Matrix4() };
  const toElbow = [new THREE.Matrix4().makeTranslation(0.5, -1, 0), new THREE.Matrix4().makeTranslation(-0.5, -1, 0)], toKnee = new THREE.Matrix4().makeTranslation(0, -1, 0);
  const joint = (k: Joint, a = 0, b = 0) => { // base * rest * rotateY(b) * rotateX(a)
    tmp.multiplyMatrices(base, REST[k]); if (b) tmp.multiply(ry.makeRotationY(b)); if (a) tmp.multiply(rx.makeRotationX(a)); JM[k].copy(tmp);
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
      const s = sc * w.ks; base.compose(vp.set(x, bob * s, z), qa, vs.set(s, s, s));
      joint("body"); joint("legL", -swing); joint("legR", swing); joint("armL", -up); joint("armR", -upR); joint("head", hx, hy);
      // elbows bend more the further the arm swings forward; the knee of a leg that swings back bends with it
      const eL = Math.min(1.3, 0.14 + 0.38 * Math.max(0, up)), eR = Math.min(1.3, 0.14 + 0.38 * Math.max(0, upR)), kL = Math.min(1.2, 0.9 * Math.max(0, -swing)), kR = Math.min(1.2, 0.9 * Math.max(0, swing));
      JM.elbowL.multiplyMatrices(JM.armL, toElbow[0]).multiply(rx.makeRotationX(-eL)); JM.elbowR.multiplyMatrices(JM.armR, toElbow[1]).multiply(rx.makeRotationX(-eR));
      JM.kneeL.multiplyMatrices(JM.legL, toKnee).multiply(rx.makeRotationX(kL)); JM.kneeR.multiplyMatrices(JM.legR, toKnee).multiply(rx.makeRotationX(kR));
      for (const part of variants[w.v]!.parts) part.im.setMatrixAt(w.slot, JM[part.joint]);
      pos[w.i][0] = x; pos[w.i][1] = z;
    }
    const k = Math.ceil(f);
    for (const va of variants) {
      if (!va) continue;
      for (const part of va.parts) part.im.instanceMatrix.needsUpdate = true;
      // each outfit group blinks on its own schedule: 3 frames shut about every 2.5 to 4 seconds
      const period = 75 + Math.floor(hash01(va.k * 13 + 5, seed) * 45), off = Math.floor(hash01(va.k * 7 + 1, seed) * period);
      const map = headTexture(va.skin, va.face, ((k + off) % period) < 3 ? { blink: true } : undefined, va.extras);
      if (va.headMat.map !== map) { va.headMat.map = map; va.headMat.needsUpdate = true; }
    }
  };
  update(0);
  return { object: g, update, /** ground positions after the last update, for collision checks */ positions: () => pos.map((p) => [p[0], p[1]] as [number, number]) };
};
