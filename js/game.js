/* Boat, crew, days, stamina, crafting and trip rules. No drawing here. */
var Game = (function () {
  function D() { return Save.data; }

  // ---------- Helpers ----------
  function rnd() { return Math.random(); }
  function pickWeighted(list) {
    var total = 0, i;
    for (i = 0; i < list.length; i++) total += list[i][1];
    var r = rnd() * total;
    for (i = 0; i < list.length; i++) { r -= list[i][1]; if (r < 0) return list[i]; }
    return list[list.length - 1];
  }
  function canAfford(cost) {
    for (var k in cost) if ((D().store[k] || 0) < cost[k]) return false;
    return true;
  }
  function pay(cost) { for (var k in cost) D().store[k] -= cost[k]; }
  function survivorInfo(s) { return CFG.survivors[s.id]; }
  function hasMedic() { return D().crew.some(function (s) { return survivorInfo(s).spec === 'medic'; }); }

  // ---------- Areas of the boat ----------
  // Repaired with materials, or opened by exploring. Anything in neither list works from the start
  function fixed(id) {
    var f = CFG.finds[id], d = D();
    if (f) return !!d.opened[id] || (f.need === 'keeps' ? keepCount() : d.stats[f.need]) >= f.n;
    return !CFG.repairs[id] || !!d.fixed[id];
  }
  function fixedCount() { return Object.keys(CFG.repairs).filter(fixed).length; }
  function crewMax() { return CFG.crewMax + (fixed('cabin') ? CFG.areaBonus.cabinBeds : 0); }
  function staminaMax() { return CFG.stamina.max + (fixed('engine') ? CFG.areaBonus.engineStamina : 0); }
  function repair(id) {
    var r = CFG.repairs[id], d = D();
    if (!r || d.fixed[id] || !canAfford(r.cost)) return false;
    pay(r.cost);
    d.fixed[id] = true;
    if (CFG.start.stored[id]) { d.facilities[id].stored = CFG.start.stored[id]; d.facilities[id].progress = CFG.start.nearly[id] * facInterval(id, 1); }
    if (id === 'engine') d.stamina += CFG.areaBonus.engineStamina;
    settle();
    Save.write();
    return true;
  }

  // ---------- Keepsakes and goals ----------
  var KEEPS = Object.keys(CFG.items).filter(function (k) { return CFG.items[k].kind === 'keep'; });
  function has(k) { return D().store[k] > 0; }
  function keepCount() { return KEEPS.filter(has).length; }
  function luck(s) { return survivorInfo(s).luck + (has('charm') ? CFG.keepsakes.charmLuck : 0); }
  function restRate() {
    return CFG.health.restPerHour + (hasMedic() ? CFG.health.medicRestBonus : 0) + (has('musicbox') ? CFG.keepsakes.musicboxHeal : 0) + (fixed('sick') ? CFG.areaBonus.sickHeal : 0);
  }
  function goal() {
    var d = D(), g = CFG.goals[d.goal], n = 0;
    if (!g) return null;
    if (g.need === 'home') n = d.stats.home;
    else if (/^level\d$/.test(g.need)) n = Object.keys(d.facilities).filter(function (k) { return fixed(k) && d.facilities[k].level >= +g.need.slice(5); }).length;
    else if (g.need === 'fixed') n = fixedCount();
    else if (g.need === 'keeps') n = keepCount();
    else if (g.need === 'crew') n = d.crew.length;
    else if (g.need.indexOf('from:') === 0) n = d.stats.from[g.need.slice(5)] || 0;
    return { text: g.text, have: Math.min(n, g.n), n: g.n, give: g.give, done: n >= g.n, no: d.goal + 1, of: CFG.goals.length };
  }
  function claimGoal() {
    var g = goal();
    if (!g || !g.done) return null;
    for (var k in g.give) D().store[k] = (D().store[k] || 0) + g.give[k];
    D().goal++;
    Save.write();
    return g.give;
  }
  // The keepsake hidden in a building today: { obj, id }, or null. Chosen once a day.
  function hiddenKeep(areaId) {
    var d = D(), st = areaState(areaId), a = place(areaId);
    if (st.keep === undefined) {
      var taken = Object.keys(d.areas).map(function (k) { var o = d.areas[k]; return o.day === st.day && o.keep ? o.keep.id : null; });
      var left = KEEPS.filter(function (k) { return !has(k) && taken.indexOf(k) < 0; });
      var spots = a.objects.filter(function (o) { return (o.type === 'container' || o.type === 'lockbox') && !(st.objs[o.id] && st.objs[o.id].searched); });
      st.keep = left.length && spots.length && rnd() < a.keepChance
        ? { id: left[Math.floor(rnd() * left.length)], obj: spots[Math.floor(rnd() * spots.length)].id } : null;
      Save.write();
    }
    return st.keep;
  }

  // ---------- Facilities ----------
  function facInterval(id, level) {
    var f = CFG.facilities[id];
    var up = id === 'lookout' ? CFG.facilityLevels.lookoutSpeedUp : CFG.facilityLevels.speedUp;
    var keep = id === 'rain' && has('kettle') ? CFG.keepsakes.kettleSpeed : id === 'net' && has('float') ? CFG.keepsakes.floatSpeed : 1;
    return f.minutes * 60000 / Math.pow(1 + up, level - 1) * keep / boost(id);
  }
  // Repaired areas that help the machines: 1 means no help. The Lookout itself is never helped
  function boost(id) {
    var b = CFG.areaBonus, n = 1;
    if (id === 'lookout') return n;
    if (fixed('engine')) n += b.engineSpeed;
    if (id === 'hook' && fixed('lookout')) n += b.lookoutSpeed * D().facilities.lookout.level;
    return n;
  }
  function facStore(id, level) {
    if (id === 'lookout') return 1;
    return CFG.facilities[id].store + CFG.facilityLevels.storeUp * (level - 1) + (id === 'hook' && fixed('lookout') ? CFG.areaBonus.lookoutStore * D().facilities.lookout.level : 0);
  }
  function lookoutActive() {
    var d = D();
    return fixed('lookout') && !d.candidate && d.crew.length < crewMax() && nextRecruit() !== null;
  }
  function nextRecruit() {
    var d = D(), left = CFG.recruitOrder.filter(function (id) { return !d.crew.some(function (s) { return s.id === id; }); });
    // New faces first. Someone who was turned away asks again later, so a full crew always stays possible
    return left.filter(function (id) { return d.recruited.indexOf(id) < 0; })[0] || left[0] || null;
  }
  function runFacility(id, dt) {
    if (!fixed(id)) return;
    var fa = D().facilities[id];
    var cap = facStore(id, fa.level);
    if (id === 'lookout' && !lookoutActive()) { fa.progress = 0; return; }
    if (fa.stored >= cap) { fa.progress = 0; return; }
    var iv = facInterval(id, fa.level);
    fa.progress += dt;
    while (fa.progress >= iv && fa.stored < cap) { fa.progress -= iv; fa.stored++; }
    if (fa.stored >= cap) fa.progress = 0;
    if (id === 'lookout' && fa.stored >= 1) {
      fa.stored = 0; fa.progress = 0;
      D().candidate = nextRecruit();
      events.push({ type: 'lookout', id: D().candidate });
    }
  }

  // After something makes the machines faster, anything that is now ready is made at once
  function settle() { Object.keys(CFG.facilities).forEach(function (id) { if (id !== 'lookout') runFacility(id, 0); }); }

  function collect(id) {
    var d = D(), fa = d.facilities[id], got = {};
    if (!fa || fa.stored < 1 || id === 'lookout') return null;
    var make = CFG.facilities[id].makes;
    for (var i = 0; i < fa.stored; i++) {
      var item = make === 'salvage' ? pickWeighted(CFG.salvage)[0] : make;
      d.store[item] = (d.store[item] || 0) + 1;
      got[item] = (got[item] || 0) + 1;
    }
    fa.stored = 0;
    Save.write();
    return got;
  }

  // Everything waiting in the machines, all at once
  function waiting() {
    var d = D(), n = 0;
    Object.keys(CFG.facilities).forEach(function (id) { if (id !== 'lookout') n += d.facilities[id].stored; });
    return n;
  }
  function collectAll() {
    var all = {};
    Object.keys(CFG.facilities).forEach(function (id) { var g = collect(id); for (var k in g) all[k] = (all[k] || 0) + g[k]; });
    return all;
  }
  // How many of each item the machines are making in an hour right now. Full machines make nothing.
  function perHour() {
    var d = D(), out = {};
    Object.keys(CFG.facilities).forEach(function (id) {
      var fa = d.facilities[id], make = CFG.facilities[id].makes;
      if (id === 'lookout' || !fixed(id)) return;
      var rate = fa.stored >= facStore(id, fa.level) ? 0 : 3600000 / facInterval(id, fa.level);
      if (make !== 'salvage') { out[make] = (out[make] || 0) + rate; return; }
      var total = CFG.salvage.reduce(function (n, e) { return n + e[1]; }, 0);
      CFG.salvage.forEach(function (e) { out[e[0]] = (out[e[0]] || 0) + rate * e[1] / total; });
    });
    return out;
  }

  function upgradeCost(id) {
    var fa = D().facilities[id];
    if (fa.level >= CFG.facilityLevels.max) return null;
    return CFG.upgradeCost[id][fa.level] || null;
  }
  function upgrade(id) {
    var cost = upgradeCost(id);
    if (!cost || !fixed(id) || !canAfford(cost)) return false;
    pay(cost);
    D().facilities[id].level++;
    settle();
    Save.write();
    return true;
  }

  // ---------- Crafting ----------
  function craft(rid) {
    var r = CFG.recipes.filter(function (x) { return x.id === rid; })[0];
    if (!r || !fixed('bench') || !canAfford(r.cost)) return false;
    pay(r.cost);
    D().store[r.makes] += r.n;
    Save.write();
    return true;
  }

  // ---------- Recruiting ----------
  function recruit() {
    var d = D();
    if (!d.candidate || d.crew.length >= crewMax() || !canAfford(CFG.recruitCost)) return false;
    pay(CFG.recruitCost);
    d.crew.push(Save.newSurvivor(d.candidate));
    d.recruited.push(d.candidate);
    d.candidate = null;
    Save.write();
    return true;
  }
  function turnAway() {
    var d = D();
    if (!d.candidate) return;
    d.recruited.push(d.candidate);
    d.candidate = null;
    Save.write();
  }

  // ---------- Crew ----------
  function bagSlots(s) {
    var info = survivorInfo(s), spec = CFG.specs[info.spec];
    return CFG.scav.bagSlots + (info.str - 1) + (spec.bagBonus || 0) + (has('rucksack') ? CFG.keepsakes.rucksackSlots : 0);
  }
  function canGo(s) { return s.hp >= CFG.health.hurtBelow; }
  function heal(s, amount) { s.hp = Math.min(CFG.health.max, s.hp + amount); }
  function useBandageOnBoat(index) {
    var d = D(), s = d.crew[index];
    if (!s || d.store.bandage < 1 || s.hp >= CFG.health.max) return false;
    d.store.bandage--;
    heal(s, CFG.bandageHeal * (hasMedic() ? CFG.medicBandageMult : 1));
    Save.write();
    return true;
  }

  // ---------- Days and meals ----------
  function daysBetween(a, b) {
    var pa = a.split('-'), pb = b.split('-');
    var ta = Date.UTC(+pa[0], +pa[1] - 1, +pa[2]), tb = Date.UTC(+pb[0], +pb[1] - 1, +pb[2]);
    return Math.round((tb - ta) / 86400000);
  }
  // How much of an item the crew could eat tonight: the stores and what is waiting in the machines
  function forMeal(item) { return Object.keys(CFG.facilities).reduce(function (n, id) { return n + (CFG.facilities[id].makes === item && fixed(id) ? D().facilities[id].stored : 0); }, D().store[item]); }
  // Takes n of an item for a meal, if there is enough: from the stores first, then from what is waiting in the machines
  function eat(item, n, report) {
    var d = D(), from = Object.keys(CFG.facilities).filter(function (id) { return CFG.facilities[id].makes === item && fixed(id); });
    if (forMeal(item) < n) return false;
    var t = Math.min(n, d.store[item]);
    d.store[item] -= t; n -= t;
    from.forEach(function (id) { var u = Math.min(n, d.facilities[id].stored); d.facilities[id].stored -= u; n -= u; report.machines += u; });
    return true;
  }
  // away: the player missed whole days. Hunger then stops at a health where the crew can still go out
  function dailyMeal(away) {
    var d = D(), report = { ate: 0, hungry: 0, thirsty: 0, machines: 0 }, least = away ? CFG.meal.awayMinHp : CFG.meal.minHp;
    d.crew.forEach(function (s) {
      s.hungry = !eat('food', CFG.meal.food, report); s.thirsty = !eat('water', CFG.meal.water, report);
      if (s.hungry) report.hungry++;
      if (s.thirsty) report.thirsty++;
      var dmg = (s.hungry ? CFG.meal.missDamage : 0) + (s.thirsty ? CFG.meal.missDamage : 0);
      if (dmg) s.hp = Math.max(Math.min(s.hp, least), s.hp - dmg); else report.ate++;
    });
    return report;
  }

  // ---------- The main time update ----------
  var events = [];
  function update(now) {
    var d = D();
    events = [];
    var dt = now - d.lastSeen;
    if (!(dt > 0)) dt = 0;                       // the clock went backwards: no gain, no loss
    dt = Math.min(dt, CFG.maxAwayHours * 3600000);
    d.lastSeen = now;

    // Production
    Object.keys(CFG.facilities).forEach(function (id) { runFacility(id, dt); });

    // Healing on the boat (not for whoever is out on a trip)
    var rate = restRate();
    d.crew.forEach(function (s) {
      if (d.trip && d.trip.survivor === s.id) return;
      heal(s, rate * dt / 3600000);
    });

    // Stamina
    var iv = CFG.stamina.refillMinutes * 60000;
    if (now < d.staminaAt) d.staminaAt = now;
    if (d.stamina >= staminaMax()) d.staminaAt = now;
    else {
      var gained = Math.floor((now - d.staminaAt) / iv);
      if (gained > 0) {
        d.stamina = Math.min(staminaMax(), d.stamina + gained);
        d.staminaAt = d.stamina >= staminaMax() ? now : d.staminaAt + gained * iv;
      }
    }

    // New days
    var today = Save.dayKey(now);
    if (today > d.lastDayKey) {
      var days = Math.min(CFG.maxCatchUpDays, Math.max(1, daysBetween(d.lastDayKey, today)));
      var rep = null;
      for (var i = 0; i < days; i++) rep = dailyMeal(days > 1);
      d.lastDayKey = today;
      events.push({ type: 'day', days: days, report: rep });
    }
    return events;
  }
  function nextStaminaIn(now) {
    var d = D();
    if (d.stamina >= staminaMax()) return 0;
    return Math.max(0, CFG.stamina.refillMinutes * 60000 - (now - d.staminaAt));
  }

  // ---------- Areas ----------
  function areaState(id) {
    var d = D(), today = d.lastDayKey, st = d.areas[id];
    // n: safe trips home from here before today. It decides what the building is like, and must not change during the day.
    if (!st || st.day !== today) st = d.areas[id] = { day: today, objs: {}, dead: [], open: [], n: d.stats.from[id] || 0 };
    return st;
  }
  // The building as it is today: drawn by hand, or put together from rooms once the player knows it
  function place(id) {
    var st = areaState(id);
    return st.n > 0 && Shuffle.has(id) ? Shuffle.build(id, st.day + (D().tryNo ? ' ' + D().tryNo : '')) : AREAS[id];
  }
  // Only with ?try in the address: everyone is fit, there is some gear, and the daily buildings are new ones at once
  function tryNext() {
    var d = D();
    d.tryNo = (d.tryNo || 0) + 1; d.areas = {}; d.stamina = staminaMax(); d.tut = { base: 99, trip: 99 };
    Object.keys(SHUFFLE).forEach(function (id) { d.stats.from[id] = Math.max(1, d.stats.from[id] || 0); });
    d.crew.forEach(function (s) { s.hp = CFG.health.max; });
    ['knife', 'crowbar', 'lockpick', 'bandage'].forEach(function (k) { d.store[k] = Math.max(d.store[k], k === 'lockpick' ? 3 : k === 'bandage' ? 2 : 1); });
    Save.write();
  }
  // What is different there today. See LEVELS.today
  function todayAt(id) {
    var st = areaState(id), a = place(id);
    return a.today || LEVELS.today(id, st.day, Shuffle.has(id) ? 0 : st.n === undefined ? D().stats.from[id] : st.n);
  }

  // ---------- Trips ----------
  // equip: { weapon: 'knife' | null, tools: [{ id, n }, ...] }
  function startTrip(areaId, crewIndex, equip) {
    var d = D(), a = AREAS[areaId], s = d.crew[crewIndex];
    if (!a || !s || !canGo(s) || d.stamina < a.stamina || d.trip) return null;
    var need = {};
    if (equip.weapon) need[equip.weapon] = 1;
    equip.tools.forEach(function (t) { if (t && t.n > 0) need[t.id] = (need[t.id] || 0) + t.n; });
    if (!canAfford(need)) return null;
    pay(need);
    if (d.stamina >= staminaMax()) d.staminaAt = d.lastSeen;
    d.stamina -= a.stamina;
    d.trip = { area: areaId, survivor: s.id, equip: JSON.parse(JSON.stringify(equip)) };
    d.stats.trips++;
    Save.write();
    return d.trip;
  }

  // result: 'home' (everything carried comes back) or 'fail' (everything carried is lost)
  // carried: { itemId: count } including equipped gear still held
  function endTrip(result, carried, hp) {
    var d = D();
    if (!d.trip) return;
    var s = d.crew.filter(function (c) { return c.id === d.trip.survivor; })[0];
    if (result === 'home') {
      for (var k in carried) d.store[k] = (d.store[k] || 0) + carried[k];
      if (s) s.hp = Math.max(1, Math.min(CFG.health.max, hp));
      d.stats.home++;
      d.stats.from[d.trip.area] = (d.stats.from[d.trip.area] || 0) + 1;
    } else {
      if (s) s.hp = CFG.health.failHp;
      d.stats.fails++;
    }
    d.trip = null;
    Save.write();
  }

  // A trip left unfinished (the game was closed): the gear comes back, the loot does not.
  function recoverTrip() {
    var d = D();
    if (!d.trip) return false;
    var e = d.trip.equip;
    if (e.weapon) d.store[e.weapon]++;
    e.tools.forEach(function (t) { if (t && t.n > 0) d.store[t.id] += t.n; });
    d.trip = null;
    Save.write();
    return true;
  }

  // ---------- Loot ----------
  function rollLoot(obj, luck) {
    var tables = Array.isArray(obj.loot) ? obj.loot : [obj.loot];
    var got = {};
    tables.forEach(function (tname) {
      var t = CFG.loot[tname];
      var rolls = Array.isArray(obj.loot) ? 1 : (obj.rolls || 1);
      if (!Array.isArray(obj.loot) && rnd() < luck * CFG.scav.luckExtraRoll) rolls++;
      for (var i = 0; i < rolls; i++) {
        var e = pickWeighted(t);
        var n = e[2] + Math.floor(rnd() * (e[3] - e[2] + 1));
        got[e[0]] = (got[e[0]] || 0) + n;
      }
    });
    // Only one of each weapon from a single search
    Object.keys(got).forEach(function (k) { if (CFG.items[k].kind === 'weapon') got[k] = 1; });
    return got;
  }

  return {
    update: update, collect: collect, upgrade: upgrade, upgradeCost: upgradeCost, canAfford: canAfford,
    facInterval: facInterval, facStore: facStore, lookoutActive: lookoutActive,
    fixed: fixed, fixedCount: fixedCount, repair: repair, crewMax: crewMax, staminaMax: staminaMax, waiting: waiting, collectAll: collectAll, perHour: perHour, forMeal: forMeal,
    craft: craft, recruit: recruit, turnAway: turnAway,
    bagSlots: bagSlots, canGo: canGo, useBandageOnBoat: useBandageOnBoat, hasMedic: hasMedic,
    nextStaminaIn: nextStaminaIn, areaState: areaState, place: place, todayAt: todayAt, tryNext: tryNext,
    startTrip: startTrip, endTrip: endTrip, recoverTrip: recoverTrip, rollLoot: rollLoot,
    has: has, keepCount: keepCount, KEEPS: KEEPS, luck: luck, restRate: restRate, goal: goal, claimGoal: claimGoal, hiddenKeep: hiddenKeep,
    survivorInfo: survivorInfo, dailyMeal: dailyMeal, daysBetween: daysBetween
  };
})();
