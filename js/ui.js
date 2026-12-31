/* Every screen and panel, outside the drawn scenes.
   Three kinds of panel share one frame: sheet (slides in at the side of the boat), full (whole screen) and dlg (in the centre). */
var UI = (function () {
  var $ = function (id) { return document.getElementById(id); };
  var I = CFG.items, ic = Icon.svg;
  var RES = ['water', 'food', 'wood', 'scrap', 'cloth', 'parts'];
  var MAX = CFG.health.max;

  // ---------- Small helpers ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmtTime(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    return h ? h + 'h ' + m + 'm' : m ? m + 'm ' + s % 60 + 's' : s + 's';
  }
  // A price. Anything still short shows in red as have/need, for example 1/4. brief: only what is needed
  function costHtml(cost, brief) {
    return '<span class="cost">' + Object.keys(cost).map(function (k) { var have = Save.data.store[k], ok = have >= cost[k]; return '<span class="' + (ok ? '' : 'no') + '">' + ic(k) + (ok || brief ? '' : have + '/') + cost[k] + '</span>'; }).join('') + '</span>';
  }
  function words(obj) { return Object.keys(obj).filter(function (k) { return obj[k] > 0; }).map(function (k) { return obj[k] + ' ' + I[k].name.toLowerCase(); }).join(', '); }
  function tile(k, n, attr, cls, small) {
    var tag = attr ? 'button' : 'div';
    return '<' + tag + ' class="tile ' + (I[k].kind === 'keep' ? 'keep ' : '') + (cls || '') + '" ' + (attr || '') + '>' + ic(k) + '<span>' + I[k].name + '</span>' + (small ? '<small>' + small + '</small>' : '') + (n > 1 ? '<em>' + n + '</em>' : '') + '</' + tag + '>';
  }
  function tiles(obj) {
    var ks = Object.keys(obj).filter(function (k) { return obj[k] > 0; });
    return ks.length ? '<div class="tiles">' + ks.map(function (k) { return tile(k, obj[k]); }).join('') + '</div>' : '<p class="note">Nothing.</p>';
  }
  function btn(act, label, cls, attr) { return '<button class="btn ' + (cls || '') + '" data-act="' + act + '" ' + (attr || '') + '>' + label + '</button>'; }
  function head(icon, title, sub, x) {
    return '<div class="hd">' + (icon ? ic(icon) : '') + '<div class="grow"><h2>' + title + '</h2>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' + (x === false ? '' : '<button class="rbtn" data-act="' + (x || 'close') + '" aria-label="Close">' + ic('close') + '</button>') + '</div>';
  }
  function bar(p, cls) { return '<div class="bar ' + (cls || '') + '"><i style="width:' + Math.max(0, Math.min(100, p)).toFixed(1) + '%"></i></div>'; }
  function hpBar(hp) { return bar(hp / MAX * 100, 'hp' + (hp < CFG.health.hurtBelow ? ' low' : '')); }
  function stat(n) { var h = '<span class="stat">'; for (var i = 1; i <= 5; i++) h += '<i class="' + (i <= n ? 'on' : '') + '"></i>'; return h + '</span>'; }
  function set(id, html) { var e = $(id); if (e._h !== html) { e._h = html; e.innerHTML = html; } }

  var toastT = 0;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(hush, Math.max(2800, 1500 + msg.length * 55));   // long messages stay longer
  }
  function hush() { $('toast').classList.remove('show'); }

  // ---------- Panels ----------
  // draw returns the panel's HTML. esc is what the Escape key does: a data-act, or false when a choice is needed.
  var panel = null, pressed = false, late = false;   // nothing is redrawn under a finger that is down; late: something waits for it to lift
  function open(kind, draw, opt) {
    opt = opt || {};
    var same = panel && panel.id && panel.id === opt.id;
    panel = { kind: kind, draw: draw, cls: opt.cls || '', esc: opt.esc === undefined ? 'close' : opt.esc, id: opt.id };
    paint(same);
    if (!same && screen === 'boat') hush();
    if (!same) document.querySelectorAll('.won').forEach(function (e) { e.remove(); });
    Controls.release();
    $('boat').classList.toggle('aside', kind === 'sheet');
    $('coach').classList.add('hidden');
    if (kind === 'sheet' && String(opt.id).slice(0, 3) === 'st-') Boat.lookAt(opt.id.slice(3), window.innerWidth - ($('modal').firstChild.offsetWidth || 0));
  }
  function paint(still) {
    if (!panel) return;
    var m = $('modal'), old = m.querySelector('.bd'), top = old && still ? old.scrollTop : 0, row = m.querySelector('.pcrew.many'), side = row && still ? row.scrollLeft : 0;
    var html = panel.draw();
    if (still && panel.html === html) return;
    panel.html = html;
    m.className = panel.kind;
    m.innerHTML = '<div class="box ' + panel.cls + (still ? ' still' : '') + '">' + html + '</div>';
    if (top) m.querySelector('.bd').scrollTop = top;
    if (side && (row = m.querySelector('.pcrew.many'))) row.scrollLeft = side;
  }
  function close() {
    panel = null;
    $('modal').className = 'hidden'; $('modal').innerHTML = '';
    Boat.letGo(); $('boat').classList.remove('aside');
    if (!Scav.state) { render(); coach(); }
  }
  function refresh() { if (panel) { if (pressed) late = true; else paint(true); } render(); }
  function lifted() { pressed = false; if (late) { late = false; refresh(); } }

  // ---------- Splash and main menu ----------
  var screen = 'splash', loaded = null;
  function go(name) {
    screen = name;
    document.body.classList.toggle('ontrip', name === 'trip');
    ['menu', 'boat', 'trip'].forEach(function (s) { $(s).classList.toggle('hidden', s !== name); });
    $('back').classList.toggle('hidden', name === 'trip');
    if (name === 'trip') Boat.hide(); else Boat.show(name === 'menu' ? 'menu' : 'base');
    if (name === 'menu') menu(); else if (name === 'boat') { render(); }
    coach();
  }
  function day() { return Math.max(1, Game.daysBetween(Save.dayKey(Save.data.createdAt), Save.data.lastDayKey) + 1); }
  function menu() {
    var d = Save.data, played = !loaded.isNew || d.stats.trips > 0;
    set('menu', '<div><h1>Last<br>Harbour</h1><p class="tagl">Keep the boat. Feed the crew. Get home before dark.</p></div>' +
      '<div class="mlist">' + btn('enter', ic('play') + (played ? 'Continue<small>Day ' + day() + ', ' + d.crew.length + ' crew</small>' : 'Start'), 'amber') +
      (played ? btn('newgame', ic('plus') + 'New game', 'line') : '') +
      '<div class="mrow">' + btn('howto', ic('help') + 'How to play', 'line') + btn('settings', ic('gear') + 'Settings', 'line') + '</div></div>' +
      '<div class="ver">Test version. ' + '<button data-act="credits" style="text-decoration:underline;min-width:48px;min-height:44px">Credits</button></div>');
  }

  // ---------- The boat ----------
  var PLACE = { sail: 'Sea chart', crew: 'Bunks', keeps: 'Keepsakes', bench: 'Workshop', stores: 'Stores', sick: 'Sickbay', cabin: 'Spare Cabin', engine: 'Engine Room' };
  function placeName(id) { return CFG.facilities[id] ? CFG.facilities[id].name : PLACE[id]; }
  // An hourly amount, shown for a whole day
  function rate(n) { n *= 24; return n >= 2 ? Math.round(n) : Math.round(n * 10) / 10; }
  function canRepair(id) { return !Game.fixed(id) && Game.canAfford(CFG.repairs[id].cost); }
  function canUpgrade(id) { var c = Game.fixed(id) && Game.upgradeCost(id); return !!c && Game.canAfford(c); }
  // How many repairs and upgrades the player could pay for now
  function affordable() { return Object.keys(CFG.repairs).filter(canRepair).length + Object.keys(CFG.facilities).filter(canUpgrade).length; }
  function hurtFor(s) { return Math.max(0, CFG.health.hurtBelow - s.hp) / Game.restRate() * 3600000; }   // time until a hurt survivor can go out again
  function firstReady() { return Save.data.crew.slice().sort(function (a, b) { return hurtFor(a) - hurtFor(b); })[0]; }
  // Why nobody can sail now, in a few words, or nothing
  function cannotSail() {
    var d = Save.data, least = Math.min.apply(null, AREAS.oldHarbour.areas.map(function (id) { return AREAS[id].stamina; }));
    return !d.crew.some(Game.canGo) ? 'Too hurt. ' + short(hurtFor(firstReady())) : d.stamina < least ? 'Stamina in ' + short(Game.nextStaminaIn(Date.now())) : '';
  }
  // How much of a price is on board, in percent
  function gathered(cost) { var have = 0, need = 0; Object.keys(cost).forEach(function (k) { need += cost[k]; have += Math.min(cost[k], Save.data.store[k]); }); return Math.floor(have / need * 100); }
  function needsCare(s) { return !Game.canGo(s) || s.hungry || s.thirsty; }

  var shown = {};   // what the stores showed last time, so a rise can be seen
  function render() {
    if (screen !== 'boat') return;
    var d = Save.data, now = Date.now(), n = d.crew.length;
    var mid = new Date(); mid.setHours(24, 0, 0, 0);
    var lack = [], hour = Game.perHour(), g = Game.goal(), hint = coachBase();
    ['food', 'water'].forEach(function (k) { var m = n - Game.forMeal(k); if (m > 0) lack.push(m + ' ' + k); });
    set('b-left', '<div class="strip"><span class="day sten">Day <b>' + day() + '</b></span><span class="meal">Meal in ' + fmtTime(Math.ceil((mid - now) / 60000) * 60000).replace(/ 0s$/, '') + '<small class="' + (lack.length ? 'bad' : 'ok') + '">' + (lack.length ? 'Short of ' + lack.join(', ') : 'Enough for tonight') + '</small></span></div>');
    // What is in the stores, and how fast the machines add to it. "full": the machine that makes it has stopped
    var stopped = {};
    Object.keys(CFG.facilities).forEach(function (id) { var f = CFG.facilities[id]; if (id !== 'lookout' && Game.fixed(id) && d.facilities[id].stored >= Game.facStore(id, d.facilities[id].level)) { if (f.makes === 'salvage') CFG.salvage.forEach(function (e) { stopped[e[0]] = true; }); else stopped[f.makes] = true; } });
    set('b-right', '<button class="res" data-act="spot" data-id="stores" aria-label="Stores">' + RES.map(function (k, i) {
      var r = hour[k] || 0, up = d.store[k] > shown[k]; shown[k] = d.store[k];
      return '<span title="' + I[k].name + '" class="' + (i < 2 && Game.forMeal(k) < n ? 'low' : '') + (i > 3 ? ' opt' : '') + (up ? ' up' : '') + '">' + ic(k) + '<b>' + d.store[k] + (!r && stopped[k] ? '<small class="fulls">full</small>' : '<small class="' + (r ? '' : 'off') + '">+' + rate(r) + '/day</small>') + '</b></span>';
    }).join('') + '</button><button class="rbtn" data-act="settings" aria-label="Settings">' + ic('gear') + '</button>');
    // The bar at the bottom. The first hints take its place, so a new player has one thing to look at.
    var care = d.crew.filter(needsCare).length, up = affordable(), wait = Game.waiting();
    function tab(act, id, icon, name, badge, bad) { return '<button class="tab" data-act="' + act + '"' + (id ? ' data-id="' + id + '"' : '') + '>' + ic(icon) + '<span>' + name + '</span>' + (badge ? '<em class="' + (bad ? 'bad' : '') + '">' + badge + '</em>' : '') + '</button>'; }
    set('b-nav', tab('works', '', 'upgrade', 'Improve', up) + tab('crew', '', 'crew', 'Crew', care, true) + tab('spot', 'bench', Game.fixed('bench') ? 'hammer' : 'lock', 'Craft') + tab('spot', 'stores', 'box', 'Stores') +
      (g ? '<button class="ribbon' + (g.done ? ' done' : '') + '" data-act="goals">' + ic(g.done ? 'check' : 'star') + '<span><span class="cap">' + (g.done ? '<i>Goal done. </i>Claim' : '<i>Goal </i>' + g.have + '/' + g.n) + '</span><b>' + g.text + '</b></span></button>' : '<span class="ribbon none"></span>') +
      (wait ? '<button class="btn all" data-act="collectall">' + ic('hand') + '<span>Collect<i> all</i> ' + wait + '</span></button>' : ''));
    $('b-nav').classList.toggle('hidden', !!hint);
    var pips = ''; for (var i = 0; i < Game.staminaMax(); i++) pips += '<i class="' + (i < d.stamina ? 'on' : '') + '"></i>';
    // When nobody can go, the button says why and for how long, and stops being the amber thing to press
    var why = cannotSail();
    set('b-sail', '<button class="btn ' + (why ? 'wait' : 'amber') + (hint === 'sail' ? ' pt' : '') + '" data-act="chart"><span>Set sail' + (why ? '<small>' + why + '</small>' : '<span class="pips" title="Stamina ' + d.stamina + ' of ' + Game.staminaMax() + '">' + pips + '</span>') + '</span>' + ic('boat') + '</button>');
    map(); spots(); edges();
  }
  // The small boat at the top: working parts are filled, broken parts are hollow, amber marks something to do. A tap goes there
  function map() {
    var m = $('b-map'), pl = Boat.plan, d = Save.data, all = Object.keys(CFG.repairs).length, done = Game.fixedCount();
    var a = $('b-left').offsetLeft + $('b-left').offsetWidth + 8, w = $('b-right').offsetLeft - 8 - a, on = d.tut.base > 1 && w >= 48;
    m.classList.toggle('hidden', !on);
    if (!on) return;
    var use = Math.min(w, 190); m.style.width = use + 'px'; m.style.left = a + (w - use) / 2 + 'px';
    function part(id, x, y, wide, high) {
      var fa = d.facilities[id], act = Game.fixed(id) ? id === 'lookout' ? d.candidate : fa && fa.stored : canRepair(id);
      return '<rect x="' + x + '" y="' + y + '" width="' + wide + '" height="' + high + '" vector-effect="non-scaling-stroke" stroke-width="1.500" ' + (Game.fixed(id) ? 'fill="' + (act ? '#e8a94a' : '#74a5a6') + '"' : 'fill="#0a1013" stroke="' + (act ? '#e8a94a' : '#8d938b') + '"') + '/>';
    }
    m.setAttribute('aria-label', 'The whole boat. ' + done + ' of ' + all + ' areas repaired');
    set('b-map', '<svg viewBox="0 0 204 36" preserveAspectRatio="none"><path d="M0 12L8 33H187L204 9L199 14H2z" fill="rgba(7,11,13,.8)"/>' +
      Object.keys(pl.deck).map(function (id) { return part(id, pl.deck[id] - 7, 3, 14, 8); }).join('') + Object.keys(pl.rooms).map(function (id) { return part(id, pl.rooms[id][0] + 1.500, 17, 21, 12); }).join('') +
      '<rect id="mapv" y="1" height="34" fill="rgba(235,225,201,.14)" stroke="#ebe1c9" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>' + (done < all ? '<span>' + done + '/' + all + (w < 84 ? '' : ' repaired') + '</span>' : '<span class="goodt">' + (w < 84 ? ic('check') : 'All repaired') + '</span>'));
    mapView();
  }
  function mapView() {
    var v = $('mapv'), s = Boat.view(), a = Math.max(1, s[0]), b = Math.min(203, s[1]);
    if (v) { v.setAttribute('x', a.toFixed(1)); v.setAttribute('width', Math.max(4, b - a).toFixed(1)); }
  }
  // Labels at the very edge of the screen lean inwards, so the side arrows do not cover their text
  function lean() {
    var W = Boat.width, all = Array.prototype.slice.call($('spots').children);
    if (all[0] && !all[0]._half) {
      all.forEach(function (e) { e._half = e.firstChild.offsetWidth / 2; e._high = e.firstChild.offsetHeight / 2; e._x = parseFloat(e.style.left); e._y = parseFloat(e.style.top); });
      // how far each one can move before it touches the next label or bubble
      all.forEach(function (e) { e._gap = [99, 99]; all.forEach(function (o) { if (o === e || Math.abs(o._y - e._y) > o._high + e._high) return; var g = Math.max(0, Math.abs(o._x - e._x) - o._half - e._half - 4), k = o._x < e._x ? 0 : 1; e._gap[k] = Math.min(e._gap[k], g); }); });
    }
    all.forEach(function (e) {
      if (e.classList.contains('spot')) return;   // bubbles stay on their machine
      var x = e._x + Boat.cam, lo = 30 + e._half, by = x < lo ? Math.min(e._gap[1], lo - x) : x > W - lo ? -Math.min(e._gap[0], x - W + lo) : 0;
      if (by !== (e._by || 0)) { e._by = by; e.style.transform = 'translate(calc(-50% + ' + by.toFixed(1) + 'px), -50%)'; }
    });
  }
  // Labels on the boat. A name plate under each place, a bubble when there is something to collect, a price tag on anything broken.
  function spots() {
    if (screen !== 'boat') return;
    var d = Save.data, h = '', hint = coachBase(), low = $('b-right').offsetTop + $('b-right').offsetHeight + parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.9 + 22;   // bubbles stay under the top bar
    Boat.IDS.forEach(function (id) {
      var p = Boat.spot(id), f = CFG.facilities[id], nm = placeName(id), sel = panel && panel.id === 'st-' + id ? ' sel' : '', left = 'left:' + p.x.toFixed(1) + 'px;top:';
      function at(y) { return ' style="' + left + y.toFixed(1) + 'px"'; }
      if (!Game.fixed(id)) {
        h += '<button class="tag' + (canRepair(id) ? ' can' : '') + sel + (hint === 'repair' && id === 'bench' ? ' point' : '') + '" data-act="spot" data-id="' + id + '"' + at(p.tag) + '><span class="in"><b>' + ic('hammer') + nm + '</b>' + costHtml(CFG.repairs[id].cost, true) + '<span class="pb"><s style="width:' + gathered(CFG.repairs[id].cost) + '%"></s></span></span></button>';
        return;
      }
      if (!f) {
        var info = id === 'crew' ? d.crew.length + '/' + Game.crewMax() : id === 'keeps' ? Game.keepCount() + '/' + Game.KEEPS.length : '';
        h += '<button class="plate' + sel + '" data-act="' + (id === 'sail' ? 'chart' : 'spot') + '" data-id="' + id + '"' + at(p.plate) + '><span class="in"><span class="t">' + ic({ sail: 'map', keeps: 'sparkle' }[id] || id) + nm + (info ? '<i>' + info + '</i>' : '') + '</span></span></button>';
        return;
      }
      var fa = d.facilities[id], cap = Game.facStore(id, fa.level), full = fa.stored >= cap, look = id === 'lookout', idle = look && !Game.lookoutActive();
      var pr = full ? 100 : idle ? 0 : Math.min(100, fa.progress / Game.facInterval(id, fa.level) * 100);
      h += '<button class="plate' + sel + (full && !look ? ' full' : '') + '" data-act="spot" data-id="' + id + '"' + at(p.plate) + '><span class="in"><span class="t">' + nm + (fa.level < CFG.facilityLevels.max ? '<i>Lv ' + fa.level + '</i>' : '<i class="max">Max</i>') + (canUpgrade(id) ? '<u title="You can upgrade this">' + ic('upgrade') + '</u>' : '') + '</span><span class="pb"><s style="width:' + Math.round(pr) + '%"></s></span></span></button>';
      if (look ? d.candidate : fa.stored) h += '<button class="spot ' + (full && !look ? 'full' : 'ready') + (hint === 'collect' ? ' point' : '') + '" data-act="' + (look ? 'spot' : 'collect') + '" data-id="' + id + '"' + at(Math.max(low, p.bubble)) + ' aria-label="' + (look ? 'Someone wants to come aboard' : 'Collect from ' + nm) + '"><span class="ring">' + ic(look ? 'crew' : f.makes === 'salvage' ? 'hook' : f.makes) + '<em>' + (look ? '!' : fa.stored) + '</em></span></button>';
    });
    if (pressed) { late = true; return; }
    set('spots', h);
    lean();
  }
  // Arrows at the sides while there is more boat to see, with a count of what is waiting there
  function edges() {
    if (screen !== 'boat') return;
    [['b-prev', -1], ['b-next', 1]].forEach(function (e) {
      var n = Boat.beyond(e[1]).filter(function (id) { return canRepair(id) || (id === 'lookout' ? Save.data.candidate : CFG.facilities[id] && Save.data.facilities[id].stored); }).length;
      set(e[0], ic(e[1] < 0 ? 'back' : 'next') + (n ? '<em>' + n + '</em>' : ''));
      $(e[0]).style.top = Boat.spot('bench').tag + 'px';   // beside the rooms, however the boat is sized
      $(e[0]).classList.toggle('hidden', Boat.atEnd(e[1]));
    });
  }
  // What was collected rises out of the machine
  function fly(id, got) {
    var p = Boat.spot(id), e = document.createElement('div'), x = p.x + Boat.cam;
    if (panel || x < 20 || x > Boat.width - 20) return false;
    e.className = 'fly'; e.style.left = x + 'px'; e.style.top = p.bubble + 'px';
    e.innerHTML = Object.keys(got).map(function (k) { return '<span>+' + got[k] + ic(k) + '</span>'; }).join('');
    $('fx').appendChild(e);
    setTimeout(function () { e.remove(); }, 1300);
    return true;
  }
  // A repair is the big reward on the boat: say what it gives and how far along the whole boat is
  function won(id) {
    document.querySelectorAll('.won').forEach(function (o) { o.remove(); });
    var e = document.createElement('div');
    e.className = 'won ' + (Boat.isRoom(id) ? 'top' : 'low'); e.setAttribute('role', 'status');
    e.innerHTML = ic(id) + '<div><h2>' + placeName(id) + ' repaired</h2><p>' + CFG.repairs[id].text + ' <b>' + Game.fixedCount() + ' of ' + Object.keys(CFG.repairs).length + ' areas done.</b></p></div>';
    $('fx').appendChild(e);
    setTimeout(function () { e.remove(); }, 5000);
  }
  // Every repair and upgrade in one list, so nobody has to search the boat for what to do next. What can be paid for comes first
  function works() {
    function first(list, can) { return list.filter(can).concat(list.filter(function (k) { return !can(k); })); }
    var parts = first(Object.keys(CFG.repairs), canRepair), machines = first(Object.keys(CFG.facilities), canUpgrade);
    open('sheet', function () {
      var d = Save.data, broken = parts.filter(function (k) { return !Game.fixed(k); });
      function row(id, sub, act, cost) {
        var ok = Game.canAfford(cost);
        return '<div class="line2 imp">' + ic(id) + '<div class="grow"><h3>' + placeName(id) + '</h3><div class="note">' + sub + '</div></div>' + btn(act, (act === 'repair' ? 'Repair ' : 'Upgrade ') + costHtml(cost), ok ? 'can col' : 'col', 'data-id="' + id + '"' + (ok ? '' : ' disabled')) + '</div>';
      }
      return head('upgrade', 'Improve', broken.length ? broken.length + ' of ' + Object.keys(CFG.repairs).length + ' areas still broken' : 'Every area is repaired') + '<div class="bd"><div class="res plain">' + RES.map(function (k) { return '<span>' + ic(k) + d.store[k] + '</span>'; }).join('') + '</div>' +
        (broken.length ? '<div><div class="cap">Repair</div>' + broken.map(function (k) { return row(k, CFG.repairs[k].text, 'repair', CFG.repairs[k].cost); }).join('') + '</div>' : '') +
        '<div><div class="cap">Upgrade</div>' + machines.filter(Game.fixed).map(function (k) {
          var lv = d.facilities[k].level, c = Game.upgradeCost(k);
          if (!c) return '<div class="line2">' + ic(k) + '<div class="grow"><h3>' + placeName(k) + '</h3><div class="note">Level ' + lv + '</div></div><b class="goodt">Fully upgraded</b></div>';
          return row(k, 'Level ' + lv + '. One every ' + short(Game.facInterval(k, lv)) + ', then every ' + short(Game.facInterval(k, lv + 1)) + '.', 'upgrade', c);
        }).join('') + '</div></div>';
    }, { id: 'works' });
  }
  function short(ms) { return ms < 60000 ? fmtTime(ms) : fmtTime(Math.round(ms / 60000) * 60000).replace(/ 0[ms]$/, ''); }
  // A room with a lasting effect, or anything still broken
  function areaPanel(id) {
    open('sheet', function () {
      var ok = Game.fixed(id), r = CFG.repairs[id], can = canRepair(id), miss = {};
      Object.keys(r.cost).forEach(function (k) { miss[k] = r.cost[k] - Save.data.store[k]; });
      return head(id, r.name, ok ? 'Working' : 'Broken') + '<div class="bd"><p class="note big2">' + r.text + '</p>' + (ok ? '<h3 class="goodt">Repaired.</h3>' : '<div><div class="cap" style="margin-bottom:.4rem">Repair needs</div><div class="tiles">' + Object.keys(r.cost).map(function (k) { return '<div class="tile' + (miss[k] > 0 ? ' miss' : '') + '">' + ic(k) + '<span>' + I[k].name + '</span><b>' + Save.data.store[k] + ' / ' + r.cost[k] + '</b></div>'; }).join('') + '</div></div>' +
        (can ? '' : '<p class="note">Still short of ' + words(miss) + '. Set sail to find more.</p>')) + '</div>' + (ok ? '' : '<div class="ft">' + btn('repair', ic('hammer') + 'Repair', 'grow' + (can ? ' amber' : ''), 'data-id="' + id + '"' + (can ? '' : ' disabled')) + '</div>');
    }, { id: 'st-' + id });
  }

  function pct(lv) { return Math.round(lv * CFG.areaBonus.lookoutSpeed * 100) + '%'; }
  function station(id) {
    if (id === 'sail') return chart();
    if (id === 'crew') return crewPanel(0);
    if (CFG.repairs[id] && !(Game.fixed(id) && (CFG.facilities[id] || id === 'bench'))) return areaPanel(id);
    if (id === 'keeps') return keepsPanel();
    if (id === 'bench') return bench();
    if (id === 'stores') return stores();
    open('sheet', function () {
      var d = Save.data, f = CFG.facilities[id], fa = d.facilities[id], lv = fa.level, cap = Game.facStore(id, lv), iv = Game.facInterval(id, lv), cost = Game.upgradeCost(id);
      var h = head(id, f.name, 'Level ' + lv + ' of ' + CFG.facilityLevels.max) + '<div class="bd"><p class="note">' + f.text + '</p>';
      if (id === 'lookout') {
        if (d.candidate) {
          var c = CFG.survivors[d.candidate], sp = CFG.specs[c.spec];
          h += '<div class="row" style="align-items:flex-start"><div style="width:7rem;height:7rem;background:var(--paper);padding:.25rem;flex:none">' + Icon.portrait(d.candidate) + '</div><div class="grow"><h3>' + c.name + ' wants to come aboard</h3><p class="note"><b>' + sp.name + '.</b> ' + sp.text + '</p>' + statRows(c) + '</div></div></div><div class="ft">' +
            btn('recruit', 'Take them in ' + costHtml(CFG.recruitCost), 'amber grow', Game.canAfford(CFG.recruitCost) ? '' : 'disabled') + btn('turnaway', 'Turn away', 'line') + '</div>';
          return h;
        }
        h += d.crew.length >= Game.crewMax() ? '<h3>The boat is full. ' + Game.crewMax() + ' is the most it can hold.</h3>' : !Game.lookoutActive() ? '<h3>Nobody else is out there for now.</h3>'
          : '<div><div class="row" style="justify-content:space-between"><h3>Next sighting</h3><b>' + fmtTime(iv - fa.progress) + '</b></div>' + bar(fa.progress / iv * 100) + '</div>';
      } else {
        var full = fa.stored >= cap;
        h += '<div><div class="row" style="justify-content:space-between;margin-bottom:.35rem"><span><span class="big">' + fa.stored + '</span> of ' + cap + ' stored</span><b class="' + (full ? 'warnt' : '') + '">' + (full ? 'Full. It has stopped.' : 'Next in ' + fmtTime(iv - fa.progress)) + '</b></div>' + bar(full ? 100 : fa.progress / iv * 100) + '</div>';
      }
      if (cost) {
        h += '<div class="line2"></div><div><div class="cap" style="margin-bottom:.35rem">Upgrade to level ' + (lv + 1) + '</div><div class="cmp"><span>' + (id === 'lookout' ? 'Finds someone every' : 'Makes one every') + '</span><b>' + short(iv) + '</b>' + ic('play') + '<b class="goodt">' + short(Game.facInterval(id, lv + 1)) + '</b>' +
          (id === 'lookout' ? '<span>Salvage Hook works faster by</span><b>' + pct(lv) + '</b>' + ic('play') + '<b class="goodt">' + pct(lv + 1) + '</b><span>Salvage Hook holds extra</span><b>' + lv * CFG.areaBonus.lookoutStore + '</b>' + ic('play') + '<b class="goodt">' + (lv + 1) * CFG.areaBonus.lookoutStore + '</b>' : '<span>Can hold</span><b>' + cap + '</b>' + ic('play') + '<b class="goodt">' + Game.facStore(id, lv + 1) + '</b>') + '</div></div>';
      } else h += '<h3 class="goodt">Fully upgraded.</h3>';
      h += '</div><div class="ft">' + (id === 'lookout' ? '' : btn('collect', 'Collect' + (fa.stored ? ' ' + fa.stored : ''), 'grow' + (fa.stored ? ' amber' : ''), 'data-id="' + id + '"' + (fa.stored ? '' : ' disabled'))) +
        (cost ? btn('upgrade', '<span>Upgrade</span>' + costHtml(cost), 'grow up2' + (!Game.canAfford(cost) ? '' : fa.stored && id !== 'lookout' ? ' can' : ' amber'), 'data-id="' + id + '"' + (Game.canAfford(cost) ? '' : ' disabled')) : '') + '</div>';
      return h;
    }, { id: 'st-' + id });
    render();
  }
  function statRows(c) {
    return '<div class="cmp" style="grid-template-columns:auto 1fr;margin-top:.4rem;justify-items:start"><span>Strength</span>' + stat(c.str) + '<span>Stealth</span>' + stat(c.stealth) + '<span>Luck</span>' + stat(c.luck) + '</div>';
  }

  // The whole crew on its own screen: faces on the left, the chosen one on the right. Works for 3 people or 100.
  var show = 'all';
  function crewPanel(i) {
    open('full', function () {
      var d = Save.data; i = Math.max(0, Math.min(i || 0, d.crew.length - 1));
      var test = { all: function () { return true; }, ready: Game.canGo, care: needsCare };
      var s = d.crew[i], c = CFG.survivors[s.id], sp = CFG.specs[c.spec], hp = Math.floor(s.hp);
      var list = d.crew.map(function (m, k) { return [m, k]; }).filter(function (m) { return test[show](m[0]); });
      return head('crew', 'Crew', d.crew.length + ' of ' + Game.crewMax() + ' beds taken') + '<div class="roster"><div class="bd"><div class="chips">' + [['all', 'All'], ['ready', 'Ready to go'], ['care', 'Need care']].map(function (f) { return '<button class="chip' + (show === f[0] ? ' on' : '') + '" data-act="filter" data-id="' + f[0] + '" data-i="' + i + '">' + f[1] + ' ' + d.crew.filter(test[f[0]]).length + '</button>'; }).join('') + '</div>' +
        (list.length ? '<div class="pcrew grid">' + list.map(function (m) { return pcrew(m[0], m[1], m[1] === i, 'crew', false); }).join('') + '</div>' : '<p class="note">Nobody here. Good.</p>') + '</div>' +
        '<div class="who"><div class="bd"><div class="row" style="align-items:flex-start"><div class="photo">' + Icon.portrait(s.id) + '</div><div class="grow"><h2>' + c.name + '</h2><p class="note"><b>' + sp.name + '.</b> ' + sp.text + '</p></div></div>' +
        '<div><div class="row" style="justify-content:space-between;margin-bottom:.3rem"><h3>Health ' + hp + '</h3><span class="' + (Game.canGo(s) ? '' : 'warnt') + '">' + (Game.canGo(s) ? hp < MAX ? 'Heals ' + Game.restRate() + ' an hour' : 'Fit and rested' : 'Too hurt. Ready in ' + short(hurtFor(s))) + '</span></div>' + hpBar(hp) + '</div>' +
        (s.hungry || s.thirsty ? '<h3 class="warnt">' + (s.hungry ? 'Hungry' : '') + (s.hungry && s.thirsty ? ' and ' : '') + (s.thirsty ? (s.hungry ? 'thirsty' : 'Thirsty') : '') + ' since the last meal</h3>' : '') +
        statRows(c) + '<p class="note">Carries ' + Game.bagSlots(s) + ' slots of loot.</p></div>' +
        (hp < MAX ? '<div class="ft">' + btn('bandage', ic('bandage') + 'Use a bandage<small>' + d.store.bandage + ' left</small>', 'grow' + (d.store.bandage ? ' amber' : ''), 'data-i="' + i + '"' + (d.store.bandage > 0 ? '' : ' disabled')) + '</div>' : '') + '</div></div>';
    }, { id: 'crew' });
  }
  function pcrew(m, k, on, act, block) {
    var c = CFG.survivors[m.id];
    return '<button class="pc' + (on ? ' on' : '') + '" data-act="' + act + '" data-i="' + k + '"' + (block && !Game.canGo(m) ? ' disabled' : '') + '>' + Icon.portrait(m.id, true) + (m.hungry || m.thirsty ? '<span class="st">' + (m.hungry ? ic('food') : '') + (m.thirsty ? ic('water') : '') + '</span>' : '') + '<div>' + c.name + '<small>' + (Game.canGo(m) ? CFG.specs[c.spec].name : 'Too hurt') + '</small></div>' + hpBar(m.hp) + '</button>';
  }

  function bench() {
    open('sheet', function () {
      var d = Save.data;
      return head('hammer', 'Workshop', 'Turn materials into gear') + '<div class="bd"><div class="res" style="background:var(--ink);align-self:flex-start">' + ['wood', 'scrap', 'cloth', 'parts'].map(function (k) { return '<span>' + ic(k) + d.store[k] + '</span>'; }).join('') + '</div><div>' + CFG.recipes.map(function (r) {
        var it = I[r.makes], ok = Game.canAfford(r.cost);
        return '<div class="line2">' + ic(r.makes) + '<div class="grow"><h3>' + it.name + (r.n > 1 ? ' ×' + r.n : '') + ' <span class="own">have ' + d.store[r.makes] + '</span></h3><div class="note">' + it.text + '</div></div>' + btn('craft', 'Make ' + costHtml(r.cost), ok ? 'can' : '', 'data-id="' + r.id + '"' + (ok ? '' : ' disabled')) + '</div>';
      }).join('') + '</div></div>';
    }, { id: 'st-bench' });
  }
  function stores() {
    open('sheet', function () {
      var d = Save.data, gear = Object.keys(I).filter(function (k) { return RES.indexOf(k) < 0 && I[k].kind !== 'keep' && d.store[k] > 0; });
      return head('box', 'Stores', 'Everything on board') + '<div class="bd"><div class="cap">Materials</div><div class="tiles">' + RES.map(function (k) { return '<div class="tile">' + ic(k) + '<span>' + I[k].name + '</span><em>' + d.store[k] + '</em></div>'; }).join('') + '</div><div class="cap">Gear</div>' +
        (gear.length ? '<div class="tiles">' + gear.map(function (k) { return '<div class="tile">' + ic(k) + '<span>' + I[k].name + '</span><em>' + d.store[k] + '</em></div>'; }).join('') + '</div>' : '<p class="note">No gear left. Make some in the workshop.</p>') + btn('spot', ic('sparkle') + 'Keepsakes<small>' + Game.keepCount() + ' of ' + Game.KEEPS.length + ' found</small>', 'line', 'data-id="keeps"') + '</div>';
    }, { id: 'st-stores' });
  }
  function keepsPanel() {
    open('sheet', function () {
      return head('sparkle', 'Keepsakes', Game.keepCount() + ' of ' + Game.KEEPS.length + ' found') + '<div class="bd"><p class="note">Rare finds from the drowned town. Each one helps the whole boat for good.</p><div>' + Game.KEEPS.map(function (k) {
        var has = Game.has(k);
        return '<div class="line2" style="' + (has ? '' : 'opacity:.55') + '">' + ic(has ? k : 'help') + '<div class="grow"><h3>' + (has ? I[k].name : 'Not found yet') + '</h3>' + (has ? '<div class="note">' + I[k].text + '</div>' : '') + '</div></div>';
      }).join('') + '</div></div>';
    }, { id: 'st-keeps' });
  }
  function goals() {
    open('sheet', function () {
      var g = Game.goal(), d = Save.data;
      if (!g) return head('star', 'Goals', 'All done') + '<div class="bd"><p class="note">You have finished every goal in this version.</p></div>';
      return head('star', 'Goals', 'Goal ' + g.no + ' of ' + g.of) + '<div class="bd"><div><h2>' + g.text + '</h2><p class="note">' + g.have + ' of ' + g.n + '</p>' + bar(g.have / g.n * 100) + '</div><div class="cap">Reward</div>' + tiles(g.give) +
        (CFG.goals[d.goal + 1] ? '<div class="cap">After this</div><p class="note">' + CFG.goals[d.goal + 1].text + '</p>' : '') + '</div><div class="ft">' + btn('claim', g.done ? 'Claim reward' : 'Not done yet', 'grow' + (g.done ? ' amber' : ''), g.done ? '' : 'disabled') + '</div>';
    }, { id: 'goals' });
  }

  // ---------- The chart: choose a place, who goes and what they carry ----------
  var prep = null, AICON = { beach: 'anchor', shop: 'box', warehouse: 'hook', ferry: 'boat', lighthouse: 'lantern', customs: 'lock' }, PINS = { beach: [24, 69], shop: [61, 29], warehouse: [80, 72], ferry: [51.5, 79], lighthouse: [38, 49], customs: [80, 51] };
  function chart(areaId) {
    var d = Save.data, first = -1;
    if (!prep || !d.crew[prep.crew]) {
      d.crew.forEach(function (s, i) { if (first < 0 && Game.canGo(s)) first = i; });
      prep = { area: 'beach', crew: Math.max(0, first), weapon: null, tools: [null, null], slot: -1 };
      prep.weapon = ['axe', 'crowbar', 'knife', 'pistol'].filter(function (w) { return d.store[w] > 0 && (w !== 'pistol' || d.store.ammo > 0); })[0] || null;
      ['lockpick', 'bandage'].forEach(function (t, i) { if (d.store[t] > 0) prep.tools[i] = { id: t, n: Math.min(d.store[t], I[t].stack) }; });
    }
    if (areaId) prep.area = areaId;
    if (!Game.canGo(d.crew[prep.crew])) d.crew.some(function (s, i) { if (Game.canGo(s)) { prep.crew = i; return true; } return false; });
    prep.slot = -1;
    fitTools();
    open('full', drawChart, { id: 'chart' });
  }
  function drawChart() {
    var d = Save.data, a = AREAS[prep.area], st = Game.areaState(prep.area), keep = Game.hiddenKeep(prep.area), s = d.crew[prep.crew];
    var boxes = a.objects.filter(function (o) { return o.type === 'container' || o.type === 'lockbox'; });
    var left = boxes.filter(function (o) { var m = st.objs[o.id]; return !m || !m.searched || (m.items && Object.keys(m.items).length); }).length;
    var fit = Game.canGo(s), can = fit && d.stamina >= a.stamina;
    var news = LEVELS.today(prep.area, d.lastDayKey, d.stats.from[prep.area]).text;
    var pins = AREAS.oldHarbour.areas.map(function (id) {
      return '<button class="pin' + (id === prep.area ? ' on' : '') + '" data-act="area" data-id="' + id + '" style="left:' + PINS[id][0] + '%;top:' + PINS[id][1] + '%"><span class="p">' + ic(AICON[id]) + '</span><b>' + AREAS[id].name + '</b>' + (Game.hiddenKeep(id) ? '<span class="kp">' + ic('sparkle') + '</span>' : '') + '</button>';
    }).join('');
    var h = '<div class="chart"><div class="cmap">' + CHART + '<div class="ctop"><button class="rbtn" data-act="close" aria-label="Back to the boat">' + ic('back') + '</button><h2>' + AREAS.oldHarbour.name + '</h2></div>' + pins + '</div><div class="cinfo"><div class="bd">';
    h += '<div><div class="row" style="justify-content:space-between"><h2>' + a.name + '</h2><span class="stars" title="Danger">' + 'xxxxx'.slice(0, a.stars).replace(/x/g, ic('skull')) + '</span></div><p class="note">' + a.text + '</p>' + (news ? '<p class="note today"><b>Today:</b> ' + news + '</p>' : '') + '</div>';
    h += '<div class="facts"><span>' + ic('clock') + ' ' + fmtTime((a.time + (Game.has('lantern') ? CFG.keepsakes.lanternSeconds : 0)) * 1000).replace(/ 0s$/, '') + ' of light</span><span>' + ic('search') + ' ' + left + ' of ' + boxes.length + ' places left today</span>' + (keep ? '<span class="ambt">' + ic('sparkle') + ' A keepsake is hidden here</span>' : '') + '</div>';
    h += '<div class="cap">Who goes</div><div class="pcrew' + (d.crew.length > 4 ? ' many' : '') + '">' + d.crew.map(function (m, k) { return [m, k]; }).sort(function (a, b) { return Game.canGo(b[0]) - Game.canGo(a[0]) || a[1] - b[1]; }).map(function (m) { return pcrew(m[0], m[1], m[1] === prep.crew, 'pcrew', true); }).join('') + '</div>';
    // gear: three slots, tap one to change it
    var slots = [{ id: prep.weapon || 'fists', n: 1, nm: prep.weapon ? I[prep.weapon].name : 'Fists' }].concat(prep.tools.map(function (t) { return t ? { id: t.id, n: t.n, nm: I[t.id].name } : { id: 'plus', n: 0, nm: 'Empty' }; }));
    h += '<div class="cap">Gear. <span style="text-transform:none;letter-spacing:0;font-weight:500">Lost if ' + CFG.survivors[s.id].name + ' does not make it back. Room for ' + Game.bagSlots(s) + ' slots of loot.</span></div><div class="tiles gear">' + slots.map(function (t, k) {
      return '<button class="tile' + (prep.slot === k ? ' on' : '') + (t.id === 'plus' ? ' none' : '') + '" data-act="pslot" data-i="' + k + '">' + ic(t.id) + '<span>' + t.nm + '</span>' + (t.n > 1 ? '<em>' + t.n + '</em>' : '') + '</button>';
    }).join('') + '</div>';
    if (prep.slot >= 0) {
      var wp = prep.slot === 0, list = wp ? ['knife', 'crowbar', 'axe', 'pistol'] : ['lockpick', 'bandage', 'ammo', 'crowbar', 'knife'];
      h += '<div class="cap">' + (wp ? 'Choose a weapon' : 'Choose a tool') + '</div><div class="tiles">' + '<button class="tile none" data-act="ptool" data-id="">' + ic(wp ? 'fists' : 'close') + '<span>' + (wp ? 'Fists' : 'Empty') + '</span></button>' + list.filter(function (k) { return freeOf(k) > 0; }).map(function (k) { return tile(k, freeOf(k), 'data-act="ptool" data-id="' + k + '"'); }).join('') + '</div>';
    }
    if (prep.weapon === 'pistol' && !prep.tools.some(function (t) { return t && t.id === 'ammo'; })) h += '<p class="note warnt">The pistol needs ammo in a tool slot.</p>';
    h += '</div><div class="ft"><div class="grow note">' + (fit ? '<b>' + ic('bolt') + ' Stamina ' + d.stamina + '/' + Game.staminaMax() + '</b>' + (d.stamina < Game.staminaMax() ? '<br>+1 in ' + fmtTime(Game.nextStaminaIn(Date.now())) : '') : 'Everyone is too hurt. ' + CFG.survivors[firstReady().id].name + ' is ready in ' + short(hurtFor(firstReady())) + '.') + '</div>' + btn('go', (can || !fit ? 'Go ashore' : 'Not enough stamina') + ' <span class="cost"><span>' + ic('bolt') + a.stamina + '</span></span>', can ? 'amber' : '', can ? '' : 'disabled') + '</div></div></div>';
    return h;
  }
  // The paper sea chart behind the pins
  var CHART = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><rect width="100" height="100" fill="#c9bd9c"/><path d="M0 20Q20 14 42 18T100 8M0 34Q14 30 20 40M0 88Q30 94 55 90T100 94M88 0Q92 30 100 36" fill="none" stroke="#7f8a7a" stroke-width=".5" opacity=".6"/><path d="M14 62C16 48 30 44 38 34 46 22 66 20 80 28 94 36 95 54 92 68 88 84 70 88 56 82 44 76 38 80 28 78 18 76 13 70 14 62z" fill="#b3a47e" stroke="#5c523d" stroke-width=".9"/><path d="M11 63C13 46 28 41 36 31 45 18 67 16 83 25 98 34 99 55 96 70 91 88 70 92 55 86 43 80 38 84 27 82 15 79 10 71 11 63z" fill="none" stroke="#5c523d" stroke-width=".4" opacity=".6"/><path d="M24 69Q28 56 38 49T61 29Q76 36 80 51T80 72M24 69Q38 80 51.500 79" fill="none" stroke="#7b3a22" stroke-width=".8" stroke-dasharray="2 1.600"/><path d="M52 60h5v4h-5zM60 62h4v6h-4zM66 54h6v4h-6zM45 40h4v3h-4zM68 34h5v4h-5zM80 46h5v5h-5zM48 66h3v4h-3z" fill="#8f805d"/><g stroke="#5c523d" stroke-width=".5" fill="none"><path d="M14 17v14M7 24h14M9.500 19.500l9 9M18.500 19.500l-9 9"/><path d="M14 17l1.800 7L14 31l-1.800-7z" fill="#5c523d"/></g></svg>';
  function freeOf(k) {
    var used = (prep.slot !== 0 && prep.weapon === k ? 1 : 0) + prep.tools.reduce(function (n, t, j) { return n + (t && t.id === k && j !== prep.slot - 1 ? t.n : 0); }, 0);
    return Math.max(0, Save.data.store[k] - used);
  }
  // Keeps the gear within what is in storage.
  function fitTools() {
    var d = Save.data;
    if (prep.weapon && d.store[prep.weapon] < 1) prep.weapon = null;
    prep.tools = prep.tools.map(function (t) {
      if (!t) return null;
      var n = Math.min(I[t.id].stack, d.store[t.id] - (prep.weapon === t.id ? 1 : 0));
      return n > 0 ? { id: t.id, n: n } : null;
    });
    if (prep.tools[0] && prep.tools[1] && prep.tools[0].id === prep.tools[1].id) prep.tools[1] = null;
    if (prep.weapon === 'pistol' && d.store.ammo > 0 && !prep.tools.some(function (t) { return t && t.id === 'ammo'; })) {
      var free = prep.tools.indexOf(null);
      prep.tools[free < 0 ? 1 : free] = { id: 'ammo', n: Math.min(I.ammo.stack, d.store.ammo) };
    }
  }

  // ---------- Exploring ----------
  function startTrip() {
    var equip = { weapon: prep.weapon, tools: prep.tools }, who = prep.crew, area = prep.area;
    if (!Game.startTrip(area, who, equip)) { toast('Cannot start this trip.'); return; }
    prep = null; hush();
    panel = null; $('modal').className = 'hidden'; $('modal').innerHTML = '';
    var s = Save.data.crew[who];
    set('tface', Icon.portrait(s.id));
    $('tname').textContent = CFG.survivors[s.id].name; $('tarea').textContent = AREAS[area].name;
    go('trip');
    Scav.start(area, who, equip, { onEnd: tripEnded });
    tipsShown = 0; tip = null; coach();
  }
  function tripEnded(sum) {
    hush(); go('boat');
    var ok = sum.result === 'home', found = {}, gear = {};
    Object.keys(ok ? sum.carried : sum.lost).forEach(function (k) {
      var all = ok ? sum.carried[k] : sum.lost[k], f = Math.min(all, sum.found[k] || 0);
      if (f) found[k] = f;
      if (all - f) gear[k] = all - f;
    });
    var keep = Object.keys(found).filter(function (k) { return I[k].kind === 'keep'; })[0];
    if (ok && keep) Sound.play('keep');
    // What the stores can pay for now, so the next step on the boat is clear
    var rep = ok ? Object.keys(CFG.repairs).filter(canRepair) : [], ups = ok && !rep.length ? Object.keys(CFG.facilities).filter(canUpgrade) : [], now = rep.concat(ups);
    open('dlg', function () {
      var n = esc(sum.survivor), h = '<div class="hd"><div class="grow"><h2>' + (ok ? n + ' is back' : n + ' was carried home') + '</h2><div class="sub">' + esc(sum.area) + '. Health ' + (ok ? sum.hp : CFG.health.failHp) + '</div></div><span class="stamp sten' + (ok ? ' okst">Home' : '">Failed') + '</span></div><div class="bd">';
      h += '<p class="note">' + (ok ? sum.why === 'dark' ? 'It got too dark to search, so ' + n + ' found the way back to the boat.' : 'Everything is safe in the stores.' : 'Beaten by the ' + esc(sum.why.toLowerCase()) + '. The others found ' + n + ' and brought them back, badly hurt. Everything they carried is gone.') + '</p>';
      if (keep && ok) h += '<div class="entry">' + ic(keep) + '<div><b>' + I[keep].name + ' joins the shelf.</b> ' + I[keep].text + '</div></div>';
      h += '<div class="cap">' + (ok ? 'Found' : 'Lost') + '</div>' + tiles(ok ? found : sum.lost);
      if (ok && Object.keys(gear).length) h += '<p class="note">Also brought back: ' + words(gear) + '.</p>';
      if (now.length) h += '<div class="entry">' + ic(rep.length ? 'hammer' : 'upgrade') + '<div>There is enough on board to ' + (rep.length ? 'repair' : 'upgrade') + ' the <b>' + placeName(now[0]) + '</b>' + (now.length > 1 ? ' and ' + (now.length - 1) + ' more' : '') + '.</div></div>';
      return h + '</div><div class="ft">' + btn('close', 'Back to the boat', 'amber grow') + '</div>';
    }, { cls: 'page' });
  }

  function scavHud(S) {
    var sel = S.sel || 0, all = [{ id: S.inv.weapon || 'fists', n: 1 }].concat(S.inv.tools), h = '';
    all.forEach(function (t, k) { h += '<button class="slot' + (t ? '' : ' empty') + (sel === k ? ' sel' : '') + '" data-act="tsel" data-i="' + k + '" aria-label="' + (t ? (I[t.id] || { name: 'Fists' }).name : 'Empty') + '"><u>' + (k + 1) + '</u>' + (t ? ic(t.id) + (k && t.n ? '<em>' + t.n + '</em>' : '') : '') + '</button>'; });
    var band = 0, kg = Scav.carriedKg(), lim = Scav.carryLimit();
    S.inv.tools.concat(S.inv.bag).forEach(function (sl) { if (sl && sl.id === 'bandage') band += sl.n; });
    if (band && !S.inv.tools.some(function (t) { return t && t.id === 'bandage'; })) h += '<button class="slot" data-act="tbandage" aria-label="Use a bandage"><u>H</u>' + ic('bandage') + '<em>' + band + '</em></button>';
    h += '<button class="bag' + (kg > lim ? ' over' : kg > lim * CFG.scav.slowFrom ? ' heavy' : '') + '" data-act="tpack">' + ic('rucksack') + '<span>' + S.inv.bag.length + '/' + S.bagMax + ' slots<small>' + kg + '/' + lim + ' kg</small></span></button>';
    set('tbar', h);
    var cur = all[sel] || all[0], verb = { lockpick: 'Pick', crowbar: sel ? 'Pry' : 'Hit', bandage: 'Heal', ammo: 'Use', knife: 'Stab', axe: 'Chop', pistol: 'Shoot', fists: 'Punch' };
    set('busei', ic(cur.id)); $('busel').textContent = verb[cur.id] || 'Use';
    scavTick(S);
  }
  var THREAT = [['hide', 'Unseen'], ['ear', 'Someone is looking'], ['eye', 'They are after you']];
  function scavTick(S) {
    var t = Math.ceil(S.time), hp = Math.max(0, Math.round(S.p.hp)), sc = CFG.scav;
    set('ttime', ic('moon') + ' ' + Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2));
    $('ttime').classList.toggle('warn', S.time <= sc.warnSeconds);
    $('thp').style.width = hp / MAX * 100 + '%'; $('thp').parentNode.classList.toggle('low', hp < CFG.health.hurtBelow);
    set('thpt', 'Health ' + hp);
    $('trun').style.width = Math.max(0, S.p.runE / sc.runMax * 100).toFixed(0) + '%'; $('trun').parentNode.classList.toggle('low', S.p.runE < sc.runMinToStart);
    var th = S.p.hidden && S.threat ? ['hide', 'Hidden. Stay still'] : S.p.hidden ? ['hide', 'Hidden'] : THREAT[S.threat];
    set('t-threat', ic(th[0]) + th[1]); $('t-threat').className = 't' + (S.p.hidden ? 0 : S.threat);
    var nr = S.near;
    $('bintl').textContent = nr ? nr.label.replace('Climb ', '') : 'Interact';
    set('binti', ic(nr ? Scav.nearIcon(nr) : 'hand'));
    $('bint').classList.toggle('off', !nr || nr.label === 'Empty');
    coachTrip(S);
  }
  function hold(S) { S.paused = true; S.useHeld = false; }
  function resume() { panel = null; $('modal').className = 'hidden'; $('modal').innerHTML = ''; if (Scav.state) { Scav.state.paused = false; scavHud(Scav.state); } }

  function pause() {
    var S = Scav.state;
    if (!S || S.over || panel) return;
    hold(S);
    pausePanel();
  }
  function pausePanel() {
    open('dlg', function () {
      return head('pause', 'Paused', '', 'resume') + '<div class="bd" style="gap:.45rem">' + btn('resume', ic('play') + 'Keep going', 'amber') + btn('howto', ic('help') + 'How to play') + btn('settings', ic('gear') + 'Settings') + btn('giveup', ic('back') + 'Abandon the trip', 'line') + '</div>';
    }, { esc: 'resume', cls: 'slim' });
  }
  function backpack() {
    var S = Scav.state;
    if (!S || S.over || panel) return;
    hold(S);
    open('dlg', function () {
      var kg = Scav.carriedKg(), lim = Scav.carryLimit(), h = head('rucksack', 'Backpack', S.inv.bag.length + ' of ' + S.bagMax + ' slots. ' + weightWords(kg, lim), 'resume') + '<div class="bd"><div class="tiles">';
      S.inv.bag.forEach(function (sl, i) { var w = I[sl.id].kind === 'weapon'; h += tile(sl.id, sl.n, w ? 'data-act="tbag" data-i="' + i + '"' : '', '', w ? 'Tap to hold' : Math.round(I[sl.id].kg * sl.n * 10) / 10 + ' kg'); });
      for (var e = S.inv.bag.length; e < S.bagMax; e++) h += '<div class="tile none"></div>';
      return h + '</div></div>';
    }, { esc: 'resume', id: 'pack' });
  }
  function weightWords(kg, lim) { return kg + ' of ' + lim + ' kg' + (kg > lim ? '. <b class="warnt">Too heavy to run</b>' : kg > lim * CFG.scav.slowFrom ? '. <b class="ambt">Slowing down</b>' : ''); }

  var leaveCb = null, lockCb = null, lootCtx = null;
  function confirmLeave(S, cb) {
    leaveCb = cb;
    open('dlg', function () {
      var n = S.inv.bag.reduce(function (t, sl) { return t + sl.n; }, 0);
      return head('boat', 'Go back to the boat?', '', 'leaveno') + '<div class="bd"><p class="note">The trip ends here. You keep everything you carry' + (n ? ', including ' + n + ' found item' + (n > 1 ? 's' : '') : '') + '.</p></div><div class="ft">' + btn('leaveno', 'Keep looking', 'line grow') + btn('leaveyes', 'Go back', 'amber grow') + '</div>';
    }, { esc: 'leaveno', cls: 'slim' });
  }
  function lockChoice(name, hasPick, hasBar, lock, cb) {
    lockCb = cb;
    var work = Scav.state.spec.workMult || 1, sec = function (s) { return Math.round(s * work * 10) / 10 + 's'; };
    open('dlg', function () {
      function way(id, icon, t, ok, lines) {
        return '<button class="tile" style="min-height:8rem;font-size:1.05rem;gap:.3rem" data-act="lock" data-id="' + id + '"' + (ok ? '' : ' disabled') + '>' + ic(icon) + '<h3>' + t + '</h3><span>' + (ok ? lines : 'You have none') + '</span></button>';
      }
      return head('lock', esc(name), lock.name + ' <span class="stat">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= lock.level ? 'on' : '') + '"></i>'; }).join('') + '</span>', 'lockno') +
        '<div class="bd"><div class="cols" style="gap:.5rem">' + way('pick', 'lockpick', 'Lockpick', hasPick, 'Quiet, ' + sec(lock.pickSeconds) + '<br>' + Math.round(lock.breakChance * 100) + '% chance to break') + way('pry', 'crowbar', 'Crowbar', hasBar, '<span class="warnt">Loud</span>, ' + sec(lock.prySeconds) + '<br>Always works') + '</div>' +
        (!hasPick && !hasBar ? '<p class="note">Make one in the workshop on the boat, or find one.</p>' : '') + '</div>';
    }, { esc: 'lockno' });
  }
  function loot(o, S, handlers) {
    lootCtx = { o: o, S: S, h: handlers };
    open('dlg', function () {
      var items = o.items || {}, ks = Object.keys(items).filter(function (k) { return items[k] > 0; }), kg = Scav.carriedKg(), lim = Scav.carryLimit();
      var h = head('box', esc(o.def.name), '', 'lclose') + '<div class="bd"><div class="cols"><div><div class="cap" style="margin-bottom:.4rem">Here</div><div class="tiles">' + ks.map(function (k) { return tile(k, items[k], 'data-act="ltake" data-id="' + k + '"', '', I[k].kind === 'keep' ? 'Keepsake' : I[k].kg + ' kg each'); }).join('') + (ks.length ? '' : '<div class="tile none">Empty</div>') + '</div></div>' +
        '<div><div class="cap" style="margin-bottom:.4rem">Your backpack ' + S.inv.bag.length + '/' + S.bagMax + '</div><div class="tiles">' + S.inv.bag.map(function (sl, i) { return tile(sl.id, sl.n, 'data-act="ldrop" data-i="' + i + '"'); }).join('');
      for (var e = S.inv.bag.length; e < S.bagMax; e++) h += '<div class="tile none"></div>';
      h += '</div></div></div>';
      var kp = ks.filter(function (k) { return I[k].kind === 'keep'; })[0];
      if (kp) h += '<p class="note ambt"><b>' + I[kp].name + '.</b> ' + I[kp].text + ' Get it home.</p>';
      return h + '</div><div class="ft"><div class="grow note">' + weightWords(kg, lim) + '</div>' + (ks.length ? btn('lclose', 'Leave the rest', 'line') + btn('ltakeall', 'Take all', 'amber') : btn('lclose', 'Done', 'amber')) + '</div>';
    }, { esc: 'lclose', cls: 'wide', id: 'loot' });
  }

  // ---------- Settings, help, credits, messages ----------
  function back() { return Scav.state ? 'topause' : 'close'; }
  function settings() {
    open('dlg', function () {
      var s = Save.data.settings;
      function sw(k, icon, name, sub) { return '<button class="set setb" data-act="toggle" data-id="' + k + '" role="switch" aria-checked="' + s[k] + '">' + ic(icon) + '<span class="grow"><h3>' + name + '</h3><span class="note">' + sub + '</span></span><span class="sw' + (s[k] ? ' on' : '') + '"></span></button>'; }
      return head('gear', 'Settings', '', back()) + '<div class="bd" style="gap:0"><div class="set">' + ic('sound') + '<span class="grow"><h3>Sound</h3></span><input id="vol" type="range" min="0" max="10" value="' + s.vol + '" style="--v:' + s.vol * 10 + '%" aria-label="Sound volume"></div>' +
        sw('vibrate', 'phone', 'Vibration', 'Buzz when you are hit') + sw('big', 'text', 'Larger text', 'Makes everything on screen bigger') + sw('lefty', 'flip', 'Swap sides', 'Joystick on the right, buttons on the left') +
        '<div class="btns" style="padding-top:.8rem">' + btn('fullscreen', ic('full') + 'Full screen') + (Scav.state ? '' : btn('retut', ic('help') + 'Replay tutorial') + (screen === 'boat' ? btn('tomenu', ic('back') + 'Main menu') : '')) + '</div></div>';
    }, { esc: back(), id: 'settings' });
  }
  function howto() {
    var t = document.body.classList.contains('touch'), boat = ['boat', 'The boat', 'Drag the boat sideways to see all of it. Machines work while you are away and stop when full. Tap a sign with a hammer to repair that part.'];
    var list = [
      ['hand', 'Moving', t ? 'Put your ' + (Save.data.settings.lefty ? 'right' : 'left') + ' thumb down and drag. Push up or down at a ladder to climb. Hold Run to run.' : 'WASD or arrow keys. W and S climb ladders. Hold Shift to run.'],
      ['search', 'Interacting', (t ? 'The amber button' : 'E or right-click') + ' searches, opens doors, hides and leaves. It always shows what it will do.'],
      ['fists', 'Using an item', 'Pick an item in the bar at the bottom. ' + (t ? 'The big button uses it. Hold it to keep hitting.' : 'Space or left-click uses it. Hold to keep hitting.')],
      ['eye', 'Being seen', 'A yellow eye fills up as someone notices you. Red means they are coming, up ladders and through doors.'],
      ['moon', 'People asleep', 'A moon marks a sleeper. Moving or searching close by wakes them, and so does any loud noise. Stand still and they settle again.'],
      ['door', 'Getting away', 'Shut doors behind you to slow people down. Dogs cannot open doors or climb. Hide when nobody is looking.'],
      ['ear', 'Listening', 'You only see rooms you can look into. The ear shows where a sound comes from in the dark.'],
      ['run', 'Noise', 'Running, fighting, crowbars and guns are loud. Walking, lockpicks and knives are quiet.'],
      ['weight', 'Weight', 'Carrying a lot slows you down. Over your limit you cannot run.'],
      ['sparkle', 'Keepsakes', 'Rare finds that help the boat for good. The chart shows where one is hidden today.'],
      ['food', 'Meals', 'Every midnight each survivor needs 1 food and 1 water. Going without costs health.']
    ];
    if (Scav.state) list.push(boat); else list.unshift(boat);
    open('dlg', function () { return head('help', 'How to play', '', back()) + '<div class="bd"><div class="howto">' + list.map(function (r) { return '<div class="entry">' + ic(r[0]) + '<div><h3>' + r[1] + '</h3><p class="note">' + r[2] + '</p></div></div>'; }).join('') + '</div></div>'; }, { esc: back(), cls: 'wide' });
  }
  function credits() {
    open('dlg', function () { return head('book', 'Credits') + '<div class="bd"><p class="note">Design, drawings, icons and sounds made for this game.</p><p class="note">Fonts: Saira Stencil One by Omnibus-Type, and Barlow Condensed by Jeremy Tribby. Both under the SIL Open Font License.</p></div>'; }, { cls: 'slim' });
  }
  function ask(title, text, yes, act, no) {
    open('dlg', function () { return '<div class="hd"><h2>' + title + '</h2></div><div class="bd"><p class="note">' + text + '</p></div><div class="ft">' + btn(no || 'close', 'Cancel', 'line grow') + btn(act, yes, 'red grow') + '</div>'; }, { esc: no || 'close', cls: 'slim' });
  }
  // The log page: what happened while you were away, or overnight
  function showEvents(evs, away) {
    var list = away ? away.slice() : [], wait = Game.waiting();
    evs.forEach(function (e) {
      if (e.type === 'day') {
        var r = e.report, bad = r.hungry || r.thirsty;
        list.push([bad ? 'heart' : 'food', bad ? '<b class="warnt">There was not enough' + (r.hungry ? ' food' : '') + (r.hungry && r.thirsty ? ' or' : '') + (r.thirsty ? ' water' : '') + '.</b> Some of the crew lost health.' : 'Everyone ate and drank' + (e.days > 1 ? ' on the last of ' + e.days + ' days' : '') + (r.machines ? '. ' + r.machines + ' of it came straight from the machines' : '') + '.']);
        list.push(['map', 'The tide has washed new things into the town.']);
      }
      if (e.type === 'lookout') list.push(['lookout', '<b>' + CFG.survivors[e.id].name + '</b> was seen on a rooftop, waving. They want to come aboard.']);
    });
    if (!list.length) return;
    open('dlg', function () {
      return '<div class="hd"><div class="grow"><h2>Ship\'s log</h2><div class="sub">Day ' + day() + '</div></div></div><div class="bd">' + list.map(function (p) { return '<div class="entry">' + ic(p[0]) + '<div>' + p[1] + '</div></div>' + (p[2] || ''); }).join('') + '</div><div class="ft">' + (away && wait ? btn('close', 'Later', 'line') + btn('collectaway', ic('hand') + 'Collect all ' + wait, 'amber grow') : btn('close', 'Carry on', 'amber grow')) + '</div>';
    }, { cls: 'page' });
  }

  // ---------- Tutorial: one short hint at a time, finished by doing it ----------
  var tip = null, tipsShown = 0;
  function coachBase() {
    var d = Save.data;
    if (!d || screen !== 'boat') return '';
    if (d.tut.base === 0 && !['rain', 'net', 'hook'].some(function (k) { return d.facilities[k].stored; })) d.tut.base = 1;
    if (d.tut.base === 1 && d.stats.trips > 0) d.tut.base = 2;
    if (d.tut.base === 2 && Game.fixedCount()) d.tut.base = 3;
    return d.tut.base === 0 ? 'collect' : d.tut.base === 1 ? 'sail' : d.tut.base === 2 && canRepair('bench') ? 'repair' : d.tut.base === 3 && !d.seenHelp.look && Game.fixedCount() < Object.keys(CFG.repairs).length ? 'look' : '';
  }
  // The player has moved the boat, so nobody needs to tell them how
  function looked() { var h = Save.data.seenHelp; if (screen === 'boat' && !h.look) { h.look = true; Save.write(); coach(); render(); } }
  function say(icon, html, skip) { set('coach', ic(icon) + '<span>' + html + '</span>' + (skip ? '<button data-act="skiptut">Skip</button>' : '')); $('coach').classList.remove('hidden'); }
  var HINT = { collect: ['hand', 'The machines work while you are away. <b>Tap a lit bubble</b> to collect.'], sail: ['boat', 'They cannot make everything. <b>Set sail</b> to search the town.'], repair: ['hammer', 'Broken parts of the boat can be mended. <b>Tap the Workshop</b> to repair it.'], look: ['flip', 'There is more boat to mend. <b>Drag it sideways</b> to look around.'] };
  var hinted = '';
  function coach() {
    var b = coachBase(), c = $('coach'), on = screen === 'boat';
    if (on && b && !panel) say(HINT[b][0], HINT[b][1], true);
    else if (screen !== 'trip') c.classList.add('hidden');
    if (on && !panel && b !== hinted) { hinted = b; if (b === 'repair') Boat.lookAt('bench'); render(); }
    // On the boat the hint takes the place of the bottom bar, beside Set sail
    c.classList.toggle('low', on);
    c.style.right = on ? window.innerWidth - $('b-sail').offsetLeft + 10 + 'px' : '';
  }
  var TRIP = [
    { ic: 'hand', t: ['<b>Drag your left thumb</b> to walk.', 'Walk with <b>A</b> and <b>D</b>.'], done: function (S) { return Math.abs(S.p.x - (S.a.objects[0].x + 4)) > 7; } },
    { ic: 'search', t: ['Stand by something marked with an icon and press the <b>amber button</b>.', 'Stand by something marked with an icon and press <b>E</b>.'], done: function (S) { return Object.keys(S.objs).some(function (k) { return S.objs[k].searched; }) || S.doors.some(function (d) { return d.open; }); } },
    { ic: 'door', t: ['Doors open the same way. <b>Open one</b> to see inside.'], done: function (S) { return S.doors.some(function (d) { return d.open; }); } },
    { ic: 'ear', t: ['Rings in the dark are <b>sounds</b>. Walk softly, or sneak up from behind.'], time: 7 },
    { ic: 'boat', t: ['Search what you can, then <b>walk back to the boat</b> before dark.'], time: 7 }
  ];
  var TIPS = {
    seen: ['eye', 'They have seen you. <b>Fight, shut a door on them, or run and hide.</b>', function (S) { return S.threat === 2; }],
    asleep: ['moon', 'A moon means <b>asleep</b>. Moving close by fills the ring. <b>Stand still</b> and they settle.', function (S) { return S.enemies.some(function (e) { return e.state === 'sleep' && e.f === S.p.f && Math.abs(e.x - S.p.x) < 26; }); }],
    lock: ['lock', 'Harder locks break lockpicks more often. A crowbar always works, but it is loud.', function (S) { return S.near && S.near.label === 'Unlock'; }],
    heavy: ['weight', 'Your backpack is slowing you down. Leave something, or head home.', function (S) { return Scav.carriedKg() > Scav.carryLimit() * CFG.scav.slowFrom; }],
    hurt: ['bandage', 'You are badly hurt. Use a <b>bandage</b>, or get out.', function (S) { return S.p.hp < 40; }]
  };
  function coachTrip(S) {
    var d = Save.data, st = TRIP[d.tut.trip], now = performance.now(), touch = document.body.classList.contains('touch');
    if (panel) return;
    if (tip && now > tip.until) tip = null;
    if (!tip) Object.keys(TIPS).some(function (k) { if (d.seenHelp['tip_' + k] || !TIPS[k][2](S)) return false; d.seenHelp['tip_' + k] = true; tip = { k: k, until: now + 6000 }; return true; });
    if (tip) { say(TIPS[tip.k][0], TIPS[tip.k][1]); return; }
    if (!st) { $('coach').classList.add('hidden'); return; }
    if (st.time && !tipsShown) tipsShown = now;
    if (st.done ? st.done(S) : now - tipsShown > st.time * 1000) { d.tut.trip++; tipsShown = 0; Save.write(); return; }
    say(st.ic, touch ? st.t[0].replace('left thumb', d.settings.lefty ? 'right thumb' : 'left thumb') : st.t[1] || st.t[0], true);
  }

  // ---------- Clicks ----------
  function onClick(ev) {
    var b = ev.target.closest('[data-act]');
    if (!b) {
      // A tap beside a side panel closes it
      if (panel && panel.kind === 'sheet' && ev.target === $('modal')) close();
      // A tap on the drawing opens the room or machine under it
      else if (screen === 'boat' && !panel && (ev.target === $('spots') || ev.target === $('boat'))) { var on = Boat.hit(ev.clientX, ev.clientY); if (on) { Sound.play('pick', 0.7); station(on); } }
      return;
    }
    if (b.disabled) return;
    var act = b.getAttribute('data-act'), id = b.getAttribute('data-id'), i = +b.getAttribute('data-i');
    if (act === 'map') { var box = $('b-map').getBoundingClientRect(); Boat.go((ev.clientX - box.left) / box.width * Boat.plan.len); }
    if (!Scav.state && act.indexOf('collect') < 0) Sound.play('pick', 0.7);
    run(act, id, i);
    coach();
  }
  function run(act, id, i) {
    var d = Save.data, S = Scav.state, got;
    switch (act) {
      case 'enter': go('boat'); if (loaded.isNew && !d.stats.trips && !d.seenHelp.tour && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { d.seenHelp.tour = true; Boat.tour(); } if (pending.length || awayList) { showEvents(pending, awayList); pending = []; awayList = null; } break;
      case 'newgame': if (d.stats.trips || !loaded.isNew) ask('Start again?', 'This deletes your boat, crew and everything in the stores. It cannot be undone.', 'Delete and start again', 'erase2'); else run('enter'); break;
      case 'erase2': Save.erase(); hinted = ''; show = 'all'; loaded = { isNew: true }; prep = null; pending = []; awayList = null; Game.update(Date.now()); close(); go('boat'); break;
      case 'tomenu': close(); go('menu'); break;
      case 'settings': settings(); break;
      case 'howto': howto(); break;
      case 'credits': credits(); break;
      case 'fullscreen': Controls.fullscreen(); break;
      case 'retut': d.tut = { base: 0, trip: 0 }; d.seenHelp = {}; if (d.stats.trips) d.tut.base = 3; Save.write(); toast('The hints will show again on your next trip'); refresh(); break;
      case 'skiptut': if (S) d.tut.trip = 99; else d.tut.base = 99; Save.write(); $('coach').classList.add('hidden'); render(); break;
      case 'toggle': d.settings[id] = !d.settings[id]; applySettings(); Save.write(); refresh(); break;
      case 'close': close(); break;
      case 'spot': station(id); break;
      case 'collect': got = Game.collect(id); if (got) { Sound.play('loot'); if (!fly(id, got)) toast('Collected ' + words(got)); if (d.tut.base === 0) d.tut.base = 1; } refresh(); break;
      case 'collectall': case 'collectaway':
        got = Game.collectAll(); if (act === 'collectaway') close();
        if (words(got)) { Sound.play('loot'); toast('Collected ' + words(got)); if (d.tut.base === 0) d.tut.base = 1; } refresh(); break;
      case 'upgrade': if (Game.upgrade(id)) { Sound.play('unlock'); Boat.cheer(id); if (panel && panel.id === 'works') Boat.lookAt(id, window.innerWidth - $('modal').firstChild.offsetWidth); toast(CFG.facilities[id].name + ' is now level ' + d.facilities[id].level); } refresh(); break;
      case 'repair':
        if (Game.repair(id)) { Sound.play('crack', 0.4); Sound.play('keep'); Boat.cheer(id, true); close(); Boat.lookAt(id); won(id); }
        refresh(); break;
      case 'works': works(); break;
      case 'filter': show = id; crewPanel(i); break;
      case 'prev': Boat.push(Boat.width * 0.7); looked(); break;
      case 'next': Boat.push(-Boat.width * 0.7); looked(); break;
      case 'map': looked(); break;
      case 'craft': if (Game.craft(id)) { Sound.play('unlock'); toast('Made ' + I[CFG.recipes.filter(function (r) { return r.id === id; })[0].makes].name.toLowerCase()); } refresh(); break;
      case 'recruit': if (Game.recruit()) { Sound.play('keep'); toast('A new survivor is aboard'); } close(); break;
      case 'turnaway': Game.turnAway(); close(); break;
      case 'crew': crewPanel(i); break;
      case 'bandage': if (Game.useBandageOnBoat(i)) toast('Bandaged'); refresh(); break;
      case 'goals': goals(); break;
      case 'claim': got = Game.claimGoal(); if (got) { Sound.play('keep'); toast('Got ' + words(got)); close(); } break;
      case 'chart': chart(); break;
      case 'area': chart(id); break;
      case 'pcrew': prep.crew = i; refresh(); break;
      case 'pslot': prep.slot = prep.slot === i ? -1 : i; paint(true); var bd = document.querySelector('.cinfo .bd'); if (prep.slot >= 0 && bd) bd.scrollTop = bd.scrollHeight; break;
      case 'ptool':
        if (prep.slot === 0) prep.weapon = id || null;
        else prep.tools[prep.slot - 1] = id ? { id: id, n: Math.min(I[id].stack, freeOf(id)) } : null;
        fitTools(); prep.slot = -1; refresh(); break;
      case 'go': startTrip(); break;
      // during a trip
      case 'pause': pause(); break;
      case 'topause': pausePanel(); break;
      case 'resume': resume(); break;
      case 'giveup': ask('Abandon the trip?', 'You row straight home with the gear you brought. Everything you found here is left behind.', 'Abandon', 'giveup2', 'topause'); break;
      case 'giveup2': panel = null; $('modal').className = 'hidden'; $('modal').innerHTML = ''; Scav.abandon(); break;
      case 'lock': case 'lockno': var cb = lockCb; lockCb = null; resume(); if (cb) cb(act === 'lock' ? id : null); break;
      case 'ltake': lootCtx.h.take(id); Sound.play('pick'); refresh(); break;
      case 'ltakeall': Object.keys(lootCtx.o.items || {}).forEach(function (k) { lootCtx.h.take(k); }); Sound.play('loot'); if (Object.keys(lootCtx.o.items || {}).length) refresh(); else run('lclose'); break;
      case 'ldrop': lootCtx.h.drop(i); refresh(); break;
      case 'lclose': var h = lootCtx.h; lootCtx = null; resume(); h.close(); break;
      case 'leaveyes': case 'leaveno': var lc = leaveCb; leaveCb = null; resume(); if (lc) lc(act === 'leaveyes'); break;
      case 'tbandage': Scav.useBandage(); break;
      case 'tbag': Scav.equipFromBag(i); refresh(); break;
      case 'tsel': Scav.select(i); break;
      case 'tpack': backpack(); break;
    }
  }
  function applySettings() {
    var s = Save.data.settings;
    document.documentElement.classList.toggle('big', s.big);
    document.body.classList.toggle('lefty', s.lefty);
    Boat.resize();
    if (Scav.state) Scav.relayout();
  }

  // ---------- Dragging the boat sideways: a finger, the mouse, the wheel, or A and D ----------
  function dragging() {
    var from = null, slid = false, box = $('spots');
    $('boat').addEventListener('pointerdown', function (ev) {
      if (from === null) slid = false;      // a finger drag ends without a click, so forget it here
      if (from !== null || (!box.contains(ev.target) && ev.target !== $('boat')) || ev.button > 0) return;
      from = { x: ev.clientX, id: ev.pointerId }; slid = false; Boat.grab(ev.clientX);
    });
    window.addEventListener('pointermove', function (ev) {
      if (!from || ev.pointerId !== from.id) return;
      if (!slid && Math.abs(ev.clientX - from.x) > 8) slid = true;
      if (slid) Boat.drag(ev.clientX);
    });
    ['pointerup', 'pointercancel'].forEach(function (e) { window.addEventListener(e, function (ev) { if (from && ev.pointerId === from.id) { from = null; Boat.drop(); if (slid) looked(); } }); });
    // The end of a drag is not a tap
    $('boat').addEventListener('click', function (ev) { if (slid) { slid = false; ev.stopPropagation(); } }, true);
    $('boat').addEventListener('wheel', function (ev) { Boat.push(-(Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY) * 1.5); looked(); }, { passive: true });
    var keys = { a: 1, arrowleft: 1, d: -1, arrowright: -1 }, down = {};
    function go2() { var v = 0; Object.keys(down).forEach(function (k) { v += down[k]; }); Boat.glide = screen === 'boat' && !panel ? Math.max(-1, Math.min(1, v)) : 0; }
    window.addEventListener('keydown', function (ev) { var k = ev.key.toLowerCase(); if (keys[k] && screen === 'boat') { down[k] = keys[k]; go2(); if (!panel) looked(); } });
    window.addEventListener('keyup', function (ev) { delete down[ev.key.toLowerCase()]; go2(); });
    window.addEventListener('blur', function () { down = {}; go2(); });
  }

  // ---------- Start ----------
  var pending = [], awayList = null;
  function init() {
    var now = Date.now();
    loaded = Save.load(now);
    var away = [];
    if (Save.data.trip) {
      Game.recoverTrip();
      away.push(['boat', 'The last trip was cut short when the game closed. The survivor came back with their gear, but no loot.']);
    }
    var before = {}, stamBefore = Save.data.stamina, gone = now - Save.data.lastSeen;
    Object.keys(CFG.facilities).forEach(function (k) { before[k] = Save.data.facilities[k].stored; });
    pending = Game.update(now).slice();
    Save.write();
    if (!loaded.isNew && gone > 60000) {
      // One tile for each machine that made something, and which of them ran out of room
      var made = '', stops = 0, st = Save.data.stamina - stamBefore, gift = function (icon, name, n, full) { made += '<div class="tile">' + ic(icon) + '<span>' + name + '</span><b>+' + n + '</b>' + (full ? '<small class="warnt">Full</small>' : '') + '</div>'; };
      Object.keys(CFG.facilities).forEach(function (k) {
        var fa = Save.data.facilities[k], n = fa.stored - before[k], full = fa.stored >= Game.facStore(k, fa.level);
        if (n > 0) { gift(k, CFG.facilities[k].name, n, full); stops += full ? 1 : 0; }
      });
      if (st > 0) gift('bolt', 'Stamina', st, false);
      if (made) away.push(['clock', '<b>You were away for ' + (gone > 2 * 86400000 ? Math.floor(gone / 86400000) + ' days' : short(gone)) + '.</b> ' + (gone > CFG.maxAwayHours * 3600000 ? 'The boat works for up to ' + CFG.maxAwayHours + ' hours without you.' : 'The boat kept working.') + (stops ? ' Full machines stop. Upgrade them to hold more.' : ''), '<div class="tiles">' + made + '</div>']);
    }
    if (away.length) awayList = away;

    document.querySelector('.sp-mark').innerHTML = ic('anchor'); document.querySelector('#rotate b').innerHTML = ic('phone'); set('tpause', ic('pause')); document.querySelector('#brun b').innerHTML = ic('run');
    document.addEventListener('click', function (ev) { onClick(ev); lifted(); });
    var lift = 0;   // a press that does not end in a click, such as a drag
    document.addEventListener('pointerdown', function () { clearTimeout(lift); pressed = true; }, true);
    ['pointerup', 'pointercancel'].forEach(function (e) { document.addEventListener(e, function () { clearTimeout(lift); lift = setTimeout(lifted, 80); }, true); });
    document.addEventListener('input', function (ev) { if (ev.target.id !== 'vol') return; ev.target.style.setProperty('--v', ev.target.value * 10 + '%'); Sound.volume(+ev.target.value); });
    document.addEventListener('change', function (ev) { if (ev.target.id === 'vol') { Sound.volume(+ev.target.value); if (Scav.state) Sound.ambient(true); Save.write(); } });
    window.addEventListener('keydown', function (ev) {
      if (ev.repeat) return;
      if (screen === 'splash') return enter();
      if (ev.key === 'Escape' && panel && panel.esc) { run(panel.esc); coach(); ev.stopImmediatePropagation(); }
      if (panel && panel.id === 'pack' && /^[bi]$/i.test(ev.key)) { resume(); ev.stopImmediatePropagation(); }
    }, true);
    Controls.init();
    Sound.init();
    Boat.onLayout = spots;
    Boat.onPan = function (x) { $('spots').style.transform = 'translateX(' + x.toFixed(1) + 'px)'; edges(); lean(); mapView(); };
    dragging();
    Boat.init($('back'));
    applySettings();
    Boat.show('menu');
    var t = setTimeout(enter, 1700);
    $('splash').addEventListener('click', enter);
    function enter() {
      if (screen !== 'splash') return;
      clearTimeout(t);
      go('menu');
      $('splash').classList.add('out');
      setTimeout(function () { $('splash').classList.add('hidden'); }, 450);
    }

    setInterval(function () {
      var e = Game.update(Date.now());
      if (e.length) pending = pending.concat(e);
      if (pending.length && screen === 'boat' && !panel) { showEvents(pending); pending = []; coach(); }
      if (screen === 'boat') { refresh(); if (!panel) coach(); }
    }, 1000);
    setInterval(function () { Save.write(); }, 10000);
    document.addEventListener('visibilitychange', function () { if (document.hidden) { Save.write(); if (Scav.state) pause(); } });
  }

  return { init: init, toast: toast, scavHud: scavHud, scavTick: scavTick, lockChoice: lockChoice, loot: loot, backpack: backpack, pause: pause, confirmLeave: confirmLeave, run: run,
    get screen() { return screen; }, get panel() { return panel; }, showEvents: showEvents };
})();

window.addEventListener('load', UI.init);
