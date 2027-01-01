/* The boat, cut open so you can see inside. Used behind the main menu and as the base screen.
   Only drawing and scrolling. The boat is 204 units long and much wider than the screen: drag it to look around.
   y = 0 is the deck, up is negative. */
var Boat = (function () {
  var cv = null, c = null, L = null, mode = 'menu', raf = 0, last = 0, blend = 0;
  var LEN = 204, RH = 17;
  // Rooms below deck, from left to right, and what stands on deck. Closed ones are listed in CFG.repairs and CFG.finds.
  var ROOMS = { engine: [10, 34], crew: [35, 60], keeps: [61, 86], bench: [87, 111], stores: [112, 136], sick: [137, 161], cabin: [162, 186] };
  var DECK = { net: 14, sail: 37, rain: 62, lookout: 86, hook: 110, garden: 140, loft: 169 };
  var IDS = Object.keys(DECK).concat(Object.keys(ROOMS));
  var walkers = {}, party = null;
  var rain = [];
  for (var i = 0; i < 90; i++) rain.push({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.8 });

  function init(canvas) {
    cv = canvas; c = cv.getContext('2d');
    window.addEventListener('resize', resize);
    resize();
  }
  function show(m) {
    if (mode !== m) blend = 1;
    mode = m; resize();
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame);
  }
  function hide() { cancelAnimationFrame(raf); raf = 0; }
  function resize() {
    if (!cv) return;
    var w = window.innerWidth, h = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    var U, ox, oy, mid = L && mode !== 'menu' && L.base ? (L.w / 2 - L.ox - cam) / L.U : 62;
    if (mode === 'menu') {
      // The menu shows the stern half; the rest runs off the edge
      U = Math.min(w * 0.6 / 92, h * 0.62 / 42);
      ox = w - U * 96; oy = h * 0.58;
    } else {
      document.body.classList.toggle('compact', h / rem < 24.8 || w / rem < 45);
      document.body.classList.toggle('tight', h / rem < 24.8 || w / rem < 53);
      // As big as the height allows, between the strip at the top and the buttons at the bottom
      var edge = function (id, side) { var v = parseFloat(getComputedStyle(document.getElementById(id))[side]); return isFinite(v) ? v : 0.6 * rem; };   // includes the phone's notch and home bar
      var top = edge('b-right', 'top') + Math.max(2.700 * rem, 44), bot = edge('b-sail', 'bottom') + Math.max(3.900 * rem, 56) + 0.8 * rem;
      // but never so big that fewer than three rooms fit across, as on a square tablet
      U = Math.min((h - top - bot) / (16.500 + RH + 1.200), w / 80);
      ox = U * 5; oy = h - bot - U * (RH + 1.200);
    }
    L = { w: w, h: h, dpr: dpr, U: U, ox: ox, oy: oy, s: U / 3.050, base: mode !== 'menu' };
    if (mode === 'menu') cam = 0; else { goal = slow = null; vel = 0; cam = clamp(w / 2 - ox - mid * U); }
    if (onLayout) onLayout();
    moved();
  }
  var onLayout = null, onPan = null;
  function bob() { return Math.sin(performance.now() / 1700) * L.U * 0.16; }

  // ---------- Scrolling ----------
  // cam: how far the boat is slid, in pixels. vel: carries on after a flick. goal: where it is gliding to. room: space left beside a side panel.
  // slow: the look along the boat the first time it is shown
  var cam = 0, vel = 0, goal = null, held = null, room = 0, glide = 0, slow = null;
  function least() { return Math.min(0, (room || L.w) - (LEN * L.U + L.ox * 2)); }
  function clamp(v) { return Math.max(least(), Math.min(0, v)); }
  function moved() { if (onPan) onPan(cam); }
  function grab(x) { held = { x: x, cam: cam, t: performance.now(), px: x }; vel = 0; goal = null; slow = null; }
  function drag(x) {
    if (!held) return;
    var t = performance.now(), to = held.cam + x - held.x, in_ = clamp(to);
    cam = in_ + (to - in_) * 0.3;                      // a little give at the ends
    if (t > held.t) vel = vel * 0.6 + (x - held.px) / (t - held.t) * 1000 * 0.4;
    held.t = t; held.px = x; moved();
  }
  function drop() { if (held && performance.now() - held.t > 90) vel = 0; held = null; }
  function push(px) { slow = null; goal = clamp((goal === null ? cam : goal) + px); vel = 0; }
  function middle(id) { return DECK[id] !== undefined ? DECK[id] : ROOMS[id] ? (ROOMS[id][0] + ROOMS[id][1]) / 2 : 0; }
  // Slides the boat so one place is in the middle of the free part of the screen
  function lookAt(id, free) {
    slow = null;
    room = free || 0;
    var p = L.ox + middle(id) * L.U, w = room || L.w, at = p + cam;
    if (free && at > w * 0.25 && at < w * 0.75) return;   // already in view
    goal = clamp(w * 0.5 - p); vel = 0;
  }
  // Starts at the bow and glides back to where the player starts, so it is clear that there is more boat than fits on the screen
  function tour() { slow = { from: least(), to: cam, t: 0 }; cam = slow.from; moved(); }
  function go(x) { slow = null; vel = 0; goal = clamp(L.w / 2 - L.ox - x * L.U); }
  // The part of the boat on the screen, in boat units
  function view() { return [(-L.ox - cam) / L.U, (L.w - L.ox - cam) / L.U]; }
  function letGo() { room = 0; if (cam < least()) goal = clamp(cam); }
  function scroll(dt) {
    if (held) return;
    var from = cam;
    if (slow) { slow.t += dt / 2.600; var q = Math.min(1, slow.t); q = q * q * (3 - 2 * q); cam = slow.from + (slow.to - slow.from) * q; if (slow.t >= 1) slow = null; }
    else if (glide) { goal = null; vel = 0; cam = clamp(cam + glide * dt * L.w * 1.1); }
    else if (goal !== null) { cam += (goal - cam) * Math.min(1, dt * 9); if (Math.abs(goal - cam) < 0.5) { cam = goal; goal = null; } }
    else {
      if (vel) { cam += vel * dt; vel *= Math.pow(0.03, dt); if (Math.abs(vel) < 12) vel = 0; }
      var ok = clamp(cam);
      if (ok !== cam) { vel = 0; cam += (ok - cam) * Math.min(1, dt * 12); if (Math.abs(ok - cam) < 0.5) cam = ok; }
    }
    if (cam !== from) moved();
  }
  function busy() { return held || slow || glide || vel || goal !== null || clamp(cam) !== cam; }

  function X(x) { return L.ox + cam + x * L.U; }
  function Y(y) { return L.oy + y * L.U; }
  function seen(a, b) { return X(b) > -10 && X(a) < L.w + 10; }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (t - last < 30 && !busy() && blend <= 0) return;   // 30 pictures a second is enough when nothing slides, and saves battery
    var dt = Math.min(0.06, (t - last) / 1000); last = t;
    if (mode !== 'menu') scroll(dt);
    draw(dt, t);
  }

  function sky(t) {
    var hr = new Date().getHours(), g = c.createLinearGradient(0, 0, 0, L.oy + L.U * 12);
    var p = mode === 'menu' || hr < 6 || hr >= 20 ? ['#0c171d', '#1d333b', '#48605f'] : hr < 9 || hr >= 17 ? ['#1d2f38', '#4f6260', '#a07d5c'] : ['#3a5058', '#6d8485', '#a3b0a6'];
    g.addColorStop(0, p[0]); g.addColorStop(0.65, p[1]); g.addColorStop(1, p[2]);
    c.fillStyle = g; c.fillRect(0, 0, L.w, L.h);
    // slow clouds
    c.fillStyle = 'rgba(12,20,24,0.16)';
    for (var i = 0; i < 7; i++) {
      var cx = ((i * 0.19 + t / 190000 * (1 + i % 3)) % 1.300 - 0.150) * L.w, cy = L.h * (0.05 + (i * 0.37 % 1) * 0.3), r = L.h * (0.09 + (i % 3) * 0.04);
      c.beginPath(); c.ellipse(cx, cy, r * 3.500, r * 0.55, 0, 0, 7); c.ellipse(cx + r, cy - r * 0.25, r * 2, r * 0.6, 0, 0, 7); c.fill();
    }
    // drowned town on the horizon, and a lighthouse
    var hz = Y(9), k, s = L.h / 100, far = mode === 'menu' ? 0 : cam * 0.06, wide = L.w * 1.4;
    c.fillStyle = 'rgba(16,28,33,0.72)';
    for (k = 0; k < 42; k++) { var bw = (3 + (k * 7) % 6) * s, bh = (5 + (k * 13) % 17) * s; c.fillRect(k / 41 * wide + far - bw / 2, hz - bh, bw, bh); if (k % 4 === 0) { c.beginPath(); c.moveTo(k / 41 * wide + far - bw * 0.7, hz - bh); c.lineTo(k / 41 * wide + far, hz - bh - 5 * s); c.lineTo(k / 41 * wide + far + bw * 0.7, hz - bh); c.fill(); } }
    var lx = L.w * (mode === 'menu' ? 0.37 : 0.3) + far, lt = hz - 40 * s, a = t / 2600;
    c.fillStyle = '#101c21'; c.beginPath(); c.moveTo(lx - 3.400 * s, hz); c.lineTo(lx - 1.900 * s, lt); c.lineTo(lx + 1.900 * s, lt); c.lineTo(lx + 3.400 * s, hz); c.fill();
    c.fillRect(lx - 2.700 * s, lt - 1.200 * s, 5.400 * s, 1.400 * s); c.fillRect(lx - 1.500 * s, lt - 5 * s, 3 * s, 4 * s); c.beginPath(); c.moveTo(lx - 2.200 * s, lt - 5 * s); c.lineTo(lx, lt - 7.500 * s); c.lineTo(lx + 2.200 * s, lt - 5 * s); c.fill();
    c.save(); c.beginPath(); c.rect(0, 0, L.w, hz); c.clip();
    [0, Math.PI].forEach(function (o) {
      var d = Math.cos(a + o), len = L.w * d, sp = L.h * (0.10 + 0.05 * Math.abs(d)), al = 0.05 + 0.10 * Math.abs(d);
      var bg = c.createLinearGradient(lx, 0, lx + len, 0); bg.addColorStop(0, 'rgba(255,226,160,' + (al * 2).toFixed(3) + ')'); bg.addColorStop(1, 'rgba(255,226,160,0)');
      c.fillStyle = bg; c.beginPath(); c.moveTo(lx, lt - 3 * s); c.lineTo(lx + len, lt - 3 * s - sp); c.lineTo(lx + len, lt - 3 * s + sp); c.fill();
    });
    c.restore();
    var gl = c.createRadialGradient(lx, lt - 3 * s, 0, lx, lt - 3 * s, 7 * s); gl.addColorStop(0, 'rgba(255,226,160,0.95)'); gl.addColorStop(0.3, 'rgba(255,210,130,0.35)'); gl.addColorStop(1, 'rgba(255,210,130,0)');
    c.fillStyle = gl; c.fillRect(lx - 7 * s, lt - 10 * s, 14 * s, 14 * s);
  }

  function waves(y0, col, t, amp, len, sp) {
    c.fillStyle = col; c.beginPath(); c.moveTo(-5, L.h + 5); c.lineTo(-5, y0);
    for (var x = 0; x <= L.w + 12; x += 12) c.lineTo(x, y0 + Math.sin(x / len + t / sp) * amp + Math.sin(x / len * 2.300 - t / sp * 0.7) * amp * 0.4);
    c.lineTo(L.w + 5, L.h + 5); c.fill();
  }

  function draw(dt, t) {
    var d = Save.data, U = L.U, s = L.s, id, r;
    c.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    sky(t);
    waves(Y(9), '#22363c', t, U * 0.3, U * 9, 1500);
    waves(Y(11), '#192a30', t + 800, U * 0.4, U * 7, 1100);
    c.save(); c.translate(0, bob());
    rigging(d, t);
    hull();
    var n = 0;
    for (id in ROOMS) {
      n++; r = ROOMS[id];
      if (!seen(r[0], r[1])) continue;
      Art.room(c, X(r[0]), Y(1.200), X(r[1]), Y(RH), n * 3 + 1, s * 0.9);
      if (Game.fixed(id)) inside[id](r[0], d, t);
    }
    crew(d, dt);
    n = 0;
    for (id in ROOMS) {
      n++; r = ROOMS[id];
      if (!seen(r[0], r[1])) continue;
      if (Game.fixed(id)) lamp(r, n, t); else wrecked(r, n, t);
      // the wreckage fades away while the lamp comes on
      if (party && party.big && party.id === id && party.t < 1.300) { c.globalAlpha = 1 - party.t / 1.300; wrecked(r, n, t); c.globalAlpha = 1; }
    }
    frameLines();
    sparks(dt);
    c.restore();
    waves(Y(RH + 2.600), '#0f1b20', t + 300, U * 0.35, U * 6, 900);
    var g2 = c.createLinearGradient(0, Y(RH + 2), 0, L.h); g2.addColorStop(0, 'rgba(8,13,16,0)'); g2.addColorStop(0.5, 'rgba(8,13,16,0.92)');
    c.fillStyle = g2; c.fillRect(0, Y(RH + 2), L.w, L.h);
    // rain
    c.strokeStyle = 'rgba(200,220,225,0.15)'; c.lineWidth = 1; c.beginPath();
    rain.forEach(function (r) { r.y += dt * 0.9 * r.s; if (r.y > 1) { r.y = 0; r.x = Math.random(); } c.moveTo(r.x * L.w, r.y * L.h); c.lineTo(r.x * L.w - 5, r.y * L.h + 16); });
    c.stroke();
    // shade under the page's text
    var v = c.createLinearGradient(0, 0, 0, L.h * 0.26); v.addColorStop(0, 'rgba(7,11,13,0.7)'); v.addColorStop(1, 'rgba(7,11,13,0)'); c.fillStyle = v; c.fillRect(0, 0, L.w, L.h * 0.26);
    if (mode === 'menu') { var m = c.createLinearGradient(0, 0, L.w * 0.62, 0); m.addColorStop(0, 'rgba(7,11,13,0.93)'); m.addColorStop(0.55, 'rgba(7,11,13,0.6)'); m.addColorStop(1, 'rgba(7,11,13,0)'); c.fillStyle = m; c.fillRect(0, 0, L.w * 0.62, L.h); }
    if (blend > 0) { blend = Math.max(0, blend - dt * 1.800); c.fillStyle = 'rgba(7,11,13,' + blend.toFixed(3) + ')'; c.fillRect(0, 0, L.w, L.h); }
  }

  function rect(x, y, w, h, f, st) { c.fillStyle = f; c.fillRect(X(x), Y(y), w * L.U, h * L.U); if (st) { c.strokeStyle = '#070b0d'; c.lineWidth = Math.max(1, L.U * 0.22); c.strokeRect(X(x), Y(y), w * L.U, h * L.U); } }
  function line(x1, y1, x2, y2, w, col) { c.strokeStyle = col || '#070b0d'; c.lineWidth = w * L.U; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(x1), Y(y1)); c.lineTo(X(x2), Y(y2)); c.stroke(); c.lineCap = 'butt'; }
  function disc(x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(X(x), Y(y), r * L.U, 0, 7); c.fill(); }
  function ring(x, y, r, w, col) { c.strokeStyle = col; c.lineWidth = w * L.U; c.beginPath(); c.arc(X(x), Y(y), r * L.U, 0, 7); c.stroke(); }
  function poly(pts, f) { c.fillStyle = f; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(X(p[0]), Y(p[1])); else c.moveTo(X(p[0]), Y(p[1])); }); c.closePath(); c.fill(); }

  // ---------- Hull and frame ----------
  function hull() {
    c.beginPath(); c.moveTo(X(1), Y(-3.500)); c.lineTo(X(3), Y(0)); c.lineTo(X(7), Y(RH + 0.8)); c.quadraticCurveTo(X(8.500), Y(RH + 4), X(14), Y(RH + 4)); c.lineTo(X(178), Y(RH + 4)); c.quadraticCurveTo(X(189), Y(RH + 3), X(194), Y(6)); c.lineTo(X(203), Y(-4.500)); c.lineTo(X(199), Y(-0.4)); c.lineTo(X(3), Y(0)); c.closePath();
    c.fillStyle = '#0a1013'; c.fill();
    c.save(); c.clip(); c.fillStyle = '#5d2b20'; c.fillRect(X(0), Y(RH + 1.700), L.U * 204, L.U * 5); c.restore();
  }
  function frameLines() {
    // the thick black frame between rooms
    c.fillStyle = '#070b0d';
    c.fillRect(X(2.500), Y(-0.7), L.U * 197, L.U * 1.900);
    c.fillRect(X(8), Y(RH - 0.4), L.U * 180, L.U * 1.700);
    [9, 34, 60, 86, 111, 136, 161, 186].forEach(function (x, i) { if (seen(x, x + 2)) c.fillRect(X(x), Y(0), L.U * (i === 7 ? 1.400 : 1), L.U * (i > 0 && i < 7 ? 5 : RH)); });
    // railing
    c.strokeStyle = '#0a1013'; c.lineWidth = L.U * 0.3; c.beginPath();
    for (var x = 4; x < 200; x += 6) if (seen(x, x)) { c.moveTo(X(x), Y(0)); c.lineTo(X(x), Y(-3.200)); }
    c.moveTo(X(2), Y(-3.200)); c.lineTo(X(199), Y(-3.200)); c.stroke();
  }

  // ---------- Everything on deck. Machines grow with their level ----------
  function rigging(d, t) {
    var lv = function (k) { return d.facilities[k].level; }, U = L.U, i, up = Game.fixed('lookout'), m = DECK.lookout, g;
    // stays, mast and crow's nest
    if (up) { line(m, -30, 4, -2, 0.12, '#0f1719'); line(m, -30, 197, -2, 0.12, '#0f1719'); }
    line(m, 0, m, up ? -32 : -9, 1, '#231a13');
    if (up) {
      rect(m - 5, -9.500, 10, 1, '#3a2b1d', 1); rect(m - 5, -13, 0.5, 3.600, '#3a2b1d'); rect(m + 4.500, -13, 0.5, 3.600, '#3a2b1d'); rect(m - 5, -13.300, 10, 0.5, '#3a2b1d');
      for (i = 1; i < 8; i++) line(m - 1.200, -i * 1.150, m + 1.200, -i * 1.150, 0.25, '#3a2b1d');
      line(m + 1, -13, m + 3.500, -14.200, 0.7, '#59636a'); line(m + 1.500, -13, m + 0.8, -10.500, 0.25, '#59636a');
      if (lv('lookout') > 1) { poly([[m - 6, -16.200], [m, -18.500], [m + 6, -16.200]], '#7d3b2a'); line(m - 4.800, -13, m - 4.800, -16.200, 0.3, '#231a13'); line(m + 4.800, -13, m + 4.800, -16.200, 0.3, '#231a13'); }
      if (lv('lookout') > 2) { disc(m - 3, -14.200, 0.9, '#e9b868'); ring(m - 3, -14.200, 1, 0.3, '#070b0d'); }
    } else {
      // a snapped mast, with the top lying on deck
      poly([[m - 0.5, -8.800], [m - 0.2, -11], [m + 0.1, -9.500], [m + 0.5, -10.600], [m + 0.5, -8.800]], '#4a3826');
      line(m + 2, -0.8, m + 11, -4.500, 0.9, '#231a13'); line(m - 10, -0.6, m - 3, -1.200, 0.6, '#3a2b1d');
      line(m + 7, -3, m + 9, -6.500, 0.35, '#3a2b1d'); line(m, -8.500, m - 7, -0.5, 0.12, '#0f1719');
    }
    // wheelhouse with the chart table
    if (seen(25, 52)) {
      line(50, 0, 50, -9.500, 2.200, '#2a3538'); rect(48.700, -10.400, 2.600, 1.100, '#7d3b2a', 1);
      if (Game.fixed('engine')) for (i = 0; i < 4; i++) { var q = (t / 2600 + i / 4) % 1; c.fillStyle = 'rgba(150,160,158,' + (0.22 * (1 - q)).toFixed(3) + ')'; c.beginPath(); c.arc(X(50 - q * 7), Y(-11 - q * 8), U * (1 + q * 2.200), 0, 7); c.fill(); }
      rect(28, -12.500, 18, 12.500, '#33474b', 1); rect(26.800, -14, 20.400, 1.700, '#1b272b', 1);
      g = c.createLinearGradient(0, Y(-11), 0, Y(-5)); g.addColorStop(0, '#e9b868'); g.addColorStop(1, '#9c6a37');
      c.fillStyle = g; c.fillRect(X(30), Y(-10.700), U * 6.500, U * 5.700); c.fillRect(X(37.700), Y(-10.700), U * 6.300, U * 5.700);
      c.strokeStyle = '#070b0d'; c.lineWidth = U * 0.35; c.strokeRect(X(30), Y(-10.700), U * 6.500, U * 5.700); c.strokeRect(X(37.700), Y(-10.700), U * 6.300, U * 5.700);
      ring(33.200, -6.600, 1.500, 0.35, '#33220f');
    }
    if (seen(-2, 26)) net(d, t, lv('net'));
    if (seen(50, 74) && !Game.fixed('rain')) {
      // the sail hangs from one pole, over a barrel on its side
      g = DECK.rain; line(g - 10, 0, g - 10, -13.500, 0.45, '#2b2119'); line(g + 10, 0, g + 7, -5, 0.45, '#2b2119');
      poly([[g - 10, -13], [g - 6, -7], [g - 3, -2], [g + 5, 0], [g - 8, 0], [g - 9, -6]], '#5d6156'); rect(g + 1, -3.200, 5, 3.200, '#3a5059', 1); rect(g + 2, -3.200, 0.4, 3.200, '#1b292f'); rect(g + 4.600, -3.200, 0.4, 3.200, '#1b292f');
    } else if (seen(50, 74)) {
      // rain catcher: a sail that funnels rain into barrels
      var n = 1 + lv('rain'), r = DECK.rain;
      c.fillStyle = '#8c8f7e'; c.beginPath(); c.moveTo(X(r - 10), Y(-13)); c.quadraticCurveTo(X(r), Y(-6), X(r + 10), Y(-13)); c.lineTo(X(r + 10), Y(-12)); c.quadraticCurveTo(X(r), Y(-4.500), X(r - 10), Y(-12)); c.fill();
      line(r - 10, 0, r - 10, -13.500, 0.45, '#2b2119'); line(r + 10, 0, r + 10, -13.500, 0.45, '#2b2119');
      for (i = 0; i < n; i++) { var bx = r - n * 2 + i * 4; rect(bx, -5.200, 3.500, 5.200, '#4f6e78', 1); rect(bx, -4, 3.500, 0.4, '#22333a'); rect(bx, -1.900, 3.500, 0.4, '#22333a'); }
    }
    if (seen(96, 126) && !Game.fixed('hook')) {
      // the crane has snapped and lies on deck
      line(104, 0, 104, -5.500, 1.200, '#4a3420'); poly([[103.400, -5.300], [103.700, -7.200], [104.100, -6], [104.600, -6.900], [104.600, -5.300]], '#4a3420');
      line(106, -0.8, 121, -3.200, 0.9, '#4a3420'); line(104, -5, 111, -1.500, 0.16, '#6d7678'); ring(118, -0.9, 1, 0.45, '#6d7678');
    } else if (seen(96, 126)) {
      // salvage hook: a crane that swings over the side
      line(104, 0, 104, -12, 1.200, '#6a4a2a'); line(104, -12, 119, -14, 0.9, '#6a4a2a'); line(104, -4.500, 111, -12.700, 0.5, '#6a4a2a');
      if (lv('hook') > 1) rect(101, -4.500, 5.500, 4.500, '#55666a', 1);
      if (lv('hook') > 2) line(104, -12, 98.500, 0, 0.3, '#9aa2a5');
      var sw = Math.sin(t / 1300) * 0.8; line(119, -14, 119 + sw, -5, 0.16, '#a9b2b3');
      c.strokeStyle = '#a9b2b3'; c.lineWidth = U * 0.5; c.beginPath(); c.arc(X(119 + sw), Y(-4), U * 1.100, -Math.PI / 2, Math.PI * 0.8); c.stroke();
      for (i = 0; i < Math.min(4, d.facilities.hook.stored); i++) rect(108 + i * 2.300, -2.400 - (i % 2) * 0.4, 2, 2.400 + (i % 2) * 0.4, ['#7b5c3b', '#6c757a', '#5b6b52', '#7b5c3b'][i], 1);
    }
    if (seen(126, 156)) garden(d, t, lv('garden'));
    if (seen(156, 184)) loft(d, t, lv('loft'));
  }
  function net(d, t, lv) {
    var U = L.U, i;
    if (!Game.fixed('net')) {
      // a broken frame with the net in a heap
      line(9, 0, 12.500, -7, 0.6, '#2c3a3d'); line(19, 0, 24, -1.200, 0.6, '#2c3a3d');
      poly([[8, 0], [11, -2.400], [15, -1.600], [19, -2.800], [23, 0]], '#2f453f'); for (i = 0; i < 5; i++) line(9.500 + i * 2.600, -0.2, 12 + i * 2.300, -1.700, 0.14, '#5f7568');
      return;
    }
    line(9, 0, 14, -10, 0.6, '#2c3a3d'); line(19, 0, 14, -10, 0.6, '#2c3a3d');
    disc(14, -6, 2.500 + lv * 0.5, '#3d5a52'); c.strokeStyle = '#7e9a86'; c.lineWidth = U * 0.18;
    for (i = 0; i < 7; i++) { var an = i / 7 * Math.PI + t / 9000, r = 2.400 + lv * 0.45; c.beginPath(); c.moveTo(X(14) + Math.cos(an) * U * r, Y(-6) + Math.sin(an) * U * r); c.lineTo(X(14) - Math.cos(an) * U * r, Y(-6) - Math.sin(an) * U * r); c.stroke(); }
    c.strokeStyle = 'rgba(126,154,134,0.7)'; c.beginPath(); c.moveTo(X(11.500), Y(-7)); c.quadraticCurveTo(X(1), Y(-7), X(-1), Y(12)); c.stroke();
    if (lv > 1) for (i = 0; i < 3; i++) disc(4.500 + i * 1.700, -1, 0.8, ['#b4512f', '#c9a44d', '#b4512f'][i]);
  }
  function garden(d, t, lv) {
    var x = DECK.garden, i, k;
    if (!Game.fixed('garden')) {
      // split crates and spilled earth
      poly([[x - 11, 0], [x - 7, -1.800], [x - 1, -1.200], [x + 4, -2], [x + 11, 0]], '#2a2019');
      line(x - 9, -0.6, x - 3, -4.200, 0.8, '#4f3a25'); line(x + 1, -0.8, x + 8, -3.600, 0.8, '#5b4329'); line(x + 6, -0.5, x + 10, -2.500, 0.7, '#3f2f1f');
      return;
    }
    for (i = 0; i < 1 + lv; i++) {
      var bx = x - (1 + lv) * 3 + i * 6;
      for (k = 0; k < 4; k++) { var px = bx + 0.9 + k * 1.250, h = 2 + ((i * 3 + k * 5) % 4) * 0.7, w = Math.sin(t / 900 + k + i) * 0.25; line(px, -3, px + w, -3 - h, 0.22, '#55703f'); disc(px + w - 0.5, -2.600 - h, 0.65, '#6f8f4d'); disc(px + w + 0.5, -3.200 - h, 0.6, '#86a45a'); }
      rect(bx, -3.200, 5.600, 3.200, '#6b5033', 1); rect(bx, -1.900, 5.600, 0.3, '#4f3a25');
    }
    line(x - 11, 0, x - 11, -11, 0.35, '#2b2119'); line(x + 11, 0, x + 11, -11, 0.35, '#2b2119'); line(x - 11, -10.500, x + 11, -10.500, 0.2, '#2b2119');
  }
  function loft(d, t, lv) {
    var x = DECK.loft, i, U = L.U;
    if (!Game.fixed('loft')) {
      line(x - 9, 0, x - 7, -9, 0.6, '#2b2119'); line(x + 9, 0, x + 11, -4, 0.6, '#2b2119');
      poly([[x - 7.200, -9], [x - 2, -4], [x + 3, -3.500], [x + 9, -1], [x + 10, 0], [x - 6, 0], [x - 5, -3]], '#565a50');
      poly([[x - 3, -3.500], [x - 1, 0], [x + 1, -3]], '#2c3130');
      return;
    }
    line(x - 10, 0, x - 10, -12, 0.55, '#2b2119'); line(x + 10, 0, x + 10, -12, 0.55, '#2b2119'); line(x - 10.500, -12, x + 10.500, -12, 0.55, '#3a2b1d');
    for (i = 0; i < 1 + lv; i++) {
      var w = 17 / (1 + lv), sx = x - 8.500 + i * w, b = Math.sin(t / 700 + i) * 0.5;
      c.fillStyle = ['#b9ae90', '#8d9a93', '#a7785c', '#b9ae90'][i]; c.beginPath(); c.moveTo(X(sx + 0.3), Y(-11.700)); c.lineTo(X(sx + w - 0.5), Y(-11.700)); c.quadraticCurveTo(X(sx + w - 0.5 + b), Y(-8), X(sx + w - 0.8), Y(-4)); c.lineTo(X(sx + 0.6), Y(-4.200)); c.quadraticCurveTo(X(sx + 0.3 + b), Y(-8), X(sx + 0.3), Y(-11.700)); c.fill();
    }
    rect(x - 4, -2.600, 8, 2.600, '#5b4329', 1); disc(x + 6, -1, 1, '#b9ae90'); ring(x + 6, -1, 0.5, 0.2, '#6b6250');
  }

  // ---------- Inside each room. x is its left wall ----------
  var FL = RH - 0.4;
  function bunk(x, y, col) { rect(x, y + 1.200, 9, 0.6, '#5b4329'); rect(x, y, 8.800, 1.300, col); rect(x, y - 0.3, 2, 1, '#cfc4a8'); }
  var inside = {
    engine: function (x, d, t) {
      rect(x + 4, 9.500, 13, 7.100, '#4c5a5c', 1); rect(x + 5, 7.200, 3, 2.300, '#6a4a2a', 1); rect(x + 9.500, 7.200, 3, 2.300, '#6a4a2a', 1); rect(x + 14, 1.200, 1.400, 8.300, '#38464a');
      rect(x + 4, 13.800, 13, 0.4, '#2c3739'); var a = t / 500;
      disc(x + 19, 12.800, 3, '#38464a'); ring(x + 19, 12.800, 3, 0.5, '#8b9698'); for (var i = 0; i < 3; i++) line(x + 19 - Math.cos(a + i * 1.050) * 2.700, 12.800 - Math.sin(a + i * 1.050) * 2.700, x + 19 + Math.cos(a + i * 1.050) * 2.700, 12.800 + Math.sin(a + i * 1.050) * 2.700, 0.35, '#8b9698');
      disc(x + 7, 11.800, 0.9, '#d8cdb2'); disc(x + 10, 11.800, 0.9, '#d8cdb2');
    },
    crew: function (x) {
      for (var k = 0; k < 2; k++) { bunk(x + 2, 6 + k * 5, k ? '#5a6f6d' : '#7c4a38'); rect(x + 1.500, 5.500, 0.6, 11.100, '#3a2b1d'); rect(x + 11, 5.500, 0.6, 11.100, '#3a2b1d'); }
      rect(x + 18, 12.600, 5, 4, '#6b5033', 1); rect(x + 18, 14.300, 5, 0.4, '#3f2f1f');
    },
    keeps: function (x, d, t) {
      rect(x + 2, 10.500, 5, 6.100, '#2e3437', 1); c.fillStyle = 'rgba(255,140,50,' + (0.75 + 0.2 * Math.sin(t / 110)).toFixed(2) + ')'; c.fillRect(X(x + 3), Y(13), L.U * 3, L.U * 1.600); line(x + 4.500, 10.500, x + 4.500, 1, 0.8, '#2e3437');
      rect(x + 12, 12.200, 9, 0.7, '#7b5c3b'); rect(x + 13, 12.900, 0.6, 3.700, '#5b4329'); rect(x + 19.500, 12.900, 0.6, 3.700, '#5b4329');
      rect(x + 9.500, 7.600, 14, 0.5, '#7b5c3b');
      Game.KEEPS.filter(Game.has).forEach(function (k, n) { Icon.draw(c, k, X(x + 10.500 + n * 1.700), Y(6.600), L.U * 1.900, '#f0cd84'); });
    },
    bench: function (x) {
      rect(x + 4, 11.300, 15, 0.9, '#8a6843', 1); rect(x + 5, 12.200, 0.9, 4.400, '#5b4329'); rect(x + 17, 12.200, 0.9, 4.400, '#5b4329'); rect(x + 13.500, 9.700, 3, 1.600, '#59636a', 1);
      rect(x + 4, 4.700, 15, 4, 'rgba(20,16,12,0.45)');
      ['hammer', 'crowbar', 'parts', 'axe'].forEach(function (k, n) { Icon.draw(c, k, X(x + 6 + n * 3.700), Y(6.700), L.U * 2.600, 'rgba(180,190,190,0.8)'); });
    },
    stores: function (x, d) {
      // crates pile up with what is in storage
      var total = 0; ['water', 'food', 'wood', 'scrap', 'cloth', 'parts'].forEach(function (k) { total += d.store[k]; });
      var n = Math.max(1, Math.min(12, Math.ceil(total / 5)));
      for (var i = 0; i < n; i++) { var row = i < 5 ? 0 : i < 9 ? 1 : 2, col = i < 5 ? i : i < 9 ? i - 4.500 : i - 8; rect(x + 2 + col * 4.200, FL - (row + 1) * 3.700, 3.900, 3.600, ['#7b5c3b', '#6b5033', '#8a6843'][i % 3], 1); line(x + 2.400 + col * 4.200, FL - 0.4 - row * 3.700, x + 5.500 + col * 4.200, FL - 3.300 - row * 3.700, 0.3, '#4f3a25'); }
    },
    sick: function (x) {
      rect(x + 3, 12.300, 10, 1.500, '#c9c6b4'); rect(x + 3, 11.600, 2.600, 1, '#e8e2cd'); rect(x + 6.500, 12.100, 6.500, 1.500, '#6f8b8c'); rect(x + 3, 13.800, 10, 0.6, '#59636a'); rect(x + 3.300, 13.800, 0.5, 2.800, '#59636a'); rect(x + 12.200, 13.800, 0.5, 2.800, '#59636a');
      rect(x + 17, 5, 5.500, 5.500, '#c3c4b8', 1); rect(x + 19.100, 6, 1.300, 3.500, '#a8473b'); rect(x + 18, 7.100, 3.500, 1.300, '#a8473b');
      line(x + 15, 4, x + 15, 16.500, 0.3, '#59636a'); rect(x + 14.200, 4, 1.700, 2.400, '#a9bfc0');
    },
    cabin: function (x) {
      bunk(x + 2, 6, '#7a6a3e'); bunk(x + 2, 11, '#4d6072'); rect(x + 1.500, 5.500, 0.6, 11.100, '#3a2b1d'); rect(x + 11, 5.500, 0.6, 11.100, '#3a2b1d');
      rect(x + 15, 12.800, 5.500, 0.6, '#7b5c3b'); rect(x + 17.500, 13.400, 0.6, 3.200, '#5b4329'); disc(x + 17.700, 12, 0.7, '#e9b868');
    }
  };
  function lamp(r, n, t) {
    var x = X((r[0] + r[1]) / 2), y = Y(4.500), g = c.createRadialGradient(x, y, 0, x, y, L.U * 17), f = 0.95 + 0.05 * Math.sin(t / 130 + n * 2);
    g.addColorStop(0, 'rgba(255,190,105,' + (0.26 * f).toFixed(3) + ')'); g.addColorStop(0.55, 'rgba(120,70,30,0.05)'); g.addColorStop(1, 'rgba(5,9,11,0.5)');
    c.fillStyle = g; c.fillRect(X(r[0]), Y(1.200), X(r[1]) - X(r[0]), Y(RH) - Y(1.200));
  }
  // A broken room: dark, half flooded, with a hole in the planks and wreckage
  function wrecked(r, n, t) {
    var x = r[0], w = r[1] - r[0], U = L.U, i;
    c.fillStyle = 'rgba(9,17,22,0.72)'; c.fillRect(X(x), Y(1.200), w * U, (RH - 1.200) * U);
    var h = x + w * (n % 2 ? 0.24 : 0.76);
    poly([[h - 3, 3.500], [h - 1, 2.600], [h + 1.500, 3.200], [h + 3, 5], [h + 1.800, 7], [h - 1.500, 7.400], [h - 3.400, 5.600]], '#33505b');
    poly([[h - 2.500, 5.500], [h + 2.500, 5.500], [h + 5, FL], [h - 6, FL]], 'rgba(110,160,175,0.09)');
    line(x + 2, 4, x + w * 0.55, 11, 0.9, '#2c2219'); line(x + w - 2, 5, x + w * 0.5, 12.500, 0.8, '#251c15'); line(x + 4, FL - 0.6, x + 11, FL - 3, 0.8, '#2c2219');
    c.save(); c.beginPath(); c.rect(X(x), Y(1.200), w * U, (FL - 1.200) * U); c.clip();
    c.fillStyle = 'rgba(38,66,74,0.85)'; c.beginPath(); c.moveTo(X(x), Y(FL + 1)); for (i = 0; i <= 12; i++) c.lineTo(X(x + w * i / 12), Y(13.800 + Math.sin(i * 1.100 + t / 900) * 0.25)); c.lineTo(X(x + w), Y(FL + 1)); c.fill();
    c.strokeStyle = 'rgba(150,190,196,0.3)'; c.lineWidth = Math.max(1, U * 0.12); c.beginPath(); for (i = 0; i <= 12; i++) { var yy = Y(13.800 + Math.sin(i * 1.100 + t / 900) * 0.25); if (i) c.lineTo(X(x + w * i / 12), yy); else c.moveTo(X(x), yy); } c.stroke();
    c.restore();
  }
  // Wood chips and lamplight when something has just been repaired
  function cheer(id, big) { party = { id: id, t: 0, big: big, len: big ? 2.400 : 1.400, bits: [] }; for (var i = 0; i < (big ? 48 : 26); i++) party.bits.push({ a: Math.random() * 6.300, v: 6 + Math.random() * 12, r: 0.3 + Math.random() * 0.5 }); }
  function sparks(dt) {
    if (!party) return;
    party.t += dt; if (party.t > party.len) { party = null; return; }
    var x = middle(party.id), y = ROOMS[party.id] ? 9 : -6, t = party.t, al = 1 - t / party.len;
    var g = c.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), L.U * 16); g.addColorStop(0, 'rgba(255,214,140,' + (0.75 * al * al).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,214,140,0)');
    c.fillStyle = g; c.fillRect(X(x - 16), Y(y - 16), L.U * 32, L.U * 32);
    party.bits.forEach(function (b, i) { disc(x + Math.cos(b.a) * b.v * t, y + Math.sin(b.a) * b.v * t + 6 * t * t, b.r * al, i % 3 ? '#e8a94a' : '#ebe1c9'); });
  }

  // The crew live here: they walk about the usable rooms, and rest in a bunk when badly hurt.
  // With a big crew only some are up and about at once. The full list is on the Crew screen.
  function crew(d, dt) {
    var s = L.s * 0.7, beds = 0, up = 0, open = Object.keys(ROOMS).filter(Game.fixed), b = ROOMS.crew[0] + 2;
    d.crew.forEach(function (sv, i) {
      var info = CFG.survivors[sv.id], w = walkers[sv.id];
      if (!Game.canGo(sv)) {
        if (beds < 2) { disc(b + 1.500, 5.600 + beds * 5, 0.9, '#c79a76'); rect(b + 2.400, 5.100 + beds * 5, 6, 1.300, info.look); }
        beds++; return;
      }
      if (++up > 8) return;
      if (!w || !ROOMS[w.room] || !Game.fixed(w.room)) { var id = open[i % open.length], q = ROOMS[id]; w = walkers[sv.id] = { room: id, x: (q[0] + q[1]) / 2 + i, to: q[0] + 5, wait: 1 + i, walk: 0, face: 1, moving: false, stay: 2 + i }; }
      var r = ROOMS[w.room];
      w.moving = false;
      if (w.wait > 0) w.wait -= dt;
      else {
        var dx = w.to - w.x;
        if (Math.abs(dx) < 0.2) {
          w.wait = 2 + Math.random() * 6; w.to = r[0] + 3 + Math.random() * (r[1] - r[0] - 6);
          // now and then someone goes to work somewhere else, while nobody is looking at that room
          if (--w.stay <= 0) { var n = open[Math.floor(Math.random() * open.length)], nr = ROOMS[n]; w.stay = 2 + Math.floor(Math.random() * 4); if (!seen(nr[0], nr[1]) && !seen(r[0], r[1])) { w.room = n; w.x = w.to = (nr[0] + nr[1]) / 2; r = nr; } }
        } else { w.face = Math.sign(dx); w.x += w.face * Math.min(Math.abs(dx), dt * 3); w.walk += dt * 0.8; w.moving = true; }
      }
      if (seen(r[0], r[1])) Art.person(c, X(w.x), Y(FL), s, { face: w.face, walk: w.walk, moving: w.moving, coat: info.look, weapon: 'none' });
    });
  }

  // Where the page puts its labels, in pixels, before scrolling: x, and y for the name plate, the bubble and the repair tag
  function spot(id) {
    var deck = DECK[id] !== undefined;
    return { x: L.ox + middle(id) * L.U, plate: Y(deck ? 0.2 : RH + 0.5), bubble: Y(-13), tag: Y(deck ? -8 : 8.300), U: L.U };
  }
  // What is under a point on the screen, or null
  function hit(px, py) {
    var x = (px - L.ox - cam) / L.U, y = (py - L.oy) / L.U, k;
    if (y > 1 && y < RH + 1.500) { for (k in ROOMS) if (x > ROOMS[k][0] && x < ROOMS[k][1]) return k; }
    else if (y > -16 && y <= 1) { for (k in DECK) if (Math.abs(x - DECK[k]) < 11) return k; }
    return null;
  }
  // Places that are off the left or right side of the screen
  function beyond(side) { return IDS.filter(function (id) { var x = L.ox + cam + middle(id) * L.U; return side < 0 ? x < L.w * 0.03 : x > L.w * 0.97; }); }
  function atEnd(side) { return side < 0 ? cam > -L.U * 6 : cam < least() + L.U * 6; }

  return { init: init, show: show, hide: hide, resize: resize, spot: spot, hit: hit, beyond: beyond, atEnd: atEnd, cheer: cheer, IDS: IDS, isRoom: function (id) { return !!ROOMS[id]; }, plan: { rooms: ROOMS, deck: DECK, len: LEN }, view: view, go: go, tour: tour, get touring() { return !!slow; },
    grab: grab, drag: drag, drop: drop, push: push, set glide(v) { glide = v; if (v) slow = null; }, get cam() { return cam; }, get width() { return L.w; },
    set onLayout(f) { onLayout = f; }, set onPan(f) { onPan = f; }, lookAt: lookAt, letGo: letGo, get mode() { return mode; } };
})();
