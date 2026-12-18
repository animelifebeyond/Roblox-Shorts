// Clothing is flat print on the boxes: canvas textures for the torso front, torso sides/back, sleeves and legs.
import * as THREE from "three";
import { drawFace, EXPRESSIONS, extrasKey, faceKey, type FaceExtras, type FaceOpts } from "./faces";

export type TorsoPrint =
  | { kind: "plain"; color: string }
  | { kind: "varsity"; color: string; strip: string; trim?: string } // open jacket over a tee: strip = tee colour
  | { kind: "stripes"; color: string; color2: string; bands?: number }
  | { kind: "plaid"; color: string; color2: string }
  | { kind: "hoodie"; color: string; trim: string }
  | { kind: "overalls"; color: string; shirt: string }
  | { kind: "graphic"; color: string; emblem: "star" | "heart" | "bolt" | "smile" | "skull"; emblemColor: string }
  | { kind: "jacket"; color: string; shirt: string; trim: string }
  | { kind: "dress"; color: string; trim: string }
  | { kind: "coat"; color: string; trim: string }; // buttoned, belted coat with a collar and pockets: trim = buttons, belt, seams

export type Outfit = {
  torso: TorsoPrint;
  sleeves?: { color: string; length?: number; cuff?: string }; // length 0..1 of the arm covered (default 1); cuff = varsity-style striped cuff colour
  legs: { color: string; length?: number; shoes?: string; detail?: "plain" | "jeans" | "cargo" | "track" | "slacks" }; // length < 1 = shorts (rest is skin)
};

const cache = new Map<string, THREE.Texture>();
const tex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  let t = cache.get(key);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    cache.set(key, t);
  }
  return t;
};

const hem = (g: CanvasRenderingContext2D, S: number, trim: string, u0 = 0, u1 = 1) => {
  g.fillStyle = trim;
  g.fillRect(u0 * S, 0.935 * S, (u1 - u0) * S, 0.012 * S);
  g.fillRect(u0 * S, 0.968 * S, (u1 - u0) * S, 0.012 * S);
};

const body = (g: CanvasRenderingContext2D, S: number, p: TorsoPrint) => {
  g.fillStyle = p.color; g.fillRect(0, 0, S, S);
  if (p.kind === "stripes") {
    const n = p.bands ?? 7; g.fillStyle = p.color2;
    for (let i = 0; i < n; i++) g.fillRect(0, ((i * 2 + 1) / (n * 2)) * S, S, S / (n * 2));
  }
  if (p.kind === "plaid") {
    g.fillStyle = p.color2; g.globalAlpha = 0.55;
    for (let i = 0; i < 4; i++) { g.fillRect(((i * 2 + 1) / 8) * S, 0, S / 8, S); g.fillRect(0, ((i * 2 + 1) / 8) * S, S, S / 8); }
    g.globalAlpha = 1;
  }
};

/** torso front (2x2 studs). Varsity layout measured on the reference hero (report B 1.6). */
export const torsoFront = (p: TorsoPrint) =>
  tex("tf" + JSON.stringify(p), 512, 512, (g) => {
    const S = 512;
    body(g, S, p);
    if (p.kind === "varsity") {
      const trim = p.trim ?? "#f2efec";
      g.fillStyle = p.strip; g.fillRect(0.38 * S, 0, 0.205 * S, S);
      g.fillStyle = trim;
      for (const v of [0.09, 0.27, 0.45, 0.62, 0.79, 0.96]) { g.beginPath(); g.arc(0.36 * S, v * S, 0.015 * S, 0, Math.PI * 2); g.fill(); }
      for (const [u, lean] of [[0.17, 1], [0.87, -1]] as const) {
        g.save(); g.translate(u * S, 0.72 * S); g.rotate((lean * 6 * Math.PI) / 180); g.fillRect(-0.01 * S, -0.15 * S, 0.02 * S, 0.3 * S); g.restore();
      }
      hem(g, S, trim, 0, 0.33); hem(g, S, trim, 0.64, 1);
    }
    if (p.kind === "hoodie") {
      const dark = "rgba(0,0,0,0.3)", light = "rgba(255,255,255,0.16)";
      g.fillStyle = light; g.beginPath(); g.moveTo(0.18 * S, 0); g.quadraticCurveTo(0.5 * S, 0.34 * S, 0.82 * S, 0); g.closePath(); g.fill();
      g.strokeStyle = dark; g.lineWidth = 0.012 * S; g.beginPath(); g.moveTo(0.18 * S, 0); g.quadraticCurveTo(0.5 * S, 0.34 * S, 0.82 * S, 0); g.stroke();
      g.strokeStyle = p.trim; g.lineWidth = 0.018 * S; for (const u of [0.42, 0.58]) { g.beginPath(); g.moveTo(u * S, 0.2 * S); g.lineTo((u + (u < 0.5 ? -0.02 : 0.02)) * S, 0.5 * S); g.stroke(); }
      g.fillStyle = dark; g.fillRect(0, 0.93 * S, S, 0.07 * S);
      g.strokeStyle = dark; g.lineWidth = 0.012 * S; g.beginPath(); g.moveTo(0.16 * S, 0.62 * S); g.lineTo(0.3 * S, 0.9 * S); g.lineTo(0.7 * S, 0.9 * S); g.lineTo(0.84 * S, 0.62 * S); g.closePath(); g.stroke();
    }
    if (p.kind === "overalls") {
      g.fillStyle = p.shirt; g.fillRect(0, 0, S, S);
      g.fillStyle = p.color; g.fillRect(0.18 * S, 0.3 * S, 0.64 * S, 0.7 * S); g.fillRect(0.18 * S, 0, 0.1 * S, 0.34 * S); g.fillRect(0.72 * S, 0, 0.1 * S, 0.34 * S);
      g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0.34 * S, 0.45 * S, 0.32 * S, 0.014 * S); g.fillRect(0.34 * S, 0.45 * S, 0.014 * S, 0.2 * S); g.fillRect(0.652 * S, 0.45 * S, 0.014 * S, 0.2 * S); g.fillRect(0.34 * S, 0.65 * S, 0.32 * S, 0.014 * S);
      g.fillStyle = "#d9b44a"; for (const u of [0.23, 0.77]) { g.beginPath(); g.arc(u * S, 0.32 * S, 0.026 * S, 0, Math.PI * 2); g.fill(); }
    }
    if (p.kind === "graphic") {
      const cx = 0.5 * S, cy = 0.5 * S, R = 0.2 * S; g.fillStyle = p.emblemColor; g.strokeStyle = p.emblemColor;
      if (p.emblem === "star") { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? R * 0.45 : R, a = -Math.PI / 2 + (i * Math.PI) / 5; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.fill(); }
      if (p.emblem === "heart") { g.beginPath(); g.moveTo(cx, cy + R); g.bezierCurveTo(cx - R * 1.6, cy - R * 0.2, cx - R * 0.5, cy - R * 1.2, cx, cy - R * 0.4); g.bezierCurveTo(cx + R * 0.5, cy - R * 1.2, cx + R * 1.6, cy - R * 0.2, cx, cy + R); g.fill(); }
      if (p.emblem === "bolt") { g.beginPath(); g.moveTo(cx + R * 0.2, cy - R * 1.1); g.lineTo(cx - R * 0.6, cy + R * 0.1); g.lineTo(cx - R * 0.05, cy + R * 0.1); g.lineTo(cx - R * 0.25, cy + R * 1.1); g.lineTo(cx + R * 0.6, cy - R * 0.2); g.lineTo(cx + R * 0.05, cy - R * 0.2); g.closePath(); g.fill(); }
      if (p.emblem === "smile") { g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill(); g.fillStyle = p.color; g.beginPath(); g.arc(cx - R * 0.35, cy - R * 0.25, R * 0.12, 0, Math.PI * 2); g.arc(cx + R * 0.35, cy - R * 0.25, R * 0.12, 0, Math.PI * 2); g.fill(); g.strokeStyle = p.color; g.lineWidth = R * 0.12; g.beginPath(); g.arc(cx, cy + R * 0.05, R * 0.55, 0.2, Math.PI - 0.2); g.stroke(); }
      if (p.emblem === "skull") { g.beginPath(); g.arc(cx, cy - R * 0.2, R * 0.8, 0, Math.PI * 2); g.fill(); g.fillRect(cx - R * 0.45, cy + R * 0.3, R * 0.9, R * 0.6); g.fillStyle = p.color; g.beginPath(); g.arc(cx - R * 0.33, cy - R * 0.2, R * 0.2, 0, Math.PI * 2); g.arc(cx + R * 0.33, cy - R * 0.2, R * 0.2, 0, Math.PI * 2); g.fill(); g.fillRect(cx - R * 0.05, cy + R * 0.12, R * 0.1, R * 0.16); }
    }
    if (p.kind === "jacket") {
      const dark = "rgba(0,0,0,0.3)";
      g.fillStyle = p.shirt; g.fillRect(0.42 * S, 0, 0.16 * S, S);
      g.fillStyle = p.trim; g.fillRect(0.495 * S, 0.12 * S, 0.012 * S, 0.88 * S);
      g.strokeStyle = dark; g.lineWidth = 0.012 * S; g.beginPath(); g.moveTo(0.42 * S, 0); g.lineTo(0.42 * S, S); g.moveTo(0.58 * S, 0); g.lineTo(0.58 * S, S); g.stroke();
      g.fillStyle = "rgba(255,255,255,0.14)"; g.fillRect(0.3 * S, 0, 0.12 * S, 0.08 * S); g.fillRect(0.58 * S, 0, 0.12 * S, 0.08 * S);
      g.strokeStyle = dark; g.strokeRect(0.68 * S, 0.3 * S, 0.18 * S, 0.14 * S); g.fillStyle = p.trim; g.fillRect(0.68 * S, 0.3 * S, 0.18 * S, 0.02 * S);
      g.fillStyle = dark; g.fillRect(0, 0.94 * S, S, 0.06 * S);
    }
    if (p.kind === "dress") {
      g.fillStyle = "rgba(255,255,255,0.14)"; g.beginPath(); g.moveTo(0.3 * S, 0); g.lineTo(0.5 * S, 0.22 * S); g.lineTo(0.7 * S, 0); g.closePath(); g.fill();
      g.strokeStyle = p.trim; g.lineWidth = 0.02 * S; g.beginPath(); g.moveTo(0.3 * S, 0); g.lineTo(0.5 * S, 0.22 * S); g.lineTo(0.7 * S, 0); g.stroke();
      g.fillStyle = p.trim; g.fillRect(0, 0.8 * S, S, 0.12 * S);
      g.fillStyle = "#f6f0d8"; g.beginPath(); g.arc(0.5 * S, 0.86 * S, 0.035 * S, 0, Math.PI * 2); g.fill();
    }
    if (p.kind === "coat") {
      const dark = "rgba(0,0,0,0.28)", light = "rgba(255,255,255,0.16)";
      g.fillStyle = light; g.beginPath(); g.moveTo(0.5 * S, 0.3 * S); g.lineTo(0.2 * S, 0); g.lineTo(0.5 * S, 0); g.closePath(); g.fill();        // collar, two lapels
      g.beginPath(); g.moveTo(0.5 * S, 0.3 * S); g.lineTo(0.8 * S, 0); g.lineTo(0.5 * S, 0); g.closePath(); g.fill();
      g.strokeStyle = dark; g.lineWidth = 0.014 * S; g.beginPath(); g.moveTo(0.2 * S, 0); g.lineTo(0.5 * S, 0.3 * S); g.lineTo(0.8 * S, 0); g.stroke();
      g.beginPath(); g.moveTo(0.5 * S, 0.3 * S); g.lineTo(0.5 * S, S); g.stroke();                                                                   // front seam
      g.fillStyle = p.trim; for (const v of [0.4, 0.52, 0.76, 0.88]) { g.beginPath(); g.arc(0.56 * S, v * S, 0.024 * S, 0, Math.PI * 2); g.fill(); } // buttons
      g.fillStyle = dark; g.fillRect(0, 0.6 * S, S, 0.085 * S);                                                                                       // belt
      g.fillStyle = p.trim; g.fillRect(0.44 * S, 0.59 * S, 0.12 * S, 0.105 * S); g.fillStyle = p.color; g.fillRect(0.465 * S, 0.615 * S, 0.07 * S, 0.055 * S);
      g.strokeStyle = dark; for (const u of [0.1, 0.68]) g.strokeRect(u * S, 0.76 * S, 0.22 * S, 0.16 * S);                                           // pockets
      g.fillStyle = light; for (const u of [0.1, 0.68]) g.fillRect(u * S, 0.76 * S, 0.22 * S, 0.045 * S);
    }
  });

export const torsoSide = (p: TorsoPrint) =>
  tex("ts" + JSON.stringify(p), 256, 256, (g) => {
    body(g, 256, p);
    if (p.kind === "varsity") hem(g, 256, p.trim ?? "#f2efec");
    if (p.kind === "coat") { g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(0, 0.6 * 256, 256, 0.085 * 256); }
  });

/** one arm side face (1x2 studs, v = 0 at the shoulder) */
export const armSide = (o: Outfit, skin: string) => {
  const s = o.sleeves ?? { color: o.torso.color };
  return tex("as" + JSON.stringify(s) + skin, 128, 256, (g) => {
    const len = s.length ?? 1;
    g.fillStyle = skin; g.fillRect(0, 0, 128, 256);
    g.fillStyle = s.color; g.fillRect(0, 0, 128, 256 * len);
    if (s.cuff) {
      g.fillStyle = s.cuff; g.fillRect(0, 256 * 0.87, 128, 256 * 0.13);
      g.fillStyle = s.color; g.fillRect(0, 256 * 0.905, 128, 4); g.fillRect(0, 256 * 0.95, 128, 4);
    }
  });
};

/** one leg side face (1x2 studs, v = 0 at the hip) */
export const legSide = (o: Outfit, skin: string) =>
  tex("ls" + JSON.stringify(o.legs) + skin, 128, 256, (g) => {
    const len = o.legs.length ?? 1;
    g.fillStyle = skin; g.fillRect(0, 0, 128, 256);
    g.fillStyle = o.legs.color; g.fillRect(0, 0, 128, 256 * len);
    const d = o.legs.detail ?? "plain", Hh = 256 * len;
    const shade = g.createLinearGradient(0, 0, 128, 0); shade.addColorStop(0, "rgba(0,0,0,0.22)"); shade.addColorStop(0.25, "rgba(0,0,0,0)"); shade.addColorStop(0.8, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,0,0,0.16)");
    g.fillStyle = shade; g.fillRect(0, 0, 128, Hh);
    g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, 0, 128, 7);                                  // waistband shadow
    if (len > 0.5) {
      const stitch = (x1: number, y1: number, x2: number, y2: number) => { g.strokeStyle = "rgba(255,255,255,0.4)"; g.lineWidth = 1.6; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); };
      if (d === "jeans") {
        stitch(7, 8, 7, 226); stitch(121, 8, 121, 226);
        g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 2; g.beginPath(); g.moveTo(14, 12); g.quadraticCurveTo(26, 74, 62, 70); g.stroke();      // front pocket
        stitch(16, 14, 28, 66); stitch(22, 70, 58, 66);
        const fade = g.createLinearGradient(0, 110, 0, 190); fade.addColorStop(0, "rgba(255,255,255,0)"); fade.addColorStop(0.5, "rgba(255,255,255,0.14)"); fade.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = fade; g.fillRect(0, 110, 128, 80); // worn knee
        g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 214, 128, 3); stitch(0, 220, 128, 220);                                                  // turned-up hem
      } else if (d === "cargo") {
        g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(14, 96, 100, 62); g.strokeStyle = "rgba(0,0,0,0.4)"; g.lineWidth = 2; g.strokeRect(14, 96, 100, 62); g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(14, 96, 100, 18);
        g.fillStyle = "#c9b27a"; g.beginPath(); g.arc(64, 108, 4, 0, Math.PI * 2); g.fill(); stitch(7, 8, 7, 226); stitch(121, 8, 121, 226);
        g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0, 205, 128, 12);
      } else if (d === "track") {
        g.fillStyle = "#f2efec"; g.fillRect(16, 7, 7, Hh - 7); g.fillRect(105, 7, 7, Hh - 7); g.fillStyle = "rgba(0,0,0,0.2)"; g.fillRect(0, 208, 128, 9);
      } else if (d === "slacks") {
        g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(63, 7, 2, 210); g.fillStyle = "rgba(255,255,255,0.1)"; g.fillRect(65, 7, 2, 210);
        g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 212, 128, 5);
      }
    }
    // shoe: upper, toe cap, laces, sole with a dark seam above it
    const sy = 256 * 0.9, sh = o.legs.shoes ?? "#0c0a0e";
    g.fillStyle = sh; g.fillRect(0, sy, 128, 256 - sy);
    g.fillStyle = "rgba(255,255,255,0.14)"; g.fillRect(0, sy, 128, 4);
    g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0, sy + 14, 128, 6);
    g.fillStyle = "rgba(255,255,255,0.75)"; for (let i = 0; i < 3; i++) g.fillRect(40, sy + 6 + i * 5, 48, 1.6);
    g.fillStyle = "#efede8"; g.fillRect(0, 248, 128, 8); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, 246.5, 128, 1.5);
  });

/**
 * Head texture: wraps the full 360 degrees (u = 0.5 is the front), skin colour with the face decal projected onto the
 * front half so that it looks like the flat drawing when seen from the front (x_projected = sin(angle)).
 */
export const headTexture = (skin: string, expression: string, opts?: FaceOpts, extras?: FaceExtras) =>
  tex("hd" + skin + faceKey(expression, opts) + extrasKey(extras), 1024, 512, (g) => {
    const spec = EXPRESSIONS[expression];
    if (!spec) throw new Error(`unknown expression "${expression}". Known: ${Object.keys(EXPRESSIONS).join(", ")}`);
    g.fillStyle = skin; g.fillRect(0, 0, 1024, 512);
    // depth painted into the skin: darker toward the sides and back, a shadow under the hairline and under the chin
    for (let x = 0; x < 1024; x += 4) { const ang = Math.abs((x / 1024 - 0.5) * Math.PI * 2), k = Math.min(1, Math.max(0, (ang - 0.75) / 1.3)); g.fillStyle = `rgba(70,30,22,${(0.3 * k * k).toFixed(3)})`; g.fillRect(x, 0, 4, 512); }
    const top = g.createLinearGradient(0, 0, 0, 150); top.addColorStop(0, "rgba(60,25,18,0.34)"); top.addColorStop(1, "rgba(60,25,18,0)"); g.fillStyle = top; g.fillRect(0, 0, 1024, 150);
    const chin = g.createLinearGradient(0, 430, 0, 512); chin.addColorStop(0, "rgba(60,25,18,0)"); chin.addColorStop(1, "rgba(60,25,18,0.36)"); g.fillStyle = chin; g.fillRect(0, 430, 1024, 82);
    const F = 512, face = document.createElement("canvas");
    face.width = face.height = F;
    drawFace(face.getContext("2d")!, F, spec, opts, extras);
    // columns covering angles -80..80 degrees around the front
    for (let x = 0; x < 1024; x++) {
      const ang = (x / 1024 - 0.5) * Math.PI * 2;
      if (Math.abs(ang) > 1.4) continue;
      const sx = (0.5 + Math.sin(ang) / 2) * F;
      g.drawImage(face, sx, 0, 1, F, x, 0, 1, 512);
    }
  });
