// Rules of the game: heroes, items, abilities, enemies. Pure data, no rendering.
export const STATS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export const STAT_NAMES = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
export const STAT_HELP = {
  str: 'Axes, hammers, forcing things open', dex: 'Bows, knives, stealth, armour class',
  con: 'Health, endurance, strong drink', int: 'Mage spells, history, investigation',
  wis: 'Cleric spells, insight, perception', cha: 'Persuasion, deceit, intimidation',
};
export const SKILLS = {
  Athletics: 'str', Stealth: 'dex', 'Sleight of Hand': 'dex', Endurance: 'con', Arcana: 'int', History: 'int',
  Investigation: 'int', Religion: 'int', Insight: 'wis', Perception: 'wis', Medicine: 'wis', Survival: 'wis',
  Persuasion: 'cha', Deception: 'cha', Intimidation: 'cha',
};
export const mod = v => Math.floor((v - 10) / 2);
export const POINTS = 27;
export const COST = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const XP = [0, 50, 170, 370, 640];
export const MAX_LEVEL = 4;

export const RACES = {
  human: { name: 'Human', bonus: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 }, speed: 7, skills: ['Persuasion'], height: 1,
    trait: 'Many Roads', desc: 'Short lives, long songs. +1 to every stat, and a gift for being listened to.' },
  elf: { name: 'Elf', bonus: { dex: 2, wis: 1 }, speed: 8, skills: ['Perception'], height: 1.05,
    trait: 'Long Memory', desc: 'Born of the Whisperwood. Keen senses, quick feet, and memories older than most towns.' },
  dwarf: { name: 'Dwarf', bonus: { con: 2, str: 1 }, speed: 6, skills: ['History'], height: 0.78, hp: 1,
    trait: 'Stoneblood', desc: 'Children of the deep halls. +1 health per level, and hard to knock down in any sense.' },
  halfling: { name: 'Halfling', bonus: { dex: 2, cha: 1 }, speed: 6.5, skills: ['Stealth'], height: 0.68,
    trait: 'Lucky', desc: 'Small, cheerful, inexplicably alive. Every natural 1 you roll on a d20 is rolled again.' },
  halforc: { name: 'Half-Orc', bonus: { str: 2, con: 1 }, speed: 7, skills: ['Intimidation'], height: 1.12,
    trait: 'Relentless', desc: 'Twice underestimated. Once per rest, a blow that should fell you leaves you at 1 health.' },
};

export const CLASSES = {
  warrior: { name: 'Warrior', die: 10, main: 'str', skills: ['Athletics'], start: 'woodaxe', rec: { str: 15, dex: 12, con: 15, int: 8, wis: 10, cha: 11 },
    level0: 'You split wood for the winter stores.', desc: 'Holds the line. Heavy weapons, deep breath, a voice that carries.' },
  ranger: { name: 'Ranger', die: 8, main: 'dex', skills: ['Survival'], start: 'oldbow', rec: { str: 10, dex: 15, con: 14, int: 8, wis: 14, cha: 10 },
    level0: 'You set snares along the treeline.', desc: 'Death at a distance. Marks one quarry and does not lose it.' },
  mage: { name: 'Mage', die: 6, main: 'int', skills: ['Arcana'], start: 'crookstaff', rec: { str: 8, dex: 14, con: 14, int: 15, wis: 12, cha: 8 },
    level0: 'You read every book in the village. There were four.', desc: 'Frost, force and fire. Fragile, and worth protecting.' },
  cleric: { name: 'Cleric', die: 8, main: 'wis', skills: ['Religion'], start: 'handbell', rec: { str: 12, dex: 10, con: 14, int: 8, wis: 15, cha: 12 },
    level0: 'You swept the chapel and lit its eight candles.', desc: 'Mends the living, unmakes the restless, and asks the gods hard questions.' },
  rogue: { name: 'Rogue', die: 8, main: 'dex', skills: ['Sleight of Hand', 'Stealth'], start: 'gutknives', rec: { str: 8, dex: 15, con: 14, int: 12, wis: 10, cha: 13 },
    level0: 'You mended nets, and sometimes borrowed things.', desc: 'Strikes where no one is looking. Deadly beside a friend.' },
};

export const BACKGROUNDS = {
  fisher: { name: 'Lake Fisher', skills: ['Endurance', 'Survival'], desc: 'You know the lake, and the lake knows you.' },
  foundling: { name: 'Foundling', skills: ['Insight', 'Deception'], desc: 'Left on the chapel steps with no name but the one you chose.' },
  scholar: { name: 'Wandering Scholar', skills: ['History', 'Investigation'], desc: 'You came to Harrowmere for its old records and never quite left.' },
  soldier: { name: 'Old Soldier', skills: ['Athletics', 'Intimidation'], desc: 'You came home from the Marches. Most did not.' },
  healer: { name: 'Hedge Healer', skills: ['Medicine', 'Persuasion'], desc: 'Every family here has knocked on your door at midnight.' },
};

const W = (name, die, stat, o = {}) => ({ slot: 'weapon', name, die, stat, range: 1.9, model: 'sword', price: 0, rarity: 0, ...o });
export const ITEMS = {
  // starting tools
  woodaxe: W("Woodcutter's Axe", 8, 'str', { model: 'axe', heavy: 1, desc: 'It has only ever killed trees.' }),
  oldbow: W('Fowling Bow', 6, 'dex', { model: 'bow', range: 13, desc: 'Good for ducks. You are about to aim higher.' }),
  crookstaff: W('Crooked Staff', 6, 'int', { model: 'staff', range: 10, desc: 'A walking stick, until something in you wakes and leans on it. Throws a spark.' }),
  handbell: W("Sexton's Mace", 6, 'wis', { model: 'mace', heavy: 1, desc: 'An iron bell-clapper on a haft. It hums near the dead.' }),
  gutknives: W('Gutting Knives', 6, 'dex', { model: 'daggers', desc: 'A matched pair. They smell of perch.' }),
  // found
  greyfen: W('Greyfen, the Reed-Cutter', 8, 'dex', { model: 'sword', plus: 1, rarity: 2, price: 45, desc: 'A marsh blade, light as a reed. Its last owner is still down there.' }),
  ashhammer: W("Ashmantle's Oath", 10, 'str', { model: 'hammer', heavy: 1, plus: 1, rarity: 3, price: 90, desc: 'A dwarven warhammer. The oath on the haft is unfinished. So is the weapon: it will grow with the tale.' }),
  whisperbow: W('Antlerbow', 8, 'dex', { model: 'bow', range: 14, plus: 1, rarity: 2, price: 60, desc: 'Strung with something that was never gut. It was made in the Whisperwood, by grieving hands.' }),
  lanternstaff: W('Drowned Lantern Staff', 8, 'int', { model: 'staff', range: 11, plus: 1, rarity: 2, price: 60, desc: 'The flame inside burns under water, and has.' }),
  wardenmace: W('Tongue of Iron', 8, 'wis', { model: 'mace', heavy: 1, plus: 1, rarity: 2, price: 60, desc: 'Cast from a cracked bell. Every blow rings one clear note.' }),
  // armour
  leather: { slot: 'armor', name: 'Boiled Leather', ac: 2, model: 'leather', price: 20, rarity: 1, desc: 'Stiff, honest, waterproof.' },
  chain: { slot: 'armor', name: "Watchman's Mail", ac: 4, dexCap: 1, model: 'chain', price: 45, rarity: 1, desc: 'Every link was closed by Hob Marrick, who no longer remembers how.' },
  robe: { slot: 'armor', name: 'Vigil Robe', ac: 1, focus: 2, model: 'robe', price: 40, rarity: 2, desc: 'Worn by those who sat up with the bells. +2 Focus.' },
  // rings and trinkets
  ringtide: { slot: 'ring', name: 'Ring of the Eighth Tide', bonus: { wis: 1, con: 1 }, rarity: 2, price: 50, desc: 'Cold when someone nearby is lying to themselves. +1 Wisdom, +1 Constitution.' },
  ringglass: { slot: 'ring', name: 'Hollowglass Ring', bonus: { int: 2, cha: 2 }, rarity: 3, price: 0, desc: "Thessaly's price. There is a face in the glass. It used to be yours. +2 Intelligence, +2 Charisma." },
  ringember: { slot: 'ring', name: 'Emberband', bonus: { str: 1 }, fire: 1, rarity: 2, price: 55, desc: 'Warm from the forge that made it. +1 Strength, and your weapon hits burn for 1 more.' },
  ringstone: { slot: 'ring', name: "Exile's Signet", bonus: { con: 1 }, ac: 1, rarity: 2, price: 0, desc: 'The crest has been filed off. +1 Constitution, +1 Armour Class.' },
  ringthorn: { slot: 'ring', name: 'Thornwood Loop', bonus: { dex: 2 }, rarity: 2, price: 60, desc: 'A living twig, still budding. +2 Dexterity.' },
  carvedfish: { slot: 'trinket', name: "Pip's Wooden Fish", bonus: { cha: 1 }, rarity: 1, price: 0, desc: 'Badly carved, and dearly loved. +1 Charisma.' },
  marenlantern: { slot: 'trinket', name: "Maren's Lantern", bonus: { wis: 1 }, initiative: 3, rarity: 2, price: 0, desc: 'It has climbed two hundred steps, nine thousand times. +1 Wisdom, +3 initiative.' },
  tongue: { slot: 'trinket', name: 'The Ninth Tongue', bonus: { wis: 2, int: 1, str: 1 }, rarity: 4, price: 0, desc: 'The clapper of a bell that does not exist. It is silent, and it is listening. +2 Wisdom, +1 Intelligence, +1 Strength.' },
  shard: { slot: 'trinket', name: 'Shard of the Ninth', bonus: { cha: 1, con: 1 }, rarity: 3, price: 0, desc: 'It broke giving back what it took. +1 Charisma, +1 Constitution.' },
  // things you use
  potion: { slot: 'use', name: 'Heartroot Draught', price: 12, rarity: 0, heal: [2, 4, 2], desc: 'Restores 2d4+2 health. Tastes like a wet dog feels.' },
  tonic: { slot: 'use', name: 'Vigil Tonic', price: 15, rarity: 1, focus: 2, desc: 'Restores 2 Focus. Do not drink two. Do not ask.' },
  // story
  hammer: { slot: 'quest', name: "Hob's Mark-Hammer", desc: 'A small hammer with HM on its face. The handle is worn to fit one hand.' },
  toyfish: { slot: 'quest', name: 'A Wooden Fish', desc: 'Someone carved it for a child. On its belly: PIP, FROM MAMA.' },
  letter: { slot: 'quest', name: "The Bellringer's Letter", desc: 'In Maren\'s own hand: "When the mountain opens, ring the ninth. You will not remember doing it. Forgive me. M."' },
  page: { slot: 'quest', name: 'A Torn Page', desc: 'Cut from Brother Oswin\'s book, in his writing: "First evening after the ninth bell. Nobody knows. I must not forget to pretend." The date is forty years ago.' },
  cryptkey: { slot: 'quest', name: 'The Founder\'s Key', desc: 'Black iron. The bow is shaped like a bell with no clapper.' },
};
export const RARITY = ['#c9c2ae', '#8fb39a', '#7fb4c9', '#d9a54a', '#e9e2ff'];

const A = (cls, lvl, name, cost, act, target, desc, o = {}) => ({ cls, lvl, name, cost, act, target, desc, ...o });
export const ABILITIES = {
  attack: A(null, 0, 'Attack', 0, 'action', 'enemy', 'Strike with your weapon. Roll a d20 against their Armour Class.', { icon: '⚔' }),
  help: A(null, 0, 'Help', 0, 'action', 'ally', 'Aid your companion beside you: advantage on their next attack. If they have fallen, get them up.', { range: 2.6, icon: '❧' }),
  dodge: A(null, 0, 'Dodge', 0, 'action', 'self', 'Attacks against you have disadvantage until your next turn.', { icon: '◐' }),
  cleave: A('warrior', 1, 'Cleave', 1, 'action', 'enemy', 'A wide swing. Hits your target and every enemy beside it.', { icon: '☽' }),
  secondwind: A('warrior', 1, 'Second Wind', 1, 'bonus', 'self', 'Breathe. Heal 1d10 + your level.', { icon: '♥' }),
  bash: A('warrior', 2, 'Shatter', 1, 'action', 'enemy', 'Attack that stuns on a hit. Chilled enemies take 2d6 more.', { icon: '✸' }),
  rally: A('warrior', 3, 'Rallying Cry', 2, 'bonus', 'self', 'Both of you heal 1d8 and have advantage on your next attack.', { icon: '⚑' }),
  mark: A('ranger', 1, "Hunter's Mark", 1, 'bonus', 'enemy', 'Every hit on this enemy, by anyone, deals 1d6 more.', { range: 16, icon: '◎' }),
  pin: A('ranger', 1, 'Pinning Shot', 1, 'action', 'enemy', 'Attack that roots the target where it stands.', { icon: '⤓' }),
  volley: A('ranger', 3, 'Volley', 2, 'action', 'point', 'Arrows fall across an area for 3d6.', { range: 14, radius: 3.2, icon: '☄' }),
  missile: A('mage', 1, 'Force Darts', 1, 'action', 'enemy', 'Three darts that never miss, for 3d4+3.', { range: 14, icon: '✦' }),
  frost: A('mage', 1, 'Frost Ring', 1, 'action', 'point', 'Cold blooms: 2d6, and chilled enemies move at half speed.', { range: 11, radius: 2.8, icon: '❄' }),
  fireball: A('mage', 3, 'Fireball', 3, 'action', 'point', 'The classic. 5d6 to everything in the circle. Everything.', { range: 14, radius: 3.4, icon: '✹' }),
  heal: A('cleric', 1, 'Mending Word', 1, 'bonus', 'ally', 'Heal yourself or a companion for 1d8 + Wisdom. Raises the fallen.', { range: 12, icon: '✚' }),
  bolt: A('cleric', 1, 'Guiding Light', 1, 'action', 'enemy', 'Ranged spell attack for 3d6. The next attack on the target has advantage.', { range: 13, icon: '☀' }),
  toll: A('cleric', 2, 'Toll the Dead', 2, 'action', 'self', 'A bell only the restless can hear: 2d8 to every enemy within 5 paces.', { radius: 5, icon: '♰' }),
  ward: A('cleric', 3, 'Vigil Ward', 1, 'bonus', 'ally', '+3 Armour Class for three rounds.', { range: 10, icon: '⛨' }),
  vanish: A('rogue', 1, 'Vanish', 1, 'bonus', 'self', 'Step out of notice. Enemies ignore you, and your next attack has advantage.', { icon: '◌' }),
  venom: A('rogue', 2, 'Marshbane', 1, 'bonus', 'self', 'Coat your blades. Your next hit poisons for 1d6 each round.', { icon: '☠' }),
  shadowstep: A('rogue', 3, 'Shadowstep', 2, 'action', 'enemy', 'Appear beside an enemy up to 12 paces away and attack with advantage.', { range: 12, icon: '➹' }),
};
export const PASSIVES = {
  warrior: 'Heavy Hand: +1 damage with melee weapons per two levels.',
  ranger: 'Steady Eye: ignores cover.',
  mage: 'Focused Mind: +2 Focus.',
  cleric: 'Sworn: rests heal your companion\'s spirit too. Start each fight with +1 Focus.',
  rogue: 'Sneak Attack: with advantage, or when a friend is beside the target, deal 1d6 more (2d6 from level 3).',
};

const E = (name, hp, ac, hit, dmg, o) => ({ name, hp, ac, hit, dmg, speed: 6, range: 1.9, xp: 10, ...o });
export const ENEMIES = {
  wisp: E('Mist Wisp', 5, 9, 2, [1, 4, 0], { model: 'wisp', speed: 6, dex: 2, blurb: 'A scrap of someone\'s afternoon.' }),
  hollow: E('Hollow', 12, 12, 3, [1, 6, 1], { model: 'hollow', dex: 1, forget: 1, blurb: 'Its touch takes 1 Focus along with the blood.' }),
  hound: E('Mire Hound', 10, 12, 4, [1, 6, 1], { model: 'hound', speed: 9, dex: 3, pack: 1, blurb: 'Advantage when another hound is beside you.' }),
  drowned: E('Drowned Man', 18, 11, 4, [1, 8, 2], { model: 'drowned', speed: 4.5, dex: -1, blurb: 'Slow. Very strong. Still wearing his boots.' }),
  bones: E('Bone Sentinel', 15, 13, 4, [1, 8, 1], { model: 'bones', dex: 1, blurb: 'It was told to stand guard. Nobody told it to stop.' }),
  archer: E('Bone Archer', 11, 12, 4, [1, 6, 1], { model: 'bonearcher', range: 12, dex: 2, blurb: 'It keeps its distance.' }),
  stag: E('The Hollow Stag', 34, 13, 5, [2, 6, 1], { model: 'stag', speed: 9, dex: 2, blurb: 'The wood forgot it. It did not take it well.' }),
  warden: E('The Bellwarden', 58, 14, 5, [2, 6, 2], { model: 'warden', speed: 5, dex: 0, boss: 1, range: 2.6, blurb: 'Every third round it tolls. Be somewhere else.' }),
};

export function statOf(h, s) {
  let v = h.stats[s];
  for (const k of ['ring1', 'ring2', 'trinket', 'armor', 'weapon']) { const it = ITEMS[h.equip[k]]; if (it && it.bonus && it.bonus[s]) v += it.bonus[s]; }
  return v;
}
export const smod = (h, s) => mod(statOf(h, s));
export const PROF = 2;
export function isProf(h, skill) {
  const b = h.bgLost ? [] : BACKGROUNDS[h.bg].skills;
  return RACES[h.race].skills.includes(skill) || CLASSES[h.cls].skills.includes(skill) || b.includes(skill);
}
export function maxHp(h) {
  const con = smod(h, 'con'), r = RACES[h.race].hp || 0;
  return Math.max(4, 9 + con + r) + h.level * Math.max(1, CLASSES[h.cls].die / 2 + 1 + con + r);
}
export function maxFocus(h) {
  if (!h.level) return 0;
  return 1 + h.level + (h.cls === 'mage' ? 2 : 0) + ((ITEMS[h.equip.armor] || {}).focus || 0);
}
export function acOf(h) {
  const a = ITEMS[h.equip.armor]; let dex = smod(h, 'dex');
  if (a && a.dexCap !== undefined) dex = Math.min(dex, a.dexCap);
  let ac = 11 + dex + (a ? a.ac : 0);
  for (const k of ['ring1', 'ring2', 'trinket']) ac += (ITEMS[h.equip[k]] || {}).ac || 0;
  return ac;
}
export const abilitiesOf = h => Object.keys(ABILITIES).filter(k => { const a = ABILITIES[k]; return !a.cls || (a.cls === h.cls && h.level >= a.lvl); });
export function validStats(st) {
  let t = 0; for (const s of STATS) { if (COST[st[s]] === undefined) return false; t += COST[st[s]]; } return t <= POINTS;
}
