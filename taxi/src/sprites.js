/* سبرايتات مرسومة بالكود — بنفس مستوى Kenney: حواف مدوّرة، لمعة خفيفة، بالِت واحد */
(function () {
  function make(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.round(w); c.height = Math.round(h);
    return { c, x: c.getContext("2d") };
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
  /* لمعة علوية زي أسلوب Kenney */
  function gloss(c, x, y, w, h, r, a) {
    c.save();
    roundRect(c, x, y, w, h, r);
    c.clip();
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "rgba(255,255,255," + (a || 0.45) + ")");
    g.addColorStop(0.45, "rgba(255,255,255,0.06)");
    g.addColorStop(1, "rgba(0,0,0,0.10)");
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    c.restore();
  }
  function shadow(c, cx, cy, rx, ry) {
    c.save();
    c.globalAlpha = 0.28;
    c.fillStyle = "#0b1a18";
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, 6.3);
    c.fill();
    c.restore();
  }

  /* ================= توك توك ================= */
  function tukTuk(body, roof) {
    const W = 120, H = 210, { c, x } = make(W, H);
    shadow(x, W / 2 + 3, H - 16, 46, 14);

    // العجل الخلفي (بارز)
    x.fillStyle = "#161d1c";
    roundRect(x, 2, 128, 16, 42, 8); x.fill();
    roundRect(x, W - 18, 128, 16, 42, 8); x.fill();
    // العجل الأمامي
    roundRect(x, W / 2 - 8, 26, 16, 34, 8); x.fill();

    // الشاسيه
    x.fillStyle = "#2a3330";
    roundRect(x, 14, 40, W - 28, 140, 18); x.fill();

    // صندوق الركاب الخلفي (أعرض)
    x.fillStyle = body;
    roundRect(x, 10, 84, W - 20, 108, 22); x.fill();
    gloss(x, 10, 84, W - 20, 108, 22, 0.30);
    // فتحة الركاب الغامقة
    x.fillStyle = "rgba(12,26,24,.55)";
    roundRect(x, 20, 96, W - 40, 84, 14); x.fill();
    // كرسيين
    x.fillStyle = "#f0e6cf";
    roundRect(x, 26, 112, 26, 34, 8); x.fill();
    roundRect(x, W - 52, 112, 26, 34, 8); x.fill();
    x.fillStyle = "rgba(0,0,0,.18)";
    roundRect(x, 26, 112, 26, 10, 5); x.fill();
    roundRect(x, W - 52, 112, 26, 10, 5); x.fill();

    // الكابينة الأمامية
    x.fillStyle = body;
    roundRect(x, 22, 34, W - 44, 66, 20); x.fill();
    gloss(x, 22, 34, W - 44, 66, 20, 0.34);
    // إزاز قدام
    x.fillStyle = "#dff3ef";
    roundRect(x, 30, 40, W - 60, 22, 8); x.fill();
    gloss(x, 30, 40, W - 60, 22, 8, 0.8);
    // السواق
    x.fillStyle = "#3a4a46";
    roundRect(x, W / 2 - 13, 62, 26, 22, 8); x.fill();
    x.fillStyle = "#d8a87c";
    x.beginPath(); x.arc(W / 2, 70, 9, 0, 6.3); x.fill();

    // سقف القماش بلون الكانفاس
    x.fillStyle = roof;
    roundRect(x, 16, 78, W - 32, 30, 10); x.fill();
    gloss(x, 16, 78, W - 32, 30, 10, 0.55);
    x.fillStyle = "rgba(0,0,0,.14)";
    for (let i = 0; i < 5; i++) x.fillRect(22 + i * 16, 78, 3, 30);

    // فوانيس
    x.fillStyle = "#fff6cf";
    roundRect(x, W / 2 - 20, 32, 14, 8, 4); x.fill();
    roundRect(x, W / 2 + 6, 32, 14, 8, 4); x.fill();
    x.fillStyle = "#e2603a";
    roundRect(x, 18, H - 20, 14, 8, 4); x.fill();
    roundRect(x, W - 32, H - 20, 14, 8, 4); x.fill();
    // رقم/استيكر
    x.fillStyle = "rgba(255,255,255,.35)";
    roundRect(x, W / 2 - 14, 150, 28, 12, 5); x.fill();
    return c;
  }

  /* ================= راكب بيشاور ================= */
  function passenger() {
    const W = 120, H = 156, { c, x } = make(W, H);
    shadow(x, W / 2, H - 12, 30, 10);

    // رجل + جسم
    x.fillStyle = "#2f7d76";
    roundRect(x, 34, 62, 52, 74, 22); x.fill();
    gloss(x, 34, 62, 52, 74, 22, 0.3);

    // قميص أفتح في النص
    x.fillStyle = "#3f9d93";
    roundRect(x, 46, 74, 28, 48, 12); x.fill();

    // شنطة
    x.fillStyle = "#c98b2f";
    roundRect(x, 16, 74, 22, 34, 8); x.fill();
    gloss(x, 16, 74, 22, 34, 8, 0.35);
    x.fillStyle = "#a86f00";
    roundRect(x, 16, 74, 22, 6, 3); x.fill();

    // إيد بتشاور (مرفوعة)
    x.strokeStyle = "#e8b98a";
    x.lineWidth = 12;
    x.lineCap = "round";
    x.beginPath();
    x.moveTo(82, 84);
    x.quadraticCurveTo(98, 70, 100, 40);
    x.stroke();
    x.fillStyle = "#e8b98a";
    x.beginPath(); x.arc(100, 36, 8, 0, 6.3); x.fill();

    // راس
    x.fillStyle = "#e8b98a";
    x.beginPath(); x.arc(W / 2, 44, 23, 0, 6.3); x.fill();
    x.fillStyle = "#2a2320";
    x.beginPath(); x.arc(W / 2, 38, 23, Math.PI * 1.05, Math.PI * 1.95); x.fill();
    // لمعة على الراس
    x.fillStyle = "rgba(255,255,255,.22)";
    x.beginPath(); x.arc(W / 2 - 7, 36, 7, 0, 6.3); x.fill();
    return c;
  }

  /* ================= جنيه ================= */
  function coin() {
    const S = 120, { c, x } = make(S, S);
    const g = x.createRadialGradient(S * 0.36, S * 0.32, 6, S / 2, S / 2, S * 0.55);
    g.addColorStop(0, "#fff3b0"); g.addColorStop(0.5, "#ffc531"); g.addColorStop(1, "#c98708");
    x.fillStyle = g;
    x.beginPath(); x.arc(S / 2, S / 2, S * 0.44, 0, 6.3); x.fill();
    x.lineWidth = 6; x.strokeStyle = "#9c6604"; x.stroke();
    x.fillStyle = "rgba(255,255,255,.55)";
    x.beginPath(); x.ellipse(S * 0.38, S * 0.34, S * 0.13, S * 0.08, -0.6, 0, 6.3); x.fill();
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

  /* ================= عربيات احتياطية (لو ملفات art/ مش موجودة) ================= */
  function car(body, dark, light, roof) {
    const W = 120, H = 210, { c, x } = make(W, H);
    shadow(x, W / 2 + 3, H - 16, 42, 12);
    x.fillStyle = body;
    roundRect(x, 14, 14, W - 28, H - 34, 30); x.fill();
    gloss(x, 14, 14, W - 28, H - 34, 30, 0.35);
    x.fillStyle = "#eaf7f4";
    roundRect(x, 26, 34, W - 52, 26, 9); x.fill();
    roundRect(x, 26, 112, W - 52, 24, 9); x.fill();
    x.fillStyle = roof || "rgba(255,255,255,.22)";
    roundRect(x, 22, 66, W - 44, 40, 12); x.fill();
    gloss(x, 22, 66, W - 44, 40, 12, 0.4);
    x.fillStyle = "#1b2422";
    roundRect(x, 4, 44, 12, 30, 6); x.fill();
    roundRect(x, W - 16, 44, 12, 30, 6); x.fill();
    roundRect(x, 4, 140, 12, 30, 6); x.fill();
    roundRect(x, W - 16, 140, 12, 30, 6); x.fill();
    void dark; void light;
    return c;
  }

  function cone() {
    const W = 110, H = 120, { c, x } = make(W, H);
    shadow(x, W / 2, H - 14, 32, 11);
    x.fillStyle = "#e2603a";
    x.beginPath(); x.moveTo(W / 2, 14); x.lineTo(W - 20, H - 22); x.lineTo(20, H - 22); x.closePath(); x.fill();
    x.fillStyle = "#f7f1e2";
    x.fillRect(28, H - 56, W - 56, 13);
    x.fillStyle = "#c9412a";
    roundRect(x, 12, H - 26, W - 24, 14, 6); x.fill();
    gloss(x, 12, H - 26, W - 24, 14, 6, 0.3);
    return c;
  }

  function pothole() {
    const S = 140, { c, x } = make(S, S);
    x.fillStyle = "#2b3330";
    x.beginPath(); x.ellipse(S / 2, S / 2, S * 0.42, S * 0.3, 0, 0, 6.3); x.fill();
    x.fillStyle = "#1b211f";
    x.beginPath(); x.ellipse(S / 2, S / 2 + 3, S * 0.32, S * 0.21, 0, 0, 6.3); x.fill();
    return c;
  }

  /* ================= خلفية المنيو ================= */
  function menuBg(w, h) {
    const { c, x } = make(w, h);
    const hz = h * 0.54;
    const sky = x.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, "#08201f");
    sky.addColorStop(0.45, "#134a45");
    sky.addColorStop(0.78, "#c9662f");
    sky.addColorStop(1, "#f0a63c");
    x.fillStyle = sky; x.fillRect(0, 0, w, hz + 2);
    x.fillStyle = "rgba(255,246,226,.5)";
    for (let k = 0; k < 40; k++) {
      const sx = ((k * 977) % 1000) / 1000 * w;
      const sy = ((k * 613) % 1000) / 1000 * hz * 0.55;
      x.beginPath(); x.arc(sx, sy, k % 7 === 0 ? 1.6 : 1, 0, 6.3); x.fill();
    }
    const sunR = w * 0.2;
    const sg = x.createRadialGradient(w * 0.5, hz - sunR * 0.35, sunR * 0.2, w * 0.5, hz - sunR * 0.35, sunR);
    sg.addColorStop(0, "rgba(255,240,190,.95)");
    sg.addColorStop(0.6, "rgba(255,205,110,.75)");
    sg.addColorStop(1, "rgba(255,180,80,0)");
    x.fillStyle = sg;
    x.beginPath(); x.arc(w * 0.5, hz - sunR * 0.35, sunR, 0, 6.3); x.fill();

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
    x.beginPath(); x.arc(dx0, hz - h * 0.055, w * 0.055, Math.PI, 0); x.fill();
    x.fillRect(dx0 - w * 0.055, hz - h * 0.055, w * 0.11, h * 0.06);

    // طريق بمنظور
    x.fillStyle = "#232a28"; x.fillRect(0, hz, w, h - hz);
    const cx = w * 0.5, topHalf = w * 0.07, botHalf = w * 0.62;
    x.fillStyle = "#3d4744";
    x.beginPath();
    x.moveTo(cx - topHalf, hz); x.lineTo(cx + topHalf, hz);
    x.lineTo(cx + botHalf, h); x.lineTo(cx - botHalf, h);
    x.closePath(); x.fill();
    x.strokeStyle = "rgba(233,226,201,.75)"; x.lineWidth = Math.max(2, w * 0.006);
    x.beginPath(); x.moveTo(cx - topHalf, hz); x.lineTo(cx - botHalf, h); x.stroke();
    x.beginPath(); x.moveTo(cx + topHalf, hz); x.lineTo(cx + botHalf, h); x.stroke();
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

  function icon(size) {
    const S = size, { c, x } = make(S, S);
    const g = x.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, "#12524f"); g.addColorStop(1, "#0a2b2a");
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    x.fillStyle = "#3b4744";
    x.fillRect(S * 0.2, 0, S * 0.6, S);
    x.fillStyle = "rgba(233,226,201,.6)";
    for (let y = 0; y < S; y += S * 0.16) x.fillRect(S * 0.49, y, S * 0.02, S * 0.09);
    const taxi = window.Sprites.build().taxi;
    const cw = S * 0.52, ch = cw * (taxi.height / taxi.width);
    x.drawImage(taxi, (S - cw) / 2, (S - ch) / 2 - S * 0.04, cw, ch);
    return c;
  }

  window.Sprites = {
    build: function () {
      return {
        taxi: car("#ffc531", "#d99a00", "#ffe08a", "rgba(255,255,255,.3)"),
        red: car("#e2603a", "#a83a1e", "#ff9b76"),
        blue: car("#3f7fb8", "#25527a", "#8dc3e8"),
        green: car("#4f8f52", "#2c5c33", "#9fd39a"),
        white: car("#e9e2c9", "#b3ab90", "#fffdf2"),
        bus: car("#f2ede0", "#a9a288", "#ffffff", "rgba(120,180,170,.35)"),
        tuk: tukTuk("#2f8f83", "#ffc531"),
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
