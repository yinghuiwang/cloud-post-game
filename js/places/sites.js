// 十二个任务小岛的地标，写法见 js/places/kit.js。只依赖 kit、art、heroes
// 地图上只有 0.5 倍，主角头像会盖住右上角（x 64~136、y -116~-44），所以要紧的东西都放在左边和中间
(() => {
  const CP = window.CP, { place, blob, rr, face, clamp, INK, TAU } = CP.kit, { sin, cos, abs, max, min, PI } = Math;
  const oval = (c, x, y, a, b, f, w = 5, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); blob(c, f, w); };
  const box = (c, x, y, w, h, r, f, lw = 5) => { rr(c, x, y, w, h, r); blob(c, f, lw); };
  const poly = (c, pts, f, w = 5) => { c.beginPath(); for (const q of pts) c.lineTo(q[0], q[1]); c.closePath(); blob(c, f, w); };
  const stroke = (c, col, w, pts) => { c.beginPath(); for (const q of pts) c.lineTo(q[0], q[1]); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const line = (c, col, w, ...pts) => { stroke(c, INK, w + 6, pts); stroke(c, col, w, pts); };
  // 先铺底色，剪着外形画里面的花纹，最后描边
  const patch = (c, path, f, inside, w = 5) => { c.save(); path(); c.fillStyle = f; c.fill(); c.clip(); inside(); c.restore(); path(); c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); };
  const at = (c, x, y, a, s, fn) => { c.save(); c.translate(x, y); if (a) c.rotate(a); if (s !== 1) c.scale(s, s); fn(); c.restore(); };
  const starPath = (c, x, y, r, a = 0) => { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i * PI / 5 - PI / 2 + a, k = i % 2 ? r * 0.55 : r; c.lineTo(x + cos(q) * k, y + sin(q) * k); } c.closePath(); };
  const star = (c, x, y, r, f = '#ffd84d', w = 4, a = 0) => { starPath(c, x, y, r, a); blob(c, f, w); };
  // 一团云：一次填满，半透明也不会露出圆圈的重叠
  const puff = (c, x, y, s, f) => { c.fillStyle = f; c.beginPath(); for (const [a, b, r] of [[-46, 6, 22], [-16, -8, 30], [22, -4, 27], [50, 8, 18], [2, 12, 24]]) { c.moveTo(x + (a + r) * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, TAU); } c.fill(); };
  const bump = p => sin(clamp(p, 0, 1) * PI); // 0 → 1 → 0
  const flower = (c, x, y, s, f) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5, u = x + cos(a) * 6 * s, v = y + sin(a) * 6 * s; c.moveTo(u + 5 * s, v); c.arc(u, v, 5 * s, 0, TAU); } c.fill(); c.fillStyle = '#ffb52e'; c.beginPath(); c.arc(x, y, 4 * s, 0, TAU); c.fill(); };

  // ───────── 雾海点灯：蓝白大灯塔站在海水里，光扫过去，雾里露出小船；越玩雾越少、船越多，最后大鲸鱼也来了 ─────────
  const boat = (c, x, y, s, f, t) => at(c, x, y + sin(t * 2 + x) * 2, sin(t * 1.6 + x) * 0.07, s, () => { line(c, '#fff3d2', 4, [0, -12], [0, -42]); oval(c, 0, -44, 8, 8, '#ffe45e', 4); poly(c, [[6, -38], [6, -16], [25, -16]], '#fffaf0', 4); c.beginPath(); c.moveTo(-28, -13); c.lineTo(28, -13); c.quadraticCurveTo(22, 8, 8, 8); c.lineTo(-10, 8); c.quadraticCurveTo(-23, 8, -28, -13); c.closePath(); blob(c, f, 5); });
  place('sea', { col: ['#5fb6ea', '#3479bd', '#5a6c9c'],
    draw(c, t, p, n) {
      const swing = sin(t * 0.8) * 0.2 + sin(p * 9) * p * 0.7, X = -24, Y = -101;
      c.fillStyle = `rgba(255,247,168,${0.72 + n * 0.05 + p * 0.1})`; for (const d of n > 1 ? [1, -1] : [1]) at(c, X, Y, 0, 1, () => { c.scale(d, 1); c.rotate(0.3 + swing); c.beginPath(); c.moveTo(0, -8); c.lineTo(122, -27); c.quadraticCurveTo(134, 0, 122, 27); c.lineTo(0, 8); c.closePath(); c.fill(); });
      if (n > 2) at(c, 32, -8 + sin(t * 1.5) * 2 - bump(p) * 8, 0, 1.35, () => { c.beginPath(); c.moveTo(-24, 6); c.bezierCurveTo(-26, -26, 22, -30, 26, 6); c.closePath(); blob(c, '#6f86c8', 5); c.fillStyle = INK; c.beginPath(); c.arc(-10, -6, 3, 0, TAU); c.fill(); line(c, '#8fdcfa', 3.5, [-10, -43], [-2, -36], [6, -43]); line(c, '#8fdcfa', 3.5, [-2, -24], [-2, -36]); });
      if (n > 1) boat(c, n > 2 ? -76 : 26, -9, 0.72, '#7fd6a4', t);
      boat(c, 68, 2 - bump(p) * 16, 0.95, '#ff8a5c', t);
      oval(c, X, 0, 42, 12, '#7f8fb5');
      patch(c, () => { c.beginPath(); c.moveTo(X - 28, 0); c.quadraticCurveTo(X - 21, -40, X - 19, -84); c.lineTo(X + 19, -84); c.quadraticCurveTo(X + 21, -40, X + 28, 0); c.quadraticCurveTo(X, 10, X - 28, 0); c.closePath(); }, '#fffaf0', () => { c.fillStyle = '#3f7fc4'; for (const y of [-80, -28]) { c.beginPath(); c.moveTo(X - 34, y); c.quadraticCurveTo(X, y + 8, X + 34, y); c.lineTo(X + 34, y + 19); c.quadraticCurveTo(X, y + 27, X - 34, y + 19); c.closePath(); c.fill(); } });
      face(c, X, -44, 0.68, true);
      box(c, X - 13, -114, 26, 26, 5, '#ffe45e'); c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(X, Y, 6 + sin(t * 4) + p * 3, 0, TAU); c.fill();
      box(c, X - 27, -92, 54, 11, 5, '#2f5f9e'); c.beginPath(); c.moveTo(X - 23, -112); c.quadraticCurveTo(X - 18, -136, X, -138); c.quadraticCurveTo(X + 18, -136, X + 23, -112); c.closePath(); blob(c, '#ffb13b', 5);
      const f = [0.62, 0.48, 0.34, 0][n]; if (f) { puff(c, 60 + sin(t * 0.6) * 8 + p * 30, 4, f, 'rgba(255,255,255,.88)'); puff(c, -72 - sin(t * 0.5) * 7 - p * 30, 8, f * 0.72, 'rgba(255,255,255,.88)'); }
    } });

  // ───────── 天空画画：三桶颜料，一支大画笔在天上刷彩虹；玩一次多一道颜色 ─────────
  place('paint', { col: ['#fff0c9', '#ffc27d', '#b98bb0'],
    draw(c, t, p, n) {
      const k = ['#ff6f61', '#ffb13b', '#ffe14d', '#5fcf86', '#4fa8f5'], m = n + 2, w = [16, 14, 12.5, 11.5][n], R = 104, end = -1.86 - n * 0.09 + sin(t * 1.3) * 0.05 + bump(p) * 1.1, cx = 4, cy = -2;
      c.lineCap = 'butt'; const mid = R - m * w / 2; c.beginPath(); c.arc(cx, cy, mid, 0, end, true); c.lineWidth = m * w + 9; c.strokeStyle = INK; c.stroke();
      for (let i = 0; i < m; i++) { c.beginPath(); c.arc(cx, cy, R - w * (i + 0.5), 0, end, true); c.lineWidth = w + 1; c.strokeStyle = k[i]; c.stroke(); }
      c.beginPath(); c.arc(cx, cy, R - 6, -0.5, clamp(end + 0.35, -1.2, -0.52), true); c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.7)'; c.stroke();
      at(c, cx + cos(end) * mid, cy + sin(end) * mid, end - 1.35, 1, () => { // 笔头压在彩虹的断口上，笔杆朝前
        const h = m * w / 2 + 5; line(c, '#5aa9ee', 9, [18, 0], [66, -4]);
        c.beginPath(); c.moveTo(18, -h * 0.72); c.quadraticCurveTo(-2, -h, -12, -h * 0.9); for (let i = 0; i < 4; i++) c.quadraticCurveTo(-21, -h * 0.9 + (i + 0.5) * h * 0.45, -10, -h * 0.9 + (i + 1) * h * 0.45); c.quadraticCurveTo(-2, h, 18, h * 0.72); c.closePath(); blob(c, k[(n + 1) % 5], 5); box(c, 15, -h * 0.8, 15, h * 1.6, 4, '#e9eef5');
      });
      puff(c, cx + R - 18, 0, 0.5, '#ffffff');
      if (n > 2) at(c, 16, -54 - bump(p) * 10, sin(t) * 0.1, 1, () => { for (let i = 0; i < 9; i++) { c.rotate(TAU / 9); c.beginPath(); c.moveTo(-6, -17); c.lineTo(0, -28); c.lineTo(6, -17); c.closePath(); c.fillStyle = '#ff9f3b'; c.fill(); } oval(c, 0, 0, 17, 17, '#ffe14d', 4); c.rotate(-TAU); face(c, 0, -2, 0.44, true); });
      for (const [x, s, f, i] of [[-74, 0.92, k[0], 0], [34, 0.86, k[4], 2], [-20, 1.1, k[2], 1]]) at(c, x, 3 - abs(sin(p * 11 + i)) * p * 16, sin(p * 14 + i) * p * 0.12, s, () => {
        box(c, -21, -36, 42, 36, 7, '#f7f9fc'); oval(c, 0, -36, 22, 8, f); c.beginPath(); c.moveTo(-20, -34); c.lineTo(-20, -20); c.arc(-14.5, -20, 5.5, PI, 0, true); c.lineTo(-9, -17); c.arc(-3, -17, 6, PI, 0); c.lineTo(3, -16); c.arc(9, -16, 6, PI, 0, true); c.quadraticCurveTo(15, -26, 20, -28); c.lineTo(20, -34); c.quadraticCurveTo(0, -24, -20, -34); c.closePath(); c.fillStyle = f; c.fill(); if (i === 1) face(c, 0, -14, 0.5, true); });
    } });

  // ───────── 盖高楼：黄色塔吊吊着一层楼，楼一次比一次高，最后盖上屋顶、亮灯 ─────────
  place('tower', { col: ['#f2cf94', '#d49a55', '#94705f'],
    draw(c, t, p, n) {
      const Y = -126, X = 14, F = ['#ff9d7a', '#8fd6c4', '#9cc4f5'], done = n > 2, fl = min(3, n + 1), H = 26, yellow = '#ffc83d';
      const floor = (x, y, f, lit) => { box(c, x - 33, y - H, 66, H, 5, f); for (const d of [-1, 0, 1]) { rr(c, x + d * 20 - 7, y - 20, 14, 13, 4); blob(c, lit ? '#fff3a0' : '#e9f7ff', 3); } };
      const roof = (x, y) => { poly(c, [[x - 42, y], [x - 22, y - 25], [x + 22, y - 25], [x + 42, y]], '#ff7a5c'); face(c, x, y - 14, 0.5, true); };
      const mast = -68; // 塔吊
      for (const x of [mast - 10, mast + 10]) line(c, yellow, 5, [x, 0], [x, Y]); stroke(c, INK, 4, [[mast - 9, -8], [mast + 9, -30], [mast - 9, -52], [mast + 9, -74], [mast - 9, -96]]);
      line(c, yellow, 4, [mast, Y - 20], [mast - 30, Y]); line(c, yellow, 4, [mast, Y - 20], [30, Y]); line(c, yellow, 8, [mast - 34, Y], [54, Y]); box(c, mast - 42, Y - 5, 20, 22, 4, '#8b95a8'); box(c, mast - 17, Y - 6, 34, 28, 7, '#ff9447'); rr(c, mast - 9, Y + 1, 20, 13, 4); blob(c, '#c9f0ff', 3);
      box(c, X - 42, -5, 84, 11, 4, '#b9c2cf');
      for (let i = 0; i < fl; i++) at(c, sin(p * 17 - i * 0.7) * p * 4 * i, 0, 0, 1, () => floor(X, -5 - i * H, F[i], done || (i + 1) * 0.25 < p));
      if (done) roof(X, -5 - 3 * H + sin(p * 14) * p * -6);
      const lx = X + 4 + sin(t * 1.2) * 5, top = -5 - fl * H, y0 = done ? Y + 18 : min(top - 10, -5 - fl * H - 14 - (fl < 3 ? 12 : -4)) + sin(t * 1.2) * 2 + bump(p) * 7; // 吊着的下一层
      if (!done) { const hh = fl < 3 ? H : 25, r = fl < 3 ? 28 : 18; stroke(c, INK, 4, [[lx, Y + 4], [lx, y0 - hh - 9]]); stroke(c, INK, 4, [[lx - r, y0 - hh], [lx, y0 - hh - 10], [lx + r, y0 - hh]]); if (fl < 3) floor(lx, y0, F[fl], false); else roof(lx, y0); }
      else { stroke(c, INK, 4, [[48, Y + 4], [48, Y + 13]]); oval(c, 48, Y + 17, 5, 5, yellow, 4); }
      at(c, 78, 4 - abs(sin(p * 10)) * p * 18, 0, 1, () => { poly(c, [[-13, 0], [-4, -30], [4, -30], [13, 0]], '#ff8a4c'); poly(c, [[-10, -10], [-7, -19], [7, -19], [10, -10]], '#fff', 0); box(c, -18, -3, 36, 7, 3, '#ff8a4c', 4); });
    } });

  // ───────── 追风筝：一只笑眯眯的大风筝拽着线轴，尾巴飘呀飘；越玩天上的风筝越多 ─────────
  const kite = (c, x, y, a, s, [f, g], smile) => at(c, x, y, a, s, () => { patch(c, () => { c.beginPath(); c.moveTo(0, -46); c.lineTo(36, -8); c.lineTo(0, 46); c.lineTo(-36, -8); c.closePath(); }, f, () => { c.fillStyle = g; c.fillRect(0, -50, 40, 42); c.fillRect(-40, -8, 40, 60); }, s < 0.8 ? 7 : 5); if (smile) { c.beginPath(); c.arc(0, -8, 19, 0, TAU); blob(c, '#fffaf0', 4); face(c, 0, -11, 0.55, true); } });
  place('chase', { col: ['#c8ee7f', '#8cc84a', '#b07d52'],
    draw(c, t, p, n) {
      const a = p * TAU, kx = -26 + sin(t * 1.1) * 5 + sin(a) * 24, ky = -92 + sin(t * 1.7) * 4 + (1 - cos(a)) * 16, tilt = -0.3 + sin(t * 1.3) * 0.08 - a, px = 44, py = -20;
      c.lineCap = 'round'; c.lineWidth = 5; for (let i = 0; i < 2; i++) { const k = (t * 0.35 + i * 0.5) % 1, x = -100 + k * 120, y = -22 - i * 44; c.strokeStyle = `rgba(255,255,255,${bump(k) * 0.95})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 28, y); c.arc(x + 28, y - 8, 8, PI / 2, -PI * 0.7, true); c.stroke(); }
      c.beginPath(); c.moveTo(-14, 2); c.bezierCurveTo(4, -22, 84, -22, 94, 2); c.fillStyle = '#a9dc62'; c.fill(); c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
      [[-84, -44, 0.42, ['#6cc5ea', '#fff3d2']], [38, -72, 0.44, ['#ffd25e', '#ff9a6b']], [-88, -112, 0.4, ['#a99af0', '#ffe9a0']]].slice(0, n).forEach(([x, y, s, f], i) => { const u = x + sin(t * 1.4 + i * 2) * 4, v = y + sin(t * 1.9 + i) * 4 - bump(p) * 12; stroke(c, INK, 2.5, [[u, v + 18 * s * 2], [u + 6, v + 34], [u - 2, v + 44]]); kite(c, u, v, 0.25 + sin(t * 1.5 + i) * 0.12 + a, s, f); });
      c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px - 26, py - 6, kx + 4, ky); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      const bx = kx - sin(tilt) * 46, by = ky + cos(tilt) * 46, tail = Array.from({ length: 9 }, (_, i) => [bx - i * 5.5 - (i > 3 ? (i - 3) * 2 : 0), by + i * 3.2 + sin(t * 5 - i * 0.9 + p * 9) * i * 1.3]); // 尾巴带三个蝴蝶结
      line(c, '#fff3d2', 3, ...tail); [3, 5, 7].forEach((i, j) => { const [x, y] = tail[i]; poly(c, [[x, y], [x - 8, y - 9], [x + 1, y - 11], [x - 1, y + 11], [x + 9, y + 9]], ['#ffd25e', '#6cc5ea', '#7fd6a4'][j], 3.5); });
      kite(c, kx, ky, tilt, 1.06, ['#ff6f55', '#ffc63d'], true);
      at(c, px, 0, sin(p * 16) * p * 0.2, 1, () => { box(c, -13, -34, 26, 30, 3, '#fff3d2'); stroke(c, '#d9b98a', 3, [[-11, -26], [11, -23]]); stroke(c, '#d9b98a', 3, [[-11, -18], [11, -15]]); box(c, -21, -40, 42, 10, 5, '#d98f4f'); box(c, -21, -8, 42, 11, 5, '#d98f4f'); });
    } });

  // ───────── 小小消防员：红消防车伸长梯子，请小火苗喝水；越玩水里越有彩虹，花越多 ─────────
  place('fire', { col: ['#e9e2d6', '#bfae9c', '#9c5f52'],
    draw(c, t, p, n) {
      const wet = bump(min(1, p * 1.2)), fx = 72, z = [0.86, 0.8, 0.72, 0.64][n], w = 11 + wet * 9, jig = sin(t * 13) * 1.5, tip = [-2, -92];
      const jet = (off, fan = 0) => { c.beginPath(); c.moveTo(tip[0], tip[1] + off); c.quadraticCurveTo(54 + fan * 0.5, -112 + off - fan * 1.5, fx - 4 + jig + fan, -34 + off * 0.4); };
      c.lineCap = 'round';
      if (n > 1) ['#ff7a6b', '#ffd24d', '#6fcf8e'].slice(0, n).reverse().forEach((f, i) => { jet(-3, 6 + (n - i) * 7); c.strokeStyle = f; c.lineWidth = 7; c.stroke(); });
      jet(0); c.strokeStyle = INK; c.lineWidth = w + 7; c.stroke(); jet(0); c.strokeStyle = '#56c3f2'; c.lineWidth = w; c.stroke(); jet(-w * 0.2); c.strokeStyle = '#d9f6ff'; c.lineWidth = w * 0.3; c.setLineDash([12, 14]); c.lineDashOffset = -t * 90; c.stroke(); c.setLineDash([]);
      at(c, fx, 4 - abs(sin(t * 4)) * 3 - wet * 8, 0, z * (1 + sin(t * 9) * 0.02), () => { // 小火苗：喝饱水变成蓝蓝的
        const s = sin(t * 9) * 4, f = (k, col, lw) => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-42 * k, 0, -42 * k, -38 * k, -22 * k, -54 * k); c.quadraticCurveTo(-18 * k, -44 * k, -12 * k, -42 * k); c.quadraticCurveTo(-16 * k, -68 * k, 5 * k + s, -88 * k); c.quadraticCurveTo(8 * k, -66 * k, 19 * k, -50 * k); c.quadraticCurveTo(24 * k, -54 * k, 25 * k, -62 * k); c.bezierCurveTo(44 * k, -36 * k, 40 * k, 0, 0, 0); c.closePath(); blob(c, col, lw); };
        const b = wet > 0.45; f(1, b ? '#8fd0f0' : '#ff7a2e', 6); f(0.68, b ? '#d2f0fc' : '#ffcf3f', 0); face(c, 0, -24, 0.72, b || n > 0); });
      for (let i = 0; i < 3 + n; i++) { const k = (t * 1.6 + i / (3 + n)) % 1, d = i % 2 ? 1 : -1; c.fillStyle = '#8fdcfa'; c.beginPath(); c.arc(fx + d * k * 28, -36 - sin(k * PI) * 18 + k * 30, 4.5 * (1 - k * 0.5), 0, TAU); c.fill(); }
      // 消防车，脸朝着火苗
      at(c, 0, -abs(sin(p * 18)) * p * 5, 0, 1, () => {
        line(c, '#dfe6ee', 4, [-84, -50], [-8, -100]); line(c, '#dfe6ee', 4, [-76, -38], [0, -88]); for (let i = 1; i < 6; i++) { const k = i / 6; stroke(c, INK, 4, [[-84 + 76 * k, -50 - 50 * k], [-76 + 76 * k, -38 - 50 * k]]); }
        at(c, -4, -94, -0.35, 1, () => box(c, -9, -9, 22, 18, 5, '#ffd24d'));
        box(c, -100, -46, 90, 40, 8, '#ea4b3a'); c.beginPath(); c.moveTo(-26, -6); c.lineTo(-26, -58); c.quadraticCurveTo(-26, -66, -18, -66); c.lineTo(4, -66); c.quadraticCurveTo(12, -66, 16, -56); c.lineTo(26, -32); c.quadraticCurveTo(30, -28, 30, -20); c.lineTo(30, -6); c.closePath(); blob(c, '#f25a45', 5);
        c.fillStyle = '#fff3d2'; c.fillRect(-97, -25, 68, 9); c.beginPath(); c.moveTo(-16, -34); c.lineTo(-16, -56); c.lineTo(3, -56); c.lineTo(14, -34); c.closePath(); blob(c, '#c9f0ff', 4); oval(c, 25, -17, 5, 6, '#ffe45e', 3.5);
        const on = sin(t * (6 + p * 14)) > 0; c.beginPath(); c.arc(-9, -67, 9, PI, 0); c.closePath(); blob(c, on ? '#4fb3ff' : '#cfeaff', 4);
        oval(c, -48, -50, 13, 13, '#ffd24d', 4); oval(c, -48, -50, 5, 5, '#c98a3b', 3);
        for (const x of [-72, 2]) { oval(c, x, -4, 15, 15, '#4a4f5e'); oval(c, x, -4, 6, 6, '#e8edf4', 3); } });
      for (let i = 0; i < n; i++) { flower(c, [44, 98, 26][i], [6, 2, 9][i], 1.15, ['#fff', '#ffd84d', '#ff8f7a'][i]); }
    } });

  // ───────── 修音乐钟：圆圆的大钟面戴着尖屋顶，齿轮在两边转；越玩齿轮越多，小鸟出来报时、飘音符 ─────────
  const cog = (c, x, y, r, a, f, k = 8) => at(c, x, y, a, 1, () => { c.beginPath(); for (let i = 0; i < k; i++) { const q = i * TAU / k, d = TAU / k; for (const [e, h] of [[-0.3, 0.8], [-0.2, 1.08], [0.2, 1.08], [0.3, 0.8]]) c.lineTo(cos(q + d * e) * r * h, sin(q + d * e) * r * h); } c.closePath(); blob(c, f, 5); oval(c, 0, 0, r * 0.32, r * 0.32, '#fff3d2', 4); });
  const note = (c, x, y, s, f) => at(c, x, y, 0, s, () => { stroke(c, INK, 9, [[5, 0], [5, -24], [17, -19]]); oval(c, 0, 0, 8, 6.5, f, 4, -0.3); stroke(c, f, 4, [[5, 0], [5, -24], [17, -19]]); });
  place('clock', { col: ['#d3dc8c', '#9aac4d', '#8a5b45'],
    draw(c, t, p, n) {
      const X = -10, Y = -70, spin = t * 0.7 + p * p * -9;
      if (n > 0) cog(c, 56, -28, 26, -spin * 1.1, '#f0a03c', 9); if (n > 2) cog(c, 40, -100, 15, spin * 1.7, '#5fc0b0', 7);
      cog(c, -68, -24, 24, spin * 1.2 + 0.3, '#5fc0b0', 8); if (n > 1) cog(c, -72, -72, 17, -spin * 1.6, '#ffd25e', 7);
      poly(c, [[X - 38, 3], [X - 32, -58], [X + 32, -58], [X + 38, 3]], '#c57b41'); stroke(c, '#a8602f', 5, [[X - 31, -34], [X + 31, -34]]);
      c.beginPath(); c.moveTo(X - 46, -84); c.quadraticCurveTo(X - 18, -108, X, -146); c.quadraticCurveTo(X + 18, -108, X + 46, -84); c.closePath(); blob(c, '#3f9a8c', 5); oval(c, X, -147, 7, 7, '#ffd25e', 4);
      at(c, X, Y, sin(p * 20) * p * 0.09, 1, () => {
        oval(c, 0, 0, 43, 43, '#ffb545'); oval(c, 0, 0, 33, 33, '#fffaf0', 4); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.fillStyle = i % 3 ? '#d8b98c' : '#e0634a'; c.beginPath(); c.arc(sin(a) * 27, -cos(a) * 27, i % 3 ? 2 : 3.6, 0, TAU); c.fill(); }
        face(c, 0, 9, 0.56, true); at(c, 0, 0, t * 0.8 + p * p * -22, 1, () => stroke(c, INK, 5, [[0, 0], [0, -22]])); at(c, 0, 0, 1.9 + t * 0.07 - p * p * 4, 1, () => stroke(c, '#e0634a', 6, [[0, 0], [0, -14]])); oval(c, 0, 0, 3.5, 3.5, INK, 0); });
      // 小门：平时关着，点到时小鸟探头；全修好就一直在外面唱歌
      const out = max(bump(min(1, p * 1.1)), n > 2 ? 0.75 + sin(t * 3) * 0.25 : 0);
      box(c, X - 15, -26, 30, 30, 9, out > 0.05 ? '#5b3a2c' : '#ffd9a0'); if (out > 0.05) { at(c, X + out * 7, -9 - out * 5, sin(t * 6) * 0.08, 0.36 + out * 0.12, () => CP.art.bird(c, 0, 0, 1, { color: '#6cc5ea', happy: true, flap: false })); poly(c, [[X - 15, 3], [X - 15, -25], [X - 26, -20], [X - 26, 7]], '#ffd9a0', 4); } else { stroke(c, '#c98a4b', 3, [[X, -22], [X, 0]]); oval(c, X + 6, -11, 2.4, 2.4, '#e0634a', 0); }
      const m = n > 1 ? n : p > 0 ? 2 : 0; for (let i = 0; i < m; i++) { const k = (t * 0.3 + i / m) % 1; c.globalAlpha = min(1, bump(k) * 2); note(c, X + [52, -46, 26][i] + sin(k * 7 + i) * 7, -104 - k * 46, 0.75, ['#ff8a5c', '#5fa8f5', '#ffd25e'][i]); } c.globalAlpha = 1;
    } });

  // ───────── 扫雪寻宝：圆鼓鼓的大雪堆插着红雪铲，皮球露出半个头；越玩挖出来的玩具越多，最后是宝箱 ─────────
  place('snow', { col: ['#ffffff', '#b9dcf2', '#7ba6c9'],
    draw(c, t, p, n) {
      const up = i => abs(sin(p * 9 + i)) * p * 22;
      for (const [y, w] of [[-26, 28], [-50, 23], [-72, 17]]) { poly(c, [[-74 - w, y], [-74, y - 36], [-74 + w, y]], '#4fae8f'); c.beginPath(); c.moveTo(-74, y - 36); c.lineTo(-74 + w * 0.5, y - 18); c.quadraticCurveTo(-74 + w * 0.2, y - 12, -74, y - 18); c.quadraticCurveTo(-74 - w * 0.2, y - 12, -74 - w * 0.5, y - 18); c.closePath(); c.fillStyle = '#fff'; c.fill(); }
      at(c, 44, -46, 0.3 + sin(p * 15) * p * 0.18, 1, () => { line(c, '#e8b070', 8, [0, 0], [0, -66]); line(c, '#e0453a', 9, [-12, -70], [12, -70]); box(c, -20, -16, 40, 40, 8, '#e0453a'); stroke(c, '#ff8a78', 4, [[-10, -8], [-10, 6]]); });
      at(c, -14, -64 - up(0) - (n ? 5 : 0), sin(t * 1.4) * 0.12 + p * 5, 1, () => { patch(c, () => { c.beginPath(); c.arc(0, 0, 25, 0, TAU); }, '#ffd84d', () => { c.fillStyle = '#ff6f55'; c.beginPath(); c.ellipse(-15, 0, 9, 27, 0, 0, TAU); c.fill(); c.fillStyle = '#4fa8f5'; c.beginPath(); c.ellipse(15, 0, 9, 27, 0, 0, TAU); c.fill(); }); });
      if (n > 1) at(c, 16, -56 - up(2), 0.35 + sin(t * 1.7) * 0.06, 1, () => { box(c, -15, -20, 30, 34, 4, '#a58bea', 4.5); c.fillStyle = '#ffe14d'; c.fillRect(-4, -18, 8, 32); oval(c, -7, -25, 8, 5, '#ffe14d', 3.5, 0.4); oval(c, 7, -25, 8, 5, '#ffe14d', 3.5, -0.4); });
      c.beginPath(); c.moveTo(-92, 4); c.bezierCurveTo(-94, -28, -66, -36, -52, -34); c.bezierCurveTo(-44, -62, 6, -66, 18, -42); c.bezierCurveTo(38, -54, 62, -44, 64, -26); c.bezierCurveTo(88, -28, 98, -10, 94, 4); c.quadraticCurveTo(0, 16, -92, 4); c.closePath(); blob(c, '#fbfeff', 5);
      c.lineCap = 'round'; c.lineWidth = 6; c.strokeStyle = '#cfe6f6'; c.beginPath(); c.moveTo(-78, -4); c.quadraticCurveTo(-40, 6, -6, 2); c.moveTo(54, -4); c.quadraticCurveTo(70, 1, 82, -4); c.stroke();
      if (n > 0) at(c, 74, -24 - up(1), 2.35, 0.9, () => { c.beginPath(); c.moveTo(-6, 5); c.lineTo(-6, -6); c.lineTo(-28, -17); c.lineTo(-28, 16); c.closePath(); blob(c, '#ffb52e', 4.5); line(c, '#ffd84d', 6, [-4, 0], [18, 0]); oval(c, -28, 0, 5, 17, '#fff0b0', 4); }); // 小喇叭
      if (n > 2) at(c, 24, 0 - up(3) * 0.4, 0, 1, () => { const o = 0.35 + abs(sin(t * 1.5)) * 0.12 + p * 0.5; poly(c, [[-24, -20], [24, -20], [21, 3], [-21, 3]], '#b8743a'); star(c, 0, -23 - o * 8, 11, '#ffe14d', 3.5); at(c, -24, -20, -o, 1, () => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(2, -17, 24, -17); c.quadraticCurveTo(46, -17, 48, 0); c.closePath(); blob(c, '#d08a48', 5); }); box(c, -5, -21, 10, 12, 3, '#ffd84d', 3.5); });
      else face(c, 2, -18, 0.85, p > 0 || n > 0);
      for (let i = 0; i < 2 + n; i++) { const q = max(0, sin(t * 2.4 + i * 1.7)); if (q > 0.35) star(c, [-38, 34, -12, 74, -92][i], [-46, -62, -98, -36, -50][i], 9 * q, '#ffe88a', 2.5, t); }
      if (p) for (let i = 0; i < 6; i++) { const k = 1 - p, a = PI * (1.1 + i * 0.16); c.fillStyle = `rgba(255,255,255,${p})`; c.beginPath(); c.arc(-4 + cos(a) * (30 + k * 60), -40 + sin(a) * (20 + k * 60) + k * k * 40, 6, 0, TAU); c.fill(); }
    } });

  // ───────── 影子配对：晚上的小戏台，台上摆着彩色东西，幕布上是它的黑影子；幕布一合一开就换一个 ─────────
  const PROPS = [ // f(颜色) 影子时全是一个颜色
    (c, f) => { f('#fff3d2', () => { c.beginPath(); c.moveTo(3, -38); c.lineTo(3, -8); c.lineTo(27, -8); c.closePath(); }); f('#ffd25e', () => { c.beginPath(); c.moveTo(-4, -32); c.lineTo(-4, -8); c.lineTo(-22, -8); c.closePath(); }); f('#ff7a5c', () => { c.beginPath(); c.moveTo(-29, -4); c.lineTo(29, -4); c.quadraticCurveTo(24, 16, 10, 16); c.lineTo(-12, 16); c.quadraticCurveTo(-25, 16, -29, -4); c.closePath(); }); },
    (c, f) => { f('#d98f4f', () => { c.beginPath(); c.moveTo(-3.5, -14); c.lineTo(-3.5, 10); c.quadraticCurveTo(-3.5, 14, -7, 14); c.quadraticCurveTo(-10, 14, -10, 9); c.lineTo(-16, 9); c.quadraticCurveTo(-16, 20, -7, 20); c.quadraticCurveTo(3.5, 20, 3.5, 10); c.lineTo(3.5, -14); c.closePath(); }); f('#ff8a4c', () => { c.beginPath(); c.arc(0, -10, 29, PI, 0); for (let i = 0; i < 3; i++) c.quadraticCurveTo(19.3 - i * 19.3, -20, 9.7 - i * 19.3, -10); c.closePath(); }); },
    (c, f) => { f('#ffc63d', () => { rr(c, -4, -4, 8, 24, 2); }); f('#ffc63d', () => rr(c, 0, 8, 14, 9, 2)); f('#ffc63d', () => { c.beginPath(); c.arc(0, -16, 17, 0, TAU); c.moveTo(6, -16); c.arc(0, -16, 6, 0, TAU, true); }); },
    (c, f) => { f('#ff9447', () => { c.beginPath(); c.arc(0, 0, 21, 0, TAU); }); for (const d of [-1, 1]) f('#ff9447', () => { c.beginPath(); c.moveTo(d * 4, -17); c.lineTo(d * 17, -36); c.lineTo(d * 21, -6); c.closePath(); }); }
  ];
  let turned = 0, last = 0; // 点一下幕布合上，再打开就换下一个
  place('shadow', { col: ['#7fb6a6', '#437f80', '#3d4f74'],
    draw(c, t, p, n) {
      if (last >= 0.5 && p > 0 && p < 0.5) turned++; last = p;
      const round = t / 5, i = floorMod(Math.floor(round + 0.5) + turned, min(4, 2 + n)), edge = abs(round % 1 - 0.5) * 5, shut = max(clamp(1 - edge / 0.55, 0, 1), bump(p)), dark = '#3a4468';
      box(c, -86, -12, 172, 18, 5, '#b9703f');
      patch(c, () => rr(c, -76, -108, 152, 98, 8), '#ffedb4', () => { c.fillStyle = '#fff9df'; c.beginPath(); c.arc(8, -56, 40, 0, TAU); c.fill(); });
      const solid = (_, path) => { path(); c.fillStyle = c.strokeStyle = dark; c.fill(); c.lineWidth = 4; c.lineJoin = 'round'; c.stroke(); };
      at(c, 16, -48, sin(t * 2) * 0.07, 1.15, () => PROPS[i](c, solid));
      for (const d of [-1, 1]) patch(c, () => { const w = 26 + shut * 51; c.beginPath(); c.moveTo(d * 77, -108); c.lineTo(d * (77 - w), -108); c.quadraticCurveTo(d * (77 - w * (0.86 + shut * 0.14)), -60, d * (77 - w * (0.6 + shut * 0.4)), -44); c.quadraticCurveTo(d * (77 - w * (1 - (1 - shut) * 0.2)), -26, d * (77 - w * 0.95), -10); c.lineTo(d * 77, -10); c.closePath(); }, '#3fa3a0', () => { c.strokeStyle = '#2c7c80'; c.lineWidth = 5; for (let q = 1; q < 4; q++) { const x = d * (77 - (26 + shut * 51) * q / 3.6); c.beginPath(); c.moveTo(x, -108); c.lineTo(x, -8); c.stroke(); } });
      at(c, -34, -9 - shut * 3, sin(t * 2) * 0.07, 0.8, () => { if (shut < 0.55) PROPS[i](c, (f, path) => { path(); blob(c, f, 6); }); }); // 台上的真东西
      c.beginPath(); c.moveTo(-88, -120); c.lineTo(88, -120); for (let q = 0; q < 6; q++) { const x = 88 - q * 29.33; c.quadraticCurveTo(x - 2, -92, x - 14.67, -92); c.quadraticCurveTo(x - 27, -92, x - 29.33, -120); } c.closePath(); blob(c, '#2f8488', 5);
      box(c, -94, -128, 188, 13, 6, '#c98a4b'); for (let q = 0; q < 6; q++) { c.beginPath(); c.arc(-73 + q * 29.3, -101, 5, 0, TAU); const lit = n > 2 || q % 3 < n || sin(t * 5 + q) * p > 0.2; blob(c, lit ? sin(t * 4 + q * 2) > -0.4 ? '#fff08a' : '#ffc63d' : '#d9cfae', 3.5); }
      at(c, 0, -134 - bump(p) * 6, sin(t * 0.9) * 0.08, 1, () => { c.beginPath(); c.arc(0, 0, 19, 0.5, 5.0); c.bezierCurveTo(-8, -10, -4, 9, 16.6, 9.1); c.closePath(); blob(c, '#ffe27a', 5); });
      if (n > 1) star(c, -56, -139 + sin(t * 2) * 2, 9, '#ffe88a', 3.5); if (n > 2) star(c, 52, -140 - sin(t * 2) * 2, 9, '#ffe88a', 3.5);
    } });
  function floorMod(a, b) { return ((a % b) + b) % b; }

  // ───────── 云海护航：小兔的金色邮艇停在岛上，头顶一面大盾牌，雨滴叮叮弹开；越玩盾牌越多 ─────────
  const shield = (c, x, y, s) => at(c, x, y, 0, s, () => { for (const [k, f, w] of [[1, '#ffd258', 5], [0.74, '#2a7bd0', 0]]) { c.beginPath(); c.moveTo(0, -34 * k); c.quadraticCurveTo(16 * k, -24 * k, 32 * k, -25 * k); c.quadraticCurveTo(34 * k, 18 * k, 0, 35 * k); c.quadraticCurveTo(-34 * k, 18 * k, -32 * k, -25 * k); c.quadraticCurveTo(-16 * k, -24 * k, 0, -34 * k); c.closePath(); blob(c, f, w); } star(c, 0, 0, 14, '#ffe45e', 0); });
  const drop = (c, x, y, s) => { c.beginPath(); c.moveTo(x, y - 17 * s); c.bezierCurveTo(x + 24 * s, y + 14 * s, x - 24 * s, y + 14 * s, x, y - 17 * s); blob(c, '#4fc0fb', 3.5); };
  place('escort', { col: ['#c4f0dc', '#72c6ac', '#6d83b4'],
    draw(c, t, p, n) {
      const y = -47 + sin(t * 1.5) * 3 - bump(p) * 8, S = [[-4, 0.92], [-58, 0.6], [48, 0.6]].slice(0, max(1, n));
      for (const x of [-58, 52]) { stroke(c, INK, 3.5, [[x * 0.7, y + 20], [x, -4]]); box(c, x - 6, -12, 12, 16, 4, '#e6b06a', 4); }
      at(c, -84, y, 0, 1, () => { for (const d of [-1, 1]) { const h = 22 * abs(sin(t * 9)) + 3; oval(c, -6, d * h * 0.75, 7, h * 0.75, '#ff9358', 4); } }); // 尾桨
      poly(c, [[-84, y - 5], [-60, y - 30], [-48, y - 14], [-48, y + 14], [-60, y + 28], [-84, y + 5]], '#ff9358');
      box(c, -36, y + 14, 68, 24, 11, '#ff9358'); for (const x of [-18, 0, 18]) { rr(c, x - 9, y + 23, 13, 9, 4); c.fillStyle = '#c9f0ff'; c.fill(); }
      patch(c, () => { c.beginPath(); c.ellipse(0, y, 78, 31, 0, 0, TAU); }, '#ffc94f', () => { c.fillStyle = '#ffe595'; c.fillRect(-90, y - 40, 180, 25); c.fillStyle = '#fff7e3'; c.fillRect(-90, y - 7, 180, 13); });
      at(c, 32, y - 2, 0, 1, () => { oval(c, 0, 0, 21, 21, '#9fe2f7', 5); c.save(); c.beginPath(); c.arc(0, 0, 18.5, 0, TAU); c.clip(); for (const d of [-1, 1]) oval(c, d * 6, -9, 4.5, 12, '#fffaf0', 3.5, d * 0.15 + sin(t * 3) * 0.05); oval(c, 0, 9, 14, 13, '#fffaf0', 3.5); face(c, 0, 5, 0.4, true); c.restore(); }); // 小兔
      at(c, -30, y, -0.08, 1, () => { box(c, -17, -12, 34, 24, 4, '#fffcef', 4); stroke(c, '#e0634a', 3.5, [[-14, -9], [0, 3], [14, -9]]); });
      S.forEach(([x, s], i) => { const top = y - (i ? 52 : 62) - 4, k = (t * 0.75 + i * 0.37) % 1, hit = k > 0.55 ? bump((k - 0.55) / 0.2) : 0; // 雨滴落下来，碰到盾牌弹成两滴
        if (k < 0.55) drop(c, x, top - 42 - (0.55 - k) * 62, i ? 0.8 : 1.15); else { const q = (k - 0.55) / 0.45; for (const d of [-1, 1]) drop(c, x + d * (8 + q * 32), top - 34 * s - 8 - sin(q * PI * 0.9) * 20 + q * q * 14, (i ? 0.6 : 0.8) * (1 - q * 0.35)); }
        shield(c, x, top + hit * 4 - bump(p) * 12, s * (1 + p * 0.12 + hit * 0.05)); });
    } });

  // ───────── 追踪小偷：蓝顶小哨所闪着灯，门口一把大放大镜照着脚印；小偷抱着星星在屋后探头，点到就被网兜住 ─────────
  place('thief', { col: ['#a9c2ea', '#5f82c4', '#4c5a8c'],
    draw(c, t, p, n) {
      const peek = max(0, sin(t * 0.9)) * 12 + 2, net = bump(min(1, p * 1.05)), hx = -72 - peek * 0.7 - net * 6, hy = -50 + sin(t * 5) * 1.5;
      at(c, hx, hy, -0.12 + sin(p * 26) * p * 0.12, 1, () => { // 小偷：毛线帽、黑眼罩、条纹衣
        patch(c, () => rr(c, -20, 14, 42, 42, 12), '#f7f4ea', () => { c.fillStyle = '#4c6a86'; for (const y of [20, 32, 44]) c.fillRect(-24, y, 50, 6); });
        oval(c, 0, 2, 23, 21, '#f3c79c'); rr(c, -23, -7, 46, 14, 7); c.fillStyle = '#2f3a52'; c.fill(); for (const d of [-1, 1]) { oval(c, d * 9, 0, 5.5, 5.5, '#fff', 0); oval(c, d * 9 - (p ? sin(t * 20) * 2 : 2), 0, 2.6, 2.8, '#22304d', 0); }
        c.beginPath(); if (p) c.ellipse(0, 14, 4, 4.5, 0, 0, TAU); else c.arc(-1, 9, 7, 0.3, PI - 0.5); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
        c.beginPath(); c.moveTo(-23, -6); c.quadraticCurveTo(-22, -29, 0, -29); c.quadraticCurveTo(22, -29, 23, -6); c.closePath(); blob(c, '#5c7d9c', 5); box(c, -25, -12, 50, 9, 4, '#8fb0c8', 4); oval(c, 0, -31, 6, 6, '#ffd84d', 4); star(c, -12, 30, 14, '#ffe14d', 4, sin(t * 3) * 0.15); });
      if (net > 0.02) at(c, hx - 2, hy + 4, 0, 1, () => { const R = 14 + net * 30; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fillStyle = 'rgba(200,240,255,.18)'; c.fill(); c.save(); c.clip(); c.beginPath(); for (let i = -1; i < 2; i++) { const q = i * R * 0.95; c.moveTo(q - R, -R); c.lineTo(q + R, R); c.moveTo(q + R, -R); c.lineTo(q - R, R); } c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.stroke(); c.restore(); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.strokeStyle = INK; c.lineWidth = 11; c.stroke(); c.strokeStyle = '#ffd84d'; c.lineWidth = 5; c.stroke(); });
      box(c, -54, -66, 100, 70, 7, '#fbfcff'); c.fillStyle = '#4a86dc'; c.fillRect(-51.5, -22, 95, 9);
      poly(c, [[-68, -62], [-48, -100], [40, -100], [60, -62]], '#2f6bc4'); star(c, -4, -81, 14, '#ffd84d', 4);
      const on = sin(t * (5 + p * 14)) > 0; box(c, -28, -108, 48, 10, 4, '#e9eef7', 4.5); for (const [x, a, b, l] of [[-15, '#ff5f4f', '#ffc2ba', on], [7, '#3f9bff', '#c5e2ff', !on]]) { if (l) { c.fillStyle = b + 'aa'; c.beginPath(); c.arc(x, -115, 21 + p * 8, 0, TAU); c.fill(); } c.beginPath(); c.moveTo(x - 10, -108); c.arc(x, -114, 10, PI, 0); c.lineTo(x + 10, -108); c.closePath(); blob(c, l ? a : b, 4.5); }
      box(c, -44, -53, 26, 24, 6, '#ffe58a', 4.5); stroke(c, INK, 3.5, [[-31, -52], [-31, -30]]); box(c, -8, -42, 34, 46, 9, '#4a86dc'); oval(c, 18, -18, 3, 3, '#ffd84d', 0);
      for (let i = 0; i < n; i++) { const x = [-54, 47, 16][i], y = [-114, -114, -134][i]; star(c, x, y + sin(t * 3 + i * 2) * 3 - bump(p) * 10, 13, '#ffe14d', 4, sin(t * 2 + i) * 0.2); } // 找回来的星星灯
      at(c, 66, -26, 0.5 + sin(t * 1.4) * 0.05 + sin(p * 12) * p * 0.3, 1, () => { line(c, '#ff9447', 10, [0, 22], [0, 44]); oval(c, 0, 0, 27, 27, '#ffd258'); oval(c, 0, 0, 19, 19, '#d6f4ff', 4); c.fillStyle = '#7a5a4a'; c.beginPath(); c.ellipse(-1, -4, 6, 8.5, 0.1, 0, TAU); c.ellipse(0, 9.5, 4.5, 3.6, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 13, 3.4, 4.5); c.stroke(); });
    } });

  // ───────── 一起出动：四位主角排成一排，一起把大星星灯拉上天；越玩灯圈越亮、光芒越多 ─────────
  const CREW = ['anan', 'paopao', 'dali', 'jifeng'], ROPE = ['#ff7a4d', '#ffcf3d', '#4fbf8f', '#4f86f0'];
  place('team', { col: ['#ffe49a', '#f2ae4c', '#7c6cb8'],
    draw(c, t, p, n) {
      const y = -92 + sin(t * 1.4) * 3 - bump(p) * 14, X = i => -56 + i * 41;
      if (n) at(c, 0, y, t * 0.15 + p, 1, () => { c.fillStyle = `rgba(255,236,130,${0.4 + n * 0.12})`; c.beginPath(); const m = 4 + n * 2; for (let i = 0; i < m; i++) { const a = i * TAU / m; c.moveTo(0, 0); c.arc(0, 0, 60 + n * 4, a - 0.13, a + 0.13); c.closePath(); } c.fill(); });
      CREW.forEach((_, i) => line(c, ROPE[i], 5, [X(i), -24], [(i - 1.5) * 17, y + 32 - abs(i - 1.5) * 4]));
      oval(c, 0, y, 44, 44, '#ffb93f'); oval(c, 0, y, 34, 34, '#5a62ae', 4);
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + 0.2, lit = i < n * 3 || p > i / 9; c.beginPath(); c.arc(cos(a) * 39, y + sin(a) * 39, 4, 0, TAU); c.fillStyle = lit ? '#fffbd8' : '#c9822e'; c.fill(); }
      at(c, 0, y + 1, sin(t * 1.8) * 0.08 + p * p * 6.28, 1 + sin(t * 4) * 0.02 * n + p * 0.1, () => { star(c, 0, 0, 34, '#ffe14d', 5); face(c, 0, -1, 0.58, n > 0 || p > 0); });
      CREW.forEach((id, i) => { const h = abs(sin(p * 10 + i * 0.8)) * p * 16 + max(0, sin(t * 2.4 - i * 0.9)) * 2; CP.hero.portrait(c, id, X(i), -17 - h, 20, { happy: true }); });
    } });

  // ───────── 云上烟花：一团夜色云，彩色烟花在里面开；岛上一排烟花筒，越玩开得越多越大 ─────────
  const BLOOM = [['#ff6f55', '#ffd84d'], ['#5fdcff', '#ffffff'], ['#ffc63d', '#fff3a0'], ['#8ff07a', '#fff3a0'], ['#ff9a4d', '#7fe0ff']];
  const NIGHT = [[-62, -56, 32], [-50, -92, 36], [-6, -110, 38], [42, -96, 36], [64, -58, 32], [0, -62, 48]];
  function burst(c, x, y, R, k, i, still) { // 一朵烟花：长大、停一会儿、散掉
    const e = 1 - (1 - min(1, k * 1.9)) ** 3, a = still ? 1 : clamp((1 - k) * 4, 0, 1), [f, g] = BLOOM[i % 5], m = i % 2 ? 6 : 8, r = R * 0.12 * a; if (a < 0.05) return; c.save(); c.translate(x, y); c.rotate(i * 0.4); c.lineCap = 'round';
    c.strokeStyle = f; c.lineWidth = R * 0.2 * a; c.beginPath(); for (let j = 0; j < m; j++) { const q = j * TAU / m; c.moveTo(cos(q) * R * 0.3 * e, sin(q) * R * 0.3 * e); c.lineTo(cos(q) * R * 0.82 * e, sin(q) * R * 0.82 * e); } c.stroke();
    c.fillStyle = g; c.beginPath(); for (let j = 0; j < m; j++) { const q = (j + 0.5) * TAU / m, u = cos(q) * R * 0.86 * e, v = sin(q) * R * 0.86 * e; c.moveTo(u + r, v); c.arc(u, v, r, 0, TAU); } c.moveTo(R * 0.17 * a, 0); c.arc(0, 0, R * 0.17 * a, 0, TAU); c.fill(); c.restore();
  }
  place('firework', { col: ['#a3aef0', '#6069c4', '#3f4488'],
    draw(c, t, p, n) {
      const trail = (r, f) => { c.fillStyle = f; c.beginPath(); for (const [x, y, q] of NIGHT) { c.moveTo(x + q + r, y); c.arc(x, y, q + r, 0, TAU); } c.fill(); };
      trail(3, INK); trail(-2, '#2c3570'); c.fillStyle = '#dfe6ff'; c.beginPath(); for (const [x, y] of [[-78, -66], [-32, -122], [20, -132], [70, -76], [-14, -44], [40, -46]]) { c.moveTo(x + 2, y); c.arc(x, y, 2, 0, TAU); } c.fill();
      const B = [[-6, -92, 36], [-56, -76, 25], [48, -82, 26], [10, -56, 20], [-34, -114, 17], [30, -118, 16]].slice(0, n + 3);
      B.forEach(([x, y, R], i) => { const k = (t * 0.34 + i * 0.41) % 1; burst(c, x, y, R * (1 + p * 0.2), i ? k : 0.55 + sin(t * 2) * 0.04, i, !i); });
      if (p) for (let i = 0; i < 3; i++) burst(c, -46 + i * 46, -70 - i % 2 * 34, 34, 1 - p, i + 2);
      [['#ff7a5c', -38, 0.9], ['#ffd25e', 0, 1.12], ['#4fc7b4', 38, 0.9]].forEach(([f, x, s], i) => { // 烟花筒，轮流冒火星
        const k = (t * 0.7 + i / 3) % 1, kick = abs(sin(p * 11 + i)) * p; c.fillStyle = '#ffe88a'; if (k < 0.5) { c.beginPath(); for (const d of [-1, 0, 1]) { const u = x + d * (9 + k * 26), v = -40 * s - sin(k * 2 * PI * 0.6) * 24; c.moveTo(u + 3.5, v); c.arc(u, v, 3.5, 0, TAU); } c.fill(); }
        at(c, x, 5, (i - 1) * 0.16, s, () => { c.scale(1 + kick * 0.12, 1 - kick * 0.2); patch(c, () => rr(c, -14, -40, 28, 42, 5), f, () => { c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(-16, -8); c.lineTo(16, -22); c.lineTo(16, -12); c.lineTo(-16, 2); c.closePath(); c.fill(); }); oval(c, 0, -40, 14, 5, '#5a4a5e', 4.5); }); });
    } });
})();
