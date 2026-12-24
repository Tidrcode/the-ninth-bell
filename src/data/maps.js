// The places of Harrowmere. Used by the engine (walking, distances) and by the 3D world (building it).
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const smooth = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const shore = x => 35 + 3 * Math.sin(x * 0.07 + 1) + 1.4 * Math.sin(x * 0.19);
const DOCK = { x: -8, z: 40, w: 3, d: 16 };
export const segDist = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };

const PATHS = [
  [[-30, 27], [-21, 25], [-12, 25], [-6, 17], [0, 9], [0, 2]], [[-12, 25], [-8, 33]],
  [[0, 2], [-9, 3], [-17, 1]], [[-17, 1], [-28, -3], [-39, -9], [-47, -10]],
  [[0, 2], [9, 1], [17, 0], [33, -3], [48, -5], [66, -4]], [[0, 2], [1, -10], [-1, -22], [0, -34]],
  [[1, -12], [10, -11]], [[-1, -22], [14, -27], [32, -31]], [[9, 1], [15, 10], [22, 16]], [[22, 16], [30, 26]], [[-28, -3], [-28, 7]],
];
export function pathDist(x, z) { let m = 99; for (const p of PATHS) for (let i = 1; i < p.length; i++) m = Math.min(m, segDist(x, z, p[i - 1], p[i])); return m; }

const HOUSES = [
  { id: 'inn', x: -17, z: -6, w: 13, d: 9, h: 4.4, tint: 0x8a5a3a, big: 1 },
  { id: 'hall', x: 11, z: -17, w: 12, d: 8, h: 4.6, tint: 0x6b6f5a, big: 1 },
  { id: 'elsbeth', x: 23, z: 11, w: 7, d: 6, h: 3, rot: -.08, tint: 0x7c6248 },
  { id: 'h1', x: -30, z: 11, w: 7, d: 6, h: 3, rot: .1, tint: 0x6f6a58 },
  { id: 'h2', x: -33, z: -13, w: 8, d: 6, h: 3.2, rot: -.12, tint: 0x80604a },
  { id: 'h3', x: 35, z: -9, w: 7, d: 6, h: 3, rot: .06, tint: 0x75684e },
  { id: 'h4', x: 33, z: 21, w: 7, d: 6, h: 3, rot: .12, tint: 0x6e5a4a },
  { id: 'h5', x: -13, z: -20, w: 7, d: 6, h: 3.1, rot: .09, tint: 0x77705a },
  { id: 'boathouse', x: -16, z: 30.5, w: 7, d: 5, h: 2.8, tint: 0x59605c, plain: 1 },
];
const b = (x, z, w, d, o = {}) => ({ x, z, w, d, ...o }), c = (x, z, r, o = {}) => ({ x, z, r, ...o });

function villageObstacles() {
  const o = HOUSES.map(h => b(h.x, h.z, h.w, h.d, { rot: h.rot, tall: 1 }));
  o.push(c(0, 0, 1.5), b(12.5, 6.5, 4.6, 2.4), // well, wagon
    b(20, -7, 7, 1, { tall: 1 }), b(23, -4.5, .6, 5, { tall: 1 }), c(20, -5, 1.1), c(17.6, -3.2, .5), // smithy
    b(0, -43, 7.4, 7.4, { tall: 1 }), // tower
    b(35, -39, 5, 5, { tall: 1 }), // mausoleum
    b(-52, -16, 7, 6, { tall: 1 }), c(-44, -17, .8), c(-46, -7, .7), // mill
    c(-30, 28, .8), c(-32.5, 29, .5), c(-28.5, 30.4, .5), // camp
    b(5, 5.2, 1.6, .4), b(-9.6, 27.2, 1.2, .9), b(-13.2, 26.6, 1.3, .9),
    b(64, -8.6, 1.6, 1.6, { tall: 1 }), b(64, .6, 1.6, 1.6, { tall: 1 }), c(50, 15, 1));
  for (let i = 0; i < 12; i++) { const x = 25 + (i % 4) * 4 + (i % 3) * .4, z = -31 - Math.floor(i / 4) * 4.4; if (Math.hypot(x - 35, z + 37) > 4.6) o.push(b(x, z, .9, .4, { grave: 1 })); }
  for (const [x, z] of [[-5, 4], [6, -3], [-4, -5], [3, 12], [26, 1], [-23, 2]]) o.push(c(x, z, .22, { lamp: 1 }));
  return o;
}
function makeVillage() {
  const obstacles = villageObstacles(), trees = [], r = rng(99);
  const clear = [[-30, 27, 9], [0, 0, 14], [0, -40, 11], [35, -36, 12], [-48, -12, 11], [20, -4, 9], [62, -4, 5], [50, 13, 8], [12, -14, 9], [22, 16, 5]];
  for (let n = 0; n < 9000 && trees.length < 430; n++) {
    const x = -78 + r() * 156, z = -68 + r() * 108, edge = Math.max(Math.abs(x) / 78, z < 0 ? -z / 68 : 0), p = edge > .72 ? 1 : (x > 38 ? .5 : .1);
    if (r() > p || z > shore(x) - 3 || pathDist(x, z) < 2.8 || clear.some(k => Math.hypot(x - k[0], z - k[1]) < k[2])) continue;
    if (HOUSES.some(h => Math.hypot(x - h.x, z - h.z) < 7) || trees.some(t => Math.hypot(t.x - x, t.z - z) < (edge > .72 ? 2.3 : 3.2))) continue;
    trees.push({ x, z, s: .8 + r() * .8, k: r() < (x < -38 ? .75 : .15) ? 2 : r() < .55 ? 0 : 1, a: r() * 6.3 });
  }
  trees.forEach(t => obstacles.push(c(t.x, t.z, .45 * t.s, { tree: 1 })));
  const rocks = []; for (let n = 0; n < 90; n++) { const x = -70 + r() * 140, z = -58 + r() * 92; if (pathDist(x, z) > 3 && z < shore(x) && !clear.some(k => Math.hypot(x - k[0], z - k[1]) < k[2] * .7) && !HOUSES.some(h => Math.hypot(x - h.x, z - h.z) < 6)) { const s = .3 + r() * .9; rocks.push({ x, z, s, a: r() * 6 }); if (s > .7) obstacles.push(c(x, z, s * .7, { rock: 1 })); } }
  const height = (x, z) => {
    const hill = 5.5 * (1 - smooth(8, 25, Math.hypot(x, z + 42))), n = .35 * Math.sin(x * .13) * Math.cos(z * .11) + .16 * Math.sin(x * .31 + z * .27);
    const s = smooth(-5, 5, z - shore(x)), edge = 5 * smooth(66, 84, Math.max(Math.abs(x), -z + 8));
    return (n * (1 - smooth(0, 1, hill / 6)) + hill + edge * (1 - s)) * (1 - s) + .25 - 2.1 * s;
  };
  return {
    id: 'harrowmere', name: 'Harrowmere', bounds: { x0: -72, x1: 72, z0: -62, z1: 49 }, obstacles, trees, rocks, houses: HOUSES, dock: DOCK, paths: PATHS, height,
    ground: (x, z, p) => (Math.abs(x - DOCK.x) < DOCK.w / 2 - p && z > 30 && z < DOCK.z + DOCK.d / 2 - p) || z < shore(x) - 1 - p,
    floorY: (x, z) => Math.abs(x - DOCK.x) < DOCK.w / 2 + .1 && z > 33 && z < 48.2 ? .55 : height(x, z),
    gates: [
      { outside: 1, x: -29, z: 27, r: 12, until: 'metOswin', msg: 'The mist turns you gently back toward the fire. Someone is sitting there. Best to speak with him first.' },
      { outside: 1, x: -20, z: 27, r: 22, until: 'ambushWon', msg: 'The mist thickens until you cannot see your own hands. Something is moving in it, between you and the village.' },
      { x: 64, z: -4, w: 2, d: 9, until: 'gateOpen', msg: 'The forest gate is barred with a chain as thick as your wrist. The Reeve\'s seal hangs from it.' },
    ],
    fires: [[-30, 28, 1.3, 1], [20, -5, 1.2, .8]], lamps: [[-5, 4], [6, -3], [-4, -5], [3, 12], [26, 1], [-23, 2]],
    start: { x: -27, z: 30.2 },
  };
}
const inside = (F, x, z, p) => { // union of rects, with padding applied by sampling corners
  const t = (a, b2) => F.some(f => Math.abs(a - f.x) <= f.w / 2 && Math.abs(b2 - f.z) <= f.d / 2);
  return p ? t(x + p, z + p) && t(x - p, z + p) && t(x + p, z - p) && t(x - p, z - p) : t(x, z);
};
function indoor(id, name, floors, o) {
  const xs = floors.flatMap(f => [f.x - f.w / 2, f.x + f.w / 2]), zs = floors.flatMap(f => [f.z - f.d / 2, f.z + f.d / 2]);
  return { id, name, indoor: 1, floors, bounds: { x0: Math.min(...xs) - 1, x1: Math.max(...xs) + 1, z0: Math.min(...zs) - 1, z1: Math.max(...zs) + 1 },
    ground: (x, z, p) => inside(floors, x, z, p), height: () => 0, floorY: () => 0, obstacles: [], gates: [], fires: [], lamps: [], ...o };
}
const inn = () => indoor('inn', 'The Drowned Lantern', [{ x: 0, z: 0, w: 20, d: 13 }], {
  obstacles: [b(-4.5, -3.6, 8, 1), b(0, -6.2, 3.6, 1.2, { tall: 1 }), c(5.5, 1.5, 1.05, { table: 1 }), c(-5, 2.6, 1.05, { table: 1 }), c(0.6, 3.4, 1.05, { table: 1 }), b(8.4, -4.4, 2, 3.4), b(-9.3, -5, 1, 2.6, { tall: 1 })],
  fires: [[0, -5.6, .7, 1]], start: { x: 0, z: 5.2 },
});
const belfry = () => indoor('belfry', 'The Belfry', [{ x: 0, z: 0, w: 12, d: 12 }], {
  obstacles: [c(0, 0, .5), b(-5.2, -5.2, .8, .8, { tall: 1 }), b(5.2, -5.2, .8, .8, { tall: 1 }), b(-5.2, 5.2, .8, .8, { tall: 1 }), b(5.2, 5.2, .8, .8, { tall: 1 })], high: 1, start: { x: 2.5, z: 4 },
});
const crypt = () => indoor('crypt', 'The Founders\' Crypt', [
  { x: 0, z: 20, w: 9, d: 9 }, { x: 0, z: 13, w: 4, d: 6 }, { x: 0, z: 4, w: 16, d: 13 }, { x: -10, z: 4, w: 6, d: 3.6 }, { x: -17, z: 4, w: 9, d: 9 },
  { x: 0, z: -5, w: 4, d: 6 }, { x: 0, z: -13, w: 13, d: 11 }, { x: 0, z: -21, w: 4, d: 6 }, { x: 0, z: -34, w: 22, d: 21 }], {
  obstacles: [...[[-4.5, 0], [4.5, 0], [-4.5, 8], [4.5, 8]].map(p => c(p[0], p[1], .7, { pillar: 1, tall: 1 })), ...[[-6.5, -29], [6.5, -29], [-6.5, -39], [6.5, -39]].map(p => c(p[0], p[1], .8, { pillar: 1, tall: 1 })),
    b(-19, 1.6, 1.2, 2.4, { tomb: 1 }), b(-15, 1.6, 1.2, 2.4, { tomb: 1 }), b(6.6, 4, 1.3, 2.6, { tomb: 1 }), b(-2.9, 21.5, 1.3, 2.4, { tomb: 1 }), c(0, -42, 1.1), c(2.6, 18.2, .6)],
  gates: [{ x: 0, z: -20, w: 4, d: 1, until: 'bellsSolved', msg: 'The door is one slab of black stone. Eight lines are cut in it. Below the eighth, a ninth has been chiselled away.' }],
  fires: [[2.6, 18.2, .9, 1]], start: { x: 0, z: 22.6 },
});
export const MAPS = { harrowmere: makeVillage(), inn: inn(), belfry: belfry(), crypt: crypt() };

// People. `at` may depend on the story so far. look: see world/models.js
export const NPCS = {
  oswin: { name: 'Brother Oswin', at: f => f.ambushWon ? { zone: 'harrowmere', x: -3.5, z: 7.5, r: 2.4 } : { zone: 'harrowmere', x: -32, z: 26, r: .8 },
    look: { race: 'human', skin: 0xd9b394, hair: 0xb8b2a4, hairStyle: 'tonsure', beard: 1, cloth: 0x5d4b3a, cloth2: 0x8a6d43, robe: 1, prop: 'book' } },
  maren: { name: 'Maren Holloway', at: f => f.marenJailed ? { zone: 'harrowmere', x: 17.2, z: -11.5, r: 0 } : { zone: 'harrowmere', x: 4.6, z: -36.5, r: -.6 },
    look: { race: 'human', skin: 0xb98a68, hair: 0x3a2c26, hairStyle: 'braid', cloth: 0x3e5a5e, cloth2: 0xc2b28a, cloak: 0x2b3b40 } },
  pip: { name: 'Pip', at: f => f.pipFate === 'home' ? { zone: 'harrowmere', x: 20.5, z: 15.6, r: 0 } : f.pipFate === 'oswin' ? { zone: 'harrowmere', x: -5.6, z: 8, r: .5 } : { zone: 'harrowmere', x: 17, z: 17, r: 1.2 },
    look: { race: 'human', height: .62, skin: 0xe0b48f, hair: 0xa8602f, hairStyle: 'mop', cloth: 0x86683c, cloth2: 0x4c4636 } },
  elsbeth: { name: 'Elsbeth Tarn', at: () => ({ zone: 'harrowmere', x: 23.6, z: 15.4, r: 0 }),
    look: { race: 'human', skin: 0xe0b48f, hair: 0xa8602f, hairStyle: 'bun', cloth: 0x6d3f3b, cloth2: 0xcfc2a2, skirt: 1 } },
  thessaly: { name: 'Thessaly Vane', at: () => ({ zone: 'harrowmere', x: 12.4, z: 9, r: 0 }),
    look: { race: 'elf', skin: 0xc9b7c4, hair: 0xe6e0ea, hairStyle: 'long', cloth: 0x4a3358, cloth2: 0xc79a4a, cloak: 0x2a1f38, hat: 1, skirt: 1 } },
  hob: { name: 'Hob Marrick', at: () => ({ zone: 'harrowmere', x: 18.6, z: -1.4, r: 0 }),
    look: { race: 'human', skin: 0x7d543c, hair: 0x1e1a18, hairStyle: 'short', beard: 1, cloth: 0x4b3a2e, cloth2: 0x2f2a28, wide: 1.2 } },
  reeve: { name: 'Reeve Aldric Thorne', at: () => ({ zone: 'harrowmere', x: 9, z: -10.8, r: 0 }),
    look: { race: 'human', skin: 0xd6a988, hair: 0x54504c, hairStyle: 'short', cloth: 0x34404a, cloth2: 0xa8803c, cloak: 0x5a2622, armor: 'chain', weapon: 'sword' } },
  wynn: { name: 'Wynn Calloway', at: () => ({ zone: 'inn', x: -4.5, z: -4.9, r: 0 }),
    look: { race: 'halfling', skin: 0xd9a47c, hair: 0x5e3b22, hairStyle: 'bun', cloth: 0x5b6b3f, cloth2: 0xe0d5b8, skirt: 1, height: .82 } },
  durgan: { name: 'Durgan Ashmantle', at: () => ({ zone: 'inn', x: 7.2, z: 1.7, r: -1.5 }),
    look: { race: 'dwarf', skin: 0xc48f6e, hair: 0x9a4a24, hairStyle: 'short', beard: 2, cloth: 0x3f3f45, cloth2: 0x8c6a3a, armor: 'leather' } },
};
// Things you can touch. `if` hides them until the story allows it.
export const THINGS = [
  { id: 'fire_camp', zone: 'harrowmere', x: -30, z: 28, label: 'Rest by the fire', kind: 'fire' },
  { id: 'locker', zone: 'harrowmere', x: -13.2, z: 26.6, label: 'Boathouse locker', kind: 'chest', if: f => f.metOswin },
  { id: 'board', zone: 'harrowmere', x: 5, z: 5.2, label: 'Notice board', kind: 'look' },
  { id: 'well', zone: 'harrowmere', x: 0, z: 0, label: 'The well', kind: 'look', reach: 3.4 },
  { id: 'inn_door', zone: 'harrowmere', x: -17, z: -1, label: 'Enter The Drowned Lantern', kind: 'door' },
  { id: 'dock', zone: 'harrowmere', x: -8, z: 47, label: 'The end of the dock', kind: 'look' },
  { id: 'tower_door', zone: 'harrowmere', x: 0, z: -38.8, label: 'The bell tower', kind: 'door' },
  { id: 'crypt_door', zone: 'harrowmere', x: 35, z: -36, label: 'The Founders\' crypt', kind: 'door' },
  { id: 'mill', zone: 'harrowmere', x: -48, z: -12.4, label: 'Search the drowned mill', kind: 'look', if: f => f.millWon },
  { id: 'millchest', zone: 'harrowmere', x: -56, z: -9.5, label: 'Half-sunk coffer', kind: 'chest', if: f => f.millWon },
  { id: 'shrine', zone: 'harrowmere', x: 50, z: 15, label: 'The antlered shrine', kind: 'look' },
  { id: 'gate', zone: 'harrowmere', x: 63, z: -4, label: 'The forest gate', kind: 'door', reach: 4 },
  { id: 'inn_out', zone: 'inn', x: 0, z: 6.2, label: 'Back to the square', kind: 'door' },
  { id: 'inn_bed', zone: 'inn', x: 8.4, z: -4.4, label: 'Sleep in a real bed', kind: 'fire', reach: 3.4 },
  { id: 'rope', zone: 'belfry', x: 0, z: 0, label: 'The bell ropes', kind: 'look' },
  { id: 'boards', zone: 'belfry', x: -3.6, z: 2.6, label: 'A loose floorboard', kind: 'look', if: f => f.sawRope },
  { id: 'belfry_out', zone: 'belfry', x: 4, z: 4.2, label: 'Climb down', kind: 'door' },
  { id: 'crypt_out', zone: 'crypt', x: 0, z: 24.2, label: 'Up into the air', kind: 'door' },
  { id: 'fire_crypt', zone: 'crypt', x: 2.6, z: 18.2, label: 'Rest by the brazier', kind: 'fire' },
  { id: 'tomb', zone: 'crypt', x: -17, z: 7.6, label: 'A reading desk', kind: 'look' },
  { id: 'cryptchest', zone: 'crypt', x: -20, z: 5.5, label: 'Founders\' chest', kind: 'chest' },
  { id: 'bell_flame', zone: 'crypt', x: -5, z: -15.5, label: 'Bell marked with a Flame', kind: 'bell', if: f => !f.bellsSolved },
  { id: 'bell_tide', zone: 'crypt', x: -2.4, z: -10, label: 'Bell marked with a Wave', kind: 'bell', if: f => !f.bellsSolved },
  { id: 'bell_grave', zone: 'crypt', x: 2.4, z: -10, label: 'Bell marked with a Grave', kind: 'bell', if: f => !f.bellsSolved },
  { id: 'bell_stone', zone: 'crypt', x: 5, z: -15.5, label: 'Bell marked with a Mountain', kind: 'bell', if: f => !f.bellsSolved },
  { id: 'clapper', zone: 'crypt', x: 0, z: -42, label: 'The thing on the altar', kind: 'look', if: f => f.wardenDown && !f.clapper },
];
