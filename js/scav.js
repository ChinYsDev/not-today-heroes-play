/* The scavenging scene: one survivor inside one building, drawn from the side. */
var Scav = (function () {
  var S = null;               // the running trip, or null
  var canvas, ctx, raf = 0, lastT = 0, cb = null;
  var layout = null, ro = null;

  // ---------- Setup ----------
  function start(areaId, crewIndex, equip, callbacks) {
    var d = Save.data, a = AREAS[areaId], s = d.crew[crewIndex];
    var info = CFG.survivors[s.id], spec = CFG.specs[info.spec];
    var st = Game.areaState(areaId);
    cb = callbacks;
    S = {
      areaId: areaId, a: a, st: st, s: s, info: info, spec: spec,
      time: a.time, warned: false, paused: false, over: false,
      p: { f: 0, x: a.objects[0].x + 4, hp: s.hp, hidden: false, climb: null, action: null, cd: 0, face: 1, hurtT: 0, swingT: 0, walkT: 0, runE: CFG.scav.runMax, running: false, restT: 0, stepT: 0 },
      sel: 0, useHeld: false, near: null,
      inv: { weapon: equip.weapon || null, tools: equip.tools.map(function (t) { return t && t.n > 0 ? { id: t.id, n: t.n } : null; }), bag: [] },
      bagMax: Game.bagSlots(s),
      doors: a.doors.map(function (dr, i) { var lv = dr.lock === true ? 2 : (dr.lock || 0); return { f: dr.f, x: dr.x, lock: lv, locked: !!lv && st.open.indexOf('door' + i) < 0, open: false }; }),
      objs: {}, enemies: [], seen: {}, fog: {}, fx: [], rings: [], shake: 0, log: { found: {} }
    };
    while (S.inv.tools.length < CFG.scav.toolSlots) S.inv.tools.push(null);
    a.objects.forEach(function (o) {
      var mem = st.objs[o.id] || {};
      S.objs[o.id] = { def: o, searched: !!mem.searched, opened: o.type !== 'lockbox' || !!mem.opened, items: mem.items || null };
    });
    a.enemies.forEach(function (e, i) {
      if (st.dead.indexOf(i) >= 0) return;
      var def = CFG.enemies[e.type];
      S.enemies.push({ i: i, type: e.type, def: def, f: e.f, x: e.x, hp: def.hp, state: 'patrol', aware: 0, dir: 1,
        patrol: e.patrol.slice(), tx: e.patrol[1], wait: 0, cd: 0, lost: 0, lastX: e.x, hurtT: 0 });
    });
    S.seen[key(0, roomAt(0, S.p.x))] = true;
    regions();
    canvas = document.getElementById('scene');
    ctx = canvas.getContext('2d');
    UI.scavHud(S);
    resize();
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(canvas.parentNode); }
    lastT = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    if (ro) { ro.disconnect(); ro = null; }
    S = null;
  }

  // ---------- Geometry ----------
  function key(f, r) { return f + ':' + r; }
  function rooms(f) { return S.a.floors[f]; }
  function roomAt(f, x) {
    var rs = rooms(f);
    for (var i = 0; i < rs.length; i++) if (x < rs[i][1] || i === rs.length - 1) return i;
    return rs.length - 1;
  }
  function doorBetween(f, r1, r2) {
    var x = rooms(f)[Math.min(r1, r2)][1];
    for (var i = 0; i < S.doors.length; i++) if (S.doors[i].f === f && Math.abs(S.doors[i].x - x) < 0.01) return S.doors[i];
    return null;
  }
  function neighbours(f, r) {
    var out = [], rs = rooms(f);
    [r - 1, r + 1].forEach(function (r2) {
      if (r2 < 0 || r2 >= rs.length) return;
      var dr = doorBetween(f, r, r2);
      if (dr && !dr.locked) out.push({ f: f, r: r2, via: 'door', x: dr.x });
    });
    S.a.ladders.forEach(function (l) {
      if (l.f === f && roomAt(f, l.x) === r && S.a.floors[f + 1]) out.push({ f: f + 1, r: roomAt(f + 1, l.x), via: 'ladder', x: l.x });
      if (l.f + 1 === f && roomAt(f, l.x) === r) out.push({ f: l.f, r: roomAt(l.f, l.x), via: 'ladder', x: l.x });
    });
    return out;
  }
  // Breadth-first search over rooms. Returns the list of steps, or null if there is no way.
  function route(f0, x0, f1, x1) {
    var start = key(f0, roomAt(f0, x0)), goal = key(f1, roomAt(f1, x1));
    var prev = {}, q = [{ f: f0, r: roomAt(f0, x0) }];
    prev[start] = true;
    while (q.length) {
      var n = q.shift(), k = key(n.f, n.r);
      if (k === goal) break;
      neighbours(n.f, n.r).forEach(function (m) {
        var mk = key(m.f, m.r);
        if (prev[mk]) return;
        prev[mk] = { from: n, via: m.via, x: m.x, to: m };
        q.push(m);
      });
    }
    if (!prev[goal]) return null;
    var edges = [], cur = goal;
    while (cur !== start) { var e = prev[cur]; edges.unshift(e); cur = key(e.from.f, e.from.r); }
    var steps = [];
    edges.forEach(function (e) {
      steps.push({ walk: e.x });
      if (e.via === 'ladder') steps.push({ climb: e.to.f });
    });
    steps.push({ walk: x1 });
    return steps;
  }
  // Each enemy keeps to the rooms on its own floor that its doors connect.
  function regions() {
    S.enemies.forEach(function (e) {
      var rs = rooms(e.f), r = roomAt(e.f, e.x), lo = r, hi = r;
      while (lo > 0) { var dl = doorBetween(e.f, lo - 1, lo); if (dl && !dl.locked) lo--; else break; }
      while (hi < rs.length - 1) { var dh = doorBetween(e.f, hi, hi + 1); if (dh && !dh.locked) hi++; else break; }
      e.lo = rs[lo][0] + 2; e.hi = rs[hi][1] - 2;
      if (e.def.guard) { e.lo = Math.max(e.lo, e.patrol[0]); e.hi = Math.min(e.hi, e.patrol[1]); }
    });
  }
  function sameRoom(f1, x1, f2, x2) { return f1 === f2 && roomAt(f1, x1) === roomAt(f2, x2); }
  function playerRoomKey() { return S.p.climb ? null : key(S.p.f, roomAt(S.p.f, S.p.x)); }

  // ---------- Inventory ----------
  function stackOf(id) { return CFG.items[id].stack; }
  function count(id) {
    var n = S.inv.weapon === id ? 1 : 0;
    S.inv.tools.concat(S.inv.bag).forEach(function (sl) { if (sl && sl.id === id) n += sl.n; });
    return n;
  }
  function take(id, n) {
    var lists = [S.inv.tools, S.inv.bag];
    for (var l = 0; l < 2 && n > 0; l++) {
      var list = lists[l];
      for (var i = 0; i < list.length && n > 0; i++) {
        var sl = list[i];
        if (!sl || sl.id !== id) continue;
        var t = Math.min(n, sl.n); sl.n -= t; n -= t;
        if (sl.n <= 0) { if (l === 0) list[i] = null; else { list.splice(i, 1); i--; } }
      }
    }
    return n === 0;
  }
  // Puts up to n of an item in the backpack. Returns how many fitted.
  function add(id, n) {
    var put = 0, max = stackOf(id);
    S.inv.bag.forEach(function (sl) {
      if (sl.id === id && sl.n < max && n > 0) { var t = Math.min(n, max - sl.n); sl.n += t; n -= t; put += t; }
    });
    while (n > 0 && S.inv.bag.length < S.bagMax) { var t2 = Math.min(n, max); S.inv.bag.push({ id: id, n: t2 }); n -= t2; put += t2; }
    return put;
  }
  function carried() {
    var c = {};
    if (S.inv.weapon) c[S.inv.weapon] = 1;
    S.inv.tools.concat(S.inv.bag).forEach(function (sl) { if (sl && sl.n > 0) c[sl.id] = (c[sl.id] || 0) + sl.n; });
    return c;
  }
  // ---------- Weight ----------
  function carriedKg() {
    var c = carried(), kg = 0;
    Object.keys(c).forEach(function (k) { kg += (CFG.items[k].kg || 0) * c[k]; });
    return Math.round(kg * 10) / 10;
  }
  function carryLimit() {
    return CFG.scav.carryKg + CFG.scav.carryPerStrength * S.info.str + (S.spec.bagBonus || 0) * 2;
  }
  // How fast the survivor moves with what they carry: 1 is full speed.
  function loadSpeed() {
    var r = carriedKg() / carryLimit(), sc = CFG.scav;
    if (r > 1) return sc.overloadSpeed;
    if (r <= sc.slowFrom) return 1;
    return 1 - (r - sc.slowFrom) / (1 - sc.slowFrom) * (1 - sc.slowestSpeed);
  }
  function lockLevel(t) {
    var lv = t.kind === 'door' ? t.door.lock : t.obj.def.lock;
    return CFG.scav.locks[lv] ? lv : 2;
  }

  // The weapon in use. A gun with no ammo left means fighting with fists.
  function weapon() {
    var w = CFG.weapons[S.inv.weapon];
    if (!w || (w.ammo && count(w.ammo) < 1)) return CFG.weapons.fists;
    return w;
  }
  function equipFromBag(i) {
    var sl = S.inv.bag[i];
    if (!sl || CFG.items[sl.id].kind !== 'weapon') return;
    var old = S.inv.weapon;
    S.inv.weapon = sl.id;
    if (old) S.inv.bag[i] = { id: old, n: 1 }; else S.inv.bag.splice(i, 1);
    say(CFG.items[sl.id].name + ' ready', '#e8dcc0');
    UI.scavHud(S);
  }

  // ---------- Effects ----------
  function say(text, color, f, x) {
    S.fx.push({ text: text, color: color || '#fff', f: f === undefined ? S.p.f : f, x: x === undefined ? S.p.x : x, t: 0 });
  }
  // A sound. With range, only enemies that close hear it (range2 for the floors above and below).
  function noise(level, f, x, range, range2) {
    S.rings.push({ f: f, x: x, t: 0, level: level, small: !!range });
    S.enemies.forEach(function (e) {
      if (e.state === 'alert' || e.hp <= 0) return;
      var dx = Math.abs(e.x - x), hear;
      if (range) hear = (e.f === f && dx < range) || (Math.abs(e.f - f) === 1 && dx < range2);
      else hear = e.f === f || (Math.abs(e.f - f) === 1 && dx < CFG.scav.noiseRangeOtherFloor * level);
      if (!hear) return;
      e.state = 'investigate';
      e.tx = Math.max(e.lo, Math.min(e.hi, x));
      e.wait = 0;
    });
  }

  // ---------- Input ----------
  function canAct() { return S && !S.paused && !S.over && !S.p.climb; }

  // The nearest thing the survivor can use: an object, a locked door or a ladder.
  function findNear() {
    var p = S.p, best = null, bd = 99;
    if (p.climb) return null;
    Object.keys(S.objs).forEach(function (id) {
      var o = S.objs[id], d = o.def;
      if (d.f !== p.f || !sameRoom(d.f, d.x, p.f, p.x)) return;
      var dd = Math.abs(d.x - p.x);
      if (dd > 6 || dd >= bd) return;
      var label;
      if (d.type === 'exit') label = 'Leave';
      else if (d.type === 'hide') label = p.hidden ? 'Come out' : 'Hide';
      else if (!o.opened) label = 'Unlock';
      else if (!o.searched) label = 'Search';
      else label = o.items && Object.keys(o.items).length ? 'Take' : 'Empty';
      bd = dd; best = { kind: 'obj', obj: o, f: d.f, x: d.x, label: label, name: d.name };
    });
    S.doors.forEach(function (dr, i) {
      if (dr.f !== p.f) return;
      var dd = Math.abs(dr.x - p.x);
      if (dd > 4 || dd >= bd) return;
      var label = dr.locked ? 'Unlock' : dr.open ? 'Close' : 'Open';
      bd = dd; best = { kind: 'door', door: dr, idx: i, f: dr.f, x: dr.x, label: label, name: dr.locked ? 'Door, ' + CFG.scav.locks[dr.lock].name.toLowerCase() : 'Door' };
    });
    S.a.ladders.forEach(function (l) {
      var dd = Math.abs(l.x - p.x) + 1;   // other things win when they are as close
      if (dd > 4 || dd >= bd) return;
      if (l.f === p.f && S.a.floors[l.f + 1]) { bd = dd; best = { kind: 'ladder', to: l.f + 1, f: p.f, x: l.x, label: 'Climb up' }; }
      else if (l.f + 1 === p.f) { bd = dd; best = { kind: 'ladder', to: l.f, f: p.f, x: l.x, label: 'Climb down' }; }
    });
    return best;
  }

  function interact() {
    if (!canAct()) return;
    var p = S.p, n = findNear();
    if (p.action) p.action = null;
    if (!n) { say('Nothing to use here', '#cfd8dc'); return; }
    if (n.kind === 'ladder') { climb(n.to, n.x); return; }
    if (n.kind === 'door') {
      if (n.door.locked) lockChoice(n);
      else { p.hidden = false; p.action = { type: 'door', t: 0, total: CFG.scav.doorSeconds, door: n.door }; }
      return;
    }
    if (n.obj.def.type === 'hide' && p.hidden) { p.hidden = false; say('Out of hiding', '#9fb7c9'); return; }
    p.face = Math.sign(n.x - p.x) || p.face;
    arrive(n);
  }

  function climb(to, x) {
    var p = S.p;
    p.hidden = false; p.action = null;
    p.x = x;
    p.climb = { from: p.f, to: to, t: 0 };
  }

  // Which item the Use button will use: 0 is the weapon, 1 and 2 are the tool slots.
  function select(i) {
    if (!S || S.over) return;
    if (i < 0) i = (S.sel + 1) % (1 + S.inv.tools.length);
    if (i > 0 && !S.inv.tools[i - 1]) { say('That slot is empty', '#cfd8dc'); return; }
    S.sel = i;
    UI.scavHud(S);
  }
  function selectedItem() {
    if (S.sel > 0) {
      var t = S.inv.tools[S.sel - 1];
      if (t && t.n > 0) return t.id;
      S.sel = 0;
    }
    return null;   // the weapon
  }

  function useDown() {
    if (!S || S.over) return;
    S.useHeld = true;
    if (!canAct()) return;
    var id = selectedItem();
    if (!id) { attack(true); return; }
    if (id === 'bandage') { useBandage(); return; }
    if (id === 'lockpick' || id === 'crowbar') {
      var n = findNear();
      var lock = n && ((n.kind === 'door' && n.door.locked) || (n.kind === 'obj' && !n.obj.opened)) ? n : null;
      if (!lock) { say('Get close to a lock first', '#f0b37a'); return; }
      S.p.hidden = false;
      S.p.action = lockAction(id === 'lockpick' ? 'pick' : 'pry', lock);
      return;
    }
    say('You cannot use ' + CFG.items[id].name.toLowerCase() + ' here', '#cfd8dc');
  }
  function useUp() { if (S) S.useHeld = false; }

  // Attack with the weapon. A swing at nothing still takes time, but makes no noise.
  function attack(pressed) {
    var p = S.p;
    if (p.cd > 0) return;
    var w = weapon(), ranged = !!(w.ammo && count(w.ammo) > 0);
    var target = null, bd = 999;
    S.enemies.forEach(function (e) {
      if (e.hp <= 0 || !sameRoom(e.f, e.x, p.f, p.x)) return;
      var dd = Math.abs(e.x - p.x);
      if (!ranged && dd > w.range + 1) return;
      if (Math.sign(e.x - p.x) !== p.face && dd > 2) dd += 50;   // prefer the one in front
      if (dd < bd) { bd = dd; target = e; }
    });
    if (!target) {
      if (!pressed) return;
      if (ranged) { say('Nothing to shoot', '#cfd8dc'); return; }
      p.cd = w.iv * 0.6; p.swingT = 0.18; p.action = null;
      return;
    }
    p.face = Math.sign(target.x - p.x) || p.face;
    p.cd = w.iv; p.swingT = 0.18; p.action = null;
    hitEnemy(target);
    p.hidden = false;
  }

  function faceToward(clientX) {
    if (!canAct()) return;
    var r = canvas.getBoundingClientRect();
    var x = (clientX - r.left - layout.ox) / layout.bw * 100;
    if (Math.abs(x - S.p.x) > 1) S.p.face = x > S.p.x ? 1 : -1;
  }

  // Walk sideways, stopped by walls and closed doors.
  function walk(dx) {
    var p = S.p, rs = rooms(p.f), r = roomAt(p.f, p.x), m = 1.5;
    var nx = Math.max(m, Math.min(100 - m, p.x + dx));
    if (dx > 0 && r < rs.length - 1 && nx > rs[r][1] - m) {
      var dr = doorBetween(p.f, r, r + 1);
      if (!dr || !dr.open) nx = Math.min(nx, rs[r][1] - m);
    }
    if (dx < 0 && r > 0 && nx < rs[r][0] + m) {
      var dl = doorBetween(p.f, r - 1, r);
      if (!dl || !dl.open) nx = Math.max(nx, rs[r][0] + m);
    }
    p.x = nx;
    var rk = key(p.f, roomAt(p.f, p.x));
    if (!S.seen[rk]) S.seen[rk] = true;
  }

  // ---------- Actions ----------
  function arrive(t) {
    if (t.kind === 'door') { lockChoice(t); return; }
    var o = t.obj, type = o.def.type;
    if (type === 'exit') { confirmLeave(); return; }
    if (type === 'hide') {
      var watched = S.enemies.some(function (e) { return e.state === 'alert' && e.hp > 0 && canSee(e); });
      if (watched) { say('They are watching you!', '#ff8a7a'); return; }
      S.p.hidden = true; say('Hiding', '#9fb7c9'); return;
    }
    if (!o.opened) { lockChoice(t); return; }
    if (o.searched) { openLoot(o); return; }
    var time = o.def.time * (S.spec.workMult || 1);
    S.p.action = { type: 'search', t: 0, total: time, obj: o };
  }

  function lockChoice(t) {
    var hasPick = count('lockpick') > 0, hasBar = count('crowbar') > 0;
    var name = t.kind === 'door' ? 'Locked door' : t.obj.def.name;
    S.paused = true; S.useHeld = false;
    UI.lockChoice(name, hasPick, hasBar, CFG.scav.locks[lockLevel(t)], function (choice) {
      if (!S) return;
      S.paused = false;
      if (choice) S.p.action = lockAction(choice, t);
    });
  }
  function lockAction(kind, t) {
    var L = CFG.scav.locks[lockLevel(t)], work = S.spec.workMult || 1;
    return { type: kind, t: 0, total: (kind === 'pick' ? L.pickSeconds : L.prySeconds) * work, target: t };
  }

  function unlock(t) {
    if (t.kind === 'door') {
      t.door.locked = false;
      t.door.open = true;
      S.st.open.push('door' + t.idx);
      regions();
      say('Unlocked', '#cfe3a8', t.f, t.x);
    } else {
      t.obj.opened = true;
      remember(t.obj);
      say('Opened', '#cfe3a8', t.f, t.x);
      arrive(t);
    }
  }

  function actionDone(a) {
    if (a.type === 'search') {
      var o = a.obj;
      o.searched = true;
      o.items = Game.rollLoot(o.def, S.info.luck);
      remember(o);
      openLoot(o);
    } else if (a.type === 'pick') {
      if (Math.random() < CFG.scav.locks[lockLevel(a.target)].breakChance) {
        take('lockpick', 1);
        say('The lockpick broke!', '#ff8a7a');
        UI.scavHud(S);
        if (count('lockpick') > 0) S.p.action = { type: 'pick', t: 0, total: a.total, target: a.target };
      } else unlock(a.target);
    } else if (a.type === 'door') {
      a.door.open = !a.door.open;
    } else if (a.type === 'pry') {
      noise(1, S.p.f, S.p.x);
      say('CRACK!', '#ffd27a');
      unlock(a.target);
    }
  }

  function remember(o) {
    S.st.objs[o.def.id] = { searched: o.searched, opened: o.opened, items: o.items };
    Save.write();
  }

  function openLoot(o) {
    S.paused = true;
    UI.loot(o, S, {
      take: function (id) {
        var have = o.items[id] || 0;
        if (!have) return;
        var put = add(id, have);
        if (!put) { UI.toast('Your backpack is full. Leave something here to make room.'); return; }
        o.items[id] -= put;
        if (o.items[id] <= 0) delete o.items[id];
        S.log.found[id] = (S.log.found[id] || 0) + put;
        remember(o);
      },
      drop: function (i) {
        var sl = S.inv.bag[i];
        if (!sl) return;
        o.items[sl.id] = (o.items[sl.id] || 0) + sl.n;
        S.inv.bag.splice(i, 1);
        remember(o);
      },
      close: function () { S.paused = false; UI.scavHud(S); }
    });
  }

  function useBandage() {
    if (!S || S.over || count('bandage') < 1) return;
    if (S.p.hp >= CFG.health.max) { say('Not hurt', '#cfd8dc'); return; }
    take('bandage', 1);
    var h = CFG.bandageHeal * (S.info.spec === 'medic' ? CFG.medicBandageMult : 1);
    S.p.hp = Math.min(CFG.health.max, S.p.hp + h);
    say('+' + h, '#8fd18f');
    UI.scavHud(S);
  }

  function leave() {
    if (!S || S.over || !nearExit()) return;
    confirmLeave();
  }
  // Ask first, so a mistaken press does not end the trip.
  function confirmLeave() {
    S.paused = true; S.useHeld = false;
    UI.confirmLeave(S, function (yes) {
      if (!S) return;
      S.paused = false;
      if (yes) finish('home');
    });
  }
  function nearExit() {
    var ex = S.objs.exit.def;
    return !S.p.climb && S.p.f === ex.f && Math.abs(S.p.x - ex.x) < 7;
  }

  function finish(result, why) {
    if (S.over) return;
    S.over = true;
    var c = result === 'home' ? carried() : {};
    var lost = result === 'fail' ? carried() : {};
    var summary = { area: S.a.name, survivor: S.info.name, result: result, why: why || '', carried: c, lost: lost, found: S.log.found, hp: Math.round(S.p.hp) };
    Game.endTrip(result, c, S.p.hp);
    var done = cb.onEnd;
    setTimeout(function () { stop(); done(summary); }, result === 'fail' ? 900 : 300);
  }

  // ---------- Enemies ----------
  function canSee(e) {
    var p = S.p;
    return !p.hidden && !p.climb && sameRoom(e.f, e.x, p.f, p.x);
  }
  function detectTime(e) {
    var stealth = S.info.stealth;
    return e.def.detect * (1 + (CFG.scav.detectPerStealth / CFG.scav.detectBase) * (stealth - 1)) * (S.spec.detectMult || 1);
  }
  function moveToward(o, x, speed, dt) {
    var d = x - o.x;
    if (Math.abs(d) < 0.3) return true;
    var step = Math.sign(d) * Math.min(Math.abs(d), speed * dt);
    o.x += step; o.dir = Math.sign(d);
    return false;
  }

  function updateEnemy(e, dt) {
    if (e.hp <= 0) return;
    // Enemies open closed doors that are not locked when they walk up to them
    S.doors.forEach(function (dr) {
      if (dr.f === e.f && !dr.open && !dr.locked && Math.abs(dr.x - e.x) < 2.5) dr.open = true;
    });
    e.cd = Math.max(0, e.cd - dt);
    e.hurtT = Math.max(0, e.hurtT - dt);
    var p = S.p, sees = canSee(e), dist = Math.abs(p.x - e.x);
    if (e.state !== 'alert') {
      if (sees) {
        e.aware += dt / detectTime(e) * (dist < 12 ? 2 : 1);
        if (e.aware >= 1) {
          e.state = 'alert'; e.aware = 1; e.lost = 0;
          say('!', '#ff5a4a', e.f, e.x);
          if (p.action) p.action = null;
        }
      } else e.aware = Math.max(0, e.aware - dt * 0.4);
    }
    if (e.state === 'patrol') {
      if (e.wait > 0) { e.wait -= dt; return; }
      if (moveToward(e, Math.max(e.lo, Math.min(e.hi, e.tx)), e.def.speed * 0.4, dt)) {
        e.tx = e.tx >= (e.patrol[0] + e.patrol[1]) / 2 ? e.patrol[0] : e.patrol[1];
        e.wait = 1.2 + Math.random() * 1.5;
      }
    } else if (e.state === 'investigate') {
      if (moveToward(e, e.tx, e.def.speed * 0.7, dt)) {
        e.wait += dt;
        if (e.wait > 2.5) { e.state = 'patrol'; e.wait = 0; e.tx = e.patrol[1]; }
      }
    } else if (e.state === 'alert') {
      if (sees) {
        e.lost = 0; e.lastX = p.x;
        var inRange = e.def.ranged ? true : dist <= e.def.range;
        if (!inRange) moveToward(e, Math.max(e.lo, Math.min(e.hi, p.x)), e.def.speed, dt);
        else {
          e.dir = Math.sign(p.x - e.x) || 1;
          if (e.cd <= 0) {
            e.cd = e.def.iv;
            var dmg = Math.round(e.def.dmg * (0.85 + Math.random() * 0.3));
            p.hp -= dmg; p.hurtT = 0.25; S.shake = 0.2;
            if (navigator.vibrate) { try { navigator.vibrate(40); } catch (er) {} }
            say('-' + dmg, '#ff6b5a');
            if (e.def.ranged) noise(2, e.f, e.x);
            if (p.action) p.action = null;
            UI.scavHud(S);
            if (p.hp <= 0) { p.hp = 0; finish('fail', e.def.name); }
          }
        }
      } else {
        e.lost += dt;
        moveToward(e, Math.max(e.lo, Math.min(e.hi, e.lastX)), e.def.speed * 0.8, dt);
        if (e.lost > CFG.scav.loseTrackSeconds) { e.state = 'investigate'; e.tx = Math.max(e.lo, Math.min(e.hi, e.lastX)); e.wait = 0; e.aware = 0.3; }
      }
    }
  }

  function hitEnemy(e) {
    var w = weapon(), id = S.inv.weapon || 'fists';
    if (w.ammo) {
      take(w.ammo, 1);
      if (count(w.ammo) < 1) say('Out of ammo!', '#f0b37a');
    }
    var dmg = w.dmg * (0.85 + Math.random() * 0.3);
    if (!w.ammo && S.spec.meleeMult) dmg *= S.spec.meleeMult;
    var sneak = e.state !== 'alert' && w.sneakMult;
    if (sneak) dmg *= w.sneakMult;
    dmg = Math.round(dmg);
    e.hp -= dmg; e.hurtT = 0.25;
    say((sneak ? 'Sneak attack! ' : '') + '-' + dmg, sneak ? '#ffe07a' : '#ffd27a', e.f, e.x);
    if (w.noise) noise(w.noise, S.p.f, S.p.x);
    if (e.state !== 'alert') { e.state = 'alert'; e.aware = 1; }
    e.lost = 0; e.lastX = S.p.x;
    if (e.hp <= 0) {
      e.hp = 0;
      S.st.dead.push(e.i);
      say(e.def.name + ' is down', '#cfd8dc', e.f, e.x);
      if (e.def.loot) dropBody(e);
      Save.write();
    }
    UI.scavHud(S);
  }

  function dropBody(e) {
    var id = 'body' + e.i;
    var def = { id: id, type: 'container', f: e.f, x: e.x, name: e.def.name + '\'s bag', loot: e.def.loot, rolls: 2, time: 1.5 };
    S.objs[id] = { def: def, searched: false, opened: true, items: null };
  }

  // ---------- Frame ----------
  function frame(t) {
    if (!S) return;
    var dt = Math.min(0.05, (t - lastT) / 1000);
    lastT = t;
    if (!S.paused && !S.over) step(dt);
    draw(dt);
    raf = requestAnimationFrame(frame);
  }

  function step(dt) {
    var p = S.p;
    S.time -= dt;
    if (!S.warned && S.time <= CFG.scav.warnSeconds) { S.warned = true; UI.toast('It will be dark soon. Head back to the boat!'); }
    if (S.time <= 0) { S.time = 0; finish('home', 'dark'); return; }
    p.cd = Math.max(0, p.cd - dt);
    p.hurtT = Math.max(0, p.hurtT - dt);

    p.swingT = Math.max(0, p.swingT - dt);
    // Moving
    if (p.climb) {
      p.climb.t += dt / CFG.scav.climbSeconds * loadSpeed();
      if (p.climb.t >= 1) { p.f = p.climb.to; p.climb = null; S.seen[key(p.f, roomAt(p.f, p.x))] = true; }
    } else {
      var ax = Controls.axis(), sc = CFG.scav, ls = loadSpeed();
      var moving = Math.abs(ax.x) > 0.05;
      // Running: needs run stamina, and is not possible when carrying too much
      var canRun = ls > sc.overloadSpeed && p.runE > 0 && (p.running || p.runE >= sc.runMinToStart);
      p.running = moving && Controls.run() && canRun;
      if (p.running) {
        p.runE = Math.max(0, p.runE - sc.runDrain * (2 - ls) * dt);
        p.restT = 0;
        p.stepT -= dt;
        if (p.stepT <= 0) { p.stepT = sc.runNoiseEvery; noise(1, p.f, p.x, sc.runNoiseRange, sc.runNoiseRangeOtherFloor); }
        if (p.runE <= 0) say('Out of breath', '#f0b37a');
      } else {
        p.restT += dt;
        if (p.restT > sc.runRegenDelay) p.runE = Math.min(sc.runMax, p.runE + sc.runRegen * ls * dt);
        p.stepT = 0;
      }
      if (moving) {
        if (p.action) { p.action = null; say('Stopped', '#cfd8dc'); }
        if (p.hidden) p.hidden = false;
        p.face = ax.x > 0 ? 1 : -1;
        walk(ax.x * sc.walkSpeed * ls * (p.running ? sc.runSpeed : 1) * dt);
        p.walkT += dt * Math.abs(ax.x);
      }
      if (Math.abs(ax.y) > 0.5 && !p.action) {
        var up = ax.y > 0;
        S.a.ladders.forEach(function (l) {
          if (p.climb || Math.abs(l.x - p.x) > 3) return;
          if (up && l.f === p.f && S.a.floors[l.f + 1]) climb(l.f + 1, l.x);
          else if (!up && l.f + 1 === p.f) climb(l.f, l.x);
        });
      }
      if (S.useHeld && !selectedItem() && p.cd <= 0) attack(false);
    }
    S.near = findNear();

    // Working
    if (p.action && (p.action.type === 'search' || p.action.type === 'pick' || p.action.type === 'pry' || p.action.type === 'door')) {
      p.action.t += dt;
      if (p.action.t >= p.action.total) { var a = p.action; p.action = null; actionDone(a); }
    }

    S.enemies.forEach(function (en) { updateEnemy(en, dt); });
    UI.scavTick(S, nearExit());
  }

  // ---------- Drawing ----------
  function resize() {
    if (!canvas || !S) return;
    var r = canvas.parentNode.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    canvas.style.width = r.width + 'px';
    canvas.style.height = r.height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = S.a.floors.length;
    var touch = document.body.classList.contains('touch');
    // Room at the sides for the joystick (left) and buttons (right), so the survivor is never under them.
    var small = window.innerWidth <= 700;
    var sideL = touch ? (small ? 134 : 146) : 10, sideR = touch ? (small ? 160 : 172) : 10;
    var water = Math.max(touch ? 70 : 62, r.height * 0.1);                   // room for the item bar under the building
    var sky = 22;
    // Zoomed in: one floor fills most of the screen height, and the camera follows the survivor.
    var floorH = Math.max(90, Math.min(CFG.scav.maxFloorPx, (r.height - water - sky) * CFG.scav.floorScreenShare));
    var bw = floorH * CFG.scav.buildingWidthFloors;
    layout = { w: r.width, h: r.height, sideL: sideL, sideR: sideR, sky: sky, bw: bw, floorH: floorH, water: water,
      ps: Math.max(0.8, Math.min(1.8, floorH / 105)), ox: 0, gy: r.height - water };
    camera(1);
  }
  // Moves the camera toward the survivor. k is how far to move this frame (1 = jump there).
  function camera(k) {
    var L = layout, p = S.p, n = S.a.floors.length;
    var pf = p.climb ? p.climb.from + (p.climb.to - p.climb.from) * p.climb.t : p.f;
    var ox, gy;
    if (L.bw + L.sideL + L.sideR <= L.w) ox = L.sideL + (L.w - L.sideL - L.sideR - L.bw) / 2;
    else ox = Math.max(L.w - L.sideR - L.bw, Math.min(L.sideL, (L.sideL + L.w - L.sideR) / 2 - p.x / 100 * L.bw));
    var low = L.h - L.water, high = n * L.floorH + L.sky + 18;   // ground at the bottom / roof at the top
    if (high <= low) gy = low;
    else gy = Math.max(low, Math.min(high, low + pf * L.floorH));   // the floor the survivor stands on sits just above the item bar
    L.ox += (ox - L.ox) * k;
    L.gy += (gy - L.gy) * k;
  }
  function ctxScale() { return window.devicePixelRatio || 1; }
  function X(x) { return layout.ox + x / 100 * layout.bw; }
  function FY(f) { return layout.gy - f * layout.floorH; }   // floor line (bottom) of floor f

  var rain = [];
  for (var ri = 0; ri < 60; ri++) rain.push({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.8 });

  function draw(dt) {
    var L = layout, c = ctx, a = S.a, n = a.floors.length;
    camera(Math.min(1, dt * 6));
    var BL = X(0), BR = X(100), GY = FY(0);
    c.setTransform(ctxScale(), 0, 0, ctxScale(), 0, 0);
    c.clearRect(0, 0, L.w, L.h);
    if (S.shake > 0) {
      S.shake = Math.max(0, S.shake - dt);
      var m = S.shake * 14;
      c.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    // Sky
    var g = c.createLinearGradient(0, 0, 0, L.h);
    g.addColorStop(0, '#2b3036'); g.addColorStop(1, '#1b1e22');
    c.fillStyle = g; c.fillRect(0, 0, L.w, L.h);
    // Rain
    c.strokeStyle = 'rgba(180,195,205,0.18)'; c.lineWidth = 1;
    rain.forEach(function (r) {
      r.y += dt * 0.9 * r.s; if (r.y > 1) { r.y = 0; r.x = Math.random(); }
      c.beginPath(); c.moveTo(r.x * L.w, r.y * L.h); c.lineTo(r.x * L.w - 3, r.y * L.h + 10); c.stroke();
    });
    var top = FY(n);
    // Roof
    c.fillStyle = '#3a342e';
    c.beginPath(); c.moveTo(BL - 6, top); c.lineTo(BL + L.bw * 0.15, top - 16); c.lineTo(BL + L.bw * 0.85, top - 16); c.lineTo(BR + 6, top); c.fill();

    for (var f = 0; f < n; f++) {
      var y1 = FY(f), y0 = FY(f + 1);
      a.floors[f].forEach(function (rm, ri) {
        var x0 = X(rm[0]), x1 = X(rm[1]);
        // wall
        var wg = c.createLinearGradient(0, y0, 0, y1);
        wg.addColorStop(0, '#5b5248'); wg.addColorStop(1, '#4a423a');
        c.fillStyle = wg; c.fillRect(x0, y0, x1 - x0, y1 - y0);
        // stains for texture
        c.fillStyle = 'rgba(0,0,0,0.08)';
        for (var k = 0; k < 3; k++) c.fillRect(x0 + ((ri * 37 + k * 53 + f * 11) % 100) / 100 * (x1 - x0 - 20), y0 + 10 + k * 14, 18, 8);
        // window
        if ((ri + f) % 2 === 0 && x1 - x0 > 70) {
          c.fillStyle = '#20272c'; c.fillRect(x0 + (x1 - x0) / 2 - 14, y0 + 16, 28, 22);
          c.strokeStyle = '#2e2924'; c.lineWidth = 2; c.strokeRect(x0 + (x1 - x0) / 2 - 14, y0 + 16, 28, 22);
        }
        c.fillStyle = 'rgba(230,220,200,0.55)'; c.font = '10px system-ui, sans-serif'; c.textAlign = 'left';
        c.fillText(rm[2], x0 + 5, y0 + 12);
      });
      // floor slab
      c.fillStyle = '#2a2622'; c.fillRect(BL - 6, y1 - 4, L.bw + 12, 7);
    }
    // outer walls and room walls
    c.fillStyle = '#2a2622';
    c.fillRect(BL - 6, top, 6, GY - top);
    c.fillRect(BR, top, 6, GY - top);
    c.fillRect(BL - 6, top - 3, L.bw + 12, 6);
    for (f = 0; f < n; f++) {
      a.floors[f].forEach(function (rm, ri) {
        if (ri === 0) return;
        var wx = X(rm[0]), y1b = FY(f), y0b = FY(f + 1);
        var dr = doorBetween(f, ri - 1, ri);
        c.fillStyle = '#2a2622';
        if (dr) {
          c.fillRect(wx - 3, y0b, 6, (y1b - y0b) * 0.35);
        } else c.fillRect(wx - 3, y0b, 6, y1b - y0b);
      });
    }
    // ladders
    a.ladders.forEach(function (l) {
      var lx = X(l.x), yb = FY(l.f) - 3, yt = FY(l.f + 1) - 3;
      c.strokeStyle = '#8b6d4a'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(lx - 6, yb); c.lineTo(lx - 6, yt - 6); c.moveTo(lx + 6, yb); c.lineTo(lx + 6, yt - 6); c.stroke();
      for (var yy = yb - 8; yy > yt; yy -= 9) { c.beginPath(); c.moveTo(lx - 6, yy); c.lineTo(lx + 6, yy); c.stroke(); }
    });
    // objects
    Object.keys(S.objs).forEach(function (id) { drawObj(S.objs[id]); });
    // enemies
    S.enemies.forEach(function (e) { drawEnemy(e); });
    // player
    drawPlayer();
    // fog over unseen rooms
    for (f = 0; f < n; f++) {
      a.floors[f].forEach(function (rm, ri) {
        var fk = key(f, ri);
        if (S.fog[fk] === undefined) S.fog[fk] = 0.94;
        if (S.seen[fk]) S.fog[fk] = Math.max(0, S.fog[fk] - dt * 2.2);
        if (S.fog[fk] <= 0) return;
        c.fillStyle = 'rgba(12,13,15,' + S.fog[fk].toFixed(3) + ')';
        c.fillRect(X(rm[0]) + 3, FY(f + 1) + 3, X(rm[1]) - X(rm[0]) - 6, FY(f) - FY(f + 1) - 7);
        if (!S.seen[fk]) {
          c.fillStyle = 'rgba(200,190,170,0.35)'; c.font = '11px system-ui'; c.textAlign = 'center';
          c.fillText('?', (X(rm[0]) + X(rm[1])) / 2, (FY(f) + FY(f + 1)) / 2);
        }
      });
    }
    // doors, drawn over the dark so they can always be seen
    for (f = 0; f < n; f++) {
      a.floors[f].forEach(function (rm, ri) {
        if (ri === 0) return;
        var dr = doorBetween(f, ri - 1, ri);
        if (!dr) return;
        var wx = X(rm[0]), y1b = FY(f), y0b = FY(f + 1);
          var dh = (y1b - y0b) * 0.65 - 4, dy = y0b + (y1b - y0b) * 0.35;
        var dw = 8 * layout.ps;
        if (!dr.open) {
          c.fillStyle = dr.locked ? '#5a3d27' : '#7a5a3a'; c.fillRect(wx - dw, dy, dw * 2, dh);
          c.strokeStyle = '#2e241a'; c.lineWidth = 2; c.strokeRect(wx - dw, dy, dw * 2, dh);
          c.fillStyle = '#d8b878'; c.beginPath(); c.arc(wx + dw * 0.5, dy + dh * 0.55, 2 * layout.ps, 0, 7); c.fill();   // handle
          if (dr.locked) {
            c.font = Math.round(13 * layout.ps) + 'px system-ui'; c.textAlign = 'center'; c.fillText('🔒', wx, dy + dh * 0.35);
            c.fillStyle = '#e8dcc0'; c.font = 'bold ' + Math.round(8 * layout.ps) + 'px system-ui'; c.fillText('●'.repeat(dr.lock), wx, dy + dh * 0.35 + 13 * layout.ps);
          }
        } else {
          c.fillStyle = '#7a5a3a'; c.fillRect(wx + 3, dy, dw * 0.6, dh);              // swung open against the wall
          c.strokeStyle = '#2e241a'; c.lineWidth = 1; c.strokeRect(wx + 3, dy, dw * 0.6, dh);
        }
      });
    }
    // Footsteps: you can hear someone moving in a dark room near you
    S.enemies.forEach(function (e) {
      if (e.hp <= 0 || S.seen[key(e.f, roomAt(e.f, e.x))] || S.p.climb) return;
      if (Math.abs(e.f - S.p.f) > 1) return;
      var pulse = 0.35 + 0.35 * Math.sin(performance.now() / 260 + e.i);
      c.globalAlpha = pulse;
      c.fillStyle = '#d8c7a0'; c.font = '13px system-ui'; c.textAlign = 'center';
      c.fillText(e.type === 'dog' ? 'grr…' : '👣', X(e.x), FY(e.f) - 12);
      c.globalAlpha = 1;
    });
    // water
    var wy = GY + 3;
    c.fillStyle = '#26363b'; c.fillRect(0, wy, L.w, L.h - wy);
    c.strokeStyle = 'rgba(160,190,195,0.25)'; c.lineWidth = 1.5;
    var tt = performance.now() / 700;
    c.beginPath();
    for (var wx2 = 0; wx2 <= L.w; wx2 += 8) c.lineTo(wx2, wy + 4 + Math.sin(wx2 / 20 + tt) * 2);
    c.stroke();
    // noise rings
    S.rings = S.rings.filter(function (r) {
      r.t += dt;
      var y = FY(r.f) - layout.floorH * 0.4;
      c.strokeStyle = 'rgba(255,210,120,' + (0.7 - r.t * 0.7) + ')'; c.lineWidth = 2;
      if (r.small) { var rr = CFG.scav.runNoiseRange / 100 * layout.bw; c.lineWidth = 1.5; c.beginPath(); c.arc(X(r.x), FY(r.f) - 4, 6 + r.t * 2 * rr, Math.PI, 0); c.stroke(); return r.t < 0.5; }
      c.beginPath(); c.arc(X(r.x), y, 10 + r.t * 90 * r.level, 0, Math.PI * 2); c.stroke();
      return r.t < 1;
    });
    // what the survivor can use right now
    if (S.near && !S.over) {
      var nr = S.near, txt = nr.label + (nr.name && nr.label !== 'Leave' ? ' · ' + nr.name : '') + (document.body.classList.contains('touch') ? '' : '  [E]');
      c.font = 'bold 11px system-ui'; c.textAlign = 'center';
      var tw2 = c.measureText(txt).width + 12, bx = Math.max(tw2 / 2 + 4, Math.min(L.w - tw2 / 2 - 4, X(nr.x))), by = FY(nr.f) - layout.floorH * 0.62;
      c.fillStyle = 'rgba(15,16,18,0.82)'; c.fillRect(bx - tw2 / 2, by - 12, tw2, 17);
      c.strokeStyle = '#d39b55'; c.lineWidth = 1; c.strokeRect(bx - tw2 / 2, by - 12, tw2, 17);
      c.fillStyle = '#f3e6c8'; c.fillText(txt, bx, by + 1);
    }
    // red edge when hurt
    if (S.p.hurtT > 0) {
      var hg = c.createRadialGradient(L.w / 2, L.h / 2, Math.min(L.w, L.h) * 0.3, L.w / 2, L.h / 2, Math.max(L.w, L.h) * 0.7);
      hg.addColorStop(0, 'rgba(200,40,30,0)'); hg.addColorStop(1, 'rgba(200,40,30,' + (S.p.hurtT * 1.6).toFixed(2) + ')');
      c.fillStyle = hg; c.fillRect(-20, -20, L.w + 40, L.h + 40);
    }
    // floating text
    S.fx = S.fx.filter(function (fx) {
      fx.t += dt;
      c.globalAlpha = Math.max(0, 1 - fx.t / 1.6);
      c.fillStyle = fx.color; c.font = 'bold 13px system-ui'; c.textAlign = 'center';
      var tx = Math.max(40, Math.min(L.w - 40, X(fx.x)));
      c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = 3;
      c.strokeText(fx.text, tx, FY(fx.f) - layout.floorH * 0.75 - fx.t * 22);
      c.fillText(fx.text, tx, FY(fx.f) - layout.floorH * 0.75 - fx.t * 22);
      c.globalAlpha = 1;
      return fx.t < 1.6;
    });
  }

  function drawObj(o) {
    var c = ctx, d = o.def, x = X(d.x), y = FY(d.f) - 3, h = layout.floorH;
    var done = o.searched && (!o.items || !Object.keys(o.items).length);
    c.globalAlpha = done ? 0.45 : 1;
    if (d.type === 'exit') {
      c.fillStyle = '#6b8a8c'; c.fillRect(x - 12, y - h * 0.55, 24, h * 0.55);
      c.fillStyle = '#e8dcc0'; c.font = 'bold 10px system-ui'; c.textAlign = 'center';
      c.fillText('EXIT', x, y - h * 0.55 - 4);
      c.font = '14px system-ui'; c.fillText('⛵', x, y - h * 0.22);
    } else if (d.type === 'hide') {
      c.fillStyle = '#2f2a25'; c.fillRect(x - 10, y - h * 0.5, 20, h * 0.5);
      c.strokeStyle = '#1c1916'; c.lineWidth = 2; c.strokeRect(x - 10, y - h * 0.5, 20, h * 0.5);
    } else {
      var big = (d.type === 'lockbox' ? 16 : 22) * layout.ps;
      c.fillStyle = d.type === 'lockbox' ? '#6d6f6a' : '#7a5f40';
      c.fillRect(x - big / 2, y - big * 1.1, big, big * 1.1);
      c.strokeStyle = '#2e241a'; c.lineWidth = 2; c.strokeRect(x - big / 2, y - big * 1.1, big, big * 1.1);
      if (!o.opened) { c.font = '11px system-ui'; c.textAlign = 'center'; c.fillText('🔒', x, y - big * 0.4); }
      else if (!o.searched) { c.fillStyle = '#e9c46a'; c.beginPath(); c.arc(x, y - big * 1.1 - 6, 3, 0, 7); c.fill(); }
      else if (o.items && Object.keys(o.items).length) { c.fillStyle = '#e9c46a'; c.font = 'bold 10px system-ui'; c.textAlign = 'center'; c.fillText('•••', x, y - big * 1.1 - 3); }
    }
    c.globalAlpha = 1;
    // Names only for the room the survivor is in, so labels never pile up
    var isNear = S.near && S.near.obj === o;
    if (d.type !== 'exit' && !isNear && playerRoomKey() === key(d.f, roomAt(d.f, d.x))) {
      var ly = y - (d.type === 'hide' ? h * 0.5 + 4 : 22 * layout.ps * 1.1 + 8);
      c.font = '10px system-ui'; c.textAlign = 'center';
      var tw = c.measureText(d.name).width + 8;
      var lx = Math.max(X(0) + tw / 2, Math.min(X(100) - tw / 2, x));
      c.fillStyle = 'rgba(15,16,18,0.7)'; c.fillRect(lx - tw / 2, ly - 10, tw, 13);
      c.fillStyle = '#e8dcc0'; c.fillText(d.name, lx, ly);
    }
  }

  function person(x, y, color, face, scale, hurt) {
    var c = ctx, s = scale;
    c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = 4;
    c.fillStyle = hurt ? '#ff6b5a' : color;
    c.fillRect(x - 5 * s, y - 26 * s, 10 * s, 15 * s);         // body
    c.fillRect(x - 5 * s, y - 11 * s, 4 * s, 11 * s);          // legs
    c.fillRect(x + 1 * s, y - 11 * s, 4 * s, 11 * s);
    c.beginPath(); c.arc(x, y - 31 * s, 5 * s, 0, 7); c.fill(); // head
    c.shadowBlur = 0;
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x + face * 2 * s - 1, y - 33 * s, 2, 2);
  }

  function drawPlayer() {
    var p = S.p, c = ctx, y, x = X(p.x);
    if (p.climb) y = FY(p.climb.from) - 3 + (FY(p.climb.to) - FY(p.climb.from)) * p.climb.t;
    else y = FY(p.f) - 3;
    c.globalAlpha = p.hidden ? 0.35 : 1;
    var ps = layout.ps;
    c.fillStyle = 'rgba(255,230,170,0.08)'; c.beginPath(); c.arc(x, y - 18 * ps, 26 * ps, 0, 7); c.fill();
    person(x, y, S.info.look, p.face, 1.05 * ps, p.hurtT > 0);
    c.strokeStyle = '#f3e6c8'; c.lineWidth = 1.5; c.strokeRect(x - 6 * ps, y - 27.5 * ps, 12 * ps, 16 * ps);
    if (p.swingT > 0) {
      var sw = 1 - p.swingT / 0.18;
      c.strokeStyle = 'rgba(255,240,200,0.9)'; c.lineWidth = 3;
      c.beginPath(); c.arc(x, y - 20 * ps, 16 * ps, p.face > 0 ? -1.2 + sw * 1.6 : Math.PI + 1.2 - sw * 1.6, p.face > 0 ? -0.6 + sw * 1.6 : Math.PI + 0.6 - sw * 1.6, p.face < 0); c.stroke();
    }
    c.globalAlpha = 1;
    if (p.action && p.action.total) {
      var w = 34, pr = Math.min(1, p.action.t / p.action.total);
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(x - w / 2, y - 50 * ps, w, 6);
      c.fillStyle = '#e9c46a'; c.fillRect(x - w / 2, y - 50 * ps, w * pr, 6);
    }
    if (p.hidden) { c.fillStyle = '#9fb7c9'; c.font = '10px system-ui'; c.textAlign = 'center'; c.fillText('hidden', x, y - 44 * ps); }
  }

  function drawEnemy(e) {
    if (e.hp <= 0) return;
    if (!S.seen[key(e.f, roomAt(e.f, e.x))]) return;
    var c = ctx, x = X(e.x), y = FY(e.f) - 3;
    var ps = layout.ps;
    if (e.type === 'dog') {
      c.save(); c.translate(x, y); c.scale(ps, ps); x = 0; y = 0;
      c.fillStyle = e.hurtT > 0 ? '#ff6b5a' : '#a37a52';
      c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = 4;
      c.fillRect(x - 11, y - 12, 22, 8);
      c.fillRect(x - 10, y - 5, 3, 5); c.fillRect(x + 7, y - 5, 3, 5);
      c.fillRect(x + (e.dir > 0 ? 8 : -16), y - 17, 8, 8);
      c.shadowBlur = 0;
      c.restore(); x = X(e.x); y = FY(e.f) - 3;
    } else {
      person(x, y, e.type === 'gunner' ? '#a8473b' : '#a86f45', e.dir, ps, e.hurtT > 0);
      if (e.type === 'gunner') { c.fillStyle = '#222'; c.fillRect(x + e.dir * 4 * ps, y - 21 * ps, e.dir * 10 * ps, 3 * ps); }
      else { c.fillStyle = '#555'; c.fillRect(x + e.dir * 5 * ps, y - 24 * ps, e.dir * 3 * ps, 14 * ps); }
    }
    var top = e.type === 'dog' ? y - 22 * ps : y - 42 * ps;
    if (e.state === 'alert') { c.fillStyle = '#ff5a4a'; c.font = 'bold 16px system-ui'; c.textAlign = 'center'; c.fillText('!', x, top); }
    else if (e.aware > 0.05) {
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(x - 10, top - 8, 20, 4);
      c.fillStyle = '#f0c75a'; c.fillRect(x - 10, top - 8, 20 * Math.min(1, e.aware), 4);
      c.font = 'bold 13px system-ui'; c.textAlign = 'center'; c.fillText('?', x, top - 11);
    } else if (e.state === 'investigate') { c.fillStyle = '#f0c75a'; c.font = 'bold 13px system-ui'; c.textAlign = 'center'; c.fillText('?', x, top); }
    if (e.hp < e.def.hp) {
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(x - 12, top + 4, 24, 4);
      c.fillStyle = '#d9534f'; c.fillRect(x - 12, top + 4, 24 * e.hp / e.def.hp, 4);
    }
  }

  return {
    start: start, stop: stop, useBandage: useBandage, leave: leave, equipFromBag: equipFromBag,
    interact: interact, useDown: useDown, useUp: useUp, select: select, faceToward: faceToward,
    carriedKg: function () { return carriedKg(); }, carryLimit: function () { return carryLimit(); },
    relayout: function () { resize(); },
    get state() { return S; },
    // for tests
    _layout: function () { return layout; },
    _screen: function (f, x) { var r = canvas.getBoundingClientRect(); return { x: r.left + X(x), y: r.top + FY(f) - layout.floorH * 0.3 }; },
    _route: function (f0, x0, f1, x1) { return route(f0, x0, f1, x1); }
  };
})();
