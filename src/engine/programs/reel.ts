// The reel program: renders a list of shots (shots.json) back to back. Each shot gets its own stage (scene, camera,
// post chain), built the first time one of its frames is requested. Everything is a pure function of the frame.
import * as THREE from "three";
import cast from "../../../data/cast.json";
import { castFile } from "../../schema/cast";
import { shotsFile, type ShotSpec } from "../../schema/shots";
import { evalClip, clips, type Pose } from "../anim/clips";
import { Avatar } from "../avatar/build";
import { EXPRESSIONS } from "../avatar/faces";
import { cameraSpeed, evalCamera } from "../camera/eval";
import { evalStep } from "../core/ease";
import { programs, type Engine, type Stage } from "../Engine";
import { applyLook, contactShadow, looks } from "../looks";
import { sets } from "../sets";
import { buildCrowd } from "../avatar/crowd";
import { vfx } from "../vfx";
import { hash01 } from "../core/rng";
import type { Mouth } from "../avatar/faces";

const smoothstep = (x: number) => x * x * (3 - 2 * x);
const STRIDE: Record<string, number> = { walk: 4.6, runLeaning: 6.5 }; // studs covered by one loop of the clip
const TALK: Mouth[] = ["bigD", "smallD", "o", "smallD"];                 // mouth shapes cycled while a word is spoken, 3 frames each

const SAMPLES = 8; // the reference smears into about 8 discrete ghost copies
const BLUR_DEG = 0.45, BLUR_MOVE = 0.35; // per-frame camera turn (deg) / travel (studs) above which a frame is blurred

type Built = { stage: Stage; spec: ShotSpec; start: number; update: (local: number) => void; seed: number };

const buildShot = (e: Engine, spec: ShotSpec, start: number, index: number, CAST: ReturnType<typeof castFile.parse>): Built => {
  const scene = new THREE.Scene();
  const camera = e.makeCamera(spec.camera.fov ?? 47);
  const look0 = { ...looks.get(spec.look), ...(spec.lookOverrides as object | undefined) } as ReturnType<typeof looks.get>;
  // optional per-shot ambient occlusion (contact shadows in creases and under feet), e.g. "ao": { "radius": 2.5, "intensity": 0.9 }
  const look = (spec.ao || spec.dof ? { ...look0, post: { ...look0.post, ...(spec.ao ? { ao: spec.ao } : {}), ...(spec.dof ? { dof: { aperture: spec.dof.aperture, maxblur: spec.dof.maxblur } } : {}) } } : look0) as ReturnType<typeof looks.get>;
  const focus = spec.actors[0] ? new THREE.Vector3(spec.actors[0].pos[0], 2, spec.actors[0].pos[1]) : new THREE.Vector3(0, 2, 0);
  applyLook(scene, look, spec.shadow ? new THREE.Vector3(...spec.shadow.focus) : focus, spec.shadow?.extent ?? 14);
  const setFx = sets.get(spec.set)(scene, spec.setParams ?? {}, index * 7919 + 13) ?? [];
  const actors = spec.actors.map((a) => {
    const def = CAST[a.character];
    if (!def) throw new Error(`shot ${spec.id}: unknown character "${a.character}". Known: ${Object.keys(CAST).join(", ")}`);
    for (const c of a.clips ?? []) clips.get(c.clip); // fail early on unknown clips
    for (const f of a.faces ?? []) if (!EXPRESSIONS[f.v]) throw new Error(`shot ${spec.id}: unknown expression "${f.v}"`);
    const av = new Avatar(def, a.faces?.[0]?.v ?? "neutralTalk");
    av.root.position.set(a.pos[0], 0, a.pos[1]);
    av.root.rotation.y = THREE.MathUtils.degToRad(a.yaw ?? 0);
    scene.add(av.root);
    if (a.prop === "spear") {
      // a pole standing on the ground beside the hand, with a small square flag (the arm stays down in the reference)
      const hand = av.handAnchor("R"), g = new THREE.Group();
      const wood = new THREE.MeshStandardMaterial({ color: "#6a4a32", roughness: 0.8 });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 9, 8), wood);
      pole.position.y = 2.5;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 6), new THREE.MeshStandardMaterial({ color: "#2a2422", roughness: 0.5 }));
      tip.position.y = 7.45;
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.2, 0.05), new THREE.MeshStandardMaterial({ color: a.propColor ?? "#c8201c", roughness: 0.8 }));
      flag.position.set(-0.38, 5.4, 0); // small narrow flag below the tip, as on f01779
      g.add(pole, tip, flag);
      g.position.set(-0.05, 0, 0.66); // measured on f01779: the pole stands 1.55 studs from the body centre, in front of the arm
      g.traverse((o) => { o.castShadow = true; });
      hand.add(g);
    }
    const blob = contactShadow(3.4, a.contactShadow ?? 0.7);
    const core = contactShadow(1.7, Math.min(0.9, (a.contactShadow ?? 0.7) + 0.15));   // tight dark core under the feet, grounds the character
    core.position.set(a.pos[0], 0.025, a.pos[1]); scene.add(core);
    blob.position.set(a.pos[0], 0.02, a.pos[1]);
    scene.add(blob);
    // where the actor is at local frame f, and how far they have travelled by then
    const path = a.path && a.path.length > 1 ? a.path : null;
    const at = (f: number): [number, number, number, number] => {   // x, z, distance so far, heading (radians)
      if (!path) return [a.pos[0], a.pos[1], 0, THREE.MathUtils.degToRad(a.yaw ?? 0)];
      let dist = 0, x = path[0].pos[0], z = path[0].pos[1], head = THREE.MathUtils.degToRad(a.yaw ?? 0);
      for (let i = 1; i < path.length; i++) {
        const p = path[i - 1], q = path[i], dx = q.pos[0] - p.pos[0], dz = q.pos[1] - p.pos[1], len = Math.hypot(dx, dz);
        const u = q.f === p.f ? 1 : Math.min(1, Math.max(0, (f - p.f) / (q.f - p.f)));
        if (len > 0.001 && (u > 0 || i === 1)) head = Math.atan2(dx, dz);
        x = p.pos[0] + dx * u; z = p.pos[1] + dz * u; dist += len * u;
        if (u < 1) break;
      }
      return [x, z, dist, a.yaw !== undefined ? THREE.MathUtils.degToRad(a.yaw) : head];
    };
    return { av, a, at, blob, core, path };
  });
  const seed = index * 7919 + 13;
  const fx = (spec.vfx ?? []).map((v, k) => {
    const built = vfx.get(v.type)(v as Record<string, any>, seed + k * 101);
    scene.add(built.object);
    const q = v as Record<string, any>;   // "follow": index of the actor this effect travels with, "lag": frames it trails behind
    return { ...built, follow: typeof q.follow === "number" ? (q.follow as number) : -1, lag: (q.lag as number) ?? 0 };
  });
  const crowds = (spec.crowds ?? []).map((c, k) => {
    // keep the crowd out of the characters and the gnome of this shot
    const avoid: [number, number, number][] = [...(c.avoid ?? [])];
    for (const ac of spec.actors ?? []) for (const pt of [ac.pos, ...(((ac as any).path ?? []) as any[]).map((kk) => kk.pos)]) if (pt) avoid.push([pt[0], pt[1], 2.4]);
    for (const v of (spec.vfx ?? []) as any[]) if (v.type === "gnome" && v.pos) avoid.push([v.pos[0], v.pos[2], v.pedestal ? 3.2 : 1.8]);
    const built = buildCrowd({ ...c, avoid, seed: c.seed ?? seed + k });
    scene.add(built.object);
    return built;
  });
  const update = (local: number) => {
    actors.forEach(({ av, a, at, blob, core, path }, ai) => {
      const [x, z, dist, heading] = at(local);
      av.root.position.set(x, 0, z); av.root.rotation.y = heading; blob.position.set(x, 0.02, z); core.position.set(x, 0.025, z);
      const pose: Pose = {};
      let first = true;
      for (const c of [...(a.clips ?? [])].sort((p, q) => p.at - q.at)) if (local >= c.at) {
        // a walker's steps follow the ground: the loop advances with the distance covered, not with time
        const t = path && STRIDE[c.clip] ? (dist / STRIDE[c.clip]) * (clips.get(c.clip).period ?? 20) : local - c.at;
        // a new clip eases in from whatever the body was doing (3 frames), so gestures never pop between poses
        const np = evalClip(c.clip, t), w = first ? 1 : smoothstep(Math.min(1, (local - c.at) / 3));
        for (const kk of Object.keys(np)) pose[kk] = (pose[kk] ?? 0) + (np[kk] - (pose[kk] ?? 0)) * w;
        first = false;
      }
      // life layer: breathing, weight shift, tiny head drift and arm sway, different for every character, always on
      {
        const t = local / 30, ph = hash01(ai * 41 + 7, seed) * 6.283, S = Math.sin, T = 6.283;
        pose.torsoPitch = (pose.torsoPitch ?? 0) + 0.9 * S(T * 0.25 * t + ph);
        pose.headYaw = (pose.headYaw ?? 0) + 3.2 * S(T * 0.07 * t + ph * 1.3) + 1.4 * S(T * 0.17 * t + ph);
        pose.headPitch = (pose.headPitch ?? 0) + 1.2 * S(T * 0.11 * t + ph * 2);
        pose["L.shoulderPitch"] = (pose["L.shoulderPitch"] ?? 0) + 1.6 * S(T * 0.22 * t + ph);
        pose["R.shoulderPitch"] = (pose["R.shoulderPitch"] ?? 0) + 1.6 * S(T * 0.22 * t + ph + 1.2);
        pose.rootY = (pose.rootY ?? 0) + 0.02 * S(T * 0.25 * t + ph);
      }
      // elbows and knees follow the big joints unless a clip sets them: forearms trail the swing, a back-swung or sitting leg folds
      for (const sd of ["L", "R"] as const) {
        const sp = pose[`${sd}.shoulderPitch`] ?? 0, hp = pose[`${sd}.hipPitch`] ?? 0;
        if (pose[`${sd}.elbow`] === undefined) pose[`${sd}.elbow`] = Math.min(75, 7 + 0.4 * Math.max(0, sp) + 0.15 * Math.max(0, -sp));
        if (pose[`${sd}.knee`] === undefined) pose[`${sd}.knee`] = hp > 50 ? Math.min(95, hp) : Math.min(80, Math.max(0, -hp) * 0.95 + ((pose.rootY ?? 0) > 0.4 ? 30 : 0));
      }
      if (a.lookAt) { // head turns towards the chosen ground point
        const rel = Math.atan2(a.lookAt[0] - x, a.lookAt[1] - z) - heading, wrapped = Math.atan2(Math.sin(rel), Math.cos(rel));
        pose.headYaw = (pose.headYaw ?? 0) + Math.max(-55, Math.min(55, (wrapped * 180) / Math.PI)) * 0.85;
      }
      const k = Math.ceil(local);                                   // faces change on whole frames
      const word = (a.talk ?? []).find(([f0, f1]) => k >= f0 && k < f1);
      const mouth = word ? TALK[(Math.floor((k - word[0]) / 3) + (word[1] - word[0] > 9 ? 0 : 1)) % TALK.length] : undefined;
      if (word && k - word[0] < 3) pose.headPitch = (pose.headPitch ?? 0) + 4;   // a small nod on each word
      const period = 78 + Math.floor(hash01(ai * 17 + 3, seed) * 44), off = Math.floor(hash01(ai * 29 + 11, seed) * period);
      const blink = a.blink !== false && ((k + off) % period) < 3;
      av.setPose(pose);
      av.root.rotation.y = heading + ((pose.rootYaw ?? 0) * Math.PI) / 180;
      av.setExpression(a.faces?.length ? evalStep(a.faces, k) : "neutralTalk", mouth || blink || a.look ? { mouth, blink, look: a.look } : undefined);
    });
    evalCamera(camera, spec.camera, local, seed);
    if (spec.dof) {   // keep the chosen character (or a fixed distance) in focus
      const who = actors[spec.dof.subject ?? 0];
      if (spec.dof.focus) camera.userData.focus = spec.dof.focus;
      else if (who) { const [fx, fz] = who.at(local); camera.userData.focus = camera.position.distanceTo(new THREE.Vector3(fx, 3.9, fz)); }
    }
    for (const c of crowds) c.update(local);
    for (const v of fx) {
      if (v.follow >= 0 && actors[v.follow]) {
        const who = actors[v.follow], [x, z] = who.at(local - v.lag);
        v.object.position.set(x - who.a.pos[0], 0, z - who.a.pos[1]);
      }
      v.update(local, camera);
    }
    for (const v of setFx) v.update(local, camera);
  };
  return { stage: { scene, camera, post: look.post }, spec, start, update, seed };
};

programs.add("reel", (e, props) => {
  const file = shotsFile.parse(props);
  const CAST = castFile.parse(file.cast ?? cast); // a video brings its own characters; data/cast.json is only the fallback
  const starts: number[] = [];
  let total = 0;
  for (const s of file.shots) { starts.push(total); total += s.frames; }
  const built = new Map<number, Built>();
  // a time t in (n-1, n] belongs to whole frame n, so sub-frame samples never cross a cut
  const at = (t: number) => {
    const n = Math.min(total - 1, Math.max(0, Math.ceil(t)));
    let i = starts.length - 1;
    while (i > 0 && starts[i] > n) i--;
    let b = built.get(i);
    if (!b) {
      // keep at most two shots alive (the one being drawn and its neighbour); a 100-shot video would otherwise exhaust the GPU
      for (const [k, old] of built) if (built.size >= 2 && k !== i) { e.release(old.stage); built.delete(k); }
      built.set(i, (b = buildShot(e, file.shots[i], starts[i], i, CAST)));
    }
    return b;
  };
  return {
    update: (t) => {
      const b = at(t);
      b.update(t - b.start + (b.spec.startAt ?? 0));
      e.setStage(b.stage);
    },
    samples: (frame) => {
      const b = at(frame), mb = b.spec.motionBlur ?? "auto", local = frame - b.start + (b.spec.startAt ?? 0);
      if (mb === "off") return 1;
      if (Array.isArray(mb)) return mb.some(([a, z]) => local >= a && local <= z) ? SAMPLES : 1;
      const sp = cameraSpeed(b.stage.camera, b.spec.camera, local, b.seed);
      return sp.deg > BLUR_DEG || sp.move > BLUR_MOVE ? SAMPLES : 1;
    },
  };
});
