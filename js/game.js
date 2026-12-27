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

  // ---------- Facilities ----------
  function facInterval(id, level) {
    var f = CFG.facilities[id];
    var up = id === 'lookout' ? CFG.facilityLevels.lookoutSpeedUp : CFG.facilityLevels.speedUp;
    return f.minutes * 60000 / Math.pow(1 + up, level - 1);
  }
  function facStore(id, level) {
    if (id === 'lookout') return 1;
    return CFG.facilities[id].store + CFG.facilityLevels.storeUp * (level - 1);
  }
  function lookoutActive() {
    var d = D();
    return !d.candidate && d.crew.length < CFG.crewMax && nextRecruit() !== null;
  }
  function nextRecruit() {
    var d = D();
    for (var i = 0; i < CFG.recruitOrder.length; i++) {
      var id = CFG.recruitOrder[i];
      if (d.recruited.indexOf(id) < 0 && !d.crew.some(function (s) { return s.id === id; })) return id;
    }
    return null;
  }
  function runFacility(id, dt) {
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

  function upgradeCost(id) {
    var fa = D().facilities[id];
    if (fa.level >= CFG.facilityLevels.max) return null;
    return CFG.upgradeCost[id][fa.level];
  }
  function upgrade(id) {
    var cost = upgradeCost(id);
    if (!cost || !canAfford(cost)) return false;
    pay(cost);
    D().facilities[id].level++;
    Save.write();
    return true;
  }

  // ---------- Crafting ----------
  function craft(rid) {
    var r = CFG.recipes.filter(function (x) { return x.id === rid; })[0];
    if (!r || !canAfford(r.cost)) return false;
    pay(r.cost);
    D().store[r.makes] += r.n;
    Save.write();
    return true;
  }

  // ---------- Recruiting ----------
  function recruit() {
    var d = D();
    if (!d.candidate || d.crew.length >= CFG.crewMax || !canAfford(CFG.recruitCost)) return false;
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
    return CFG.scav.bagSlots + (info.str - 1) + (spec.bagBonus || 0);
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
  function dailyMeal() {
    var d = D(), report = { ate: 0, hungry: 0, thirsty: 0 };
    d.crew.forEach(function (s) {
      s.hungry = s.thirsty = false;
      if (d.store.food >= CFG.meal.food) d.store.food -= CFG.meal.food; else { s.hungry = true; report.hungry++; }
      if (d.store.water >= CFG.meal.water) d.store.water -= CFG.meal.water; else { s.thirsty = true; report.thirsty++; }
      var dmg = (s.hungry ? CFG.meal.missDamage : 0) + (s.thirsty ? CFG.meal.missDamage : 0);
      if (dmg) s.hp = Math.max(CFG.meal.minHp, s.hp - dmg); else report.ate++;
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
    var rate = CFG.health.restPerHour + (hasMedic() ? CFG.health.medicRestBonus : 0);
    d.crew.forEach(function (s) {
      if (d.trip && d.trip.survivor === s.id) return;
      heal(s, rate * dt / 3600000);
    });

    // Stamina
    var iv = CFG.stamina.refillMinutes * 60000;
    if (now < d.staminaAt) d.staminaAt = now;
    if (d.stamina >= CFG.stamina.max) d.staminaAt = now;
    else {
      var gained = Math.floor((now - d.staminaAt) / iv);
      if (gained > 0) {
        d.stamina = Math.min(CFG.stamina.max, d.stamina + gained);
        d.staminaAt = d.stamina >= CFG.stamina.max ? now : d.staminaAt + gained * iv;
      }
    }

    // New days
    var today = Save.dayKey(now);
    if (today > d.lastDayKey) {
      var days = Math.min(CFG.maxCatchUpDays, Math.max(1, daysBetween(d.lastDayKey, today)));
      var rep = null;
      for (var i = 0; i < days; i++) rep = dailyMeal();
      d.lastDayKey = today;
      events.push({ type: 'day', days: days, report: rep });
    }
    return events;
  }
  function nextStaminaIn(now) {
    var d = D();
    if (d.stamina >= CFG.stamina.max) return 0;
    return Math.max(0, CFG.stamina.refillMinutes * 60000 - (now - d.staminaAt));
  }

  // ---------- Areas ----------
  function areaState(id) {
    var d = D(), today = d.lastDayKey, st = d.areas[id];
    if (!st || st.day !== today) st = d.areas[id] = { day: today, objs: {}, dead: [], open: [] };
    return st;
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
    if (d.stamina >= CFG.stamina.max) d.staminaAt = d.lastSeen;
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
    craft: craft, recruit: recruit, turnAway: turnAway,
    bagSlots: bagSlots, canGo: canGo, useBandageOnBoat: useBandageOnBoat, hasMedic: hasMedic,
    nextStaminaIn: nextStaminaIn, areaState: areaState,
    startTrip: startTrip, endTrip: endTrip, recoverTrip: recoverTrip, rollLoot: rollLoot,
    survivorInfo: survivorInfo, dailyMeal: dailyMeal, daysBetween: daysBetween
  };
})();
