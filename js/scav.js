/* The scavenging scene: one survivor inside one building, drawn from the side. */
var Scav = (function () {
  var S = null;               // the running trip, or null
  var canvas, ctx, raf = 0, lastT = 0, cb = null;
  var layout = null, ro = null;

  // ---------- Setup ----------
  function start(areaId, crewIndex, equip, callbacks) {
    var d = Save.data, a = Game.place(areaId), s = d.crew[crewIndex];
    var info = CFG.survivors[s.id], spec = CFG.specs[info.spec];
    var st = Game.areaState(areaId), today = Game.todayAt(areaId);
    cb = callbacks;
    S = {
      areaId: areaId, a: a, st: st, s: s, info: info, spec: spec,
      time: a.time + (Game.has('lantern') ? CFG.keepsakes.lanternSeconds : 0), total: 0, warned: false, threat: 0, heartT: 0, creakT: 9, searchT: 0, paused: false, over: false,
      p: { f: 0, x: a.objects[0].x + 4, hp: s.hp, hidden: false, climb: null, action: null, cd: 0, face: 1, hurtT: 0, swingT: 0, walkT: 0, runE: CFG.scav.runMax, running: false, moving: false, restT: 0, stepT: 0 },
      sel: 0, useHeld: false, near: null,
      inv: { weapon: equip.weapon || null, tools: equip.tools.map(function (t) { return t && t.n > 0 ? { id: t.id, n: t.n } : null; }), bag: [] },
      bagMax: Game.bagSlots(s),
      doors: a.doors.map(function (dr, i) { var lv = dr.lock === true ? 2 : (dr.lock || 0); return { f: dr.f, x: dr.x, lock: lv, locked: !!lv && st.open.indexOf('door' + i) < 0, open: !lv && today.open.indexOf(i) >= 0 }; }),
      objs: {}, enemies: [], seen: {}, fog: {}, fx: [], rings: [], shake: 0, log: { found: {} }
    };
    while (S.inv.tools.length < CFG.scav.toolSlots) S.inv.tools.push(null);
    a.objects.forEach(function (o) {
      var mem = st.objs[o.id] || {};
      S.objs[o.id] = { def: o, searched: !!mem.searched, opened: o.type !== 'lockbox' || !!mem.opened, items: mem.items || null };
    });
    // Something left behind today, in one of a few places
    if (today.pack) {
      var pm = st.objs.pack || {};
      S.objs.pack = { def: { id: 'pack', type: 'container', f: today.pack[0], x: today.pack[1], name: 'Dropped pack', loot: 'droppedPack', rolls: 2, time: 1.5 }, searched: !!pm.searched, opened: true, items: pm.items || null };
    }
    a.enemies.forEach(function (e, i) {
      if (st.dead.indexOf(i) >= 0) return;
      var t = today.enemies[i] || {}, en = newEnemy(i, e.type, t.f === undefined ? e.f : t.f, t.x === undefined ? e.x : t.x, (t.patrol || e.patrol).slice());
      en.homeF = e.f;
      en.route = t.route || e.route || null;
      if (t.asleep === undefined ? e.asleep : t.asleep) { en.state = 'sleep'; en.bed = [en.f, en.x]; }
      S.enemies.push(en);
    });
    S.total = S.time;
    S.keep = Game.hiddenKeep(areaId);
    var sc0 = CFG.scav;
    S.rival = Math.random() < (a.rivalChance || 0) ? { at: S.total * (1 - sc0.rivalFrom - Math.random() * (sc0.rivalTo - sc0.rivalFrom)), warned: false, here: false } : null;
    S.seen[key(0, roomAt(0, S.p.x))] = true;
    if (today.text) UI.toast(today.text);
    Sound.ambient(true);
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

  function newEnemy(i, type, f, x, patrol) {
    var def = CFG.enemies[type];
    return { i: i, type: type, def: def, f: f, x: x, homeF: f, hp: def.hp, state: 'patrol', aware: 0, dir: 1, patrol: patrol,
      px: patrol[1], tf: f, tx: x, wait: 0, cd: 0, wind: 0, lost: 0, hurtT: 0, swingT: 0, climb: null, doorT: 0, barkT: 0,
      search: null, walkT: 0, stepT: 0, moving: false, sack: null, job: null, route: null, leg: 0, up: 0, noted: {}, noteT: 0, bed: null, calmT: 0 };
  }

  function stop() {
    Sound.ambient(false);
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    if (ro) { ro.disconnect(); ro = null; }
    S = null;
  }

  // ---------- Geometry ----------
  function key(f, r) { return f + ':' + r; }
  function rooms(f) { return S.a.floors[f]; }
  function wide() { return S.a.wide || 100; }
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
  // who: the enemy asking. Dogs cannot open doors or use ladders. Without who, only locks count.
  function neighbours(f, r, who) {
    var out = [], rs = rooms(f);
    [r - 1, r + 1].forEach(function (r2) {
      if (r2 < 0 || r2 >= rs.length) return;
      var dr = doorBetween(f, r, r2);
      if (dr && !dr.locked && (dr.open || !who || !who.def.noDoors)) out.push({ f: f, r: r2, via: 'door', x: dr.x });
    });
    if (who && who.def.noClimb) return out;
    S.a.ladders.forEach(function (l) {
      if (l.f === f && roomAt(f, l.x) === r && S.a.floors[f + 1]) out.push({ f: f + 1, r: roomAt(f + 1, l.x), via: 'ladder', x: l.x });
      if (l.f + 1 === f && roomAt(f, l.x) === r) out.push({ f: l.f, r: roomAt(l.f, l.x), via: 'ladder', x: l.x });
    });
    return out;
  }
  // The way from one place to another, as a list of doors and ladders to go through.
  // Empty when both are in the same room, null when there is no way.
  function path(f0, x0, f1, x1, who) {
    var start = key(f0, roomAt(f0, x0)), goal = key(f1, roomAt(f1, x1));
    if (start === goal) return [];
    var prev = {}, q = [{ f: f0, r: roomAt(f0, x0) }];
    prev[start] = true;
    while (q.length && !prev[goal]) {
      var n = q.shift();
      neighbours(n.f, n.r, who).forEach(function (m) {
        var mk = key(m.f, m.r);
        if (prev[mk]) return;
        prev[mk] = { from: n, via: m.via, x: m.x, to: m };
        q.push(m);
      });
    }
    if (!prev[goal]) return null;
    var edges = [], cur = goal;
    while (cur !== start) { var e = prev[cur]; edges.unshift(e); cur = key(e.from.f, e.from.r); }
    return edges;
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
  function breakChance(lv) { return CFG.scav.locks[lv].breakChance * (Game.has('toolroll') ? CFG.keepsakes.toolrollBreak : 1); }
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
  function noise(level, f, x, range, range2, from) {
    S.rings.push({ f: f, x: x, t: 0, level: level, small: !!range && !from });
    S.enemies.forEach(function (e) {
      if (e === from || e.state === 'alert' || e.hp <= 0) return;
      var dx = Math.abs(e.x - x), hear;
      if (range) hear = (e.f === f && dx < range) || (Math.abs(e.f - f) === 1 && dx < range2);
      else hear = e.f === f || (Math.abs(e.f - f) <= level && dx < CFG.scav.noiseRangeOtherFloor * level);   // a gunshot carries two floors
      if (hear) look(e, f, x);
    });
  }
  // Goes to see what is there. Someone asleep first needs a moment to get up.
  function look(e, f, x) {
    if (e.state === 'sleep') { e.up = CFG.levels.wakeSeconds; e.aware = 0; say('Awake!', '#e8c15a', e.f, e.x); }
    e.state = 'investigate'; e.search = null; e.job = null; e.wait = 0;
    e.tf = f; e.tx = x;
  }
  // The alarm on a strongbox: rings a few times, and everyone in the building comes to see
  function startAlarm(d) {
    S.alarm = { f: d.f, x: d.x, left: CFG.levels.alarmRings, t: 0 };
    UI.toast('An alarm! Everyone heard that.');
    if (!S.rival || (!S.rival.here && S.rival.at < S.time - CFG.levels.alarmRivalSeconds)) S.rival = { at: S.time - CFG.levels.alarmRivalSeconds, warned: false, here: false };
  }
  function updateAlarm(dt) {
    var al = S.alarm;
    if (!al || al.left <= 0) return;
    al.t -= dt;
    if (al.t > 0) return;
    al.t = CFG.levels.alarmEvery; al.left--;
    S.rings.push({ f: al.f, x: al.x, t: 0, level: 3 });
    sfx('spotted', al.f, al.x, 1.4); sfx('bark', al.f, al.x);
    S.enemies.forEach(function (e) { if (e.hp > 0 && e.state !== 'alert' && e.state !== 'search' && !e.gone) look(e, al.f, al.x); });
  }
  // Plays a sound from a place in the building: quieter far away, and from the left or right.
  function sfx(name, f, x, vol) {
    var p = S.p, d = Math.abs(x - p.x) + Math.abs(f - p.f) * 25;
    Sound.play(name, (vol === undefined ? 1 : vol) * Math.max(0.06, 1 - d / 90), (x - p.x) / 45);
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
      else if (n.door.open && S.enemies.some(function (e) { return e.hp > 0 && !e.climb && e.f === n.f && Math.abs(e.x - n.x) < 2; })) say('Something is in the way!', '#ff8a7a');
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
    Sound.play('ladder', 0.7);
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
      if (e.hp <= 0 || e.climb || !sameRoom(e.f, e.x, p.f, p.x)) return;
      var dd = Math.abs(e.x - p.x);
      if (!ranged && dd > w.range + 1) return;
      if (Math.sign(e.x - p.x) !== p.face && dd > 2) dd += 50;   // prefer the one in front
      if (dd < bd) { bd = dd; target = e; }
    });
    if (!target) {
      if (!pressed) return;
      if (ranged) { say('Nothing to shoot', '#cfd8dc'); return; }
      p.cd = w.iv * 0.6; p.swingT = 0.18; p.action = null; Sound.play('swing');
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
    var x = (clientX - r.left - layout.ox) / layout.unit;
    if (Math.abs(x - S.p.x) > 1) S.p.face = x > S.p.x ? 1 : -1;
  }

  // Walk sideways, stopped by walls and closed doors.
  function walk(dx) {
    var p = S.p, rs = rooms(p.f), r = roomAt(p.f, p.x), m = 1.5;
    var nx = Math.max(m, Math.min(wide() - m, p.x + dx));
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
      var watched = S.enemies.some(function (e) { return e.hp > 0 && canSee(e) && (e.state === 'alert' || e.aware > 0.5); });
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
    var lv = lockLevel(t), L = CFG.scav.locks[lv];
    UI.lockChoice(name, hasPick, hasBar, { name: L.name, level: lv, pickSeconds: L.pickSeconds, prySeconds: L.prySeconds, breakChance: breakChance(lv) }, function (choice) {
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
    Sound.play('unlock');
    if (t.kind === 'door') {
      t.door.locked = false;
      t.door.open = true;
      S.st.open.push('door' + t.idx);
      say('Unlocked', '#cfe3a8', t.f, t.x);
    } else {
      t.obj.opened = true;
      remember(t.obj);
      if (t.obj.def.alarm) startAlarm(t.obj.def);
      say('Opened', '#cfe3a8', t.f, t.x);
      arrive(t);
    }
  }

  function actionDone(a) {
    if (a.type === 'search') {
      var o = a.obj;
      o.searched = true; o.fresh = true;
      o.items = o.def.loot ? Game.rollLoot(o.def, Game.luck(S.s)) : {};
      if (o.sack) { Object.keys(o.sack).forEach(function (k) { o.items[k] = (o.items[k] || 0) + o.sack[k]; }); o.sack = null; }
      if (S.keep && S.keep.obj === o.def.id) { o.items[S.keep.id] = 1; S.keep = S.st.keep = null; }
      var special = Object.keys(o.items).some(function (k) { return CFG.items[k].kind === 'keep'; });
      Sound.play(special ? 'keep' : 'loot');
      remember(o);
      openLoot(o);
    } else if (a.type === 'pick') {
      if (Math.random() < breakChance(lockLevel(a.target))) {
        take('lockpick', 1);
        say('The lockpick broke!', '#ff8a7a'); Sound.play('snap');
        UI.scavHud(S);
        if (count('lockpick') > 0) S.p.action = { type: 'pick', t: 0, total: a.total, target: a.target };
      } else unlock(a.target);
    } else if (a.type === 'door') {
      a.door.open = !a.door.open; Sound.play('door');
    } else if (a.type === 'pry') {
      noise(1, S.p.f, S.p.x); Sound.play('crack');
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
  // Give up from the pause menu: the gear comes home, the finds do not.
  function abandon() {
    if (!S || S.over) return;
    var f = S.log.found;
    S.inv.bag = S.inv.bag.filter(function (sl) { var t = Math.min(sl.n, f[sl.id] || 0); if (t) f[sl.id] -= t; sl.n -= t; return sl.n > 0; });
    S.log.found = {};
    S.paused = false;
    finish('home');
  }
  function nearExit() {
    var ex = S.objs.exit.def;
    return !S.p.climb && S.p.f === ex.f && Math.abs(S.p.x - ex.x) < 7;
  }

  function finish(result, why) {
    if (S.over) return;
    S.over = true;
    if (result === 'fail') Sound.play('hurt');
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
    o.x += Math.sign(d) * Math.min(Math.abs(d), speed * dt); o.dir = Math.sign(d); o.moving = true;
    return false;
  }
  // One step of the way to a place, through doors and up and down ladders.
  // Returns 'there' on arrival and 'stuck' when there is no way (it then waits as near as it can).
  function goTo(e, f, x, speed, dt) {
    var way = path(e.f, e.x, f, x, e), rm = rooms(e.f)[roomAt(e.f, e.x)];
    if (!way) {
      // An animal below or behind a door goes to where you left the room
      return moveToward(e, Math.max(rm[0] + 2, Math.min(rm[1] - 2, x)), speed, dt) ? 'stuck' : '';
    }
    if (!way.length) return moveToward(e, Math.max(1.5, Math.min(wide() - 1.5, x)), speed, dt) ? 'there' : '';
    var w = way[0];
    if (w.via === 'ladder') {
      if (moveToward(e, w.x, speed, dt)) { e.climb = { from: e.f, to: w.to.f, t: 0 }; e.wind = 0; sfx('ladder', e.f, e.x, 0.8); }
      return '';
    }
    var side = w.to.r > w.from.r ? 1 : -1, dr = doorBetween(e.f, w.from.r, w.to.r);
    if (dr && !dr.open) {
      if (moveToward(e, w.x - side * 1.6, speed, dt)) {
        e.doorT += dt;
        if (e.doorT >= CFG.scav.enemyDoorSeconds) { e.doorT = 0; dr.open = true; sfx('door', e.f, w.x); }
      }
      return '';
    }
    moveToward(e, w.x + side * 1.6, speed, dt);
    return '';
  }

  // After losing you: check this room, its hiding spots, and the rooms next to it.
  function startSearch(e, seconds) {
    var r = roomAt(e.f, e.x), rm = rooms(e.f)[r], spots = [];
    S.a.objects.forEach(function (o) { if (o.type === 'hide' && o.f === e.f && roomAt(o.f, o.x) === r) spots.push({ f: o.f, x: o.x }); });
    spots.push({ f: e.f, x: e.dir > 0 ? rm[1] - 4 : rm[0] + 4 });
    neighbours(e.f, r, e).sort(function () { return Math.random() - 0.5; }).forEach(function (n) {
      var nr = rooms(n.f)[n.r];
      spots.push({ f: n.f, x: (nr[0] + nr[1]) / 2 });
    });
    e.state = 'search'; e.wait = 0; e.wind = 0; e.aware = Math.min(e.aware, 0.3);
    e.search = { t: seconds, spots: spots, checked: false };
  }
  // Someone on patrol walks past a container you emptied on this trip: they know a stranger is here, and look around.
  function noticeEmpty(e, dt) {
    e.noteT = Math.max(0, e.noteT - dt);
    if (e.def.noDoors) return;
    var found = false;
    Object.keys(S.objs).forEach(function (id) {
      var o = S.objs[id];
      if (!o.fresh || e.noted[id] || !sameRoom(o.def.f, o.def.x, e.f, e.x) || Math.abs(o.def.x - e.x) > CFG.levels.noticeRange) return;
      e.noted[id] = true; found = true;
    });
    if (!found || e.noteT > 0) return;
    e.noteT = CFG.levels.noticeEvery;
    say('Who took this?', '#e8c15a', e.f, e.x); sfx('shout', e.f, e.x, 0.5);
    startSearch(e, CFG.scav.searchSeconds);
  }
  // Asleep: sees nothing, but moving or working close by slowly wakes them. Standing still lets them settle.
  function sleeping(e, dt) {
    var p = S.p, near = !p.hidden && !p.climb && sameRoom(e.f, e.x, p.f, p.x) && Math.abs(p.x - e.x) < CFG.levels.sleepRange;
    if (near && (p.moving || p.action)) e.aware += dt / (CFG.levels.sleepSeconds * detectTime(e) / e.def.detect) * (Math.abs(p.x - e.x) < CFG.levels.sleepRange / 2 ? 1.5 : 1);
    else e.aware = Math.max(0, e.aware - dt / CFG.levels.settleSeconds);
    if (e.aware >= 1) look(e, p.f, p.x);
  }
  function calm(e) { e.state = 'patrol'; e.search = null; e.wait = 0.5; e.job = null; e.calmT = 0; }

  function spot(e) {
    var sc = CFG.scav;
    e.state = 'alert'; e.aware = 1; e.lost = 0; e.search = null; e.job = null;
    e.cd = Math.max(e.cd, 0.35);
    say('!', '#ff5a4a', e.f, e.x);
    Sound.play('spotted');
    shout(e, sc.shoutRange, sc.shoutRangeOtherFloor);
    if (S.p.action) S.p.action = null;
  }
  function shout(e, r1, r2) {
    sfx(e.def.noDoors ? 'bark' : 'shout', e.f, e.x);
    noise(1, e.f, e.x, r1, r2, e);
  }

  function updateEnemy(e, dt) {
    if (e.hp <= 0 || e.gone) return;
    var sc = CFG.scav, p = S.p;
    e.cd = Math.max(0, e.cd - dt);
    e.hurtT = Math.max(0, e.hurtT - dt);
    e.swingT = Math.max(0, e.swingT - dt);
    e.moving = false;
    if (e.state === 'sleep') { sleeping(e, dt); return; }
    if (e.up > 0) { e.up -= dt; return; }
    if (e.climb) {
      e.climb.t += dt / sc.enemyClimbSeconds; e.walkT += dt;
      if (e.climb.t >= 1) { e.f = e.climb.to; e.climb = null; }
      return;
    }
    var sees = canSee(e), dist = Math.abs(p.x - e.x);
    if (e.state !== 'alert') {
      if (sees) {
        var front = Math.sign(p.x - e.x) === e.dir || dist < 1;
        e.aware += dt / detectTime(e) * (dist < 12 ? 2 : 1) * (front ? 1 : sc.detectBehind) * (e.state === 'search' ? 1.6 : 1);
        if (e.aware >= 1) spot(e);
      } else e.aware = Math.max(0, e.aware - dt * 0.4);
    }
    if (e.state === 'patrol' && e.type !== 'rival') noticeEmpty(e, dt);
    if (e.state === 'alert') chase(e, sees, dist, dt);
    else if (e.state === 'investigate') {
      if (goTo(e, e.tf, e.tx, e.def.speed * 0.8, dt)) startSearch(e, sc.searchNoiseSeconds);
    } else if (e.state === 'search') {
      var q = e.search, at = q.spots[0];
      q.t -= dt;
      if (q.t <= 0 || !at) calm(e);
      else if (goTo(e, at.f, at.x, e.def.speed * 0.8, dt)) {
        e.wait += dt;
        if (e.wait > sc.searchWait) {
          e.wait = 0; q.spots.shift();
          if (p.hidden && !q.checked && sameRoom(e.f, e.x, p.f, p.x) && Math.abs(e.x - p.x) < 5) {
            q.checked = true;
            if (Math.random() < sc.hideFoundChance) { p.hidden = false; say('Found you!', '#ff5a4a', e.f, e.x); spot(e); }
          } else e.dir = -e.dir;
        }
      }
    } else if (e.type === 'rival') rivalWork(e, dt);
    else if (e.wait > 0) e.wait -= dt;
    else if (e.bed && (e.calmT += dt) > CFG.levels.bedAfter) {   // nothing more to see: back to sleep
      if (goTo(e, e.bed[0], e.bed[1], e.def.speed * 0.5, dt) === 'there') { e.state = 'sleep'; e.aware = 0; }
    } else if (e.route) {   // a walk through several rooms or floors, over and over
      var leg = e.route[e.leg % e.route.length];
      if (goTo(e, leg[0], leg[1], e.def.speed * CFG.levels.routeSpeed, dt)) { e.leg++; e.wait = 1.2 + Math.random() * 1.5; }
    } else if (goTo(e, e.homeF, e.px, e.def.speed * 0.4, dt)) {
      e.px = e.px >= (e.patrol[0] + e.patrol[1]) / 2 ? e.patrol[0] : e.patrol[1];
      e.wait = 1.2 + Math.random() * 1.5;
    }
    if (e.moving) {
      e.walkT += dt * (e.state === 'alert' ? 1.4 : 0.8);
      e.stepT -= dt;
      if (e.stepT <= 0) { e.stepT = e.state === 'alert' ? 0.28 : 0.5; sfx('step', e.f, e.x, e.state === 'alert' ? 1.3 : 0.9); }
    }
  }

  function chase(e, sees, dist, dt) {
    var sc = CFG.scav, p = S.p;
    if (sees) {
      e.lost = 0; e.tf = p.f; e.tx = p.x;
      if (dist <= e.def.range) {
        e.dir = Math.sign(p.x - e.x) || e.dir;
        if (e.cd <= 0) {
          // A short warning, then the hit lands if you are still in reach
          e.wind += dt;
          if (e.wind >= e.def.wind) { e.wind = 0; e.cd = e.def.iv; strike(e); }
        }
      } else {
        if (e.wind > 0) { e.wind = 0; e.cd = 0.3; }   // you stepped back in time
        goTo(e, p.f, p.x, e.def.chase, dt);
      }
      return;
    }
    e.wind = 0;
    e.lost += dt;
    if (e.lost < sc.chaseKnowSeconds && !p.hidden) { e.tf = p.climb ? p.climb.to : p.f; e.tx = p.x; }
    var r = goTo(e, e.tf, e.tx, e.def.chase, dt);
    if (r === 'stuck' && e.def.noDoors) {
      e.barkT -= dt;
      if (e.barkT <= 0) { e.barkT = sc.barkEvery; shout(e, sc.shoutRange, sc.shoutRangeOtherFloor); }
    }
    if ((r && e.lost > sc.chaseKnowSeconds) || e.lost > sc.chaseGiveUpSeconds) startSearch(e, sc.searchSeconds);
  }

  function strike(e) {
    var p = S.p;
    e.swingT = 0.2;
    var dmg = Math.round(e.def.dmg * (0.85 + Math.random() * 0.3));
    p.hp -= dmg; p.hurtT = 0.25; S.shake = 0.2;
    Sound.play(e.def.ranged ? 'gun' : 'hit'); Sound.play('hurt', 0.8);
    if (navigator.vibrate && Save.data.settings.vibrate) { try { navigator.vibrate(40); } catch (er) {} }
    say('-' + dmg, '#ff6b5a');
    if (e.def.ranged) noise(2, e.f, e.x, 0, 0, e);
    if (p.action) p.action = null;
    if (p.hp <= 0) { p.hp = 0; finish('fail', e.def.name); return; }
    UI.scavHud(S);
  }

  // The rival walks from container to container and empties them, then leaves with the loot.
  function rivalWork(e, dt) {
    if (!e.job) {
      var list = Object.keys(S.objs).map(function (id) { return S.objs[id]; }).filter(function (o) {
        return o.def.type === 'container' && !o.searched && path(e.f, e.x, o.def.f, o.def.x, e);
      });
      e.job = list.length ? { obj: list[Math.floor(Math.random() * list.length)], t: 0 } : { exit: true, t: 0 };
    }
    var d = e.job.exit ? S.objs.exit.def : e.job.obj.def;
    if (!e.job.exit && e.job.obj.searched) { e.job = null; return; }
    if (!goTo(e, d.f, d.x, e.def.speed * 0.6, dt)) return;
    if (e.job.exit) {
      e.gone = true;
      UI.toast('The rival has left with their loot.');
      return;
    }
    e.job.t += dt;
    if (e.job.t < CFG.scav.rivalSearchSeconds) return;
    var o = e.job.obj, got = Game.rollLoot(o.def, 1);
    if (S.keep && S.keep.obj === o.def.id) { got[S.keep.id] = 1; S.keep = S.st.keep = null; }
    e.sack = e.sack || {};
    Object.keys(got).forEach(function (k) { e.sack[k] = (e.sack[k] || 0) + got[k]; });
    o.searched = true; o.items = {}; remember(o);
    e.job = null; e.wait = 1;
  }
  function updateRival() {
    var r = S.rival;
    if (!r || r.here) return;
    if (!r.warned && S.time < r.at + CFG.scav.rivalWarnSeconds) { r.warned = true; Sound.play('engine'); UI.toast('A boat engine outside. Someone else is coming to loot this place.'); }
    if (S.time < r.at) { r.here = true; S.enemies.push(newEnemy('rival', 'rival', S.objs.exit.def.f, S.objs.exit.def.x, [5, 20])); sfx('door', 0, 5); }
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
    e.hp -= dmg; e.hurtT = 0.25; e.wind = 0; e.up = 0;
    Sound.play(w.ammo ? 'gun' : 'hit');
    say((sneak ? 'Sneak attack! ' : '') + '-' + dmg, sneak ? '#ffe07a' : '#ffd27a', e.f, e.x);
    if (w.noise) noise(w.noise, S.p.f, S.p.x);
    if (e.state !== 'alert' && e.hp > 0) spot(e);
    e.lost = 0; e.tf = S.p.f; e.tx = S.p.x;
    if (e.hp <= 0) {
      e.hp = 0;
      if (e.i !== 'rival') S.st.dead.push(e.i);
      say(e.def.name + ' is down', '#cfd8dc', e.f, e.x);
      if (e.def.loot) dropBody(e);
      Save.write();
    }
    UI.scavHud(S);
  }

  function dropBody(e) {
    var id = 'body' + e.i;
    var def = { id: id, type: 'container', f: e.f, x: e.x, name: e.def.name + '\'s bag', loot: e.def.loot, rolls: 2, time: 1.5 };
    S.objs[id] = { def: def, searched: false, opened: true, items: null, sack: e.sack };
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
      p.walkT += dt;
      if (p.climb.t >= 1) { p.f = p.climb.to; p.climb = null; S.seen[key(p.f, roomAt(p.f, p.x))] = true; }
    } else {
      var ax = Controls.axis(), sc = CFG.scav, ls = loadSpeed();
      var moving = Math.abs(ax.x) > 0.05;
      // Running: needs run stamina, and is not possible when carrying too much
      var canRun = ls > sc.overloadSpeed && p.runE > 0 && (p.running || p.runE >= sc.runMinToStart);
      p.running = moving && Controls.run() && canRun; p.moving = moving;
      if (p.running) {
        p.runE = Math.max(0, p.runE - sc.runDrain * (2 - ls) * dt);
        p.restT = 0;
        p.stepT -= dt;
        if (p.stepT <= 0) { p.stepT = sc.runNoiseEvery; var quiet = Game.has('boots') ? CFG.keepsakes.bootsNoise : 1; noise(1, p.f, p.x, sc.runNoiseRange * quiet, sc.runNoiseRangeOtherFloor * quiet); Sound.play('run', 0.8); }
        if (p.runE <= 0) say('Out of breath', '#f0b37a');
      } else {
        p.restT += dt;
        if (p.restT > sc.runRegenDelay) p.runE = Math.min(sc.runMax, p.runE + sc.runRegen * ls * dt);
        if (moving) { p.stepT -= dt; if (p.stepT <= 0) { p.stepT = 0.42 / Math.max(0.5, ls); Sound.play('step', 0.7); } } else p.stepT = 0;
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
      S.searchT -= dt;
      if (S.searchT <= 0 && p.action.type !== 'door') { S.searchT = 0.35; Sound.play(p.action.type === 'pick' ? 'pick' : 'search'); }
      if (p.action.t >= p.action.total) { var a = p.action; p.action = null; actionDone(a); }
    }

    updateRival();
    updateAlarm(dt);
    S.enemies.forEach(function (en) { if (!S.over) updateEnemy(en, dt); });
    S.enemies = S.enemies.filter(function (en) { return !en.gone; });
    // How much danger: 2 chased, 1 someone is looking, 0 calm. Drives the heartbeat and the red edge.
    S.threat = S.enemies.reduce(function (t, en) { return en.hp <= 0 ? t : Math.max(t, en.state === 'alert' ? 2 : en.state === 'patrol' || en.state === 'sleep' ? 0 : 1); }, 0);
    if (S.threat) { S.heartT -= dt; if (S.heartT <= 0) { S.heartT = S.threat === 2 ? 0.62 : 1.05; Sound.play('heart', S.threat === 2 ? 0.8 : 0.45); } }
    S.creakT -= dt;
    if (S.creakT <= 0) { S.creakT = 9 + Math.random() * 14; Sound.play('creak', 0.8, Math.random() * 2 - 1); }
    UI.scavTick(S, nearExit());
  }

  // ---------- Drawing ----------
  function resize() {
    if (!canvas || !S) return;
    var r = canvas.parentNode.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    canvas.style.width = r.width + 'px';
    canvas.style.height = r.height + 'px';
    var touch = document.body.classList.contains('touch');
    // Room at the sides for the joystick (left) and buttons (right), so the survivor is never under them.
    var small = window.innerWidth <= 700;
    var sideL = touch ? (small ? 134 : 150) : 24, sideR = touch ? (small ? 172 : 190) : 24, sw;
    if (Save.data.settings.lefty) { sw = sideL; sideL = sideR; sideR = sw; }
    var bar = document.getElementById('tbar');
    var water = Math.max(64, (bar ? bar.offsetHeight : 54) + 16, r.height * 0.1);   // room for the item bar under the building
    var sky = 50;                                                                   // and for the strip at the top
    // Zoomed in: one floor fills most of the screen height, and the camera follows the survivor.
    var floorH = Math.max(90, Math.min(CFG.scav.maxFloorPx, (r.height - water - sky) * CFG.scav.floorScreenShare));
    var unit = floorH * CFG.scav.buildingWidthFloors / 100, bw = unit * wide();
    layout = { w: r.width, h: r.height, dpr: dpr, sideL: sideL, sideR: sideR, sky: sky, unit: unit, bw: bw, floorH: floorH, water: water,
      ps: Math.max(0.8, Math.min(4.5, floorH / 105)), ox: 0, gy: r.height - water };
    camera(1);
  }
  // Moves the camera toward the survivor. k is how far to move this frame (1 = jump there).
  function camera(k) {
    var L = layout, p = S.p, n = S.a.floors.length;
    var pf = p.climb ? p.climb.from + (p.climb.to - p.climb.from) * p.climb.t : p.f;
    var ox, gy;
    if (L.bw + L.sideL + L.sideR <= L.w) ox = L.sideL + (L.w - L.sideL - L.sideR - L.bw) / 2;
    else ox = Math.max(L.w - L.sideR - L.bw, Math.min(L.sideL, (L.sideL + L.w - L.sideR) / 2 - p.x * L.unit));
    var low = L.h - L.water, high = n * L.floorH + L.sky + 18;   // ground at the bottom / roof at the top
    if (high <= low) gy = low;
    else gy = Math.max(low, Math.min(high, low + pf * L.floorH));   // the floor the survivor stands on sits just above the item bar
    L.ox += (ox - L.ox) * k;
    L.gy += (gy - L.gy) * k;
  }
  function X(x) { return layout.ox + x * layout.unit; }
  function FY(f) { return layout.gy - f * layout.floorH; }   // floor line (bottom) of floor f
  function slab() { return 5 * layout.ps; }                  // half the thickness of floors and walls
  var FONT = '"Barlow Condensed", "Arial Narrow", system-ui, sans-serif';

  // Rooms you can see now: the one you are in, and those next to it through open doors.
  function visibleRooms() {
    var v = {}, p = S.p, r = roomAt(p.f, p.x), rs = rooms(p.f);
    v[key(p.f, r)] = 1;
    [r - 1, r + 1].forEach(function (r2) {
      if (r2 < 0 || r2 >= rs.length) return;
      var d = doorBetween(p.f, r, r2);
      if (d && d.open) { v[key(p.f, r2)] = 1; S.seen[key(p.f, r2)] = true; }
    });
    if (p.climb) v[key(p.climb.to, roomAt(p.climb.to, p.x))] = 1;
    Object.keys(v).forEach(function (k) { S.seen[k] = true; });
    return v;
  }

  var rain = [];
  for (var ri = 0; ri < 70; ri++) rain.push({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.8 });

  function draw(dt) {
    var L = layout, c = ctx, a = S.a, n = a.floors.length, ps = L.ps, now = performance.now();
    camera(Math.min(1, dt * 6));
    var BL = X(0), BR = X(wide()), GY = FY(0), top = FY(n), sl = slab(), f;
    var vis = visibleRooms();
    c.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    if (S.shake > 0) {
      S.shake = Math.max(0, S.shake - dt);
      var m = S.shake * 14;
      c.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    // Sky, far town and rain
    var g = c.createLinearGradient(0, 0, 0, L.h);
    g.addColorStop(0, '#1c2c33'); g.addColorStop(0.7, '#3c5257'); g.addColorStop(1, '#2a3a3f');
    c.fillStyle = g; c.fillRect(-20, -20, L.w + 40, L.h + 40);
    c.fillStyle = 'rgba(16,26,30,0.55)';
    for (var t = 0; t < 26; t++) {
      var tw = (26 + (t * 37) % 40) * ps, th = (40 + (t * 53) % 90) * ps, tx = t * 62 * ps - 200 * ps + L.ox * 0.25;
      c.fillRect(tx, GY - th, tw, th + 4);
    }
    c.strokeStyle = 'rgba(190,210,215,0.16)'; c.lineWidth = 1; c.beginPath();
    rain.forEach(function (r) {
      r.y += dt * 0.9 * r.s; if (r.y > 1) { r.y = 0; r.x = Math.random(); }
      c.moveTo(r.x * L.w, r.y * L.h); c.lineTo(r.x * L.w - 4, r.y * L.h + 14);
    });
    c.stroke();

    // Rooms, furniture and ladders
    for (f = 0; f < n; f++) a.floors[f].forEach(function (rm, i) { if (S.seen[key(f, i)]) Art.room(c, X(rm[0]), FY(f + 1), X(rm[1]), FY(f), i * 3 + f * 5 + a.name.length + (a.paint || 0), ps); });
    a.ladders.forEach(function (l) {
      var lx = X(l.x), yb = FY(l.f) - sl, yt = FY(l.f + 1) - sl - 8 * ps, w = 7 * ps;
      c.strokeStyle = '#8f7350'; c.lineWidth = 2.4 * ps; c.beginPath();
      c.moveTo(lx - w, yb); c.lineTo(lx - w, yt); c.moveTo(lx + w, yb); c.lineTo(lx + w, yt); c.stroke();
      c.lineWidth = 1.8 * ps; c.beginPath();
      for (var yy = yb - 8 * ps; yy > yt; yy -= 9 * ps) { c.moveTo(lx - w, yy); c.lineTo(lx + w, yy); }
      c.stroke();
    });
    Object.keys(S.objs).forEach(function (id) { var o = S.objs[id]; if (S.seen[key(o.def.f, roomAt(o.def.f, o.def.x))]) drawObj(o); });
    S.enemies.forEach(function (e) { if (enemyVisible(e, vis)) drawEnemy(e); });
    drawPlayer();

    // Darkness: black where you have not been, dim where you cannot see now, lamp light around you
    var px = X(S.p.x), py = playerY() - 20 * ps;
    for (f = 0; f < n; f++) {
      a.floors[f].forEach(function (rm, i) {
        var k = key(f, i), to = vis[k] ? 0 : S.seen[k] ? 0.66 : 1;
        if (S.fog[k] === undefined) S.fog[k] = to;
        S.fog[k] += (to - S.fog[k]) * Math.min(1, dt * 6);
        var x0 = X(rm[0]), x1 = X(rm[1]), y0 = FY(f + 1), h = FY(f) - y0;
        if (S.fog[k] > 0.01) { c.fillStyle = (S.seen[k] ? 'rgba(9,14,17,' : 'rgba(20,31,36,') + S.fog[k].toFixed(3) + ')'; c.fillRect(x0, y0, x1 - x0, h); }
        if (vis[k]) {
          var fl = 1 + Math.sin(now / 90) * 0.012 + Math.sin(now / 37) * 0.008;
          var lg = c.createRadialGradient(px, py, 24 * ps, px, py, L.floorH * 1.5 * fl);
          lg.addColorStop(0, 'rgba(255,190,110,0.10)'); lg.addColorStop(0.3, 'rgba(60,40,20,0.10)'); lg.addColorStop(1, 'rgba(6,11,14,0.70)');
          c.fillStyle = lg; c.fillRect(x0, y0, x1 - x0, h);
        }
        if (!S.seen[k]) { c.fillStyle = 'rgba(200,205,195,0.13)'; c.font = '700 ' + Math.round(26 * ps) + 'px ' + FONT; c.textAlign = 'center'; c.fillText('?', (x0 + x1) / 2, y0 + h * 0.6); }
      });
    }

    // The thick black frame of the building: floors, walls and roof
    c.fillStyle = '#070b0d';
    for (f = 0; f <= n; f++) c.fillRect(BL - sl * 2, FY(f) - sl, L.bw + sl * 4, sl * 2);
    c.fillRect(BL - sl * 2, top - sl, sl * 2, GY - top + sl); c.fillRect(BR, top - sl, sl * 2, GY - top + sl);
    Art.roof(c, a.roof, BL, BR, top, ps, now);
    c.fillStyle = '#070b0d';
    for (var jj = 0; jj < 24 * wide() / 100; jj++) {   // broken plaster hanging under the floors
      var jx = BL + ((jj * 61) % 97) / 100 * L.bw, jy = FY(1 + jj % n) + sl - 1, jl = (8 + jj * 7 % 16) * ps;
      c.beginPath(); c.moveTo(jx, jy); c.lineTo(jx + jl, jy); c.lineTo(jx + jl * 0.4, jy + (2 + jj % 4) * ps); c.fill();
    }
    for (f = 0; f < n; f++) {
      a.floors[f].forEach(function (rm, i) {
        if (!i) return;
        var wx = X(rm[0]), y0b = FY(f + 1), hh = FY(f) - y0b, dr = doorBetween(f, i - 1, i);
        c.fillStyle = '#070b0d'; c.fillRect(wx - sl * 0.8, y0b, sl * 1.6, dr ? hh * 0.36 : hh);
        if (dr) drawDoor(dr, wx, y0b + hh * 0.36, hh * 0.64 - sl);
      });
    }

    // Ground and water
    c.fillStyle = '#0a1115'; c.fillRect(-20, GY + sl, L.w + 40, L.h - GY + 20);
    c.strokeStyle = 'rgba(140,175,180,0.18)'; c.lineWidth = 1.5;
    for (var wl = 0; wl < 3; wl++) { c.beginPath(); for (var wx2 = 0; wx2 <= L.w; wx2 += 10) c.lineTo(wx2, GY + sl + (7 + wl * 9) + Math.sin(wx2 / (22 + wl * 9) + now / (700 + wl * 200)) * 2); c.stroke(); }

    drawSigns(vis, now);
    drawOverlay(dt, now);
  }

  function playerY() { var p = S.p; return p.climb ? FY(p.climb.from) - slab() + (FY(p.climb.to) - FY(p.climb.from)) * p.climb.t : FY(S.p.f) - slab(); }
  function enemyVisible(e, vis) {
    if (e.hp <= 0) return false;
    if (e.climb) return !!vis[key(e.climb.from, roomAt(e.climb.from, e.x))] || !!vis[key(e.climb.to, roomAt(e.climb.to, e.x))];
    return !!vis[key(e.f, roomAt(e.f, e.x))];
  }
  function enemyY(e) { return e.climb ? FY(e.climb.from) - slab() + (FY(e.climb.to) - FY(e.climb.from)) * e.climb.t : FY(e.f) - slab(); }

  function drawDoor(dr, x, y, h) {
    var c = ctx, ps = layout.ps, w = 5 * ps;
    if (dr.open) {
      c.fillStyle = '#6b5033'; c.beginPath(); c.moveTo(x + 2 * ps, y); c.lineTo(x + 15 * ps, y + 5 * ps); c.lineTo(x + 15 * ps, y + h - 2 * ps); c.lineTo(x + 2 * ps, y + h); c.fill();
      c.strokeStyle = '#070b0d'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x + 5 * ps, y + h * 0.15, 6 * ps, h * 0.3); c.fillRect(x + 5 * ps, y + h * 0.55, 6 * ps, h * 0.3);
    } else {
      c.fillStyle = dr.locked ? '#5b5f5c' : '#7d5c39'; c.fillRect(x - w, y, w * 2, h);
      c.strokeStyle = '#070b0d'; c.lineWidth = 1.5; c.strokeRect(x - w, y, w * 2, h);
      c.fillStyle = '#d8b878'; c.beginPath(); c.arc(x + w * 0.35, y + h * 0.55, 1.6 * ps, 0, 7); c.fill();
      if (dr.locked) { c.fillStyle = 'rgba(0,0,0,0.35)'; for (var i = 0; i < 3; i++) c.fillRect(x - w, y + h * (0.15 + i * 0.3), w * 2, 2 * ps); }
    }
  }
  function isDone(o) { return o.searched && (!o.items || !Object.keys(o.items).length); }
  function drawObj(o) {
    var c = ctx, d = o.def, x = X(d.x), y = FY(d.f) - slab(), ps = layout.ps;
    if (d.type === 'exit') {
      var h = layout.floorH * 0.6;
      c.fillStyle = '#87a6a8'; c.fillRect(x - 13 * ps, y - h, 26 * ps, h);
      var eg = c.createLinearGradient(x, 0, x + 60 * ps, 0); eg.addColorStop(0, 'rgba(160,200,205,0.22)'); eg.addColorStop(1, 'rgba(160,200,205,0)');
      c.fillStyle = eg; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + 70 * ps, y); c.lineTo(x - 13 * ps, y); c.lineTo(x - 13 * ps, y - h); c.fill();
      c.strokeStyle = '#1b1612'; c.lineWidth = 3 * ps; c.strokeRect(x - 13 * ps, y - h, 26 * ps, h);
    } else if (d.type === 'hide') Art.hideSpot(c, x, y, ps, S.p.hidden && Math.abs(S.p.x - d.x) < 6 && S.p.f === d.f, d.look);
    else Art.furniture(c, d, x, y, ps, o.searched);
  }

  function drawPlayer() {
    var p = S.p, c = ctx, ps = layout.ps, x = X(p.x), y = playerY();
    c.globalAlpha = p.hidden ? 0.4 : 1;
    var w = S.inv.weapon;
    Art.person(c, x, y, ps * 1.08, { face: p.face, walk: p.walkT, moving: p.moving && !p.climb, run: p.running, climb: !!p.climb, hurt: p.hurtT > 0,
      coat: S.info.look, pack: true, weapon: p.action ? 'none' : w === 'pistol' ? 'gun' : w, swing: p.swingT > 0 ? 1 - p.swingT / 0.18 : 0 });
    c.globalAlpha = 1;
  }
  function drawEnemy(e) {
    if (e.state === 'sleep' || e.up > 0) { Art.sleeper(ctx, X(e.x), enemyY(e), layout.ps * 1.05, e.dir, e.hurtT > 0); return; }
    var o = { face: e.dir, walk: e.walkT, moving: e.moving, run: e.state === 'alert', climb: !!e.climb, hurt: e.hurtT > 0, wind: e.wind / e.def.wind,
      swing: e.swingT > 0 ? 1 - e.swingT / 0.2 : 0, angry: e.state === 'alert', mask: true, coat: e.type === 'gunner' ? '#6e3b35' : e.type === 'rival' ? '#4d5a3b' : '#59473a', weapon: e.type === 'gunner' ? 'gun' : 'pipe', pack: e.type === 'rival' };
    (e.type === 'dog' ? Art.dog : Art.person)(ctx, X(e.x), enemyY(e), layout.ps * 1.05, o);
    if (e.def.ranged && e.wind > 0) {   // aiming line: step out of sight before it fires
      ctx.strokeStyle = 'rgba(255,90,70,' + (0.25 + 0.6 * o.wind).toFixed(2) + ')'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(X(e.x) + e.dir * 14 * layout.ps, enemyY(e) - 26 * layout.ps); ctx.lineTo(X(S.p.x), playerY() - 22 * layout.ps); ctx.stroke();
    }
  }

  // A round marker, the game's sign for "you can do something here"
  function marker(name, x, y, r, on, col) {
    var c = ctx;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = on ? '#e8a94a' : 'rgba(9,14,17,0.82)'; c.fill();
    c.lineWidth = on ? 2.5 : 1.5; c.strokeStyle = on ? '#fff1d2' : col || 'rgba(226,215,190,0.75)'; c.stroke();
    Icon.draw(c, name, x, y, r * 1.2, on ? '#14100a' : col || '#e2d7be');
  }
  function nearIcon(nr) {
    if (nr.kind === 'ladder') return 'up';
    if (nr.kind === 'door') return nr.door.locked ? 'lock' : nr.door.open ? 'dooropen' : 'door';
    var t = nr.obj.def.type;
    return t === 'exit' ? 'boat' : t === 'hide' ? 'hide' : !nr.obj.opened ? 'lock' : nr.obj.searched ? 'box' : 'search';
  }
  // Markers over things in the rooms you can see, enemies' state, and sounds from the dark
  function drawSigns(vis, now) {
    var c = ctx, ps = layout.ps, r = Math.max(9, 8 * ps), nr = S.near;
    Object.keys(S.objs).forEach(function (id) {
      var o = S.objs[id], d = o.def;
      if (!vis[key(d.f, roomAt(d.f, d.x))] || (nr && nr.obj === o) || isDone(o)) return;
      var y = FY(d.f) - slab() - (d.type === 'exit' ? layout.floorH * 0.6 : Art.height(d, ps)) - r - 4;
      var special = S.keep && S.keep.obj === id;
      marker(d.type === 'exit' ? 'boat' : d.type === 'hide' ? 'hide' : !o.opened ? 'lock' : o.searched ? 'box' : 'search', X(d.x), y, r, false, special ? '#f2c766' : null);
      if (special) { var pu = 0.5 + 0.5 * Math.sin(now / 260); c.globalAlpha = 0.4 + 0.6 * pu; Icon.draw(c, 'sparkle', X(d.x) + r * 1.2, y - r, r * (1 + 0.3 * pu), '#f2c766'); c.globalAlpha = 1; }
    });
    S.doors.forEach(function (dr) {
      if (!dr.locked || (nr && nr.door === dr)) return;
      var rr = roomAt(dr.f, dr.x);
      if (vis[key(dr.f, rr)] || vis[key(dr.f, rr - 1)]) marker('lock', X(dr.x), FY(dr.f) - layout.floorH * 0.5, r, false);
    });
    S.enemies.forEach(function (e) {
      if (e.hp <= 0) return;
      var x = X(e.x), y = enemyY(e);
      if (!enemyVisible(e, vis)) {
        // Only heard: rings that show where the sound is, never exactly what it is doing
        if (Math.abs(e.f - S.p.f) > 1) return;
        if (e.state === 'sleep') { c.globalAlpha = 0.35 + 0.25 * Math.sin(now / 900); Icon.draw(c, 'moon', x, y - 16 * ps, 14 * ps, '#cfd6c8'); c.globalAlpha = 1; return; }   // snoring
        if (!(e.moving || e.climb)) return;
        var ph = (now / 900 + (typeof e.i === 'number' ? e.i * 0.3 : 0.5)) % 1, al = e.state === 'alert' ? '255,110,80' : '214,204,178';
        c.lineWidth = 1.5;
        for (var q = 0; q < 2; q++) { var p2 = (ph + q * 0.5) % 1; c.strokeStyle = 'rgba(' + al + ',' + (0.6 * (1 - p2)).toFixed(2) + ')'; c.beginPath(); c.arc(x, y - 6 * ps, (4 + p2 * 22) * ps, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
        Icon.draw(c, 'ear', x, y - 8 * ps, 13 * ps, 'rgba(' + al + ',0.8)');
        return;
      }
      var top = y - (e.type === 'dog' ? 30 : 50) * ps;
      if (e.state === 'alert') marker('eye', x, top, r * 0.95, false, '#ff6a4d');
      else if (e.state === 'sleep') {   // a moon, and a ring that fills as they stir
        top = y - 34 * ps; marker('moon', x, top, r * 0.95, false, '#cfd6c8');
        if (e.aware > 0.02) { c.strokeStyle = '#ff6a4d'; c.lineWidth = 3; c.beginPath(); c.arc(x, top, r * 0.95 + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, e.aware)); c.stroke(); }
      }
      else if (e.aware > 0.04 || e.state !== 'patrol') {
        marker('eye', x, top, r * 0.95, false, '#e8c15a');
        c.strokeStyle = '#ff6a4d'; c.lineWidth = 3; c.beginPath(); c.arc(x, top, r * 0.95 + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, e.aware)); c.stroke();
      }
      if (e.hp < e.def.hp) { c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillRect(x - 14 * ps, top + r + 4, 28 * ps, 4); c.fillStyle = '#d2543a'; c.fillRect(x - 14 * ps, top + r + 4, 28 * ps * e.hp / e.def.hp, 4); }
    });
    // Noise you make
    S.rings = S.rings.filter(function (g) {
      g.t += 0.016;
      c.lineWidth = 1.5; c.strokeStyle = 'rgba(232,169,74,' + Math.max(0, 0.6 - g.t * (g.small ? 1.2 : 0.6)).toFixed(2) + ')';
      c.beginPath(); c.arc(X(g.x), FY(g.f) - (g.small ? slab() : layout.floorH * 0.35), g.small ? 6 + g.t * 2 * CFG.scav.runNoiseRange * layout.unit : 10 + g.t * 90 * g.level, g.small ? Math.PI : 0, Math.PI * 2); c.stroke();
      return g.t < (g.small ? 0.5 : 1);
    });
    // What the survivor can use right now: a lit marker with its name
    if (nr && !S.over && !S.p.action) {
      var nh = nr.kind === 'obj' ? (nr.obj.def.type === 'exit' ? layout.floorH * 0.6 : Art.height(nr.obj.def, ps)) : layout.floorH * 0.5;
      var ny = FY(nr.f) - slab() - nh - r - 6;
      if (Math.abs(X(nr.x) - X(S.p.x)) < 60 * ps) ny = Math.min(ny, playerY() - 48 * ps - r);
      var txt = (nr.label + (nr.name && nr.label !== 'Leave' ? '  ' + nr.name : '')).toUpperCase();
      c.font = '700 ' + Math.round(12 + 2 * ps) + 'px ' + FONT; c.textAlign = 'left';
      var tw = c.measureText(txt).width, pw = tw + r * 2 + 18, lx = Math.max(6, Math.min(layout.w - pw - 6, X(nr.x) - r - 2)), rr2 = r + 2;
      // While you are being chased the name goes away, so it never covers who is attacking. The button still says it.
      if (S.threat < 2) {
        c.fillStyle = 'rgba(7,11,13,0.88)'; c.fillRect(lx + r, ny - 11, pw - r, 22);
        c.fillStyle = '#f1e6cc'; c.fillText(txt, lx + r * 2 + 10, ny + 5);
      } else lx = X(nr.x) - r - 2;
      marker(nearIcon(nr), lx + r + 2, ny, rr2, nr.label !== 'Empty');
    }
    // Working on something
    var p = S.p;
    if (p.action && p.action.total) {
      var ax = X(p.x), ay = playerY() - 58 * ps, ar = 12 * ps;
      c.beginPath(); c.arc(ax, ay, ar, 0, 7); c.fillStyle = 'rgba(7,11,13,0.85)'; c.fill();
      c.strokeStyle = '#e8a94a'; c.lineWidth = 3.5; c.beginPath(); c.arc(ax, ay, ar, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p.action.t / p.action.total)); c.stroke();
      Icon.draw(c, p.action.type === 'pick' ? 'lockpick' : p.action.type === 'pry' ? 'crowbar' : p.action.type === 'door' ? 'door' : 'search', ax, ay, ar * 1.15, '#f1e6cc');
    }
  }

  function drawOverlay(dt, now) {
    var c = ctx, L = layout, ps = L.ps;
    // Edges close in when you are hunted, and flash when you are hit
    var beat = S.threat === 2 ? 0.30 + 0.12 * Math.sin(now / 100) : S.threat === 1 ? 0.12 + 0.05 * Math.sin(now / 170) : 0;
    S.edge = (S.edge || 0) + (beat - (S.edge || 0)) * Math.min(1, dt * 4);
    var hurt = Math.max(S.p.hurtT * 2, S.p.hp < 30 ? 0.22 : 0, S.edge);
    var vg = c.createRadialGradient(L.w / 2, L.h / 2, Math.min(L.w, L.h) * 0.45, L.w / 2, L.h / 2, Math.max(L.w, L.h) * 0.68);
    vg.addColorStop(0, 'rgba(5,8,10,0)'); vg.addColorStop(1, 'rgba(' + Math.round(5 + 190 * Math.min(1, hurt * 2)) + ',' + Math.round(8 + 24 * hurt) + ',10,' + Math.min(0.85, 0.5 + hurt * 0.5).toFixed(2) + ')');
    c.fillStyle = vg; c.fillRect(-20, -20, L.w + 40, L.h + 40);
    // Floating words
    S.fx = S.fx.filter(function (fx) {
      fx.t += dt;
      c.globalAlpha = Math.max(0, Math.min(1, (1.6 - fx.t) * 1.5));
      c.font = '700 ' + Math.round(13 + 3 * ps) + 'px ' + FONT; c.textAlign = 'center'; c.lineJoin = 'round';
      var tx = Math.max(60, Math.min(L.w - 60, X(fx.x))), ty = Math.max(66, FY(fx.f) - L.floorH * 0.7 - fx.t * 20);
      c.strokeStyle = 'rgba(5,8,10,0.85)'; c.lineWidth = 4; c.strokeText(fx.text, tx, ty);
      c.fillStyle = fx.color; c.fillText(fx.text, tx, ty);
      c.globalAlpha = 1;
      return fx.t < 1.6;
    });
  }

  return {
    start: start, stop: stop, useBandage: useBandage, leave: leave, equipFromBag: equipFromBag,
    interact: interact, useDown: useDown, useUp: useUp, select: select, faceToward: faceToward,
    carriedKg: function () { return carriedKg(); }, carryLimit: function () { return carryLimit(); },
    relayout: function () { resize(); }, abandon: abandon, nearIcon: nearIcon,
    get state() { return S; },
    // for tests
    _step: function (dt) { if (S && !S.over) step(dt); },
    _layout: function () { return layout; },
    _draw: function () { draw(1 / 30); },
    _screen: function (f, x) { var r = canvas.getBoundingClientRect(); return { x: r.left + X(x), y: r.top + FY(f) - layout.floorH * 0.3 }; },
    _path: function (f0, x0, f1, x1, who) { return path(f0, x0, f1, x1, who); }
  };
})();
