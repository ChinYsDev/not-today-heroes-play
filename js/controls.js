/* Controls for scavenging: keyboard (WASD, E, Space), mouse (left click use, right click
   interact), and an on-screen joystick and buttons for phones. */
var Controls = (function () {
  var keys = {};
  var stick = { x: 0, y: 0, id: null };
  var $ = function (id) { return document.getElementById(id); };

  function active() { return !!(Scav.state && !Scav.state.over); }
  function modalOpen() { return !$('modal').classList.contains('hidden'); }

  // Movement direction: x is -1 (left) to 1 (right), y is -1 (down) to 1 (up).
  function axis() {
    var x = 0, y = 0;
    if (keys.a || keys.arrowleft) x -= 1;
    if (keys.d || keys.arrowright) x += 1;
    if (keys.w || keys.arrowup) y += 1;
    if (keys.s || keys.arrowdown) y -= 1;
    if (stick.id !== null) { x += stick.x; y += stick.y; }
    return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
  }

  var runHeld = false;
  function run() { return !!(keys.shift || runHeld); }

  function setTouch(on) {
    document.body.classList.toggle('touch', on);
    if (Scav.state) Scav.relayout();
  }

  // ---------- Keyboard ----------
  function onKeyDown(ev) {
    if (!active()) return;
    var k = ev.key.toLowerCase();
    if (modalOpen()) { if (k === 'escape' || k === 'b' || k === 'i') UI.closeTripModal(); return; }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].indexOf(k) >= 0) ev.preventDefault();
    if (ev.repeat) return;
    keys[k] = true;
    if (k === 'e') Scav.interact();
    else if (k === ' ' || k === 'f' || k === 'j') Scav.useDown();
    else if (k === '1' || k === '2' || k === '3') Scav.select(+k - 1);
    else if (k === 'q') Scav.select(-1);
    else if (k === 'h') Scav.useBandage();
    else if (k === 'b' || k === 'i' || k === 'tab') UI.backpack();
  }
  function onKeyUp(ev) {
    var k = ev.key.toLowerCase();
    keys[k] = false;
    if (k === ' ' || k === 'f' || k === 'j') Scav.useUp();
  }

  // ---------- Joystick ----------
  var R = 46;   // how far the knob can move, in pixels
  function stickMove(ev) {
    var pad = $('pad'), r = pad.getBoundingClientRect();
    var dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len > R) { dx = dx / len * R; dy = dy / len * R; }
    $('knob').style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    var x = dx / R, y = -dy / R;
    stick.x = Math.abs(x) < 0.25 ? 0 : x;
    stick.y = Math.abs(y) < 0.5 ? 0 : y;   // a firm push up or down is needed to climb
  }
  function stickEnd(ev) {
    if (ev.pointerId !== stick.id) return;
    stick.id = null; stick.x = 0; stick.y = 0;
    $('knob').style.transform = '';
  }

  function init() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', function () { keys = {}; runHeld = false; if (Scav.state) Scav.useUp(); });

    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    setTouch(!!coarse);
    // Switch the on-screen controls on or off depending on what the player last used.
    window.addEventListener('pointerdown', function (ev) {
      var t = ev.pointerType === 'touch' || ev.pointerType === 'pen';
      if (t !== document.body.classList.contains('touch')) setTouch(t);
    }, true);
    window.addEventListener('keydown', function () { if (document.body.classList.contains('touch') && !coarse) setTouch(false); }, true);

    var pad = $('pad');
    pad.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      stick.id = ev.pointerId;
      try { pad.setPointerCapture(ev.pointerId); } catch (e) {}
      stickMove(ev);
    });
    pad.addEventListener('pointermove', function (ev) { if (ev.pointerId === stick.id) stickMove(ev); });
    pad.addEventListener('pointerup', stickEnd);
    pad.addEventListener('pointercancel', stickEnd);

    var rb = $('brun');
    rb.addEventListener('pointerdown', function (ev) { ev.preventDefault(); runHeld = true; rb.classList.add('on'); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { rb.addEventListener(t, function () { runHeld = false; rb.classList.remove('on'); }); });
    var use = $('buse'), it = $('bint');
    use.addEventListener('pointerdown', function (ev) { ev.preventDefault(); Scav.useDown(); });
    use.addEventListener('pointerup', function () { Scav.useUp(); });
    use.addEventListener('pointercancel', function () { Scav.useUp(); });
    use.addEventListener('pointerleave', function () { Scav.useUp(); });
    it.addEventListener('pointerdown', function (ev) { ev.preventDefault(); Scav.interact(); });

    // Mouse on the building: left click uses the item, right click interacts.
    var cv = $('scene');
    cv.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    cv.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType !== 'mouse' || !active()) return;
      ev.preventDefault();
      if (ev.button === 2) Scav.interact();
      else if (ev.button === 0) { Scav.faceToward(ev.clientX); Scav.useDown(); }
    });
    window.addEventListener('pointerup', function (ev) { if (ev.pointerType === 'mouse' && ev.button === 0 && Scav.state) Scav.useUp(); });

    // Ask for full screen and landscape on phones. Browsers that do not allow it just ignore it.
    $('rotfull').addEventListener('click', fullscreen);
  }

  function fullscreen() {
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    try {
      var p = req.call(el);
      var lock = function () { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); };
      if (p && p.then) p.then(lock).catch(function () {}); else lock();
    } catch (e) {}
  }

  return { init: init, axis: axis, run: run, fullscreen: fullscreen };
})();
