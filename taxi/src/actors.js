/* تاكسي القاهرة — الركاب (مرسومين بالكود) */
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
  function ell(c, x, y, rx, ry, rot) {
    c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill();
  }

  // هيكل شخص من فوق: كتفين + راس + ايدين
  function person(c, x, y, w, h, o) {
    const bob = Math.sin((o.t || 0) * 7) * h * 0.022;
    c.fillStyle = "rgba(0,0,0,.30)";
    ell(c, x, y + h * 0.34, w * 0.44, w * 0.19);
    const sw = w * 0.8, sh = h * 0.46;
    // ايدين
    c.fillStyle = o.skin;
    ell(c, x - sw * 0.52, y + sh * 0.08 + bob, w * 0.11, h * 0.14);
    ell(c, x + sw * 0.52, y + sh * 0.08 + bob, w * 0.11, h * 0.14);
    // الجسم
    c.fillStyle = o.shirt;
    rr(c, x - sw / 2, y - sh / 2 + bob, sw, sh, sw * 0.34); c.fill();
    if (o.shirt2) {
      c.fillStyle = o.shirt2;
      rr(c, x - sw * 0.14, y - sh / 2 + bob, sw * 0.28, sh * 0.9, sw * 0.1); c.fill();
    }
    // راس وشعر
    const hr = w * 0.29;
    c.fillStyle = o.skin;
    c.beginPath(); c.arc(x, y - h * 0.2 + bob, hr, 0, TAU); c.fill();
    c.fillStyle = o.hair;
    c.beginPath(); c.arc(x, y - h * 0.2 + bob, hr * 0.99, Math.PI * 1.02, Math.PI * 1.98); c.fill();
    return bob;
  }

  function drawOld(c, x, y, w, h, t) {
    const bob = person(c, x, y, w, h, { t: t, shirt: "#8a7a5e", shirt2: "#e6dfcb", skin: "#e3b58f", hair: "#e8e4dc" });
    // عصاية
    c.strokeStyle = "#6b4a2a"; c.lineWidth = Math.max(2, w * 0.055); c.lineCap = "round";
    c.beginPath(); c.moveTo(x + w * 0.46, y + h * 0.1 + bob); c.lineTo(x + w * 0.58, y + h * 0.42); c.stroke();
    // شنب/دقن بيضا صغيرة
    c.fillStyle = "#f2efe8";
    ell(c, x, y - h * 0.1 + bob, w * 0.11, h * 0.035);
  }
  function drawStudent(c, x, y, w, h, t) {
    const bob = person(c, x, y, w, h, { t: t, shirt: "#3f7fb8", shirt2: "#e9e2c9", skin: "#d9a273", hair: "#241a14" });
    // شنطة ظهر
    c.fillStyle = "#2f5f43";
    rr(c, x - w * 0.3, y + h * 0.02 + bob, w * 0.6, h * 0.3, w * 0.12); c.fill();
    c.fillStyle = "#e2603a";
    rr(c, x - w * 0.12, y + h * 0.06 + bob, w * 0.24, h * 0.08, w * 0.04); c.fill();
    // كاب
    c.fillStyle = "#1f4a6b";
    c.beginPath(); c.arc(x, y - h * 0.24 + bob, w * 0.28, Math.PI, 0); c.fill();
    rr(c, x - w * 0.3, y - h * 0.26 + bob, w * 0.6, h * 0.05, w * 0.03); c.fill();
  }
  function drawHurried(c, x, y, w, h, t) {
    const bob = person(c, x, y, w, h, { t: t, shirt: "#d9475a", shirt2: "#f7d9dd", skin: "#e6b892", hair: "#2b1a18" });
    // شعر مربوط
    c.fillStyle = "#2b1a18";
    ell(c, x, y - h * 0.34 + bob, w * 0.13, h * 0.09);
    // شنطة ايد
    c.fillStyle = "#8a5a2b";
    rr(c, x + w * 0.34, y + h * 0.04 + bob, w * 0.24, h * 0.22, w * 0.06); c.fill();
    // ورقة في الايد التانية (مستعجلة)
    c.fillStyle = "#f7f2e0";
    rr(c, x - w * 0.5, y + h * 0.02 + bob, w * 0.18, h * 0.14, 2); c.fill();
  }
  function drawGroom(c, x, y, w, h, t) {
    const bob = person(c, x, y, w, h, { t: t, shirt: "#22242e", shirt2: "#f2f2f2", skin: "#d9a273", hair: "#15100c" });
    // وردة على الصدر
    c.fillStyle = "#e2603a";
    ell(c, x + w * 0.2, y - h * 0.04 + bob, w * 0.07, w * 0.07);
    c.fillStyle = "#4f8f52";
    ell(c, x + w * 0.26, y - h * 0.02 + bob, w * 0.05, w * 0.03, 0.6);
  }
  function drawNurse(c, x, y, w, h, t) {
    const bob = person(c, x, y, w, h, { t: t, shirt: "#eef4f2", shirt2: "#63d8c2", skin: "#e6b892", hair: "#3a2418" });
    // كاب تمريض
    c.fillStyle = "#ffffff";
    c.beginPath(); c.arc(x, y - h * 0.28 + bob, w * 0.22, Math.PI, 0); c.fill();
    c.fillStyle = "#e2603a";
    ell(c, x, y - h * 0.32 + bob, w * 0.05, w * 0.05);
  }

  const TYPES = [
    { id: "old", name: "عجوز", line: "على مهلك يا ابني", patience: 1.4, tip: 0.75, draw: drawOld },
    { id: "student", name: "طالب", line: "خدني الجامعة بسرعة", patience: 1.0, tip: 1.0, draw: drawStudent },
    { id: "hurried", name: "ست مستعجلة", line: "أنا مستعجلة أوي!", patience: 0.72, tip: 1.35, draw: drawHurried },
    { id: "groom", name: "عريس", line: "الفرح مستنيني!", patience: 0.95, tip: 1.6, draw: drawGroom },
    { id: "nurse", name: "ممرضة", line: "الشيفت بدأ خلاص", patience: 0.85, tip: 1.2, draw: drawNurse },
  ];

  // بالون كلام
  function bubble(c, x, y, text, screenW, alpha) {
    c.save();
    c.globalAlpha = alpha == null ? 1 : alpha;
    c.direction = "rtl";
    c.textAlign = "center";
    c.textBaseline = "middle";
    const fs = Math.max(10, Math.round(Math.min(15, 13)));
    c.font = "700 " + fs + "px system-ui,sans-serif";
    const tw = c.measureText(text).width;
    const pad = 8, bw = tw + pad * 2, bh = fs + 12;
    const sw = screenW || c.canvas.width;
    const bx = Math.min(Math.max(x - bw / 2, 6), sw - bw - 6);
    const by = y - bh;
    c.fillStyle = "rgba(250,247,235,.95)";
    rr(c, bx, by, bw, bh, bh * 0.42); c.fill();
    c.beginPath();
    c.moveTo(x - 5, by + bh - 1); c.lineTo(x + 5, by + bh - 1); c.lineTo(x, by + bh + 7);
    c.closePath(); c.fill();
    c.fillStyle = "#12332f";
    c.fillText(text, bx + bw / 2, by + bh / 2 + 0.5);
    c.restore();
  }

  // عجل بيلف — شرايط رفيعة على جنب العربية
  function wheels(c, x, y, w, h, spin) {
    const off = (spin % 12 + 12) % 12;
    c.save();
    for (const side of [-1, 1]) {
      const wx = x + side * w * 0.465;
      const ww = w * 0.055;
      for (const [cy, ch] of [[-h * 0.3, h * 0.2], [h * 0.14, h * 0.2]]) {
        c.fillStyle = "rgba(22,24,24,.9)";
        rr(c, wx - ww / 2, y + cy, ww, ch, ww * 0.5); c.fill();
        c.fillStyle = "rgba(165,165,160,.35)";
        for (let i = 0; i < 2; i++) {
          const ty = y + cy + (((off + i * 6) % 12) / 12) * ch;
          c.fillRect(wx - ww * 0.4, ty, ww * 0.8, Math.max(1, ch * 0.09));
        }
      }
    }
    c.restore();
  }

  window.Actors = {
    TYPES: TYPES,
    pick: function () {
      const r = Math.random();
      if (r < 0.24) return TYPES[0];
      if (r < 0.5) return TYPES[1];
      if (r < 0.74) return TYPES[2];
      if (r < 0.88) return TYPES[4];
      return TYPES[3];
    },
    draw: function (c, type, x, y, w, h, t) {
      (type && type.draw ? type.draw : drawStudent)(c, x, y, w, h, t || 0);
    },
    bubble: bubble,
    wheels: wheels,
  };
})();
