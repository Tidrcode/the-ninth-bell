// Ties it together: input, the queue of things to show, and the link between the two players.
import { Engine, navOf, QUESTS } from './core/engine.js';
import { pathLen, cutPath } from './core/nav.js';
import { CLASSES, RACES, COST, POINTS, STATS, STAT_NAMES, ITEMS, RARITY, ABILITIES, maxHp } from './data/rules.js';
import { MAPS, NPCS, THINGS, shore } from './data/maps.js';
import { View } from './world/view.js';
import { makeHuman, SKINS, HAIRS, CLOTHS } from './world/models.js';
import { Dice } from './world/dice.js';
import * as ui from './ui/ui.js';
import * as au from './audio.js';
import { HostNet, GuestNet, myId, newCode, speed } from './net.js';

const $ = id => document.getElementById(id), esc = ui.esc, sleep = ms => new Promise(r => setTimeout(r, ms / speed)), clone = o => JSON.parse(JSON.stringify(o)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const SAVE = 'tnb_save', me = myId; const cfg = Object.assign({ music: .5, sfx: .7, high: true }, JSON.parse(localStorage.getItem('tnb_cfg') || '{}')); for (const k of ['music', 'sfx']) au.opts[k] = cfg[k];
let view, dice; try { view = new View($('world'), cfg.high); dice = new Dice($('dice')); } catch (e) { document.body.innerHTML = '<p style="padding:40px;font:20px Georgia">The Ninth Bell needs WebGL to draw its world, and this browser has it switched off.</p>'; throw e; }
const calc = new Engine(() => { }); // used only to work out odds for tooltips

let mode = 'title', host = null, guest = null, engine = null, code = '', S = null, vs = null, queue = [], busy = false, sheet = null, linkUp = true, titleO = {}, lobbyO = {}, hero = null, heroErr = '';
let keys = {}, walk = null, goal = null, sel = null, mouse = { x: 0, y: 0 }, hov = {}, after = null, cont = null, talkSeq = -1, lastRoll = 0, lastPos = 0, sent = { x: 0, z: 0, t: 0 }, near = null, gateT = 0, stepT = 0, movingAt = 0;
const readSave = () => { try { return JSON.parse(localStorage.getItem(SAVE)); } catch { return null; } };
const isHost = () => !!engine, act = m => { if (engine) engine.dispatch(me, m); else if (guest) guest.send({ t: 'act', m }); };
const named = s => Object.values(s.players).filter(p => p.name), controls = (s, id) => id === me || (isHost() && s.players[id] && !s.players[id].online);

// ─────────── the queue: events play out one at a time, then the new state takes hold ───────────
function onMsg(m) {
  if (m.t === 'batch') { S = m.state; queue.push(m); pump(); }
  else if (m.t === 'pos' && vs && m.id !== me) { const p = vs.players[m.id], a = view.actors[m.id]; if (p) { p.x = m.x; p.z = m.z; } if (a && vs.phase !== 'combat') { a.tx = m.x; a.tz = m.z; } }
  else if (m.t === 'time' && vs) { view.time = m.h; }
}
async function pump() {
  if (busy) return; busy = true;
  while (queue.length) {
    const b = queue.shift(); if (!vs) { vs = clone(b.state); if (vs.phase !== 'lobby') enterGame(); }
    if (mode === 'game' && b.ev.some(e => e.t !== 'toast')) ui.wipe('roll'); if (mode === 'game' && !b.state.dialogue) ui.talk(null);
    for (const e of b.ev) { try { await present(e, b.state); } catch (x) { console.error('event', e.t, x); } }
    vs = clone(b.state); if (vs.phase !== 'lobby' && mode !== 'game') enterGame(); view.time = vs.time; if (mode === 'game') { view.sync(vs, me); } render();
  }
  busy = false; settled();
}
function enterGame() { mode = 'game'; view.look = null; view.yaw = 0; view.pitch = .92; view.dist = 24; ui.wipe('title', 'create', 'lobby'); for (const id of Object.keys(view.actors)) view.remove(id); view.snap = 1; }
function settled() {
  if (!vs || mode !== 'game') return; const u = vs.combat && vs.combat.units[vs.combat.order[vs.combat.turn]];
  if (after && u && u.pc && controls(vs, u.id) && !vs.pending) { const a = after; after = null; act({ a: 'act', k: a.k, target: a.target }); }
}
async function narrate(text, o = {}) {
  const el = ui.put('dm', `dm ${o.tip ? 'tip' : ''} ${o.soft ? (vs && vs.phase === 'combat' ? 'soft up' : 'soft') : ''}`, `<p>${esc(text)}</p>${o.soft ? '' : ui.toolButton('continue', 'Continue', { c: 'on' })}`), my = narrate.n = (narrate.n || 0) + 1; const read = Math.max(2600, text.length * 62);
  const done = sleep(read);
  if (o.soft) { done.then(() => { if (narrate.n === my) ui.wipe('dm'); }); return sleep(150); }
  await Promise.race([done, new Promise(r => { cont = r; })]); cont = null; if (narrate.n === my) ui.wipe('dm');
}
async function intro(lines) {
  let skip = false; const p = new Promise(r => { cont = () => { skip = true; r(); }; }); const bells = n => `<div class="bells">${Array.from({ length: 9 }, (_, i) => `<i class="${i < n ? 'on' : ''} ${i === 8 ? 'nine' : ''}"></i>`).join('')}</div>`, show = (n, t, k) => ui.put('cine', 'cine', `${bells(n)}<p data-k="${k}">${esc(t)}</p>${ui.toolButton('continue', 'Skip', { c: 'quiet' })}`); view.dark = 1;
  const say = async (t, n, k) => { if (skip) return; show(n, t, k); await Promise.race([sleep(Math.max(3000, t.length * 60)), p]); };
  const NOTES = [196, 174.6, 155.6, 146.8, 130.8, 116.5, 110, 98];
  await say(lines[0], 0, 0); if (!skip) { show(0, lines[1], 1); for (let i = 0; i < 8 && !skip; i++) { au.bell(NOTES[i], .28, 5); show(i + 1, lines[1], 1); await Promise.race([sleep(1250), p]); } await Promise.race([sleep(1500), p]); }
  if (!skip) { show(9, '', 2); au.sfx('bell9'); await Promise.race([sleep(2600), p]); } for (let i = 2; i < lines.length; i++) await say(lines[i], 9, i);
  cont = null; ui.wipe('cine'); view.dark = 0;
}
function pop(id, t, c = '#ece2c9') { const a = view.actors[id]; if (!a) return; const q = view.screen(a.x, view.y(a.x, a.z) + a.h + .2, a.z), d = document.createElement('div'); d.className = 'pop'; d.textContent = t; d.style.cssText = `left:${q.x}px;top:${q.y}px;color:${c}`; $('tags').append(d); setTimeout(() => d.remove(), 1500); }
const hpSet = (id, hp) => { const p = vs.players[id]; if (p) p.hp = hp; else if (vs.combat && vs.combat.units[id]) vs.combat.units[id].hp = hp; ui.hud(vs, me); battleUI(); };

async function present(e, next) {
  if (e.to && e.to !== me && ['toast', 'sfx'].includes(e.t)) return;
  switch (e.t) {
    case 'toast': ui.toast(esc(e.text)); au.sfx('click'); return; case 'hint': ui.toast(esc(e.text), 'hintbox', 13000); return; case 'sfx': au.sfx(e.k); if (e.k === 'bell9') { view.shake = .8; await sleep(900); } return;
    case 'bell': view.bell(e.id); au.bell({ bell_tide: 220, bell_stone: 147, bell_flame: 294, bell_grave: 98 }[e.id], .4, 6); return sleep(700);
    case 'intro': enterGame(); vs = clone(next); view.time = vs.time; view.sync(vs, me); return intro(e.lines);
    case 'narrate': return narrate(e.text, e);
    case 'place': au.bell(196, .12, 4); ui.put('place', 'place', esc(e.name)); setTimeout(() => ui.wipe('place'), 4200); return sleep(300);
    case 'zone': view.dark = 1; walk = goal = null; await sleep(420); { const keep = clone(next); if (keep.phase === 'combat') keep.phase = 'explore', keep.combat = null; vs = keep; view.sync(vs, me); au.mood.zone = vs.zone; } await sleep(180); view.dark = 0; render(); return;
    case 'rest': view.dark = 1; await sleep(900); view.time = next.time; view.dark = 0; au.sfx('heal'); return sleep(300);
    case 'loot': { const i = ITEMS[e.item]; ui.toast(`Found: <b style="font-weight:400;color:${RARITY[i.rarity || 0]}">${i.name}</b>`, 'loot', 5200, `--c:${RARITY[i.rarity || 0]}`); au.sfx('loot'); return sleep(260); }
    case 'gold': if (e.n) { ui.toast(e.n > 0 ? `${e.n} silver marks` : `${-e.n} silver marks spent`); au.sfx('coin'); } return; case 'xp': ui.toast(`+${e.n} experience`, '', 1900); return;
    case 'level': { au.sfx('level'); view.aura(e.id, 0xffd890); const un = e.un.map(k => `<div class="abl"><b>${ABILITIES[k].name}</b><br>${ABILITIES[k].desc}</div>`).join(''); ui.put('levelup', 'levelup panel', `<p class="note">${e.level === 1 ? 'Something in you wakes.' : 'You are more than you were.'}</p><h2>${esc(e.name)}, level ${e.level}</h2>${e.level === 1 ? `<p style="font:400 20px var(--fell);margin-top:6px">${CLASSES[e.cls].name} of Harrowmere</p>` : ''}${un}<p class="note" style="margin:12px 0">One stat point to spend, on the Character page.</p>${ui.toolButton('continue', 'Continue', { c: 'main' })}`); await Promise.race([sleep(9000), new Promise(r => { cont = r; })]); cont = null; ui.wipe('levelup'); return; }
    case 'fight': walk = goal = null; vs.phase = 'combat'; vs.combat = clone(e.combat); for (const u of Object.values(vs.combat.units)) if (u.pc) { vs.players[u.id].x = u.x; vs.players[u.id].z = u.z; if (vs.players[u.id].hp <= 0) vs.players[u.id].hp = 1; } sheet = null; ui.sheet(null); view.sync(vs, me); au.mood.fight = true; au.sfx('fight'); ui.put('place', 'place', e.boss ? 'The Bellwarden' : 'To arms'); setTimeout(() => ui.wipe('place'), 4200); render(); return sleep(1300);
    case 'turn': if (!vs.combat) return; vs.combat.turn = vs.combat.order.indexOf(e.id); vs.combat.round = e.round; if (vs.combat.turn < 0) { vs.combat.order.push(e.id); vs.combat.turn = vs.combat.order.length - 1; } battleUI(); if (e.id === me) au.sfx('turn'); { const a = view.actors[e.id]; if (a) view.look = { x: a.x, z: a.z, id: e.id }; } return sleep(vs.players[e.id] ? 250 : 550);
    case 'spawn': vs.combat.units[e.unit.id] = clone(e.unit); if (!vs.combat.order.includes(e.unit.id)) vs.combat.order.push(e.unit.id); view.spawn(e.unit); au.sfx('magic'); return sleep(500);
    case 'move': movingAt = performance.now(); await view.movePath(e.id, e.path); { const q = e.path.at(-1); if (vs.combat) Object.assign(vs.combat.units[e.id] || {}, { x: q.x, z: q.z }); if (vs.players[e.id]) Object.assign(vs.players[e.id], { x: q.x, z: q.z }); } return;
    case 'blink': { const a = view.actors[e.id]; if (a) { view.puff(a.x, a.z, 0x8a6ab0, 20); a.x = a.tx = e.x; a.z = a.tz = e.z; view.puff(e.x, e.z, 0x8a6ab0, 20); au.sfx('magic'); } return sleep(250); }
    case 'dice': return showDice(e);
    case 'strike': { const r = e.ranged; au.sfx(r ? (e.model === 'bow' ? 'bow' : 'magic') : 'miss'); setTimeout(() => au.sfx(e.hit ? 'hit' : 'miss'), r ? 620 : 300); return view.strike(e); }
    case 'shot': { const a = view.actors[e.from], b = view.actors[e.to]; if (!a || !b) return; view.facing(a, b.x, b.z); view.play(a, 'cast', .8); au.sfx('magic'); await sleep(300); await Promise.all([0, 120, 240].map(d => sleep(d).then(() => view.bolt(a, b, 0xb49aff)))); view.burst(b, 0xb49aff, 20); return; }
    case 'area': au.sfx({ frost: 'frost', fire: 'fire', arrows: 'bow', holy: 'heal', toll: 'bell9' }[e.k]); return view.area(e);
    case 'damage': pop(e.id, (e.crit ? 'Critical ' : '') + e.n, vs.players[e.id] ? '#f08a6a' : e.crit ? '#ffd98a' : '#fff3d6'); hpSet(e.id, e.hp); if (e.id === me) view.grade.uniforms.hurt.value = .8; if (e.kind) au.sfx('hit'); return sleep(330);
    case 'heal': pop(e.id, '+' + e.n, '#9fe8c0'); view.aura(e.id, 0x8fe8b0); au.sfx('heal'); hpSet(e.id, e.hp); { const a = view.actors[e.id]; if (a) a.down = e.hp <= 0; } return sleep(450);
    case 'hurt': au.sfx('hit'); view.grade.uniforms.hurt.value = .7; pop(e.id, '−' + e.n, '#f08a6a'); return;
    case 'float': pop(e.id, e.text, '#b8e0d0'); return sleep(240); case 'fx': view.aura(e.id, { smoke: 0x6a5a80, ward: 0xffe9a0, focus: 0x86c2ac }[e.k] || 0xffffff); au.sfx('magic'); return sleep(250);
    case 'down': au.sfx('down'); { const a = view.actors[e.id]; if (a) a.down = 1; } return sleep(700); case 'die': view.die(e.id); if (vs.combat && vs.combat.units[e.id]) vs.combat.units[e.id].hp = 0; au.sfx('down'); battleUI(); return sleep(500);
    case 'victory': vs.combat = null; vs.phase = 'explore'; view.look = null; au.mood.fight = false; au.sfx('win'); view.inFight = false; sel = null; after = null; view.setOver(null); ui.wipe('order', 'act'); return sleep(700);
    case 'defeat': vs.combat = null; view.look = null; au.mood.fight = false; view.dark = 1; ui.wipe('order', 'act'); view.setOver(null); ui.put('place', 'place', 'Darkness'); setTimeout(() => ui.wipe('place'), 4200); return sleep(2600);
    case 'shop': return;
    case 'end': return;
  }
}
async function showDice(e) {
  const small = !e.pid; au.sfx('dice'); ui.wipe('roll'); const n = e.vals.length; await dice.throw(e.vals, e.die, small ? 'foe' : e.pid === me ? 'hero' : 'ally', small, e.keep);
  const m = e.mod ? ` ${e.mod > 0 ? '+' : '−'} ${Math.abs(e.mod)}` : '', cls = e.crit ? 'crit' : e.ok === false ? 'no' : e.ok ? 'ok' : '', word = e.die !== 20 ? `${e.total} ${e.kind === 'heal' ? 'healed' : 'damage'}` : e.crit ? 'Natural twenty!' : e.fumble ? 'Natural one' : e.kind === 'attack' ? (e.ok ? 'Hit' : 'Miss') : e.ok ? 'Success' : 'Failure';
  ui.put('res', `res ${cls} ${small ? 'sm' : ''}`, `${word}<small>${small ? esc(e.who) + ': ' : ''}${e.die === 20 ? `${e.vals[e.keep]}${m} = ${e.total}${e.dc !== undefined ? ` against ${e.dc}` : ''}` : `${e.vals.join(' + ')}${m}`}${e.lucky ? ', lucky reroll' : ''}</small>`); if (e.crit) { au.sfx('level'); view.shake = .3; }
  await sleep(small ? 650 : e.die === 20 ? 1250 : 900); ui.wipe('res'); dice.clear();
}

// ─────────── drawing the interface ───────────
function battleUI(info) { if (!vs || !vs.combat) return ui.wipe('order', 'act'); const c = vs.combat, cur = c.order[c.turn]; ui.battle(vs, me, !busy && vs.players[cur] && controls(vs, cur), sel, info); }
function render() {
  if (mode === 'lobby') return ui.lobby(vs || S, { host: isHost(), code, me, ...lobbyO }); if (mode !== 'game' || !vs) return;
  if (vs.phase === 'end') { ui.wipe('party', 'quest', 'tools', 'prompt', 'talk', 'act', 'order'); if (!ui.has('end')) endScreen(); return; }
  if (!vs.players[me] || !vs.players[me].name) return; ui.hud(vs, me); battleUI(); const d = vs.dialogue; if (d && !ui.has('cine')) {
    ui.talk(vs.pending ? null : d, controls(vs, d.talker), vs, me); const k = d.npc + d.seq; if (k !== talkSeq) { talkSeq = k; if (!d.thing) view.look = midpoint(d); }
  } else { ui.talk(null); talkSeq = -1; if (view.look && !vs.combat) view.look = null; }
  ui.roll(vs.pending, vs.pending && controls(vs, vs.pending.pid), vs, me); if (vs.shop && vs.shop.by === me && sheet !== 'shop' && sheet !== 'x') sheet = 'shop'; if (!vs.shop && (sheet === 'shop' || sheet === 'x')) sheet = null; drawSheet(); au.mood.fight = !!vs.combat; au.mood.zone = vs.zone;
}
const midpoint = d => { const a = view.actors[d.npc], b = vs.players[d.talker]; return a && b ? { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 + 1.6 } : null; };
const drawSheet = () => ui.sheet(sheet === 'x' ? null : sheet, vs, me, { audio: au.opts, high: cfg.high, code, host: isHost() });
async function endScreen() {
  view.dark = 1; ui.put('end', 'end', ''); const L = vs.epilogue; for (const t of L) { ui.put('end', 'end', `<p>${esc(t)}</p>${ui.toolButton('continue', 'Continue', { c: 'quiet' })}`); await Promise.race([sleep(t.length * 65 + 1500), new Promise(r => { cont = r; })]); cont = null; }
  au.toll(); ui.put('end', 'end', `<h1>The Ninth Bell</h1><p>Here ends the first part, Harrowmere. The Whisperwood is waiting, and it has heard you coming.</p><p style="font:500 18px var(--ui);color:var(--dim)">${named(vs).map(p => `${esc(p.name)}, level ${p.level} ${CLASSES[p.cls].name}`).join('. ')}. Your heroes and choices are saved for part two.</p>${ui.toolButton('totitle', 'Back to the title', { c: 'main' })}`);
}
function objective() {
  const el = $('dir'); if (!el || !vs || vs.phase !== 'explore') return null; const q = QUESTS[0]; let [z, x, zz] = q.at(vs.flags); const a = view.actors[me]; if (!a) return null; if (z !== vs.zone) { const ex = { inn: 'inn_out', belfry: 'belfry_out', crypt: 'crypt_out' }[vs.zone]; const t = THINGS.find(t => t.id === (ex || (z === 'crypt' ? 'crypt_door' : 'inn_door'))); x = t.x; zz = t.z; }
  const d = Math.hypot(x - a.x, zz - a.z), an = Math.atan2(x - a.x, -(zz - a.z)) + view.yaw; const h = d < 3 ? 'Here' : `<svg viewBox="0 0 20 20" style="transform:rotate(${an}rad)"><path d="M10 1l6 17-6-4-6 4z" fill="currentColor"/></svg>${Math.round(d)} paces`; if (el._h !== h) { el.innerHTML = h; el._h = h; } return { x, z: zz };
}

// ─────────── menus ───────────
function toTitle(err) { mode = 'title'; const sv = readSave(); titleO = { save: sv && sv.phase !== 'lobby' ? Object.values(sv.players).filter(p => p.name).map(p => p.name).join(' and ') : null, err }; ui.title(titleO); stage('title'); }
function stage(k) { view.setZone('harrowmere'); view.stage = k; view.snap = 1; view.time = 20.3; if (k === 'title') { view.look = { x: -6, z: 2 }; view.dist = 46; view.pitch = .42; view.yaw = .5; } else { view.look = k === 'create' ? { x: -28.6, z: 26.2 } : { x: -29, z: 27.4 }; view.dist = k === 'create' ? 6.8 : 11; view.pitch = k === 'create' ? .2 : .36; view.yaw = -.05; } }
function newHero() { const r = Object.keys(RACES)[Math.random() * 5 | 0], c = Object.keys(CLASSES)[Math.random() * 5 | 0], p = a => a[Math.random() * a.length | 0]; hero = { name: '', race: r, cls: c, bg: 'foundling', stats: { ...CLASSES[c].rec }, look: { skin: r === 'halforc' ? SKINS[5] : p(SKINS.slice(0, 5)), hair: p(HAIRS.slice(0, 5)), hairStyle: p(['short', 'long', 'braid', 'bun', 'mop']), beard: r === 'dwarf' ? 2 : 0, cloth: p(CLOTHS), cloak: p(CLOTHS) } }; }
function showCreate() { mode = 'create'; if (!hero) newHero(); ui.wipe('title', 'lobby'); if (view.stage !== 'create') stage('create'); ui.create(hero, { code: isHost() ? code : '', err: heroErr }); view.remove('preview'); const rig = makeHuman({ ...hero.look, race: hero.race }); rig.setWeapon(ITEMS[CLASSES[hero.cls].start].model); view.add('preview', rig, -27.6, 26.6, .25); }
function showLobby() { mode = 'lobby'; ui.wipe('create', 'title'); view.remove('preview'); stage('lobby'); lobbyFolk(); render(); }
function lobbyFolk() { if (!S) return; named(S).forEach((p, i) => { const id = 'L' + p.id; if (!view.actors[id]) { const r = makeHuman({ ...p.look, race: p.race }); r.setWeapon(ITEMS[p.equip.weapon].model); view.add(id, r, i ? -31.6 : -28.3, i ? 27 : 26.9, i ? .9 : -.7); } }); }
function onState() { // reacts to the first states from the host
  const p = S.players[me]; if (S.phase === 'lobby') { if (!p || !p.name) { if (mode !== 'create') showCreate(); } else { if (mode !== 'lobby') showLobby(); lobbyFolk(); } } else if (p && p.name) { if (mode !== 'game') enterGame(); } else if (mode !== 'create') showCreate();
}
function feed(m) { if (m.t === 'batch') { S = m.state; const p = S.players[me]; if (!p || !p.name) { vs = null; queue = []; return onState(); } if (S.phase === 'lobby') { vs = clone(S); onState(); return render(); } } onMsg(m); }

async function hostGame(saved) {
  code = newCode(); if (saved && saved.code) code = saved.code; const send = m => { feed(m); host && host.send(m); };
  const save = s => { s.code = code; s.host = me; try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { } };
  host = new HostNet({ open() { linkUp = true; lobbyO.err = ''; netBar(); }, error(t) { lobbyO.err = t; if (mode === 'lobby') render(); else ui.toast(esc(t), '', 7000); },
    refuse(pid) { if (!pid || pid === me) return 'That is the host\'s own browser. Use another computer, or another browser.'; const P = engine.s.players; if (P[pid]) return null; const others = Object.values(P).filter(p => p.id !== me); if (!others.length) return null; const off = others.find(p => !p.online); if (off) { engine.claim(off.id, pid); return null; } return 'Two heroes are already in this tale.'; },
    hello(pid) { engine.join(pid); if (mode === 'game') ui.toast('Your companion has joined.'); au.sfx('chime'); }, gone(pid) { engine.leave(pid); if (mode === 'game') ui.toast('Your companion has slipped away. You can act for them until they return.'); },
    msg(pid, m) { if (m.t === 'act' && m.m && typeof m.m.a === 'string') engine.dispatch(pid, m.m); else if (m.t === 'pos') { engine.pos(pid, m.x, m.z, m.r); const p = engine.s.players[pid]; if (p && p.x !== undefined) feed({ t: 'pos', id: pid, x: p.x, z: p.z }); } } });
  engine = saved ? Engine.load(saved, send, save) : new Engine(send, save); if (saved && saved.host && saved.host !== me && engine.s.players[saved.host]) engine.claim(saved.host, me); engine.join(me);
  host.open(code).catch(e => { lobbyO.err = e.message; if (mode === 'lobby') render(); else ui.toast(esc(e.message), '', 8000); }); setInterval(() => host.sweep(), 5000);
}
function joinGame(c) {
  titleO = { join: 1, busy: 1 }; ui.title(titleO); guest = new GuestNet({ yes() { linkUp = true; netBar(); }, no(why, fatal) { if (fatal || mode === 'title') { guest = null; titleO = { join: 1, err: why }; if (mode === 'title') ui.title(titleO); else toTitle(why); } }, state(up) { linkUp = up; netBar(); }, msg: feed }); code = c.toUpperCase(); guest.join(c).catch(e => { guest = null; ui.title({ join: 1, err: e.message }); });
}
const netBar = () => ui.put('net', 'net', linkUp ? null : 'The thread to your friend has gone slack. Reconnecting…');

const ACT = {
  new: () => { const sv = readSave(); if (sv && sv.phase !== 'lobby' && !ACT.sure) { ACT.sure = 1; titleO.err = 'This replaces your saved tale. Click “Begin a new tale” again to go ahead.'; return ui.title(titleO); } hostGame(); }, joinopen: () => { titleO = { join: 1 }; ui.title(titleO); $('code').focus(); }, back: () => toTitle(), join: () => { const c = $('code').value.trim(); if (c.length >= 4) joinGame(c); }, continue: () => { if (mode === 'title') { const sv = readSave(); if (sv) { if (sv.phase === 'end') { sv.phase = 'explore'; sv.epilogue = null; sv.flags.partOneDone = false; } hostGame(sv); } } else if (cont) cont(); },
  race: v => { hero.race = v; if (v === 'halforc') hero.look.skin = SKINS[5]; else if (hero.look.skin === SKINS[5]) hero.look.skin = SKINS[1]; if (v === 'dwarf' && !hero.look.beard) hero.look.beard = 2; }, cls: v => { hero.cls = v; hero.stats = { ...CLASSES[v].rec }; }, bg: v => { hero.bg = v; }, rec: () => { hero.stats = { ...CLASSES[hero.cls].rec }; },
  inc: v => { const s = hero.stats, u = STATS.reduce((a, k) => a + COST[s[k]], 0); if (s[v] < 15 && u - COST[s[v]] + COST[s[v] + 1] <= POINTS) s[v]++; }, dec: v => { if (hero.stats[v] > 8) hero.stats[v]--; }, look: v => { const [k, x] = v.split(':'); hero.look[k] = k === 'hairStyle' ? x : +x; },
  ready: () => { if (!hero.name.trim()) { heroErr = 'A name first. Names matter, in this tale.'; showCreate(); $('hname').focus(); return; } heroErr = ''; act({ a: 'hero', hero }); }, begin: () => act({ a: 'begin' }), copy: async () => { try { await navigator.clipboard.writeText(code); lobbyO.copied = 1; render(); } catch { } },
  sheet: v => openSheet(v), close: () => openSheet(null), choose: v => { const d = vs.dialogue; if (!d || busy) return; if (controls(vs, d.talker)) act({ a: 'choose', i: +v, seq: d.seq }); else act({ a: 'hint', i: +v }); }, roll: v => { if (Date.now() - lastRoll < 250) return; lastRoll = Date.now(); act({ a: 'roll', id: +v }); }, inspire: () => act({ a: 'inspire' }),
  stat: v => act({ a: 'stat', k: v }), equip: v => act({ a: 'equip', item: v }), unequip: v => act({ a: 'unequip', slot: v }), use: v => { act({ a: 'use', item: v }); if (vs.combat) openSheet(null); }, buy: v => act({ a: 'buy', item: v }), sell: v => act({ a: 'sell', item: v }), forge: () => act({ a: 'forge' }),
  ability: v => pickAbility(v), endturn: () => { sel = null; act({ a: 'end' }); }, totitle: () => location.reload(),
};
function openSheet(v) { if (sheet === 'shop' && v !== 'shop' && vs.shop) { sheet = v || 'x'; act({ a: 'shopclose' }); } else sheet = sheet === v ? null : v; if (v) au.sfx('open'); if (vs) drawSheet(); }
function pickAbility(k) { if (busy || !vs.combat) return; const A = ABILITIES[k], cur = vs.combat.order[vs.combat.turn]; if (!A) return; if (A.target === 'self') { sel = null; act({ a: 'act', k }); } else if (A.target === 'ally' && named(vs).length < 2) { sel = null; act({ a: 'act', k, target: cur }); } else if (k === 'help') { act({ a: 'act', k, target: Object.keys(vs.players).find(i => i !== cur && vs.players[i].name) }); } else { sel = sel === k ? null : k; battleUI(); } }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; au.start(); au.sfx('click'); const f = ACT[b.dataset.a]; if (b.dataset.a !== 'new') ACT.sure = 0; f && f(b.dataset.v); if (mode === 'create' && b.dataset.a !== 'ready' && hero) showCreate(); if (e.detail) b.blur(); });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'hname') { hero.name = t.value; return; } const r = t.dataset.r; if (!r) return; const v = t.type === 'checkbox' ? t.checked : +t.value; cfg[r] = v; if (r in au.opts) au.opts[r] = v; au.vols(); localStorage.setItem('tnb_cfg', JSON.stringify(cfg)); });

// ─────────── hands on the world ───────────
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type === 'text') { if (e.key === 'Enter') e.target.id === 'code' ? ACT.join() : ACT.ready(); return; } if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(); keys[k] = true; if (mode !== 'game' || !vs) return;
  if (k === ' ') { e.preventDefault(); if (e.repeat) return; if (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.a) document.activeElement.blur(); if (cont) cont(); else if (vs.pending && !busy && controls(vs, vs.pending.pid)) ACT.roll(vs.pending.id); return; }
  if (e.repeat) return; if (k === 'escape') { if (sel) { sel = null; battleUI(); } else openSheet(sheet ? null : 'settings'); } const sh = { c: 'char', i: 'pack', j: 'journal', m: 'map' }[k]; if (sh && !(vs.combat && sh !== 'pack')) openSheet(sh); if (k === 'f' && near && vs.phase === 'explore' && !busy) touch(near.id);
  if (/^[1-9]$/.test(k) && !busy) { if (vs.dialogue && !vs.pending && vs.dialogue.opts[k - 1]) ACT.choose(k - 1); else if (vs.combat) { const b = document.querySelectorAll('.act [data-a=ability]')[k - 1]; if (b && !b.disabled) pickAbility(b.dataset.v); } }
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; }); addEventListener('blur', () => { keys = {}; });
addEventListener('resize', () => { view.resize(); dice.resize(); });
const W = $('world'); let drag = null; W.addEventListener('contextmenu', e => e.preventDefault());
W.addEventListener('pointerdown', e => { au.start(); if (e.button === 2 || e.button === 1) { drag = { x: e.clientX, y: e.clientY }; W.setPointerCapture(e.pointerId); } else if (e.button === 0) click(e.clientX, e.clientY); });
W.addEventListener('pointermove', e => { mouse = { x: e.clientX, y: e.clientY, on: 1 }; if (drag && mode === 'game') { view.yaw -= (e.clientX - drag.x) * .006; view.pitch = Math.max(.55, Math.min(1.35, view.pitch + (e.clientY - drag.y) * .004)); drag = { x: e.clientX, y: e.clientY }; } }); W.addEventListener('pointerup', () => { drag = null; }); W.addEventListener('pointerleave', () => { mouse.on = 0; });
W.addEventListener('wheel', e => { if (mode === 'game') view.dist = Math.max(10, Math.min(36, view.dist * (1 + Math.sign(e.deltaY) * .07))); }, { passive: true });
const thingAt = id => NPCS[id] ? { ...NPCS[id].at(vs.flags), reach: 2.6, label: 'Speak with ' + NPCS[id].name } : THINGS.find(t => t.id === id);
function touch(id) { walk = goal = null; const a = view.actors[me], t = thingAt(id); if (a && t) view.facing(a, t.x, t.z); sendPos(true); act({ a: 'touch', id }); }
function click(x, y) {
  if (mode !== 'game' || !vs || busy) return; const p = view.pick(x, y);
  if (vs.phase === 'explore') { if (sheet) return; const a = view.actors[me]; if (!a) return; const id = p.actor && NPCS[p.actor] ? p.actor : p.thing; if (id) { const t = thingAt(id); if (dist(a, t) < (t.reach || 2.4) + .5) return touch(id); goal = id; walk = navOf(vs.zone).path(a, t, vs.flags); } else if (p.ground) { goal = null; walk = navOf(vs.zone).path(a, p.ground, vs.flags); if (!walk) { const g = navOf(vs.zone).gate(p.ground.x, p.ground.z, vs.flags); if (g) gateMsg(g); } } if (walk) walk.shift(); return; }
  if (vs.phase === 'combat' && !vs.pending) {
    const c = vs.combat, cur = c.order[c.turn], u = c.units[cur]; if (!u || !u.pc || !controls(vs, cur)) return; const A = sel && ABILITIES[sel];
    if (A && A.target === 'point') { if (p.ground) { act({ a: 'act', k: sel, x: p.ground.x, z: p.ground.z }); sel = null; } return; }
    if (A && A.target === 'ally') { const t = p.actor && vs.players[p.actor] ? p.actor : null; if (t) { act({ a: 'act', k: sel, target: t }); sel = null; } return; }
    const t = p.actor && c.units[p.actor]; if (t && !t.pc) { const k = sel || 'attack', r = rangeOf(k, cur); sel = null; if (dist(u, t) > r + .3 && c.move > .4) { const d = dist(u, t), s = Math.max(1.2, r * .85); let q = null; const n = navOf(vs.zone); for (let i = 0; i < 16 && !q; i++) { const a0 = Math.atan2(u.z - t.z, u.x - t.x) + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * .4, w = { x: t.x + Math.cos(a0) * Math.min(s, d), z: t.z + Math.sin(a0) * Math.min(s, d) }; if (n.walkable(w.x, w.z, vs.flags) && !Object.values(c.units).some(o => o !== u && (o.pc || o.hp > 0) && dist(o, w) < .95)) { const path = n.path(u, w, vs.flags); if (path && pathLen(path) <= c.move + .05) q = w; } } if (!q) { ui.toast('Too far to reach this turn.'); return battleUI(); } after = { k, target: t.id }; return act({ a: 'move', x: q.x, z: q.z }); } return act({ a: 'act', k, target: t.id }); }
    if (!sel && p.ground) act({ a: 'move', x: p.ground.x, z: p.ground.z });
  }
}
const rangeOf = (k, id) => ['attack', 'cleave', 'bash', 'pin'].includes(k) ? ITEMS[vs.players[id].equip.weapon].range : ABILITIES[k].range || 2;
function gateMsg(g) { if (performance.now() - gateT < 6000) return; gateT = performance.now(); ui.toast(esc(g.msg), '', 5200); }
function sendPos(force) { const a = view.actors[me]; if (!a || vs.phase !== 'explore' || S.phase !== 'explore') return; const t = performance.now(); if (!force && Math.hypot(a.x - sent.x, a.z - sent.z) < .05 && t - sent.t < 900 / speed) return; sent = { x: a.x, z: a.z, t }; const m = { x: +a.x.toFixed(2), z: +a.z.toFixed(2), r: +a.r.toFixed(2) }; if (engine) { engine.pos(me, m.x, m.z, m.r); host.send({ t: 'pos', id: me, ...m }); } else guest.send({ t: 'pos', ...m }); }

function explore(dt) {
  const a = view.actors[me]; if (!a) return; a.vel = 0; const free = vs.phase === 'explore' && !busy && !sheet && !ui.has('dm') || (vs.phase === 'explore' && !busy && !sheet && !document.querySelector('.dm [data-a]')); if (!free) { walk = null; return; }
  let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), dz = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); const n = navOf(vs.zone), sp = 6.2;
  if (dx || dz) { walk = goal = null; const l = Math.hypot(dx, dz), c = Math.cos(view.yaw), s = Math.sin(view.yaw); const X = (dx * c + dz * s) / l, Z = (-dx * s + dz * c) / l; a.tr = Math.atan2(X, Z); const nx = a.x + X * sp * dt, nz = a.z + Z * sp * dt; if (n.walkable(nx, nz, vs.flags)) { a.x = nx; a.z = nz; a.vel = sp; } else if (n.walkable(nx, a.z, vs.flags)) { a.x = nx; a.vel = sp * Math.abs(X); } else if (n.walkable(a.x, nz, vs.flags)) { a.z = nz; a.vel = sp * Math.abs(Z); } else if (!n.walkable(a.x, a.z, vs.flags)) { const q = n.nearest(a.x, a.z, vs.flags); if (q) { a.x = q.x; a.z = q.z; } } const g = n.gate(nx, nz, vs.flags); if (g) gateMsg(g); }
  else if (walk && walk.length) { const q = walk[0], d = Math.hypot(q.x - a.x, q.z - a.z), v = Math.min(d, sp * dt); if (d > .01) { a.tr = Math.atan2(q.x - a.x, q.z - a.z); a.x += (q.x - a.x) / d * v; a.z += (q.z - a.z) / d * v; a.vel = sp; } if (d < .08) walk.shift(); if (goal) { const t = thingAt(goal); if (dist(a, t) < (t.reach || 2.4) - .2 || !walk.length) { const id = goal; goal = null; walk = null; if (dist(a, t) < (t.reach || 2.4) + 2) touch(id); } } if (walk && !walk.length) walk = null; }
  if (a.vel > 2 && (stepT -= dt) < 0) { stepT = .31; au.sfx('step'); } if (performance.now() - lastPos > 90) { lastPos = performance.now(); sendPos(); }
  near = null; let bd = 9; for (const [id, x] of Object.entries(NPCS)) { const t = x.at(vs.flags); if (t.zone === vs.zone) { const d = dist(a, t); if (d < 3 && d < bd) { bd = d; near = { id, label: 'Speak with ' + x.name }; } } } for (const t of THINGS) if (t.zone === vs.zone && (!t.if || t.if(vs.flags))) { const d = dist(a, t); if (d < (t.reach || 2.4) + .3 && d < bd) { bd = d; near = t; } }
}
function overlay() {
  const o = {}; if (mode !== 'game' || !vs) return view.setOver(null); if (mouse.on && !drag) hov = view.pick(mouse.x, mouse.y); else hov = {}; let cur = '';
  if (vs.phase === 'explore') { const id = hov.actor && NPCS[hov.actor] ? hov.actor : hov.thing; if (id && !busy) { const t = thingAt(id); o.hover = { x: t.x, z: t.z, s: 1.4 }; cur = 'pointer'; } o.quest = objective(); if (walk && walk.length) o.path = null; }
  else if (vs.combat && vs.combat.turn >= 0) {
    const c = vs.combat, id = c.order[c.turn], u = c.units[id]; o.turn = id; let info = null; if (u && u.pc && controls(vs, id) && !busy && !vs.pending) {
      const n = navOf(vs.zone), A = sel && ABILITIES[sel], t = hov.actor && c.units[hov.actor]; if (c.move > .3 && !A) o.move = { x: u.x, z: u.z, r: c.move }; if (A && A.target !== 'self') o.reach = { x: u.x, z: u.z, r: rangeOf(sel, id) };
      if (A && A.target === 'point' && hov.ground) { o.area = { x: hov.ground.x, z: hov.ground.z, r: A.radius }; info = dist(u, hov.ground) > A.range ? '<b>Too far.</b>' : `<b>${A.name}.</b> ${A.desc}`; }
      else if (t && !t.pc && t.hp > 0) { o.hover = { x: t.x, z: t.z, s: 1.3, c: 0xe0563f }; cur = 'pointer'; calc.s = vs; const h = vs.players[id], w = calc.weapon(h), rg = w.range > 3, ad = calc.advantage(u, t, rg), need = t.ac - w.hit; let p = Math.max(.05, Math.min(.95, (21 - need) / 20)); p = ad.v > 0 ? 1 - (1 - p) ** 2 : ad.v < 0 ? p * p : p; info = `<b>${esc(t.name)}</b> ${t.hp}/${t.max} health, Armour Class ${t.ac}. ${Math.round(p * 100)}% to hit${ad.why.length ? ` (${ad.why.join(', ')})` : ''}. ${esc(calcBlurb(t))}`; if (dist(u, t) > rangeOf(sel || 'attack', id) + .3) o.path = null; }
      else if (A) info = `<b>${A.name}.</b> ${A.desc}`; else if (hov.ground && c.move > .3) { if (performance.now() - (overlay.t || 0) > 60) { overlay.t = performance.now(); let q = n.path(u, hov.ground, vs.flags); overlay.p = q ? cutPath(q, c.move) : null; } o.path = overlay.p; }
      battleUI(info);
    }
  }
  W.style.cursor = cur; view.setOver(o);
}
import { ENEMIES } from './data/rules.js'; const calcBlurb = t => ENEMIES[t.kind].blurb;
const tagEls = {}; function tags() {
  const want = new Set(); if (mode === 'game' && vs && !view.dark) for (const a of Object.values(view.actors)) {
    const u = vs.combat && vs.combat.units[a.id]; let html = null, y = a.h + .28; if (a.dying) continue; if (a.foe && u) html = `${esc(a.name)}<span class="mini"><i style="width:${u.hp / u.max * 100}%"></i></span>${Object.keys(u.st || {}).map(k => ({ marked: 'Marked', stunned: 'Stunned', rooted: 'Rooted', chilled: 'Chilled', poison: 'Poisoned', guided: 'Lit' }[k])).filter(Boolean).join(', ').replace(/^(.+)$/, '<small>$1</small>')}`; else if (a.pc) { const p = vs.players[a.id]; if (p && (vs.combat || a.id !== me)) html = `${esc(a.name)}${vs.combat ? `<span class="mini"><i style="width:${p.hp / maxHp(p) * 100}%"></i></span>` : ''}${p.online ? '' : '<small>away</small>'}`; } else if (a.npc && !vs.dialogue && view.actors[me] && dist(a, view.actors[me]) < 9) html = esc(a.name);
    if (!html) continue; const q = view.screen(a.x, view.y(a.x, a.z) + y, a.z); if (!q.on) continue; want.add(a.id); let e = tagEls[a.id]; if (!e) { e = tagEls[a.id] = document.createElement('div'); $('tags').append(e); } const c = 'tag3' + (a.pc ? ' pc' : ''); if (e.className !== c) e.className = c; if (e._h !== html) { e.innerHTML = html; e._h = html; } e.style.left = q.x + 'px'; e.style.top = q.y + 'px';
  } for (const id of Object.keys(tagEls)) if (!want.has(id)) { tagEls[id].remove(); delete tagEls[id]; }
}
const HOUR = 24 / (26 * 60); let last = performance.now(), tickT = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t;
  if (mode === 'game' && vs) { if (keys.q) view.yaw += dt * 1.7; if (keys.e) view.yaw -= dt * 1.7; if (vs.phase === 'explore') { view.time = (view.time + dt * HOUR) % 24; if (engine) { engine.tick(dt * HOUR); if ((tickT += dt) > 10) { tickT = 0; host.send({ t: 'time', h: engine.s.time }); } } } explore(dt); if (vs.combat && view.look && view.look.id) { const a = view.actors[view.look.id]; if (a) { view.look.x = a.x; view.look.z = a.z; } }
    const hr = Math.floor(view.time / 3), wet = Math.sin(hr * 12.9898 + 4) * 43758.5453, r = wet - Math.floor(wet) < .28 && vs.flags.ambushWon ? 1 : 0; view.rainy = (view.rainy || 0) + (r - (view.rainy || 0)) * dt * .2; au.mood.rain = view.rainy; const a = view.actors[me]; au.mood.water = a && vs.zone === 'harrowmere' ? Math.max(0, 1 - (shore(a.x) - a.z) / 18) : 0;
    const pr = near && vs.phase === 'explore' && !busy && !sheet && !document.querySelector('.dm [data-a]') ? `<kbd>F</kbd>${near.label}` : null; ui.put('prompt', 'prompt', pr);
  } else if (view.stage === 'title') view.yaw = .5 + Math.sin(t * .00006) * .5; else if (view.stage === 'create' && view.actors.preview) view.look = innerWidth > 900 ? { x: -28.75, z: 26.5 } : { x: -27.6, z: 26.5 };
  overlay(); view.update(dt * speed, me); tags(); dice.update(dt * speed);
}
toTitle(); requestAnimationFrame(frame); window.__tnb = { get S() { return S; }, get vs() { return vs; }, view, act, get engine() { return engine; }, get busy() { return busy; }, me, get mode() { return mode; }, touch, code: () => code, opts: au.opts };
