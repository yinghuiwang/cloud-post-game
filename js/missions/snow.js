// 任务：扫雪寻宝（霜霜）。手指来回擦开积雪：先找回埋着的玩具，再擦亮冰湖下的灯，最后扫通滑雪道一起滑下去。
(function () {
  'use strict';
  const CP = window.CP, { at: pick, mission, pack, lines, say, blob, rr, face, dots, clamp, dist, sfx, burst, INK, TAU } = CP.kit;
  const PI = Math.PI;
  let W, H, TOP, UP; // TOP：雪地最远处；UP：山和树比横版往下挪多少
  CP.onStage(() => { W = CP.W; H = CP.H; TOP = pick(262, 520); UP = TOP - 262; });

  lines({
    'snow.hello': say('shuangshuang', '哈哈哈，好大的雪！玩具都埋住啦。小队长，用手指擦一擦！'),
    'snow.hint': say('shuangshuang', '手指按住雪地，来回擦，来回擦！', '一闪一闪的地方，下面有东西哦！'),
    'snow.ball': say('shuangshuang', '哈哈哈，是一个大皮球！'),
    'snow.train': say('shuangshuang', '呜呜！小火车开出来啦！'),
    'snow.horn': say('shuangshuang', '嘀嘀嗒！是一把小喇叭！'),
    'snow.boot': say('shuangshuang', '哈哈，是谁丢了一只小雨靴？'),
    'snow.drum': say('shuangshuang', '咚咚咚！雪里有一面小鼓！'),
    'snow.kite': say('shuangshuang', '哇，风筝也在雪里睡觉呀！'),
    'snow.thx.rain': say('rain', '是我的！找到啦，找到啦！'),
    'snow.thx.hoist': say('hoist', '哎呀，原来它在这里呀！谢谢你！'),
    'snow.thx.stars': say('stars', '我找了好久呢，谢谢小队长。'),
    'snow.thx.shells': say('shells', '哈，我的宝贝回来咯！'),
    'snow.thx.bridge': say('bridge', '太好了，我又能玩啦！'),
    'snow.ice': say('shuangshuang', '看，下面是冰湖！我们把冰里的灯擦亮吧！'),
    'snow.iceHint': say('shuangshuang', '冰下面有灯光，快用手指擦擦看！'),
    'snow.lamp': say('shuangshuang', '亮啦！冰湖在对我们眨眼睛！', '哈哈，又亮了一盏！'),
    'snow.iceEnd': say('shuangshuang', '哇，整个冰湖都亮了！小鱼也来看灯啦！'),
    'snow.road': say('shuangshuang', '雪下面有滑雪道！顺着小旗子，把路扫开吧！'),
    'snow.roadHint': say('shuangshuang', '小旗子那里还有雪，来回擦一擦！'),
    'snow.half': say('shuangshuang', '哈哈，路越来越长啦！接着扫！'),
    'snow.ride': say('shuangshuang', '滑雪道通啦！大家坐稳，出发咯！'),
    'snow.end': [...say('shuangshuang', '哈哈哈，太好玩啦！小队长，你是扫雪大王！'), ...say('hoist', '呜呼！滑得真开心！谢谢小队长！')]
  });

  // ---------- 小工具 ----------
  // 和屏幕露出来的范围 f 一样大的贴图
  const mk = (f, k) => { const v = document.createElement('canvas'), c = v.getContext('2d'); v.width = Math.ceil(f.w * k); v.height = Math.ceil(f.h * k); c.scale(k, k); c.translate(-f.l, -f.t); c.lineCap = c.lineJoin = 'round'; return c; };
  const vg = (c, a, b, ...s) => { const l = c.createLinearGradient(0, a, 0, b); s.forEach((v, i) => l.addColorStop(i / (s.length - 1), v)); return l; };
  const ell = (c, x, y, a, b, col, lw = 0) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); blob(c, col, lw); };
  const shp = (c, col, lw, ...p) => { c.beginPath(); p.forEach(q => c.lineTo(q[0], q[1])); c.closePath(); blob(c, col, lw); };
  const line = (c, col, w, ...p) => { c.beginPath(); p.forEach(q => c.lineTo(q[0], q[1])); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
  const halo = (c, x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;

  // ---------- 埋着的玩具 ----------
  // 内容表 snow：每局埋三四件，按完成次数接着往下轮。再加一件，在新文件里 pack('snow', [{ … }]) 就行
  //   id        同时要登记台词「snow.<id>」，找到时说
  //   draw(c)   以中心为原点，约 100×100
  pack('snow', [
    { id: 'ball', draw(c) {
      const cols = ['#ff7a5c', '#fff6e6', '#ffd24d', '#fff6e6', '#58b8ec', '#fff6e6'];
      cols.forEach((q, i) => { c.beginPath(); c.moveTo(-6, -8); c.arc(0, 0, 45, i * TAU / 6 - 0.3, (i + 1) * TAU / 6 - 0.3); c.closePath(); blob(c, q, 4); });
      c.beginPath(); c.arc(0, 0, 45, 0, TAU); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); ell(c, -6, -8, 9, 9, '#ff7a5c', 4);
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-22, -25, 10, 6, -0.7, 0, TAU); c.fill();
    } },
    { id: 'train', draw(c) {
      rr(c, -46, -40, 44, 58, 8); blob(c, '#ff7a5c', 5); rr(c, -36, -29, 25, 24, 6); blob(c, '#cdeffc', 4); rr(c, -54, -50, 60, 14, 6); blob(c, '#ffd24d', 5);
      rr(c, -6, -14, 54, 32, 12); blob(c, '#58b8ec', 5); shp(c, '#ffd24d', 5, [22, -14], [17, -40], [43, -40], [38, -14]); ell(c, 49, 4, 6, 8, '#fff6c0', 4);
      for (const [x, r] of [[-28, 17], [12, 13], [40, 13]]) { ell(c, x, 45 - r, r, r, '#6b6f86', 5); ell(c, x, 45 - r, r * 0.4, r * 0.4, '#ffd24d'); }
    } },
    { id: 'horn', draw(c) {
      c.save(); c.rotate(-0.35); line(c, INK, 20, [-46, 0], [10, 0]); line(c, '#ffc93d', 11, [-46, 0], [10, 0]);
      c.beginPath(); c.moveTo(4, -8); c.quadraticCurveTo(28, -12, 46, -36); c.lineTo(46, 36); c.quadraticCurveTo(28, 12, 4, 8); c.closePath(); blob(c, '#ffc93d', 5);
      ell(c, 46, 0, 10, 36, '#ffe9a0', 5); c.beginPath(); c.ellipse(-14, 14, 20, 15, 0, 0, TAU); c.strokeStyle = INK; c.lineWidth = 15; c.stroke(); c.strokeStyle = '#ffc93d'; c.lineWidth = 7; c.stroke();
      rr(c, -58, -9, 14, 18, 5); blob(c, '#ff7a5c', 4); for (const x of [-26, -13, 0]) ell(c, x, -14, 5, 6, '#ff7a5c', 3.5); c.restore();
    } },
    { id: 'boot', draw(c) {
      c.beginPath(); c.moveTo(-32, -44); c.lineTo(10, -44); c.lineTo(12, 2); c.bezierCurveTo(40, 4, 48, 18, 46, 36); c.lineTo(-34, 36); c.quadraticCurveTo(-28, -4, -32, -44); c.closePath(); blob(c, '#ffc93d', 5);
      rr(c, -40, -52, 58, 18, 8); blob(c, '#4db37f', 5); rr(c, -40, 32, 90, 13, 6); blob(c, '#4db37f', 5); CP.art.star(c, -9, -8, 13, { color: '#ffffff' });
    } },
    { id: 'drum', draw(c) {
      c.beginPath(); c.moveTo(-44, -18); c.lineTo(-40, 28); c.quadraticCurveTo(0, 50, 40, 28); c.lineTo(44, -18); c.closePath(); blob(c, '#ff7a5c', 5);
      line(c, '#ffe08a', 6, [-41, -2], [-22, 34], [0, 2], [22, 34], [41, -2]); ell(c, 0, -18, 45, 17, '#fff8ea', 5);
      for (const s of [-1, 1]) { line(c, INK, 11, [s * 44, -50], [s * 8, -20]); line(c, '#e0a35e', 5, [s * 44, -50], [s * 8, -20]); ell(c, s * 8, -20, 8, 7, '#ffd24d', 4); }
    } },
    { id: 'kite', draw(c) {
      c.beginPath(); c.moveTo(-14, 26); c.quadraticCurveTo(-46, 24, -34, 44); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); shp(c, '#ffd24d', 4, [-34, 44], [-50, 34], [-48, 52]); shp(c, '#ffd24d', 4, [-34, 44], [-18, 38], [-20, 54]);
      c.save(); c.translate(6, -6); c.rotate(0.35); shp(c, '#58b8ec', 5, [0, -48], [36, -6], [0, 44], [-36, -6]); shp(c, '#6fd08e', 4, [0, -48], [36, -6], [0, -6]); shp(c, '#ff9a4d', 4, [-36, -6], [0, -6], [0, 44]); c.restore();
    } }
  ]);
  const toyArt = (c, id) => pack('snow').find(q => q.id === id).draw(c);

  // ---------- 冰下的灯：lit 0 灰暗 → 1 点亮 ----------
  const GLASS = ['#ffd24d', '#6fe0b4', '#ff9a5c', '#7cc4ff', '#fff0a0'], RGB = ['255,222,110', '130,245,200', '255,170,110', '150,215,255', '255,246,180'];
  const MARK = [ // 灯面图案
    c => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 9 : 19; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); },
    c => { c.beginPath(); c.arc(0, 0, 18, 0.4, TAU - 0.9); c.quadraticCurveTo(-3, 0, Math.cos(0.4) * 18, Math.sin(0.4) * 18); c.closePath(); },
    c => { c.beginPath(); c.moveTo(0, 18); c.bezierCurveTo(-32, -4, -16, -28, 0, -10); c.bezierCurveTo(16, -28, 32, -4, 0, 18); c.closePath(); },
    c => { c.beginPath(); c.moveTo(0, -22); c.bezierCurveTo(6, -6, 17, 0, 15, 9); c.arc(0, 7, 15, 0.1, PI - 0.1); c.bezierCurveTo(-17, 0, -6, -6, 0, -22); c.closePath(); },
    c => { c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.closePath(); }
  ];
  function lantern(c, x, y, i, lit, t) {
    c.save(); c.translate(x, y + Math.sin(t * 1.6 + i) * 3);
    if (lit > 0) halo(c, 0, 0, 150, RGB[i], (0.72 + Math.sin(t * 3 + i * 2) * 0.1) * lit);
    const s = 1 + Math.sin(clamp(lit, 0, 1) * PI) * 0.35; c.scale(s, s);
    ell(c, 0, 0, 43, 43, '#5f7fa8', 5); ell(c, 0, 0, 34, 34, '#8ba9c8', 4);
    if (lit > 0) { c.globalAlpha *= clamp(lit, 0, 1); ell(c, 0, 0, 34, 34, GLASS[i], 4); }
    MARK[i](c); c.globalAlpha = 1; blob(c, lit > 0.5 ? '#ffffff' : '#a9c1d8', 3.5);
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 26, PI * 1.05, PI * 1.35); c.stroke();
    c.restore();
  }

  // ---------- 滑雪道：几条控制线，重玩轮换 ----------
  const ROADS = () => pick([
    [[150, 300], [430, 318], [810, 335], [1050, 415], [820, 498], [440, 520], [300, 598], [600, 660], [1110, 640]],
    [[1080, 300], [820, 330], [430, 325], [200, 405], [430, 490], [830, 505], [1010, 590], [690, 660], [190, 645]],
    [[160, 300], [360, 380], [640, 330], [920, 330], [1090, 440], [860, 530], [560, 470], [270, 540], [420, 645], [1090, 650]]
  ], [
    [[590, 575], [350, 590], [120, 660], [200, 775], [480, 800], [615, 890], [490, 985], [240, 985], [105, 1070], [300, 1160], [545, 1185]],
    [[130, 575], [330, 640], [590, 620], [610, 760], [380, 810], [130, 830], [120, 960], [370, 1000], [610, 990], [610, 1110], [350, 1130], [170, 1185]],
    [[130, 575], [370, 600], [600, 660], [540, 790], [270, 800], [105, 890], [260, 990], [520, 985], [610, 1090], [420, 1165], [170, 1185]]
  ]);
  const wide = y => pick(0.62 + (y - 300) / 360 * 0.5, 0.76 + (y - 575) / 610 * 0.36); // 越近越宽
  function trackOf(p) {
    const raw = []; // 平滑曲线，再按长度等距取点
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
      for (let j = 0; j < 24; j++) { const t = j / 24; raw.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
    }
    raw.push(p[p.length - 1]);
    const out = [{ x: raw[0][0], y: raw[0][1] }]; let need = 8;
    for (let i = 1; i < raw.length; i++) {
      let [ax, ay] = raw[i - 1]; const [bx, by] = raw[i]; let d = dist(ax, ay, bx, by);
      while (d >= need) { const k = need / d; ax += (bx - ax) * k; ay += (by - ay) * k; out.push({ x: ax, y: ay }); d -= need; need = 8; }
      need -= d;
    }
    return out;
  }

  // ---------- 三张背景：白天的村口 → 傍晚的冰湖 → 有极光的夜晚 ----------
  const TONE = [
    { sky: ['#7cc7f2', '#bfe6fa', '#fff1dc'], hill: ['#cfe6f4', '#e6f3fb'], tree: '#58a88b', wall: 1, snow: ['#ffffff', '#dfeffa'], drift: '#cbe2f2', shade: '#8fbcdc', dust: '#ffffff' },
    { sky: ['#5f86cf', '#a9b8ea', '#ffd9b0'], hill: ['#a9bbe6', '#cdd8f3'], tree: '#46798f', wall: 0, snow: ['#f3f6ff', '#c9d9f3'], drift: '#b3c7ea', shade: '#7f9dd2', dust: '#f3f6ff' },
    { sky: ['#1c2a5e', '#31508f', '#5d8fc0'], hill: ['#4d6cab', '#7391c8'], tree: '#2d5278', wall: 1, snow: ['#dce8ff', '#a9c0ea'], drift: '#93ade0', shade: '#5d7bbd', dust: '#e6efff' }
  ];
  function tree(c, x, y, s, col, snow) {
    c.save(); c.translate(x, y); c.scale(s, s); rr(c, -7, -16, 14, 22, 4); blob(c, '#9a6f50', 4);
    for (const [w, a, b] of [[42, -10, -58], [33, -42, -86], [23, -72, -112]]) { shp(c, col, 5, [-w, a], [0, b], [w, a]); shp(c, snow, 0, [-w * 0.45, a - (a - b) * 0.5], [0, b + 4], [w * 0.45, a - (a - b) * 0.5], [w * 0.2, a - (a - b) * 0.4], [0, a - (a - b) * 0.52], [-w * 0.2, a - (a - b) * 0.4]); }
    c.restore();
  }
  function house(c, x, y, s, wall, snow, lit) {
    c.save(); c.translate(x, y); c.scale(s, s); rr(c, -36, -46, 72, 52, 6); blob(c, wall, 5); rr(c, 16, -92, 16, 34, 3); blob(c, '#d98a63', 4);
    c.beginPath(); c.moveTo(-52, -40); c.quadraticCurveTo(-22, -84, 0, -92); c.quadraticCurveTo(22, -84, 52, -40); c.quadraticCurveTo(38, -30, 26, -40); c.quadraticCurveTo(12, -30, 0, -40); c.quadraticCurveTo(-14, -30, -26, -40); c.quadraticCurveTo(-40, -30, -52, -40); c.closePath(); blob(c, snow, 5);
    rr(c, -24, -24, 20, 18, 4); blob(c, lit ? '#ffdf7a' : '#cdeffc', 4); rr(c, 6, -24, 18, 30, 7); blob(c, '#d98a63', 4); c.restore();
  }
  // 画满整块屏幕：天空往上、雪地往下、山和树往两边接着画
  function scenery(c, f, k, road) {
    const q = TONE[k], r = seeded(17 + k * 31), X = () => f.l + r() * f.w, deep = f.b - TOP, more = f.w * deep / (1280 * 458); // more：地面比横版舞台大几倍
    c.fillStyle = vg(c, 0, TOP + 20, ...q.sky); c.fillRect(f.l, f.t, f.w, f.h);
    if (k === 0) { const x = pick(640, 400), y = pick(88, 108); halo(c, x, y, 180, '255,240,180', 0.9); ell(c, x, y, 42, 42, '#fff0a8'); }
    if (k === 1) { const x = pick(900, 520), y = 222 + UP; halo(c, x, y + 8, 240, '255,214,150', 0.9); ell(c, x, y, 46, 46, '#ffe3a0'); }
    if (k === 2) for (let i = 0; i < 90 * f.w * (TOP - 42 - f.t) / (1280 * 220); i++) { c.globalAlpha = 0.3 + r() * 0.6; ell(c, X(), f.t + r() * (TOP - 42 - f.t), 0.8 + r() * 1.7, 0.8 + r() * 1.7, '#fffbe0'); } c.globalAlpha = 1;
    // 远处雪山
    c.save(); c.translate(0, UP);
    for (const [x, h, w] of pick([[-220, 120, 220], [90, 150, 230], [360, 110, 210], [700, 140, 260], [1010, 120, 220], [1240, 160, 230], [1510, 130, 230]], [[-70, 150, 200], [150, 190, 230], [400, 130, 200], [610, 210, 250], [830, 150, 200]])) {
      const g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, q.hill[1]); g.addColorStop(0.46, q.hill[1]); g.addColorStop(0.8, q.hill[0]); g.addColorStop(1, q.hill[0]);
      c.beginPath(); c.moveTo(x - w, 290); c.quadraticCurveTo(x - w * 0.35, 250 - h * 0.5, x, 262 - h); c.quadraticCurveTo(x + w * 0.4, 250 - h * 0.45, x + w, 290); c.closePath(); c.fillStyle = g; c.fill();
      c.beginPath(); c.moveTo(x, 262 - h); c.quadraticCurveTo(x - w * 0.12, 270 - h * 0.86, x - w * 0.2, 258 - h * 0.64); c.lineTo(x - w * 0.08, 254 - h * 0.7); c.lineTo(x, 262 - h * 0.6); c.lineTo(x + w * 0.09, 254 - h * 0.7); c.lineTo(x + w * 0.2, 258 - h * 0.62); c.quadraticCurveTo(x + w * 0.1, 270 - h * 0.86, x, 262 - h); c.fillStyle = q.snow[0]; c.globalAlpha = 0.85; c.fill(); c.globalAlpha = 1;
    }
    c.fillStyle = q.snow[1]; c.beginPath(); c.moveTo(f.l, 300); for (let x = f.l; x <= f.r + 20; x += 20) c.lineTo(x, 236 + Math.sin(x / 120 + k) * 9); c.lineTo(f.r + 20, 300); c.fill();
    const far = pick([[-60, 0.55], [-170, 0.7], [36, 0.62], [420, 0.5], [505, 0.62], [800, 0.55], [880, 0.46], [1252, 0.72], [1150, 0.5], [1350, 0.55], [1460, 0.68]], [[-80, 0.8], [30, 0.86], [205, 0.7], [475, 0.72], [560, 0.6], [692, 0.9], [790, 0.75]]);
    far.forEach(([x, s]) => tree(c, x, 254, s, q.tree, q.snow[0]));
    if (q.wall) { house(c, pick(362, 118), 254, pick(0.62, 0.8), '#ffe6c4', q.snow[0], k === 2); house(c, pick(716, 385), 256, pick(0.7, 0.95), '#ffd6b8', q.snow[0], k === 2); }
    c.restore();
    // 雪下面的地
    if (k === 0) { // 带霜的草地和小石板
      c.fillStyle = vg(c, TOP, H, '#b9e3c4', '#86cda4', '#6dbd93'); c.fillRect(f.l, TOP + 9, f.w, deep);
      for (let i = 0; i < 90 * more; i++) { const x = X(), y = TOP + 20 + r() * (deep - 28); line(c, i % 3 ? '#5fae83' : '#d6f3dc', 4, [x - 7, y - 9], [x, y], [x + 1, y - 12], [x, y], [x + 8, y - 8]); }
      for (let i = 0; i < 26 * more; i++) { const x = X(), y = TOP + 40 + r() * (deep - 58), w = 24 + r() * 14; ell(c, x, y + 4, w, w * 0.46, '#74a98f'); ell(c, x, y, w, w * 0.46, '#dcebe6'); }
      for (let i = 0; i < 44 * more; i++) { const x = X(), y = TOP + 30 + r() * (deep - 38), col = ['#ffffff', '#ffe07a', '#8fd6ff'][i % 3]; for (let j = 0; j < 5; j++) ell(c, x + Math.cos(j * TAU / 5) * 6, y + Math.sin(j * TAU / 5) * 5, 4.6, 4, col); ell(c, x, y, 3.4, 3, '#ffab3d'); }
    } else if (k === 1) { // 冰湖
      c.fillStyle = vg(c, TOP, H, '#b9cdee', '#9fb8e2'); c.fillRect(f.l, TOP + 9, f.w, deep);
      const [lx, ly, lw, lh] = pick([640, 492, 582, 194], [360, 905, 338, 335]);
      ell(c, lx, ly + 2, lw + 24, lh + 16, '#6f8fc8'); ell(c, lx, ly - 4, lw + 16, lh + 10, '#e4f3ff'); ell(c, lx, ly, lw, lh, vg(c, ly - lh, ly + lh, '#8fdcf0', '#58b3e0', '#3f8fcd'));
      c.save(); c.beginPath(); c.ellipse(lx, ly, lw, lh, 0, 0, TAU); c.clip();
      for (let i = 0; i < 9; i++) { const x = r() * W * pick(1, 1.5); shp(c, 'rgba(255,255,255,.13)', 0, [x, ly - lh - 18], [x + 50 + r() * 50, ly - lh - 18], [x - 160, ly + lh + 14], [x - 250, ly + lh + 14]); }
      for (let i = 0; i < 15; i++) { let x = lx - lw * 0.91 + r() * lw * 1.82, y = ly - lh * 0.88 + r() * lh * 1.76; const p = [[x, y]]; for (let j = 0; j < 4; j++) { x += r() * 60 - 14; y += r() * 40 - 20; p.push([x, y]); } line(c, 'rgba(255,255,255,.5)', 3, ...p); line(c, 'rgba(255,255,255,.4)', 2, p[2], [p[2][0] + 16, p[2][1] + 24]); }
      c.restore();
    } else { // 夜里的滑雪道
      c.fillStyle = vg(c, TOP, H, '#6f8fcb', '#4f6fb3', '#42609f'); c.fillRect(f.l, TOP + 9, f.w, deep);
      for (let i = 0; i < 90 * more; i++) { c.globalAlpha = 0.5; ell(c, X(), TOP + 14 + r() * (deep - 18), 9 + r() * 16, 3 + r() * 3, i % 2 ? '#86a5dc' : '#3f5c9b'); } c.globalAlpha = 1;
      for (const [w, col, dy] of [[86, '#2f4a86', 7], [80, '#f2f9ff', 0], [64, '#8fdcf4', 0], [40, '#b8efff', 0]]) for (const p of road) ell(c, p.x, p.y + dy, w * wide(p.y) * 0.52, w * wide(p.y) * 0.4, col);
      for (let i = 0; i < road.length - 3; i += 7) { const a = road[i], b = road[i + 3], s = wide(a.y); for (const d of [-9, 9]) line(c, 'rgba(255,255,255,.75)', 3.5 * s, [a.x, a.y + d * s], [b.x, b.y + d * s]); }
      const e = road[road.length - 1], cols = ['#ff7a5c', '#ffd24d', '#6fd08e', '#ff9a4d', '#8fd6ff']; // 终点的彩旗门
      for (const s of [-1, 1]) { line(c, INK, 15, [e.x + s * 88, e.y + 16], [e.x + s * 88, e.y - 118]); line(c, '#ffffff', 7, [e.x + s * 88, e.y + 16], [e.x + s * 88, e.y - 118]); ell(c, e.x + s * 88, e.y - 124, 11, 11, '#ffd24d', 5); }
      const sag = t => [e.x - 88 + 176 * t, e.y - 112 + Math.sin(t * PI) * 22]; line(c, INK, 5, ...Array.from({ length: 13 }, (_, i) => sag(i / 12)));
      cols.forEach((q, i) => { const a = sag((i + 0.2) / 5), b = sag((i + 0.8) / 5); shp(c, q, 4, a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 26]); });
    }
  }

  mission('snow', {
    name: '扫雪寻宝', by: 'shuangshuang', host: 'hoist', ground: 'hoist', color: '#3f9fcb', music: 'play', tall: true,
    thanks: ['路扫好啦，玩具也回来啦！我还想再滑一次！'],
    emblem(ctx, { shape, poly }) { // 雪堆里冒出一颗星星，旁边插着小雪铲
      const star = []; for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 13 : 27; star.push([-8 + Math.cos(a) * r, -8 + Math.sin(a) * r]); }
      shape(ctx, '#ffd84d', 5, poly(ctx, ...star));
      ctx.save(); ctx.translate(26, -6); ctx.rotate(0.32); shape(ctx, '#e0a35e', 4, () => ctx.rect(-4, -36, 8, 48)); shape(ctx, '#e0a35e', 4, () => ctx.rect(-12, -40, 24, 8)); ctx.restore();
      shape(ctx, '#ffffff', 5, () => { ctx.moveTo(-46, 34); ctx.bezierCurveTo(-44, 8, -24, 2, -10, 12); ctx.bezierCurveTo(2, -4, 26, 0, 30, 14); ctx.bezierCurveTo(44, 12, 48, 26, 46, 34); ctx.closePath(); });
    }
  }, g => {
    const U = CP.util, lv = g.level, two = g.two;
    const N = [[3, 3, 4], [3, 4, 5], [5, 6, 7]].map(a => a[lv]), BR = [68, 62, 56][lv], NEED = [0.58, 0.62, 0.66][lv], CUE = [1, 0.75, 0.5][lv];
    const folk = U.shuffle(['hoist', ...U.shuffle(['rain', 'stars', 'shells', 'bridge']).slice(0, 3)]);
    const roads = ROADS(), variant = g.times % roads.length, road = trackOf(roads[variant]), at = k => road[clamp(Math.round(k * (road.length - 1)), 0, road.length - 1)];
    const left = road[road.length - 1].x < road[0].x ? -1 : 1; // 出口在哪一边

    // 目标：玩具 / 灯 / 一段路。pts 是盖在上面的雪格，全用它统计进度，不读像素
    const flip = g.times % 2 ? -1 : 1, spot = (x, y, r, more) => {
      const pts = []; for (let a = -r; a <= r; a += 13) for (let b = -r; b <= r; b += 13) if (a * a + b * b <= r * r) pts.push({ x: x + a, y: y + b, on: true });
      return { x, y, r, pts, n: pts.length, gone: 0, found: false, t: 0, melt: 0, home: false, ...more };
    };
    const seat = i => pick(640 + (i - (N[0] - 1) / 2) * [370, 370, 285][lv], 360 + (i - (N[0] - 1) / 2) * [235, 235, 178][lv]);
    // 竖版的位置按个数排成左右错开的几排，flip 时左右对调
    const zig = (list, i, dx, dy) => [360 + (list[i][0] - 360) * flip + U.rand(-dx, dx), list[i][1] + U.rand(-dy, dy)];
    const PT = { 3: [[185, 690], [520, 870], [215, 1080]], 4: [[185, 680], [530, 760], [195, 950], [525, 1080]] };
    const PL = { 3: [[240, 720], [500, 890], [235, 1070]], 4: [[235, 720], [500, 790], [205, 955], [480, 1080]], 5: [[360, 665], [165, 805], [545, 835], [225, 1010], [485, 1095]] };
    const toys = pack('snow'), pickToy = i => toys[(g.times * N[0] + i) % toys.length].id, order = U.shuffle([...Array(N[0]).keys()]);
    const stages = [
      Array.from({ length: N[0] }, (_, i) => spot(...pick([640 + (i - (N[0] - 1) / 2) * [380, 380, 285][lv] + U.rand(-45, 45), (i % 2 ? 1 : -1) * flip * 82 + 482 + U.rand(-28, 28)], CP.tall && zig(PT[N[0]], i, 40, 28)), 70, { toy: pickToy(i), who: order[i], tilt: U.rand(-0.3, 0.3) })),
      Array.from({ length: N[1] }, (_, i) => spot(...pick([640 + (i - (N[1] - 1) / 2) * [300, 240, 200][lv] + U.rand(-22, 22), 492 + (i % 2 ? -1 : 1) * flip * 74 + U.rand(-14, 14)], CP.tall && zig(PL[N[1]], i, 18, 14)), 60, { lamp: (i + g.times * 2) % 5 })),
      Array.from({ length: N[2] }, (_, i) => { const k = (i + 0.5) / N[2], p = at(k); return spot(p.x, p.y, 48, { k }); })
    ];

    // 雪：上面一层白雪，下面一层蓝色的厚度，用同一把刷子擦
    const COLS = pick(40, 23), ROWS = pick(23, 40), ROW0 = pick(9, 16); let snow, thick, box, cells;
    function cover(k) {
      const f = box = CP.frame(), sharp = clamp(document.getElementById('game').width / f.w, 1.25, 2.5); // 和主画布一样清楚，盖满整块屏幕
      snow = mk(f, sharp); thick = mk(f, 1.25);
      const q = TONE[k], r = seeded(91 + k * 7 + g.times), X = () => f.l + r() * f.w, deep = f.b - TOP, more = f.w * deep / (1280 * 458);
      const edge = c => { c.beginPath(); c.moveTo(f.l - 10, f.b + 10); for (let x = f.l - 10; x <= f.r + 30; x += 20) c.lineTo(x, TOP - 4 + Math.sin(x / 74 + k * 2) * 6 + Math.sin(x / 31) * 3); c.lineTo(f.r + 30, f.b + 10); c.closePath(); };
      for (const c of [snow, thick]) { edge(c); c.fillStyle = c === snow ? vg(c, TOP, H, ...q.snow) : q.shade; c.fill(); }
      snow.save(); edge(snow); snow.clip(); // 起伏、小坑和闪光，只画一次
      for (let i = 0; i < 26 * more; i++) { const x = X(), y = TOP + 24 + r() * (deep - 28), w = 60 + r() * 130; snow.globalAlpha = 0.55; snow.strokeStyle = q.drift; snow.lineWidth = 5 + r() * 5; snow.beginPath(); snow.moveTo(x - w, y); snow.quadraticCurveTo(x, y - 16 - r() * 16, x + w, y + 4); snow.stroke(); }
      for (const s of stages[k]) { // 埋着东西的地方鼓起小雪包
        const R = s.r * 1.15, g1 = snow.createRadialGradient(s.x - R * 0.3, s.y - R * 0.45, R * 0.1, s.x, s.y, R); g1.addColorStop(0, '#ffffff'); g1.addColorStop(0.6, q.snow[0]); g1.addColorStop(1, q.drift);
        snow.globalAlpha = 0.95; snow.fillStyle = g1; snow.beginPath(); snow.ellipse(s.x, s.y, R, R * 0.72, 0, 0, TAU); snow.fill();
      }
      snow.globalAlpha = 0.9; for (let i = 0; i < 110 * more; i++) { snow.fillStyle = i % 3 ? '#fff' : q.drift; const a = 1.5 + r() * 2.4; snow.beginPath(); snow.arc(X(), TOP + 10 + r() * (deep - 14), a, 0, TAU); snow.fill(); }
      snow.restore(); snow.globalAlpha = 1;
      for (const c of [snow, thick]) c.globalCompositeOperation = 'destination-out';
    }
    // 玩到一半屏幕尺寸变了：重新铺一层雪，把已经擦开的样子搬过去
    function refit() {
      const f = CP.frame(); if (Math.abs(f.w - box.w) + Math.abs(f.h - box.h) < 1) return;
      const old = [snow, thick], b = box; cover(k);
      [snow, thick].forEach((c, i) => { c.clearRect(b.l, b.t, b.w, b.h); c.globalCompositeOperation = 'source-over'; c.drawImage(old[i].canvas, b.l, b.t, b.w, b.h); c.globalCompositeOperation = 'destination-out'; });
    }
    const fresh = () => { cells = new Uint8Array(COLS * ROWS).fill(1); };

    let k = 0, st = 'wipe', tm = 0, melted = 0, quiet = 0, touched = -9, lx = W / 2, ly = H / 2, beat = 0, waves = 0, tapped = -1, tapT = 0; // wipe → cheer → pan → …→ ride
    const ship = { x: W / 2, y: pick(86, 212), vx: 0 }, dust = [], cur = () => stages[k], open = () => cur().filter(s => !s.found);
    cover(0); fresh();

    function rub(x, y, r) { // 擦掉一块，边缘带小圆齿
      const j = () => U.rand(-0.42, 0.42) * r;
      for (const c of [snow, thick]) c.beginPath();
      for (const [a, b, q] of [[0, 0, r], [j(), j(), r * 0.72], [j(), j(), r * 0.72]]) for (const c of [snow, thick]) { c.moveTo(x + a + q, y + b); c.arc(x + a, y + b, q, 0, TAU); }
      snow.fill(); thick.fill();
      let news = 0; const cw = W / COLS, ch = H / ROWS;
      for (let i = Math.max(0, Math.floor((x - r) / cw)); i <= Math.min(COLS - 1, (x + r) / cw); i++) for (let q = Math.max(ROW0, Math.floor((y - r) / ch)); q <= Math.min(ROWS - 1, (y + r) / ch); q++) {
        const n = q * COLS + i; if (cells[n] && dist((i + 0.5) * cw, (q + 0.5) * ch, x, y) < r) { cells[n] = 0; news++; }
      }
      for (let i = 0; i < Math.min(5, news + 1) && news && dust.length < 70; i++) dust.push({ x: x + U.rand(-r, r) * 0.7, y: y + U.rand(-r, r) * 0.5, vx: U.rand(-150, 150), vy: U.rand(-260, -70), l: 1, r: U.rand(5, 13) });
      for (const s of cur()) if (!s.found && dist(s.x, s.y, x, y) < s.r + r) {
        for (const p of s.pts) if (p.on && dist(p.x, p.y, x, y) < r) { p.on = false; s.gone++; }
        if (s.gone >= s.n * NEED) find(s);
      }
      return news;
    }
    function find(s) {
      if (s.found) return;
      s.found = true; s.t = 0; quiet = 0; sfx('star'); burst(s.x, s.y, s.lamp !== undefined ? GLASS[s.lamp] : '#ffe27a', 16);
      const n = cur().length - open().length, last = n === cur().length;
      if (k === 0) { sfx('pop'); g.say('snow.' + s.toy); if (!last) g.turn(); }
      if (k === 1 && !last) { g.say('snow.lamp'); if (n % 2 === 0) g.turn(); }
      if (k === 2) { sfx('good'); if (!last && n === Math.ceil(N[2] / 2)) g.say('snow.half'); if (!last && n % 3 === 0) g.turn(); }
      if (last) { st = 'cheer'; tm = 0; if (k === 1) { sfx('grow'); g.say('snow.iceEnd'); } if (k === 2) sfx('grow'); g.turn(); }
    }
    function sweep(x, y) {
      const n = Math.max(1, Math.ceil(dist(lx, ly, x, y) / 22)); let news = 0;
      for (let i = 1; i <= n && st === 'wipe'; i++) { const a = lx + (x - lx) * i / n, b = ly + (y - ly) * i / n; if (b > TOP - 30) news += rub(a, b, BR); }
      lx = x; ly = y; touched = g.t;
      if (news > 1 && g.t - beat > 0.42) { beat = g.t; sfx('whoosh'); }
    }
    const post = i => ({ x: seat(i), y: TOP + 10 }), hold = pick(62, lv === 2 ? 48 : 62); // 失主站的位置，玩具拿在身边多远
    const DUR = 1.15; // 玩具飞回去的时间

    const cheerLen = () => k === 0 ? 3.4 : k === 1 ? 3.2 : 1.3;
    function drawStage(ctx, q, t, live) {
      const f = CP.frame(), A = pick(0, 150); // A：极光往下挪多少
      CP.backdrop(ctx, 'snow' + q + (q === 2 ? '-' + variant : ''), (c, f) => scenery(c, f, q, road));
      if (q === 2) { // 极光
        ctx.save(); ctx.globalAlpha = 0.5;
        for (let i = 0; i < 3; i++) {
          const gr = ctx.createLinearGradient(0, A + 20 + i * 24, 0, A + 170 + i * 16); gr.addColorStop(0, 'rgba(120,200,255,0)'); gr.addColorStop(0.7, ['#5df0c4', '#6fd8ff', '#8ff5d4'][i]); gr.addColorStop(1, 'rgba(90,240,200,0)'); ctx.fillStyle = gr;
          const y = x => A + 70 + i * 26 + Math.sin(x / 170 + t * 0.5 + i * 2) * 26; ctx.beginPath(); const n = Math.ceil(f.w / 50); for (let j = 0; j <= n; j++) { const x = f.l + f.w * j / n; ctx.lineTo(x, y(x) - 50); } for (let j = n; j >= 0; j--) { const x = f.l + f.w * j / n; ctx.lineTo(x, y(x) + 70); } ctx.fill();
        }
        ctx.restore();
      }
      const list = stages[q];
      if (q === 1) { // 冰下游动的小鱼
        const glad = list.every(s => s.found);
        for (let i = 0; i < 4; i++) {
          const p = (t * (glad ? 0.09 : 0.04) + i * 0.27) % 1, d = i % 2 ? -1 : 1, x = W / 2 + d * (p - 0.5) * pick(880, 560), y = pick(420 + i * 46, 745 + i * 105) + Math.sin(t * 1.5 + i) * 12;
          ctx.save(); ctx.globalAlpha = Math.sin(p * PI) * (glad ? 0.95 : 0.5); ctx.translate(x, y); ctx.scale(d * (glad ? 1.15 : 1), glad ? 1.15 : 1); const col = glad ? ['#ffb35c', '#ffe27a', '#7ff0cf', '#ffffff'][i] : '#3277b5';
          ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-40, -13 + Math.sin(t * 9 + i) * 4); ctx.lineTo(-40, 13 + Math.sin(t * 9 + i) * 4); ctx.closePath(); ctx.ellipse(0, 0, 26, 14, 0, PI, PI * 3); ctx.fillStyle = col; ctx.fill(); if (glad) { ctx.strokeStyle = '#2f6ba6'; ctx.lineWidth = 3; ctx.stroke(); } ell(ctx, 13, -3, 3, 3.6, '#24507e'); ctx.restore();
        }
        list.forEach(s => lantern(ctx, s.x, s.y, s.lamp, s.found ? Math.min(1, s.t / 0.45) : 0, t));
      }
      if (q === 0) for (const s of list) if (!s.found) { ell(ctx, s.x, s.y + 42, 46, 12, 'rgba(50,110,90,.25)'); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.tilt); ctx.scale(1.12, 1.12); toyArt(ctx, s.toy); ctx.restore(); }
      if (!live) return;
      // 雪
      if (melted < 1) {
        ctx.globalAlpha = 1 - melted; ctx.drawImage(thick.canvas, box.l, box.t + 9, box.w, box.h); ctx.drawImage(snow.canvas, box.l, box.t, box.w, box.h); ctx.globalAlpha = 1;
        if (melted === 0) for (const [i, s] of list.entries()) if (!s.found) { // 雪下面透出的光
          const a = Math.max(0, Math.sin(t * 2.3 + i * 2.1)); halo(ctx, s.x, s.y, 84, q === 1 ? RGB[s.lamp] : '255,216,90', (0.2 + a * 0.35) * CUE);
          for (let j = 0; j < 2; j++) { const b = Math.max(0, Math.sin(t * 3 + i * 2 + j * 2.4)) * CUE; if (b > 0.1) CP.art.star(ctx, s.x + (j ? 34 : -30), s.y + (j ? -26 : 12), 15 * b, { color: '#fff3b0' }); }
          if (s.melt > 0) { ctx.save(); ctx.globalAlpha = 0.5; shp(ctx, '#fff0a0', 0, [s.x - 46, TOP - 200], [s.x + 46, TOP - 200], [s.x + 80, s.y + 20], [s.x - 80, s.y + 20]); ctx.restore(); }
        }
      }
      if (q === 2) list.forEach((s, i) => { // 路边的小旗子，扫开就变成亮着的路灯
        const w = wide(s.y), x = s.x, y = s.y - 34 * w, up = s.found ? U.ease(Math.min(1, s.t / 0.4)) : 0;
        ctx.save(); ctx.translate(x, y); ctx.scale(w, w); if (up) halo(ctx, 0, -46, 90, '255,226,120', 0.7 * up);
        line(ctx, INK, 11, [0, 4], [0, -46]); line(ctx, '#fff', 5, [0, 4], [0, -46]);
        if (up) ell(ctx, 0, -50, 13 * up, 14 * up, '#ffe27a', 5);
        else { ctx.beginPath(); ctx.moveTo(0, -48); ctx.quadraticCurveTo(18, -52 + Math.sin(t * 5 + i) * 5, 36, -36); ctx.quadraticCurveTo(18, -30, 0, -20); ctx.closePath(); blob(ctx, '#ff8a4d', 5); }
        ctx.restore();
      });
    }
    function drawFolk(ctx, q, t) {
      if (q === 0) folk.slice(0, N[0]).forEach((id, i) => {
        const p = post(i), s = stages[0].find(v => v.who === i), happy = s.home, wave = tapped === i && tapT > 0;
        CP.art.resident(ctx, id, p.x, p.y, 0.66, { happy: happy || wave, talk: CP.speaking === id, wave: !happy && Math.sin(t * 0.8 + i * 2) > 0.5 });
        if (s.home) { ctx.save(); ctx.translate(p.x + hold, p.y - 34 - Math.abs(Math.sin(t * 6)) * 9); ctx.scale(0.62, 0.62); toyArt(ctx, s.toy); ctx.restore(); }
        else if (!s.found) { // 心里想着的玩具
          // 竖版人挨得近，想的东西画在头顶
          const bx = p.x + pick(88, 26), by = p.y - pick(74, 192) + Math.sin(t * 2 + i) * 3; ell(ctx, p.x + pick(44, 12), p.y - pick(42, 139), 6, 6, '#fff', 3.5); ell(ctx, bx, by, 45, 40, '#fff', 4.5); ctx.save(); ctx.translate(bx, by); ctx.scale(0.56, 0.56); toyArt(ctx, s.toy); ctx.restore();
        }
      });
      if (q === 1) folk.forEach((id, i) => CP.art.resident(ctx, id, pick([150, 300, 980, 1125], [90, 235, 485, 630])[i], TOP + 14, pick(0.58, 0.66), { happy: st === 'cheer', talk: CP.speaking === id }));
      if (q === 2 && st !== 'ride') folk.forEach((id, i) => CP.art.resident(ctx, id, road[0].x + left * (pick(-86, -72) + i * pick(78, 100)), TOP + 8, pick(0.52, 0.58), { happy: st === 'cheer', wave: i % 2 === 0, talk: CP.speaking === id }));
    }
    function sled(ctx, id, p, i, t) { // p：0..1 在滑雪道上的位置
      const a = at(p), b = at(Math.min(1, p + 0.012)), c = at(Math.max(0, p - 0.012)), w = wide(a.y) * 0.72, dir = b.x - c.x < 0 ? -1 : 1;
      ctx.save(); ctx.translate(a.x, a.y + 6 - Math.abs(Math.sin(t * 9 + i * 2)) * 4); ctx.scale(dir * w, w); ctx.rotate(clamp(Math.atan2(b.y - c.y, Math.abs(b.x - c.x)), -0.5, 0.5) * 0.7);
      ctx.save(); ctx.beginPath(); ctx.rect(-120, -240, 240, 222); ctx.clip(); CP.art.resident(ctx, id, 0, 10, 0.86, { happy: false, wave: true, talk: true, noShadow: true }); ctx.restore();
      ctx.beginPath(); ctx.moveTo(-58, 8); ctx.lineTo(48, 8); ctx.quadraticCurveTo(82, 6, 74, -28); ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.stroke(); ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 6; ctx.stroke();
      rr(ctx, -62, -30, 118, 26, 11); blob(ctx, ['#ff7a5c', '#58b8ec', '#6fd08e', '#ff9a4d'][i], 5); ctx.restore();
    }

    return {
      hello: 'snow.hello', hint: () => ['snow.hint', 'snow.iceHint', 'snow.roadHint'][k], busy: () => st !== 'wipe',
      down(x, y) {
        lx = x; ly = y;
        if (st !== 'wipe') { sfx('pop'); burst(x, y, '#fff', 6); return; }
        if (y < TOP - 10) { // 点到居民：他招招手
          tapped = k === 0 ? folk.slice(0, N[0]).findIndex((_, i) => Math.abs(post(i).x - x) < 70) : -1; tapT = 1; sfx('pop'); return;
        }
        touched = g.t; if (!rub(x, y, BR * 1.12)) sfx('pop');
      },
      move(x, y) { if (st === 'wipe') sweep(x, y); else { lx = x; ly = y; } },
      tick(dt) {
        refit(); tm += dt; tapT -= dt;
        for (let i = dust.length - 1; i >= 0; i--) { const d = dust[i]; d.l -= dt * 1.5; d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.l <= 0) dust.splice(i, 1); }
        for (const s of cur()) if (s.found) {
          s.t += dt;
          if (s.t < 0.6) { const r = s.r * (0.5 + s.t * 1.6); rubQuiet(s.x, s.y, r); // 自动露出整块
            if (k === 2) for (let i = 0; i < road.length; i += 5) if (Math.abs(i / (road.length - 1) - s.k) <= Math.min(1, s.t / 0.5) * 0.56 / N[2]) rubQuiet(road[i].x, road[i].y, 52 * wide(road[i].y)); }
          if (k === 0 && !s.home && s.t > 0.75 + DUR) { s.home = true; sfx('good'); burst(post(s.who).x + hold, TOP - 30, '#ffe27a', 12); if (st === 'cheer' || !CP.speaking) g.say('snow.thx.' + folk[s.who]); if (st === 'cheer') tm = Math.min(tm, 1.4); }
        }
        // 好久没找到：一束阳光帮忙把最近的雪晒化
        if (st === 'wipe' && g.t - touched < 3) quiet += dt;
        const wait = [11, 13, 15][lv];
        if (st === 'wipe' && quiet > wait) {
          const s = open().find(v => v.melt > 0) || open().sort((a, b) => dist(a.x, a.y, lx, ly) - dist(b.x, b.y, lx, ly))[0];
          if (s) { if (!s.melt) g.miss(); s.melt += dt; if (Math.floor(s.melt * 8) !== Math.floor((s.melt - dt) * 8)) rub(s.x, s.y, 10 + s.melt * 26); }
        }
        if (st === 'cheer') {
          if (tm > (k === 0 ? 0.6 : 0.3)) melted = Math.min(1, melted + dt * 1.1);
          if (tm > cheerLen()) {
            if (k < 2) { k++; st = 'pan'; tm = 0; melted = 0; quiet = 0; cover(k); fresh(); sfx('whoosh'); g.say(k === 1 ? 'snow.ice' : 'snow.road'); }
            else { st = 'ride'; tm = 0; sfx('transform'); g.say('snow.ride'); }
          }
        } else if (st === 'pan') { if (tm > 1.15) { st = 'wipe'; tm = 0; } }
        else if (st === 'ride') {
          if (tm > 1 && Math.floor(tm * 1.6) !== waves) { waves = Math.floor(tm * 1.6); if (tm < 6) sfx('whoosh'); }
          if (tm > 5.4 && !g.over) g.finish('snow.end');
        }
        const goal = st === 'wipe' ? clamp(lx, ...pick([420, 1080], [190, 590])) : W / 2, ox = ship.x; ship.x += (goal - ship.x) * (1 - Math.exp(-dt * 4)); ship.vx += ((ship.x - ox) / Math.max(dt, 0.001) - ship.vx) * Math.min(1, dt * 8);
      },
      draw(ctx) {
        const t = g.t;
        if (st === 'pan') {
          const e = U.ease(clamp(tm / 1.1, 0, 1)), w = CP.frame().w - 6; ctx.save(); ctx.translate(-w * e, 0); drawStage(ctx, k - 1, t, false); drawFolk(ctx, k - 1, t); ctx.translate(w, 0); drawStage(ctx, k, t, true); drawFolk(ctx, k, t); ctx.restore();
        } else { drawStage(ctx, k, t, true); drawFolk(ctx, k, t); }
        // 找到的玩具：先蹦起来，再飞回失主手里
        if (k === 0) for (const s of stages[0]) if (s.found && !s.home) {
          const a = clamp(s.t / 0.35, 0, 1), f = U.ease(clamp((s.t - 0.75) / DUR, 0, 1)), p = post(s.who), x = s.x + (p.x + hold - s.x) * f, y = s.y + (p.y - 34 - s.y) * f - Math.sin(f * PI) * 40 - Math.sin(Math.min(1, s.t / 0.7) * PI) * 46;
          halo(ctx, x, y, 110, '255,240,150', 0.85 * (1 - f)); ctx.save(); ctx.translate(x, y); ctx.rotate(s.tilt * (1 - a) + Math.sin(s.t * 14) * 0.12); const z = 1.12 + Math.sin(a * PI) * 0.4 + 0.2 * a - f * 0.7; ctx.scale(z, z); toyArt(ctx, s.toy); ctx.restore();
        }
        if (st === 'ride') folk.map((id, i) => [id, i, U.ease(clamp((tm - 0.5 - i * 0.32) / 4.6, 0, 1)) * (1 - i * 0.088)]).sort((a, b) => at(a[2]).y - at(b[2]).y).forEach(([id, i, p]) => sled(ctx, id, p, i, tm > 5.6 ? 0 : t));
        ctx.fillStyle = TONE[k].dust; for (const d of dust) { ctx.globalAlpha = clamp(d.l * 1.6, 0, 1); ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (0.5 + d.l * 0.5), 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
        // 飘雪
        ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); const f = CP.frame(); for (let i = 0; i < 34; i++) { const x = f.l + (i * 211 + Math.sin(t + i) * 26 + f.w) % f.w, y = f.t + (i * 97 + t * (24 + i % 5 * 8)) % f.h, r = 2 + i % 3; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fill();
        // 霜霜在上空用除雪灯照着手指
        const sy = ship.y + Math.sin(t * 2.2) * 6;
        if (st === 'wipe' && g.held && ly > TOP) { const a = ctx.createLinearGradient(0, sy + 20, 0, ly); a.addColorStop(0, 'rgba(255,238,150,.6)'); a.addColorStop(1, 'rgba(255,238,150,.08)'); shp(ctx, a, 0, [ship.x + 4, sy + 18], [ship.x + 20, sy + 18], [lx + BR * 0.8, ly], [lx - BR * 0.8, ly]); }
        const m = st === 'ride' ? clamp(tm / 0.9, 0, 1) : 0, sup = st === 'ride' ? clamp((tm - 0.9) / 0.9, 0, 1) : 0;
        CP.hero.draw(ctx, 'shuangshuang', ship.x, sy + m * pick(26, 60), pick(0.46, 0.54) + m * pick(0.1, 0.26), { hat: CP.save.hat, paint: CP.save.paint, morph: m, sup, power: 1, tilt: clamp(ship.vx / 2600, -0.2, 0.2), happy: st !== 'wipe' || cur().some(s => s.found && s.t < 1.6) });
        if (st !== 'ride') dots(ctx, cur().filter(s => s.found).length, cur().length, '#ffcf45');
      },
      hand(ctx, p) { // 来回擦的手势
        const s = open()[0]; if (!s) return; const x = s.x + Math.sin(p * 4.6) * 74, y = s.y + Math.sin(p * 2.3) * 16;
        ctx.save(); ctx.globalAlpha = 0.85; line(ctx, '#fff', 9, [s.x - 74, s.y], [s.x + 74, s.y]); for (const d of [-1, 1]) line(ctx, '#fff', 9, [s.x + d * 58, s.y - 15], [s.x + d * 76, s.y], [s.x + d * 58, s.y + 15]); ctx.restore();
        CP.art.hand(ctx, x, y, { press: true });
      }
    };
    function rubQuiet(x, y, r) { for (const c of [snow, thick]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } }
  });
})();
