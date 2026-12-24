// The 3D view: camera, light, weather, actors and battle effects.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { MAPS, NPCS, THINGS } from '../data/maps.js';
import { ENEMIES, ITEMS, RACES } from '../data/rules.js';
import { buildVillage, buildIndoor } from './scenery.js';
import { makeHuman, makeEnemy, pose } from './models.js';
import { softTex } from './build.js';
import { navOf } from '../core/engine.js';

const KEYS = [[0, 0x0c1826, 0x8fb0e8, 1.75, 1.0], [5, 0x16202e, 0x8fa8d8, 1.5, .95], [6.6, 0xb98a78, 0xffb48a, 1.7, .8], [9, 0x9fb4ba, 0xfff0d6, 2.6, 1.05], [16, 0xa3b2ae, 0xffe9c4, 2.6, 1.0], [19.3, 0xb0694e, 0xff9a5c, 1.8, .75], [20.6, 0x39344e, 0xa09ae0, 1.6, .95], [22, 0x0c1826, 0x8fb0e8, 1.75, 1.0], [24, 0x0c1826, 0x8fb0e8, 1.75, 1.0]];
const c1 = new THREE.Color(), c2 = new THREE.Color(), v3 = new THREE.Vector3(), ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

export class View {
  constructor(canvas, high) {
    this.high = high; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio, high ? 1.75 : 1)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.5;
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog(0, 40, 120); s.background = new THREE.Color(); this.cam = new THREE.PerspectiveCamera(38, 1, .5, 260);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x4a4234, 1); this.sun = new THREE.DirectionalLight(0xffffff, 1); this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(high ? 2048 : 1024); Object.assign(this.sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 120 }); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .04; s.add(this.hemi, this.sun, this.sun.target);
    this.pool = Array.from({ length: high ? 7 : 4 }, () => { const l = new THREE.PointLight(0xffffff, 0, 10, 1.7); s.add(l); return l; });
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: high ? 4 : 0 }); this.comp = new EffectComposer(r, rt); this.comp.addPass(new RenderPass(s, this.cam)); if (high) this.comp.addPass(this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .5, .6, .82)); this.comp.addPass(new OutputPass());
    this.comp.addPass(this.grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, hurt: { value: 0 }, fade: { value: 0 }, fight: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D tDiffuse;uniform float hurt,fade,fight;void main(){vec3 c=texture2D(tDiffuse,v).rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08);c=mix(c*vec3(.9,1.0,1.06),c*vec3(1.06,1.0,.92),smoothstep(.1,.7,l));float d=length((v-.5)*vec2(1.15,1.));c*=1.-smoothstep(.38,.95,d)*(.62+.2*fight);c=mix(c,vec3(.5,.04,.03),hurt*smoothstep(.2,.8,d));gl_FragColor=vec4(c*(1.-fade),1.);}' }));
    this.actors = {}; this.zone = null; this.zones = {}; this.T = 0; this.yaw = 0; this.dist = 24; this.pitch = .92; this.focus = new THREE.Vector3(); this.anims = []; this.flags = {}; this.time = 20; this.night = 1; this.shake = 0; this.ray = new THREE.Raycaster(); this.fx = [];
    this.over = new THREE.Group(); s.add(this.over); const ring = (a, b, c, o = .8) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 56), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 5; m.visible = false; this.over.add(m); return m; };
    this.reachRing = ring(.985, 1, 0x9fe0d0, .55); this.moveDisc = ring(0, 1, 0x7fc8b8, .1); this.moveEdge = ring(.982, 1, 0x9fe0d0, .6); this.areaDisc = ring(0, 1, 0xff9a50, .22); this.hover = ring(.62, .78, 0xffd890, .9); this.turnRing = ring(.55, .72, 0xffd890, .9); this.quest = ring(.5, .62, 0xd9a54a, .9);
    this.line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xcff7ea, transparent: true, opacity: .8, depthTest: false })); this.line.renderOrder = 6; this.line.frustumCulled = false; this.over.add(this.line);
    const rg = new THREE.BufferGeometry(), rp = new Float32Array(900 * 6); this.rainP = Array.from({ length: 900 }, () => [Math.random() * 44 - 22, Math.random() * 18, Math.random() * 44 - 22]); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xa8c4d0, transparent: true, opacity: .28 })); this.rain.frustumCulled = false; s.add(this.rain);
    this.resize();
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.comp.setPixelRatio(this.r.getPixelRatio()); this.comp.setSize(w, h); this.cam.aspect = w / h; this.cam.fov = w < h ? 52 : 38; this.cam.updateProjectionMatrix(); }
  y(x, z) { return MAPS[this.zone].floorY(x, z); }
  setZone(z) {
    if (this.zone === z) return; if (this.zone) this.scene.remove(this.zones[this.zone].group); this.zone = z; if (!this.zones[z]) this.zones[z] = z === 'harrowmere' ? buildVillage(MAPS[z], this.high) : buildIndoor(MAPS[z]); this.scene.add(this.zones[z].group);
    for (const id of Object.keys(this.actors)) this.remove(id); this.snap = 1; this.dist = MAPS[z].indoor ? 19 : 24;
  }
  remove(id) { const a = this.actors[id]; if (a) { this.scene.remove(a.rig.root); a.rig.root.traverse(o => o.geometry && o.geometry.dispose()); delete this.actors[id]; } }
  add(id, rig, x, z, r = 0, o = {}) { const a = this.actors[id] = { id, rig, x, z, tx: x, tz: z, r, tr: r, anim: null, speed: 0, h: rig.h || 1.8, ...o }; this.scene.add(rig.root); if (!rig.shadow) { const s = new THREE.Mesh(new THREE.CircleGeometry(.42, 14), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .3, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = .035; rig.root.add(s); rig.shadow = 1; } return a; }
  heroLook(p) { const w = ITEMS[p.equip.armor]; return { ...p.look, race: p.race, armor: w ? w.model : undefined }; }
  sync(s, me) {
    this.flags = s.flags; this.setZone(s.zone); const want = new Set();
    for (const p of Object.values(s.players)) if (p.name && p.x !== undefined) {
      const id = p.id, k = p.equip.armor || '', a0 = this.actors[id]; want.add(id); if (a0 && a0.gear !== k) this.remove(id);
      const a = this.actors[id] || this.add(id, makeHuman(this.heroLook(p)), a0 ? a0.x : p.x, a0 ? a0.z : p.z, a0 ? a0.r : 0, { pc: 1, gear: k }); a.rig.setWeapon(ITEMS[p.equip.weapon].model); a.down = p.hp <= 0; a.offline = !p.online; a.name = p.name;
      if (id !== me || s.phase !== 'explore' || Math.hypot(a.x - p.x, a.z - p.z) > 6) { a.tx = p.x; a.tz = p.z; if (Math.hypot(a.x - p.x, a.z - p.z) > 12) { a.x = p.x; a.z = p.z; } }
    }
    for (const [id, n] of Object.entries(NPCS)) { const at = n.at(s.flags); if (at.zone !== s.zone) continue; want.add(id); const a = this.actors[id] || this.add(id, makeHuman(n.look), at.x, at.z, at.r, { npc: 1, name: n.name }); a.tx = at.x; a.tz = at.z; a.home = at.r; a.talk = s.dialogue && s.dialogue.npc === id; if (!a.talk) a.tr = at.r; else { const t = s.players[s.dialogue.talker]; if (t) a.tr = Math.atan2(t.x - a.x, t.z - a.z); } if (id === 'maren' && s.flags.marenJailed) a.tr = 0; }
    if (s.combat) for (const u of Object.values(s.combat.units)) if (!u.pc) { if (u.hp > 0) { want.add(u.id); this.spawn(u); const a = this.actors[u.id]; a.tx = u.x; a.tz = u.z; } else if (this.actors[u.id] && this.actors[u.id].dying) want.add(u.id); }
    for (const id of Object.keys(this.actors)) if (!want.has(id) && !this.actors[id].dying) this.remove(id); this.inFight = !!s.combat;
  }
  spawn(u) { if (this.actors[u.id]) return; const E = ENEMIES[u.kind]; const a = this.add(u.id, makeEnemy(E.model), u.x, u.z, 0, { foe: 1, name: u.name }); a.rise = 1; this.puff(u.x, u.z, 0x9fb8c0, 14); }
  facing(a, x, z) { a.tr = Math.atan2(x - a.x, z - a.z); }
  play(a, act, dur) { return new Promise(res => { a.anim = { act, t: 0, dur, res }; }); }
  wait(ms) { return new Promise(r => setTimeout(r, ms / (globalThis.__spd || 1))); }
  movePath(id, path) { const a = this.actors[id]; if (!a) return Promise.resolve(); return new Promise(res => { a.path = path.slice(1); a.pathRes = res; setTimeout(res, 4500 / (globalThis.__spd || 1)); }); }

  async strike(e) {
    const a = this.actors[e.from], b = this.actors[e.to]; if (!a || !b) return; this.facing(a, b.x, b.z); this.facing(b, a.x, a.z);
    if (e.ranged) { this.play(a, e.model === 'bow' ? 'shoot' : 'cast', .6); await this.wait(360); await this.bolt(a, b, { bow: 0xe8dcc0, staff: 0xff9040, light: 0xfff0b0, claw: 0xb0d0ff }[e.model] || 0xffd080, e.model === 'bow'); } else { this.play(a, 'swing', .62); await this.wait(290); }
    if (e.hit) { this.play(b, 'hit', .4); this.burst(b, e.crit ? 0xffe090 : 0xff7050, e.crit ? 34 : 16); this.shake = e.crit ? .5 : .2; } await this.wait(130);
  }
  bolt(a, b, col, arrow) {
    const m = arrow ? new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .8, 5), new THREE.MeshBasicMaterial({ color: col })) : new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: col, blending: THREE.AdditiveBlending, depthWrite: false })); this.scene.add(m); if (!arrow) m.scale.setScalar(.9);
    const p0 = new THREE.Vector3(a.x, this.y(a.x, a.z) + a.h * .75, a.z), p1 = new THREE.Vector3(b.x, this.y(b.x, b.z) + b.h * .6, b.z), d = p0.distanceTo(p1) / 26 + .05;
    return new Promise(res => this.fx.push({ t: 0, d, f: k => { m.position.lerpVectors(p0, p1, k); m.position.y += Math.sin(k * Math.PI) * d * 1.5; if (arrow) { m.quaternion.setFromUnitVectors(v3.set(0, 1, 0), p1.clone().sub(p0).normalize()); } else if (Math.random() < .7) this.spark(m.position, col, .4); }, end: () => { this.scene.remove(m); res(); } }));
  }
  spark(p, col, s = .5, vel) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.copy(p); this.scene.add(m); const v = vel || new THREE.Vector3((Math.random() - .5) * 1.5, Math.random() * 1.2, (Math.random() - .5) * 1.5); let y = 0; this.fx.push({ t: 0, d: .5 + Math.random() * .4, f: (k, dt) => { m.position.addScaledVector(v, dt); v.y -= dt * 5; m.scale.setScalar(s * (1 - k)); m.material.opacity = 1 - k; }, end: () => { this.scene.remove(m); m.material.dispose(); } }); }
  burst(a, col, n) { const p = new THREE.Vector3(a.x, this.y(a.x, a.z) + a.h * .6, a.z); for (let i = 0; i < n; i++) this.spark(p, col, .35, new THREE.Vector3((Math.random() - .5) * 7, Math.random() * 5, (Math.random() - .5) * 7)); }
  puff(x, z, col, n) { const p = new THREE.Vector3(x, this.y(x, z) + .5, z); for (let i = 0; i < n; i++) this.spark(p, col, 1.1, new THREE.Vector3((Math.random() - .5) * 3, 1 + Math.random() * 3, (Math.random() - .5) * 3)); }
  aura(id, col) { const a = this.actors[id]; if (!a) return; for (let i = 0; i < 26; i++) { const an = i * .5, p = new THREE.Vector3(a.x + Math.cos(an) * .7, this.y(a.x, a.z) + i * .03, a.z + Math.sin(an) * .7); this.spark(p, col, .5, new THREE.Vector3(-Math.sin(an) * 1.5, 3.4, Math.cos(an) * 1.5)); } }
  async area(e) {
    const a = this.actors[e.from], col = { frost: 0x9fe4ff, fire: 0xff7a28, arrows: 0xe8dcc0, holy: 0xffe9a0, toll: 0xffb75e }[e.k]; if (a) { if (e.k !== 'holy' && e.k !== 'toll') this.facing(a, e.x, e.z); this.play(a, 'cast', .9); } await this.wait(400);
    if (e.k === 'fire' && a) await this.bolt(a, { x: e.x, z: e.z, h: .4 }, col);
    const y = this.y(e.x, e.z); for (let i = 0; i < 70; i++) { const an = Math.random() * 6.28, R = Math.sqrt(Math.random()) * e.r, p = new THREE.Vector3(e.x + Math.cos(an) * R, y + (e.k === 'arrows' ? 5 : .2), e.z + Math.sin(an) * R); this.spark(p, col, e.k === 'fire' ? 1.7 : .8, new THREE.Vector3(Math.cos(an) * 2, e.k === 'arrows' ? -9 : 2 + Math.random() * 4, Math.sin(an) * 2)); }
    const m = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(e.x, y + .15, e.z); this.scene.add(m); this.fx.push({ t: 0, d: .7, f: k => { m.scale.setScalar(.2 + e.r * ease(k)); m.material.opacity = 1 - k; }, end: () => this.scene.remove(m) }); this.shake = .5; await this.wait(420);
  }
  die(id) { const a = this.actors[id]; if (!a) return; a.dying = 1; a.down = 1; this.puff(a.x, a.z, 0xa8c8d0, 24); setTimeout(() => { if (this.actors[id] === a) this.remove(id); }, 1500 / (globalThis.__spd || 1)); }
  bell(id) { const b = this.zones.crypt && this.zones.crypt.group.userData.bells[id]; if (b) this.fx.push({ t: 0, d: 2.6, f: k => { b.rotation.x = Math.sin(k * 22) * .5 * (1 - k); }, end: () => { b.rotation.x = 0; } }); }

  pick(mx, my) {
    this.ray.setFromCamera({ x: mx / innerWidth * 2 - 1, y: -(my / innerHeight) * 2 + 1 }, this.cam); const R = this.ray.ray; let best = null, bd = .75;
    const test = (o, x, y, z, w) => { const d = R.distanceToPoint(v3.set(x, y, z)) / w; if (d < bd) { bd = d; best = o; } };
    for (const a of Object.values(this.actors)) if (!a.dying) { const y = this.y(a.x, a.z); test({ actor: a.id }, a.x, y + a.h * .3, a.z, 1); test({ actor: a.id }, a.x, y + a.h * .75, a.z, 1); }
    if (!this.inFight) for (const t of THINGS) if (t.zone === this.zone && (!t.if || t.if(this.flags))) test({ thing: t.id }, t.x, this.y(t.x, t.z) + (t.kind === 'door' ? 1.2 : .6), t.z, t.kind === 'door' ? 1.6 : 1.2);
    // march the ray to the terrain
    const o = R.origin, d = R.direction; let g = null; if (d.y < -.05) for (let t = 5; t < 160; t += .35) { const x = o.x + d.x * t, z = o.z + d.z * t; if (o.y + d.y * t <= this.y(x, z)) { g = { x, z }; break; } }
    return { ...(best || {}), ground: g };
  }
  screen(x, y, z) { v3.set(x, y, z).project(this.cam); return { x: (v3.x + 1) / 2 * innerWidth, y: (1 - v3.y) / 2 * innerHeight, on: v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05, nx: v3.x, ny: v3.y, back: v3.z > 1 }; }
  setOver(o) { this.ov = o || {}; }
  put(m, x, z, s) { m.visible = true; m.position.set(x, this.y(x, z) + .08, z); m.scale.set(s, s, 1); }

  update(dt, me) {
    this.T += dt; const T = this.T, Z = this.zones[this.zone]; if (!Z) return; const map = MAPS[this.zone];
    // light of the hour
    let i = 0; const h = this.time; while (KEYS[i + 1][0] <= h && i < KEYS.length - 2) i++; const k = (h - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]), A = KEYS[i], Bk = KEYS[i + 1], ip = n => A[n] + (Bk[n] - A[n]) * k; this.night = h > 21 || h < 5 ? 1 : h > 19 ? (h - 19) / 2 : h < 7 ? (7 - h) / 2 : 0;
    const wet = this.rainy || 0; c1.set(A[1]).lerp(c2.set(Bk[1]), k); if (wet) c1.lerp(c2.set(0x3a464c).multiplyScalar(1 - this.night * .75), wet * .6);
    if (map.indoor && !map.high) { c1.set(this.zone === 'crypt' ? 0x05080c : 0x0d0907); this.sun.intensity = this.zone === 'crypt' ? .55 : .7; this.sun.color.set(this.zone === 'crypt' ? 0x7fa0c8 : 0xffc890); this.hemi.intensity = this.zone === 'crypt' ? .55 : .7; this.hemi.color.set(this.zone === 'crypt' ? 0x8fb0d0 : 0xffd8b0); this.scene.fog.near = 26; this.scene.fog.far = 60; }
    else { this.sun.color.set(A[2]).lerp(c2.set(Bk[2]), k); this.sun.intensity = ip(3) * (1 - wet * .45); this.hemi.intensity = ip(4); this.hemi.color.copy(c1).lerp(c2.set(0xffffff), .45); this.scene.fog.near = 26 + this.dist * .4 - wet * 8; this.scene.fog.far = 92 - this.night * 14 - wet * 16; }
    this.scene.background.lerp(c1, this.snap ? 1 : Math.min(1, dt * 3)); this.scene.fog.color.copy(this.scene.background);
    for (const f of Z.up) f(T, dt, this.flags, this.night);
    // actors
    for (const a of Object.values(this.actors)) {
      let sp = 0; if (a.path && a.path.length) { const q = a.path[0], d = Math.hypot(q.x - a.x, q.z - a.z), v = Math.min(d, dt * 6.5); if (d < .06) a.path.shift(); else { this.facing(a, q.x, q.z); a.x += (q.x - a.x) / d * v; a.z += (q.z - a.z) / d * v; sp = 5; } if (!a.path.length) { a.path = null; a.tx = a.x; a.tz = a.z; a.pathRes && a.pathRes(); } }
      else if (a.id !== me || this.inFight || a.follow) { const d = Math.hypot(a.tx - a.x, a.tz - a.z); if (d > 9) { a.x = a.tx; a.z = a.tz; } else if (d > .04) { const v = Math.min(d, dt * Math.max(2, d * 7)); if (d > .25 && !a.npc) this.facing(a, a.tx, a.tz); a.x += (a.tx - a.x) / d * v; a.z += (a.tz - a.z) / d * v; sp = Math.min(6, v / dt); } } else sp = a.vel || 0;
      a.speed += (sp - a.speed) * Math.min(1, dt * 10); let dr = a.tr - a.r; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); a.r += dr * Math.min(1, dt * 11);
      let act = null, t = 0; if (a.anim) { a.anim.t += dt / a.anim.dur; if (a.anim.t >= 1) { a.anim.res(); a.anim = null; } else { act = a.anim.act; t = a.anim.t; } }
      const y = this.y(a.x, a.z); a.gy = a.gy === undefined ? y : a.gy + (y - a.gy) * Math.min(1, dt * 12); a.rise = Math.max(0, (a.rise || 0) - dt * 1.4); a.rig.root.position.set(a.x, a.gy - a.rise * 1.6 - (a.dying ? .2 : 0), a.z); a.rig.root.rotation.y = a.r; pose(a.rig, T, { speed: a.speed, act, t, down: a.down, talk: a.talk, guard: this.inFight && !a.npc }, dt);
    }
    for (let j = this.fx.length - 1; j >= 0; j--) { const f = this.fx[j]; f.t += dt / f.d; if (f.t >= 1) { this.fx.splice(j, 1); f.end(); } else f.f(f.t, dt); }
    // camera
    const F = this.look || (this.actors[me] && this.actors[me]); if (F) { const y = this.y(F.x, F.z); v3.set(F.x, y + .8, F.z); this.focus.lerp(v3, this.snap ? 1 : Math.min(1, dt * 4.5)); }
    const D = this.dist + (this.inFight ? 3 : 0); this.cd = this.cd === undefined || this.snap ? D : this.cd + (D - this.cd) * Math.min(1, dt * 3); const pt = this.pitch + (this.inFight ? .1 : 0); this.cp = this.cp === undefined ? pt : this.cp + (pt - this.cp) * Math.min(1, dt * 3); this.shake = Math.max(0, this.shake - dt * 1.6); const sh = this.shake * .35;
    this.cam.position.set(this.focus.x + Math.sin(this.yaw) * Math.cos(this.cp) * this.cd + (Math.random() - .5) * sh, this.focus.y + Math.sin(this.cp) * this.cd + (Math.random() - .5) * sh, this.focus.z + Math.cos(this.yaw) * Math.cos(this.cp) * this.cd); this.cam.lookAt(this.focus); this.snap = 0;
    const an = (h / 24) * Math.PI * 2; this.sun.position.set(this.focus.x + Math.cos(an) * 26 + 14, this.focus.y + 44, this.focus.z + 22); this.sun.target.position.copy(this.focus);
    // nearest lamps and fires
    const near = Z.lights.map(l => [Math.hypot(l[0] - this.focus.x, l[2] - this.focus.z), l]).sort((a, b) => a[0] - b[0]); const pow = map.indoor ? 1 : .35 + .75 * this.night; this.pool.forEach((p, n) => { const l = near[n] && near[n][1]; if (!l) return p.intensity = 0; p.position.set(l[0], l[1], l[2]); p.color.set(l[3]); p.distance = l[5]; p.intensity = l[4] * pow * (1 + .1 * Math.sin(T * 9 + n * 4) + .06 * Math.sin(T * 23 + n)) * Math.min(1, Math.max(0, (34 - near[n][0]) / 10)); });
    // fade roofs that hide the focus
    const cx = this.cam.position.x - this.focus.x, cz = this.cam.position.z - this.focus.z, cl = Math.hypot(cx, cz) || 1; for (const f of Z.fade) { const dx = f.x - this.focus.x, dz = f.z - this.focus.z, al = (dx * cx + dz * cz) / cl, ac = Math.abs(dx * cz - dz * cx) / cl; const hide = (al > -f.r * .6 && al < f.r + f.h * .85 && ac < f.r + 1.3) || (f.near && Math.hypot(dx, dz) < f.r + 1); f.v += ((hide ? .16 : 1) - f.v) * Math.min(1, dt * 6); f.mats.forEach(m => { m.opacity = f.v; m.depthWrite = f.v > .6; }); }
    // rain
    this.rain.visible = !map.indoor && wet > .05; if (this.rain.visible) { const p = this.rain.geometry.attributes.position.array; this.rainP.forEach((r, n) => { r[1] -= dt * 22; if (r[1] < 0) r[1] += 18; const x = this.focus.x + r[0], y = this.focus.y + r[1], z = this.focus.z + r[2]; p[n * 6] = x; p[n * 6 + 1] = y; p[n * 6 + 2] = z; p[n * 6 + 3] = x + .05; p[n * 6 + 4] = y + .55; p[n * 6 + 5] = z; }); this.rain.geometry.attributes.position.needsUpdate = true; this.rain.material.opacity = .28 * wet; }
    // battle overlay
    const o = this.ov || {}; for (const m of [this.reachRing, this.moveDisc, this.moveEdge, this.areaDisc, this.hover, this.turnRing, this.quest]) m.visible = false; this.line.visible = false;
    if (o.move) { this.put(this.moveDisc, o.move.x, o.move.z, o.move.r); this.put(this.moveEdge, o.move.x, o.move.z, o.move.r); } if (o.reach) this.put(this.reachRing, o.reach.x, o.reach.z, o.reach.r); if (o.area) this.put(this.areaDisc, o.area.x, o.area.z, o.area.r); if (o.hover) { this.put(this.hover, o.hover.x, o.hover.z, (o.hover.s || 1) * (1 + .05 * Math.sin(T * 6))); this.hover.material.color.set(o.hover.c || 0xffd890); } const ta = o.turn && this.actors[o.turn]; if (ta) { this.put(this.turnRing, ta.x, ta.z, 1.1 + .06 * Math.sin(T * 4)); this.turnRing.material.color.set(ta.foe ? 0xe0563f : 0x9fe0d0); } if (o.quest) this.put(this.quest, o.quest.x, o.quest.z, 1.6 + .25 * Math.sin(T * 3));
    if (o.path) { this.line.visible = true; this.line.geometry.setFromPoints(o.path.map(p => new THREE.Vector3(p.x, this.y(p.x, p.z) + .15, p.z))); }
    this.grade.uniforms.hurt.value = Math.max(0, this.grade.uniforms.hurt.value - dt * 1.4); const fg = this.grade.uniforms.fight; fg.value += ((this.inFight ? 1 : 0) - fg.value) * Math.min(1, dt * 2); const fd = this.grade.uniforms.fade; fd.value += ((this.dark ? 1 : 0) - fd.value) * Math.min(1, dt * 5);
    this.comp.render(dt);
  }
}
