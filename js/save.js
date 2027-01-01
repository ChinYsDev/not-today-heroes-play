/* Saving and loading. The whole save is one JSON object with a version number.
   All other files read and change the save only through Save.data. */
var Save = (function () {
  // With ?try in the address the game keeps a separate save, for trying out the daily buildings (Game.tryNext)
  var trying = typeof location !== 'undefined' && /[?&]try\b/.test(location.search || '');
  var KEY = trying ? 'saltrust.try' : 'saltrust.save';
  var data = null;

  function fresh(now) {
    var d = {
      version: CFG.saveVersion,
      createdAt: now,
      lastSeen: now,
      lastDayKey: dayKey(now),
      stamina: CFG.stamina.max,
      staminaAt: now,
      store: {},
      facilities: {},
      fixed: {},             // broken areas that have been repaired
      opened: {},            // rooms opened by exploring that the player has been told about
      crew: [],
      candidate: null,
      recruited: [],
      areas: {},
      trip: null,
      seenHelp: {},
      goal: 0,
      tut: { base: 0, trip: 0 },
      settings: { vol: 7, vibrate: true, big: false, lefty: false },
      stats: { trips: 0, home: 0, fails: 0, from: {} }
    };
    Object.keys(CFG.items).forEach(function (k) { d.store[k] = CFG.start.store[k] || 0; });
    Object.keys(CFG.facilities).forEach(function (k) { d.facilities[k] = { level: 1, stored: 0, progress: 0 }; });
    CFG.start.crew.forEach(function (id) { d.crew.push(newSurvivor(id)); });
    return d;
  }

  function newSurvivor(id) {
    var s = CFG.survivors[id];
    return { id: id, hp: CFG.health.max, hungry: false, thirsty: false };
  }

  // Fills in anything an older save is missing, so old saves always load.
  function upgrade(d, now) {
    var f = fresh(now);
    // Saves from before areas could be broken: what they already used stays usable. One goal was added near the start of the list.
    if (!d.fixed || typeof d.fixed !== 'object') {
      d.fixed = { bench: true, lookout: true };
      if (d.goal >= 1) d.goal++;
    }
    // Before version 2 the three first machines always worked, and there was no hint left to give about collecting
    if (!(d.version >= 2)) {
      d.fixed.rain = d.fixed.net = d.fixed.hook = true;
      d.opened = { stores: true, keeps: true };
      if (!d.seenHelp || typeof d.seenHelp !== 'object') d.seenHelp = {};
      d.seenHelp.collect = true;
    }
    if (!d.opened || typeof d.opened !== 'object') d.opened = {};
    Object.keys(d.fixed).forEach(function (k) { if (!CFG.repairs[k] || !d.fixed[k]) delete d.fixed[k]; });
    Object.keys(f).forEach(function (k) { if (d[k] === undefined || d[k] === null && f[k] !== null) d[k] = f[k]; });
    Object.keys(CFG.items).forEach(function (k) { if (typeof d.store[k] !== 'number' || !isFinite(d.store[k]) || d.store[k] < 0) d.store[k] = 0; });
    Object.keys(CFG.facilities).forEach(function (k) {
      var fa = d.facilities[k];
      if (!fa || typeof fa !== 'object') fa = d.facilities[k] = { level: 1, stored: 0, progress: 0 };
      fa.level = clampInt(fa.level, 1, CFG.facilityLevels.max);
      fa.stored = clampNum(fa.stored, 0, 1e6);
      fa.progress = clampNum(fa.progress, 0, 1e12);
    });
    if (!Array.isArray(d.crew)) d.crew = f.crew;
    d.crew = d.crew.filter(function (s) { return s && CFG.survivors[s.id]; });
    if (!d.crew.length) d.crew = f.crew;
    d.crew.forEach(function (s) { s.hp = clampNum(s.hp, 0, CFG.health.max); s.hungry = !!s.hungry; s.thirsty = !!s.thirsty; });
    d.stamina = clampInt(d.stamina, 0, CFG.stamina.max + (d.fixed.engine ? CFG.areaBonus.engineStamina : 0));
    ['createdAt', 'lastSeen', 'staminaAt'].forEach(function (k) { if (typeof d[k] !== 'number' || !isFinite(d[k])) d[k] = now; });
    if (typeof d.lastDayKey !== 'string') d.lastDayKey = dayKey(now);
    if (typeof d.areas !== 'object' || Array.isArray(d.areas)) d.areas = {};
    if (!Array.isArray(d.recruited)) d.recruited = [];
    if (typeof d.seenHelp !== 'object') d.seenHelp = {};
    if (typeof d.stats !== 'object') d.stats = f.stats;
    if (!d.stats.from || typeof d.stats.from !== 'object') d.stats.from = {};
    d.goal = clampInt(d.goal, 0, CFG.goals.length);
    if (!d.tut || typeof d.tut !== 'object') d.tut = f.tut;
    d.tut.base = clampInt(d.tut.base, 0, 99); d.tut.trip = clampInt(d.tut.trip, 0, 99);
    if (!d.settings || typeof d.settings !== 'object') d.settings = f.settings;
    d.settings.vol = clampInt(d.settings.vol === undefined ? 7 : d.settings.vol, 0, 10);
    d.settings.vibrate = d.settings.vibrate !== false; d.settings.big = !!d.settings.big; d.settings.lefty = !!d.settings.lefty;
    d.version = CFG.saveVersion;
    return d;
  }

  function clampNum(v, lo, hi) { v = Number(v); if (!isFinite(v)) v = lo; return Math.max(lo, Math.min(hi, v)); }
  function clampInt(v, lo, hi) { return Math.round(clampNum(v, lo, hi)); }

  function dayKey(t) {
    var d = new Date(t);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function load(now) {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var d = JSON.parse(raw);
        if (d && typeof d === 'object') { data = upgrade(d, now); return { data: data, isNew: false }; }
      } catch (e) {
        try { localStorage.setItem(KEY + '.broken', raw); } catch (e2) {}
      }
    }
    data = fresh(now);
    return { data: data, isNew: true };
  }

  function write() {
    if (!data) return false;
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
  }

  function erase() {
    var keep = data && data.settings;
    try { localStorage.removeItem(KEY); } catch (e) {}
    data = fresh(Date.now());
    if (keep) data.settings = keep;
    write();
    return data;
  }

  return {
    trying: trying, load: load, write: write, erase: erase, dayKey: dayKey, newSurvivor: newSurvivor,
    get data() { return data; }, set data(v) { data = v; }
  };
})();
