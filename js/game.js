/* Game rules. Nothing here touches the screen, so it can be tested on its own. */
var Game = (function () {
  'use strict';
  var C = CFG;
  var S = null;               // the current game state

  // ---------- Random numbers that can be repeated from a seed ----------
  function step(a) {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return { seed: a, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
  }
  function makeRng(seed) {
    return function () { var r = step(seed); seed = r.seed; return r.value; };
  }
  // Luck is stored in the save, so closing the game never re-rolls a result.
  function luck() { var r = step(S.run.rng); S.run.rng = r.seed; return r.value; }
  function pick(list) { return list[Math.floor(luck() * list.length)]; }
  function weighted(weights) {
    var total = weights.reduce(function (a, b) { return a + b; }, 0), x = luck() * total;
    for (var i = 0; i < weights.length; i++) { x -= weights[i]; if (x < 0) return i; }
    return weights.length - 1;
  }

  // ---------- New games ----------
  function newRun(seed) {
    var run = {
      day: 1, survived: 0, tries: 0, gold: C.start.gold,
      rng: seed | 0, soulsSpent: 0, gemsSpent: 0, pity: 0,
      upgrades: { atk: 0, hp: 0, tower: 0, gold: 0 },
      roster: {}, team: C.start.team.slice(),
      weapons: {}, items: {}, revive: false, artifact: null, offers: [],
      buffs: [], boosts: {}, wheel: { level: 0, spins: 0 }, today: null
    };
    C.start.team.forEach(function (id) { run.roster[id] = newMember(); });
    return run;
  }
  function newMember() { return { copies: 1, hp: 1, weapon: null, out: 0 }; }
  function newState(now) {
    return {
      version: C.saveVersion, lastTick: now, souls: C.start.souls, gems: C.start.gems,
      meta: { bestDay: 0, resets: 0, wins: 0, pulls: 0, goodResets: 0, spins: 0, wheel: false,
        goals: {}, met: {}, skins: {}, wear: {}, album: { gloop: 1, rattle: 1, ember: 1 } },
      settings: { sound: true, speed: 1, auto: false },
      run: newRun(Math.floor(Math.random() * 2147483647))
    };
  }
  function attach(state) { S = state; }

  // ---------- Gold ----------
  function baseGold(day) { return C.gold.perDay * Math.pow(C.gold.growth, (day || S.run.day) - 1); }
  function goldForDay(day) {
    var g = baseGold(day) * goldMult();
    return isBossDay(day) ? g * C.gold.bossMult : g;
  }
  function goldMult() { return (1 + C.upgrades.gold.step * S.run.upgrades.gold) * (1 + bonus('gold')); }
  function price(x) { return Math.ceil(x * baseGold()); }

  // Adds up one kind of bonus from the artifact, temporary effects and Gem boosts.
  function bonus(stat) {
    var run = S.run, sum = 0;
    if (run.artifact) sum += C.artifacts[run.artifact][stat] || 0;
    run.buffs.forEach(function (b) { if (b.stat === stat) sum += b.amt; });
    Object.keys(run.boosts).forEach(function (id) { sum += C.boosts[id][stat] || 0; });
    return sum;
  }
  function idlePerSecond() {
    if (S.run.survived < 1) return 0;
    return baseGold(S.run.survived) * goldMult() * C.gold.idlePerMinute / 60;
  }
  // Pays gold for real time passed. Used both while playing and after being away.
  function tick(now) {
    var seconds = (now - S.lastTick) / 1000;
    S.lastTick = now;
    if (!(seconds > 0)) return { gold: 0, seconds: 0 };      // clock went backwards
    var counted = Math.min(seconds, C.offlineCapHours * 3600);
    var gold = idlePerSecond() * counted;
    S.run.gold += gold;
    return { gold: gold, seconds: seconds, capped: seconds > counted };
  }

  // ---------- Upgrades ----------
  function upgradeCost(id) {
    var u = C.upgrades[id];
    return Math.ceil(u.base * Math.pow(u.growth, S.run.upgrades[id]));
  }
  function buyUpgrade(id) {
    var cost = upgradeCost(id);
    if (S.run.gold < cost) return false;
    S.run.gold -= cost;
    S.run.upgrades[id]++;
    return true;
  }

  // ---------- Characters ----------
  function stats(id) {
    var c = C.characters[id], m = S.run.roster[id] || newMember();
    var copies = 1 + C.gacha.copyStats * (m.copies - 1);
    var w = m.weapon ? C.weapons[m.weapon] : {}, fit = m.weapon ? weaponFit(id, m.weapon) : 0;
    function gear(stat) { return 1 + (w[stat] || 0) * fit; }
    function extra(stat, buff) { return (w[stat] || 0) * fit + bonus(buff); }
    var p = c.skill.p * (1 + C.gacha.copySkill * (m.copies - 1)) * gear('skill') * (1 + bonus('skill'));
    return {
      hp: c.hp * copies * gear('hp') * (1 + C.upgrades.hp.step * S.run.upgrades.hp) * Math.max(0.2, 1 + bonus('hp')),
      atk: c.atk * copies * gear('atk') * (1 + C.upgrades.atk.step * S.run.upgrades.atk) * Math.max(0.2, 1 + bonus('atk')),
      iv: c.iv / gear('speed') / Math.max(0.2, 1 + bonus('speed')),
      crit: C.battle.crit + extra('crit', 'crit'),
      haste: Math.max(0.2, 1 + bonus('haste')), reflect: extra('thorns', 'reflect'),
      leech: extra('leech', 'leech'), guard: extra('guard', 'guard'),
      skill: { name: c.skill.name, type: c.skill.type, cd: c.skill.cd, p: Math.min(p, C.skillMax[c.skill.type] || Infinity) }
    };
  }
  function addCharacter(id) {
    var m = S.run.roster[id], isNew = !m;
    if (m) m.copies++; else S.run.roster[id] = newMember();
    S.meta.album[id] = 1;
    if (isNew && S.run.team.length < C.teamSize) S.run.team.push(id);
    return isNew;
  }
  function toggleTeam(id) {
    var i = S.run.team.indexOf(id);
    if (i >= 0) {
      var fit = usable();
      if (S.run.team.length === 1 || (fit.length === 1 && fit[0] === id)) return 'You need at least one defender who can fight.';
      S.run.team.splice(i, 1);
    } else {
      if (!S.run.roster[id]) return 'You do not have this character yet.';
      if (S.run.team.length >= C.teamSize) return 'Your team is full. Remove someone first.';
      S.run.team.push(id);
    }
    return '';
  }

  // Who fights next: the team, with the strongest reserves standing in for anyone away.
  function fighters() {
    var run = S.run, ready = usable(), gaps = run.team.length - ready.length;
    var bench = Object.keys(run.roster).filter(function (id) { return !run.roster[id].out && run.team.indexOf(id) < 0; });
    bench.sort(function (a, b) { return readiness(b) - readiness(a); });
    return ready.concat(bench.slice(0, gaps));
  }
  function usable() { return S.run.team.filter(function (id) { return !S.run.roster[id].out; }); }

  // ---------- Best team ----------
  // A rough strength score: health x damage, plus how good the skill is.
  function power(id) {
    var s = stats(id), k = s.skill;
    return s.hp * s.atk / s.iv * (1 + s.crit * (C.battle.critMult - 1)) * (1 + 0.5 * k.p / C.skillTypical[k.type] * 6 / k.cd) *
      (1 + s.leech * 1.5) * (1 + s.guard * 0.8) * (1 + s.reflect * 0.5);
  }
  function readiness(id) { return power(id) * S.run.roster[id].hp; }      // strength with today's health
  // Picks the strongest defenders who can fight, then hands out weapons, best defender first.
  function bestTeam() {
    var ids = Object.keys(S.run.roster);
    if (ids.every(function (id) { return S.run.roster[id].out; })) return;     // everyone is away
    ids.forEach(function (id) { S.run.roster[id].weapon = null; });
    var byPower = function (a, b) { return readiness(b) - readiness(a); };
    var team = ids.filter(function (id) { return !S.run.roster[id].out; }).sort(byPower).slice(0, C.teamSize);
    team.concat(ids.filter(function (id) { return team.indexOf(id) < 0; }).sort(byPower)).forEach(function (id) {
      var m = S.run.roster[id], best = null, top = power(id);
      Object.keys(S.run.weapons).forEach(function (w) {
        if (!weaponFit(id, w) || spareWeapons(w) < 1) return;
        m.weapon = w;
        if (power(id) > top) { top = power(id); best = w; }
        m.weapon = null;
      });
      m.weapon = best;
    });
    // The toughest stands in front, because spot #1 is attacked first.
    function health(id) { return stats(id).hp * S.run.roster[id].hp; }
    S.run.team = team.sort(function (a, b) { return health(b) - health(a); });
  }

  // ---------- Weapons, items and artifacts ----------
  function weaponFit(who, weapon) {
    var i = C.characters[who].uses.indexOf(C.weapons[weapon].type);
    return i < 0 ? 0 : i === 0 ? 1 : C.offTypePower;
  }
  function spareWeapons(id) {
    var used = 0;
    eachMember(function (m) { if (m.weapon === id) used++; });
    return (S.run.weapons[id] || 0) - used;
  }
  function equip(who, weapon) {
    var m = S.run.roster[who];
    if (!m) return false;
    if (weapon && (!weaponFit(who, weapon) || (m.weapon !== weapon && spareWeapons(weapon) < 1))) return false;
    m.weapon = weapon || null;
    return true;
  }
  // Takes the weapon another defender holds. They get this defender's old weapon if they can use it.
  function swapWeapon(who, holder) {
    var a = S.run.roster[who], b = S.run.roster[holder];
    if (!a || !b || a === b || !b.weapon || !weaponFit(who, b.weapon)) return false;
    var old = a.weapon;
    a.weapon = b.weapon;
    b.weapon = old && weaponFit(holder, old) ? old : null;
    return true;
  }
  function addWeapon(id) { S.run.weapons[id] = (S.run.weapons[id] || 0) + 1; }
  function randomWeapon() {
    var r = weighted(C.gearGacha.weaponRates);
    var id = pick(Object.keys(C.weapons).filter(function (k) { return C.weapons[k].r === r; }));
    addWeapon(id);
    return id;
  }
  function randomItem() {
    var id = pick(Object.keys(C.items));
    S.run.items[id] = (S.run.items[id] || 0) + 1;
    return id;
  }
  // Only one artifact can be active. If there is one already, the player chooses later.
  function gainArtifact(id) {
    if (!S.run.artifact) S.run.artifact = id; else S.run.offers.push(id);
    return id;
  }
  function randomArtifact() {
    var all = Object.keys(C.artifacts);
    var fresh = all.filter(function (k) { return k !== S.run.artifact && S.run.offers.indexOf(k) < 0; });
    return gainArtifact(pick(fresh.length ? fresh : all));
  }
  function answerOffer(take) {
    if (!S.run.offers.length) return 0;
    var id = S.run.offers.shift(), gold = C.artifactScrapX * baseGold();
    if (take) S.run.artifact = id;
    S.run.gold += gold;                       // the one left behind is sold
    return gold;
  }
  function addBuff(b) {
    var old = S.run.buffs.filter(function (x) { return x.name === b.name; })[0];
    if (old) old.days += b.days;              // the same effect lasts longer, it never stacks
    else S.run.buffs.push({ name: b.name, stat: b.stat, amt: b.amt, days: b.days });
  }
  // gifts: a list that receives anything the item gives, so the screen can show it.
  function useItem(id, gifts) {
    var it = C.items[id], run = S.run;
    if (!run.items[id]) return 'You have none left.';
    if (it.revive && run.revive) return 'A feather is already prepared.';
    if (it.heal) {
      if (!Object.keys(run.roster).some(function (k) { return run.roster[k].hp < 1; })) return 'Everyone is already at full health.';
      eachMember(function (m) { m.hp = Math.min(1, m.hp + it.heal); });
    }
    if (it.healOne) {
      var worst = Object.keys(run.roster).sort(function (a, b) { return run.roster[a].hp - run.roster[b].hp; })[0];
      if (run.roster[worst].hp >= 1) return 'Everyone is already at full health.';
      run.roster[worst].hp = Math.min(1, run.roster[worst].hp + it.healOne);
    }
    if (it.recall) {
      if (!Object.keys(run.roster).some(function (k) { return run.roster[k].out; })) return 'Nobody is away right now.';
      eachMember(function (m) { m.out = 0; });
    }
    if (it.cleanse) {
      if (!run.buffs.some(function (b) { return b.amt < 0; })) return 'There are no bad effects to wash off.';
      run.buffs = run.buffs.filter(function (b) { return b.amt > 0; });
    }
    if (it.pull) { var got = pullCharacter(); if (gifts) gifts.push(got); }
    if (it.revive) run.revive = true;
    if (it.buff) addBuff(it.buff);
    run.items[id]--;
    return '';
  }

  // ---------- Gacha ----------
  function rollRarity() {
    S.run.pity++;
    var r = weighted(C.gacha.rates);
    if (S.run.pity >= C.gacha.pityAt && r < 2) r = 2;
    if (r >= 2) S.run.pity = 0;
    return r;
  }
  function pullCharacter() {
    var r = rollRarity();
    var id = pick(Object.keys(C.characters).filter(function (k) { return C.characters[k].r === r; }));
    S.meta.pulls++;
    return { kind: 'character', id: id, r: r, isNew: addCharacter(id) };
  }
  function pullGear() {
    S.meta.pulls++;
    if (luck() < C.gearGacha.artifact && S.run.offers.length < Object.keys(C.artifacts).length - 2) return { kind: 'artifact', id: randomArtifact(), r: 3 };
    var id = randomWeapon();
    return { kind: 'weapon', id: id, r: C.weapons[id].r };
  }
  // pool: 'character' or 'gear'. money: 'souls' or 'gems'.
  function pull(count, pool, money) {
    var gems = money === 'gems', cost = (gems ? C.gacha.gemCost : C.gacha.cost) * count;
    if (S[gems ? 'gems' : 'souls'] < cost) return null;
    if (gems) { S.gems -= cost; S.run.gemsSpent += cost; } else { S.souls -= cost; S.run.soulsSpent += cost; }
    var out = [];
    for (var i = 0; i < count; i++) out.push(pool === 'gear' ? pullGear() : pullCharacter());
    return out;
  }
  function buyBoost(id) {
    var b = C.boosts[id];
    if (S.run.boosts[id] || S.gems < b.gems) return false;
    S.gems -= b.gems; S.run.gemsSpent += b.gems; S.run.boosts[id] = 1;
    return true;
  }
  // Skins are kept forever, so their Gems are not refunded.
  function buySkin(id) {
    var k = C.skins[id];
    if (S.meta.skins[id] || S.gems < k.gems) return false;
    S.gems -= k.gems; S.meta.skins[id] = 1; S.meta.wear[k.who] = id;
    return true;
  }
  function wearSkin(id) {
    var who = C.skins[id].who;
    if (S.meta.skins[id]) S.meta.wear[who] = S.meta.wear[who] === id ? '' : id;
  }

  // ---------- Goals ----------
  function goalProgress(g) {
    if (g.stat === 'found') return Object.keys(S.meta.album).length;
    if (g.stat === 'met') return Object.keys(S.meta.met).filter(function (id) { return C.enemies[id]; }).length;
    return S.meta[g.stat];
  }
  function goalReady(g) { return !S.meta.goals[g.id] && goalProgress(g) >= g.n; }
  function claimGoal(id) {
    var g = C.goals.filter(function (x) { return x.id === id; })[0];
    if (!g || !goalReady(g)) return 0;
    S.meta.goals[id] = 1; S.gems += g.gems;
    return g.gems;
  }

  // ---------- Lucky wheel ----------
  function wheelWeights(level) {
    var W = C.wheel;
    return W.slices.map(function (s) { return s.w * (s.good ? 1 + W.goodPerLevel * level : 1 - W.badPerLevel * level); });
  }
  function spinCost() { return price(C.wheel.costX * Math.pow(C.wheel.spinGrowth, S.run.wheel.spins)); }
  function wheelUpgradeCost() { return price(C.wheel.upgradeX * Math.pow(C.wheel.upgradeGrowth, S.run.wheel.level)); }
  function spin() {
    var cost = spinCost();
    if (!S.meta.wheel || S.run.gold < cost) return null;
    S.run.gold -= cost; S.run.wheel.spins++; S.meta.spins++;
    var i = weighted(wheelWeights(S.run.wheel.level));
    return { slice: i, results: [apply(C.wheel.slices[i].effect)] };
  }
  function upgradeWheel() {
    var cost = wheelUpgradeCost();
    if (!S.meta.wheel || S.run.wheel.level >= C.wheel.maxLevel || S.run.gold < cost) return false;
    S.run.gold -= cost; S.run.wheel.level++;
    return true;
  }

  // ---------- Effects shared by events and the wheel. Returns what happened ----------
  function apply(e) {
    var run = S.run, n, id;
    switch (e.do) {
      case 'gold':     n = e.x * baseGold(); run.gold += n; return { text: 'gold', n: n };
      case 'loseGold': n = e.x * run.gold; run.gold -= n; return { text: 'lost', n: n };
      case 'gamble':   if (luck() < 0.5) { n = e.x * baseGold(); run.gold += n; return { text: 'gold', n: n }; } return { text: 'nothing' };
      case 'heal':     eachMember(function (m) { m.hp = Math.min(1, m.hp + e.x); }); return { text: 'healed' };
      case 'hurt':     eachMember(function (m) { m.hp = Math.min(m.hp, Math.max(0.1, m.hp - e.x)); }); return { text: 'hurt', n: e.x };
      case 'buff':     addBuff(e); return { text: 'buff', buff: e };
      case 'pull':     return { text: 'got', got: pullCharacter() };
      case 'weapon':   id = randomWeapon(); return { text: 'got', got: { kind: 'weapon', id: id, r: C.weapons[id].r } };
      case 'item':     return { text: 'got', got: { kind: 'item', id: randomItem(), r: 0 } };
      case 'artifact': return { text: 'got', got: { kind: 'artifact', id: randomArtifact(), r: 3 } };
      case 'random':   return apply(pick(e.of));
      case 'loseItem':
        var have = Object.keys(run.items).filter(function (k) { return run.items[k] > 0; });
        if (!have.length) return { text: 'empty' };
        id = pick(have); run.items[id]--;
        return { text: 'eaten', id: id };
      case 'disable':
        if (usable().length < 2) return { text: 'stayed' };
        id = pick(usable()); run.roster[id].out = e.days;
        return { text: 'away', id: id, n: e.days };
    }
  }

  // ---------- Days ----------
  // Decides what today is. The answer is saved, so closing the game cannot change it.
  function startDay() {
    var run = S.run, d = run.day, D = C.days, type;
    if (run.today) return run.today;
    if (isBossDay(d) || d <= D.onlyBattlesUntil) type = 'battle';
    else type = D.fixed[d] || Object.keys(D.chance)[weighted(Object.keys(D.chance).map(function (k) { return D.chance[k]; }))];
    run.today = { type: type };
    if (type === 'event') {
      var odds = bonus('lucky') ? C.eventChanceLucky : C.eventChance;
      var kind = Object.keys(odds)[weighted(Object.keys(odds).map(function (k) { return odds[k]; }))];
      run.today.id = pick(Object.keys(C.events).filter(function (k) { return C.events[k].kind === kind; }));
    }
    if (type === 'shop') run.today.stock = makeStock();
    return run.today;
  }
  function makeStock() {
    var stock = [], ids = Object.keys(C.items), off = 1 - bonus('discount');
    for (var i = 0; i < C.shop.items; i++) {
      var id = ids.splice(Math.floor(luck() * ids.length), 1)[0];
      stock.push({ kind: 'item', id: id, cost: price(C.items[id].priceX * off) });
    }
    var r = weighted(C.gearGacha.weaponRates);
    var w = pick(Object.keys(C.weapons).filter(function (k) { return C.weapons[k].r === r; }));
    stock.push({ kind: 'weapon', id: w, cost: price(C.shop.weaponX[r] * off) });
    var a = pick(Object.keys(C.artifacts).filter(function (k) { return k !== S.run.artifact; }));
    stock.push({ kind: 'artifact', id: a, cost: price(C.shop.artifactX * off) });
    return stock;
  }
  function buyStock(i) {
    var t = S.run.today, it = t && t.stock && t.stock[i];
    if (!it || it.sold || S.run.gold < it.cost) return false;
    S.run.gold -= it.cost; it.sold = true;
    if (it.kind === 'item') S.run.items[it.id] = (S.run.items[it.id] || 0) + 1;
    if (it.kind === 'weapon') addWeapon(it.id);
    if (it.kind === 'artifact') gainArtifact(it.id);
    return true;
  }
  function endQuietDay() {
    var gold = goldForDay(S.run.day) * C.days.quietDayGold;
    S.run.gold += gold;
    return { gold: gold, wheel: completeDay() };
  }
  function leaveShop() {
    if (!S.run.today || S.run.today.type !== 'shop') return null;
    return endQuietDay();
  }
  function choiceCost(c) { return c.priceX ? price(c.priceX) : 0; }
  // choice: which option was picked, or -1 to refuse. Returns null if it is not possible.
  function resolveEvent(choice) {
    var t = S.run.today;
    if (!t || t.type !== 'event') return null;
    var ev = C.events[t.id], effects = ev.effects || [], results;
    if (ev.choices) {
      var c = ev.choices[choice];
      if (c) {
        if (S.run.gold < choiceCost(c)) return null;
        S.run.gold -= choiceCost(c);
        if (c.hurt) apply({ do: 'hurt', x: c.hurt });
        effects = c.effects;
      }
    }
    results = effects.map(apply);
    var end = endQuietDay();
    end.results = results;
    return end;
  }



  // ---------- Reset ----------
  function resetPreview() {
    var d = S.run.survived, r = C.reset, jar = 1 + bonus('souls');
    var reward = d < r.firstDay ? 0
      : Math.round((r.base + r.perDay * (d - r.firstDay)) * Math.pow(r.growth, d - r.firstDay) * jar);
    var refund = S.run.soulsSpent + S.run.gemsSpent;
    return { refund: refund, bonus: reward, total: refund + reward };
  }
  function reset() {
    var p = resetPreview();
    S.souls += p.total;
    S.meta.resets++;
    if (p.bonus) S.meta.goodResets++;
    S.run = newRun(S.run.rng);
    return p;
  }

  // ---------- Battles ----------
  function isBossDay(day) { return day % C.enemyScale.bossEvery === 0; }
  function makeUnit(key, side, id, name, s, hpFrac) {
    return { key: key, side: side, id: id, name: name, maxHp: s.hp, hp: s.hp * hpFrac, atk: s.atk, iv: s.iv,
      skill: s.skill, crit: s.crit === undefined ? C.battle.crit : s.crit, reflect: s.reflect || 0,
      haste: s.haste || 1, leech: s.leech || 0, shield: s.hp * (s.guard || 0),
      spikes: 0, spikesT: 0, mark: 0, markT: 0, poison: 0, poisonT: 0, poisonNext: 0, poisonBy: null, stun: 0, taunt: 0, weak: 0, weakT: 0, rally: 0, rallyT: 0 };
  }
  function enemyTeam(day, R) {
    var E = C.enemyScale, count = 0;
    C.enemyCount.forEach(function (row) { if (day >= row[0]) count = row[1]; });
    var hp = E.hp * Math.pow(E.hpGrowth, day - 1) * Math.max(0.2, 1 - bonus('foeHp')), atk = E.atk * Math.pow(E.atkGrowth, day - 1);
    var kinds = Object.keys(C.enemies).filter(function (k) { return day >= C.enemies[k].from; });
    var fronts = kinds.filter(function (k) { return C.enemies[k].front; }), used = {}, out = [], i;
    function any(list) { return list[Math.floor(R() * list.length)]; }
    function add(id, e, name, h, a, boss) {
      var u = makeUnit('e' + out.length, 1, id, name, { hp: e.hp * hp * h, atk: e.atk * atk * a, iv: e.iv, skill: e.skill }, 1);
      u.boss = boss;
      out.push(u);
    }
    if (isBossDay(day)) {
      var all = Object.keys(C.bosses), b = all[(day / E.bossEvery - 1) % all.length];
      add(b, C.bosses[b], C.bosses[b].name, E.bossHp, E.bossAtk, true);
      count = Math.max(2, count - 1);
    }
    for (i = out.length; i < count; i++) {
      var id = any(i === 0 ? fronts : kinds), e = C.enemies[id];
      var spare = e.names.filter(function (n) { return !used[n]; });     // no two with the same name if possible
      var name = any(spare.length ? spare : e.names);
      used[name] = 1;
      add(id, e, name, 1, 1, false);
    }
    return out;
  }
  // The tower shoots during the fight. It can only be attacked once every defender has fallen.
  function towerStats() {
    var up = S.run.upgrades, k = (1 + C.upgrades.tower.step * up.tower) * (1 + bonus('tower'));      // team upgrades help the tower too
    return { hp: C.tower.hp * k * (1 + C.upgrades.hp.step * up.hp), atk: C.tower.atk * k * (1 + C.upgrades.atk.step * up.atk), iv: C.tower.iv, skill: null, crit: 0 };
  }
  function allyTeam() {
    var team = fighters().map(function (id) {
      return makeUnit(id, 0, id, C.characters[id].name, stats(id), S.run.roster[id].hp);
    });
    if (S.run.revive) team.forEach(function (u) { u.feather = C.items.revive.revive; });
    return team;
  }
  function battleKey() { return S.run.day + ':' + S.run.tries + ':' + S.meta.resets; }

  // Works out the whole fight at once and returns a timed list of what happened.
  function simulate(allies, foes, seed) {
    var B = C.battle, R = makeRng(seed), ev = [], t = 0;
    var tower = makeUnit('tower', 0, 'tower', 'Tower', towerStats(), 1);
    var units = allies.concat(foes, tower);
    units.forEach(function (u) { u.next = u.iv * (0.4 + 0.6 * R()); u.skillT = u.skill ? u.skill.cd * 0.6 : Infinity; });

    function alive(side) {
      var list = units.filter(function (u) { return u.side === side && u.hp > 0 && u !== tower; });
      return !list.length && side === 0 && tower.hp > 0 ? [tower] : list;
    }
    function say(k, o) { o.k = k; o.t = t; ev.push(o); }
    function state(u) { return { key: u.key, hp: Math.max(0, u.hp / u.maxHp), sh: u.shield / u.maxHp }; }
    function front(u) {
      var foesAlive = alive(1 - u.side);
      return foesAlive.filter(function (f) { return f.taunt > t; })[0] || foesAlive[0];
    }
    function power(u) {
      var p = u.atk;
      if (u.weakT > t) p *= 1 - u.weak;
      if (u.rallyT > t) p *= 1 + u.rally;
      if (t > B.enrageAfter) p *= 1 + B.enrageStep * (t - B.enrageAfter);
      return p;
    }
    // plain: no luck and nothing given back. pierce: ignores shields.
    function hurt(src, dst, amount, plain, pierce) {
      if (!dst || dst.hp <= 0) return 0;
      var crit = false;
      if (!plain) {
        amount *= 1 + B.variance * (R() * 2 - 1);
        crit = R() < src.crit;
        if (crit) amount *= B.critMult;
      }
      if (dst.markT > t) amount *= 1 + dst.mark;
      var soaked = pierce ? 0 : Math.min(dst.shield, amount);
      dst.shield -= soaked;
      dst.hp -= amount - soaked;
      say('hit', { src: src.key, n: amount, crit: crit, u: state(dst) });
      if (dst.hp <= 0) {
        if (dst.feather) {
          dst.hp = dst.maxHp * dst.feather;
          units.forEach(function (x) { x.feather = 0; });       // one feather, one rescue
          say('revive', { u: state(dst) });
        }
        else { dst.hp = 0; say('ko', { u: state(dst) }); }
      }
      if (!plain && src.leech && src.hp > 0 && src.hp < src.maxHp) {
        src.hp = Math.min(src.maxHp, src.hp + amount * src.leech);
        say('leech', { u: state(src) });
      }
      var back = dst.reflect + (dst.spikesT > t ? dst.spikes : 0);
      if (!plain && back && src.hp > 0 && src !== tower) hurt(dst, src, amount * back, true);      // the tower shoots from afar
      return amount;
    }
    function heal(u, amount) {
      if (u.hp <= 0) return;
      u.hp = Math.min(u.maxHp, u.hp + amount);
      say('heal', { n: amount, u: state(u) });
    }
    function shield(u, amount) {
      u.shield = Math.max(u.shield, amount);
      say('shield', { n: amount, u: state(u) });
    }
    function stun(u, secs) { if (u.hp > 0) { u.stun = Math.max(u.stun, t + secs); say('stun', { u: state(u) }); } }

    function weakest(list) { return list.sort(function (a, b) { return a.hp / a.maxHp - b.hp / b.maxHp; })[0]; }
    function poison(u, f, p) {
      var fresh = f.poisonT <= t;
      f.poison = Math.max(fresh ? 0 : f.poison, power(u) * p);      // poison never adds up, the strongest counts
      if (fresh) f.poisonNext = t + 1;
      f.poisonT = t + 5.01; f.poisonBy = u;
      say('poison', { u: state(f) });
    }

    var SKILLS = {
      poison: function (u, p) {      // picks someone who is not poisoned yet, if possible
        var list = alive(1 - u.side), clean = list.filter(function (f) { return f.poisonT <= t; });
        poison(u, (clean.length ? clean : list)[0], p);
      },
      ink:    function (u, p) { alive(1 - u.side).forEach(function (f) { poison(u, f, p); }); },
      spikes: function (u, p) { u.spikes = p; u.spikesT = u.taunt = t + 4; say('spikes', { u: state(u) }); },
      mark:   function (u, p) { var f = front(u); f.mark = p; f.markT = t + 5; say('mark', { u: state(f) }); },
      mend:   function (u, p) { alive(u.side).forEach(function (f) { heal(f, power(u) * p); }); },
      hush:   function (u, p) {
        var f = alive(1 - u.side).sort(function (a, b) { return a.skillT - b.skillT; })[0];
        hurt(u, f, power(u) * p);
        if (f.hp > 0 && f.skill) { f.skillT = f.skill.cd; say('hush', { u: state(f) }); }
      },
      execute: function (u, p) {
        var f = weakest(alive(1 - u.side));
        hurt(u, f, power(u) * p * (f.hp / f.maxHp < 0.4 ? 2 : 1));
      },
      pep:    function (u, p) {
        alive(u.side).forEach(function (f) {
          if (f === u || !f.skill) return;
          f.skillT = Math.max(0, f.skillT - f.skill.cd * p); say('pep', { u: state(f) });
        });
      },
      guard:  function (u, p) { shield(u, u.maxHp * p); u.taunt = t + 3; },
      sneak:  function (u, p) {
        hurt(u, alive(1 - u.side).sort(function (a, b) { return a.hp / a.maxHp - b.hp / b.maxHp; })[0], power(u) * p);
      },
      strike: function (u, p) { hurt(u, front(u), power(u) * p); },
      blast:  function (u, p) { alive(1 - u.side).forEach(function (f) { hurt(u, f, power(u) * p); }); },
      heal:   function (u, p) {
        var w = alive(u.side).sort(function (a, b) { return a.hp / a.maxHp - b.hp / b.maxHp; })[0];
        heal(w, power(u) * p);
      },
      weaken: function (u, p) {
        var f = alive(1 - u.side).sort(function (a, b) { return b.atk - a.atk; })[0];
        if (f) { f.weak = Math.min(0.8, p); f.weakT = t + 4; say('weak', { u: state(f) }); }
      },
      flurry: function (u, p) {
        for (var i = 0; i < 4; i++) {
          var f = alive(1 - u.side);
          if (f.length) hurt(u, f[Math.floor(R() * f.length)], power(u) * p);
        }
      },
      regen:  function (u, p) { heal(u, u.maxHp * p); },
      shield: function (u, p) { alive(u.side).forEach(function (f) { shield(f, power(u) * p); }); },
      drain:  function (u, p) { heal(u, hurt(u, front(u), power(u) * p)); },
      stun:   function (u, p) { var f = front(u); hurt(u, f, power(u) * p); if (f) stun(f, 2); },
      rally:  function (u, p) {
        alive(u.side).forEach(function (f) { f.rally = p; f.rallyT = t + 5; say('rally', { u: state(f) }); });
      },
      storm:  function (u, p) {
        alive(1 - u.side).forEach(function (f) { hurt(u, f, power(u) * p); stun(f, 1); });
      }
    };

    units.forEach(function (u) { if (u.shield) say('shield', { n: u.shield, u: state(u) }); });      // shields from gear
    var ticks = 0;
    while (t < B.maxSeconds && alive(0).length && alive(1).length) {
      t = (++ticks) * B.tick;
      for (var i = 0; i < units.length; i++) {
        var u = units[i];
        if (u.hp > 0 && u.poisonBy && u.poisonNext <= t && u.poisonNext <= u.poisonT) {
          u.poisonNext += 1;
          hurt(u.poisonBy, u, u.poison, true, true);
          if (!alive(u.side).length) break;
        }
        if (u.hp <= 0 || u.stun > t) continue;
        if (!alive(1 - u.side).length) break;
        u.skillT -= B.tick * u.haste;
        if (u.skillT <= 0) {
          u.skillT += u.skill.cd;
          say('skill', { src: u.key, name: u.skill.name || '' });
          SKILLS[u.skill.type](u, u.skill.p);
          continue;
        }
        u.next -= B.tick;
        if (u.next <= 0) { u.next += u.iv; say('attack', { src: u.key }); hurt(u, front(u), power(u)); }
      }
    }
    var left = {};
    allies.forEach(function (a) { left[a.key] = Math.max(0, a.hp / a.maxHp); });
    return { win: alive(0).length > 0 && alive(1).length === 0, towerHeld: allies.every(function (a) { return a.hp <= 0; }) && tower.hp > 0, usedFeather: ev.some(function (e) { return e.k === 'revive'; }), events: ev, seconds: t, left: left };
  }

  // Prepares today's fight. Nothing is saved until finishBattle is called.
  function startBattle() {
    var seed = (S.run.rng ^ (S.run.day * 7919) ^ (S.run.tries * 104729)) | 0;
    var R = makeRng(seed), foes = enemyTeam(S.run.day, R), allies = allyTeam();
    function look(u) { return { key: u.key, side: u.side, id: u.id, name: u.name, hp: u.hp / u.maxHp, boss: u.boss }; }
    var units = allies.concat(foes).map(look);
    var b = simulate(allies, foes, seed ^ 0x5bd1e995);
    b.units = units;
    b.day = S.run.day;
    b.key = battleKey();
    return b;
  }
  function finishBattle(b) {
    if (b.key !== battleKey()) return null;     // already counted
    b.units.forEach(function (u) { if (u.side === 1) S.meta.met[u.id] = 1; });
    if (b.win) {
      if (b.usedFeather) S.run.revive = false;      // after a loss the feather comes back
      var gold = goldForDay(S.run.day);
      S.run.gold += gold;
      S.meta.wins++;
      Object.keys(b.left).forEach(function (id) { if (S.run.roster[id]) S.run.roster[id].hp = b.left[id]; });
      countDown(true);
      // The fallen start the next day with only the daily healing.
      var fallen = Object.keys(b.left).filter(function (id) { return S.run.roster[id] && b.left[id] <= 0; });
      return { win: true, gold: gold, towerHeld: b.towerHeld, fallen: fallen, wheel: completeDay() };
    }
    S.run.tries++;
    countDown(false);
    // Health is left as it was before this fight: a loss neither heals nor hurts.
    return { win: false, gold: 0 };
  }
  function eachMember(fn) { Object.keys(S.run.roster).forEach(function (id) { fn(S.run.roster[id], id); }); }
  // Temporary effects are counted in battles. After a loss only the bad ones wear off,
  // so a potion is never wasted and bad luck can never trap the player.
  function countDown(won) {
    eachMember(function (m) { if (m.out > 0) m.out--; });
    S.run.buffs.forEach(function (b) { if (won || b.amt < 0) b.days--; });
    S.run.buffs = S.run.buffs.filter(function (b) { return b.days > 0; });
  }
  function completeDay() {
    var run = S.run, recover = C.battle.recover + bonus('recover'), unlocked = false;
    run.survived = run.day;
    run.day++;
    run.tries = 0;
    run.today = null;
    run.wheel.spins = 0;
    S.meta.bestDay = Math.max(S.meta.bestDay, S.run.survived);
    eachMember(function (m) { m.hp = Math.min(1, m.hp + recover); });
    if (!S.meta.wheel && run.survived >= C.wheel.unlockDay) { S.meta.wheel = true; unlocked = true; }
    return unlocked;       // true when the lucky wheel was just unlocked
  }

  // ---------- Short numbers: 1.5K, 2.3M, 4.1B ----------
  function short(n) {
    if (!isFinite(n)) return '∞';
    if (n < 1000) return String(Math.floor(n));
    var units = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
    var i = -1;
    while (n >= 1000 && i < units.length - 1) { n /= 1000; i++; }
    if (n >= 1000) return n.toExponential(1).replace('+', '') + units[i];
    var text = n < 100 ? (Math.floor(n * 10) / 10).toFixed(1) : String(Math.floor(n));
    return text + units[i];
  }

  return {
    get state() { return S; },
    attach: attach, newState: newState, newRun: newRun, tick: tick, short: short,
    goldForDay: goldForDay, idlePerSecond: idlePerSecond,
    upgradeCost: upgradeCost, buyUpgrade: buyUpgrade,
    stats: stats, toggleTeam: toggleTeam, pull: pull, bonus: bonus, usable: usable,
    weaponFit: weaponFit, spareWeapons: spareWeapons, equip: equip, swapWeapon: swapWeapon, useItem: useItem, answerOffer: answerOffer,
    buyBoost: buyBoost, buySkin: buySkin, wearSkin: wearSkin,
    goalProgress: goalProgress, goalReady: goalReady, claimGoal: claimGoal,
    wheelWeights: wheelWeights, spinCost: spinCost, wheelUpgradeCost: wheelUpgradeCost, spin: spin, upgradeWheel: upgradeWheel,
    startDay: startDay, buyStock: buyStock, leaveShop: leaveShop, choiceCost: choiceCost, resolveEvent: resolveEvent,
    baseGold: baseGold, apply: apply,
    resetPreview: resetPreview, reset: reset,
    bestTeam: bestTeam, fighters: fighters, towerStats: towerStats,
    isBossDay: isBossDay, startBattle: startBattle, finishBattle: finishBattle
  };
})();
