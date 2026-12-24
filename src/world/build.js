// Small helper that glues many simple coloured shapes into one mesh, so detail stays cheap to draw.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
const cache = {}; const geo = (k, f) => cache[k] || (cache[k] = (g => g.index ? g.toNonIndexed() : g)(f()));
let seed = 7; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; export const reseed = n => { seed = n; };
export class B {
  constructor(jit = .06) { this.g = []; this.jit = jit; }
  add(g, col, x = 0, y = 0, z = 0, o = {}) {
    const G = g.clone(); for (const a of Object.keys(G.attributes)) if (a !== 'position' && a !== 'normal') G.deleteAttribute(a);
    EU.set(o.rx || 0, o.ry || 0, o.rz || 0); Q.setFromEuler(EU); P.set(x, y, z); S.set(o.sx || 1, o.sy || 1, o.sz || 1); G.applyMatrix4(M.compose(P, Q, S));
    const n = G.attributes.position.count, c = new Float32Array(n * 3); C.set(col); const j = 1 + (rnd() - .5) * 2 * this.jit;
    for (let i = 0; i < n; i++) { c[i * 3] = C.r * j; c[i * 3 + 1] = C.g * j; c[i * 3 + 2] = C.b * j; } G.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.g.push(G); return this;
  }
  box(w, h, d, col, x, y, z, o = {}) { return this.add(geo('box', () => new THREE.BoxGeometry(1, 1, 1)), col, x, y, z, { ...o, sx: w, sy: h, sz: d }); }
  cyl(r0, r1, h, col, x, y, z, o = {}) { const s = o.seg || 9; return this.add(new THREE.CylinderGeometry(r0, r1, h, s, 1, !!o.open).toNonIndexed(), col, x, y, z, o); }
  cone(r, h, col, x, y, z, o = {}) { return this.cyl(0.001, r, h, col, x, y, z, o); }
  ball(r, col, x, y, z, o = {}) { return this.add(geo('ball', () => new THREE.SphereGeometry(1, 12, 9)), col, x, y, z, { ...o, sx: r * (o.sx || 1), sy: r * (o.sy || 1), sz: r * (o.sz || 1) }); }
  rock(r, col, x, y, z, o = {}) { return this.add(geo('rock', () => new THREE.IcosahedronGeometry(1, 0)), col, x, y, z, { ...o, sx: r * (o.sx || 1), sy: r * (o.sy || 1), sz: r * (o.sz || 1) }); }
  cap(r, h, col, x, y, z, o = {}) { return this.add(new THREE.CapsuleGeometry(r, h, 3, 9).toNonIndexed(), col, x, y, z, o); }
  tor(r, t, col, x, y, z, o = {}) { return this.add(new THREE.TorusGeometry(r, t, 5, o.seg || 14, o.arc || Math.PI * 2).toNonIndexed(), col, x, y, z, o); }
  lathe(pts, col, x, y, z, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.seg || 14).toNonIndexed(), col, x, y, z, o); }
  // gable roof: triangular prism along x
  roof(w, h, d, col, x, y, z, o = {}) {
    const W = w / 2, D = d / 2, v = [[-W, 0, D], [W, 0, D], [W, h, 0], [-W, 0, D], [W, h, 0], [-W, h, 0], [W, 0, -D], [-W, 0, -D], [-W, h, 0], [W, 0, -D], [-W, h, 0], [W, h, 0], [W, 0, D], [W, 0, -D], [W, h, 0], [-W, 0, -D], [-W, 0, D], [-W, h, 0]];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); return this.add(g, col, x, y, z, o);
  }
  geo() { return this.g.length ? mergeGeometries(this.g) : new THREE.BufferGeometry(); }
  mesh(mat = MAT.world, shadow = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = shadow; return m; }
}
export const MAT = {
  world: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .92 }),
  char: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .75 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  ghost: new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .62, roughness: 1, emissive: 0x33505a, emissiveIntensity: .7, depthWrite: true }),
};
export function softTex() {
  if (softTex.t) return softTex.t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return softTex.t = new THREE.CanvasTexture(c);
}
