/* تاكسي القاهرة — رسم السبرايتات (vector على كانفس منفصل) */
(function () {
  function make(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.round(w); c.height = Math.round(h);
    const x = c.getContext("2d");
    return { c, x };
  }
  function rr(x, w, y, h, r) {
    x.beginPath();
    x.moveTo(r + w * 0 + 0, 0);
    return x;
  }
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

  /* عربية من فوق */
  function car(opts) {
    const W = 160, H = 250;
    const { c, x } = make(W, H);
    const body = opts.body, dark = opts.dark, light = opts.light;
    // ظل خفيف
    x.save();
    x.globalAlpha = 0.18; x.fillStyle = "#000";
    roundRect(x, 18, 22, W - 36, H - 40, 34); x.fill();
    x.restore();

    // جسم
    const g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, dark); g.addColorStop(0.22, body);
    g.addColorStop(0.55, light); g.addColorStop(0.8, body); g.addColorStop(1, dark);
    x.fillStyle = g;
    roundRect(x, 16, 16, W - 32, H - 32, 34); x.fill();
    x.lineWidth = 4; x.strokeStyle = "rgba(20,25,25,.55)"; x.stroke();

    // كبوت وشنطة
    x.fillStyle = "rgba(255,255,255,.14)";
    roundRect(x, 30, 26, W - 60, 34, 14); x.fill();
    roundRect(x, 30, H - 62, W - 60, 34, 14); x.fill();

    // إزاز أمامي وخلفي
    const glass = x.createLinearGradient(0, 0, 0, H);
    glass.addColorStop(0, "rgba(180,230,240,.95)");
    glass.addColorStop(1, "rgba(90,150,170,.95)");
    x.fillStyle = glass;
    roundRect(x, 30, 66, W - 60, 30, 10); x.fill();
    roundRect(x, 32, H - 96, W - 64, 26, 10); x.fill();

    // سقف
    x.fillStyle = opts.roof || "rgba(255,255,255,.22)";
    roundRect(x, 26, 100, W - 52, 58, 12); x.fill();
    if (opts.checker) {
      x.save();
      roundRect(x, 26, 100, W - 52, 58, 12); x.clip();
      for (let i = 0; i < 10; i++) {
        for (let j = 0; j < 4; j++) {
          x.fillStyle = (i + j) % 2 ? "#1b1b1b" : "#f4f1e6";
          x.fillRect(26 + i * ((W - 52) / 10), 100 + j * 14.5, (W - 52) / 10, 14.5);
        }
      }
      x.restore();
    }
    if (opts.sign) {
      x.fillStyle = "#ffe9a8";
      roundRect(x, 52, 92, W - 104, 18, 6); x.fill();
      x.strokeStyle = "rgba(20,25,25,.5)"; x.lineWidth = 3; x.stroke();
    }

    // مرايات
    x.fillStyle = dark;
    roundRect(x, 6, 78, 12, 16, 5); x.fill();
    roundRect(x, W - 18, 78, 12, 16, 5); x.fill();

    // خطوط الكبوت والشنطة
    x.strokeStyle = "rgba(20,25,25,.22)"; x.lineWidth = 3;
    x.beginPath(); x.moveTo(34, 52); x.lineTo(W - 34, 52); x.stroke();
    x.beginPath(); x.moveTo(34, H - 52); x.lineTo(W - 34, H - 52); x.stroke();

    // عجل
    x.fillStyle = "#181d1d";
    [[24, 52], [W - 24, 52], [24, H - 52], [W - 24, H - 52]].forEach(([px, py]) => {
      x.save(); x.translate(px, py); x.scale(0.62, 1);
      x.beginPath(); x.arc(0, 0, 22, 0, 6.3); x.fill(); x.restore();
    });

    // لمعة السقف
    x.save();
    roundRect(x, 26, 100, W - 52, 58, 12); x.clip();
    const sh = x.createLinearGradient(0, 100, 0, 158);
    sh.addColorStop(0, "rgba(255,255,255,.35)");
    sh.addColorStop(0.5, "rgba(255,255,255,.05)");
    sh.addColorStop(1, "rgba(0,0,0,.12)");
    x.fillStyle = sh; x.fillRect(26, 100, W - 52, 58);
    x.restore();

    // فوانيس
    x.fillStyle = "#fff6c9";
    roundRect(x, 30, 18, 26, 12, 5); x.fill();
    roundRect(x, W - 56, 18, 26, 12, 5); x.fill();
    x.fillStyle = "#c9412a";
    roundRect(x, 30, H - 30, 26, 11, 5); x.fill();
    roundRect(x, W - 56, H - 30, 26, 11, 5); x.fill();
    return c;
  }

  /* جنيه */
  function coin() {
    const S = 120, { c, x } = make(S, S);
    const g = x.createRadialGradient(S * 0.36, S * 0.32, 6, S / 2, S / 2, S * 0.55);
    g.addColorStop(0, "#fff3b0"); g.addColorStop(0.5, "#ffc531"); g.addColorStop(1, "#c98708");
    x.fillStyle = g;
    x.beginPath(); x.arc(S / 2, S / 2, S * 0.44, 0, 6.3); x.fill();
    x.lineWidth = 6; x.strokeStyle = "#9c6604"; x.stroke();
    x.fillStyle = "rgba(255,255,255,.55)";
    x.beginPath(); x.ellipse(S * 0.38, S * 0.34, S * 0.13, S * 0.08, -0.6, 0, 6.3); x.fill();
    // نجمة
    x.save();
    x.translate(S / 2, S / 2); x.fillStyle = "#a86f00";
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? S * 0.1 : S * 0.24;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      x[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    x.closePath(); x.fill();
    x.restore();
    return c;
  }

  /* راكب */
  function passenger() {
    const W = 120, H = 150, { c, x } = make(W, H);
    // ظل
    x.globalAlpha = 0.25; x.fillStyle = "#000";
    x.beginPath(); x.ellipse(W / 2, H - 12, 34, 12, 0, 0, 6.3); x.fill();
    x.globalAlpha = 1;
    // جسم
    x.fillStyle = "#2f6f6a";
    roundRect(x, 34, 58, 52, 70, 18); x.fill();
    x.strokeStyle = "rgba(10,30,30,.6)"; x.lineWidth = 4; x.stroke();
    // رأس
    x.fillStyle = "#e8b98a";
    x.beginPath(); x.arc(W / 2, 40, 24, 0, 6.3); x.fill(); x.stroke();
    // شعر
    x.fillStyle = "#2a2320";
    x.beginPath(); x.arc(W / 2, 34, 24, Math.PI, 0); x.fill();
    // إيد بيشاور
    x.strokeStyle = "#e8b98a"; x.lineWidth = 13; x.lineCap = "round";
    x.beginPath(); x.moveTo(84, 78); x.lineTo(104, 42); x.stroke();
    // شنطة
    x.fillStyle = "#c98b2f";
    roundRect(x, 20, 66, 22, 34, 7); x.fill();
    x.strokeStyle = "rgba(10,30,30,.5)"; x.lineWidth = 3; x.stroke();
    return c;
  }

  /* مطب */
  function pothole() {
    const S = 140, { c, x } = make(S, S);
    x.fillStyle = "#2b3330";
    x.beginPath(); x.ellipse(S / 2, S / 2, S * 0.42, S * 0.3, 0, 0, 6.3); x.fill();
    x.fillStyle = "#1b211f";
    x.beginPath(); x.ellipse(S / 2, S / 2 + 3, S * 0.32, S * 0.21, 0, 0, 6.3); x.fill();
    return c;
  }

  /* كون */
  function cone() {
    const W = 110, H = 120, { c, x } = make(W, H);
    x.globalAlpha = 0.25; x.fillStyle = "#000";
    x.beginPath(); x.ellipse(W / 2, H - 14, 34, 12, 0, 0, 6.3); x.fill();
    x.globalAlpha = 1;
    x.fillStyle = "#e2603a";
    x.beginPath(); x.moveTo(W / 2, 12); x.lineTo(W - 18, H - 20); x.lineTo(18, H - 20); x.closePath(); x.fill();
    x.strokeStyle = "rgba(10,30,30,.55)"; x.lineWidth = 4; x.stroke();
    x.fillStyle = "#f4f1e6";
    x.fillRect(26, H - 52, W - 52, 13);
    x.fillStyle = "#c9412a";
    roundRect(x, 10, H - 24, W - 20, 14, 5); x.fill();
    return c;
  }

  /* خلفية المنيو */
  function menuBg(w, h) {
    const { c, x } = make(w, h);
    const hz = h * 0.54;
    // سما
    const sky = x.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, "#08201f");
    sky.addColorStop(0.45, "#134a45");
    sky.addColorStop(0.78, "#c9662f");
    sky.addColorStop(1, "#f0a63c");
    x.fillStyle = sky; x.fillRect(0, 0, w, hz + 2);
    // شمس
    const sunR = w * 0.2;
    const sg = x.createRadialGradient(w * 0.5, hz - sunR * 0.35, sunR * 0.2, w * 0.5, hz - sunR * 0.35, sunR);
    sg.addColorStop(0, "rgba(255,240,190,.95)");
    sg.addColorStop(0.6, "rgba(255,205,110,.75)");
    sg.addColorStop(1, "rgba(255,180,80,0)");
    x.fillStyle = sg;
    x.beginPath(); x.arc(w * 0.5, hz - sunR * 0.35, sunR, 0, 6.3); x.fill();
    // نجوم
    x.fillStyle = "rgba(255,246,226,.5)";
    for (let k = 0; k < 40; k++) {
      const sx = ((k * 977) % 1000) / 1000 * w;
      const sy = ((k * 613) % 1000) / 1000 * hz * 0.55;
      const r = k % 7 === 0 ? 1.6 : 1;
      x.beginPath(); x.arc(sx, sy, r, 0, 6.3); x.fill();
    }
    // سيلويت مدينة
    x.fillStyle = "rgba(9,32,31,.95)";
    let px = -w * 0.05, i = 0;
    const widths = [0.11, 0.07, 0.14, 0.09, 0.17, 0.08, 0.13, 0.1];
    while (px < w + 10) {
      const bw = w * widths[i % widths.length];
      const bh = h * (0.035 + ((i * 53) % 13) / 130);
      x.fillRect(px, hz - bh, bw, bh + 4);
      x.fillStyle = "rgba(255,197,49,.25)";
      for (let wy = hz - bh + 8; wy < hz - 6; wy += 14) {
        for (let wx = px + 6; wx < px + bw - 8; wx += 13) x.fillRect(wx, wy, 5, 7);
      }
      x.fillStyle = "rgba(9,32,31,.95)";
      px += bw + w * 0.008; i++;
    }
    // قبة جامع
    x.fillStyle = "rgba(9,32,31,.95)";
    const dx0 = w * 0.2;
    x.beginPath();
    x.arc(dx0, hz - h * 0.055, w * 0.055, Math.PI, 0);
    x.fill();
    x.fillRect(dx0 - w * 0.055, hz - h * 0.055, w * 0.11, h * 0.06);
    x.beginPath();
    x.arc(dx0, hz - h * 0.125, w * 0.008, 0, 6.3);
    x.fill();

    // طريق بمنظور
    x.fillStyle = "#232a28"; x.fillRect(0, hz, w, h - hz);
    const cx = w * 0.5;
    const topHalf = w * 0.07, botHalf = w * 0.62;
    x.fillStyle = "#3d4744";
    x.beginPath();
    x.moveTo(cx - topHalf, hz); x.lineTo(cx + topHalf, hz);
    x.lineTo(cx + botHalf, h); x.lineTo(cx - botHalf, h);
    x.closePath(); x.fill();
    // حواف الطريق
    x.strokeStyle = "rgba(233,226,201,.75)"; x.lineWidth = Math.max(2, w * 0.006);
    x.beginPath(); x.moveTo(cx - topHalf, hz); x.lineTo(cx - botHalf, h); x.stroke();
    x.beginPath(); x.moveTo(cx + topHalf, hz); x.lineTo(cx + botHalf, h); x.stroke();
    // خطوط المنتصف بمنظور
    x.fillStyle = "rgba(233,226,201,.55)";
    for (let k = 0; k < 10; k++) {
      const t0 = Math.pow((k + 0.15) / 10, 1.75), t1 = Math.pow((k + 0.62) / 10, 1.75);
      const y0 = hz + (h - hz) * t0, y1 = hz + (h - hz) * t1;
      const w0 = (w * 0.012 + w * 0.05 * t0) / 2;
      const w1 = (w * 0.012 + w * 0.05 * t1) / 2;
      x.beginPath();
      x.moveTo(cx - w0, y0); x.lineTo(cx + w0, y0);
      x.lineTo(cx + w1, y1); x.lineTo(cx - w1, y1);
      x.closePath(); x.fill();
    }
    // نخل جانبي
    const palm = (bx, by, sc, dir) => {
      x.strokeStyle = "rgba(8,28,26,.95)";
      x.lineWidth = 7 * sc;
      x.beginPath();
      x.moveTo(bx, by);
      x.quadraticCurveTo(bx + dir * 10 * sc, by - 60 * sc, bx + dir * 4 * sc, by - 110 * sc);
      x.stroke();
      x.fillStyle = "rgba(10,44,38,.98)";
      for (let k = -3; k <= 3; k++) {
        x.save();
        x.translate(bx + dir * 4 * sc, by - 112 * sc);
        x.rotate(k * 0.33);
        x.beginPath();
        x.ellipse(0, -22 * sc, 7 * sc, 26 * sc, 0, 0, 6.3);
        x.fill();
        x.restore();
      }
    };
    palm(w * 0.07, hz + h * 0.03, 1.1, 1);
    palm(w * 0.93, hz + h * 0.03, 1.1, -1);
    palm(w * 0.2, hz + h * 0.012, 0.62, 1);
    palm(w * 0.8, hz + h * 0.012, 0.62, -1);
    return c;
  }

  function car2() { return car({ body: "#ffc531", dark: "#d99a00", light: "#ffe08a", roof: "rgba(255,255,255,.35)", checker: true, sign: true }); }

  /* أيقونة التطبيق */
  function icon(size) {
    const S = size, { c, x } = make(S, S);
    const g = x.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, "#12524f"); g.addColorStop(1, "#0a2b2a");
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    // طريق
    x.fillStyle = "#3b4744";
    x.fillRect(S * 0.2, 0, S * 0.6, S);
    x.fillStyle = "rgba(233,226,201,.6)";
    for (let y = 0; y < S; y += S * 0.16) x.fillRect(S * 0.49, y, S * 0.02, S * 0.09);
    // تاكسي
    const car = car2();
    const cw = S * 0.52, ch = cw * (car.height / car.width);
    x.drawImage(car, (S - cw) / 2, (S - ch) / 2 - S * 0.04, cw, ch);
    return c;
  }

  window.Sprites = {
    build: function () {
      return {
        taxi: car({ body: "#ffc531", dark: "#d99a00", light: "#ffe08a", roof: "rgba(255,255,255,.35)", checker: true, sign: true }),
        red: car({ body: "#e2603a", dark: "#a83a1e", light: "#ff9b76" }),
        blue: car({ body: "#3f7fb8", dark: "#25527a", light: "#8dc3e8" }),
        green: car({ body: "#4f8f52", dark: "#2c5c33", light: "#9fd39a" }),
        white: car({ body: "#e9e2c9", dark: "#b3ab90", light: "#fffdf2" }),
        bus: car({ body: "#f2ede0", dark: "#a9a288", light: "#ffffff", roof: "rgba(120,180,170,.35)" }),
        coin: coin(),
        pax: passenger(),
        cone: cone(),
        hole: pothole(),
        menuBg: menuBg(720, 1280),
      };
    },
    icon: icon,
    menuBg: menuBg,
  };
})();
