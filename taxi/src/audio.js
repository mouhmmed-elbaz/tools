/* تاكسي القاهرة — صوت وموسيقى بالكامل من WebAudio (بدون ملفات) */
(function () {
  const A = {
    ctx: null,
    master: null,
    musicGain: null,
    sfxGain: null,
    muted: false,
    started: false,
    engineOsc: null,
    engineGain: null,
    engineFilter: null,
    musicTimer: null,
    step: 0,
    nextNoteTime: 0,
    _noiseBuf: null,
  };

  function now() { return A.ctx ? A.ctx.currentTime : 0; }

  A.init = function () {
    if (A.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    A.ctx = new C();
    A.master = A.ctx.createGain();
    A.master.gain.value = A.muted ? 0 : 0.85;
    A.master.connect(A.ctx.destination);
    A.musicGain = A.ctx.createGain();
    A.musicGain.gain.value = 0.34;
    A.musicGain.connect(A.master);
    A.sfxGain = A.ctx.createGain();
    A.sfxGain.gain.value = 0.9;
    A.sfxGain.connect(A.master);
    A.started = true;
  };

  A.resume = function () {
    A.init();
    if (A.ctx && A.ctx.state === "suspended") A.ctx.resume();
  };

  A.setMuted = function (m) {
    A.muted = !!m;
    if (A.master) A.master.gain.value = m ? 0 : 0.85;
  };

  function noise() {
    if (!A._noiseBuf) {
      const len = Math.floor(A.ctx.sampleRate * 1.2);
      const b = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      A._noiseBuf = b;
    }
    const s = A.ctx.createBufferSource();
    s.buffer = A._noiseBuf;
    return s;
  }

  function tone(freq, dur, type, gain, when, slideTo, filterHz) {
    if (!A.ctx) return;
    const t = when == null ? now() : when;
    const o = A.ctx.createOscillator();
    const g = A.ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.25, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (filterHz) {
      const f = A.ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = filterHz;
      node.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(A.sfxGain);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /* ---------- مؤثرات ---------- */
  A.coin = function (pitch) {
    const t = now();
    const base = 1180 * (pitch || 1);
    tone(base, 0.09, "triangle", 0.22, t);
    tone(base * 1.5, 0.13, "triangle", 0.16, t + 0.055);
  };
  A.pickup = function () {
    const t = now();
    [523, 659, 784].forEach((f, i) => tone(f, 0.16, "sine", 0.2, t + i * 0.06));
  };
  A.deliver = function () {
    const t = now();
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, "triangle", 0.19, t + i * 0.075));
    tone(1568, 0.4, "sine", 0.1, t + 0.32);
  };
  A.crash = function () {
    if (!A.ctx) return;
    const t = now();
    const s = noise();
    const f = A.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(1800, t);
    f.frequency.exponentialRampToValueAtTime(180, t + 0.5);
    const g = A.ctx.createGain();
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    s.connect(f); f.connect(g); g.connect(A.sfxGain);
    s.start(t); s.stop(t + 0.6);
    tone(90, 0.35, "sine", 0.4, t, 40);
  };
  A.nearMiss = function () {
    if (!A.ctx) return;
    const t = now();
    const s = noise();
    const f = A.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(400, t);
    f.frequency.exponentialRampToValueAtTime(2400, t + 0.28);
    f.Q.value = 1.4;
    const g = A.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    s.connect(f); f.connect(g); g.connect(A.sfxGain);
    s.start(t); s.stop(t + 0.32);
  };
  A.horn = function () {
    const t = now();
    tone(392, 0.13, "square", 0.1, t, null, 1400);
    tone(494, 0.16, "square", 0.09, t + 0.02, null, 1400);
  };
  A.click = function () {
    tone(660, 0.06, "square", 0.1, now(), null, 2200);
  };
  A.upgrade = function () {
    const t = now();
    [392, 523, 659, 880].forEach((f, i) => tone(f, 0.2, "square", 0.13, t + i * 0.07, null, 2400));
  };

  /* ---------- محرك العربية ---------- */
  A.engineStart = function () {
    if (!A.ctx || A.engineOsc) return;
    const o = A.ctx.createOscillator();
    const g = A.ctx.createGain();
    const f = A.ctx.createBiquadFilter();
    o.type = "sawtooth";
    o.frequency.value = 58;
    f.type = "lowpass";
    f.frequency.value = 420;
    g.gain.value = 0.0001;
    o.connect(f); f.connect(g); g.connect(A.sfxGain);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.07, A.ctx.currentTime + 0.6);
    A.engineOsc = o; A.engineGain = g; A.engineFilter = f;
  };
  A.engineStop = function () {
    if (!A.engineOsc) return;
    const t = now();
    try {
      A.engineGain.gain.cancelScheduledValues(t);
      A.engineGain.gain.setValueAtTime(A.engineGain.gain.value, t);
      A.engineGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      A.engineOsc.stop(t + 0.3);
    } catch (e) {}
    A.engineOsc = null; A.engineGain = null; A.engineFilter = null;
  };
  A.engineSpeed = function (v) {
    if (!A.engineOsc) return;
    const t = now();
    A.engineOsc.frequency.setTargetAtTime(50 + v * 46, t, 0.25);
    if (A.engineFilter) A.engineFilter.frequency.setTargetAtTime(360 + v * 620, t, 0.3);
  };

  /* ---------- موسيقى ---------- */
  /* ---------- موسيقى: تراك لكل حي ---------- */
  const TRACKS = [
    { // وسط البلد — حجاز على D، مزاج مدينة سريعة
      scale: [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25],
      bass: [146.83, 146.83, 110.0, 123.47],
      lead: [0, 2, 3, 4, 3, 2, 4, 5, 4, 2, 0, 2, 3, 1, 0, -1],
      bpm: 104, leadType: "triangle", bassType: "sawtooth", drums: 1, leadGain: 0.13,
    },
    { // كورنيش النيل — نهاوند على A، مزاج هادي
      scale: [220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0],
      bass: [110.0, 110.0, 130.81, 98.0],
      lead: [0, 2, 4, 3, 2, 0, 2, 4, 5, 4, 2, 1, 0, -1, -1, -1],
      bpm: 86, leadType: "sine", bassType: "triangle", drums: 0, leadGain: 0.16,
    },
    { // شوارع ضيقة — بياتي على E، مزاج حواري مشدود
      scale: [329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33],
      bass: [164.81, 164.81, 146.83, 130.81],
      lead: [0, 1, 3, 2, 0, 3, 4, 3, 2, 0, 1, 0, 3, 2, 1, 0],
      bpm: 118, leadType: "square", bassType: "sawtooth", drums: 2, leadGain: 0.11,
    },
  ];
  A.mus = TRACKS[0];
  A.musicDistrict = function (i) {
    A.mus = TRACKS[((i % TRACKS.length) + TRACKS.length) % TRACKS.length];
    A.step = 0;
    if (A.ctx) A.nextNoteTime = A.ctx.currentTime + 0.05;
  };

  function pluck(freq, t, dur, gain, type) {
    const o = A.ctx.createOscillator();
    const g = A.ctx.createGain();
    const f = A.ctx.createBiquadFilter();
    o.type = type || "triangle";
    o.frequency.setValueAtTime(freq, t);
    f.type = "lowpass";
    f.frequency.setValueAtTime(3200, t);
    f.frequency.exponentialRampToValueAtTime(900, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(A.musicGain);
    o.start(t); o.stop(t + dur + 0.03);
  }
  function drum(t, kind) {
    if (kind === "kick") {
      const o = A.ctx.createOscillator(), g = A.ctx.createGain();
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.16);
      g.gain.setValueAtTime(0.34, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g); g.connect(A.musicGain);
      o.start(t); o.stop(t + 0.22);
    } else {
      const s = noise();
      const f = A.ctx.createBiquadFilter();
      f.type = kind === "hat" ? "highpass" : "bandpass";
      f.frequency.value = kind === "hat" ? 7200 : 1700;
      const g = A.ctx.createGain();
      const dur = kind === "hat" ? 0.05 : 0.13;
      g.gain.setValueAtTime(kind === "hat" ? 0.1 : 0.22, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(A.musicGain);
      s.start(t); s.stop(t + dur + 0.02);
    }
  }

  function scheduler() {
    if (!A.ctx) return;
    const M = A.mus;
    const stepDur = 60 / M.bpm / 2;
    while (A.nextNoteTime < A.ctx.currentTime + 0.25) {
      const s = A.step % 16;
      const t = A.nextNoteTime;
      if (s % 4 === 0) drum(t, "kick");
      if (A.intensity >= 2 && s % 4 === 2) drum(t, "kick");
      if (s % 2 === 1) drum(t, "hat");
      if (M.drums >= 1 && A.intensity >= 1 && s % 2 === 0) drum(t, "hat");
      if (s === 6 || s === 14) drum(t, "snare");
      if (A.intensity >= 2 && (s === 3 || s === 11)) drum(t, "snare");
      if (M.drums >= 2 && (s === 5 || s === 13)) drum(t, "snare");
      if (s % 4 === 0) pluck(M.bass[Math.floor(s / 4) % 4], t, 0.42, 0.26, M.bassType);
      const n = M.lead[s];
      if (n >= 0) pluck(M.scale[n] * 2, t, 0.26, M.leadGain, M.leadType);
      if (s === 8) pluck(M.scale[4] * 2, t, 0.5, 0.09, "sine");
      if (A.intensity >= 1 && s % 8 === 6) pluck(M.scale[2] * 2, t, 0.22, 0.08, M.leadType);
      A.nextNoteTime += stepDur;
      A.step++;
    }
  }

  /* ---------- مطر ومطب ومساحة ---------- */
  let rainSrc = null, rainGain = null;
  A.rainBed = function (level) {
    if (!A.ctx) return;
    if (!rainSrc) {
      rainSrc = noise();
      rainSrc.loop = true;
      const f = A.ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 1400;
      f.Q.value = 0.6;
      rainGain = A.ctx.createGain();
      rainGain.gain.value = 0.0001;
      rainSrc.connect(f); f.connect(rainGain); rainGain.connect(A.sfxGain);
      rainSrc.start();
    }
    rainGain.gain.setTargetAtTime(level > 0 ? 0.02 + level * 0.10 : 0.0001, now(), 0.6);
  };
  A.bump = function () {
    const t = now();
    tone(78, 0.2, "sine", 0.34, t, 40);
    if (!A.ctx) return;
    const s = noise();
    const f = A.ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 900;
    const g = A.ctx.createGain();
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    s.connect(f); f.connect(g); g.connect(A.sfxGain);
    s.start(t); s.stop(t + 0.18);
  };
  A.wiper = function () {
    if (!A.ctx) return;
    const t = now();
    const s = noise();
    const f = A.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(700, t);
    f.frequency.linearRampToValueAtTime(2100, t + 0.22);
    f.Q.value = 0.9;
    const g = A.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    s.connect(f); f.connect(g); g.connect(A.sfxGain);
    s.start(t); s.stop(t + 0.26);
  };
  A.thunder = function () {
    if (!A.ctx) return;
    const t = now();
    const s = noise();
    const f = A.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(400, t);
    f.frequency.exponentialRampToValueAtTime(90, t + 1.6);
    const g = A.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    s.connect(f); f.connect(g); g.connect(A.sfxGain);
    s.start(t); s.stop(t + 1.9);
  };
  A.districtIn = function () {
    const t = now();
    [392, 523, 659].forEach((f, i) => tone(f, 0.3, "triangle", 0.16, t + i * 0.09));
  };

  A.intensity = 0;
  A.musicStage = function (n) {
    A.intensity = Math.max(0, Math.min(2, n - 1));
  };

  A.board = function () {
    const t = now();
    tone(392, 0.1, "square", 0.12, t, null, 1800);
    [523, 659, 880].forEach((f, i) => tone(f, 0.14, "triangle", 0.16, t + 0.08 + i * 0.055));
    tone(130, 0.12, "sine", 0.2, t, 80);
  };
  A.timeUp = function () {
    const t = now();
    [523, 466, 392, 311].forEach((f, i) => tone(f, 0.34, "triangle", 0.2, t + i * 0.16));
  };

  A.musicStart = function () {
    A.resume();
    if (!A.ctx || A.musicTimer) return;
    A.nextNoteTime = A.ctx.currentTime + 0.08;
    A.step = 0;
    A.musicTimer = setInterval(scheduler, 60);
  };
  A.musicStop = function () {
    if (A.musicTimer) { clearInterval(A.musicTimer); A.musicTimer = null; }
  };
  A.musicDuck = function (on) {
    if (!A.musicGain) return;
    A.musicGain.gain.setTargetAtTime(on ? 0.12 : 0.34, now(), 0.2);
  };

  window.GameAudio = A;
})();
