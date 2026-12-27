/* Everything that appears on screen, outside the drawn building. */
var UI = (function () {
  var $ = function (id) { return document.getElementById(id); };
  var tab = 'boat';
  var I = CFG.items;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmtTime(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    if (h) return h + 'h ' + m + 'm';
    if (m) return m + 'm ' + (s % 60) + 's';
    return (s % 60) + 's';
  }
  function costHtml(cost) {
    var d = Save.data;
    return Object.keys(cost).map(function (k) {
      var ok = d.store[k] >= cost[k];
      return '<span class="' + (ok ? '' : 'no') + '">' + I[k].icon + ' ' + cost[k] + '</span>';
    }).join(' ');
  }
  function itemsHtml(obj) {
    var ks = Object.keys(obj).filter(function (k) { return obj[k] > 0; });
    if (!ks.length) return '<span class="sub">Nothing</span>';
    return ks.map(function (k) { return I[k].icon + ' ' + I[k].name + ' ×' + obj[k]; }).join(', ');
  }

  var toastT = 0;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  // ---------- Modal ----------
  var modalClose = null;
  function modal(html, onClose) {
    var m = $('modal');
    m.innerHTML = '<div class="box">' + html + '</div>';
    m.classList.remove('hidden');
    modalClose = onClose || null;
  }
  function closeModal() {
    $('modal').classList.add('hidden');
    $('modal').innerHTML = '';
    var f = modalClose; modalClose = null;
    if (f) f();
  }

  // ---------- Boat screens ----------
  function renderRes() {
    var d = Save.data, now = Date.now();
    var keys = ['water', 'food', 'wood', 'scrap', 'cloth', 'parts'];
    var html = keys.map(function (k) { return '<div class="r" title="' + I[k].name + '">' + I[k].icon + ' ' + d.store[k] + '</div>'; }).join('');
    var next = Game.nextStaminaIn(now);
    html += '<div class="r" title="Stamina">⚡ ' + d.stamina + '/' + CFG.stamina.max + (next ? ' <small>+1 in ' + fmtTime(next) + '</small>' : '') + '</div>';
    $('res').innerHTML = html;
  }

  function render() {
    renderRes();
    var v = $('view');
    var scroll = v.scrollTop;
    if (tab === 'boat') v.innerHTML = boatHtml();
    else if (tab === 'crew') v.innerHTML = crewHtml();
    else if (tab === 'bench') v.innerHTML = benchHtml();
    else v.innerHTML = sailHtml();
    v.scrollTop = scroll;
    Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
  }

  function hint(id, html) {
    if (Save.data.seenHelp[id]) return '';
    return '<div class="hint">' + html + ' <button class="btn small ghost" data-act="okhelp" data-id="' + id + '">Got it</button></div>';
  }

  function boatHtml() {
    var d = Save.data, h = '';
    h += hint('boat', '<b>Your crew lives on this boat.</b> The machines below fill up over time, even when the game is closed. Tap <b>Collect</b>, then <b>Set sail</b> to scavenge for what they cannot make.');
    var meal = d.crew.length;
    var short = [];
    if (d.store.food < meal) short.push('food');
    if (d.store.water < meal) short.push('water');
    var mid = new Date(); mid.setHours(24, 0, 0, 0);
    h += '<div class="card"><div class="row"><div class="icon">🌙</div><div class="grow"><h3>Daily meal in ' + fmtTime(mid.getTime() - Date.now()) + '</h3><div class="sub">The crew of ' + meal + ' needs ' + meal + ' 🥫 food and ' + meal + ' 💧 water.' +
      (short.length ? ' <span class="tag bad">Not enough ' + short.join(' and ') + '</span>' : ' <span class="tag good">Enough for tonight</span>') + '</div></div></div></div>';

    Object.keys(CFG.facilities).forEach(function (id) {
      var f = CFG.facilities[id], fa = d.facilities[id];
      var cap = Game.facStore(id, fa.level), iv = Game.facInterval(id, fa.level);
      var cost = Game.upgradeCost(id);
      h += '<div class="card"><div class="row"><div class="icon">' + f.icon + '</div><div class="grow"><h3>' + f.name + ' <span class="tag">Lv ' + fa.level + '</span></h3>';
      if (id === 'lookout') {
        if (d.candidate) {
          var c = CFG.survivors[d.candidate];
          h += '<div class="sub">Spotted someone: <b>' + c.name + '</b>, ' + CFG.specs[c.spec].name + '. ' + CFG.specs[c.spec].text + '</div>';
        } else if (d.crew.length >= CFG.crewMax) h += '<div class="sub">The boat is full (' + CFG.crewMax + ' crew).</div>';
        else if (!Game.lookoutActive()) h += '<div class="sub">Nobody else out there for now.</div>';
        else h += '<div class="sub">' + f.text + ' Next sighting in about ' + fmtTime(iv - fa.progress) + '.</div><div class="bar"><i style="width:' + (fa.progress / iv * 100).toFixed(1) + '%"></i></div>';
      } else {
        var full = fa.stored >= cap;
        h += '<div class="sub">' + f.text + ' Makes 1 every ' + fmtTime(iv) + '.</div>';
        h += '<div class="sub">Stored: <b>' + fa.stored + '/' + cap + '</b>' + (full ? ' <span class="tag bad">Full. Collect it!</span>' : ' · next in ' + fmtTime(iv - fa.progress)) + '</div>';
        h += '<div class="bar"><i style="width:' + (full ? 100 : fa.progress / iv * 100).toFixed(1) + '%"></i></div>';
      }
      h += '</div></div><div class="btns">';
      if (id === 'lookout' && d.candidate) {
        h += '<button class="btn warm" data-act="recruit"' + (Game.canAfford(CFG.recruitCost) ? '' : ' disabled') + '>Take them in <span class="cost">' + costHtml(CFG.recruitCost) + '</span></button>';
        h += '<button class="btn ghost" data-act="turnaway">Turn away</button>';
      } else if (id !== 'lookout') {
        h += '<button class="btn" data-act="collect" data-id="' + id + '"' + (fa.stored ? '' : ' disabled') + '>Collect ' + (fa.stored || '') + '</button>';
      }
      if (cost) h += '<button class="btn ghost" data-act="upgrade" data-id="' + id + '"' + (Game.canAfford(cost) ? '' : ' disabled') + '>Upgrade <span class="cost">' + costHtml(cost) + '</span></button>';
      else h += '<span class="tag">Max level</span>';
      h += '</div></div>';
    });
    return h;
  }

  function crewHtml() {
    var d = Save.data, h = '<h2>Crew ' + d.crew.length + '/' + CFG.crewMax + '</h2>';
    h += '<p class="note">Survivors heal ' + (CFG.health.restPerHour + (Game.hasMedic() ? CFG.health.medicRestBonus : 0)) + ' health an hour on the boat. Below ' + CFG.health.hurtBelow + ' health they are too hurt to go out.</p>';
    d.crew.forEach(function (s, i) {
      var info = CFG.survivors[s.id], sp = CFG.specs[info.spec], hp = Math.floor(s.hp);
      h += '<div class="card"><div class="row"><div class="icon" style="color:' + info.look + '">●</div><div class="grow"><h3>' + info.name + ' <span class="tag">' + sp.name + '</span>' +
        (Game.canGo(s) ? '' : ' <span class="tag bad">Hurt</span>') + (s.hungry ? ' <span class="tag bad">Hungry</span>' : '') + (s.thirsty ? ' <span class="tag bad">Thirsty</span>' : '') + '</h3>';
      h += '<div class="sub">' + sp.text + '</div>';
      h += '<div class="stats"><span>💪 Strength ' + info.str + '</span><span>🤫 Stealth ' + info.stealth + '</span><span>🍀 Luck ' + info.luck + '</span><span>🎒 ' + Game.bagSlots(s) + ' slots</span></div>';
      h += '<div class="bar hp' + (hp < CFG.health.hurtBelow ? ' low' : '') + '"><i style="width:' + hp + '%"></i></div><div class="sub">Health ' + hp + '/' + CFG.health.max + '</div>';
      h += '</div></div>';
      if (hp < CFG.health.max) h += '<div class="btns"><button class="btn ghost small" data-act="bandage" data-i="' + i + '"' + (d.store.bandage > 0 ? '' : ' disabled') + '>🩹 Use bandage (' + d.store.bandage + ')</button></div>';
      h += '</div>';
    });
    h += '<h2>Settings</h2><div class="card"><div class="sub">Last Harbour prototype · save version ' + CFG.saveVersion + '</div><div class="btns"><button class="btn red small" data-act="erase">Start a new game</button></div></div>';
    return h;
  }

  function benchHtml() {
    var d = Save.data, h = '<h2>Workbench</h2><p class="note">Turn materials into tools. What you carry on a trip is lost if the trip fails.</p>';
    CFG.recipes.forEach(function (r) {
      var it = I[r.makes];
      h += '<div class="card"><div class="row"><div class="icon">' + it.icon + '</div><div class="grow"><h3>' + it.name + (r.n > 1 ? ' ×' + r.n : '') + ' <span class="tag">have ' + d.store[r.makes] + '</span></h3><div class="sub">' + (it.text || '') + '</div><div class="cost">' + costHtml(r.cost) + '</div></div>' +
        '<button class="btn warm" data-act="craft" data-id="' + r.id + '"' + (Game.canAfford(r.cost) ? '' : ' disabled') + '>Make</button></div></div>';
    });
    h += '<h2>Storage</h2><div class="store">';
    Object.keys(I).forEach(function (k) { h += '<div><b>' + I[k].icon + '</b>' + I[k].name + ' ' + d.store[k] + '</div>'; });
    h += '</div>';
    return h;
  }

  function sailHtml() {
    var d = Save.data, isl = AREAS.oldHarbour, h = '';
    h += hint('sail', '<b>Each trip costs stamina.</b> Harder places cost more but hold better loot. Stamina refills by itself over time.');
    h += '<h2>🏝️ ' + isl.name + '</h2><p class="note">' + isl.text + ' Searched places fill up again each new day.</p>';
    isl.areas.forEach(function (id) {
      var a = AREAS[id], st = Game.areaState(id);
      var total = a.objects.filter(function (o) { return o.type === 'container' || o.type === 'lockbox'; }).length;
      var done = Object.keys(st.objs).filter(function (k) { return st.objs[k].searched; }).length;
      var ok = d.stamina >= a.stamina;
      h += '<div class="card"><div class="row"><div class="icon">' + (id === 'beach' ? '🛖' : id === 'shop' ? '🏪' : '🏭') + '</div><div class="grow"><h3>' + a.name + ' <span class="stars">' + '★★★★★'.slice(0, a.stars) + '</span></h3>' +
        '<div class="sub">' + a.text + '</div><div class="stats"><span>⚡ ' + a.stamina + ' stamina</span><span>⏱ ' + Math.round(a.time / 60 * 10) / 10 + ' min until dark</span><span>🔎 ' + done + '/' + total + ' searched today</span></div></div>' +
        '<button class="btn warm" data-act="prepare" data-id="' + id + '"' + (ok ? '' : ' disabled') + '>Go</button></div></div>';
    });
    if (d.stamina < 3) h += '<p class="note">Next stamina point in ' + fmtTime(Game.nextStaminaIn(Date.now())) + '.</p>';
    return h;
  }

  // ---------- Prepare a trip ----------
  var prep = null;
  function openPrepare(areaId) {
    var d = Save.data;
    var first = -1;
    d.crew.forEach(function (s, i) { if (first < 0 && Game.canGo(s)) first = i; });
    if (first < 0) { toast('Everyone is too hurt. Let them rest or use bandages.'); return; }
    var weapon = ['pistol', 'crowbar', 'knife'].filter(function (w) { return d.store[w] > 0; })[0] || null;
    var tools = [];
    ['lockpick', 'bandage', 'ammo'].forEach(function (t) {
      if (tools.length < CFG.scav.toolSlots && d.store[t] > 0 && !(t === 'ammo' && weapon !== 'pistol')) tools.push({ id: t, n: Math.min(d.store[t], I[t].stack) });
    });
    while (tools.length < CFG.scav.toolSlots) tools.push(null);
    prep = { area: areaId, crew: first, weapon: weapon, tools: tools, slot: -1 };
    fitTools();
    renderPrepare();
  }
  function renderPrepare() {
    var d = Save.data, a = AREAS[prep.area], h = '<h2>' + a.name + ' <span class="stars">' + '★★★★★'.slice(0, a.stars) + '</span></h2>';
    h += '<div class="label">Who goes?</div><div class="pick">';
    d.crew.forEach(function (s, i) {
      var info = CFG.survivors[s.id];
      h += '<button data-act="pcrew" data-i="' + i + '" class="' + (prep.crew === i ? 'on' : '') + '"' + (Game.canGo(s) ? '' : ' disabled') + '><b style="color:' + info.look + '">●</b>' + info.name + '<br><small>' + CFG.specs[info.spec].name + ' · ' + Math.floor(s.hp) + '♥</small></button>';
    });
    h += '</div>';
    h += '<div class="label">Weapon</div><div class="pick">';
    h += '<button data-act="pweapon" data-id="" class="' + (!prep.weapon ? 'on' : '') + '"><b>✊</b>Fists</button>';
    ['knife', 'crowbar', 'pistol'].forEach(function (w) {
      h += '<button data-act="pweapon" data-id="' + w + '" class="' + (prep.weapon === w ? 'on' : '') + '"' + (d.store[w] > 0 ? '' : ' disabled') + '><b>' + I[w].icon + '</b>' + I[w].name + '<br><small>have ' + d.store[w] + '</small></button>';
    });
    h += '</div>';
    if (prep.weapon) h += '<p class="note">' + I[prep.weapon].text + '</p>';
    if (prep.weapon === 'pistol' && !prep.tools.some(function (t) { return t && t.id === 'ammo'; })) h += '<p class="note"><span class="tag bad">No ammo</span> The pistol is useless without ammo in a tool slot.</p>';
    h += '<div class="label">Tools (' + CFG.scav.toolSlots + ' slots)</div><div class="pick">';
    prep.tools.forEach(function (t, i) {
      h += '<button data-act="pslot" data-i="' + i + '" class="' + (prep.slot === i ? 'on' : '') + '"><b>' + (t ? I[t.id].icon : '＋') + '</b>' + (t ? I[t.id].name + ' ×' + t.n : 'Empty') + '</button>';
    });
    h += '</div>';
    if (prep.slot >= 0) {
      h += '<div class="label">Put in slot ' + (prep.slot + 1) + '</div><div class="pick">';
      h += '<button data-act="ptool" data-id=""><b>✖</b>Empty</button>';
      ['lockpick', 'bandage', 'ammo', 'crowbar', 'knife'].forEach(function (t) {
        var used = prep.tools.reduce(function (n, x, j) { return n + (x && x.id === t && j !== prep.slot ? x.n : 0); }, 0) + (prep.weapon === t ? 1 : 0);
        var left = d.store[t] - used;
        h += '<button data-act="ptool" data-id="' + t + '"' + (left > 0 ? '' : ' disabled') + '><b>' + I[t].icon + '</b>' + I[t].name + '<br><small>have ' + Math.max(0, left) + '</small></button>';
      });
      h += '</div>';
    }
    var s = d.crew[prep.crew];
    h += '<p class="note">🎒 ' + CFG.survivors[s.id].name + ' can carry ' + Game.bagSlots(s) + ' slots of loot. Costs ⚡ ' + a.stamina + ' stamina. <b>If the trip fails, everything they carry is lost.</b></p>';
    h += '<div class="btns"><button class="btn warm grow" data-act="go">Start scavenging</button><button class="btn ghost" data-act="close">Cancel</button></div>';
    modal(h);
  }

  // ---------- The trip ----------
  function startTrip() {
    var d = Save.data;
    var equip = { weapon: prep.weapon, tools: prep.tools };
    var trip = Game.startTrip(prep.area, prep.crew, equip);
    if (!trip) { toast('Cannot start this trip.'); return; }
    closeModal();
    $('boat').classList.add('hidden');
    $('trip').classList.remove('hidden');
    var info = CFG.survivors[d.crew[prep.crew].id];
    $('tname').textContent = info.name;
    $('tarea').textContent = AREAS[prep.area].name;
    Scav.start(prep.area, prep.crew, equip, { onEnd: tripEnded });
    if (!d.seenHelp.trip3) {
      Scav.state.paused = true;
      modal('<h2>How to scavenge</h2><p class="note">' +
        (document.body.classList.contains('touch')
          ? '🕹️ Use the <b>joystick</b> on the left to walk. Push it up or down at a ladder to climb. Hold <b>Run</b> to run.<br>✋ <b>Interact</b> searches, opens, hides and leaves. It shows what it will do.<br>👊 <b>Use</b> uses the item picked in the bar at the bottom: hit with your weapon, or use a tool. Hold it to keep attacking.<br>'
          : '⌨️ <b>WASD</b> or the arrow keys to walk. <b>W</b> and <b>S</b> climb ladders. Hold <b>Shift</b> to run.<br>🖱️ <b>Right-click</b> or <b>E</b> to interact: search, open, hide, leave.<br>🖱️ <b>Left-click</b> or <b>Space</b> to use the picked item: hit with your weapon, or use a tool. Hold to keep attacking.<br>🔢 <b>1–3</b> pick an item, <b>H</b> bandage, <b>B</b> backpack.<br>') +
        '🚪 Doors start closed. Interact to open or close them.<br>🔒 Locks need a <b>lockpick</b> (quiet, can break, more often on harder locks) or a <b>crowbar</b> (loud).<br>🏃 <b>Running</b> is fast but tiring, and loud: anyone nearby hears it.<br>🎒 Heavy loot slows you down. Check the <b>kg</b> in the item bar.<br>🔪 Hit an enemy who has not seen you for a <b>sneak attack</b>.<br>👁️ A yellow <b>?</b> bar means an enemy is noticing you. A red <b>!</b> means you have been seen. Hide, fight or run.<br>⛵ Get back to the <b>EXIT</b> before dark to keep what you found.</p><div class="btns"><button class="btn warm grow" data-act="triphelp">Let\'s go</button></div>');
    }
  }

  function tripEnded(sum) {
    $('trip').classList.add('hidden');
    $('boat').classList.remove('hidden');
    tab = 'boat';
    render();
    var h;
    if (sum.result === 'home') {
      h = '<h2>' + esc(sum.survivor) + ' is back ⛵</h2>';
      if (sum.why === 'dark') h += '<p class="note">It got dark, so ' + esc(sum.survivor) + ' headed home.</p>';
      var found = {}, gear = {};
      Object.keys(sum.carried).forEach(function (k) {
        var f = Math.min(sum.carried[k], sum.found[k] || 0);
        if (f) found[k] = f;
        if (sum.carried[k] - f) gear[k] = sum.carried[k] - f;
      });
      h += '<div class="label">Found</div><div class="card">' + itemsHtml(found) + '</div>';
      if (Object.keys(gear).length) h += '<div class="label">Gear brought back</div><div class="card">' + itemsHtml(gear) + '</div>';
      h += '<p class="note">Health ' + sum.hp + '/' + CFG.health.max + '. Everything is now in the boat\'s storage.</p>';
    } else {
      h = '<h2>' + esc(sum.survivor) + ' did not make it out</h2><p class="note">Beaten by the ' + esc(sum.why.toLowerCase()) + '. Other survivors dragged ' + esc(sum.survivor) + ' back to the boat badly hurt. Everything they carried is lost:</p><div class="card">' + itemsHtml(sum.lost) + '</div>';
    }
    h += '<div class="btns"><button class="btn warm grow" data-act="close">Back to the boat</button></div>';
    modal(h);
  }

  function scavHud(S) {
    var sel = S.sel || 0;
    var h = '<div class="hot">';
    h += '<button class="slot' + (sel === 0 ? ' sel' : '') + '" data-act="tsel" data-i="0" title="Weapon"><u>1</u>' + (S.inv.weapon ? I[S.inv.weapon].icon : '✊') + '</button>';
    S.inv.tools.forEach(function (t, k) {
      h += '<button class="slot' + (t ? '' : ' empty') + (sel === k + 1 ? ' sel' : '') + '" data-act="tsel" data-i="' + (k + 1) + '"><u>' + (k + 2) + '</u>' + (t ? I[t.id].icon + '<i>' + t.n + '</i>' : '') + '</button>';
    });
    var band = 0;
    S.inv.tools.concat(S.inv.bag).forEach(function (sl) { if (sl && sl.id === 'bandage') band += sl.n; });
    h += '<span class="sep"></span><button class="btn small ghost" data-act="tbandage"' + (band ? '' : ' disabled') + '>🩹 ' + band + '</button>';
    var kg = Scav.carriedKg(), lim = Scav.carryLimit();
    h += '<button class="btn small ghost' + (kg > lim * CFG.scav.slowFrom ? ' heavy' : '') + '" data-act="tpack">🎒 ' + S.inv.bag.length + '/' + S.bagMax + '<br><small>' + kg + '/' + lim + ' kg</small></button></div>';
    $('tbar').innerHTML = h;
    var useIcon = '✊';
    if (sel > 0 && S.inv.tools[sel - 1]) useIcon = I[S.inv.tools[sel - 1].id].icon;
    else if (S.inv.weapon) useIcon = I[S.inv.weapon].icon;
    $('busei').textContent = useIcon;
    scavTick(S, false);
  }
  function scavTick(S) {
    var t = Math.ceil(S.time), el = $('ttime');
    el.textContent = '🌙 ' + Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2);
    el.classList.toggle('warn', S.time <= CFG.scav.warnSeconds);
    var hp = Math.max(0, Math.round(S.p.hp));
    $('thp').style.width = hp + '%';
    $('thp').style.background = hp < 30 ? '#d9534f' : '#79b26f';
    $('thpt').textContent = '♥ ' + hp;
    var re = Math.max(0, S.p.runE / CFG.scav.runMax);
    $('trun').style.width = Math.round(re * 100) + '%';
    $('trun').parentNode.classList.toggle('low', S.p.runE < CFG.scav.runMinToStart);
    var lbl = S.near ? S.near.label : 'Interact';
    if ($('bintl').textContent !== lbl) $('bintl').textContent = lbl;
    $('bint').classList.toggle('off', !S.near);
  }

  // The backpack during a trip. Tap a weapon to hold it.
  function backpack() {
    var S = Scav.state;
    if (!S || S.over || !$('modal').classList.contains('hidden')) return;
    S.paused = true; S.useHeld = false;
    renderPack();
  }
  function renderPack() {
    var S = Scav.state;
    var h = '<h2>🎒 Backpack ' + S.inv.bag.length + '/' + S.bagMax + '</h2><p class="note">Tap a weapon to hold it. Everything here goes to storage when you get back to the boat.</p><div class="pick">';
    S.inv.bag.forEach(function (sl, i) {
      var w = I[sl.id].kind === 'weapon';
      h += '<button data-act="tbag" data-i="' + i + '"' + (w ? '' : ' disabled') + '><b>' + I[sl.id].icon + '</b>' + I[sl.id].name + ' ×' + sl.n + (w ? '<br><small>tap to hold</small>' : '') + '</button>';
    });
    if (!S.inv.bag.length) h += '<span class="sub">Empty</span>';
    h += '</div><div class="btns"><button class="btn warm grow" data-act="tpackclose">Back</button></div>';
    modal(h);
  }
  var leaveCb = null;
  function confirmLeave(S, cb) {
    leaveCb = cb;
    var n = S.inv.bag.reduce(function (t, sl) { return t + sl.n; }, 0);
    modal('<h2>⛵ Go back to the boat?</h2><p class="note">The trip ends now. You keep everything you carry' + (n ? ' (' + n + ' item' + (n > 1 ? 's' : '') + ' in the backpack)' : '') + '.</p>' +
      '<div class="btns"><button class="btn warm grow" data-act="leaveyes">Yes, go back</button><button class="btn ghost grow" data-act="leaveno">Keep looking</button></div>');
  }
  // Escape, B or I closes whatever is open during a trip.
  function closeTripModal() {
    var b = $('modal').querySelector('[data-act=lclose],[data-act=lock][data-id=""],[data-act=tpackclose],[data-act=triphelp],[data-act=leaveno]');
    if (b) b.click();
  }

  function lockChoice(name, hasPick, hasBar, lock, cb) {
    var h = '<h2>🔒 ' + esc(name) + '</h2><p class="note">' + lock.name + '.</p><div class="btns">';
    h += '<button class="btn warm" data-act="lock" data-id="pick"' + (hasPick ? '' : ' disabled') + '>🗝️ Lockpick<br><small>quiet, ' + lock.pickSeconds + 's, ' + Math.round(lock.breakChance * 100) + '% chance to break</small></button>';
    h += '<button class="btn" data-act="lock" data-id="pry"' + (hasBar ? '' : ' disabled') + '>🔧 Crowbar<br><small>loud, ' + lock.prySeconds + 's</small></button>';
    h += '<button class="btn ghost" data-act="lock" data-id="">Leave it</button></div>';
    if (!hasPick && !hasBar) h += '<p class="note">You need a lockpick or a crowbar. Make them at the workbench, or find them.</p>';
    lockCb = cb;
    modal(h);
  }
  var lockCb = null;

  var lootCtx = null;
  function loot(o, S, handlers) {
    lootCtx = { o: o, S: S, h: handlers };
    renderLoot();
  }
  function renderLoot() {
    var o = lootCtx.o, S = lootCtx.S, items = o.items || {};
    var ks = Object.keys(items).filter(function (k) { return items[k] > 0; });
    var h = '<h2>📦 ' + esc(o.def.name) + '</h2>';
    h += ks.length ? '<p class="note">Tap to take.</p>' : '<p class="note">Empty.</p>';
    h += '<div class="pick">';
    ks.forEach(function (k) { h += '<button data-act="ltake" data-id="' + k + '"><b>' + I[k].icon + '</b>' + I[k].name + ' ×' + items[k] + '<br><small>' + I[k].kg + ' kg each</small></button>'; });
    var kg = Scav.carriedKg(), lim = Scav.carryLimit();
    h += '</div><div class="label">🎒 Backpack ' + S.inv.bag.length + '/' + S.bagMax + ' · ' + kg + '/' + lim + ' kg' + (kg > lim ? ' · too heavy, very slow' : kg > lim * CFG.scav.slowFrom ? ' · heavy, slower' : '') + ' · tap to leave it here</div><div class="pick">';
    S.inv.bag.forEach(function (sl, i) { h += '<button data-act="ldrop" data-i="' + i + '"><b>' + I[sl.id].icon + '</b>' + I[sl.id].name + ' ×' + sl.n + '</button>'; });
    if (!S.inv.bag.length) h += '<span class="sub">Empty</span>';
    h += '</div><div class="btns">' + (ks.length ? '<button class="btn warm grow" data-act="ltakeall">Take all</button>' : '') + '<button class="btn ghost grow" data-act="lclose">Done</button></div>';
    modal(h);
  }

  // ---------- Away and day events ----------
  function showEvents(evs, away) {
    var parts = [];
    evs.forEach(function (e) {
      if (e.type === 'day') {
        var r = e.report;
        var msg = '🌙 ' + (e.days > 1 ? e.days + ' days passed.' : 'A new day.') + ' ';
        if (r.hungry || r.thirsty) msg += 'There was not enough' + (r.hungry ? ' food' : '') + (r.hungry && r.thirsty ? ' or' : '') + (r.thirsty ? ' water' : '') + '. Some of the crew lost health.';
        else msg += 'Everyone ate and drank.';
        msg += ' The island\'s buildings have new things to find.';
        parts.push(msg);
      }
      if (e.type === 'lookout') parts.push('🔭 The lookout spotted ' + CFG.survivors[e.id].name + ' on a rooftop. They want to join.');
    });
    if (away) parts.unshift(away);
    if (!parts.length) return;
    modal('<h2>Welcome back</h2>' + parts.map(function (p) { return '<p class="note">' + p + '</p>'; }).join('') + '<div class="btns"><button class="btn warm grow" data-act="close">OK</button></div>');
  }

  // ---------- Clicks ----------
  function onClick(ev) {
    var b = ev.target.closest('[data-act],[data-tab]');
    if (!b || b.disabled) return;
    var t = b.getAttribute('data-tab');
    if (t) { tab = t; render(); $('view').scrollTop = 0; return; }
    var act = b.getAttribute('data-act'), id = b.getAttribute('data-id'), i = +b.getAttribute('data-i');
    var d = Save.data;
    switch (act) {
      case 'okhelp': d.seenHelp[id] = true; Save.write(); render(); break;
      case 'collect': var got = Game.collect(id); if (got) toast('Collected ' + itemsHtml(got).replace(/<[^>]+>/g, '')); render(); break;
      case 'upgrade': if (Game.upgrade(id)) toast(CFG.facilities[id].name + ' upgraded'); render(); break;
      case 'craft': if (Game.craft(id)) toast('Made ' + I[CFG.recipes.filter(function (r) { return r.id === id; })[0].makes].name); render(); break;
      case 'recruit': if (Game.recruit()) toast('A new survivor joined the crew'); render(); break;
      case 'turnaway': Game.turnAway(); render(); break;
      case 'bandage': if (Game.useBandageOnBoat(i)) toast('Bandaged'); render(); break;
      case 'prepare': openPrepare(id); break;
      case 'pcrew': prep.crew = i; renderPrepare(); break;
      case 'pweapon':
        prep.weapon = id || null;
        prep.tools = prep.tools.map(function (x) { return x; });
        fitTools(); renderPrepare(); break;
      case 'pslot': prep.slot = prep.slot === i ? -1 : i; renderPrepare(); break;
      case 'ptool':
        if (!id) prep.tools[prep.slot] = null;
        else {
          var used = prep.tools.reduce(function (n, x, j) { return n + (x && x.id === id && j !== prep.slot ? x.n : 0); }, 0) + (prep.weapon === id ? 1 : 0);
          prep.tools[prep.slot] = { id: id, n: Math.min(I[id].stack, d.store[id] - used) };
        }
        prep.slot = -1; renderPrepare(); break;
      case 'go': startTrip(); break;
      case 'close': closeModal(); render(); break;
      case 'triphelp': d.seenHelp.trip3 = true; Save.write(); closeModal(); if (Scav.state) Scav.state.paused = false; break;
      case 'lock': var cb = lockCb; lockCb = null; closeModal(); if (cb) cb(id || null); break;
      case 'ltake': lootCtx.h.take(id); renderLoot(); break;
      case 'ltakeall': Object.keys(lootCtx.o.items || {}).forEach(function (k) { lootCtx.h.take(k); }); renderLoot(); break;
      case 'ldrop': lootCtx.h.drop(i); renderLoot(); break;
      case 'lclose': var h = lootCtx.h; lootCtx = null; closeModal(); h.close(); break;
      case 'tbandage': Scav.useBandage(); break;
      case 'tleave': Scav.leave(); break;
      case 'tbag': Scav.equipFromBag(i); renderPack(); break;
      case 'tsel': Scav.select(i); break;
      case 'tpack': backpack(); break;
      case 'leaveyes': case 'leaveno': var lc = leaveCb; leaveCb = null; closeModal(); if (lc) lc(act === 'leaveyes'); break;
      case 'tpackclose': closeModal(); if (Scav.state) { Scav.state.paused = false; UI.scavHud(Scav.state); } break;
      case 'erase':
        modal('<h2>Start a new game?</h2><p class="note">This deletes your boat, crew and everything in storage. It cannot be undone.</p><div class="btns"><button class="btn red grow" data-act="erase2">Yes, delete everything</button><button class="btn ghost" data-act="close">Keep playing</button></div>');
        break;
      case 'erase2': Save.erase(); Game.update(Date.now()); closeModal(); tab = 'boat'; render(); toast('A new game has started'); break;
    }
  }
  // Keeps the tools within what is in storage after the weapon changes.
  function fitTools() {
    var d = Save.data;
    prep.tools = prep.tools.map(function (t) {
      if (!t) return t;
      var other = (prep.weapon === t.id ? 1 : 0);
      var n = Math.min(t.n, d.store[t.id] - other);
      return n > 0 ? { id: t.id, n: n } : null;
    });
    // A pistol needs ammo: put some in a tool slot if there is any
    if (prep.weapon === 'pistol' && d.store.ammo > 0 && !prep.tools.some(function (t) { return t && t.id === 'ammo'; })) {
      var free = prep.tools.indexOf(null);
      if (free < 0) free = prep.tools.length - 1;
      prep.tools[free] = { id: 'ammo', n: Math.min(I.ammo.stack, d.store.ammo) };
    }
  }

  // ---------- Start ----------
  var pending = [];
  function init() {
    var now = Date.now();
    var res = Save.load(now);
    var away = null;
    if (Save.data.trip) {
      Game.recoverTrip();
      away = 'Your last trip was cut short when the game closed. The survivor came back with their gear but no loot.';
    }
    var before = {}, stamBefore = Save.data.stamina;
    Object.keys(CFG.facilities).forEach(function (k) { before[k] = Save.data.facilities[k].stored; });
    var gone = now - Save.data.lastSeen;
    var evs = Game.update(now);
    Save.write();
    if (!res.isNew && gone > 60000) {
      var made = [];
      Object.keys(CFG.facilities).forEach(function (k) {
        var n = Save.data.facilities[k].stored - before[k];
        if (n > 0) made.push(CFG.facilities[k].icon + ' ' + CFG.facilities[k].name + ' +' + n);
      });
      var st = Save.data.stamina - stamBefore;
      if (st > 0) made.push('⚡ Stamina +' + st);
      if (made.length) {
        away = (away ? away + ' ' : '') + 'You were away for ' + fmtTime(Math.min(gone, CFG.maxAwayHours * 3600000)) + (gone > CFG.maxAwayHours * 3600000 ? ' (the most that counts)' : '') + '. While you were gone: ' + made.join(', ') + '.';
      }
    }
    document.addEventListener('click', onClick);
    Controls.init();
    render();
    showEvents(evs, away);
    setInterval(function () {
      var e = Game.update(Date.now());
      if (e.length) pending = pending.concat(e);
      if (pending.length && !Scav.state && $('modal').classList.contains('hidden')) { showEvents(pending); pending = []; }
      if (!Scav.state && $('modal').classList.contains('hidden')) render();
      else renderRes();
    }, 1000);
    setInterval(function () { Save.write(); }, 10000);
    document.addEventListener('visibilitychange', function () { if (document.hidden) Save.write(); });
  }

  return { init: init, toast: toast, scavHud: scavHud, scavTick: scavTick, lockChoice: lockChoice, loot: loot, render: render, backpack: backpack, closeTripModal: closeTripModal, confirmLeave: confirmLeave };
})();

window.addEventListener('load', UI.init);
