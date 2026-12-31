/* The layout of every building.
   The building is 100 units wide. Floor 0 is the ground floor.
   rooms: [start, end, name] for each floor, left to right.
   doors: a door between two rooms on the same floor, at x. Doors start closed. lock: 1, 2 or 3 means it starts locked,
     and how hard the lock is (see CFG.scav.locks). Lockboxes take lock too (2 if not given).
   ladders: from floor f up to floor f + 1, at x.
   objects: type container, lockbox (locked container), hide or exit.
   loot: a loot table name from config.js, or a list of tables each rolled once. rolls: rolls of a single table.
   keepChance: chance each day that a keepsake is hidden here. rivalChance: chance per trip that a rival scavenger arrives.
   time: seconds to search, before the Tinkerer bonus.
   alarm: opening this lockbox sets off an alarm that everyone in the building hears.
   enemies: patrol is the stretch they walk on their own floor. route (instead) is a list of [floor, x] they visit in turn, using doors
     and ladders. asleep: they lie still until a noise, or someone moving close by, wakes them. Do not change the order of doors or
     enemies, or the id of an object: saves of today's visits point at them.
   look: cloth draws a hiding place as a curtain instead of a wardrobe.
   roof: lamp, ship or flat (a tiled roof if not given).
   days: small changes, one picked for each day after the first safe trip home. text is shown on arrival. open: doors that stand open.
     enemies: changes by number. packs: places where a dropped pack may lie.
   What each building is for, and how it plays, is in docs/LEVELS.md. */
var AREAS = {
  oldHarbour: {
    name: 'Old Harbour',
    text: 'A drowned fishing town. Other scavengers work these streets.',
    areas: ['beach', 'shop', 'ferry', 'lighthouse', 'warehouse', 'customs']
  },

  beach: {
    name: 'Beach Hut', stars: 1, stamina: 1, time: 150, keepChance: 0.4, rivalChance: 0,
    text: 'A quiet hut on the shore. Something growls in the shed.',
    floors: [
      [[0, 30, 'Porch'], [30, 70, 'Kitchen'], [70, 100, 'Shed']],
      [[0, 55, 'Bedroom'], [55, 100, 'Loft']]
    ],
    doors: [{ f: 0, x: 30 }, { f: 0, x: 70 }, { f: 1, x: 55 }],
    ladders: [{ f: 0, x: 46 }, { f: 0, x: 77 }],
    objects: [
      { id: 'exit', type: 'exit', f: 0, x: 5, name: 'Boat' },
      { id: 'crate', type: 'container', f: 0, x: 19, name: 'Washed-up crate', loot: 'beachCrate', rolls: 2, time: 2 },
      { id: 'cupboard', type: 'container', f: 0, x: 38, name: 'Cupboard', loot: 'beachKitchen', rolls: 2, time: 2.5 },
      { id: 'pantry', type: 'hide', f: 0, x: 54, name: 'Pantry' },
      { id: 'fridge', type: 'container', f: 0, x: 62, name: 'Old fridge', loot: 'beachFridge', rolls: 1, time: 2 },
      { id: 'toolbox', type: 'container', f: 0, x: 93, name: 'Toolbox', loot: 'beachTools', rolls: 2, time: 2.5 },
      { id: 'den', type: 'container', f: 0, x: 85, name: 'Dog\'s den', loot: 'beachDen', rolls: 1, time: 2 },
      { id: 'wardrobe', type: 'hide', f: 1, x: 9, name: 'Wardrobe' },
      { id: 'drawers', type: 'container', f: 1, x: 30, name: 'Drawers', loot: 'beachCloth', rolls: 2, time: 2 },
      { id: 'chest', type: 'container', f: 1, x: 90, name: 'Sea chest', loot: 'beachChest', rolls: 2, time: 3 }
    ],
    enemies: [{ type: 'dog', f: 0, x: 84, patrol: [58, 96] }],
    packs: [[0, 11], [1, 20], [1, 66]],
    days: [
      { text: 'The shed door is open. Something is loose in the hut.', open: [1] },
      { text: 'It is quiet. The dog is asleep in the shed.', enemies: { 0: { asleep: true, x: 73 } } }
    ]
  },

  shop: {
    name: 'Corner Shop', stars: 2, stamina: 2, time: 180, keepChance: 0.6, rivalChance: 0.45,
    text: 'A looted shop with a locked storeroom. Footsteps upstairs.',
    floors: [
      [[0, 25, 'Street'], [25, 65, 'Shop floor'], [65, 100, 'Storeroom']],
      [[0, 40, 'Flat'], [40, 75, 'Office'], [75, 100, 'Bathroom']]
    ],
    doors: [{ f: 0, x: 25 }, { f: 0, x: 65, lock: 1 }, { f: 1, x: 40 }, { f: 1, x: 75 }],
    ladders: [{ f: 0, x: 31 }, { f: 0, x: 89 }],
    objects: [
      { id: 'exit', type: 'exit', f: 0, x: 5, name: 'Boat' },
      { id: 'shelf', type: 'container', f: 0, x: 39, name: 'Shelves', loot: 'shopShelf', rolls: 2, time: 2.5 },
      { id: 'counterhide', type: 'hide', f: 0, x: 48, name: 'Broom cupboard' },
      { id: 'counter', type: 'container', f: 0, x: 57, name: 'Counter', loot: 'shopCounter', rolls: 2, time: 2 },
      { id: 'stock', type: 'container', f: 0, x: 74, name: 'Stock boxes', loot: 'shopStore', rolls: 2, time: 3 },
      { id: 'cashbox', type: 'lockbox', f: 0, x: 96, name: 'Cash box', lock: 1, loot: 'shopCash', rolls: 2, time: 1.5 },
      { id: 'flatwardrobe', type: 'hide', f: 1, x: 7, name: 'Wardrobe' },
      { id: 'flatkitchen', type: 'container', f: 1, x: 21, name: 'Kitchen', loot: 'shopHome', rolls: 2, time: 2.5 },
      { id: 'desk', type: 'container', f: 1, x: 50, name: 'Desk', loot: 'shopDesk', rolls: 2, time: 2 },
      { id: 'files', type: 'lockbox', f: 1, x: 68, name: 'Filing cabinet', loot: 'shopFiles', rolls: 2, time: 2 },
      { id: 'bathcab', type: 'container', f: 1, x: 82, name: 'Bathroom cabinet', loot: 'shopBath', rolls: 2, time: 1.5 },
      { id: 'curtain', type: 'hide', look: 'cloth', f: 1, x: 95, name: 'Shower curtain' }
    ],
    enemies: [{ type: 'scav', f: 1, x: 60, patrol: [12, 92], route: [[1, 12], [0, 45], [0, 82], [1, 88], [1, 45]] }],
    packs: [[0, 14], [1, 31], [1, 59]],
    days: [
      { text: 'Muddy footprints lead to the shop floor. They are already downstairs.', enemies: { 0: { f: 0, x: 60, route: [[0, 45], [1, 12], [1, 88], [0, 82], [1, 45]] } } },
      { text: 'The upstairs doors stand open. They will see further today.', open: [2, 3] },
      { text: 'Snoring upstairs. Walk softly.', enemies: { 0: { asleep: true, x: 60 } } }
    ]
  },

  warehouse: {
    name: 'Warehouse', stars: 3, stamina: 3, time: 210, keepChance: 0.8, rivalChance: 0.5,
    text: 'Rich pickings, but it is guarded. Bring a weapon and a way through locks.',
    floors: [
      [[0, 20, 'Dock'], [20, 60, 'Loading bay'], [60, 100, 'Storage']],
      [[0, 50, 'Walkway'], [50, 100, 'Office']],
      [[0, 60, 'Roof store'], [60, 100, 'Foreman\'s room']]
    ],
    doors: [{ f: 0, x: 20 }, { f: 0, x: 60, lock: 2 }, { f: 1, x: 50, lock: 2 }, { f: 2, x: 60 }],
    ladders: [{ f: 0, x: 36 }, { f: 0, x: 82 }, { f: 1, x: 22 }, { f: 1, x: 90 }],
    objects: [
      { id: 'exit', type: 'exit', f: 0, x: 5, name: 'Boat' },
      { id: 'dockcrate', type: 'container', f: 0, x: 13, name: 'Crate', loot: 'whCrate', rolls: 2, time: 2 },
      { id: 'baycrate', type: 'container', f: 0, x: 27, name: 'Crates', loot: 'whCrate', rolls: 2, time: 2.5 },
      { id: 'pallets', type: 'hide', f: 0, x: 45, name: 'Pallet stack' },
      { id: 'baybin', type: 'container', f: 0, x: 54, name: 'Bin', loot: 'whCrate', rolls: 1, time: 1.5 },
      { id: 'shelves', type: 'container', f: 0, x: 72, name: 'Shelves', loot: 'whShelf', rolls: 2, time: 3 },
      { id: 'locker', type: 'lockbox', f: 0, x: 94, name: 'Locker', loot: 'whLocker', rolls: 2, time: 2 },
      { id: 'walktools', type: 'container', f: 1, x: 10, name: 'Toolbox', loot: 'whTools', rolls: 2, time: 2.5 },
      { id: 'walkhide', type: 'hide', f: 1, x: 40, name: 'Dark corner' },
      { id: 'officedesk', type: 'container', f: 1, x: 60, name: 'Desk', loot: 'whDesk', rolls: 2, time: 2 },
      { id: 'safe', type: 'lockbox', f: 1, x: 74, name: 'Safe', lock: 3, loot: ['whSafe', 'whSafeExtra'], time: 2.5 },
      { id: 'roofcrates', type: 'container', f: 2, x: 38, name: 'Supply crates', loot: 'whRoof', rolls: 3, time: 3 },
      { id: 'roofhide', type: 'hide', look: 'cloth', f: 2, x: 8, name: 'Tarp' },
      { id: 'coats', type: 'hide', look: 'cloth', f: 2, x: 80, name: 'Coat rack' },
      { id: 'cabinet', type: 'container', f: 2, x: 70, name: 'First-aid cabinet', loot: 'whCabinet', rolls: 2, time: 2 },
      { id: 'foreman', type: 'lockbox', f: 2, x: 95, name: 'Foreman\'s locker', lock: 3, loot: 'whForeman', rolls: 2, time: 2 }
    ],
    enemies: [
      { type: 'dog', f: 0, x: 80, patrol: [50, 98] },
      { type: 'gunner', f: 1, x: 75, patrol: [54, 97] },
      { type: 'scav', f: 2, x: 30, patrol: [6, 56], route: [[2, 40], [2, 88]] }
    ],
    packs: [[1, 31], [2, 52], [0, 66]],
    days: [
      { text: 'Voices on the walkway. They changed the watch.', enemies: { 2: { f: 1, x: 40, route: [[1, 12], [2, 40], [2, 88], [2, 8]] } } },
      { text: 'The dog is asleep in the storage room.', enemies: { 0: { asleep: true, x: 66 } } },
      { text: 'Nobody seems to be on the roof. Someone is walking the loading bay.', enemies: { 2: { f: 0, x: 50, route: [[0, 30], [0, 54], [1, 30]] } } }
    ]
  },

  // Quiet: everyone here is asleep, until you wake them
  ferry: {
    name: 'Night Ferry', stars: 2, stamina: 2, time: 170, keepChance: 0.6, rivalChance: 0, roof: 'ship',
    text: 'A stranded ferry. Scavengers sleep on board. Run or break a lock and they wake.',
    floors: [
      [[0, 28, 'Car ramp'], [28, 66, 'Car deck'], [66, 100, 'Engine room']],
      [[0, 36, 'Cabins'], [36, 68, 'Lounge'], [68, 100, 'Galley']]
    ],
    doors: [{ f: 0, x: 28 }, { f: 0, x: 66, lock: 2 }, { f: 1, x: 36 }, { f: 1, x: 68 }],
    ladders: [{ f: 0, x: 20 }, { f: 0, x: 57 }, { f: 0, x: 88 }],
    objects: [
      { id: 'exit', type: 'exit', f: 0, x: 4, name: 'Boat' },
      { id: 'fyluggage', type: 'container', f: 0, x: 12, name: 'Luggage trolley', loot: 'fyLuggage', rolls: 2, time: 2 },
      { id: 'fytruck', type: 'container', f: 0, x: 37, name: 'Truck bed', loot: 'fyTruck', rolls: 2, time: 3 },
      { id: 'fyvan', type: 'hide', f: 0, x: 47, name: 'Empty van' },
      { id: 'fytools', type: 'container', f: 0, x: 76, name: 'Tool chest', loot: 'fyTools', rolls: 2, time: 2.5 },
      { id: 'fylocker', type: 'lockbox', f: 0, x: 96, name: 'Crew locker', lock: 1, loot: 'fyLocker', rolls: 2, time: 2 },
      { id: 'fydrawers', type: 'container', f: 1, x: 5, name: 'Bunk drawers', loot: 'fyCabin', rolls: 2, time: 2 },
      { id: 'fycase', type: 'container', f: 1, x: 29, name: 'Suitcase', loot: 'fyCabin', rolls: 2, time: 2 },
      { id: 'fycurtain', type: 'hide', look: 'cloth', f: 1, x: 41, name: 'Long curtain' },
      { id: 'fybar', type: 'container', f: 1, x: 49, name: 'Bar', loot: 'fyBar', rolls: 2, time: 2.5 },
      { id: 'fystores', type: 'container', f: 1, x: 74, name: 'Galley stores', loot: 'fyGalley', rolls: 2, time: 2.5 },
      { id: 'fypurser', type: 'lockbox', f: 1, x: 96, name: 'Purser\'s safe', lock: 2, loot: 'fyPurser', rolls: 2, time: 2 }
    ],
    enemies: [
      { type: 'scav', f: 1, x: 13, patrol: [5, 32], asleep: true },
      { type: 'scav', f: 1, x: 62, patrol: [40, 64], asleep: true },
      { type: 'gunner', f: 1, x: 82, patrol: [72, 96], asleep: true }
    ],
    packs: [[0, 32], [0, 82], [1, 21]],
    days: [
      { text: 'One bunk is empty. Somebody is up and about.', enemies: { 0: { asleep: false, x: 30, route: [[0, 14], [0, 45], [1, 45], [1, 12]] } } },
      { text: 'The cabin doors swing with the tide. Sound carries.', open: [2, 3] }
    ]
  },

  // Tall: the best loot is at the top, and one person walks round and round the stairs
  lighthouse: {
    name: 'Lighthouse', stars: 2, stamina: 2, time: 190, keepChance: 0.7, rivalChance: 0.3, roof: 'lamp',
    text: 'Four floors, and the best is at the top. Someone walks the stairs all night.',
    floors: [
      [[0, 36, 'Boat shed'], [36, 72, 'Engine room'], [72, 100, 'Coal store']],
      [[0, 50, 'Stores'], [50, 100, 'Kitchen']],
      [[0, 50, 'Keeper\'s room'], [50, 100, 'Radio room']],
      [[0, 60, 'Lamp room'], [60, 100, 'Gallery']]
    ],
    doors: [{ f: 0, x: 36 }, { f: 0, x: 72 }, { f: 1, x: 50 }, { f: 2, x: 50 }, { f: 3, x: 60 }],
    ladders: [{ f: 0, x: 46 }, { f: 0, x: 88 }, { f: 1, x: 20 }, { f: 1, x: 66 }, { f: 2, x: 33 }, { f: 2, x: 90 }],
    objects: [
      { id: 'exit', type: 'exit', f: 0, x: 5, name: 'Boat' },
      { id: 'lhnets', type: 'container', f: 0, x: 15, name: 'Heap of nets', loot: 'lhShed', rolls: 2, time: 2 },
      { id: 'lhboat', type: 'hide', f: 0, x: 26, name: 'Old wardrobe' },
      { id: 'lhtools', type: 'container', f: 0, x: 60, name: 'Toolbox', loot: 'lhTools', rolls: 2, time: 2.5 },
      { id: 'lhcoal', type: 'container', f: 0, x: 79, name: 'Coal bin', loot: 'lhShed', rolls: 1, time: 1.5 },
      { id: 'lhlarder', type: 'hide', f: 1, x: 9, name: 'Larder' },
      { id: 'lhtins', type: 'container', f: 1, x: 33, name: 'Shelves of tins', loot: 'lhStores', rolls: 2, time: 2.5 },
      { id: 'lhstove', type: 'container', f: 1, x: 77, name: 'Kitchen dresser', loot: 'lhStores', rolls: 1, time: 2 },
      { id: 'lhbroom', type: 'hide', f: 1, x: 96, name: 'Broom cupboard' },
      { id: 'lhchest', type: 'container', f: 2, x: 9, name: 'Keeper\'s chest', loot: 'lhKeeper', rolls: 2, time: 2.5 },
      { id: 'lhwardrobe', type: 'hide', f: 2, x: 42, name: 'Wardrobe' },
      { id: 'lhradio', type: 'container', f: 2, x: 78, name: 'Radio desk', loot: 'lhRadio', rolls: 2, time: 2.5 },
      { id: 'lhlocker', type: 'lockbox', f: 3, x: 12, name: 'Lamp locker', lock: 2, loot: 'lhLamp', rolls: 2, time: 2 },
      { id: 'lhlens', type: 'hide', look: 'cloth', f: 3, x: 50, name: 'Lens cover' },
      { id: 'lhsignal', type: 'lockbox', f: 3, x: 75, name: 'Signal chest', lock: 2, loot: 'lhSignal', rolls: 2, time: 2.5 }
    ],
    enemies: [{ type: 'scav', f: 1, x: 80, patrol: [54, 96], route: [[2, 72], [3, 82], [3, 20], [2, 26], [1, 30], [1, 80]] }],
    packs: [[0, 53], [1, 58], [2, 58]],
    days: [
      { text: 'Boots on the stairs, going the other way round today.', enemies: { 0: { route: [[1, 30], [2, 26], [3, 20], [3, 82], [2, 72], [1, 80]] } } },
      { text: 'All the doors are hooked open against the wind.', open: [0, 1, 2, 3, 4] }
    ]
  },

  // The alarm: plan your way out before you open the strongbox
  customs: {
    name: 'Customs House', stars: 4, stamina: 4, time: 230, keepChance: 0.9, rivalChance: 0.4, roof: 'flat',
    text: 'The strongbox upstairs has an alarm. Open your way out first, then take it.',
    floors: [
      [[0, 24, 'Quay'], [24, 62, 'Hall'], [62, 100, 'Records']],
      [[0, 38, 'Waiting room'], [38, 70, 'Inspector\'s office'], [70, 100, 'Cells']],
      [[0, 30, 'Attic'], [30, 64, 'Strongroom'], [64, 100, 'Map room']]
    ],
    doors: [{ f: 0, x: 24 }, { f: 0, x: 62 }, { f: 1, x: 38 }, { f: 1, x: 70, lock: 1 }, { f: 2, x: 30, lock: 2 }, { f: 2, x: 64, lock: 2 }],
    ladders: [{ f: 0, x: 32 }, { f: 0, x: 90 }, { f: 1, x: 14 }, { f: 1, x: 82 }],
    objects: [
      { id: 'exit', type: 'exit', f: 0, x: 5, name: 'Boat' },
      { id: 'chtrunk', type: 'container', f: 0, x: 15, name: 'Trunk', loot: 'chTrunk', rolls: 2, time: 2 },
      { id: 'chdesk', type: 'container', f: 0, x: 42, name: 'Front desk', loot: 'chDesk', rolls: 2, time: 2 },
      { id: 'chpillar', type: 'hide', f: 0, x: 53, name: 'Cloakroom' },
      { id: 'chfiles', type: 'container', f: 0, x: 70, name: 'File drawers', loot: 'chDesk', rolls: 2, time: 2.5 },
      { id: 'chstack', type: 'hide', f: 0, x: 80, name: 'Record cupboard' },
      { id: 'chcurtain', type: 'hide', look: 'cloth', f: 1, x: 5, name: 'Long curtain' },
      { id: 'chbags', type: 'container', f: 1, x: 23, name: 'Lost luggage', loot: 'chTrunk', rolls: 2, time: 2.5 },
      { id: 'chbureau', type: 'container', f: 1, x: 46, name: 'Bureau', loot: 'chBureau', rolls: 2, time: 2 },
      { id: 'chcabinet', type: 'lockbox', f: 1, x: 60, name: 'Medicine cabinet', lock: 1, loot: 'chMedicine', rolls: 2, time: 2 },
      { id: 'chevidence', type: 'lockbox', f: 1, x: 76, name: 'Evidence locker', lock: 2, loot: 'chEvidence', rolls: 2, time: 2 },
      { id: 'chsacks', type: 'container', f: 2, x: 22, name: 'Mail sacks', loot: 'chTrunk', rolls: 2, time: 2 },
      { id: 'chseized', type: 'container', f: 2, x: 38, name: 'Seized crates', loot: 'chSeized', rolls: 2, time: 3 },
      { id: 'chstrong', type: 'lockbox', f: 2, x: 47, name: 'Strongbox, alarmed', lock: 3, alarm: true, loot: ['chStrong', 'chStrong', 'chStrongExtra'], time: 2 },
      { id: 'chempty', type: 'hide', f: 2, x: 57, name: 'Tall locker' },
      { id: 'chmap', type: 'container', f: 2, x: 72, name: 'Map chest', loot: 'chBureau', rolls: 2, time: 2 },
      { id: 'chcaptain', type: 'lockbox', f: 2, x: 94, name: 'Gun cabinet', lock: 2, loot: 'chGuns', rolls: 2, time: 2 }
    ],
    enemies: [
      { type: 'scav', f: 0, x: 62, patrol: [28, 58], route: [[0, 84], [0, 38], [0, 58]] },
      { type: 'gunner', f: 2, x: 88, patrol: [34, 96] },
      { type: 'dog', f: 1, x: 90, patrol: [42, 97] },
      { type: 'scav', f: 1, x: 50, patrol: [20, 66], route: [[1, 24], [2, 20], [1, 10], [1, 64]] }
    ],
    packs: [[0, 47], [1, 53], [2, 7]],
    days: [
      { text: 'The watchmen have swapped floors today.', enemies: { 0: { f: 1, x: 40, route: [[1, 64], [0, 38], [1, 24]] }, 3: { f: 0, x: 76, route: [[0, 84], [1, 94], [0, 58]] } } },
      { text: 'The guard in the map room is asleep. The dog is not.', enemies: { 1: { asleep: true, x: 88 } } }
    ]
  }
};

/* The small changes each day */
var LEVELS = {
  // What is different in a building today. It follows from the date alone, so nothing is saved and it stays the same all day.
  // Until the first safe trip home from a building, it is always as drawn above.
  today: function (id, day, times) {
    var a = AREAS[id], out = { text: '', open: [], enemies: {}, pack: null }, h = 7, i, key = id + day;
    if (!times || !a.days) return out;
    for (i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 1000003;
    var pick = a.days[h % (a.days.length + 1)];
    if (pick) { out.text = pick.text; out.open = pick.open || []; out.enemies = pick.enemies || {}; }
    h = (h * 7919 + 13) % 1000003;
    if (a.packs && h % 100 < CFG.levels.packChance * 100) out.pack = a.packs[Math.floor(h / 100) % a.packs.length];
    return out;
  }
};
