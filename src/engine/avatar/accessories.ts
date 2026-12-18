// Accessories: small faceted meshes attached to the head, torso, arms or hips of an avatar (glasses, caps, backpacks, scarves, skirts...).
// Head space: origin at the chin, radius 0.6, 1.2 tall, face towards +Z. Torso space: centre (0, 3, 0), 2 wide x 2 tall x 1 deep.
import * as THREE from "three";
import type { CharacterDef } from "../../schema/cast";

type Acc = NonNullable<CharacterDef["accessories"]>[number];
export type AvatarParts = { head: THREE.Group; lean: THREE.Group; shoulder: Record<"L" | "R", THREE.Group>; elbow: Record<"L" | "R", THREE.Group> };

const M = (color: string, rough = 0.7, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, flatShading: true, ...o });
const put = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number], rot: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...rot); m.scale.set(...s); m.castShadow = true; parent.add(m); return m;
};
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const HP = Math.PI / 2;

export function addAccessories(list: Acc[] | undefined, a: AvatarParts) {
  for (const x of list ?? []) {
    switch (x.kind) {
      case "glasses": {
        const m = M(x.color ?? "#1f1f24", 0.4);
        for (const sx of [-1, 1]) {
          if (x.shape === "square") { put(a.head, box(0.34, 0.26, 0.04), m, [sx * 0.24, 0.66, 0.6]); put(a.head, box(0.26, 0.18, 0.05), M("#bfe0f5", 0.1, { transparent: true, opacity: 0.35 }), [sx * 0.24, 0.66, 0.605]); }
          else put(a.head, new THREE.TorusGeometry(0.17, 0.028, 6, 16), m, [sx * 0.24, 0.66, 0.6]);
          put(a.head, box(0.03, 0.03, 0.34), m, [sx * 0.5, 0.68, 0.43]);
        }
        put(a.head, box(0.16, 0.035, 0.035), m, [0, 0.7, 0.62]);
        break;
      }
      case "sunglasses": {
        const m = M(x.color ?? "#111114", 0.25);
        for (const sx of [-1, 1]) { put(a.head, box(0.38, 0.26, 0.05), m, [sx * 0.25, 0.64, 0.6]); put(a.head, box(0.03, 0.04, 0.34), m, [sx * 0.51, 0.68, 0.43]); }
        put(a.head, box(0.14, 0.04, 0.04), m, [0, 0.7, 0.62]);
        break;
      }
      case "cap": {
        put(a.head, new THREE.SphereGeometry(0.69, 14, 8, 0, Math.PI * 2, 0, HP), M(x.color), [0, 0.74, 0], [0, 0, 0], [1, 0.8, 1]);
        put(a.head, new THREE.CylinderGeometry(0.62, 0.62, 0.05, 14, 1, false, -HP, Math.PI), M(x.brim ?? x.color), [0, 0.8, 0.5], [0, 0, 0], [1, 1, 1.05]);
        put(a.head, new THREE.SphereGeometry(0.06, 6, 4), M(x.brim ?? "#f2efec"), [0, 1.3, 0]);
        break;
      }
      case "headphones": {
        const m = M(x.color, 0.5);
        put(a.head, new THREE.TorusGeometry(0.68, 0.05, 6, 16, Math.PI), m, [0, 0.65, 0], [0, 0, 0]);
        for (const sx of [-1, 1]) put(a.head, new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12), m, [sx * 0.66, 0.62, 0], [0, 0, HP]);
        break;
      }
      case "backpack": {
        const m = M(x.color, 0.8), st = M(x.strap ?? "#2a2a2e", 0.8);
        put(a.lean, box(1.5, 1.8, 0.6), m, [0, 3.0, -0.82]); put(a.lean, box(1.1, 0.8, 0.22), m, [0, 2.6, -1.22]); put(a.lean, box(1.5, 0.12, 0.62), st, [0, 3.45, -0.82]);
        for (const sx of [-1, 1]) { put(a.lean, box(0.24, 1.7, 0.06), st, [sx * 0.55, 3.1, 0.53]); put(a.lean, box(0.24, 0.06, 1.2), st, [sx * 0.55, 4.02, 0]); }
        break;
      }
      case "scarf": {
        const m = M(x.color, 0.95), m2 = M(x.color2 ?? x.color, 0.95);
        put(a.lean, box(2.15, 0.42, 1.15), m, [0, 3.86, 0]);
        put(a.lean, box(0.46, 1.4, 0.1), m, [0.5, 3.1, 0.62]); put(a.lean, box(0.46, 0.18, 0.11), m2, [0.5, 2.7, 0.62]); put(a.lean, box(0.46, 0.18, 0.11), m2, [0.5, 3.1, 0.62]);
        break;
      }
      case "cape": {
        const m = M(x.color, 0.9, { side: THREE.DoubleSide });
        put(a.lean, box(2.1, 3.0, 0.08), m, [0, 2.7, -0.68], [0.08, 0, 0]); put(a.lean, box(2.15, 0.45, 1.12), M(x.lining ?? x.color, 0.9), [0, 3.86, 0]);
        put(a.lean, box(1.9, 0.12, 0.09), M(x.lining ?? "#f2efec", 0.9), [0, 1.25, -0.9], [0.08, 0, 0]);
        break;
      }
      case "bowtie": { const m = M(x.color, 0.8); for (const sx of [-1, 1]) put(a.lean, new THREE.ConeGeometry(0.2, 0.34, 4), m, [sx * 0.22, 3.72, 0.52], [0, 0, -sx * HP]); put(a.lean, box(0.1, 0.12, 0.1), m, [0, 3.72, 0.54]); break; }
      case "tie": { const m = M(x.color, 0.8); put(a.lean, box(0.18, 0.12, 0.06), m, [0, 3.84, 0.52]); put(a.lean, new THREE.ConeGeometry(0.2, 0.95, 4), m, [0, 3.28, 0.52], [Math.PI, Math.PI / 4, 0], [1, 1, 0.25]); break; }
      case "watch": put(a.elbow.L, box(1.06, 0.2, 1.06), M(x.color, 0.4), [0, -0.55, 0]); put(a.elbow.L, box(0.5, 0.06, 0.04), M("#e8e8e8", 0.3), [0, -0.55, 0.54]); break;
      case "crown": {
        const m = M(x.color, 0.3, { metalness: 0.5 });
        put(a.head, new THREE.CylinderGeometry(0.5, 0.52, 0.28, 12, 1, true), m, [0, 1.2, 0]);
        for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; put(a.head, new THREE.ConeGeometry(0.1, 0.3, 4), m, [Math.sin(t) * 0.5, 1.48, Math.cos(t) * 0.5]); }
        break;
      }
      case "topHat": {
        put(a.head, new THREE.CylinderGeometry(0.42, 0.42, 0.75, 14), M(x.color, 0.6), [0, 1.5, 0]); put(a.head, new THREE.CylinderGeometry(0.8, 0.8, 0.06, 18), M(x.color, 0.6), [0, 1.14, 0]);
        put(a.head, new THREE.CylinderGeometry(0.43, 0.43, 0.14, 14), M(x.band ?? "#a82828", 0.6), [0, 1.24, 0]);
        break;
      }
      case "skirt": {
        const m = M(x.color, 0.9, { side: THREE.DoubleSide });
        put(a.lean, new THREE.CylinderGeometry(1.04, 1.6, 1.25, 14, 1, true), m, [0, 1.6, 0]);
        put(a.lean, new THREE.CylinderGeometry(1.62, 1.62, 0.14, 14, 1, true), M(x.color2 ?? "#f2efec", 0.9, { side: THREE.DoubleSide }), [0, 1.0, 0]);
        put(a.lean, box(2.06, 0.22, 1.06), M(x.color2 ?? x.color, 0.9), [0, 2.1, 0]);
        break;
      }
    }
  }
}
