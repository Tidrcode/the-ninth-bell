// The written tale of Part One. The engine runs this on the host only.
// c = context: c.f flags, c.p speaking hero, c.set, c.say, c.xp, c.give, c.gold, c.fight, c.go ...
import { RACES, CLASSES } from './rules.js';
const is = (c, ...r) => r.includes(c.p.race), cl = (c, ...r) => r.includes(c.p.cls), bg = (c, b) => c.p.bg === b && !c.p.bgLost;
const anyFate = f => f.pipFate && f.pipFate !== 'unresolved';

export const INTRO = [
  'In Aldermere, eight bells are rung at dusk. One for each god. It has been so for longer than the hills have had names.',
  'Tonight, in the fishing village of Harrowmere, you counted them, as everyone counts them. The Dawn. The Tide. The Harvest. The Stone. The Wild. The Flame. The Snow. The Grave.',
  'And then a ninth bell rang.',
  'It was not loud. It was very old. And when it stopped, the whole village stood quite still, with the look of people who have walked into a room and cannot think why.',
  'You forgot nothing. Instead, you remembered something that never happened to you: a door beneath a mountain, closed from the inside, and your own hand upon it.',
  'Now there is mist on the lake, and a fire on the shore, and someone sitting beside it who has been waiting for you.',
];

export const QUESTS = [
  { id: 'main', title: 'The Ninth Bell', if: () => true, done: f => f.partOneDone,
    step: f => !f.metOswin ? 'Speak with the man beside the fire.' : !f.ambushWon ? (f.gotLocker ? 'Take the path up to the village.' : 'Open the boathouse locker, or take the path up to the village.')
      : !f.metMaren ? 'Find Maren Holloway, the bellringer, at the tower on the hill.' : !f.belfrySeen && !f.cryptOpen ? 'Climb the bell tower and see what rang.'
      : !f.cryptOpen ? 'Find a way into the Founders\' crypt, in the graveyard.' : !f.bellsSolved ? 'Descend into the crypt. Ring the four bells in their proper order.'
      : !f.wardenDown ? 'Something is waiting behind the black door.' : !f.clapper ? 'Decide what becomes of the Ninth Tongue.' : !f.gateOpen ? 'Bring the news to Reeve Thorne. Only he can unseal the forest gate.' : 'The road leads east, through the forest gate.',
    at: f => !f.metOswin ? ['harrowmere', -32, 26] : !f.ambushWon ? (f.gotLocker ? ['harrowmere', -6, 17] : ['harrowmere', -13.2, 26.6]) : !f.metMaren ? ['harrowmere', 4.6, -36.5] : !f.belfrySeen && !f.cryptOpen ? ['harrowmere', 0, -38.8]
      : !f.cryptOpen ? ['harrowmere', 35, -36] : !f.bellsSolved ? ['crypt', 0, -13] : !f.wardenDown ? ['crypt', 0, -30] : !f.clapper ? ['crypt', 0, -42] : !f.gateOpen ? ['harrowmere', 9, -10.8] : ['harrowmere', 63, -4] },
  { id: 'pip', title: 'The Boy No One Knows', if: f => f.metPip || f.metElsbeth, done: f => anyFate(f),
    step: f => !f.metPip ? 'Elsbeth Tarn has set two places at her table and cannot say why.' : f.hasFish ? 'You have the wooden fish. Show it to Elsbeth.' : f.metElsbeth ? 'Elsbeth does not know her own son. Pip says he dropped something from the dock.' : 'Pip says the house with the red door is his. Speak to the woman there.',
    at: f => f.hasFish || (f.metPip && !f.metElsbeth) ? ['harrowmere', 23.6, 15.4] : f.metPip ? ['harrowmere', -8, 47] : ['harrowmere', 17, 17] },
  { id: 'hob', title: 'Cold Iron', if: f => f.metHob, done: f => f.hobDone,
    step: f => f.hasHammer ? 'Return the mark-hammer to Hob at the smithy.' : 'The smith has forgotten his craft. His mark-hammer was left at the drowned mill, west in the marsh.',
    at: f => f.hasHammer ? ['harrowmere', 18.6, -1.4] : ['harrowmere', -48, -12.4] },
  { id: 'exile', title: 'The Exile at the Lantern', if: f => f.metDurgan, done: f => f.durganTold,
    step: () => 'Durgan Ashmantle knows why Khar Dolum closed its gate. He is not drunk enough to say. Or too drunk.', at: () => ['inn', 7.2, 1.7] },
  { id: 'stag', title: 'What the Wood Forgot', if: f => f.sawShrine, done: f => f.stagWon,
    step: () => 'Something with antlers circles the shrine at the forest\'s edge, east of the village.', at: () => ['harrowmere', 50, 15] },
];

export const PLACES = [
  { id: 'square', zone: 'harrowmere', x: 0, z: 2, r: 9, name: 'Harrowmere Square', text: 'Harrowmere. Forty roofs, one well, and tonight, no voices. A woman sweeps the same step, over and over. A dog barks at its own house.' },
  { id: 'smithy', zone: 'harrowmere', x: 19, z: -3, r: 6, name: 'The Cold Smithy', text: 'The coals still breathe. The smith stands before them with his hands open, like a man waiting to be handed something.' },
  { id: 'hill', zone: 'harrowmere', x: 0, z: -32, r: 7, name: 'Belltower Hill', text: 'The tower was here before the village. Nobody built it, the old folk say. They only found it, and were afraid to leave it silent.' },
  { id: 'graves', zone: 'harrowmere', x: 31, z: -30, r: 8, name: 'The Founders\' Rest', text: 'The oldest stones have eight lines carved in them. Look closer. On each one, a ninth line has been carefully filled with lead.' },
  { id: 'marsh', zone: 'harrowmere', x: -43, z: -9, r: 8, name: 'The Drowned Mill', text: 'The marsh has been eating this mill for thirty years, and it is a patient eater. The wheel still turns. There is no longer any river.' },
  { id: 'eastwood', zone: 'harrowmere', x: 47, z: 7, r: 9, name: 'The Wood\'s Edge', text: 'The Whisperwood begins here, politely, one tree at a time. You have the feeling that you have interrupted a conversation.' },
];

// Triggers fire once, when any hero stands inside them.
export const TRIGGERS = [
  { id: 'ambush', zone: 'harrowmere', test: (x, z) => Math.hypot(x + 20, z - 27) > 15 && x > -30, if: f => f.metOswin && !f.ambushWon, run: c => c.fight('ambush') },
  { id: 'mill', zone: 'harrowmere', test: (x, z) => Math.hypot(x + 48, z + 11) < 6.5, if: f => f.ambushWon && !f.millWon, run: c => c.fight('mill') },
  { id: 'graves', zone: 'harrowmere', test: (x, z) => Math.hypot(x - 33, z + 31) < 5, if: f => f.ambushWon && !f.gravesWon, run: c => c.fight('graves') },
  { id: 'hall', zone: 'crypt', test: (x, z) => z < 9 && z > -2 && Math.abs(x) < 8, if: f => !f.hallWon, run: c => c.fight('hall') },
  { id: 'warden', zone: 'crypt', test: (x, z) => z < -28, if: f => f.bellsSolved && !f.wardenDown, run: c => c.fight('warden') },
];

export const FIGHTS = {
  ambush: { at: [['wisp', 6, 0], ['wisp', 6.5, 3.2], ['wisp', 5.5, -3, 2]], relative: 1, xp: 50, flag: 'ambushWon',
    intro: 'The mist folds, and folds again, and has a face. It is not any one face. It is the leftover pieces of several. Mist Wisps, and they have come for whoever still remembers.',
    tutorial: 'This is battle, and it goes in turns. When yours comes, click the ground to move, then choose Attack and click a foe. I will hand you the dice. Beat their Armour Class, and you strike true.',
    outro: 'The last of the mist comes apart with a sound like a sigh. Something settles behind your ribs, warm, and unmistakably yours. Yesterday you were a villager. That was yesterday.',
    after: c => { c.set('ambushWon'); c.set('oswinMoved'); } },
  mill: { at: [['hound', -47, -13.2], ['hound', -43, -12.5, 2], ['drowned', -53, -11.5]], xp: 60, flag: 'millWon', gold: 14,
    intro: 'The reeds stop moving. Two shapes rise from the black water, low and wet and growling. Behind them, patiently, in a miller\'s apron, comes the miller.',
    outro: 'The miller lies down in the reeds as if someone had finally told him he could. The wheel stops turning.' },
  graves: { at: [['hollow', 29, -28.6], ['hollow', 37, -29, 2]], xp: 45, flag: 'gravesWon', gold: 8,
    intro: 'There are mourners among the graves. They have no eyes, and they are reading the stones with their fingers. As one, they turn, and begin to read you.',
    outro: 'Where the Hollows stood there are only two folded shawls, and a name, half whispered, that you cannot quite keep hold of.' },
  hall: { at: [['bones', -3, 1.5], ['bones', 3, 1.5, 2], ['archer', 0, -1.4]], xp: 70, flag: 'hallWon', gold: 18, extra: c => c.f.cryptAlarm ? [['hollow', 5.8, 7]] : [],
    intro: 'The founders of Harrowmere were buried standing, with their swords. You understand why when they step down out of the walls.',
    outro: 'Bones clatter and lie still. One skull has rolled to face the west alcove. You decide that it is a coincidence.' },
  bellguard: { at: [['bones', 0, -16.5]], xp: 15, repeat: 1,
    intro: 'Wrong. The note goes sour, and the floor gives up one of its dead to correct you.', outro: 'The bells hang silent again. The order matters. Someone in the village must still know the counting rhyme.' },
  stag: { at: [['stag', 51, 11], ['wisp', 47, 12, 2]], xp: 70, flag: 'stagWon',
    intro: 'It was beautiful once, and somebody loved it. Now it has a cage of white wood where its face should be, and it lowers its antlers.',
    outro: 'The stag kneels, and for one breath it is only a stag, brown and warm and astonished. Then it is leaves.',
    after: c => { c.give(c.bestFor({ dex: 'whisperbow', str: 'ringthorn', int: 'ringthorn', wis: 'ringthorn' })); c.say('Among the leaves lies something the wood wishes you to have. It is not a reward. It feels more like evidence.'); } },
  warden: { at: [['warden', 0, -37]], xp: 160, flag: 'wardenDown', gold: 30,
    intro: 'It has been kneeling at the altar for a very long time. When it stands, you see that where its head should be there is a bronze bell. It speaks, and the dust jumps from the floor. "YOU REMEMBER," says the Bellwarden. "THEN IT FAILED."',
    tutorial: 'Every third round, the Bellwarden tolls. Everyone within five paces must resist it. When it lifts its hands, be elsewhere.',
    outro: 'The bell that was its head cracks from lip to crown. In the quiet, the thing inside says, almost kindly: "Ask the one who writes it down." Then the armour is empty. It may always have been.' },
};

// Counting rhyme, and the crypt bells: Tide(2) Stone(4) Flame(6) Grave(8)
export const BELL_ORDER = ['bell_tide', 'bell_stone', 'bell_flame', 'bell_grave'];
const RHYME = '"One for the Dawn that opens the door, two for the Tide on the whispering shore. Three for the Harvest and four for the Stone, five for the Wild that walks alone. Six for the Flame and seven for Snow, eight for the Grave, where all of us go."';

const chest = (flag, intro, items, gold, say) => c => {
  if (c.f[flag]) return c.toast('Empty. You were thorough.');
  c.set(flag); c.say(intro); items(c).forEach(i => c.give(i)); if (gold) c.gold(gold); c.xp(8); if (say) c.say(say);
};
const door = (zone, text) => c => { if (text) c.say(text); c.go(zone); };

export const INTERACT = {
  fire_camp: c => c.rest('You sit. The fire asks nothing. When you stand up again, you are whole.'),
  fire_crypt: c => c.rest('The brazier burns blue, and gives real warmth. Someone, once, was kind here.'),
  inn_bed: c => c.rest('Clean sheets, a hot brick, and four hours without a single dream. Wynn leaves a heel of bread by the door.', 1),
  locker: c => c.talk('locker'), board: c => c.talk('board'), well: c => c.talk('well'), dock: c => c.talk('dock'),
  inn_door: c => { c.say(c.f.seenInn ? null : 'Warmth, onions, spilled ale. The Drowned Lantern is the only room in Harrowmere where people are talking. They are all asking each other the same question.'); c.set('seenInn'); c.go('inn'); },
  inn_out: c => c.go('harrowmere', -17, .6),
  tower_door: c => {
    if (!c.f.metMaren) return c.toast('A woman stands by the door with a ring of keys. Speak to her first.');
    if (!c.f.belfrySeen) { c.set('belfrySeen'); c.xp(15); c.say('Two hundred steps. Then the sky, and the lake like a dropped coin, and the bells. You count eight of them, for the eight gods. And in the middle, a ninth beam. An empty hook. A rope that goes up to nothing at all.'); }
    c.go('belfry');
  },
  belfry_out: c => c.go('harrowmere', 1.6, -37.2),
  rope: c => c.talk('rope'), boards: c => c.talk('boards'), shrine: c => c.talk('shrine'),
  crypt_door: c => { if (c.f.cryptOpen) return c.go('crypt'); c.talk('cryptdoor'); },
  crypt_out: c => c.go('harrowmere', 35, -34.6),
  mill: c => {
    if (c.f.foundHammer) return c.toast('Millstones, mud, and an uncomfortable frog.');
    c.set('foundHammer'); c.set('hasHammer'); c.give('hammer'); c.give('greyfen'); c.xp(10);
    c.say('Under the broken millstone lies a small hammer, its handle worn to the shape of one man\'s hand. Beside it, upright in the mud, as if set down a moment ago: a slim grey sword.');
  },
  millchest: chest('gotMillChest', 'The coffer lets go of the mud with a kiss. Inside, wrapped in oilcloth, perfectly dry:', () => ['leather', 'potion', 'tonic'], 16),
  tomb: c => c.talk('desk'),
  cryptchest: chest('gotCryptChest', 'The founders packed for a long journey.', c => [c.bestFor({ str: 'chain', dex: 'ringthorn', int: 'lanternstaff', wis: 'wardenmace' }), c.bestFor({ str: 'chain', dex: 'ringthorn', int: 'lanternstaff', wis: 'wardenmace' }, 1), 'potion', 'potion'], 20),
  clapper: c => c.talk('altar'),
  gate: c => {
    if (!c.f.gateOpen) return c.toast('Barred, and sealed by the Reeve. Beyond it, the trees are listening.');
    c.talk('gate');
  },
};
for (const b of BELL_ORDER) INTERACT[b] = c => {
  const i = c.f.bellStep || 0; c.bell(b);
  if (b === BELL_ORDER[i]) {
    if (i === 3) { c.set('bellsSolved'); c.xp(50); c.say('Four notes hang in the air and lean toward each other until they are one. The black door does not open. It simply agrees that it was never closed.'); }
    else { c.set('bellStep', i + 1); c.toast(['The wave on the bell runs, very slightly.', 'Dust sifts down. The mountain hums.', 'The little flame gives real light.'][i]); }
  } else { c.set('bellStep', 0); if (!c.f.rhyme && !c.f.bellHint) c.set('bellHint'); c.fight('bellguard'); }
};

export const TALK = {
  // ───────────────────────── objects ─────────────────────────
  locker: { name: 'The Boathouse Locker', thing: 1, start: c => c.f.gotLocker ? 'empty' : 'a', nodes: {
    a: { text: 'A tar-black locker, swollen with damp. The padlock is new. The hinges are not. You could be strong about this, or you could be clever.', o: [
      { t: 'Wrench it open.', check: { skill: 'Athletics', dc: 11, ok: 'open', fail: 'loud' } },
      { t: 'Tease the lock with a fish hook.', check: { skill: 'Sleight of Hand', dc: 11, ok: 'open', fail: 'loud' } },
      { t: 'Look for a key. Fishermen always hide a key.', check: { skill: 'Perception', dc: 12, ok: 'key', fail: 'loud' } },
      { t: 'Leave it be.', to: null }] },
    key: { do: c => c.gold(5), text: 'Under the third plank, inside a dead man\'s boot: the key, and five silver marks he was hiding from his wife. The lock turns like butter.', o: [{ t: 'Open it.', to: 'open' }] },
    open: { do: c => { c.set('gotLocker'); c.give('potion'); c.give('potion'); c.give('leather'); c.xp(5); }, text: 'It opens without a sound. Two stoppered flasks of heartroot, and a boiled leather coat that will fit one of you. Open your pack and put it on before you meet whatever is in that mist.', o: [{ t: 'Take them.', to: null }] },
    loud: { do: c => { c.set('gotLocker'); c.set('noisy'); c.give('potion'); c.give('leather'); c.xp(5); }, text: 'It opens with a shriek that crosses the lake and comes back. One flask of heartroot has smashed. One has not, and there is a leather coat. Out in the mist, something stops, and turns its head.', o: [{ t: 'Take what is left, quickly.', to: null }] },
    empty: { text: 'Rust, rope, and the smell of last summer.', o: [{ t: 'Close it.', to: null }] } } },
  board: { name: 'The Notice Board', thing: 1, start: () => 'a', nodes: {
    a: { text: 'Three notices. "LOST: my reason for coming outside. Return to Hob, smithy." "By order of the Reeve, the forest gate is SEALED until the bell matter is settled." And beneath, in a child\'s chalk: "MY NAME IS PIP. I LIVE HERE. ASK ME."', o: [
      { t: 'Study the older papers underneath.', check: { skill: 'Investigation', dc: 12, ok: 'old', fail: 'no' }, if: c => !c.f.boardTried }, { t: 'Step away.', to: null }] },
    old: { do: c => { c.set('boardTried'); c.set('knowsForty'); c.xp(10); }, text: 'Layer under layer, years of paper. At the very bottom, a yellowed sheet with the same words as tonight: "LOST: my reason for coming outside." It is dated forty years ago.', o: [{ t: 'Forty years.', to: null }] },
    no: { do: c => c.set('boardTried'), text: 'Fish prices. A recipe. A very poor drawing of the Reeve as a goose. It tears as you lift it.', o: [{ t: 'Step away.', to: null }] } } },
  well: { name: 'The Well', thing: 1, start: () => 'a', nodes: {
    a: { text: 'The water is a long way down, and very still. Two faces look back at you. For a moment you are certain that there ought to be a third.', o: [
      { t: 'Drop in a silver mark and ask.', if: c => c.s.gold > 0 && !c.f.wished, to: 'wish' }, { t: 'Look away.', to: null }] },
    wish: { do: c => { c.set('wished'); c.gold(-1); c.inspire(); }, text: 'You do not hear it land. But you walk away lighter than one coin can explain. You feel inspired: you may lend a companion advantage on one roll.', o: [{ t: 'Look away.', to: null }] } } },
  dock: { name: 'The End of the Dock', thing: 1, start: c => c.f.metPip && !c.f.hasFish && !anyFate(c.f) ? 'fish' : 'a', nodes: {
    a: { text: 'Black water, folded over itself. Far out, where no boat is, a small light goes down slowly.', o: [{ t: 'Step back from the edge.', to: null }] },
    fish: { text: 'There. A pale little shape, bobbing among the pilings just out of reach: a wooden fish. The water around it is colder than it should be.', o: [
      { t: 'Lie flat and reach for it.', check: { skill: 'Athletics', dc: 11, ok: 'got', fail: 'cold' } }, { t: 'Hook it with a line.', check: { skill: 'Survival', dc: 11, ok: 'got', fail: 'cold' } },
      { t: 'Leave it for now.', to: null }] },
    cold: { do: c => { c.hurt(3); c.set('hasFish'); c.give('toyfish'); }, text: 'You overbalance. The lake closes over your head, and in the dark a hand, quite gently, puts the wooden fish into yours. You are out and gasping before you can think about whose hand. You lose 3 health.', o: [{ t: 'Never speak of this.', to: null }] },
    got: { do: c => { c.set('hasFish'); c.give('toyfish'); c.xp(10); }, text: 'You have it. It is badly carved, and has been held a great deal. On its belly someone has burned the words: PIP, FROM MAMA.', o: [{ t: 'Take it to Elsbeth.', to: null }] } } },
  rope: { name: 'The Bell Ropes', thing: 1, start: () => 'a', nodes: {
    a: { do: c => c.set('sawRope'), text: 'Eight ropes, smooth and dark from generations of hands. The ninth is grey, and stiff, and no one has touched it for years. No. There is blood on it. Fresh.', o: [
      { t: 'Examine the blood.', check: { skill: 'Medicine', dc: 11, ok: 'blood', fail: 'touch' }, if: c => !c.f.knowsBurns }, { t: 'Pull the ninth rope.', to: 'pull', if: c => !c.f.pulled }, { t: 'Look around the belfry.', to: null }] },
    blood: { do: c => { c.set('knowsBurns'); c.xp(10); }, text: 'Two hands, small, strong, a ringer\'s grip. Whoever did this held on until the skin was gone. And they stood here a long while afterwards. The drops make a little puddle, by that loose floorboard.', o: [{ t: 'The loose floorboard.', to: null }] },
    touch: { do: c => c.set('knowsBurns'), text: 'You touch it, and for an instant you are someone else: weeping, pulling, counting. Then you are you. Your palms sting. Whoever rang this has burned hands.', o: [{ t: 'Let go.', to: null }] },
    pull: { do: c => { c.set('pulled'); c.fx('bell9'); }, text: 'Nothing. And then, from under the hill, not from above it, something answers. Once. You have just told it where you are.', o: [{ t: 'Let go of the rope.', to: null }] } } },
  boards: { name: 'A Loose Floorboard', thing: 1, start: c => c.f.hasLetter ? 'done' : 'a', nodes: {
    a: { do: c => { c.set('hasLetter'); c.give('letter'); c.xp(15); }, text: 'Beneath it, a folded letter with no name on it. "When the mountain opens, ring the ninth. You will not remember doing it. That is the mercy in it. Forgive me." It is signed with an M. The ink is years old.', o: [{ t: 'She wrote it to herself.', to: null }] },
    done: { text: 'Dust, and a mouse who has seen everything and will say nothing.', o: [{ t: 'Leave it.', to: null }] } } },
  shrine: { name: 'The Antlered Shrine', thing: 1, start: c => c.f.stagWon ? 'after' : 'a', nodes: {
    a: { do: c => c.set('sawShrine'), text: 'A stone for Syl of the Wild, hung with antlers. The offerings have been trampled. The hoofprints go round, and round, and round, and not once do they leave.', o: [
      { t: 'Kneel, and speak gently to whatever is here.', check: { skill: 'Survival', dc: 13, ok: 'calm', fail: 'fight' } },
      { t: 'Speak the old words of the wood.', tag: 'Elf', if: c => is(c, 'elf'), to: 'calm' },
      { t: 'Draw your weapon and call it out.', to: 'fight' }, { t: 'Back away slowly.', to: null }] },
    calm: { do: c => { c.set('stagWon'); c.set('stagSaved'); c.xp(70); c.give('ringthorn'); }, text: 'It comes out of the trees with a cage of white wood for a face, and lays its terrible head in your hands. "Syl," it says, or the wind does. "I was hers. I had a name." You give it one. It weeps, and is a stag, and is gone. A living ring of thorn is wound around your finger.', o: [{ t: 'Go well.', to: null }] },
    fight: { text: 'The trees part. It has been listening to every word, and it did not care for them.', o: [{ t: 'Stand your ground.', fight: 'stag' }] },
    after: { text: 'The hoofprints lead away now, into the trees, in one straight line.', o: [{ t: 'Walk on.', to: null }] } } },
  cryptdoor: { name: 'The Founders\' Door', thing: 1, start: () => 'a', nodes: {
    a: { text: 'An iron door, green with age, in a hill of the dead. There is a keyhole shaped like a bell. Behind it, faintly, something is humming a children\'s tune, and always stops before the last line.', o: [
      { t: 'Turn the Founder\'s Key.', if: c => c.has('cryptkey'), to: 'key' },
      { t: 'Put your shoulder to it.', check: { skill: 'Athletics', dc: 14, ok: 'force', fail: 'alarm', adv: c => c.f.durganTold } },
      { t: 'Pick the lock.', check: { skill: 'Sleight of Hand', dc: 14, ok: 'force', fail: 'alarm' } }, { t: 'Not yet.', to: null }] },
    key: { do: c => { c.set('cryptOpen'); c.xp(15); }, text: 'The key turns before you have finished turning it. The humming stops. Whatever is down there does not know that you are coming.', o: [{ t: 'Go down.', enter: 'crypt' }, { t: 'Prepare first.', to: null }] },
    force: { do: c => { c.set('cryptOpen'); c.xp(15); }, text: 'A groan, a shiver of rust, and the dark breathes out over you, cold and dry, and smelling of candle wax. You were quiet enough. Just.', o: [{ t: 'Go down.', enter: 'crypt' }, { t: 'Prepare first.', to: null }] },
    alarm: { do: c => { c.set('cryptOpen'); c.set('cryptAlarm'); }, text: 'The door gives way all at once and goes down the stairs ahead of you, ringing on every step. When the echoes stop, there are footsteps. They are not echoes.', o: [{ t: 'Go down.', enter: 'crypt' }, { t: 'Prepare first.', to: null }] } } },
  desk: { name: 'A Reading Desk', thing: 1, start: c => c.f.hasPage ? 'done' : 'a', nodes: {
    a: { do: c => { c.set('hasPage'); c.give('page'); c.xp(20); }, text: 'A stub of candle, still soft. A page, cut from a book you have seen today. "First evening after the ninth bell. Nobody knows. I must not forget to pretend." You know the handwriting. You have seen it by firelight. The date is forty years ago, and the ink has been wept on.', o: [{ t: 'Oswin.', to: null }] },
    done: { text: 'The candle has gone out. You did not see it go.', o: [{ t: 'Leave.', to: null }] } } },
  altar: { name: 'The Ninth Tongue', thing: 1, start: () => 'a', nodes: {
    a: { text: 'A bell\'s clapper, black, and long as a forearm, and warm. All that Harrowmere lost last night is in it. You can hear them, very small: a lullaby, a trade, a wedding, a name. It wants to be struck. It wants, even more, to be kept.', o: [
      { t: 'Strike it against the stone. Give the village back what it lost.', to: 'strike' },
      { t: 'Keep it, whole and silent. A power like this may be needed.', to: 'keep' },
      { t: 'Wrap it, and entrust it to Maren.', if: c => c.f.marenTrust && !c.f.marenJailed, to: 'maren' }, { t: 'Not yet. Think.', to: null }] },
    strike: { do: c => { c.set('clapper', 'struck'); if (!anyFate(c.f)) c.set('pipFate', 'home'); c.give('shard'); c.xp(40); c.fx('bell9'); }, text: 'It rings once, and breaks. Above you, forty doors open. Someone is laughing. Someone is running. And far away, under a mountain, something that had been asleep turns over, and listens for the sound to come again.', o: [{ t: 'Take the shard. Go up.', to: null }] },
    keep: { do: c => { c.set('clapper', 'kept'); c.give('tongue'); c.xp(40); }, text: 'You lift it. It is lighter than it should be, and the voices stop, all together, like children when a door opens. Harrowmere will wake tomorrow and still not know what it has lost. But you will. You will know exactly.', o: [{ t: 'Take it. Go up.', to: null }] },
    maren: { do: c => { c.set('clapper', 'maren'); c.xp(40); }, text: 'You wind it in your coat, and it goes quiet, as a child does when it is carried. There is one person in Harrowmere who has already paid for this thing in skin. She ought to have a say in it.', o: [{ t: 'Take it to her.', to: null }] } } },
  gate: { name: 'The Forest Gate', thing: 1, start: () => 'a', nodes: {
    a: { text: 'The chain is down. Beyond the arch the road goes in under the trees, and the trees, one after another, stop whispering. This is the end of the first part of your tale. Once you go through, Harrowmere will have to live with what you did.', o: [
      { t: 'Walk into the Whisperwood.', end: 1 }, { t: 'There is still something to do here.', to: null }] } } },

  // ───────────────────────── Oswin ─────────────────────────
  oswin: { start: c => !c.f.metOswin ? 'a' : !c.f.ambushWon ? 'wait' : c.f.oswinConfronted ? 'end' : 'hub', nodes: {
    a: { n: 'An old man in a brown habit looks up from a very large book. He does not seem surprised.', text: 'Ah. You walked straight here. Nobody else has walked straight anywhere since dusk. Sit, sit. I am Oswin. I write things down. Tell me: what is the name of this village?', o: [
      { t: '"Harrowmere."', to: 'b' }, { t: '"Shouldn\'t you know that?"', to: 'b2' }, { t: 'Say nothing, and watch his face.', check: { skill: 'Insight', dc: 11, ok: 'ins', fail: 'insf' } }] },
    b: { text: 'Harrowmere. Yes. Do you know, you are the first to get it right? I have asked eleven people. One of them was the Reeve.', o: [{ t: '"What happened to them?"', to: 'c' }] },
    b2: { text: 'I should, and I do. It is written here, on my hand. The others did not think to write it on their hands. You did not need to. That is what interests me.', o: [{ t: '"What happened to them?"', to: 'c' }] },
    ins: { do: c => { c.set('oswinDoubt'); c.xp(10); }, n: 'He is not asking because he wants to know. He is asking to see whether you do. And when you do, just for an instant, he is afraid.', text: 'Well. A listener. Those are rare. Harrowmere, then, since we both know it.', o: [{ t: '"What happened to everyone?"', to: 'c' }] },
    insf: { n: 'He has a kind face, a runny nose, and ink on his chin.', text: 'Take your time. It has been that sort of evening.', o: [{ t: '"Harrowmere. What happened to everyone?"', to: 'c' }] },
    c: { text: 'A ninth bell rang. There are eight gods, and eight bells, and there has never been a ninth of either. And yet we all heard it, and each of us lost something. A trade. A child. A grief. All but you. So I must ask you a rude question: what did you get instead?', o: [
      { t: '"A door under a mountain. My own hand closing it."', to: 'd1' }, { t: '"Nothing at all." (Lie)', check: { skill: 'Deception', dc: 12, ok: 'd2', fail: 'd3' } },
      { t: '"You first. Pages are missing from that book."', check: { skill: 'Perception', dc: 12, ok: 'd4', fail: 'd5' } }] },
    d1: { do: c => c.set('oswinHonest'), n: 'His pen stops moving.', text: 'From the inside, I suppose. Yes. I should not mention that to anyone else. Not to anyone at all.', o: [{ t: '"What should we do?"', to: 'e' }] },
    d2: { do: c => c.xp(5), text: 'Nothing. Hm. Lucky, then. I shall write down "lucky".', o: [{ t: '"What should we do?"', to: 'e' }] },
    d3: { text: 'Nothing. I see. You are a poor liar. Please stay one. The good ones are so tiring.', o: [{ t: '"What should we do?"', to: 'e' }] },
    d4: { do: c => { c.set('sawPages'); c.xp(10); }, n: 'You are right. A whole sheaf is gone, near the front, cut with a very sharp knife. The cuts are old and brown.', text: 'Mice.', o: [{ t: '"Mice. With knives. What should we do?"', to: 'e' }] },
    d5: { text: 'Missing? My dear friend, I assure you that I have forgotten nothing. It is rather my whole purpose.', o: [{ t: '"What should we do, then?"', to: 'e' }] },
    e: { do: c => { c.set('metOswin'); c.xp(10); }, text: 'Someone rang that bell, and only one person has the key to the tower. Maren Holloway. Go up through the village to the hill, and ask her, kindly, about last night. And take care on the path. There are things in the mist that were people\'s afternoons an hour ago. You will want something from the boathouse locker first. It isn\'t stealing if no one remembers owning it.', o: [
      { t: '"Will you come with us?"', to: 'f' }, { t: 'Set out.', to: null }] },
    f: { text: 'I shall follow, slowly, and write down how it goes. Do try to make it go well. I have only the one book.', o: [{ t: 'Set out.', to: null }] },
    wait: { text: 'The locker is by the boathouse, just east along the shore. Then follow the path north. I am right behind you. In spirit.', o: [{ t: 'Go.', to: null }] },
    hub: { n: 'Oswin has made himself a desk of two crates by the square, and is writing down everyone who passes.', text: c => c.f.clapper === 'struck' ? 'They remember! All of them, all at once, it is dreadful, I can\'t write fast enough. What have you done? No. Don\'t tell me. Tell me.' : 'Still you? Good. I have you down as "still you". Ask, while I have a dry pen.', o: [
      { t: '"Tell me about the eight gods."', to: 'gods' }, { t: '"Is there an old rhyme about the bells?"', to: 'rhyme', if: c => !c.f.rhyme },
      { t: '"What do you know of Thessaly Vane?"', to: 'thess', if: c => c.f.metThessaly }, { t: 'Ask him to take in the boy, Pip.', to: 'pip', if: c => c.f.metPip && !anyFate(c.f) },
      { t: 'Lay the torn page on his desk.', to: 'conf', if: c => c.has('page') }, { t: '"Later."', to: null }] },
    gods: { text: 'Auren of the Dawn, Mirelle of the Tide, Bram of the Harvest, Korrun of the Stone, Syl of the Wild, Vask of the Flame, Ysolde of the Snow, and Nhal of the Grave. Eight. People always look at me when they get to the end, as if I am about to say another. I never do.', o: [{ t: 'Ask something else.', to: 'hub2' }] },
    rhyme: { do: c => c.set('rhyme'), text: RHYME + ' There. Every child in Aldermere can count to eight before they can count to three.', o: [{ t: '"Is there a ninth line?"', to: 'ninth' }, { t: 'Ask something else.', to: 'hub2' }] },
    ninth: { n: 'He takes a little too long to answer.', text: 'No.', o: [{ t: 'Ask something else.', to: 'hub2' }] },
    thess: { text: 'She buys memories. She has always bought memories. Before last night she had to haggle. If she offers you a price, ask yourself why it is such a good one.', o: [{ t: 'Ask something else.', to: 'hub2' }] },
    hub2: { text: 'Go on.', o: [{ t: '"Tell me about the eight gods."', to: 'gods' }, { t: '"Is there an old rhyme about the bells?"', to: 'rhyme', if: c => !c.f.rhyme }, { t: 'Lay the torn page on his desk.', to: 'conf', if: c => c.has('page') }, { t: '"Later."', to: null }] },
    pip: { do: c => { c.set('pipFate', 'oswin'); c.xp(30); }, n: 'He looks past you at the boy for a long time.', text: 'A child whom nobody remembers. Well. I have a spare blanket, and he can hold the ink. I shall write his name on every page, so that it will always be somewhere. It isn\'t a mother. I know that it isn\'t.', o: [{ t: '"Thank you, Oswin."', to: null }] },
    conf: { n: 'He does not pick it up. He straightens it, so that it is square with the edge of the desk.', text: c => (c.f.sawPages ? 'You did say. Mice, with knives. ' : '') + 'I was twenty-six. It had rung before, you see. It rings, and everyone forgets, and one poor fool is left to remember for them. I asked to be the fool. I have regretted it every day, in ink, and then I cut the pages out.', o: [
      { t: '"Who asked you to?"', to: 'who' }, { t: '"You could have told us. People have died."', to: 'angry' }] },
    who: { do: c => { c.set('oswinConfronted', 'gentle'); c.xp(40); }, text: 'The one whose name isn\'t in the rhyme. No. I will not say more here, where it is listening. Khar Dolum. The dwarves shut that gate from the inside, and they had a reason. Find out what it was. And if you meet a door, my dears, and you recognise your own hand upon it: do not open it again.', o: [{ t: '"Again?"', to: null }] },
    angry: { do: c => { c.set('oswinConfronted', 'harsh'); c.xp(40); }, text: 'Yes. I could have. I told someone, once, the last time. She walked straight to the mountain and opened the gate. Her name was Holloway. Forgive me if I have been slow to try it a second time.', o: [{ t: '"Holloway? Maren\'s family?"', to: null }] },
    end: { n: 'Oswin is writing. He does not hide the page any more.', text: 'East, when the gate is open. Through the wood, and then down. I will be along. I always am, that is rather the trouble with me.', o: [{ t: '"What was the rhyme again?"', to: 'rhyme' }, { t: 'Nod.', to: null }, { t: 'Ask him to take in the boy, Pip.', to: 'pip', if: c => c.f.metPip && !anyFate(c.f) }] } } },

  // ───────────────────────── Maren ─────────────────────────
  maren: { start: c => c.f.marenJailed ? 'jail' : !c.f.metMaren ? 'a' : c.f.clapper === 'maren' && !c.f.marenHas ? 'tongue' : c.f.clapper ? 'after' : c.f.marenTrust ? 'friend' : 'hub', nodes: {
    a: { do: c => c.set('metMaren'), n: 'She stands before the tower door as if she could hold it shut by looking at it. Her hands are wound in linen.', text: 'If you have come to shout at me, there is a queue. I am Maren. I ring the bells. I rang eight. Then I went to bed, and I slept, and I heard about the ninth from other people, the same as you.', o: [
      { t: '"What happened to your hands?"', to: 'hands' }, { t: 'Watch her as she says it.', check: { skill: 'Insight', dc: 12, ok: 'true', fail: 'cold' } },
      { t: '"No one is shouting. We want to help."', check: { skill: 'Persuasion', dc: 12, ok: 'soft', fail: 'cold' } }, { t: '"You\'re lying. Talk."', check: { skill: 'Intimidation', dc: 12, ok: 'scare', fail: 'cold' } }] },
    hands: { n: 'She puts them behind her back.', text: 'Burned them on a kettle. Both of them. It was a very large kettle.', o: [
      { t: 'Unwrap the linen, gently, and treat them.', check: { skill: 'Medicine', dc: 11, ok: 'heal', fail: 'cold' } }, { t: '"Those are rope burns."', to: 'true' }] },
    true: { do: c => c.xp(10), n: 'She believes every word she is saying. That is the frightening part. She is only leaving out what scares her.', text: 'I woke with my hands like this. I woke in my bed, in my boots. I do not know. I don\'t know! Do you understand what that is? I have climbed that tower nine thousand times, and I could not tell you if it was nine thousand and one.', o: [
      { t: '"Then let us find out for you."', to: 'trust' }, { t: '"The Reeve should hear about this."', to: 'threat' }] },
    heal: { do: c => c.xp(10), n: 'The burns are deep, and the pattern is unmistakable. It is the lay of a rope. You say nothing. You clean them. She watches your face.', text: 'You know what those are. And you did it anyway. All right. All right. I woke up like this, in my bed, in my boots. I swear to you that I do not remember.', o: [{ t: '"We believe you."', to: 'trust' }, { t: '"The Reeve should hear about this."', to: 'threat' }] },
    soft: { text: 'Help. Well, that is new. Then look at these, and tell me that I am not going mad. I woke with them. In my bed. In my boots.', n: 'She holds out her hands. Under the linen, the burns run in a spiral, like the lay of a rope.', o: [{ t: '"You are not mad. Someone used you."', to: 'trust' }, { t: '"The Reeve should hear about this."', to: 'threat' }] },
    scare: { do: c => c.set('marenScared'), n: 'It works. You rather wish that it hadn\'t.', text: 'I don\'t know! I woke up with my hands torn open. The tower is unlocked, go and look, only don\'t, please, tell Thorne. He has already had them measure the oak.', o: [{ t: 'Leave her.', to: null }, { t: '"I\'m sorry. That was badly done."', to: 'trust' }] },
    cold: { text: 'I rang eight, and I slept. The tower is open. Look for yourselves, since you will not listen.', n: 'Whatever door was open in her face has closed.', o: [{ t: 'Leave her.', to: null }] },
    trust: { do: c => { c.set('marenTrust'); c.xp(15); if (!c.has('cryptkey')) c.give('cryptkey'); }, text: 'Then take this. It came with the tower, from the ringer before me, and she had it from the ringer before her. The Founder\'s Key. It opens the crypt below the graves. No one goes down. But last night, after the ninth, I heard something down there ring back.', o: [{ t: '"We will come back and tell you."', to: null }] },
    threat: { text: 'Of course. Go on, then. He is in front of his hall, being certain about things.', n: 'She says it quite calmly, and that is worse.', o: [{ t: 'Leave her.', to: null }] },
    hub: { text: 'Well? Did you find your ghost?', o: [
      { t: 'Give her the letter from under the floorboard.', to: 'letter', if: c => c.has('letter') }, { t: '"We want to help you, Maren. Truly."', check: { skill: 'Persuasion', dc: 13, ok: 'soft', fail: 'cold2' }, if: c => !c.f.marenCold }, { t: '"Still looking."', to: null }] },
    cold2: { do: c => c.set('marenCold'), text: 'People keep saying "truly" to me today. Bring me something that is true.', o: [{ t: 'Leave her.', to: null }] },
    letter: { do: c => { c.set('marenRead'); c.xp(20); }, n: 'She reads it. She reads it again. She holds it next to the ledger on her belt, and the two hands are the same.', text: 'That is my M. I make it like my mother did. I wrote this. I rang it. I did that to them, and I asked myself to forgive me, and I do not even know what for.', o: [
      { t: '"You had a reason. We will find it."', to: 'trust2' }, { t: '"You must tell the Reeve yourself."', check: { skill: 'Persuasion', dc: 11, ok: 'confess', fail: 'trust2' } }] },
    trust2: { do: c => { c.set('marenTrust'); if (!c.has('cryptkey')) c.give('cryptkey'); c.xp(10); }, text: '"When the mountain opens." There is only one mountain that opens, and it has been shut since before I was born. Take the Founder\'s Key. Go under the hill. And take the letter away, please, I cannot have it in my house.', o: [{ t: 'Take the key.', to: null }] },
    confess: { do: c => { c.set('marenTrust'); c.set('marenConfessed'); if (!c.has('cryptkey')) c.give('cryptkey'); c.xp(25); }, text: 'Yes. Before he hears it from someone who enjoys it. If I go to him upright, he will have to look at me. Here is the Founder\'s Key. Whatever is under the hill, it answered me. I should like to know what I said.', o: [{ t: '"That was brave."', to: null }] },
    friend: { text: c => c.f.marenRead ? 'I keep looking at my hands, as if they might tell me. Be careful down there.' : 'The crypt is east of here, among the graves. Did you find anything in the tower?', o: [
      { t: 'Give her the letter from under the floorboard.', to: 'letter', if: c => c.has('letter') && !c.f.marenRead }, { t: '"What is the rhyme the children sing?"', to: 'rhyme', if: c => !c.f.rhyme }, { t: '"We are on our way."', to: null }] },
    rhyme: { do: c => c.set('rhyme'), text: RHYME + ' I ring it every night of my life. The order matters. My mother used to say the order was the only thing holding up the sky.', o: [{ t: '"Thank you."', to: null }] },
    tongue: { do: c => { c.set('marenHas'); c.give('marenlantern'); c.xp(50); }, n: 'You unwrap it. She does not step back.', text: 'So that is what I was swinging. Listen to them all. That is Elsbeth\'s boy, laughing. I will ring them home, one at a time, very softly, so that nothing else hears. It will take me years. Good. I have years. Here. You will need a light more than I shall. I know these stairs.', o: [{ t: '"Goodbye, Maren."', to: null }] },
    after: { text: c => c.f.clapper === 'struck' ? 'I heard it break. I remember, now. Not why, but the climbing, and how I cried. And something else heard it too, didn\'t it? Go quickly.' : c.f.marenHas ? 'Two names home already. Listen. That is Hob, singing. Dreadful, isn\'t it?' : 'You found what I rang it with. And you are not going to tell me where it is. I can see it in how you are standing. I hope that you know what you are doing. I hoped I did.', o: [{ t: 'Say goodbye.', to: null }] },
    jail: { n: 'They have put her in the stocks beside the hall. She does not look up.', text: c => c.f.clapper === 'struck' ? 'He says that he will let me out. He remembers his daughter, now, and has no time to hate me. I haven\'t forgiven you. I may. Ask me again.' : 'I told you that I didn\'t remember. You told him that I did it. Both true. Only one of us is in here.', o: [
      { t: '"I am sorry."', to: null }, { t: 'Work the lock loose while no one is looking.', check: { skill: 'Sleight of Hand', dc: 14, ok: 'free', fail: 'nofree' }, if: c => !c.f.freeTried }] },
    free: { do: c => { c.set('freeTried'); c.set('marenJailed', false); c.set('marenTrust'); c.set('marenFreed'); c.xp(30); }, text: 'You. You put me in, and now you... No. No time. I will be at the tower. Thorne never looks there. He is afraid of heights.', o: [{ t: '"Go."', to: null }] },
    nofree: { do: c => c.set('freeTried'), text: 'Leave it. He is watching. You will only be in here with me, and there is not the room.', o: [{ t: 'Step back.', to: null }] } } },

  // ───────────────────────── Reeve ─────────────────────────
  reeve: { start: c => c.f.gateOpen ? 'done' : c.f.clapper ? 'news' : c.f.metReeve ? 'hub' : 'a', nodes: {
    a: { do: c => c.set('metReeve'), n: 'A tall man in a red cloak is reading his own notices with close attention, as if someone else had written them.', text: 'You there. State your names, and your, your. Your business. I am Aldric Thorne. I am Reeve here. It says so on the door.', o: [
      { t: '"What did you lose, last night?"', to: 'lost' }, { t: '"We are looking into the bell."', to: 'bell' }, { t: '"At ease, Reeve. I served in the Marches."', tag: 'Old Soldier', if: c => bg(c, 'soldier'), to: 'sold' }] },
    sold: { do: c => { c.set('reeveTrust'); c.xp(10); }, n: 'His back straightens. It is the first thing all day that he has been sure of.', text: 'The Marches. Then you know. One does not need to remember a thing to keep standing in front of it. Ask what you like.', o: [{ t: '"We are looking into the bell."', to: 'bell' }] },
    lost: { n: 'He touches a child\'s ribbon, tied to his sword belt.', text: 'Nothing of importance. There is a room in my house with a small bed in it. I expect that it is for guests.', o: [{ t: 'Say nothing.', to: 'bell' }, { t: '"You have a daughter, Reeve."', check: { skill: 'Medicine', dc: 12, ok: 'dau', fail: 'daun' } }] },
    dau: { do: c => { c.set('reeveTrust'); c.xp(15); }, text: 'Have I. Is she... No. If she were here, I would know. So she is somewhere. Then there is someone to find. Thank you. I had thought that I was only sad.', o: [{ t: '"About the bell."', to: 'bell' }] },
    daun: { text: 'I have a guest room. Mind your tongue.', o: [{ t: '"About the bell."', to: 'bell' }] },
    bell: { text: 'Someone rang it. Someone will answer for it. The gate stays sealed, and no one leaves, until I have a name. Bring me a name and proof, and I will give you the key to anything in Harrowmere.', o: [
      { t: '"It was Maren. Her hands are burned from the rope."', to: 'betray', if: c => (c.f.knowsBurns || c.f.marenTrust || c.f.marenScared) && !c.f.marenConfessed }, { t: '"Give us time."', to: null }] },
    hub: { text: c => c.f.marenConfessed ? 'She came to me herself. Stood there, and told me. I had the rope ready, and I could not think of one thing to say. She may keep her tower. You find out the rest.' : c.f.marenJailed ? 'She is in the stocks, and I do not feel any better. Is that usual?' : 'A name. That is all I want. A name, and I can stop standing here.', o: [
      { t: '"It was Maren. Her hands are burned from the rope."', to: 'betray', if: c => (c.f.knowsBurns || c.f.marenTrust || c.f.marenScared) && !c.f.marenJailed && !c.f.marenConfessed && !c.f.marenFreed },
      { t: '"Open the crypt for us."', check: { skill: 'Persuasion', dc: 14, ok: 'key', fail: 'nokey', adv: c => c.f.reeveTrust }, if: c => !c.has('cryptkey') && !c.f.cryptOpen && !c.f.reeveNo }, { t: '"Soon."', to: null }] },
    key: { do: c => { c.give('cryptkey'); c.xp(10); }, text: 'There is a second key. It is on a hook marked "never". I have always wondered. Go on, then, and tell me what is worth never.', o: [{ t: 'Take it.', to: null }] },
    nokey: { do: c => c.set('reeveNo'), text: 'No. We have enough open doors.', o: [{ t: 'Leave.', to: null }] },
    betray: { do: c => { c.set('marenJailed'); c.set('marenTrust', false); c.gold(25); if (!c.has('cryptkey')) c.give('cryptkey'); }, n: 'He does not look pleased. He looks like a man putting down something heavy on top of someone else.', text: 'Holloway. I have known her for, for. A long time, I expect. Bring her down. You have done your duty. Here, twenty-five marks, and the key I promised. It opens the crypt.', o: [{ t: 'Take the money and the key.', to: null }] },
    news: { text: c => c.f.clapper === 'struck' ? 'Isolde! Her name is Isolde, she is seven, she was at her aunt\'s the whole time, she was never even... Forgive me. Yes. Yes, tell me everything. No. Tell me nothing. What do you need?' : 'You have been under the hill. You have it all over your boots. Is it finished?', o: [
      { t: '"The bell is silent. What woke it lies east, and under the mountain."', to: 'open' }, { t: '"It is finished here." (Keep back what you took)', to: 'open2', if: c => c.f.clapper === 'kept' }] },
    open: { do: c => { c.set('gateOpen'); c.gold(20); c.give('potion'); c.xp(25); if (c.f.clapper === 'struck') c.set('marenJailed', false); }, text: 'East. Through the Whisperwood, then, and may Syl look the other way. I will have the chain off the gate. Take this for the road. And if you find whoever wanted this done to us, tell them that Harrowmere has a Reeve. It says so on the door.', o: [{ t: '"Farewell, Reeve."', to: null }] },
    open2: { do: c => { c.set('gateOpen'); c.set('liedReeve'); c.gold(20); c.xp(25); }, n: 'He looks at your pack for a moment longer than is comfortable.', text: 'Finished. Then why do I still have a guest room? Go. The gate is open. I find that I do not want you to stay.', o: [{ t: 'Go.', to: null }] },
    done: { text: 'The gate is open. Follow the road east. Do not leave it after dark. Do not leave it before dark, either.', o: [{ t: '"Farewell."', to: null }] } } },

  // ───────────────────────── Pip & Elsbeth ─────────────────────────
  pip: { start: c => c.f.pipFate === 'home' ? 'home' : c.f.pipFate === 'oswin' ? 'osw' : c.f.pipFate === 'sold' ? 'home' : c.f.metPip ? 'hub' : 'a', nodes: {
    a: { do: c => { c.set('metPip'); c.xp(5); }, n: 'A boy of about eight sits against the fence, opposite a house with a red door. He has the look of someone who has stopped knocking.', text: 'You can see me? Good. I thought that maybe I was dead. I\'m Pip. That\'s my house. That\'s my mum. She asked me if I was lost, and then she gave me an apple.', o: [
      { t: 'Sit down beside him.', to: 'sit' }, { t: '"Did you hear the ninth bell?"', to: 'bell' }, { t: '"We\'ll talk to her."', to: 'fish' }] },
    sit: { n: 'You sit. For a while you both look at the door.', text: 'It\'s all right. She\'s nice to strangers. I just never was one before.', o: [{ t: '"Is there anything of yours she might know?"', to: 'fish' }, { t: '"Did you hear the ninth bell?"', to: 'bell' }] },
    bell: { do: c => { c.set('rhyme'); c.set('ninthLine'); c.xp(10); }, text: 'Course. It\'s in the song. One for the Dawn, two for the Tide, three for the Harvest, four for the Stone, five for the Wild, six for the Flame, seven for Snow, eight for the Grave. And nine for the name we were told not to know. Everyone knows that bit. Don\'t they?', o: [{ t: '"No, Pip. I don\'t think that they do."', to: 'fish' }] },
    fish: { text: 'She made me a fish. A wooden one. It\'s not a very good fish. I threw it off the dock, because I was angry. If she saw it, she\'d know, wouldn\'t she? She burned my name on it. She burned her thumb.', o: [{ t: '"We will find it."', to: null }] },
    hub: { text: c => c.f.hasFish ? 'You got it! You went IN the LAKE? Show her. Please. I\'ll wait here. I\'m good at it now.' : 'It\'ll be by the dock. It floats. That\'s the only thing it does right.', o: [{ t: '"What was the song again?"', to: 'song' }, { t: '"Stay here, Pip."', to: null }] },
    song: { do: c => { c.set('rhyme'); c.set('ninthLine'); }, text: 'Dawn, Tide, Harvest, Stone, Wild, Flame, Snow, Grave. And nine for the name we were told not to know. You have to do it in order, or it\'s bad luck.', o: [{ t: '"Thanks, Pip."', to: null }] },
    home: { text: c => c.f.pipFate === 'sold' ? 'She knows me. She knew all my birthdays. But she said them like a list. Did you pay for me? The hat lady said that somebody paid.' : 'She cried on my HEAD. It was disgusting. Here, I want you to have the fish. For luck. I can get another one. She\'s making me another one, and it\'s even worse.', o: [
      { t: 'Take the fish.', to: 'gift', if: c => c.f.pipFate === 'home' && !c.f.gotFish }, { t: 'Ruffle his hair.', to: null }] },
    gift: { do: c => { c.set('gotFish'); c.give('carvedfish'); }, text: 'If you meet the one from the song, tell them that I didn\'t forget. Not even when they said to.', o: [{ t: '"I will."', to: null }] },
    osw: { text: c => c.f.clapper === 'struck' ? 'Mum came. She RAN. She fell over a goat. Oswin cried in the ink. I\'m going home now, but I said that I would come back on Tuesdays.' : 'He\'s all right. He snores. He writes my name on every page, look. Pip, Pip, Pip. Mum waved to me this morning. Like you\'d wave to anybody.', o: [{ t: '"Look after him, Pip."', to: null }] } } },
  elsbeth: { start: c => c.f.pipFate === 'home' || c.f.pipFate === 'sold' || (c.f.clapper === 'struck') ? 'home' : c.f.metElsbeth ? 'hub' : 'a', nodes: {
    a: { do: c => c.set('metElsbeth'), n: 'Through the red door you can see a table, laid for two.', text: 'Good evening. Forgive the state of me. I have been cooking since dusk, and I have made far too much, and I cannot think who I imagined was going to eat it.', o: [
      { t: '"Elsbeth, you have a son."', check: { skill: 'Persuasion', dc: 14, ok: 'near', fail: 'nofaith' } }, { t: '"Who is the boy by the fence?"', to: 'boy' }, { t: 'Show her the wooden fish.', to: 'fish', if: c => c.has('toyfish') }, { t: 'Leave her.', to: null }] },
    boy: { text: 'The little redhead? Poor thing, he is lost, I think. I gave him an apple. He looked at me as if I had struck him.', o: [{ t: '"He has your hair, Elsbeth."', to: 'near' }, { t: 'Leave her.', to: null }] },
    near: { do: c => c.set('elsNear'), n: 'Her hand goes to her own thumb, and to a small, old burn there.', text: 'Don\'t. Please. There is something behind that, like a door with a great weight against it, and if you make me push, and there is nothing there... Bring me something I can hold.', o: [{ t: 'Show her the wooden fish.', to: 'fish', if: c => c.has('toyfish') }, { t: '"We will."', to: null }] },
    nofaith: { text: 'I think I should know if I had a son. What a dreadful thing to say to a person.', n: 'She looks at the second plate for a long time.', o: [{ t: 'Show her the wooden fish.', to: 'fish', if: c => c.has('toyfish') }, { t: 'Leave her.', to: null }] },
    hub: { text: 'It has gone cold now. Both plates.', o: [{ t: 'Show her the wooden fish.', to: 'fish', if: c => c.has('toyfish') }, { t: 'Leave her.', to: null }] },
    fish: { n: 'She takes it, and turns it over. Her thumb finds the burned letters, and then finds the scar that matches them.', text: 'It is a terrible fish. I told him that it was a terrible fish. And he said, he said...', o: [
      { t: 'Wait. Let her get there herself.', to: 'win' }, { t: '"Say his name."', check: { skill: 'Persuasion', dc: 10, ok: 'win', fail: 'slow' } }] },
    slow: { do: c => { c.set('pipFate', 'home'); c.set('pipSlow'); c.take('toyfish'); c.xp(35); }, text: 'I don\'t have it. I don\'t have his name. But this is my hand. I made this. So he is mine, whether I know him or not. Boy! You, boy! Come in. It\'s cold. Come and tell me who you are, and I will learn it again.', o: [{ t: 'Leave them to supper.', to: null }] },
    win: { do: c => { c.set('pipFate', 'home'); c.take('toyfish'); c.xp(50); c.inspire(); }, text: '"It\'s not a terrible fish, Mama, it\'s only new at it." Pip. Pip! PIP!', n: 'You have never seen anyone cross a yard so fast. It is some time before anyone thinks to thank you. You feel inspired.', o: [{ t: 'Leave them to supper.', to: null }] },
    home: { text: 'Sit, eat, there is far too much. There is exactly enough. If that bell ever rings again, I have written his name on the wall, the door, and both my arms.', o: [{ t: '"Take care, Elsbeth."', to: null }] } } },

  // ───────────────────────── Thessaly ─────────────────────────
  thessaly: { start: c => c.f.metThessaly ? 'hub' : 'a', nodes: {
    a: { do: c => c.set('metThessaly'), n: 'The wagon is violet, and hung with a hundred small glass bottles. In each, something moves when you look away from it.', text: 'Two whole ones. How lovely. Everyone else in this village is a cupboard with the doors open. Thessaly Vane, darling. I buy what people remember, and I sell what they would rather have.', o: [
      { t: '"You buy memories?"', to: 'buy' }, { t: '"Did you have a hand in the ninth bell?"', check: { skill: 'Insight', dc: 13, ok: 'ins', fail: 'insf' } }, { t: 'Browse her wares.', shop: 'thessaly' }, { t: 'Leave.', to: null }] },
    buy: { text: 'At a fair price, and only from the willing. A wedding, a first snow, a mother\'s soup. It doesn\'t hurt. You only stop at a doorway, now and then, for the rest of your life, and wonder.', o: [
      { t: '"What would you give for one of mine?"', to: 'offer', if: c => !c.p.bgLost }, { t: '"And who buys them from you?"', to: 'who' }, { t: 'Browse her wares.', shop: 'thessaly' }, { t: 'Leave.', to: null }] },
    who: { do: c => { c.set('greyCrown'); c.xp(10); }, text: 'A gentleman in a grey crown. He is always so interested in doors. He pays in advance, darling, and he paid for Harrowmere last spring. I did wonder what he meant.', o: [{ t: '"Last spring?"', to: 'hub' }] },
    ins: { do: c => { c.set('greyCrown'); c.xp(15); }, n: 'No. But she was told to be here, today, with empty bottles. And it frightens her more than she can laugh at.', text: 'You have good eyes. Look with them a little less. I was asked to be in the neighbourhood by a gentleman in a grey crown. I did not ask why. I am asking now.', o: [{ t: '"Then help us."', to: 'hub' }] },
    insf: { text: 'Darling, if I could ring a bell like that, do you suppose I would live in a wagon?', o: [{ t: 'Fair.', to: 'hub' }] },
    hub: { text: c => c.p.bgLost ? 'Back again? You have such a nice, airy look about you now.' : 'See something you like? I certainly do.', o: [
      { t: 'Browse her wares.', shop: 'thessaly' }, { t: '"What would you give for one of my memories?"', to: 'offer', if: c => !c.p.bgLost },
      { t: '"Do you have Elsbeth Tarn\'s memory of her son?"', to: 'pip', if: c => c.f.metPip && c.f.metElsbeth && !anyFate(c.f) }, { t: '"Who buys them from you?"', to: 'who', if: c => !c.f.greyCrown }, { t: 'Leave.', to: null }] },
    offer: { text: c => `Oh, not just any. Where you come from. Who you were before you were interesting. You would lose the knack of it, and whatever it taught you. And you would have this, which is the best thing I own.`, n: 'She holds up a ring of dark glass. It has already begun to look like you.', o: [
      { t: 'Sell her your past. (Lose your background and its skills. Gain the Hollowglass Ring.)', to: 'sold' }, { t: '"No."', to: 'no' }] },
    sold: { do: c => { c.p.bgLost = true; c.set('soldMemory', c.p.name); c.give('ringglass'); }, n: 'She touches your forehead with one cool finger. You stop in a doorway. There is no doorway. What were you just thinking about?', text: 'There. Didn\'t hurt a bit, did it? No, darling, you have never been here before. Welcome.', o: [{ t: 'Take the ring.', to: null }] },
    no: { text: 'Quite right. I would not, either. Do come back if things get dreadful. They are going to.', o: [{ t: 'Leave.', to: null }] },
    pip: { text: 'It drifted in at dusk, like a moth. Lovely thing. Eight years long. Sixty marks, and I will pour it back. Or one small favour, later, when I ask for it. I would take the favour, if I were you. No, I wouldn\'t.', o: [
      { t: 'Pay sixty marks.', if: c => c.s.gold >= 60, to: 'paid' }, { t: 'Promise the favour.', to: 'favour' }, { t: '"You are holding a child\'s mother hostage."', check: { skill: 'Intimidation', dc: 15, ok: 'shame', fail: 'noshame' } }, { t: '"We will find another way."', to: null }] },
    paid: { do: c => { c.gold(-60); c.set('pipFate', 'sold'); c.xp(40); }, text: 'A pleasure. It has been out in the air for a while, mind. It may have lost some of its colour.', n: 'Across the square, a red door opens.', o: [{ t: 'Go and see.', to: null }] },
    favour: { do: c => { c.set('oweThessaly'); c.set('pipFate', 'sold'); c.xp(40); }, text: 'Done! And written down. When I ask, darling, you will not enjoy it. But look over there.', n: 'Across the square, a red door opens.', o: [{ t: 'Go and see.', to: null }] },
    shame: { do: c => { c.set('pipFate', 'home'); c.set('thessShamed'); c.xp(50); }, n: 'She opens her mouth to say something clever. Nothing comes. She unstoppers the bottle herself.', text: 'I had one, too, you know. Or I have a bottle that says so. Take it. Take it, before I remember that I am a businesswoman.', o: [{ t: '"Thank you, Thessaly."', to: null }] },
    noshame: { text: 'I am holding a bottle, darling. The hostage-taking was done by the bell. Sixty.', o: [{ t: 'Pay sixty marks.', if: c => c.s.gold >= 60, to: 'paid' }, { t: 'Promise a favour instead.', to: 'favour' }, { t: 'Leave.', to: null }] } } },

  // ───────────────────────── Hob ─────────────────────────
  hob: { start: c => c.f.hobDone ? 'shop' : c.f.clapper === 'struck' ? 'struck' : c.f.metHob ? 'hub' : 'a', nodes: {
    a: { do: c => c.set('metHob'), n: 'An enormous man is holding a pair of tongs by the wrong end.', text: 'I know that this is mine. The apron\'s got my shape. But I pick up the iron, and it just looks at me. Thirty years, they say. Thirty years of what?', o: [
      { t: '"Is there anything your hands might remember?"', to: 'hammer' }, { t: 'Put the hammer in his hand, and show him how.', check: { skill: 'Athletics', dc: 14, ok: 'show', fail: 'show2' } },
      { t: '"Heat, strike, turn. Come, brother. Listen to the iron."', tag: 'Dwarf', if: c => is(c, 'dwarf'), to: 'show' }] },
    show: { do: c => { c.set('hobClose'); c.xp(15); }, n: 'For three strokes, he has it. The iron sings. Then he looks at his hands, and it goes.', text: 'There! That was it! It was right there. It was the wrong hammer, though. Mine\'s smaller. I lent it to the miller. I remember that much, he never gave it back.', o: [{ t: '"The mill in the marsh?"', to: 'hammer' }] },
    show2: { n: 'You strike the anvil, the anvil strikes back, and you both look at your thumb.', text: 'I don\'t think that\'s it, friend.', o: [{ t: '"Is there anything your hands might remember?"', to: 'hammer' }] },
    hammer: { text: 'My mark-hammer. Little thing, H and M on the face. I\'ve had it since I was apprenticed. Lent it to the miller, west in the marsh, before the water took him. If I had that in my hand... Bring it to me, and whatever I turn out to be good at is yours.', o: [{ t: '"We will look."', to: null }, { t: 'Give him the mark-hammer.', to: 'give', if: c => c.has('hammer') }] },
    hub: { text: 'Any luck? I made a nail. Look. I think it\'s a nail.', o: [{ t: 'Give him the mark-hammer.', to: 'give', if: c => c.has('hammer') }, { t: '"Not yet."', to: null }] },
    give: { do: c => { c.take('hammer'); c.set('hobDone'); c.xp(50); c.give('ringember'); }, n: 'His fingers close on the handle, and they fit. He doesn\'t say anything. He turns round, and strikes, and the whole smithy wakes up around him.', text: 'HA! Thirty years of THIS! Here, take this, I just made it, I don\'t even know when. And bring me your weapons. Twenty-five marks for the iron, and I\'ll put an edge on them that\'ll frighten you.', o: [{ t: 'See what he can do.', shop: 'hob' }, { t: '"Good to have you back, Hob."', to: null }] },
    struck: { do: c => { c.set('hobDone'); c.xp(20); }, text: 'It came back like a kick from a horse! Thirty years, all at once. I\'ve got a headache, and six orders late. What do you need?', o: [{ t: 'See what he can do.', shop: 'hob' }, { t: '"Good to have you back, Hob."', to: null }] },
    shop: { text: 'What\'ll it be? Mind the sparks.', o: [{ t: 'See what he can do.', shop: 'hob' }, { t: 'Leave him to it.', to: null }] } } },

  // ───────────────────────── The inn ─────────────────────────
  wynn: { start: c => c.f.metWynn ? 'hub' : 'a', nodes: {
    a: { do: c => c.set('metWynn'), n: 'A small woman is standing on a box behind the bar, pouring drinks with great confidence.', text: 'In you come! I\'ve forgotten what everybody drinks, so tonight everybody drinks brown. I\'m Wynn. At least, they keep shouting it at me.', o: [
      { t: '"Heard anything useful?"', to: 'rum' }, { t: '"A room for the night?"', to: 'bed' }, { t: 'Buy something for the road.', shop: 'wynn' }, { t: 'Leave.', to: null }] },
    hub: { text: 'Brown? Or the other brown?', o: [{ t: '"Heard anything useful?"', to: 'rum' }, { t: '"A room for the night?"', to: 'bed' }, { t: 'Buy something for the road.', shop: 'wynn' }, { t: 'Leave.', to: null }] },
    rum: { do: c => c.set('rumours'), text: 'Plenty! That dwarf in the corner, Durgan, he hasn\'t forgotten a thing, and he\'s drinking as if he\'d like to. There are lights at the old mill. There is something with antlers walking round and round the shrine, out east. And if you find the ringer\'s key, my gran always said to go down armed.', o: [{ t: '"Thank you, Wynn."', to: 'hub' }, { t: 'Leave.', to: null }] },
    bed: { text: 'Through there. No charge. I can\'t remember what I charge, and I\'m not going to guess low.', o: [{ t: '"Bless you."', to: 'hub' }] } } },
  durgan: { start: c => c.f.durganTold ? 'done' : c.f.metDurgan ? 'hub' : 'a', nodes: {
    a: { do: c => c.set('metDurgan'), n: 'A dwarf sits with his back to the wall and nine empty cups in front of him. He has arranged them in a row. The ninth is upside down.', text: 'You heard it, and you\'re still walking in straight lines. Aye. Thought so. Sit down, or go away, but don\'t stand there being curious at me.', o: [
      { t: '"By stone and oath, cousin. What have they done to you?"', tag: 'Dwarf', if: c => is(c, 'dwarf'), to: 'kin' }, { t: 'Sit, and match him cup for cup.', check: { skill: 'Endurance', dc: 13, ok: 'drunk', fail: 'floor' } },
      { t: '"What do you know about Khar Dolum?"', check: { skill: 'Persuasion', dc: 14, ok: 'tell', fail: 'shut' } }, { t: 'Leave him be.', to: null }] },
    hub: { text: 'You again. The stool\'s still there.', o: [{ t: 'Match him cup for cup.', check: { skill: 'Endurance', dc: 13, ok: 'drunk', fail: 'floor' } }, { t: 'Tell him about the door under the mountain.', to: 'tell', if: () => true }, { t: 'Leave him be.', to: null }] },
    kin: { n: 'His face does something complicated.', text: 'Don\'t cousin me. I have no clan. I have a filed-off ring, and a very good memory. But you said the words right. Nobody has said them to me in forty years. Ask.', o: [{ t: '"Why did Khar Dolum close its gate?"', to: 'tell' }] },
    drunk: { do: c => c.xp(20), n: 'Six cups later, the room is on a slope, and you are both still on it.', text: 'Ha! There\'s stone in you somewhere. All right. All right. Ask the thing you came to ask.', o: [{ t: '"Why did Khar Dolum close its gate?"', to: 'tell' }] },
    floor: { do: c => c.hurt(2), n: 'You have made friends with the floor. It is a good floor. You lose 2 health, and some dignity.', text: 'That was the worst drinking I have ever seen, and I was at a halfling funeral. Come back when you have had a lie down. Or tell me something true. That works as well.', o: [{ t: 'Crawl.', to: null }] },
    shut: { text: 'I know that it\'s shut. Buy your own drink.', o: [{ t: 'Leave him be.', to: null }] },
    tell: { do: c => { c.set('durganTold'); c.xp(40); c.give('ringstone'); if (c.party(p => p.cls === 'warrior')) c.give('ashhammer'); }, n: 'He turns the ninth cup over, looks into it, and turns it back.', text: c => 'They say that we shut the gate to keep something out. I was on the door that night. I was a boy. It was shut from inside, aye, but not by us. By a stranger. Two of them, maybe. They came up from below, with their faces covered, and put their hands to it, and wept. And I let them. That\'s what I was exiled for. Take my signet. ' + (c.party(p => p.cls === 'warrior') ? 'Take the hammer, too, I never finished the oath. ' : '') + 'And that crypt door: hit it low, on the left. It\'s dwarf work. We always leave ourselves a way.', o: [
      { t: '"Two strangers. What did their hands look like?"', to: 'hands' }, { t: '"Thank you, Durgan."', to: null }] },
    hands: { do: c => c.set('durganHands'), n: 'He looks at your hands. He looks for a long time. Then he picks up his cup, with great care.', text: 'I don\'t remember.', o: [{ t: 'Leave him be.', to: null }] },
    done: { text: 'If you go to the mountain, I will be on the road behind you. A day behind. I would like to see whether it is as bad as I remember. Nothing ever is. That\'s what frightens me.', o: [{ t: '"Until then."', to: null }] } } },
};

export const SHOPS = {
  thessaly: { name: 'Thessaly Vane', items: ['potion', 'tonic', 'ringtide', 'ringthorn', 'robe', 'lanternstaff', 'wardenmace', 'whisperbow'] },
  hob: { name: 'Hob Marrick', items: ['leather', 'chain', 'ringember'], forge: 25 },
  wynn: { name: 'Wynn Calloway', items: ['potion', 'tonic'] },
};

export function epilogue(s) {
  const f = s.flags, L = [], hs = Object.values(s.players).filter(p => p.name);
  L.push(`So ${hs.map(h => h.name).join(' and ')} walked out of Harrowmere, and into the trees.`);
  L.push(f.clapper === 'struck' ? 'Behind them, a village remembered itself, all at once, noisily, and with a great deal of crying. And far off, something heard the bell break, and began to climb.'
    : f.clapper === 'maren' ? 'Behind them, in the tower, a woman with bandaged hands rang one soft note, and somewhere a man remembered his wedding. One a night. It would take her years.'
      : 'Behind them, Harrowmere slept, and did not know what it had lost. The thing in the pack was very quiet. It was the quiet of something that has got its way.');
  if (f.pipFate === 'home') L.push('In the house with the red door, there were two plates on the table, and both of them were empty.');
  else if (f.pipFate === 'sold') L.push('Pip had his mother back. Every word was right. He lay awake, trying to work out what was missing.' + (f.oweThessaly ? ' And in a violet wagon, a favour was written down in a small black book.' : ''));
  else if (f.pipFate === 'oswin') L.push(f.clapper === 'struck' ? 'Pip went home. But every Tuesday, he came to hold the ink.' : 'A boy fell asleep on a pile of old paper, and on every sheet of it was his name.');
  else L.push('A boy sat by a fence, across from a red door. He had stopped knocking.');
  L.push(f.marenJailed ? 'Maren Holloway counted the bells from the stocks that night. Someone else was ringing them, badly.' : f.marenConfessed ? 'Maren Holloway had told the truth, standing up. People still crossed the road. But they nodded to her now.' : 'Maren Holloway climbed two hundred steps, and rang eight bells, and stopped. She held on to the rail until her hands were still.');
  if (f.oswinConfronted) L.push('And an old man closed his book, picked up his stick, and set out after them. He had been a coward for forty years. He thought that he might try something else.');
  if (f.soldMemory) L.push(`${f.soldMemory} hummed a tune as they walked. Someone must have taught it to them. They could not think who.`);
  L.push('Above the trees, the first star came out. Then, one after another, the bells of Harrowmere. You counted them. You will always count them, now.');
  return L;
}
