/* The layout of every building.
   wide: how many units wide the building is (you walk 16 in a second). Floor 0 is the ground floor.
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
   draw: which drawing a container uses (see LOOK in art.js). Older ones are listed there by id.
   look: cloth draws a hiding place as a curtain instead of a wardrobe.
   After the first safe trip home, a place listed in shuffle.js gets a new building every day instead of the small changes.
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
    name: 'Beach Hut', stars: 1, stamina: 1, wide: 150, time: 200, keepChance: 0.4, rivalChance: 0,
    text: 'A quiet hut on the shore. Something growls in the shed.',
    floors: [
      [[0, 30, 'Porch'], [30, 70, 'Kitchen'], [70, 100, 'Shed'], [100, 150, 'Boat yard']],
      [[0, 55, 'Bedroom'], [55, 100, 'Loft'], [100, 150, 'Net loft']]
    ],
    doors: [{ f: 0, x: 30 }, { f: 0, x: 70 }, { f: 1, x: 55 }, { f: 0, x: 100 }, { f: 1, x: 100 }],
    ladders: [{ f: 0, x: 46 }, { f: 0, x: 77 }, { f: 0, x: 126 }],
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
      { id: 'chest', type: 'container', f: 1, x: 90, name: 'Sea chest', loot: 'beachChest', rolls: 2, time: 3 },
      { id: 'bhhull', type: 'container', f: 0, x: 112, name: 'Upturned boat', loot: 'beachCrate', rolls: 1, time: 2.5, draw: 'crate' },
      { id: 'bhtarp', type: 'hide', look: 'cloth', f: 0, x: 119, name: 'Tarpaulin' },
      { id: 'bhpots', type: 'container', f: 0, x: 140, name: 'Crab pots', loot: 'beachFridge', rolls: 1, time: 2, draw: 'bag' },
      { id: 'bhnets', type: 'container', f: 1, x: 112, name: 'Heap of nets', loot: 'beachCloth', rolls: 1, time: 2, draw: 'bag' },
      { id: 'bhlocker', type: 'lockbox', f: 1, x: 142, name: 'Fisher\'s locker', lock: 1, loot: 'beachLocker', rolls: 1, time: 2, draw: 'locker' }
    ],
    enemies: [{ type: 'dog', f: 0, x: 84, patrol: [58, 96] }],
    packs: [[0, 11], [1, 20], [1, 66], [1, 134]],
    days: [
      { text: 'The shed door is open. Something is loose in the hut.', open: [1] },
      { text: 'It is quiet. The dog is asleep in the shed.', enemies: { 0: { asleep: true, x: 73 } } }
    ]
  },

  shop: {
    name: 'Corner Shop', stars: 2, stamina: 2, wide: 160, time: 260, keepChance: 0.6, rivalChance: 0.45,
    text: 'A looted shop with a locked storeroom. Footsteps upstairs.',
    floors: [
      [[0, 25, 'Street'], [25, 65, 'Shop floor'], [65, 100, 'Storeroom'], [100, 128, 'Back yard'], [128, 160, 'Garage']],
      [[0, 40, 'Flat'], [40, 75, 'Office'], [75, 100, 'Bathroom'], [100, 134, 'Next door'], [134, 160, 'Box room']]
    ],
    doors: [{ f: 0, x: 25 }, { f: 0, x: 65, lock: 1 }, { f: 1, x: 40 }, { f: 1, x: 75 }, { f: 0, x: 100 }, { f: 0, x: 128 }, { f: 1, x: 100 }, { f: 1, x: 134 }],
    ladders: [{ f: 0, x: 31 }, { f: 0, x: 89 }, { f: 0, x: 109 }, { f: 0, x: 152 }],
    objects: [
      { id: 'exit', type: 'exit', f: 0, x: 5, name: 'Boat' },
      { id: 'shelf', type: 'container', f: 0, x: 39, name: 'Shelves', loot: 'shopShelf', rolls: 2, time: 2.5 },
      { id: 'counterhide', type: 'hide', f: 0, x: 48, name: 'Broom cupboard' },
      { id: 'counter', type: 'container', f: 0, x: 57, name: 'Counter', loot: 'shopCounter', rolls: 2, time: 2 },
      { id: 'stock', type: 'container', f: 0, x: 74, name: 'Stock boxes', loot: 'shopStore', rolls: 2, time: 3 },
      { id: 'cashbox', type: 'lockbox', f: 0, x: 94, name: 'Cash box', lock: 1, loot: 'shopCash', rolls: 2, time: 1.5 },
      { id: 'flatwardrobe', type: 'hide', f: 1, x: 7, name: 'Wardrobe' },
      { id: 'flatkitchen', type: 'container', f: 1, x: 21, name: 'Kitchen', loot: 'shopHome', rolls: 2, time: 2.5 },
      { id: 'desk', type: 'container', f: 1, x: 50, name: 'Desk', loot: 'shopDesk', rolls: 2, time: 2 },
      { id: 'files', type: 'lockbox', f: 1, x: 68, name: 'Filing cabinet', loot: 'shopFiles', rolls: 2, time: 2 },
      { id: 'bathcab', type: 'container', f: 1, x: 82, name: 'Bathroom cabinet', loot: 'shopBath', rolls: 2, time: 1.5 },
      { id: 'curtain', type: 'hide', look: 'cloth', f: 1, x: 95, name: 'Shower curtain' },
      { id: 'spbins', type: 'container', f: 0, x: 118, name: 'Rubbish bins', loot: 'shopBins', rolls: 2, time: 1.5, draw: 'bin' },
      { id: 'spcar', type: 'hide', f: 0, x: 136, name: 'Tall cupboard' },
      { id: 'spbench', type: 'container', f: 0, x: 144, name: 'Workbench', loot: 'shopGarage', rolls: 3, time: 2.5, draw: 'desk' },
      { id: 'spcloset', type: 'hide', f: 1, x: 118, name: 'Wardrobe' },
      { id: 'spkitchen', type: 'container', f: 1, x: 126, name: 'Kitchen shelves', loot: 'shopHome', rolls: 2, time: 2.5, draw: 'shelf' },
      { id: 'spsafe', type: 'lockbox', f: 1, x: 144, name: 'Family safe', lock: 2, loot: 'shopSafe', rolls: 2, time: 2, draw: 'safe' }
    ],
    enemies: [{ type: 'scav', f: 1, x: 60, patrol: [12, 92], route: [[1, 12], [0, 45], [0, 82], [1, 88], [1, 45]] }, { type: 'dog', f: 0, x: 116, patrol: [103, 125] }]
  },

  warehouse: {
    name: 'Warehouse', stars: 3, stamina: 3, wide: 160, time: 300, keepChance: 0.8, rivalChance: 0.5,
    text: 'Rich pickings, but it is guarded. Bring a weapon and a way through locks.',
    floors: [
      [[0, 20, 'Dock'], [20, 60, 'Loading bay'], [60, 100, 'Storage'], [100, 160, 'Cold store']],
      [[0, 50, 'Walkway'], [50, 100, 'Office'], [100, 132, 'Canteen'], [132, 160, 'Control room']],
      [[0, 60, 'Roof store'], [60, 100, 'Foreman\'s room'], [100, 160, 'Pattern loft']]
    ],
    doors: [{ f: 0, x: 20 }, { f: 0, x: 60, lock: 2 }, { f: 1, x: 50, lock: 2 }, { f: 2, x: 60 }, { f: 0, x: 100 }, { f: 1, x: 100 }, { f: 1, x: 132, lock: 1 }, { f: 2, x: 100 }],
    ladders: [{ f: 0, x: 36 }, { f: 0, x: 82 }, { f: 1, x: 22 }, { f: 1, x: 90 }, { f: 0, x: 120 }, { f: 1, x: 112 }, { f: 1, x: 149 }],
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
      { id: 'foreman', type: 'lockbox', f: 2, x: 95, name: 'Foreman\'s locker', lock: 3, loot: 'whForeman', rolls: 2, time: 2 },
      { id: 'wcfrozen', type: 'container', f: 0, x: 108, name: 'Frozen crates', loot: 'whRoof', rolls: 1, time: 2, draw: 'crate' },
      { id: 'wcmeat', type: 'hide', f: 0, x: 130, name: 'Meat locker' },
      { id: 'wcpallets', type: 'container', f: 0, x: 142, name: 'Pallets', loot: 'whCrate', rolls: 2, time: 2.5, draw: 'crate' },
      { id: 'wcshelf', type: 'container', f: 1, x: 106, name: 'Canteen shelves', loot: 'whRoof', rolls: 1, time: 2, draw: 'shelf' },
      { id: 'wchatch', type: 'hide', f: 1, x: 126, name: 'Pantry' },
      { id: 'wcswitch', type: 'container', f: 1, x: 139, name: 'Switchboard', loot: 'whTools', rolls: 2, time: 2, draw: 'locker' },
      { id: 'wccrane', type: 'lockbox', f: 1, x: 156, name: 'Crane locker', lock: 2, loot: 'whCrane', rolls: 3, time: 2, draw: 'locker' },
      { id: 'wcpattern', type: 'container', f: 2, x: 106, name: 'Pattern chest', loot: 'whShelf', rolls: 1, time: 2, draw: 'chest' },
      { id: 'wcsails', type: 'hide', look: 'cloth', f: 2, x: 124, name: 'Hanging sheets' },
      { id: 'wccrates', type: 'container', f: 2, x: 137, name: 'Dusty crates', loot: 'whShelf', rolls: 2, time: 2.5, draw: 'crate' }
    ],
    enemies: [
      { type: 'dog', f: 0, x: 80, patrol: [50, 98] },
      { type: 'gunner', f: 1, x: 75, patrol: [54, 97] },
      { type: 'scav', f: 2, x: 30, patrol: [6, 56], route: [[2, 40], [2, 88]] },
      { type: 'scav', f: 1, x: 118, patrol: [104, 128], asleep: true }
    ],
    packs: [[1, 31], [2, 52], [0, 66], [2, 156], [0, 154]],
    days: [
      { text: 'Voices on the walkway. They changed the watch.', enemies: { 2: { f: 1, x: 40, route: [[1, 12], [2, 40], [2, 88], [2, 8]] } } },
      { text: 'The dog is asleep in the storage room.', enemies: { 0: { asleep: true, x: 66 } } },
      { text: 'Nobody seems to be on the roof. Someone is walking the loading bay.', enemies: { 2: { f: 0, x: 50, route: [[0, 30], [0, 54], [1, 30]] } } }
    ]
  },

  // Quiet: everyone here is asleep, until you wake them
  ferry: {
    name: 'Night Ferry', stars: 2, stamina: 2, wide: 160, time: 250, keepChance: 0.6, rivalChance: 0, roof: 'ship',
    text: 'A stranded ferry. Scavengers sleep on board. Run or break a lock and they wake.',
    floors: [
      [[0, 28, 'Car ramp'], [28, 66, 'Car deck'], [66, 100, 'Engine room'], [100, 160, 'Cargo hold']],
      [[0, 36, 'Cabins'], [36, 68, 'Lounge'], [68, 100, 'Galley'], [100, 130, 'Crew mess'], [130, 160, 'Bridge']]
    ],
    doors: [{ f: 0, x: 28 }, { f: 0, x: 66, lock: 2 }, { f: 1, x: 36 }, { f: 1, x: 68 }, { f: 0, x: 100 }, { f: 1, x: 100 }, { f: 1, x: 130, lock: 1 }],
    ladders: [{ f: 0, x: 20 }, { f: 0, x: 57 }, { f: 0, x: 88 }, { f: 0, x: 118 }, { f: 0, x: 147 }],
    objects: [
      { id: 'exit', type: 'exit', f: 0, x: 4, name: 'Boat' },
      { id: 'fyluggage', type: 'container', f: 0, x: 12, name: 'Luggage trolley', loot: 'fyLuggage', rolls: 2, time: 2 },
      { id: 'fytruck', type: 'container', f: 0, x: 37, name: 'Truck bed', loot: 'fyTruck', rolls: 2, time: 3 },
      { id: 'fyvan', type: 'hide', f: 0, x: 47, name: 'Empty van' },
      { id: 'fytools', type: 'container', f: 0, x: 76, name: 'Tool chest', loot: 'fyTools', rolls: 2, time: 2.5 },
      { id: 'fylocker', type: 'lockbox', f: 0, x: 94, name: 'Crew locker', lock: 1, loot: 'fyLocker', rolls: 2, time: 2 },
      { id: 'fydrawers', type: 'container', f: 1, x: 5, name: 'Bunk drawers', loot: 'fyCabin', rolls: 2, time: 2 },
      { id: 'fycase', type: 'container', f: 1, x: 29, name: 'Suitcase', loot: 'fyCabin', rolls: 2, time: 2 },
      { id: 'fycurtain', type: 'hide', look: 'cloth', f: 1, x: 41, name: 'Long curtain' },
      { id: 'fybar', type: 'container', f: 1, x: 49, name: 'Bar', loot: 'fyBar', rolls: 2, time: 2.5 },
      { id: 'fystores', type: 'container', f: 1, x: 74, name: 'Galley stores', loot: 'fyGalley', rolls: 2, time: 2.5 },
      { id: 'fypurser', type: 'lockbox', f: 1, x: 94, name: 'Purser\'s safe', lock: 2, loot: 'fyPurser', rolls: 2, time: 2 },
      { id: 'fzcargo', type: 'container', f: 0, x: 108, name: 'Cargo crates', loot: 'fyTruck', rolls: 2, time: 3, draw: 'crate' },
      { id: 'fzbox', type: 'hide', f: 0, x: 128, name: 'Cargo locker' },
      { id: 'fzmail', type: 'container', f: 0, x: 138, name: 'Mail cage', loot: 'fyLuggage', rolls: 2, time: 2, draw: 'bag' },
      { id: 'fzmess', type: 'container', f: 1, x: 108, name: 'Mess table', loot: 'fyBar', rolls: 1, time: 2, draw: 'desk' },
      { id: 'fzkit', type: 'hide', f: 1, x: 125, name: 'Kit locker' },
      { id: 'fzchart', type: 'container', f: 1, x: 138, name: 'Chart table', loot: 'fyChart', rolls: 2, time: 2, draw: 'desk' },
      { id: 'fzcaptain', type: 'lockbox', f: 1, x: 155, name: 'Captain\'s safe', lock: 2, loot: 'fyPurser', rolls: 2, time: 2, draw: 'safe' }
    ],
    enemies: [
      { type: 'scav', f: 1, x: 13, patrol: [5, 32], asleep: true },
      { type: 'scav', f: 1, x: 62, patrol: [40, 64], asleep: true },
      { type: 'gunner', f: 1, x: 82, patrol: [72, 96], asleep: true },
      { type: 'scav', f: 1, x: 114, patrol: [104, 127], asleep: true }
    ],
    packs: [[0, 32], [0, 82], [1, 21], [0, 156]],
    days: [
      { text: 'One bunk is empty. Somebody is up and about.', enemies: { 0: { asleep: false, x: 30, route: [[0, 14], [0, 45], [1, 45], [1, 12]] } } },
      { text: 'The cabin doors swing with the tide. Sound carries.', open: [2, 3] }
    ]
  },

  // Tall: the best loot is at the top, and one person walks round and round the stairs
  lighthouse: {
    name: 'Lighthouse', stars: 2, stamina: 2, wide: 130, time: 290, keepChance: 0.7, rivalChance: 0.3, roof: 'lamp',
    text: 'Five floors, and the best is at the top. Two people walk the stairs all night.',
    floors: [
      [[0, 36, 'Boat shed'], [36, 72, 'Engine room'], [72, 100, 'Coal store'], [100, 130, 'Rope store']],
      [[0, 50, 'Stores'], [50, 100, 'Kitchen'], [100, 130, 'Cold store']],
      [[0, 50, 'Keeper\'s room'], [50, 100, 'Radio room'], [100, 130, 'Log room']],
      [[0, 60, 'Watch room'], [60, 130, 'Oil room']],
      [[0, 66, 'Lamp room'], [66, 130, 'Gallery']]
    ],
    doors: [{ f: 0, x: 36 }, { f: 0, x: 72 }, { f: 1, x: 50 }, { f: 2, x: 50 }, { f: 3, x: 60 }, { f: 0, x: 100 }, { f: 1, x: 100 }, { f: 2, x: 100 }, { f: 4, x: 66 }],
    ladders: [{ f: 0, x: 46 }, { f: 0, x: 88 }, { f: 1, x: 20 }, { f: 1, x: 66 }, { f: 2, x: 33 }, { f: 2, x: 90 }, { f: 0, x: 122 }, { f: 1, x: 111 }, { f: 2, x: 122 }, { f: 3, x: 24 }, { f: 3, x: 104 }],
    objects: [
      { id: 'exit', type: 'exit', f: 0, x: 5, name: 'Boat' },
      { id: 'lhnets', type: 'container', f: 0, x: 15, name: 'Heap of nets', loot: 'lhShed', rolls: 2, time: 2 },
      { id: 'lhboat', type: 'hide', f: 0, x: 26, name: 'Old wardrobe' },
      { id: 'lhtools', type: 'container', f: 0, x: 60, name: 'Toolbox', loot: 'lhTools', rolls: 2, time: 2.5 },
      { id: 'lhcoal', type: 'container', f: 0, x: 79, name: 'Coal bin', loot: 'lhShed', rolls: 1, time: 1.5 },
      { id: 'lhlarder', type: 'hide', f: 1, x: 9, name: 'Larder' },
      { id: 'lhtins', type: 'container', f: 1, x: 33, name: 'Shelves of tins', loot: 'lhStores', rolls: 2, time: 2.5 },
      { id: 'lhstove', type: 'container', f: 1, x: 77, name: 'Kitchen dresser', loot: 'lhStores', rolls: 1, time: 2 },
      { id: 'lhbroom', type: 'hide', f: 1, x: 94, name: 'Broom cupboard' },
      { id: 'lhchest', type: 'container', f: 2, x: 9, name: 'Keeper\'s chest', loot: 'lhKeeper', rolls: 2, time: 2.5 },
      { id: 'lhwardrobe', type: 'hide', f: 2, x: 42, name: 'Wardrobe' },
      { id: 'lhradio', type: 'container', f: 2, x: 78, name: 'Radio desk', loot: 'lhRadio', rolls: 2, time: 2.5 },
      { id: 'lhlocker', type: 'lockbox', f: 3, x: 12, name: 'Watch locker', lock: 2, loot: 'lhLamp', rolls: 2, time: 2 },
      { id: 'lhlens', type: 'hide', look: 'cloth', f: 3, x: 50, name: 'Lens cover' },
      { id: 'lhsignal', type: 'lockbox', f: 3, x: 75, name: 'Signal chest', lock: 2, loot: 'lhSignal', rolls: 2, time: 2.5 },
      { id: 'lzropes', type: 'container', f: 0, x: 107, name: 'Coils of rope', loot: 'lhShed', rolls: 1, time: 1.5, draw: 'bag' },
      { id: 'lzbarrels', type: 'hide', f: 0, x: 114, name: 'Rope locker' },
      { id: 'lzmeat', type: 'container', f: 1, x: 105, name: 'Meat safe', loot: 'lhStores', rolls: 1, time: 2, draw: 'fridge' },
      { id: 'lzcold', type: 'hide', f: 1, x: 117, name: 'Cold cupboard' },
      { id: 'lzlogs', type: 'container', f: 2, x: 106, name: 'Log books', loot: 'lhLogs', rolls: 2, time: 2, draw: 'shelf' },
      { id: 'lzhatch', type: 'hide', f: 3, x: 97, name: 'Oil cupboard' },
      { id: 'lzoil', type: 'container', f: 3, x: 113, name: 'Oil store', loot: 'lhTools', rolls: 2, time: 2, draw: 'crate' },
      { id: 'lzspares', type: 'container', f: 4, x: 10, name: 'Spare lamps', loot: 'lhShed', rolls: 1, time: 2, draw: 'crate' },
      { id: 'lzcurtain', type: 'hide', look: 'cloth', f: 4, x: 46, name: 'Heavy curtain' },
      { id: 'lzscope', type: 'container', f: 4, x: 76, name: 'Telescope case', loot: 'lhKeeper', rolls: 2, time: 2.5, draw: 'chest' },
      { id: 'lztop', type: 'lockbox', f: 4, x: 120, name: 'Keeper\'s strongbox', lock: 3, loot: 'lhTop', rolls: 2, time: 2.5, draw: 'safe' }
    ],
    enemies: [{ type: 'scav', f: 1, x: 80, patrol: [54, 96], route: [[2, 72], [3, 82], [3, 20], [2, 26], [1, 30], [1, 80]] }, { type: 'scav', f: 4, x: 90, patrol: [70, 125], route: [[4, 88], [4, 30], [3, 40], [3, 110], [2, 112]] }],
    packs: [[0, 53], [1, 58], [2, 58], [3, 62], [4, 98]],
    days: [
      { text: 'Boots on the stairs, going the other way round today.', enemies: { 0: { route: [[1, 30], [2, 26], [3, 20], [3, 82], [2, 72], [1, 80]] } } },
      { text: 'All the doors are hooked open against the wind.', open: [0, 1, 2, 3, 4] }
    ]
  },

  // The alarm: plan your way out before you open the strongbox
  customs: {
    name: 'Customs House', stars: 4, stamina: 4, wide: 170, time: 340, keepChance: 0.9, rivalChance: 0.4, roof: 'flat',
    text: 'The strongbox upstairs has an alarm. Open your way out first, then take it.',
    floors: [
      [[0, 24, 'Quay'], [24, 62, 'Hall'], [62, 100, 'Records'], [100, 135, 'Courtyard'], [135, 170, 'Bonded store']],
      [[0, 38, 'Waiting room'], [38, 70, 'Inspector\'s office'], [70, 100, 'Cells'], [100, 140, 'Archive'], [140, 170, 'Telegraph room']],
      [[0, 30, 'Attic'], [30, 64, 'Strongroom'], [64, 100, 'Map room'], [100, 135, 'Guard room'], [135, 170, 'Governor\'s room']]
    ],
    doors: [{ f: 0, x: 24 }, { f: 0, x: 62 }, { f: 1, x: 38 }, { f: 1, x: 70, lock: 1 }, { f: 2, x: 30, lock: 2 }, { f: 2, x: 64, lock: 2 }, { f: 0, x: 100 }, { f: 0, x: 135, lock: 2 }, { f: 1, x: 100 }, { f: 1, x: 140 }, { f: 2, x: 100, lock: 1 }, { f: 2, x: 135 }],
    ladders: [{ f: 0, x: 32 }, { f: 0, x: 90 }, { f: 1, x: 14 }, { f: 1, x: 82 }, { f: 0, x: 111 }, { f: 0, x: 160 }, { f: 1, x: 125 }, { f: 1, x: 152 }],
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
      { id: 'chcaptain', type: 'lockbox', f: 2, x: 94, name: 'Gun cabinet', lock: 2, loot: 'chGuns', rolls: 2, time: 2 },
      { id: 'czcart', type: 'container', f: 0, x: 121, name: 'Cart', loot: 'chTrunk', rolls: 2, time: 2, draw: 'crate' },
      { id: 'czstall', type: 'hide', f: 0, x: 129, name: 'Sentry box' },
      { id: 'czbonded', type: 'container', f: 0, x: 143, name: 'Bonded crates', loot: 'chSeized', rolls: 1, time: 3, draw: 'crate' },
      { id: 'czspirit', type: 'lockbox', f: 0, x: 152, name: 'Spirit store', lock: 2, loot: 'chEvidence', rolls: 2, time: 2, draw: 'locker' },
      { id: 'czshelf', type: 'container', f: 1, x: 106, name: 'Case files', loot: 'chDesk', rolls: 2, time: 2, draw: 'shelf' },
      { id: 'cztall', type: 'hide', f: 1, x: 118, name: 'Tall shelves' },
      { id: 'czarchive', type: 'container', f: 1, x: 133, name: 'Archive boxes', loot: 'chTrunk', rolls: 1, time: 2, draw: 'crate' },
      { id: 'cztele', type: 'container', f: 1, x: 146, name: 'Telegraph desk', loot: 'chBureau', rolls: 1, time: 2, draw: 'desk' },
      { id: 'czcurtain', type: 'hide', look: 'cloth', f: 1, x: 166, name: 'Heavy curtain' },
      { id: 'czbunks', type: 'container', f: 2, x: 107, name: 'Bunks', loot: 'chTrunk', rolls: 1, time: 2, draw: 'bag' },
      { id: 'czkit', type: 'hide', f: 2, x: 116, name: 'Kit locker' },
      { id: 'czgov', type: 'lockbox', f: 2, x: 142, name: 'Governor\'s desk', lock: 3, loot: 'chGovernor', rolls: 2, time: 2.5, draw: 'desk' },
      { id: 'czcase', type: 'container', f: 2, x: 162, name: 'Display case', loot: 'chBureau', rolls: 2, time: 2, draw: 'shelf' }
    ],
    enemies: [
      { type: 'scav', f: 0, x: 62, patrol: [28, 58], route: [[0, 84], [0, 38], [0, 58]] },
      { type: 'gunner', f: 2, x: 88, patrol: [34, 96] },
      { type: 'dog', f: 1, x: 90, patrol: [42, 97] },
      { type: 'scav', f: 1, x: 50, patrol: [20, 66], route: [[1, 24], [2, 20], [1, 10], [1, 64]] },
      { type: 'scav', f: 2, x: 120, patrol: [104, 131], route: [[2, 105], [2, 131], [1, 128]] }
    ],
    packs: [[0, 47], [1, 53], [2, 7], [1, 158], [0, 104]],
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
