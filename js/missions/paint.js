// 任务：天空画画（泡泡）。沿虚线拖着泡泡喷彩色烟，三幅画会活过来。
(function () {
  'use strict';
  const CP = window.CP, kit = CP.kit, { at, pack, INK, TAU, clamp, dist, sfx, burst, blob, rr } = kit;
  const say = kit.say, PI = Math.PI;
  kit.lines({
    'paint.hello': say('paopao', '天空灰灰的，好无聊呀！小队长，我们来画画吧！', '嘿嘿，我装满了彩色烟雾，快拖着我飞！'),
    'paint.hint': say('paopao', '按住我，沿着小点点慢慢飞！', '跟着箭头飞，彩色烟就出来啦！'),
    'paint.more': say('paopao', '换个颜色，接着画！', '哈哈，还差几笔，继续飞！'),
    'paint.next': say('paopao', '天空变亮啦！再画一幅，好不好？', '还想画，还想画！下一幅来咯！'),
    'paint.rainbow': say('paopao', '哇，是弯弯的彩虹！'),
    'paint.heart': say('paopao', '是大爱心！扑通扑通，它在跳呢！'),
    'paint.sun': say('paopao', '太阳公公笑啦，暖洋洋的！'),
    'paint.balloon': say('paopao', '是热气球！呼，飘起来咯！'),
    'paint.star': say('paopao', '亮闪闪的大星星，它在跳舞！'),
    'paint.fish': say('paopao', '咕噜噜，小鱼游到天上来啦！'),
    'paint.boat': say('paopao', '小帆船出发，在云朵里航行！'),
    'paint.end': [...say('paopao', '整片天空都是我们的画！小队长，你太会画啦！'), ...say('rain', '哇，好漂亮的天空！我都看呆啦！'), ...say('stars', '今天的天空，是我见过最美的！')]
  });

  const C = { red: '#ff7a6b', orange: '#ffa14a', yellow: '#ffd24d', green: '#6fcf8e', teal: '#45c4c0', blue: '#5fa8f5', purple: '#a58bea' };
  const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

  // ---------- 路径：生成密集点，再按弧长等距取样 ----------
  const arc = (x, y, rx, ry, a, b) => Array.from({ length: 61 }, (_, i) => { const q = a + (b - a) * i / 60; return [x + Math.cos(q) * rx, y + Math.sin(q) * ry]; });
  const curve = (...p) => Array.from({ length: 41 }, (_, i) => { // 二次或三次贝塞尔
    let q = p.map(v => v.slice()); const t = i / 40;
    while (q.length > 1) q = q.slice(1).map((v, j) => [q[j][0] + (v[0] - q[j][0]) * t, q[j][1] + (v[1] - q[j][1]) * t]);
    return q[0];
  });
  const STEP = 6;
  function resample(raw) {
    const out = [raw[0]]; let need = STEP;
    for (let i = 1; i < raw.length; i++) {
      let [ax, ay] = raw[i - 1]; const [bx, by] = raw[i]; let d = dist(ax, ay, bx, by);
      while (d >= need && d > 0) { const k = need / d; ax += (bx - ax) * k; ay += (by - ay) * k; out.push([ax, ay]); d -= need; need = STEP; }
      need -= d;
    }
    return out;
  }
  const poly = (...p) => p.slice(1).reduce((o, v) => o.concat([v]), [p[0]]);
  const starPts = (ro, ri) => { const o = []; for (let i = 0; i <= 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? ri : ro; o.push([Math.cos(a) * r, Math.sin(a) * r]); } return o; };

  // ---------- 图案 ----------
  // 内容表 paint：每局画三幅，按完成次数轮换。再加一幅，在新文件里 pack('paint', [{ … }]) 就会接在各难度的后面
  //   id      同时要登记台词「paint.<id>」，画好时说
  //   levels  出现在哪些难度，例如 [1, 2]；不写就是三种难度都有
  //   make(pen)            一到三笔：[[颜色, 点], …]，一笔画完再画下一笔，点按画的方向排。以 (0, 0) 为中心，
  //                        横不超过 ±270，竖不超过 ±230。pen 里有 { C, arc, curve, poly }：颜色、圆弧、曲线、折线
  //   move(c, t)           活过来后整幅怎么动（平移、旋转、缩放）
  //   under(c, k, t, s)    可选：画在烟线下面的填色；k 是出现的进度 0~1，s 是每笔的 { col, pts }
  //   over(c, k, t)        可选：画在最上面的表情和点缀
  //   tall 竖版放大几倍（不写是 1.18）；flip: true 有时左右翻过来；cols 重玩时可以换的颜色，只给一笔的画用；
  //   arch: true 中间是空的，画好后泡泡停在中间
  const trace = (c, pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); };
  const fillS = (c, pts, col) => { trace(c, pts); c.fillStyle = col; c.fill(); };
  const ell = (c, x, y, a, b, col, lw) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); blob(c, col, lw); };
  let rider = 'hoist'; // 坐进气球、小船的居民（没站在草地上的那位）
  pack('paint', [
    {
      id: 'rainbow', arch: true,
      tall: 1, // 竖版单独一条高高的彩虹，不再放大
      make: () => { const [y, ...r] = at([185, [350, 370], [292, 308], [234, 246]], [215, [286, 450], [229, 386], [172, 322]]); return [[C.red, arc(0, y, ...r[0], PI, TAU)], [C.yellow, arc(0, y, ...r[1], TAU, PI)], [C.blue, arc(0, y, ...r[2], PI, TAU)]]; },
      move: (c, t) => c.translate(0, Math.sin(t * 2.4) * 6),
      over(c, k, t) {
        c.globalAlpha *= k;
        for (const s of [-1, 1]) CP.art.cloud(c, s * at(292, 240), at(190, 225) + Math.sin(t * 3 + s) * 6, at(1.25, 1.1) * k, { face: true, happy: true });
        for (let i = 0; i < 9; i++) { const a = PI + (i + 0.5) * PI / 9, b = Math.max(0, Math.sin(t * 4 + i * 2)); CP.art.star(c, Math.cos(a) * at(410, 326), at(185, 205) + Math.sin(a) * at(430, 510), 15 * b, {}); }
      }
    },
    {
      id: 'heart', cols: [C.red, C.orange, C.purple],
      make: () => [[C.red, Array.from({ length: 121 }, (_, i) => { const a = i / 120 * TAU, s = Math.sin(a); return [15 * 16 * s * s * s, -15 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 20]; })]],
      move: (c, t) => { const b = Math.pow(Math.max(0, Math.sin(t * 5)), 3) * 0.09; c.scale(1 + b, 1 + b); },
      under: (c, k, t, s) => { fillS(c, s[0].pts, mix(s[0].col, '#ffffff', 0.45)); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-120, -120, 44, 26, -0.6, 0, TAU); c.fill(); },
      over: (c, k, t) => { kit.face(c, 0, -30, 2.4 * k, true); for (let i = 0; i < 6; i++) { const q = (t * 0.45 + i / 6) % 1, x = (i % 2 ? 1 : -1) * at(250 + i * 18, 222 + i * 8) + Math.sin(t * 3 + i) * 14; c.save(); c.globalAlpha *= k * Math.sin(q * PI); c.translate(x, 170 - q * 330); c.scale(0.55, 0.55); mini(c, '#ff9d92'); c.restore(); } }
    },
    {
      id: 'sun',
      make: () => [[C.orange, arc(0, 0, 132, 132, -PI / 2, 1.5 * PI)], [C.yellow, Array.from({ length: 241 }, (_, i) => { const a = -PI / 2 - i / 240 * TAU, r = 212 + 24 * Math.cos(i / 240 * TAU * 9); return [Math.cos(a) * r, Math.sin(a) * r]; })]],
      move: (c, t) => c.rotate(Math.sin(t * 2.2) * 0.14),
      under: (c, k, t, s) => { fillS(c, s[1].pts, '#ffeaa0'); fillS(c, s[0].pts, '#ffc85c'); },
      over: (c, k) => kit.face(c, 0, -8, 2.5 * k, true)
    },
    {
      id: 'balloon',
      make: () => [[C.purple, [...arc(0, -70, 168, 158, 0.68 * PI, 2.32 * PI)]], [C.orange, [...curve([92, 62], [78, 110], [62, 146]), ...poly([62, 146], [50, 232], [-50, 232], [-62, 146]), ...curve([-62, 146], [-78, 110], [-92, 62])]]],
      move: (c, t) => { c.translate(0, Math.sin(t * 2) * 12); c.rotate(Math.sin(t * 1.5) * 0.05); },
      under(c, k, t, s) {
        fillS(c, s[0].pts, '#d9cbff'); c.save(); trace(c, s[0].pts); c.clip(); c.fillStyle = '#ffe08a'; c.beginPath(); c.ellipse(0, -70, 66, 175, 0, 0, TAU); c.fill(); c.restore();
        c.save(); c.beginPath(); c.rect(-90, 20, 180, 160); c.clip(); CP.art.resident(c, rider, 0, 216, 0.6 * k, { wave: true, noShadow: true }); c.restore();
        fillS(c, [[-62, 160], [62, 160], [50, 232], [-50, 232]], '#f0b06a');
      },
      over: (c, k) => kit.face(c, 0, -90, 2 * k, true)
    },
    {
      id: 'star', cols: [C.yellow, C.orange, C.teal],
      make: () => [[C.yellow, starPts(238, 116).map(([x, y]) => [x, y + 14])]],
      move: (c, t) => { c.rotate(Math.sin(t * 4) * 0.13); c.translate(0, -Math.abs(Math.sin(t * 4)) * 14); },
      under: (c, k, t, s) => fillS(c, s[0].pts, mix(s[0].col, '#ffffff', 0.55)),
      over: (c, k, t) => { kit.face(c, 0, 8, 2.3 * k, true); for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.4, b = Math.max(0, Math.sin(t * 5 + i * 2)); CP.art.star(c, Math.cos(a) * 270, Math.sin(a) * 205, 17 * b * k, {}); } }
    },
    {
      id: 'fish', flip: true,
      make: () => [[C.teal, [...curve([-120, 20], [-30, -190], [180, -200], [250, 10]), ...curve([250, 10], [180, 205], [-30, 200], [-120, 20]), ...curve([-120, 20], [-190, -60], [-262, -110]), ...curve([-262, -110], [-215, 10], [-262, 130]), ...curve([-262, 130], [-190, 90], [-120, 20])]]],
      move: (c, t) => { c.translate(Math.sin(t * 1.6) * 22, Math.sin(t * 3) * 8); c.transform(1, Math.sin(t * 5) * 0.05, 0, 1, 0, 0); },
      under: (c, k, t, s) => { fillS(c, s[0].pts, '#aeeae2'); c.fillStyle = '#ffd98a'; for (const x of [-30, 40]) { c.beginPath(); c.ellipse(x, 6, 18, 86, 0.1, 0, TAU); c.fill(); } },
      over(c, k, t) {
        c.save(); c.scale(k, k); ell(c, 158, -34, 27, 29, '#fff', 5); c.fillStyle = INK; c.beginPath(); c.arc(166, -32, 14, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(161, -38, 5, 0, TAU); c.fill();
        c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(196, 22, 24, 0.35 * PI, 0.95 * PI); c.stroke(); c.fillStyle = 'rgba(255,120,110,.5)'; c.beginPath(); c.ellipse(134, 26, 18, 12, 0, 0, TAU); c.fill(); c.restore();
        for (let i = 0; i < 4; i++) { const q = (t * 0.6 + i / 4) % 1; c.globalAlpha = k * (1 - q); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(285 + Math.sin(t * 4 + i * 2) * 12, 10 - q * 170, 9 + i * 3, 0, TAU); c.stroke(); }
      }
    },
    {
      id: 'boat',
      make: () => [[C.red, [...poly([-215, 70], [215, 70]), ...curve([215, 70], [180, 205], [90, 205]), ...poly([90, 205], [-90, 205]), ...curve([-90, 205], [-180, 205], [-215, 70])]], [C.blue, [...curve([0, 20], [10, -110], [0, -225]), ...curve([0, -225], [170, -130], [185, 20]), ...poly([185, 20], [0, 20])]]],
      move: (c, t) => { c.rotate(Math.sin(t * 2) * 0.07); c.translate(0, Math.sin(t * 2.6) * 7); },
      under(c, k, t, s) {
        c.strokeStyle = INK; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -215); c.lineTo(0, 70); c.stroke(); c.strokeStyle = '#d9a066'; c.lineWidth = 7; c.stroke();
        fillS(c, s[1].pts, '#d6ebff'); c.save(); c.beginPath(); c.rect(-200, -120, 190, 190); c.clip(); CP.art.resident(c, rider, -105, 118, 0.78 * k, { wave: true, noShadow: true }); c.restore();
        fillS(c, s[0].pts, '#ffc0b3');
      },
      over(c, k, t) { kit.face(c, 0, 132, 1.7 * k, true); c.globalAlpha *= k; for (let i = 0; i < 5; i++) CP.art.cloud(c, (i - 2) * at(130, 112), 226 + Math.sin(t * 3 + i) * 7, 0.85, {}); }
    }
  ]);
  function mini(c, col) { c.beginPath(); c.moveTo(0, 26); c.bezierCurveTo(-52, -8, -26, -44, 0, -18); c.bezierCurveTo(26, -44, 52, -8, 0, 26); c.closePath(); blob(c, col, 6); }

  // 各难度的顺序，新加的排在后面；times 决定从哪里开始，重玩一定换图案
  const SETS = [['heart', 'balloon', 'rainbow', 'sun', 'star', 'fish'], ['rainbow', 'heart', 'fish', 'sun', 'star', 'boat', 'balloon'], ['star', 'boat', 'heart', 'rainbow', 'fish', 'balloon', 'sun']];
  const FIRST = new Set(SETS.flat());
  function choose(g) {
    const list = [...SETS[g.level], ...pack('paint').filter(q => !FIRST.has(q.id) && (!q.levels || q.levels.includes(g.level))).map(q => q.id)];
    if (g.times === 0) return list.slice(0, 3);
    const s = (g.times * 3) % list.length;
    return CP.util.shuffle([0, 1, 2].map(i => list[(s + i) % list.length]));
  }

  // ---------- 背景：灰天空与彩色天空各一张，画得越多越鲜艳 ----------
  // 画满整块屏幕：横版山坡从 586 开始，竖版从 1000 左右开始；天空、草地往外接着画
  const scenery = grey => (c, f) => {
      const D = at(0, 424), L = f.l - 20, R = f.r + 20; // D：地面往下挪多少
      const q = h => grey ? mix(h, '#aab4c2', 0.62) : h, vg = (a, b, ...s) => { const l = c.createLinearGradient(0, a, 0, b); s.forEach((v, i) => l.addColorStop(i / (s.length - 1), v)); return l; };
      c.fillStyle = grey ? vg(0, 600 + D, '#a9b6c6', '#c3ccd6', '#d9dde0') : vg(0, 600 + D, '#5cb9f4', '#a6e0fb', '#fff0cf'); c.fillRect(f.l, f.t, f.w, f.h);
      const puff = (x, y, s, col) => { c.fillStyle = col; c.beginPath(); for (const [a, b, r] of [[-70, 8, 34], [-26, -16, 48], [32, -8, 42], [74, 12, 30], [0, 16, 40]]) { c.moveTo(x + (a + r) * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, TAU); } c.fill(); };
      at([[90, 250, 1.1], [1190, 330, 1.2], [1010, 150, 0.7], [250, 160, 0.6], [640, 470, 1], [-150, 90, 0.9], [1440, 120, 1], [560, -52, 0.8], [1130, -60, 0.6]],
        [[80, 330, 1], [640, 250, 1.1], [330, 190, 0.6], [20, 760, 1.2], [690, 690, 1.1], [360, 930, 1.1], [190, -64, 0.9], [560, -90, 0.6]]).forEach(p => puff(p[0], p[1], p[2], grey ? 'rgba(236,240,244,.6)' : 'rgba(255,255,255,.8)'));
      const hill = (y, amp, v, p, col) => { y += D; c.beginPath(); c.moveTo(L, f.b); for (let x = L; x <= R; x += 20) c.lineTo(x, y - Math.sin(x / v + p) * amp); c.lineTo(R, f.b); c.closePath(); c.fillStyle = col; c.fill(); };
      hill(586, 30, 150, 0.6, q('#a9dfc2')); hill(614, 24, 190, 2.4, q('#86d08f'));
      // 山坡上的小屋
      const house = (x, y, s, wall, roof) => {
        c.save(); c.translate(x, y); c.scale(s, s); rr(c, -32, -48, 64, 52, 8); blob(c, q(wall), 5); c.beginPath(); c.moveTo(-44, -44); c.quadraticCurveTo(-20, -84, 0, -92); c.quadraticCurveTo(20, -84, 44, -44); c.closePath(); blob(c, q(roof), 5);
        rr(c, -10, -26, 20, 30, 9); blob(c, q('#fff0b8'), 4); c.restore();
      };
      const tree = (x, y, s) => { c.save(); c.translate(x, y); c.scale(s, s); rr(c, -7, -30, 14, 34, 5); blob(c, q('#b98256'), 4); c.beginPath(); c.arc(0, -58, 34, 0, TAU); blob(c, q('#6fc27a'), 5); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(-12, -70, 10, 7, -0.6, 0, TAU); c.fill(); c.restore(); };
      if (!CP.tall) { house(505, 612, 0.9, '#fff3dc', '#ff8f6b'); tree(440, 616, 0.8); house(620, 604, 1.05, '#fdf0ff', '#6bb0e8'); tree(700, 608, 0.95); house(782, 614, 0.85, '#fff3dc', '#ffc24d'); tree(1090, 600, 0.75); tree(188, 600, 0.7); tree(-120, 612, 0.9); tree(1400, 606, 0.85); }
      else { tree(40, 1032, 1.1); house(150, 1040, 1.15, '#fff3dc', '#ff8f6b'); tree(248, 1036, 0.95); house(372, 1034, 1.3, '#fdf0ff', '#6bb0e8'); tree(478, 1034, 1.1); house(585, 1042, 1.1, '#fff3dc', '#ffc24d'); tree(680, 1036, 1); tree(-70, 1036, 0.9); tree(780, 1034, 0.9); }
      hill(664, 16, 210, 1.2, q('#70c06c')); c.fillStyle = q('#5fb060'); c.globalAlpha = 0.5; const T0 = 684 + D, gh = f.b - T0 - 4, gn = f.w * gh / (1280 * 32), rnd = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); }; // 草和小花撒满到屏幕底
      for (let i = 0; i < Math.min(120, 26 * gn); i++) { c.beginPath(); c.ellipse(f.l + rnd(i + 400) * f.w, T0 + rnd(i) * gh, 13, 4, 0, 0, TAU); c.fill(); }
      c.globalAlpha = 1; for (let i = 0; i < Math.min(70, 16 * gn); i++) { c.beginPath(); c.arc(f.l + rnd(i + 600) * f.w, T0 - 4 + rnd(i + 200) * gh, 5, 0, TAU); c.fillStyle = q(['#fff', '#ffd24d', '#ff9d92'][i % 3]); c.fill(); }
  };
  const greyBg = scenery(true), colorBg = scenery(false);

  kit.mission('paint', {
    name: '天空画画', by: 'paopao', host: 'rain', ground: 'rain', color: '#ff9f6e', music: 'play', tall: true,
    thanks: ['哇，天空变成画本啦！我想天天抬头看！'],
    emblem(ctx, { shape, poly }) { // 彩虹
      for (const [q, c] of [[44, INK], [41, '#ff7f5c'], [31, '#ffd84d'], [21, '#6fce8a'], [11, INK], [8, '#ffffff']]) shape(ctx, c, 0, () => { ctx.arc(0, 20, q, Math.PI, 0); ctx.closePath(); });
      for (const k of [-1, 1]) for (const [dx, dy, q] of [[-10, 2, 11], [8, 2, 11], [0, -5, 13]]) shape(ctx, '#ffffff', 0, () => ctx.arc(k * 28 + dx, 24 + dy, q, 0, TAU));
    }
  }, g => {
    const U = CP.util;
    const CX = at(640, 360), CY = at(336, 600), BW = at(860, 720), BH = at(540, 760); // 画布范围，烟画存成小贴图
    const PX = clamp(document.getElementById('game').width / CP.frame().w, 1.25, 2.5); // 和主画布一样清楚
    const TOL = [170, 135, 114][g.level], AHEAD = [300, 190, 140][g.level]; // 允许离线多远、可以跳过多少弯
    const pics = choose(g).map(id => {
      const def = pack('paint').find(q => q.id === id), big = at(1, def.tall || 1.18), flip = def.flip && Math.random() < 0.5;
      const strokes = def.make({ C, arc, curve, poly }).map(([col, raw]) => ({ col, shape: raw, pts: resample(raw.map(([x, y]) => [x * big, y * big])), at: 0 })), mk = () => { const c = document.createElement('canvas'); c.width = BW * PX; c.height = BH * PX; const x = c.getContext('2d'); x.scale(PX, PX); x.translate(BW / 2, BH / 2); return x; };
      return { id, def, big, flip, strokes, edge: null, body: null, mk };
    });
    if (g.times > 0 && Math.random() < 0.5) for (const p of pics) if (p.def.cols) p.strokes[0].col = U.pick(p.def.cols);
    const all = U.shuffle(['rain', 'hoist', 'stars', 'shells', 'bridge']), folk = all.slice(0, 4), seats = at([110, 268, 1010, 1168], [100, 273, 447, 620]);
    rider = all[4];
    let pi = 0, si = 0, goal = 0, prog = 0, stamped = 0, st = 'enter', tm = 0, sky = 0, lx = 0, ly = 0, bits = [], nextBit = 0, morph = 0; // enter → draw → alive → (下一幅) → show
    const ship = { x: at(180, 110), y: at(300, 420), dir: 1, tilt: 0 }, smoke = [];

    const pic = () => pics[pi], stroke = () => pic().strokes[si];
    const pt = i => { const p = stroke().pts, q = p[clamp(Math.round(i), 0, p.length - 1)]; return { x: CX + (pic().flip ? -q[0] : q[0]), y: CY + q[1] }; };
    function open() {
      const p = pic(); goal = prog = stamped = 0;
      if (!p.edge) { p.edge = p.mk(); p.body = p.mk(); }
      const n = stroke().pts.length; bits = []; for (let i = 26; i < n - 10; i += 26) bits.push(i); nextBit = 0;
    }
    open();
    // 手指走到哪里，就在前方一小段里找最近的点；只进不退
    function follow(x, y) {
      const ease = 1 + clamp((tm - 6) * 0.07, 0, 1.2); // 一笔画了 6 秒以上，判定慢慢放宽
      const p = stroke().pts, end = Math.min(p.length - 1, goal + AHEAD * ease / STEP); let best = goal, bd = Infinity;
      for (let i = Math.ceil(goal); i <= end; i++) { const q = pt(i), d = dist(q.x, q.y, x, y) + (i - goal) * 0.25; if (d < bd) { bd = d; best = i; } }
      const q = pt(best); if (dist(q.x, q.y, x, y) <= TOL * ease) goal = Math.max(goal, best);
    }
    // 尾巴差一点点也算完成，不让孩子去找最后几像素
    const nearEnd = () => { const n = stroke().pts.length - 1; if (goal > n - 9) goal = n; };
    function drag(x, y) {
      if (st !== 'draw') { lx = x; ly = y; return; }
      const k = Math.max(1, Math.ceil(dist(lx, ly, x, y) / 14)); // 手指滑得快时补上中间的点
      for (let i = 1; i <= k; i++) follow(lx + (x - lx) * i / k, ly + (y - ly) * i / k);
      lx = x; ly = y; nearEnd();
    }
    function stamp(i) {
      const s = stroke(), p = pic(), q = s.pts[i], r = i % 4 ? 15 : 21, w = i % 8 ? 0 : 3;
      const dot = (c, x, y, a, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, a, 0, TAU); c.fill(); };
      dot(p.edge, q[0] + w, q[1] + w, r + 5, mix(s.col, INK, 0.5)); dot(p.body, q[0] + w, q[1] + w, r, s.col);
      if (i % 4 === 2 && i > 3) dot(p.body, s.pts[i - 2][0] - 5, s.pts[i - 2][1] - 6, 8, mix(s.col, '#ffffff', 0.42));
    }
    function endStroke() {
      const s = stroke(), e = pt(s.pts.length - 1); burst(e.x, e.y, s.col, 14);
      if (si < pic().strokes.length - 1) { si++; open(); st = 'enter'; tm = 0; sfx('good'); if (!g.two) { if (pic().strokes.length < 3 || si === 1) g.say('paint.more'); } g.turn(); return; }
      st = 'alive'; tm = 0; sfx('grow'); g.say('paint.' + pic().id);
      for (let i = 0; i < 5; i++) burst(CX + U.rand(-220, 220), CY + U.rand(-150, 150), undefined, 9);
    }
    function painting(ctx, p, x, y, s, k, t) {
      if (!p.edge) return;
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); if (k > 0) p.def.move(ctx, t * k);
      const flip = () => { if (p.flip) ctx.scale(-1, 1); };
      if (k > 0 && p.def.under) { ctx.save(); flip(); ctx.globalAlpha *= k; ctx.scale(p.big, p.big); p.def.under(ctx, U.ease(k), t, p.strokes.map(q => ({ col: q.col, pts: q.shape }))); ctx.restore(); }
      ctx.save(); flip(); for (const c of [p.edge, p.body]) ctx.drawImage(c.canvas, -BW / 2, -BH / 2, BW, BH); ctx.restore();
      if (k > 0 && p.def.over) { ctx.save(); flip(); ctx.scale(p.big, p.big); p.def.over(ctx, U.ease(k), t); ctx.restore(); }
      ctx.restore();
    }
    // 左上角三张小画框，画好一幅挂一幅
    const card = i => ({ x: 74 + i * 112, y: 48 });
    const LAST = at([[300, 250], [640, 200], [980, 250]], [[190, 340], [530, 340], [360, 640]]), LS = at(0.42, 0.5), CS = at(0.108, 0.088); // 谢幕时、画框里各缩多小

    return {
      hello: 'paint.hello', hint: () => 'paint.hint',
      busy: () => st !== 'draw',
      down(x, y) { lx = x; ly = y; if (st === 'draw') { follow(x, y); nearEnd(); } },
      move: drag,
      tick(dt) {
        if (Math.floor((tm + dt) / 15) > Math.floor(tm / 15)) g.miss(); // 一笔画了很久，说明还不需要加难度
        tm += dt; sky += (clamp(pi + (st === 'alive' || st === 'show' ? 1 : 0), 0, 3) / 3 - sky) * Math.min(1, dt * 1.6);
        for (let i = smoke.length - 1; i >= 0; i--) { const s = smoke[i]; s.l -= dt * 1.5; s.x += s.vx * dt; s.y += s.vy * dt; if (s.l <= 0) smoke.splice(i, 1); }
        const ox = ship.x; let tx = at(640, 360), ty = at(440, 930), rate = 5;
        if (st === 'enter') {
          const p = pt(0); tx = p.x; ty = p.y;
          if (dist(ship.x, ship.y, tx, ty) < 16 || tm > 1.6) { st = 'draw'; tm = 0; }
        } else if (st === 'draw') {
          const n = stroke().pts.length - 1, v = Math.min(76, (goal - prog) * 6 + 12);
          prog = Math.min(goal, prog + v * dt);
          while (stamped <= prog) stamp(stamped++);
          while (nextBit < bits.length && prog >= bits[nextBit]) { const q = pt(bits[nextBit++]); sfx('star'); burst(q.x, q.y, '#fff3a8', 6); }
          const p = pt(prog); tx = p.x; ty = p.y; rate = 22;
          if (goal > prog + 0.5) { g.wake(); if (smoke.length < 40) smoke.push({ x: p.x + U.rand(-14, 14), y: p.y + U.rand(-10, 10), vx: U.rand(-30, 30), vy: U.rand(10, 50), l: 1, c: stroke().col }); }
          if (prog >= n) endStroke();
        } else if (st === 'alive') {
          const { arch } = pic().def; tx = at(arch ? 640 : 1060, arch ? 360 : 560); ty = at(440, arch ? 760 : 960); rate = 3;
          if (tm > 2.8) {
            if (pi < pics.length - 1) { pi++; si = 0; open(); st = 'enter'; tm = 0; sfx('whoosh'); g.say('paint.next'); }
            else { st = 'show'; tm = 0; sfx('whoosh'); }
          }
        } else { rate = 3; morph = Math.min(1, morph + dt * 1.3); if (tm > 1.3 && !g.over) g.finish('paint.end'); }
        const f = 1 - Math.exp(-dt * rate); ship.x += (tx - ship.x) * f; ship.y += (ty - ship.y) * f;
        const vx = (ship.x - ox) / Math.max(dt, 0.001);
        if (Math.abs(vx) > 80) ship.to = vx > 0 ? 1 : -1; if (st === 'show') ship.to = 1;
        ship.dir += ((ship.to || 1) - ship.dir) * Math.min(1, dt * 18); ship.tilt += (clamp(Math.abs(vx) / 1800, 0, 0.2) - ship.tilt) * Math.min(1, dt * 6);
      },
      draw(ctx) {
        const t = g.t; CP.backdrop(ctx, 'paint-grey', greyBg);
        if (sky > 0.01) { ctx.globalAlpha = clamp(sky, 0, 1); CP.backdrop(ctx, 'paint-color', colorBg); ctx.globalAlpha = 1; }
        const glad = st === 'alive' || st === 'show';
        folk.forEach((id, i) => CP.art.resident(ctx, id, seats[i], at(706, 1240), at(0.62, 0.72), { happy: glad, wave: glad && i % 2 === 0, talk: CP.speaking === id }));
        // 小画框
        if (st !== 'show') pics.forEach((p, i) => {
          const q = card(i); rr(ctx, q.x - 50, q.y - 35, 100, 70, 20); blob(ctx, i < pi ? '#fffaf0' : i === pi ? '#fff3c4' : 'rgba(255,255,255,.55)', 5);
          if (i >= pi) CP.art.star(ctx, q.x, q.y, i === pi ? 17 + Math.sin(t * 4) * 2 : 13, { color: i === pi ? undefined : '#d5dbe3' });
          if (i < pi && (i < pi - 1 || st !== 'enter' || si > 0 || tm > 0.6)) painting(ctx, p, q.x, q.y + 1, CS, 1, 0);
        });
        if (st === 'enter' && si === 0 && pi > 0 && tm < 0.6) { const k = U.ease(tm / 0.6), q = card(pi - 1); painting(ctx, pics[pi - 1], CX + (q.x - CX) * k, CY + (q.y - CY) * k, 1 - (1 - CS) * k, 1, t); }
        if (st === 'show') { // 三幅画一起挂在天上
          const k = U.ease(tm / 0.9);
          pics.forEach((p, i) => { const last = i === pics.length - 1, a = last ? { x: CX, y: CY, s: 1 } : { ...card(i), s: CS }; painting(ctx, p, a.x + (LAST[i][0] - a.x) * k, a.y + (LAST[i][1] - a.y) * k, a.s + (LS - a.s) * k, 1, t + i); });
        } else painting(ctx, pic(), CX, CY, 1, st === 'alive' ? clamp(tm / 0.7, 0, 1) : 0, t);

        if (st === 'draw' || st === 'enter') {
          const s = stroke(), n = s.pts.length - 1, col = mix(s.col, INK, 0.25); ctx.lineCap = ctx.lineJoin = 'round';
          // 还没画的笔画淡淡露出来
          const line = (pts, from) => { ctx.beginPath(); for (let i = from; i < pts.length; i++) { const x = CX + (pic().flip ? -pts[i][0] : pts[i][0]), y = CY + pts[i][1]; i === from ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } };
          ctx.setLineDash([1, 24]); pic().strokes.forEach((q, i) => { if (i > si) { line(q.pts, 0); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 9; ctx.stroke(); } });
          const from = Math.min(n, Math.floor(prog)); ctx.setLineDash([]); line(s.pts, from); ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = 42; ctx.stroke();
          ctx.lineDashOffset = from * STEP; ctx.setLineDash([4, 26]); ctx.strokeStyle = col; ctx.lineWidth = 17; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
          for (let i = nextBit; i < bits.length; i++) { const q = pt(bits[i]); CP.art.star(ctx, q.x, q.y, 13 + Math.sin(t * 4 + i) * 1.5, {}); }
          // 流动的箭头告诉孩子往哪边飞；稍难时只留一个
          for (let j = 0; j < (g.level === 2 ? 1 : 3); j++) {
            const i = prog + 13 + j * 15 + (t * 9) % 6; if (i > n - 2) continue;
            const a = pt(i - 1), b = pt(i + 1); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x)); ctx.beginPath(); ctx.moveTo(-9, -16); ctx.lineTo(8, 0); ctx.lineTo(-9, 16);
            ctx.strokeStyle = INK; ctx.lineWidth = 15; ctx.stroke(); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 8; ctx.stroke(); ctx.restore();
          }
          const e = pt(n); ctx.beginPath(); ctx.arc(e.x, e.y, 17 + Math.sin(t * 4) * 2, 0, TAU); blob(ctx, s.col, 5); ctx.beginPath(); ctx.arc(e.x, e.y, 6, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
          if (st === 'draw' && prog < 2) { const k = (t * 0.9) % 1; ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(ship.x, ship.y, 66 + k * 50, 0, TAU); ctx.stroke(); }
        }
        for (const s of smoke) { ctx.globalAlpha = s.l * 0.7; ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x, s.y, 8 + (1 - s.l) * 16, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
        ctx.save(); ctx.translate(ship.x, ship.y + (st === 'draw' ? -6 : Math.sin(t * 2.6) * 6)); const d = Math.abs(ship.dir) < 0.2 ? 0.2 * (ship.dir < 0 ? -1 : 1) : ship.dir; ctx.scale(d, 1);
        CP.hero.draw(ctx, 'paopao', 0, 0, at(0.5, 0.52) + morph * at(0.32, 0.42), { hat: CP.save.hat, paint: CP.save.paint, tilt: ship.tilt * (1 - morph), morph, happy: glad });
        ctx.restore();
      },
      hand(ctx, p) { // 手指沿着真实路线演示一小段
        const i = prog + U.ease(clamp((p % 2.4 - 0.4) / 1.5, 0, 1)) * Math.min(46, stroke().pts.length - 1 - prog), q = pt(i);
        CP.art.hand(ctx, q.x, q.y, { press: p % 2.4 < 1.9 });
      }
    };
  });
})();
