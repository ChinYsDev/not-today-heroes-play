/* Buildings that are different every day, put together from hand-made rooms.
   The date decides the building, so it stays the same all day. Nothing is saved except when the day's building was first looked at.
   Every building has to pass fair() before it is used. If none does, the drawn one from areas.js is used.
   A room: w: its least width. on: ground, up, or both if not given. prize: it holds a locked prize.
   has: what stands in it. Each object's id must be used only once in the whole set, and never renamed.
   tests/shuffle.check.js builds every day for years ahead and checks each one. */
var SHUFFLE = {
  shop: {
    text: 'The back streets are full of looted shops. Every day a different one.',
    streets: ['Mill Lane', 'Tar Street', 'Chandler Row', 'Gull Alley', 'Rope Walk', 'Salt Hill', 'Lantern Street', 'Cooper Yard', 'Eel Lane', 'Weir Street', 'Pilot Steps', 'Candle Court'],
    // rooms on each floor, from the ground up, and how wide the building may be
    shapes: [
      { rooms: [5, 5], wide: [150, 168], ladders: [3, 4] },
      { rooms: [5, 4], wide: [146, 160], ladders: [3, 3] },
      { rooms: [4, 3, 3], wide: [116, 132], ladders: [2, 2] },
      { rooms: [3, 4, 3], wide: [126, 140], ladders: [2, 2] },
      { rooms: [3, 3, 4], wide: [116, 132], ladders: [2, 2] }
    ],
    ways: [['Street', 'Boat'], ['Side alley', 'Boat'], ['Back gate', 'Boat'], ['Loading door', 'Boat']],
    rooms: [
      // the three kinds of prize: every building has one of each
      { name: 'Cash office', w: 24, prize: 'cash', has: [{ id: 'qcash', type: 'lockbox', name: 'Cash box', lock: 1, loot: 'shopCash', rolls: 2, time: 1.5, draw: 'safe' }] },
      { name: 'Back counter', w: 30, prize: 'cash', on: 'ground', has: [{ id: 'qtill', type: 'lockbox', name: 'Till', lock: 1, loot: 'shopCash', rolls: 2, time: 1.5, draw: 'safe' }, { id: 'qtillhide', type: 'hide', name: 'Broom cupboard' }] },
      { name: 'Office', w: 34, prize: 'files', has: [{ id: 'qfiles', type: 'lockbox', name: 'Filing cabinet', lock: 2, loot: 'shopFiles', rolls: 2, time: 2, draw: 'drawers' }, { id: 'qdesk', type: 'container', name: 'Desk', loot: 'shopDesk', rolls: 2, time: 2, draw: 'desk' }] },
      { name: 'Record room', w: 28, prize: 'files', on: 'up', has: [{ id: 'qrecords', type: 'lockbox', name: 'Steel drawers', lock: 2, loot: 'shopFiles', rolls: 2, time: 2, draw: 'drawers' }, { id: 'qrecordhide', type: 'hide', name: 'Tall cupboard' }] },
      { name: 'Box room', w: 26, prize: 'safe', on: 'up', has: [{ id: 'qsafe', type: 'lockbox', name: 'Family safe', lock: 2, loot: 'shopSafe', rolls: 2, time: 2, draw: 'safe' }] },
      { name: 'Back bedroom', w: 30, prize: 'safe', on: 'up', has: [{ id: 'qbedsafe', type: 'lockbox', name: 'Wall safe', lock: 2, loot: 'shopSafe', rolls: 2, time: 2, draw: 'safe' }, { id: 'qbedcurtain', type: 'hide', look: 'cloth', name: 'Heavy curtain' }] },
      // the rest
      { name: 'Shop floor', w: 38, on: 'ground', has: [{ id: 'qshelf', type: 'container', name: 'Shelves', loot: 'shopShelf', rolls: 2, time: 2.5, draw: 'shelf' }, { id: 'qshelfhide', type: 'hide', name: 'Store cupboard' }, { id: 'qcounter', type: 'container', name: 'Counter', loot: 'shopCounter', rolls: 2, time: 2, draw: 'desk' }] },
      { name: 'Storeroom', w: 26, on: 'ground', has: [{ id: 'qstock', type: 'container', name: 'Stock boxes', loot: 'shopStore', rolls: 2, time: 3, draw: 'crate' }] },
      { name: 'Cold room', w: 28, on: 'ground', has: [{ id: 'qfridge', type: 'container', name: 'Big fridge', loot: 'shopStore', rolls: 2, time: 2.5, draw: 'fridge' }, { id: 'qfridgehide', type: 'hide', look: 'cloth', name: 'Plastic curtain' }] },
      { name: 'Back yard', w: 26, on: 'ground', has: [{ id: 'qbins', type: 'container', name: 'Rubbish bins', loot: 'shopBins', rolls: 2, time: 1.5, draw: 'bin' }] },
      { name: 'Garage', w: 32, on: 'ground', has: [{ id: 'qbench', type: 'container', name: 'Workbench', loot: 'shopGarage', rolls: 3, time: 2.5, draw: 'desk' }, { id: 'qbenchhide', type: 'hide', name: 'Tool cupboard' }] },
      { name: 'Delivery bay', w: 34, on: 'ground', has: [{ id: 'qcrates', type: 'container', name: 'Crates', loot: 'shopGarage', rolls: 3, time: 2.5, draw: 'crate' }, { id: 'qsacks', type: 'container', name: 'Sacks', loot: 'shopBins', rolls: 1, time: 1.5, draw: 'bag' }] },
      { name: 'Wash house', w: 28, on: 'ground', has: [{ id: 'qbasket', type: 'container', name: 'Laundry basket', loot: 'shopBath', rolls: 2, time: 1.5, draw: 'bin' }, { id: 'qsheets', type: 'hide', look: 'cloth', name: 'Hanging sheets' }] },
      { name: 'Bar', w: 34, on: 'ground', has: [{ id: 'qbar', type: 'container', name: 'Bar', loot: 'shopHome', rolls: 3, time: 2, draw: 'desk' }, { id: 'qcoats', type: 'hide', look: 'cloth', name: 'Coat rack' }] },
      { name: 'Flat', w: 34, on: 'up', has: [{ id: 'qkitchen', type: 'container', name: 'Kitchen', loot: 'shopHome', rolls: 2, time: 2.5, draw: 'drawers' }, { id: 'qwardrobe', type: 'hide', name: 'Wardrobe' }] },
      { name: 'Bathroom', w: 26, on: 'up', has: [{ id: 'qbath', type: 'container', name: 'Bathroom cabinet', loot: 'shopBath', rolls: 2, time: 1.5, draw: 'cabinet' }, { id: 'qshower', type: 'hide', look: 'cloth', name: 'Shower curtain' }] },
      { name: 'Bedroom', w: 30, on: 'up', has: [{ id: 'qdrawers', type: 'container', name: 'Chest of drawers', loot: 'shopDesk', rolls: 2, time: 2, draw: 'drawers' }, { id: 'qbedhide', type: 'hide', name: 'Wardrobe' }] },
      { name: 'Dining room', w: 30, on: 'up', has: [{ id: 'qsideboard', type: 'container', name: 'Sideboard', loot: 'shopHome', rolls: 3, time: 2, draw: 'drawers' }] },
      { name: 'Sewing room', w: 32, on: 'up', has: [{ id: 'qfabric', type: 'container', name: 'Fabric chest', loot: 'shopDesk', rolls: 2, time: 2, draw: 'chest' }, { id: 'qmannequins', type: 'hide', look: 'cloth', name: 'Dress rail' }] },
      { name: 'Junk room', w: 32, on: 'up', has: [{ id: 'qtrunk', type: 'container', name: 'Old trunk', loot: 'shopGarage', rolls: 3, time: 2.5, draw: 'chest' }, { id: 'qtools', type: 'container', name: 'Toolbox', loot: 'shopCounter', rolls: 1, time: 2, draw: 'toolbox' }] },
      { name: 'Pantry', w: 26, on: 'up', has: [{ id: 'qpantry', type: 'container', name: 'Pantry shelves', loot: 'shopShelf', rolls: 2, time: 2, draw: 'shelf' }] }
    ]
  }
};

var Shuffle = (function () {
  var made = {};

  // Random numbers that are always the same for the same text
  function dice(text) {
    var h = 2166136261, i;
    for (i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return function () { h = (h + 0x6D2B79F5) | 0; var t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function int(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function pick(r, list) { return list[Math.floor(r() * list.length)]; }
  function mix(r, list) { list = list.slice(); for (var i = list.length - 1; i > 0; i--) { var j = int(r, 0, i), t = list[i]; list[i] = list[j]; list[j] = t; } return list; }

  // ---------- Putting one together ----------
  // Returns an area like those in areas.js, or null when the pieces did not fit.
  function make(id, r, shape) {
    var set = SHUFFLE[id], base = AREAS[id], W = int(r, shape.wide[0], shape.wide[1]), F = shape.rooms.length;
    var way = pick(r, set.ways), i, f, k;
    // Which rooms: the way in, one of each prize, and others to fill the floors
    var floors = shape.rooms.map(function () { return []; }), pool = mix(r, set.rooms), chosen = [{ name: way[0], w: 20, on: 'ground', has: [{ id: 'exit', type: 'exit', name: way[1] }] }], prizes = {};
    pool.forEach(function (m) { if (m.prize && !prizes[m.prize]) { prizes[m.prize] = true; chosen.push(m); } });
    pool.forEach(function (m) { if (!m.prize) chosen.push(m); });
    chosen.forEach(function (m) {
      var fit = []; for (f = 0; f < F; f++) if (floors[f].length < shape.rooms[f] && (!m.on || (m.on === 'ground') === (f === 0))) fit.push(f);
      if (fit.length) { m = Object.assign({}, m, { f: pick(r, fit) }); floors[m.f].push(m); }
    });
    // Not worth about the same as the drawn building: no need to place anything
    if (!fairWorth({ objects: [].concat.apply([], [].concat.apply([], floors).map(function (m) { return m.has; })) }, id)) return null;
    for (f = 0; f < F; f++) {
      if (floors[f].length < shape.rooms[f]) return null;
      floors[f] = mix(r, floors[f]);
      var spare = W - floors[f].reduce(function (n, m) { return n + m.w; }, 0), at = 0;
      if (spare < 0) return null;
      // the room that is left over is shared out, more to some than to others
      var parts = floors[f].map(function () { return 0.4 + r(); }), sum = parts.reduce(function (n, v) { return n + v; }, 0), gone = 0;
      floors[f].forEach(function (m, n) { gone += parts[n]; m.a = at; at += m.w; m.b = at + Math.round(spare * gone / sum); });
      floors[f].forEach(function (m, n) { if (n) m.a = floors[f][n - 1].b; });
      if (floors[f].some(function (m) { return m.b - m.a > 54; })) return null;
    }
    function room(f, x) { return floors[f].filter(function (m) { return x < m.b; })[0]; }

    // Ladders: one near each end, so the ends are not dead ends, and some between
    var ladders = [];
    for (f = 0; f < F - 1; f++) {
      var want = int(r, shape.ladders[0], shape.ladders[1]), pairs = {};
      for (k = 0; k < want; k++) {
        for (i = 0; i < 40; i++) {
          var x = k === 0 ? int(r, 6, Math.round(W * 0.25)) : k === 1 ? int(r, Math.round(W * 0.75), W - 6) : int(r, 6, W - 6), lo = room(f, x), hi = room(f + 1, x), pair = lo.name + '/' + hi.name;
          if (x - lo.a < 6 || lo.b - x < 6 || x - hi.a < 6 || hi.b - x < 6 || pairs[pair]) continue;
          if (ladders.some(function (l) { return Math.abs(l.x - x) < (l.f === f ? 16 : 9); })) continue;
          pairs[pair] = true; ladders.push({ f: f, x: x }); break;
        }
        if (i === 40) return null;
      }
    }

    // Furniture, clear of walls, ladders and each other
    var objects = [];
    function free(f, x, gap) {
      return !objects.some(function (o) { return o.f === f && Math.abs(o.x - x) < gap; }) &&
        !ladders.some(function (l) { return (l.f === f && Math.abs(l.x - x) < 7) || (l.f + 1 === f && Math.abs(l.x - x) < 6); });
    }
    for (f = 0; f < F; f++) for (k = 0; k < floors[f].length; k++) {
      var m = floors[f][k], things = mix(r, m.has);
      // a few tries for each room, choosing only among the spots that are still free
      var clear = [], placed = [];
      for (var ox = m.a + 6; ox <= m.b - (m.has[0].id === 'exit' ? 10 : 6); ox++) if (free(f, ox, 9)) clear.push(ox);
      for (i = 0; i < 12 && placed.length < things.length; i++) {
        var spots = clear; placed = [];
        for (var q = 0; q < things.length && spots.length; q++) {
          var at2 = pick(r, spots); placed.push(Object.assign({}, things[q], { f: f, x: at2 }));
          spots = spots.filter(function (s) { return Math.abs(s - at2) >= 9; });
        }
      }
      if (placed.length < things.length) return null;
      objects = objects.concat(placed);
    }

    objects.sort(function (p, q) { return (q.type === 'exit') - (p.type === 'exit'); });   // the game expects the way out first

    // Doors, and one or two locks beside the prizes
    var doors = [];
    for (f = 0; f < F; f++) for (k = 1; k < floors[f].length; k++) doors.push({ f: f, x: floors[f][k].a });
    var locks = mix(r, doors.filter(function (d) { return room(d.f, d.x).prize || room(d.f, d.x - 1).prize; })).slice(0, int(r, 1, 2));
    locks.forEach(function (d) { d.lock = r() < 0.7 ? 1 : 2; });

    var a = { name: base.name, stars: base.stars, stamina: base.stamina, time: base.time, keepChance: base.keepChance, rivalChance: base.rivalChance, roof: base.roof, text: set.text,
      wide: W, mixed: true, paint: int(r, 0, 11), floors: floors.map(function (fl) { return fl.map(function (m) { return [m.a, m.b, m.name]; }); }), doors: doors, ladders: ladders, objects: objects, enemies: [] };

    // People and animals
    var news = [], rooms = reach(a), ex = objects[0], list = [];
    floors.forEach(function (fl, f) { fl.forEach(function (m, n) { if (rooms[f + ':' + n] !== undefined && m.has[0].id !== 'exit') list.push({ f: f, n: n, m: m, far: rooms[f + ':' + n] }); }); });
    function inside(q) { return int(r, q.m.a + 5, q.m.b - 5); }
    var walkers = mix(r, list.filter(function (q) { return q.far >= 2; })), mood = r();
    if (walkers.length < 4) return null;
    if (mood < 0.15) {
      // Somebody asleep, and nobody walking
      var bed = walkers.filter(function (q) { return q.f > 0; })[0]; if (!bed) return null;
      a.enemies.push({ type: 'scav', f: bed.f, x: inside(bed), patrol: [bed.m.a + 4, bed.m.b - 4], asleep: true }); news.push('Somebody is snoring.');
    } else {
      var stops = walkers.slice(0, int(r, 4, 5)), levels = {}; stops.forEach(function (q) { levels[q.f] = true; });
      if (Object.keys(levels).length < 2) return null;
      var start = stops[stops.length - 1];
      a.enemies.push({ type: 'scav', f: start.f, x: inside(start), patrol: [start.m.a + 4, start.m.b - 4], route: stops.map(function (q) { return [q.f, inside(q)]; }) });
      news.push(start.f ? 'Footsteps upstairs.' : 'Footsteps close by.');
    }
    var used = a.enemies[0], more = r(), yard = mix(r, list.filter(function (q) { return q.f === 0 && q.m.b - q.m.a >= 26; }))[0];
    if (more < 0.65 && yard) { a.enemies.push({ type: 'dog', f: 0, x: inside(yard), patrol: [yard.m.a + 3, yard.m.b - 3] }); news.push('A dog barks.'); }
    else if (more < 0.9 && mood >= 0.15) {
      var bed2 = walkers.filter(function (q) { return q.f > 0 && !(used.route || []).some(function (p) { return p[0] === q.f && p[1] > q.m.a && p[1] < q.m.b; }); })[0];
      if (bed2) { a.enemies.push({ type: 'scav', f: bed2.f, x: inside(bed2), patrol: [bed2.m.a + 4, bed2.m.b - 4], asleep: true }); news.push('Somebody is snoring.'); }
    }

    // Small things: doors left open (never beside the way in or the dog), a dropped pack
    function shut(m) { return m.has[0].id === 'exit' || a.enemies.some(function (e) { return e.type === 'dog' && m.f === 0 && e.x > m.a && e.x < m.b; }); }
    var open = doors.map(function (d, n) { return d.lock || shut(room(d.f, d.x)) || shut(room(d.f, d.x - 1)) ? -1 : n; }).filter(function (n) { return n >= 0 && r() < 0.2; }), pack = null;
    if (r() < CFG.levels.packChance) { k = pick(r, list); for (i = 0; i < 20 && !pack; i++) { var px = int(r, k.m.a + 4, k.m.b - 4); if (free(k.f, px, 7)) pack = [k.f, px]; } }
    a.today = { text: pick(r, set.streets) + ', ' + ['', '', 'two', 'three'][F] + ' floors. ' + news.join(' '), open: open, enemies: {}, pack: pack };
    return a;
  }

  // ---------- Is it fair? ----------
  function roomAt(a, f, x) { for (var i = 0; i < a.floors[f].length; i++) if (x < a.floors[f][i][1]) return i; return a.floors[f].length - 1; }
  function links(a) {
    return a.doors.map(function (d) { var n = roomAt(a, d.f, d.x); return { a: d.f + ':' + (n - 1), b: d.f + ':' + n, x: d.x, lock: d.lock || 0, s: CFG.scav.doorSeconds }; })
      .concat(a.ladders.map(function (l) { return { a: l.f + ':' + roomAt(a, l.f, l.x), b: (l.f + 1) + ':' + roomAt(a, l.f + 1, l.x), x: l.x, lock: 0, s: CFG.scav.climbSeconds }; }));
  }
  // How many doors and ladders from the way in to each room, without opening a lock. keys: with every lock open
  function reach(a, keys) {
    var ls = links(a), ex = a.objects[0], from = ex.f + ':' + roomAt(a, ex.f, ex.x), got = {}, q = [from]; got[from] = 0;
    while (q.length) { var n = q.shift(); ls.forEach(function (l) { if (l.lock && !keys) return; var o = l.a === n ? l.b : l.b === n ? l.a : null; if (o && got[o] === undefined) { got[o] = got[n] + 1; q.push(o); } }); }
    return got;
  }
  // Seconds of walking from a spot to the nearest hiding place, without opening a lock
  function toHide(a, f, x) {
    var ls = links(a), hides = a.objects.filter(function (o) { return o.type === 'hide'; }), open = [{ r: f + ':' + roomAt(a, f, x), x: x, t: 0 }], best = {}, out = Infinity;
    while (open.length) {
      open.sort(function (p, q) { return p.t - q.t; }); var n = open.shift();
      if (n.t >= out) break;
      if (best[n.r + '@' + n.x]) continue; best[n.r + '@' + n.x] = true;
      hides.forEach(function (o) { if (o.f + ':' + roomAt(a, o.f, o.x) === n.r) out = Math.min(out, n.t + Math.abs(o.x - n.x) / CFG.scav.walkSpeed); });
      ls.forEach(function (l) { var to = l.lock ? null : l.a === n.r ? l.b : l.b === n.r ? l.a : null; if (to) open.push({ r: to, x: l.x, t: n.t + Math.abs(l.x - n.x) / CFG.scav.walkSpeed + l.s }); });
    }
    return out;
  }
  // What everything in a building is worth on average, in the simple points of CFG.levels.worth
  var tables = {};
  function worth(a) {
    return a.objects.reduce(function (sum, o) {
      if (!o.loot) return sum;
      if (!tables[o.loot]) {
        var t = CFG.loot[o.loot], all = t.reduce(function (n, e) { return n + e[1]; }, 0);
        tables[o.loot] = t.reduce(function (n, e) { return n + e[1] / all * (e[2] + e[3]) / 2 * (CFG.levels.worth[e[0]] || 1); }, 0);
      }
      return sum + o.rolls * tables[o.loot];
    }, 0);
  }
  var full = {};
  function fairWorth(a, id) { full[id] = full[id] || worth(AREAS[id]); var w = worth(a) / full[id]; return w >= CFG.levels.worthFrom && w <= CFG.levels.worthTo; }
  function fair(a, id) {
    var ls = links(a), near = reach(a), all = reach(a, true), L = CFG.levels, deg = {}, list = [];
    function where(o) { return o.f + ':' + roomAt(a, o.f, o.x); }
    ls.forEach(function (l) { deg[l.a] = (deg[l.a] || 0) + 1; deg[l.b] = (deg[l.b] || 0) + 1; });
    a.floors.forEach(function (fl, f) { fl.forEach(function (m, n) { list.push({ f: f, k: f + ':' + n, m: m }); }); });
    var loot = a.objects.filter(function (o) { return o.loot; });
    // The quick questions first
    return a.objects.filter(function (o) { return o.type === 'lockbox'; }).length === 3 &&
      fairWorth(a, id) &&
      list.every(function (q) { return all[q.k] !== undefined; }) &&                                                            // every room can be reached
      list.every(function (q) { return deg[q.k] > 1 || near[q.k] === 0 || loot.some(function (o) { return where(o) === q.k; }); }) &&   // no dead end without something in it
      ls.filter(function (l) { return !l.lock; }).length - Object.keys(near).length + 1 >= 1 &&                                  // a way round without a key
      loot.filter(function (o) { return o.type === 'container' && near[where(o)] !== undefined; }).length >= 5 &&               // enough without a lockpick
      a.objects.every(function (o) { return o.type !== 'lockbox' || all[where(o)] >= 2; }) &&                                   // a prize is never next to the way in
      a.enemies.every(function (e) { return near[where(e)] >= (e.type === 'dog' ? 1 : 2); }) &&                                 // nobody waits beside the way in
      list.every(function (q) { return !near[q.k] || Math.max(toHide(a, q.f, q.m[0] + 2), toHide(a, q.f, q.m[1] - 2)) <= L.hideSeconds; });   // somewhere to hide
  }

  // The building for this day. seed: the date.
  function build(id, seed) {
    var k = id + '|' + seed;
    if (!SHUFFLE[id]) return AREAS[id];
    if (!made[k]) {
      var shapes = mix(dice(k), SHUFFLE[id].shapes);   // the date picks the shape, and another one only if nothing fits
      for (var i = 0; i < 1000 && !made[k]; i++) { var a = make(id, dice(k + '|' + i), shapes[Math.floor(i / 200) % shapes.length]); if (a && fair(a, id)) { a.tries = i + 1; made[k] = a; } }
      if (!made[k]) made[k] = AREAS[id];
    }
    return made[k];
  }
  return { build: build, worth: worth, has: function (id) { return !!SHUFFLE[id]; } };
})();
