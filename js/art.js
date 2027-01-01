/* Placeholder drawings of rooms, furniture, people and animals. Only drawing, no game rules.
   Real art replaces this in Phase 5. y is always the floor line; s is the size (1 = a person about 38 pixels tall). */
var Art = (function () {
  function box(c, x, y, w, h, fill, line) {
    c.fillStyle = fill; c.fillRect(x, y, w, h);
    if (line) { c.strokeStyle = line; c.lineWidth = 1.5; c.strokeRect(x, y, w, h); }
  }
  function limb(c, x1, y1, x2, y2, w, col) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.lineCap = 'butt';
  }

  // ---------- Rooms ----------
  var WALLS = [['#6b5f50', '#4a4137'], ['#56625f', '#3b4543'], ['#6a5650', '#463833'], ['#5d5f4d', '#403f34'], ['#5a5866', '#3d3b47']];
  function room(c, x0, y0, x1, y1, seed, s) {
    var w = x1 - x0, h = y1 - y0, pal = WALLS[seed % WALLS.length], i;
    var g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]);
    c.fillStyle = g; c.fillRect(x0, y0, w, h);
    // wallpaper stripes or bricks
    c.fillStyle = 'rgba(255,240,210,0.035)';
    if (seed % 2) for (i = x0 + 6; i < x1; i += 18 * s) c.fillRect(i, y0, 7 * s, h);
    else for (i = 0; i < 5; i++) for (var k = 0; k < 3; k++) c.fillRect(x0 + ((seed * 71 + i * 47 + k * 29) % 100) / 100 * (w - 24 * s), y0 + h * (0.1 + i * 0.13), 20 * s, 6 * s);
    // peeling patches and damp
    c.fillStyle = 'rgba(20,16,12,0.16)';
    for (i = 0; i < 4; i++) {
      var px = x0 + ((seed * 37 + i * 61) % 100) / 100 * w, pr = (10 + (seed * 13 + i * 7) % 16) * s;
      c.beginPath(); c.ellipse(Math.min(x1 - pr, Math.max(x0 + pr, px)), y0 + pr * 0.4, pr, pr * 0.7, 0, 0, 7); c.fill();
    }
    // wooden panel along the bottom
    c.fillStyle = 'rgba(30,22,16,0.35)'; c.fillRect(x0, y1 - h * 0.24, w, h * 0.24);
    c.fillStyle = 'rgba(255,235,200,0.07)'; c.fillRect(x0, y1 - h * 0.24, w, 2 * s);
    c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 1; c.beginPath();
    for (i = x0 + 16 * s; i < x1; i += 16 * s) { c.moveTo(i, y1 - h * 0.23); c.lineTo(i, y1); }
    c.stroke();
    var mid = x0 + w * (0.42 + (seed % 3) * 0.08);
    if (seed % 2 === 0 && w > 80 * s) {
      // a boarded window with moonlight
      var ww = 34 * s, wh = 28 * s, wy = y0 + h * 0.2;
      box(c, mid - ww / 2, wy, ww, wh, '#2d404b', '#241d17');
      c.fillStyle = 'rgba(150,185,205,0.18)'; c.beginPath(); c.moveTo(mid - ww / 2, wy + wh); c.lineTo(mid + ww / 2, wy + wh); c.lineTo(mid + ww * 0.95, y1); c.lineTo(mid - ww * 0.35, y1); c.fill();
      c.save(); c.translate(mid, wy + wh / 2); c.rotate(-0.16); box(c, -ww * 0.62, -3 * s, ww * 1.24, 6 * s, '#5d4830', '#241d17'); c.restore();
    } else if (w > 60 * s) {
      // a crooked picture and a hanging lamp
      c.save(); c.translate(mid, y0 + h * 0.34); c.rotate(0.1); box(c, -10 * s, -7 * s, 20 * s, 14 * s, '#4a5a55', '#2a1f15'); c.restore();
    }
    var lx = x0 + w * 0.76;
    c.strokeStyle = '#1d1915'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(lx, y0); c.lineTo(lx, y0 + h * 0.13); c.stroke();
    c.fillStyle = '#2f2a24'; c.beginPath(); c.moveTo(lx - 7 * s, y0 + h * 0.17); c.lineTo(lx + 7 * s, y0 + h * 0.17); c.lineTo(lx + 2 * s, y0 + h * 0.12); c.lineTo(lx - 2 * s, y0 + h * 0.12); c.fill();
    // rubble on the floor
    c.fillStyle = 'rgba(25,20,16,0.55)';
    for (i = 0; i < 6; i++) c.fillRect(x0 + ((seed * 53 + i * 31) % 97) / 100 * w, y1 - (5 + i % 3) * s, (4 + i % 4 * 2) * s, 3 * s);
  }

  // ---------- Furniture ----------
  // Which drawing each object uses
  var LOOK = {
    crate: 'crate', dockcrate: 'crate', baycrate: 'crate', stock: 'crate', roofcrates: 'crate',
    cupboard: 'drawers', drawers: 'drawers', desk: 'desk', officedesk: 'desk', counter: 'desk', flatkitchen: 'drawers',
    fridge: 'fridge', shelf: 'shelf', shelves: 'shelf', toolbox: 'toolbox', walktools: 'toolbox', chest: 'chest', baybin: 'bin',
    bathcab: 'cabinet', cabinet: 'cabinet', cashbox: 'safe', safe: 'safe', files: 'drawers', locker: 'locker', foreman: 'locker', den: 'bag', pack: 'bag',
    fyluggage: 'chest', fytruck: 'crate', fytools: 'toolbox', fylocker: 'locker', fydrawers: 'drawers', fycase: 'chest', fybar: 'desk', fystores: 'drawers', fypurser: 'safe',
    lhnets: 'bag', lhtools: 'toolbox', lhcoal: 'bin', lhtins: 'shelf', lhstove: 'drawers', lhchest: 'chest', lhradio: 'desk', lhlocker: 'locker', lhsignal: 'chest',
    chtrunk: 'chest', chdesk: 'desk', chfiles: 'drawers', chbags: 'bag', chbureau: 'desk', chcabinet: 'cabinet', chevidence: 'locker', chsacks: 'bag', chseized: 'crate', chstrong: 'safe', chmap: 'chest', chcaptain: 'locker'
  };
  // How tall each drawing is, so labels can sit above it
  var TALL = { crate: 24, drawers: 30, desk: 22, fridge: 40, shelf: 42, toolbox: 13, chest: 18, bin: 24, cabinet: 22, safe: 22, locker: 42, bag: 11 };
  function look(def) { return def.draw || LOOK[def.id] || (String(def.id).indexOf('body') === 0 ? 'bag' : 'crate'); }
  function height(def, s) { return def.type === 'hide' ? 46 * s : TALL[look(def)] * s; }
  function furniture(c, def, x, y, s, open) {
    var k = look(def), h = TALL[k] * s, L = '#211912', wood = '#7b5c3b', dark = '#4f3a25', metal = '#6c757a', i;
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y, 17 * s, 3 * s, 0, 0, 7); c.fill();
    if (k === 'crate') {
      box(c, x - 13 * s, y - h, 26 * s, h, wood, L);
      c.strokeStyle = dark; c.lineWidth = 2.5 * s; c.beginPath(); c.moveTo(x - 11 * s, y - h + 3 * s); c.lineTo(x + 11 * s, y - 3 * s); c.moveTo(x - 13 * s, y - h / 2); c.lineTo(x + 13 * s, y - h / 2); c.stroke();
      if (open) { c.save(); c.translate(x - 13 * s, y - h); c.rotate(-0.35); box(c, 0, -3 * s, 26 * s, 3 * s, '#8d6b46', L); c.restore(); }
    } else if (k === 'drawers') {
      box(c, x - 14 * s, y - h, 28 * s, h, wood, L);
      for (i = 0; i < 3; i++) { var o = open ? (i % 2 ? 2 : 4) * s : 0; box(c, x - 12 * s - o, y - h + (2 + i * 9) * s, 24 * s + o, 8 * s, open ? '#5e452c' : '#8a6843', L); c.fillStyle = '#d8b878'; c.fillRect(x - 2 * s - o, y - h + (5 + i * 9) * s, 4 * s, 1.5 * s); }
    } else if (k === 'desk') {
      box(c, x - 19 * s, y - h, 38 * s, 4 * s, '#8a6843', L); box(c, x - 17 * s, y - h + 4 * s, 12 * s, h - 4 * s, wood, L); box(c, x + 13 * s, y - h + 4 * s, 4 * s, h - 4 * s, wood, L);
      c.fillStyle = '#cfc4a8'; c.fillRect(x + 2 * s, y - h - 2 * s, 9 * s, 2 * s);
      if (open) box(c, x - 21 * s, y - h + 7 * s, 14 * s, 5 * s, '#5e452c', L);
    } else if (k === 'fridge') {
      box(c, x - 11 * s, y - h, 22 * s, h, '#a9aa9c', L); c.fillStyle = 'rgba(120,70,30,0.45)'; c.fillRect(x - 10 * s, y - 9 * s, 9 * s, 8 * s);
      c.strokeStyle = L; c.beginPath(); c.moveTo(x - 11 * s, y - h * 0.62); c.lineTo(x + 11 * s, y - h * 0.62); c.stroke(); c.fillStyle = '#555'; c.fillRect(x + 6 * s, y - h * 0.55, 2 * s, 8 * s);
      if (open) box(c, x + 11 * s, y - h * 0.62, 5 * s, h * 0.62, '#8d8e82', L);
    } else if (k === 'shelf') {
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x - 18 * s, y - h, 36 * s, h);
      box(c, x - 19 * s, y - h, 3 * s, h, dark, L); box(c, x + 16 * s, y - h, 3 * s, h, dark, L);
      for (i = 0; i < 4; i++) { var sy = y - h + (2 + i * 12.5) * s; c.fillStyle = wood; c.fillRect(x - 17 * s, sy, 34 * s, 2.5 * s); if (i && !(open && i === 2)) { c.fillStyle = ['', '#8c4a3a', '#50705f', '#8f7a48'][i]; c.fillRect(x - 12 * s, sy - 7 * s, 6 * s, 7 * s); c.fillStyle = '#7d7f78'; c.fillRect(x + (i * 3 - 3) * s, sy - 5 * s, 5 * s, 5 * s); } }
    } else if (k === 'toolbox') {
      box(c, x - 12 * s, y - 10 * s, 24 * s, 10 * s, '#96402f', L); c.strokeStyle = metal; c.lineWidth = 2 * s; c.beginPath(); c.arc(x, y - 10 * s, 5 * s, Math.PI, 0); c.stroke();
    } else if (k === 'chest') {
      box(c, x - 16 * s, y - 12 * s, 32 * s, 12 * s, wood, L); box(c, x - 16 * s, y - h - (open ? 5 * s : 0), 32 * s, 6 * s, '#8a6843', L); c.fillStyle = '#c9a44d'; c.fillRect(x - 2 * s, y - 13 * s, 4 * s, 5 * s);
    } else if (k === 'bin') {
      box(c, x - 9 * s, y - h, 18 * s, h, '#4f5d55', L); if (!open) box(c, x - 11 * s, y - h - 3 * s, 22 * s, 4 * s, '#62736a', L);
    } else if (k === 'cabinet') {
      var cy = y - 14 * s; c.fillStyle = metal; c.fillRect(x - 1 * s, cy, 2 * s, 14 * s); box(c, x - 11 * s, cy - 18 * s, 22 * s, 18 * s, '#c3c4b8', L); c.fillStyle = '#a8473b'; c.fillRect(x - 1.5 * s, cy - 14 * s, 3 * s, 10 * s); c.fillRect(x - 5 * s, cy - 10.5 * s, 10 * s, 3 * s);
      if (open) box(c, x + 11 * s, cy - 18 * s, 5 * s, 18 * s, '#9b9c92', L);
    } else if (k === 'safe') {
      box(c, x - 12 * s, y - h, 24 * s, h, '#454d52', L); box(c, x - 9 * s, y - h + 3 * s, 18 * s, h - 6 * s, open ? '#15181a' : '#59636a', L);
      if (!open) { c.strokeStyle = '#b9c0c3'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - h / 2, 4 * s, 0, 7); c.stroke(); }
    } else if (k === 'locker') {
      box(c, x - 10 * s, y - h, 20 * s, h, open ? '#22282b' : '#54666b', L);
      if (!open) { c.fillStyle = 'rgba(0,0,0,0.4)'; for (i = 0; i < 3; i++) c.fillRect(x - 5 * s, y - h + (5 + i * 3) * s, 10 * s, 1.2 * s); c.fillStyle = '#c9ccc8'; c.fillRect(x + 5 * s, y - h / 2, 2 * s, 5 * s); }
      else box(c, x + 10 * s, y - h, 5 * s, h, '#54666b', L);
    } else {
      c.fillStyle = '#5b4a37'; c.beginPath(); c.ellipse(x, y - 5 * s, 10 * s, 6 * s, 0, 0, 7); c.fill(); c.strokeStyle = L; c.lineWidth = 1.5; c.stroke();
    }
  }
  function hideSpot(c, x, y, s, inside, kind) {
    var h = 46 * s, i;
    if (kind === 'cloth') {           // a curtain or a sheet hanging from a rail
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x - 13 * s, y - h, 26 * s, h);
      for (i = 0; i < 6; i++) {
        if (inside && (i === 2 || i === 3)) continue;
        c.fillStyle = i % 2 ? '#5d3a35' : '#6f4740'; c.beginPath(); c.moveTo(x + (i * 4.6 - 13.8) * s, y - h); c.lineTo(x + (i * 4.6 - 9) * s, y - h);
        c.lineTo(x + (i * 4.6 - 8.6) * s, y - 1 * s); c.lineTo(x + (i * 4.6 - 14.4) * s, y - (1 + i % 2 * 2) * s); c.fill();
      }
      c.fillStyle = '#1b1612'; c.fillRect(x - 16 * s, y - h - 2 * s, 32 * s, 2.5 * s);
      return;
    }
    box(c, x - 13 * s, y - h, 26 * s, h, '#2b241e', '#15110e');
    if (!inside) { box(c, x - 12 * s, y - h + 2 * s, 11.5 * s, h - 3 * s, '#4a3b2c', '#15110e'); box(c, x + 0.5 * s, y - h + 2 * s, 11.5 * s, h - 3 * s, '#4a3b2c', '#15110e'); }
    else { box(c, x - 12 * s, y - h + 2 * s, 8 * s, h - 3 * s, '#4a3b2c', '#15110e'); box(c, x + 4 * s, y - h + 2 * s, 8 * s, h - 3 * s, '#4a3b2c', '#15110e'); }
  }

  // The outline on top of the building
  function roof(c, kind, x0, x1, y, s, now) {
    var w = x1 - x0, m = (x0 + x1) / 2, i;
    c.fillStyle = '#070b0d'; c.beginPath();
    if (kind === 'lamp') {            // a lighthouse: a dome with a light that turns slowly
      var on = 0.5 + 0.5 * Math.sin(now / 1400);
      c.moveTo(m - 40 * s, y); c.lineTo(m - 34 * s, y - 14 * s); c.lineTo(m + 34 * s, y - 14 * s); c.lineTo(m + 40 * s, y); c.fill();
      var g = c.createRadialGradient(m, y - 30 * s, 2 * s, m, y - 30 * s, 110 * s);
      g.addColorStop(0, 'rgba(255,214,140,' + (0.25 + 0.3 * on).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,214,140,0)');
      c.fillStyle = g; c.fillRect(m - 110 * s, y - 140 * s, 220 * s, 140 * s);
      c.fillStyle = 'rgba(255,220,150,' + (0.35 + 0.4 * on).toFixed(2) + ')'; c.fillRect(m - 22 * s, y - 46 * s, 44 * s, 32 * s);
      c.fillStyle = '#070b0d'; for (i = 0; i < 5; i++) c.fillRect(m - 23 * s + i * 11 * s, y - 46 * s, 2.5 * s, 32 * s);
      c.beginPath(); c.moveTo(m - 28 * s, y - 46 * s); c.quadraticCurveTo(m, y - 78 * s, m + 28 * s, y - 46 * s); c.fill();
      c.fillRect(m - 1.5 * s, y - 72 * s, 3 * s, 14 * s);
    } else if (kind === 'ship') {     // a stranded ferry: rails and a leaning funnel
      c.moveTo(x0 + w * 0.6, y); c.lineTo(x0 + w * 0.62, y - 50 * s); c.lineTo(x0 + w * 0.7, y - 46 * s); c.lineTo(x0 + w * 0.7, y); c.fill();
      c.fillStyle = '#5a2d25'; c.fillRect(x0 + w * 0.621, y - 38 * s, w * 0.076, 9 * s);
      c.strokeStyle = '#070b0d'; c.lineWidth = 2 * s; c.beginPath();
      for (i = 0; i <= 14; i++) { c.moveTo(x0 + w * i / 25, y); c.lineTo(x0 + w * i / 25, y - 15 * s); }
      c.moveTo(x0, y - 15 * s); c.lineTo(x0 + w * 0.56, y - 15 * s); c.moveTo(x0, y - 8 * s); c.lineTo(x0 + w * 0.56, y - 8 * s); c.stroke();
    } else if (kind === 'flat') {     // an office block: a parapet, a clock and a flagpole
      c.rect(x0 - 14 * s, y - 12 * s, w + 28 * s, 13 * s); c.fill();
      c.beginPath(); c.moveTo(m - 46 * s, y - 11 * s); c.lineTo(m, y - 40 * s); c.lineTo(m + 46 * s, y - 11 * s); c.fill();
      c.fillStyle = '#b9b08f'; c.beginPath(); c.arc(m, y - 21 * s, 7 * s, 0, 7); c.fill();
      c.strokeStyle = '#070b0d'; c.lineWidth = 1.5 * s; c.beginPath(); c.moveTo(m, y - 26 * s); c.lineTo(m, y - 21 * s); c.lineTo(m + 4 * s, y - 19 * s); c.stroke();
      c.lineWidth = 2.5 * s; c.beginPath(); c.moveTo(x0 + w * 0.12, y - 10 * s); c.lineTo(x0 + w * 0.12, y - 58 * s); c.stroke();
    } else {
      c.moveTo(x0 - 16 * s, y); c.lineTo(x0 + w * 0.12, y - 34 * s); c.lineTo(x0 + w * 0.86, y - 30 * s); c.lineTo(x1 + 16 * s, y); c.fill();
      c.fillRect(x0 + w * 0.7, y - 56 * s, 16 * s, 34 * s);
    }
  }

  // ---------- People ----------
  // o: { face, walk (counts up while moving), moving, run, climb, hurt, coat, pack, weapon, swing 0..1, wind 0..1, mask }
  function person(c, x, y, s, o) {
    var f = o.face || 1, sw = o.moving || o.climb ? Math.sin(o.walk * (o.run ? 15 : 10)) : 0;
    var lean = o.run && o.moving ? 3 * f * s : 0, bob = o.moving ? Math.abs(sw) * 1.2 * s : Math.sin(performance.now() / 500) * 0.4 * s;
    var coat = o.hurt ? '#e2604f' : o.coat, dark = '#231f1d', skin = o.hurt ? '#e2604f' : '#c79a76';
    var hip = y - 14 * s, sh = y - 27 * s + bob, stride = (o.run ? 8 : 5) * s;
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(x, y, 9 * s, 2.2 * s, 0, 0, 7); c.fill();
    if (o.climb) {
      limb(c, x - 2 * s, hip, x - 4 * s, y - (3 + 3 * sw) * s, 4 * s, dark); limb(c, x + 2 * s, hip, x + 4 * s, y - (3 - 3 * sw) * s, 4 * s, dark);
      limb(c, x - 4 * s, sh, x - 6 * s, sh - (7 + 4 * sw) * s, 3 * s, coat); limb(c, x + 4 * s, sh, x + 6 * s, sh - (7 - 4 * sw) * s, 3 * s, coat);
    } else {
      limb(c, x, hip, x - sw * stride, y - 1.5 * s - Math.max(0, sw) * 2 * s, 4.2 * s, '#1c1917');
      limb(c, x, hip, x + sw * stride, y - 1.5 * s - Math.max(0, -sw) * 2 * s, 4.2 * s, dark);
      limb(c, x + lean, sh + 2 * s, x + lean + sw * 5 * s, hip + 1 * s, 3 * s, '#2a2522');        // far arm
    }
    if (o.pack) { c.fillStyle = '#4c4232'; c.fillRect(x + lean - f * 9 * s - 2.5 * s, sh - 1 * s, 6 * s, 12 * s); }
    // coat
    c.fillStyle = coat; c.beginPath();
    c.moveTo(x + lean - 5 * s, sh - 2 * s); c.lineTo(x + lean + 5 * s, sh - 2 * s); c.lineTo(x + 6 * s, hip + 3 * s); c.lineTo(x - 6 * s, hip + 3 * s); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(x - 6 * s, hip - 2 * s, 12 * s, 2 * s);
    // head
    var hx = x + lean * 1.4 + f * 0.8 * s, hy = sh - 7 * s;
    c.fillStyle = skin; c.beginPath(); c.arc(hx, hy, 4.6 * s, 0, 7); c.fill();
    c.fillStyle = o.mask ? '#2c2a2d' : '#3a2c22';
    c.beginPath(); c.arc(hx, hy - 0.8 * s, 5 * s, Math.PI, 0); c.fill();                          // hair or hood
    c.fillRect(hx - f * 5 * s - (f < 0 ? 2.5 * s : 0), hy - 1 * s, 2.5 * s, 5 * s);
    if (o.mask) { c.fillStyle = '#7a3a30'; c.fillRect(hx - (f < 0 ? 4.6 : 0) * s, hy + 0.6 * s, 4.6 * s, 3 * s); }
    c.fillStyle = '#14100d'; c.fillRect(hx + f * 2 * s, hy - 0.5 * s, 1.4 * s, 1.4 * s);
    // near arm and weapon
    if (!o.climb) {
      var ang = 1.15 - sw * 0.35;                                                                 // hanging
      if (o.weapon === 'gun') ang = o.wind > 0 ? 0 : 0.7;
      if (o.wind > 0 && o.weapon !== 'gun') ang = 1.1 - 3.2 * Math.min(1, o.wind * 1.4);          // raised
      if (o.swing > 0) ang = o.weapon === 'gun' ? 0 : -1.4 + 2 * o.swing;
      var ax = x + lean + f * Math.cos(ang) * 10 * s, ay = sh + 1 * s + Math.sin(ang) * 10 * s;
      if (o.weapon && o.weapon !== 'none') {
        var len = { knife: 7, pipe: 15, crowbar: 15, axe: 16, gun: 8 }[o.weapon] || 8;
        var wa = o.weapon === 'gun' ? ang : ang - 0.5, ex = ax + f * Math.cos(wa) * len * s, ey = ay + Math.sin(wa) * len * s;
        limb(c, ax, ay, ex, ey, (o.weapon === 'gun' ? 3 : 2) * s, o.weapon === 'axe' ? '#7b5c3b' : '#9aa2a5');
        if (o.weapon === 'axe') {   // a wedge-shaped blade across the end of the handle
          var ux = (ex - ax) / len, uy = (ey - ay) / len, vx = -uy * f, vy = ux * f;
          var at = function (a, b) { return [ex + ux * a + vx * b, ey + uy * a + vy * b]; };
          c.fillStyle = '#a9b1b3'; c.beginPath();
          [at(1, -2), at(1.5, 1), at(3, 6), at(-5, 6), at(-3.5, 1), at(-3.5, -2)].forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
          c.fill();
          c.strokeStyle = '#b5483a'; c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(at(1.5, 1)[0], at(1.5, 1)[1]); c.lineTo(at(-3.5, 1)[0], at(-3.5, 1)[1]); c.stroke();
        }
      }
      limb(c, x + lean, sh + 1 * s, ax, ay, 3.2 * s, coat);
      c.fillStyle = skin; c.beginPath(); c.arc(ax, ay, 1.8 * s, 0, 7); c.fill();
    }
  }

  // Someone asleep on the floor under a blanket
  function sleeper(c, x, y, s, f, hurt) {
    var b = 1 + Math.sin(performance.now() / 700) * 0.06;
    f = f || 1;
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(x, y, 21 * s, 2.4 * s, 0, 0, 7); c.fill();
    c.fillStyle = '#6e6550'; c.fillRect(x - 20 * s, y - 3 * s, 40 * s, 3 * s);                    // mattress
    c.fillStyle = hurt ? '#e2604f' : '#4e5a5f'; c.beginPath(); c.moveTo(x - f * 19 * s, y - 3 * s);
    c.quadraticCurveTo(x - f * 4 * s, y - 15 * s * b, x + f * 9 * s, y - 9 * s * b); c.lineTo(x + f * 10 * s, y - 3 * s); c.fill();
    c.fillStyle = '#8d8468'; c.fillRect(x + (f > 0 ? 9 : -20) * s, y - 5 * s, 11 * s, 3 * s);      // pillow
    c.fillStyle = '#c79a76'; c.beginPath(); c.arc(x + f * 14 * s, y - 8 * s, 4.4 * s, 0, 7); c.fill();
    c.fillStyle = '#2c2a2d'; c.beginPath(); c.arc(x + f * 15 * s, y - 9 * s, 4.6 * s, -Math.PI * 0.75, Math.PI * 0.35); c.fill();
  }

  function dog(c, x, y, s, o) {
    var f = o.face || 1, sw = o.moving ? Math.sin(o.walk * 16) : 0, col = o.hurt ? '#e2604f' : '#7d5f44', dk = '#4f3b2a';
    var by = y - 11 * s, jump = o.wind > 0 ? -3 * s : 0;
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(x, y, 13 * s, 2 * s, 0, 0, 7); c.fill();
    [[-8, 1], [-6, -1], [7, -1], [9, 1]].forEach(function (l, i) { limb(c, x + f * l[0] * s, by + 2 * s + jump, x + f * (l[0] + sw * l[1] * 4) * s, y - 1 * s, 2.6 * s, i % 2 ? col : dk); });
    limb(c, x - f * 11 * s, by - 2 * s, x - f * 17 * s, by - (6 + sw * 2) * s, 2 * s, dk);
    c.fillStyle = col; c.beginPath(); c.ellipse(x, by - 0.5 * s + jump, 12 * s, 5 * s, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(x + f * 13 * s, by - 5 * s + jump, 4.6 * s, 0, 7); c.fill();
    c.fillRect(x + (f > 0 ? 14 : -21) * s, by - 5.5 * s + jump, 7 * s, 4 * s);
    c.fillStyle = dk; c.beginPath(); c.moveTo(x + f * 10 * s, by - 8 * s + jump); c.lineTo(x + f * 9 * s, by - 13 * s + jump); c.lineTo(x + f * 13.5 * s, by - 9 * s + jump); c.fill();
    if (o.angry) { c.fillStyle = '#efe6d0'; c.fillRect(x + (f > 0 ? 16 : -20) * s, by - 1.8 * s + jump, 4 * s, 1.6 * s); }
    c.fillStyle = o.angry ? '#ff7a50' : '#15110e'; c.fillRect(x + f * 14 * s - s * 0.7, by - 6.5 * s + jump, 1.6 * s, 1.6 * s);
  }

  return { room: room, furniture: furniture, height: height, hideSpot: hideSpot, person: person, dog: dog, sleeper: sleeper, roof: roof };
})();
