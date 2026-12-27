/* The layout of every building.
   The building is 100 units wide. Floor 0 is the ground floor.
   rooms: [start, end, name] for each floor, left to right.
   doors: a door between two rooms on the same floor, at x. Doors start closed. lock: 1, 2 or 3 means it starts locked,
     and how hard the lock is (see CFG.scav.locks). Lockboxes take lock too (2 if not given).
   ladders: from floor f up to floor f + 1, at x.
   objects: type container, lockbox (locked container), hide or exit.
   loot: a loot table name from config.js, or a list of tables each rolled once. rolls: rolls of a single table.
   time: seconds to search, before the Tinkerer bonus. */
var AREAS = {
  oldHarbour: {
    name: 'Old Harbour',
    text: 'A drowned fishing town. Other scavengers work these streets.',
    areas: ['beach', 'shop', 'warehouse']
  },

  beach: {
    name: 'Beach Hut', stars: 1, stamina: 1, time: 150,
    text: 'A quiet hut on the shore. Something growls in the shed.',
    floors: [
      [[0, 30, 'Porch'], [30, 70, 'Kitchen'], [70, 100, 'Shed']],
      [[0, 55, 'Bedroom'], [55, 100, 'Loft']]
    ],
    doors: [{ f: 0, x: 30 }, { f: 0, x: 70 }, { f: 1, x: 55 }],
    ladders: [{ f: 0, x: 46 }],
    objects: [
      { id: 'exit', type: 'exit', f: 0, x: 5, name: 'Boat' },
      { id: 'crate', type: 'container', f: 0, x: 19, name: 'Washed-up crate', loot: 'beachCrate', rolls: 2, time: 2 },
      { id: 'cupboard', type: 'container', f: 0, x: 38, name: 'Cupboard', loot: 'beachKitchen', rolls: 2, time: 2.5 },
      { id: 'fridge', type: 'container', f: 0, x: 62, name: 'Old fridge', loot: 'beachFridge', rolls: 1, time: 2 },
      { id: 'toolbox', type: 'container', f: 0, x: 90, name: 'Toolbox', loot: 'beachTools', rolls: 2, time: 2.5 },
      { id: 'wardrobe', type: 'hide', f: 1, x: 9, name: 'Wardrobe' },
      { id: 'drawers', type: 'container', f: 1, x: 30, name: 'Drawers', loot: 'beachCloth', rolls: 2, time: 2 },
      { id: 'chest', type: 'container', f: 1, x: 84, name: 'Sea chest', loot: 'beachChest', rolls: 2, time: 3 }
    ],
    enemies: [{ type: 'dog', f: 0, x: 84, patrol: [74, 96] }]
  },

  shop: {
    name: 'Corner Shop', stars: 2, stamina: 2, time: 180,
    text: 'A looted shop with a locked storeroom. Footsteps upstairs.',
    floors: [
      [[0, 25, 'Street'], [25, 65, 'Shop floor'], [65, 100, 'Storeroom']],
      [[0, 40, 'Flat'], [40, 75, 'Office'], [75, 100, 'Bathroom']]
    ],
    doors: [{ f: 0, x: 25 }, { f: 0, x: 65, lock: 1 }, { f: 1, x: 40 }, { f: 1, x: 75 }],
    ladders: [{ f: 0, x: 31 }, { f: 0, x: 89 }],
    objects: [
      { id: 'exit', type: 'exit', f: 0, x: 5, name: 'Boat' },
      { id: 'shelf', type: 'container', f: 0, x: 43, name: 'Shelves', loot: 'shopShelf', rolls: 2, time: 2.5 },
      { id: 'counter', type: 'container', f: 0, x: 57, name: 'Counter', loot: 'shopCounter', rolls: 2, time: 2 },
      { id: 'stock', type: 'container', f: 0, x: 74, name: 'Stock boxes', loot: 'shopStore', rolls: 2, time: 3 },
      { id: 'cashbox', type: 'lockbox', f: 0, x: 96, name: 'Cash box', lock: 1, loot: 'shopCash', rolls: 2, time: 1.5 },
      { id: 'flatwardrobe', type: 'hide', f: 1, x: 7, name: 'Wardrobe' },
      { id: 'flatkitchen', type: 'container', f: 1, x: 21, name: 'Kitchen', loot: 'shopHome', rolls: 2, time: 2.5 },
      { id: 'desk', type: 'container', f: 1, x: 50, name: 'Desk', loot: 'shopDesk', rolls: 2, time: 2 },
      { id: 'files', type: 'lockbox', f: 1, x: 68, name: 'Filing cabinet', loot: 'shopFiles', rolls: 2, time: 2 },
      { id: 'bathcab', type: 'container', f: 1, x: 82, name: 'Bathroom cabinet', loot: 'shopBath', rolls: 2, time: 1.5 },
      { id: 'curtain', type: 'hide', f: 1, x: 95, name: 'Shower curtain' }
    ],
    enemies: [{ type: 'scav', f: 1, x: 60, patrol: [12, 92] }]
  },

  warehouse: {
    name: 'Warehouse', stars: 3, stamina: 3, time: 210,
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
      { id: 'roofhide', type: 'hide', f: 2, x: 8, name: 'Tarp' },
      { id: 'cabinet', type: 'container', f: 2, x: 70, name: 'First-aid cabinet', loot: 'whCabinet', rolls: 2, time: 2 },
      { id: 'foreman', type: 'lockbox', f: 2, x: 95, name: 'Foreman\'s locker', lock: 3, loot: 'whForeman', rolls: 2, time: 2 }
    ],
    enemies: [
      { type: 'dog', f: 0, x: 80, patrol: [64, 98] },
      { type: 'gunner', f: 1, x: 75, patrol: [54, 97] },
      { type: 'scav', f: 2, x: 30, patrol: [6, 56] }
    ]
  }
};
