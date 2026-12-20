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
    cook:    { kind: 'Cook',     from: 6,  hp: 90,  atk: 9,  iv: 1.5, names: ['Bernie', 'Salty Sue', 'Chef Oops'], skill: { name: 'Bad Soup',    type: 'poison', p: 0.45, cd: 7 }, tip: 'Poisons one defender at a time. Shields do not stop poison.' },
    archer:  { kind: 'Archer',   from: 8,  hp: 70,  atk: 11, iv: 1.1, names: ['Missalot', 'Twang', 'Robyn Hat'],      skill: { name: 'Wild Shots',  type: 'flurry', p: 0.6,  cd: 7 }, tip: 'Hits defenders at random, even at the back.' },
    juggler: { kind: 'Juggler',  from: 10, hp: 80,  atk: 9,  iv: 1.2, names: ['Fumbles', 'Droppo', 'Whee'],     skill: { name: 'Catch This!', type: 'mark',   p: 0.30, cd: 8 }, tip: 'Curses your front defender, so every hit on them hurts more.' },
    cleric:  { kind: 'Cleric',   from: 12, hp: 85,  atk: 7,  iv: 1.6, names: ['Band-Aid', 'Sister Hush', 'Ouchless'], skill: { name: 'Kiss Better', type: 'heal',   p: 4.0,  cd: 6 }, tip: 'Heals the others. Win quickly with heavy hits.' },
    gladiator:{ kind: 'Gladiator', from: 14, front: true, hp: 140, atk: 9, iv: 1.5, names: ['Minimus', 'Ouchius', 'Flexa'], skill: { name: 'Pointy Armour', type: 'spikes', p: 0.35, cd: 8 }, tip: 'Hurts whoever hits them while the spikes are out.' },
    bard:    { kind: 'Bard',     from: 16, hp: 80,  atk: 8,  iv: 1.5, names: ['Off-Key', 'Lute Skye', 'Encore'],      skill: { name: 'Bad Song',    type: 'rally',  p: 0.30, cd: 8 }, tip: 'Makes the others hit harder for a few seconds.' },
    monk:    { kind: 'Monk',     from: 19, front: true, hp: 150, atk: 10, iv: 1.1, names: ['Om Nom', 'Calm Carl', 'Zen Zoe'],  skill: { name: 'Deep Breath', type: 'regen',  p: 0.12, cd: 7 }, tip: 'Heals over and over. Needs steady damage.' },
    lawyer:  { kind: 'Lawyer',   from: 21, hp: 85,  atk: 10, iv: 1.5, names: ['Sue Yu', 'Fine Print', 'Al Ibi'],      skill: { name: 'Objection!',  type: 'hush',   p: 1.1,  cd: 8 }, tip: 'Interrupts the defender whose skill is almost ready.' },
    hexer:   { kind: 'Hexer',    from: 23, hp: 80,  atk: 12, iv: 1.6, names: ['Grumbella', 'Jinx Ed', 'Wartina'],     skill: { name: 'Rude Curse',  type: 'weaken', p: 0.30, cd: 7 }, tip: 'Weakens your strongest defender. Spread your damage.' },
    ninja:   { kind: 'Ninja',    from: 27, hp: 75,  atk: 12, iv: 0.9, names: ['Not Here', 'Shhh', 'Tip Toe'],         skill: { name: 'Sneaky Jab',  type: 'sneak',  p: 1.6,  cd: 6 }, tip: 'Hunts your most badly hurt defender.' },
    druid:   { kind: 'Druid',    from: 30, hp: 95,  atk: 8,  iv: 1.6, names: ['Twiggy', 'Leafy', 'Barkley'],  skill: { name: 'Group Nap',   type: 'mend',   p: 2.0,  cd: 7 }, tip: 'Heals the whole group a little. Defeat them early.' },
    paladin: { kind: 'Paladin',  from: 33, front: true, hp: 145, atk: 9,  iv: 1.6, names: ['Sir Shiny', 'Goldie', 'Dame Beam'], skill: { name: 'Group Hug',   type: 'shield', p: 2.2,  cd: 8 }, tip: 'Shields the whole group.' },
    barbarian:{ kind: 'Barbarian', from: 35, front: true, hp: 150, atk: 11, iv: 1.4, names: ['Grug', 'Loud Linda', 'Smashley'], skill: { name: 'Finish Them', type: 'execute', p: 1.3, cd: 7 }, tip: 'Hits badly hurt defenders twice as hard. Keep everyone healthy.' },
    frost:   { kind: 'Ice Mage', from: 38, hp: 80,  atk: 12, iv: 1.7, names: ['Brrrenda', 'Snow Joke', 'Chilly'],     skill: { name: 'Cold Snap',   type: 'stun',   p: 1.2,  cd: 8 }, tip: 'Freezes your front defender for 2 seconds.' },
    timekeeper:{ kind: 'Timekeeper', from: 42, hp: 85, atk: 10, iv: 1.5, names: ['Early Earl', 'Tick Tock', 'Minnie'], skill: { name: 'Hurry Up!',   type: 'pep',    p: 0.25, cd: 8 }, tip: 'Makes everyone else\'s skills ready sooner.' }
  },
  // Bosses take turns: day 10 is the first, day 20 the second, and so on, then around again.
  bosses: {
    boss:    { name: 'Captain Glory',   hp: 130, atk: 11, iv: 1.4, skill: { name: 'Glory Pose',    type: 'blast',  p: 0.8,  cd: 6 }, tip: 'Hits everyone at once.' },
    chef:    { name: 'Chef Disaster', hp: 130, atk: 11, iv: 1.5, skill: { name: 'Daily Special', type: 'ink',  p: 0.22, cd: 7 }, tip: 'Poisons your whole team. Bring healing, because shields will not help.' },
    bulwark: { name: 'Baron Bulwark',   hp: 150, atk: 10, iv: 1.6, skill: { name: 'Wall of Me',    type: 'guard',  p: 0.12, cd: 7 }, tip: 'Very tough, with a big shield.' },
    judge:   { name: 'Judge Grumble',   hp: 135, atk: 12, iv: 1.5, skill: { name: 'Order! Order!', type: 'hush',   p: 1.6,  cd: 5 }, tip: 'Interrupts skills again and again. Normal attacks matter here.' },
    dazzle:  { name: 'Duchess Dazzle',  hp: 120, atk: 11, iv: 1.3, skill: { name: 'Look at Me',    type: 'stun',   p: 1.4,  cd: 7 }, tip: 'Freezes your front defender.' },
    trophy:  { name: 'King Trophy', hp: 140, atk: 10, iv: 1.4, skill: { name: 'Everyone Wins', type: 'mend', p: 2.6,  cd: 6 }, tip: 'Heals the whole group. Defeat the helpers first, or hit very hard.' },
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
    nettle: { name: 'Nettle', kind: 'Plant girl',     r: 0, hp: 95,  atk: 11, iv: 1.4, skill: { name: 'Itchy Pollen', type: 'poison', p: 0.60, cd: 6 } },
    pebble: { name: 'Pebble', kind: 'Rock golem kid', r: 0, hp: 160, atk: 8,  iv: 1.6, skill: { name: 'Pointy Pose',  type: 'spikes', p: 0.60, cd: 7 } },
    fang:   { name: 'Fang',   kind: 'Wolf boy',       r: 1, hp: 120, atk: 14, iv: 0.9, skill: { name: 'Zoomies',      type: 'flurry', p: 0.9,  cd: 6 } },
    stitch: { name: 'Stitch', kind: 'Zombie girl',    r: 1, hp: 190, atk: 11, iv: 1.6, skill: { name: 'Patch Up',     type: 'regen',  p: 0.22, cd: 7 } },
    coral:  { name: 'Coral',  kind: 'Mermaid',        r: 1, hp: 120, atk: 13, iv: 1.5, skill: { name: 'Bubble Wrap',  type: 'shield', p: 1.6,  cd: 7 } },
    mitzi:  { name: 'Mitzi',  kind: 'Black cat girl', r: 1, hp: 115, atk: 15, iv: 1.1, skill: { name: 'Bad Luck',     type: 'mark',   p: 0.40, cd: 6 } },
    honey:  { name: 'Honey',  kind: 'Bee girl',       r: 1, hp: 130, atk: 12, iv: 1.4, skill: { name: 'Honey Drip',   type: 'mend',   p: 1.5,  cd: 6 } },
    dusty:  { name: 'Dusty',  kind: 'Mummy kid',      r: 1, hp: 150, atk: 13, iv: 1.5, skill: { name: 'Shush!',       type: 'hush',   p: 2.0,  cd: 5 } },
    vesper: { name: 'Vesper', kind: 'Vampire',        r: 2, hp: 160, atk: 19, iv: 1.2, skill: { name: 'Midnight Sip', type: 'drain',  p: 2.6,  cd: 5 } },
    sylla:  { name: 'Sylla',  kind: 'Gorgon girl',    r: 2, hp: 150, atk: 17, iv: 1.4, skill: { name: 'Rude Stare',   type: 'stun',   p: 1.8,  cd: 6 } },
    tango:  { name: 'Tango',  kind: 'Imp kid',        r: 2, hp: 140, atk: 21, iv: 1.1, skill: { name: 'Last Laugh',   type: 'execute', p: 1.9, cd: 5 } },
    lumi:   { name: 'Lumi',   kind: 'Moth girl',      r: 2, hp: 155, atk: 17, iv: 1.3, skill: { name: 'Lamp Time',    type: 'pep',    p: 0.30, cd: 7 } },
    morrow: { name: 'Morrow', kind: 'Little lich',    r: 3, hp: 200, atk: 23, iv: 1.4, skill: { name: 'Rise and Shine', type: 'rally', p: 0.5,  cd: 8 } },
    volta:  { name: 'Volta',  kind: 'Storm ogre kid', r: 3, hp: 220, atk: 25, iv: 1.3, skill: { name: 'Big Thunder',  type: 'storm',  p: 1.5,  cd: 7 } },
    oona:   { name: 'Oona',   kind: 'Little kraken',  r: 3, hp: 210, atk: 24, iv: 1.4, skill: { name: 'Inky Mess',    type: 'ink',    p: 0.50, cd: 7 } }
  },

  // A normal strength for each skill. Only used to compare defenders for the Best team button.
  skillTypical: { guard: 0.22, strike: 2.4, blast: 1.0, heal: 2.6, weaken: 0.35, flurry: 0.9, regen: 0.22, shield: 1.6, drain: 2.6, stun: 1.8, rally: 0.5, storm: 1.5,
    poison: 0.6, spikes: 0.6, mark: 0.4, mend: 1.5, hush: 2.0, execute: 1.9, pep: 0.30, ink: 0.50 },
  skillMax: { weaken: 0.8, pep: 0.6, mark: 1.5, spikes: 2 },      // the most these skills can reach with duplicates and weapons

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
    sneak:  'Hits the most badly hurt enemy for {p%} damage.',
    poison: 'Poisons one enemy for {p%} damage every second for 5 seconds. Shields do not stop it.',
    ink:    'Poisons every enemy for {p%} damage every second for 5 seconds. Shields do not stop it.',
    spikes: 'Draws attacks and gives back {p%} of the damage taken for 4 seconds.',
    mark:   'Curses the front enemy, who takes {p%} more damage for 5 seconds.',
    mend:   'Heals every friend for {p%} of damage.',
    hush:   'Hits the enemy whose skill is closest to ready for {p%} damage, and makes them start charging again.',
    execute: 'Hits the most badly hurt enemy for {p%} damage. Double if they are below 40% health.',
    pep:    'Charges the skills of all other friends by {p%}.'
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
CFG.weaponTypes = { blade: '🗡️', hammer: '🔨', staff: '✨', claw: '🐾', bow: '🏹', book: '📖', shield: '🛡️' };
CFG.offTypePower = 0.7;
CFG.weapons = {
  butterknife: { name: 'Brave Butter Knife', type: 'blade',  r: 0, atk: 0.18 },
  ladle:       { name: 'Iron Ladle',         type: 'hammer', r: 0, atk: 0.08, hp: 0.15 },
  twig:        { name: 'Important Twig',     type: 'staff',  r: 0, atk: 0.08, skill: 0.18 },
  mittens:     { name: 'Scratchy Mittens',   type: 'claw',   r: 0, atk: 0.08, speed: 0.12 },
  slingbow:    { name: 'Bendy Bow',          type: 'bow',    r: 0, atk: 0.10, crit: 0.08 },
  overdue:     { name: 'Overdue Book',       type: 'book',   r: 0, atk: 0.06, skill: 0.12, hp: 0.06 },
  potlid:      { name: 'Pot Lid',            type: 'shield', r: 0, hp: 0.12, guard: 0.10 },
  toothpick:   { name: 'Giant Toothpick',    type: 'blade',  r: 0, atk: 0.10, crit: 0.10 },
  squeaky:     { name: 'Squeaky Mallet',     type: 'hammer', r: 0, atk: 0.10, speed: 0.08 },
  moonblade:   { name: 'Moonlit Blade',      type: 'blade',  r: 1, atk: 0.40 },
  gong:        { name: 'Dinner Gong',        type: 'hammer', r: 1, atk: 0.15, hp: 0.35 },
  lantern:     { name: 'Firefly Staff',      type: 'staff',  r: 1, atk: 0.15, skill: 0.40 },
  wolfclaws:   { name: 'Midnight Claws',     type: 'claw',   r: 1, atk: 0.18, speed: 0.25 },
  starbow:     { name: 'Falling Star Bow',   type: 'bow',    r: 1, atk: 0.22, crit: 0.20 },
  cookbook:    { name: 'Cursed Cookbook',    type: 'book',   r: 1, atk: 0.18, skill: 0.22, leech: 0.05 },
  hedgehog:    { name: 'Hedgehog Shield',    type: 'shield', r: 1, hp: 0.28, thorns: 0.20 },
  thirsty:     { name: 'Thirsty Dagger',     type: 'blade',  r: 1, atk: 0.22, leech: 0.10 },
  umbrella:    { name: 'Rainy Day Umbrella', type: 'staff',  r: 1, atk: 0.12, skill: 0.18, guard: 0.15 },
  flytrap:     { name: 'Snappy Gloves',      type: 'claw',   r: 1, atk: 0.22, leech: 0.08 },
  kingslicer:  { name: 'Crown Slicer',       type: 'blade',  r: 2, atk: 0.75, crit: 0.10 },
  worldbell:   { name: 'The Last Bell',      type: 'hammer', r: 2, atk: 0.35, hp: 0.70 },
  dreamstaff:  { name: 'Dreamweaver',        type: 'staff',  r: 2, atk: 0.35, skill: 0.75 },
  stormclaws:  { name: 'Storm Talons',       type: 'claw',   r: 2, atk: 0.35, speed: 0.45 },
  cometbow:    { name: 'Comet Bow',          type: 'bow',    r: 2, atk: 0.50, crit: 0.30 },
  diary:       { name: 'Forbidden Diary',    type: 'book',   r: 2, atk: 0.40, skill: 0.45, leech: 0.08 },
  castledoor:  { name: 'Castle Door',        type: 'shield', r: 2, hp: 0.65, guard: 0.30, thorns: 0.15 },
  sandwich:    { name: 'Sword in the Sandwich', type: 'blade', r: 3, atk: 1.10, crit: 0.15, leech: 0.10 },
  bigbonk:     { name: 'The Big Bonk',       type: 'hammer', r: 3, atk: 0.65, hp: 1.00 },
  moonstick:   { name: 'Moon on a Stick',    type: 'staff',  r: 3, atk: 0.60, skill: 1.10 },
  nailclipper: { name: 'Dragon Nail Clippers', type: 'claw', r: 3, atk: 0.60, speed: 0.60, leech: 0.08 },
  maybebow:    { name: 'Bow of Maybe',       type: 'bow',    r: 3, atk: 0.75, crit: 0.50 },
  everything:  { name: 'Book of Everything', type: 'book',   r: 3, atk: 0.60, skill: 0.75, hp: 0.35 },
  lunchbox:    { name: 'Unbreakable Lunchbox', type: 'shield', r: 3, hp: 1.00, guard: 0.50, thorns: 0.25 }
};
// First type listed is the preferred one (100%). Any others work at offTypePower.
(function () {
  var uses = {
    gloop: ['hammer', 'staff', 'shield'], rattle: ['blade', 'hammer'], ember: ['claw', 'staff'], mossy: ['staff', 'hammer', 'book'],
    wisp: ['staff', 'bow'], fang: ['claw', 'blade'], stitch: ['hammer', 'claw', 'shield'], coral: ['bow', 'staff'],
    vesper: ['blade', 'claw'], sylla: ['bow', 'blade'], morrow: ['staff', 'blade', 'book'], volta: ['hammer', 'bow'],
    nettle: ['staff', 'book'], pebble: ['shield', 'hammer'], mitzi: ['claw', 'bow'], honey: ['staff', 'shield'],
    dusty: ['book', 'hammer'], tango: ['blade', 'claw'], lumi: ['book', 'staff'], oona: ['book', 'claw']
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
  jar:     { name: 'Soul Jar',         icon: '🏺', text: '+20% bonus Souls if held when you reset', souls: 0.20 },
  teacup:  { name: 'Vampire Teacup',   icon: '🍵', text: 'Attacks and skill hits heal for 10% of the damage', leech: 0.10 },
  teddy:   { name: 'Iron Teddy',       icon: '🧸', text: 'Everyone starts battles with a 20% shield', guard: 0.20 },
  clover:  { name: 'Four-Leaf Fork',   icon: '🍀', text: '+20% critical chance',                 crit: 0.20 },
  alarm:   { name: 'Loud Alarm Clock', icon: '⏰', text: 'Everyone attacks 25% faster',          speed: 0.25 },
  cloud:   { name: 'Gloomy Cloud',     icon: '🌧️', text: 'Challengers have 15% less health',    foeHp: 0.15 },
  flag:    { name: 'Castle Flag',      icon: '🚩', text: '+100% tower health and damage',        tower: 1.0 },
  coupon:  { name: 'Endless Coupon',   icon: '🎟️', text: 'Merchants charge 35% less',           discount: 0.35 },
  glitter: { name: 'Glitter Jar',      icon: '✨', text: 'Skills are 30% stronger',              skill: 0.30 }
};
CFG.artifactScrapX = 2;      // gold for turning down an artifact

// ---- Items ----
CFG.items = {
  heal:    { name: 'Warm Soup',       icon: '🍲', text: 'Everyone recovers 60% health now', heal: 0.60, priceX: 1.0 },
  revive:  { name: 'Spare Feather',   icon: '🕊️', text: 'First defender to fall next battle gets back up at half health', revive: 0.5, priceX: 1.8 },
  rage:    { name: 'Grumpy Juice',    icon: '🍹', text: '+40% damage for 2 battles',  priceX: 1.8, buff: { name: 'Grumpy',  stat: 'atk',  amt: 0.40, days: 2 } },
  tough:   { name: 'Rock Candy',      icon: '🍬', text: '+40% health for 2 battles',  priceX: 1.8, buff: { name: 'Rock Solid', stat: 'hp', amt: 0.40, days: 2 } },
  greed:   { name: 'Shiny Cookie',    icon: '🍪', text: '+80% gold for 3 battles',    priceX: 1.5, buff: { name: 'Shiny',   stat: 'gold', amt: 0.80, days: 3 } },
  plaster: { name: 'Sticky Plaster',  icon: '🩹', text: 'Fully heals your most badly hurt defender', healOne: 1, priceX: 0.6 },
  postcard:{ name: 'Come Home Card',  icon: '💌', text: 'Everyone who is away comes back now', recall: 1, priceX: 1.0 },
  soap:    { name: 'Fancy Soap',      icon: '🧼', text: 'Washes off every bad effect', cleanse: 1, priceX: 0.8 },
  ticket:  { name: 'Mystery Ticket',  icon: '🎫', text: 'Summons one defender for free', pull: 1, priceX: 2.5 },
  bean:    { name: 'Espresso Bean',   icon: '☕', text: 'Skills charge 40% faster for 2 battles', priceX: 1.6, buff: { name: 'Wide Awake', stat: 'haste', amt: 0.40, days: 2 } },
  sock:    { name: 'Lucky Sock',      icon: '🧦', text: '+25% critical chance for 2 battles', priceX: 1.6, buff: { name: 'Lucky Feet', stat: 'crit', amt: 0.25, days: 2 } },
  cactus:  { name: 'Cactus Jam',      icon: '🌵', text: 'Gives back 30% of damage taken for 2 battles', priceX: 1.4, buff: { name: 'Prickly', stat: 'reflect', amt: 0.30, days: 2 } },
  stink:   { name: 'Stink Bomb',      icon: '🦨', text: 'Challengers have 20% less health for 2 battles', priceX: 1.8, buff: { name: 'Smelly Hall', stat: 'foeHp', amt: 0.20, days: 2 } }
};

// ---- Shop days ----
CFG.shop = { items: 3, weaponX: [2.5, 6, 14, 28], artifactX: 7 };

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
  relic:    { kind: 'neutral', icon: '📦', title: 'Mystery crate', text: 'Something inside is humming.', choices: [{ label: 'Buy the crate', priceX: 5, effects: [{ do: 'artifact' }] }] },
  luggage:  { kind: 'good', icon: '🧳', title: 'Lost luggage', text: 'A tired hero left two bags by your door.', effects: [{ do: 'item' }, { do: 'item' }] },
  fanmail:  { kind: 'good', icon: '💌', title: 'Fan mail', text: 'A sweet letter, with some pocket money inside.', effects: [{ do: 'gold', x: 1.5 }, { do: 'buff', name: 'Loved', stat: 'hp', amt: 0.20, days: 3 }] },
  montage:  { kind: 'good', icon: '🥋', title: 'Training montage', text: 'Upbeat music plays. Everyone trains very hard.', effects: [{ do: 'buff', name: 'Trained', stat: 'crit', amt: 0.20, days: 3 }] },
  parade:   { kind: 'good', icon: '🎉', title: 'Tiny parade', text: 'The village throws you a very small parade.', effects: [{ do: 'buff', name: 'Excited', stat: 'haste', amt: 0.30, days: 3 }] },
  mice:     { kind: 'bad', icon: '🐭', title: 'Hungry mice', text: 'Something has been nibbling in the storeroom.', effects: [{ do: 'loseItem' }] },
  karaoke:  { kind: 'bad', icon: '🎤', title: 'All-night karaoke', text: 'The neighbours sang until sunrise.', effects: [{ do: 'buff', name: 'Sleepy', stat: 'haste', amt: -0.25, days: 2 }] },
  piefight: { kind: 'bad', icon: '🥧', title: 'Pie fight', text: 'It started with one pie. It did not end with one.', effects: [{ do: 'hurt', x: 0.20 }, { do: 'loseGold', x: 0.10 }] },
  sparring: { kind: 'neutral', icon: '🥊', title: 'Sparring partner', text: 'A retired hero offers a lesson. It will hurt.', choices: [{ label: 'Give 25% health for +35% damage', hurt: 0.25, effects: [{ do: 'buff', name: 'Sharpened', stat: 'atk', amt: 0.35, days: 3 }] }] },
  baker:    { kind: 'neutral', icon: '🥐', title: 'Midnight baker', text: 'Warm bread at a strange hour.', choices: [{ label: 'Breakfast that heals everyone', priceX: 1, effects: [{ do: 'heal', x: 1 }] }, { label: 'Goody bag with 2 items', priceX: 1.8, effects: [{ do: 'item' }, { do: 'item' }] }] },
  fortune:  { kind: 'neutral', icon: '🔮', title: 'Fortune teller', text: 'She sees something in your future. Probably something good.', choices: [{ label: 'Hear your fortune', priceX: 1, effects: [{ do: 'random', of: [{ do: 'gold', x: 2.5 }, { do: 'item' }, { do: 'weapon' }, { do: 'buff', name: 'Good Omen', stat: 'atk', amt: 0.30, days: 3 }, { do: 'buff', name: 'Bad Omen', stat: 'atk', amt: -0.15, days: 2 }] }] }] },
  hermit:   { kind: 'neutral', icon: '🏕️', title: 'Lonely hermit', text: 'A hermit knows someone who wants to join, but the walk is long.', choices: [{ label: 'Give 40% health to summon a defender', hurt: 0.40, effects: [{ do: 'pull' }] }] },
  yardsale: { kind: 'neutral', icon: '🪙', title: 'Yard sale', text: 'Everything must go, including the yard.', choices: [{ label: 'Buy a weapon', priceX: 2.5, effects: [{ do: 'weapon' }] }, { label: 'Buy an item', priceX: 0.9, effects: [{ do: 'item' }] }] }
};

// ---- Gear gacha (same price as characters) ----
CFG.gearGacha = { artifact: 0.08, weaponRates: [0.60, 0.28, 0.10, 0.02] };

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
  vesperDay:   { id: 'vesperDay',   who: 'vesper', name: 'Beach Day',    gems: 60, look: { hair: '#f7e08c', skin: '#ffe0c4', eye: '#c2213f', cloth: '#3fb8c9', acc: '#ff8f6b' } },
  mitziSnow:   { id: 'mitziSnow',   who: 'mitzi',  name: 'Snow Cat',     gems: 50, look: { hair: '#f4f6ff', skin: '#ffe9e2', eye: '#2f8fd0', cloth: '#9ab8e8', acc: '#ffc2d1' } },
  pebbleCrystal: { id: 'pebbleCrystal', who: 'pebble', name: 'Crystal Golem', gems: 40, look: { hair: '#b07cf0', skin: '#e9dcff', eye: '#5a1fa8', cloth: '#7a5ad0', acc: '#e0b8ff' } },
  oonaSunset:  { id: 'oonaSunset',  who: 'oona',   name: 'Sunset Kraken', gems: 60, look: { hair: '#ff8a5c', skin: '#ffe2c8', eye: '#a83268', cloth: '#d8506a', acc: '#ffb45c' } }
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
  { id: 'album12', text: 'Discover 12 defenders',       stat: 'found',   n: 12,  gems: 60 },
  { id: 'album20', text: 'Discover 20 defenders',       stat: 'found',   n: 20,  gems: 80 },
  { id: 'met10',   text: 'Meet 10 kinds of challenger', stat: 'met',     n: 10,  gems: 10 },
  { id: 'met18',   text: 'Meet 18 kinds of challenger', stat: 'met',     n: 18,  gems: 40 },
  { id: 'spin10',  text: 'Spin the lucky wheel 10 times', stat: 'spins', n: 10,  gems: 15 }
];
