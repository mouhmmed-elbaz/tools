/* تاكسي القاهرة — v2 (الوقت هو الصحة) */
(function () {
  "use strict";

  /* ===================== التخزين ===================== */
  const SAVE_KEY = "cairo_taxi_v2";
  const DEFAULT_SAVE = {
    best: 0, coins: 0, muted: false, plays: 0,
    up: { engine: 0, brakes: 0, horn: 0, meter: 0, patience: 0, bag: 0 },
  };
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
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
  };

  /* ===================== الصور ===================== */
  const IMG = window.Sprites.build();
  let COIN_URL = "art/coin.png";
  const PNG = {
    taxi: "art/taxi_top.png", red: "art/car_red.png", blue: "art/car_blue.png",
    green: "art/car_green.png", white: "art/car_white.png", black: "art/car_black.png",
    bus: "art/microbus.png", coin: "art/coin.png", pax: "art/passenger.png",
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
      timeLeft: 60, maxTime: 99,
      speed: 45, cruise: 0, throttle: false,
      maxSpeed: 120, accel: 52, decel: 34, brakePower: 1,
      combo: 0, comboT: 0, nearMiss: 0,
      crashT: -99, invuln: 0, shake: 0, shakeT: 0,
      cars: [], coins: [], pax: null, paxState: "none", paxTimer: 1.2,
      patience: 0, patienceMax: 0, dest: null, destDir: 0, tripT: 0,
      parts: [], pops: [], scroll: 0, sideScroll: 0,
      spawnT: 0, coinT: 1.2, hornT: 0, dustT: 0, nextUpgrade: 45, upgQueue: 0,
      stage: 1, night: 0,
      player: { x: 0, y: 0, w: 0, h: 0, vx: 0, tilt: 0, targetX: 0 },
      drag: { on: false, x: 0, lastX: 0 },
      laneCount: 3, laneW: 0, lanes: [], roadX: 0, roadW: 0, top: 76,
    };
    g.layout = function () {
      g.roadW = Math.min(W - 26, Math.max(W * 0.8, 258), 470);
      g.roadX = (W - g.roadW) / 2;
      g.laneCount = g.roadW < 350 ? 3 : 4;
      g.laneW = g.roadW / g.laneCount;
      g.lanes = [];
      for (let i = 0; i < g.laneCount; i++) g.lanes.push(g.roadX + g.laneW * (i + 0.5));
      const pw = clamp(g.laneW * 0.68, 44, 86);
      g.player.w = pw;
      g.player.h = pw * 1.55;
      g.player.y = H - Math.max(150, H * 0.22);
      const hr = document.querySelector(".hud-row");
      const hrBottom = hr ? hr.getBoundingClientRect().bottom : 0;
      g.top = Math.max(70, Math.round(hrBottom + 34));
      g.player.x = clamp(g.player.x || W / 2, g.roadX + pw * 0.55, g.roadX + g.roadW - pw * 0.55);
      g.player.targetX = g.player.x;
    };
    g.layout();
    g.player.x = W / 2;
    g.player.targetX = W / 2;
    return g;
  }

  /* ===================== نصوص ومؤثرات ===================== */
  function addParticles(x, y, n, color, spread, life, size) {
    for (let i = 0; i < n; i++) {
      G.parts.push({ x, y, vx: rnd(-spread, spread), vy: rnd(-spread, spread) - 40, life: rnd(life * 0.6, life), max: life, color, size: rnd(size * 0.6, size) });
    }
  }
  function popText(x, y, text, color) { G.pops.push({ x, y, text, color: color || "#ffc531", life: 0.9, max: 0.9 }); }
  function shake(a) { G.shake = Math.max(G.shake, a); G.shakeT = 0.35; }
  let toastT = 0;
  function toast(msg) { el.toast.textContent = msg; el.toast.classList.add("show"); toastT = 1.5; }
  function showCombo(txt) {
    el.combo.textContent = txt;
    el.combo.classList.add("show");
    setTimeout(() => el.combo.classList.remove("show"), 600);
  }

  /* ===================== HUD ===================== */
  function updateHUD() {
    el.hudCoins.textContent = G.money;
    el.hudDist.textContent = Math.floor(G.dist);
    el.hudTimer.textContent = Math.max(0, G.timeLeft).toFixed(1);
    el.hudTimer.classList.toggle("low", G.timeLeft <= 10);
    if (el.hudSpeed) el.hudSpeed.textContent = Math.round(G.speed);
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

  /* ===================== الطريق ===================== */
  function drawRoad() {
    ctx.fillStyle = "#2a3b3a";
    ctx.fillRect(0, G.top, W, H - G.top);
    const grad = ctx.createLinearGradient(G.roadX, 0, G.roadX + G.roadW, 0);
    grad.addColorStop(0, "#3b4744"); grad.addColorStop(0.5, "#454f4b"); grad.addColorStop(1, "#3b4744");
    ctx.fillStyle = grad;
    ctx.fillRect(G.roadX, G.top, G.roadW, H - G.top);
    ctx.fillStyle = "#e9e2c9";
    ctx.fillRect(G.roadX + 3, G.top, 3, H - G.top);
    ctx.fillRect(G.roadX + G.roadW - 6, G.top, 3, H - G.top);
    ctx.fillStyle = "rgba(233,226,201,.5)";
    const dashH = 34, gap = 30, off = (G.scroll % (dashH + gap));
    for (let i = 1; i < G.laneCount; i++) {
      const x = G.roadX + G.laneW * i - 1.5;
      for (let y = G.top - dashH + off; y < H; y += dashH + gap) {
        const yy = Math.max(y, G.top);
        ctx.fillRect(x, yy, 3, Math.min(dashH, y + dashH - yy));
      }
    }
    const sw = G.roadX;
    ctx.fillStyle = "#2b3a37";
    ctx.fillRect(0, G.top, sw, H - G.top);
    ctx.fillRect(G.roadX + G.roadW, G.top, W - G.roadX - G.roadW, H - G.top);
    if (sw > 12) {
      const period = 150;
      const off2 = ((G.sideScroll % period) + period) % period;
      let idx = 0;
      for (let y = G.top - period + off2; y < H + period; y += period) {
        for (let side = 0; side < 2; side++) {
          const bw = sw - 8;
          const bx = side === 0 ? 4 : G.roadX + G.roadW + 4;
          const lit = (idx + side) % 2 === 0;
          ctx.fillStyle = side === 0 ? "#33534d" : "#2b4842";
          roundRect(ctx, bx, y + 30, bw, 84, 4);
          ctx.fill();
          ctx.fillStyle = "#e2603a";
          ctx.fillRect(bx, y + 30, bw, 11);
          ctx.fillStyle = "#f4e9cf";
          for (let k = 0; k < bw; k += 12) ctx.fillRect(bx + k, y + 30, 6, 11);
          if (lit) {
            const gl = ctx.createLinearGradient(0, y + 46, 0, y + 106);
            gl.addColorStop(0, "rgba(255,205,110,.85)");
            gl.addColorStop(1, "rgba(255,160,60,.35)");
            ctx.fillStyle = gl;
            ctx.fillRect(bx + 5, y + 46, bw - 10, 52);
            ctx.fillStyle = "rgba(60,30,10,.45)";
            ctx.fillRect(bx + 5, y + 68, bw - 10, 4);
          } else {
            ctx.fillStyle = "rgba(10,25,22,.6)";
            ctx.fillRect(bx + 5, y + 46, bw - 10, 52);
          }
          if (idx % 2 === 1) {
            const px = side === 0 ? bx + bw - 3 : bx + 3;
            ctx.strokeStyle = "#8d8a76"; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(px, y + 30); ctx.lineTo(px, y - 18); ctx.stroke();
            ctx.fillStyle = "rgba(255,214,120,.9)";
            ctx.beginPath(); ctx.arc(px, y - 20, 4, 0, 6.3); ctx.fill();
            const lg = ctx.createRadialGradient(px, y - 20, 2, px, y - 20, 34);
            lg.addColorStop(0, "rgba(255,205,110,.30)");
            lg.addColorStop(1, "rgba(255,205,110,0)");
            ctx.fillStyle = lg;
            ctx.beginPath(); ctx.arc(px, y - 20, 34, 0, 6.3); ctx.fill();
          }
          if (idx % 2 === 0) {
            const px2 = bx + bw / 2, py = y - 6;
            ctx.strokeStyle = "#3a2a1e"; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.moveTo(px2, py + 40); ctx.quadraticCurveTo(px2 + (side ? -4 : 4), py + 18, px2, py); ctx.stroke();
            ctx.fillStyle = "#1f4a3c";
            for (let k = -2; k <= 2; k++) {
              ctx.beginPath();
              ctx.ellipse(px2 + k * 8, py - 2 + Math.abs(k) * 3.5, 11, 4, k * 0.55, 0, 6.3);
              ctx.fill();
            }
          }
        }
        idx++;
      }
      ctx.fillStyle = "rgba(233,226,201,.45)";
      ctx.fillRect(sw - 4, G.top, 3, H - G.top);
      ctx.fillRect(G.roadX + G.roadW + 1, G.top, 3, H - G.top);
    }
  }

  function drawNight() {
    if (G.night <= 0) return;
    ctx.save();
    ctx.globalAlpha = Math.min(0.5, G.night * 0.5);
    ctx.fillStyle = "#0a1c3a";
    ctx.fillRect(0, G.top, W, H - G.top);
    ctx.restore();
  }

  window.__dbg = function () {
    return G ? {
      state: G.state, time: +G.timeLeft.toFixed(1), dist: Math.round(G.dist), money: G.money,
      trips: G.trips, speed: Math.round(G.speed), cars: G.cars.length, pax: G.paxState,
      stage: G.stage, W: W, H: H,
    } : null;
  };
  window.__kill = function () { if (G && G.state === "run") { G.timeLeft = 0.01; } };
  window.__setTime = function (v) { if (G) G.timeLeft = v; };
  window.__pop = function (t) { if (G) popText(G.player.x + 60, G.player.y - 40, t || "غرز", "#63d8c2"); };
  window.__popAt = function (x, y, t, col) { if (G) popText(x, y, t, col || "#63d8c2"); };
  window.__popOver = function (t, col) { if (G) popText(G.player.x, G.player.y - 78, t, col || "#63d8c2"); };
  window.__stage = function (n) { if (G) G.t = n === 1 ? 0 : n === 2 ? 31 : n === 3 ? 61 : n === 4 ? 121 : 181; };
  window.__upgrade = function () { openUpgrade(); };
  window.__pickup = function () {
    if (!G || G.state !== "run") return;
    G.pax = { x: G.player.x, y: G.player.y, w: G.laneW * 0.5, h: G.laneW * 0.6, t: 0, fare: 60 };
    G.paxState = "waiting";
    pickUp();
  };
  window.__pax = function () { if (G) { G.paxState = "none"; G.pax = null; G.paxTimer = 0; } };
  window.__slow = function () { if (G) { G.speed = 12; G.cruise = 12; } };

  /* ===================== المراحل ===================== */
  function stageOf(t) { return t < 30 ? 1 : t < 60 ? 2 : t < 120 ? 3 : t < 180 ? 4 : 5; }

  /* ===================== التوليد ===================== */
  function spawnWave() {
    const st = G.stage;
    const maxCars = st === 1 ? 1 : st === 2 ? 2 : st === 3 ? 2 : 3;
    const n = Math.min(maxCars, G.laneCount - 1) * (Math.random() < 0.45 ? 1 : 1);
    const lanes = [];
    for (let i = 0; i < G.laneCount; i++) lanes.push(i);
    for (let i = lanes.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = lanes[i]; lanes[i] = lanes[j]; lanes[j] = t; }
    const use = lanes.slice(0, Math.max(1, Math.min(n, G.laneCount - 1)));
    for (const li of use) {
      const r = Math.random();
      const kind = r < (st >= 2 ? 0.2 : 0.08) ? "bus" : (r < 0.42 && st >= 2) ? "tuk" : "car";
      const w = G.laneW * (kind === "bus" ? 0.86 : kind === "tuk" ? 0.52 : 0.7);
      const h = w * (kind === "bus" ? 1.75 : kind === "tuk" ? 1.8 : 1.62);
      G.cars.push({
        x: G.lanes[li], y: G.top - h - rnd(0, 40), w, h,
        variant: kind === "bus" ? "bus" : kind === "tuk" ? "tuk" : pick(["red", "red", "blue", "green", "white", "black"]),
        rel: kind === "bus" ? rnd(-30, 10) : kind === "tuk" ? rnd(-110, -50) : rnd(-60, 50),
        passed: false, wob: rnd(0, 6.28), pushed: 0,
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
    const patience = (G.stage >= 4 ? 9 : 14) + save.up.patience * 2.5;
    G.pax = { x: G.lanes[li], y: G.top - 60, w, h: w * 1.25, t: 0, fare: Math.round((22 + G.dist * 0.04) * (1 + save.up.meter * 0.1)) };
    G.paxState = "waiting";
    G.patienceMax = patience;
    G.patience = patience;
  }

  /* ===================== التحديث ===================== */
  function update(dt) {
    if (!G || G.state !== "run") return;
    G.t += dt;
    applyKeys(dt);

    // الوقت هو الصحة
    G.timeLeft -= dt;
    if (G.timeLeft <= 0) { G.timeLeft = 0; gameOver(); return; }

    // مرحلة
    const st = stageOf(G.t);
    if (st !== G.stage) {
      G.stage = st;
      const names = { 2: "زحمة!", 3: "شغل في الطريق", 4: "الراكب مستعجل", 5: "على الحافة" };
      if (names[st]) toast(names[st]);
      GameAudio.musicStage(st);
    }

    // السرعة: ضغط = بنزين
    G.maxSpeed = 108 + save.up.engine * 12;
    const accel = G.accel + save.up.engine * 4;
    if (G.drag.on) G.speed = Math.min(G.maxSpeed, G.speed + accel * dt);
    else G.speed = Math.max(0, G.speed - (G.decel + save.up.brakes * 12) * dt);

    G.scroll += G.speed * 3.1 * dt;
    G.sideScroll += G.speed * 3.1 * dt * 0.55;
    G.dist += (G.speed * dt) / 3.6;
    G.night = clamp((G.t - 90) / 120, 0, 1) * 0.8;

    // اللاعب
    const p = G.player;
    const dx = p.targetX - p.x;
    const follow = 12 + save.up.brakes * 1.3;
    p.vx = dx * Math.min(1, dt * follow);
    p.x += p.vx;
    p.x = clamp(p.x, G.roadX + p.w * 0.55, G.roadX + G.roadW - p.w * 0.55);
    p.tilt += ((-p.vx * 0.0009) - p.tilt) * Math.min(1, dt * 8);

    G.dustT -= dt;
    if (G.dustT <= 0 && G.speed > 80) {
      G.dustT = 0.07;
      addParticles(p.x + rnd(-p.w * 0.35, p.w * 0.35), p.y + p.h * 0.45, 1, "rgba(220,210,180,.45)", 12, 0.5, 3);
    }

    // عوائق
    const move = G.speed * 3.1;
    for (const c of G.cars) {
      if (c.pushed > 0) {
        c.pushed -= dt;
        c.x += (c.pushDir || 0) * 150 * dt;
        c.x = clamp(c.x, G.roadX + c.w * 0.5, G.roadX + G.roadW - c.w * 0.5);
      }
      c.y += (move + c.rel) * dt;
      c.wob += dt * 3;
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

    // كلاكس أوتوماتيك لو التطوير موجود وفي عربية قدامك قريبة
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
        G.money += 1 + Math.floor(save.up.meter / 2);
        GameAudio.coin(1 + Math.min(0.4, G.combo * 0.03));
        addParticles(co.x, co.y, 6, "#ffc531", 90, 0.45, 4);
        popText(co.x, co.y - 10, String(1 + Math.floor(save.up.meter / 2)), "#ffc531");
        vibrate(8);
      }
    }
    G.coins = G.coins.filter((c) => !c.taken && c.y < H + 60);

    // راكب
    if (G.paxState === "waiting" && G.pax) {
      G.pax.y += move * dt;
      G.pax.t += dt * 4;
      const close = Math.abs(G.pax.x - p.x) < (G.pax.w + p.w) * 0.55 && Math.abs(G.pax.y - p.y) < (G.pax.h + p.h) * 0.55;
      if (close && G.speed <= 26) { pickUp(); }
      else if (close && G.speed > 26 && G.t - (G.slowHint || -9) > 3) {
        G.slowHint = G.t;
        toast("اهدى عشان يركب!");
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
      const base = G.stage === 1 ? 1.5 : G.stage === 2 ? 1.15 : G.stage === 3 ? 0.95 : 0.8;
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

    // شاشة تطوير كل ٤٥ ثانية
    if (G.t >= G.nextUpgrade) { G.nextUpgrade += 45; openUpgrade(); }

    GameAudio.engineSpeed(clamp((G.speed - 40) / 120, 0, 1));
    updateHUD();
  }

  function nearMiss(c) {
    G.combo++;
    G.comboT = 2.4;
    G.nearMiss++;
    const tip = Math.round((2 + Math.min(6, G.combo)) * (G.tipMul || 1));
    G.money += tip;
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
    G.speed = Math.max(30, G.speed * 0.45);
    G.invuln = 1.3;
    shake(16);
    GameAudio.crash();
    vibrate([30, 40, 30]);
    addParticles(c.x, c.y, 18, "#e2603a", 200, 0.6, 5);
    addParticles(c.x, c.y, 10, "#ffc531", 160, 0.5, 4);
    popText(c.x, c.y, "ناقص " + pen + " ث", "#ff7a55");
    toast(quick ? "خبطة تانية! ناقص ٦ ث" : "خبطة! ناقص ٣ ث");
    updateHUD();
  }

  function pickUp() {
    G.paxState = "carrying";
    G.paxFare = G.pax ? G.pax.fare : 40;
    G.patience = G.patienceMax;
    G.tripT = 0;
    G.money += Math.round(G.pax.fare * 0.4);
    const dist = 130 + G.stage * 30 + rnd(0, 60);
    G.dest = { y: G.top - 200 - dist * 0.6, x: pick(G.lanes) };
    GameAudio.board();
    addParticles(G.pax.x, G.pax.y, 14, "#63d8c2", 140, 0.6, 4);
    popText(G.pax.x, G.pax.y - 24, "ركب!", "#63d8c2");
    toast("وصلّه على العلامة");
    vibrate(20);
    G.pax = null;
    el.paxBar.classList.remove("hidden");
    setArrow();
  }

  function deliver() {
    const fare = Math.round((G.paxFare || 40) * (1 + save.up.meter * 0.1));
    const bonusTime = 4 + G.patience * 0.55;
    const speedBonus = Math.round(G.speed * 0.25);
    const total = fare + speedBonus;
    G.money += total;
    G.timeLeft = Math.min(G.maxTime, G.timeLeft + bonusTime);
    G.trips++;
    GameAudio.deliver();
    vibrate([15, 30, 15]);
    addParticles(G.player.x, G.player.y - 40, 22, "#ffc531", 190, 0.8, 5);
    popText(G.player.x, G.player.y - 60, total + " جنيه", "#ffc531");
    popText(G.player.x, G.player.y - 90, bonusTime.toFixed(1) + " ث", "#63d8c2");
    toast("وصلت! " + total + " جنيه و" + bonusTime.toFixed(1) + " ثانية");
    G.paxState = "none"; G.dest = null; G.paxTimer = rnd(1.2, 2.6);
    el.paxBar.classList.add("hidden");
    el.paxFill.style.width = "0%";
    if (el.arrow) el.arrow.classList.add("hidden");
  }

  /* ===================== شاشة التطوير ===================== */
  const CARD_POOL = [
    { id: "time", name: "+٨ ثواني", desc: "وقت على العدّاد على طول", apply: () => { G.timeLeft = Math.min(G.maxTime, G.timeLeft + 8); } },
    { id: "money", name: "+٤٠ جنيه", desc: "كاش في الجيب", apply: () => { G.money += 40; } },
    { id: "speed", name: "+١٢ سرعة", desc: "سرعة قصوى أعلى للمشوار", apply: () => { G.maxSpeed += 12; G.accel += 3; } },
    { id: "patience", name: "+٤ ث صبر", desc: "الركاب يستحملوا أكتر", apply: () => { G.patienceMax += 4; G.patience += 4; } },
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
    drawRoad();
    drawNight();

    if (G.dest) {
      const y = G.dest.y;
      const g2 = ctx.createLinearGradient(0, y - 60, 0, y + 20);
      g2.addColorStop(0, "rgba(99,216,194,0)");
      g2.addColorStop(1, "rgba(99,216,194,.55)");
      ctx.fillStyle = g2;
      ctx.fillRect(G.roadX, y - 60, G.roadW, 80);
      ctx.fillStyle = "#63d8c2";
      ctx.fillRect(G.roadX, y + 12, G.roadW, 6);
      ctx.save();
      ctx.direction = "rtl";
      ctx.font = "700 " + Math.round(W * 0.042) + "px system-ui,sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#eafff9";
      ctx.fillText("وصّل هنا", W / 2, y - 8);
      ctx.restore();
    }

    for (const co of G.coins) {
      const s = co.w * (0.92 + Math.sin(co.t) * 0.08);
      drawSprite(IMG.coin, co.x, co.y, s, s, 0, 1);
    }

    if (G.pax) {
      const bob = Math.sin(G.pax.t) * 2;
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = "#63d8c2";
      ctx.beginPath();
      ctx.ellipse(G.pax.x, G.pax.y + G.pax.h * 0.42, G.pax.w * 0.42, G.pax.w * 0.16, 0, 0, 6.3);
      ctx.fill();
      ctx.restore();
      drawSprite(IMG.pax, G.pax.x, G.pax.y + bob, G.pax.w, G.pax.h, 0, 1);
      ctx.font = "800 " + Math.round(W * 0.035) + "px system-ui,sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffc531";
      ctx.fillText("●", G.pax.x, G.pax.y - G.pax.h * 0.7 + Math.sin(G.pax.t) * 2);
    }

    for (const c of G.cars) {
      const rot = Math.sin(c.wob) * 0.012;
      drawSprite(IMG[c.variant] || IMG.red, c.x, c.y, c.w, c.h, rot, 1);
    }

    for (const q of G.parts) {
      ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
      ctx.fillStyle = q.color;
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.size, 0, 6.3);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const p = G.player;
    const flick = G.invuln > 0 && Math.floor(G.invuln * 12) % 2 === 0;
    ctx.save();
    ctx.globalAlpha = flick ? 0.45 : 1;
    ctx.fillStyle = "rgba(0,0,0,.3)";
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y + p.h * 0.34, p.w * 0.44, p.w * 0.2, 0, 0, 6.3);
    ctx.fill();
    drawSprite(IMG.taxi, p.x, p.y, p.w, p.h, p.tilt, 1);
    ctx.restore();

    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const q of G.pops) {
      ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
      ctx.font = "800 " + Math.round(W * 0.045) + "px system-ui,sans-serif";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(6,26,26,.85)";
      const py = Math.max(G.top + 26, q.y);
      const tw = ctx.measureText(q.text).width;
      const qx = Math.min(Math.max(q.x, tw / 2 + 10), W - tw / 2 - 10);
      ctx.strokeText(q.text, qx, py);
      ctx.fillStyle = q.color;
      ctx.fillText(q.text, qx, py);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.restore();

    const vg = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.34, W / 2, H * 0.55, Math.max(W, H) * 0.78);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,.38)");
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
    el.menuCoins.textContent = save.coins;
    el.menuBest.textContent = save.best;
    el.garageCoins.textContent = save.coins;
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
    updateHUD();
    GameAudio.musicStage(1);
    GameAudio.musicStart();
    GameAudio.engineStart();
    let n = 3;
    el.countdown.classList.remove("hidden");
    el.countdown.style.fontSize = "";
    el.countdown.textContent = n;
    GameAudio.click();
    const tick = () => {
      n--;
      if (n > 0) { el.countdown.textContent = n; GameAudio.click(); setTimeout(tick, 600); }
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
    GameAudio.timeUp();
    const earned = G.money;
    save.coins += earned;
    const newBest = G.money > save.best;
    if (newBest) save.best = G.money;
    persist();
    el.overScore.textContent = earned;
    if (el.overDist) el.overDist.textContent = Math.floor(G.dist);
    el.overCoins.textContent = earned;
    el.overBest.textContent = save.best;
    if (el.overTrips) el.overTrips.textContent = G.trips;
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
        (maxed ? "خلص" : '<img src="' + COIN_URL + '" alt="">' + cost) + "</button>";
      if (!maxed) {
        card.querySelector("button").addEventListener("click", () => {
          if (save.coins < cost) { toast("محتاج " + (cost - save.coins) + " جنيه كمان"); return; }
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
    showScreen("menu"); refreshMenu(); GameAudio.musicStop();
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
      const pi = document.getElementById("pax-ico");
      if (pi && IMG.pax.toDataURL) pi.src = IMG.pax.toDataURL();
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
})();
