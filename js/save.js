/* All saving and loading. The whole save is one JSON object.
   Cloud save could be added later by changing only read() and write(). */
var Save = (function () {
  'use strict';
  var KEY = 'not-today-heroes-save';
  var blocked = false;

  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function write(key, text) { try { localStorage.setItem(key, text); return true; } catch (e) { return false; } }

  // Adds anything missing from an older save, without touching what is there.
  // A value of the wrong kind (or a broken number) is replaced by the default.
  function fill(saved, fresh) {
    Object.keys(fresh).forEach(function (k) {
      var f = fresh[k], s = saved[k];
      if (s === undefined || s === null) { if (f !== null) saved[k] = f; return; }
      if (f === null) return;
      if (Array.isArray(f) !== Array.isArray(s) || typeof f !== typeof s) { saved[k] = f; return; }
      if (typeof f === 'number' && !isFinite(s)) { saved[k] = f; return; }
      if (typeof f === 'object' && !Array.isArray(f) && k !== 'roster' && k !== 'album') fill(s, f);
    });
    return saved;
  }

  function upgrade(saved, now) {
    // When the save format changes, convert old versions here, one step at a time:
    // if (saved.version === 1) { ...; saved.version = 2; }
    var state = fill(saved, Game.newState(now));
    var known = CFG.characters, run = state.run;
    Object.keys(run.roster).forEach(function (id) { if (!known[id]) delete run.roster[id]; });
    Object.keys(run.roster).forEach(function (id) {
      var m = run.roster[id];
      m.copies = Math.max(1, m.copies || 1);
      m.hp = m.hp >= 0 && m.hp <= 1 ? m.hp : 1;
      m.out = m.out > 0 ? m.out : 0;
      if (!CFG.weapons[m.weapon]) m.weapon = null;
    });
    // Forget anything that no longer exists in config.js, so old saves never crash.
    Object.keys(run.weapons).forEach(function (id) { if (!CFG.weapons[id]) delete run.weapons[id]; });
    Object.keys(run.items).forEach(function (id) { if (!CFG.items[id]) delete run.items[id]; });
    Object.keys(run.boosts).forEach(function (id) { if (!CFG.boosts[id]) delete run.boosts[id]; });
    if (!CFG.artifacts[run.artifact]) run.artifact = null;
    run.offers = run.offers.filter(function (id) { return CFG.artifacts[id]; });
    if (run.today && !(run.today.type === 'battle' || (run.today.type === 'event' && CFG.events[run.today.id]) || (run.today.type === 'shop' && Array.isArray(run.today.stock)))) run.today = null;
    CFG.start.team.forEach(function (id) { if (!run.roster[id]) run.roster[id] = { copies: 1, hp: 1, weapon: null, out: 0 }; });
    run.team = run.team.filter(function (id, i) { return run.roster[id] && run.team.indexOf(id) === i; }).slice(0, CFG.teamSize);
    if (!run.team.length) run.team = CFG.start.team.slice();
    ['souls', 'gems'].forEach(function (k) { state[k] = Math.max(0, state[k]); });
    run.gold = Math.max(0, run.gold);
    return state;
  }

  function parse(text, now) {
    if (!text) return null;
    try {
      var data = JSON.parse(text);
      if (!data || typeof data !== 'object' || !data.run || !data.version) return null;
      return upgrade(data, now);
    } catch (e) { return null; }
  }

  // Returns { state, problem }. A save that cannot be read is kept aside, never thrown away.
  function load(now) {
    var text = read(KEY), state = parse(text, now);
    if (state) return { state: state, problem: '' };
    if (text) {
      write(KEY + '-broken', text);
      state = parse(read(KEY + '-backup'), now);
      if (state) return { state: state, problem: 'Your last save was damaged, so an earlier backup was loaded.' };
      return { state: Game.newState(now), problem: 'Your save could not be read. A copy has been kept, and a new game was started.' };
    }
    return { state: Game.newState(now), problem: '' };
  }

  function store() {
    if (blocked || !Game.state) return false;
    return write(KEY, JSON.stringify(Game.state));
  }
  function backup() { if (!blocked && Game.state) write(KEY + '-backup', JSON.stringify(Game.state)); }
  function erase() {
    blocked = true;      // stops the closing page from saving the old game again
    try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '-backup'); } catch (e) { /* nothing to erase */ }
  }

  return { load: load, store: store, backup: backup, erase: erase, parse: parse, KEY: KEY };
})();
