// Rounded box: a BoxGeometry whose edges and corners are bevelled, with the SAME face order, UV orientation and material groups,
// so every outfit texture keeps lining up. The texture still maps linearly over the flat part of each face; the bevel shows its rim.
import * as THREE from "three";

export const roundedBox = (w: number, h: number, d: number, r = 0.07): THREE.BoxGeometry => {
  const g = new THREE.BoxGeometry(w, h, d, 4, 4, 4);
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  const H = [w / 2, h / 2, d / 2];
  // uniform grid fractions (-1, -.5, 0, .5, 1) -> (-1, -(1-rn), 0, 1-rn, 1): the outer strip becomes the bevel
  const remapN = (x: number, rn: number) => { const a = Math.abs(x); return Math.sign(x) * (a <= 0.5 ? a * 2 * (1 - rn) : 1 - rn + (a - 0.5) * 2 * rn); };
  const v = new THREE.Vector3(), q = new THREE.Vector3(), dv = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const n0 = [nor.getX(i), nor.getY(i), nor.getZ(i)];
    // which two axes the face's u and v run along (BoxGeometry convention)
    const [au, av] = Math.abs(n0[0]) > 0.5 ? [2, 1] : Math.abs(n0[1]) > 0.5 ? [0, 2] : [0, 1];
    uv.setXY(i, (1 + remapN(2 * uv.getX(i) - 1, r / H[au])) / 2, (1 + remapN(2 * uv.getY(i) - 1, r / H[av])) / 2);
    v.fromBufferAttribute(pos, i);
    v.set(remapN(v.x / H[0], r / H[0]) * H[0], remapN(v.y / H[1], r / H[1]) * H[1], remapN(v.z / H[2], r / H[2]) * H[2]);
    q.set(Math.max(-(H[0] - r), Math.min(H[0] - r, v.x)), Math.max(-(H[1] - r), Math.min(H[1] - r, v.y)), Math.max(-(H[2] - r), Math.min(H[2] - r, v.z)));
    dv.subVectors(v, q);
    if (dv.lengthSq() > 1e-9) { dv.normalize(); v.copy(q).addScaledVector(dv, r); nor.setXYZ(i, dv.x, dv.y, dv.z); }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
};

/** a rounded 1-tall box whose side faces show the TOP half (upper = true) or BOTTOM half of a texture made for a 2-tall limb */
export const limbHalf = (w: number, d: number, upper: boolean, r = 0.07): THREE.BoxGeometry => {
  const g = roundedBox(w, 1, d, r), uv = g.attributes.uv, nor = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { if (Math.abs(nor.getY(i)) > 0.9) continue; const v = uv.getY(i); uv.setY(i, upper ? 0.5 + v * 0.5 : v * 0.5); }
  return g;
};
