// Animation clips as keyframe data (degrees, frames at 30 fps) and a seekable evaluator.
// Conventions: shoulderPitch 0 = arm down, 90 = forward, 180 = up; shoulderRoll 0 = against body, 90 = straight out;
// hipPitch + = leg forward; headYaw + = to the left of the character; headPitch + = down; torsoPitch + = lean forward.
// Timings measured on the reference (reconstruction report D, section 8); rig-space angles are estimates.
import { evalTrack, Key } from "../core/ease";
import { Registry } from "../core/registry";

export type Pose = Record<string, number>;
export type Clip = { loop?: boolean; period?: number; tracks: Record<string, Key[]> };

export const clips = new Registry<Clip>("clip");
const both = (name: string, keys: Key[]) => ({ ["L." + name]: keys, ["R." + name]: keys });

clips.add("rest", { tracks: {} });
clips.add("shrugOut", { tracks: both("shoulderRoll", [{ f: 0, v: 0 }, { f: 2, v: 40, ease: "backOut" }, { f: 3, v: 42 }, { f: 15, v: 35, ease: "settle" }]) });
clips.add("wave", {
  tracks: {
    "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 3, v: 165, ease: "snap" }, { f: 26, v: 165 }, { f: 28, v: 0, ease: "snap" }],
    "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 3, v: 72, ease: "snap" }, { f: 8.75, v: 24, ease: "sine" }, { f: 14.5, v: 72, ease: "sine" }, { f: 20.25, v: 24, ease: "sine" }, { f: 26, v: 72, ease: "sine" }, { f: 28, v: 0, ease: "snap" }],
  },
});
clips.add("handUpQuick", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 2, v: 120, ease: "snap" }], "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 2, v: 15, ease: "snap" }] } });
clips.add("pointUp", {
  tracks: {
    "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 2, v: 135, ease: "snap" }, { f: 3, v: 145, ease: "backOut" }, { f: 5, v: 140 }, { f: 18, v: 140 }, { f: 20, v: 0, ease: "snap" }],
    "R.shoulderRoll": [{ f: 0, v: 0 }, { f: 3, v: 20, ease: "snap" }, { f: 18, v: 20 }, { f: 20, v: 0, ease: "snap" }],
  },
});
clips.add("armsUp", { tracks: { ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 2, v: 160, ease: "backOut" }]), ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 2, v: 20, ease: "snap" }]) } });
clips.add("castForward", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 7, v: 95, ease: "snap" }, { f: 9, v: 90 }], torsoPitch: [{ f: 0, v: 0 }, { f: 9, v: 0 }, { f: 11, v: -10, ease: "snap" }] } });
clips.add("castUpBoth", { tracks: { ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 4, v: 150, ease: "snap" }]), ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 4, v: 25, ease: "snap" }]) } });
clips.add("reachForward", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 3, v: 62, ease: "snap" }] } }); // arm held forward and down, as in S24
clips.add("presentPlate", { tracks: { "R.shoulderPitch": [{ f: 0, v: 0 }, { f: 14, v: 80, ease: "smooth" }] } });
clips.add("cheerLoop", {
  loop: true, period: 12,
  tracks: {
    "L.shoulderPitch": [{ f: 0, v: 150 }, { f: 6, v: 175, ease: "sine" }, { f: 12, v: 150, ease: "sine" }],
    "R.shoulderPitch": [{ f: 0, v: 175 }, { f: 6, v: 150, ease: "sine" }, { f: 12, v: 175, ease: "sine" }],
    ...both("shoulderRoll", [{ f: 0, v: 20 }]),
    rootY: [{ f: 0, v: 0 }, { f: 3, v: 0.15, ease: "sine" }, { f: 6, v: 0, ease: "sine" }, { f: 9, v: 0.15, ease: "sine" }, { f: 12, v: 0, ease: "sine" }],
  },
});
clips.add("walk", {
  loop: true, period: 20,
  tracks: {
    "L.shoulderPitch": [{ f: 0, v: -30 }, { f: 10, v: 30, ease: "sine" }, { f: 20, v: -30, ease: "sine" }],
    "R.shoulderPitch": [{ f: 0, v: 30 }, { f: 10, v: -30, ease: "sine" }, { f: 20, v: 30, ease: "sine" }],
    "L.hipPitch": [{ f: 0, v: 35 }, { f: 10, v: -35, ease: "sine" }, { f: 20, v: 35, ease: "sine" }],
    "R.hipPitch": [{ f: 0, v: -35 }, { f: 10, v: 35, ease: "sine" }, { f: 20, v: -35, ease: "sine" }],
  },
});
clips.add("runLeaning", {
  loop: true, period: 14,
  tracks: {
    torsoPitch: [{ f: 0, v: 28 }], ...both("shoulderPitch", [{ f: 0, v: -40 }]), headPitch: [{ f: 0, v: -25 }],
    "L.hipPitch": [{ f: 0, v: 55 }, { f: 7, v: -55, ease: "sine" }, { f: 14, v: 55, ease: "sine" }],
    "R.hipPitch": [{ f: 0, v: -55 }, { f: 7, v: 55, ease: "sine" }, { f: 14, v: -55, ease: "sine" }],
  },
});

// ---- more everyday acting (reactions, sitting, jumping, turning). Conventions as above; rootYaw turns the whole body (degrees).
clips.add("nod", { tracks: { headPitch: [{ f: 0, v: 0 }, { f: 4, v: 14, ease: "sine" }, { f: 8, v: 0, ease: "sine" }, { f: 12, v: 12, ease: "sine" }, { f: 16, v: 0, ease: "sine" }] } });
clips.add("shakeHead", { tracks: { headYaw: [{ f: 0, v: 0 }, { f: 3, v: -20, ease: "sine" }, { f: 9, v: 20, ease: "sine" }, { f: 15, v: -16, ease: "sine" }, { f: 20, v: 0, ease: "sine" }] } });
clips.add("shrug", { tracks: { ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 5, v: 16, ease: "sine" }, { f: 20, v: 16 }, { f: 26, v: 0, ease: "sine" }]), ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 5, v: 34, ease: "sine" }, { f: 20, v: 34 }, { f: 26, v: 0, ease: "sine" }]), headRoll: [{ f: 0, v: 0 }, { f: 6, v: 8, ease: "sine" }, { f: 20, v: 8 }, { f: 26, v: 0, ease: "sine" }], rootY: [{ f: 0, v: 0 }, { f: 5, v: 0.12, ease: "sine" }, { f: 20, v: 0.12 }, { f: 26, v: 0, ease: "sine" }] } });
clips.add("laughLoop", { loop: true, period: 14, tracks: { torsoPitch: [{ f: 0, v: -4 }, { f: 7, v: 8, ease: "sine" }, { f: 14, v: -4, ease: "sine" }], headPitch: [{ f: 0, v: -12 }, { f: 7, v: -3, ease: "sine" }, { f: 14, v: -12, ease: "sine" }], ...both("shoulderPitch", [{ f: 0, v: 25 }, { f: 7, v: 10, ease: "sine" }, { f: 14, v: 25, ease: "sine" }]), rootY: [{ f: 0, v: 0 }, { f: 3.5, v: 0.1, ease: "sine" }, { f: 7, v: 0 }, { f: 10.5, v: 0.1, ease: "sine" }, { f: 14, v: 0 }] } });
clips.add("startle", { tracks: { torsoPitch: [{ f: 0, v: 0 }, { f: 2, v: -12, ease: "snap" }, { f: 14, v: -5, ease: "settle" }], headPitch: [{ f: 0, v: 0 }, { f: 2, v: -16, ease: "snap" }, { f: 14, v: -6, ease: "settle" }], ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 2, v: 38, ease: "snap" }, { f: 14, v: 22, ease: "settle" }]), ...both("shoulderRoll", [{ f: 0, v: 0 }, { f: 2, v: 26, ease: "snap" }, { f: 14, v: 16, ease: "settle" }]), rootY: [{ f: 0, v: 0 }, { f: 2, v: 0.3, ease: "snap" }, { f: 6, v: 0, ease: "sine" }] } });
clips.add("jump", { tracks: { rootY: [{ f: 0, v: 0 }, { f: 3, v: -0.25, ease: "sine" }, { f: 8, v: 2.4, ease: "sine" }, { f: 13, v: 0.1, ease: "sine" }, { f: 16, v: 0, ease: "snap" }], ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 3, v: -20, ease: "sine" }, { f: 8, v: 150, ease: "sine" }, { f: 15, v: 20, ease: "sine" }, { f: 18, v: 0 }]), "L.hipPitch": [{ f: 0, v: 0 }, { f: 8, v: 28, ease: "sine" }, { f: 15, v: 0, ease: "sine" }], "R.hipPitch": [{ f: 0, v: 0 }, { f: 8, v: -12, ease: "sine" }, { f: 15, v: 0, ease: "sine" }] } });
// sit: hips stay at 2 studs, legs point forward, so a seat 1.5 studs high carries the character (the avatar's legs are rigid, like Roblox R6)
clips.add("sit", { tracks: { ...both("hipPitch", [{ f: 0, v: 0 }, { f: 6, v: 90, ease: "smooth" }]), ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 6, v: 28, ease: "smooth" }]), torsoPitch: [{ f: 0, v: 0 }, { f: 6, v: 4, ease: "smooth" }] } });
// sitSofa / sitChair: the same sit, with the hips lifted to rest on a sofa cushion (0.9) or a dining chair seat (0.25)
for (const [name, lift] of [["sitSofa", 0.9], ["sitChair", 0.25]] as const) clips.add(name, { tracks: { ...both("hipPitch", [{ f: 0, v: 0 }, { f: 6, v: 90, ease: "smooth" }]), ...both("shoulderPitch", [{ f: 0, v: 0 }, { f: 6, v: 28, ease: "smooth" }]), torsoPitch: [{ f: 0, v: 0 }, { f: 6, v: 4, ease: "smooth" }], rootY: [{ f: 0, v: 0 }, { f: 6, v: lift, ease: "smooth" }] } });
clips.add("turnAround", { tracks: { rootYaw: [{ f: 0, v: 0 }, { f: 12, v: 180, ease: "smooth" }] } });
clips.add("turnLeft", { tracks: { rootYaw: [{ f: 0, v: 0 }, { f: 9, v: 90, ease: "smooth" }] } });
clips.add("lookAround", { loop: true, period: 72, tracks: { headYaw: [{ f: 0, v: 0 }, { f: 18, v: 42, ease: "sine" }, { f: 36, v: 0, ease: "sine" }, { f: 54, v: -42, ease: "sine" }, { f: 72, v: 0, ease: "sine" }], headPitch: [{ f: 0, v: 0 }, { f: 36, v: 4, ease: "sine" }, { f: 72, v: 0, ease: "sine" }] } });

/** pose of a clip at local frame f (frames since the clip started). Pure and seekable. */
export const evalClip = (id: string, f: number): Pose => {
  const c = clips.get(id);
  const lf = c.loop && c.period ? ((f % c.period) + c.period) % c.period : f;
  const pose: Pose = {};
  for (const [name, keys] of Object.entries(c.tracks)) pose[name] = evalTrack(keys, lf);
  return pose;
};
