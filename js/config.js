/* All prices, earnings, timings and character numbers live here.
   Change numbers in this file to balance the game. No game logic belongs here. */
var CFG = {
  saveVersion: 1,

  start: { souls: 30, gems: 0, gold: 20, team: ['gloop', 'rattle', 'ember'] },
  teamSize: 4,

  // ---- Gold ----
  gold: {
    perDay: 14,          // gold for surviving day 1
    growth: 1.12,        // each later day pays this many times more
    bossMult: 3,         // boss days pay this many times more
    idlePerMinute: 0.35  // share of one day's gold earned every minute, open or closed
  },
  offlineCapHours: 8,
  welcomeBackAfterSeconds: 60,

  // ---- Team upgrades. cost = base x growth ^ number owned ----
  upgrades: {
    atk:  { name: 'Sharper Claws',   icon: '⚔️', base: 10, growth: 1.15, step: 0.10, text: 'damage for everyone' },
    hp:   { name: 'Thicker Hides',   icon: '🛡️', base: 10, growth: 1.15, step: 0.10, text: 'health for everyone' },
    tower: { name: 'Stronger Tower', icon: '🏰', base: 12, growth: 1.15, step: 0.15, text: 'tower health and damage' },
    gold: { name: 'Bigger Treasury', icon: '<i class="g"></i>', base: 15, growth: 1.17, step: 0.08, text: 'gold earned' }
  },

  // ---- Reset ----
  reset: { firstDay: 10, base: 10, perDay: 2, growth: 1.04 },

  // ---- Battle ----
  battle: {
    tick: 0.1,            // seconds per simulation step
    variance: 0.1,        // damage varies by plus or minus 10%
    crit: 0.05,
    critMult: 1.8,
    enrageAfter: 25,      // after this many seconds everyone hits harder...
    enrageStep: 0.08,     // ...by this much more every second, so fights always end
    maxSeconds: 120,
    recover: 0.15         // health everyone regains each day, in the team or not. The fallen restart with only this
  },
  speeds: [1, 2, 3],
  autoDelayMs: 900,

  // ---- The tower: shoots all fight long, and is attacked only after every defender falls ----
  tower: { hp: 380, atk: 14, iv: 1.6 },

  // ---- Challengers ----
  enemyScale: { hp: 0.62, atk: 0.5, hpGrowth: 1.14, atkGrowth: 1.105, bossHp: 2.0, bossAtk: 1.2, bossEvery: 10 },
  enemyCount: [[1, 2], [3, 3], [12, 4], [28, 5]],   // [from day, number of challengers]
  // kind = what they are. names = picked at random. front = can stand first and take the hits. tip = shown in the guide
  enemies: {
    knight:  { kind: 'Knight',   from: 1,  front: true, hp: 130, atk: 9,  iv: 1.5, names: ['Sir Brag', 'Sir Loin', 'Dame Clank'],     skill: { name: 'Big Shield', type: 'guard',  p: 0.15, cd: 7 }, tip: 'Tough and slow. Draws your attacks away from the others.' },
    thief:   { kind: 'Thief',    from: 1,  hp: 75,  atk: 10, iv: 1.0, names: ['Pocket', 'Slick', 'Oops'],             skill: { name: 'Yoink',       type: 'strike', p: 2.0,  cd: 6 }, tip: 'Weak, but hits your front defender hard.' },
    mage:    { kind: 'Mage',     from: 3,  hp: 65,  atk: 12, iv: 1.8, names: ['Fumblewick', 'Sparky', 'Whoopsa'],     skill: { name: 'Fireball?',   type: 'blast',  p: 0.7,  cd: 7 }, tip: 'Hurts your whole team. Healers and shields help.' },
    archer:  { kind: 'Archer',   from: 8,  hp: 70,  atk: 11, iv: 1.1, names: ['Missalot', 'Twang', 'Robyn Hat'],      skill: { name: 'Wild Shots',  type: 'flurry', p: 0.6,  cd: 7 }, tip: 'Hits defenders at random, even at the back.' },
    cleric:  { kind: 'Cleric',   from: 12, hp: 85,  atk: 7,  iv: 1.6, names: ['Band-Aid', 'Sister Hush', 'Ouchless'], skill: { name: 'Kiss Better', type: 'heal',   p: 4.0,  cd: 6 }, tip: 'Heals the others. Win quickly with heavy hits.' },
    bard:    { kind: 'Bard',     from: 16, hp: 80,  atk: 8,  iv: 1.5, names: ['Off-Key', 'Lute Skye', 'Encore'],      skill: { name: 'Bad Song',    type: 'rally',  p: 0.30, cd: 8 }, tip: 'Makes the others hit harder for a few seconds.' },
    monk:    { kind: 'Monk',     from: 19, front: true, hp: 150, atk: 10, iv: 1.1, names: ['Om Nom', 'Calm Carl', 'Zen Zoe'],  skill: { name: 'Deep Breath', type: 'regen',  p: 0.12, cd: 7 }, tip: 'Heals over and over. Needs steady damage.' },
    hexer:   { kind: 'Hexer',    from: 23, hp: 80,  atk: 12, iv: 1.6, names: ['Grumbella', 'Jinx Ed', 'Wartina'],     skill: { name: 'Rude Curse',  type: 'weaken', p: 0.30, cd: 7 }, tip: 'Weakens your strongest defender. Spread your damage.' },
    ninja:   { kind: 'Ninja',    from: 27, hp: 75,  atk: 12, iv: 0.9, names: ['Not Here', 'Shhh', 'Tip Toe'],         skill: { name: 'Sneaky Jab',  type: 'sneak',  p: 1.6,  cd: 6 }, tip: 'Hunts your most badly hurt defender.' },
    paladin: { kind: 'Paladin',  from: 33, front: true, hp: 145, atk: 9,  iv: 1.6, names: ['Sir Shiny', 'Goldie', 'Dame Beam'], skill: { name: 'Group Hug',   type: 'shield', p: 2.2,  cd: 8 }, tip: 'Shields the whole group.' },
    frost:   { kind: 'Ice Mage', from: 38, hp: 80,  atk: 12, iv: 1.7, names: ['Brrrenda', 'Snow Joke', 'Chilly'],     skill: { name: 'Cold Snap',   type: 'stun',   p: 1.2,  cd: 8 }, tip: 'Freezes your front defender for 2 seconds.' }
  },
  // Bosses take turns: day 10 is the first, day 20 the second, and so on, then around again.
  bosses: {
    boss:    { name: 'Captain Glory',   hp: 130, atk: 11, iv: 1.4, skill: { name: 'Glory Pose',    type: 'blast',  p: 0.8,  cd: 6 }, tip: 'Hits everyone at once.' },
    bulwark: { name: 'Baron Bulwark',   hp: 150, atk: 10, iv: 1.6, skill: { name: 'Wall of Me',    type: 'guard',  p: 0.12, cd: 7 }, tip: 'Very tough, with a big shield.' },
    dazzle:  { name: 'Duchess Dazzle',  hp: 120, atk: 11, iv: 1.3, skill: { name: 'Look at Me',    type: 'stun',   p: 1.4,  cd: 7 }, tip: 'Freezes your front defender.' },
    boom:    { name: 'Professor Boom',  hp: 115, atk: 13, iv: 1.6, skill: { name: 'Oh No',         type: 'blast',  p: 1.1,  cd: 7 }, tip: 'Huge explosions. Bring shields or healing.' }
  },

  // ---- Gacha ----
  gacha: {
    cost: 10,
    rates: [0.60, 0.28, 0.10, 0.02],      // common, rare, epic, legendary
    pityAt: 20,                           // an epic or better at least once every 20 pulls
    copySkill: 0.25,                      // each duplicate: skill +25%
    copyStats: 0.12                       // each duplicate: health and damage +12%
  },
  rarities: ['Common', 'Rare', 'Epic', 'Legendary'],

  // ---- Characters. iv = seconds between attacks ----
  characters: {
    gloop:  { name: 'Gloop',  kind: 'Slime girl',     r: 0, hp: 150, atk: 8,  iv: 1.4, skill: { name: 'Jelly Wall',   type: 'guard',  p: 0.22, cd: 7 } },
    rattle: { name: 'Rattle', kind: 'Skeleton boy',   r: 0, hp: 95,  atk: 13, iv: 1.2, skill: { name: 'Bonk',         type: 'strike', p: 2.4,  cd: 5 } },
    ember:  { name: 'Ember',  kind: 'Dragon kid',     r: 0, hp: 90,  atk: 11, iv: 1.5, skill: { name: 'Hot Breath',   type: 'blast',  p: 1.0,  cd: 6 } },
    mossy:  { name: 'Mossy',  kind: 'Mushroom kid',   r: 0, hp: 100, atk: 9,  iv: 1.6, skill: { name: 'Nap Spores',   type: 'heal',   p: 2.6,  cd: 5 } },
    wisp:   { name: 'Wisp',   kind: 'Ghost girl',     r: 0, hp: 80,  atk: 12, iv: 1.3, skill: { name: 'Boo!',         type: 'weaken', p: 0.35, cd: 6 } },
    fang:   { name: 'Fang',   kind: 'Wolf boy',       r: 1, hp: 120, atk: 14, iv: 0.9, skill: { name: 'Zoomies',      type: 'flurry', p: 0.9,  cd: 6 } },
    stitch: { name: 'Stitch', kind: 'Zombie girl',    r: 1, hp: 190, atk: 11, iv: 1.6, skill: { name: 'Patch Up',     type: 'regen',  p: 0.22, cd: 7 } },
    coral:  { name: 'Coral',  kind: 'Mermaid',        r: 1, hp: 120, atk: 13, iv: 1.5, skill: { name: 'Bubble Wrap',  type: 'shield', p: 1.6,  cd: 7 } },
    vesper: { name: 'Vesper', kind: 'Vampire',        r: 2, hp: 160, atk: 19, iv: 1.2, skill: { name: 'Midnight Sip', type: 'drain',  p: 2.6,  cd: 5 } },
    sylla:  { name: 'Sylla',  kind: 'Gorgon girl',    r: 2, hp: 150, atk: 17, iv: 1.4, skill: { name: 'Rude Stare',   type: 'stun',   p: 1.8,  cd: 6 } },
    morrow: { name: 'Morrow', kind: 'Little lich',    r: 3, hp: 200, atk: 23, iv: 1.4, skill: { name: 'Rise and Shine', type: 'rally', p: 0.5,  cd: 8 } },
    volta:  { name: 'Volta',  kind: 'Storm ogre kid', r: 3, hp: 220, atk: 25, iv: 1.3, skill: { name: 'Big Thunder',  type: 'storm',  p: 1.5,  cd: 7 } }
  },

  // A normal strength for each skill. Only used to compare defenders for the Best team button.
  skillTypical: { guard: 0.22, strike: 2.4, blast: 1.0, heal: 2.6, weaken: 0.35, flurry: 0.9, regen: 0.22, shield: 1.6, drain: 2.6, stun: 1.8, rally: 0.5, storm: 1.5 },

  skillText: {
    guard:  'Gains a shield worth {p%} of max health and draws attacks.',
    strike: 'Hits one challenger for {p%} damage.',
    blast:  'Hits every challenger for {p%} damage.',
    heal:   'Heals the weakest friend for {p%} of damage.',
    weaken: 'Lowers the strongest challenger\'s damage by {p%} for 4 seconds.',
    flurry: 'Four quick hits for {p%} damage each.',
    regen:  'Heals itself for {p%} of max health.',
    shield: 'Shields every friend for {p%} of damage.',
    drain:  'Hits for {p%} damage and heals itself by the same amount.',
    stun:   'Hits for {p%} damage and freezes the target for 2 seconds.',
    rally:  'Everyone deals {p%} more damage for 5 seconds.',
    storm:  'Hits everyone for {p%} damage and freezes them for 1 second.',
    sneak:  'Hits the most badly hurt enemy for {p%} damage.'
  }
};

/* ================= Phase 3: days, gear, items, wheel, gems ================= */

// Prices below marked "x" are multiples of one day's basic gold, so they keep up with progress.
CFG.days = {        // note: effects last a number of battles, not calendar days
  onlyBattlesUntil: 3,
  fixed: { 4: 'event', 7: 'shop' },            // so new players meet each type early
  chance: { battle: 0.60, event: 0.25, shop: 0.15 },
  quietDayGold: 0.5                            // share of a day's gold paid on event and shop days
};


// ---- Weapons. Bonuses are shares: 0.15 = +15% ----
CFG.weaponTypes = { blade: '🗡️', hammer: '🔨', staff: '✨', claw: '🐾', bow: '🏹' };
CFG.offTypePower = 0.7;
CFG.weapons = {
  butterknife: { name: 'Brave Butter Knife', type: 'blade',  r: 0, atk: 0.18 },
  ladle:       { name: 'Iron Ladle',         type: 'hammer', r: 0, atk: 0.08, hp: 0.15 },
  twig:        { name: 'Important Twig',     type: 'staff',  r: 0, atk: 0.08, skill: 0.18 },
  mittens:     { name: 'Scratchy Mittens',   type: 'claw',   r: 0, atk: 0.08, speed: 0.12 },
  slingbow:    { name: 'Bendy Bow',          type: 'bow',    r: 0, atk: 0.10, crit: 0.08 },
  moonblade:   { name: 'Moonlit Blade',      type: 'blade',  r: 1, atk: 0.40 },
  gong:        { name: 'Dinner Gong',        type: 'hammer', r: 1, atk: 0.15, hp: 0.35 },
  lantern:     { name: 'Firefly Staff',      type: 'staff',  r: 1, atk: 0.15, skill: 0.40 },
  wolfclaws:   { name: 'Midnight Claws',     type: 'claw',   r: 1, atk: 0.18, speed: 0.25 },
  starbow:     { name: 'Falling Star Bow',   type: 'bow',    r: 1, atk: 0.22, crit: 0.20 },
  kingslicer:  { name: 'Crown Slicer',       type: 'blade',  r: 2, atk: 0.75, crit: 0.10 },
  worldbell:   { name: 'The Last Bell',      type: 'hammer', r: 2, atk: 0.35, hp: 0.70 },
  dreamstaff:  { name: 'Dreamweaver',        type: 'staff',  r: 2, atk: 0.35, skill: 0.75 }
};
// First type listed is the preferred one (100%). Any others work at offTypePower.
(function () {
  var uses = {
    gloop: ['hammer', 'staff'], rattle: ['blade', 'hammer'], ember: ['claw', 'staff'], mossy: ['staff', 'hammer'],
    wisp: ['staff', 'bow'], fang: ['claw', 'blade'], stitch: ['hammer', 'claw'], coral: ['bow', 'staff'],
    vesper: ['blade', 'claw'], sylla: ['bow', 'blade'], morrow: ['staff', 'blade'], volta: ['hammer', 'bow']
  };
  Object.keys(uses).forEach(function (id) { CFG.characters[id].uses = uses[id]; });
})();

// ---- Artifacts. Only one can be active ----
CFG.artifacts = {
  crown:   { name: 'Hollow Crown',     icon: '👑', text: '+25% damage for everyone',             atk: 0.25 },
  hearth:  { name: 'Everwarm Hearth',  icon: '🔥', text: '+30% health for everyone',             hp: 0.30 },
  skull:   { name: 'Gilded Skull',     icon: '💀', text: '+60% gold',                            gold: 0.60 },
  glass:   { name: 'Hasty Hourglass',  icon: '⏳', text: 'Skills charge 30% faster',             haste: 0.30 },
  thorns:  { name: 'Thorn Banner',     icon: '🌹', text: 'Attackers take back 20% of damage',    reflect: 0.20 },
  moon:    { name: 'Moon Lantern',     icon: '🏮', text: 'Everyone regains 15% more health each day', recover: 0.15 },
  dice:    { name: 'Friendly Dice',    icon: '🎲', text: 'Good events are more common',          lucky: 1 },
  jar:     { name: 'Soul Jar',         icon: '🏺', text: '+20% bonus Souls if held when you reset', souls: 0.20 }
};
CFG.artifactScrapX = 2;      // gold for turning down an artifact

// ---- Items ----
CFG.items = {
  heal:    { name: 'Warm Soup',       icon: '🍲', text: 'Everyone recovers 60% health now', heal: 0.60, priceX: 1.0 },
  revive:  { name: 'Spare Feather',   icon: '🕊️', text: 'First defender to fall next battle gets back up at half health', revive: 0.5, priceX: 1.8 },
  rage:    { name: 'Grumpy Juice',    icon: '🍹', text: '+40% damage for 2 battles',  priceX: 1.8, buff: { name: 'Grumpy',  stat: 'atk',  amt: 0.40, days: 2 } },
  tough:   { name: 'Rock Candy',      icon: '🍬', text: '+40% health for 2 battles',  priceX: 1.8, buff: { name: 'Rock Solid', stat: 'hp', amt: 0.40, days: 2 } },
  greed:   { name: 'Shiny Cookie',    icon: '🍪', text: '+80% gold for 3 battles',    priceX: 1.5, buff: { name: 'Shiny',   stat: 'gold', amt: 0.80, days: 3 } }
};

// ---- Shop days ----
CFG.shop = { items: 3, weaponX: [2.5, 6, 14], artifactX: 7 };

// ---- Events. priceX = gold price, hurt = health price ----
CFG.eventChance = { good: 0.40, bad: 0.30, neutral: 0.30 };
CFG.eventChanceLucky = { good: 0.62, bad: 0.13, neutral: 0.25 };
CFG.events = {
  picnic:   { kind: 'good', icon: '🧺', title: 'Abandoned picnic', text: 'The heroes ran off and left their lunch.', effects: [{ do: 'heal', x: 1 }, { do: 'item' }] },
  purse:    { kind: 'good', icon: '👛', title: 'Dropped purse', text: 'A hero dropped a purse while running away.', effects: [{ do: 'gold', x: 2.5 }] },
  fans:     { kind: 'good', icon: '📣', title: 'Fan club visit', text: 'Your fans cheer very loudly.', effects: [{ do: 'buff', name: 'Cheered', stat: 'atk', amt: 0.30, days: 3 }] },
  applicant:{ kind: 'good', icon: '📜', title: 'Job applicant', text: 'Someone knocks and asks to join the dungeon.', effects: [{ do: 'pull' }] },
  smith:    { kind: 'good', icon: '⚒️', title: 'Friendly smith', text: 'A travelling smith leaves you a gift.', effects: [{ do: 'weapon' }] },
  nap:      { kind: 'good', icon: '😴', title: 'A quiet day', text: 'No heroes today. Everyone sleeps in.', effects: [{ do: 'heal', x: 1 }, { do: 'buff', name: 'Well Rested', stat: 'hp', amt: 0.25, days: 3 }] },
  cold:     { kind: 'bad', icon: '🤧', title: 'Dungeon sniffles', text: 'A cold goes around the tower.', effects: [{ do: 'hurt', x: 0.35 }] },
  homesick: { kind: 'bad', icon: '🧳', title: 'Homesick', text: 'One defender goes home to visit family.', effects: [{ do: 'disable', days: 2 }] },
  tax:      { kind: 'bad', icon: '🧾', title: 'Tower tax', text: 'The tax collector found your tower.', effects: [{ do: 'loseGold', x: 0.30 }] },
  leak:     { kind: 'bad', icon: '💧', title: 'Leaky roof', text: 'Nobody slept well under the drips.', effects: [{ do: 'buff', name: 'Soggy', stat: 'atk', amt: -0.20, days: 2 }] },
  prank:    { kind: 'bad', icon: '🤡', title: 'Hero prank', text: 'Heroes swapped your armour for paper.', effects: [{ do: 'buff', name: 'Paper Armour', stat: 'hp', amt: -0.20, days: 2 }] },
  recruiter:{ kind: 'neutral', icon: '🕴️', title: 'Monster recruiter', text: 'A recruiter offers to introduce someone new.', choices: [{ label: 'Pay for an introduction', priceX: 2, effects: [{ do: 'pull' }] }] },
  fountain: { kind: 'neutral', icon: '⛲', title: 'Strange fountain', text: 'It glows and asks for a little energy.', choices: [{ label: 'Give 30% health for a weapon', hurt: 0.30, effects: [{ do: 'weapon' }] }, { label: 'Give 30% health for 2 items', hurt: 0.30, effects: [{ do: 'item' }, { do: 'item' }] }] },
  gambler:  { kind: 'neutral', icon: '🃏', title: 'Card shark', text: 'Double or nothing?', choices: [{ label: 'Play a round', priceX: 1.5, effects: [{ do: 'gamble', x: 3.2 }] }] },
  relic:    { kind: 'neutral', icon: '📦', title: 'Mystery crate', text: 'Something inside is humming.', choices: [{ label: 'Buy the crate', priceX: 5, effects: [{ do: 'artifact' }] }] }
};

// ---- Gear gacha (same price as characters) ----
CFG.gearGacha = { artifact: 0.08, weaponRates: [0.62, 0.28, 0.10] };

// ---- Lucky wheel ----
CFG.wheel = {
  unlockDay: 15, costX: 1.0, spinGrowth: 1.35,      // each extra spin on the same day costs more
  maxLevel: 5, upgradeX: 6, upgradeGrowth: 1.8,
  goodPerLevel: 0.20, badPerLevel: 0.15,
  slices: [
    { icon: '<i class="g"></i>', name: 'Big gold',   w: 10, good: true,  effect: { do: 'gold', x: 4 } },
    { icon: '💧',  name: 'Debuff',    w: 13, good: false, effect: { do: 'buff', name: 'Dizzy', stat: 'atk', amt: -0.15, days: 2 } },
    { icon: '🧪',  name: 'Item',      w: 20, good: true,  effect: { do: 'item' } },
    { icon: '💸',  name: 'Lost gold', w: 13, good: false, effect: { do: 'loseGold', x: 0.15 } },
    { icon: '🗡️', name: 'Weapon',    w: 11, good: true,  effect: { do: 'weapon' } },
    { icon: '💪',  name: 'Buff',      w: 20, good: true,  effect: { do: 'buff', name: 'Lucky', stat: 'atk', amt: 0.25, days: 2 } },
    { icon: '👥',  name: 'Defender',  w: 8,  good: true,  effect: { do: 'pull' } },
    { icon: '👑',  name: 'Artifact',  w: 5,  good: true,  effect: { do: 'artifact' } }
  ]
};

// ---- Gems ----
CFG.gacha.gemCost = 10;
CFG.boosts = {
  goldrush: { name: 'Gold Rush',  icon: '🌟', gems: 30, text: 'Double gold until you reset',  gold: 1.0 },
  drums:    { name: 'War Drums',  icon: '🥁', gems: 30, text: '+25% damage until you reset',  atk: 0.25 }
};
CFG.skins = {
  gloopGrape:  { id: 'gloopGrape',  who: 'gloop',  name: 'Grape Jelly',  gems: 40, look: { hair: '#a678e8', skin: '#e6d4ff', eye: '#4a2580', cloth: '#7d4fc4', acc: '#cdaaff' } },
  rattleGold:  { id: 'rattleGold',  who: 'rattle', name: 'Party Bones',  gems: 40, look: { hair: '#f2709c', cloth: '#2fa39a', acc: '#ffe28a' } },
  emberFrost:  { id: 'emberFrost',  who: 'ember',  name: 'Frostling',    gems: 40, look: { hair: '#7cc7f2', skin: '#e8f3ff', eye: '#1f4fa0', cloth: '#3d6cb8', acc: '#d8f4ff' } },
  vesperDay:   { id: 'vesperDay',   who: 'vesper', name: 'Beach Day',    gems: 60, look: { hair: '#f7e08c', skin: '#ffe0c4', eye: '#c2213f', cloth: '#3fb8c9', acc: '#ff8f6b' } }
};

// ---- Achievements: the free way to earn Gems ----
CFG.goals = [
  { id: 'day5',    text: 'Survive Day 5',               stat: 'bestDay', n: 5,   gems: 10 },
  { id: 'day10',   text: 'Survive Day 10',              stat: 'bestDay', n: 10,  gems: 10 },
  { id: 'day20',   text: 'Survive Day 20',              stat: 'bestDay', n: 20,  gems: 20 },
  { id: 'day30',   text: 'Survive Day 30',              stat: 'bestDay', n: 30,  gems: 20 },
  { id: 'day50',   text: 'Survive Day 50',              stat: 'bestDay', n: 50,  gems: 40 },
  { id: 'day75',   text: 'Survive Day 75',              stat: 'bestDay', n: 75,  gems: 50 },
  { id: 'day100',  text: 'Survive Day 100',             stat: 'bestDay', n: 100, gems: 80 },
  { id: 'reset1',  text: 'Reset once after Day 10',     stat: 'goodResets', n: 1,  gems: 10 },
  { id: 'reset10', text: 'Reset 10 times after Day 10', stat: 'goodResets', n: 10, gems: 30 },
  { id: 'win50',   text: 'Win 50 battles',              stat: 'wins',    n: 50,  gems: 15 },
  { id: 'win500',  text: 'Win 500 battles',             stat: 'wins',    n: 500, gems: 40 },
  { id: 'album6',  text: 'Discover 6 defenders',        stat: 'found',   n: 6,   gems: 10 },
  { id: 'album12', text: 'Discover all 12 defenders',   stat: 'found',   n: 12,  gems: 60 },
  { id: 'spin10',  text: 'Spin the lucky wheel 10 times', stat: 'spins', n: 10,  gems: 15 }
];
