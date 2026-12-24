// Real 3D dice that tumble across the screen and land on the number the DM rolled.
import * as THREE from 'three';
const GEO = { 4: () => new THREE.TetrahedronGeometry(1.15), 6: () => new THREE.BoxGeometry(1.35, 1.35, 1.35).toNonIndexed(), 8: () => new THREE.OctahedronGeometry(1.12), 10: () => { // kite faces, not projected to a sphere
  const V = []; for (let i = 0; i < 10; i++) V.push(new THREE.Vector3(Math.cos(i * Math.PI / 5), .105 * (i % 2 ? 1 : -1), Math.sin(i * Math.PI / 5))); const T = new THREE.Vector3(0, 1, 0), U = new THREE.Vector3(0, -1, 0), p = []; for (let i = 0; i < 10; i++) { const a = V[i], b = V[(i + 1) % 10], c = V[(i + 2) % 10]; if (i % 2 === 1) p.push(T, c, b, T, b, a); else p.push(U, a, b, U, b, c); } const g = new THREE.BufferGeometry().setFromPoints(p); g.computeVertexNormals(); return g; }, 12: () => new THREE.DodecahedronGeometry(1.08), 20: () => new THREE.IcosahedronGeometry(1.15) };
const texs = {}; function numTex(n, col) { const k = n + col; if (texs[k]) return texs[k]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = col; x.font = `${n > 9 ? 74 : 88}px "IM Fell English SC", Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 68); if (n === 6 || n === 9) x.fillRect(46, 104, 36, 5); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return texs[k] = t; }
const cache = {};
function die(n, theme) {
  const k = n; if (!cache[k]) { const g = GEO[n](); const p = g.attributes.position, faces = []; for (let i = 0; i < p.count; i += 3) { const a = new THREE.Vector3().fromBufferAttribute(p, i), b = new THREE.Vector3().fromBufferAttribute(p, i + 1), c = new THREE.Vector3().fromBufferAttribute(p, i + 2), nm = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); let f = faces.find(f => f.n.dot(nm) > .99); if (!f) faces.push(f = { n: nm, pts: [] }); f.pts.push(a, b, c); } cache[k] = { g, faces }; }
  const { g, faces } = cache[k], T = { hero: [0x1f4a4a, '#f0d9a0'], ally: [0x4a2f52, '#f0d9a0'], foe: [0x4a1614, '#e9c9b0'], gold: [0xb98a35, '#1c1208'] }[theme], m = new THREE.Group(); m.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: T[0], roughness: .28, metalness: .25, flatShading: true }))); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 12), new THREE.LineBasicMaterial({ color: T[1], transparent: true, opacity: .55 })));
  const size = { 4: .95, 6: 1, 8: .72, 10: .62, 12: .72, 20: .56 }[n]; m.q = faces.map((f, i) => { const c = f.pts.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(f.pts.length), pl = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: numTex(i + 1, T[1]), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); pl.position.copy(c).addScaledVector(f.n, .012); pl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.n); m.add(pl); return pl.quaternion.clone().invert(); }); return m;
}
export class Dice {
  constructor(canvas) { this.c = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); this.s = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, .1, 100); this.cam.position.z = 20; this.s.add(new THREE.HemisphereLight(0xfff0d8, 0x2a3a40, 2.2)); const l = new THREE.DirectionalLight(0xffe2b0, 3.4); l.position.set(-4, 7, 9); this.s.add(l); this.d = []; this.resize(); }
  resize() { this.r.setSize(innerWidth, innerHeight, false); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); }
  throw(vals, n, theme, small, keep) {
    this.clear(); const s = small ? .8 : vals.length > 3 ? .9 : 1.25, gap = 2.6 * s, per = Math.min(vals.length, 6), dur = small ? .75 : 1.45; vals.slice(0, 12).forEach((v, i) => {
      const m = die(n, v === n && n === 20 ? 'gold' : theme), row = Math.floor(i / per), cnt = Math.min(per, vals.length - row * per); m.scale.setScalar(s); const q = m.q[v - 1].clone(); q.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((Math.random() - .5) * .3, (Math.random() - .5) * .3, (Math.random() - .5) * .35)));
      this.s.add(m); this.d.push({ m, q, to: new THREE.Vector3((i % per - (cnt - 1) / 2) * gap, (small ? 2.6 : 1.0) - row * gap, 0), from: new THREE.Vector3((Math.random() < .5 ? -1 : 1) * 9, -5 - Math.random() * 2, 3), ax: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), t: -i * .05, dur, drop: keep !== null && keep !== undefined && keep !== i }); });
    return new Promise(r => setTimeout(r, (dur * 1000 + 60) / (globalThis.__spd || 1)));
  }
  clear() { this.d.forEach(d => this.s.remove(d.m)); this.d = []; this.dirty = 1; }
  fade() { this.out = 1; }
  update(dt) {
    if (!this.d.length) { if (this.dirty) { this.r.clear(); this.dirty = 0; } return; }
    for (const d of this.d) { d.t += dt; const k = Math.max(0, Math.min(1, d.t / d.dur)), e = 1 - (1 - k) ** 3; d.m.position.lerpVectors(d.from, d.to, e); d.m.position.y += Math.abs(Math.sin(k * Math.PI * 2.5)) * 2.4 * (1 - k); d.m.position.z += Math.abs(Math.sin(k * Math.PI * 2.5)) * 2 * (1 - k); d.m.quaternion.setFromAxisAngle(d.ax, (1 - e) * 22).multiply(d.q); if (d.drop && d.t > d.dur) { const z = Math.max(.6, 1 - (d.t - d.dur) * 2); d.m.scale.setScalar(1.25 * z * .8); d.m.traverse(o => { if (o.material) { o.material.transparent = true; o.material.opacity = .4; } }); } }
    this.r.render(this.s, this.cam);
  }
}
