// 背景里路过的风景，见 docs/extend/flight.md。颜色比前景淡、描边用灰蓝色，看着就在远处；点一下有小反应，可以反复点
(() => {
  const CP = window.CP, { sight, face, rr, TAU } = CP.kit, U = CP.util, sin = Math.sin;
  const LN = '#7189a3', WHITE = '#f7fbff', SHADE = '#d5e4f1', SUN = '#f7dc93', MINT = '#a9dccb', SKY = '#a5cdea', CORAL = '#f3b596', WOOD = '#d9b78d';
  // ───────── 小画笔 ─────────
  const ink = (c, fill, lw = 4) => { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.strokeStyle = LN; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.stroke(); } };
  const ball = (c, x, y, r, fill, lw) => { c.beginPath(); c.arc(x, y, r, 0, TAU); ink(c, fill, lw); };
  const oval = (c, x, y, rx, ry, fill, lw, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); ink(c, fill, lw); };
  const box = (c, x, y, w, h, r, fill, lw) => { rr(c, x, y, w, h, r); ink(c, fill, lw); };
  const line = (c, pts, col, lw) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
  // 一串圆合成一团云：先描边再填色，里面没有线
  const puff = (c, list, fill = WHITE, lw = 4) => { c.beginPath(); for (const [x, y, r] of list) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } if (lw) { c.strokeStyle = LN; c.lineWidth = lw * 2; c.stroke(); } c.fillStyle = fill; c.fill(); };
  const put = (c, x, y, s, rot, fn) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (s !== 1) c.scale(s, s); fn(); c.restore(); };
  const up = (t, d) => t < 0 || t > d ? 0 : sin(t / d * Math.PI); // 起来又落下
  const wrap = (a, n) => ((a % n) + n) % n;
  // 小乘客的头：半径约 20，kind 决定耳朵
  const KIND = ['bear', 'bunny', 'chick', 'cat', 'sheep'], COAT = { bear: WOOD, bunny: WHITE, chick: SUN, cat: CORAL, sheep: '#e9e2d6' };
  const ears = (c, k, col, s = 1) => { // 画在头后面
    c.save(); c.scale(s, s);
    for (const d of [-1, 1]) {
      if (k === 'bear') ball(c, d * 15, -15, 8, col, 3.5);
      if (k === 'bunny') oval(c, d * 8, -30, 6.5, 17, col, 3.5, d * 0.15);
      if (k === 'cat') { c.beginPath(); c.moveTo(d * 5, -17); c.lineTo(d * 18, -31); c.lineTo(d * 20, -6); c.closePath(); ink(c, col, 3.5); }
      if (k === 'sheep') oval(c, d * 23, -2, 9, 5.5, col, 3.5, d * 0.4);
    }
    if (k === 'chick') line(c, [-6, -29, 0, -19, 2, -31], LN, 4);
    c.restore();
  };
  const head = (c, k, happy) => {
    ears(c, k, COAT[k]); ball(c, 0, 0, 20, COAT[k], 3.5);
    if (k === 'sheep') puff(c, [[-9, -16, 8], [2, -19, 9], [11, -14, 7]], WHITE, 3);
    face(c, 0, 1, 0.56, happy);
  };
  // 从右边飘到左边：half 半个身子多宽，v 每秒走多远；a 是上次点它之后过了几秒，n 点过几下
  const drift = (g, y, half, v, more) => {
    const o = { x: g.R + half, y, a: 99, n: 0 };
    return Object.assign({
      o, things: () => [o], spot: () => o,
      tick(dt) { o.a += dt; o.x -= v * g.speed * dt; return o.x > g.L - half; },
      tap() { o.a = 0; o.n++; },
    }, more(o));
  };
  const high = g => g.fy(U.rand(165, 250)), low = g => g.H - U.rand(105, 125); // 上半部；贴着下边

  // ───────── 云朵火车：点一下拉响汽笛，车厢一节节蹦起来，换一批小乘客 ─────────
  sight('cloudtrain', { r: 125 }, g => drift(g, high(g), 250, 85, o => {
    const seat = Math.floor(U.rand(0, 5));
    const wheel = (c, x, y, r) => { ball(c, x, y, r, '#8ea6bd', 3.5); const a = -CP.time * 3; line(c, [x + Math.cos(a) * r * 0.5, y + sin(a) * r * 0.5, x - Math.cos(a) * r * 0.5, y - sin(a) * r * 0.5], WHITE, 3); };
    return {
      draw(c) {
        const t = CP.time, way = x => sin((x + o.x * 0.6) / 95) * 12;
        c.beginPath(); for (let x = -215; x <= 245; x += 20) { const y = way(x) + 40; x > -215 ? c.lineTo(o.x + x, o.y + y) : c.moveTo(o.x + x, o.y + y); } // 云做的轨道
        c.lineCap = 'round'; c.lineWidth = 11; c.strokeStyle = '#ffffff99'; c.stroke();
        for (let i = 0; i < 4; i++) { // 烟囱冒出一朵朵小云，拉汽笛时又大又圆
          const q = wrap(t * 0.45 + i / 4, 1), big = o.a < 2 ? 1.6 : 1;
          c.globalAlpha = 0.85 * (1 - q); ball(c, o.x - 143 + q * 130, o.y + way(-140) - 62 - q * 55, (7 + q * 15) * big, WHITE, 0);
        }
        c.globalAlpha = 1;
        for (let i = 2; i >= 0; i--) { // 车厢
          const x = -48 + i * 88, j = up(o.a - 0.15 - i * 0.16, 0.5), y = way(x) - j * 30, k = KIND[wrap(seat + i + (o.a > 0.3 + i * 0.16 ? o.n : o.n - 1), 5)];
          line(c, [o.x + x - 52, o.y + way(x - 52) + 22, o.x + x - 30, o.y + y + 22], LN, 5);
          put(c, o.x + x, o.y + y, 1, sin(t * 4 + i) * 0.03, () => {
            put(c, 0, -22 - j * 16 + sin(t * 3 + i * 2) * 2, 1, 0, () => head(c, k, o.a < 2.2));
            puff(c, [[-26, 6, 16], [0, 8, 18], [26, 6, 16], [-14, 18, 15], [16, 18, 15]], [WHITE, '#eef6ec', '#fdf3df'][i], 4);
            wheel(c, -18, 33, 9); wheel(c, 18, 33, 9);
          });
        }
        put(c, o.x - 135, o.y + way(-135), 1 + up(o.a, 0.4) * 0.08, 0, () => { // 车头
          box(c, -13, -52, 17, 24, 5, SUN, 4); oval(c, -4, -53, 13, 5, SUN, 4);
          box(c, 8, -50, 40, 72, 9, MINT, 4); box(c, 17, -40, 22, 22, 6, '#e9f7ff', 3.5); box(c, 2, -58, 52, 12, 6, CORAL, 4);
          box(c, -46, -30, 62, 52, 22, MINT, 4); face(c, -24, -8, 0.62, o.a < 2);
          box(c, -44, 18, 92, 12, 6, CORAL, 4); wheel(c, -24, 32, 11); wheel(c, 28, 30, 13);
        });
        if (o.a < 0.8) { c.globalAlpha = 1 - o.a / 0.8; for (const d of [-0.5, 0, 0.5]) { const a = -Math.PI / 2 + d, r = 26 + o.a * 45, X = o.x - 139, Y = o.y + way(-139) - 60; line(c, [X + Math.cos(a) * r, Y + sin(a) * r, X + Math.cos(a) * (r + 16), Y + sin(a) * (r + 16)], WHITE, 6); } c.globalAlpha = 1; }
      },
    };
  }));

  // ───────── 会变的云：点一下，扭一扭变成另一种动物 ─────────
  // 每种 12 个圆，都朝左；eye 眼睛；tube 脖子、尾巴、鼻子这种长条 [粗细, 起点, 弯处, 终点]，画成一整根
  const FORMS = [
    { eye: [-60, -26], c: [[-45, -20, 38], [25, 15, 48], [57, 22, 38], [-5, 25, 38], [-62, -58, 15], [-68, -74, 16], [-73, -91, 14], [-32, -60, 15], [-26, -76, 16], [-21, -93, 14], [99, 8, 17], [-22, 50, 19]] }, // 兔子
    { eye: [-60, -52], c: [[-50, -45, 35], [18, 22, 48], [55, 20, 40], [-22, 22, 38], [-86, -38, 14], [-101, -35, 11], [-36, -10, 28], [88, 0, 22], [104, -20, 13], [112, -34, 8], [0, 32, 38], [40, 34, 34]] }, // 鸭子
    { eye: [-64, -28], c: [[-50, -18, 42], [28, -4, 54], [62, 6, 44], [-5, 10, 40], [-90, 6, 19], [-101, 30, 15], [-105, 51, 12], [-119, 63, 10], [-8, 54, 19], [62, 54, 19], [107, -4, 10], [116, 12, 7]] }, // 大象
    { eye: [-86, -88], c: [[-82, -82, 23], [8, 12, 46], [46, 18, 40], [-28, 6, 32], [-103, -75, 14], [-70, -58, 14], [-60, -36, 14], [-42, -10, 18], [-12, 52, 18], [52, 52, 18], [80, 26, 16], [108, 12, 9]], tube: [[42, -80, -72, -66, -20, -14, 14], [30, 56, 26, 92, 34, 116, 6]] }, // 长脖子恐龙
    { eye: [-56, -32], c: [[-42, -26, 43], [22, 18, 47], [52, 22, 40], [-8, 28, 36], [-60, -42, 20], [-64, -20, 16], [-24, -42, 20], [104, -30, 9], [84, 12, 10], [102, -8, 9], [96, -50, 9], [-32, 52, 17]], tube: [[27, 66, 26, 124, 6, 98, -52]] }, // 猫
    { eye: [-96, 2], c: [[-88, 10, 27], [8, -8, 54], [42, 2, 42], [-30, 4, 40], [-64, 18, 19], [10, -22, 46], [-46, 44, 17], [54, 44, 17], [-12, -18, 44], [30, -16, 44], [88, 24, 12], [100, 30, 7]] }, // 乌龟
  ];
  sight('shapecloud', { r: 110 }, g => drift(g, high(g) + 15, 170, 75, o => {
    let now = Math.floor(U.rand(0, 6)), from = now; const order = U.shuffle([1, 2, 4])[0] === 2 ? 5 : 1; // 顺着变或倒着变，六种都会轮到
    return {
      spot: () => o,
      tap() { from = now; now = (now + order) % 6; o.a = 0; o.n++; },
      draw(c) {
        const t = CP.time, q = U.clamp(o.a / 0.6, 0, 1), e = 1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2, A = FORMS[from], B = FORMS[now], squash = up(o.a, 0.6) * 0.16;
        const at = (a, b) => a.map((v, i) => U.lerp(v, b[i], e));
        c.translate(o.x, o.y + sin(t * 1.4) * 6); c.rotate(o.a < 1.6 ? sin(o.a * 13) * 0.08 * (1.6 - o.a) : 0); c.scale(1 + squash, 1 - squash);
        const list = A.c.map((p, i) => { const r = at(p, B.c[i]); r[2] = Math.max(4, r[2] + sin(t * 2 + i) * 1.2); return r; });
        if (now === 4 && q > 0.5) for (const d of [-1, 1]) { const w = U.clamp(o.a * 4 - 1.2, 0, 1); c.beginPath(); c.moveTo(-42 + d * 8, -58); c.quadraticCurveTo(-42 + d * 30, -70 - 32 * w, -42 + d * 37, -66 - 34 * w); c.quadraticCurveTo(-42 + d * 46, -66, -42 + d * 42, -34); c.closePath(); ink(c, WHITE, 4); } // 猫的尖耳朵
        const tubes = (col, more) => { for (const [f, k] of [[A, 1 - q * 2.5], [B, q * 2.5 - 1.2]]) if (k > 0 && f.tube) for (const [w, x0, y0, x1, y1, x2, y2] of f.tube) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); c.strokeStyle = col; c.lineWidth = w * Math.min(1, k) + more; c.lineCap = 'round'; c.stroke(); } };
        tubes(LN, 8); puff(c, list, WHITE, 4); tubes(WHITE, 0);
        if (now === 4 && q > 0.6) for (const k of [-1, 0, 1]) line(c, [-26, -10 + k * 7, -6, -12 + k * 11], '#a9bccd', 3); // 胡须
        c.beginPath(); c.ellipse(28, 38, 50, 15, 0, 0, TAU); c.fillStyle = SHADE; c.fill(); // 肚子下面的影子
        if (now === 5 && q > 0.6) for (const [x, y, r] of [[8, -34, 13], [-20, -6, 11], [34, -6, 12], [6, 6, 10]]) ball(c, x, y, r, '#c9e4d8', 0); // 龟壳
        if (now === 2 && q > 0.6) { c.beginPath(); c.ellipse(-22, -20, 20, 28, 0.15, 0, TAU); ink(c, SHADE, 3.5); } // 大耳朵
        if (now === 1 && q > 0.6) { c.beginPath(); c.arc(38, 4, 24, 0.2, Math.PI - 0.1); ink(c, null, 4); }
        const [x, y] = at(A.eye, B.eye), happy = o.a < 1.8;
        c.lineCap = 'round'; c.strokeStyle = c.fillStyle = '#5b6b80'; c.lineWidth = 5; c.beginPath();
        if (happy || wrap(t, 4) < 0.15) { c.arc(x, y + 3, 6, Math.PI, 0); c.stroke(); } else { c.arc(x, y, 5.5, 0, TAU); c.fill(); }
        c.beginPath(); c.ellipse(x + 14, y + 16, 8, 5.5, 0, 0, TAU); c.fillStyle = '#f3b59688'; c.fill();
        if (o.a < 0.7) { c.globalAlpha = 1 - o.a / 0.7; for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.3, r = 95 + o.a * 90; ball(c, Math.cos(a) * r, sin(a) * r * 0.75, 11 - o.a * 9, WHITE, 0); } }
      },
    };
  }));

  // ───────── 小飞艇：后面拖着一面旗，点一下旗子翻过来换一张画 ─────────
  const PICS = [
    c => { for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + CP.time * 0.5; line(c, [Math.cos(a) * 21, sin(a) * 21, Math.cos(a) * 26, sin(a) * 26], '#e8b95a', 5); } ball(c, 0, 0, 15, SUN, 3.5); face(c, 0, -1, 0.42, true); },
    c => { c.beginPath(); c.moveTo(14, 0); c.lineTo(32, -14); c.lineTo(32, 14); c.closePath(); ink(c, CORAL, 3.5); oval(c, -4, 0, 23, 15, CORAL, 3.5); ball(c, -14, -3, 3, '#5b6b80', 0); line(c, [2, -7, 5, 0, 2, 7], WHITE, 3.5); },
    c => { line(c, [0, -6, 0, 20, 7, 24, 11, 18], LN, 4.5); c.beginPath(); c.arc(0, -2, 26, Math.PI, 0); c.quadraticCurveTo(17, -8, 9, -2); c.quadraticCurveTo(0, -8, -9, -2); c.quadraticCurveTo(-17, -8, -26, -2); ink(c, MINT, 3.5); },
    c => { c.beginPath(); c.moveTo(-14, 2); c.lineTo(0, 27); c.lineTo(14, 2); c.closePath(); ink(c, WOOD, 3.5); puff(c, [[-8, -5, 11], [8, -5, 11], [0, -14, 11]], '#cfe8f7', 3.5); ball(c, 0, -26, 4.5, CORAL, 3); },
    c => { ball(c, 0, 0, 23, '#fbe9b8', 3.5); face(c, 0, -2, 0.75, true); },
  ];
  sight('blimp', { r: 120 }, g => drift(g, high(g), 250, 78, o => {
    let pic = Math.floor(U.rand(0, 5)), old = pic;
    return {
      tap() { old = o.a > 0.35 ? pic : old; pic = (pic + 1) % 5; o.a = 0; o.n++; },
      draw(c) {
        const t = CP.time, happy = o.a < 2, turn = Math.abs(Math.cos(U.clamp(o.a / 0.7, 0, 1) * Math.PI)), wave = x => sin(t * 3 - x / 32) * 5;
        c.translate(o.x, o.y + sin(t * 1.1) * 9);
        line(c, [18, 6, 66, wave(66)], LN, 3.5);
        put(c, 0, 0, 1, 0, () => { // 旗子：翻面时上下压扁再展开
          const h = 36 * Math.max(0.06, turn); c.beginPath(); c.moveTo(66, wave(66) - h);
          for (let x = 86; x <= 206; x += 20) c.lineTo(x, wave(x) - h);
          c.lineTo(188, wave(188)); c.lineTo(206, wave(206) + h); for (let x = 186; x >= 66; x -= 20) c.lineTo(x, wave(x) + h);
          c.closePath(); ink(c, WHITE, 4);
          c.translate(126, wave(126)); c.scale(1, Math.max(0.06, turn)); PICS[o.a < 0.35 ? old : pic](c);
        });
        c.rotate(sin(t * 1.1 + 1) * 0.03 - up(o.a, 0.9) * 0.2);
        c.save(); c.translate(34, 2); c.scale(Math.abs(sin(t * (happy ? 26 : 9))) * 0.8 + 0.2, 1); oval(c, 0, -13, 7, 13, SKY, 3); oval(c, 0, 13, 7, 13, SKY, 3); c.restore(); // 尾巴上的小风扇
        for (const d of [-1, 1]) { c.beginPath(); c.moveTo(-14, d * 20); c.lineTo(26, d * 46); c.quadraticCurveTo(38, d * 30, 26, d * 8); c.closePath(); ink(c, CORAL, 4); } // 尾翼
        box(c, -92, 38, 54, 28, 11, WOOD, 4); for (const x of [-78, -53]) ball(c, x, 53, 7, happy ? '#fff0b8' : '#e9f7ff', 3); // 小舱
        const fat = 1 + up(o.a, 0.5) * 0.1;
        c.translate(-60, 0); c.scale(fat, fat); oval(c, 0, 0, 82, 42, '#cfe3f3', 4);
        c.save(); c.beginPath(); c.ellipse(0, 0, 80, 40, 0, 0, TAU); c.clip(); c.fillStyle = SUN; c.beginPath(); c.ellipse(34, 0, 15, 46, 0, 0, TAU); c.fill(); c.fillStyle = '#ffffff88'; c.beginPath(); c.ellipse(-14, -26, 44, 8, 0, 0, TAU); c.fill(); c.restore();
        face(c, -40, 0, 0.85, happy);
      },
    };
  }));

  // ───────── 气球彩旗：点一下，气球挨个变成小动物，再点又换一种 ─────────
  sight('bunting', { r: 130 }, g => drift(g, high(g) - 10, 230, 80, o => {
    const COL = [SUN, MINT, CORAL, SKY, '#cdbfe6'], first = Math.floor(U.rand(0, 4));
    return {
      tick(dt) { const b = o.a; o.a += dt; o.x -= 80 * g.speed * dt; for (let i = 0; i < 5; i++) if (b < i * 0.13 && o.a >= i * 0.13) CP.audio.note(i); return o.x > g.L - 230; },
      tap() { o.a = -0.01; o.n++; },
      draw(c) {
        const t = CP.time, p = [];
        for (let i = 0; i < 5; i++) { const j = up(o.a - i * 0.13, 0.55); p.push([o.x + (i - 2) * 84, o.y + Math.abs(i - 2) * -7 + sin(t * 1.5 + i * 1.1) * 8 - j * 24, j]); }
        for (let i = 0; i < 4; i++) { // 两个气球中间垂着一串小旗
          const [x0, y0] = p[i], [x1, y1] = p[i + 1], ya = y0 + 52, yb = y1 + 52;
          c.beginPath(); c.moveTo(x0, ya); c.quadraticCurveTo((x0 + x1) / 2, (ya + yb) / 2 + 34, x1, yb); ink(c, null, 3.5);
          for (let k = 1; k < 4; k++) {
            const q = k / 4, x = U.lerp(x0, x1, q), y = U.lerp(ya, yb, q) + 68 * q * (1 - q), s = sin(t * 4 + i * 3 + k) * 3;
            c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x + 9, y); c.lineTo(x + s, y + 22); c.closePath(); ink(c, COL[(i * 3 + k) % 5], 3);
          }
        }
        for (let i = 0; i < 5; i++) {
          const [x, y, j] = p[i], turn = o.a > i * 0.13 + 0.12 ? o.n : o.n - 1, k = turn > 0 && ['cat', 'bunny', 'bear', 'sheep'][wrap(first + turn + i, 4)];
          line(c, [x, y + 32, x, y + 52], LN, 3.5);
          put(c, x, y, 1 + j * 0.3, sin(t * 1.5 + i) * 0.06, () => {
            if (k) ears(c, k, COL[i], 1.35);
            c.beginPath(); c.moveTo(-6, 38); c.lineTo(0, 28); c.lineTo(6, 38); c.closePath(); ink(c, COL[i], 3.5);
            oval(c, 0, 0, 27, 32, COL[i], 4); oval(c, -10, -15, 5, 8, '#ffffffaa', 0, 0.5);
            if (k) face(c, 0, 2, 0.72, o.a < 2.4);
          });
        }
      },
    };
  }));

  // ───────── 蜗牛云邮差：背着小信箱慢慢爬；点一下缩进去，信箱里飞出一封长翅膀的信 ─────────
  sight('snailmail', { r: 100 }, g => drift(g, low(g), 160, 70, o => {
    const mail = [], SEAL = [CORAL, MINT, SKY, '#e8b95a'];
    return {
      things: () => [o],
      tick(dt) { o.a += dt; o.x -= 70 * g.speed * dt; for (const m of mail) m.t += dt; while (mail.length && mail[0].t > 3) mail.shift(); return o.x > g.L - 160; },
      tap() { o.a = 0; o.n++; if (mail.length > 3) mail.shift(); mail.push({ t: -0.25, col: SEAL[o.n % 4], d: U.rand(-1, 1) }); },
      draw(c) {
        const t = CP.time, crawl = sin(t * 2.6), hide = U.clamp(o.a < 0.9 ? o.a / 0.12 : 1 - (o.a - 0.9) / 0.3, 0, 1), open = o.a < 1.3, happy = o.a < 3;
        c.translate(o.x, o.y);
        for (let i = 0; i < 5; i++) { c.globalAlpha = 0.6 - i * 0.11; ball(c, 92 + i * 21, 44 + (i % 2) * 3, 9 - i, WHITE, 0); } c.globalAlpha = 1; // 爬过的地方留下小云点
        c.save(); c.translate(-62 + crawl * 4 + hide * 62, 6 + hide * 18); c.scale(1 - hide * 0.8, 1 - hide * 0.8); // 头和触角
        for (const d of [-1, 1]) { const w = sin(t * 2 + d) * 4; line(c, [d * 11, -14, d * 16 + w, -48], LN, 11); line(c, [d * 11, -14, d * 16 + w, -48], WHITE, 4); ball(c, d * 16 + w, -50, 7.5, SUN, 3.5); }
        puff(c, [[0, 0, 29], [14, 22, 22]], WHITE, 4); face(c, -4, 0, 0.8, happy); c.restore();
        const s = crawl * 4; puff(c, [[-34 - s, 34, 17], [-6, 34, 19], [26, 34, 19], [56 + s, 36, 15], [80 + s, 41, 9]], WHITE, 4);
        c.translate(24, 16); c.rotate(crawl * 0.03 + (o.a < 0.8 ? sin(o.a * 26) * 0.1 * (0.8 - o.a) : 0)); // 信箱
        line(c, [44, -34, 44, open ? -88 : -48], LN, 5); box(c, 44, open ? -92 : -52, 26, 17, 4, CORAL, 3.5); // 小旗竖起来：有信
        c.beginPath(); c.moveTo(-44, 6); c.lineTo(-44, -40); c.arc(0, -40, 44, Math.PI, 0); c.lineTo(44, 6); c.quadraticCurveTo(0, 16, -44, 6); c.closePath(); ink(c, SKY, 4.5);
        c.beginPath(); for (let a = 0; a < 11; a += 0.4) { const r = 3 + a * 1.75; c.lineTo(2 + Math.cos(a) * r, -26 + sin(a) * r); } ink(c, null, 5); // 壳上的圈圈
        box(c, -27, -72, 54, 13, 6, open ? '#5f7891' : WHITE, 3.5);
        for (const m of mail) if (m.t > 0) { // 信扑扇着翅膀飞走
          const q = m.t / 3, x = m.d * 40 + sin(m.t * 3) * 26 * q + q * 90, y = -84 - m.t * 95, f = sin(t * 16) * 0.6;
          c.globalAlpha = U.clamp((1 - q) * 3, 0, 1);
          put(c, x * U.clamp(m.t * 2, 0, 1), y, Math.min(1, 0.4 + m.t * 1.6), sin(m.t * 3) * 0.18, () => {
            for (const d of [-1, 1]) put(c, d * 20, -4, 1, d * f, () => oval(c, d * 15, -5, 17, 9, WHITE, 3.5, -d * 0.4));
            box(c, -23, -16, 46, 32, 5, '#fff6df', 3.5); line(c, [-20, -12, 0, 4, 20, -12], LN, 3.5); ball(c, 0, 5, 6, m.col, 0);
          });
        }
        c.globalAlpha = 1;
      },
    };
  }));

  // ───────── 天上的跷跷板：点一下，一位被弹上天翻个跟头，落下来换另一位 ─────────
  sight('seesaw', { r: 115 }, g => drift(g, low(g) + 5, 180, 74, o => {
    const who = U.shuffle(['bear', 'bunny', 'cat', 'sheep']).slice(0, 2); let side = 1, tilt = 0; // side：这一下弹谁
    const body = (c, k, happy) => { oval(c, 0, -17, 17, 18, COAT[k], 3.5); for (const d of [-1, 1]) oval(c, d * 11, -3, 8, 5.5, COAT[k], 3.5); put(c, 0, -45, 1, 0, () => head(c, k, happy)); };
    return {
      tap() { if (o.a < 1.05) return; side = -side; o.a = 0; o.n++; CP.audio.sfx('whoosh'); },
      tick(dt) { o.a += dt; o.x -= 74 * g.speed * dt; const goal = o.a < 1.05 ? side * -0.3 : sin(CP.time * 2.2) * 0.2; tilt = U.lerp(tilt, goal, 1 - Math.exp(-dt * (o.a < 1.05 ? 20 : 5))); return o.x > g.L - 180; },
      draw(c) {
        const t = CP.time, fly = o.a < 1.05, k = up(o.a, 1.05), land = up(o.a - 1.05, 0.3);
        c.translate(o.x, o.y);
        puff(c, [[-62, 46, 20], [-28, 40, 28], [10, 38, 31], [44, 42, 26], [74, 48, 17]], WHITE, 4);
        c.beginPath(); c.ellipse(6, 58, 62, 9, 0, 0, TAU); c.fillStyle = SHADE; c.fill();
        c.beginPath(); c.moveTo(-22, 18); c.lineTo(0, -20); c.lineTo(22, 18); c.closePath(); ink(c, MINT, 4);
        c.translate(0, -22); c.save(); c.rotate(tilt);
        box(c, -112, -7, 224, 14, 7, SUN, 4); for (const d of [-1, 1]) { line(c, [d * 62, -8, d * 62, -26], LN, 5); ball(c, d * 62, -28, 5, CORAL, 3.5); }
        for (const d of [-1, 1]) if (!(fly && d === side)) put(c, d * 90, -8, 1, -tilt * 0.6, () => { c.scale(1 + (d === side ? land * 0.12 : 0), 1 - (d === side ? land * 0.18 : 0)); body(c, who[d < 0 ? 0 : 1], o.a < 2.4); });
        c.restore();
        if (fly) { // 飞起来的那位：转一圈，四周有风
          const x = side * 88, y = -34 - k * 120;
          c.globalAlpha = 0.8 * k; for (const d of [-14, 0, 14]) line(c, [x + d, y + 34, x + d, y + 34 + 26 * k], WHITE, 5); c.globalAlpha = 1;
          put(c, x, y, 1, U.ease(o.a / 1.05) * TAU * -side, () => { c.translate(0, 26); body(c, who[side < 0 ? 0 : 1], true); });
        }
        if (o.a > 1.05 && o.a < 1.6) { const q = (o.a - 1.05) / 0.55; c.globalAlpha = 1 - q; for (const d of [-1, 1]) ball(c, side * 90 + d * (22 + q * 26), 22 - q * 10, 9 * (1 - q * 0.5), WHITE, 0); }
      },
    };
  }));

  // ───────── 夜里：会连线的星座，点一下，亮点挪好位置，一段段连成一张画，过一会儿线淡掉；每次换一张 ─────────
  // 每张 9 个点；lines 按顺序连，第一条是外形，会填一层淡淡的颜色
  const SKETCH = [
    { p: [[-40, -30], [40, -30], [58, 10], [34, 48], [-34, 48], [-58, 10], [-100, -26], [98, 4], [0, -62]], lines: [[0, 1, 2, 3, 4, 5, 0], [0, 8, 1], [5, 6, 0], [1, 7, 3]] }, // 茶壶
    { p: [[-88, 18], [88, 18], [50, 58], [-50, 58], [0, 18], [0, -78], [62, 2], [-46, 2], [-30, -66]], lines: [[0, 4, 1, 2, 3, 0], [4, 5], [5, 6, 4], [5, 7, 4], [5, 8]] }, // 小船
    { p: [[0, -68], [-54, -46], [-90, 4], [-30, -10], [30, -10], [90, 4], [54, -46], [0, 52], [26, 60]], lines: [[2, 1, 0, 6, 5, 4, 3, 2], [0, 7, 8]] }, // 雨伞
    { p: [[-94, 2], [-44, -42], [16, -38], [52, 0], [16, 38], [-44, 42], [98, -40], [98, 40], [-52, -8]], lines: [[0, 1, 2, 3, 4, 5, 0], [3, 6, 7, 3]] }, // 小鱼
    { p: [[-62, -66], [-28, -36], [28, -36], [62, -66], [70, 10], [36, 54], [-36, 54], [-70, 10], [0, 16]], lines: [[0, 1, 2, 3, 4, 5, 6, 7, 0]] }, // 小猫
  ];
  for (const k of SKETCH) k.n = k.lines.reduce((n, l) => n + l.length - 1, 0);
  sight('starpicture', { at: ['stars'], r: 110 }, g => drift(g, high(g) + 15, 150, 66, o => {
    let pic = Math.floor(U.rand(0, 5)), from = pic; const LINK = 1.5, HOLD = 5.5; // 连线用多久；几秒后开始淡掉
    return {
      tick(dt) { const b = o.a; o.a += dt; o.x -= 66 * g.speed * dt; for (let i = 0; i < 4; i++) { const q = 0.4 + i * LINK / 3; if (b < q && o.a >= q) CP.audio.note(i); } return o.x > g.L - 150; },
      tap() { from = pic; if (o.n) pic = (pic + 1) % 5; o.a = 0; o.n++; },
      draw(c) {
        const t = CP.time, a = o.a, K = SKETCH[pic], e = U.ease(a / 0.4), p = K.p.map(([x, y], i) => [U.lerp(SKETCH[from].p[i][0], x, e), U.lerp(SKETCH[from].p[i][1], y, e)]);
        const fade = 1 - U.clamp((a - HOLD) / 1.5, 0, 1), whole = U.clamp((a - 0.4 - LINK) / 0.4, 0, 1) * fade; let left = U.clamp((a - 0.4) / LINK, 0, 1) * K.n;
        c.translate(o.x, o.y + sin(t * 1.1) * 6); c.rotate(sin(t * 0.8) * 0.03 + (whole ? sin((a - 1.9) * 5) * 0.09 * U.clamp(3.6 - a, 0, 1) : 0)); const s = 1 + up(a - 0.4 - LINK, 0.5) * 0.13; c.scale(s, s);
        if (whole) { c.globalAlpha = 0.3 * whole; c.beginPath(); K.lines[0].forEach((i, k) => k ? c.lineTo(...p[i]) : c.moveTo(...p[i])); c.fillStyle = '#a9cdfb'; c.fill(); }
        if (fade && left > 0) {
          c.beginPath();
          for (const l of K.lines) for (let k = 1; k < l.length && left > 0; k++, left--) { const A = p[l[k - 1]], B = p[l[k]], q = Math.min(1, left); c.moveTo(...A); c.lineTo(U.lerp(A[0], B[0], q), U.lerp(A[1], B[1], q)); }
          c.lineCap = 'round'; c.globalAlpha = 0.28 * fade; c.strokeStyle = '#8fc0ff'; c.lineWidth = 13; c.stroke(); c.globalAlpha = 0.9 * fade; c.strokeStyle = '#d6e8ff'; c.lineWidth = 4.5; c.stroke();
        }
        p.forEach(([x, y], i) => { // 小亮点：偏蓝白，一闪一闪
          const w = 0.5 + 0.5 * sin(t * 2.4 + i * 1.9), r = 4.5 + w * 1.5 + whole;
          c.globalAlpha = 0.16 + w * 0.12; ball(c, x, y, r * 2.6, '#a9d0ff', 0); c.globalAlpha = 1; ball(c, x, y, r, '#eaf4ff', 0);
          if (w > 0.6) { const q = r + 6 * w; c.globalAlpha = (w - 0.6) * 2; line(c, [x - q, y, x + q, y], '#d6e8ff', 2); line(c, [x, y - q, x, y + q], '#d6e8ff', 2); }
        });
        c.globalAlpha = 1;
      },
    };
  }));

  // ───────── 夜里：打呼噜的小行星，点一下泡泡“啵”地破了，睁眼转起呼啦圈，打个哈欠又睡着（夜空里已经有月亮，这里不再画月亮） ─────────
  sight('sleepyplanet', { at: ['stars'], r: 95 }, g => drift(g, high(g) + 10, 150, 66, o => {
    const ring = (c, from, a) => { // 光环分前后两半，中间夹着身子；转起来时上下晃，珠子跟着跑
      c.save(); c.rotate(-0.2 + (a < 1.5 ? sin(a * 12) * 0.22 * (1.5 - a) / 1.5 : 0));
      for (const [w, col] of [[22, LN], [14, '#f0dca4'], [4, '#fbf1cf']]) { c.beginPath(); c.ellipse(0, 20, 98, 24, 0, from, from + Math.PI); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.stroke(); }
      const spin = CP.time * 0.6 + (a < 1.5 ? U.ease(a / 1.5) : 1) * TAU * 3;
      for (let i = 0; i < 4; i++) { const q = wrap(spin + i * TAU / 4, TAU); if ((q < Math.PI) === (from === 0)) ball(c, Math.cos(q) * 98, 20 + sin(q) * 24, 9, [CORAL, MINT, SKY, WHITE][i], 3.5); }
      c.restore();
    };
    return {
      draw(c) {
        const t = CP.time, a = o.a, wake = a < 1.5, yawn = up(a - 1.4, 1.1), nap = a > 2.5, br = nap ? sin(t * 1.7) : 0, INK = '#5b6b80';
        c.translate(o.x, o.y + sin(t * 0.9) * 6 - up(a, 0.35) * 22); c.rotate(nap ? sin(t * 0.85) * 0.05 : wake ? sin(a * 12) * 0.08 * (1.5 - a) : 0);
        ring(c, Math.PI, a);
        c.save(); c.scale(1 + br * 0.02, 1 - br * 0.02);
        ball(c, 0, 0, 62, '#a9d3cf', 4.5);
        c.save(); c.beginPath(); c.arc(0, 0, 60, 0, TAU); c.clip(); c.fillStyle = '#c3e3dc'; for (const [y, h] of [[-26, 9], [40, 10]]) { c.beginPath(); c.ellipse(0, y, 72, h, -0.12, 0, TAU); c.fill(); } c.restore();
        for (const d of [-1, 1]) {
          const x = d * 21 - 4;
          if (wake) { ball(c, x, -12, 12, WHITE, 3.5); ball(c, x + sin(a * 12) * 5, -11, 6, INK, 0); }
          else { c.beginPath(); c.arc(x, yawn ? -8 : -14, 9, yawn ? Math.PI : 0.15, yawn ? TAU : Math.PI - 0.15); c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.stroke(); }
          c.beginPath(); c.ellipse(d * 38 - 4, 2, 8, 5.5, 0, 0, TAU); c.fillStyle = '#f3b596aa'; c.fill();
        }
        if (yawn) oval(c, -4, 10, 8 + yawn * 3, 3 + yawn * 11, '#c98a78', 3.5); else { c.beginPath(); c.arc(-4, 2, wake ? 9 : 6, 0.2, Math.PI - 0.2); c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.stroke(); }
        // 睡帽
        const w = sin(t * 1.7) * 5; c.beginPath(); c.moveTo(-46, -42); c.quadraticCurveTo(-28, -100, 32, -94); c.quadraticCurveTo(74, -88, 80, -44 + w); c.quadraticCurveTo(58, -64, 46, -42); c.closePath(); ink(c, '#a9b6e6', 4.5);
        c.save(); c.clip(); line(c, [-24, -96, 0, -40], '#c8d1f3', 11); line(c, [18, -110, 40, -44], '#c8d1f3', 11); c.restore();
        box(c, -56, -52, 112, 19, 9, WHITE, 4.5); ball(c, 80, -38 + w, 11, WHITE, 4);
        c.restore();
        ring(c, 0, a);
        if (nap) { const r = 9 + (br + 1) * 8; ball(c, 12 + r * 0.8, -2 - r * 0.3, r, '#eef8ffcc', 3.5); } // 呼吸的泡泡
        else if (a < 0.4) { c.globalAlpha = 1 - a / 0.4; for (let i = 0; i < 7; i++) { const q = i * TAU / 7, r = 24 + a * 60; line(c, [26 + Math.cos(q) * r, -5 + sin(q) * r, 26 + Math.cos(q) * (r + 9), -5 + sin(q) * (r + 9)], WHITE, 5); } c.globalAlpha = 1; }
        if (nap) for (let i = 0; i < 3; i++) { const q = wrap(t * 0.3 + i / 3, 1), s = 7 + q * 9, x = 78 + q * 46 + sin(q * 7) * 8, y = -62 - q * 72; c.globalAlpha = up(q, 1) * 0.9; line(c, [x - s, y - s, x + s, y - s, x - s, y + s, x + s, y + s], '#e8edff', 5); }
      },
    };
  }));
})();
