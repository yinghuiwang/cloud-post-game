// 任务：扫雪寻宝（霜霜）。手指来回擦开积雪：先找回埋着的玩具，再擦亮冰湖下的灯，最后扫通滑雪道一起滑下去。
(function () {
  'use strict';
  const CP = window.CP, { mission, lines, say, blob, rr, face, dots, clamp, dist, sfx, burst, INK, TAU } = CP.kit;
  const W = 1280, H = 720, PI = Math.PI, TOP = 262; // TOP：雪地最远处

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
  const mk = k => { const v = document.createElement('canvas'), c = v.getContext('2d'); v.width = W * k; v.height = H * k; c.scale(k, k); c.lineCap = c.lineJoin = 'round'; return c; };
  const vg = (c, a, b, ...s) => { const l = c.createLinearGradient(0, a, 0, b); s.forEach((v, i) => l.addColorStop(i / (s.length - 1), v)); return l; };
  const ell = (c, x, y, a, b, col, lw = 0) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); blob(c, col, lw); };
  const shp = (c, col, lw, ...p) => { c.beginPath(); p.forEach(q => c.lineTo(q[0], q[1])); c.closePath(); blob(c, col, lw); };
  const line = (c, col, w, ...p) => { c.beginPath(); p.forEach(q => c.lineTo(q[0], q[1])); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
  const halo = (c, x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;

  // ---------- 埋着的玩具（约 100×100） ----------
  const TOYS = {
    ball(c) {
      const cols = ['#ff7a5c', '#fff6e6', '#ffd24d', '#fff6e6', '#58b8ec', '#fff6e6'];
      cols.forEach((q, i) => { c.beginPath(); c.moveTo(-6, -8); c.arc(0, 0, 45, i * TAU / 6 - 0.3, (i + 1) * TAU / 6 - 0.3); c.closePath(); blob(c, q, 4); });
      c.beginPath(); c.arc(0, 0, 45, 0, TAU); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); ell(c, -6, -8, 9, 9, '#ff7a5c', 4);
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-22, -25, 10, 6, -0.7, 0, TAU); c.fill();
    },
    train(c) {
      rr(c, -46, -40, 44, 58, 8); blob(c, '#ff7a5c', 5); rr(c, -36, -29, 25, 24, 6); blob(c, '#cdeffc', 4); rr(c, -54, -50, 60, 14, 6); blob(c, '#ffd24d', 5);
      rr(c, -6, -14, 54, 32, 12); blob(c, '#58b8ec', 5); shp(c, '#ffd24d', 5, [22, -14], [17, -40], [43, -40], [38, -14]); ell(c, 49, 4, 6, 8, '#fff6c0', 4);
      for (const [x, r] of [[-28, 17], [12, 13], [40, 13]]) { ell(c, x, 45 - r, r, r, '#6b6f86', 5); ell(c, x, 45 - r, r * 0.4, r * 0.4, '#ffd24d'); }
    },
    horn(c) {
      c.save(); c.rotate(-0.35); line(c, INK, 20, [-46, 0], [10, 0]); line(c, '#ffc93d', 11, [-46, 0], [10, 0]);
      c.beginPath(); c.moveTo(4, -8); c.quadraticCurveTo(28, -12, 46, -36); c.lineTo(46, 36); c.quadraticCurveTo(28, 12, 4, 8); c.closePath(); blob(c, '#ffc93d', 5);
      ell(c, 46, 0, 10, 36, '#ffe9a0', 5); c.beginPath(); c.ellipse(-14, 14, 20, 15, 0, 0, TAU); c.strokeStyle = INK; c.lineWidth = 15; c.stroke(); c.strokeStyle = '#ffc93d'; c.lineWidth = 7; c.stroke();
      rr(c, -58, -9, 14, 18, 5); blob(c, '#ff7a5c', 4); for (const x of [-26, -13, 0]) ell(c, x, -14, 5, 6, '#ff7a5c', 3.5); c.restore();
    },
    boot(c) {
      c.beginPath(); c.moveTo(-32, -44); c.lineTo(10, -44); c.lineTo(12, 2); c.bezierCurveTo(40, 4, 48, 18, 46, 36); c.lineTo(-34, 36); c.quadraticCurveTo(-28, -4, -32, -44); c.closePath(); blob(c, '#ffc93d', 5);
      rr(c, -40, -52, 58, 18, 8); blob(c, '#4db37f', 5); rr(c, -40, 32, 90, 13, 6); blob(c, '#4db37f', 5); CP.art.star(c, -9, -8, 13, { color: '#ffffff' });
    },
    drum(c) {
      c.beginPath(); c.moveTo(-44, -18); c.lineTo(-40, 28); c.quadraticCurveTo(0, 50, 40, 28); c.lineTo(44, -18); c.closePath(); blob(c, '#ff7a5c', 5);
      line(c, '#ffe08a', 6, [-41, -2], [-22, 34], [0, 2], [22, 34], [41, -2]); ell(c, 0, -18, 45, 17, '#fff8ea', 5);
      for (const s of [-1, 1]) { line(c, INK, 11, [s * 44, -50], [s * 8, -20]); line(c, '#e0a35e', 5, [s * 44, -50], [s * 8, -20]); ell(c, s * 8, -20, 8, 7, '#ffd24d', 4); }
    },
    kite(c) {
      c.beginPath(); c.moveTo(-14, 26); c.quadraticCurveTo(-46, 24, -34, 44); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); shp(c, '#ffd24d', 4, [-34, 44], [-50, 34], [-48, 52]); shp(c, '#ffd24d', 4, [-34, 44], [-18, 38], [-20, 54]);
      c.save(); c.translate(6, -6); c.rotate(0.35); shp(c, '#58b8ec', 5, [0, -48], [36, -6], [0, 44], [-36, -6]); shp(c, '#6fd08e', 4, [0, -48], [36, -6], [0, -6]); shp(c, '#ff9a4d', 4, [-36, -6], [0, -6], [0, 44]); c.restore();
    }
  };
  const NAMES = Object.keys(TOYS);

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
  const ROADS = [
    [[150, 300], [430, 318], [810, 335], [1050, 415], [820, 498], [440, 520], [300, 598], [600, 660], [1110, 640]],
    [[1080, 300], [820, 330], [430, 325], [200, 405], [430, 490], [830, 505], [1010, 590], [690, 660], [190, 645]],
    [[160, 300], [360, 380], [640, 330], [920, 330], [1090, 440], [860, 530], [560, 470], [270, 540], [420, 645], [1090, 650]]
  ];
  const wide = y => 0.62 + (y - 300) / 360 * 0.5; // 越近越宽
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
  function scenery(k, road) {
    const c = mk(1.25), q = TONE[k], r = seeded(17 + k * 31);
    c.fillStyle = vg(c, 0, TOP + 20, ...q.sky); c.fillRect(0, 0, W, H);
    if (k === 0) { halo(c, 640, 88, 180, '255,240,180', 0.9); ell(c, 640, 88, 42, 42, '#fff0a8'); }
    if (k === 1) { halo(c, 900, 230, 240, '255,214,150', 0.9); ell(c, 900, 222, 46, 46, '#ffe3a0'); }
    if (k === 2) for (let i = 0; i < 90; i++) { c.globalAlpha = 0.3 + r() * 0.6; ell(c, r() * W, r() * 220, 0.8 + r() * 1.7, 0.8 + r() * 1.7, '#fffbe0'); } c.globalAlpha = 1;
    // 远处雪山
    for (const [x, h, w] of [[90, 150, 230], [360, 110, 210], [700, 140, 260], [1010, 120, 220], [1240, 160, 230]]) {
      const g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, q.hill[1]); g.addColorStop(0.46, q.hill[1]); g.addColorStop(0.8, q.hill[0]); g.addColorStop(1, q.hill[0]);
      c.beginPath(); c.moveTo(x - w, 290); c.quadraticCurveTo(x - w * 0.35, 250 - h * 0.5, x, 262 - h); c.quadraticCurveTo(x + w * 0.4, 250 - h * 0.45, x + w, 290); c.closePath(); c.fillStyle = g; c.fill();
      c.beginPath(); c.moveTo(x, 262 - h); c.quadraticCurveTo(x - w * 0.12, 270 - h * 0.86, x - w * 0.2, 258 - h * 0.64); c.lineTo(x - w * 0.08, 254 - h * 0.7); c.lineTo(x, 262 - h * 0.6); c.lineTo(x + w * 0.09, 254 - h * 0.7); c.lineTo(x + w * 0.2, 258 - h * 0.62); c.quadraticCurveTo(x + w * 0.1, 270 - h * 0.86, x, 262 - h); c.fillStyle = q.snow[0]; c.globalAlpha = 0.85; c.fill(); c.globalAlpha = 1;
    }
    c.fillStyle = q.snow[1]; c.beginPath(); c.moveTo(0, 300); for (let x = 0; x <= W; x += 20) c.lineTo(x, 236 + Math.sin(x / 120 + k) * 9); c.lineTo(W, 300); c.fill();
    const far = [[36, 0.62], [420, 0.5], [505, 0.62], [800, 0.55], [880, 0.46], [1252, 0.72], [1150, 0.5]];
    far.forEach(([x, s]) => tree(c, x, 254, s, q.tree, q.snow[0]));
    if (q.wall) { house(c, 362, 254, 0.62, '#ffe6c4', q.snow[0], k === 2); house(c, 716, 256, 0.7, '#ffd6b8', q.snow[0], k === 2); }
    // 雪下面的地
    if (k === 0) { // 带霜的草地和小石板
      c.fillStyle = vg(c, TOP, H, '#b9e3c4', '#86cda4', '#6dbd93'); c.fillRect(0, TOP + 9, W, H);
      for (let i = 0; i < 90; i++) { const x = r() * W, y = TOP + 20 + r() * 430; line(c, i % 3 ? '#5fae83' : '#d6f3dc', 4, [x - 7, y - 9], [x, y], [x + 1, y - 12], [x, y], [x + 8, y - 8]); }
      for (let i = 0; i < 26; i++) { const x = 40 + r() * 1200, y = TOP + 40 + r() * 400, w = 24 + r() * 14; ell(c, x, y + 4, w, w * 0.46, '#74a98f'); ell(c, x, y, w, w * 0.46, '#dcebe6'); }
      for (let i = 0; i < 44; i++) { const x = r() * W, y = TOP + 30 + r() * 420, col = ['#ffffff', '#ffe07a', '#8fd6ff'][i % 3]; for (let j = 0; j < 5; j++) ell(c, x + Math.cos(j * TAU / 5) * 6, y + Math.sin(j * TAU / 5) * 5, 4.6, 4, col); ell(c, x, y, 3.4, 3, '#ffab3d'); }
    } else if (k === 1) { // 冰湖
      c.fillStyle = vg(c, TOP, H, '#b9cdee', '#9fb8e2'); c.fillRect(0, TOP + 9, W, H);
      ell(c, 640, 494, 606, 210, '#6f8fc8'); ell(c, 640, 488, 598, 204, '#e4f3ff'); ell(c, 640, 492, 582, 194, vg(c, 300, 690, '#8fdcf0', '#58b3e0', '#3f8fcd'));
      c.save(); c.beginPath(); c.ellipse(640, 492, 582, 194, 0, 0, TAU); c.clip();
      for (let i = 0; i < 9; i++) { const x = r() * W; shp(c, 'rgba(255,255,255,.13)', 0, [x, 280], [x + 50 + r() * 50, 280], [x - 160, 700], [x - 250, 700]); }
      for (let i = 0; i < 15; i++) { let x = 110 + r() * 1060, y = 320 + r() * 340; const p = [[x, y]]; for (let j = 0; j < 4; j++) { x += r() * 60 - 14; y += r() * 40 - 20; p.push([x, y]); } line(c, 'rgba(255,255,255,.5)', 3, ...p); line(c, 'rgba(255,255,255,.4)', 2, p[2], [p[2][0] + 16, p[2][1] + 24]); }
      c.restore();
    } else { // 夜里的滑雪道
      c.fillStyle = vg(c, TOP, H, '#6f8fcb', '#4f6fb3', '#42609f'); c.fillRect(0, TOP + 9, W, H);
      for (let i = 0; i < 90; i++) { c.globalAlpha = 0.5; ell(c, r() * W, TOP + 14 + r() * 440, 9 + r() * 16, 3 + r() * 3, i % 2 ? '#86a5dc' : '#3f5c9b'); } c.globalAlpha = 1;
      for (const [w, col, dy] of [[86, '#2f4a86', 7], [80, '#f2f9ff', 0], [64, '#8fdcf4', 0], [40, '#b8efff', 0]]) for (const p of road) ell(c, p.x, p.y + dy, w * wide(p.y) * 0.52, w * wide(p.y) * 0.4, col);
      for (let i = 0; i < road.length - 3; i += 7) { const a = road[i], b = road[i + 3], s = wide(a.y); for (const d of [-9, 9]) line(c, 'rgba(255,255,255,.75)', 3.5 * s, [a.x, a.y + d * s], [b.x, b.y + d * s]); }
      const e = road[road.length - 1], cols = ['#ff7a5c', '#ffd24d', '#6fd08e', '#ff9a4d', '#8fd6ff']; // 终点的彩旗门
      for (const s of [-1, 1]) { line(c, INK, 15, [e.x + s * 88, e.y + 16], [e.x + s * 88, e.y - 118]); line(c, '#ffffff', 7, [e.x + s * 88, e.y + 16], [e.x + s * 88, e.y - 118]); ell(c, e.x + s * 88, e.y - 124, 11, 11, '#ffd24d', 5); }
      const sag = t => [e.x - 88 + 176 * t, e.y - 112 + Math.sin(t * PI) * 22]; line(c, INK, 5, ...Array.from({ length: 13 }, (_, i) => sag(i / 12)));
      cols.forEach((q, i) => { const a = sag((i + 0.2) / 5), b = sag((i + 0.8) / 5); shp(c, q, 4, a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 26]); });
    }
    return c.canvas;
  }
  let sets = {}; // 背景缓存；滑雪道只留当前这一条
  const bgOf = (k, v, road) => { const id = k === 2 ? 'r' : k; if (!sets[id] || (k === 2 && sets.v !== v)) { sets[id] = scenery(k, road); if (k === 2) sets.v = v; } return sets[id]; };

  mission('snow', {
    name: '扫雪寻宝', by: 'shuangshuang', host: 'hoist', ground: 'hoist', color: '#3f9fcb', music: 'play',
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
    const variant = g.times % ROADS.length, road = trackOf(ROADS[variant]), at = k => road[clamp(Math.round(k * (road.length - 1)), 0, road.length - 1)];
    const left = road[road.length - 1].x < road[0].x ? -1 : 1; // 出口在哪一边

    // 目标：玩具 / 灯 / 一段路。pts 是盖在上面的雪格，全用它统计进度，不读像素
    const flip = g.times % 2 ? -1 : 1, spot = (x, y, r, more) => {
      const pts = []; for (let a = -r; a <= r; a += 13) for (let b = -r; b <= r; b += 13) if (a * a + b * b <= r * r) pts.push({ x: x + a, y: y + b, on: true });
      return { x, y, r, pts, n: pts.length, gone: 0, found: false, t: 0, melt: 0, home: false, ...more };
    };
    const seat = i => 640 + (i - (N[0] - 1) / 2) * [370, 370, 285][lv];
    const pickToy = i => NAMES[(g.times * N[0] + i) % NAMES.length], order = U.shuffle([...Array(N[0]).keys()]);
    const stages = [
      Array.from({ length: N[0] }, (_, i) => spot(640 + (i - (N[0] - 1) / 2) * [380, 380, 285][lv] + U.rand(-45, 45), (i % 2 ? 1 : -1) * flip * 82 + 482 + U.rand(-28, 28), 70, { toy: pickToy(i), who: order[i], tilt: U.rand(-0.3, 0.3) })),
      Array.from({ length: N[1] }, (_, i) => spot(640 + (i - (N[1] - 1) / 2) * [300, 240, 200][lv] + U.rand(-22, 22), 492 + (i % 2 ? -1 : 1) * flip * 74 + U.rand(-14, 14), 60, { lamp: (i + g.times * 2) % 5 })),
      Array.from({ length: N[2] }, (_, i) => { const k = (i + 0.5) / N[2], p = at(k); return spot(p.x, p.y, 48, { k }); })
    ];
    const bgs = [0, 1, 2].map(k => bgOf(k, variant, road));

    // 雪：上面一层白雪，下面一层蓝色的厚度，用同一把刷子擦
    const snow = mk(1.25), thick = mk(1.25), COLS = 40, ROWS = 23; let cells;
    function cover(k) {
      const q = TONE[k], r = seeded(91 + k * 7 + g.times);
      const edge = c => { c.beginPath(); c.moveTo(-10, H + 10); for (let x = -10; x <= W + 10; x += 20) c.lineTo(x, TOP - 4 + Math.sin(x / 74 + k * 2) * 6 + Math.sin(x / 31) * 3); c.lineTo(W + 10, H + 10); c.closePath(); };
      for (const c of [snow, thick]) { c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); edge(c); c.fillStyle = c === snow ? vg(c, TOP, H, ...q.snow) : q.shade; c.fill(); }
      snow.save(); edge(snow); snow.clip(); // 起伏、小坑和闪光，只画一次
      for (let i = 0; i < 26; i++) { const x = r() * W, y = TOP + 24 + r() * 430, w = 60 + r() * 130; snow.globalAlpha = 0.55; snow.strokeStyle = q.drift; snow.lineWidth = 5 + r() * 5; snow.beginPath(); snow.moveTo(x - w, y); snow.quadraticCurveTo(x, y - 16 - r() * 16, x + w, y + 4); snow.stroke(); }
      for (const s of stages[k]) { // 埋着东西的地方鼓起小雪包
        const R = s.r * 1.15, g1 = snow.createRadialGradient(s.x - R * 0.3, s.y - R * 0.45, R * 0.1, s.x, s.y, R); g1.addColorStop(0, '#ffffff'); g1.addColorStop(0.6, q.snow[0]); g1.addColorStop(1, q.drift);
        snow.globalAlpha = 0.95; snow.fillStyle = g1; snow.beginPath(); snow.ellipse(s.x, s.y, R, R * 0.72, 0, 0, TAU); snow.fill();
      }
      snow.globalAlpha = 0.9; for (let i = 0; i < 110; i++) { snow.fillStyle = i % 3 ? '#fff' : q.drift; const a = 1.5 + r() * 2.4; snow.beginPath(); snow.arc(r() * W, TOP + 10 + r() * 440, a, 0, TAU); snow.fill(); }
      snow.restore(); snow.globalAlpha = 1;
      for (const c of [snow, thick]) c.globalCompositeOperation = 'destination-out';
      cells = new Uint8Array(COLS * ROWS).fill(1);
    }

    let k = 0, st = 'wipe', tm = 0, melted = 0, quiet = 0, touched = -9, lx = 640, ly = 360, beat = 0, waves = 0, tapped = -1, tapT = 0; // wipe → cheer → pan → …→ ride
    const ship = { x: 640, y: 86, vx: 0 }, dust = [], cur = () => stages[k], open = () => cur().filter(s => !s.found);
    cover(0);

    function rub(x, y, r) { // 擦掉一块，边缘带小圆齿
      const j = () => U.rand(-0.42, 0.42) * r;
      for (const c of [snow, thick]) c.beginPath();
      for (const [a, b, q] of [[0, 0, r], [j(), j(), r * 0.72], [j(), j(), r * 0.72]]) for (const c of [snow, thick]) { c.moveTo(x + a + q, y + b); c.arc(x + a, y + b, q, 0, TAU); }
      snow.fill(); thick.fill();
      let fresh = 0; const cw = W / COLS, ch = H / ROWS;
      for (let i = Math.max(0, Math.floor((x - r) / cw)); i <= Math.min(COLS - 1, (x + r) / cw); i++) for (let q = Math.max(9, Math.floor((y - r) / ch)); q <= Math.min(ROWS - 1, (y + r) / ch); q++) {
        const n = q * COLS + i; if (cells[n] && dist((i + 0.5) * cw, (q + 0.5) * ch, x, y) < r) { cells[n] = 0; fresh++; }
      }
      for (let i = 0; i < Math.min(5, fresh + 1) && fresh && dust.length < 70; i++) dust.push({ x: x + U.rand(-r, r) * 0.7, y: y + U.rand(-r, r) * 0.5, vx: U.rand(-150, 150), vy: U.rand(-260, -70), l: 1, r: U.rand(5, 13) });
      for (const s of cur()) if (!s.found && dist(s.x, s.y, x, y) < s.r + r) {
        for (const p of s.pts) if (p.on && dist(p.x, p.y, x, y) < r) { p.on = false; s.gone++; }
        if (s.gone >= s.n * NEED) find(s);
      }
      return fresh;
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
      const n = Math.max(1, Math.ceil(dist(lx, ly, x, y) / 22)); let fresh = 0;
      for (let i = 1; i <= n && st === 'wipe'; i++) { const a = lx + (x - lx) * i / n, b = ly + (y - ly) * i / n; if (b > TOP - 30) fresh += rub(a, b, BR); }
      lx = x; ly = y; touched = g.t;
      if (fresh > 1 && g.t - beat > 0.42) { beat = g.t; sfx('whoosh'); }
    }
    const post = i => ({ x: seat(i), y: TOP + 10 }); // 失主站的位置
    const DUR = 1.15; // 玩具飞回去的时间

    const cheerLen = () => k === 0 ? 3.4 : k === 1 ? 3.2 : 1.3;
    function drawStage(ctx, q, t, live, sides = 3) {
      CP.wide(ctx, bgs[q], 0, H, sides);
      if (q === 2) { // 极光
        ctx.save(); ctx.globalAlpha = 0.5;
        for (let i = 0; i < 3; i++) {
          const gr = ctx.createLinearGradient(0, 20 + i * 24, 0, 170 + i * 16); gr.addColorStop(0, 'rgba(120,200,255,0)'); gr.addColorStop(0.7, ['#5df0c4', '#6fd8ff', '#8ff5d4'][i]); gr.addColorStop(1, 'rgba(90,240,200,0)'); ctx.fillStyle = gr;
          const y = x => 70 + i * 26 + Math.sin(x / 170 + t * 0.5 + i * 2) * 26; ctx.beginPath(); const o = sides === 3 ? 500 : 20; for (let x = -o; x <= W + o; x += 50) ctx.lineTo(x, y(x) - 50); for (let x = W + o; x >= -o; x -= 50) ctx.lineTo(x, y(x) + 70); ctx.fill();
        }
        ctx.restore();
      }
      const list = stages[q];
      if (q === 1) { // 冰下游动的小鱼
        const glad = list.every(s => s.found);
        for (let i = 0; i < 4; i++) {
          const p = (t * (glad ? 0.09 : 0.04) + i * 0.27) % 1, d = i % 2 ? -1 : 1, x = 640 + d * (p - 0.5) * 880, y = 420 + i * 46 + Math.sin(t * 1.5 + i) * 12;
          ctx.save(); ctx.globalAlpha = Math.sin(p * PI) * (glad ? 0.95 : 0.5); ctx.translate(x, y); ctx.scale(d * (glad ? 1.15 : 1), glad ? 1.15 : 1); const col = glad ? ['#ffb35c', '#ffe27a', '#7ff0cf', '#ffffff'][i] : '#3277b5';
          ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-40, -13 + Math.sin(t * 9 + i) * 4); ctx.lineTo(-40, 13 + Math.sin(t * 9 + i) * 4); ctx.closePath(); ctx.ellipse(0, 0, 26, 14, 0, PI, PI * 3); ctx.fillStyle = col; ctx.fill(); if (glad) { ctx.strokeStyle = '#2f6ba6'; ctx.lineWidth = 3; ctx.stroke(); } ell(ctx, 13, -3, 3, 3.6, '#24507e'); ctx.restore();
        }
        list.forEach(s => lantern(ctx, s.x, s.y, s.lamp, s.found ? Math.min(1, s.t / 0.45) : 0, t));
      }
      if (q === 0) for (const s of list) if (!s.found) { ell(ctx, s.x, s.y + 42, 46, 12, 'rgba(50,110,90,.25)'); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.tilt); ctx.scale(1.12, 1.12); TOYS[s.toy](ctx); ctx.restore(); }
      if (!live) return;
      // 雪
      if (melted < 1) {
        ctx.globalAlpha = 1 - melted; CP.wide(ctx, thick.canvas, 9, H, sides); CP.wide(ctx, snow.canvas, 0, H, sides); ctx.globalAlpha = 1;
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
        if (s.home) { ctx.save(); ctx.translate(p.x + 62, p.y - 34 - Math.abs(Math.sin(t * 6)) * 9); ctx.scale(0.62, 0.62); TOYS[s.toy](ctx); ctx.restore(); }
        else if (!s.found) { // 心里想着的玩具
          const bx = p.x + 88, by = p.y - 74 + Math.sin(t * 2 + i) * 3; ell(ctx, p.x + 44, p.y - 42, 6, 6, '#fff', 3.5); ell(ctx, bx, by, 45, 40, '#fff', 4.5); ctx.save(); ctx.translate(bx, by); ctx.scale(0.56, 0.56); TOYS[s.toy](ctx); ctx.restore();
        }
      });
      if (q === 1) folk.forEach((id, i) => CP.art.resident(ctx, id, [150, 300, 980, 1125][i], TOP + 14, 0.58, { happy: st === 'cheer', talk: CP.speaking === id }));
      if (q === 2 && st !== 'ride') folk.forEach((id, i) => CP.art.resident(ctx, id, road[0].x + left * (-86 + i * 78), TOP + 8, 0.52, { happy: st === 'cheer', wave: i % 2 === 0, talk: CP.speaking === id }));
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
        tm += dt; tapT -= dt;
        for (let i = dust.length - 1; i >= 0; i--) { const d = dust[i]; d.l -= dt * 1.5; d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.l <= 0) dust.splice(i, 1); }
        for (const s of cur()) if (s.found) {
          s.t += dt;
          if (s.t < 0.6) { const r = s.r * (0.5 + s.t * 1.6); rubQuiet(s.x, s.y, r); // 自动露出整块
            if (k === 2) for (let i = 0; i < road.length; i += 5) if (Math.abs(i / (road.length - 1) - s.k) <= Math.min(1, s.t / 0.5) * 0.56 / N[2]) rubQuiet(road[i].x, road[i].y, 52 * wide(road[i].y)); }
          if (k === 0 && !s.home && s.t > 0.75 + DUR) { s.home = true; sfx('good'); burst(post(s.who).x + 62, TOP - 30, '#ffe27a', 12); if (st === 'cheer' || !CP.speaking) g.say('snow.thx.' + folk[s.who]); if (st === 'cheer') tm = Math.min(tm, 1.4); }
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
            if (k < 2) { k++; st = 'pan'; tm = 0; melted = 0; quiet = 0; cover(k); sfx('whoosh'); g.say(k === 1 ? 'snow.ice' : 'snow.road'); }
            else { st = 'ride'; tm = 0; sfx('transform'); g.say('snow.ride'); }
          }
        } else if (st === 'pan') { if (tm > 1.15) { st = 'wipe'; tm = 0; } }
        else if (st === 'ride') {
          if (tm > 1 && Math.floor(tm * 1.6) !== waves) { waves = Math.floor(tm * 1.6); if (tm < 6) sfx('whoosh'); }
          if (tm > 5.4 && !g.over) g.finish('snow.end');
        }
        const goal = st === 'wipe' ? clamp(lx, 420, 1080) : 640, ox = ship.x; ship.x += (goal - ship.x) * (1 - Math.exp(-dt * 4)); ship.vx += ((ship.x - ox) / Math.max(dt, 0.001) - ship.vx) * Math.min(1, dt * 8);
      },
      draw(ctx) {
        const t = g.t;
        if (st === 'pan') {
          const e = U.ease(clamp(tm / 1.1, 0, 1)); ctx.save(); ctx.translate(-W * e, 0); drawStage(ctx, k - 1, t, false, 1); drawFolk(ctx, k - 1, t); ctx.translate(W, 0); drawStage(ctx, k, t, true, 2); drawFolk(ctx, k, t); ctx.restore();
        } else { drawStage(ctx, k, t, true); drawFolk(ctx, k, t); }
        // 找到的玩具：先蹦起来，再飞回失主手里
        if (k === 0) for (const s of stages[0]) if (s.found && !s.home) {
          const a = clamp(s.t / 0.35, 0, 1), f = U.ease(clamp((s.t - 0.75) / DUR, 0, 1)), p = post(s.who), x = s.x + (p.x + 62 - s.x) * f, y = s.y + (p.y - 34 - s.y) * f - Math.sin(f * PI) * 40 - Math.sin(Math.min(1, s.t / 0.7) * PI) * 46;
          halo(ctx, x, y, 110, '255,240,150', 0.85 * (1 - f)); ctx.save(); ctx.translate(x, y); ctx.rotate(s.tilt * (1 - a) + Math.sin(s.t * 14) * 0.12); const z = 1.12 + Math.sin(a * PI) * 0.4 + 0.2 * a - f * 0.7; ctx.scale(z, z); TOYS[s.toy](ctx); ctx.restore();
        }
        if (st === 'ride') folk.map((id, i) => [id, i, U.ease(clamp((tm - 0.5 - i * 0.32) / 4.6, 0, 1)) * (1 - i * 0.088)]).sort((a, b) => at(a[2]).y - at(b[2]).y).forEach(([id, i, p]) => sled(ctx, id, p, i, tm > 5.6 ? 0 : t));
        ctx.fillStyle = TONE[k].dust; for (const d of dust) { ctx.globalAlpha = clamp(d.l * 1.6, 0, 1); ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (0.5 + d.l * 0.5), 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
        // 飘雪
        ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); for (let i = 0; i < 26; i++) { const x = (i * 211 + Math.sin(t + i) * 26 + W) % W, y = (i * 97 + t * (24 + i % 5 * 8)) % H, r = 2 + i % 3; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fill();
        // 霜霜在上空用除雪灯照着手指
        const sy = ship.y + Math.sin(t * 2.2) * 6;
        if (st === 'wipe' && g.held && ly > TOP) { const a = ctx.createLinearGradient(0, sy + 20, 0, ly); a.addColorStop(0, 'rgba(255,238,150,.6)'); a.addColorStop(1, 'rgba(255,238,150,.08)'); shp(ctx, a, 0, [ship.x + 4, sy + 18], [ship.x + 20, sy + 18], [lx + BR * 0.8, ly], [lx - BR * 0.8, ly]); }
        const m = st === 'ride' ? clamp(tm / 0.9, 0, 1) : 0, sup = st === 'ride' ? clamp((tm - 0.9) / 0.9, 0, 1) : 0;
        CP.hero.draw(ctx, 'shuangshuang', ship.x, sy + m * 26, 0.46 + m * 0.1, { hat: CP.save.hat, paint: CP.save.paint, morph: m, sup, power: 1, tilt: clamp(ship.vx / 2600, -0.2, 0.2), happy: st !== 'wipe' || cur().some(s => s.found && s.t < 1.6) });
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
