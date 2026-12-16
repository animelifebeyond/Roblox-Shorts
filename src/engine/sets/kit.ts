// SET KIT: procedural materials and detailed props for building a rich, story-specific set quickly.
// Every function takes the parent group first and places things in world studs (ground y = 0, +Z towards the usual camera).
import * as THREE from "three";
import { rng } from "../core/rng";
import { makeCanvas, scatterStrokes, toTexture } from "../tex/textures";

export const mat = (color: string, rough = 0.9, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...o });
export const box = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; p.add(o); return o;
};
export const cyl = (p: THREE.Object3D, rt: number, rb: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 14) => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o;
};
export const glowMat = (color: string, intensity = 1.2) => mat(color, 0.4, { emissive: new THREE.Color(color), emissiveIntensity: intensity });

/** procedural textures: each returns a tiling map; repeat is how many times it tiles across a 1 stud x 1 stud unit UV (set per mesh with the `rep` argument) */
export const tex = {
  planks: (color: string, seed = 1, rep: [number, number] = [2, 2]) => {
    const { canvas, ctx } = makeCanvas(256), r = rng(seed), base = new THREE.Color(color), c = new THREE.Color();
    for (let i = 0; i < 8; i++) { c.copy(base).multiplyScalar(0.8 + r() * 0.35); ctx.fillStyle = "#" + c.getHexString(); ctx.fillRect(0, i * 32, 256, 32); ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(0, i * 32, 256, 2); }
    scatterStrokes(canvas, r, 900, "#2a1a0e", [30, 90], [0.6, 1.2], [0.05, 0.16]); scatterStrokes(canvas, r, 400, "#f4dcb0", [30, 90], [0.6, 1.2], [0.04, 0.1]);
    ctx.fillStyle = "rgba(0,0,0,0.5)"; for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.arc(8 + (i % 2) * 240, 16 + Math.floor(i / 2) * 32, 1.6, 0, 7); ctx.fill(); }
    return toTexture(canvas, rep);
  },
  stoneBlocks: (color: string, seed = 2, rep: [number, number] = [2, 2]) => {
    const { canvas, ctx } = makeCanvas(256), r = rng(seed), base = new THREE.Color(color), c = new THREE.Color();
    ctx.fillStyle = "#55504a"; ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) { let x = (row % 2) * -30; while (x < 256) { const w = 50 + r() * 40; c.copy(base).multiplyScalar(0.78 + r() * 0.4); ctx.fillStyle = "#" + c.getHexString(); ctx.fillRect(x + 2, row * 32 + 2, w - 4, 28); x += w; } }
    scatterStrokes(canvas, r, 1200, "#000000", [3, 14], [1, 2], [0.04, 0.12]); scatterStrokes(canvas, r, 600, "#ffffff", [3, 12], [1, 2], [0.03, 0.09]);
    return toTexture(canvas, rep);
  },
  cobble: (color: string, seed = 3, rep: [number, number] = [4, 4]) => {
    const { canvas, ctx } = makeCanvas(256), r = rng(seed), base = new THREE.Color(color), c = new THREE.Color();
    ctx.fillStyle = "#3a3530"; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) { c.copy(base).multiplyScalar(0.75 + r() * 0.5); ctx.fillStyle = "#" + c.getHexString(); ctx.beginPath(); ctx.ellipse(r() * 256, r() * 256, 12 + r() * 8, 9 + r() * 6, r() * 3, 0, 7); ctx.fill(); }
    return toTexture(canvas, rep);
  },
  plaster: (color: string, seed = 4, rep: [number, number] = [2, 2]) => {
    const { canvas, ctx } = makeCanvas(256), r = rng(seed);
    ctx.fillStyle = color; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 30; i++) { const x = r() * 256, y = r() * 256, rad = 30 + r() * 70, g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, r() < 0.5 ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.09)"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    scatterStrokes(canvas, r, 700, "#000000", [1, 4], [1, 2], [0.03, 0.08]);
    return toTexture(canvas, rep);
  },
  roofTiles: (color: string, seed = 5, rep: [number, number] = [3, 3]) => {
    const { canvas, ctx } = makeCanvas(256), r = rng(seed), base = new THREE.Color(color), c = new THREE.Color();
    for (let row = 0; row < 10; row++) for (let i = -1; i < 9; i++) { c.copy(base).multiplyScalar(0.78 + r() * 0.38); ctx.fillStyle = "#" + c.getHexString(); const x = i * 32 + (row % 2 ? 16 : 0), y = row * 25.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 30, y); ctx.lineTo(x + 30, y + 17); ctx.quadraticCurveTo(x + 15, y + 30, x, y + 17); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.stroke(); }
    return toTexture(canvas, rep);
  },
  tilesFloor: (c1: string, c2: string, rep: [number, number] = [6, 6]) => {
    const { canvas, ctx } = makeCanvas(256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { ctx.fillStyle = (i + j) % 2 ? c1 : c2; ctx.fillRect(i * 64, j * 64, 64, 64); ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.strokeRect(i * 64 + 1, j * 64 + 1, 62, 62); }
    return toTexture(canvas, rep);
  },
  stripes: (c1: string, c2: string, n = 6, rep: [number, number] = [1, 1]) => {
    const { canvas, ctx } = makeCanvas(128); for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? c1 : c2; ctx.fillRect((i * 128) / n, 0, 128 / n + 1, 128); }
    return toTexture(canvas, rep);
  },
};

export const prop = {
  /** window with frame, mullions, sill, optional shutters and curtains; faces +Z */
  window(p: THREE.Object3D, x: number, y: number, z: number, w = 3, h = 3.6, o: { frame?: string; glass?: string; glow?: number; shutters?: string; curtains?: string } = {}) {
    const f = mat(o.frame ?? "#f1eee8", 0.8), gl = mat(o.glass ?? "#8cb9de", 0.15, { emissive: new THREE.Color("#ffd98a"), emissiveIntensity: o.glow ?? 0 });
    box(p, w + 0.6, h + 0.6, 0.2, f, x, y, z); box(p, w, h, 0.3, gl, x, y, z + 0.05);
    box(p, 0.12, h, 0.34, f, x, y, z + 0.08); box(p, w, 0.12, 0.34, f, x, y, z + 0.08); box(p, w + 1, 0.28, 0.6, f, x, y - h / 2 - 0.3, z + 0.2);
    if (o.curtains) for (const sx of [-1, 1]) box(p, w * 0.32, h * 0.9, 0.1, mat(o.curtains, 1), x + sx * w * 0.32, y, z + 0.18);
    if (o.shutters) for (const sx of [-1, 1]) box(p, w * 0.3, h + 0.6, 0.14, mat(o.shutters, 0.85), x + sx * (w / 2 + w * 0.2), y, z + 0.1);
  },
  door(p: THREE.Object3D, x: number, z: number, w = 2.8, h = 5, color = "#a8382a") {
    const f = mat("#f1eee8", 0.8); box(p, w + 0.7, h + 0.5, 0.2, f, x, h / 2 + 0.25, z); box(p, w, h, 0.3, mat(color, 0.7), x, h / 2, z + 0.08);
    const panel = mat(color, 0.7); panel.color.multiplyScalar(0.8); box(p, w * 0.7, h * 0.32, 0.06, panel, x, h * 0.72, z + 0.26);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mat("#d9b44a", 0.3, { metalness: 0.6 })); k.position.set(x + w * 0.32, h * 0.45, z + 0.3); p.add(k);
  },
  /** striped awning over a shop front, sloping down towards +Z */
  awning(p: THREE.Object3D, x: number, y: number, z: number, w = 6, d = 2.4, c1 = "#d9402e", c2 = "#f4f1e8") {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, d), mat("#ffffff", 0.9, { map: tex.stripes(c1, c2, Math.max(4, Math.round(w)), [1, 1]) })); m.position.set(x, y, z + d / 2); m.rotation.x = 0.28; m.castShadow = m.receiveShadow = true; p.add(m);
    box(p, w, 0.5, 0.1, mat(c1, 0.9), x, y - 0.55, z + d * 0.96);
  },
  /** hanging or standing sign with text */
  sign(p: THREE.Object3D, x: number, y: number, z: number, text: string, w = 4, h = 1.4, bg = "#3a2a1c", fg = "#f2d9a0") {
    const { canvas, ctx } = makeCanvas(256); ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 256); ctx.strokeStyle = fg; ctx.lineWidth = 6; ctx.strokeRect(8, 70, 240, 116);
    ctx.fillStyle = fg; ctx.font = "bold 44px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, 128, 128);
    const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), [mat(bg), mat(bg), mat(bg), mat(bg), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), mat(bg)]); m.position.set(x, y, z); m.castShadow = true; p.add(m);
  },
  lamppost(p: THREE.Object3D, x: number, z: number, glow = 0, h = 8) {
    const d = mat("#26262c", 0.5, { metalness: 0.4 }); cyl(p, 0.18, 0.3, h, d, x, h / 2, z, 8); cyl(p, 0.5, 0.6, 0.6, d, x, 0.3, z, 8); box(p, 1.5, 0.2, 1.5, d, x, h + 0.1, z);
    box(p, 1.1, 1.3, 1.1, glowMat("#ffe9a8", 0.35 + glow * 2.2), x, h - 0.7, z); box(p, 1.7, 0.18, 1.7, d, x, h - 1.45, z);
  },
  bench(p: THREE.Object3D, x: number, z: number, ry = 0, color = "#8a5a36") {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const w = mat(color, 0.85, { map: tex.planks(color, 7, [1, 1]) }), m = mat("#2a2a30", 0.5, { metalness: 0.5 });
    box(g, 5, 0.3, 1.5, w, 0, 1.6, 0); box(g, 5, 1.3, 0.25, w, 0, 2.6, -0.7); for (const sx of [-2.2, 2.2]) { box(g, 0.25, 1.6, 1.5, m, sx, 0.8, 0); box(g, 0.25, 0.25, 1.5, m, sx, 2.2, -0.2); }
  },
  crate(p: THREE.Object3D, x: number, z: number, s = 2, ry = 0, y = 0, color = "#9a7448") {
    const g = new THREE.Group(); g.position.set(x, y + s / 2, z); g.rotation.y = ry; p.add(g); const w = mat("#ffffff", 0.9, { map: tex.planks(color, 11, [1, 1]) }), b = mat("#4a3a28", 0.9);
    box(g, s, s, s, w, 0, 0, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.14 * s, s * 1.02, 0.14 * s, b, sx * s * 0.46, 0, sz * s * 0.46);
    for (const sy of [-1, 1]) box(g, s * 1.02, 0.14 * s, s * 1.02, b, 0, sy * s * 0.46, 0);
  },
  barrel(p: THREE.Object3D, x: number, z: number, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g); const w = mat("#ffffff", 0.9, { map: tex.planks("#8a6038", 13, [3, 1]) }), b = mat("#3a3a40", 0.5, { metalness: 0.6 });
    cyl(g, 1.1, 1.1, 2.6, w, 0, 1.3, 0, 16); cyl(g, 1.2, 1.2, 0.5, w, 0, 1.3, 0, 16).scale.set(1, 1, 1); for (const y of [0.45, 1.3, 2.15]) cyl(g, 1.22, 1.22, 0.14, b, 0, y, 0, 16);
  },
  planter(p: THREE.Object3D, x: number, z: number, w = 3, flowers: string[] = ["#e84a5f", "#f6c445", "#f08ab4", "#ffffff"], seed = 3) {
    const r = rng(seed); box(p, w, 1, 1.2, mat("#7a4a2c", 0.9, { map: tex.planks("#7a4a2c", 17, [1, 1]) }), x, 0.5, z); box(p, w - 0.2, 0.2, 1, mat("#3a2818", 1), x, 1.05, z);
    for (let i = 0; i < Math.round(w * 4); i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + r() * 0.12, 0), mat(flowers[Math.floor(r() * flowers.length)], 0.8)); s.position.set(x + (r() - 0.5) * (w - 0.4), 1.3 + r() * 0.4, z + (r() - 0.5) * 0.8); s.castShadow = true; p.add(s); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 4), mat("#2f6a22", 1)); st.position.set(s.position.x, 1.1, s.position.z); p.add(st); }
  },
  /** a row of picket or rail fence between two ground points */
  fence(p: THREE.Object3D, x0: number, z0: number, x1: number, z1: number, h = 2, color = "#f4f2ec") {
    const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), g = new THREE.Group(); g.position.set(x0, 0, z0); g.rotation.y = a; p.add(g); const m = mat(color, 0.8);
    box(g, 0.14, 0.3, len, m, 0, h * 0.32, len / 2); box(g, 0.14, 0.3, len, m, 0, h * 0.78, len / 2);
    for (let s = 0; s <= len; s += 0.85) { const pk = box(g, 0.22, h, 0.12, m, 0, h / 2, s); void pk; }
  },
  bunting(p: THREE.Object3D, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, colors = ["#e8554e", "#f2c14e", "#3f8fd2", "#4fb286"]) {
    const n = Math.max(4, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.1)); for (let i = 0; i <= n; i++) { const t = i / n, sag = Math.sin(t * Math.PI) * -0.9; const f = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.7, 3), mat(colors[i % colors.length], 0.9)); f.position.set(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag - 0.3, z0 + (z1 - z0) * t); f.rotation.x = Math.PI; f.castShadow = true; p.add(f); }
  },
  /** scatter small things (pebbles, leaves, papers) on the ground so nothing is bare */
  clutter(p: THREE.Object3D, area: [number, number, number, number], n: number, colors: string[], seed = 9, size = 0.25) {
    const r = rng(seed), im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(size, 0), mat("#ffffff", 0.95), n), m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { m4.compose(new THREE.Vector3(area[0] + r() * (area[2] - area[0]), size * 0.4, area[1] + r() * (area[3] - area[1])), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), new THREE.Vector3(0.6 + r(), 0.4 + r() * 0.6, 0.6 + r())); im.setMatrixAt(i, m4); im.setColorAt(i, new THREE.Color(colors[Math.floor(r() * colors.length)])); }
    im.receiveShadow = true; p.add(im);
  },
};

/** material options that also use the colour texture as a height map, so brick, siding, tiles and asphalt catch the light */
export const bump = (t: THREE.Texture, s = 1): Partial<THREE.MeshStandardMaterialParameters> => ({ map: t, bumpMap: t, bumpScale: s });

let leafT: THREE.Texture | null = null;
const leafTex = () => leafT ??= (() => {
  const { canvas, ctx } = makeCanvas(128), r = rng(77); ctx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 18; i++) {
    ctx.save(); ctx.translate(18 + r() * 92, 18 + r() * 92); ctx.rotate(r() * 6.28); const len = 14 + r() * 14, w = 5 + r() * 4;
    const g = ctx.createLinearGradient(0, -w, 0, w); g.addColorStop(0, "#2f6a22"); g.addColorStop(0.5, "#5aa23a"); g.addColorStop(1, "#3a7a2a");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, len, w, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(20,50,10,0.55)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len, 0); ctx.stroke(); ctx.restore();
  }
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
/** leafy foliage: hundreds of small leaf-cluster cards scattered in a flattened ball, lighter on top and outside, darker inside. castShadow, no AO. */
export const foliage = (p: THREE.Object3D, cx: number, cy: number, cz: number, radius: number, count: number, seed = 1, tints: string[] = ["#ffffff", "#e8ffcf", "#cfe8b4"], flat = 0.85) => {
  const r = rng(seed), mt = new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.7, 2.7), mt, count), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    let x = 0, y = 0, z = 0, l = 2; while (l > 1) { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; l = x * x + y * y + z * z; }
    const d = Math.sqrt(l), k = 0.55 + 0.45 * d, sc = 0.75 + r() * 0.8;
    e.set(r() * 6.28, r() * 6.28, r() * 6.28); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(cx + (x / d) * k * d * radius, cy + (y / d) * k * d * radius * flat, cz + (z / d) * k * d * radius), q, new THREE.Vector3(sc, sc, sc)); im.setMatrixAt(i, m4);
    c.set(tints[i % tints.length]).multiplyScalar(0.55 + 0.55 * (0.5 + 0.5 * y) * (0.55 + 0.45 * d)); im.setColorAt(i, c);
  }
  im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.userData.noAO = true; p.add(im); return im;
};

let daisyT: THREE.Texture | null = null;
const daisyTex = () => daisyT ??= (() => {
  const { canvas, ctx } = makeCanvas(64); ctx.clearRect(0, 0, 64, 64);
  for (let i = 0; i < 11; i++) { ctx.save(); ctx.translate(32, 32); ctx.rotate((i / 11) * 6.283); const g = ctx.createLinearGradient(0, 0, 0, -28); g.addColorStop(0, "#e8e4d4"); g.addColorStop(1, "#ffffff"); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -18, 6, 13, 0, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = "#f2c52a"; ctx.beginPath(); ctx.arc(32, 32, 8, 0, 7); ctx.fill(); ctx.fillStyle = "#c9961a"; ctx.beginPath(); ctx.arc(34, 34, 3, 0, 7); ctx.fill();
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
/** daisies on stems (petal-textured head on a thin stem). area = [x0, z0, x1, z1]; skip(x, z) returns true where nothing may grow. */
export const daisies = (p: THREE.Object3D, area: [number, number, number, number], n: number, skip: (x: number, z: number) => boolean, seed = 4) => {
  const r = rng(seed), heads = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 12), new THREE.MeshStandardMaterial({ map: daisyTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 }), n);
  const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.04, 1, 4), mat("#3f7a2c", 1), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) {
    let x = 0, z = 0; do { x = area[0] + r() * (area[2] - area[0]); z = area[1] + r() * (area[3] - area[1]); } while (skip(x, z));
    const h = 0.5 + r() * 0.7, tilt = (r() - 0.5) * 0.5;
    e.set(-Math.PI / 2 + tilt * 0.6, 0, r() * 6.28); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, h + 0.02, z), q, new THREE.Vector3(1, 1, 1)); heads.setMatrixAt(i, m4);
    q.setFromEuler(e.set(0, 0, tilt * 0.3)); m4.compose(new THREE.Vector3(x, h / 2, z), q, new THREE.Vector3(1, h, 1)); stems.setMatrixAt(i, m4);
  }
  heads.userData.noAO = true; stems.userData.noAO = true; p.add(heads, stems);
};
