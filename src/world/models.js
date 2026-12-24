// People, beasts and their gear. Everything is made from simple shapes and animated by hand.
import * as THREE from 'three';
import { B, MAT, reseed } from './build.js';
const G = () => new THREE.Group();
const pivot = (parent, x, y, z) => { const g = G(); g.position.set(x, y, z); parent.add(g); return g; };
export const SKINS = [0xf0cfae, 0xe0b48f, 0xc48f6e, 0x9a6a4c, 0x6d472f, 0x8b9a6b, 0x6f8a6a, 0xb7bcc9];
export const HAIRS = [0x1e1a18, 0x4a2f20, 0x8a5a2c, 0xc79a52, 0xa8482a, 0xb8b2a4, 0xe9e6df, 0x3f5a63];
export const CLOTHS = [0x7a2f2b, 0x2f5a5e, 0x3f5a34, 0x3a3f66, 0x6a4a2a, 0x57335a, 0x8a6a2a, 0x34363c];
export const HAIR_STYLES = ['short', 'long', 'braid', 'bun', 'mop', 'bald'];

export function weaponMesh(kind) {
  const g = G(), wood = new B(), met = new B(.03), glow = new B(0); let m = 0, gl = 0;
  if (kind === 'axe') { wood.cyl(.03, .035, .95, 0x6b4a2c, 0, .25, 0); met.box(.05, .26, .22, 0xaab0b4, 0, .62, .13).box(.06, .12, .1, 0x7d8488, 0, .62, -.03); m = 1; }
  else if (kind === 'sword') { wood.cyl(.03, .03, .2, 0x3d2a20, 0, 0, 0); met.box(.03, .82, .085, 0xc6d0d4, 0, .55, 0).box(.06, .05, .26, 0x9a7a3c, 0, .12, 0).ball(.04, 0x9a7a3c, 0, -.11, 0).cone(.045, .12, 0xc6d0d4, 0, 1.01, 0, { sx: .4, seg: 4 }); m = 1; }
  else if (kind === 'hammer') { wood.cyl(.035, .035, 1, 0x4c3524, 0, .22, 0); met.box(.2, .22, .42, 0x8d9296, 0, .68, 0).box(.22, .06, .44, 0xb98a3e, 0, .68, 0); m = 1; }
  else if (kind === 'mace') { wood.cyl(.03, .03, .6, 0x4c3524, 0, .1, 0); met.lathe([[.03, 0], [.13, .02], [.1, .12], [.08, .24], [.02, .3]], 0x9a8048, 0, .36, 0).ball(.05, 0x6d5a33, 0, .34, 0); m = 1; }
  else if (kind === 'staff') { wood.cyl(.03, .04, 1.7, 0x5c432c, 0, .25, 0).tor(.13, .025, 0x5c432c, 0, 1.18, 0, { arc: 4.6, rz: .6 }); glow.ball(.07, 0x8fe0ee, 0, 1.18, 0); gl = 1; }
  else if (kind === 'daggers') { wood.cyl(.025, .025, .13, 0x2c2420, 0, 0, 0); met.box(.02, .36, .06, 0xc6d0d4, 0, .26, 0).box(.04, .03, .13, 0x777c80, 0, .08, 0); m = 1; }
  else if (kind === 'bow') { wood.tor(.55, .024, 0x7a5430, -.28, 0, 0, { arc: 2.2, rz: -1.1, ry: 0, seg: 16 }); wood.cyl(.005, .005, .96, 0xd9d2bd, -.03, 0, 0, { seg: 4 }); }
  if (wood.g.length) g.add(wood.mesh(MAT.world)); if (m) g.add(met.mesh(MAT.metal)); if (gl) { const o = glow.mesh(MAT.glow, false); g.add(o); }
  return g;
}

export function makeHuman(L) {
  reseed(((L.hair || 1) * 13 + (L.cloth || 3)) % 2147483000 + 5);
  const root = G(), body = pivot(root, 0, 0, 0), r = { root, body, kind: 'human' }, wide = (L.race === 'dwarf' ? 1.28 : L.race === 'halforc' ? 1.18 : L.race === 'elf' ? .9 : 1) * (L.wide || 1);
  const skin = L.skin ?? SKINS[0], hair = L.hair ?? HAIRS[1], cl = L.cloth ?? CLOTHS[0], c2 = L.cloth2 ?? 0x5a4a38, boots = 0x3a2c22, robe = L.robe || L.armor === 'robe', mail = L.armor === 'chain', lea = L.armor === 'leather';
  const mat = L.ghost ? MAT.ghost : MAT.char, top = mail ? 0x8b949a : lea ? 0x6a4a30 : cl;
  const hips = pivot(body, 0, .82, 0), torso = pivot(hips, 0, .04, 0); r.hips = hips; r.torso = torso;
  const t = new B(.02);
  t.lathe([[.001, -.1], [.17 * wide, -.09], [.175 * wide, .05], [.17 * wide, .18], [.225 * wide, .38], [.2 * wide, .49], [.09, .56], [.001, .57]], top, 0, 0, 0, { sz: .74 });
  t.cyl(.182 * wide, .19 * wide, .07, 0x33261d, 0, .03, 0, { sz: .78, seg: 14 }).box(.07, .07, .03, 0xb08a45, 0, .03, .145 * wide);
  if (lea || mail) { t.ball(.105, mail ? 0x737c82 : 0x553a26, -.235 * wide, .43, 0, { sy: .8 }).ball(.105, mail ? 0x737c82 : 0x553a26, .235 * wide, .43, 0, { sy: .8 }); t.box(.05, .5, .02, 0x3a2a1e, .05, .25, .165 * wide, { rz: .5 }); }
  if (mail) t.box(.24 * wide, .34, .02, cl, 0, .2, .165 * wide);
  if (robe || L.skirt) t.lathe([[.18 * wide, .06], [.22 * wide, -.2], [.3 * wide, -.74]], robe ? cl : c2, 0, 0, 0, { sz: .85 }); else t.lathe([[.18 * wide, .02], [.235 * wide, -.22]], top, 0, 0, 0, { sz: .84 });
  if (!mail && !lea) t.tor(.1, .035, c2, 0, .52, 0, { rx: Math.PI / 2 });
  torso.add(t.mesh(mat));
  if (L.cloak !== undefined) { const ck = pivot(torso, 0, .5, -.13); const k = new B(.02); k.add(new THREE.CylinderGeometry(.2 * wide, .4 * wide, 1.12, 10, 3, true, Math.PI * .56, Math.PI * .88).toNonIndexed(), L.cloak, 0, -.55, .12).tor(.13, .05, L.cloak, 0, .02, .12, { rx: Math.PI / 2 }); const m = k.mesh(cloakMat(mat)); ck.add(m); r.cloak = ck; }
  // head
  const head = pivot(torso, 0, .58, 0); r.head = head; const h = new B(.015);
  h.cyl(.06, .07, .12, skin, 0, .02, 0).ball(.155, skin, 0, .2, 0, { sy: 1.14, sz: 1.02 }).ball(.028, skin, 0, .18, .16, { sy: 1.2 });
  if (!L.faceless) { h.ball(.021, 0x1a1512, -.058, .215, .137).ball(.021, 0x1a1512, .058, .215, .137).box(.055, .014, .02, hair, -.06, .262, .145, { rz: .08 }).box(.055, .014, .02, hair, .06, .262, .145, { rz: -.08 }).box(.06, .012, .02, 0x7a4438, 0, .118, .142); }
  if (L.race === 'elf') h.cone(.04, .2, skin, -.18, .24, -.02, { rz: 1.1, ry: .3, sz: .5 }).cone(.04, .2, skin, .18, .24, -.02, { rz: -1.1, ry: -.3, sz: .5 }); else h.ball(.035, skin, -.155, .19, 0, { sx: .6 }).ball(.035, skin, .155, .19, 0, { sx: .6 });
  if (L.race === 'halforc') h.cone(.017, .075, 0xeee6cf, -.045, .135, .152).cone(.017, .075, 0xeee6cf, .045, .135, .152).box(.2, .035, .05, skin, 0, .265, .12);
  const hs = L.hairStyle || 'short';
  if (hs !== 'bald' && !L.faceless) {
    if (hs === 'tonsure') h.tor(.145, .042, hair, 0, .22, -.01, { rx: Math.PI / 2 }); else { h.ball(.168, hair, 0, .245, -.026, { sy: 1.02 }).ball(.07, hair, -.09, .335, .085, { sy: .55 }).ball(.075, hair, .04, .35, .09, { sy: .5 }); }
    if (hs === 'long') h.ball(.15, hair, 0, .07, -.1, { sy: 1.7, sz: .55 }).ball(.05, hair, -.15, .12, .02, { sy: 2.6 }).ball(.05, hair, .15, .12, .02, { sy: 2.6 });
    if (hs === 'braid') for (let i = 0; i < 6; i++) h.ball(.056 - i * .004, hair, .03 * Math.sin(i), .14 - i * .085, -.16 - i * .008);
    if (hs === 'bun') h.ball(.085, hair, 0, .37, -.12); if (hs === 'mop') for (let i = 0; i < 9; i++) h.ball(.065, hair, .13 * Math.cos(i * .7), .3 + .04 * Math.sin(i * 2), .11 * Math.sin(i * .7) - .01);
  }
  if (L.beard) { h.ball(.12, hair, 0, .09, .07, { sy: L.beard > 1 ? 1.6 : 1, sz: .8 }).ball(.05, hair, -.09, .15, .09).ball(.05, hair, .09, .15, .09); if (L.beard > 1) h.ball(.075, hair, 0, -.1, .1, { sy: 1.6 }).cyl(.035, .035, .04, 0xc09a4a, 0, -.12, .12); }
  if (L.hat) h.cyl(.34, .34, .025, 0x241a30, 0, .33, 0, { seg: 18 }).cyl(.11, .17, .24, 0x241a30, 0, .44, 0, { rz: .1 }).cyl(.172, .176, .045, 0xc79a4a, 0, .36, 0);
  if (L.hood) h.ball(.2, L.hood, 0, .23, -.045, { sy: 1.15 }).tor(.15, .045, L.hood, 0, .2, .05, { rx: .1 });
  head.add(h.mesh(mat));
  // limbs
  const arm = s => { const a = pivot(torso, s * .245 * wide, .42, 0), b = new B(.02); b.cap(.066, .2, mail ? 0x737c82 : top, 0, -.13, 0); a.add(b.mesh(mat)); const e = pivot(a, 0, -.29, 0), f = new B(.02); f.cap(.05, .17, robe ? cl : skin, 0, -.1, 0).cyl(.062, .058, .13, lea || mail ? 0x3f2d20 : c2, 0, -.13, 0).ball(.062, skin, 0, -.27, 0); e.add(f.mesh(mat)); const hd = pivot(e, 0, -.27, .02); return { a, e, hd }; };
  const leg = s => { const a = pivot(hips, s * .1 * wide, -.04, 0), b = new B(.02); b.cap(.08, .22, c2, 0, -.17, 0); a.add(b.mesh(mat)); const k = pivot(a, 0, -.37, 0), f = new B(.02); f.cap(.066, .2, boots, 0, -.16, 0).box(.12, .09, .25, boots, 0, -.36, .04); k.add(f.mesh(mat)); return { a, k }; };
  r.L = arm(-1); r.R = arm(1); r.l = leg(-1); r.r = leg(1);
  r.setWeapon = k => { if (r.wk === k) return; r.wk = k; for (const hd of [r.L.hd, r.R.hd]) hd.clear(); if (!k) return; const w = weaponMesh(k); w.rotation.x = Math.PI / 2; if (k === 'bow') { w.rotation.set(0, Math.PI / 2, 0); r.L.hd.add(w); } else r.R.hd.add(w); if (k === 'staff') w.rotation.x = .25; if (k === 'daggers') { const o = weaponMesh(k); o.rotation.x = Math.PI / 2; r.L.hd.add(o); } };
  if (L.prop === 'book') { const b = new B(); b.box(.3, .05, .38, 0x5a2a22, 0, 0, .05).box(.27, .055, .35, 0xe4d9ba, 0, .005, .05); const m = b.mesh(MAT.char); m.position.set(.1, 0, .05); r.L.hd.add(m); r.holds = 1; }
  if (L.weapon) r.setWeapon(L.weapon);
  root.scale.setScalar(L.height || ({ human: 1, elf: 1.05, dwarf: .78, halfling: .68, halforc: 1.12 }[L.race] || 1)); if (L.race === 'dwarf') { root.scale.x *= 1.08; }
  r.h = 1.75 * root.scale.y; return r;
}
const cm = new Map(); const cloakMat = m => { if (!cm.has(m)) { const c = m.clone(); c.side = THREE.DoubleSide; cm.set(m, c); } return cm.get(m); };

function bones(o = {}) {
  const r = makeHuman({ race: 'human', faceless: 1, skin: 0xd8d0b6, cloth: 0x4a4238, cloth2: 0xbfb79c, hairStyle: 'bald', armor: o.bow ? undefined : 'leather' });
  const h = new B(0); h.ball(.045, 0x15100c, -.058, .215, .125).ball(.045, 0x15100c, .058, .215, .125).box(.1, .02, .03, 0x15100c, 0, .11, .14); r.head.add(h.mesh()); const e = new B(0); e.ball(.016, 0x7fe3ff, -.058, .215, .166).ball(.016, 0x7fe3ff, .058, .215, .166); r.head.add(e.mesh(MAT.glow, false));
  r.root.scale.set(.88, 1.04, .88); r.setWeapon(o.bow ? 'bow' : 'sword'); return r;
}
function quad(o) {
  const root = G(), body = pivot(root, 0, 0, 0), r = { root, body, kind: 'quad', legs: [], h: o.h }, b = new B(.05), c = o.col;
  b.cap(.24, .72, c, 0, .78, 0, { rx: Math.PI / 2, sx: .85 }).ball(.29, c, 0, .84, .36, { sy: 1.05 }).cap(.05, .4, c, 0, .82, -.72, { rx: -1 }); for (let i = 0; i < 6; i++) b.cone(.06, .2, o.col2, 0, 1.08, .4 - i * .16, { rx: -.5 }); body.add(b.mesh(o.mat || MAT.char));
  const head = pivot(body, 0, 1.02, .62); r.head = head; const h = new B(.04); h.ball(.17, c, 0, .03, .05).cap(.085, .2, c, 0, -.03, .26, { rx: Math.PI / 2 }).cone(.05, .17, o.col2, -.1, .2, 0).cone(.05, .17, o.col2, .1, .2, 0); head.add(h.mesh(o.mat || MAT.char));
  const e = new B(0); e.ball(.025, o.eye, -.08, .07, .19).ball(.025, o.eye, .08, .07, .19); head.add(e.mesh(MAT.glow, false));
  if (o.antlers) { const a = new B(.05); for (const s of [-1, 1]) { a.cyl(.02, .035, .6, 0xe6dfcc, s * .2, .42, -.05, { rz: -s * .6 }); for (let i = 0; i < 3; i++) a.cyl(.008, .022, .36, 0xe6dfcc, s * (.2 + i * .12), .56 + i * .1, .06, { rz: s * (.35 - i * .4), rx: .4 }); } for (let i = 0; i < 5; i++) a.cyl(.016, .016, .4, 0xe6dfcc, -.14 + i * .07, 0, .3, { rx: .3 }); head.add(a.mesh()); }
  for (const [x, z] of [[-.15, .36], [.15, .36], [-.15, -.34], [.15, -.34]]) { const p = pivot(body, x, .68, z), l = new B(.03); l.cap(.06, .5, c, 0, -.34, 0).ball(.075, o.col2, 0, -.63, .03); p.add(l.mesh(o.mat || MAT.char)); r.legs.push(p); }
  root.scale.setScalar(o.s || 1); return r;
}
export function makeEnemy(k) {
  if (k === 'bones') return bones(); if (k === 'bonearcher') return bones({ bow: 1 });
  if (k === 'hound') return quad({ col: 0x2f3a33, col2: 0x4d5a3c, eye: 0xd8ff6a, s: .95, h: 1.3 });
  if (k === 'stag') return quad({ col: 0x8d8f86, col2: 0xc9c7b8, eye: 0x9ff0ff, s: 1.5, h: 2.6, antlers: 1 });
  if (k === 'hollow') { const r = makeHuman({ race: 'human', faceless: 1, skin: 0xb9c6cb, cloth: 0x49545c, cloth2: 0x3a444b, cloak: 0x343d44, hood: 0x3b454c, robe: 1, ghost: 1 }); r.float = 1; return r; }
  if (k === 'drowned') { const r = makeHuman({ race: 'human', faceless: 1, skin: 0x6f8a7c, cloth: 0x3c4a40, cloth2: 0x2e3830, wide: 1.25, skirt: 1 }); const w = new B(); for (let i = 0; i < 9; i++) w.box(.04, .3 + .1 * (i % 3), .02, 0x4c6a3a, .17 * Math.cos(i * .7), .16, .15 * Math.sin(i * .7), { rz: .15 * Math.sin(i) }); r.head.add(w.mesh()); const e = new B(0); e.ball(.024, 0xcff7d0, -.058, .215, .14).ball(.024, 0xcff7d0, .058, .215, .14); r.head.add(e.mesh(MAT.glow, false)); r.root.scale.setScalar(1.15); r.hunch = 1; r.h = 2; return r; }
  if (k === 'warden') {
    const r = makeHuman({ race: 'human', faceless: 1, skin: 0x3a3632, cloth: 0x3b3340, cloth2: 0x2a2630, armor: 'chain', wide: 1.5, robe: 1, cloak: 0x241d2a, hairStyle: 'bald' }); r.head.clear();
    const b = new B(.03); b.lathe([[.001, .62], [.1, .6], [.2, .5], [.24, .3], [.28, .12], [.38, -.02], [.36, -.05], [.001, .02]], 0xa87c3a, 0, .02, 0, { seg: 20 }).tor(.26, .02, 0x6e4d22, 0, .2, 0, { rx: Math.PI / 2 }).tor(.09, .025, 0x6e4d22, 0, .7, 0); r.head.add(b.mesh(MAT.metal)); const e = new B(0); e.box(.2, .02, .02, 0xffb75e, 0, .12, .27); r.head.add(e.mesh(MAT.glow, false));
    const p = new B(.03); for (const s of [-1, 1]) p.lathe([[.001, .2], [.12, .16], [.17, .02], [.22, -.06]], 0x8f6a34, s * .38, .4, 0); r.torso.add(p.mesh(MAT.metal)); r.setWeapon('hammer'); r.R.hd.scale.setScalar(1.3); r.root.scale.setScalar(1.75); r.h = 3.4; return r;
  }
  // wisp
  const root = G(), body = pivot(root, 0, 1.1, 0), b = new B(.05); b.ball(.24, 0xaccbd2, 0, .12, 0).cone(.3, .9, 0x7e9aa3, 0, -.4, 0, { rx: Math.PI, seg: 8 }).ball(.1, 0x6e8b95, -.26, -.05, .12, { sy: 2 }).ball(.1, 0x6e8b95, .26, -.05, .12, { sy: 2 }); body.add(b.mesh(MAT.ghost));
  const e = new B(0); e.ball(.045, 0xeaffff, -.08, .14, .21).ball(.045, 0xeaffff, .1, .11, .2).ball(.03, 0xeaffff, 0, .02, .22, { sy: 2 }); body.add(e.mesh(MAT.glow, false)); return { root, body, kind: 'wisp', h: 1.7 };
}

// Animation. a = { speed, act, t (0..1 through the act), down, talk }
export function pose(r, T, a, dt) {
  const k = Math.min(1, dt * 12), L = (o, p, v) => { o[p] += (v - o[p]) * k; }; r.ph = (r.ph || 0) + dt * (a.speed > .3 ? 4.6 + a.speed * .95 : 0); const s = Math.sin(r.ph), m = Math.min(1, a.speed / 3), br = Math.sin(T * 1.8 + (r.off || (r.off = Math.random() * 9)));
  const hit = a.act === 'hit' ? Math.sin(a.t * Math.PI) : 0, sw = a.act === 'swing' ? a.t : -1, cast = a.act === 'cast' ? Math.sin(a.t * Math.PI) : 0, shoot = a.act === 'shoot' ? a.t : -1;
  if (r.kind === 'wisp') { r.body.position.y = 1.1 + br * .13; r.body.rotation.y = Math.sin(T * .7 + r.off) * .25; r.body.position.z = sw >= 0 ? Math.sin(sw * Math.PI) * .8 : 0; r.body.scale.setScalar(a.down ? Math.max(.01, r.body.scale.x - dt * 1.6) : 1 + hit * .3); return; }
  if (r.kind === 'quad') { r.legs.forEach((l, i) => L(l.rotation, 'x', Math.sin(r.ph + (i % 3 ? Math.PI : 0)) * .75 * m)); r.head.rotation.x = br * .05 + (sw >= 0 ? Math.sin(sw * Math.PI) * .7 : 0); r.body.position.z = sw >= 0 ? Math.sin(sw * Math.PI) * .6 : -hit * .25; L(r.body.rotation, 'z', a.down ? 1.5 : 0); L(r.body.position, 'y', a.down ? .1 : Math.abs(s) * .07 * m); return; }
  if (a.down) { L(r.body.rotation, 'x', -1.5); L(r.body.position, 'y', .16); L(r.L.a.rotation, 'z', -1); L(r.R.a.rotation, 'z', 1); return; }
  L(r.body.rotation, 'x', m * .08 + (r.hunch ? .25 : 0) - hit * .3); r.body.position.y = (r.body.position.y > .12 ? r.body.position.y * .8 : 0) * .5 + Math.abs(s) * .045 * m + (r.float ? .12 + br * .05 : 0);
  L(r.l.a.rotation, 'x', -s * .8 * m); L(r.r.a.rotation, 'x', s * .8 * m); L(r.l.k.rotation, 'x', Math.max(0, s) * .95 * m); L(r.r.k.rotation, 'x', Math.max(0, -s) * .95 * m);
  r.torso.scale.y = 1 + br * .008; L(r.torso.rotation, 'y', s * .1 * m); L(r.head.rotation, 'x', a.talk ? Math.sin(T * 5) * .06 : br * .025); L(r.head.rotation, 'y', a.talk ? Math.sin(T * 1.7) * .14 : Math.sin(T * .4 + r.off) * .16 * (1 - m));
  let la = s * .65 * m, ra = -s * .65 * m, le = -.25 - m * .4, re = -.3 - m * .4, lz = -.1, rz = .1;
  if (r.wk === 'staff') { ra = -.45 + ra * .3; re = -.75; } if (r.holds) { la = -.75; le = -1; } if (a.talk && !r.holds) { la = -.4 + Math.sin(T * 2.3) * .25; le = -1.1 + Math.sin(T * 3.1) * .25; }
  if (a.guard && !cast) { ra = -.75; re = -.8; la = -.5; le = -1; }
  if (sw >= 0) { const q = sw < .4 ? sw / .4 : 1 - (sw - .4) / .6; ra = sw < .4 ? -2.7 * q : 1.0 * q - 1.5 * (1 - q) * .3; re = sw < .4 ? -.9 : -.15; r.torso.rotation.y = sw < .4 ? .5 * q : -.55 * q; r.body.position.z = sw >= .3 ? Math.sin((sw - .3) / .7 * Math.PI) * .35 : 0; } else r.body.position.z *= .8;
  if (shoot >= 0) { la = -1.5; le = 0; ra = -1.5; re = shoot < .6 ? -1.9 * shoot / .6 : -.2; r.torso.rotation.y = -.35; } if (cast) { la = -2.3 * cast; ra = -2.3 * cast; le = re = -.3; lz = -.4; rz = .4; }
  const kk = sw >= 0 || shoot >= 0 ? Math.min(1, dt * 26) : k; for (const [o, x, z, e, ev] of [[r.L.a.rotation, la, lz, r.L.e.rotation, le], [r.R.a.rotation, ra, rz, r.R.e.rotation, re]]) { o.x += (x - o.x) * kk; o.z += (z - o.z) * kk; e.x += (ev - e.x) * kk; }
  if (r.cloak) r.cloak.rotation.x = .06 + m * .5 + Math.sin(T * 3) * .03 * (1 + m * 2);
}
