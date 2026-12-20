/* Placeholder pixel people, drawn in code (no image files).
   Each row below is the LEFT half of a 16 x 20 picture; the right half is mirrored.
   Letters: o outline, h hair, s skin, e eye, w white, b blush, m mouth,
            c clothes, l shoes, a accessory. Capital letter = darker shade. */
var Sprites = (function () {
  'use strict';
  var W = 16, H = 20;

  var BODY = { y: 2, rows: [
    '....oooo', '...ohhhh', '..ohhhhh', '.ohhhhhh', '.ohhhhhh', '.ohhhshh',
    '.ohhssss', '.ohseess', '.ohsewss', '.ohbeess', '..ohsssm', '...ooooo',
    '...occcc', '..osCccc', '..oocccc', '...oCCCC', '...ollo.', '...oooo.'
  ] };

  var PARTS = {
    horns:  { y: 0, rows: ['..a.....', '.oaa....', '..oaa...', '...oa...'] },
    ears:   { y: 0, rows: ['..oo....', '.ohao...', '.ohaao..', '.ohhao..'] },
    cap:    { y: 0, rows: ['...ooooo', '..oaaaaa', '.oaawwaa', 'oaaaaaaw', 'oawaaaaa', 'oAAAAAAA', '.ooooooo'] },
    bubble: { y: 0, rows: ['......oo', '.....ohw', '.....ohh'] },
    bone:   { y: 4, rows: ['...w..w.', '...wwww.', '...w..w.'] },
    flames: { y: 1, rows: ['a.......', 'aa......', 'Aa......', '.A......'] },
    crown:  { y: 0, rows: ['....a..a', '....aa.a', '....aaaa', '....AAAA'] },
    snakes: { y: 1, rows: ['.aa.....', 'a.a.....', '.aa.....', 'a.......', 'aa......', '.a......', 'a.......'] },
    wings:  { y: 11, behind: true, rows: ['a.......', 'aa......', 'aaa.....', 'aaaa....', 'a.a.....'] },
    fins:   { y: 7, rows: ['a.......', 'aa......', 'aa......', 'a.......'] },
    horn:   { y: 0, rows: ['.......a', '......aa', '.....oaa', '.....oaa'] },
    longhair: { y: 12, rows: ['.oh.....', '.ohh....', '.ohh....', '.oho....', '..o.....'] },
    stitches: { y: 6, rows: ['....a...', '...aaa..', '....a...'] },
    helmet: { y: 0, rows: ['......pp', '......pp', '....oooo', '...oaaaa', '..oaaaaa', '.oaaaaaa', '.oaaaaaa', '.oAAAAAA', '.oaA....', '.oaA....'] },
    hat:    { y: 0, rows: ['.......o', '......oa', '.....oaa', '....oaaa', '...oaaaa', '...oAAAA', 'oooaaaaa', '.ooooooo'] },
    hood:   { y: 2, rows: ['....oooo', '...oaaaa', '..oaaaaa', '.oaaaaaa', '.oaaaaaa', '.oaaAAAA', '.oaA....', '.oaA....', '.oaA....', '.oaA....', '..oA....'] },
    veil:   { y: 2, rows: ['....oooo', '...oaaaa', '..oaaaap', '.oaaaapp', '.oaaaaap', '.oaaaaaa', '.oaa....', '.oaa....', '.oaa....', '.oaa....', '.oaa....', '.oaao...'] },
    headband: { y: 7, rows: ['.oaaaaaa', 'aoAAAAAA', 'a.......'] },
    mask:   { y: 11, rows: ['...a..aa', '...aaaaa'] },
    feather:{ y: 1, rows: ['.p....oo', '.pp.ooaa', '..poaaaa', '.oaaaaaa', 'oAAAAAAA', '.ooooooo'] },
    sprout: { y: 0, rows: ['....oooo', '...oaaao', '....oaAa', '.....ooA'] },
    petals: { y: 5, rows: ['pp......', 'pap.....', 'pp......'] },
    cracks: { y: 4, rows: ['...A....', '...AA...', '..A.....', '........', '.A......'] },
    rocks:  { y: 0, rows: ['........', '..oo....', '.oaao.oo', '.oaAAoaa'] },
    whiskers: { y: 10, rows: ['aa......', '........', 'aa......'] },
    antennae: { y: 0, rows: ['..aa....', '..aa....', '...o....'] },
    stripes: { y: 14, rows: ['...aaaaa', '........', '...aaaaa'] },
    wraps:  { y: 2, rows: ['....oooo', '...owwww', '..oaaaww', '.owwwaaa', '.oaawwww', '.owwaaaa', '.oww....', '.oaa....'] },
    nubs:   { y: 0, rows: ['...o....', '..oao...', '..oaao..', '...oao..'] },
    tail:   { y: 12, behind: true, rows: ['aa......', '.a......', '.aa.....', '..aa....'] },
    tentacles: { y: 11, behind: true, rows: ['.aa.....', 'a.aa....', 'aa.a....', '.aaa....', 'a.aa....', 'aa......'] },
    chefhat: { y: 0, rows: ['..oowwww', '.owwwwww', '.owwwwww', '..owwwww', '..oaaaaa', '..oooooo'] },
    jester: { y: 0, rows: ['pp......', 'oaao....', '.oaaoopp', '.oaaaapp', '..oaaapp', '..oooooo'] },
    crest:  { y: 0, rows: ['.....ppp', '....pppp', '...opppp', '..oaaaaa', '.oaaaaaa', '.oaAAAAA', '.oaA....', '.oaA....', '.oaaA...'] },
    wig:    { y: 2, rows: ['....oooo', '..oowwww', '.owwwwww', '.owwAAww', '.owwwwww', '.owww...', '.oaa....', '.oww....', '.oaa....', '.oww....', '.oaa....', '.oww....', '..oo....'] },
    antlers: { y: 0, rows: ['a.a.....', 'aaa.a...', '..aaa...', '...aa...'] },
    beard:  { y: 11, rows: ['...AA...', '...AAAAA', '....AAAA', '.....AAA'] },
    goggles: { y: 5, rows: ['.oaaaaaa', '.oawwaaa', '.oawwAAA'] },
    tie:    { y: 13, rows: ['.....www', '......wp', '.......p', '.......p'] }
  };

  var LOOKS = {
    gloop:  { hair: '#6fd9a8', skin: '#c9f7dd', eye: '#1f6b55', cloth: '#4bb58a', acc: '#9ff0cb', parts: ['longhair', 'bubble'] },
    rattle: { hair: '#8d93a8', skin: '#f5f1e4', eye: '#2b2b3d', cloth: '#4d5575', acc: '#ffffff', parts: ['bone'] },
    ember:  { hair: '#e8643c', skin: '#ffd9b8', eye: '#8a2b12', cloth: '#b23a48', acc: '#ffc857', parts: ['wings', 'horns'] },
    mossy:  { hair: '#c79a6b', skin: '#ffe6cc', eye: '#5b3a29', cloth: '#7aa35a', acc: '#d9534f', parts: ['cap'] },
    wisp:   { hair: '#dfe6ff', skin: '#f4f6ff', eye: '#5a63c9', cloth: '#aab4f0', acc: '#7fd4ff', parts: ['longhair', 'flames'] },
    fang:   { hair: '#7a6a5d', skin: '#f3c9a5', eye: '#d08a1d', cloth: '#3f6b7a', acc: '#f0b7a8', parts: ['ears'] },
    stitch: { hair: '#7b5ea7', skin: '#b9d8b0', eye: '#4b2e6b', cloth: '#a05a7c', acc: '#5d3a52', parts: ['longhair', 'stitches'] },
    coral:  { hair: '#ff8fa8', skin: '#ffe1d6', eye: '#1c7c8c', cloth: '#37b3b8', acc: '#7fe3df', parts: ['longhair', 'fins'] },
    vesper: { hair: '#3a3350', skin: '#f7e3e6', eye: '#c2213f', cloth: '#7a1f3d', acc: '#4c2a52', parts: ['wings'] },
    sylla:  { hair: '#4f9a4a', skin: '#e3efc2', eye: '#c79a14', cloth: '#5b4a8a', acc: '#86cf5f', parts: ['snakes', 'longhair'] },
    morrow: { hair: '#e9e4ff', skin: '#cfd6f2', eye: '#5d2fd0', cloth: '#352a66', acc: '#ffd257', parts: ['crown', 'longhair'] },
    volta:  { hair: '#4aa3ff', skin: '#ffd7c2', eye: '#173a8a', cloth: '#e0a32a', acc: '#fff2a8', parts: ['horn'] },
    nettle: { hair: '#8fce5a', skin: '#f1f7d4', eye: '#3d7a2a', cloth: '#5a9a4a', acc: '#5fb54a', plume: '#ff9ecb', parts: ['longhair', 'sprout', 'petals'] },
    pebble: { hair: '#9a94a0', skin: '#d6cfca', eye: '#e07b2e', cloth: '#6f6a78', acc: '#b8b2bd', parts: ['rocks', 'cracks'] },
    mitzi:  { hair: '#33304a', skin: '#f7dccb', eye: '#e8b21f', cloth: '#6a3f8f', acc: '#f29ab0', parts: ['ears', 'whiskers', 'tail'] },
    honey:  { hair: '#ffc93c', skin: '#fff0c9', eye: '#6b4212', cloth: '#f2b01e', acc: '#4a3520', parts: ['antennae', 'stripes'] },
    dusty:  { hair: '#d8c9a8', skin: '#cfe0c4', eye: '#2a8f7a', cloth: '#e8dcc0', acc: '#c9b78f', parts: ['wraps'] },
    tango:  { hair: '#4a1f33', skin: '#f08a7a', eye: '#ffe14a', cloth: '#3a2438', acc: '#ffd9a0', parts: ['nubs', 'tail'] },
    lumi:   { hair: '#f6efe0', skin: '#fff5e6', eye: '#6a5ac0', cloth: '#b8a6e0', acc: '#e8c98f', parts: ['wings', 'longhair', 'antennae'] },
    oona:   { hair: '#7a4fd0', skin: '#dcd0ff', eye: '#1f8fa8', cloth: '#3f2a80', acc: '#a678f0', parts: ['tentacles', 'longhair', 'cracks'] },

    knight: { hair: '#b98b4e', skin: '#ffdcc2', eye: '#2f4b8a', cloth: '#8fa0b8', acc: '#b9c6d8', plume: '#e0455a', parts: ['helmet'] },
    thief:  { hair: '#5a4632', skin: '#f2cba8', eye: '#3a3a3a', cloth: '#4b5d4a', acc: '#5f7a5c', parts: ['hood'] },
    mage:   { hair: '#f0e2b6', skin: '#ffe0cf', eye: '#5548b8', cloth: '#5f56c4', acc: '#6f66dc', parts: ['longhair', 'hat'] },
    cleric: { hair: '#f5c97a', skin: '#ffe4d1', eye: '#3f87a8', cloth: '#f1ede0', acc: '#fbfaf2', plume: '#e3b23c', parts: ['veil'] },
    archer: { hair: '#c96f3b', skin: '#ffd9bb', eye: '#2f6b3a', cloth: '#6a9a4f', acc: '#7db35c', plume: '#f3efe0', parts: ['feather'] },
    bard:   { hair: '#f2b84b', skin: '#ffe0c8', eye: '#7a3f8f', cloth: '#b04fa0', acc: '#d16bc0', plume: '#ffe28a', parts: ['longhair', 'feather'] },
    monk:   { hair: '#3b2b2b', skin: '#e8b88f', eye: '#5a2d16', cloth: '#e07b2e', acc: '#ffcf5a', parts: ['headband'] },
    hexer:  { hair: '#9fd08a', skin: '#dff0c8', eye: '#8a2fb0', cloth: '#4a2f63', acc: '#5c3a7d', parts: ['longhair', 'hat'] },
    ninja:  { hair: '#2f3350', skin: '#f0cba8', eye: '#b3202f', cloth: '#2b2f4a', acc: '#3c4270', parts: ['hood', 'mask'] },
    paladin:{ hair: '#f5d98a', skin: '#ffe0c8', eye: '#3f6fc0', cloth: '#f0e6c0', acc: '#f4e3a0', plume: '#ffffff', parts: ['helmet'] },
    frost:  { hair: '#bfe8ff', skin: '#eef7ff', eye: '#2a6fc0', cloth: '#5aa6dc', acc: '#8fd6f7', parts: ['longhair', 'hat'] },
    cook:   { hair: '#a0603a', skin: '#ffdcc2', eye: '#4a3020', cloth: '#f4f1ea', acc: '#e0605a', parts: ['chefhat'] },
    juggler:{ hair: '#e86a3a', skin: '#fff0e6', eye: '#3a7ad0', cloth: '#d04a7a', acc: '#5a6fd8', plume: '#ffd257', parts: ['jester'] },
    gladiator:{ hair: '#6a4630', skin: '#e0a880', eye: '#5a2d16', cloth: '#a0522d', acc: '#d8a84a', plume: '#c23a3a', parts: ['crest'] },
    lawyer: { hair: '#4a3a3a', skin: '#ffe0cf', eye: '#2a2a4a', cloth: '#3a3f55', acc: '#d8dbe6', plume: '#d0384a', parts: ['wig', 'tie'] },
    druid:  { hair: '#8a6a44', skin: '#eec7a6', eye: '#3d7a2a', cloth: '#5f7a3a', acc: '#b08a5a', parts: ['longhair', 'antlers'] },
    barbarian:{ hair: '#d06a2a', skin: '#f0b890', eye: '#2a5a8a', cloth: '#7a4a2a', acc: '#e07a34', parts: ['horns', 'beard'] },
    timekeeper:{ hair: '#c8ccd8', skin: '#ffe0c8', eye: '#8a5a1a', cloth: '#7a5a3a', acc: '#d8a84a', parts: ['goggles'] },
    chef:   { hair: '#3a2a2a', skin: '#f7c9a8', eye: '#c22a2a', cloth: '#7aa83a', acc: '#8fd04a', parts: ['chefhat', 'stripes', 'tail'] },
    judge:  { hair: '#e8e8f0', skin: '#f2cbb0', eye: '#5a3a3a', cloth: '#8a2438', acc: '#b9a6d8', plume: '#ffd257', parts: ['wig', 'tie', 'beard'] },
    trophy: { hair: '#f2c04a', skin: '#ffe6c8', eye: '#7a3fb0', cloth: '#8a4fd0', acc: '#ffd257', parts: ['wings', 'crown', 'beard'] },
    bulwark:{ hair: '#4a4a55', skin: '#eec7a6', eye: '#a03030', cloth: '#6b3038', acc: '#8a8f9c', plume: '#c23a3a', parts: ['helmet', 'horns'] },
    dazzle: { hair: '#ff9ecb', skin: '#ffe6dc', eye: '#b0348a', cloth: '#e05aa8', acc: '#ffe07a', parts: ['wings', 'longhair', 'crown'] },
    boom:   { hair: '#f2f2f2', skin: '#ffd9bb', eye: '#2f6b5a', cloth: '#3f8f6a', acc: '#ff8a3c', parts: ['flames', 'headband'] },
    boss:   { hair: '#ffd257', skin: '#ffdcc2', eye: '#1e56c9', cloth: '#d8b13a', acc: '#f7dc7a', plume: '#3f7be0', parts: ['wings', 'helmet'] }
  };

  // Left half of the 24 x 20 tower. a stone, A dark stone, y window light, d door.
  var TOWER = [
    '...oooo.oooo', '...oaao.oaaa', '...oaaooaaaa', '...oaaaaaaaa', '...oAAAAAAAA', '....oaaaaaaa', '....oaaaaaoo',
    '....oaaAaoyy', '....oaaaaoyy', '....oaaaaaoo', '....oaAaaaaa', '....oaaaaaaa', '....oaaaaAaa', '...ooaaaaaaa',
    '...oaaaaoooo', '...oaaAaoddd', '...oaaaaoddd', '..ooaaaaoddd', '..oaaaaaodyd', '..oAAAAAoddd'
  ];
  function tower() {
    if (cache.tower) return cache.tower;
    var cv = document.createElement('canvas'), col = { o: '#2a2036', a: '#9a8fc0', A: '#776ba0', y: '#ffd257', d: '#7a4b34' };
    cv.width = 24; cv.height = 20;
    var ctx = cv.getContext('2d');
    TOWER.forEach(function (row, y) {
      for (var x = 0; x < 12; x++) if (col[row[x]]) {
        ctx.fillStyle = col[row[x]];
        ctx.fillRect(x, y, 1, 1);
        ctx.fillRect(23 - x, y, 1, 1);
      }
    });
    return (cache.tower = cv.toDataURL());
  }

  var cache = {};

  function darker(hex) {
    var n = parseInt(hex.slice(1), 16);
    var f = function (v) { return Math.round(v * 0.74); };
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }

  function paint(ctx, part, colours) {
    part.rows.forEach(function (row, y) {
      for (var x = 0; x < 8; x++) {
        var c = colours[row[x]];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(x, part.y + y, 1, 1);
        ctx.fillRect(W - 1 - x, part.y + y, 1, 1);
      }
    });
  }

  // Returns a picture address for an <img>. skin = optional replacement colours.
  function url(id, skin) {
    var key = id + (skin ? ':' + skin.id : '');
    if (cache[key]) return cache[key];
    var k = Object.assign({}, LOOKS[id] || LOOKS.knight, skin ? skin.look : null);
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var col = {
      o: '#2a2036', h: k.hair, H: darker(k.hair), s: k.skin, e: k.eye, w: '#ffffff',
      b: '#f59aa5', m: '#a8485a', c: k.cloth, C: darker(k.cloth), l: darker(k.cloth),
      a: k.acc, A: darker(k.acc), p: k.plume || k.acc
    };
    k.parts.forEach(function (p) { if (PARTS[p].behind) paint(ctx, PARTS[p], col); });
    paint(ctx, BODY, col);
    k.parts.forEach(function (p) { if (!PARTS[p].behind) paint(ctx, PARTS[p], col); });
    cache[key] = cv.toDataURL();
    return cache[key];
  }

  return { url: url, tower: tower };
})();
