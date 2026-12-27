/* Every number in the game lives here: prices, timings, stats and loot.
   Change numbers in this file to balance the game. No game logic belongs here. */
var CFG = {
  saveVersion: 1,
  title: 'Last Harbour',

  // ---- Start of a new game ----
  start: {
    store: { water: 3, food: 3, wood: 0, scrap: 2, cloth: 0, parts: 0, lockpick: 1, knife: 1, bandage: 1 },
    crew: ['mara', 'tomas', 'ivy'],
    stored: { rain: 1, net: 1, hook: 2 }   // already waiting in the machines, so the first tap gives something
  },

  // ---- Time rules ----
  maxAwayHours: 12,          // production while away stops counting after this long
  maxCatchUpDays: 7,         // at most this many missed daily meals are applied at once

  // ---- Stamina ----
  stamina: { max: 6, refillMinutes: 60 },

  // ---- Daily meal ----
  meal: { food: 1, water: 1, missDamage: 20, minHp: 1 },

  // ---- Health ----
  health: {
    max: 100,
    restPerHour: 4,          // healing on the boat
    medicRestBonus: 2,       // extra healing per hour for everyone while a Medic is aboard
    hurtBelow: 30,           // below this, a survivor cannot go scavenging
    failHp: 1                // health after a failed trip
  },

  // ---- Boat facilities ----
  // minutes = time to make one at level 1. Each level is faster by speedUp and stores storeUp more.
  facilities: {
    rain:    { name: 'Rain Catcher', icon: '💧', makes: 'water', minutes: 40, store: 4, text: 'Collects rain and cleans sea water.' },
    net:     { name: 'Fishing Net',  icon: '🐟', makes: 'food',  minutes: 50, store: 4, text: 'Catches fish and floating food crates.' },
    hook:    { name: 'Salvage Hook', icon: '⚓', makes: 'salvage', minutes: 30, store: 5, text: 'Pulls in wreckage floating past.' },
    lookout: { name: 'Lookout',      icon: '🔭', makes: 'survivor', minutes: 480, store: 1, text: 'Watches for other survivors.' }
  },
  facilityLevels: { max: 3, speedUp: 0.35, storeUp: 2, lookoutSpeedUp: 0.30 },
  upgradeCost: {
    rain:    [null, { wood: 4, scrap: 2 }, { wood: 6, scrap: 4, parts: 1 }],
    net:     [null, { wood: 3, cloth: 3 }, { wood: 5, cloth: 4, parts: 1 }],
    hook:    [null, { scrap: 4, wood: 2 }, { scrap: 6, wood: 3, parts: 2 }],
    lookout: [null, { wood: 5, cloth: 2 }, { wood: 7, cloth: 3, parts: 2 }]
  },
  // What the Salvage Hook pulls in: [item, weight]
  salvage: [['wood', 40], ['scrap', 35], ['cloth', 20], ['parts', 5]],

  // ---- Recruiting ----
  crewMax: 4,
  recruitCost: { food: 2, water: 2 },

  // ---- Items ----
  // kind: res = resource, weapon, tool, heal, ammo. stack = how many fit in one backpack slot
  items: {
    water:    { name: 'Water',    icon: '💧', kind: 'res',    stack: 5, kg: 1 },
    food:     { name: 'Food',     icon: '🥫', kind: 'res',    stack: 5, kg: 1 },
    wood:     { name: 'Wood',     icon: '🪵', kind: 'res',    stack: 5, kg: 2 },
    scrap:    { name: 'Scrap',    icon: '🔩', kind: 'res',    stack: 5, kg: 1.5 },
    cloth:    { name: 'Cloth',    icon: '🧵', kind: 'res',    stack: 5, kg: 0.5 },
    parts:    { name: 'Parts',    icon: '⚙️', kind: 'res',    stack: 5, kg: 1 },
    lockpick: { name: 'Lockpick', icon: '🗝️', kind: 'tool',   stack: 5, kg: 0.1, text: 'Opens a lock quietly. May break.' },
    bandage:  { name: 'Bandage',  icon: '🩹', kind: 'heal',   stack: 5, kg: 0.2, text: 'Heals 35 health.' },
    ammo:     { name: 'Ammo',     icon: '🔸', kind: 'ammo',   stack: 10, kg: 0.05, text: 'For the pistol.' },
    knife:    { name: 'Knife',    icon: '🔪', kind: 'weapon', stack: 1, kg: 0.5, text: 'Quiet. Triple damage on an enemy who has not seen you.' },
    crowbar:  { name: 'Crowbar',  icon: '🔧', kind: 'weapon', stack: 1, kg: 2.5, text: 'Pries locks open, loudly. A heavy weapon.' },
    pistol:   { name: 'Pistol',   icon: '🔫', kind: 'weapon', stack: 1, kg: 1, text: 'Hits anywhere in the room. Very loud. Uses ammo.' }
  },

  // ---- Weapons. noise: 0 quiet, 1 loud, 2 very loud. range in building units ----
  weapons: {
    fists:   { name: 'Fists',   dmg: 6,  iv: 0.8, range: 6, noise: 1 },
    knife:   { name: 'Knife',   dmg: 14, iv: 0.6, range: 6, noise: 0, sneakMult: 3 },
    crowbar: { name: 'Crowbar', dmg: 20, iv: 1.0, range: 7, noise: 1 },
    pistol:  { name: 'Pistol',  dmg: 45, iv: 1.2, range: 999, noise: 2, ammo: 'ammo' }
  },
  bandageHeal: 35,
  medicBandageMult: 2,

  // ---- Crafting at the workbench ----
  recipes: [
    { id: 'lockpick', makes: 'lockpick', n: 1, cost: { scrap: 2 } },
    { id: 'bandage',  makes: 'bandage',  n: 1, cost: { cloth: 2 } },
    { id: 'knife',    makes: 'knife',    n: 1, cost: { scrap: 2, wood: 1 } },
    { id: 'crowbar',  makes: 'crowbar',  n: 1, cost: { scrap: 3, parts: 1 } },
    { id: 'ammo',     makes: 'ammo',     n: 3, cost: { scrap: 2, parts: 1 } }
  ],

  // ---- Survivors. Stats go from 1 to 5 ----
  specs: {
    scout:    { name: 'Scout',    text: 'Enemies take 50% longer to notice them.', detectMult: 1.5 },
    brawler:  { name: 'Brawler',  text: '+50% melee damage and +2 backpack slots.', meleeMult: 1.5, bagBonus: 2 },
    tinkerer: { name: 'Tinkerer', text: 'Searches and picks locks 40% faster.', workMult: 0.6 },
    medic:    { name: 'Medic',    text: 'Bandages heal twice as much. The crew heals faster on the boat.' }
  },
  survivors: {
    mara:  { name: 'Mara',  spec: 'scout',    str: 2, stealth: 4, luck: 2, look: '#c9a66b' },
    tomas: { name: 'Tomas', spec: 'brawler',  str: 4, stealth: 1, luck: 2, look: '#8a9a7b' },
    ivy:   { name: 'Ivy',   spec: 'tinkerer', str: 1, stealth: 3, luck: 3, look: '#b07d8c' },
    ben:   { name: 'Ben',   spec: 'medic',    str: 2, stealth: 2, luck: 3, look: '#7b8fa6' },
    rosa:  { name: 'Rosa',  spec: 'scout',    str: 2, stealth: 3, luck: 4, look: '#a6927b' },
    otto:  { name: 'Otto',  spec: 'brawler',  str: 5, stealth: 1, luck: 1, look: '#9a7b6b' }
  },
  recruitOrder: ['ben', 'rosa', 'otto'],

  // ---- Scavenging ----
  scav: {
    walkSpeed: 16,           // building units per second (the building is 100 units wide)
    climbSeconds: 1.1,
    bagSlots: 6,             // plus 1 per strength point above 1, plus the Brawler bonus
    toolSlots: 2,
    warnSeconds: 30,
    detectBase: 1.3,         // seconds an enemy needs to notice you, at stealth 1
    detectPerStealth: 0.3,   // extra seconds per stealth point above 1
    loseTrackSeconds: 4,
    // Locks: a lockpick is kept after each use, but can break. Harder locks take longer and break picks more often.
    locks: {
      1: { name: 'Simple lock', pickSeconds: 2,   breakChance: 0.1,  prySeconds: 1.5 },
      2: { name: 'Sturdy lock', pickSeconds: 3,   breakChance: 0.25, prySeconds: 2 },
      3: { name: 'Heavy lock',  pickSeconds: 4.5, breakChance: 0.45, prySeconds: 3 }
    },
    // Weight: what a survivor can carry before slowing down
    carryKg: 8,              // plus carryPerStrength for each strength point
    carryPerStrength: 2,
    slowFrom: 0.5,           // no slowdown until this share of the limit
    slowestSpeed: 0.55,      // speed at the limit
    overloadSpeed: 0.4,      // speed above the limit (and no running)
    // Running: faster, but tiring and loud
    runSpeed: 1.75,          // times walking speed
    runMax: 100,
    runDrain: 24,            // per second, more when carrying a lot
    runRegen: 16,            // per second, after a short rest
    runRegenDelay: 0.8,
    runMinToStart: 15,
    runNoiseEvery: 0.45,     // seconds between footstep noises
    runNoiseRange: 30,       // units on the same floor
    runNoiseRangeOtherFloor: 12,
    doorSeconds: 0.35,       // to open or close a door
    noiseRangeOtherFloor: 35,
    luckExtraRoll: 0.08,     // chance per luck point of one extra loot roll
    // Camera zoom
    floorScreenShare: 0.62,  // one floor is this share of the screen height
    maxFloorPx: 260,         // but never taller than this many pixels
    buildingWidthFloors: 5.2 // the building is this many floor-heights wide
  },

  enemies: {
    dog:    { name: 'Stray dog',   hp: 30, dmg: 8,  iv: 0.8, speed: 22, detect: 0.9, range: 5, guard: true, loot: null },
    scav:   { name: 'Scavenger',   hp: 55, dmg: 11, iv: 1.2, speed: 12, detect: 1.4, range: 6, loot: 'scav' },
    gunner: { name: 'Armed scavenger', hp: 60, dmg: 13, iv: 1.7, speed: 10, detect: 1.6, range: 999, ranged: true, loot: 'gunner' }
  },

  // ---- Loot tables: [item, weight, min, max] ----
  loot: {
    beachCrate:   [['wood', 5, 1, 2], ['food', 3, 1, 1], ['cloth', 2, 1, 1]],
    beachKitchen: [['food', 5, 1, 2], ['water', 4, 1, 2]],
    beachFridge:  [['water', 5, 1, 2], ['food', 2, 1, 1]],
    beachTools:   [['scrap', 5, 1, 2], ['wood', 3, 1, 2], ['lockpick', 1, 1, 1]],
    beachCloth:   [['cloth', 6, 1, 2], ['bandage', 1, 1, 1]],
    beachChest:   [['cloth', 3, 1, 2], ['water', 3, 1, 1], ['bandage', 2, 1, 1], ['scrap', 2, 1, 1]],
    shopShelf:    [['food', 6, 1, 3], ['water', 3, 1, 2]],
    shopCounter:  [['lockpick', 3, 1, 1], ['scrap', 4, 1, 2], ['cloth', 2, 1, 1]],
    shopStore:    [['food', 5, 2, 3], ['water', 5, 2, 3]],
    shopCash:     [['parts', 4, 1, 2], ['bandage', 3, 1, 2], ['ammo', 1, 2, 3]],
    shopHome:     [['water', 4, 1, 2], ['food', 4, 1, 2], ['cloth', 2, 1, 1]],
    shopDesk:     [['lockpick', 3, 1, 1], ['cloth', 3, 1, 2], ['scrap', 2, 1, 1]],
    shopFiles:    [['parts', 3, 1, 1], ['scrap', 4, 1, 2], ['knife', 1, 1, 1]],
    shopBath:     [['bandage', 5, 1, 2], ['cloth', 3, 1, 1]],
    whCrate:      [['wood', 5, 1, 3], ['scrap', 5, 1, 2], ['cloth', 2, 1, 1]],
    whShelf:      [['parts', 4, 1, 2], ['scrap', 5, 1, 3]],
    whLocker:     [['ammo', 4, 2, 4], ['crowbar', 2, 1, 1], ['parts', 3, 1, 2]],
    whTools:      [['scrap', 5, 1, 2], ['parts', 3, 1, 1], ['lockpick', 2, 1, 1]],
    whDesk:       [['lockpick', 3, 1, 1], ['ammo', 3, 1, 3], ['cloth', 2, 1, 1]],
    whSafe:       [['pistol', 1, 1, 1]],
    whSafeExtra:  [['ammo', 4, 3, 5], ['parts', 3, 1, 2]],
    whRoof:       [['food', 4, 1, 3], ['water', 4, 1, 3], ['cloth', 3, 1, 2]],
    whCabinet:    [['bandage', 4, 1, 2], ['ammo', 3, 1, 3]],
    whForeman:    [['parts', 5, 2, 3], ['ammo', 3, 2, 4]],
    scav:         [['food', 3, 1, 1], ['scrap', 3, 1, 2], ['lockpick', 2, 1, 1]],
    gunner:       [['ammo', 5, 2, 4], ['parts', 2, 1, 1]]
  }
};
