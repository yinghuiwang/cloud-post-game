// 天空有多大 · 美术：全部 Canvas 2D 矢量绘制，无外部资源
(function () {
  'use strict';
  const CP = window.CP = window.CP || {};
  const TAU = Math.PI * 2;
  let W = 1280, H = 720, X0 = 0, DY = 0;                         // X0：竖版时横版画面左右各裁掉多少；DY：竖版比横版高多少
  CP.onStage(() => { W = CP.W; H = CP.H; X0 = CP.tall ? 280 : 0; DY = H - 720; });
  const FONT = '"Yuanti SC","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';

  // ───────── 基础工具 ─────────
  const now = () => (typeof CP.time === 'number' && isFinite(CP.time)) ? CP.time : performance.now() / 1000;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (v, a, b) => clamp((v - a) / (b - a), 0, 1);      // 取 v 在 a~b 间的进度
  const smooth = t => t * t * (3 - 2 * t);
  const spring = t => { const u = t - 1; return t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.9 * u * u * u + 1.9 * u * u; };  // 约 12% 的俏皮回弹
  const num = (v, d) => typeof v === 'number' && isFinite(v) ? v : v === true ? 1 : v === false ? 0 : d;

  // 固定种子随机，保证背景每次一样
  function seeded(s) {
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  // 颜色混合：k>0 变亮，k<0 变暗
  const shadeCache = {};
  function shade(hex, k) {
    const key = hex + k;
    if (shadeCache[key]) return shadeCache[key];
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    if (!/^[0-9a-f]{6}/i.test(h)) return hex;
    const to = k > 0 ? 255 : 30, a = Math.abs(k);
    const c = [0, 2, 4].map(i => Math.round(lerp(parseInt(h.substr(i, 2), 16), to, a)));
    return (shadeCache[key] = 'rgb(' + c.join(',') + ')');
  }

  function rr(c, x, y, w, h, r) {                                // 圆角矩形（兜底 roundRect）
    r = Math.min(r, w / 2, h / 2);
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function paint(c, fill, stroke, lw) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 5; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
  }
  function ell(c, x, y, rx, ry, fill, stroke, lw, rot) {
    c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, TAU); paint(c, fill, stroke, lw);
  }
  const circ = (c, x, y, r, fill, stroke, lw) => ell(c, x, y, r, r, fill, stroke, lw);
  function box(c, x, y, w, h, r, fill, stroke, lw) { c.beginPath(); rr(c, x, y, w, h, r); paint(c, fill, stroke, lw); }
  function line(c, pts, stroke, lw) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    paint(c, null, stroke, lw);
  }
  function curve(c, x0, y0, cx, cy, x1, y1, stroke, lw) {
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); paint(c, null, stroke, lw);
  }
  function vgrad(c, y0, y1) {                                    // 竖向渐变
    const g = c.createLinearGradient(0, y0, 0, y1), n = arguments.length - 3;
    for (let i = 0; i < n; i++) g.addColorStop(n === 1 ? 0 : i / (n - 1), arguments[i + 3]);
    return g;
  }
  function ballGrad(c, x, y, r, col) {                           // 球体柔光
    const g = c.createRadialGradient(x - r * .35, y - r * .45, r * .1, x, y, r * 1.15);
    g.addColorStop(0, shade(col, .45)); g.addColorStop(.5, col); g.addColorStop(1, shade(col, -.14));
    return g;
  }
  // 多个圆合并成一团（先描边后填充，内部没有线）
  function blob(c, cs, fill, stroke, lw) {
    c.beginPath();
    for (const p of cs) { c.moveTo(p[0] + p[2], p[1]); c.arc(p[0], p[1], p[2], 0, TAU); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = (lw || 5) * 2; c.stroke(); }
    c.fillStyle = fill; c.fill();
  }
  function starPath(c, x, y, r, rot, inner) {
    c.beginPath();
    const k = inner || .56;
    for (let i = 0; i <= 10; i++) {
      const a = (rot || 0) - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * k : r;
      const px = x + Math.cos(a) * q, py = y + Math.sin(a) * q;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath();
  }
  function starShape(c, x, y, r, fill, stroke, lw, rot) { starPath(c, x, y, r, rot); paint(c, fill, stroke, lw); }
  function petalPath(c, from, len, w) {                          // 沿 +x 方向的胖花瓣
    c.moveTo(from, 0);
    c.bezierCurveTo(from + len * .2, -w * .55, from + len * .9, -w * .85, from + len, 0);
    c.bezierCurveTo(from + len * .9, w * .85, from + len * .2, w * .55, from, 0);
    c.closePath();
  }
  function flower(c, x, y, r, col, mid, rot, n) {
    n = n || 5;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (rot || 0) + i * TAU / n, px = x + Math.cos(a) * r * .55, py = y + Math.sin(a) * r * .55;
      c.moveTo(px + r * .42, py); c.arc(px, py, r * .42, 0, TAU);
    }
    c.fillStyle = col; c.fill(); circ(c, x, y, r * .3, mid || '#fff3d6');
  }

  // ───────── 表情零件 ─────────
  function autoBlink(o, seed) {
    if (o && o.blink !== undefined) return clamp(num(o.blink, 0), 0, 1);
    const p = (now() + seed * 1.37) % 3.7;                       // 每 3.7 秒眨一下
    return p < .16 ? Math.sin(p / .16 * Math.PI) : 0;
  }
  const talkAmt = o => o && o.talk ? .3 + .7 * Math.abs(Math.sin(now() * 9) * Math.cos(now() * 3.7)) : 0;
  function dotEye(c, x, y, r, o, seed) {                         // 居民用的豆豆眼
    if (o.happy) { curveArc(c, x, y + r * .35, r, '#3d3346'); return; }
    const b = 1 - autoBlink(o, seed || 0);
    if (b < .2) { curve(c, x - r, y, x, y + r * .5, x + r, y, '#3d3346', 4.5); return; }
    ell(c, x, y, r * .86, r * 1.08 * b, '#3d3346');
    if (b > .6) { circ(c, x + r * .26, y - r * .4, r * .36, '#fff'); circ(c, x - r * .3, y + r * .42, r * .17, 'rgba(255,255,255,.8)'); }
  }
  function curveArc(c, x, y, r, col, lw) {                       // 笑眯眯 ∩ 眼
    c.beginPath(); c.arc(x, y, r, Math.PI * 1.1, Math.PI * 1.9); paint(c, null, col, lw || 5);
  }
  function mouth(c, x, y, w, o) {
    const a = Math.max(talkAmt(o), o.happy ? .85 : 0);
    if (a > .05) {
      c.beginPath(); c.moveTo(x - w, y);
      c.quadraticCurveTo(x, y + w * .3, x + w, y);
      c.bezierCurveTo(x + w * .9, y + w * 1.7 * a, x - w * .9, y + w * 1.7 * a, x - w, y);
      c.closePath(); c.save(); paint(c, '#a83e4c', '#6d2f3d', 5); c.clip();
      ell(c, x, y + w * 1.35 * a, w * .65, w * .55 * a, '#ff8f8f'); c.restore();
    } else curve(c, x - w, y, x, y + w * 1.1, x + w, y, '#5b3a45', 4.5);
  }
  const blush = (c, x, y, r) => ell(c, x, y, r * 1.25, r * .8, 'rgba(255,120,120,.42)');

  // 帽子：底边中点为原点，约 64 宽 56 高
  function hatArt(c, id) {
    if (id === 'rain') {                                         // 萝卜帽
      for (const a of [-.55, .55, 0]) { c.save(); c.translate(0, -42); c.rotate(a); ell(c, 0, -11, 6, 14, '#78cc55', '#3f8330', 3.5); c.restore(); }
      c.beginPath(); c.moveTo(-30, 0); c.bezierCurveTo(-31, -30, -18, -47, 0, -47); c.bezierCurveTo(18, -47, 31, -30, 30, 0); c.quadraticCurveTo(0, 9, -30, 0); c.closePath();
      paint(c, vgrad(c, -47, 4, '#ffb066', '#ff8a3d'), '#b9561c', 4.5);
      line(c, [-27, -18, -15, -16], '#d56d28', 4); line(c, [26, -26, 15, -24], '#d56d28', 4); line(c, [6, -8, 18, -9], '#d56d28', 4);
    } else if (id === 'hoist') {                                 // 雪糕帽
      c.beginPath(); c.moveTo(-30, -14); c.lineTo(-25, 2); c.quadraticCurveTo(0, 9, 25, 2); c.lineTo(30, -14); c.closePath(); paint(c, '#f3bd74', '#a8692c', 4.5);
      c.beginPath(); c.moveTo(-33, -14); c.bezierCurveTo(-36, -56, 36, -56, 33, -14); c.bezierCurveTo(31, -3, 18, -3, 16, -13); c.bezierCurveTo(12, 3, -3, 3, -6, -13); c.bezierCurveTo(-10, -4, -31, -3, -33, -14); c.closePath();
      paint(c, vgrad(c, -46, 0, '#ffd9df', '#ff9fae'), '#c4606f', 4.5);
      line(c, [-16, -29, -11, -34], '#fff', 4.5); line(c, [6, -24, 11, -20], '#ffd84f', 4.5); line(c, [17, -30, 19, -25], '#6cc6f5', 4.5);
      circ(c, 0, -49, 8, '#ff6b5e', '#a8342c', 4);
    } else if (id === 'stars') {                                 // 星星帽
      c.beginPath(); c.moveTo(-31, -4); c.quadraticCurveTo(-14, -26, -2, -45); c.quadraticCurveTo(14, -24, 31, -4); c.quadraticCurveTo(0, 6, -31, -4); c.closePath(); paint(c, vgrad(c, -45, 2, '#8a90ee', '#5a62b8'), '#353a78', 4.5);
      circ(c, -9, -20, 3.5, '#ffe27a'); circ(c, 12, -17, 3.5, '#ffe27a');
      c.beginPath(); c.moveTo(-32, -3); c.quadraticCurveTo(0, 9, 32, -3); paint(c, null, '#353a78', 14); paint(c, null, '#dfe3ff', 6);
      star(c, -2, -47, 15, {});
    } else if (id === 'shells') {                                // 贝壳帽
      c.beginPath(); c.moveTo(-14, 0); c.bezierCurveTo(-54, -18, -30, -60, 0, -56); c.bezierCurveTo(30, -60, 54, -18, 14, 0); c.quadraticCurveTo(0, 6, -14, 0); c.closePath();
      paint(c, vgrad(c, -56, 2, '#ffdccf', '#ff9a82'), '#b04a38', 4.5);
      for (const k of [-1, 0, 1]) curve(c, k * 5, -5, k * 14, -24, k * 18, -43, '#dc6f59', 3.5);
      circ(c, 0, -3, 7, '#fff', '#8fa6bd', 3.5);
    } else {                                                     // 积木帽
      box(c, -31, -20, 62, 22, 5, '#5aa9ee', '#2c659f', 4.5); box(c, -21, -38, 42, 19, 5, '#ffc94a', '#a8761c', 4.5);
      c.beginPath(); c.moveTo(-17, -39); c.lineTo(0, -61); c.lineTo(17, -39); c.closePath(); paint(c, '#ff8a70', '#a8443a', 4.5);
      circ(c, -15, -9, 4, '#d6ecff'); circ(c, 15, -9, 4, '#d6ecff'); circ(c, 0, -9, 4, '#d6ecff');
    }
  }
  // ───────── 岛民 ─────────
  // 手臂：从肩部伸出的圆胳膊；up 0 下垂 1 举起
  function limb(c, x, y, d, len, w, up, col, ln) {
    const a = lerp(1.15, -.95, up), ex = x + d * Math.cos(a) * len, ey = y + Math.sin(a) * len;
    const mx = x + d * len * .55, my = (y + ey) / 2 + 5;
    curve(c, x, y, mx, my, ex, ey, ln, w + 9); curve(c, x, y, mx, my, ex, ey, col, w);
    return [ex, ey];
  }
  function mood(o, d) {                                          // 某侧手臂抬起量（右手挥手）
    const t = now();
    if (o.happy) return .85 + Math.sin(t * 9 + d) * .15;
    if (o.wave && d > 0) return .82 + Math.sin(t * 8) * .24;
    return .06 + Math.sin(t * 2 + d) * .05;
  }

  // 岛民的画法：脚底为原点，头顶约 y=-200；o 含 happy、talk、wave、blink
  const folk = {
    // 兔子 跳跳：奶白毛、一只耳朵折下来、绿背带裤
    rain(c, o) {
      const L = '#9a6b52', F = '#fff4e6', t = now(), sw = Math.sin(t * 2.4) * .05;
      const ear = (x, r, flop) => {
        c.save(); c.translate(x, -138); c.rotate(r);
        if (flop) {
          c.beginPath(); c.moveTo(-13, 4); c.bezierCurveTo(-18, -40, -6, -58, 14, -56); c.bezierCurveTo(44, -52, 46, -26, 34, -14);
          c.bezierCurveTo(22, -14, 20, -28, 13, -30); c.lineTo(13, 4); c.closePath(); paint(c, F, L, 5);
          curve(c, 0, -8, -3, -38, 14, -44, '#ffb9a8', 8);
        } else { ell(c, 0, -26, 15, 38, F, L, 5); ell(c, 0, -22, 6.5, 25, '#ffb9a8'); }
        c.restore();
      };
      ear(-22, -.16 + sw, false); ear(22, .14 - sw, true);
      circ(c, -40, -30, 13, '#fff', L, 4.5);
      ell(c, -21, -8, 21, 10, F, L, 5); ell(c, 21, -8, 21, 10, F, L, 5);
      for (const d of [-1, 1]) limb(c, d * 32, -62, d, 34, 13, mood(o, d), F, L);
      ell(c, 0, -44, 41, 37, F, L, 5);
      c.save(); c.beginPath(); c.ellipse(0, -44, 38.5, 34.5, 0, 0, TAU); c.clip();
      c.fillStyle = vgrad(c, -50, -8, '#8ecb6a', '#63a94c'); c.fillRect(-45, -44, 90, 50);
      box(c, -20, -64, 40, 34, 8, '#8ecb6a', '#4c8a3b', 4); c.restore();
      flower(c, 0, -47, 11, '#ffb13b', '#fff');
      ell(c, 0, -108, 52, 43, ballGrad(c, 0, -108, 50, F), L, 5);
      dotEye(c, -21, -108, 10, o, 1); dotEye(c, 21, -108, 10, o, 1);
      blush(c, -36, -92, 9); blush(c, 36, -92, 9);
      mouth(c, 0, -90, 9, o);
      if (!o.happy && !o.talk) box(c, -7, -87, 14, 11, 3, '#fff', L, 3);
      ell(c, 0, -97, 6.5, 5, '#ff8f7f');
    },
    // 企鹅 圆圆：圆滚滚、红毛线帽围巾
    hoist(c, o) {
      const L = '#2e4570', F = '#5b7fbd';
      ell(c, -22, -7, 23, 10, '#ffb43f', '#c57a1d', 5); ell(c, 22, -7, 23, 10, '#ffb43f', '#c57a1d', 5);
      for (const d of [-1, 1]) limb(c, d * 52, -92, d, 42, 19, mood(o, d), F, L);
      c.beginPath(); c.moveTo(0, -168); c.bezierCurveTo(58, -168, 72, -100, 70, -62); c.bezierCurveTo(68, -20, 40, -8, 0, -8);
      c.bezierCurveTo(-40, -8, -68, -20, -70, -62); c.bezierCurveTo(-72, -100, -58, -168, 0, -168); c.closePath();
      paint(c, ballGrad(c, 0, -90, 85, F), L, 5.5);
      ell(c, 0, -50, 48, 38, '#fff'); blob(c, [[-20, -114, 26], [20, -114, 26], [0, -98, 26]], '#fff');
      dotEye(c, -21, -118, 10, o, 2); dotEye(c, 21, -118, 10, o, 2);
      blush(c, -37, -100, 9); blush(c, 37, -100, 9);
      const a = Math.max(talkAmt(o), o.happy ? .8 : 0);
      if (a > .05) ell(c, 0, -98, 11, 5 + 9 * a, '#d9713a', '#a9551c', 3.5);
      c.beginPath(); c.moveTo(-14, -104); c.quadraticCurveTo(0, -115, 14, -104); c.quadraticCurveTo(0, -92, -14, -104); paint(c, '#ffb43f', '#c57a1d', 4);
      box(c, 22, -78, 21, 44, 8, '#ff7d6b', '#b5453d', 4.5);
      c.beginPath(); c.moveTo(-59, -88); c.quadraticCurveTo(0, -62, 59, -88); paint(c, null, '#b5453d', 23); paint(c, null, '#ff7d6b', 14);
      line(c, [27, -45, 38, -45], '#ffe1cf', 4);
      c.beginPath(); c.moveTo(-46, -144); c.bezierCurveTo(-44, -204, 44, -204, 46, -144); c.closePath(); paint(c, '#ff7d6b', '#b5453d', 5);
      box(c, -51, -154, 102, 19, 9.5, '#ffe9d6', '#b5453d', 5);
      for (let i = -2; i < 3; i++) line(c, [i * 19, -149, i * 19, -141], '#e8b79f', 3.5);
      circ(c, 0, -193, 13, '#fff', '#b5453d', 4.5);
    },
    // 猫头鹰 眨眨：暖棕羽毛、大圆眼、星星睡帽
    stars(c, o) {
      const L = '#6b442d', F = '#c98f5c', t = now();
      for (const d of [-1, 1]) for (let i = -1; i < 2; i++) ell(c, d * 24 + i * 9, -6, 6, 8, '#ffbf4d', '#b8761f', 3.5);
      for (const d of [-1, 1]) {
        const up = mood(o, d); c.save(); c.translate(d * 50, -84); c.scale(d, 1); c.rotate(lerp(0, -2.1, up));
        c.beginPath(); c.moveTo(-10, -14); c.bezierCurveTo(28, -8, 32, 34, 10, 60); c.bezierCurveTo(-10, 46, -18, 10, -10, -14); c.closePath();
        paint(c, '#a86f42', L, 5); curve(c, 2, 18, 10, 24, 17, 18, '#d8a675', 4); curve(c, 0, 34, 7, 40, 14, 34, '#d8a675', 4); c.restore();
      }
      c.beginPath(); c.moveTo(-54, -166); c.quadraticCurveTo(-34, -160, 0, -158); c.quadraticCurveTo(34, -160, 54, -166);
      c.bezierCurveTo(60, -140, 66, -100, 64, -62); c.bezierCurveTo(62, -20, 36, -8, 0, -8); c.bezierCurveTo(-36, -8, -62, -20, -64, -62);
      c.bezierCurveTo(-66, -100, -60, -140, -54, -166); c.closePath(); paint(c, ballGrad(c, 0, -90, 85, F), L, 5.5);
      ell(c, 0, -46, 42, 34, '#ffe9c4');
      for (let r = 0; r < 2; r++) for (let i = -1; i < 2 - r; i++) curve(c, i * 22 - 8 + r * 11, -48 + r * 16, i * 22 + r * 11, -40 + r * 16, i * 22 + 8 + r * 11, -48 + r * 16, '#dba86f', 4);
      for (const d of [-1, 1]) circ(c, d * 26, -112, 29, '#fff3d9', L, 5);
      for (const d of [-1, 1]) dotEye(c, d * 24, -112, 16, o, 3);
      blush(c, -50, -84, 9); blush(c, 50, -84, 9);
      const a = Math.max(talkAmt(o), o.happy ? .8 : 0);
      if (a > .05) ell(c, 0, -86, 8, 4 + 9 * a, '#a83e4c', L, 3);
      c.beginPath(); c.moveTo(-10, -100); c.quadraticCurveTo(0, -106, 10, -100); c.quadraticCurveTo(5, -86, 0, -83); c.quadraticCurveTo(-5, -86, -10, -100); paint(c, '#ffbf4d', '#b8761f', 4);
      // 睡帽
      const w = Math.sin(t * 2) * 4;
      c.beginPath(); c.moveTo(-46, -154); c.bezierCurveTo(-36, -206, 30, -214, 66, -166 + w); c.quadraticCurveTo(48, -172, 44, -152); c.closePath(); paint(c, '#5a62b8', '#353a78', 5);
      starShape(c, -8, -174, 8, '#ffe27a'); circ(c, 18, -180, 4, '#ffe27a');
      box(c, -53, -162, 106, 17, 8.5, '#dfe3ff', '#353a78', 4.5);
      starShape(c, 68, -156 + w, 13, '#ffd84f', '#c08a1c', 4, Math.sin(t * 2) * .2);
    },
    // 螃蟹 夹夹：珊瑚色、海螺小帽
    shells(c, o) {
      const L = '#a33c35', F = '#ff8067', t = now();
      for (const d of [-1, 1]) for (let i = 0; i < 3; i++) {
        const k = Math.sin(t * 6 + i * 2) * 2;
        curve(c, d * (40 + i * 10), -34 + i * 4, d * (72 + i * 7), -38 + i * 10 + k, d * (70 + i * 5 - i * 14), -5, L, 13);
        curve(c, d * (40 + i * 10), -34 + i * 4, d * (72 + i * 7), -38 + i * 10 + k, d * (70 + i * 5 - i * 14), -5, F, 5);
      }
      for (const d of [-1, 1]) {
        const p = limb(c, d * 60, -66, d, 42, 14, .35 + mood(o, d) * .65, F, L);
        c.save(); c.translate(p[0], p[1]); c.scale(d, 1); c.rotate(-.45);
        const op = .28 + .16 * Math.sin(t * (o.happy || o.wave ? 10 : 2.4) + d);
        c.beginPath(); c.moveTo(0, 0); c.arc(6, -18, 27, Math.PI / 2, -Math.PI / 2 - op, false);
        c.beginPath(); c.arc(6, -18, 27, -Math.PI / 2 + op, Math.PI * 1.5 - op, false); c.lineTo(6, -20); c.closePath();
        paint(c, ballGrad(c, 6, -18, 28, F), L, 5); c.restore();
      }
      for (const d of [-1, 1]) { line(c, [d * 28, -88, d * 34, -122], L, 15); line(c, [d * 28, -88, d * 34, -122], F, 6); }
      c.beginPath(); c.moveTo(-76, -58); c.bezierCurveTo(-74, -112, 74, -112, 76, -58); c.bezierCurveTo(74, -10, -74, -10, -76, -58); c.closePath();
      paint(c, ballGrad(c, 0, -60, 75, F), L, 5.5);
      c.save(); c.clip(); ell(c, 0, -16, 56, 24, '#ffd9b8'); c.restore();
      for (const p of [[-52, -72, 5], [-42, -82, 3.5], [52, -72, 5], [42, -82, 3.5]]) circ(c, p[0], p[1], p[2], '#ffb39c');
      for (const d of [-1, 1]) { circ(c, d * 35, -130, 22, '#fff', L, 5); dotEye(c, d * 33, -129, 12.5, o, 4); }
      blush(c, -46, -54, 11); blush(c, 46, -54, 11); mouth(c, 0, -62, 15, o);
      // 海螺帽
      c.save(); c.translate(0, -97); c.scale(.72, .72); c.rotate(Math.sin(t * 2) * .05);
      c.beginPath(); c.moveTo(-20, 0); c.bezierCurveTo(-24, -26, -10, -58, 3, -72); c.bezierCurveTo(12, -54, 24, -24, 20, 0); c.quadraticCurveTo(0, 9, -20, 0); c.closePath(); paint(c, '#8fe0e6', '#33858f', 4.5);
      curve(c, -19, -15, 2, -8, 20, -17, '#fff', 4); curve(c, -14, -33, 2, -27, 14, -36, '#fff', 4); c.restore();
    },
    // 大象 噜噜：淡紫灰、黄色安全帽
    bridge(c, o) {
      const L = '#5d5688', F = '#b9b3e2', t = now(), f = Math.sin(t * 2.2) * .08 + (o.happy ? Math.sin(t * 9) * .12 : 0);
      for (const d of [-1, 1]) {
        c.save(); c.translate(d * 42, -128); c.rotate(d * f);
        ell(c, d * 28, 4, 36, 41, F, L, 5.5); ell(c, d * 30, 7, 23, 28, '#f6bfd0'); c.restore();
      }
      box(c, -48, -42, 40, 42, 15, F, L, 5.5); box(c, 8, -42, 40, 42, 15, F, L, 5.5);
      for (const d of [-1, 1]) for (let i = -1; i < 2; i++) ell(c, d * 28 + i * 10, -5, 4.5, 4, '#fff6ea');
      for (const d of [-1, 1]) limb(c, d * 44, -72, d, 36, 20, mood(o, d), F, L);
      ell(c, 0, -56, 53, 43, F, L, 5.5); ell(c, 0, -48, 36, 30, '#dedaf6');
      ell(c, 0, -122, 54, 47, ballGrad(c, 0, -122, 52, F), L, 5.5);
      dotEye(c, -27, -124, 10, o, 5); dotEye(c, 27, -124, 10, o, 5);
      blush(c, -40, -104, 9); blush(c, 40, -104, 9);
      const a = Math.max(talkAmt(o), o.happy ? .8 : 0);
      if (a > .05) ell(c, -22, -90, 9, 3 + 6 * a, '#a83e4c', L, 3.5); else curve(c, -28, -92, -20, -84, -12, -87, L, 4);
      // 鼻子向一侧翘起
      const k = Math.sin(t * 2.6) * 4 - (o.happy ? 16 : 0);
      const trunk = () => { c.beginPath(); c.moveTo(0, -112); c.bezierCurveTo(-4, -78, 10, -58, 32, -68 + k * .5); c.quadraticCurveTo(43, -74 + k, 42, -86 + k); };
      trunk(); paint(c, null, L, 31); trunk(); paint(c, null, '#c6c1ea', 20);
      for (let i = 0; i < 3; i++) curve(c, -7 + i * 3, -100 + i * 12, i * 3.5, -96 + i * 11, 7 + i * 4, -101 + i * 10, '#9a93cb', 3.5);
      // 安全帽
      c.beginPath(); c.moveTo(-43, -150); c.bezierCurveTo(-42, -204, 42, -204, 43, -150); c.closePath(); paint(c, vgrad(c, -198, -150, '#ffe27a', '#ffc53a'), '#b0791a', 5);
      box(c, -10, -196, 20, 43, 8, '#ffeeb0', '#b0791a', 4); box(c, -56, -158, 112, 14, 7, '#ffc53a', '#b0791a', 5);
    },
    // 局长 咕咚：蓝灰胖河马 + 邮差帽 + 挎包
    boss(c, o) {
      const L = '#46596e', F = '#93aec4', t = now();
      for (const d of [-1, 1]) { circ(c, d * 46, -168, 14, F, L, 5); circ(c, d * 46, -168, 6, '#e9b3b3'); }
      box(c, -50, -36, 40, 36, 14, F, L, 5.5); box(c, 10, -36, 40, 36, 14, F, L, 5.5);
      for (const d of [-1, 1]) limb(c, d * 54, -80, d, 38, 20, mood(o, d), F, L);
      ell(c, 0, -58, 66, 49, F, L, 5.5);
      c.save(); c.beginPath(); c.ellipse(0, -58, 63, 46, 0, 0, TAU); c.clip();
      c.fillStyle = '#3f79b8'; c.fillRect(-70, -110, 140, 78); c.fillStyle = '#ffd35c'; c.fillRect(-70, -36, 140, 6);
      line(c, [-52, -112, 46, -34], '#a8693a', 10); c.restore();
      box(c, 28, -52, 42, 32, 8, '#d08a4e', '#7e4a24', 4.5); c.beginPath(); c.moveTo(29, -46); c.quadraticCurveTo(49, -28, 69, -46); paint(c, null, '#7e4a24', 4); circ(c, 49, -36, 4, '#ffd35c');
      ell(c, 0, -132, 56, 49, ballGrad(c, 0, -132, 55, F), L, 5.5);
      dotEye(c, -24, -143, 10, o, 6); dotEye(c, 24, -143, 10, o, 6);
      const a = Math.max(talkAmt(o), o.happy ? .8 : 0);
      if (a > .05) { ell(c, 0, -82, 32, 9 + 17 * a, '#a83e4c', L, 5); ell(c, 0, -74 + 9 * a, 17, 7 * a, '#ff8f8f'); }
      ell(c, 0, -104, 58, 25, ballGrad(c, 0, -106, 55, '#a9c2d4'), L, 5.5);
      ell(c, -19, -115, 6, 4.5, L, null, 0, -.3); ell(c, 19, -115, 6, 4.5, L, null, 0, .3);
      if (a <= .05) { curve(c, -30, -99, 0, -84, 30, -99, L, 4.5); box(c, -21, -94, 10, 10, 3, '#fff', L, 3); box(c, 11, -94, 10, 10, 3, '#fff', L, 3); }
      blush(c, -44, -128, 8); blush(c, 44, -128, 8);
      c.translate(0, -13);
      // 邮差帽
      c.beginPath(); c.moveTo(-38, -160); c.bezierCurveTo(-60, -196, -20, -202, 0, -202); c.bezierCurveTo(20, -202, 60, -196, 38, -160); c.closePath(); paint(c, vgrad(c, -202, -160, '#5b9ad6', '#3f79b8'), '#264f7e', 5);
      box(c, -40, -170, 80, 13, 6, '#ffd35c', '#a8761c', 4);
      c.beginPath(); c.moveTo(-41, -157); c.quadraticCurveTo(0, -141, 41, -157); c.quadraticCurveTo(0, -164, -41, -157); c.closePath(); paint(c, '#2f5f96', '#264f7e', 5);
      box(c, -13, -190, 26, 18, 4, '#fff', '#264f7e', 3.5); line(c, [-11, -188, 0, -180, 11, -188], '#264f7e', 3);
    }
  };

  function resident(ctx, id, x, y, s, o) {
    o = o || {};
    const c = ctx, t = now(), tr = o.trick, q = tr ? clamp(num(o.tt, (t * .5) % 1), 0, 1) : 0;
    let up = 0, sx = 1, sy = 1, sink = 0;
    if (tr === 'spin') {                                         // 原地转两圈，带小跳
      const e = smooth(q), k = Math.cos(e * TAU * 2); sx = (k < 0 ? -1 : 1) * Math.max(.3, Math.abs(k)); up = 26 * Math.sin(q * Math.PI);
    } else if (tr === 'jump') {                                  // 下蹲 → 高高跳起 → 落地弹一下
      const air = seg(q, .2, .78); up = 95 * 4 * air * (1 - air);
      const k = -.2 * Math.sin(seg(q, 0, .24) * Math.PI) + .13 * Math.sin(seg(q, .2, .5) * Math.PI) - .17 * Math.sin(seg(q, .76, 1) * Math.PI); sy = 1 + k; sx = 1 - k * .75;
    } else if (tr === 'hide') {                                  // 躲进花丛 → 探头 → 蹦出来
      sink = q < .5 ? lerp(smooth(seg(q, .1, .3)), .13, smooth(seg(q, .38, .48))) : q < .72 ? lerp(.13, 1, smooth(seg(q, .58, .68))) : 1 - smooth(seg(q, .72, .84));
      up = 34 * Math.sin(seg(q, .8, .96) * Math.PI);
    }
    const glad = o.happy || tr === 'jump' && up > 8 || tr === 'spin' && q > 0 && q < 1 || tr === 'hide' && q > .72 && q < 1;
    const fo = glad && !o.happy ? Object.assign({}, o, { happy: true }) : o;
    const hop = o.happy && !tr ? Math.abs(Math.sin(t * 6)) : 0, br = Math.sin(t * 2.6) * .012 + (o.happy ? Math.cos(t * 12) * .025 : 0);
    const hide = tr === 'hide' ? smooth(seg(q, 0, .1)) * (1 - smooth(seg(q, .9, 1))) : 0;
    c.save(); c.translate(x, y); c.scale(s || 1, s || 1);
    const sh = Math.max(hop * .2, up / 230);
    if (!o.noShadow) ell(c, 0, 0, 58 * (1 - sh), 9 * (1 - sh), 'rgba(50,50,80,.17)');
    c.save();
    if (sink > 0) { c.beginPath(); c.rect(-200, -320, 400, 318); c.clip(); }
    c.translate(0, -hop * 14 - up + sink * 215); c.scale((1 - br) * sx, (1 + br) * sy);
    c.lineJoin = c.lineCap = 'round';
    (folk[id] || folk.boss)(c, fo);
    c.restore();
    if (hide > .01) bush(c, id, hide, sink);
    c.restore();
  }
  const BUSH = {};
  function bush(c, id, k, sink) {                                // 躲猫猫的花丛
    const g = { hoist: ['#f4fbff', '#8fb8d6'], stars: ['#8f8ae0', '#46427e'], shells: ['#7fdcc4', '#2f8b7c'], bridge: ['#ffd76e', '#b0791a'] }[id] || BUSH[id] || ['#97d86c', '#4c8a3b'];
    c.save(); c.scale(k * (1 + .03 * Math.sin(now() * 14) * sink), k);
    blob(c, [[-62, -20, 25], [-32, -36, 31], [4, -42, 34], [40, -33, 29], [66, -18, 23], [0, -14, 26], [-32, -12, 24], [34, -12, 24]], g[0], g[1], 5);
    [[-50, -30], [-12, -46], [30, -38], [58, -16], [4, -14], [-32, -10]].forEach((p, i) => flower(c, p[0], p[1], 12, ['#fff', '#ff9f8a', '#ffd06a'][i % 3], i % 3 ? '#fff' : '#ffb13b', i));
    c.restore();
  }

  // 小企鹅：绒毛灰蓝，o.color 可改围巾颜色
  function chick(ctx, x, y, s, o) {
    o = o || {};
    const c = ctx, L = '#50658a', t = now(), up = o.happy ? .9 + .1 * Math.sin(t * 12) : .15 + .08 * Math.sin(t * 4 + x);
    c.save(); c.translate(x, y); c.scale(s || 1, s || 1); c.rotate(num(o.tilt, 0) + (o.happy ? Math.sin(t * 9) * .06 : 0));
    ell(c, -11, 35, 11, 5, '#ffb43f', '#c57a1d', 3); ell(c, 11, 35, 11, 5, '#ffb43f', '#c57a1d', 3);
    for (const d of [-1, 1]) limb(c, d * 25, 4, d, 17, 8, up, '#a5b9da', L);
    curve(c, 0, -34, -2, -44, -8, -42, L, 4); curve(c, 0, -34, 4, -44, 9, -40, L, 4);
    ell(c, 0, 1, 31, 35, ballGrad(c, 0, 0, 34, '#a9bddd'), L, 4);
    blob(c, [[-10, -8, 14], [10, -8, 14], [0, 2, 13]], '#fff'); ell(c, 0, 20, 18, 12, '#f4f8ff');
    dotEye(c, -10, -9, 5.5, o.happy ? { happy: 1 } : o, x * .01); dotEye(c, 10, -9, 5.5, o.happy ? { happy: 1 } : o, x * .01);
    blush(c, -19, 0, 4.5); blush(c, 19, 0, 4.5);
    c.beginPath(); c.moveTo(-6, -2); c.quadraticCurveTo(0, -7, 6, -2); c.quadraticCurveTo(0, o.happy ? 9 : 5, -6, -2); paint(c, '#ffb43f', '#c57a1d', 2.5);
    const sc = o.color || '#ff8a75', sl = shade(sc, -.35);
    c.beginPath(); c.moveTo(-26, 13); c.quadraticCurveTo(0, 24, 26, 13); paint(c, null, sl, 10); paint(c, null, sc, 5.5);
    c.restore();
  }

  // ───────── 小物件 ─────────
  const CLOUD = [[-48, 12, 27], [-16, -10, 36], [26, -6, 32], [54, 14, 22], [0, 16, 26], [28, 16, 24], [-26, 17, 24]];
  function cloud(ctx, x, y, s, o) {
    o = o || {};
    const c = ctx, t = now(), r = !!o.rain, gr = o.mood === 'grumpy';
    c.save(); c.translate(x, y); c.scale(s || 1, s || 1);
    if (o.soft) { blob(c, CLOUD, o.soft); c.restore(); return; } // 远处的云：一个颜色，不描边
    if (r) for (let i = 0; i < 9; i++) {
      const p = (t * 1.5 + i * .37) % 1, dx = -52 + i * 13;
      c.save(); c.globalAlpha *= Math.min(1, (1 - p) * 3); c.translate(dx, 40 + p * 66);
      c.beginPath(); c.moveTo(0, -11); c.bezierCurveTo(9, 2, 6, 9, 0, 9); c.bezierCurveTo(-6, 9, -9, 2, 0, -11); paint(c, '#6cc6f5', '#3a93cf', 2); c.restore();
    }
    blob(c, CLOUD, gr ? vgrad(c, -46, 42, '#b4bccd', '#7b859e') : r ? vgrad(c, -46, 42, '#dcebfa', '#8fb4d9') : vgrad(c, -46, 42, '#ffffff', '#dff0fb'), gr ? '#566078' : r ? '#6287b5' : '#a5cce6', 4);
    ell(c, -26, -26, 12, 6, gr ? 'rgba(255,255,255,.45)' : 'rgba(255,255,255,.9)', null, 0, -.5);
    if (gr) {                                                    // 气鼓鼓：八字眉、鼓腮帮、撅嘴
      const p = .5 + .5 * Math.sin(t * 3);
      for (const d of [-1, 1]) {
        dotEye(c, 1 + d * 17, 4, 6.5, {}, 7); line(c, [1 + d * 9, -6, 1 + d * 24, -10], '#3d4358', 4.5);
        ell(c, 1 + d * 28, 16, 9 + p * 1.5, 7 + p, 'rgba(255,140,140,.6)');
        circ(c, 1 + d * (66 + p * 5), -30 - p * 6, 4 + p * 2, 'rgba(255,255,255,' + (.8 - p * .5) + ')');   // 头两边噗噗冒气
      }
      curve(c, -6, 19, 1, 11, 8, 19, '#3d4358', 4.5);
    } else if (o.face) {
      dotEye(c, -15, 4, 6.5, o, 7); dotEye(c, 17, 4, 6.5, o, 7);
      blush(c, -28, 15, 6); blush(c, 30, 15, 6); mouth(c, 1, 12, 6.5, o);
    }
    c.restore();
  }

  function star(ctx, x, y, r, o) {
    o = o || {};
    const c = ctx, col = o.color || '#ffd84f', g = o.glow === true ? 1 : num(o.glow, 0);
    c.save(); c.translate(x, y);
    if (g > 0) {
      const q = r * (2 + .18 * Math.sin(now() * 4 + x)), rg = c.createRadialGradient(0, 0, r * .4, 0, 0, q);
      c.globalAlpha *= Math.min(1, g);
      rg.addColorStop(0, 'rgba(255,244,170,.95)'); rg.addColorStop(1, 'rgba(255,244,170,0)'); circ(c, 0, 0, q, rg);
      c.globalAlpha /= Math.min(1, g) || 1;
    }
    starPath(c, 0, 0, r * .9, 0, .6);
    paint(c, null, shade(col, -.32), r * .36);                   // 粗描边 + 同色内描边 = 圆角
    paint(c, vgrad(c, -r, r, shade(col, .4), col), col, r * .16);
    ell(c, -r * .26, -r * .32, r * .15, r * .08, 'rgba(255,255,255,.9)', null, 0, -.7);
    if (o.face) {
      c.scale(r / 40, r / 40);
      dotEye(c, -11, 0, 5.5, o, 8); dotEye(c, 11, 0, 5.5, o, 8); blush(c, -19, 9, 4); blush(c, 19, 9, 4); mouth(c, 0, 8, 5.5, o);
    }
    c.restore();
  }

  const KIT = {                                                  // 各岛主色、辅色
    rain: ['#8fd16a', '#ff9447'], hoist: ['#9fdcf2', '#ff9fae'], stars: ['#6b6fcf', '#ffd84f'],
    shells: ['#4fcad0', '#ff8a70'], bridge: ['#ffc94a', '#5aa9ee'], boss: ['#5b9ad6', '#ffd35c']
  };
  const kit = id => KIT[id] || KIT.boss;
  const MARK = {};                                               // 后来登记的岛民自己的小图案

  function emblem(c, id, r) {                                    // 每座岛的标志小图案
    c.save(); c.scale(r / 30, r / 30);
    if (id === 'rain') {
      for (const a of [-.5, 0, .5]) { c.save(); c.translate(0, -10); c.rotate(a); ell(c, 0, -11, 5, 11, '#6fbf4b', '#3f8330', 3); c.restore(); }
      c.beginPath(); c.moveTo(-13, -8); c.bezierCurveTo(-8, -18, 8, -18, 13, -8); c.bezierCurveTo(14, 8, 5, 26, 0, 28); c.bezierCurveTo(-5, 26, -14, 8, -13, -8); c.closePath(); paint(c, '#ff9447', '#b9561c', 3.5);
      line(c, [-11, -2, -3, 0], '#c9661f', 3); line(c, [10, 8, 3, 9], '#c9661f', 3);
    } else if (id === 'hoist') {
      c.beginPath(); c.moveTo(-15, 0); c.lineTo(0, 29); c.lineTo(15, 0); c.closePath(); paint(c, '#f3bd74', '#a8692c', 3.5);
      blob(c, [[0, -10, 16], [-10, -2, 7], [2, 1, 7], [11, -2, 7]], '#ffb4bf', '#c4606f', 3); circ(c, 3, -26, 5, '#ff6b5e', '#a8342c', 3);
    } else if (id === 'stars') star(c, 0, 0, 25, { face: true });
    else if (id === 'shells') {
      c.beginPath(); c.moveTo(-7, 21); c.lineTo(-26, -4); c.bezierCurveTo(-24, -32, 24, -32, 26, -4); c.lineTo(7, 21); c.closePath(); paint(c, vgrad(c, -26, 22, '#ffd2c2', '#ff8a70'), '#b04a38', 3.5);
      for (const k of [-1, 0, 1]) line(c, [k * 4, 17, k * 13, -15 - (k ? 0 : 5)], '#d5634e', 3);
    } else if (id === 'bridge') {
      box(c, -25, 2, 23, 23, 4, '#5aa9ee', '#2c659f', 3.5); box(c, 2, 2, 23, 23, 4, '#ff8a70', '#a8443a', 3.5);
      c.beginPath(); c.moveTo(-17, 0); c.lineTo(0, -25); c.lineTo(17, 0); c.closePath(); paint(c, '#7ed08a', '#3a8a4a', 3.5);
    } else if (MARK[id]) MARK[id](c);
    else { box(c, -24, -16, 48, 33, 6, '#fff', '#264f7e', 3.5); line(c, [-22, -13, 0, 5, 22, -13], '#264f7e', 3.5); }
    c.restore();
  }

  // 好天气包裹：中心点，s=1 约 110 宽
  function parcel(ctx, x, y, s, id) {
    const c = ctx, k = kit(id), L = shade(k[0], -.42);
    c.save(); c.translate(x, y); c.scale(s || 1, s || 1);
    box(c, -46, -26, 92, 72, 12, vgrad(c, -26, 46, shade(k[0], .28), k[0]), L, 5);
    box(c, -9, -24, 18, 68, 2, k[1]); box(c, -54, -36, 108, 24, 9, shade(k[0], .38), L, 5); box(c, -10, -34, 20, 20, 2, k[1]);
    for (const d of [-1, 1]) { c.save(); c.scale(d, 1); c.beginPath(); c.moveTo(0, -38); c.bezierCurveTo(12, -66, 44, -62, 34, -45); c.bezierCurveTo(28, -36, 12, -36, 0, -38); paint(c, k[1], shade(k[1], -.35), 4); c.restore(); }
    circ(c, 0, -40, 8, k[1], shade(k[1], -.35), 4);
    circ(c, 0, 16, 21, '#fffaf0', L, 3.5); c.translate(0, 16); emblem(c, id, 14);
    c.restore();
  }

  // 五样好天气：rain 雨云、sun 暖阳、snow 彩雪、wind 小风、light 星光。在哪儿都长一个样，孩子靠它认出“从这里送到那里”
  const GOODS = {
    rain(c) { for (const x of [-13, 1, 15]) { c.beginPath(); c.moveTo(x, 12); c.quadraticCurveTo(x + 8, 24, x, 27); c.quadraticCurveTo(x - 8, 24, x, 12); paint(c, '#5fb4ea', '#3b84b8', 2); } cloud(c, 0, 0, 0.3, { face: true }); },
    sun(c) { c.save(); c.rotate(CP.time * 0.4); for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); c.beginPath(); c.moveTo(-5, -20); c.lineTo(0, -30); c.lineTo(5, -20); c.closePath(); paint(c, '#ffb52e', '#d98a1c', 2); } c.restore(); circ(c, 0, 0, 19, '#ffd84d', '#d98a1c', 3); smile(c); },
    snow(c) { c.save(); c.lineCap = 'round'; for (const [w, k] of [[9, '#5d9cc4'], [5, '#ffffff']]) { c.strokeStyle = k; c.lineWidth = w; for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, -21); c.lineTo(0, 21); for (const d of [-1, 1]) { c.moveTo(-7, d * 18); c.lineTo(0, d * 11); c.lineTo(7, d * 18); } c.stroke(); c.restore(); } } for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; circ(c, Math.sin(a) * 25, -Math.cos(a) * 25, 5, ['#ff9f8a', '#ffd84d', '#7fd6a4'][i % 3], '#5d9cc4', 2); } c.restore(); },
    wind(c) { c.save(); c.lineCap = 'round'; for (const [w, k] of [[10, '#4d8fa8'], [5.5, '#d8f6f4']]) { c.strokeStyle = k; c.lineWidth = w; for (const [y, l, r] of [[-11, 8, 8], [2, 16, 9], [15, 2, 6]]) { c.beginPath(); c.moveTo(-26, y); c.lineTo(l, y); c.arc(l, y - r, r, Math.PI / 2, -Math.PI * 0.75, true); c.stroke(); } } c.restore(); },
    light(c) { circ(c, 0, 0, 27, 'rgba(120,130,220,.55)', '#ffffff', 3); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 7 : 22 + Math.sin(CP.time * 3) * 2; c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } c.closePath(); paint(c, '#fff3a8', '#c99a2e', 2.5); }
  };
  function smile(c) { c.save(); c.strokeStyle = '#7a4d12'; c.lineWidth = 2.6; c.lineCap = 'round'; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 7, -1, 3, Math.PI, 0); c.stroke(); } c.beginPath(); c.arc(0, 4, 4, 0.2, Math.PI - 0.2); c.stroke(); c.restore(); }
  function goods(ctx, kind, x, y, r) { if (!GOODS[kind]) return; ctx.save(); ctx.translate(x, y); ctx.scale(r / 30, r / 30); ctx.lineJoin = 'round'; GOODS[kind](ctx); ctx.restore(); }

  // 贴纸：锁定时是灰色剪影（缓存）
  const shadowCache = {};
  const FIT = { rain: 1.58, hoist: 1.6, stars: 1.56, shells: 1.38, bridge: 1.52, boss: 1.55 };
  function silhouette(id) {
    if (shadowCache[id]) return shadowCache[id];
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    const g = cv.getContext('2d'), saved = CP.time; CP.time = 1;
    try { resident(g, id, 256, 470, 2, { noShadow: true, blink: 0 }); } finally { CP.time = saved; }
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#aab6cc'; g.fillRect(0, 0, 512, 512);
    return (shadowCache[id] = cv);
  }
  function sticker(ctx, id, x, y, r, o) {
    o = o || {};
    const c = ctx, k = kit(id), f = (FIT[id] || 1.5) * r / 200;
    c.save(); c.translate(x, y);
    circ(c, 0, r * .05, r, 'rgba(60,60,100,.18)');
    c.beginPath();                                               // 花边白底
    for (let i = 0; i < 16; i++) { const a = i * TAU / 16, px = Math.cos(a) * r * .87, py = Math.sin(a) * r * .87; c.moveTo(px + r * .17, py); c.arc(px, py, r * .17, 0, TAU); }
    c.moveTo(r * .9, 0); c.arc(0, 0, r * .9, 0, TAU); c.fillStyle = o.locked ? '#eef1f7' : '#fff'; c.fill();
    c.save(); c.beginPath(); c.arc(0, 0, r * .84, 0, TAU); c.fillStyle = o.locked ? '#d5dce8' : vgrad(c, -r, r, shade(k[0], .55), k[0]); c.fill(); c.clip();
    if (o.locked) {
      const q = 256 * f; c.drawImage(silhouette(id), -q / 2, r * .78 - q * 470 / 512, q, q);
    } else {
      c.fillStyle = 'rgba(255,255,255,.25)';
      for (let i = 0; i < 10; i++) { c.beginPath(); c.moveTo(0, r * .1); c.arc(0, r * .1, r * 1.2, i * TAU / 10, i * TAU / 10 + .31); c.fill(); }
      ell(c, 0, r * .9, r * .95, r * .3, shade(k[0], -.1));
      resident(c, id, 0, r * .78, f, { happy: o.happy, blink: o.blink });
    }
    c.restore();
    if (!o.locked) {
      circ(c, 0, 0, r * .84, null, shade(k[0], -.15), Math.max(2, r * .035));
      circ(c, r * .66, r * .66, r * .27, '#fff', k[1], r * .045); c.translate(r * .66, r * .66); emblem(c, id, r * .17);
    }
    c.restore();
  }

  function hand(ctx, x, y, o) {                                  // 指尖在 (x,y)，手在右下方
    o = o || {};
    const c = ctx, p = o.press ? 1 : 0, t = now();
    c.save(); c.translate(x, y);
    if (p) for (let i = 0; i < 2; i++) { const q = (t * 1.3 + i * .5) % 1; circ(c, 0, 0, 12 + q * 38, null, 'rgba(255,190,60,' + (1 - q) + ')', 6); }
    c.rotate(-.38); c.scale(p ? .93 : 1, p ? .93 : 1);
    const L = '#4d4a68', F = '#fffdf6';
    c.beginPath(); c.moveTo(-13, 13); c.bezierCurveTo(-13, -4, 13, -4, 13, 13); c.lineTo(13, 46);
    c.bezierCurveTo(16, 38, 33, 38, 34, 50); c.bezierCurveTo(38, 43, 53, 46, 52, 57); c.bezierCurveTo(58, 52, 68, 57, 67, 67);
    c.lineTo(66, 92); c.quadraticCurveTo(62, 112, 46, 118); c.lineTo(4, 118); c.quadraticCurveTo(-8, 112, -18, 94);
    c.lineTo(-35, 70); c.bezierCurveTo(-42, 56, -26, 50, -18, 60); c.lineTo(-13, 66); c.closePath();
    paint(c, 'rgba(40,40,80,.18)', 'rgba(40,40,80,.18)', 12); paint(c, F, L, 5.5);
    line(c, [34, 52, 34, 68], '#c9c3d6', 4.5); line(c, [52, 60, 52, 73], '#c9c3d6', 4.5);
    box(c, -2, 114, 54, 20, 8, '#5fd3b5', '#2a7a6a', 5);
    c.restore();
  }

  // ───────── 按钮图标 ─────────
  const BTN = { play: '#ff9447', again: '#4fb0e8', home: '#5fc7a8', book: '#8a86e0', gear: '#8fa3b8', mic: '#ff7f73', stop: '#ff7f73', trash: '#a3adbd', back: '#4fb4e8', paint: '#ffb63b', speaker: '#5aa9ee', two: '#ff9f6e', hat: '#5fc7a8', moon: '#6b6fcf', album: '#f08fa0' };
  function icon(ctx, name, x, y, r) {
    const c = ctx, col = BTN[name] || '#5fc7a8', w = '#fff';
    c.save(); c.translate(x, y); c.scale(r / 50, r / 50); c.lineJoin = c.lineCap = 'round';
    circ(c, 0, 5, 47, shade(col, -.35)); circ(c, 0, 0, 47, w); circ(c, 0, 0, 41, vgrad(c, -41, 41, shade(col, .28), col));
    ell(c, -15, -28, 13, 5.5, 'rgba(255,255,255,.5)', null, 0, -.45);
    switch (name) {
      case 'play': c.beginPath(); c.moveTo(-10, -17); c.lineTo(19, 0); c.lineTo(-10, 17); c.closePath(); paint(c, w, w, 9); break;
      case 'again': c.beginPath(); c.arc(0, 0, 19, -.4, 4.4); paint(c, null, w, 9); // 转一圈的箭头
        c.save(); c.translate(17.5, -7.5); c.rotate(-.35); c.beginPath(); c.moveTo(-13, 1); c.lineTo(12, 1); c.lineTo(-1, -16); c.closePath(); paint(c, w, w, 4); c.restore(); break;
      case 'home': c.beginPath(); c.moveTo(-23, -1); c.lineTo(0, -22); c.lineTo(23, -1); paint(c, null, w, 8); c.beginPath(); rr(c, -16, -3, 32, 25, 5); c.fillStyle = w; c.fill(); box(c, -5.5, 6, 11, 16, 4, col); break;
      case 'book': for (const d of [-1, 1]) { c.save(); c.scale(d, 1); c.beginPath(); c.moveTo(2, -13); c.quadraticCurveTo(13, -22, 26, -16); c.lineTo(26, 14); c.quadraticCurveTo(13, 9, 2, 18); c.closePath(); paint(c, w, w, 3); c.restore(); } starShape(c, 14, -3, 7, '#ffd84f'); starShape(c, -14, -3, 7, '#ff9fae'); break;
      case 'gear': for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * TAU / 8); box(c, -5.5, -26, 11, 14, 4, w); c.restore(); } circ(c, 0, 0, 19, w); circ(c, 0, 0, 8, col); break;
      case 'mic': box(c, -9, -25, 18, 31, 9, w); c.beginPath(); c.arc(0, -2, 17, .15, Math.PI - .15); paint(c, null, w, 5.5); line(c, [0, 16, 0, 24], w, 5.5); line(c, [-9, 25, 9, 25], w, 5.5); break;
      case 'stop': box(c, -16, -16, 32, 32, 7, w); break;
      case 'trash': box(c, -15, -9, 30, 34, 6, w); line(c, [-20, -16, 20, -16], w, 7); line(c, [-6, -24, 6, -24], w, 5); for (const d of [-6, 6]) line(c, [d, -1, d, 16], col, 4.5); break;
      case 'back': line(c, [20, 0, -18, 0], w, 10); line(c, [-3, -17, -20, 0, -3, 17], w, 10); break;
      case 'paint': c.save(); c.rotate(.7); box(c, -5, -29, 10, 29, 5, w); box(c, -8, -4, 16, 9, 2, '#ffe9b8'); c.beginPath(); c.moveTo(-8, 7); c.lineTo(8, 7); c.bezierCurveTo(11, 18, 3, 22, 0, 29); c.bezierCurveTo(-3, 22, -11, 18, -8, 7); paint(c, '#ff7f73', w, 2.5); c.restore(); circ(c, 17, 16, 5, '#5fd3b5', w, 2.5); circ(c, -20, -5, 5, '#5aa9ee', w, 2.5); break;
      case 'speaker': c.beginPath(); c.moveTo(-23, -8); c.lineTo(-13, -8); c.lineTo(1, -19); c.lineTo(1, 19); c.lineTo(-13, 8); c.lineTo(-23, 8); c.closePath(); paint(c, w, w, 4); for (const q of [10, 20]) { c.beginPath(); c.arc(3, 0, q, -.75, .75); paint(c, null, w, 5); } break;
      case 'two': for (const d of [-1, 1]) { const q = d * 14; c.beginPath(); c.arc(q, 25, 14, Math.PI, 0); c.closePath(); paint(c, w, w, 3); circ(c, q, -7, 13, w, col, 3); circ(c, q - 4.5, -8, 2.2, col); circ(c, q + 4.5, -8, 2.2, col); curve(c, q - 4, -3, q, 1, q + 4, -3, col, 2.5); } break;
      case 'hat': c.beginPath(); c.moveTo(-17, 10); c.bezierCurveTo(-17, -24, 17, -24, 17, 10); c.closePath(); paint(c, w, w, 3); c.beginPath(); c.moveTo(-26, 13); c.quadraticCurveTo(0, 23, 26, 13); paint(c, null, w, 8); c.beginPath(); c.moveTo(-16, 5); c.quadraticCurveTo(0, 11, 16, 5); paint(c, null, '#ffb13b', 5); circ(c, 0, -20, 6, '#ffd84f', w, 2.5); break;
      case 'moon': c.save(); c.rotate(-.35); c.beginPath(); c.arc(-3, 0, 23, -1.1, 1.1, true); c.arc(13.5, 0, 21.3, 1.843, TAU - 1.843, false); c.closePath(); paint(c, w, w, 3); c.restore(); starShape(c, 13, -5, 9, '#ffe27a'); starShape(c, 20, 14, 5.5, '#ffe27a'); break;
      case 'album': c.save(); c.rotate(-.12); box(c, -24, -20, 48, 40, 5, w); c.beginPath(); rr(c, -19, -15, 38, 25, 3); c.fillStyle = '#9adcf2'; c.fill(); c.clip(); circ(c, -8, 12, 14, '#8fd16a'); circ(c, 12, 14, 13, '#6fbf4b'); circ(c, 9, -7, 5, '#ffe27a'); c.restore(); break;
      default: circ(c, 0, 0, 12, w);
    }
    c.restore();
  }

  // 对白气泡：o={size,tail:'down'|'up'|'left'|'right'|'none'}，返回高度
  const wrapCache = new Map();
  function wrap(c, text, size, max) {
    const key = size + '|' + max + '|' + text;
    if (wrapCache.has(key)) return wrapCache.get(key);
    if (wrapCache.size > 60) wrapCache.clear();
    const out = []; let cur = '';
    for (const ch of text) {
      if (ch === '\n') { out.push(cur); cur = ''; continue; }
      if (cur && c.measureText(cur + ch).width > max && !/[，。！？、：；”’）…,.!?]/.test(ch)) { out.push(cur); cur = ch.trim(); } else cur += ch;
    }
    if (cur) out.push(cur);
    wrapCache.set(key, out); return out;
  }
  function bubble(ctx, text, x, y, w, o) {
    o = o || {};
    const c = ctx, size = o.size || 34, tail = o.tail || 'down', pad = size * .85;
    c.save(); c.font = '600 ' + size + 'px ' + FONT;
    const ls = wrap(c, String(text == null ? '' : text), size, w - pad * 2 - size * .3), lh = size * 1.38, h = Math.max(1, ls.length) * lh + pad * 1.15;
    c.translate(x, y);
    const body = () => { c.beginPath(); rr(c, -w / 2, -h / 2, w, h, Math.min(38, h / 2)); };
    const tip = () => {                                          // 尾巴单独成形，再与主体叠合
      const e = 6; c.beginPath();
      if (tail === 'down') { c.moveTo(-20, h / 2 - e); c.quadraticCurveTo(-10, h / 2 + 16, -26, h / 2 + 30); c.quadraticCurveTo(12, h / 2 + 26, 20, h / 2 - e); }
      else if (tail === 'up') { c.moveTo(20, -h / 2 + e); c.quadraticCurveTo(10, -h / 2 - 16, 26, -h / 2 - 30); c.quadraticCurveTo(-12, -h / 2 - 26, -20, -h / 2 + e); }
      else if (tail === 'left' || tail === 'right') { const d = tail === 'left' ? -1 : 1, q = d * w / 2; c.moveTo(q - d * e, -16); c.quadraticCurveTo(q + d * 16, -2, q + d * 32, 18); c.quadraticCurveTo(q + d * 8, 24, q - d * e, 18); }
      c.closePath();
    };
    c.save(); c.translate(0, 9); body(); paint(c, 'rgba(60,70,110,.16)'); c.restore();
    for (const p of [body, tip]) { p(); paint(c, null, '#7fc9b6', 13); }
    for (const p of [body, tip]) { p(); paint(c, '#fffdf5'); }
    c.fillStyle = '#4a4260'; c.textAlign = 'center'; c.textBaseline = 'middle';
    ls.forEach((s, i) => c.fillText(s, 0, (i - (ls.length - 1) / 2) * lh + size * .04));
    c.restore(); return h;
  }

  // ───────── 地图浮岛 ─────────
  const LAND = { rain: ['#a4dd74', '#6fb84e', '#c98c5a'], hoist: ['#ffffff', '#cfeaf7', '#8fb8d6'], stars: ['#8f8ae0', '#625db8', '#4d4a86'], shells: ['#ffe6a8', '#f2c470', '#5cc4c4'], bridge: ['#ffd76e', '#f0ab3c', '#e8896b'] };
  const isleProps = {
    rain(c) {
      for (const q of [[-62, -8, .8], [58, -6, .95]]) { c.save(); c.translate(q[0], q[1] - 14); emblem(c, 'rain', 27 * q[2]); c.restore(); }
      // 萝卜小屋
      for (const a of [-.5, 0, .5]) { c.save(); c.translate(0, -76); c.rotate(a); ell(c, 0, -20, 9, 22, '#6fbf4b', '#3f8330', 4); c.restore(); }
      c.beginPath(); c.moveTo(-34, 2); c.bezierCurveTo(-48, -52, -28, -84, 0, -84); c.bezierCurveTo(28, -84, 48, -52, 34, 2); c.closePath(); paint(c, vgrad(c, -84, 2, '#ffb066', '#ff8a3d'), '#b9561c', 5);
      box(c, -13, -32, 26, 35, 13, '#8a5233', '#5e3520', 4); circ(c, 0, -56, 9, '#fff3b8', '#b9561c', 4); line(c, [-33, -40, -23, -38], '#cf6a22', 4); line(c, [35, -30, 24, -28], '#cf6a22', 4);
    },
    hoist(c) {
      cone(c, -44, 4, 62, 66, '#fff0c9', '#cfa35c'); cone(c, 46, 4, 58, 54, '#bfeedd', '#5fae98'); cone(c, 2, 8, 84, 100, '#ffb9c4', '#c4687a');
      circ(c, 2, -98, 10, '#ff6b5e', '#a8342c', 4); curve(c, 4, -107, 6, -118, 14, -120, '#a8342c', 4);
    },
    stars(c) {
      c.beginPath(); c.moveTo(-28, 2); c.lineTo(-22, -52); c.lineTo(22, -52); c.lineTo(28, 2); c.closePath(); paint(c, '#e6e4ff', '#46427e', 5);
      c.beginPath(); c.arc(0, -52, 33, Math.PI, 0); c.closePath(); paint(c, vgrad(c, -85, -52, '#7f86e8', '#5a62c0'), '#46427e', 5);
      c.save(); c.translate(6, -68); c.rotate(-.7); box(c, 0, -9, 46, 18, 6, '#ffd84f', '#a8761c', 4.5); c.restore();
      box(c, -10, -28, 20, 30, 10, '#ffe27a', '#46427e', 4);
    },
    shells(c) {
      curve(c, 40, 2, 52, -40, 34, -76, '#8a5a34', 17); curve(c, 40, 2, 52, -40, 34, -76, '#c98e58', 9);
      for (const a of [-2.8, -2.1, -.9, -.2, .5]) { c.save(); c.translate(34, -78); c.rotate(a); c.beginPath(); petalPath(c, 0, 46, 21); paint(c, '#6fce8a', '#328253', 4); c.restore(); }
      c.save(); c.translate(-28, -28); c.scale(1.45, 1.45); emblem(c, 'shells', 30); c.restore(); starShape(c, 74, -2, 12, '#ff9fae', '#b8566b', 3.5, .3);
    },
    bridge(c) {
      box(c, -70, -34, 38, 38, 5, '#5aa9ee', '#2c659f', 5); box(c, 32, -34, 38, 38, 5, '#ff8a70', '#a8443a', 5);
      c.beginPath(); c.moveTo(-36, 4); c.lineTo(-36, -56); c.lineTo(36, -56); c.lineTo(36, 4); c.lineTo(19, 4); c.arc(0, -8, 19, 0, Math.PI, true); c.lineTo(-19, 4); c.closePath(); paint(c, '#fff0c4', '#a8761c', 5);
      c.beginPath(); c.moveTo(-42, -58); c.lineTo(0, -102); c.lineTo(42, -58); c.closePath(); paint(c, '#7ed08a', '#3a8a4a', 5);
      circ(c, 0, -73, 8, '#ffd84f', '#3a8a4a', 3.5); circ(c, -51, -48, 14, '#b58fe0', '#6b4a96', 4.5); c.beginPath(); c.arc(51, -36, 18, Math.PI, 0); c.closePath(); paint(c, '#ffc94a', '#a8761c', 4.5);
    }
  };
  // 雪糕球山：滴下来的奶油边
  function cone(c, x, base, w, h, col, ln, soft) {
    const l = x - w / 2, r = x + w / 2, k = base - h * .28;
    c.beginPath(); c.moveTo(l + w * .06, base); c.lineTo(l + w * .02, k); c.lineTo(r - w * .02, k); c.lineTo(r - w * .06, base); c.closePath(); paint(c, soft ? shade('#f3bd74', .4) : '#f3bd74', soft ? null : ln, 5);
    c.beginPath(); c.moveTo(l, k); c.bezierCurveTo(l - w * .02, base - h * 1.12, r + w * .02, base - h * 1.12, r, k);
    const n = 4; for (let i = 0; i < n; i++) { const a = r - w * i / n, b = r - w * (i + 1) / n, d = h * (i % 2 ? .13 : .22); c.bezierCurveTo(a, k + d, b, k + d, b, k); }
    c.closePath(); paint(c, col, soft ? null : ln, 5);
    ell(c, x - w * .2, base - h * .72, w * .09, h * .07, 'rgba(255,255,255,.7)', null, 0, -.5);
  }

  // 等级新增：静态件（back 在房子后，front 在房子前）；会动的放在 isleLive
  const pole = (c, x, y0, y1, col, ln, w) => { line(c, [x, y0, x, y1], ln, (w || 7) + 5); line(c, [x, y0, x, y1], col, (w || 7) - 1); };
  const isleMore = {
    rain: {
      back(c, v) {
        if (v > 1) { c.beginPath(); c.moveTo(-92, -8); c.lineTo(-84, -76); c.lineTo(-62, -76); c.lineTo(-54, -8); c.closePath(); paint(c, '#fff3d6', '#a07048', 4.5); c.beginPath(); c.arc(-73, -76, 13, Math.PI, 0); c.closePath(); paint(c, '#ff8a70', '#a8443a', 4.5); box(c, -80, -32, 14, 22, 7, '#8a5233'); }
        if (v > 2) { c.save(); c.translate(76, -30); c.scale(.62, .62); isleProps.rain(c); c.restore(); }
      },
      front(c, v) {
        for (const x of [-104, -92, -80]) box(c, x, -12, 8, 20, 4, '#fff', '#b99a78', 3); line(c, [-104, -3, -72, -3], '#fff', 5);
        [[-44, 4, '#ff9f8a'], [-28, 9, '#fff'], [28, 9, '#ffd2dc'], [44, 4, '#ffe27a'], [88, 0, '#ff9f8a']].forEach(p => { line(c, [p[0], p[1] + 5, p[0], p[1] - 8], '#4c8a3b', 4); flower(c, p[0], p[1] - 12, 11, p[2], '#ffb13b', p[0]); });
      }
    },
    hoist: {
      back(c, v) {
        if (v > 1) [[-80, -84, '#8fdcc4', '#3f8f78'], [84, -70, '#ffd06a', '#b0791a']].forEach(p => { pole(c, p[0], -8, p[1], '#fff', '#8fa6bd', 6); circ(c, p[0], p[1] - 6, 22, p[2], p[3], 5); c.beginPath(); for (let a = 0; a < 11; a += .3) { const q = a * 1.35; c[a ? 'lineTo' : 'moveTo'](p[0] + Math.cos(a) * q, p[1] - 6 + Math.sin(a) * q); } paint(c, null, '#fff', 4); });
        if (v > 2) cone(c, -38, -20, 56, 96, '#cdbdf2', '#7d68b0');
      },
      front(c) {                                                 // 雪人和拐杖糖
        circ(c, -84, -6, 17, '#fff', '#7fa3c0', 4.5); circ(c, -84, -31, 13, '#fff', '#7fa3c0', 4.5); circ(c, -88, -33, 2.2, '#3d3346'); circ(c, -80, -33, 2.2, '#3d3346'); line(c, [-84, -29, -74, -27], '#ff9447', 4.5); line(c, [-94, -20, -74, -20], '#ff7d6b', 7);
        for (const x of [76, 96]) { const q = x < 80 ? 1 : -1; for (const w of [['#a8443a', 13], ['#fff', 6]]) { c.beginPath(); c.moveTo(x, 6); c.lineTo(x, -20); c.quadraticCurveTo(x, -33, x + q * 10, -33); c.quadraticCurveTo(x + q * 16, -32, x + q * 15, -24); paint(c, null, w[0], w[1]); } for (const y of [0, -11, -22]) line(c, [x - 2, y + 2, x + 2, y - 2], '#ff7d6b', 5); }
      }
    },
    stars: {
      back(c, v) {
        if (v > 1) {                                             // 小火箭
          c.save(); c.translate(-76, -8); c.rotate(-.08);
          for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 13, -30); c.lineTo(d * 27, -4); c.lineTo(d * 11, -8); c.closePath(); paint(c, '#ff8a70', '#a8443a', 4.5); }
          c.beginPath(); c.moveTo(-15, -6); c.bezierCurveTo(-24, -56, -10, -78, 0, -92); c.bezierCurveTo(10, -78, 24, -56, 15, -6); c.closePath(); paint(c, vgrad(c, -92, -6, '#ffffff', '#cdd2f7'), '#46427e', 5);
          circ(c, 0, -48, 9, '#8fd6f7', '#46427e', 4.5); line(c, [-16, -20, 16, -20], '#ffd84f', 6); c.restore();
        }
        if (v > 2) { pole(c, 74, -8, -58, '#8f6bb0', '#46427e', 9); blob(c, [[74, -84, 25], [56, -66, 18], [93, -66, 18]], '#7fb6ee', '#3b5f96', 5); [[66, -88], [84, -78], [58, -66], [92, -62], [76, -64]].forEach(p => circ(c, p[0], p[1], 4.5, '#ffe27a')); }
      },
      front(c) {                                                 // 发光蘑菇
        [[-92, 2, 1], [-52, 6, .75], [56, 6, .8], [92, 0, 1]].forEach((p, i) => { c.save(); c.translate(p[0], p[1]); c.scale(p[2], p[2]); const mg = c.createRadialGradient(0, -18, 6, 0, -18, 32); mg.addColorStop(0, 'rgba(255,236,150,.75)'); mg.addColorStop(1, 'rgba(255,236,150,0)'); circ(c, 0, -18, 32, mg); box(c, -6, -16, 12, 20, 5, '#fff3d6', '#46427e', 4); c.beginPath(); c.arc(0, -14, 18, Math.PI, 0); c.closePath(); paint(c, i % 2 ? '#8fe0e6' : '#ffb0d0', '#46427e', 4.5); circ(c, -7, -21, 3, '#fff'); circ(c, 6, -24, 3.5, '#fff'); c.restore(); });
      }
    },
    shells: {
      back(c, v) {
        if (v > 1) {                                             // 灯塔
          c.beginPath(); c.moveTo(-94, -6); c.lineTo(-88, -84); c.lineTo(-66, -84); c.lineTo(-60, -6); c.closePath(); paint(c, '#fff', '#a8443a', 5); c.save(); c.clip(); c.fillStyle = '#ff8a70'; for (const y of [-70, -38]) c.fillRect(-100, y, 50, 15); c.restore();
          box(c, -88, -103, 22, 20, 4, '#ffe27a', '#a8443a', 4.5); c.beginPath(); c.moveTo(-93, -103); c.lineTo(-77, -120); c.lineTo(-61, -103); c.closePath(); paint(c, '#ff8a70', '#a8443a', 4.5);
        }
        if (v > 2) { pole(c, 86, -4, -56, '#fff', '#8fa6bd', 5); c.beginPath(); c.arc(86, -46, 34, Math.PI, 0); c.closePath(); paint(c, '#fff', '#2f8b9c', 5); c.beginPath(); c.moveTo(74, -46); c.quadraticCurveTo(74, -72, 86, -79); c.quadraticCurveTo(98, -72, 98, -46); c.closePath(); paint(c, '#5fc9d8'); }
      },
      front(c) {                                                 // 沙堡和皮球
        const L = '#b98638', F = '#ffd98a';
        box(c, -106, -16, 44, 24, 3, F, L, 4.5); for (const x of [-108, -72]) { box(c, x, -36, 15, 42, 3, F, L, 4.5); c.beginPath(); c.moveTo(x - 3, -36); c.lineTo(x + 7.5, -52); c.lineTo(x + 18, -36); c.closePath(); paint(c, '#5fc9d8', '#2f8b9c', 4); }
        c.beginPath(); c.arc(-84, 8, 7, Math.PI, 0); c.closePath(); paint(c, L);
        circ(c, 14, 0, 11, '#fff', '#a8443a', 4); c.beginPath(); c.arc(14, 0, 9, -.6, .9); c.closePath(); paint(c, '#ff8a70'); c.beginPath(); c.arc(14, 0, 9, 2.4, 4); c.closePath(); paint(c, '#5fc9d8');
      }
    },
    bridge: {
      back(c, v) {
        if (v > 1) { line(c, [-98, -8, -76, -72, -54, -8], '#7a5a2c', 9); line(c, [-98, -8, -76, -72, -54, -8], '#fff0c4', 3.5); }
        if (v > 2) { box(c, 72, -70, 30, 64, 4, '#b58fe0', '#6b4a96', 5); c.beginPath(); c.moveTo(66, -72); c.lineTo(87, -100); c.lineTo(108, -72); c.closePath(); paint(c, '#5aa9ee', '#2c659f', 5); circ(c, 87, -50, 6.5, '#ffe27a', '#6b4a96', 3.5); }
      },
      front(c) { line(c, [-98, 9, 98, 9], '#a8761c', 5); for (let x = -92; x < 98; x += 16) line(c, [x, 5, x, 13], '#a8761c', 3.5); }
    }
  };
  const isleLive = {
    rain: {
      back(c, v, t) {
        if (v > 2) rainbow(c, 0, -20, .56, .9);
      },
      front(c, v, t) {
        if (v > 1) { c.save(); c.translate(-73, -72); c.rotate(t * .9); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); box(c, -5, -38, 13, 32, 3, ['#ffd06a', '#ff9f8a', '#8fd6f7', '#fff'][i], '#a07048', 3.5); } c.restore(); circ(c, -73, -72, 5.5, '#a07048'); }
        if (v > 0) for (let i = 0; i < 2; i++) { const a = t * .8 + i * 3; butterfly(c, 40 * Math.cos(a) + (i ? 55 : -45), -26 + 12 * Math.sin(a * 2), i ? '#fff' : '#ffd06a', t); }
      }
    },
    hoist: {
      back(c, v, t) {
        if (v > 2) for (let i = 0; i < 4; i++) { c.beginPath(); for (let k = 0; k <= 12; k++) { const x = -112 + k * 18.7, y = -66 - i * 10 - 40 * Math.sin(k / 12 * Math.PI) + Math.sin(k * 1.05 + t * 1.6 + i) * 2.5; k ? c.lineTo(x, y) : c.moveTo(x, y); } paint(c, null, ['#9fe8d0', '#a8dcff', '#d3c2ff', '#ffc6dc'][i], 11); }
      },
      front(c, v, t) {
        if (v > 1) chick(c, 44 + Math.sin(t * .8) * 12, -4, .52, { happy: v > 2, color: '#5fc9d8' });
        if (v > 2) { chick(c, -36, -2, .52, { happy: true, color: '#ffd06a' }); for (let i = 0; i < 12; i++) { const p = (t * .22 + i * .27) % 1; box(c, -104 + (i * 61) % 208, -118 + p * 112, 4.5, 10, 2, ['#ff7d6b', '#ffd06a', '#5fc9a8', '#8a90ee'][i % 4]); } }
      }
    },
    stars: {
      back(c, v, t) {
        if (v > 2) { const ring = (r, col) => { c.beginPath(); c.ellipse(0, -62, 122 + r, 40 + r * .4, -.18, 0, TAU); paint(c, null, col, 7); }; ring(0, 'rgba(255,226,122,.85)'); ring(-12, 'rgba(255,176,208,.8)'); ring(-24, 'rgba(143,224,230,.8)'); }
      },
      front(c, v, t) {
        [[-66, -40, 13], [-46, -88, 9], [70, -30, 11]].forEach((p, i) => { if (!(v > 1 && i === 0) && !(v > 2 && i === 2)) star(c, p[0], p[1] + Math.sin(t * 2 + i) * 4, p[2], { glow: .6 }); });
        if (v > 1) { const f = 9 + Math.sin(t * 16) * 3; c.beginPath(); c.moveTo(-85, -9); c.quadraticCurveTo(-76, 9 + f, -67, -10); c.closePath(); paint(c, '#ffb13b', '#ff8a5c', 3); }
        if (v > 2) for (let i = 0; i < 4; i++) { const a = t * .7 + i * TAU / 4, r = .18, ex = Math.cos(a) * 118, ey = Math.sin(a) * 38; star(c, ex * Math.cos(r) + ey * Math.sin(r), -62 - ex * Math.sin(r) + ey * Math.cos(r), 9 + 3 * Math.sin(a), { glow: .7, face: false }); }
      }
    },
    shells: {
      back(c, v, t) {
        if (v > 1) { const k = .75 + .25 * Math.sin(t * 2.2); c.fillStyle = 'rgba(255,240,150,' + .6 * k + ')'; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(-77, -94); c.lineTo(-77 + d * 60, -124); c.lineTo(-77 + d * 60, -80); c.closePath(); c.fill(); } }
      },
      front(c, v, t) {
        if (v > 0) for (let i = 0; i < 4; i++) { const p = (t * .3 + i * .25) % 1; circ(c, -50 + i * 36 + Math.sin(p * 9 + i) * 5, -10 - p * 90, 4 + i % 3 * 2, 'rgba(255,255,255,' + .35 * (1 - p) + ')', 'rgba(255,255,255,' + .95 * (1 - p) + ')', 2.5); }
        if (v > 2) {                                             // 岛前的小鲸鱼喷水
          const y = 48 + Math.sin(t * 1.8) * 4; for (const d of [-1, 0, 1]) curve(c, 0, y - 20, d * 10, y - 46, d * 20, y - 32 - (d ? 0 : 14), '#d4f6ff', 6);
          c.beginPath(); c.moveTo(30, y); c.quadraticCurveTo(42, y - 4, 42, y - 18); c.quadraticCurveTo(50, y - 11, 60, y - 18); c.quadraticCurveTo(58, y + 6, 34, y + 12); paint(c, '#7fa8ee', '#3b5f96', 4.5);
          ell(c, 0, y, 38, 22, '#7fa8ee', '#3b5f96', 5); ell(c, -3, y + 11, 28, 8.5, '#eef5ff'); dotEye(c, -19, y - 2, 4.5, {}, 9); dotEye(c, 7, y - 2, 4.5, {}, 9); curve(c, -11, y + 3, -6, y + 8, -1, y + 3, '#3b5f96', 3.5);
        }
      }
    },
    bridge: {
      back(c, v, t) {
        if (v > 2) [[-20, 0, '#ff8a70'], [38, .5, '#5fd3b5'], [6, .8, '#ffc94a']].forEach(q => { const p = (t * .14 + q[1]) % 1, x = q[0] + Math.sin(p * 8) * 7, y = -60 - p * 76; c.save(); c.globalAlpha *= Math.min(1, (1 - p) * 4); curve(c, x, y + 14, x + 4, y + 26, x, y + 38, '#a8761c', 2.5); ell(c, x, y, 13, 16, q[2], shade(q[2], -.35), 3.5); c.restore(); });
        if (v > 1) {                                             // 摩天轮
          c.save(); c.translate(-76, -72); const a = t * .45; circ(c, 0, 0, 37, 'rgba(255,255,255,.35)', '#a8761c', 8); circ(c, 0, 0, 37, null, '#ffc94a', 3.5);
          for (let i = 0; i < 6; i++) { const b = a + i * TAU / 6; line(c, [0, 0, Math.cos(b) * 37, Math.sin(b) * 37], '#a8761c', 3); }
          for (let i = 0; i < 6; i++) { const b = a + i * TAU / 6, q = ['#ff8a70', '#5aa9ee', '#7ed08a', '#b58fe0', '#ffd84f', '#ffb0d0'][i]; circ(c, Math.cos(b) * 37, Math.sin(b) * 37 + 4, 9, q, shade(q, -.4), 3.5); }
          circ(c, 0, 0, 6, '#ff8a70', '#a8443a', 3); c.restore();
        }
      },
      front(c, v, t) {
        if (v > 0) {                                             // 沿轨道跑的小火车
          const x = Math.sin(t * .5) * 56, d = Math.cos(t * .5) < 0 ? -1 : 1; c.save(); c.translate(x, 4); c.scale(d, 1);
          box(c, -38, -17, 24, 17, 4, '#ffc94a', '#a8761c', 4); box(c, -11, -17, 34, 17, 5, '#ff8a70', '#a8443a', 4); box(c, -11, -31, 16, 17, 4, '#5aa9ee', '#2c659f', 4); box(c, 13, -28, 8, 12, 2, '#ffd84f', '#a8443a', 3.5);
          for (const w of [-32, -20, -4, 16]) circ(c, w, 2, 5, '#fff', '#5b3a45', 3.5);
          for (let i = 0; i < 2; i++) { const p = (t * .9 + i * .5) % 1; circ(c, 17 - p * 18, -33 - p * 16, 3 + p * 5, 'rgba(255,255,255,' + .9 * (1 - p) + ')'); } c.restore();
        }
      }
    }
  };
  function butterfly(c, x, y, col, t) {
    const k = .35 + .65 * Math.abs(Math.sin(t * 9 + x * .02)); c.save(); c.translate(x, y); c.scale(k, 1);
    for (const d of [-1, 1]) { ell(c, d * 7, -3, 7, 6, col, '#a07048', 2.5, d * -.5); ell(c, d * 5, 5, 5, 4, col, '#a07048', 2.5); } c.restore(); line(c, [x, y - 6, x, y + 7], '#5b3a45', 3.5);
  }

  const isleCache = new Map();                                   // 岛的静态部分离屏缓存（2.5 倍，约 2MB/张）
  function isleStatic(id, v) {
    const key = id + v; let cv = isleCache.get(key);
    if (cv) { isleCache.delete(key); isleCache.set(key, cv); return cv; }
    cv = document.createElement('canvas'); cv.width = 750; cv.height = 650;
    const c = cv.getContext('2d'), g = LAND[id], L = shade(g[2], -.4), more = isleMore[id];
    c.scale(2.5, 2.5); c.translate(150, 150); c.lineJoin = c.lineCap = 'round';
    c.beginPath(); c.moveTo(-108, 4); c.bezierCurveTo(-90, 34, -62, 34, -46, 54); c.quadraticCurveTo(-34, 74, -18, 66); c.quadraticCurveTo(0, 94, 18, 66); c.quadraticCurveTo(38, 72, 48, 50); c.bezierCurveTo(64, 32, 92, 34, 108, 4); c.closePath();
    paint(c, vgrad(c, 0, 80, g[2], shade(g[2], -.2)), L, 5);
    ell(c, -44, 34, 11, 6, shade(g[2], .25)); ell(c, 30, 46, 9, 5, shade(g[2], .25));
    c.beginPath(); c.moveTo(-114, 0); c.bezierCurveTo(-112, -34, 112, -34, 114, 0);
    for (let i = 0; i < 7; i++) { const a = 114 - i * 228 / 7, b = a - 228 / 7; c.bezierCurveTo(a, 21, b, 21, b, 1); }
    c.closePath(); paint(c, vgrad(c, -26, 16, g[0], g[1]), shade(g[1], -.4), 5);
    if (v) more.back(c, v);
    isleProps[id](c);
    if (v) more.front(c, v);
    if (v > 2 && id !== 'shells') {                              // 三级：岛沿挂彩旗（贝壳湾这里是鲸鱼）
      const Y = x => 21 + 17 * (1 - x * x / 10800), q = ['#ff8a70', '#ffd84f', '#5fd3b5', '#8a90ee', '#ffb0d0'];
      c.beginPath(); for (let x = -49; x <= 49; x += 14) x > -49 ? c.lineTo(x, Y(x)) : c.moveTo(x, Y(x)); paint(c, null, '#fff', 4);
      for (let i = 0; i < 5; i++) { const x = -38 + i * 19; c.beginPath(); c.moveTo(x - 8, Y(x - 8)); c.lineTo(x + 8, Y(x + 8)); c.lineTo(x, Y(x) + 17); c.closePath(); paint(c, q[i % 5], shade(q[i % 5], -.35), 3); }
    }
    blob(c, [[-88, 24, 15], [-68, 28, 19], [-48, 28, 13]], '#fff'); blob(c, [[90, 30, 13], [72, 32, 17], [54, 34, 11]], '#fff');
    isleCache.set(key, cv);
    if (isleCache.size > 12) isleCache.delete(isleCache.keys().next().value);
    return cv;
  }

  function island(ctx, id, x, y, s, o) {
    o = o || {}; if (!LAND[id]) id = 'rain';
    const c = ctx, t = now(), v = clamp(Math.floor(num(o.level, 0)), 0, 3), live = isleLive[id];
    c.save(); c.translate(x, y + Math.sin(t * 1.5 + x * .02) * 4); c.scale(s || 1, s || 1); c.lineJoin = c.lineCap = 'round';
    if (o.pulse) {
      const q = .5 + .5 * Math.sin(t * 4), rg = c.createRadialGradient(0, 0, 60, 0, 0, 160);
      rg.addColorStop(0, 'rgba(255,240,150,.95)'); rg.addColorStop(1, 'rgba(255,240,150,0)'); circ(c, 0, 0, 160, rg);
      const e = 1 + q * .05; c.scale(e, e);
    }
    c.translate(0, 26);
    live.back(c, v, t);
    c.drawImage(isleStatic(id, v), -150, -150, 300, 260);
    live.front(c, v, t);
    if (o.done) {                                                // 完成：星星小旗
      const w = Math.sin(t * 4) * 5, h = v > 1 ? -108 : -92;
      line(c, [100, -4, 100, h], '#8a5a34', 9); line(c, [100, -4, 100, h], '#e8bd86', 3.5);
      c.beginPath(); c.moveTo(100, h); c.quadraticCurveTo(118, h - 8 + w, 140, h + 4); c.lineTo(140, h + 38); c.quadraticCurveTo(118, h + 30 + w, 100, h + 38); c.closePath(); paint(c, '#ff8a70', '#a8443a', 4.5);
      star(c, 120, h + 19 + w * .4, 12, {});
    }
    c.restore();
  }

  // ───────── 飞行小物件（v2） ─────────
  // 圆胖小鸟，中心点，s=1 约 90 宽，脸朝右
  function bird(ctx, x, y, s, o) {
    o = o || {};
    const c = ctx, t = now(), col = o.color || '#ffd05c', L = shade(col, -.45), fl = o.flap === undefined || o.flap ? Math.sin(t * (o.happy ? 20 : 13) + x * .01) : -.5;
    c.save(); c.translate(x, y + (o.flap === false ? 0 : -fl * 2.5)); c.scale(s || 1, s || 1); c.rotate(num(o.tilt, 0)); c.lineJoin = c.lineCap = 'round';
    for (const a of [-.35, .05, .45]) { c.save(); c.translate(-29, 3); c.rotate(Math.PI + a); c.beginPath(); petalPath(c, 0, 20, 11); paint(c, shade(col, -.12), L, 3.5); c.restore(); }
    const wing = (wx, k) => { c.save(); c.translate(wx, 0); c.rotate(-fl * .75 - .1); c.scale(k, 1); c.beginPath(); c.moveTo(9, 4); c.bezierCurveTo(4, -16, -22, -22, -31, -12); c.bezierCurveTo(-28, 4, -10, 15, 9, 4); c.closePath(); paint(c, shade(col, .22), L, 4); c.restore(); };
    line(c, [-6, 28, -9, 37], '#c57a1d', 4.5); line(c, [8, 28, 7, 37], '#c57a1d', 4.5);
    curve(c, 2, -29, -3, -40, -10, -38, L, 4.5); curve(c, 4, -29, 5, -42, 12, -41, L, 4.5);
    circ(c, 0, 0, 32, ballGrad(c, 0, 0, 32, col), L, 4.5); ell(c, 8, 14, 19, 13, '#fffaf0');
    c.beginPath(); c.moveTo(27, -5); c.quadraticCurveTo(40, -6, 43, 1); c.quadraticCurveTo(38, o.happy ? 13 : 8, 26, 6); c.closePath(); paint(c, '#ff9447', '#b9561c', 3.5); if (o.happy) line(c, [29, 1, 40, 2], '#b9561c', 3);
    dotEye(c, 3, -7, 6, o, 10); dotEye(c, 20, -7, 6, o, 10); blush(c, -4, 4, 5.5); wing(-8, 1);
    c.restore();
  }

  // 气球：原点在球心，s=1 球约 92 宽；带包裹时包裹中心在 (0,+128)
  function balloon(ctx, x, y, s, o) {
    o = o || {};
    const c = ctx, t = now(), col = o.color || '#ff8a70', L = shade(col, -.36), sw = Math.sin(t * 1.6 + x * .01) * .05;
    c.save(); c.translate(x, y); c.scale(s || 1, s || 1); c.rotate(num(o.tilt, 0) + sw); c.lineJoin = c.lineCap = 'round';
    if (o.parcel) { c.save(); c.translate(0, 58); c.rotate(-sw * 2); for (const d of [-1, 1]) curve(c, 0, 0, d * 6, 20, d * 24, 48, '#8a6a4a', 3.5); parcel(c, 0, 70, .62, o.parcel); c.restore(); }
    else curve(c, 0, 58, 9, 80, Math.sin(t * 2) * 6, 104, '#8a6a4a', 3.5);
    c.beginPath(); c.moveTo(-8, 63); c.lineTo(0, 52); c.lineTo(8, 63); c.closePath(); paint(c, col, L, 4);
    c.beginPath(); c.moveTo(0, 55); c.bezierCurveTo(-30, 40, -46, 16, -46, -8); c.bezierCurveTo(-46, -66, 46, -66, 46, -8); c.bezierCurveTo(46, 16, 30, 40, 0, 55); c.closePath(); paint(c, ballGrad(c, 0, -6, 48, col), L, 5);
    ell(c, -19, -28, 8, 13, 'rgba(255,255,255,.7)', null, 0, .55); circ(c, -28, -8, 3.5, 'rgba(255,255,255,.6)');
    c.restore();
  }

  // 星星罐：中心点，s=1 约 116 宽 150 高
  const JAR = [[-27, 45], [1, 48], [28, 44], [-14, 24], [15, 25], [-32, 16], [34, 14], [0, 4], [-20, -6], [21, -7], [-33, -24], [2, -20], [32, -26], [-12, -38], [15, -40]];
  function jar(ctx, x, y, s, o) {
    o = o || {};
    const c = ctx, t = now(), f = clamp(num(o.fill, 0), 0, 1), n = f * JAR.length, full = f >= 1;
    c.save(); c.translate(x, y); c.scale(s || 1, s || 1); c.lineJoin = c.lineCap = 'round';
    if (f > 0) { const g = c.createRadialGradient(0, 8, 20, 0, 8, 115); g.addColorStop(0, 'rgba(255,240,150,' + (.35 + .5 * f) * (full ? .85 + .15 * Math.sin(t * 5) : 1) + ')'); g.addColorStop(1, 'rgba(255,240,150,0)'); circ(c, 0, 8, 115, g); }
    const body = () => { c.beginPath(); c.moveTo(-34, -50); c.bezierCurveTo(-58, -40, -56, -24, -56, 0); c.lineTo(-54, 46); c.quadraticCurveTo(-52, 70, -30, 70); c.lineTo(30, 70); c.quadraticCurveTo(52, 70, 54, 46); c.lineTo(56, 0); c.bezierCurveTo(56, -24, 58, -40, 34, -50); c.closePath(); };
    body(); paint(c, 'rgba(235,250,255,.62)');
    JAR.forEach((p, i) => { const k = clamp(n - i, 0, 1); if (k > .02) { c.save(); c.translate(p[0], p[1] + (full ? Math.sin(t * 6 + i) * 2.5 : 0)); c.rotate((i % 5 - 2) * .22); star(c, 0, 0, 16 * spring(k), { color: ['#ffd84f', '#ffd84f', '#ffb98a', '#9fe0c8'][i % 4], face: i % 4 === 1 }); c.restore(); } });
    body(); paint(c, null, '#6fa9c4', 5.5); curve(c, -45, -22, -48, 6, -44, 34, 'rgba(255,255,255,.85)', 7); circ(c, -42, 48, 3.5, 'rgba(255,255,255,.85)');
    box(c, -40, -72, 80, 23, 9, '#5fd3b5', '#2a7a6a', 5); flower(c, 0, -61, 11, '#ffb13b', '#fff3d6');
    c.restore();
  }

  // 彩虹：原点在两脚连线中点，s=1 约 400 宽 200 高
  function rainbow(ctx, x, y, s, alpha) {
    const c = ctx, a = clamp(num(alpha, 1), 0, 1); if (!a) return;
    c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s || 1, s || 1); c.lineCap = 'butt';
    ['#ff9a8a', '#ffc27a', '#ffec94', '#a4e3ab', '#94d2f5', '#c0b4f0'].forEach((q, i) => { c.beginPath(); c.arc(0, 0, 191 - i * 16, Math.PI, 0); c.strokeStyle = q; c.lineWidth = 17; c.stroke(); });
    for (const d of [-1, 1]) { c.save(); c.translate(d * 150, 4); c.scale(.8, .8); blob(c, CLOUD, '#fff'); c.restore(); }
    c.restore();
  }

  // ───────── 背景缓存 ─────────
  const cache = new Map();                                       // 只留最近几张，控制内存
  function cached(key, build) {
    let v = cache.get(key);
    if (v) { cache.delete(key); cache.set(key, v); return v; }
    v = build(); cache.set(key, v);
    if (cache.size > 3) cache.delete(cache.keys().next().value);
    return v;
  }
  // 横版画面（1280×720）露出来的范围：左 LX、右 RX、上 TY、下 BY。比舞台宽、比舞台高的屏幕都要画满
  let LX = 0, RX = 1280, TY = 0, BY = 720;
  const span = (dx, dy) => { const f = CP.frame(); LX = f.l - dx; RX = f.r - dx; TY = f.t - dy; BY = f.b - dy; };
  const fillAll = g => g.fillRect(LX, TY, RX - LX, BY - TY);
  function layer(scale, draw) {                                  // 横向首尾相接的一层，宽 1280
    const cv = document.createElement('canvas'); cv.width = Math.round(1280 * scale); cv.height = Math.round(720 * scale);
    const g = cv.getContext('2d'); g.scale(scale, scale); g.lineJoin = g.lineCap = 'round'; draw(g); return cv;
  }
  const pix = ctx => clamp(Math.ceil((ctx.getTransform ? ctx.getTransform().a : 1) * 2 - 0.4) / 2, 1, 2);
  const tile = (g, x, w, fn) => { for (const d of [-1280, 0, 1280]) if (x + d + w > 0 && x + d - w < 1280) { g.save(); g.translate(x + d, 0); fn(g); g.restore(); } };
  const puff = (g, y, s, col) => { g.save(); g.translate(0, y); g.scale(s, s); blob(g, CLOUD, col); g.restore(); };
  function hills(g, base, amp, n, col, phase) {
    g.beginPath(); g.moveTo(LX, BY);
    for (let x = Math.floor(LX / 20) * 20; x <= RX + 20; x += 20) { const a = x / 1280 * TAU; g.lineTo(x, base - amp * (.5 + .5 * Math.sin(a * n + phase)) - amp * .35 * Math.sin(a * (n + 1) + phase * 2)); }
    g.lineTo(RX, BY); g.closePath(); g.fillStyle = col; g.fill();
  }
  function sun(g, x, y, r, a) {
    const rg = g.createRadialGradient(x, y, r * .5, x, y, r * 4); rg.addColorStop(0, 'rgba(255,240,170,' + (a || .8) + ')'); rg.addColorStop(1, 'rgba(255,240,170,0)');
    circ(g, x, y, r * 4, rg); circ(g, x, y, r, '#fff0a8');
  }
  function floatIsle(g, y, s, a, b) { g.save(); g.translate(0, y); g.scale(s, s); g.beginPath(); g.moveTo(-60, 0); g.quadraticCurveTo(-30, 40, 0, 60); g.quadraticCurveTo(30, 40, 60, 0); g.closePath(); paint(g, b); ell(g, 0, 0, 62, 14, a); g.restore(); }

  const sx = x => x / 1280 * W;
  const SKY = {
    title: { c: ['#7fd0f5', '#c4ecf7', '#ffeccb', '#ffd9b0'],
      bg(g) { sun(g, sx(1010), 170, 62); g.save(); g.globalAlpha = .42; ['#ff9f8f', '#ffc97a', '#fff0a0', '#a8e6b0', '#9ad4f7'].forEach((q, i) => { g.beginPath(); g.arc(sx(420), H, (CP.tall ? 640 : 560) - i * 24, Math.PI, 0); g.strokeStyle = q; g.lineWidth = 25; g.stroke(); }); g.restore(); },
      far: ['rgba(255,255,255,.6)'], near: ['#fff'], fl: ['#fff6ea', '#ffffff'] },
    map: { c: ['#6cc3f0', '#a9e0f8', '#dff6f6'], bg(g) { sun(g, sx(150), 110, 50); }, far: ['rgba(255,255,255,.55)'], near: ['rgba(255,255,255,.85)'], fl: ['#eaf8ff', '#ffffff'] },
    rain: { c: ['#8bd6ee', '#c9f0dc', '#f4fbd0'], bg(g) { sun(g, sx(1060), 130, 52); hills(g, H - 80, 90, 2, '#cbeeb0', 1); },
      far: ['rgba(255,255,255,.7)', (g, i) => { floatIsle(g, 440 + i * 50, .9, '#a8de85', '#d8b48c'); g.save(); g.translate(0, 412 + i * 50); emblem(g, 'rain', 26); g.restore(); }], near: ['rgba(255,255,255,.9)'], fl: ['#b4e28c', '#93d06c'] },
    hoist: { c: ['#8fc9f2', '#cfeafa', '#ffe9ee'], bg(g) { sun(g, sx(230), 120, 42, .5); },
      far: ['rgba(255,255,255,.75)', (g, i) => cone(g, 0, 700, 330, 300 + i * 50, ['#ffd3da', '#fff2d2', '#d3f3e8'][i], '#fff', true)], near: ['rgba(255,255,255,.95)'], fl: ['#eef8ff', '#ffffff'] },
    stars: { c: ['#23285e', '#3f3f8c', '#7a62ad'], night: true,
      bg(g) { const r = seeded(7); for (let i = 0; i < (RX - LX) * (BY - TY) / 7000; i++) circ(g, LX + r() * (RX - LX), TY + r() * (H - 120 - TY), .8 + r() * 1.8, 'rgba(255,255,240,' + (.35 + r() * .5) + ')'); const X = sx(1050); const m = g.createRadialGradient(X, 140, 30, X, 140, 200); m.addColorStop(0, 'rgba(255,240,180,.55)'); m.addColorStop(1, 'rgba(255,240,180,0)'); circ(g, X, 140, 200, m); g.beginPath(); g.arc(X, 140, 62, .5, Math.PI + .9, false); g.quadraticCurveTo(X - 10, 170, X + 62 * Math.cos(.5), 140 + 62 * Math.sin(.5)); g.closePath(); paint(g, '#fff0b0'); },
      far: ['rgba(160,140,220,.45)'], near: ['rgba(190,175,240,.6)'], fl: ['#6a5fb0', '#8478cc'] },
    shells: { c: ['#5fcbe0', '#b4eee6', '#ffe9c4', '#ffd0ae'], bg(g) { sun(g, sx(330), 150, 52); g.fillStyle = vgrad(g, H - 180, H, '#62d3d8', '#3fb3c8'); g.fillRect(LX, H - 170, RX - LX, BY - H + 170); },
      far: ['rgba(255,255,255,.75)', (g, i) => { g.save(); g.translate(0, 560 + i * 8); g.scale(.9, .9); g.beginPath(); g.moveTo(-40, -8); g.lineTo(40, -8); g.quadraticCurveTo(30, 16, 0, 16); g.quadraticCurveTo(-30, 16, -40, -8); paint(g, '#fff7ea'); g.beginPath(); g.moveTo(-3, -14); g.lineTo(-3, -92); g.quadraticCurveTo(-46, -50, -40, -14); g.closePath(); paint(g, ['#ff9b80', '#ffd06a', '#8fdca8'][i]); g.beginPath(); g.moveTo(4, -14); g.lineTo(4, -78); g.quadraticCurveTo(36, -46, 32, -14); g.closePath(); paint(g, '#fff'); g.restore(); }], near: ['rgba(255,255,255,.88)'], fl: ['#55c6d2', '#3eb2c6'], waves: true },
    bridge: { c: ['#ffd98a', '#ffe9b5', '#e6f6ee'], bg(g) { sun(g, sx(960), 130, 50, .6); },
      far: ['rgba(255,255,255,.8)', (g, i) => { const q = ['#9ccdf4', '#ffb8a4', '#aadfb2', '#d2bdf0', '#ffdc8a'], b = 700; for (let k = 0; k < 3 + i; k++) box(g, -46 + (k % 2) * 8, b - 78 * (k + 1), 84, 74, 10, q[(k * 2 + i) % 5]); const y = b - 78 * (3 + i); g.beginPath(); g.moveTo(-50, y - 4); g.lineTo(0, y - 62); g.lineTo(50, y - 4); g.closePath(); paint(g, q[(i + 3) % 5]); box(g, 48, b - 74, 74, 74, 10, q[(i + 1) % 5]); g.beginPath(); g.arc(85, b - 78, 36, Math.PI, 0); g.closePath(); paint(g, q[(i + 4) % 5]); }], near: ['rgba(255,255,255,.95)'], fl: ['#fff3d0', '#ffffff'] }
  };

  function sky(ctx, theme, scroll) {
    const c = ctx, key = SKY[theme] ? theme : 'map', d = SKY[key], t = now(); scroll = num(scroll, 0);
    const z = Math.min(2, Math.max(1, c.getTransform().a));        // 云层按屏幕像素画，最多 2 倍
    span(0, 0);
    CP.backdrop(c, 'sky:' + key, g => { g.fillStyle = vgrad(g, 0, H, ...d.c); fillAll(g); d.bg(g); });
    const L = cached('sky:' + key + z.toFixed(3), () => ({
      far: layer(z, g => {
        [[120, 130, .7], [520, 90, .55], [900, 210, .8], [1180, 320, .5], [330, 300, .6]].forEach(p => tile(g, p[0], 90, () => puff(g, p[1], p[2], d.far[0])));
        if (d.far[1]) [210, 640, 1070].forEach((x, i) => tile(g, x, 190, () => d.far[1](g, i)));
      }),
      near: layer(z, g => {
        [[250, 210, 1], [820, 330, .85], [1150, 110, 1.1]].forEach(p => tile(g, p[0], 120, () => puff(g, p[1], p[2], d.near[0])));
        if (d.waves) return;
        const r = seeded(key.length * 91 + 5);                       // 底部云海/草浪
        for (const q of [[0, 690, 60], [1, 720, 60]]) for (let i = 0; i < 12; i++) { const y = q[1] - r() * 14, rad = q[2] + r() * 14; tile(g, i * 1280 / 12 + q[0] * 50, 80, () => circ(g, 0, y + 16, rad, d.fl[q[0]])); }
      })
    }));
    c.save();
    if (d.night) for (let i = 0; i < 16; i++) { const a = Math.max(0, Math.sin(t * 1.7 + i * 2.1)); if (a > .05) starShape(c, (i * 379 + 60) % (RX - LX) + LX, (i * 167 + 40) % (H - 240) + TY, 3 + 5 * a, 'rgba(255,246,190,' + a + ')', null, 0, i); }
    // 拼接处对齐到屏幕像素，避免露出细缝
    const px = c.getTransform().a || 1, snapPx = v => Math.round(v * px) / px, w = snapPx(1280);
    const roll = (img, sp, dy, h) => { let off = (scroll * sp + (dy ? 0 : 520 * (DY > 0))) % 1280; if (off < 0) off += 1280; const x = snapPx(-off); for (let q = x - Math.ceil((x - LX) / w) * w; q < RX; q += w) c.drawImage(img, 0, 0, img.width, img.height * h / 720, q, snapPx(dy), w, snapPx(h)); };
    const both = (img, sp, up) => { if (DY > 0) roll(img, sp, 0, up); roll(img, sp, DY, 720); }; // 竖版：下面一整张，上面再补一层云
    both(L.far, .15, 368);
    if (d.waves) for (let k = 0; k < 3; k++) {
      c.beginPath(); c.moveTo(LX, BY); const off = scroll * (.25 + k * .2) + t * 18 * (k + 1);
      for (let x = Math.floor(LX / 20) * 20; x <= RX + 20; x += 20) c.lineTo(x, H - 102 + k * 32 + Math.sin((x + off) / 62) * 9);
      c.lineTo(RX, BY); c.closePath(); c.fillStyle = ['#8fe4e2', '#62d0d8', '#40b4ca'][k]; c.fill();
    }
    both(L.near, .45, 410);
    if (!d.waves && BY > H) { c.fillStyle = d.fl[1]; c.fillRect(LX, H - 1, RX - LX, BY - H + 1); }
    c.restore();
  }

  // ───────── 小游戏场景（地平线约 y=520） ─────────
  const tuft = (g, x, y, col) => { for (const a of [-7, 0, 7]) curve(g, x + a * .4, y, x + a * .6, y - 9, x + a * 1.5, y - 15 + Math.abs(a) * .5, col, 4); };
  // 竖版：地面整体下移 340（地平线约 y=860），上面多出来的是天空
  const GY = () => CP.tall ? 340 : 0, TOP = () => Math.min(0, TY * .5);
  const GROUND = {
    rain(g) {
      g.fillStyle = vgrad(g, TOP(), 520, '#8fd8f0', '#d6f3e2', '#f6fbd8'); fillAll(g); sun(g, 200 + X0, 120 - X0 / 2, 46);
      hills(g, 480, 110, 2, '#cdeeb4', 2.4); hills(g, 520, 70, 3, '#b0e08e', .6);
      [[1130 - X0 * .8, 446, .72], [80 + X0, 452, .6]].forEach(p => { g.save(); g.translate(p[0], p[1] + 30); g.scale(p[2] * 1.35, p[2] * 1.35); isleProps.rain(g); g.restore(); });
      g.fillStyle = vgrad(g, 500, 720, '#93d468', '#6fb84c'); g.beginPath(); g.moveTo(LX, 516); g.lineTo(0, 510); g.quadraticCurveTo(640, 480, 1280, 510); g.lineTo(Math.max(1280, RX), 516); g.lineTo(RX, BY); g.lineTo(LX, BY); g.fill();
      g.beginPath(); const e = X0 * .92; g.moveTo(40 + e, BY + 20); g.lineTo(40 + e, 740); g.bezierCurveTo(10 + e, 580, 90 + e, 545, 200 + e, 540); g.quadraticCurveTo(640, 522, 1080 - e, 540); g.bezierCurveTo(1190 - e, 545, 1270 - e, 580, 1240 - e, 740); g.lineTo(1240 - e, BY + 20); g.closePath(); paint(g, vgrad(g, 530, 720, '#c58c5c', '#9c6540'), '#7fae4c', 9);
      for (let i = 0; 594 + i * 44 < BY; i++) curve(g, 90 + e - Math.min(i, 3) * 10, 594 + i * 44, 640, 566 + i * 48, 1190 - e + Math.min(i, 3) * 10, 594 + i * 44, 'rgba(110,66,40,.28)', 11);
      const r = seeded(11); for (let i = 0; i < 26 + (BY - 720) / 6; i++) ell(g, 90 + e + r() * (1100 - e * 2), 565 + r() * (BY - 580), 5 + r() * 5, 3 + r() * 3, 'rgba(255,220,170,.28)');
      [30, 1250, 1200, 78, 330, 950].forEach((x, i) => tuft(g, x, 535 - (i > 3 ? 8 : -20 * (i % 2)), '#579c3a')); flower(g, 34, 600, 15, '#fff', '#ffc53a'); flower(g, 1254, 640, 15, '#ffd2dc', '#ffc53a'); flower(g, 1256, 570, 12, '#fff', '#ffc53a');
    },
    hoist(g) {
      g.fillStyle = vgrad(g, TOP(), 540, '#82c4f0', '#c9e8fa', '#fff0f0'); fillAll(g);
      [[80, 300, 330, '#d3f1ea'], [420, 340, 260, '#fff3d8'], [820, 380, 300, '#ffdbe0'], [1190, 340, 360, '#dfe6fb'], ...(LX < 0 ? [[-190, 300, 270, '#dfe6fb'], [1500, 330, 280, '#d3f1ea'], [-420, 340, 330, '#ffdbe0'], [1740, 360, 330, '#fff3d8']] : [])].forEach(p => cone(g, p[0], 550, p[1], p[2], p[3], '#fff', true));
      g.fillStyle = vgrad(g, 500, 720, '#ffffff', '#cde8f6'); g.beginPath(); g.moveTo(Math.min(0, LX), 536); g.quadraticCurveTo(Math.min(0, LX) / 2, 534, 0, 524); g.bezierCurveTo(320, 492, 520, 540, 760, 516); g.bezierCurveTo(960, 498, 1120, 530, 1280, 512); g.quadraticCurveTo(Math.max(0, RX - 1280) / 2 + 1280, 504, Math.max(1280, RX), 516); g.lineTo(RX, BY); g.lineTo(LX, BY); g.fill();
      curve(g, 60, 610, 340, 580, 560, 616, 'rgba(150,200,228,.4)', 9); curve(g, 760, 660, 980, 630, 1210, 668, 'rgba(150,200,228,.4)', 9);
      const r = seeded(23), q = ['#ff9fae', '#ffd06a', '#8fdcc4', '#9ab8f2']; for (let i = 0; i < 44 + (BY - 720) / 8; i++) { g.save(); g.translate(LX + r() * (RX - LX), 550 + r() * (BY - 560)); g.rotate(r() * 3); box(g, -8, -3, 16, 6, 3, q[i % 4]); g.restore(); }
    },
    stars(g) {
      g.fillStyle = vgrad(g, TOP(), 600, '#1f2558', '#393b86', '#7862ae'); fillAll(g);
      const r = seeded(31); for (let i = 0; i < 110 - TY / 5; i++) circ(g, LX + r() * (RX - LX), TY + r() * (480 - TY), .7 + r() * 1.5, 'rgba(255,255,240,' + (.2 + r() * .4) + ')');
      g.save(); g.translate(X0, -X0 / 2); circ(g, 130, 150, 100, 'rgba(255,240,180,.1)'); circ(g, 130, 150, 60, '#fff0b8'); circ(g, 112, 138, 11, '#f4dd98'); circ(g, 148, 168, 8, '#f4dd98'); circ(g, 145, 126, 5, '#f4dd98'); g.restore();
      hills(g, 540, 80, 2, '#55509c', 1); hills(g, 560, 46, 3, '#474488', 3);
      g.fillStyle = vgrad(g, 520, 720, '#6d68bd', '#45427f'); g.beginPath(); g.moveTo(Math.min(0, LX), 552); g.lineTo(0, 540); g.quadraticCurveTo(640, 490, 1280, 540); g.lineTo(Math.max(1280, RX), 552); g.lineTo(RX, BY); g.lineTo(LX, BY); g.fill();
      for (const p of [[70 + X0, 560, 1], [1215 - X0, 566, 1.15]]) { g.save(); g.translate(p[0], p[1]); g.scale(p[2], p[2]); box(g, -11, -44, 22, 50, 8, '#4b3a68'); blob(g, [[0, -96, 42], [-32, -64, 32], [32, -64, 32], [0, -58, 30]], '#5f66b4'); circ(g, -18, -84, 5, '#ffe27a'); circ(g, 20, -66, 5, '#ffe27a'); circ(g, 8, -112, 4, '#ffe27a'); g.restore(); }
      for (let i = 0; i < 16 + (BY - 720) / 18; i++) flower(g, LX + r() * (RX - LX), 570 + r() * (BY - 585), 8 + r() * 5, ['#a9a4ee', '#8fc6f0', '#e6b8e8'][i % 3], '#ffe27a', i);
    },
    shells(g) {
      g.fillStyle = vgrad(g, TOP(), 420, '#66cde8', '#bdf0ec', '#fff0d2'); fillAll(g); sun(g, 960 - X0 * .3, 150 - X0 / 2, 48);
      [[180, 110, .8], [560, 170, .6]].forEach(p => { g.save(); g.translate(p[0], 0); puff(g, p[1], p[2], 'rgba(255,255,255,.9)'); g.restore(); });
      g.save(); g.translate(330, 398); ell(g, 0, 12, 120, 40, '#9fdcb0'); g.restore(); g.save(); g.translate(1010, 0); SKY.shells.far[1](g, 0); g.restore();
      g.fillStyle = vgrad(g, 400, 540, '#4fc6d6', '#8fe6df'); g.fillRect(LX, 400, RX - LX, 140);
      g.save(); g.translate(980, -135); SKY.shells.far[1](g, 1); g.restore();
    },
    bridge(g) {
      g.fillStyle = vgrad(g, TOP(), 520, '#ffd37e', '#ffeabb', '#e4f5ee'); fillAll(g); sun(g, 640, 120 - X0 / 2, 46, .6);
      [[210, 80, .8], [980, 120, .9]].forEach(p => { g.save(); g.translate(p[0], 0); puff(g, p[1], p[2], 'rgba(255,255,255,.9)'); g.restore(); });
      hills(g, 545, 50, 2, '#c4e7b4', 2);
      g.save(); g.globalAlpha = .8; [70, 1130].forEach((x, i) => { g.save(); g.translate(x, -160); SKY.bridge.far[1](g, i); g.restore(); }); g.restore();
      g.fillStyle = vgrad(g, 510, 720, '#ffcf8a', '#f0a860'); g.fillRect(LX, 520, RX - LX, BY - 520);   // 木地板
      for (let i = 0, y = 520; y < BY; i++) { const h = [38, 50, 60, 72][Math.min(i, 3)]; g.fillStyle = 'rgba(176,104,50,.28)'; g.fillRect(LX, y, RX - LX, 4); for (let k = -2; k < 6; k++) g.fillRect(k * 340 + (i * 150 + 80) % 340, y, 4, h); y += h; }
    }
  };
  const FLAT = g => { g.fillStyle = vgrad(g, TOP(), 520, '#7fcdf3', '#c8ebf9', '#fff2d8'); fillAll(g); sun(g, 1040 - X0 * .6, 130, 50); [[200, 140, .9], [640, 90, .6], [920, 260, .7]].forEach(p => { g.save(); g.translate(p[0], 0); puff(g, p[1], p[2], 'rgba(255,255,255,.85)'); g.restore(); }); for (let k = 0; k < 2; k++) for (let i = Math.floor(LX / 118) - 1; i < RX / 118 + 1; i++) circ(g, i * 118 + k * 50 - 20, 610 + k * 60, 84 + ((i + 30) % 3) * 8, k ? '#fff' : '#e4f4fd'); if (BY > 700) { g.fillStyle = '#fff'; g.fillRect(LX, 690, RX - LX, BY - 690); } };

  function ground(ctx, id) {
    const c = ctx, t = now(), f = GROUND[id];
    span(-X0, GY());
    CP.backdrop(c, 'g:' + (f ? id : 'x'), g => { g.translate(-X0, GY()); (f || FLAT)(g); });
    c.save(); c.translate(-X0, GY()); const WW = RX - LX;
    // 少量动态点缀
    if (id === 'rain') { for (const p of [[420, 110, .6], [900, 160, .75]]) { c.save(); c.translate(p[0] + Math.sin(t * .2 + p[0]) * 40, 0); puff(c, p[1], p[2], 'rgba(255,255,255,.8)'); c.restore(); } }
    else if (id === 'hoist') { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); for (let i = 0; i < 36; i++) { const x = (i * 211 + Math.sin(t + i) * 26 + WW) % WW + LX, y = (i * 97 + t * (24 + i % 5 * 7)) % (BY - TY) + TY, r = 2 + i % 4; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }
    else if (id === 'stars') { for (let i = 0; i < 14; i++) { const a = Math.max(0, Math.sin(t * 1.5 + i * 1.9)); if (a > .05) starShape(c, (i * 379 + 230) % WW + LX, (i * 137 + 30) % (420 - TY) + TY, 2 + 4 * a, 'rgba(255,246,190,' + a * .7 + ')', null, 0, i); } for (let i = 0; i < 7; i++) circ(c, 120 + i * 175 + Math.sin(t * .7 + i * 2) * 40, 600 + Math.sin(t * .9 + i * 3) * 34, 4, 'rgba(255,240,140,' + (.45 + .45 * Math.sin(t * 2.4 + i)) + ')'); }
    else if (id === 'shells') {
      for (let k2 = 0; k2 < 3; k2++) for (let i = 0; i < WW / 226; i++) { const x = (i * 230 + k2 * 90 + t * 12) % (Math.ceil(WW / 226) * 230) - 40 + LX; curve(c, x - 22, 424 + k2 * 28, x, 416 + k2 * 28, x + 22, 424 + k2 * 28, 'rgba(255,255,255,.6)', 4); }
      const w = Math.sin(t * 1.1) * 8, sand = h => { c.beginPath(); c.moveTo(LX, h); for (let x = Math.floor(LX / 20) * 20; x <= RX + 20; x += 20) c.lineTo(x, h + Math.sin(x / 95) * 7); c.lineTo(RX, BY); c.lineTo(LX, BY); c.closePath(); };
      sand(506 + w); c.fillStyle = '#fff'; c.fill(); sand(517 + w * .5); c.fillStyle = '#eccb8c'; c.fill(); sand(530); c.fillStyle = vgrad(c, 520, 720, '#ffe8b2', '#f6cd86'); c.fill();
      for (let i = 0; i < 30 + (BY - 720) / 8; i++) circ(c, (i * 263 + 40) % WW + LX, 556 + (i * 71) % (BY - 570), 2.6, 'rgba(200,146,80,.35)');
      starShape(c, 60 + X0, 650, 24, '#ff9f8a', '#d0685a', 4, .3); c.save(); c.translate(1216 - X0, 668); c.rotate(.2); emblem(c, 'shells', 27); c.restore();
    }
    c.restore();
  }

  // 登记新岛民（不占小岛，可以当任务的 host、去乐园玩）。写在 js/residents/<id>.js，见 docs/extend/resident.md
  // def：name 名字；draw(c, o, 工具) 画法；colors [主色, 辅色]；voice 系统语音参数；poke 被点到时说的话
  //      可选 mark(c) 小图案（约 60×60）、bush [浅, 深] 躲猫猫的草丛、fit 在贴纸里的大小
  const residents = {};
  const TOOLS = { ell, circ, box, line, curve, blob, limb, paint, vgrad, ballGrad, shade, dotEye, blush, mouth, starShape, flower };
  function addResident(id, def) {
    if (folk[id] || !def.draw || !def.name) throw new Error('岛民 ' + id + ' 已经登记过，或缺 name、draw');
    folk[id] = (c, o) => def.draw(c, o, TOOLS);
    KIT[id] = def.colors || KIT.boss;
    if (def.mark) MARK[id] = def.mark;
    if (def.bush) BUSH[id] = def.bush;
    if (def.fit) FIT[id] = def.fit;
    residents[id] = def;
    CP.audio.addVoice(id, def.voice);
  }

  CP.residents = residents;
  CP.art = { addResident, residentIds: () => Object.keys(folk), hat: hatArt, resident, chick, sky, ground, island, cloud, star, parcel, goods, sticker, hand, icon, bubble, bird, balloon, jar, rainbow, FONT };
})();
