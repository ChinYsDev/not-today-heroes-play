/* Every number in the game lives here: prices, timings, stats and loot.
   Change numbers in this file to balance the game. No game logic belongs here. */
var CFG = {
  saveVersion: 2,
  title: 'Last Harbour',

  // ---- Start of a new game ----
  start: {
    store: { water: 3, food: 3, wood: 0, scrap: 2, cloth: 0, parts: 0, lockpick: 1, knife: 1, bandage: 1 },
    crew: ['mara', 'tomas', 'ivy'],
    stored: { rain: 1, net: 1, hook: 2 },  // waiting in a machine the moment it is repaired, so the first tap gives something
    nearly: { rain: 0.75, hook: 0.85, net: 0.75 }   // how far along the next one is at that moment
  },

  // ---- Time rules ----
  maxAwayHours: 12,          // production while away stops counting after this long
  maxCatchUpDays: 3,         // at most this many missed daily meals are applied at once

  // ---- Stamina ----
  stamina: { max: 6, refillMinutes: 60 },

  // ---- Daily meal ----
  // The crew eats from the stores first, then from what is waiting in the machines.
  // awayMinHp: after missing whole days, hunger never leaves anyone too hurt to go out (see hurtBelow)
  meal: { food: 1, water: 1, missDamage: 20, minHp: 1, awayMinHp: 30 },

  // ---- Health ----
  health: {
    max: 100,
    restPerHour: 4,          // healing on the boat
    medicRestBonus: 2,       // extra healing per hour for everyone while a Medic is aboard
    hurtBelow: 30,           // below this, a survivor cannot go scavenging
    failHp: 1                // health after a failed trip
  },

  // ---- Boat facilities ----
  // minutes = time to make one at level 1. store = how many it holds at level 1. Each level is faster by speedUp and holds storeUp more.
  // The machines fill up after different times on purpose, so any visit finds something: hook 6 h, rain 8 h, net 9 h, loft 10 h, garden 12 h.
  // Check the pacing after every change here with: node tests/economy.check.js
  facilities: {
    rain:    { name: 'Rain Catcher', icon: '💧', makes: 'water', minutes: 120, store: 4, text: 'Collects rain and cleans sea water.' },
    net:     { name: 'Fishing Net',  icon: '🐟', makes: 'food',  minutes: 140, store: 4, text: 'Catches fish and floating food crates.' },
    hook:    { name: 'Salvage Hook', icon: '⚓', makes: 'salvage', minutes: 60, store: 6, text: 'Pulls in wreckage floating past.' },
    lookout: { name: 'Lookout',      icon: '🔭', makes: 'survivor', minutes: 480, store: 1, text: 'Watches for survivors and wreckage. Each level makes the Salvage Hook 5% faster and lets it hold 1 more.' },
    garden:  { name: 'Planter Beds', icon: '🌱', makes: 'food',  minutes: 240, store: 3, text: 'Grows beans and greens in old crates.' },
    loft:    { name: 'Sail Loft',    icon: '⛵', makes: 'cloth', minutes: 200, store: 3, text: 'Unpicks washed-up sails into good cloth.' }
  },
  facilityLevels: { max: 5, speedUp: 0.25, storeUp: 2, lookoutSpeedUp: 0.30 },
  // Cost to reach level 2, 3, 4 and 5. Every machine needs a different mix, so what you carry home decides what comes next
  upgradeCost: {
    rain:    [null, { wood: 4, scrap: 2 }, { scrap: 9, cloth: 10, parts: 1 },  { scrap: 22, cloth: 32, parts: 8 }, { scrap: 40, cloth: 65, parts: 18 }],
    net:     [null, { wood: 3, cloth: 3 }, { cloth: 12, food: 12, parts: 1 },  { cloth: 34, food: 40, parts: 8 },  { cloth: 60, food: 75, parts: 18 }],
    hook:    [null, { scrap: 4, wood: 2 }, { scrap: 10, food: 12, parts: 2 },  { scrap: 24, food: 45, parts: 10 },  { scrap: 40, food: 90, parts: 21 }],
    lookout: [null, { wood: 5, cloth: 2 }, { wood: 8, food: 14, parts: 1 },    { wood: 22, food: 45, parts: 7 },   { wood: 45, food: 85, parts: 16 }],
    garden:  [null, { wood: 5, water: 5 }, { wood: 8, water: 16, parts: 1 },   { wood: 22, water: 48, parts: 8 },  { wood: 45, water: 85, parts: 18 }],
    loft:    [null, { wood: 4, scrap: 3 }, { scrap: 9, water: 14, parts: 1 },  { scrap: 22, water: 44, parts: 8 }, { scrap: 40, water: 85, parts: 18 }]
  },

  // ---- Broken areas of the boat. The player chooses which to repair, in any order. Cheapest first ----
  repairs: {
    rain:    { name: 'Rain Catcher', cost: { wood: 2, cloth: 1 },            text: 'Collects drinking water while you are away.' },
    net:     { name: 'Fishing Net',  cost: { wood: 1, cloth: 2 },            text: 'Catches food while you are away.' },
    hook:    { name: 'Salvage Hook', cost: { wood: 3, scrap: 2 },            text: 'Pulls in wood, scrap and cloth while you are away.' },
    bench:   { name: 'Workshop',     cost: { wood: 2, scrap: 2 },            text: 'A workbench to turn materials into lockpicks, bandages and weapons.' },
    lookout: { name: 'Lookout',      cost: { wood: 3, cloth: 2 },            text: 'Finds survivors who want to come aboard, and helps the Salvage Hook find wreckage.' },
    garden:  { name: 'Planter Beds', cost: { wood: 5, water: 6 },            text: 'Grows food while you are away.' },
    sick:    { name: 'Sickbay',      cost: { cloth: 8, water: 4 },           text: 'Everyone heals 3 more health an hour.' },
    loft:    { name: 'Sail Loft',    cost: { wood: 4, scrap: 8 },            text: 'Makes cloth while you are away.' },
    cabin:   { name: 'Spare Cabin',  cost: { wood: 16, cloth: 16, food: 14 }, text: 'Beds for 2 more survivors.' },
    engine:  { name: 'Engine Room',  cost: { scrap: 22, parts: 10 },           text: 'Every machine works 10% faster, and you can hold 2 more stamina.' }
  },
  // Rooms that open by exploring, without a price. need works like the goals below
  finds: {
    stores:  { name: 'Stores',    need: 'home',  n: 1, how: 'Bring loot home from the town to open it.',      text: 'Everything you bring home is kept here.' },
    keeps:   { name: 'Keepsakes', need: 'keeps', n: 1, how: 'Find a keepsake in the town to open it.', text: 'Each keepsake on this shelf helps the whole crew.' }
  },
  // lookoutSpeed and lookoutStore: help for the Salvage Hook, for each Lookout level. engineSpeed: for every machine
  areaBonus: { sickHeal: 3, cabinBeds: 2, engineStamina: 2, engineSpeed: 0.10, lookoutSpeed: 0.05, lookoutStore: 1 },
  // What the Salvage Hook pulls in: [item, weight]
  salvage: [['wood', 42], ['scrap', 38], ['cloth', 15], ['parts', 5]],

  // ---- Recruiting ----
  crewMax: 4,                // beds at the start. The Spare Cabin adds more
  recruitCost: { food: 2, water: 2 },

  // ---- Items ----
  // kind: res = resource, weapon, tool, heal, ammo. stack = how many fit in one backpack slot
  items: {
    water:    { name: 'Water',    icon: '💧', kind: 'res',    stack: 5, kg: 1 },
    food:     { name: 'Food',     icon: '🥫', kind: 'res',    stack: 5, kg: 1 },
    wood:     { name: 'Wood',     icon: '🪵', kind: 'res',    stack: 5, kg: 2 },
    scrap:    { name: 'Scrap',    icon: '🔩', kind: 'res',    stack: 5, kg: 1.5 },
    cloth:    { name: 'Cloth',    icon: '🧵', kind: 'res',    stack: 3, kg: 0.5 },
    parts:    { name: 'Parts',    icon: '⚙️', kind: 'res',    stack: 2, kg: 1 },
    lockpick: { name: 'Lockpick', icon: '🗝️', kind: 'tool',   stack: 3, kg: 0.1, text: 'Opens a lock quietly. May break.' },
    bandage:  { name: 'Bandage',  icon: '🩹', kind: 'heal',   stack: 2, kg: 0.2, text: 'Heals 35 health.' },
    ammo:     { name: 'Ammo',     icon: '🔸', kind: 'ammo',   stack: 6, kg: 0.05, text: 'For the pistol. It takes 2 shots to stop a person.' },
    knife:    { name: 'Knife',    icon: '🔪', kind: 'weapon', stack: 1, kg: 0.5, text: 'Quiet. Hits 5 times harder before they see you. Weak after that.' },
    crowbar:  { name: 'Crowbar',  icon: '🔧', kind: 'weapon', stack: 1, kg: 2.5, text: 'Pries any lock open, loudly. A fair weapon, but heavy.' },
    pistol:   { name: 'Pistol',   icon: '🔫', kind: 'weapon', stack: 1, kg: 1, text: 'Hits anywhere in the room before they reach you. Very loud. Uses ammo.' },
    axe:      { name: 'Fire axe', icon: '🪓', kind: 'weapon', stack: 1, kg: 3, text: 'Rare. The strongest weapon up close. Loud and heavy.' },
    // Keepsakes: rare finds. One of each is enough; each gives the boat a small lasting bonus (numbers in keepsakes below)
    kettle:   { name: 'Old kettle',      icon: '🫖', kind: 'keep', stack: 1, kg: 1,   text: 'Rain Catcher needs 15% less time.' },
    float:    { name: 'Glass float',     icon: '🔮', kind: 'keep', stack: 1, kg: 0.5, text: 'Fishing Net needs 15% less time.' },
    musicbox: { name: 'Music box',       icon: '🎶', kind: 'keep', stack: 1, kg: 0.5, text: 'The crew heals 2 more health an hour.' },
    lantern:  { name: 'Storm lantern',   icon: '🏮', kind: 'keep', stack: 1, kg: 1,   text: '25 more seconds before dark on every trip.' },
    toolroll: { name: 'Locksmith\'s roll', icon: '🧰', kind: 'keep', stack: 1, kg: 0.5, text: 'Lockpicks break 30% less often.' },
    rucksack: { name: 'Patched rucksack', icon: '🎒', kind: 'keep', stack: 1, kg: 0.5, text: '2 more backpack slots for everyone.' },
    charm:    { name: 'Lucky charm',     icon: '🍀', kind: 'keep', stack: 1, kg: 0.1, text: '1 more luck for everyone.' },
    boots:    { name: 'Soft boots',      icon: '🥾', kind: 'keep', stack: 1, kg: 0.5, text: 'Running is heard from 30% less far away.' }
  },
  keepsakes: { kettleSpeed: 0.85, floatSpeed: 0.85, musicboxHeal: 2, lanternSeconds: 25, toolrollBreak: 0.7, rucksackSlots: 2, charmLuck: 1, bootsNoise: 0.7 },

  // ---- Goals, one after another. need: what is counted, n: how many, give: the reward ----
  goals: [
    { text: 'Bring loot home from any building', need: 'home', n: 1, give: { wood: 2, scrap: 2 } },
    { text: 'Repair a broken part of the boat', need: 'fixed', n: 1, give: { wood: 3, cloth: 2 } },
    { text: 'Upgrade a machine to level 2', need: 'level2', n: 1, give: { lockpick: 2 } },
    { text: 'Get home safely from the Corner Shop', need: 'from:shop', n: 1, give: { bandage: 2 } },
    { text: 'Bring home a keepsake', need: 'keeps', n: 1, give: { parts: 3 } },
    { text: 'Have 4 survivors on the boat', need: 'crew', n: 4, give: { food: 3, water: 3 } },
    { text: 'Get home safely from the Warehouse', need: 'from:warehouse', n: 1, give: { ammo: 6 } },
    { text: 'Collect 4 different keepsakes', need: 'keeps', n: 4, give: { axe: 1 } },
    { text: 'Collect all 8 keepsakes', need: 'keeps', n: 8, give: { parts: 5, cloth: 5 } },
    { text: 'Repair every part of the boat', need: 'fixed', n: 10, give: { ammo: 10, bandage: 5 } },
    // Only ever add goals at the end: saves remember their place in this list by number
    { text: 'Get home safely from the Night Ferry', need: 'from:ferry', n: 1, give: { lockpick: 3 } },
    { text: 'Get home safely from the Lighthouse', need: 'from:lighthouse', n: 1, give: { bandage: 3 } },
    { text: 'Have 6 survivors on the boat', need: 'crew', n: 6, give: { food: 12, water: 12 } },
    { text: 'Get all 6 machines to level 3', need: 'level3', n: 6, give: { parts: 5 } },
    { text: 'Get a machine to level 5', need: 'level5', n: 1, give: { wood: 15, scrap: 15 } },
    { text: 'Get all 6 machines to level 4', need: 'level4', n: 6, give: { parts: 10 } },
    { text: 'Get home safely from the Customs House', need: 'from:customs', n: 1, give: { ammo: 8 } },
    { text: 'Get all 6 machines to level 5', need: 'level5', n: 6, give: { bandage: 10, ammo: 20 } }
  ],

  // ---- Weapons. noise: 0 quiet, 1 loud, 2 very loud. range in building units ----
  weapons: {
    fists:   { name: 'Fists',   dmg: 6,  iv: 0.8, range: 6, noise: 1 },
    knife:   { name: 'Knife',   dmg: 12, iv: 0.65, range: 6, noise: 0, sneakMult: 5 },
    crowbar: { name: 'Crowbar', dmg: 20, iv: 1.0, range: 7, noise: 1 },
    axe:     { name: 'Fire axe', dmg: 32, iv: 1.1, range: 7, noise: 1 },
    pistol:  { name: 'Pistol',  dmg: 45, iv: 0.9, range: 999, noise: 2, ammo: 'ammo' }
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
    brawler:  { name: 'Brawler',  text: '+50% melee damage. Carries 2 more slots and 4 kg more.', meleeMult: 1.5, bagBonus: 2 },
    tinkerer: { name: 'Tinkerer', text: 'Searches and opens locks in 40% less time.', workMult: 0.6 },
    medic:    { name: 'Medic',    text: 'Bandages heal twice as much. The crew heals faster on the boat.' }
  },
  survivors: {
    mara:  { name: 'Mara',  spec: 'scout',    str: 2, stealth: 4, luck: 2, look: '#8d7647' },
    tomas: { name: 'Tomas', spec: 'brawler',  str: 4, stealth: 1, luck: 2, look: '#5f7862' },
    ivy:   { name: 'Ivy',   spec: 'tinkerer', str: 1, stealth: 3, luck: 3, look: '#7d5a72' },
    ben:   { name: 'Ben',   spec: 'medic',    str: 2, stealth: 2, luck: 3, look: '#587389' },
    rosa:  { name: 'Rosa',  spec: 'scout',    str: 2, stealth: 3, luck: 4, look: '#857052' },
    otto:  { name: 'Otto',  spec: 'brawler',  str: 5, stealth: 1, luck: 1, look: '#6f5148' }
  },
  recruitOrder: ['ben', 'rosa', 'otto'],

  // ---- Scavenging ----
  scav: {
    walkSpeed: 16,           // building units per second (the building is 100 units wide)
    climbSeconds: 1.1,
    bagSlots: 5,             // plus 1 per strength point above 1, plus the Brawler bonus
    toolSlots: 2,
    warnSeconds: 30,
    detectBase: 1.3,         // seconds an enemy needs to notice you, at stealth 1
    detectPerStealth: 0.3,   // extra seconds per stealth point above 1
    detectBehind: 0.35,      // how fast an enemy notices you from behind (1 = same as in front)
    // Chasing: enemies follow through doors and up and down ladders
    chaseKnowSeconds: 3,     // after losing sight, they still know where you go for this long
    chaseGiveUpSeconds: 14,  // then they go to where they last knew you were, for at most this long
    searchSeconds: 12,       // and search the rooms around there
    searchNoiseSeconds: 5,   // shorter search after only hearing something
    searchWait: 1.1,         // pause at each spot they check
    hideFoundChance: 0.25,   // chance a searcher checks the spot you hide in
    enemyDoorSeconds: 0.9,   // a closed door holds an enemy up for this long
    enemyClimbSeconds: 1.3,
    shoutRange: 45,          // an enemy who sees you calls others this far away on the same floor
    shoutRangeOtherFloor: 30,
    barkEvery: 2.5,          // a dog that cannot reach you keeps barking
    // A rival scavenger may arrive during a trip and take loot before you do (chances are in areas.js)
    rivalWarnSeconds: 7,
    rivalSearchSeconds: 5,
    rivalFrom: 0.2, rivalTo: 0.55,   // arrives after this share of the trip time
    // Locks: a lockpick is kept after each use, but can break. Harder locks take longer and break picks more often.
    locks: {
      1: { name: 'Simple lock', pickSeconds: 2,   breakChance: 0.1,  prySeconds: 1.5 },
      2: { name: 'Sturdy lock', pickSeconds: 3,   breakChance: 0.25, prySeconds: 2 },
      3: { name: 'Heavy lock',  pickSeconds: 4.5, breakChance: 0.45, prySeconds: 3 }
    },
    // Weight: what a survivor can carry before slowing down
    carryKg: 6,              // plus carryPerStrength for each strength point
    carryPerStrength: 2,
    slowFrom: 0.75,           // no slowdown until this share of the limit
    slowestSpeed: 0.7,      // speed at the limit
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
    maxFloorPx: 460,         // but never taller than this many pixels
    buildingWidthFloors: 5.2 // 100 units of a building are this many floor-heights wide
  },

  // speed: walking about uses part of it. chase: speed when after you (you walk at 16 and run at 28)
  // wind: seconds of warning before a hit lands. noDoors, noClimb: cannot open doors or use ladders
  enemies: {
    dog:    { name: 'Stray dog',   hp: 30, dmg: 10, iv: 0.9, wind: 0.25, speed: 20, chase: 25, detect: 0.9, range: 5, noDoors: true, noClimb: true, loot: null },
    scav:   { name: 'Scavenger',   hp: 50, dmg: 16, iv: 1.5, wind: 0.32, speed: 12, chase: 19, detect: 0.8, range: 6, loot: 'scav' },
    gunner: { name: 'Armed scavenger', hp: 70, dmg: 20, iv: 1.8, wind: 0.6, speed: 10, chase: 14, detect: 0.9, range: 999, ranged: true, loot: 'gunner' },
    rival:  { name: 'Rival scavenger', hp: 50, dmg: 14, iv: 1.5, wind: 0.32, speed: 14, chase: 19, detect: 0.8, range: 6, loot: 'scav' }
  },

  // ---- How people in the buildings walk, notice, sleep and raise the alarm, and the small changes each day ----
  levels: {
    routeSpeed: 0.5,         // share of an enemy's speed when walking a route
    noticeRange: 10,         // someone on patrol this close to a container you emptied sees it has been opened
    noticeEvery: 25,         // seconds before the same person is alarmed by another one
    sleepRange: 16,          // moving or working this close to a sleeper disturbs them
    sleepSeconds: 4,         // for this long, at stealth 1, before they wake (faster when very close)
    settleSeconds: 5,        // stand still this long and they are fast asleep again
    wakeSeconds: 1.4,        // time to get up
    bedAfter: 8,             // someone who was woken walks about for this long after a search, then goes back to sleep
    alarmRings: 4, alarmEvery: 3.5,
    alarmRivalSeconds: 14,   // another scavenger arrives this long after the alarm
    packChance: 0.4,        // chance each day of a dropped pack
    // Buildings that are different every day (shuffle.js)
    hideSeconds: 4.6,       // from anywhere inside, a hiding place is at most this many seconds of walking away
    worthFrom: 0.92, worthTo: 1.12,   // everything inside is worth this much of the drawn building
    worth: { parts: 3, lockpick: 2, bandage: 2, ammo: 0.5, knife: 2, crowbar: 4, axe: 8, pistol: 10 }   // points, 1 for anything else
  },

  // ---- Loot tables: [item, weight, min, max] ----
  loot: {
    beachCrate:   [['wood', 5, 1, 2], ['food', 3, 1, 1], ['cloth', 2, 1, 1]],
    beachKitchen: [['food', 5, 1, 2], ['water', 4, 1, 2]],
    beachFridge:  [['water', 5, 1, 2], ['food', 2, 1, 1]],
    beachTools:   [['scrap', 5, 1, 2], ['wood', 3, 1, 2], ['lockpick', 1, 1, 1]],
    beachCloth:   [['cloth', 6, 1, 2], ['bandage', 1, 1, 1]],
    beachChest:   [['cloth', 3, 1, 2], ['water', 3, 1, 1], ['bandage', 2, 1, 1], ['scrap', 2, 1, 1]],
    beachLocker:  [['parts', 3, 1, 2], ['bandage', 3, 1, 2]],
    shopBins:     [['scrap', 4, 1, 2], ['cloth', 3, 1, 1], ['food', 2, 1, 1]],
    shopGarage:   [['scrap', 4, 1, 3], ['wood', 4, 1, 2], ['parts', 2, 1, 1]],
    shopSafe:     [['parts', 5, 1, 2], ['bandage', 3, 1, 2], ['ammo', 1, 1, 2]],
    whCrane:      [['parts', 5, 1, 2], ['ammo', 2, 1, 2], ['crowbar', 1, 1, 1]],
    fyChart:      [['cloth', 3, 1, 2], ['lockpick', 3, 1, 1], ['parts', 2, 1, 1]],
    lhLogs:       [['cloth', 4, 1, 1], ['lockpick', 2, 1, 1], ['scrap', 3, 1, 2]],
    lhTop:        [['parts', 6, 2, 3], ['bandage', 3, 2, 2], ['axe', 0.5, 1, 1]],
    chGovernor:   [['parts', 6, 3, 4], ['bandage', 3, 2, 3], ['pistol', 0.5, 1, 1]],
    shopShelf:    [['food', 6, 1, 3], ['water', 3, 1, 2]],
    shopCounter:  [['lockpick', 3, 1, 1], ['scrap', 4, 1, 2], ['cloth', 2, 1, 1]],
    shopStore:    [['food', 5, 2, 3], ['water', 5, 2, 3]],
    shopCash:     [['parts', 4, 1, 2], ['bandage', 3, 1, 2], ['ammo', 1, 1, 2]],
    shopHome:     [['water', 4, 1, 2], ['food', 4, 1, 2], ['cloth', 2, 1, 1]],
    shopDesk:     [['lockpick', 3, 1, 1], ['cloth', 3, 1, 2], ['scrap', 2, 1, 1]],
    shopFiles:    [['parts', 4, 1, 2], ['scrap', 3, 1, 2], ['knife', 1, 1, 1], ['axe', 0.5, 1, 1]],
    shopBath:     [['bandage', 5, 1, 2], ['cloth', 3, 1, 1]],
    whCrate:      [['wood', 5, 1, 3], ['scrap', 5, 1, 2], ['cloth', 2, 1, 1]],
    whShelf:      [['parts', 4, 1, 2], ['scrap', 5, 1, 3]],
    whLocker:     [['ammo', 4, 1, 2], ['crowbar', 2, 1, 1], ['parts', 3, 1, 2], ['axe', 1, 1, 1]],
    whTools:      [['scrap', 5, 1, 2], ['parts', 3, 1, 1], ['lockpick', 2, 1, 1]],
    whDesk:       [['lockpick', 3, 1, 1], ['ammo', 2, 1, 2], ['cloth', 3, 1, 1]],
    whSafe:       [['pistol', 1, 1, 1]],
    whSafeExtra:  [['ammo', 4, 2, 3], ['parts', 4, 2, 3]],
    whRoof:       [['food', 4, 1, 3], ['water', 4, 1, 3], ['cloth', 3, 1, 2]],
    whCabinet:    [['bandage', 5, 1, 2], ['cloth', 3, 1, 1], ['ammo', 1, 1, 2]],
    whForeman:    [['parts', 5, 2, 3], ['ammo', 2, 1, 2]],
    scav:         [['food', 3, 1, 1], ['scrap', 3, 1, 2], ['lockpick', 2, 1, 1]],
    gunner:       [['ammo', 5, 1, 2], ['parts', 2, 1, 1]],
    // Beach Hut den, dropped packs, Night Ferry, Lighthouse and Customs House
    beachDen:     [['parts', 2, 1, 1], ['bandage', 3, 1, 1], ['lockpick', 3, 1, 1]],
    droppedPack:  [['food', 3, 1, 2], ['bandage', 3, 1, 1], ['lockpick', 3, 1, 1], ['ammo', 1, 1, 2], ['parts', 1, 1, 1]],
    fyLuggage:    [['cloth', 5, 1, 2], ['water', 2, 1, 1], ['wood', 3, 1, 1]],
    fyTruck:      [['wood', 4, 1, 3], ['scrap', 4, 1, 2], ['food', 2, 1, 2]],
    fyTools:      [['scrap', 5, 1, 2], ['parts', 3, 1, 1], ['lockpick', 2, 1, 1]],
    fyLocker:     [['parts', 3, 1, 2], ['bandage', 3, 1, 1], ['crowbar', 1, 1, 1]],
    fyCabin:      [['cloth', 4, 1, 2], ['bandage', 3, 1, 1], ['lockpick', 2, 1, 1]],
    fyBar:        [['water', 5, 1, 3], ['food', 3, 1, 2]],
    fyGalley:     [['food', 6, 2, 3], ['water', 4, 1, 3], ['knife', 0.5, 1, 1]],
    fyPurser:     [['parts', 5, 1, 2], ['ammo', 1, 1, 2], ['bandage', 3, 1, 2]],
    lhShed:       [['wood', 4, 1, 2], ['cloth', 4, 1, 2], ['scrap', 2, 1, 1]],
    lhTools:      [['scrap', 5, 1, 2], ['lockpick', 3, 1, 1], ['wood', 2, 1, 2]],
    lhStores:     [['food', 5, 1, 3], ['water', 5, 1, 3]],
    lhKeeper:     [['cloth', 4, 1, 2], ['bandage', 4, 1, 1], ['ammo', 1, 1, 2]],
    lhRadio:      [['parts', 4, 1, 1], ['scrap', 4, 1, 3]],
    lhLamp:       [['parts', 4, 1, 2], ['scrap', 3, 1, 3], ['bandage', 2, 1, 1]],
    lhSignal:     [['parts', 6, 1, 2], ['ammo', 2, 1, 2], ['axe', 0.5, 1, 1]],
    chTrunk:      [['cloth', 5, 1, 2], ['food', 3, 1, 2], ['water', 3, 1, 2]],
    chDesk:       [['lockpick', 4, 1, 1], ['scrap', 4, 1, 2], ['parts', 2, 1, 1]],
    chBureau:     [['parts', 5, 1, 1], ['lockpick', 3, 1, 1], ['cloth', 3, 1, 2]],
    chMedicine:   [['bandage', 6, 2, 2], ['parts', 2, 1, 1]],
    chEvidence:   [['ammo', 2, 1, 2], ['parts', 6, 1, 2], ['knife', 1, 1, 1], ['crowbar', 1, 1, 1]],
    chSeized:     [['scrap', 4, 2, 3], ['wood', 3, 2, 3], ['parts', 4, 1, 2]],
    chGuns:       [['ammo', 4, 1, 3], ['parts', 6, 2, 2], ['pistol', 0.5, 1, 1]],
    chStrong:     [['parts', 8, 3, 4], ['axe', 1, 1, 1]],
    chStrongExtra: [['bandage', 4, 2, 2], ['ammo', 2, 2, 3], ['lockpick', 3, 2, 3]]
  }
};
