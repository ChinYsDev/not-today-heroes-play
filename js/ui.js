/* Everything that appears on screen. Rules live in game.js, numbers in config.js. */
var UI = (function () {
  'use strict';
  var G = Game, C = CFG, f = Game.short;
  var $ = function (id) { return document.getElementById(id); };
  var tab = 'tower', battle = null, autoTimer = 0, modalQueue = [], modalOpen = false;

  function S() { return G.state; }
  function pct(x) { return Math.round(x * 100); }
  function img(id, cls) { return '<img alt="" class="' + (cls || '') + '" src="' + Sprites.url(id, C.skins[S().meta.wear[id]]) + '">'; }

  // A button that greys itself out when the player cannot afford it.
  function buy(act, arg, cost, money, label, extra) {
    return '<button class="buy ' + (money === 'souls' ? 'soul' : money === 'gems' ? 'gem' : '') + ' ' + (extra || '') +
      '" data-act="' + act + '" data-arg="' + arg + '" data-cost="' + cost + '" data-money="' + money + '">' + label + '</button>';
  }
  var ICON = { gold: '<i class="g"></i>', souls: '🔮', gems: '💎' };
  function wallet(money) { return money === 'gold' ? S().run.gold : S()[money]; }

  // ---------- Panels ----------
  var TABS = {
    tower:  { icon: '🏰', name: 'Tower', html: towerHtml },
    team:   { icon: '👥', name: 'Team', html: teamHtml },
    summon: { icon: '🔮', name: 'Summon', html: summonHtml },
    bag:    { icon: '🎒', name: 'Bag', html: bagHtml },
    wheel:  { icon: '🎡', name: 'Wheel', html: wheelHtml },
    goals:  { icon: '🏆', name: 'Goals', html: goalsHtml, dot: function () { return C.goals.some(G.goalReady); } }
  };

  // ---------- Small pieces ----------
  // Anything the player can be given: defender, weapon, artifact or item.
  function thing(g) {
    if (g.kind === 'character') return { pic: img(g.id), name: C.characters[g.id].name, r: g.r, sub: C.rarities[g.r] };
    if (g.kind === 'weapon') { var w = C.weapons[g.id]; return { pic: em(C.weaponTypes[w.type]), name: w.name, r: w.r, sub: weaponText(w) }; }
    var t = g.kind === 'artifact' ? C.artifacts[g.id] : C.items[g.id];
    return { pic: em(t.icon), name: t.name, r: g.kind === 'artifact' ? 3 : 0, sub: t.text };
  }
  function em(x) { return '<span class="em">' + x + '</span>'; }
  var STAT = { atk: 'damage', hp: 'health', speed: 'speed', crit: 'critical chance', skill: 'skill power', gold: 'gold', leech: 'life steal', guard: 'starting shield', thorns: 'damage given back',
    haste: 'skill speed', reflect: 'damage given back', foeHp: 'challenger health' };
  function weaponText(w, fit) {
    return Object.keys(STAT).filter(function (k) { return w[k]; }).map(function (k) { return '+' + pct(w[k] * (fit || 1)) + '% ' + STAT[k]; }).join(', ');
  }
  function buffText(b) { var n = b.stat === 'foeHp' ? -b.amt : b.amt; return (n > 0 ? '+' : '') + pct(n) + '% ' + STAT[b.stat] + ' for ' + b.days + (b.days === 1 ? ' battle' : ' battles'); }
  function card(icon, title, text, side) {
    return '<div class="card">' + em(icon) + '<div class="grow">' + title + '<small>' + text + '</small></div>' + (side || '') + '</div>';
  }

  function towerHtml() {
    var h = '<h2>Upgrades <small>lost when you reset</small></h2>';
    Object.keys(C.upgrades).forEach(function (id) {
      var u = C.upgrades[id], n = S().run.upgrades[id], cost = G.upgradeCost(id);
      h += '<div class="card"><span class="em">' + u.icon + '</span><div class="grow">' + u.name + ' <small style="display:inline">Lv ' + n +
        '</small><small>+' + pct(u.step * n) + '% ' + u.text + '</small></div>' +
        buy('upgrade', id, cost, 'gold', '<i class="g"></i> ' + f(cost)) + '</div>';
    });
    var p = G.resetPreview();
    h += '<h2>Start again</h2><div class="card"><span class="em">🌙</span><div class="grow">Reset to Day 1<small>' +
      (p.bonus ? 'You would get ' + f(p.refund) + ' back + ' + f(p.bonus) + ' bonus Souls'
               : 'Bonus Souls start after you survive Day ' + C.reset.firstDay) +
      '</small></div><button class="buy plain" data-act="reset">Reset</button></div>';
    return h;
  }

  function teamHtml() {
    var run = S().run, owned = Object.keys(run.roster).sort(function (a, b) { return C.characters[b].r - C.characters[a].r; });
    var h = '<h2>Your defenders <small>' + run.team.length + ' of ' + C.teamSize + ' in the team</small></h2><button class="buy best" data-act="best">⭐ Best team and weapons</button><div class="grid">';
    owned.forEach(function (id) {
      var c = C.characters[id], m = run.roster[id], on = run.team.indexOf(id);
      h += '<button class="tile r' + c.r + (on >= 0 ? ' team' : '') + '" data-act="character" data-arg="' + id + '">' +
        (on >= 0 ? '<span class="tagl">#' + (on + 1) + '</span>' : '') + (m.copies > 1 ? '<span class="tag">x' + m.copies + '</span>' : '') +
        (m.out ? '<span class="tagb">🧳 ' + m.out + '</span>' : m.weapon ? '<span class="tagb">' + C.weaponTypes[C.weapons[m.weapon].type] + '</span>' : '') +
        img(id) + c.name + '<div class="hp"><i style="transform:scaleX(' + m.hp + ')"></i></div></button>';
    });
    h += '</div><p class="note">The defender in spot #1 gets attacked first. If everyone falls, the tower fights on alone.<br>❤️ Everyone regains ' + pct(C.battle.recover + G.bonus('recover')) + '% health each day, in the team or not. Anyone who falls starts the next day with only that.</p><h2>Not found this run</h2><div class="grid">';
    Object.keys(C.characters).forEach(function (id) {
      if (run.roster[id]) return;
      var known = S().meta.album[id], c = C.characters[id];
      h += '<button class="tile r' + c.r + (known ? '' : ' unknown') + '" data-act="character" data-arg="' + id + '">' + img(id) + (known ? c.name : '???') + '</button>';
    });
    var met = S().meta.met, foes = Object.keys(C.enemies).concat(Object.keys(C.bosses));
    h += '</div><h2>Challenger guide <small>' + foes.filter(function (id) { return met[id]; }).length + ' of ' + foes.length + ' met</small></h2><div class="grid">';
    foes.forEach(function (id) {
      h += '<button class="tile' + (met[id] ? '' : ' unknown') + '" data-act="foe" data-arg="' + id + '">' + img(id) + (met[id] ? foeKind(id) : '???') + '</button>';
    });
    return h + '</div>';
  }

  function summonHtml() {
    var cost = C.gacha.cost;
    var h = '<h2>Summon defenders</h2><div class="card"><span class="em">🔮</span><div class="grow">Pulling a defender you already have makes them stronger.' +
      '<small>Epic or better within ' + (C.gacha.pityAt - S().run.pity) + ' pulls</small></div></div><div class="pair">' +
      pullButtons('character') + '</div>';
    h += '<h2>Summon gear</h2>' + card('🗡️', 'Weapons and artifacts', 'Artifact ' + pct(C.gearGacha.artifact) + '%, weapon ' + pct(1 - C.gearGacha.artifact) + '%') + '<div class="pair">' + pullButtons('gear') + '</div>';
    h += '<p class="note" style="padding-top:8px">Souls you spend come back when you reset, but your team and gear are lost. Spend them freely!</p>';
    var gem = C.gacha.gemCost;
    h += '<h2>Pay with Gems <small>come back as Souls</small></h2><div class="pair">' +
      buy('pull', '1 character gems', gem, 'gems', 'Defender<br>💎 ' + gem) + buy('pull', '1 gear gems', gem, 'gems', 'Gear<br>💎 ' + gem) + '</div>';
    return h + '<h2>Defender chances</h2><p class="note">' + oddsText() + '</p><h2>Gear chances</h2><p class="note">' + gearOddsText() + '</p>';
  }
  function pullButtons(pool) {
    var cost = C.gacha.cost;
    var most = Math.min(500, Math.floor(S().souls / cost)), list = most >= 20 ? [1, 10, most] : [1, 10];
    return list.map(function (n) { return buy('pull', n + ' ' + pool + ' souls', cost * n, 'souls', n + (n === 1 ? ' pull' : ' pulls') + '<br>🔮 ' + f(cost * n)); }).join('');
  }
  function one(x) { return Math.round(x * 1000) / 10; }
  function gearOddsText() {
    var a = C.gearGacha.artifact;
    return C.gearGacha.weaponRates.map(function (w, i) { return '<span class="t' + i + '">' + C.rarities[i] + ' weapon ' + one(w * (1 - a)) + '%</span>'; }).join('<br>') +
      '<br><span class="t3">Artifact ' + one(a) + '%</span><br>Everything in the same group has an equal chance.';
  }

  function bagHtml() {
    var run = S().run, h = '<h2>Artifact <small>only one can be active</small></h2>';
    var a = run.artifact && C.artifacts[run.artifact];
    h += a ? card(a.icon, a.name, a.text) : card('▫️', 'None yet', 'Found from gear summons, shops, events and the wheel');
    h += '<h2>Items</h2>';
    Object.keys(C.items).forEach(function (id) {
      var it = C.items[id], n = run.items[id] || 0;
      if (n) h += card(it.icon, it.name + ' x' + n, it.text, '<button class="buy plain" data-act="item" data-arg="' + id + '">Use</button>');
    });
    if (!Object.keys(run.items).some(function (k) { return run.items[k]; })) h += '<p class="note">No items. Shops and events have them.</p>';
    h += '<h2>Active effects</h2>';
    run.buffs.forEach(function (b) { h += card(b.amt > 0 ? '⬆️' : '⬇️', b.name, buffText(b)); });
    if (run.revive) h += card(C.items.revive.icon, 'Feather ready', C.items.revive.text);
    Object.keys(run.boosts).forEach(function (id) { h += card(C.boosts[id].icon, C.boosts[id].name, C.boosts[id].text); });
    if (!run.buffs.length && !run.revive && !Object.keys(run.boosts).length) h += '<p class="note">Nothing active.</p>';
    h += '<h2>Weapons <small>tap a defender in Team to equip</small></h2>';
    var ws = Object.keys(run.weapons).filter(function (id) { return run.weapons[id]; });
    ws.sort(function (x, y) { return C.weapons[y].r - C.weapons[x].r; }).forEach(function (id) {
      var w = C.weapons[id];
      h += card(C.weaponTypes[w.type], '<span class="t' + w.r + '">' + w.name + '</span> x' + run.weapons[id], weaponText(w) + ' · ' + G.spareWeapons(id) + ' spare');
    });
    return ws.length ? h : h + '<p class="note">No weapons yet.</p>';
  }

  var wheelTurn = 0;
  function wheelHtml() {
    if (!S().meta.wheel) return '<h2>Lucky wheel</h2>' + card('🔒', 'Locked', 'Survive Day ' + C.wheel.unlockDay + ' once to unlock it for good.');
    var run = S().run, n = C.wheel.slices.length, w = G.wheelWeights(run.wheel.level), sum = w.reduce(function (a, b) { return a + b; }, 0);
    var h = '<div id="wheelbox"><div id="pointer">▼</div><div id="disc" style="transform:rotate(' + wheelTurn + 'deg)">' + C.wheel.slices.map(function (s, i) {
      return '<span style="transform:rotate(' + (i + 0.5) * 360 / n + 'deg)">' + s.icon + '</span>';
    }).join('') + '</div></div>';
    var cost = G.spinCost();
    h += '<div class="pair">' + buy('spin', '', cost, 'gold', 'Spin<br>' + ICON.gold + ' ' + f(cost));
    if (run.wheel.level < C.wheel.maxLevel) { var up = G.wheelUpgradeCost(); h += buy('wheelup', '', up, 'gold', 'Better odds<br>' + ICON.gold + ' ' + f(up)); }
    else h += '<button class="buy plain off">Best odds<br>reached</button>';
    h += '</div><p class="note" style="padding-top:8px">Wheel level ' + run.wheel.level + ' of ' + C.wheel.maxLevel + '. Each spin costs more until the next day.</p><h2>Chances</h2><p class="note">';
    return h + C.wheel.slices.map(function (s, i) { return s.icon + ' ' + s.name + ' ' + one(w[i] / sum) + '%'; }).join('<br>') + '</p>';
  }

  function goalsHtml() {
    var h = '<h2>Goals <small>earn free Gems</small></h2>';
    C.goals.slice().sort(function (a, b) { return rank(a) - rank(b); }).forEach(function (g) {
      var done = S().meta.goals[g.id], now = Math.min(g.n, G.goalProgress(g));
      h += card(done ? '✅' : '🎯', g.text, now + ' / ' + g.n,
        done ? '' : G.goalReady(g) ? '<button class="buy gem" data-act="claim" data-arg="' + g.id + '">Claim<br>💎 ' + g.gems + '</button>' : '<small>💎 ' + g.gems + '</small>');
    });
    h += '<h2>Run boosts <small>Gems come back as Souls</small></h2>';
    Object.keys(C.boosts).forEach(function (id) {
      var b = C.boosts[id];
      h += card(b.icon, b.name, b.text, S().run.boosts[id] ? '<small>Active</small>' : buy('boost', id, b.gems, 'gems', '💎 ' + b.gems));
    });
    h += '<h2>Skins <small>kept forever, not refunded</small></h2>';
    Object.keys(C.skins).forEach(function (id) {
      var k = C.skins[id], on = S().meta.wear[k.who] === id;
      h += '<div class="card"><img alt="" style="width:40px;height:50px" src="' + Sprites.url(k.who, k) + '"><div class="grow">' + k.name + '<small>for ' + C.characters[k.who].name + '</small></div>' +
        (S().meta.skins[id] ? '<button class="buy plain" data-act="wear" data-arg="' + id + '">' + (on ? 'Take off' : 'Wear') + '</button>' : buy('skin', id, k.gems, 'gems', '💎 ' + k.gems)) + '</div>';
    });
    return h;
  }
  function rank(g) { return G.goalReady(g) ? 0 : S().meta.goals[g.id] ? 2 : 1; }
  function oddsText() {
    return C.rarities.map(function (r, i) {
      var n = Object.keys(C.characters).filter(function (k) { return C.characters[k].r === i; }).length;
      return '<span class="t' + i + '">' + r + ' ' + pct(C.gacha.rates[i]) + '%</span> (' + n + ' defenders, equal chance)';
    }).join('<br>');
  }

  // ---------- Drawing ----------
  function draw() {
    $('panel').innerHTML = TABS[tab].html();
    $('tabs').innerHTML = Object.keys(TABS).map(function (k) {
      return '<button data-act="tab" data-arg="' + k + '" class="' + (k === tab ? 'on' : '') + '"><span>' + TABS[k].icon + '</span>' + TABS[k].name +
        (TABS[k].dot && TABS[k].dot() ? '<i class="dot"></i>' : '') + '</button>';
    }).join('');
    drawControls();
    if (!battle) drawField();
    money();
  }
  function drawControls() {
    var s = S().settings;
    $('auto').className = 'side' + (s.auto ? ' on' : '');
    $('auto').innerHTML = 'Auto<br>' + (s.auto ? 'on' : 'off');
    $('speed').innerHTML = 'Speed<br>' + s.speed + 'x';
    var t = S().run.today;
    var w = battle ? '' : waiting();
    $('start').classList.toggle('waiting', !!w);
    $('start').textContent = battle ? 'Skip battle' : w === 'shop' ? 'Back to merchant' : w === 'event' ? 'Back to event' : w === 'artifact' ? 'Choose artifact'
      : (S().run.tries ? 'Retry Day ' : t ? 'Continue Day ' : 'Start Day ') + S().run.day;
  }
  function money() {
    var s = S();
    $('gold').textContent = f(s.run.gold);
    $('souls').textContent = f(s.souls);
    $('gems').textContent = f(s.gems);
    if ($('shopgold')) $('shopgold').textContent = f(s.run.gold);
    var r = G.idlePerSecond() * 60;
    $('rate').textContent = r ? '+' + f(r) + '/min' : '';
    document.querySelectorAll('[data-cost]').forEach(function (b) {
      b.classList.toggle('off', wallet(b.dataset.money) < +b.dataset.cost);
    });
  }
  function unitHtml(u) {
    return '<div class="unit' + (u.boss ? ' boss' : '') + '" id="u-' + u.key + '">' + img(u.id) +
      '<div class="hp"><i style="transform:scaleX(' + u.hp + ')"></i><i class="sh" style="transform:scaleX(0)"></i></div>' + (u.side === 1 ? '<span class="who">' + u.name + '</span>' : '') + '</div>';
  }
  function foeInfo(id) { return C.enemies[id] || C.bosses[id]; }
  function foeKind(id) { return C.enemies[id] ? C.enemies[id].kind : C.bosses[id].name; }
  function drawTower() {
    $('tower').innerHTML = '<div id="u-tower"><img alt="" src="' + Sprites.tower() + '"><div class="hp"><i></i><i class="sh" style="transform:scaleX(0)"></i><b>🏰 ' + f(G.towerStats().hp) + '</b></div></div>';
  }
  function drawField() {
    var run = S().run, boss = C.enemyScale.bossEvery, next = boss - ((run.day - 1) % boss) - 1;
    $('day').textContent = 'Day ' + run.day;
    $('hint').textContent = next === 0 ? '⚠️ Boss today' : 'Boss in ' + next + (next === 1 ? ' day' : ' days');
    $('field').classList.toggle('boss', next === 0);
    $('foes').innerHTML = '';
    drawTower();
    $('allies').innerHTML = G.fighters().map(function (id) { return unitHtml({ key: id, id: id, hp: run.roster[id].hp }); }).join('');
  }

  // ---------- Watching a battle ----------
  function fightTitle() {
    var fresh = battle.units.filter(function (u) { return u.side === 1 && !S().meta.met[u.id]; })[0];
    var boss = battle.units.filter(function (u) { return u.boss; })[0];
    return boss ? 'Boss: ' + boss.name + '!' : fresh ? 'New challenger: ' + foeKind(fresh.id) + '!' : '';
  }
  function startDay() {
    clearTimeout(autoTimer);
    if (battle || modalOpen) return;
    if (S().run.offers.length) return offerPopup();      // settle this before the next day
    var today = G.startDay();
    if (today.type === 'event') return eventDay(today);
    if (today.type === 'shop') return shopPopup();
    battle = G.startBattle();
    battle.at = 0; battle.clock = 0; battle.last = performance.now();
    $('foes').innerHTML = battle.units.filter(function (u) { return u.side === 1; }).map(unitHtml).join('');
    $('allies').innerHTML = battle.units.filter(function (u) { return u.side === 0; }).map(unitHtml).join('');
    drawTower();
    $('banner').textContent = !battle.units.some(function (u) { return u.side === 0; }) ? 'The tower stands alone!' : fightTitle();
    drawControls();
    requestAnimationFrame(frame);
  }
  function frame(now) {
    if (!battle) return;
    battle.clock += Math.max(0, now - battle.last) / 1000 * S().settings.speed;
    battle.last = now;
    var late = battle.events.length && battle.clock - battle.seconds > 1;
    while (battle.at < battle.events.length && battle.events[battle.at].t <= battle.clock) show(battle.events[battle.at++], late);
    if (battle.clock >= battle.seconds + 0.5) endBattle(); else requestAnimationFrame(frame);
  }
  var ICONS = { stun: '❄️', weak: '⬇️', rally: '⬆️', shield: '🛡️', poison: '☠️', mark: '🎯', hush: '🤐', pep: '⏩', spikes: '🌵' };
  function show(e, quiet) {
    var el = $('u-' + (e.u ? e.u.key : e.src));
    if (!el) return;
    if (e.u) {
      var bars = el.querySelectorAll('.hp i');
      bars[0].style.transform = 'scaleX(' + e.u.hp + ')';
      bars[1].style.transform = 'scaleX(' + Math.min(1, e.u.sh) + ')';
    }
    if (e.k === 'ko') { el.classList.add('ko'); if (!quiet) beep('ko'); }
    if (e.k === 'revive') el.classList.remove('ko');
    if (quiet) return;
    var up = el.parentNode.id === 'allies' ? -1 : 1;
    if (e.k === 'attack' && e.src !== 'tower' && el.animate) el.firstChild.animate([{ translate: '0 0' }, { translate: '0 ' + 14 * up + 'px' }, { translate: '0 0' }], 220);
    if (e.k === 'hit') { if (e.n >= 0.5) float(el, f(Math.max(1, e.n)) + (e.crit ? '!' : ''), e.crit ? 'crit' : ''); flash(el); beep('hit'); }
    if (e.k === 'heal') float(el, '+' + f(e.n), 'heal');
    if (e.k === 'revive') float(el, 'Back up!', 'heal');
    if (ICONS[e.k]) float(el, ICONS[e.k], '');
    if (e.k === 'skill' && e.name) float(el, e.name, 'skill');
  }
  function flash(el) {
    el.classList.add('hurt');
    setTimeout(function () { el.classList.remove('hurt'); }, 90);
  }
  function float(el, text, cls) {
    if (el.querySelectorAll('.float').length > 4) return;
    var d = document.createElement('div');
    d.className = 'float ' + cls;
    d.textContent = text;
    el.appendChild(d);
    var x = (Math.random() * 24 - 12);
    if (!d.animate) { setTimeout(function () { d.remove(); }, 600); return; }
    d.animate([{ transform: 'translate(calc(-50% + ' + x + 'px), 0)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + x + 'px), -34px)', opacity: 0 }],
      { duration: cls === 'skill' ? 900 : 650, easing: 'ease-out' }).onfinish = function () { d.remove(); };
  }
  function endBattle() {
    var b = battle;
    battle = null;
    var r = G.finishBattle(b);
    if (r) {
      $('banner').textContent = r.win ? (r.towerHeld ? 'The tower held!' : 'Not today, heroes!') : 'The tower has fallen...';
      var rest = (r.fallen || []).map(function (id) { return C.characters[id].name; }).join(', ');
      toast(r.win ? 'Day ' + b.day + ' survived  +' + f(r.gold) + ' <i class="g"></i>' + (rest ? '<br>💔 Badly hurt: ' + rest : '') : 'Your team is back to the health it had before this fight. Heal, upgrade and retry, or reset.');
      beep(r.win ? 'win' : 'lose');
      if (!r.win) S().settings.auto = false;
      if (r.wheel) wheelNews();
    }
    Save.store();
    draw();
    queueAuto();
  }
  function queueAuto() {
    clearTimeout(autoTimer);
    if (S().settings.auto && !battle && !modalOpen && !waiting()) autoTimer = setTimeout(startDay, C.autoDelayMs);
  }

  // ---------- Event and shop days ----------
  function wheelNews() { popup('<div class="big">🎡</div><h3>Lucky wheel unlocked!</h3><p>Open the Wheel tab to spin it. It stays unlocked forever, even after a reset.</p>' + ok()); }
  // Something the player still has to decide. It is kept in the save and never times out.
  function waiting() {
    var run = S().run, t = run.today;
    if (run.offers.length) return 'artifact';
    if (t && t.type === 'shop') return 'shop';
    if (t && t.type === 'event' && C.events[t.id].choices) return 'event';
    return '';
  }
  var LATER = '<button class="buy plain" data-act="later">🔍 Look around first</button>';
  // Helps the player decide: what they already have, and who could use it.
  function ownedText(g) {
    var run = S().run;
    if (g.kind === 'item') return 'You have ' + (run.items[g.id] || 0);
    if (g.kind === 'artifact') return run.artifact ? 'Active now: ' + C.artifacts[run.artifact].name : 'You have no artifact';
    var who = Object.keys(run.roster).filter(function (id) { return G.weaponFit(id, g.id); });
    who.sort(function (a, b) { return G.weaponFit(b, g.id) - G.weaponFit(a, g.id); });
    return 'You have ' + (run.weapons[g.id] || 0) + ' · ' + (who.length ? 'Fits ' + who.map(function (id) { return C.characters[id].name + ' ' + pct(G.weaponFit(id, g.id)) + '%'; }).join(', ') : 'Fits nobody you have');
  }
  function eventDay(t) {
    var ev = C.events[t.id];
    if (!ev.choices && S().settings.auto) return finishEvent(-1);       // nothing to choose, so Auto carries on
    popup('<div class="big">' + ev.icon + '</div><h3>' + ev.title + '</h3><p>' + ev.text + '</p>' + (ev.choices || []).map(function (c, i) {
      var cost = G.choiceCost(c);
      return cost ? buy('choose', i, cost, 'gold', c.label + ' ' + ICON.gold + ' ' + f(cost)) : '<button class="buy" data-act="choose" data-arg="' + i + '">' + c.label + '</button>';
    }).join('') + '<button class="buy plain" data-act="choose" data-arg="-1">' + (ev.choices ? 'No thanks, end the day' : 'See what happens') + '</button>' + (ev.choices ? LATER : ''));
  }
  function resultText(r) {
    switch (r.text) {
      case 'gold': return 'You gain ' + ICON.gold + ' ' + f(r.n);
      case 'lost': return 'You lose ' + ICON.gold + ' ' + f(r.n);
      case 'nothing': return 'You win nothing. Better luck next time.';
      case 'healed': return 'Everyone is fully healed';
      case 'hurt': return 'Everyone loses ' + pct(r.n) + '% health';
      case 'buff': return r.buff.name + ': ' + buffText(r.buff);
      case 'empty': return 'The storeroom was empty, so nothing was lost';
      case 'eaten': return 'You lost 1 ' + C.items[r.id].name;
      case 'stayed': return 'Nobody could be spared, so everyone stayed';
      case 'away': return C.characters[r.id].name + ' is away for ' + r.n + ' battles';
      case 'got': var t = thing(r.got); return 'You got <span class="t' + t.r + '">' + t.name + '</span>';
    }
  }
  function finishEvent(choice) {
    var t = S().run.today, day = S().run.day, ev = C.events[t.id], end = G.resolveEvent(choice);
    if (!end) return toast('Not enough gold.');
    if (modalOpen) nextPopup();
    var lines = end.results.map(resultText).concat('Day ' + day + ' survived  +' + f(end.gold) + ' ' + ICON.gold);
    $('banner').textContent = 'Day ' + day + ' survived';
    if (S().settings.auto && !ev.choices) toast(ev.title + '<br>' + lines.join('<br>'));
    else popup('<div class="big">' + ev.icon + '</div><h3>' + ev.title + '</h3><p>' + lines.join('<br>') + '</p>' + ok());
    if (end.wheel) wheelNews();
    offerPopup();
    Save.store(); draw(); queueAuto();
  }
  function shopPopup() {
    var stock = S().run.today.stock;
    popup('<div class="big">🧙</div><h3>Travelling merchant</h3><p>You have ' + ICON.gold + ' <span id="shopgold">' + f(S().run.gold) + '</span></p>' + stock.map(function (it, i) {
      var t = thing(it);
      return '<div class="card">' + t.pic + '<div class="grow"><span class="t' + t.r + '">' + t.name + '</span><small>' + t.sub + '</small><small class="own">' + ownedText(it) + '</small></div>' +
        (it.sold ? '<small>Sold</small>' : buy('shopbuy', i, it.cost, 'gold', ICON.gold + ' ' + f(it.cost))) + '</div>';
    }).join('') + LATER + '<button class="buy plain" data-act="leave">Leave shop, end the day</button>');
  }
  // Shown whenever a second artifact turns up.
  function offerPopup() {
    if (!S().run.offers.length) return;
    var now = C.artifacts[S().run.artifact], next = C.artifacts[S().run.offers[0]], gold = ICON.gold + ' ' + f(C.artifactScrapX * G.baseGold());
    popup('<h3>Choose one artifact</h3><p>The other is sold for ' + gold + '.</p>' + card(next.icon, 'New: ' + next.name, next.text) +
      '<button class="buy" data-act="offer" data-arg="1">Take the new one</button>' + card(now.icon, 'Now: ' + now.name, now.text) +
      '<button class="buy plain" data-act="offer" data-arg="">Keep this one</button>' + LATER);
  }

  // ---------- Pop-ups ----------
  // Pop-ups wait in line, so two never cover each other.
  function popup(html) { modalQueue.push(html); if (!modalOpen) nextPopup(); }
  function nextPopup() {
    var html = modalQueue.shift();
    modalOpen = html !== undefined;
    $('modal').className = modalOpen ? 'show' : '';
    $('modal').innerHTML = modalOpen ? '<div class="box" role="dialog">' + html + '</div>' : '';
    if (modalOpen) { $('modal').firstChild.scrollTop = 0; money(); } else queueAuto();
  }
  function ok(label) { return '<button class="buy" data-act="close">' + (label || 'OK') + '</button>'; }
  var toastTimer = 0, spinning = false;
  function toast(text) {
    $('toast').innerHTML = text;
    $('toast').className = 'show';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $('toast').className = ''; }, 2200);
  }

  function characterPopup(id) {
    var c = C.characters[id], owned = S().run.roster[id];
    if (!owned && !S().meta.album[id]) return popup('<h3>???</h3><p>Summon to discover this defender.</p>' + ok());
    var s = G.stats(id), on = S().run.team.indexOf(id) >= 0;
    popup(img(id, 'hero') + '<h3>' + c.name + '</h3><p><span class="t' + c.r + '">' + C.rarities[c.r] + '</span> · ' + c.kind + (owned ? ' · x' + owned.copies : '') + (owned && owned.out ? '<br>🧳 Away for ' + owned.out + (owned.out === 1 ? ' more battle' : ' more battles') : '') + '</p>' +
      '<p>❤️ ' + f(s.hp) + ' &nbsp; ⚔️ ' + f(s.atk) + ' &nbsp; ⏱️ ' + s.iv.toFixed(1) + 's</p>' +
      '<div class="card"><div class="grow"><b>' + s.skill.name + '</b><small>' + C.skillText[c.skill.type].replace('{p%}', pct(s.skill.p) + '%') + ' Every ' + s.skill.cd + ' seconds.</small></div></div>' +
      (owned ? gearHtml(id) + '<button class="buy" data-act="team" data-arg="' + id + '">' + (on ? 'Remove from team' : 'Add to team') + '</button>' : '<p>Not in this run. Summon to find them again.</p>') +
      '<button class="buy plain stay" data-act="close">Close</button>');
  }
  function foePopup(id) {
    var e = foeInfo(id);
    if (!S().meta.met[id]) return popup('<h3>???</h3><p>' + (C.bosses[id] ? 'A boss you have not faced yet.' : 'First seen around Day ' + e.from + '.') + '</p>' + ok());
    popup(img(id, 'hero') + '<h3>' + foeKind(id) + '</h3><p>' + (e.names ? 'Also known as ' + e.names.join(', ') : 'Boss') + '</p><p>' + e.tip + '</p>' +
      '<div class="card"><div class="grow"><b>' + e.skill.name + '</b><small>' + C.skillText[e.skill.type].replace('{p%}', pct(e.skill.p) + '%') + ' Every ' + e.skill.cd + ' seconds.</small></div></div>' + ok());
  }
  // Changes a weapon from the defender pop-up and keeps the player's place in the list.
  function changeWeapon(id, change) {
    if (battle) return toast('Wait until the battle is over.');
    if (!change()) return;
    beep('buy');
    var at = $('modal').firstChild.scrollTop;
    nextPopup(); characterPopup(id);
    if (modalOpen) $('modal').firstChild.scrollTop = at;
    draw();
  }
  function gearHtml(id) {
    var m = S().run.roster[id], uses = C.characters[id].uses, h = '';
    var list = Object.keys(S().run.weapons).filter(function (w) { return S().run.weapons[w] && G.weaponFit(id, w); });
    list.sort(function (a, b) { return C.weapons[b].r - C.weapons[a].r || G.weaponFit(id, b) - G.weaponFit(id, a); });
    h += '<p><small>Uses ' + uses.map(function (u, i) { return C.weaponTypes[u] + ' ' + u + ' ' + (i ? pct(C.offTypePower) : 100) + '%'; }).join(' · ') + '</small></p>';
    list.forEach(function (w) {
      var x = C.weapons[w], on = m.weapon === w;
      function row(note, button) {
        h += card(C.weaponTypes[x.type], '<span class="t' + x.r + '">' + x.name + '</span>', weaponText(x, G.weaponFit(id, w)) + (note ? '<br>' + note : ''), button);
      }
      if (on) return row('✅ Equipped', '<button class="buy plain" data-act="equip" data-arg="' + id + ' ">Remove</button>');
      if (G.spareWeapons(w) > 0) return row('', '<button class="buy" data-act="equip" data-arg="' + id + ' ' + w + '">Equip</button>');
      // None spare: one row for each defender holding it.
      Object.keys(S().run.roster).filter(function (o) { return S().run.roster[o].weapon === w; }).forEach(function (o) {
        row('Used by ' + C.characters[o].name, '<button class="buy swap" data-act="swap" data-arg="' + id + ' ' + o + '">Swap</button>');
      });
    });
    return list.length ? h : h + '<p><small>No weapon fits yet.</small></p>';
  }
  function pullPopup(all) {
    // The same prize is shown once with a count, best prizes first.
    var seen = {}, list = [];
    all.forEach(function (p) {
      var key = p.kind + p.id;
      if (seen[key]) { seen[key].n++; seen[key].isNew = seen[key].isNew || p.isNew; return; }
      seen[key] = { kind: p.kind, id: p.id, r: p.r, isNew: p.isNew, n: 1 };
      list.push(seen[key]);
    });
    list.sort(function (a, b) { return b.r - a.r; });
    popup('<h3>You summoned</h3><div class="grid">' + list.map(function (p) {
      var t = thing(p);
      return '<div class="tile r' + t.r + '">' + (p.isNew ? '<span class="tag">NEW</span>' : '') + (p.n > 1 ? '<span class="tagl">x' + p.n + '</span>' : '') + t.pic + t.name + '<small>' + t.sub + '</small></div>';
    }).join('') + '</div>' + ok());
  }
  function duration(sec) {
    var m = Math.floor(sec / 60), h = Math.floor(m / 60);
    return h ? h + 'h ' + (m % 60) + 'm' : m + ' min';
  }
  function welcomeBack(e) {
    if (e.seconds < C.welcomeBackAfterSeconds || e.gold < 1) return;
    popup('<div class="big">🏰</div><h3>Welcome back!</h3><p>You were away for ' + duration(e.seconds) + '. Your tower collected</p><h3><i class="g"></i> ' + f(e.gold) + '</h3>' +
      (e.capped ? '<p><small>The tower can collect for up to ' + C.offlineCapHours + ' hours.</small></p>' : '') + ok('Collect'));
  }

  // ---------- Placeholder sounds, made in code ----------
  var audio = null, lastHit = 0;
  var NOTES = { hit: [[180, .04]], ko: [[110, .12]], buy: [[520, .05], [780, .07]], pull: [[440, .07], [660, .07], [880, .12]], win: [[523, .09], [659, .09], [784, .16]], lose: [[300, .12], [220, .2]] };
  function beep(name) {
    if (!S().settings.sound || !audio || document.hidden) return;
    if (name === 'hit') { if (performance.now() - lastHit < 90) return; lastHit = performance.now(); }
    var t = audio.currentTime;
    NOTES[name].forEach(function (n) {
      var o = audio.createOscillator(), g = audio.createGain();
      o.type = 'square';
      o.frequency.value = n[0] * (name === 'hit' ? 0.9 + Math.random() * 0.2 : 1);
      g.gain.setValueAtTime(0.04, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + n[1]);
      o.connect(g); g.connect(audio.destination);
      o.start(t); o.stop(t + n[1]);
      t += n[1];
    });
  }
  function wakeAudio() {
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
    } catch (e) { audio = null; }
  }

  // ---------- What every button does ----------
  var ACTS = {
    tab: function (a) { tab = a; $('panel').scrollTop = 0; draw(); },
    start: function () { if (battle) battle.clock = Infinity; else startDay(); },
    auto: function () { S().settings.auto = !S().settings.auto; drawControls(); queueAuto(); },
    speed: function () {
      var i = C.speeds.indexOf(S().settings.speed);
      S().settings.speed = C.speeds[(i + 1) % C.speeds.length];
      drawControls();
    },
    upgrade: function (a) { if (G.buyUpgrade(a)) { beep('buy'); draw(); } else toast('Not enough gold yet.'); },
    character: characterPopup,
    foe: foePopup,
    team: function (a) {
      if (battle) return toast('Wait until the battle is over.');
      var problem = G.toggleTeam(a);
      if (problem) return toast(problem);
      nextPopup(); draw();
    },
    pull: function (a) {
      var p = a.split(' '), got = G.pull(+p[0], p[1], p[2]);
      if (!got) return toast(p[2] === 'gems' ? 'Not enough Gems. Goals give free Gems.' : 'Not enough Souls. Reset after Day ' + C.reset.firstDay + ' to earn more.');
      beep('pull'); draw(); pullPopup(got); offerPopup();
    },
    best: function () {
      if (battle) return toast('Wait until the battle is over.');
      var before = JSON.stringify([S().run.team, S().run.roster]);
      G.bestTeam(); beep('buy'); draw();
      toast(before === JSON.stringify([S().run.team, S().run.roster]) ? 'This is already your best team.' : 'Strongest defenders and weapons are ready!');
    },
    equip: function (a) { var p = a.split(' '); changeWeapon(p[0], function () { return G.equip(p[0], p[1]); }); },
    swap: function (a) {
      var p = a.split(' '), old = S().run.roster[p[0]].weapon;
      changeWeapon(p[0], function () {
        if (!G.swapWeapon(p[0], p[1])) return false;
        var got = S().run.roster[p[1]].weapon, name = C.characters[p[1]].name;
        toast(got ? name + ' now uses ' + C.weapons[got].name : old ? name + ' cannot use ' + C.weapons[old].name + ', so it is in your bag' : name + ' has no weapon now');
        return true;
      });
    },
    item: function (a) {
      if (battle) return toast('Wait until the battle is over.');
      var gifts = [], problem = G.useItem(a, gifts);
      toast(problem || C.items[a].name + ' used!'); if (!problem) beep('buy'); draw();
      if (gifts.length) pullPopup(gifts);
    },
    choose: function (a) { finishEvent(+a); },
    shopbuy: function (a) {
      if (!G.buyStock(+a)) return toast('Not enough gold.');
      beep('buy');
      nextPopup(); offerPopup(); shopPopup();
      draw();
    },
    later: function () {
      modalQueue = modalQueue.filter(function (h) { return h.indexOf('data-act="offer"') < 0; });
      nextPopup(); draw();
      toast('No rush. Tap the big button when you are ready.');
    },
    leave: function () {
      var day = S().run.day, end = G.leaveShop();
      nextPopup();
      if (!end) return;
      $('banner').textContent = 'Day ' + day + ' survived';
      toast('Day ' + day + ' survived  +' + f(end.gold) + ' ' + ICON.gold);
      if (end.wheel) wheelNews();
      draw();
    },
    offer: function (a) {
      var gold = G.answerOffer(!!a);
      nextPopup(); offerPopup(); draw();
      toast('Sold the other one for ' + ICON.gold + ' ' + f(gold));
    },
    spin: function () {
      if (spinning) return;
      var r = G.spin();
      if (!r) return toast('Not enough gold yet.');
      spinning = true;
      Save.store(); money();
      var n = C.wheel.slices.length, from = wheelTurn, stop = 360 - (r.slice + 0.5) * 360 / n;
      wheelTurn = from - from % 360 + 360 * 4 + stop;
      var disc = $('disc'), s = C.wheel.slices[r.slice];
      disc.style.transition = 'transform 2.2s cubic-bezier(.15,.7,.2,1)';
      disc.style.transform = 'rotate(' + wheelTurn + 'deg)';
      setTimeout(function () {
        spinning = false;
        beep(s.good ? 'win' : 'lose');
        popup('<div class="big">' + s.icon + '</div><h3>' + s.name + '</h3><p>' + r.results.map(resultText).join('<br>') + '</p>' + ok());
        offerPopup(); draw();
      }, 2300);
    },
    wheelup: function () { if (spinning) return; if (G.upgradeWheel()) { beep('buy'); draw(); } else toast('Not enough gold yet.'); },
    claim: function (a) { var n = G.claimGoal(a); if (n) { beep('pull'); toast('+' + n + ' 💎'); draw(); } },
    boost: function (a) { if (G.buyBoost(a)) { beep('pull'); draw(); } else toast('Not enough Gems. Goals give free Gems.'); },
    skin: function (a) {
      var k = C.skins[a];
      if (S().gems < k.gems) return toast('Not enough Gems. Goals give free Gems.');
      popup('<img alt="" class="hero" src="' + Sprites.url(k.who, k) + '"><h3>' + k.name + '</h3><p>Yours forever. These Gems do not come back as Souls.</p>' +
        buy('doskin', a, k.gems, 'gems', 'Buy 💎 ' + k.gems) + '<button class="buy plain" data-act="close">Not now</button>');
    },
    doskin: function (a) { if (G.buySkin(a)) beep('pull'); nextPopup(); draw(); },
    wear: function (a) { G.wearSkin(a); draw(); },
    reset: function () {
      if (battle) return toast('Wait until the battle is over.');
      var p = G.resetPreview();
      popup('<div class="big">🌙</div><h3>Reset to Day 1?</h3><p>You lose your gold, upgrades, defenders and gear.</p><p>You get back <b>' + f(p.refund) + '</b> 🔮 you spent<br>+ <b>' + f(p.bonus) + '</b> 🔮 bonus</p>' +
        (p.bonus ? '' : '<p><small>No bonus yet. It starts after you survive Day ' + C.reset.firstDay + '.</small></p>') +
        '<button class="buy danger" data-act="doreset">Reset now</button><button class="buy plain" data-act="close">Not yet</button>');
    },
    doreset: function () {
      var p = G.reset();
      S().settings.auto = false;
      Save.store();
      tab = 'summon';
      $('banner').textContent = 'A new dungeon!';
      nextPopup(); draw(); beep('pull');
      toast('You have ' + f(S().souls) + ' Souls. Build a new team!');
      return p;
    },
    settings: function () {
      popup('<h3>Settings</h3><button class="buy plain" data-act="sound">Sound: ' + (S().settings.sound ? 'on' : 'off') + '</button>' +
        '<button class="buy danger" data-act="erase">Erase my save</button><p><small>Best day: ' + S().meta.bestDay + ' · Resets: ' + S().meta.resets + '</small></p>' + ok('Close'));
    },
    sound: function () { S().settings.sound = !S().settings.sound; nextPopup(); ACTS.settings(); },
    erase: function () {
      nextPopup();
      popup('<h3>Erase everything?</h3><p>All progress is lost for good, including Souls. This cannot be undone.</p>' +
        '<button class="buy danger" data-act="doerase">Yes, erase it all</button><button class="buy plain" data-act="close">Keep my save</button>');
    },
    doerase: function () { Save.erase(); location.reload(); },
    close: function () { nextPopup(); draw(); }
  };

  function onClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    wakeAudio();
    ACTS[b.dataset.act](b.dataset.arg);
    Save.store();
  }

  // ---------- Start ----------
  function start() {
    var loaded = Save.load(Date.now());
    G.attach(loaded.state);
    document.addEventListener('click', onClick);
    if (loaded.problem) popup('<h3>About your save</h3><p>' + loaded.problem + '</p>' + ok());
    else Save.backup();
    var e = G.tick(Date.now());
    draw();
    offerPopup();
    welcomeBack(e);
    if (!S().meta.wins) popup(img('gloop', 'hero') + '<h3>Welcome, Dungeon Master!</h3><p>Heroes want your tower. Your defenders fight by themselves.</p><p>Spend gold on upgrades and Souls on new defenders. When you get stuck, reset: all spent Souls come back.</p>' + ok('Not today, heroes!'));
    queueAuto();
    setInterval(function () { if (!document.hidden) { welcomeBack(G.tick(Date.now())); money(); } }, 250);
    setInterval(Save.store, 5000);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { G.tick(Date.now()); Save.store(); }
      else { welcomeBack(G.tick(Date.now())); money(); }
    });
    window.addEventListener('pagehide', function () { Save.store(); });
  }

  return { start: start, draw: draw, popup: popup, toast: toast };
})();
UI.start();
