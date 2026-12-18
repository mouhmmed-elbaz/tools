/* تاكسي القاهرة — الأحياء والطقس (نهار/ليل/مطر) */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  function rr(c, x, y, w, h, r) {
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
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const hash = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const mix = (a, b, t) => Math.round(a + (b - a) * t);

  const DISTRICTS = [
    {
      id: "downtown", name: "وسط البلد", lanes: [3, 4],
      road: ["#4a5550", "#586360", "#4a5550"], walk: "#6f6a5f", prom: "#8d8778",
      curb: "#efe7cf", roof: ["#b07a5c", "#a86f52", "#c08a68", "#96705a", "#c79a74", "#8f7a66"],
      amb: "255,196,120", tram: true, water: false, tight: false, music: 0, roadFactor: 0.8,
      script: [0.05, 0.32, 0.6, 0.86], rainAt: 46, crowd: 1,
    },
    {
      id: "corniche", name: "كورنيش النيل", lanes: [4, 4],
      road: ["#4b5854", "#59665f", "#4b5854"], walk: "#8d8878", prom: "#a29c88",
      curb: "#efe7cf", roof: ["#c9c0a6", "#b3aa90", "#d8d0b6", "#a49b82"],
      amb: "150,210,255", tram: false, water: true, tight: false, music: 1, leftShare: 0.6, roadFactor: 0.66,
      script: [0.04, 0.3, 0.58, 0.9], rainAt: 52, crowd: 0.6,
    },
    {
      id: "narrow", name: "شوارع ضيقة", lanes: [2, 3],
      road: ["#514a42", "#5e564c", "#514a42"], walk: "#6b6055", prom: "#847867",
      curb: "#ddd2b2", roof: ["#c99a5f", "#b3854f", "#d9ab74", "#a1764a"],
      amb: "255,170,90", tram: false, water: false, tight: true, music: 2, roadFactor: 0.74,
      script: [0.06, 0.3, 0.62, 0.9], rainAt: 40, crowd: 1.3,
    },
  ];

  function districtOf(G) { return DISTRICTS[G.district % DISTRICTS.length]; }

  function makeWeather(G) {
    G.tod = 0; G.rain = 0; G.districtT = 0;
    G.drops = []; G.wiperA = -0.5; G.wiperHold = 0; G.todLock = null;
  }

  function update(G, dt) {
    const D = districtOf(G);
    G.districtT += dt;
    const cyc = (G.districtT % 70) / 70;
    const s = D.script;
    let tod;
    if (cyc < 0.3) tod = s[0] + (s[1] - s[0]) * (cyc / 0.3);
    else if (cyc < 0.55) tod = s[1] + (s[2] - s[1]) * ((cyc - 0.3) / 0.25);
    else if (cyc < 0.85) tod = s[2] + (s[3] - s[2]) * ((cyc - 0.55) / 0.3);
    else tod = s[3];
    G.tod = G.todLock == null ? tod : G.todLock;

    const rainT = G.districtT - D.rainAt;
    const targetRain = rainT > 0 ? clamp(rainT / 6, 0, 1) * (cyc > 0.5 ? 1 : 0.75) : 0;
    G.rain += (targetRain - G.rain) * Math.min(1, dt * 0.9);
    if (G.rain < 0.02) G.rain = 0;

    if (G.rain > 0.05) {
      const want = Math.round(70 * G.rain);
      if (G.drops.length < want) {
        const n = Math.min(3, want - G.drops.length);
        for (let i = 0; i < n; i++) {
          G.drops.push({ x: Math.random() * G.W, y: Math.random() * G.H, r: 1 + Math.random() * 2.4, v: 26 + Math.random() * 70 });
        }
      }
      for (const d of G.drops) d.y += d.v * dt;
      G.drops = G.drops.filter((d) => d.y < G.H + 6);
    } else if (G.drops.length) G.drops.length = 0;

    if (G.rain > 0.08) {
      G.wiperHold -= dt;
      if (G.wiperHold <= 0) {
        G.wiperA += dt * 3.6;
        if (G.wiperA > 0.34) { G.wiperA = -0.34; G.wiperHold = 0.42; }
      }
    }
  }

  /* ===================== الأرض ===================== */
  function drawGround(c, G) {
    const D = districtOf(G);
    const W = G.W, H = G.H, top = G.top, rx = G.roadX, rw = G.roadW;
    c.fillStyle = D.walk;
    c.fillRect(0, top, W, H - top);

    // نهر النيل
    if (D.water && rx > 30) {
      const wg = c.createLinearGradient(0, 0, rx, 0);
      wg.addColorStop(0, "#1d5c6b"); wg.addColorStop(0.65, "#2a7c86"); wg.addColorStop(1, "#3f9aa0");
      c.fillStyle = wg;
      c.fillRect(0, top, rx - 12, H - top);
      c.strokeStyle = "rgba(220,245,250,.22)"; c.lineWidth = 2;
      const off = (G.scroll * 0.35) % 42;
      for (let y = top - 42 + off; y < H; y += 42) {
        c.beginPath();
        for (let x = 4; x < rx - 16; x += 16) {
          const yy = y + Math.sin((x * 0.9 + y * 0.6) * 0.06) * 3.2;
          if (x === 4) c.moveTo(x, yy); else c.lineTo(x, yy);
        }
        c.stroke();
      }
      // انعكاس النور
      const glow = clamp(G.tod, 0, 1);
      if (glow > 0.3) {
        c.save();
        c.globalCompositeOperation = "lighter";
        const off2 = ((G.sideScroll % 150) + 150) % 150;
        for (let y = top - 150 + off2; y < H + 150; y += 150) {
          const g4 = c.createRadialGradient(rx - 26, y, 2, rx - 26, y, 46);
          g4.addColorStop(0, "rgba(255,210,130," + (0.30 * glow) + ")");
          g4.addColorStop(1, "rgba(255,210,130,0)");
          c.fillStyle = g4;
          c.beginPath(); c.ellipse(rx - 26, y, 46, 22, 0, 0, TAU); c.fill();
        }
        c.restore();
      }
      // مراكب فلوكة
      const bOff = (G.scroll * 0.2) % 480;
      for (let i = 0; i < 3; i++) {
        const by = top + (((i * 190 + bOff) % (H - top + 190)) - 95);
        const bx = 26 + hash(i + 2) * Math.max(10, rx - 70);
        c.fillStyle = "rgba(248,242,222,.92)";
        c.beginPath();
        c.moveTo(bx - 17, by); c.quadraticCurveTo(bx, by + 10, bx + 17, by);
        c.quadraticCurveTo(bx, by - 5, bx - 17, by); c.fill();
        c.strokeStyle = "rgba(248,242,222,.8)"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(bx, by - 1); c.lineTo(bx, by - 22); c.stroke();
        c.fillStyle = "rgba(255,255,255,.85)";
        c.beginPath(); c.moveTo(bx + 1, by - 22); c.lineTo(bx + 13, by - 7); c.lineTo(bx + 1, by - 7); c.fill();
      }
      // كورنيش (رصيف النيل)
      c.fillStyle = D.prom;
      c.fillRect(rx - 12, top, 12, H - top);
      c.fillStyle = "rgba(0,0,0,.16)";
      c.fillRect(rx - 3, top, 3, H - top);
      c.strokeStyle = "rgba(240,238,225,.5)"; c.lineWidth = 1.4;
      const roff = ((G.sideScroll % 26) + 26) % 26;
      for (let y = top - 26 + roff; y < H; y += 26) {
        c.beginPath(); c.moveTo(rx - 11, y); c.lineTo(rx - 4, y); c.stroke();
      }
    }

    // رصيف المشاة
    const prom = D.tight ? 10 : 18;
    if (rx > prom) { c.fillStyle = D.prom; c.fillRect(rx - prom, top, prom, H - top); }
    if (W - rx - rw > prom) { c.fillStyle = D.prom; c.fillRect(rx + rw, top, prom, H - top); }

    // الأسفلت
    const rg = c.createLinearGradient(rx, 0, rx + rw, 0);
    rg.addColorStop(0, D.road[0]); rg.addColorStop(0.5, D.road[1]); rg.addColorStop(1, D.road[2]);
    c.fillStyle = rg;
    c.fillRect(rx, top, rw, H - top);
    c.fillStyle = D.curb;
    c.fillRect(rx + 2, top, 3, H - top);
    c.fillRect(rx + rw - 5, top, 3, H - top);

    // بلاط
    c.fillStyle = "rgba(0,0,0,.10)";
    const tile = 44, toff = (G.scroll * 0.55) % tile;
    for (let y = top - tile + toff; y < H; y += tile) {
      if (rx > prom + 6) c.fillRect(0, y, rx - prom, 1.4);
      if (W - rx - rw > prom + 6) c.fillRect(rx + rw + prom, y, W - rx - rw, 1.4);
    }

    // خطوط الطريق
    c.fillStyle = "rgba(245,238,215,.55)";
    const dashH = 34, gap = 30, off = G.scroll % (dashH + gap);
    for (let i = 1; i < G.laneCount; i++) {
      const x = rx + G.laneW * i - 1.5;
      for (let y = top - dashH + off; y < H; y += dashH + gap) {
        const yy = Math.max(y, top);
        c.fillRect(x, yy, 3, Math.min(dashH, y + dashH - yy));
      }
    }
    if (D.tram) {
      c.strokeStyle = "rgba(205,205,190,.40)"; c.lineWidth = 2.5;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(rx + rw * 0.5 + s * 13, top); c.lineTo(rx + rw * 0.5 + s * 13, H); c.stroke();
      }
    }
  }

  /* ===================== مبانٍ ===================== */
  function roofDetail(c, bx, by, bw, bh, idx, night) {
    const style = Math.floor(hash(idx + 21) * 5);
    if (style === 1) {
      // جنينة على السطح
      c.fillStyle = "rgba(74,120,80,.85)";
      rr(c, bx + bw * 0.16, by + bh * 0.22, bw * 0.66, bh * 0.52, 6); c.fill();
      c.fillStyle = "#2f6b4f";
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.arc(bx + bw * (0.28 + k * 0.22), by + bh * (0.3 + (k % 2) * 0.3), Math.min(bw * 0.1, 6), 0, TAU);
        c.fill();
      }
      return;
    }
    if (style === 2) {
      // جامع: قبة ومأذنة
      const cx2 = bx + bw * 0.5, cy2 = by + bh * 0.42;
      c.fillStyle = "rgba(238,232,214,.95)";
      c.beginPath(); c.arc(cx2, cy2, Math.min(bw * 0.3, 15), 0, TAU); c.fill();
      c.fillStyle = "rgba(99,216,194,.85)";
      c.beginPath(); c.arc(cx2, cy2, Math.min(bw * 0.3, 15) * 0.55, 0, TAU); c.fill();
      c.fillStyle = "rgba(238,232,214,.95)";
      rr(c, bx + bw * 0.18, by + bh * 0.66, Math.max(5, bw * 0.1), Math.min(bh * 0.24, 34), 4); c.fill();
      c.fillStyle = night ? "rgba(255,214,130,.9)" : "rgba(226,96,58,.85)";
      c.beginPath(); c.arc(bx + bw * 0.23, by + bh * 0.66, 2.6, 0, TAU); c.fill();
      return;
    }
    if (style === 3) {
      // غسيل على السطح
      c.strokeStyle = "rgba(230,226,210,.6)"; c.lineWidth = 1.4;
      for (let k = 0; k < 2; k++) {
        const yy = by + bh * (0.3 + k * 0.3);
        c.beginPath(); c.moveTo(bx + bw * 0.12, yy); c.lineTo(bx + bw * 0.88, yy + 4); c.stroke();
        for (let j = 0; j < 3; j++) {
          c.fillStyle = ["#e2603a", "#f2e9d0", "#63d8c2", "#8a7ab8"][(idx + j + k) % 4];
          c.fillRect(bx + bw * (0.2 + j * 0.24), yy + 1, Math.min(9, bw * 0.16), Math.min(14, bh * 0.09));
        }
      }
      return;
    }
    if (style === 4) {
      // يافطة إعلانات كبيرة
      c.fillStyle = "rgba(30,42,40,.85)";
      rr(c, bx + bw * 0.12, by + bh * 0.16, bw * 0.76, bh * 0.34, 4); c.fill();
      c.fillStyle = night ? "rgba(255,196,90,.9)" : "rgba(232,238,226,.85)";
      rr(c, bx + bw * 0.17, by + bh * 0.2, bw * 0.66, bh * 0.1, 2); c.fill();
      c.fillStyle = "rgba(226,96,58,.9)";
      rr(c, bx + bw * 0.17, by + bh * 0.33, bw * 0.4, bh * 0.08, 2); c.fill();
      return;
    }
    // خزان ميه
    const tx = bx + bw * (0.26 + hash(idx + 3) * 0.45), ty = by + bh * 0.26;
    const tr = Math.min(bw * 0.16, 11);
    c.fillStyle = "rgba(238,236,226,.92)";
    c.beginPath(); c.arc(tx, ty, tr, 0, TAU); c.fill();
    c.fillStyle = "rgba(0,0,0,.16)";
    c.beginPath(); c.arc(tx, ty, tr * 0.5, 0, TAU); c.fill();
    // تكييفات
    c.fillStyle = "rgba(72,78,76,.85)";
    for (let k = 0; k < 3; k++) {
      const ax = bx + bw * (0.16 + k * 0.26);
      c.fillRect(ax, by + bh * 0.58, Math.min(15, bw * 0.22), 9);
      c.fillStyle = "rgba(120,128,124,.6)";
      c.fillRect(ax + 2, by + bh * 0.58 + 3, Math.min(11, bw * 0.16), 1.5);
      c.fillStyle = "rgba(72,78,76,.85)";
    }
    c.strokeStyle = "rgba(245,245,238,.85)"; c.lineWidth = 1.8;
    c.beginPath(); c.arc(bx + bw * 0.72, by + bh * 0.2, Math.min(bw * 0.15, 10), 0.35, 4.5); c.stroke();
    if (hash(idx + 11) > 0.55) {
      c.strokeStyle = "rgba(200,200,195,.75)"; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(bx + bw * 0.86, by + bh * 0.3); c.lineTo(bx + bw * 0.86, by + bh * 0.08); c.stroke();
      if (night) {
        c.fillStyle = "rgba(255,80,70,.9)";
        c.beginPath(); c.arc(bx + bw * 0.86, by + bh * 0.08, 2.2, 0, TAU); c.fill();
      }
    }
  }

  function drawDowntownSide(c, G, side, x0, w) {
    const D = districtOf(G);
    const period = 134;
    const off = ((G.sideScroll % period) + period) % period;
    const prom = D.tight ? 10 : 18;
    const night = G.tod > 0.45;
    let i = 0;
    for (let y = G.top - period + off; y < G.H + period; y += period) {
      const idx = Math.floor((y - off) / period) + 40 * side + i;
      const col = D.roof[Math.floor(hash(idx) * D.roof.length)];
      const bx = side === 0 ? 3 : x0 + prom + 3;
      const bw = Math.max(10, w - prom - 6);
      const bh = period - 16 - hash(idx + 4) * 22;
      const by = y + 8;
      // ظل المبنى
      c.fillStyle = "rgba(0,0,0,.22)";
      rr(c, bx + 3, by + 4, bw, bh, 6); c.fill();
      // سطح
      c.fillStyle = col;
      rr(c, bx, by, bw, bh, 6); c.fill();
      const gsh = c.createLinearGradient(bx, by, bx + bw, by + bh);
      gsh.addColorStop(0, "rgba(255,255,255,.13)");
      gsh.addColorStop(0.55, "rgba(255,255,255,0)");
      gsh.addColorStop(1, "rgba(0,0,0,.16)");
      c.fillStyle = gsh;
      rr(c, bx, by, bw, bh, 6); c.fill();
      c.strokeStyle = "rgba(0,0,0,.28)"; c.lineWidth = 1.4;
      rr(c, bx + 4, by + 4, bw - 8, bh - 8, 4); c.stroke();
      roofDetail(c, bx, by, bw, bh, idx, night);
      // محل + مظلة على الرصيف
      if (hash(idx + 5) > 0.4 && bw > 26) {
        const ax = side === 0 ? bx + bw - 9 : bx;
        const aw = 9;
        for (let k = 0; k < 8; k++) {
          c.fillStyle = k % 2 ? "#e2603a" : "#f4ead2";
          c.fillRect(ax, by + bh * 0.34 + k * 11, aw, 11);
        }
        // يافطة
        const sy = by + bh * 0.62;
        c.fillStyle = night ? "rgba(255,196,90,.95)" : "rgba(226,96,58,.92)";
        rr(c, side === 0 ? bx + bw - 16 : bx + 2, sy, 14, Math.min(34, bh * 0.22), 3); c.fill();
        if (night) {
          const g2 = c.createRadialGradient(side === 0 ? bx + bw - 9 : bx + 9, sy + 17, 2, side === 0 ? bx + bw - 9 : bx + 9, sy + 17, 54);
          g2.addColorStop(0, "rgba(255,196,90,.32)");
          g2.addColorStop(1, "rgba(255,196,90,0)");
          c.fillStyle = g2;
          c.beginPath(); c.arc(side === 0 ? bx + bw - 9 : bx + 9, sy + 17, 54, 0, TAU); c.fill();
        }
      }
      // مأذنة كل فترة
      if (i % 3 === 2 && bw > 24) {
        const mx = bx + bw * 0.5;
        c.fillStyle = "rgba(232,226,208,.95)";
        rr(c, mx - 7, by + bh * 0.34, 14, 44, 6); c.fill();
        c.fillStyle = "#63d8c2";
        c.beginPath(); c.arc(mx, by + bh * 0.34, 9, Math.PI, 0); c.fill();
        c.fillStyle = "rgba(232,226,208,.95)";
        c.fillRect(mx - 1.5, by + bh * 0.34 - 18, 3, 12);
      }
      i++;
    }
  }

  function drawCornicheSide(c, G, side, x0, w) {
    if (side === 0) {
      // نخل على الكورنيش
      const period = 92;
      const off = ((G.sideScroll % period) + period) % period;
      for (let y = G.top - period + off; y < G.H + period; y += period) {
        const px = G.roadX - 9;
        c.strokeStyle = "rgba(64,46,32,.9)"; c.lineWidth = 4.5;
        c.beginPath(); c.moveTo(px, y + 10); c.quadraticCurveTo(px - 2, y, px, y - 8); c.stroke();
        c.fillStyle = "#2f6b4f";
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * TAU + 0.4;
          c.save();
          c.translate(px, y - 10); c.rotate(a);
          c.beginPath(); c.ellipse(0, 13, 4.6, 14, 0, 0, TAU); c.fill();
          c.restore();
        }
        c.fillStyle = "#3d8a63";
        c.beginPath(); c.arc(px, y - 10, 5, 0, TAU); c.fill();
      }
      return;
    }
    drawDowntownSide(c, G, side, x0, w);
  }

  function drawNarrowSide(c, G, side, x0, w) {
    const D = districtOf(G);
    const period = 150;
    const off = ((G.sideScroll % period) + period) % period;
    let i = 0;
    for (let y = G.top - period + off; y < G.H + period; y += period) {
      const idx = Math.floor((y - off) / period) + 20 * side + i;
      const col = D.roof[Math.floor(hash(idx) * D.roof.length)];
      const bx = side === 0 ? 2 : x0 + 10;
      const bw = Math.max(10, w - 12);
      const bh = period - 14;
      const by = y + 6;
      c.fillStyle = "rgba(0,0,0,.22)";
      rr(c, bx + 2, by + 3, bw, bh, 4); c.fill();
      c.fillStyle = col;
      rr(c, bx, by, bw, bh, 4); c.fill();
      c.strokeStyle = "rgba(0,0,0,.28)"; c.lineWidth = 1.4;
      rr(c, bx + 3, by + 3, bw - 6, bh - 6, 3); c.stroke();
      // بلكونة
      const balW = Math.min(28, bw * 0.55);
      const balX = side === 0 ? bx + bw - 2 : bx - balW + 2;
      c.fillStyle = "rgba(84,70,56,.92)";
      rr(c, balX, by + bh * 0.3, balW, bh * 0.34, 3); c.fill();
      c.fillStyle = "rgba(244,238,222,.6)";
      for (let k = 0; k < 3; k++) c.fillRect(balX + 3, by + bh * 0.3 + 5 + k * 7, balW - 6, 2);
      if (G.tod > 0.5 && hash(idx + 2) > 0.4) {
        c.fillStyle = "rgba(255,206,120,.55)";
        c.fillRect(balX + 4, by + bh * 0.34, balW - 8, bh * 0.24);
      }
      // كراتين
      if (hash(idx + 5) > 0.55) {
        c.fillStyle = "#b98a4e";
        const cx = side === 0 ? bx + bw - 18 : bx + 6;
        for (let k = 0; k < 2; k++) c.fillRect(cx, by + bh * 0.72 + k * 11, 13, 9);
      }
      i++;
    }
    // غسيل معلّق فوق الطريق
    const period2 = 210;
    const off2 = ((G.sideScroll % period2) + period2) % period2;
    c.strokeStyle = "rgba(226,220,200,.5)"; c.lineWidth = 1.6;
    for (let y = G.top - period2 + off2; y < G.H + period2; y += period2) {
      if (y < G.top - 20) continue;
      c.beginPath(); c.moveTo(G.roadX - 4, y); c.lineTo(G.roadX + G.roadW + 4, y + 6); c.stroke();
      for (let k = 0; k < 5; k++) {
        const t = (k + 0.5) / 5;
        const px = G.roadX + G.roadW * t;
        const py = y + 6 * t;
        c.fillStyle = ["#e2603a", "#f2e9d0", "#63d8c2", "#8a7ab8", "#ffc531"][k];
        c.fillRect(px - 5, py, 10, 16 + (k % 2) * 5);
      }
    }
  }

  /* ===================== ناس وأشياء على الرصيف ===================== */
  function drawStreet(c, G) {
    const D = districtOf(G);
    const period = 130;
    const off = ((G.sideScroll % period) + period) % period;
    const prom = D.tight ? 10 : 18;
    for (let y = G.top - period + off; y < G.H + period; y += period) {
      for (let side = 0; side < 2; side++) {
        const cx = side === 0 ? G.roadX - prom * 0.5 : G.roadX + G.roadW + prom * 0.5;
        if (cx < 6 || cx > G.W - 6) continue;
        const idx = Math.floor(y / period) * 7 + side;
        const r = hash(idx);
        if (r < 0.42 * D.crowd) {
          // ماشي على الرصيف
          const t = performance.now() / 1000;
          const walk = Math.sin(t * 4 + idx) * 2;
          c.fillStyle = ["#c9563a", "#3f6f9a", "#4f8f52", "#8a6fb8", "#e0c060"][idx % 5];
          c.beginPath(); c.ellipse(cx, y + walk, 5.5, 4.2, 0, 0, TAU); c.fill();
          c.fillStyle = "#d8a87c";
          c.beginPath(); c.arc(cx, y + walk - 5, 3.1, 0, TAU); c.fill();
        } else if (r < 0.55) {
          // كشك
          c.fillStyle = "#2f6b5f";
          rr(c, cx - 9, y - 12, 18, 24, 3); c.fill();
          c.fillStyle = G.tod > 0.45 ? "rgba(255,210,120,.85)" : "rgba(240,235,215,.7)";
          c.fillRect(cx - 6, y - 8, 12, 8);
        } else if (r < 0.66) {
          // عربية فول/فاكهة
          c.fillStyle = "#b98a4e";
          rr(c, cx - 11, y - 8, 22, 16, 3); c.fill();
          c.fillStyle = "#e2603a";
          c.beginPath(); c.arc(cx - 4, y, 3.4, 0, TAU); c.fill();
          c.fillStyle = "#ffc531";
          c.beginPath(); c.arc(cx + 4, y + 1, 3, 0, TAU); c.fill();
        } else if (r < 0.72 && !D.water) {
          // صندوق زبالة
          c.fillStyle = "rgba(60,70,66,.85)";
          rr(c, cx - 5, y - 6, 10, 12, 2); c.fill();
        }
      }
    }
  }

  function drawSides(c, G) {
    const D = districtOf(G);
    const left = G.roadX, right = G.W - G.roadX - G.roadW;
    if (left > 8) {
      if (D.water) drawCornicheSide(c, G, 0, 0, left);
      else if (D.tight) drawNarrowSide(c, G, 0, 0, left);
      else drawDowntownSide(c, G, 0, 0, left);
    }
    if (right > 8) {
      if (D.tight) drawNarrowSide(c, G, 1, G.roadX + G.roadW, right);
      else drawDowntownSide(c, G, 1, G.roadX + G.roadW, right);
    }
    drawStreet(c, G);
  }

  /* ===================== الإضاءة ===================== */
  function drawLight(c, G) {
    const D = districtOf(G);
    const W = G.W, H = G.H, top = G.top;
    const dark = clamp((G.tod - 0.16) / 0.84, 0, 1);
    // نهار: دفء خفيف
    if (dark < 0.55) {
      c.save();
      c.globalAlpha = (1 - dark) * 0.10;
      c.fillStyle = "rgb(" + D.amb + ")";
      c.fillRect(0, top, W, H - top);
      c.restore();
    }
    if (dark > 0.02) {
      c.save();
      c.globalAlpha = dark * 0.64;
      c.fillStyle = "#07122b";
      c.fillRect(0, top, W, H - top);
      c.restore();
    }
    // كشافات
    if (dark > 0.25) {
      c.save();
      c.globalCompositeOperation = "lighter";
      const cone = (x, y, hh, w, k) => {
        const g2 = c.createLinearGradient(0, y - hh * 1.6, 0, y);
        g2.addColorStop(0, "rgba(255,236,180,0)");
        g2.addColorStop(0.45, "rgba(255,232,170," + 0.07 * k + ")");
        g2.addColorStop(1, "rgba(255,240,200," + 0.15 * k + ")");
        c.fillStyle = g2;
        c.beginPath();
        c.moveTo(x - w * 0.38, y);
        c.quadraticCurveTo(x - w * 0.6, y - hh * 0.8, x - w * 0.85, y - hh * 1.35);
        c.lineTo(x + w * 0.85, y - hh * 1.35);
        c.quadraticCurveTo(x + w * 0.6, y - hh * 0.8, x + w * 0.38, y);
        c.closePath(); c.fill();
      };
      for (const car of G.cars) if (car.y > top - 30) cone(car.x, car.y + car.h * 0.46, car.h, car.w, 0.55);
      if (G.player) cone(G.player.x, G.player.y + G.player.h * 0.42, G.player.h, G.player.w, 0.9);
      c.restore();
    }
    // لمبات الشارع + بقع نور على الأسفلت
    const lampOn = dark > 0.3;
    const period = 150;
    const off = ((G.sideScroll % period) + period) % period;
    for (let y = top - period + off; y < H + period; y += period) {
      if (G.roadX < 16) continue;
      for (let side = 0; side < 2; side++) {
        const px = side === 0 ? G.roadX - 10 : G.roadX + G.roadW + 10;
        if (lampOn) {
          c.save();
          c.globalCompositeOperation = "lighter";
          const g3 = c.createRadialGradient(px, y, 2, px, y, 92);
          g3.addColorStop(0, "rgba(255,206,120,.22)");
          g3.addColorStop(1, "rgba(255,206,120,0)");
          c.fillStyle = g3;
          c.beginPath(); c.arc(px, y, 92, 0, TAU); c.fill();
          c.restore();
          c.fillStyle = "rgba(255,232,170,.95)";
          c.beginPath(); c.arc(px, y, 3.2, 0, TAU); c.fill();
        } else {
          c.fillStyle = "rgba(210,206,190,.55)";
          c.beginPath(); c.arc(px, y, 2.4, 0, TAU); c.fill();
        }
      }
    }
    if (dark > 0.1) {
      c.save();
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = dark * 0.045;
      c.fillStyle = "rgb(" + D.amb + ")";
      c.fillRect(0, top, W, H - top);
      c.restore();
    }
  }

  /* ===================== المطر والمساحات ===================== */
  function drawWeather(c, G) {
    const W = G.W, H = G.H;
    if (G.rain <= 0.02) return;
    c.save();
    c.fillStyle = "rgba(205,235,245,.40)";
    for (const d of G.drops) {
      c.beginPath(); c.ellipse(d.x, d.y, d.r, d.r * 1.9, 0, 0, TAU); c.fill();
    }
    c.strokeStyle = "rgba(205,230,240,.20)"; c.lineWidth = 1.4;
    const n = Math.round(26 * G.rain);
    const t = performance.now() / 1000;
    for (let i = 0; i < n; i++) {
      const x = (hash(i) * W + t * 40 * (0.4 + hash(i + 7))) % W;
      const y = (hash(i + 13) * H + t * 900) % H;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y + 16); c.stroke();
    }
    c.restore();
    if (G.wiperA > -0.5) {
      const top = G.top;
      const px = W * 0.5, py = H - 3, len = Math.max(76, (H - top) * 0.10);
      c.save();
      c.beginPath(); c.rect(0, top, W, H - top); c.clip();
      c.translate(px, py);
      c.rotate(G.wiperA);
      // ذراع المساحة
      c.strokeStyle = "rgba(30,36,36,.55)"; c.lineWidth = 4.5; c.lineCap = "round";
      c.beginPath(); c.moveTo(0, -8); c.lineTo(0, -len + 8); c.stroke();
      // الشفرة
      c.fillStyle = "rgba(26,30,30,.66)";
      rr(c, -7, -len, 14, len - 4, 5); c.fill();
      c.fillStyle = "rgba(232,244,248,.20)";
      rr(c, -7, -len, 4.5, len - 4, 3); c.fill();
      // قاعدة
      c.fillStyle = "rgba(20,24,24,.85)";
      c.beginPath(); c.arc(0, -6, 8, 0, TAU); c.fill();
      c.fillStyle = "rgba(70,80,78,.9)";
      c.beginPath(); c.arc(0, -6, 4.2, 0, TAU); c.fill();
      c.restore();
      const wa = G.wiperA - Math.PI / 2;
      G.drops = G.drops.filter((d) => {
        const dx2 = d.x - px, dy2 = d.y - py;
        if (Math.hypot(dx2, dy2) > len) return true;
        let da = Math.atan2(dy2, dx2) - wa;
        while (da > Math.PI) da -= TAU;
        while (da < -Math.PI) da += TAU;
        return Math.abs(da) > 0.06;
      });
    }
  }

  function drawBump(c, b) {
    c.save();
    c.fillStyle = "rgba(18,20,20,.45)";
    rr(c, b.x - b.w / 2 + 2, b.y + 2, b.w, b.h, 4); c.fill();
    c.beginPath();
    rr(c, b.x - b.w / 2, b.y, b.w, b.h, 4);
    c.clip();
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? "#f2e28c" : "#2b2d2b";
      c.fillRect(b.x - b.w / 2 + (i * b.w) / 6, b.y, b.w / 6 + 1, b.h);
    }
    c.restore();
  }

  window.World = {
    DISTRICTS: DISTRICTS,
    districtOf: districtOf,
    makeWeather: makeWeather,
    update: update,
    draw: function (c, G) { drawGround(c, G); drawSides(c, G); },
    drawLight: drawLight,
    drawWeather: drawWeather,
    drawBump: drawBump,
  };
})();
