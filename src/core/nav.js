// Walkability grid + A* path finding, shared by the rules engine and the client.
const C = 0.5, PAD = 0.34;
function inBox(o, x, z, pad) {
  let dx = x - o.x, dz = z - o.z;
  if (o.rot) { const c = Math.cos(o.rot), s = Math.sin(o.rot); [dx, dz] = [dx * c - dz * s, dx * s + dz * c]; }
  return Math.abs(dx) < o.w / 2 + pad && Math.abs(dz) < o.d / 2 + pad;
}
export const hits = (o, x, z, pad = 0) => o.r ? Math.hypot(x - o.x, z - o.z) < o.r + pad : inBox(o, x, z, pad);

export class Nav {
  constructor(map) {
    this.map = map; const b = map.bounds;
    this.nx = Math.ceil((b.x1 - b.x0) / C); this.nz = Math.ceil((b.z1 - b.z0) / C);
    this.block = new Uint8Array(this.nx * this.nz); this.tall = new Uint8Array(this.nx * this.nz); this.low = new Uint8Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x = b.x0 + (i + .5) * C, z = b.z0 + (j + .5) * C;
      if (!map.ground(x, z, PAD)) { this.block[j * this.nx + i] = 1; if (map.indoor && !map.ground(x, z, 0)) this.tall[j * this.nx + i] = 1; }
    }
    for (const o of map.obstacles) {
      const R = (o.r || Math.hypot(o.w, o.d) / 2) + 1;
      const i0 = Math.max(0, Math.floor((o.x - R - b.x0) / C)), i1 = Math.min(this.nx - 1, Math.ceil((o.x + R - b.x0) / C));
      const j0 = Math.max(0, Math.floor((o.z - R - b.z0) / C)), j1 = Math.min(this.nz - 1, Math.ceil((o.z + R - b.z0) / C));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = b.x0 + (i + .5) * C, z = b.z0 + (j + .5) * C, k = j * this.nx + i;
        if (hits(o, x, z, PAD)) this.block[k] = 1;
        if (hits(o, x, z, 0.1)) (o.tall ? this.tall : this.low)[k] = 1;
      }
    }
  }
  idx(x, z) {
    const b = this.map.bounds, i = Math.floor((x - b.x0) / C), j = Math.floor((z - b.z0) / C);
    return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i;
  }
  gate(x, z, f) {
    for (const g of this.map.gates || []) if (!f[g.until] && (g.outside ? Math.hypot(x - g.x, z - g.z) > g.r : hits(g, x, z, PAD))) return g;
    return null;
  }
  walkable(x, z, f = {}) { const k = this.idx(x, z); return k >= 0 && !this.block[k] && !this.gate(x, z, f); }
  walkLine(a, b, f = {}) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.2) || 1;
    for (let i = 0; i <= n; i++) if (!this.walkable(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, f)) return false;
    return true;
  }
  // 0 = clear, 1 = partial cover, 2 = blocked
  sight(a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.25) || 1; let c = 0;
    for (let i = 1; i < n; i++) {
      const k = this.idx(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n); if (k < 0) return 2;
      if (this.tall[k]) return 2; if (this.low[k]) c = 1;
    }
    return c;
  }
  nearest(x, z, f = {}, max = 8) {
    if (this.walkable(x, z, f)) return { x, z };
    for (let r = 0.5; r <= max; r += 0.5) for (let a = 0; a < 16; a++) {
      const X = x + Math.cos(a * Math.PI / 8) * r, Z = z + Math.sin(a * Math.PI / 8) * r; if (this.walkable(X, Z, f)) return { x: X, z: Z };
    }
    return null;
  }
  path(a, b, f = {}) {
    b = this.nearest(b.x, b.z, f); if (!b) return null;
    if (this.walkLine(a, b, f)) return [{ x: a.x, z: a.z }, b];
    const s0 = this.nearest(a.x, a.z, f, 3); if (!s0) return null;
    const nx = this.nx, B = this.map.bounds, start = this.idx(s0.x, s0.z), goal = this.idx(b.x, b.z);
    const gx = goal % nx, gz = (goal / nx) | 0, g = new Map([[start, 0]]), from = new Map(), closed = new Set();
    const heap = [[0, start]];
    const push = e => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    const pt = k => ({ x: B.x0 + (k % nx + .5) * C, z: B.z0 + (((k / nx) | 0) + .5) * C });
    const free = k => { if (this.block[k]) return false; const p = pt(k); return !this.gate(p.x, p.z, f); };
    let found = false;
    while (heap.length) {
      const k = pop()[1]; if (closed.has(k)) continue; closed.add(k); if (k === goal) { found = true; break; }
      const i = k % nx, j = (k / nx) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue; const I = i + dx, J = j + dz; if (I < 0 || J < 0 || I >= nx || J >= this.nz) continue;
        const n = J * nx + I; if (closed.has(n) || !free(n)) continue;
        if (dx && dz && (this.block[j * nx + I] || this.block[J * nx + i])) continue;
        const c = g.get(k) + (dx && dz ? 1.414 : 1); if (c >= (g.get(n) ?? 1e9)) continue;
        g.set(n, c); from.set(n, k); const hx = Math.abs(I - gx), hz = Math.abs(J - gz); push([c + Math.max(hx, hz) + .414 * Math.min(hx, hz), n]);
      }
    }
    if (!found) return null;
    const raw = [b]; for (let k = goal; k !== start; k = from.get(k)) raw.push(pt(k)); raw.push({ x: a.x, z: a.z }); raw.reverse();
    const out = [raw[0]]; let i = 0;
    while (i < raw.length - 1) { let j = Math.min(raw.length - 1, i + 60); while (j > i + 1 && !this.walkLine(raw[i], raw[j], f)) j--; out.push(raw[j]); i = j; }
    return out;
  }
}
export const pathLen = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z); return l; };
export function cutPath(p, max) {
  const out = [p[0]]; let left = max;
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z);
    if (d <= left) { out.push(p[i]); left -= d; } else { if (left > .05) out.push({ x: p[i - 1].x + (p[i].x - p[i - 1].x) * left / d, z: p[i - 1].z + (p[i].z - p[i - 1].z) * left / d }); break; }
  }
  return out;
}
