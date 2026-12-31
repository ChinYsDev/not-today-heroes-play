/* Sounds, made in code while the game runs. No sound files are used.
   Everything is quiet until the first tap or key, because browsers require that. */
var Sound = (function () {
  var ac = null, master = null, amb = null, noiseBuf = null;

  function on() { return !!(Save.data && Save.data.settings.vol > 0); }
  function start() {
    if (!on()) return;
    if (!ac) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { ac = new AC(); } catch (e) { return; }
      master = ac.createGain(); master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    master.gain.value = Save.data.settings.vol / 14;
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
  }

  function out(vol, pan) {
    var g = ac.createGain(); g.gain.value = vol;
    if (ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan || 0)); g.connect(p); p.connect(master); }
    else g.connect(master);
    return g;
  }
  // A tone that slides from f1 to f2 and fades out.
  function tone(type, f1, f2, len, vol, pan, delay) {
    var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g); g.connect(out(vol, pan)); o.start(t); o.stop(t + len + 0.02);
  }
  // A burst of filtered noise.
  function hiss(kind, freq, len, vol, pan, delay) {
    var t = ac.currentTime + (delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = kind; f.frequency.value = freq;
    g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f); f.connect(g); g.connect(out(vol, pan)); s.start(t, Math.random()); s.stop(t + len + 0.02);
  }

  var list = {
    step:   function (v, p) { hiss('lowpass', 420, 0.07, 0.35 * v, p); },
    run:    function (v, p) { hiss('lowpass', 700, 0.09, 0.8 * v, p); tone('sine', 90, 50, 0.08, 0.5 * v, p); },
    door:   function (v, p) { tone('sawtooth', 190, 130, 0.28, 0.07 * v, p); hiss('lowpass', 500, 0.12, 0.6 * v, p, 0.24); },
    ladder: function (v, p) { hiss('bandpass', 900, 0.05, 0.6 * v, p); hiss('bandpass', 800, 0.05, 0.5 * v, p, 0.3); hiss('bandpass', 950, 0.05, 0.5 * v, p, 0.6); },
    search: function (v, p) { hiss('bandpass', 1800, 0.12, 0.25 * v, p); },
    pick:   function (v, p) { tone('square', 2100, 1700, 0.03, 0.08 * v, p); },
    snap:   function (v, p) { tone('square', 1500, 300, 0.09, 0.2 * v, p); },
    unlock: function (v, p) { tone('square', 700, 500, 0.05, 0.12 * v, p); tone('square', 900, 700, 0.06, 0.14 * v, p, 0.09); },
    crack:  function (v, p) { hiss('lowpass', 1500, 0.3, 1.2 * v, p); tone('triangle', 160, 50, 0.25, 0.8 * v, p); },
    swing:  function (v, p) { hiss('bandpass', 1200, 0.1, 0.3 * v, p); },
    hit:    function (v, p) { hiss('lowpass', 900, 0.12, 1 * v, p); tone('sine', 150, 60, 0.14, 0.8 * v, p); },
    hurt:   function (v, p) { tone('sine', 120, 45, 0.25, 1.2 * v, p); hiss('lowpass', 600, 0.2, 1 * v, p); },
    gun:    function (v, p) { hiss('lowpass', 3500, 0.45, 1.8 * v, p); tone('sine', 140, 35, 0.3, 1.4 * v, p); },
    bark:   function (v, p) { tone('sawtooth', 420, 180, 0.12, 0.35 * v, p); tone('sawtooth', 460, 170, 0.13, 0.35 * v, p, 0.19); },
    shout:  function (v, p) { tone('sawtooth', 210, 150, 0.22, 0.28 * v, p); tone('square', 320, 200, 0.18, 0.08 * v, p); },
    spotted: function (v) { tone('sawtooth', 220, 233, 0.7, 0.16 * v, -0.3); tone('sawtooth', 311, 330, 0.7, 0.14 * v, 0.3); },
    heart:  function (v) { tone('sine', 62, 40, 0.13, 1.1 * v); tone('sine', 56, 36, 0.15, 0.8 * v, 0, 0.2); },
    creak:  function (v, p) { tone('sawtooth', 110 + Math.random() * 60, 80, 0.7, 0.05 * v, p); },
    engine: function (v) { for (var i = 0; i < 9; i++) tone('sawtooth', 75, 60, 0.16, 0.12 * v * (0.4 + i / 12), -0.7, i * 0.17); },
    loot:   function (v) { tone('triangle', 520, 520, 0.09, 0.3 * v); tone('triangle', 780, 780, 0.13, 0.3 * v, 0, 0.08); },
    keep:   function (v) { [523, 659, 784, 1047].forEach(function (f, i) { tone('triangle', f, f, 0.45, 0.3 * v, 0, i * 0.12); }); }
  };
  function play(name, vol, pan) {
    if (!ac || !on() || ac.state !== 'running' || !list[name]) return;
    try { list[name](vol === undefined ? 1 : vol, pan || 0); } catch (e) {}
  }

  // Wind and rain during a trip
  function ambient(yes) {
    if (!yes || !on()) { if (amb) { try { amb.stop(); } catch (e) {} amb = null; } return; }
    start();
    if (!ac || amb) return;
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = 0.09;
    lfo.frequency.value = 0.11; lg.gain.value = 160; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    s.connect(f); f.connect(g); g.connect(master); s.start();
    amb = { stop: function () { s.stop(); lfo.stop(); } };
  }
  // vol: 0 (off) to 10
  function volume(v) {
    Save.data.settings.vol = v;
    if (v > 0) { start(); play('step'); } else ambient(false);
  }
  function init() {
    ['pointerdown', 'keydown', 'touchend'].forEach(function (e) { document.addEventListener(e, start, true); });
    document.addEventListener('visibilitychange', function () {
      if (!ac) return;
      if (document.hidden) ac.suspend(); else if (on()) ac.resume();
    });
  }
  return { init: init, play: play, ambient: ambient, volume: volume, names: Object.keys(list) };
})();
