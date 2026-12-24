// The Dungeon Master: authoritative game logic. Runs only on the host (and in tests). No DOM, no timers.
import { ITEMS, ABILITIES, ENEMIES, RACES, CLASSES, BACKGROUNDS, SKILLS, STATS, XP, MAX_LEVEL, PROF, mod, smod, isProf, maxHp, maxFocus, acOf, abilitiesOf, validStats } from '../data/rules.js';
import { MAPS, NPCS, THINGS } from '../data/maps.js';
import { INTRO, QUESTS, PLACES, TRIGGERS, FIGHTS, INTERACT, TALK, SHOPS, epilogue } from '../data/story.js';
import { Nav, pathLen, cutPath } from './nav.js';

const navs = {}; export const navOf = z => navs[z] || (navs[z] = new Nav(MAPS[z]));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const cleanLook = l => { const o = {}; l = l || {}; for (const k of ['skin', 'hair', 'cloth', 'cloth2', 'cloak', 'beard']) if (Number.isFinite(l[k])) o[k] = l[k]; if (['short', 'long', 'braid', 'bun', 'mop', 'bald'].includes(l.hairStyle)) o.hairStyle = l.hairStyle; return o; };
const clone = o => JSON.parse(JSON.stringify(o));

export class Engine {
  constructor(send, save, rand = Math.random) {
    this.send = send; this.save = save; this.rand = rand; this.ev = []; this.cb = null; this.navOf = navOf;
    this.s = { v: 1, phase: 'lobby', zone: 'harrowmere', players: {}, flags: {}, gold: 0, pack: [], fired: {}, log: [], dialogue: null, combat: null, pending: null, shop: null, time: 20, epilogue: null };
  }
  static load(state, send, save, rand) { const e = new Engine(send, save, rand); e.s = clone(state); for (const p of Object.values(e.s.players)) p.online = false; return e; }

  // ── plumbing ──
  emit(t, d = {}) { this.ev.push({ t, ...d }); }
  flush() {
    const s = this.s; if (s.phase === 'explore') this.save && this.save(clone(s));
    this.send({ t: 'batch', ev: this.ev, state: clone(s) }); this.ev = [];
  }
  d(n) { return 1 + Math.floor(this.rand() * n); }
  roll(n, die) { return Array.from({ length: n }, () => this.d(die)); }
  heroes() { return Object.values(this.s.players).filter(p => p.name); }
  may(pid, hid) { return pid === hid || (this.s.players[hid] && !this.s.players[hid].online); }
  say(text, o = {}) { if (text) { this.emit('narrate', { text, ...o }); this.log(text, 'dm'); } }
  log(text, k = 'sys') { this.s.log.push({ k, text }); if (this.s.log.length > 80) this.s.log.shift(); }
  nameOf(id) { const p = this.s.players[id]; return p ? p.name : this.s.combat && this.s.combat.units[id] ? this.s.combat.units[id].name : id; }

  // ── who is here ──
  join(pid) { if (!this.s.players[pid]) this.s.players[pid] = { id: pid, online: true }; else this.s.players[pid].online = true; this.flush(); }
  leave(pid) { const p = this.s.players[pid]; if (!p) return; if (!p.name) delete this.s.players[pid]; else p.online = false; this.flush(); }
  // A returning companion on a different browser may take over the hero that has nobody behind it.
  claim(oldId, newId) {
    const p = this.s.players[oldId]; if (!p || p.online || this.s.players[newId]) return false;
    delete this.s.players[oldId]; p.id = newId; this.s.players[newId] = p;
    const c = this.s.combat; if (c) { c.order = c.order.map(o => o === oldId ? newId : o); c.units[newId] = c.units[oldId]; c.units[newId].id = newId; delete c.units[oldId]; }
    if (this.s.pending && this.s.pending.pid === oldId) { this.s.pending.pid = newId; }
    if (this.s.dialogue && this.s.dialogue.talker === oldId) this.s.dialogue.talker = newId;
    return true;
  }

  dispatch(pid, m) {
    const s = this.s, p = s.players[pid]; if (!p) return;
    const f = this['on_' + m.a]; if (!f) return;
    f.call(this, p, m); this.flush();
  }

  on_hero(p, m) {
    const s = this.s, h = m.hero; if (p.name) return;
    if (!h || !RACES[h.race] || !CLASSES[h.cls] || !BACKGROUNDS[h.bg] || !validStats(h.stats)) return this.emit('toast', { to: p.id, text: 'The DM squints at your character sheet, and hands it back.' });
    const stats = {}; for (const k of STATS) stats[k] = h.stats[k] + (RACES[h.race].bonus[k] || 0);
    Object.assign(p, { name: String(h.name || 'Nameless').slice(0, 18), race: h.race, cls: h.cls, bg: h.bg, look: cleanLook(h.look), stats, level: 0, xp: 0, points: 0, equip: { weapon: CLASSES[h.cls].start }, insp: 1, bgLost: false });
    const other = this.heroes().find(q => q !== p);
    if (s.phase !== 'lobby' && other) { p.level = other.level; p.xp = other.xp; p.points = other.level; Object.assign(p, this.spot(s.zone, other, 1)); this.say(`Out of the mist comes ${p.name}, late, and looking as if they have run all the way.`); }
    p.hp = maxHp(p); p.focus = maxFocus(p); p.relent = 1;
    this.emit('sfx', { k: 'chime' });
  }
  spot(zone, at, i) { const n = navOf(zone), q = n.nearest(at.x + (i % 2 ? 1.6 : -1.2) * (i ? 1 : 0), at.z + (i ? .6 : 0), this.s.flags) || at; return { x: q.x, z: q.z }; }
  on_begin(p) {
    const s = this.s; if (s.phase !== 'lobby' || !this.heroes().length) return;
    s.phase = 'explore'; const st = MAPS.harrowmere.start; this.heroes().forEach((h, i) => Object.assign(h, this.spot('harrowmere', st, i)));
    this.emit('intro', { lines: INTRO }); INTRO.forEach(l => this.log(l, 'dm'));
    this.emit('hint', { text: 'Walk with W A S D, or click the ground. Turn the view with Q and E, or drag with the right mouse button. Press F to speak or touch.' });
  }

  // ── exploration ──
  pos(pid, x, z, r) {
    const s = this.s, p = s.players[pid]; if (!p || !p.name || s.phase !== 'explore' || !isFinite(x) || !isFinite(z)) return;
    if (!navOf(s.zone).walkable(x, z, s.flags) && dist(p, { x, z }) > 1.5) return;
    p.x = x; p.z = z; p.r = r;
    for (const pl of PLACES) if (pl.zone === s.zone && !s.fired['p_' + pl.id] && s.flags.ambushWon && Math.hypot(x - pl.x, z - pl.z) < pl.r) {
      s.fired['p_' + pl.id] = 1; this.emit('place', { name: pl.name }); this.say(pl.text, { soft: 1 }); this.xp(6); this.flush(); return;
    }
    for (const t of TRIGGERS) if (t.zone === s.zone && t.if(s.flags) && t.test(x, z)) { t.run(this.ctx(p)); this.flush(); return; }
  }
  tick(h) { this.s.time = (this.s.time + h) % 24; }

  ctx(p) {
    const e = this, s = this.s;
    return {
      s, p, f: s.flags, e, set: (k, v = true) => { s.flags[k] = v; }, say: (t, o) => e.say(t, o), toast: text => e.emit('toast', { text }), fx: k => e.emit('sfx', { k }), bell: k => e.emit('bell', { id: k }),
      xp: n => e.xp(n), gold: n => { s.gold = Math.max(0, s.gold + n); e.emit('gold', { n }); }, has: i => s.pack.includes(i), party: f => e.heroes().some(f),
      give: i => { s.pack.push(i); e.emit('loot', { item: i }); e.log('Found: ' + ITEMS[i].name, 'loot'); }, take: i => { const k = s.pack.indexOf(i); if (k >= 0) s.pack.splice(k, 1); },
      hurt: n => { p.hp = Math.max(1, p.hp - n); e.emit('hurt', { id: p.id, n }); }, inspire: () => e.heroes().forEach(h => h.insp = 1),
      bestFor: (map, i = 0) => { const hs = e.heroes(), h = hs[i % hs.length]; return map[CLASSES[h.cls].main]; },
      fight: id => e.startFight(id, p), talk: id => e.startTalk(id, p),
      go: (z, x, zz) => e.go(z, x, zz), rest: (t, bed) => e.rest(t, bed),
    };
  }
  go(zone, x, z) {
    const s = this.s; s.zone = zone; const at = x === undefined ? MAPS[zone].start : { x, z };
    this.heroes().forEach((h, i) => Object.assign(h, this.spot(zone, at, i))); this.emit('zone', { zone });
  }
  rest(text) {
    for (const h of this.heroes()) { h.hp = maxHp(h); h.focus = maxFocus(h); h.relent = 1; h.insp = 1; }
    this.s.time = (this.s.time + 6) % 24; this.s.flags.lastFire = this.s.zone === 'harrowmere' ? 'fire_camp' : this.s.zone === 'crypt' ? 'fire_crypt' : 'inn_bed';
    this.emit('rest'); this.say(text, { soft: 1 });
  }
  on_touch(p, m) {
    const s = this.s; if (s.phase !== 'explore') return;
    if (NPCS[m.id]) { const at = NPCS[m.id].at(s.flags); if (at.zone !== s.zone || dist(p, at) > 5) return; return this.startTalk(m.id, p); }
    const t = THINGS.find(t => t.id === m.id && t.zone === s.zone); if (!t || (t.if && !t.if(s.flags)) || dist(p, t) > (t.reach || 2.4) + 2.5) return;
    INTERACT[t.id](this.ctx(p));
  }

  // ── dialogue ──
  startTalk(id, p) { const T = TALK[id]; this.s.phase = 'dialogue'; this.s.dialogue = { npc: id, talker: p.id }; this.node(T.start(this.ctx(p))); }
  node(id) {
    const s = this.s, D = s.dialogue, T = TALK[D.npc], p = s.players[D.talker], c = this.ctx(p), n = T.nodes[id]; if (!n) throw new Error(`No node ${D.npc}.${id}`);
    if (n.do) n.do(c);
    const val = v => typeof v === 'function' ? v(c) : v;
    this.opts = n.o.filter(o => !o.if || o.if(c));
    Object.assign(D, { node: id, name: (NPCS[D.npc] || T).name, thing: T.thing || 0, text: val(n.text), n: val(n.n) || null, seq: (D.seq || 0) + 1, hint: {},
      opts: this.opts.map(o => ({ t: o.t, tag: o.tag || (o.check ? o.check.skill : null), mod: o.check ? this.skillMod(p, o.check.skill) : null, dc: o.check ? o.check.dc : null })) });
    if (D.n) this.log(D.n, 'dm'); this.log(`${D.name}: ${D.text}`, 'npc');
  }
  skillMod(p, sk) { return smod(p, SKILLS[sk]) + (isProf(p, sk) ? PROF : 0); }
  endTalk() { this.s.dialogue = null; this.s.phase = 'explore'; }
  on_hint(p, m) { const D = this.s.dialogue; if (D && D.talker !== p.id) D.hint = { [p.id]: m.i }; }
  on_choose(p, m) {
    const s = this.s, D = s.dialogue; if (!D || s.phase !== 'dialogue' || s.pending || !this.may(p.id, D.talker) || m.seq !== D.seq) return;
    const o = this.opts[m.i]; if (!o) return; const h = s.players[D.talker], c = this.ctx(h); this.log(`${h.name}: ${o.t}`, 'pc');
    if (o.check) {
      const k = o.check, md = this.skillMod(h, k.skill);
      return this.ask(h.id, { kind: 'check', label: k.skill, why: o.t, n: 1, die: 20, mod: md, dc: k.dc, adv: k.adv && k.adv(c) ? 1 : 0 }, r => this.node(r.ok ? k.ok : k.fail));
    }
    if (o.fight) { s.dialogue = null; return this.startFight(o.fight, h); }
    if (o.enter) { this.endTalk(); return this.go(o.enter); }
    if (o.shop) { this.endTalk(); s.shop = { id: o.shop, by: h.id }; return this.emit('shop', { id: o.shop }); }
    if (o.end) return this.finish();
    if (o.to) this.node(o.to); else this.endTalk();
  }
  finish() { const s = this.s; s.flags.partOneDone = true; s.dialogue = null; s.phase = 'end'; s.epilogue = epilogue(s); this.emit('end'); this.save && this.save(clone(s)); }

  // ── dice: every roll a hero makes waits for that hero to throw it ──
  ask(pid, o, cb) { this.s.pending = { id: (this.rid = (this.rid || 0) + 1), pid, adv: 0, mod: 0, n: 1, die: 20, ...o }; this.cb = cb; }
  on_inspire(p) {
    const q = this.s.pending; if (!q || q.die !== 20 || q.adv > 0 || !p.insp || (q.pid === p.id && this.heroes().length > 1)) return;
    p.insp = 0; q.adv += 1; this.emit('toast', { text: `${p.name} lends a word of courage. Advantage!` });
  }
  on_roll(p, m) {
    const s = this.s, q = s.pending; if (!q || m.id !== q.id || !this.may(p.id, q.pid)) return;
    s.pending = null; const cb = this.cb; this.cb = null; cb(this.throwDice(q));
  }
  throwDice(q) {
    const h = this.s.players[q.pid]; let vals = this.roll(q.die === 20 && q.adv ? 2 : q.n, q.die), keep = null, lucky = false;
    if (q.die === 20) {
      if (h && h.race === 'halfling') vals = vals.map(v => v === 1 ? (lucky = true, this.d(20)) : v);
      keep = q.adv > 0 ? vals.indexOf(Math.max(...vals)) : q.adv < 0 ? vals.indexOf(Math.min(...vals)) : 0;
    }
    const base = keep !== null ? vals[keep] : vals.reduce((a, b) => a + b, 0), total = base + q.mod;
    const crit = q.die === 20 && base === 20, fumble = q.die === 20 && base === 1, ok = q.dc === undefined ? null : crit ? true : fumble ? false : total >= q.dc;
    if (crit && h) h.insp = 1;
    this.emit('dice', { pid: q.pid, who: h ? h.name : q.who, kind: q.kind, label: q.label, die: q.die, vals, keep, mod: q.mod, dc: q.dc, total, ok, crit, fumble, lucky, adv: q.adv });
    if (q.die === 20) this.log(`${h ? h.name : q.who}, ${q.label}: ${base}${q.mod ? (q.mod > 0 ? ' + ' : ' − ') + Math.abs(q.mod) : ''} = ${total}${q.dc !== undefined ? ` against ${q.dc}, ${ok ? 'success' : 'failure'}` : ''}`, 'roll');
    return { vals, base, total, ok, crit, fumble };
  }
  auto(who, o) { return this.throwDice({ pid: null, who, n: 1, die: 20, adv: 0, mod: 0, ...o }); }

  // ── growth ──
  xp(n) {
    for (const h of this.heroes()) {
      h.xp += n;
      while (h.level < MAX_LEVEL && h.xp >= XP[h.level + 1]) this.levelUp(h);
    }
    this.emit('xp', { n });
  }
  levelUp(h) {
    const a = maxHp(h), f = maxFocus(h); h.level++; h.points += h.level === MAX_LEVEL ? 2 : 1; h.hp += maxHp(h) - a; h.focus += maxFocus(h) - f;
    const un = Object.keys(ABILITIES).filter(k => ABILITIES[k].cls === h.cls && ABILITIES[k].lvl === h.level);
    this.emit('level', { id: h.id, name: h.name, cls: h.cls, level: h.level, un }); this.log(`${h.name} reaches level ${h.level}.`, 'loot');
  }
  on_stat(p, m) { if (p.points > 0 && STATS.includes(m.k) && p.stats[m.k] < 20) { const a = maxHp(p); p.points--; p.stats[m.k]++; p.hp += Math.max(0, maxHp(p) - a); this.emit('sfx', { k: 'chime', to: p.id }); } }
  on_equip(p, m) {
    const s = this.s; if (s.phase === 'combat') return this.emit('toast', { to: p.id, text: 'Not in the middle of a fight.' });
    const it = ITEMS[m.item]; if (!it || !s.pack.includes(m.item) || ['use', 'quest'].includes(it.slot)) return;
    const slot = it.slot === 'ring' ? (!p.equip.ring1 ? 'ring1' : !p.equip.ring2 ? 'ring2' : 'ring1') : it.slot;
    s.pack.splice(s.pack.indexOf(m.item), 1); if (p.equip[slot]) s.pack.push(p.equip[slot]); p.equip[slot] = m.item; this.clampVitals(p); this.emit('sfx', { k: 'equip' });
  }
  on_unequip(p, m) { const it = p.equip && p.equip[m.slot]; if (!it || this.s.phase === 'combat' || m.slot === 'weapon') return; delete p.equip[m.slot]; this.s.pack.push(it); this.clampVitals(p); }
  clampVitals(p) { p.hp = Math.min(p.hp, maxHp(p)); p.focus = Math.min(p.focus, maxFocus(p)); }
  on_use(p, m) {
    const s = this.s, it = ITEMS[m.item], k = s.pack.indexOf(m.item); if (!it || it.slot !== 'use' || k < 0) return;
    const c = s.combat; if (c) { if (s.pending) return; const cur = c.order[c.turn]; if (!this.may(p.id, cur) || !s.players[cur]) return; if (c.bonus < 1) return this.emit('toast', { to: p.id, text: 'You have already used your bonus action.' }); p = s.players[cur]; if (p.hp <= 0) return; c.bonus = 0; }
    if (it.heal) { if (p.hp >= maxHp(p) && !c) return this.emit('toast', { to: p.id, text: 'You are already whole.' }); s.pack.splice(k, 1); const n = this.roll(it.heal[0], it.heal[1]).reduce((a, b) => a + b, 0) + it.heal[2]; this.healHero(p, n); }
    if (it.focus) { s.pack.splice(k, 1); p.focus = Math.min(maxFocus(p), p.focus + it.focus); this.emit('fx', { k: 'focus', id: p.id }); }
  }
  healHero(p, n) { const a = p.hp; p.hp = Math.min(maxHp(p), p.hp + n); this.emit('heal', { id: p.id, n: p.hp - a, hp: p.hp }); }

  // ── trade ──
  on_buy(p, m) {
    const s = this.s, sh = s.shop && SHOPS[s.shop.id], it = ITEMS[m.item]; if (!sh || !sh.items.includes(m.item)) return;
    if (s.gold < it.price) return this.emit('toast', { to: p.id, text: 'Not enough silver.' });
    s.gold -= it.price; s.pack.push(m.item); this.emit('loot', { item: m.item });
  }
  on_sell(p, m) { const s = this.s, k = s.pack.indexOf(m.item), it = ITEMS[m.item]; if (!s.shop || k < 0 || it.slot === 'quest') return; s.pack.splice(k, 1); s.gold += Math.max(2, Math.floor((it.price || 6) / 2)); this.emit('sfx', { k: 'coin' }); }
  on_forge(p) {
    const s = this.s; if (!s.shop || s.shop.id !== 'hob') return; const lim = 2; p.forge = p.forge || {};
    const w = p.equip.weapon; if ((p.forge[w] || 0) >= lim) return this.emit('toast', { to: p.id, text: 'Hob turns it over. "That\'s as good as I get."' });
    if (s.gold < SHOPS.hob.forge) return this.emit('toast', { to: p.id, text: 'Not enough silver.' });
    s.gold -= SHOPS.hob.forge; p.forge[w] = (p.forge[w] || 0) + 1; this.emit('sfx', { k: 'forge' }); this.emit('toast', { text: `${ITEMS[w].name} is now sharper: +${p.forge[w]} to hit and damage.` });
  }
  on_shopclose() { this.s.shop = null; }

  // ── battle ──
  startFight(id, p) {
    const s = this.s, F = FIGHTS[id], n = navOf(s.zone); this.snap = clone(s); if (this.snap.phase !== 'explore') { this.snap.phase = 'explore'; this.snap.dialogue = null; }
    const hs = this.heroes(), c = s.combat = { id, units: {}, order: [], turn: -1, round: 1, move: 0, action: 0, bonus: 0 }; s.phase = 'combat'; s.shop = null;
    const taken = [], put = (x, z) => { let q = n.nearest(x, z, s.flags) || { x, z }; for (let t = 0; t < 24 && taken.some(o => dist(o, q) < 1.1); t++) q = n.nearest(x + Math.cos(t * 2.4) * (1 + t * .16), z + Math.sin(t * 2.4) * (1 + t * .16), s.flags) || q; taken.push(q); return q; };
    for (const h of hs) { const far = dist(h, p) > 7 || h.x === undefined; const q = far ? put(p.x + 1.5, p.z + 1) : put(h.x, h.z); h.x = q.x; h.z = q.z; if (h.hp <= 0) h.hp = 1; if (h.cls === 'cleric' && h.level) h.focus = Math.min(maxFocus(h) + 1, h.focus + 1); c.units[h.id] = { id: h.id, pc: 1, x: q.x, z: q.z, st: {} }; }
    let list = [...F.at, ...(F.extra ? F.extra(this.ctx(p)) : [])]; if (id === 'ambush' && s.flags.noisy) list.push(['wisp', 7, -1]);
    list = list.filter(e => (e[3] || 1) <= hs.length); let base = { x: 0, z: 0 };
    if (F.relative) base = p;
    list.forEach(([k, x, z], i) => {
      const E = ENEMIES[k]; let X = x, Z = z;
      if (F.relative) { const a = Math.atan2(2 - base.z, 0 - base.x); X = base.x + Math.cos(a) * x - Math.sin(a) * z; Z = base.z + Math.sin(a) * x + Math.cos(a) * z; }
      const q = put(X, Z), same = list.filter(l => l[0] === k).length, hp = Math.round(E.hp * (hs.length < 2 ? (E.hp > 20 ? .62 : 1) : s.flags.ambushWon ? 1.35 : 1.1));
      c.units['e' + i] = { id: 'e' + i, kind: k, name: E.name + (same > 1 ? ' ' + 'ABCDE'[list.slice(0, i + 1).filter(l => l[0] === k).length - 1] : ''), x: q.x, z: q.z, hp, max: hp, ac: E.ac, st: {} };
    });
    const ini = Object.values(c.units).map(u => { const h = s.players[u.id]; const b = u.pc ? smod(h, 'dex') + ((ITEMS[h.equip.trinket] || {}).initiative || 0) : ENEMIES[u.kind].dex || 0; const v = this.d(20); return { id: u.id, v: v + b }; }).sort((a, b) => b.v - a.v);
    if (id === 'ambush') ini.sort((a, b) => (c.units[b.id].pc || 0) - (c.units[a.id].pc || 0));
    c.order = ini.map(i => i.id); c.ini = ini;
    this.emit('fight', { boss: list.some(l => ENEMIES[l[0]].boss), combat: clone(c) }); this.say(F.intro); if (F.tutorial) this.say(F.tutorial, { tip: 1 }); this.nextTurn();
  }
  alive(pc) { return Object.values(this.s.combat.units).filter(u => !!u.pc === pc && (u.pc ? this.s.players[u.id].hp > 0 : u.hp > 0)); }
  nextTurn() {
    const s = this.s, c = s.combat; if (this.checkEnd()) return;
    for (let i = 0; i < 40; i++) {
      c.turn++; if (c.turn >= c.order.length) { c.turn = 0; c.round++; }
      const u = c.units[c.order[c.turn]]; if (!u) continue; const h = u.pc && s.players[u.id];
      if (u.pc ? h.hp <= 0 : u.hp <= 0) continue;
      for (const k of ['dodge', 'hidden', 'ward', 'rally', 'help', 'marked']) if (u.st[k] && --u.st[k] <= 0) delete u.st[k];
      this.emit('turn', { id: u.id, round: c.round });
      if (u.st.poison) { u.st.poison--; if (!u.st.poison) delete u.st.poison; this.damage(u, this.d(6), { kind: 'poison' }); if (this.checkEnd()) return; if (u.hp <= 0) continue; }
      if (u.st.stunned) { if (!--u.st.stunned) delete u.st.stunned; this.emit('float', { id: u.id, text: 'Stunned' }); continue; }
      const sp = u.pc ? RACES[h.race].speed : ENEMIES[u.kind].speed;
      c.move = u.st.rooted ? 0 : u.st.chilled ? sp / 2 : sp; c.action = 1; c.bonus = 1;
      for (const k of ['rooted', 'chilled']) if (u.st[k] && --u.st[k] <= 0) delete u.st[k];
      if (u.pc) return;
      return this.enemyTurn(u, () => this.nextTurn());
    }
  }
  checkEnd() {
    const s = this.s, c = s.combat; if (!c) return true;
    if (!this.alive(false).length) { this.win(); return true; }
    if (!this.alive(true).length) { this.lose(); return true; }
    return false;
  }
  win() {
    const s = this.s, c = s.combat, F = FIGHTS[c.id];
    for (const h of this.heroes()) { const u = c.units[h.id]; if (u) { h.x = u.x; h.z = u.z; } if (h.hp <= 0) h.hp = 1; if (h.level) h.focus = Math.min(maxFocus(h), h.focus + 1); }
    s.combat = null; s.phase = 'explore'; s.pending = null; if (F.flag) s.flags[F.flag] = true; this.emit('victory'); this.say(F.outro);
    const x = this.ctx(this.heroes()[0]); if (F.after) F.after(x); if (F.gold) x.gold(F.gold); this.xp(F.xp);
    if (c.id === 'ambush') { this.emit('hint', { text: 'You are level 1. Open your character with C to spend a stat point, your pack with I, your journal with J, and the map with M.' }); }
  }
  lose() {
    const pend = this.snap, on = {}; for (const h of this.heroes()) on[h.id] = h.online;
    this.emit('defeat'); this.s = pend; const s = this.s; s.combat = null; s.pending = null; s.phase = 'explore'; s.flags.falls = (s.flags.falls || 0) + 1;
    for (const h of this.heroes()) { h.online = on[h.id] ?? h.online; h.hp = maxHp(h); h.focus = maxFocus(h); h.insp = 1; h.relent = 1; }
    const f = s.zone === 'crypt' ? { zone: 'crypt', x: 1, z: 19.4 } : { zone: 'harrowmere', x: -28, z: 26 }; this.go(f.zone, f.x, f.z);
    this.say(['Dark. Then warmth on one side of your face. A fire. Somebody has put a blanket over you both, and gone. This is not where you fell.', 'The fire again. The blanket again. Whoever keeps carrying you here is very patient, and leaves no footprints.', 'You are beginning to recognise the blanket.'][Math.min(2, s.flags.falls - 1)]);
  }

  cur(p) { const s = this.s, c = s.combat; if (!c || s.phase !== 'combat' || s.pending) return null; const u = c.units[c.order[c.turn]]; return u && u.pc && this.may(p.id, u.id) ? u : null; }
  occupied(u, q) { return Object.values(this.s.combat.units).some(o => o !== u && (o.pc || o.hp > 0) && dist(o, q) < (o.pc && this.s.players[o.id].hp <= 0 ? .5 : .95)); }
  on_move(p, m) {
    const u = this.cur(p), c = this.s.combat; if (!u || c.move < .3 || !isFinite(m.x) || !isFinite(m.z)) return; const n = navOf(this.s.zone);
    let path = n.path(u, m, this.s.flags); if (!path) return; path = cutPath(path, c.move);
    while (path.length > 1 && this.occupied(u, path.at(-1))) { const l = pathLen(path) - .4; if (l < .3) return; path = cutPath(path, l); }
    c.move = Math.max(0, c.move - pathLen(path)); this.step(u, path);
  }
  step(u, path) { const e = path.at(-1); u.x = e.x; u.z = e.z; if (u.pc) { const h = this.s.players[u.id]; h.x = e.x; h.z = e.z; } this.emit('move', { id: u.id, path }); }
  on_end(p) { if (this.cur(p)) this.nextTurn(); }

  weapon(h) { const w = ITEMS[h.equip.weapon], f = (h.forge || {})[h.equip.weapon] || 0; let plus = (w.plus || 0) + f; if (h.equip.weapon === 'ashhammer' && h.level >= 3) plus++; const m = smod(h, w.stat); return { ...w, plus, hit: m + PROF + plus, dmg: m + plus + (h.cls === 'warrior' && w.range < 3 ? Math.floor(h.level / 2) : 0) + ((ITEMS[h.equip.ring1] || {}).fire || 0) + ((ITEMS[h.equip.ring2] || {}).fire || 0) }; }
  acOfUnit(u) { return (u.pc ? acOf(this.s.players[u.id]) : u.ac) + (u.st.ward ? 3 : 0); }
  advantage(a, t, ranged) {
    let v = 0; const why = [], add = (n, w) => { v += n; why.push(w); };
    if (t.st.guided) add(1, 'guiding light'); if (a.st.help) add(1, 'helped'); if (a.st.hidden) add(1, 'unseen'); if (a.st.rally) add(1, 'rallied'); if (t.st.stunned) add(1, 'target stunned');
    if (!ranged && a.pc) { const al = this.alive(true).find(o => o !== a && dist(o, t) < 2.4); if (al) { const d = ((a.x - t.x) * (al.x - t.x) + (a.z - t.z) * (al.z - t.z)) / (dist(a, t) * dist(al, t) || 1); if (d < -.2) add(1, 'flanking'); } }
    if (!a.pc && ENEMIES[a.kind].pack && this.alive(false).some(o => o !== a && o.kind === a.kind && dist(o, t) < 2.4)) add(1, 'pack');
    if (t.st.dodge) add(-1, 'dodging'); if (ranged && this.alive(!a.pc).some(o => dist(o, a) < 1.9 && !o.st.stunned)) add(-1, 'foe too close');
    return { v: Math.sign(v), why };
  }
  on_act(p, m) {
    const u = this.cur(p); if (!u) return; const s = this.s, c = s.combat, h = s.players[u.id], A = ABILITIES[m.k];
    const no = text => this.emit('toast', { to: p.id, text });
    if (!A || !abilitiesOf(h).includes(m.k)) return; if (A.act === 'action' ? !c.action : !c.bonus) return no(A.act === 'action' ? 'You have already acted this turn.' : 'You have already used your bonus action.');
    if (h.focus < A.cost) return no('Not enough Focus.');
    const w = this.weapon(h), weaponLike = ['attack', 'cleave', 'bash', 'pin'].includes(m.k), range = weaponLike ? w.range : A.range || 0; let t = null;
    if (A.target === 'enemy') { t = c.units[m.target]; if (!t || t.pc || t.hp <= 0) return; }
    if (A.target === 'ally') { t = c.units[m.target] || u; if (!t.pc) return; if (m.k === 'help' && t === u) return no('Help whom? Choose your companion.'); }
    const at = t || (A.target === 'point' ? { x: +m.x, z: +m.z } : u); if (!isFinite(at.x) || !isFinite(at.z)) return;
    if (at !== u && dist(u, at) > range + .35) return no('Too far away. Move closer.');
    const ranged = range > 3; if (ranged && at !== u && navOf(s.zone).sight(u, at) === 2) return no('Something stands in the way.');
    const pay = () => { h.focus -= A.cost; if (A.act === 'action') c.action = 0; else c.bonus = 0; };
    const done = () => { if (!this.checkEnd()) this.idle(); };
    pay();
    switch (m.k) {
      case 'attack': return this.attack(u, t, {}, done);
      case 'cleave': return this.attack(u, t, { name: 'Cleave', splash: 1 }, done);
      case 'bash': return this.attack(u, t, { name: 'Shatter', on: x => { x.st.stunned = 1; this.emit('float', { id: x.id, text: 'Stunned' }); }, dice: t.st.chilled ? [[2, 6]] : [] }, done);
      case 'pin': return this.attack(u, t, { name: 'Pinning Shot', on: x => { x.st.rooted = 1; this.emit('float', { id: x.id, text: 'Rooted' }); } }, done);
      case 'bolt': return this.attack(u, t, { name: 'Guiding Light', spell: 'wis', dice: [[3, 6]], fx: 'light', on: x => { x.st.guided = 1; } }, done);
      case 'shadowstep': { const n = navOf(s.zone); let q = null; for (let a = 0; a < 12 && !q; a++) { const k = { x: t.x + Math.cos(a * .52) * 1.4, z: t.z + Math.sin(a * .52) * 1.4 }; if (n.walkable(k.x, k.z, s.flags) && !this.occupied(u, k)) q = k; } if (q) { u.x = h.x = q.x; u.z = h.z = q.z; this.emit('blink', { id: u.id, x: q.x, z: q.z }); } u.st.hidden = 1; return this.attack(u, t, { name: 'Shadowstep' }, done); }
      case 'help': if (h !== s.players[t.id] && s.players[t.id].hp <= 0) this.healHero(s.players[t.id], Math.ceil(maxHp(s.players[t.id]) / 4)); else { t.st.help = 2; this.emit('float', { id: t.id, text: 'Helped' }); } break;
      case 'dodge': u.st.dodge = 1; this.emit('float', { id: u.id, text: 'Dodging' }); break;
      case 'mark': t.st.marked = 9; this.emit('float', { id: t.id, text: 'Marked' }); this.emit('sfx', { k: 'mark' }); break;
      case 'vanish': u.st.hidden = 1; this.emit('fx', { k: 'smoke', id: u.id }); break;
      case 'venom': u.st.venom = 1; this.emit('float', { id: u.id, text: 'Blades coated' }); break;
      case 'ward': t.st.ward = 3; this.emit('fx', { k: 'ward', id: t.id }); break;
      case 'secondwind': return this.ask(h.id, { kind: 'heal', label: 'Second Wind', n: 1, die: 10, mod: h.level }, r => { this.healHero(h, r.total); });
      case 'heal': return this.ask(h.id, { kind: 'heal', label: 'Mending Word', n: 1, die: 8, mod: Math.max(0, smod(h, 'wis')) }, r => { this.healHero(s.players[t.id], r.total); });
      case 'rally': return this.ask(h.id, { kind: 'heal', label: 'Rallying Cry', n: 1, die: 8 }, r => { for (const o of this.alive(true)) { this.healHero(s.players[o.id], r.total); o.st.rally = 2; } });
      case 'missile': return this.ask(h.id, { kind: 'damage', label: 'Force Darts', n: 3, die: 4, mod: 3 }, r => { this.emit('shot', { from: u.id, to: t.id, k: 'force' }); this.damage(t, r.total + this.markBonus(t), { by: u.id }); done(); });
      case 'frost': return this.area(u, at, A.radius, 2, 6, 'frost', 'Frost Ring', x => { x.st.chilled = 2; }, done);
      case 'fireball': return this.area(u, at, A.radius, 5, 6, 'fire', 'Fireball', null, done, 1);
      case 'volley': return this.area(u, at, A.radius, 3, 6, 'arrows', 'Volley', null, done);
      case 'toll': return this.area(u, u, A.radius, 2, 8, 'holy', 'Toll the Dead', null, done);
    }
    done();
  }
  idle() { }
  markBonus(t) { return t.st.marked ? this.d(6) : 0; }
  area(u, at, rad, n, die, fx, label, on, done, friendly) {
    const h = this.s.players[u.id], dc = 10 + smod(h, CLASSES[h.cls].main);
    this.ask(h.id, { kind: 'damage', label, n, die }, r => {
      this.emit('area', { from: u.id, x: at.x, z: at.z, r: rad, k: fx });
      for (const x of [...this.alive(false), ...(friendly ? this.alive(true).filter(o => o !== u) : [])]) if (dist(x, at) <= rad + .4) { const sv = this.d(20) + (x.pc ? smod(this.s.players[x.id], 'dex') : ENEMIES[x.kind].dex || 0) >= dc; this.damage(x, Math.max(1, sv ? Math.floor(r.total / 2) : r.total) + this.markBonus(x), { by: u.id, half: sv }); if (on && (x.pc || x.hp > 0) && !sv) on(x); }
      done();
    });
  }
  attack(u, t, o, done) {
    const s = this.s, h = s.players[u.id], w = this.weapon(h), ranged = o.spell || w.range > 3, cover = ranged && h.cls !== 'ranger' && navOf(s.zone).sight(u, t) === 1 ? 2 : 0;
    const adv = this.advantage(u, t, ranged), hit = o.spell ? smod(h, o.spell) + PROF : w.hit;
    this.ask(h.id, { kind: 'attack', label: o.name || w.name, why: `against ${t.name}`, mod: hit, dc: this.acOfUnit(t) + cover, adv: adv.v, advWhy: adv.why, cover }, r => {
      delete u.st.help; delete u.st.hidden; delete u.st.rally; delete t.st.guided;
      this.emit('strike', { from: u.id, to: t.id, hit: r.ok, crit: r.crit, model: o.fx || w.model, ranged: !!ranged });
      if (!r.ok) { this.emit('float', { id: t.id, text: r.fumble ? 'Fumble!' : 'Miss' }); return done(); }
      const dice = [...(o.dice || [])]; if (!o.spell) dice.unshift([1, w.die]);
      const near = this.alive(true).some(x => x !== u && dist(x, t) < 2.4);
      if (h.cls === 'rogue' && h.level && !o.spell && (r.crit || adv.v > 0 || near)) dice.push([h.level >= 3 ? 2 : 1, 6]);
      if (t.st.marked) dice.push([1, 6]);
      const die = dice[0][1], same = dice.filter(d => d[1] === die).reduce((a, d) => a + d[0], 0) * (r.crit ? 2 : 1), rest = dice.filter(d => d[1] !== die);
      const extra = rest.map(d => ({ n: d[0] * (r.crit ? 2 : 1), die: d[1] })), add = extra.reduce((a, d) => a + this.roll(d.n, d.die).reduce((x, y) => x + y, 0), 0);
      this.ask(h.id, { kind: 'damage', label: r.crit ? 'Critical damage' : 'Damage', why: extra.length ? `and ${extra.map(d => d.n + 'd' + d.die).join(' + ')} besides, already counted` : '', n: same, die, mod: (o.spell ? 0 : w.dmg) + add }, q => {
        const dmg = Math.max(1, q.total); this.damage(t, dmg, { by: u.id, crit: r.crit });
        if (u.st.venom && !o.spell) { delete u.st.venom; if (t.hp > 0) t.st.poison = 3; }
        if (t.hp > 0 && o.on) o.on(t);
        if (o.splash) for (const x of this.alive(false)) if (x !== t && dist(x, t) < 2.6) this.damage(x, Math.ceil(dmg / 2) + 1, { by: u.id });
        done();
      });
    });
  }
  damage(u, n, o = {}) {
    const s = this.s; if (u.pc) {
      const h = s.players[u.id]; if (h.hp <= 0) return; h.hp = Math.max(0, h.hp - n);
      if (h.hp <= 0 && h.race === 'halforc' && h.relent) { h.relent = 0; h.hp = 1; this.emit('float', { id: u.id, text: 'Relentless!' }); }
      this.emit('damage', { id: u.id, n, hp: h.hp, ...o }); this.log(`${h.name} takes ${n} damage.`, 'hit');
      if (h.hp <= 0) { u.st = {}; this.emit('down', { id: u.id }); if (this.alive(true).length) this.say(`${h.name} falls. ${this.nameOf(this.alive(true)[0].id)}, get to them. A helping hand will bring them back.`, { soft: 1 }); }
    } else {
      if (u.hp <= 0) return; u.hp = Math.max(0, u.hp - n); this.emit('damage', { id: u.id, n, hp: u.hp, ...o }); this.log(`${u.name} takes ${n} damage.`, 'hit');
      if (u.hp <= 0) this.emit('die', { id: u.id });
      else if (u.kind === 'warden' && !u.half && u.hp <= u.max / 2) { u.half = 1; this.say('The bronze head tilts back. The Bellwarden rings itself, and the mist comes up through the floor to answer.', { soft: 1 }); this.summon('wisp', u, this.heroes().length > 1 ? 2 : 1); }
    }
  }
  summon(k, near, n) {
    const c = this.s.combat, E = ENEMIES[k], nav = navOf(this.s.zone);
    for (let i = 0; i < n; i++) { let q = null; for (let a = 0; a < 16 && !q; a++) { const t = { x: near.x + Math.cos(a + i * 3) * 3.4, z: near.z + Math.sin(a + i * 3) * 3.4 }; if (nav.walkable(t.x, t.z, this.s.flags) && !this.occupied(null, t)) q = t; } if (!q) continue; const id = 'e' + Object.keys(c.units).length; c.units[id] = { id, kind: k, name: E.name, x: q.x, z: q.z, hp: E.hp, max: E.hp, ac: E.ac, st: {} }; c.order.push(id); this.emit('spawn', { unit: clone(c.units[id]) }); }
  }

  // ── enemy minds ──
  enemyTurn(u, done) {
    const s = this.s, c = s.combat, E = ENEMIES[u.kind], n = navOf(s.zone); let foes = this.alive(true).filter(x => !x.st.hidden); if (!foes.length) foes = this.alive(true).length > 1 ? this.alive(true) : [];
    if (!foes.length) { this.emit('float', { id: u.id, text: 'Searching…' }); return done(); }
    if (u.kind === 'warden' && c.round % 3 === 0) return this.tollAll(u, done);
    foes.sort((a, b) => (dist(u, a) + s.players[a.id].hp * .12) - (dist(u, b) + s.players[b.id].hp * .12));
    const t = foes[0], ranged = E.range > 3;
    const okAt = q => dist(q, t) <= E.range && (!ranged || n.sight(q, t) !== 2);
    if (!okAt(u) && c.move > .3) {
      let p = n.path(u, t, s.flags);
      if (p) { const full = pathLen(p); let best = null; for (let l = .5; l <= Math.min(c.move, full) + .49; l += .5) { const cut = cutPath(p, Math.min(l, c.move)), e = cut.at(-1); if (this.occupied(u, e)) continue; best = cut; if (okAt(e)) break; }
        if (!ranged && !(best && okAt(best.at(-1)))) for (let a = 0; a < 24; a++) { const k = E.range * (a < 12 ? .8 : .96), e = { x: t.x + Math.cos(a * .52) * k, z: t.z + Math.sin(a * .52) * k }; if (!n.walkable(e.x, e.z, s.flags) || this.occupied(u, e)) continue; const q = n.path(u, e, s.flags); if (q && pathLen(q) <= c.move) { best = q; break; } }
        if (best && pathLen(best) > .2) { c.move = 0; this.step(u, best); } }
    }
    if (!okAt(u)) return done();
    const adv = this.advantage(u, t, ranged), cover = ranged && n.sight(u, t) === 1 ? 2 : 0;
    const r = this.auto(u.name, { kind: 'attack', label: `attacks ${this.nameOf(t.id)}`, mod: E.hit + (this.heroes().length > 1 && s.flags.ambushWon ? 1 : 0), dc: this.acOfUnit(t) + cover, adv: adv.v });
    this.emit('strike', { from: u.id, to: t.id, hit: r.ok, crit: r.crit, model: u.kind === 'archer' ? 'bow' : 'claw', ranged });
    if (r.ok) { const [k, die, b0] = E.dmg, b = b0 + (this.heroes().length > 1 && s.flags.ambushWon ? 1 : 0); const dmg = this.roll(k * (r.crit ? 2 : 1), die).reduce((a, x) => a + x, 0) + b; this.damage(t, dmg, { by: u.id, crit: r.crit }); const h = s.players[t.id]; if (E.forget && h.focus > 0) { h.focus--; this.emit('float', { id: t.id, text: 'Forgetting…' }); } } else this.emit('float', { id: t.id, text: 'Miss' });
    done();
  }
  tollAll(u, done) {
    this.emit('area', { from: u.id, x: u.x, z: u.z, r: 5, k: 'toll' }); this.emit('sfx', { k: 'bell9' });
    const q = this.alive(true).filter(x => dist(x, u) <= 5.2), next = () => {
      const t = q.shift(); if (!t) return this.checkEnd() ? undefined : done(); const h = this.s.players[t.id];
      this.ask(h.id, { kind: 'save', label: 'Constitution save', why: 'The bell goes through you like cold water.', mod: smod(h, 'con') + (h.race === 'dwarf' ? 2 : 0), dc: 13 }, r => { this.damage(t, r.ok ? 3 : 7, { kind: 'toll' }); if (!r.ok && h.hp > 0) { t.st.stunned = 1; this.emit('float', { id: t.id, text: 'Stunned' }); } next(); });
    };
    if (!q.length) this.emit('toast', { text: 'The toll rolls out over empty stone.' }); next();
  }
}
export { QUESTS };
