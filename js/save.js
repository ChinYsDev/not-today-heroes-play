/* Saving and loading. The whole save is one JSON object with a version number.
   All other files read and change the save only through Save.data. */
var Save = (function () {
  var KEY = 'saltrust.save';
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
      crew: [],
      candidate: null,
      recruited: [],
      areas: {},
      trip: null,
      seenHelp: {},
      stats: { trips: 0, home: 0, fails: 0 }
    };
    Object.keys(CFG.items).forEach(function (k) { d.store[k] = CFG.start.store[k] || 0; });
    Object.keys(CFG.facilities).forEach(function (k) { d.facilities[k] = { level: 1, stored: (CFG.start.stored && CFG.start.stored[k]) || 0, progress: 0 }; });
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
    d.stamina = clampInt(d.stamina, 0, CFG.stamina.max);
    ['createdAt', 'lastSeen', 'staminaAt'].forEach(function (k) { if (typeof d[k] !== 'number' || !isFinite(d[k])) d[k] = now; });
    if (typeof d.lastDayKey !== 'string') d.lastDayKey = dayKey(now);
    if (typeof d.areas !== 'object' || Array.isArray(d.areas)) d.areas = {};
    if (!Array.isArray(d.recruited)) d.recruited = [];
    if (typeof d.seenHelp !== 'object') d.seenHelp = {};
    if (typeof d.stats !== 'object') d.stats = f.stats;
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
    try { localStorage.removeItem(KEY); } catch (e) {}
    data = fresh(Date.now());
    write();
    return data;
  }

  return {
    load: load, write: write, erase: erase, dayKey: dayKey, newSurvivor: newSurvivor,
    get data() { return data; }, set data(v) { data = v; }
  };
})();
