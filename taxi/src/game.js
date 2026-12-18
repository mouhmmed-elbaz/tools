/* تاكسي القاهرة — v3 (أحياء + نهار وليل ومطر + مهام) */
(function () {
  "use strict";

  /* ===================== التخزين ===================== */
  const SAVE_KEY = "cairo_taxi_v3";
  const OLD_KEY = "cairo_taxi_v2";
  const DEFAULT_SAVE = {
    best: 0, coins: 0, muted: false, plays: 0,
    up: { engine: 0, brakes: 0, horn: 0, meter: 0, patience: 0, bag: 0 },
  };
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(OLD_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_SAVE));
      const s = JSON.parse(raw), out = JSON.parse(JSON.stringify(DEFAULT_SAVE));
      out.best = s.best | 0; out.coins = s.coins | 0; out.plays = s.plays | 0; out.muted = !!s.muted;
      if (s.up) for (const k in out.up) out.up[k] = Math.max(0, Math.min(5, s.up[k] | 0));
      return out;
    } catch (e) { return JSON.parse(JSON.stringify(DEFAULT_SAVE)); }
  }
  let save = loadSave();
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

  /* ===================== أيقونات ===================== */
  const SVG = (d, extra) => '<svg viewBox="0 0 24 24" fill="none" stroke="#ffc531" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + (extra || "") + "</svg>";
  const ICO = {
    engine: SVG('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.6" fill="#ffc531"/><path d="M12 4v2.4M12 17.6V20M4 12h2.4M17.6 12H20M6.3 6.3l1.7 1.7M16 16l1.7 1.7M17.7 6.3L16 8M8 16l-1.7 1.7"/>'),
    brakes: SVG('<path d="M4 16a8 8 0 0 1 16 0"/><path d="M12 16 16 9"/><circle cx="12" cy="16" r="1.6" fill="#ffc531"/>'),
    horn: SVG('<path d="M4 10v4h3l5 4V6L7 10H4z"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M19 6.5a8 8 0 0 1 0 11"/>'),
    meter: SVG('<rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="12" cy="12" r="2.4"/>'),
    patience: SVG('<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>'),
    bag: SVG('<path d="M5 9h14l-1.4 10.2A2 2 0 0 1 15.6 21H8.4a2 2 0 0 1-2-1.8L5 9z"/><path d="M9 9V6.5a3 3 0 0 1 6 0V9"/>'),
  };
  const UPGRADES = [
    { id: "engine", icon: ICO.engine, name: "المحرك", desc: "سرعة قصوى أعلى وأجرة أكبر", costs: [120, 320, 700, 1400, 2600] },
    { id: "brakes", icon: ICO.brakes, name: "الفرامل", desc: "توقف أسرع، فلمّ الراكب أسهل", costs: [110, 300, 660, 1300, 2400] },
    { id: "horn", icon: ICO.horn, name: "الكلاكس", desc: "العربية اللي قدامك تنحي", costs: [260, 700, 1600, 0, 0] },
    { id: "meter", icon: ICO.meter, name: "العداد", desc: "أجرة أعلى ١٠٪ كل مستوى", costs: [150, 420, 900, 1800, 3200] },
    { id: "patience", icon: ICO.patience, name: "صبر الراكب", desc: "ثواني زيادة قبل ما ينزل", costs: [180, 480, 1000, 2100, 0] },
    { id: "bag", icon: ICO.bag, name: "شنطة الفلوس", desc: "الجنيهات بتتلمّ من مسافة أكبر", costs: [140, 380, 820, 1700, 0] },
  ];

  /* ===================== DOM ===================== */
  const $ = (id) => document.getElementById(id);
  const el = {
    menu: $("menu"), play: $("play"), over: $("over"), garage: $("garage"),
    cv: $("cv"), hudCoins: $("hud-coins"), hudDist: $("hud-dist"), hudTimer: $("hud-timer"),
    hudSpeed: $("hud-speed"), paxBar: $("passenger-bar"), paxFill: $("pax-fill"), paxLabel: $("pax-label"),
    combo: $("combo"), toast: $("toast"), countdown: $("countdown"), arrow: $("dir-arrow"),
    menuCoins: $("menu-coins"), menuBest: $("menu-best"),
    overScore: $("over-score"), overDist: $("over-dist"), overCoins: $("over-coins"),
    overBest: $("over-best"), overNew: $("over-new"), overTrips: $("over-trips"),
    garageCoins: $("garage-coins"), upList: $("upgrade-list"), btnSound: $("btn-sound"),
    upgrade: $("upgrade"), upCards: $("upgrade-cards"),
    mission: $("mission"), missionName: $("mission-name"), missionProg: $("mission-prog"),
    districtChip: $("district-chip"),
  };

  /* ===================== الصور ===================== */
  const IMG = window.Sprites.build();
  let COIN_URL = "art/coin.png";
  const PNG = {
    taxi: "art/taxi_top.png", red: "art/car_red.png", blue: "art/car_blue.png",
    green: "art/car_green.png", white: "art/car_white.png", black: "art/car_black.png",
    bus: "art/microbus.png", coin: "art/coin.png",
  };
  for (const k in PNG) {
    (function (key, src) {
      const im = new Image();
      im.onload = function () { if (im.naturalWidth) IMG[key] = im; };
      im.src = src;
    })(k, PNG[k]);
  }

  /* ===================== الكانفس ===================== */
  const cv = el.cv, ctx = cv.getContext("2d", { alpha: false });
  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = cv.clientWidth || window.innerWidth;
    H = cv.clientHeight || window.innerHeight;
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (G) G.layout();
  }
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", () => setTimeout(resize, 180));

  /* ===================== أدوات ===================== */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }
  function ready(img) {
    if (!img) return false;
    if (img.naturalWidth !== undefined) return img.complete && img.naturalWidth > 0;
    return img.width > 0;
  }
  function drawSprite(img, cx, cy, w, h, rot, alpha) {
    if (!ready(img)) return;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  function vibrate(p) { if (navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} } }

  /* ===================== حالة الجولة ===================== */
  let G = null;

  function makeGame() {
    const g = {
      state: "ready", t: 0, dist: 0, money: 0, trips: 0,
      timeLeft: 60, maxTime: 120,
      speed: 40, cruise: 0, throttle: false,
      maxSpeed: 110, accel: 52, decel: 34, brakePower: 1,
      combo: 0, comboT: 0, nearMiss: 0,
      crashT: -99, invuln: 0, shake: 0, shakeT: 0, jolt: 0,
      cars: [], coins: [], pax: null, paxState: "none", paxTimer: 1.2,
      patience: 0, patienceMax: 0, dest: null, tripT: 0,
      parts: [], pops: [], scroll: 0, sideScroll: 0,
      spawnT: 0, coinT: 1.2, hornT: 0, dustT: 0, nextUpgrade: 45,
      stage: 1, district: 0, districtT: 0, tod: 0, rain: 0,
      drops: [], wiperA: -0.5, wiperHold: 0, bumpT: 3, bumps: [],
      missionIdx: 0, missionBase: 0, mission: null, missionsDone: 0,
      mTrips: 0, mNear: 0, mMoney: 0, mClean: 0,
      spin: 0, bubbleT: 0,
      player: { x: 0, y: 0, w: 0, h: 0, vx: 0, tilt: 0, targetX: 0 },
      drag: { on: false, x: 0, lastX: 0 },
      laneCount: 3, laneW: 0, lanes: [], roadX: 0, roadW: 0, top: 76, W: 0, H: 0,
    };
    g.layout = function () {
      const D = World.districtOf(g);
      const maxLanes = D.lanes[1];
      const rf = D.roadFactor || 0.8;
      g.roadW = Math.min(W - 26, Math.max(W * rf, D.tight ? 216 : 250), 470);
      const free = W - g.roadW;
      g.roadX = free * (D.leftShare == null ? 0.5 : D.leftShare);
      g.laneCount = g.roadW < 350 ? Math.min(3, maxLanes) : maxLanes;
      g.laneCount = Math.max(D.lanes[0], g.laneCount);
      g.laneW = g.roadW / g.laneCount;
      g.lanes = [];
      for (let i = 0; i < g.laneCount; i++) g.lanes.push(g.roadX + g.laneW * (i + 0.5));
      const pw = clamp(g.laneW * 0.68, 42, 84);
      g.player.w = pw;
      g.player.h = pw * 1.55;
      g.player.y = H - Math.max(150, H * 0.22);
      const hs = document.querySelector(".hud-sub");
      const hr = document.querySelector(".hud-row");
      const bottom = Math.max(hs ? hs.getBoundingClientRect().bottom : 0, hr ? hr.getBoundingClientRect().bottom : 0);
      g.top = Math.max(70, Math.round(bottom + 12));
      g.player.x = clamp(g.player.x || W / 2, g.roadX + pw * 0.55, g.roadX + g.roadW - pw * 0.55);
      g.player.targetX = g.player.x;
      g.W = W; g.H = H;
    };
    g.layout();
    g.player.x = W / 2;
    g.player.targetX = W / 2;
    World.makeWeather(g);
    return g;
  }

  /* ===================== نصوص ومؤثرات ===================== */
  function addParticles(x, y, n, color, spread, life, size) {
    for (let i = 0; i < n; i++) {
      G.parts.push({ x, y, vx: rnd(-spread, spread), vy: rnd(-spread, spread) - 40, life: rnd(life * 0.6, life), max: life, color, size: rnd(size * 0.6, size) });
    }
  }
  /* ===== الأرقام العربية ===== */
  const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
  function ar(v) {
    return String(v)
      .replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; })
      .replace(/\./g, "٫");
  }
  // عزل اتجاه الأرقام جوه نص الكانفس
  function arIso(v) { return "\u2066" + ar(v) + "\u2069"; }

  function popText(x, y, text, color) {
    let yy = y;
    for (let k = 0; k < 4; k++) {
      if (!G.pops.some((q) => Math.abs(q.x - x) < 95 && Math.abs(q.y - yy) < 34)) break;
      yy -= 28;
    }
    G.pops.push({ x, y: yy, text, color: color || "#ffc531", life: 0.9, max: 0.9 });
  }
  function shake(a) { G.shake = Math.max(G.shake, a); G.shakeT = 0.35; }
  let toastT = 0;
  function toast(msg) { el.toast.textContent = msg; el.toast.classList.add("show"); toastT = 1.8; }
  function showCombo(txt) {
    el.combo.textContent = txt;
    el.combo.classList.add("show");
    setTimeout(() => el.combo.classList.remove("show"), 700);
  }

  /* ===================== HUD ===================== */
  function weatherIcon() {
    if (G.rain > 0.15) return "🌧️";
    if (G.tod > 0.6) return "🌙";
    if (G.tod > 0.3) return "🌇";
    return "☀️";
  }
  function updateHUD() {
    el.hudCoins.textContent = ar(G.money);
    el.hudDist.textContent = ar(Math.floor(G.dist));
    el.hudTimer.textContent = ar(Math.ceil(Math.max(0, G.timeLeft)));
    el.hudTimer.classList.toggle("low", G.timeLeft <= 10);
    if (el.hudSpeed) el.hudSpeed.textContent = ar(Math.round(G.speed));
    if (el.districtChip) el.districtChip.textContent = World.districtOf(G).name + " " + weatherIcon();
    if (G.mission && el.missionName) {
      const cur = missionProgress();
      el.missionName.textContent = G.mission.text;
      el.missionProg.textContent = ar(Math.min(cur, G.mission.need)) + "/" + ar(G.mission.need);
    }
  }
  function setArrow() {
    if (!el.arrow) return;
    if (G.paxState !== "carrying" || !G.dest) { el.arrow.classList.add("hidden"); return; }
    el.arrow.classList.remove("hidden");
    const dx = G.dest.x - G.player.x;
    const dir = Math.abs(dx) < G.laneW * 0.5 ? "up" : dx > 0 ? "right" : "left";
    el.arrow.className = "dir-arrow " + dir;
    el.arrow.textContent = dir === "up" ? "▲" : dir === "right" ? "▶" : "◀";
  }

  /* ===================== المهام ===================== */
  function metricValue(m) {
    if (m === "trips") return G.mTrips;
    if (m === "near") return G.mNear;
    if (m === "money") return G.mMoney;
    return G.mClean;
  }
  function missionProgress() { return Math.max(0, metricValue(G.mission.metric) - G.missionBase); }
  function startMission() {
    const D = World.districtOf(G);
    const list = Missions.forDistrict(D.id);
    const m = list[G.missionIdx % list.length];
    G.mission = m;
    G.missionBase = metricValue(m.metric);
    if (el.mission) el.mission.classList.remove("hidden");
    updateHUD();
  }
  function checkMission() {
    if (!G.mission) return;
    if (missionProgress() >= G.mission.need) {
      const rw = G.mission.rw || [5, 20];
      G.timeLeft = Math.min(G.maxTime, G.timeLeft + rw[0]);
      G.money += rw[1];
      G.missionsDone++;
      GameAudio.deliver();
      popText(G.player.x, G.player.y - 110, "مهمة خلصت", "#63d8c2");
      toast("مهمة خلصت! " + ar(rw[0]) + " ث" + (rw[1] ? " و" + ar(rw[1]) + " جنيه" : "") + " زيادة");
      G.missionIdx++;
      const D = World.districtOf(G);
      const list = Missions.forDistrict(D.id);
      if (G.missionIdx % list.length === 0) nextDistrict();
      else startMission();
    }
  }
  function nextDistrict() {
    G.district++;
    const D = World.districtOf(G);
    G.layout();
    World.makeWeather(G);
    G.bumps.length = 0;
    GameAudio.musicDistrict(D.music);
    GameAudio.districtIn();
    toast("دخلت " + D.name + "!");
    el.mission.classList.add("hidden");
    setTimeout(() => { if (G && G.state === "run") startMission(); }, 1200);
    // ترتيب عربيات الشارع مع الحي الجديد
    for (const c of G.cars) c.y = G.top - rnd(0, 200);
    updateHUD();
  }

  /* ===================== الإدخال ===================== */
  function onDown(x) {
    GameAudio.resume();
    if (!G || G.state !== "run") return;
    G.drag.on = true;
    G.drag.lastX = x;
  }
  function onMove(x) {
    if (!G || !G.drag.on || G.state !== "run") return;
    const dx = x - G.drag.lastX;
    G.drag.lastX = x;
    const sens = 1.5 + save.up.brakes * 0.16;
    G.player.targetX = clamp(G.player.targetX + dx * sens, G.roadX + G.player.w * 0.55, G.roadX + G.roadW - G.player.w * 0.55);
  }
  function onUp() { if (G) { G.drag.on = false; } }

  cv.addEventListener("touchstart", (e) => { e.preventDefault(); onDown(e.touches[0].clientX); }, { passive: false });
  cv.addEventListener("touchmove", (e) => { e.preventDefault(); onMove(e.touches[0].clientX); }, { passive: false });
  cv.addEventListener("touchend", (e) => { e.preventDefault(); onUp(); }, { passive: false });
  cv.addEventListener("touchcancel", () => onUp());
  cv.addEventListener("mousedown", (e) => onDown(e.clientX));
  window.addEventListener("mousemove", (e) => onMove(e.clientX));
  window.addEventListener("mouseup", () => onUp());
  const keys = {};
  window.addEventListener("keydown", (e) => {
    keys[e.key] = true;
    if (e.key === "Escape" && G && G.state === "run") togglePause();
    if (e.key === " " || e.key === "ArrowUp") { if (G && G.state === "run") G.drag.on = true; }
  });
  window.addEventListener("keyup", (e) => {
    keys[e.key] = false;
    if (e.key === " " || e.key === "ArrowUp") { if (G) G.drag.on = false; }
  });
  function applyKeys(dt) {
    if (!G || G.state !== "run") return;
    let dir = 0;
    if (keys.ArrowLeft || keys.a) dir -= 1;
    if (keys.ArrowRight || keys.d) dir += 1;
    if (dir) {
      const v = 620 * dt;
      G.player.targetX = clamp(G.player.targetX + dir * v, G.roadX + G.player.w * 0.55, G.roadX + G.roadW - G.player.w * 0.55);
    }
  }

  /* ===================== التوليد ===================== */
  function density() { return 1 + G.district * 0.35 + G.t / 150; }
  function spawnWave() {
    const maxCars = clamp(Math.round(1 + G.district * 0.6 + G.t / 60), 1, Math.min(3, G.laneCount - 1));
    const lanes = [];
    for (let i = 0; i < G.laneCount; i++) lanes.push(i);
    for (let i = lanes.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = lanes[i]; lanes[i] = lanes[j]; lanes[j] = t; }
    const use = lanes.slice(0, Math.max(1, maxCars));
    for (const li of use) {
      const r = Math.random();
      const kind = r < 0.16 * density() ? "bus" : r < 0.4 ? "tuk" : "car";
      const w = G.laneW * (kind === "bus" ? 0.86 : kind === "tuk" ? 0.52 : 0.7);
      const h = w * (kind === "bus" ? 1.75 : kind === "tuk" ? 1.8 : 1.62);
      G.cars.push({
        x: G.lanes[li], y: G.top - h - rnd(0, 40), w, h,
        variant: kind === "bus" ? "bus" : kind === "tuk" ? "tuk" : pick(["red", "red", "blue", "green", "white", "black"]),
        rel: kind === "bus" ? rnd(-30, 10) : kind === "tuk" ? rnd(-110, -50) : rnd(-60, 50),
        passed: false, wob: rnd(0, 6.28), pushed: 0, puff: rnd(0.2, 1), blink: 0,
      });
    }
  }
  function spawnCoins() {
    const li = (Math.random() * G.laneCount) | 0;
    const n = 3 + ((Math.random() * 3) | 0);
    const w = G.laneW * 0.34;
    for (let i = 0; i < n; i++) G.coins.push({ x: G.lanes[li], y: G.top - 30 - i * (w * 1.5), w, taken: false, t: rnd(0, 6.28) });
  }
  function spawnPax() {
    if (G.paxState !== "none") return;
    const li = (Math.random() * G.laneCount) | 0;
    const w = G.laneW * 0.5;
    const type = Actors.pick();
    const base = (G.district >= 1 ? 11 : 14) + save.up.patience * 2.5;
    const patience = base * type.patience;
    G.pax = {
      x: G.lanes[li], y: G.top - 60, w, h: w * 1.25, t: 0, type: type,
      line: type.line,
      fare: Math.round((20 + G.dist * 0.04) * type.tip * (1 + save.up.meter * 0.1)),
    };
    G.paxState = "waiting";
    G.patienceMax = patience;
    G.patience = patience;
  }
  function spawnBump() {
    const li = (Math.random() * G.laneCount) | 0;
    G.bumps.push({ x: G.lanes[li], y: G.top - 30, w: G.laneW * 0.72, h: 12, hit: false });
  }

  /* ===================== التحديث ===================== */
  function update(dt) {
    if (!G || G.state !== "run") return;
    G.t += dt;
    applyKeys(dt);
    World.update(G, dt);
    GameAudio.rainBed(G.rain);

    G.timeLeft -= dt;
    if (G.timeLeft <= 0) { G.timeLeft = 0; gameOver(); return; }

    const st = 1 + Math.min(4, G.district);
    G.stage = st;

    // السرعة
    G.maxSpeed = 108 + save.up.engine * 12;
    const accel = G.accel + save.up.engine * 4;
    if (G.drag.on) G.speed = Math.min(G.maxSpeed, G.speed + accel * dt);
    else G.speed = Math.max(0, G.speed - (G.decel + save.up.brakes * 12) * dt);

    const move = G.speed * 3.1;
    G.scroll += move * dt;
    G.sideScroll += move * dt * 0.55;
    G.dist += (G.speed * dt) / 3.6;
    G.spin += G.speed * dt * 0.6;

    // اللاعب
    const p = G.player;
    const dx = p.targetX - p.x;
    const follow = 12 + save.up.brakes * 1.3;
    p.vx = dx * Math.min(1, dt * follow);
    p.x += p.vx;
    p.x = clamp(p.x, G.roadX + p.w * 0.55, G.roadX + G.roadW - p.w * 0.55);
    p.tilt += ((-p.vx * 0.0009) - p.tilt) * Math.min(1, dt * 8);

    // دخان الشكمان
    G.dustT -= dt;
    if (G.dustT <= 0 && G.speed > 40) {
      G.dustT = G.drag.on ? 0.045 : 0.14;
      addParticles(p.x + rnd(-p.w * 0.18, p.w * 0.18), p.y + p.h * 0.52, 2, "rgba(205,205,198,.5)", 16, 0.75, 6);
    }

    // مطبات
    G.bumpT -= dt;
    if (G.bumpT <= 0) { G.bumpT = rnd(4.5, 8.5); spawnBump(); }
    for (const b of G.bumps) {
      b.y += move * dt;
      if (!b.hit && Math.abs(b.y - p.y) < p.h * 0.42 && Math.abs(b.x - p.x) < (b.w + p.w) * 0.45) {
        b.hit = true;
        G.jolt = 1;
        shake(9);
        G.speed = Math.max(20, G.speed * 0.82);
        GameAudio.bump();
        vibrate(18);
        popText(p.x, p.y - 70, "مطب", "#ff9b76");
      }
    }
    G.bumps = G.bumps.filter((b) => b.y < H + 30);
    if (G.jolt > 0) G.jolt = Math.max(0, G.jolt - dt * 3.2);

    // عوائق
    for (const c of G.cars) {
      if (c.pushed > 0) {
        c.pushed -= dt;
        c.x += (c.pushDir || 0) * 150 * dt;
        c.x = clamp(c.x, G.roadX + c.w * 0.5, G.roadX + G.roadW - c.w * 0.5);
        c.blink += dt;
      }
      c.y += (move + c.rel) * dt;
      c.wob += dt * 3;
      c.puff -= dt;
      if (c.puff <= 0) {
        c.puff = rnd(0.25, 0.7);
        addParticles(c.x + rnd(-c.w * 0.2, c.w * 0.2), c.y + c.h * 0.5, 1, "rgba(180,180,175,.3)", 10, 0.5, 3);
      }
      if (G.invuln <= 0 && !c.hit) {
        const dxc = Math.abs(c.x - p.x), dyc = Math.abs(c.y - p.y);
        if (dxc < (c.w + p.w) * 0.4 && dyc < (c.h + p.h) * 0.42) { c.hit = true; crash(c); }
      }
      if (!c.passed && c.y > p.y + p.h * 0.5) {
        c.passed = true;
        if (Math.abs(c.x - p.x) < (c.w + p.w) * 0.5 + 14) nearMiss(c);
      }
    }
    G.cars = G.cars.filter((c) => c.y < H + c.h * 1.5);

    // كلاكس
    if (save.up.horn > 0 && G.hornT <= 0) {
      for (const c of G.cars) {
        if (c.y > p.y - p.h * 1.3 && c.y < p.y && Math.abs(c.x - p.x) < (c.w + p.w) * 0.5) {
          c.pushed = 0.9;
          c.pushDir = c.x > p.x ? 1 : -1;
          G.hornT = 3.4 - save.up.horn * 0.5;
          GameAudio.horn();
          vibrate(12);
          break;
        }
      }
    }
    if (G.hornT > 0) G.hornT -= dt;

    // جنيهات
    const mag = save.up.bag * 26 + (G.bagBonus || 0);
    for (const co of G.coins) {
      co.y += move * dt;
      co.t += dt * 6;
      if (mag > 0) {
        const ddx = p.x - co.x, ddy = p.y - co.y, d = Math.hypot(ddx, ddy);
        if (d < mag + 60) { co.x += (ddx / (d || 1)) * 150 * dt; co.y += (ddy / (d || 1)) * 150 * dt; }
      }
      if (!co.taken && Math.abs(co.x - p.x) < (co.w + p.w) * 0.42 && Math.abs(co.y - p.y) < (co.h + p.h) * 0.42) {
        co.taken = true;
        const amt = 1 + Math.floor(save.up.meter / 2);
        G.money += amt; G.mMoney += amt;
        GameAudio.coin(1 + Math.min(0.4, G.combo * 0.03));
        addParticles(co.x, co.y, 6, "#ffc531", 90, 0.45, 4);
        popText(co.x, co.y - 10, arIso(amt), "#ffc531");
        vibrate(8);
      }
    }
    G.coins = G.coins.filter((c) => !c.taken && c.y < H + 60);

    // راكب
    if (G.paxState === "waiting" && G.pax) {
      G.pax.y += move * dt;
      G.pax.t += dt;
      const close = Math.abs(G.pax.x - p.x) < (G.pax.w + p.w) * 0.55 && Math.abs(G.pax.y - p.y) < (G.pax.h + p.h) * 0.55;
      if (close && G.speed <= 26) { pickUp(); }
      else if (close && G.speed > 26 && G.t - (G.slowHint || -9) > 3) {
        G.slowHint = G.t;
        toast("بالراحة عشان يركب!");
      } else if (G.pax.y > H + 80) {
        G.pax = null; G.paxState = "none"; G.paxTimer = rnd(2, 4);
      }
    } else if (G.paxState === "carrying") {
      G.tripT += dt;
      G.patience -= dt;
      el.paxFill.style.width = clamp((G.patience / G.patienceMax) * 100, 0, 100) + "%";
      if (G.patience <= 0) {
        G.paxState = "none"; G.dest = null; G.paxTimer = rnd(2, 4);
        el.paxBar.classList.add("hidden");
        toast("الراكب نزل! الوقت ضاع");
        GameAudio.crash();
        vibrate(30);
      } else if (G.dest) {
        G.dest.y += move * dt;
        if (G.dest.y > p.y - 30) deliver();
        setArrow();
      }
    } else {
      G.paxTimer -= dt;
      if (G.paxTimer <= 0 && G.t > 1) spawnPax();
    }

    // توليد
    G.spawnT -= dt;
    if (G.spawnT <= 0) {
      const base = clamp(1.5 / density(), 0.62, 1.5);
      G.spawnT = base * rnd(0.85, 1.2);
      spawnWave();
    }
    G.coinT -= dt;
    if (G.coinT <= 0) { G.coinT = rnd(1.8, 3.6); spawnCoins(); }

    if (G.invuln > 0) G.invuln -= dt;
    if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
    if (G.shakeT > 0) { G.shakeT -= dt; G.shake *= 0.88; } else G.shake = 0;

    for (const q of G.parts) { q.x += q.vx * dt; q.y += q.vy * dt + move * dt * 0.35; q.life -= dt; }
    G.parts = G.parts.filter((q) => q.life > 0);
    for (const q of G.pops) { q.y -= 34 * dt; q.life -= dt; }
    G.pops = G.pops.filter((q) => q.life > 0);

    if (G.t >= G.nextUpgrade) { G.nextUpgrade += 45; openUpgrade(); }

    GameAudio.engineSpeed(clamp((G.speed - 40) / 120, 0, 1));
    checkMission();
    updateHUD();
  }

  function nearMiss(c) {
    G.combo++;
    G.comboT = 2.4;
    G.nearMiss++;
    G.mNear++;
    const tip = Math.round((2 + Math.min(6, G.combo)) * (G.tipMul || 1));
    G.money += tip;
    G.mMoney += tip;
    GameAudio.nearMiss();
    popText(c.x, G.player.y - 78, "غرز", "#63d8c2");
    if (G.combo >= 3 && G.combo % 3 === 0) showCombo("غرز متتالية!");
    vibrate(10);
  }

  function crash(c) {
    if (window.__god) return;
    const quick = G.t - G.crashT < 5;
    const pen = quick ? 6 : 3;
    G.crashT = G.t;
    G.timeLeft = Math.max(0, G.timeLeft - pen);
    G.combo = 0;
    G.mClean = 0;
    if (G.mission && G.mission.metric === "clean") G.missionBase = 0;
    G.speed = Math.max(30, G.speed * 0.45);
    G.invuln = 1.3;
    shake(16);
    GameAudio.crash();
    vibrate([30, 40, 30]);
    addParticles(c.x, c.y, 18, "#e2603a", 200, 0.6, 5);
    addParticles(c.x, c.y, 10, "#ffc531", 160, 0.5, 4);
    popText(c.x, c.y, "ناقص " + arIso(pen) + " ث", "#ff7a55");
    toast(quick ? "خبطة تانية! ناقص ٦ ث" : "خبطة! ناقص ٣ ث");
    updateHUD();
  }

  function pickUp() {
    const type = G.pax ? G.pax.type : Actors.TYPES[1];
    G.paxState = "carrying";
    G.paxType = type;
    G.paxFare = G.pax ? G.pax.fare : 40;
    G.patience = G.patienceMax;
    G.tripT = 0;
    G.money += Math.round(G.paxFare * 0.4);
    G.mMoney += Math.round(G.paxFare * 0.4);
    const dist = 130 + G.district * 30 + rnd(0, 60);
    G.dest = { y: G.top - 200 - dist * 0.6, x: pick(G.lanes) };
    GameAudio.board();
    addParticles(G.pax.x, G.pax.y, 14, "#63d8c2", 140, 0.6, 4);
    popText(G.pax.x, G.pax.y - 24, "اركب", "#63d8c2");
    toast(type.name + ": " + type.line);
    vibrate(20);
    G.pax = null;
    el.paxBar.classList.remove("hidden");
    if (el.paxLabel) el.paxLabel.textContent = type.name;
    setArrow();
  }

  function deliver() {
    const type = G.paxType || Actors.TYPES[1];
    const fare = Math.round((G.paxFare || 40) * (1 + save.up.meter * 0.1));
    const bonusTime = 4 + G.patience * 0.55;
    const speedBonus = Math.round(G.speed * 0.25);
    const total = fare + speedBonus;
    G.money += total; G.mMoney += total;
    G.timeLeft = Math.min(G.maxTime, G.timeLeft + bonusTime);
    G.trips++; G.mTrips++; G.mClean++;
    GameAudio.deliver();
    vibrate([15, 30, 15]);
    addParticles(G.player.x, G.player.y - 40, 22, "#ffc531", 190, 0.8, 5);
    popText(G.player.x, G.player.y - 60, arIso(total) + " جنيه", "#ffc531");
    popText(G.player.x, G.player.y - 128, arIso(Math.round(bonusTime)) + " ث", "#63d8c2");
    toast("وصلت! " + ar(total) + " جنيه و" + ar(Math.round(bonusTime)) + " ثانية");
    G.paxState = "none"; G.dest = null; G.paxTimer = rnd(1.2, 2.6);
    el.paxBar.classList.add("hidden");
    el.paxFill.style.width = "0%";
    if (el.arrow) el.arrow.classList.add("hidden");
    checkMission();
  }

  /* ===================== شاشة التطوير ===================== */
  const CARD_POOL = [
    { id: "time", name: "٨ ثواني زيادة", desc: "وقت على العدّاد على طول", apply: () => { G.timeLeft = Math.min(G.maxTime, G.timeLeft + 8); } },
    { id: "money", name: "٤٠ جنيه", desc: "كاش في الجيب", apply: () => { G.money += 40; G.mMoney += 40; } },
    { id: "speed", name: "١٢ سرعة زيادة", desc: "سرعة قصوى أعلى للمشوار", apply: () => { G.maxSpeed += 12; G.accel += 3; } },
    { id: "patience", name: "٤ ثواني صبر زيادة", desc: "الركاب يستحملوا أكتر", apply: () => { G.patienceMax += 4; G.patience += 4; } },
    { id: "magnet", name: "لمّ الجنيهات", desc: "جنيهات بتتلمّ من بعيد", apply: () => { G.bagBonus = (G.bagBonus || 0) + 60; } },
    { id: "combo", name: "غرز أغلى", desc: "إكرامية الغرز ×٢", apply: () => { G.tipMul = (G.tipMul || 1) * 2; } },
  ];
  function openUpgrade() {
    if (!G || G.state !== "run") return;
    G.state = "upgrade";
    GameAudio.musicDuck(true);
    const picks = [];
    const pool = CARD_POOL.slice();
    for (let i = 0; i < 3 && pool.length; i++) picks.push(pool.splice((Math.random() * pool.length) | 0, 1)[0]);
    el.upCards.innerHTML = "";
    picks.forEach((c) => {
      const b = document.createElement("button");
      b.className = "up-choice";
      b.innerHTML = '<span class="uc-name">' + c.name + "</span><span class=\"uc-desc\">" + c.desc + "</span>";
      b.addEventListener("click", () => {
        c.apply();
        GameAudio.upgrade();
        vibrate(20);
        el.upgrade.classList.add("hidden");
        G.state = "run";
        GameAudio.musicDuck(false);
        updateHUD();
      });
      el.upCards.appendChild(b);
    });
    el.upgrade.classList.remove("hidden");
  }

  /* ===================== الرسم ===================== */
  function render() {
    const p = G.player;
    const hb = ctx.createLinearGradient(0, 0, 0, G.top);
    hb.addColorStop(0, "#0a2626"); hb.addColorStop(1, "#123c39");
    ctx.fillStyle = hb;
    ctx.fillRect(0, 0, W, G.top);

    ctx.save();
    if (G.shake > 0.5) ctx.translate(rnd(-G.shake, G.shake) * 0.5, rnd(-G.shake, G.shake) * 0.5);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, G.top, W, H - G.top);
    ctx.clip();

    World.draw(ctx, G);

    for (const b of G.bumps) World.drawBump(ctx, b, W);

    if (G.dest) {
      const y = G.dest.y;
      const g2 = ctx.createLinearGradient(0, y - 46, 0, y + 16);
      g2.addColorStop(0, "rgba(99,216,194,0)");
      g2.addColorStop(1, "rgba(99,216,194,.20)");
      ctx.fillStyle = g2;
      ctx.fillRect(G.roadX, y - 46, G.roadW, 62);
      ctx.fillStyle = "rgba(120,235,212,.85)";
      ctx.fillRect(G.roadX, y + 12, G.roadW, 5);
      for (let i = 0; i < 3; i++) {
        const ay = y + 2 - i * 15;
        ctx.globalAlpha = 0.85 - i * 0.24;
        ctx.fillStyle = "rgba(150,248,226,.95)";
        for (const side of [0, 1]) {
          const ax = side ? G.roadX + G.roadW - 13 : G.roadX + 5;
          ctx.beginPath();
          ctx.moveTo(ax, ay - 7); ctx.lineTo(ax + 8, ay); ctx.lineTo(ax, ay + 7);
          ctx.closePath(); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.direction = "rtl";
      ctx.font = "800 " + Math.round(W * 0.04) + "px system-ui,sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const tw2 = ctx.measureText("وصّل هنا").width;
      ctx.fillStyle = "rgba(8,34,31,.66)";
      roundRect(ctx, W / 2 - tw2 / 2 - 12, y - 24, tw2 + 24, 26, 13);
      ctx.fill();
      ctx.fillStyle = "#d9fff6";
      ctx.fillText("وصّل هنا", W / 2, y - 11);
      ctx.restore();
    }

    for (const co of G.coins) {
      const s = co.w * (0.92 + Math.sin(co.t) * 0.08);
      drawSprite(IMG.coin, co.x, co.y, s, s, 0, 1);
    }

    if (G.pax) {
      const bob = Math.sin(G.pax.t * 4) * 2;
      Actors.draw(ctx, G.pax.type, G.pax.x, G.pax.y + bob, G.pax.w, G.pax.h, G.pax.t);
      // بالون الكلام
      if (G.pax.y > G.top + 60) Actors.bubble(ctx, G.pax.x, G.pax.y - G.pax.h * 0.75, G.pax.line, W, clamp((G.pax.y - G.top) / 90, 0, 1));
      // علامة استعجال
      const wait = clamp(1 - (G.pax.y - G.top) / (H - G.top), 0, 1);
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = wait > 0.55 ? "#ffc531" : "#63d8c2";
      ctx.beginPath(); ctx.arc(G.pax.x + G.pax.w * 0.42, G.pax.y - G.pax.h * 0.5 + Math.sin(G.pax.t * 6) * 2, 4, 0, 6.3); ctx.fill();
      ctx.restore();
    }

    for (const c of G.cars) {
      const rot = Math.sin(c.wob) * 0.014;
      drawSprite(IMG[c.variant] || IMG.red, c.x, c.y, c.w, c.h, rot, 1);
      // نور فرامل / إشارة
      const braking = c.rel < -20;
      ctx.save();
      ctx.globalAlpha = braking ? 0.85 : 0.35;
      ctx.fillStyle = braking ? "#ff4a3a" : "#8a2a22";
      const ly = c.y + c.h * 0.42;
      ctx.fillRect(c.x - c.w * 0.34, ly, c.w * 0.16, c.h * 0.05);
      ctx.fillRect(c.x + c.w * 0.18, ly, c.w * 0.16, c.h * 0.05);
      ctx.restore();
      if (c.pushed > 0 && Math.sin(c.blink * 18) > 0) {
        ctx.save();
        ctx.fillStyle = "#ffc531";
        ctx.beginPath(); ctx.arc(c.x - c.w * 0.5, c.y - c.h * 0.2, 4, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.arc(c.x + c.w * 0.5, c.y - c.h * 0.2, 4, 0, 6.3); ctx.fill();
        ctx.restore();
      }
    }

    for (const q of G.parts) {
      ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
      ctx.fillStyle = q.color;
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.size, 0, 6.3);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // اللاعب
    const flick = G.invuln > 0 && Math.floor(G.invuln * 12) % 2 === 0;
    const jy = G.jolt > 0 ? Math.sin(G.jolt * 22) * 3 : 0;
    ctx.save();
    ctx.globalAlpha = flick ? 0.45 : 1;
    ctx.fillStyle = "rgba(0,0,0,.3)";
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y + p.h * 0.34, p.w * 0.44, p.w * 0.2, 0, 0, 6.3);
    ctx.fill();
    Actors.wheels(ctx, p.x, p.y + jy, p.w, p.h, G.spin);
    drawSprite(IMG.taxi, p.x, p.y + jy, p.w, p.h, p.tilt, 1);
    if (G.paxState === "carrying" && G.paxType) {
      const hy = p.y + jy + p.h * 0.22;
      ctx.save();
      ctx.fillStyle = G.paxType.skin || "#d8a87c";
      ctx.beginPath(); ctx.arc(p.x, hy, p.w * 0.15, 0, 6.3); ctx.fill();
      ctx.fillStyle = G.paxType.hair || "#241a14";
      ctx.beginPath(); ctx.arc(p.x, hy, p.w * 0.15, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
      ctx.restore();
    }
    // فرامل
    ctx.globalAlpha = G.drag.on ? 0.25 : 0.9;
    ctx.fillStyle = "#ff4a3a";
    const py = p.y + jy + p.h * 0.44;
    ctx.fillRect(p.x - p.w * 0.34, py, p.w * 0.16, p.h * 0.035);
    ctx.fillRect(p.x + p.w * 0.18, py, p.w * 0.16, p.h * 0.035);
    ctx.restore();

    World.drawLight(ctx, G);

    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const q of G.pops) {
      ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
      ctx.font = "800 " + Math.round(W * 0.058) + "px system-ui,sans-serif";
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = "rgba(6,26,26,.85)";
      const pyy = Math.max(G.top + 26, q.y);
      const tw = ctx.measureText(q.text).width;
      const qx = Math.min(Math.max(q.x, tw / 2 + 10), W - tw / 2 - 10);
      ctx.strokeText(q.text, qx, pyy);
      ctx.fillStyle = q.color;
      ctx.fillText(q.text, qx, pyy);
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    World.drawWeather(ctx, G);
    ctx.restore();
    ctx.restore();

    const vg = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.34, W / 2, H * 0.55, Math.max(W, H) * 0.8);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,.42)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  /* ===================== الحلقة ===================== */
  let last = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!last) last = ts;
    let dt = (ts - last) / 1000;
    last = ts;
    dt = Math.min(dt, 0.05);
    if (G && (G.state === "run" || G.state === "ready")) { update(dt); render(); }
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) el.toast.classList.remove("show"); }
  }

  /* ===================== الشاشات ===================== */
  function showScreen(name) {
    el.menu.classList.toggle("hidden", name !== "menu");
    el.play.classList.toggle("hidden", name !== "play");
    el.over.classList.toggle("hidden", name !== "over");
    el.garage.classList.toggle("hidden", name !== "garage");
  }
  function refreshMenu() {
    el.menuCoins.textContent = ar(save.coins);
    el.menuBest.textContent = ar(save.best);
    el.garageCoins.textContent = ar(save.coins);
    el.btnSound.textContent = save.muted ? "🔇" : "🔊";
  }

  function startRun() {
    GameAudio.resume();
    save.plays++; persist();
    G = makeGame();
    resize();
    showScreen("play");
    el.paxBar.classList.add("hidden");
    const hint = document.getElementById("hint");
    if (hint && save.plays <= 4) {
      hint.classList.remove("hidden", "out");
      setTimeout(() => hint.classList.add("out"), 5000);
      setTimeout(() => hint.classList.add("hidden"), 5600);
    }
    if (el.arrow) el.arrow.classList.add("hidden");
    startMission();
    updateHUD();
    GameAudio.musicDistrict(World.districtOf(G).music);
    GameAudio.musicStage(1);
    GameAudio.musicStart();
    GameAudio.engineStart();
    let n = 3;
    el.countdown.classList.remove("hidden");
    el.countdown.style.fontSize = "";
    el.countdown.textContent = ar(n);
    GameAudio.click();
    const tick = () => {
      n--;
      if (n > 0) { el.countdown.textContent = ar(n); GameAudio.click(); setTimeout(tick, 600); }
      else {
        el.countdown.textContent = "يلا!";
        GameAudio.horn();
        setTimeout(() => el.countdown.classList.add("hidden"), 360);
        G.state = "run";
      }
    };
    setTimeout(tick, 600);
  }

  function togglePause() {
    if (!G) return;
    if (G.state === "run") {
      G.state = "paused";
      el.countdown.classList.remove("hidden");
      el.countdown.style.fontSize = Math.round(W * 0.065) + "px";
      el.countdown.textContent = "إيقاف مؤقت";
      GameAudio.engineStop();
      GameAudio.musicDuck(true);
      GameAudio.rainBed(0);
    } else if (G.state === "paused") {
      G.state = "run";
      el.countdown.classList.add("hidden");
      el.countdown.style.fontSize = "";
      GameAudio.musicDuck(false);
      GameAudio.engineStart();
    }
  }

  function gameOver() {
    G.state = "dead";
    GameAudio.engineStop();
    GameAudio.musicStop();
    GameAudio.rainBed(0);
    GameAudio.timeUp();
    const earned = G.money;
    save.coins += earned;
    const newBest = G.money > save.best;
    if (newBest) save.best = G.money;
    persist();
    el.overScore.textContent = ar(earned);
    if (el.overDist) el.overDist.textContent = ar(Math.floor(G.dist));
    el.overCoins.textContent = ar(earned);
    el.overBest.textContent = ar(save.best);
    if (el.overTrips) el.overTrips.textContent = ar(G.trips);
    el.overNew.classList.toggle("hidden", !newBest);
    showScreen("over");
    refreshMenu();
    vibrate([40, 60, 40]);
  }

  /* ===================== الورشة ===================== */
  function renderGarage() {
    el.upList.innerHTML = "";
    for (const u of UPGRADES) {
      const lvl = save.up[u.id];
      const maxed = lvl >= u.costs.length || u.costs[lvl] === 0;
      const cost = maxed ? 0 : u.costs[lvl];
      const card = document.createElement("div");
      card.className = "up-card";
      let dots = "";
      for (let i = 0; i < 5; i++) dots += '<i class="' + (i < lvl ? "on" : "") + '"></i>';
      card.innerHTML =
        '<div class="up-ico">' + u.icon + "</div>" +
        '<div class="up-body"><div class="up-name">' + u.name + "</div>" +
        '<div class="up-desc">' + u.desc + "</div>" +
        '<div class="up-dots">' + dots + "</div></div>" +
        '<button class="up-buy"' + (maxed || save.coins < cost ? " disabled" : "") + ">" +
        (maxed ? "خلص" : '<img src="' + COIN_URL + '" alt="">' + ar(cost)) + "</button>";
      if (!maxed) {
        card.querySelector("button").addEventListener("click", () => {
          if (save.coins < cost) { toast("محتاج " + ar(cost - save.coins) + " جنيه كمان"); return; }
          save.coins -= cost; save.up[u.id] = lvl + 1; persist();
          GameAudio.upgrade(); vibrate(25);
          refreshMenu(); renderGarage();
        });
      }
      el.upList.appendChild(card);
    }
  }

  /* ===================== الأزرار ===================== */
  $("btn-play").addEventListener("click", () => { GameAudio.resume(); GameAudio.click(); startRun(); });
  $("btn-retry").addEventListener("click", () => { GameAudio.click(); startRun(); });
  $("btn-home").addEventListener("click", () => {
    GameAudio.click();
    G = makeGame(); resize();
    showScreen("menu"); refreshMenu(); GameAudio.musicStop(); GameAudio.rainBed(0);
  });
  $("btn-garage").addEventListener("click", () => { GameAudio.click(); renderGarage(); showScreen("garage"); refreshMenu(); });
  $("btn-garage-back").addEventListener("click", () => { GameAudio.click(); showScreen("menu"); refreshMenu(); });
  el.btnSound.addEventListener("click", () => {
    save.muted = !save.muted; persist();
    GameAudio.setMuted(save.muted);
    if (!save.muted) GameAudio.click();
    refreshMenu();
  });
  $("btn-pause").addEventListener("click", (e) => { e.stopPropagation(); GameAudio.click(); togglePause(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && G && G.state === "run") togglePause(); });

  /* ===================== التشغيل ===================== */
  function boot() {
    try {
      const coinUrl = IMG.coin.toDataURL ? IMG.coin.toDataURL() : IMG.coin.src;
      COIN_URL = coinUrl;
      document.querySelectorAll('img[src="art/coin.png"]').forEach((im) => { im.src = coinUrl; });
      const bg = document.querySelector(".menu-bg");
      if (bg && IMG.menuBg && IMG.menuBg.toDataURL) bg.style.backgroundImage = "url(" + IMG.menuBg.toDataURL() + ")";
    } catch (e) {}
    GameAudio.setMuted(save.muted);
    refreshMenu();
    G = makeGame();
    resize();
    showScreen("menu");
    G.state = "ready";
    render();
    requestAnimationFrame(loop);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* ===================== أدوات اختبار ===================== */
  window.__dbg = function () {
    return G ? {
      state: G.state, time: +G.timeLeft.toFixed(1), dist: Math.round(G.dist), money: G.money,
      trips: G.trips, speed: Math.round(G.speed), cars: G.cars.length, pax: G.paxState,
      stage: G.stage, district: G.district, dname: World.districtOf(G).name,
      tod: +G.tod.toFixed(2), rain: +G.rain.toFixed(2), W: W, H: H,
      mission: G.mission ? G.mission.text + " " + missionProgress() + "/" + G.mission.need : "-",
    } : null;
  };
  window.__god = false;
  window.__kill = function () { if (G && G.state === "run") G.timeLeft = 0.01; };
  window.__setTime = function (v) { if (G) G.timeLeft = v; };
  window.__pop = function (t) { if (G) popText(G.player.x + 60, G.player.y - 40, t || "غرز", "#63d8c2"); };
  window.__popAt = function (x, y, t, col) { if (G) popText(x, y, t, col || "#63d8c2"); };
  window.__district = function (n) { if (G) { G.district = n; G.layout(); World.makeWeather(G); GameAudio.musicDistrict(World.districtOf(G).music); } };
  window.__tod = function (v) { if (G) { G.todLock = v; G.tod = v; } };
  window.__rain = function (v) { if (G) { G.rain = v; G.rainLock = v; if (v > 0.1) G.districtT = Math.max(G.districtT, 60); } };
  window.__wiper = function (v) { if (G) { G.wiperA = v; G.wiperHold = 999; } };
  window.__upgrade = function () { openUpgrade(); };
  window.__mission = function () { if (G) startMission(); };
  window.__setMission = function (i) { if (G) { G.missionIdx = i; startMission(); } };
  window.__bump = function () { if (G) G.bumps.push({ x: G.player.x, y: G.player.y - 10, w: G.laneW * 0.72, h: 12, hit: false }); };
  window.__win = function () { if (G && G.mission) G.missionBase = metricValue(G.mission.metric) - G.mission.need; };
  window.__pickup = function () {
    if (!G || G.state !== "run") return;
    const type = Actors.pick();
    G.pax = { x: G.player.x, y: G.player.y, w: G.laneW * 0.5, h: G.laneW * 0.6, t: 0, type: type, line: type.line, fare: 60 };
    G.paxState = "waiting";
    G.patienceMax = 16;
    pickUp();
  };
  window.__paxWait = function (t) {
    if (!G || G.state !== "run") return;
    const type = Actors.TYPES[t % Actors.TYPES.length];
    G.pax = { x: G.lanes[1], y: G.player.y - 120, w: G.laneW * 0.5, h: G.laneW * 0.62, t: 0, type: type, line: type.line, fare: 60 };
    G.paxState = "waiting";
  };
  window.__pax = function () { if (G) { G.paxState = "none"; G.pax = null; G.paxTimer = 0; } };
  window.__slow = function () { if (G) { G.speed = 12; G.cruise = 12; } };
})();
