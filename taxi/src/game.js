/* تاكسي القاهرة — لعبة إيد واحدة */
(function () {
  "use strict";

  /* ===================== التخزين ===================== */
  const SAVE_KEY = "cairo_taxi_v1";
  const DEFAULT_SAVE = {
    best: 0, coins: 0, muted: false, plays: 0,
    up: { engine: 0, brakes: 0, magnet: 0, heart: 0, tip: 0 },
  };
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_SAVE));
      const s = JSON.parse(raw);
      const out = JSON.parse(JSON.stringify(DEFAULT_SAVE));
      out.best = s.best | 0; out.coins = s.coins | 0; out.plays = s.plays | 0;
      out.muted = !!s.muted;
      if (s.up) for (const k in out.up) out.up[k] = Math.max(0, Math.min(5, s.up[k] | 0));
      return out;
    } catch (e) { return JSON.parse(JSON.stringify(DEFAULT_SAVE)); }
  }
  let save = loadSave();
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

  /* ===================== التطويرات ===================== */
  const ICO = {
    engine: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffc531" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.6" fill="#ffc531"/><path d="M12 4v2.4M12 17.6V20M4 12h2.4M17.6 12H20M6.3 6.3l1.7 1.7M16 16l1.7 1.7M17.7 6.3L16 8M8 16l-1.7 1.7"/></svg>',
    brakes: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffc531" stroke-width="2"><path d="M4 16a8 8 0 0 1 16 0"/><path d="M12 16 16 9"/><circle cx="12" cy="16" r="1.6" fill="#ffc531"/></svg>',
    magnet: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffc531" stroke-width="2"><path d="M6 4v8a6 6 0 0 0 12 0V4"/><path d="M6 8h4M14 8h4"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="#e2603a"><path d="M12 20s-7-4.6-7-9.3A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7 3.7C19 15.4 12 20 12 20z"/></svg>',
    tip: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffc531" stroke-width="2"><rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="12" cy="12" r="2.4"/></svg>',
  };
  const UPGRADES = [
    { id: "engine", icon: ICO.engine, name: "المحرك", desc: "سرعة أعلى وفلوس أكتر للمتر", costs: [120, 320, 700, 1400, 2600] },
    { id: "brakes", icon: ICO.brakes, name: "الدركسون", desc: "تحكم أسرع وأدق", costs: [100, 280, 620, 1200, 2200] },
    { id: "magnet", icon: ICO.magnet, name: "المغناطيس", desc: "يلمّ الجنيهات من بعيد", costs: [150, 400, 850, 1700, 3000] },
    { id: "heart", icon: ICO.heart, name: "صبر السواق", desc: "قلب زيادة تتحمل بيه خبطة", costs: [400, 1100, 2400, 0, 0] },
    { id: "tip", icon: ICO.tip, name: "الكريم", desc: "الراكب بيدفع بقشيش أكبر", costs: [200, 520, 1100, 2100, 3600] },
  ];

  /* ===================== عناصر الصفحة ===================== */
  const $ = (id) => document.getElementById(id);
  const el = {
    menu: $("menu"), play: $("play"), over: $("over"), garage: $("garage"),
    cv: $("cv"), hudCoins: $("hud-coins"), hudDist: $("hud-dist"), hudHearts: $("hud-hearts"),
    paxBar: $("passenger-bar"), paxFill: $("pax-fill"), paxLabel: $("pax-label"),
    combo: $("combo"), toast: $("toast"), countdown: $("countdown"),
    menuCoins: $("menu-coins"), menuBest: $("menu-best"),
    overScore: $("over-score"), overDist: $("over-dist"), overCoins: $("over-coins"),
    overBest: $("over-best"), overNew: $("over-new"),
    garageCoins: $("garage-coins"), upList: $("upgrade-list"),
    btnSound: $("btn-sound"),
  };

  /* ===================== الصور ===================== */
  // السبرايتات مرسومة بالكود؛ لو فيه ملفات PNG في art/ بتتحمّل بدالها.
  const IMG = window.Sprites.build();
  let COIN_URL = "art/coin.png";
  const PNG = {
    taxi: "art/taxi_top.png", red: "art/car_red.png", bus: "art/microbus.png",
    coin: "art/coin.png", pax: "art/passenger.png",
  };
  for (const k in PNG) {
    (function (key, src) {
      const im = new Image();
      im.onload = function () { if (im.naturalWidth) IMG[key] = im; };
      im.src = src;
    })(k, PNG[k]);
  }

  /* ===================== الكانفس ===================== */
  const cv = el.cv;
  const ctx = cv.getContext("2d", { alpha: false });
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

  /* ===================== حالة اللعبة ===================== */
  let G = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  function makeGame() {
    const g = {
      state: "ready",           // ready | run | paused | dead
      t: 0, dist: 0, score: 0, runCoins: 0,
      speed: 250, baseSpeed: 250, maxSpeed: 980,
      hearts: 3, maxHearts: 3, invuln: 0,
      cars: [], coins: [], pax: null, paxState: "none", paxTimer: 0, paxProgress: 0, paxTarget: 0,
      parts: [], pops: [], shake: 0, shakeT: 0,
      lanes: [], laneW: 0, roadX: 0, roadW: 0,
      spawnT: 0, coinT: 0, nearMiss: 0, combo: 0, comboT: 0,
      night: 0, hornT: 0, dustT: 0,
      player: { x: 0, y: 0, w: 0, h: 0, vx: 0, tilt: 0, targetX: 0 },
      drag: { on: false, x: 0, startX: 0, lastX: 0 },
      scroll: 0, sideScroll: 0, lastBeep: 0,
    };
    g.layout = function () {
      g.roadW = Math.min(W - 26, Math.max(W * 0.8, 258), 470);
      g.roadX = (W - g.roadW) / 2;
      g.laneCount = g.roadW < 350 ? 3 : 4;
      g.laneW = g.roadW / g.laneCount;
      g.lanes = [];
      for (let i = 0; i < g.laneCount; i++) g.lanes.push(g.roadX + g.laneW * (i + 0.5));
      const pw = clamp(g.laneW * 0.68, 44, 86);
      const hr = document.querySelector(".hud-row");
      const hrBottom = hr ? hr.getBoundingClientRect().bottom : 0;
      g.top = Math.max(70, Math.round(hrBottom + 34));
      g.player.w = pw;
      g.player.h = pw * 1.55;
      g.player.y = H - Math.max(150, H * 0.22);
      if (g.state === "ready") g.player.x = W / 2;
      g.player.targetX = g.player.x;
    };
    g.layout();
    g.player.x = W / 2;
    g.player.targetX = W / 2;
    return g;
  }

  /* ===================== المؤثرات ===================== */
  function vibrate(ms) { if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} } }

  function addParticles(x, y, n, color, spread, life, size) {
    for (let i = 0; i < n; i++) {
      G.parts.push({
        x, y, vx: rnd(-spread, spread), vy: rnd(-spread, spread) - 40,
        life: rnd(life * 0.6, life), max: life, color, size: rnd(size * 0.6, size),
      });
    }
  }
  function popText(x, y, text, color) {
    G.pops.push({ x, y, text, color: color || "#ffc531", life: 0.9, max: 0.9 });
  }
  function shake(amount) { G.shake = Math.max(G.shake, amount); G.shakeT = 0.35; }

  let toastT = 0;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    toastT = 1.6;
  }
  function showCombo(txt) {
    el.combo.textContent = txt;
    el.combo.classList.add("show");
    setTimeout(() => el.combo.classList.remove("show"), 620);
  }

  /* ===================== HUD ===================== */
  function renderHearts() {
    let html = "";
    for (let i = 0; i < G.maxHearts; i++) html += '<i class="' + (i < G.hearts ? "" : "off") + '"></i>';
    el.hudHearts.innerHTML = html;
  }
  function updateHUD() {
    el.hudCoins.textContent = G.runCoins;
    el.hudDist.textContent = Math.floor(G.dist);
  }

  /* ===================== الإدخال ===================== */
  function onDown(x) {
    GameAudio.resume();
    if (!G || G.state !== "run") return;
    G.drag.on = true;
    G.drag.startX = x;
    G.drag.lastX = x;
  }
  function onMove(x) {
    if (!G || !G.drag.on || G.state !== "run") return;
    const dx = x - G.drag.lastX;
    G.drag.lastX = x;
    const sens = 1.55 + save.up.brakes * 0.18;
    G.player.targetX = clamp(G.player.targetX + dx * sens, G.roadX + G.player.w * 0.55, G.roadX + G.roadW - G.player.w * 0.55);
  }
  function onUp() { if (G) G.drag.on = false; }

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
  });
  window.addEventListener("keyup", (e) => { keys[e.key] = false; });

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

  /* ===================== السبرايت ===================== */
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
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
  function drawSprite(img, cx, cy, w, h, rot, alpha, tint) {
    if (!ready(img)) return;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    if (tint) { ctx.filter = tint; }
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  /* ===================== الطريق ===================== */
  function drawRoad() {
    // رصيف
    ctx.fillStyle = "#2a3b3a";
    ctx.fillRect(0, G.top, W, H - G.top);
    // أسفلت
    const grad = ctx.createLinearGradient(G.roadX, 0, G.roadX + G.roadW, 0);
    grad.addColorStop(0, "#3b4744"); grad.addColorStop(0.5, "#454f4b"); grad.addColorStop(1, "#3b4744");
    ctx.fillStyle = grad;
    ctx.fillRect(G.roadX, G.top, G.roadW, H - G.top);
    // خطوط الحواف
    ctx.fillStyle = "#e9e2c9";
    ctx.fillRect(G.roadX + 3, G.top, 3, H - G.top);
    ctx.fillRect(G.roadX + G.roadW - 6, G.top, 3, H - G.top);
    // خطوط منتصف الحارات
    ctx.fillStyle = "rgba(233,226,201,.5)";
    const dashH = 34, gap = 30;
    const off = (G.scroll % (dashH + gap));
    for (let i = 1; i < G.laneCount; i++) {
      const x = G.roadX + G.laneW * i - 1.5;
      for (let y = G.top - dashH + off; y < H; y += dashH + gap) {
        const yy = Math.max(y, G.top);
        ctx.fillRect(x, yy, 3, Math.min(dashH, y + dashH - yy));
      }
    }
    // رصيف جانبي + مبانٍ + نخل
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
            ctx.strokeStyle = "#8d8a76";
            ctx.lineWidth = 3;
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
            const px2 = bx + bw / 2;
            const py = y - 6;
            ctx.strokeStyle = "#3a2a1e";
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(px2, py + 40);
            ctx.quadraticCurveTo(px2 + (side ? -4 : 4), py + 18, px2, py);
            ctx.stroke();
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
    ctx.globalAlpha = Math.min(0.55, G.night * 0.55);
    ctx.fillStyle = "#0a1c3a";
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }


  /* ===================== الصعوبة ===================== */
  function difficulty() {
    const lvl = G.dist;
    G.baseSpeed = 250 + Math.min(430, lvl * 0.055) + save.up.engine * 26;
    G.maxSpeed = G.baseSpeed + 260;
  }

  /* ===================== توليد العوائق ===================== */
  function spawnWave() {
    const n = G.laneCount <= 3 ? (Math.random() < 0.42 ? 2 : 1) : (Math.random() < 0.5 ? 2 : 1) + (G.dist > 900 && Math.random() < 0.25 ? 1 : 0);
    const lanes = [];
    for (let i = 0; i < G.laneCount; i++) lanes.push(i);
    // shuffle
    for (let i = lanes.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = lanes[i]; lanes[i] = lanes[j]; lanes[j] = t; }
    const use = lanes.slice(0, Math.min(n, G.laneCount - 1));
    for (const li of use) {
      const kind = Math.random() < 0.24 ? "bus" : "car";
      const w = G.laneW * (kind === "bus" ? 0.86 : 0.7);
      const h = w * (kind === "bus" ? 1.75 : 1.62);
      G.cars.push({
        x: G.lanes[li], y: G.top - h - rnd(0, 40), w, h, kind,
        rel: kind === "bus" ? rnd(-40, 10) : rnd(-70, 60),
        variant: kind === "bus" ? "bus" : pick(["red", "red", "blue", "green", "white"]),
        passed: false, near: false, wob: rnd(0, 6.28),
      });
    }
  }

  function spawnCoins() {
    const li = (Math.random() * G.laneCount) | 0;
    const n = 3 + ((Math.random() * 3) | 0);
    const w = G.laneW * 0.34;
    for (let i = 0; i < n; i++) {
      G.coins.push({ x: G.lanes[li], y: G.top - 30 - i * (w * 1.5), w, taken: false, t: rnd(0, 6.28) });
    }
  }

  function spawnPax() {
    if (G.paxState !== "none") return;
    const li = (Math.random() * G.laneCount) | 0;
    const w = G.laneW * 0.5;
    G.pax = { x: G.lanes[li], y: G.top - 60, w, h: w * 1.25, t: 0 };
    G.paxState = "waiting";
  }

  /* ===================== التحديث ===================== */
  function update(dt) {
    if (!G || G.state !== "run") return;
    G.t += dt;
    applyKeys(dt);

    // سرعة
    difficulty();
    const target = Math.min(G.maxSpeed, G.baseSpeed + G.dist * 0.02);
    G.speed += (target - G.speed) * Math.min(1, dt * 1.6);
    G.scroll += G.speed * dt;
    G.sideScroll += G.speed * dt * 0.55;
    G.dist += (G.speed * dt) / 12;

    // ليل تدريجي
    G.night = clamp((G.dist - 700) / 900, 0, 1) * (Math.sin(G.dist / 320) > 0 ? 1 : 0.35);

    // اللاعب
    const p = G.player;
    const dx = p.targetX - p.x;
    const follow = 12 + save.up.brakes * 1.4;
    p.vx = dx * Math.min(1, dt * follow);
    p.x += p.vx;
    p.x = clamp(p.x, G.roadX + p.w * 0.55, G.roadX + G.roadW - p.w * 0.55);
    p.tilt += ((-p.vx * 0.0009) - p.tilt) * Math.min(1, dt * 8);

    // غبار من العجل
    G.dustT -= dt;
    if (G.dustT <= 0) {
      G.dustT = 0.06;
      addParticles(p.x + rnd(-p.w * 0.35, p.w * 0.35), p.y + p.h * 0.45, 1, "rgba(220,210,180,.5)", 12, 0.5, 3);
    }

    // عوائق
    const carSpeed = G.speed;
    for (const c of G.cars) {
      c.y += (carSpeed + c.rel) * dt;
      c.wob += dt * 3;
      // تصادم
      if (G.invuln <= 0 && !c.hit) {
        const dxc = Math.abs(c.x - p.x), dyc = Math.abs(c.y - p.y);
        if (dxc < (c.w + p.w) * 0.4 && dyc < (c.h + p.h) * 0.42) {
          c.hit = true;
          crash(c);
        }
      }
      // مرور قريب
      if (!c.passed && c.y > p.y + p.h * 0.5) {
        c.passed = true;
        if (Math.abs(c.x - p.x) < (c.w + p.w) * 0.5 + 14) {
          G.combo++;
          G.comboT = 2.2;
          G.score += 12 * Math.min(5, G.combo);
          G.nearMiss++;
          GameAudio.nearMiss();
          popText(c.x, p.y - 20, "قرب!", "#63d8c2");
          if (G.combo >= 3 && G.combo % 3 === 0) showCombo("سلسلة ×" + G.combo);
          vibrate(12);
        }
      }
    }
    G.cars = G.cars.filter((c) => c.y < H + c.h * 1.5);

    // جنيهات
    const mag = save.up.magnet * 26;
    for (const co of G.coins) {
      co.y += carSpeed * dt;
      co.t += dt * 6;
      if (mag > 0) {
        const ddx = p.x - co.x, ddy = p.y - co.y;
        const d = Math.hypot(ddx, ddy);
        if (d < mag + 60) {
          co.x += (ddx / (d || 1)) * 150 * dt;
          co.y += (ddy / (d || 1)) * 150 * dt;
        }
      }
      if (!co.taken && Math.abs(co.x - p.x) < (co.w + p.w) * 0.42 && Math.abs(co.y - p.y) < (co.h + p.h) * 0.42) {
        co.taken = true;
        G.runCoins += 1 + Math.floor(save.up.engine / 2);
        GameAudio.coin(1 + Math.min(0.5, G.combo * 0.03));
        addParticles(co.x, co.y, 6, "#ffc531", 90, 0.45, 4);
        popText(co.x, co.y - 10, "+" + (1 + Math.floor(save.up.engine / 2)), "#ffc531");
        vibrate(8);
      }
    }
    G.coins = G.coins.filter((c) => !c.taken && c.y < H + 60);

    // راكب
    if (G.paxState === "waiting" && G.pax) {
      G.pax.y += carSpeed * dt;
      G.pax.t += dt * 4;
      if (Math.abs(G.pax.x - p.x) < (G.pax.w + p.w) * 0.5 && Math.abs(G.pax.y - p.y) < (G.pax.h + p.h) * 0.5) {
        G.paxState = "carrying";
        G.paxProgress = 0;
        G.paxTarget = 90 + rnd(0, 70);
        GameAudio.pickup();
        addParticles(G.pax.x, G.pax.y, 14, "#63d8c2", 140, 0.6, 4);
        popText(G.pax.x, G.pax.y - 24, "ركب!", "#63d8c2");
        toast("وصّله على العلامة");
        vibrate(20);
        G.pax = null;
        el.paxBar.classList.remove("hidden");
      } else if (G.pax.y > H + 80) {
        G.pax = null; G.paxState = "none"; G.paxTimer = rnd(2, 5);
      }
    } else if (G.paxState === "carrying") {
      G.paxProgress += (G.speed * dt) / 12;
      el.paxFill.style.width = clamp((G.paxProgress / G.paxTarget) * 100, 0, 100) + "%";
      if (G.paxProgress >= G.paxTarget) {
        // منطقة الوصول ظهرت — نستخدم شريط يتحرك مع العالم
        if (!G.dest) G.dest = { y: G.top - 120 };
      }
      if (G.dest) {
        G.dest.y += carSpeed * dt;
        if (G.dest.y > p.y - 40) {
          deliver();
        }
      }
    } else {
      G.paxTimer -= dt;
      if (G.paxTimer <= 0 && G.dist > 40) spawnPax();
    }

    // صعوبة التوليد
    G.spawnT -= dt;
    if (G.spawnT <= 0) {
      G.spawnT = clamp(1.35 - G.dist * 0.00045, 0.52, 1.35) * rnd(0.85, 1.2);
      spawnWave();
    }
    G.coinT -= dt;
    if (G.coinT <= 0) { G.coinT = rnd(1.6, 3.4); spawnCoins(); }

    // مؤقتات
    if (G.invuln > 0) G.invuln -= dt;
    if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
    if (G.shakeT > 0) { G.shakeT -= dt; G.shake *= 0.88; } else G.shake = 0;

    // جزيئات
    for (const q of G.parts) {
      q.x += q.vx * dt; q.y += q.vy * dt + carSpeed * dt * 0.35; q.life -= dt;
    }
    G.parts = G.parts.filter((q) => q.life > 0);
    for (const q of G.pops) { q.y -= 34 * dt; q.life -= dt; }
    G.pops = G.pops.filter((q) => q.life > 0);

    GameAudio.engineSpeed(clamp((G.speed - 250) / 700, 0, 1));
    G.score = Math.floor(G.dist) + G.runCoins * 5 + G.nearMiss * 3;
    updateHUD();
  }

  function crash(c) {
    G.hearts--;
    G.invuln = 1.4;
    G.speed *= 0.55;
    shake(16);
    GameAudio.crash();
    vibrate([30, 40, 30]);
    addParticles(c.x, c.y, 18, "#e2603a", 200, 0.6, 5);
    addParticles(c.x, c.y, 10, "#ffc531", 160, 0.5, 4);
    renderHearts();
    if (G.hearts <= 0) { gameOver(); return; }
    G.combo = 0;
    toast(G.hearts === 1 ? "قلب واحد فاضل!" : "خبطة!");
    el.hudHearts.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }],
      { duration: 260 }
    );
  }

  function deliver() {
    const tip = 25 + save.up.tip * 14 + Math.floor(G.dist * 0.08);
    G.runCoins += tip;
    G.score += tip * 4;
    GameAudio.deliver();
    vibrate([15, 30, 15]);
    addParticles(G.player.x, G.player.y - 40, 22, "#ffc531", 190, 0.8, 5);
    popText(G.player.x, G.player.y - 60, "+" + tip + " جنيه", "#ffc531");
    toast("وصلت! +" + tip + " جنيه");
    G.paxState = "none"; G.paxProgress = 0; G.dest = null; G.paxTimer = rnd(3, 6);
    el.paxBar.classList.add("hidden");
    el.paxFill.style.width = "0%";
  }

  /* ===================== الرسم ===================== */
  function render() {
    ctx.save();
    if (G.shake > 0.5) {
      ctx.translate(rnd(-G.shake, G.shake) * 0.5, rnd(-G.shake, G.shake) * 0.5);
    }
    // شريط الهيدر (بره الطريق)
    const hb = ctx.createLinearGradient(0, 0, 0, G.top);
    hb.addColorStop(0, "#0a2626"); hb.addColorStop(1, "#123c39");
    ctx.fillStyle = hb;
    ctx.fillRect(0, 0, W, G.top);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, G.top, W, H - G.top);
    ctx.clip();
    drawRoad();
    drawNight();

    // منطقة الوصول
    if (G.dest) {
      const y = G.dest.y;
      const g2 = ctx.createLinearGradient(0, y - 60, 0, y + 20);
      g2.addColorStop(0, "rgba(99,216,194,0)");
      g2.addColorStop(1, "rgba(99,216,194,.55)");
      ctx.fillStyle = g2;
      ctx.fillRect(G.roadX, y - 60, G.roadW, 80);
      ctx.fillStyle = "#63d8c2";
      ctx.fillRect(G.roadX, y + 12, G.roadW, 6);
      ctx.font = "700 " + Math.round(W * 0.042) + "px system-ui,sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#eafff9";
      ctx.fillText("وصّل هنا", W / 2, y - 8);
    }

    // جنيهات
    for (const co of G.coins) {
      const s = co.w * (0.92 + Math.sin(co.t) * 0.08);
      drawSprite(IMG.coin, co.x, co.y, s, s, 0, 1);
    }

    // راكب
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
    }

    // عوائق
    for (const c of G.cars) {
      const rot = Math.sin(c.wob) * 0.012;
      drawSprite(IMG[c.variant] || IMG.red, c.x, c.y, c.w, c.h, rot, 1, null);
    }

    // جزيئات
    for (const q of G.parts) {
      ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
      ctx.fillStyle = q.color;
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.size, 0, 6.3);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // اللاعب
    const p = G.player;
    const flick = G.invuln > 0 && Math.floor(G.invuln * 12) % 2 === 0;
    ctx.save();
    ctx.globalAlpha = flick ? 0.45 : 1;
    // ظل
    ctx.fillStyle = "rgba(0,0,0,.3)";
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y + p.h * 0.34, p.w * 0.44, p.w * 0.2, 0, 0, 6.3);
    ctx.fill();
    drawSprite(IMG.taxi, p.x, p.y, p.w, p.h, p.tilt, 1);
    ctx.restore();

    // نصوص طايرة
    ctx.textAlign = "center";
    for (const q of G.pops) {
      ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
      ctx.font = "800 " + Math.round(W * 0.045) + "px system-ui,sans-serif";
      ctx.fillStyle = q.color;
      ctx.fillText(q.text, q.x, q.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.restore();
    // فينييت
    const vg = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.34, W / 2, H * 0.55, Math.max(W, H) * 0.78);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,.38)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  /* ===================== الحلقة ===================== */
  let last = 0, rafId = 0;
  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    if (!last) last = ts;
    let dt = (ts - last) / 1000;
    last = ts;
    dt = Math.min(dt, 0.05);
    if (G && (G.state === "run" || G.state === "ready")) {
      update(dt);
      render();
    }
    if (toastT > 0) {
      toastT -= dt;
      if (toastT <= 0) el.toast.classList.remove("show");
    }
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
    save.plays++;
    persist();
    G = makeGame();
    resize();
    G.maxHearts = 3 + Math.min(2, save.up.heart);
    G.hearts = G.maxHearts;
    G.speed = G.baseSpeed;
    G.paxTimer = 2.5;
    showScreen("play");
    renderHearts();
    el.paxBar.classList.add("hidden");
    updateHUD();
    GameAudio.musicStart();
    GameAudio.engineStart();
    let n = 3;
    el.countdown.classList.remove("hidden");
    el.countdown.textContent = n;
    GameAudio.click();
    const tick = () => {
      n--;
      if (n > 0) {
        el.countdown.textContent = n;
        GameAudio.click();
        setTimeout(tick, 620);
      } else {
        el.countdown.textContent = "يلا!";
        GameAudio.horn();
        setTimeout(() => { el.countdown.classList.add("hidden"); }, 380);
        G.state = "run";
      }
    };
    setTimeout(tick, 620);
  }

  function togglePause() {
    if (!G) return;
    if (G.state === "run") {
      G.state = "paused";
      el.countdown.classList.remove("hidden");
      el.countdown.textContent = "إيقاف مؤقت";
      el.countdown.style.fontSize = Math.round(W*0.07)+"px";
      GameAudio.engineStop();
      GameAudio.musicDuck(true);
    } else if (G.state === "paused") {
      G.state = "run";
      el.countdown.classList.add("hidden");
      GameAudio.musicDuck(false);
      GameAudio.engineStart();
    }
  }

  function gameOver() {
    G.state = "dead";
    GameAudio.engineStop();
    GameAudio.musicStop();
    const earned = G.runCoins;
    save.coins += earned;
    const newBest = G.score > save.best;
    if (newBest) save.best = G.score;
    persist();
    el.overScore.textContent = G.score;
    el.overDist.textContent = Math.floor(G.dist);
    el.overCoins.textContent = earned;
    el.overBest.textContent = save.best;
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
          save.coins -= cost;
          save.up[u.id] = lvl + 1;
          persist();
          GameAudio.upgrade();
          vibrate(25);
          refreshMenu();
          renderGarage();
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
  $("btn-garage").addEventListener("click", () => {
    GameAudio.click(); renderGarage(); showScreen("garage"); refreshMenu();
  });
  $("btn-garage-back").addEventListener("click", () => {
    GameAudio.click(); showScreen("menu"); refreshMenu();
  });
  el.btnSound.addEventListener("click", () => {
    save.muted = !save.muted; persist();
    GameAudio.setMuted(save.muted);
    if (!save.muted) GameAudio.click();
    refreshMenu();
  });
  $("btn-pause").addEventListener("click", (e) => { e.stopPropagation(); GameAudio.click(); togglePause(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && G && G.state === "run") togglePause();
  });

  /* ===================== التشغيل ===================== */
  window.__dbg = function () {
    return G ? { state: G.state, dist: Math.round(G.dist), coins: G.runCoins, hearts: G.hearts, cars: G.cars.length, speed: Math.round(G.speed), pax: G.paxState, W: W, H: H } : null;
  };
  window.__kill = function () { if (G && G.state === "run") { G.hearts = 1; gameOver(); } };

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
    rafId = requestAnimationFrame(loop);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
