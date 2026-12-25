// 任务：小小消防员（澜澜）。按住屏幕喷水，移动手指让水柱落在小火苗上；小火苗喝饱水变成笑眯眯的小水汽，最后洒水画出彩虹。
(function () {
  'use strict';
  const CP = window.CP, U = CP.util;
  const { at, mission, lines, say, pilot, blob, rr, dots, clamp, dist, sfx, burst, INK, TAU } = CP.kit;

  lines({
    'fire.hello': say('lanlan', '小火苗溜出来玩啦！按住屏幕，喷水！', '小队长，小火苗口渴啦，按住它喷水吧！'),
    'fire.hint': say('lanlan', '手指按住小火苗，请它喝水！', '按住别松手，水就一直喷！'),
    'fire.good': say('lanlan', '咕噜咕噜，喝饱啦！', '哈哈，变成小水汽，飘走啦！', '喷得真准，小队长！', '漂亮！就是这样！'),
    'fire.last': say('lanlan', '还剩一个，加油加油！'),
    'fire.next': say('lanlan', '这里好啦！我们去前面看看！', '前面还有小火苗，跟我来！'),
    'fire.big': say('lanlan', '哇，胖胖的大火苗！多请它喝点水！'),
    'fire.two': say('lanlan', '咦，是双胞胎火苗！一个一个来！'),
    'fire.jump': say('lanlan', '哈哈，这个大火苗爱蹦高！看准它！'),
    'fire.bloom': say('lanlan', '小花也喝到水，开花啦！'),
    'fire.rain': say('rain', '哈哈，下雨啦，好凉快！'),
    'fire.hoist': say('hoist', '哇，给我也洗个澡吧！'),
    'fire.stars': say('stars', '还好，我带了小雨伞。'),
    'fire.shells': say('shells', '嘿嘿，水花真好玩！'),
    'fire.bridge': say('bridge', '凉丝丝的，真舒服呀！'),
    'fire.sky': say('lanlan', '激流飞甲，展开！按住屏幕，给天空洒水！'),
    'fire.skyHint': say('lanlan', '按住天空别松手，彩虹就要来啦！'),
    'fire.end': say('lanlan', '快看，好大的彩虹！小队长，你真了不起！', '彩虹出来啦！你是最棒的小小消防员！')
  });

  // ───────── 离屏背景 ─────────
  let W = 1280, HT = 720;
  CP.onStage(() => { W = CP.W; HT = CP.H; });
  function layer(w, h, k, fn) {
    const c = document.createElement('canvas'), q = c.getContext('2d');
    c.width = Math.round(w * k); c.height = Math.round(h * k); q.scale(k, k); q.lineCap = q.lineJoin = 'round'; fn(q);
    return c;
  }
  const vg = (q, y0, y1, ...c) => { const l = q.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v)); return l; };
  const poly = (q, p) => { q.beginPath(); p.forEach((v, i) => i ? q.lineTo(v[0], v[1]) : q.moveTo(v[0], v[1])); q.closePath(); };
  const oval = (q, x, y, a, b) => { q.beginPath(); q.ellipse(x, y, a, b, 0, 0, TAU); };
  const soft = (r, col) => layer(r * 2, r * 2, 1, q => { const l = q.createRadialGradient(r, r, 0, r, r, r); l.addColorStop(0, col + 'cc'); l.addColorStop(0.45, col + '55'); l.addColorStop(1, col + '00'); q.fillStyle = l; q.fillRect(0, 0, r * 2, r * 2); });
  // 傍晚的三种天色
  const DUSK = [
    { sky: ['#4a5fae', '#8f8fcf', '#ffc08a', '#ffe0a8'], hill: ['#7f86bd', '#5f7aa6'], ground: ['#d9b48e', '#b98f74'], grass: '#6d9a7c' },
    { sky: ['#2f3f86', '#5f66b4', '#a99bd6', '#ffd3ad'], hill: ['#6a70b4', '#4f629b'], ground: ['#c3aaa6', '#9b8497'], grass: '#5c8b86' },
    { sky: ['#2f6d94', '#5fa3b4', '#bfd6b4', '#ffe3a0'], hill: ['#6aa3ab', '#4a8592'], ground: ['#dcc095', '#b89a78'], grass: '#67a07a' }
  ];
  const FLAGS = ['#ff8a5c', '#ffd35c', '#6cc2a8', '#6fb1ec'];
  let glowImg = null, warmImg = null;

  // f 是屏幕露出来的整块范围；horizon 以上是天，以下是草地
  function skyBack(q, d, horizon, f) {
    const low = at(190, 430), mx = at(1010, 556), my = at(104, 214);
    q.fillStyle = vg(q, at(0, -120), horizon, ...d.sky); q.fillRect(f.l, f.t, f.w, horizon + 4 - f.t);
    const dot = (i, x, y) => { q.fillStyle = `rgba(255,250,220,${0.25 + (i * 37 % 50) / 100})`; q.beginPath(); q.arc(x, y, 1 + (i % 3) * 0.7, 0, TAU); q.fill(); };
    for (let i = 0; i < 46; i++) dot(i, (i * 397 + 60) % W, (i * 71 + 14) % low);
    for (let i = 0; i < 80; i++) { const x = f.l + (i * 397 + 90) % f.w, y = f.t + (i * 71 + 14) % (low - f.t); if (x < 0 || x > W || y < 0) dot(i, x, y); } // 舞台外也有星星
    q.fillStyle = 'rgba(255,243,200,.16)'; q.beginPath(); q.arc(mx, my, 66, 0, TAU); q.fill();
    q.beginPath(); q.arc(mx, my, 40, 0, TAU); q.fillStyle = '#fff1c4'; q.fill();
    q.fillStyle = '#f3dca0'; for (const [x, y, r] of [[-14, -10, 7], [12, 10, 6]]) { q.beginPath(); q.arc(mx + x, my + y, r, 0, TAU); q.fill(); }
    [[d.hill[0], at(120, 170), 330, 0], [d.hill[1], at(74, 104), 250, 170]].forEach(([c, h, w, o]) => {
      const x0 = -60 - o - Math.max(0, Math.ceil((-60 - o - f.l) / w)) * w; let x = x0;
      q.fillStyle = c; q.beginPath(); q.moveTo(x0, horizon + 6);
      for (; x < f.r + w; x += w) q.quadraticCurveTo(x + w / 2, horizon - h * (1.1 + Math.sin(x) * 0.5), x + w, horizon - 8);
      q.lineTo(x, horizon + 6); q.fill();
    });
    q.fillStyle = vg(q, horizon, horizon + 90, mixc(d.hill[1], d.grass, 0.7), d.grass); q.fillRect(f.l, horizon - 6, f.w, f.b - horizon + 6);
  }
  function cobble(q, d, y0, f) {
    q.fillStyle = vg(q, y0, HT, ...d.ground); q.fillRect(f.l, y0, f.w, f.b - y0);
    q.strokeStyle = 'rgba(255,248,230,.8)'; q.lineWidth = 6; q.beginPath(); q.moveTo(f.l, y0 + 2); q.lineTo(f.r, y0 + 2); q.stroke();
    q.lineWidth = 3; q.strokeStyle = 'rgba(80,50,60,.16)';
    for (let r = 0, y = y0 + 22; y < f.b; r++, y += 16 + Math.min(r, 9) * 5) {
      const n = Math.min(r, 9), w = 40 + n * 7;
      for (let i = Math.floor(f.l / (w * 2.3)) - 1; i * w * 2.3 < f.r; i++) {
        if ((i * 7 + r * 5) % 4 === 0) continue;
        const x = i * (w * 2.3) + (r % 2) * w; rr(q, x, y, w, 9 + n * 2, 5 + n); q.stroke();
      }
    }
  }
  // 小镇的房子：底边在 y
  function house(q, x, y, w, h, wall, roof, o = {}) {
    const rh = o.rh || h * 0.62;
    q.fillStyle = 'rgba(60,40,70,.18)'; oval(q, x, y, w * 0.6, 12); q.fill();
    rr(q, x - w / 2, y - h, w, h, 10); blob(q, wall, 6);
    q.save(); rr(q, x - w / 2 + 3, y - h, w - 6, h - 3, 8); q.clip(); q.fillStyle = 'rgba(70,50,90,.13)'; q.fillRect(x + w * 0.22, y - h, w, h); q.fillStyle = 'rgba(120,90,80,.2)'; q.fillRect(x - w, y - 20, w * 2, 22); q.restore();
    if (o.chim) { rr(q, x + w * 0.24, y - h - rh * 0.92, w * 0.14, rh * 0.8, 5); blob(q, '#c98f7a', 5); rr(q, x + w * 0.22, y - h - rh * 0.98, w * 0.18, 16, 6); blob(q, '#a96f62', 5); }
    const cap = () => poly(q, [[x - w * 0.6, y - h + 10], [x - w * 0.4, y - h - rh], [x + w * 0.4, y - h - rh], [x + w * 0.6, y - h + 10]]);
    cap(); blob(q, roof, 6); q.save(); cap(); q.clip(); q.lineWidth = 4; q.strokeStyle = 'rgba(70,30,50,.22)';
    for (let r = 0; r < 4; r++) for (let i = -8; i < 9; i++) { q.beginPath(); q.arc(x + i * 34 + (r % 2) * 17, y - h - rh + 16 + r * rh / 3.6, 17, 0.1, Math.PI - 0.1); q.stroke(); }
    q.fillStyle = 'rgba(255,255,255,.22)'; q.fillRect(x - w, y - h - rh, w * 2, 9); q.restore();
    const win = (wx, wy, s) => { rr(q, wx - 20 * s, wy - 24 * s, 40 * s, 46 * s, 12 * s); blob(q, '#ffe59a', 5); q.lineWidth = 4; q.strokeStyle = INK; q.beginPath(); q.moveTo(wx, wy - 22 * s); q.lineTo(wx, wy + 20 * s); q.moveTo(wx - 18 * s, wy); q.lineTo(wx + 18 * s, wy); q.stroke(); rr(q, wx - 25 * s, wy + 20 * s, 50 * s, 10 * s, 4); blob(q, '#fff4dc', 4); };
    (o.win || []).forEach(v => win(x + v[0] * w, y - h * v[1], v[2] || 1));
    if (o.door !== undefined) { const dx = x + o.door * w; rr(q, dx - 25, y - 72, 50, 74, 20); blob(q, o.doorCol || '#8a6bb0', 5); q.fillStyle = '#ffe59a'; q.beginPath(); q.arc(dx + 13, y - 32, 4.5, 0, TAU); q.fill(); }
  }
  // 彩旗绳和小灯
  function bunting(q, x0, y0, x1, y1, sag, n) {
    const at = k => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + sag * 4 * k * (1 - k)];
    q.strokeStyle = INK; q.lineWidth = 4; q.beginPath(); for (let i = 0; i <= 24; i++) q.lineTo(...at(i / 24)); q.stroke();
    for (let i = 0; i < n; i++) {
      const [x, y] = at((i + 0.5) / n);
      if (i % 2) { q.drawImage(warmImg, x - 34, y - 20, 68, 68); q.beginPath(); q.arc(x, y + 13, 9, 0, TAU); blob(q, '#fff2b4', 3.5); }
      else { poly(q, [[x - 15, y], [x + 15, y], [x, y + 30]]); blob(q, FLAGS[(i / 2) % 4], 3.5); }
    }
  }
  function lampPost(q, x, y, h) {
    rr(q, x - 5, y - h, 10, h, 4); blob(q, '#5c6484', 5); rr(q, x - 17, y - 12, 34, 14, 6); blob(q, '#5c6484', 5);
    q.drawImage(warmImg, x - 80, y - h - 100, 160, 160); rr(q, x - 18, y - h - 40, 36, 42, 10); blob(q, '#fff0ac', 5); poly(q, [[x - 25, y - h - 38], [x, y - h - 60], [x + 25, y - h - 38]]); blob(q, '#5c6484', 5);
  }
  function tree(q, x, y, s, c) { rr(q, x - 9 * s, y - 60 * s, 18 * s, 62 * s, 5); blob(q, '#8a644f', 5); q.beginPath(); q.arc(x, y - 96 * s, 48 * s, 0, TAU); blob(q, c, 5); q.fillStyle = 'rgba(255,255,255,.2)'; oval(q, x - 16 * s, y - 114 * s, 15 * s, 10 * s); q.fill(); }
  function barrel(q, x, y, s) {
    q.save(); q.translate(x, y); q.scale(s, s); q.fillStyle = 'rgba(60,40,70,.2)'; oval(q, 0, 0, 52, 11); q.fill();
    q.beginPath(); q.moveTo(-34, -84); q.quadraticCurveTo(-50, -42, -34, 0); q.quadraticCurveTo(0, 12, 34, 0); q.quadraticCurveTo(50, -42, 34, -84); q.closePath(); blob(q, '#c58a58', 5);
    q.lineWidth = 9; q.strokeStyle = '#7a7f96'; for (const b of [-66, -18]) { q.beginPath(); q.moveTo(-39, b); q.quadraticCurveTo(0, b + 13, 39, b); q.stroke(); }
    oval(q, 0, -84, 34, 10); blob(q, '#e0ad78', 5); q.restore();
  }
  function crate(q, x, y, w, h, fruit) {
    q.fillStyle = 'rgba(60,40,70,.2)'; oval(q, x, y, w * 0.6, 10); q.fill();
    if (fruit) for (let i = 0; i < 5; i++) { q.beginPath(); q.arc(x + (i - 2) * w * 0.19, y - h - 3 - (i % 2) * 7, w * 0.13, 0, TAU); blob(q, fruit, 4); }
    rr(q, x - w / 2, y - h, w, h, 7); blob(q, '#d49a63', 5); q.lineWidth = 4; q.strokeStyle = 'rgba(90,60,40,.45)'; for (const k of [0.36, 0.68]) { q.beginPath(); q.moveTo(x - w / 2 + 5, y - h * k); q.lineTo(x + w / 2 - 5, y - h * k); q.stroke(); }
  }
  function stall(q, x, y, w, c, fruit) {
    q.fillStyle = 'rgba(60,40,70,.2)'; oval(q, x, y, w * 0.56, 14); q.fill();
    rr(q, x - w / 2 + 8, y - 186, w - 16, 130, 6); blob(q, '#6f5470', 5); q.drawImage(warmImg, x - 100, y - 210, 200, 200);
    for (const s of [-1, 1]) { rr(q, x + s * (w / 2 - 12) - 7, y - 208, 14, 206, 5); blob(q, '#b98055', 5); }
    for (const s of [-0.24, 0.24]) { q.lineWidth = 4; q.strokeStyle = INK; q.beginPath(); q.moveTo(x + s * w, y - 190); q.lineTo(x + s * w, y - 162); q.stroke(); q.beginPath(); q.arc(x + s * w, y - 148, 15, 0, TAU); blob(q, '#fff0a8', 4); }
    for (let i = 0; i < 6; i++) { q.beginPath(); q.arc(x + (i - 2.5) * w * 0.14, y - 90 - (i % 2) * 8, 17, 0, TAU); blob(q, fruit[i % fruit.length], 4); }
    rr(q, x - w / 2, y - 84, w, 82, 9); blob(q, '#e2ab72', 6); q.lineWidth = 4; q.strokeStyle = 'rgba(100,60,40,.35)'; for (let i = 1; i < 6; i++) { q.beginPath(); q.moveTo(x - w / 2 + i * w / 6, y - 76); q.lineTo(x - w / 2 + i * w / 6, y - 10); q.stroke(); }
    const n = 7, a = w * 1.14, top = y - 252, low = y - 196;
    for (let i = 0; i < n; i++) {
      const k = i / n, k2 = (i + 1) / n, b0 = x - a / 2 + a * k, b1 = x - a / 2 + a * k2, t0 = x - w * 0.42 + w * 0.84 * k, t1 = x - w * 0.42 + w * 0.84 * k2;
      q.beginPath(); q.moveTo(t0, top); q.lineTo(t1, top); q.lineTo(b1, low); q.quadraticCurveTo((b0 + b1) / 2, low + 34, b0, low); q.closePath(); blob(q, i % 2 ? '#fff4dc' : c, 5);
    }
  }
  // 篝火台：一圈石头和木柴
  function pit(q, x, y, s) {
    q.save(); q.translate(x, y); q.scale(s, s); q.fillStyle = 'rgba(60,40,70,.22)'; oval(q, 0, 8, 176, 34); q.fill();
    oval(q, 0, 0, 138, 30); blob(q, '#6b5563', 6);
    for (const [a, l] of [[-0.35, 96], [0.35, 96], [0, 104]]) { q.save(); q.translate(0, -14); q.rotate(a); rr(q, -l, -13, l * 2, 26, 12); blob(q, '#a86f4c', 5); oval(q, l - 6, 0, 8, 12); blob(q, '#e3b585', 4); q.restore(); }
    for (let i = 0; i < 9; i++) { const a = Math.PI * (i / 8); oval(q, Math.cos(a) * 142, Math.sin(a) * 28 + 2, 25, 18); blob(q, i % 2 ? '#a9a6bd' : '#c0bccd', 5); }
    q.restore();
  }

  function well(q, x, y, s) {
    q.save(); q.translate(x, y); q.scale(s, s); q.fillStyle = 'rgba(60,40,70,.2)'; oval(q, 0, 0, 100, 18); q.fill();
    rr(q, -68, -78, 136, 78, 18); blob(q, '#b9b5c9', 6); q.lineWidth = 4; q.strokeStyle = 'rgba(70,60,90,.35)'; for (const [a, b] of [[-50, -52], [4, -52], [-24, -26], [30, -26]]) { rr(q, a, b, 34, 14, 6); q.stroke(); }
    oval(q, 0, -76, 70, 17); blob(q, '#5aa9cf', 6); q.restore();
  }

  // 场面：画法、火苗可以站的地方 [x, y, 大小]、观众、花盆
  const SCENES = {
    plaza: {
      art(q, d, f) {
        skyBack(q, d, 400, f);
        house(q, -112, 442, 186, 134, '#ffe6c2', '#5f8fc0', { win: [[-0.24, 0.64], [0.24, 0.64]], door: 0 }); house(q, 1420, 442, 200, 124, '#dfeee6', '#e2745a', { win: [[0.24, 0.6]], door: -0.2, chim: true }); tree(q, -262, 436, 1.1, d.grass); // 舞台外，宽屏才看得到
        tree(q, 60, 436, 1.1, d.grass); tree(q, 668, 430, 0.95, d.grass); tree(q, 1246, 440, 1.15, d.grass);
        house(q, 208, 442, 190, 118, '#fff0d6', '#e2745a', { win: [[-0.24, 0.6]], door: 0.2, chim: true });
        house(q, 488, 442, 210, 142, '#ffd9a6', '#5f8fc0', { win: [[-0.26, 0.66], [0.28, 0.66]], door: 0, doorCol: '#c8674e' });
        house(q, 868, 442, 226, 128, '#e4efe0', '#e39a4c', { win: [[0.26, 0.62], [-0.02, 0.62]], door: -0.3, doorCol: '#4f8f8a', chim: true });
        house(q, 1112, 442, 168, 156, '#fbe3cf', '#6f79b8', { win: [[-0.2, 0.68], [0.22, 0.68]], door: 0 });
        cobble(q, d, 436, f); bunting(q, -10, 226, 660, 214, 44, 11); bunting(q, 660, 214, 1290, 232, 40, 11); bunting(q, -640, 214, -10, 226, 44, 11); bunting(q, 1290, 232, 1920, 214, 40, 11);
        crate(q, -120, 600, 110, 60, '#ffd35c'); barrel(q, 1390, 596, 0.95);
        lampPost(q, 676, 470, 196);
        well(q, 660, 578, 1);
        barrel(q, 330, 556, 0.95); crate(q, 1000, 566, 116, 62, '#ff9a5c');
      },
      spots: [[200, 560, 0.86], [330, 478, 0.86], [470, 610, 1], [660, 506, 0.92], [830, 560, 0.92], [1000, 500, 0.88], [900, 664, 1.08], [610, 668, 1.08], [1112, 580, 0.9], [868, 330, 0.8], [208, 336, 0.8]],
      folk: [[112, 694, 0.76], [1168, 694, 0.76]], pots: [[300, 684], [1064, 690]]
    },
    roofs: {
      art(q, d, f) {
        skyBack(q, d, 420, f);
        for (const [x, w, h, c] of [[330, 130, 120, 0.12], [760, 150, 150, 0.2], [1190, 130, 130, 0.12]]) { q.fillStyle = mixc(d.hill[0], '#ffffff', c); q.fillRect(x - w / 2, 440 - h, w, h + 20); poly(q, [[x - w * 0.62, 442 - h], [x, 442 - h - 64], [x + w * 0.62, 442 - h]]); q.fill(); q.fillStyle = '#ffe59a'; rr(q, x - 12, 480 - h, 24, 30, 8); q.fill(); }
        cobble(q, d, 590, f);
        house(q, -160, 604, 270, 130, '#fbe3cf', '#6f79b8', { rh: 108, win: [[-0.26, 0.6], [0.26, 0.6]], door: 0 }); house(q, 1440, 604, 270, 140, '#fff0d6', '#e39a4c', { rh: 108, win: [[-0.26, 0.6], [0.26, 0.6]], door: 0 }); // 舞台外
        house(q, 214, 604, 316, 158, '#ffe6c2', '#e2745a', { rh: 112, chim: true, win: [[-0.3, 0.6, 1.15], [0.06, 0.6, 1.15]], door: 0.34 });
        house(q, 640, 604, 330, 120, '#dfeee6', '#5a93b8', { rh: 108, win: [[-0.33, 0.58, 1.05], [0.33, 0.58, 1.05]], door: 0, doorCol: '#e0914a' });
        house(q, 1062, 604, 316, 176, '#ffdcae', '#7f74b6', { rh: 104, chim: true, win: [[0.3, 0.62, 1.15], [-0.04, 0.62, 1.15]], door: -0.33, doorCol: '#4f8f8a' });
        bunting(q, 356, 446, 512, 486, 26, 4); bunting(q, 776, 486, 914, 428, 26, 4);
        crate(q, 428, 626, 86, 50, '#a9d36b'); barrel(q, 852, 632, 0.78);
      },
      spots: [[130, 336, 0.88], [214, 440, 0.96], [540, 378, 0.88], [650, 460, 0.96], [728, 378, 0.88], [960, 326, 0.88], [1050, 416, 0.96], [430, 576, 0.86], [852, 570, 0.86], [330, 680, 1], [740, 690, 1.02]],
      folk: [[112, 700, 0.74], [1170, 700, 0.74]], pots: [[560, 690], [1010, 694]]
    },
    market: {
      art(q, d, f) {
        skyBack(q, d, 410, f);
        for (const x of [70, 440, 860, 1230, -240, 1540]) tree(q, x, 440, 1.2, d.grass);
        cobble(q, d, 430, f);
        stall(q, -152, 560, 250, '#f0b03f', ['#ff8a6b', '#fff0c4']); stall(q, 1430, 560, 250, '#6cc2a8', ['#ffd35c', '#ff9a5c']); // 舞台外
        stall(q, 236, 560, 264, '#ec7a5c', ['#ff9a5c', '#ffd35c']); stall(q, 646, 540, 278, '#5fa9c9', ['#a9d36b', '#ff8a6b']); stall(q, 1050, 560, 264, '#f0b03f', ['#8fc4ee', '#fff0c4']);
        bunting(q, -10, 210, 440, 226, 50, 8); bunting(q, 440, 226, 860, 226, 50, 7); bunting(q, 860, 226, 1290, 206, 50, 8); bunting(q, -440, 226, -10, 210, 50, 8); bunting(q, 1290, 206, 1720, 226, 50, 8);
        barrel(q, 442, 590, 0.85); crate(q, 850, 596, 104, 56, '#ff9a5c');
      },
      spots: [[160, 316, 0.86], [310, 316, 0.86], [560, 296, 0.86], [730, 296, 0.86], [980, 316, 0.86], [1110, 316, 0.86], [442, 520, 0.9], [850, 536, 0.9], [300, 660, 1.04], [560, 640, 1.02], [760, 668, 1.06], [1010, 650, 1.02]],
      folk: [[112, 696, 0.76], [1168, 696, 0.76]], pots: [[410, 696], [900, 698]]
    },
    camp: {
      back(q, d, f) { skyBack(q, d, 440, f); },
      art(q, d, f) { // 前景单独一层，彩虹从房子和树后面升起
        for (const [x, s] of [[70, 1.4], [190, 1.05], [1100, 1.1], [1226, 1.45], [-66, 1.1], [-196, 1.5], [1356, 1.05], [1480, 1.5]]) tree(q, x, 478, s, d.grass);
        house(q, 346, 470, 128, 80, '#fff0d6', '#e2745a', { win: [[-0.2, 0.55, 0.75]], rh: 54 }); house(q, 934, 470, 132, 84, '#ffd9a6', '#5f8fc0', { win: [[0.2, 0.55, 0.75]], rh: 56 });
        cobble(q, d, 466, f); q.fillStyle = 'rgba(255,226,160,.28)'; oval(q, 640, 612, 420, 92); q.fill();
        lampPost(q, 236, 520, 236); lampPost(q, 1044, 520, 236); bunting(q, 236, 244, 1044, 244, 34, 15);
        for (const [x, y, a] of [[330, 660, 0.12], [950, 660, -0.12]]) { q.save(); q.translate(x, y); q.rotate(a); rr(q, -74, -20, 148, 40, 18); blob(q, '#b57d55', 6); oval(q, 66, 0, 11, 18); blob(q, '#e8bf90', 5); q.restore(); }
        pit(q, 640, 622, 1.05);
      },
      spots: [[640, 610, 1], [420, 640, 1], [860, 640, 1]],
      folk: [[106, 694, 0.86], [246, 676, 0.76], [1030, 676, 0.76], [1174, 694, 0.86]], pots: [[430, 700], [850, 700]]
    }
  };

  // 竖版：天空在上，房子叠成前后两排，石板地一直铺到手边，火苗上下散开
  const TALL = {
    plaza: {
      art(q, d, f) {
        skyBack(q, d, 566, f);
        for (const [x, s] of [[-96, 1.4], [18, 1.1], [246, 1.15], [484, 1.1], [708, 1.2], [812, 1.4]]) tree(q, x, 604, s, d.grass);
        house(q, 134, 612, 196, 134, '#fff0d6', '#e2745a', { win: [[-0.24, 0.6, 1.1]], door: 0.2, chim: true });
        house(q, 366, 612, 200, 158, '#ffd9a6', '#5f8fc0', { win: [[-0.27, 0.66, 1.05], [0.27, 0.66, 1.05]], door: 0, doorCol: '#c8674e' });
        house(q, 594, 612, 200, 138, '#e4efe0', '#e39a4c', { win: [[0.26, 0.62, 1.1]], door: -0.2, doorCol: '#4f8f8a', chim: true });
        cobble(q, d, 606, f); bunting(q, -200, 330, 360, 330, 46, 10); bunting(q, 360, 330, 920, 330, 46, 10);
        lampPost(q, 32, 800, 230); lampPost(q, 688, 800, 230);
        q.fillStyle = 'rgba(255,226,160,.2)'; oval(q, 360, 930, 330, 120); q.fill(); well(q, 360, 950, 1.35);
        barrel(q, 78, 1010, 1.1); crate(q, 646, 1016, 124, 66, '#ff9a5c'); crate(q, -70, 1100, 110, 60, '#ffd35c'); barrel(q, 794, 1110, 1.1);
      },
      spots: [[140, 496, 0.9], [590, 492, 0.9], [150, 740, 0.96], [360, 760, 0.96], [570, 740, 0.96], [360, 858, 1], [190, 930, 1.04], [540, 930, 1.04], [80, 926, 0.96], [250, 1080, 1.1], [480, 1080, 1.1], [360, 1200, 1.14], [640, 950, 0.96]],
      folk: [[108, 1236, 0.86], [612, 1236, 0.86]], pots: [[232, 1240], [492, 1240]]
    },
    roofs: {
      art(q, d, f) {
        skyBack(q, d, 560, f);
        for (const [x, w, h, c] of [[40, 130, 150, 0.12], [360, 130, 200, 0.2], [690, 130, 160, 0.12]]) { q.fillStyle = mixc(d.hill[0], '#ffffff', c); q.fillRect(x - w / 2, 580 - h, w, h + 20); poly(q, [[x - w * 0.62, 582 - h], [x, 582 - h - 74], [x + w * 0.62, 582 - h]]); q.fill(); q.fillStyle = '#ffe59a'; rr(q, x - 12, 620 - h, 24, 30, 8); q.fill(); }
        house(q, -158, 700, 230, 150, '#dfeee6', '#5a93b8', { rh: 110, win: [[0.24, 0.6]] }); house(q, 878, 700, 230, 150, '#fbe3cf', '#6f79b8', { rh: 110, win: [[-0.24, 0.6]] });
        cobble(q, d, 690, f);
        house(q, 178, 706, 290, 156, '#ffe6c2', '#e2745a', { rh: 116, chim: true, win: [[-0.3, 0.6, 1.15], [0.06, 0.6, 1.15]], door: 0.34 });
        house(q, 542, 706, 290, 170, '#ffdcae', '#7f74b6', { rh: 112, chim: true, win: [[0.3, 0.62, 1.15], [-0.04, 0.62, 1.15]], door: -0.33, doorCol: '#4f8f8a' });
        bunting(q, 10, 760, 250, 806, 26, 5); bunting(q, 470, 806, 710, 760, 26, 5);
        house(q, 360, 1010, 350, 138, '#dfeee6', '#5a93b8', { rh: 124, win: [[-0.33, 0.58, 1.2], [0.33, 0.58, 1.2]], door: 0, doorCol: '#e0914a' });
        crate(q, 104, 1010, 100, 56, '#a9d36b'); barrel(q, 634, 1016, 0.95);
      },
      spots: [[110, 446, 0.94], [256, 540, 1], [470, 436, 0.94], [610, 530, 1], [270, 772, 0.96], [450, 772, 0.96], [360, 866, 1.02], [76, 860, 0.96], [650, 860, 0.96], [104, 946, 0.94], [180, 1100, 1.08], [540, 1100, 1.08], [360, 1190, 1.14]],
      folk: [[108, 1240, 0.86], [612, 1240, 0.86]], pots: [[232, 1240], [492, 1240]]
    },
    market: {
      art(q, d, f) {
        skyBack(q, d, 550, f);
        for (const x of [-60, 8, 360, 712, 790]) tree(q, x, 600, 1.35, d.grass);
        cobble(q, d, 590, f);
        stall(q, -130, 1000, 220, '#6cc2a8', ['#ffd35c', '#ff9a5c']); stall(q, 850, 1000, 220, '#ec7a5c', ['#a9d36b', '#fff0c4']);
        stall(q, 180, 700, 270, '#ec7a5c', ['#ff9a5c', '#ffd35c']); stall(q, 540, 700, 270, '#f0b03f', ['#8fc4ee', '#fff0c4']);
        bunting(q, -200, 350, 360, 350, 46, 10); bunting(q, 360, 350, 920, 350, 46, 10);
        q.fillStyle = 'rgba(255,226,160,.2)'; oval(q, 360, 990, 300, 70); q.fill();
        stall(q, 360, 1000, 290, '#5fa9c9', ['#a9d36b', '#ff8a6b']); barrel(q, 96, 1000, 1.05); crate(q, 632, 1000, 120, 64, '#ff9a5c');
      },
      spots: [[104, 456, 0.94], [256, 456, 0.94], [464, 456, 0.94], [616, 456, 0.94], [280, 756, 0.96], [440, 756, 0.96], [90, 800, 0.98], [630, 800, 0.98], [96, 912, 0.94], [632, 930, 0.94], [200, 1100, 1.1], [520, 1100, 1.1], [360, 1190, 1.14]],
      folk: [[108, 1240, 0.86], [612, 1240, 0.86]], pots: [[232, 1240], [492, 1240]]
    },
    camp: {
      back(q, d, f) { skyBack(q, d, 720, f); },
      art(q, d, f) {
        for (const [x, s] of [[-86, 1.7], [36, 1.5], [132, 1.1], [588, 1.1], [686, 1.5], [806, 1.7]]) tree(q, x, 766, s, d.grass);
        house(q, 232, 760, 128, 84, '#fff0d6', '#e2745a', { win: [[-0.2, 0.55, 0.75]], rh: 56 }); house(q, 492, 760, 132, 88, '#ffd9a6', '#5f8fc0', { win: [[0.2, 0.55, 0.75]], rh: 58 });
        cobble(q, d, 752, f); q.fillStyle = 'rgba(255,226,160,.28)'; oval(q, 360, 1000, 350, 170); q.fill();
        lampPost(q, 40, 850, 300); lampPost(q, 680, 850, 300);
        for (const [x, y, a] of [[118, 1090, 0.12], [602, 1090, -0.12]]) { q.save(); q.translate(x, y); q.rotate(a); rr(q, -74, -20, 148, 40, 18); blob(q, '#b57d55', 6); oval(q, 66, 0, 11, 18); blob(q, '#e8bf90', 5); q.restore(); }
        pit(q, 360, 1000, 1.2);
      },
      spots: [[360, 984, 1.05], [186, 1010, 1], [534, 1010, 1]],
      folk: [[102, 1226, 0.86], [256, 1244, 0.8], [464, 1244, 0.8], [618, 1226, 0.86]], pots: [[180, 1252], [540, 1252]]
    }
  };

  // ───────── 活动的东西 ─────────
  const mixc = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  // 小火苗：底部中点在 (x, y)；k 是喝水进度，air 是跳起的高度
  function flameArt(c, f, t) {
    const k = f.k, z = f.z * (1 - k * 0.34) * (f.big ? 2.05 : 1), hot = f.hit > 0, w = Math.sin(t * 9 + f.seed) * 5, sq = f.jump ? 1 : 1 + Math.sin(t * 5 + f.seed) * 0.03 + (hot ? Math.sin(t * 26) * 0.035 : 0);
    c.save(); c.translate(f.x, f.y);
    c.fillStyle = 'rgba(70,40,60,.2)'; oval(c, 0, 2, 34 * z, 8 * z); c.fill();
    c.translate(0, -f.air); c.globalAlpha = 0.75 * (1 - k * 0.8); c.drawImage(glowImg, -105 * z, -150 * z, 210 * z, 210 * z); c.globalAlpha = 1;
    c.scale(z * (2 - sq), z * sq);
    for (const s of [-1, 1]) { rr(c, s * 15 - 8, -10, 16, 13, 6); blob(c, mixc('#e2683a', '#9fc6de', k), 4); }
    const shape = (g, h, off) => { c.beginPath(); c.moveTo(0, -4 - off); c.bezierCurveTo(-50 * g, -4 - off, -50 * g, -50 * g, -28 * g, -68 * g); c.quadraticCurveTo(-24 * g, -56 * g, -15 * g, -54 * g); c.quadraticCurveTo(-22 * g, -86 * h, 6 * g + w, -112 * h); c.quadraticCurveTo(8 * g, -88 * h, 22 * g, -68 * g); c.quadraticCurveTo(27 * g, -70 * g, 28 * g + w * 0.4, -80 * g); c.bezierCurveTo(50 * g, -50 * g, 50 * g, -4 - off, 0, -4 - off); c.closePath(); };
    shape(1, 1, 0); blob(c, mixc('#ff8436', '#a9d8ee', k), 5); shape(0.74, 0.72, 4); c.fillStyle = mixc('#ffc23f', '#d2eefa', k); c.fill(); shape(0.48, 0.42, 7); c.fillStyle = mixc('#fff0a6', '#f4fdff', k); c.fill();
    // 小手和表情
    c.lineWidth = 6; c.strokeStyle = INK; const up = hot || f.jump ? -20 : 4;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 37, -28); c.quadraticCurveTo(s * 50, -28 + up * 0.3, s * 51, -28 + up + Math.sin(t * 12 + s) * (hot ? 5 : 1)); c.stroke(); }
    c.fillStyle = INK; c.lineWidth = 4.5; const blink = (t + f.seed) % 3.4 < 0.14;
    for (const s of [-1, 1]) { c.beginPath(); if (hot || blink) { c.arc(s * 14, -33, 6.5, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } else { oval(c, s * 14, -36, 5, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(s * 14 - 1.6, -39, 2, 0, TAU); c.fill(); c.fillStyle = INK; } }
    c.fillStyle = 'rgba(255,96,80,.45)'; for (const s of [-1, 1]) { oval(c, s * 26, -25, 6.5, 4.5); c.fill(); }
    if (hot) { oval(c, 0, -21, 7, 6 + Math.sin(t * 18) * 2.5); c.fillStyle = '#6fd0f2'; c.fill(); c.stroke(); } else { c.beginPath(); c.arc(0, -28, 8, 0.25, Math.PI - 0.25); c.stroke(); }
    c.restore();
    if (k > 0 && k < 1) { // 喝了多少水
      const y = f.y - f.air - 128 * z - 16, r = f.big ? 27 : 20;
      c.save(); c.translate(f.x, y); c.beginPath(); c.arc(0, 0, r, 0, TAU); blob(c, '#ffffff', 4); c.save(); c.beginPath(); c.arc(0, 0, r - 3, 0, TAU); c.clip(); c.fillStyle = '#53c1e8'; c.beginPath(); c.moveTo(-40, 40);
      for (let i = -4; i <= 4; i++) c.lineTo(i * 8, r - k * 2 * r + Math.sin(t * 6 + i) * 2.5); c.lineTo(40, 40); c.fill(); c.restore(); c.restore();
    }
  }
  // 小水汽：笑眯眯的一小团，慢慢飘走
  function mistArt(c, m, t) {
    const a = clamp(m.t * 4, 0, 1) * clamp((m.life - m.t) * 1.4, 0, 1), s = m.s * (0.5 + 0.5 * U.ease(clamp(m.t * 2.2, 0, 1)));
    c.save(); c.globalAlpha = a; c.translate(m.x + Math.sin(m.t * 1.6 + m.seed) * 26, m.y); c.rotate(Math.sin(m.t * 2 + m.seed) * 0.08); c.scale(s, s);
    const puff = () => { c.beginPath(); for (const [x, y, r] of [[-34, 4, 24], [-14, -18, 28], [20, -14, 26], [38, 6, 20], [6, 10, 30]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } };
    puff(); c.lineWidth = 11; c.strokeStyle = '#8fbdd6'; c.lineJoin = 'round'; c.stroke(); puff(); c.fillStyle = '#f7fdff'; c.fill();
    c.fillStyle = 'rgba(160,212,236,.5)'; oval(c, 4, 26, 32, 9); c.fill();
    c.strokeStyle = INK; c.lineWidth = 4.5; for (const e of [-1, 1]) { c.beginPath(); c.arc(4 + e * 15, -2, 6.5, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    c.beginPath(); c.arc(4, 4, 8, 0.2, Math.PI - 0.2); c.stroke(); c.fillStyle = 'rgba(255,130,120,.45)'; for (const e of [-1, 1]) { oval(c, 4 + e * 27, 7, 6, 4); c.fill(); }
    c.restore();
  }
  // 花盆：浇到水就开花
  function potArt(c, p, x, y, t) {
    const b = U.ease(clamp(p.k, 0, 1)), sway = Math.sin(t * 2 + x) * 0.05;
    c.save(); c.translate(x, y); c.fillStyle = 'rgba(60,40,70,.2)'; oval(c, 0, 0, 30, 7); c.fill(); c.translate(0, -30);
    for (const s of [-1, 0, 1]) {
      c.save(); c.rotate(s * (0.62 - b * 0.12) + sway); const h = 26 + b * 24 + (s ? 0 : 9 * b);
      c.lineWidth = 8; c.strokeStyle = INK; c.beginPath(); c.moveTo(0, 4); c.lineTo(0, -h); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#79bd72'; c.stroke();
      c.translate(0, -h); const col = ['#ffd35c', '#ff8f62', '#8fb8f2'][s + 1];
      if (b > 0.05) for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5); oval(c, 0, -10 * b, 7 * b + 1, 10 * b + 1); blob(c, col, 3); c.restore(); }
      c.beginPath(); c.arc(0, 0, 6 + b, 0, TAU); blob(c, b > 0.5 ? '#fff0a8' : '#8fcf82', 3.5); c.restore();
    }
    poly(c, [[-26, 0], [26, 0], [19, 32], [-19, 32]]); blob(c, '#d98058', 5); rr(c, -30, -6, 60, 13, 5); blob(c, '#eb9a6c', 5); c.restore();
  }
  function umbrella(c, x, y, s, k, col) {
    if (k <= 0) return;
    c.save(); c.translate(x, y); c.scale(s * k, s * k); c.lineWidth = 8; c.strokeStyle = INK; c.beginPath(); c.moveTo(0, -40); c.lineTo(0, 74); c.stroke();
    c.beginPath(); c.moveTo(-86, 0); c.quadraticCurveTo(-78, -66, 0, -72); c.quadraticCurveTo(78, -66, 86, 0); for (const q of [57, 0, -57]) c.quadraticCurveTo(q, -20, q - 28, 0); c.closePath(); blob(c, col, 5.5);
    c.lineWidth = 4; c.beginPath(); c.moveTo(0, -70); c.quadraticCurveTo(-32, -40, -29, -2); c.moveTo(0, -70); c.quadraticCurveTo(32, -40, 29, -2); c.stroke(); c.restore();
  }
  // 水柱：从 (x0, y0) 弯到 (x1, y1)，只画 a~b 这一段
  function jet(c, x0, y0, x1, y1, a, b, t, w = 1) {
    if (b - a < 0.02) return;
    const cx = x0 + (x1 - x0) * 0.62, cy = Math.min(y0, y1) + Math.abs(y1 - y0) * 0.12 - 34, n = 14, P = [];
    for (let i = 0; i <= n; i++) { const k = a + (b - a) * i / n, q = 1 - k; P.push([q * q * x0 + 2 * q * k * cx + k * k * x1 + Math.sin(k * 9 - t * 20) * 3 * k, q * q * y0 + 2 * q * k * cy + k * k * y1 + Math.cos(k * 8 - t * 17) * 3 * k]); }
    const path = () => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); };
    c.save(); c.lineCap = c.lineJoin = 'round';
    for (const [lw, col] of [[34, 'rgba(214,244,255,.38)'], [23, '#3f9fcb'], [16, '#7ad5f5']]) { path(); c.lineWidth = lw * w; c.strokeStyle = col; c.stroke(); }
    path(); c.lineWidth = 5 * w; c.strokeStyle = '#f2fdff'; c.setLineDash([26, 30]); c.lineDashOffset = -t * 620; c.stroke(); c.restore();
  }
  function splashArt(c, x, y, t, s = 1) {
    c.save(); c.translate(x, y); c.scale(s, s);
    for (let i = 0; i < 2; i++) { const q = (t * 2.2 + i / 2) % 1; c.strokeStyle = `rgba(225,248,255,${0.9 * (1 - q)})`; c.lineWidth = 6; oval(c, 0, 8, 22 + q * 58, 8 + q * 20); c.stroke(); }
    for (let i = 0; i < 9; i++) {
      const q = (t * 2.4 + i * 0.271) % 1, a = -Math.PI * (0.12 + 0.76 * ((i * 5) % 9) / 8), r = 78 * q;
      c.globalAlpha = 1 - q * q; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r * 0.95 + q * q * 62, 8 - q * 3, 0, TAU); c.fillStyle = i % 3 ? '#8fdcf7' : '#f2fdff'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#3f9fcb'; c.stroke();
    }
    c.restore();
  }

  const BOW = ['#ff7f6b', '#ffb055', '#ffe269', '#8fdc93', '#78c8f4', '#a79cec'];

  mission('fire', {
    name: '小小消防员', by: 'lanlan', host: 'bridge', ground: 'bridge', color: '#e0634a', music: 'play', tall: true,
    thanks: ['谢谢你们！要记住哦，看见真的火，先喊大人！'],
    emblem(ctx, { shape }) { // 小火苗喝水滴
      shape(ctx, '#ff8a3d', 4, () => { ctx.moveTo(-10, 40); ctx.bezierCurveTo(-52, 40, -48, 0, -30, -14); ctx.quadraticCurveTo(-26, -4, -18, -4); ctx.quadraticCurveTo(-24, -32, 0, -46); ctx.quadraticCurveTo(0, -24, 16, -8); ctx.bezierCurveTo(34, 10, 26, 40, -10, 40); });
      shape(ctx, '#ffd84d', 0, () => { ctx.moveTo(-10, 35); ctx.bezierCurveTo(-36, 35, -32, 12, -14, -4); ctx.bezierCurveTo(4, 4, 18, 34, -10, 35); });
      shape(ctx, '#5b4a42', 0, () => { ctx.arc(-20, 16, 4, 0, TAU); ctx.moveTo(4, 16); ctx.arc(0, 16, 4, 0, TAU); });
      ctx.strokeStyle = '#5b4a42'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(-10, 20, 6, 0.2, Math.PI - 0.2); ctx.stroke();
      shape(ctx, '#6fcff2', 4, () => { ctx.moveTo(31, -34); ctx.bezierCurveTo(42, -16, 47, -10, 47, -2); ctx.arc(31, -2, 16, 0, Math.PI); ctx.bezierCurveTo(15, -10, 20, -16, 31, -34); });
    }
  }, g => {
    if (!glowImg) { glowImg = soft(96, '#ffb347'); warmImg = soft(64, '#ffe08a'); }
    // 重玩换路线、天色和最后的大火苗
    const ROUTE = [['plaza', 'roofs'], ['market', 'plaza'], ['roofs', 'market']][g.times % 3], finale = ['big', 'two', 'jump'][g.times % 3], dusk = DUSK[(g.times + Math.floor(g.times / 3)) % 3];
    const need = [1.5, 1.8, 2.1][g.level], reach = [104, 92, 82][g.level], calm = [5, 3.8, 2.8][g.level], count = [[3, 3], [4, 4], [5, 5]][g.level];
    const ids = U.shuffle(['rain', 'hoist', 'stars', 'shells', 'bridge']), brolly = U.shuffle(['#ffd35c', '#6cc2a8', '#6fb1ec', '#ff9a6b', '#b7a6ea']);
    let nf = 0;
    const newFlame = (s, big, i) => ({ x: s.x, y: s.y, z: s.z, spot: s, big, k: 0, hit: 0, seed: i * 2.3, wait: calm * (0.5 + (i % 3) * 0.35), jump: null, air: 0 });
    // 竖版和横版各一套位置
    const HOME = at([700, 470], [400, 800]), SKYAIM = at([640, 200], [360, 350]), CX = W / 2, LAND = at(470, 756);
    const BOWR = { y: at(640, 640), r: at(520, 350), w: at(22, 24) };          // 彩虹：圆心高度、最外圈半径、每道多宽
    const bowAt = k => { // 彩虹画到哪里了；竖版的弧下面接两段直的，一直插到房子后面
      if (!CP.tall) return [640 - Math.cos(k * Math.PI) * 455, 640 - Math.sin(k * Math.PI) * 455];
      const R = BOWR.r - 60, leg = LAND - BOWR.y, l = k * (Math.PI * R + leg * 2), a = clamp((l - leg) / R, 0, Math.PI);
      return [CX - Math.cos(a) * R, BOWR.y - Math.sin(a) * R + Math.max(0, leg - l) + Math.max(0, l - leg - Math.PI * R)];
    };
    const layerOf = (c, S, part) => { const def = S.def; CP.backdrop(c, 'fire:' + S.id + part + DUSK.indexOf(dusk), (q, f) => def[part](q, dusk, f)); };
    const stages = [...ROUTE, 'camp'].map((id, i) => {
      const def = (CP.tall ? TALL : SCENES)[id], spots = def.spots.map(([x, y, z]) => ({ x, y, z })), last = id === 'camp';
      const st = {
        id, def, spots, wet: [],
        folk: def.folk.map(([x, y, s]) => ({ id: ids[nf % 5], x, y, s, wet: 0, k: 0, said: false, col: brolly[nf++ % 5] })), pots: def.pots.map(([x, y]) => ({ x, y, k: 0, on: false }))
      };
      if (last) st.flames = finale === 'two' ? [newFlame(spots[1], true, 0), newFlame(spots[2], true, 1)] : [newFlame(spots[0], true, 0)];
      else {
        const picked = []; // 尽量分散站开
        for (const gap of [230, 190, 150, 90]) for (const s of U.shuffle(spots.slice())) if (picked.length < count[i] && !picked.includes(s) && picked.every(o => dist(o.x, o.y, s.x, s.y) > gap)) picked.push(s);
        st.flames = picked.map((s, j) => newFlame(s, false, j));
      }
      return st;
    });
    // st：play 喷水 → pan 飞往下一处 → rise 大水汽升空 → sky 洒水画彩虹 → end
    let si = 0, st = 'play', tm = 0, stall = 0, pan = 0, talkT = 0, spray = false, tail = 0, a = 0, b = 0, sound = 0, cheer = 0, bow = 0, bowStep = 0, morph = 0, sup = 0, light = 0, later = null, missT = 0, touched = false;
    const mists = [], tip = { k: 0, x: 0, y: 0 }, aim = { x: HOME[0], y: HOME[1], tx: HOME[0], ty: HOME[1] }, fly = { x: at(364, 250), y: at(146, 270), tilt: 0 };
    let warmed = -1; // 下一处的背景已经提前画好的是哪一处
    const cur = () => stages[si], left = () => cur().flames.filter(f => f.k < 1);
    const slack = () => clamp((g.t - 55) / 18, 0, 2);               // 玩得久了，火苗就更爱喝水、更好瞄准
    const wide = () => reach + Math.max(0, stall - 6) * 12 + slack() * 55; // 久没进展就悄悄放宽
    const mid = f => ({ x: f.x, y: f.y - f.air - (f.big ? 92 : 44) * f.z });
    const near = () => left().map(f => ({ f, d: dist(mid(f).x, mid(f).y, aim.x, aim.y) - (f.big ? 60 : 0) })).sort((p, q) => p.d - q.d)[0];

    function hop(f, x, y, z, v) { f.jump = { x0: f.x, y0: f.y, z0: f.z, x, y, z, t: 0, d: Math.max(0.5, dist(f.x, f.y, x, y) / v), h: 60 + dist(f.x, f.y, x, y) * 0.16 }; }
    function drunk(f) {
      const m = mid(f); f.k = 1; stall = 0; cheer = 2.2; mists.push({ x: m.x, y: m.y, s: f.big ? 1.9 : 1, t: 0, life: f.big ? 5 : 3.6, seed: f.seed });
      sfx('good'); sfx('pop'); burst(m.x, m.y, '#bfeeff', 16); burst(m.x, m.y - 20, '#ffe27a', 8);
      const n = left().length;
      if (n) { g.say(n === 1 && si < 2 ? 'fire.last' : 'fire.good'); g.turn(); }
      else { tm = 0; st = si < 2 ? 'done' : 'rise'; g.turn(); }
    }
    const point = (x, y) => { aim.tx = clamp(x, 40, W - 40); aim.ty = clamp(y, st === 'sky' ? at(80, 170) : at(250, 390), HT - 20); };

    return {
      hello: 'fire.hello',
      hint: () => st === 'sky' ? 'fire.skyHint' : 'fire.hint',
      busy: () => st !== 'play' && st !== 'sky',
      down(x, y) {
        touched = true; point(x, y); if (!spray && tail <= 0) { aim.x = aim.tx; aim.y = aim.ty; a = b = 0; sfx('whoosh'); }
        spray = true; tail = 0.55; // 点一下也会喷一小会儿
      },
      move(x, y) { if (spray) point(x, y); },
      up() { spray = false; },
      tick(dt) {
        const t = g.t, S = cur(), on = !g.over && (st === 'play' || st === 'sky') && (g.held || tail > 0);
        if (!g.held) spray = false;
        tm += dt; tail = Math.max(0, tail - dt); cheer = Math.max(0, cheer - dt); talkT = Math.max(0, talkT - dt); sound -= dt;
        // 水柱：开始时向前伸，停下后从源头断开
        if (on) { b = Math.min(1, b + dt * 6); a = 0; } else if (b > 0) { a += dt * 6; if (a >= 1) a = b = 0; }
        const f1 = 1 - Math.exp(-dt * 14), px = fly.x; aim.x += (aim.tx - aim.x) * f1; aim.y += (aim.ty - aim.y) * f1;
        const wet = on && b >= 1;
        if (on && sound <= 0) { sound = 0.62; sfx('splash'); }
        const drink = cur().flames.find(f => f.hit > 0 && f.k < 1), guest = st === 'play' && !drink && cur().folk.find(o => o.wet > 1.4);
        if (drink) { tip.x = drink.x; tip.y = drink.y - drink.air - (drink.big ? 150 : 74) * drink.z * (1 - drink.k * 0.34); }
        else if (guest) { tip.x = guest.x; tip.y = guest.y - 284 * guest.s; } // 水落在小雨伞上
        tip.k = clamp(tip.k + (drink || guest ? dt : -dt) * 8, 0, 1);
        // 主角跟着水柱飞
        const sky = st === 'sky' || st === 'rise' && tm > 1.3 || g.over, gx = sky ? CX : st === 'pan' ? at(520, 360) : at(clamp(aim.x - 270, 364, 900), clamp(aim.x - 170, 150, 540)), gy = sky ? at(430, 640) : at(146, st === 'pan' ? 270 : clamp(aim.y - 470, 262, 560)), q = 1 - Math.exp(-dt * (sky ? 2.4 : 3.2));
        fly.x += (gx - fly.x) * q; fly.y += (gy - fly.y) * q; fly.tilt += (clamp((fly.x - px) / Math.max(dt, 0.001) / 1600, -0.16, 0.2) - fly.tilt) * (1 - Math.exp(-dt * 6));
        if (later && (later[1] -= dt) <= 0) { const k = later[0]; later = null; if (!g.over) { g.say(k); talkT = 3; } }
        for (let i = mists.length - 1; i >= 0; i--) { const m = mists[i]; m.t += dt; m.y -= dt * (40 + m.t * 34) * (m.s > 1.5 ? 2 : 1); if (m.t > m.life) mists.splice(i, 1); }
        for (const p of S.wet) p.t -= dt; if (S.wet.length && S.wet[0].t <= 0) S.wet.shift();
        for (const f of S.flames) f.hit = Math.max(0, f.hit - dt);
        for (const o of S.folk) o.wet = Math.max(0, o.wet - dt);

        if (st === 'play') {
          if (touched) { stall += dt; missT += dt; if (missT > 18) { missT = 0; if (stall > 12) g.miss(); } }
          let hit = null;
          if (wet) {
            const n = near(); if (n && n.d < wide()) hit = n.f;
            if (!S.wet.length || dist(S.wet[S.wet.length - 1].x, S.wet[S.wet.length - 1].y, aim.x, aim.y) > 46) { S.wet.push({ x: aim.x, y: aim.y, t: 3 }); if (S.wet.length > 26) S.wet.shift(); }
          }
          if (hit) {
            g.wake(); if (!hit.hit && hit.k === 0) sfx('pop');
            hit.hit = 0.25; stall = Math.max(0, stall - dt * 2);
            hit.k += dt / (hit.big ? need * (finale === 'two' ? 1.4 : 2.2) : need) * (1 + slack() * 0.8 + (stall > 10 ? 0.5 : 0));
            if (hit.k >= 1) drunk(hit);
          } else if (wet) { // 没浇到火苗：花会开，居民会撑伞
            const p = S.pots.find(o => !o.on && dist(o.x, o.y - 40, aim.x, aim.y) < 74);
            if (p) { p.on = true; sfx('grow'); burst(p.x, p.y - 60, '#ffe27a', 12); if (!talkT) { g.say('fire.bloom'); talkT = 4; } }
            const o = S.folk.find(v => dist(v.x, v.y - 90 * v.s, aim.x, aim.y) < 84);
            if (o) { if (!o.wet) sfx('pop'); o.wet = 1.6; if (!o.said && !talkT) { o.said = true; talkT = 4; g.say('fire.' + o.id); } }
          }
          // 小火苗蹦来蹦去；很久没喝到水，就自己跑到水柱这边来
          const seek = wet && (stall > 6 || slack() > 0.3) ? near() : null;
          for (const f of S.flames) {
            if (f.k >= 1) continue;
            if (f.jump) {
              const j = f.jump; if (f.hit <= 0 || f.air > 6) j.t += dt; const k = Math.min(1, j.t / j.d);
              f.x = j.x0 + (j.x - j.x0) * k; f.y = j.y0 + (j.y - j.y0) * k; f.z = j.z0 + (j.z - j.z0) * k; f.air = j.h * 4 * k * (1 - k);
              if (k >= 1) { f.jump = null; f.air = 0; f.wait = calm * U.rand(0.7, 1.3); }
              continue;
            }
            if (f.hit > 0) continue; // 喝水的时候乖乖站着
            if (seek && seek.f === f && seek.d > wide() * 0.7) { hop(f, clamp(aim.x, at(110, 80), W - at(110, 80)), clamp(aim.y + 40, S.id === 'camp' ? at(560, 900) : at(330, 460), at(690, 1200)), f.z, 420); f.spot = null; continue; }
            f.wait -= dt;
            if (f.wait > 0 || f.big && finale !== 'jump') continue;
            const free = S.spots.filter(s => s !== f.spot && dist(s.x, s.y, f.x, f.y) < (f.big ? 700 : 470) && !S.flames.some(o => o !== f && o.k < 1 && o.spot === s));
            if (!free.length) { f.wait = 1; continue; }
            const s = free[Math.floor(Math.random() * free.length)]; f.spot = s; hop(f, s.x, s.y, s.z, f.big ? 260 : 300);
          }
        } else if (st === 'done' && tm > 1.2) { st = 'pan'; tm = 0; pan = 0; later = null; sfx('whoosh'); if (si === 0) g.say('fire.next'); else g.say('fire.' + finale); }
        else if (st === 'pan') {
          pan = Math.min(1, tm / 1.7);
          if (pan >= 1) { si++; st = 'play'; tm = 0; stall = 0; pan = 0; talkT = 1.5; aim.x = aim.tx = HOME[0]; aim.y = aim.ty = HOME[1]; }
        } else if (st === 'rise') {
          if (tm > 1.8) { if (!morph) sfx('transform'); morph = Math.min(1, morph + dt * 1.2); }
          if (morph >= 1) sup = Math.min(1, sup + dt * 0.9);
          if (tm > 2.6 && tm - dt <= 2.6) { g.say('fire.sky'); }
          if (tm > 3.9) { st = 'sky'; tm = 0; aim.x = aim.tx = SKYAIM[0]; aim.y = aim.ty = SKYAIM[1]; tail = 0; }
        } else if (st === 'sky') {
          sup = Math.min(1, sup + dt * 0.9);
          if (wet) { g.wake(); bow = Math.min(1, bow + dt / 4.2); }
          if (Math.floor(bow * 4) > bowStep) { bowStep = Math.floor(bow * 4); sfx('star'); burst(...bowAt(bow), '#fff3b0', 12); }
          if (bow >= 1) { st = 'end'; g.finish('fire.end'); }
        }
        if (g.over) light = Math.min(1, light + dt); else light = Math.max(light, bow * 0.6);
        for (const s of stages) { for (const p of s.pots) if (p.on || s.id === 'camp' && bow > 0.5) p.k = Math.min(1, p.k + dt * 1.8); for (const o of s.folk) o.k = clamp(o.k + (o.wet > 0 ? dt : -dt) * 6, 0, 1); }
      },
      draw(ctx) {
        const t = g.t, e = U.ease(pan), sky = morph > 0 || g.over;
        const scene = (S, dx) => {
          ctx.save(); ctx.translate(dx, 0);
          if (S.def.back) {
            layerOf(ctx, S, 'back'); // 天亮起来，彩虹从左画到右
            if (light > 0) { ctx.globalAlpha = light * 0.72; ctx.fillStyle = vg(ctx, 0, LAND - 4, '#7cc4f2', '#fff1c8'); CP.flood(ctx, 0, LAND); ctx.globalAlpha = 1; }
            if (bow > 0) {
              ctx.save(); ctx.lineCap = 'butt'; ctx.beginPath(); ctx.rect(-500, -500, W + 1000, LAND + 500); ctx.clip(); ctx.globalAlpha = 0.9;
              BOW.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = BOWR.w + 1; const R = BOWR.r - i * BOWR.w, leg = LAND - BOWR.y; ctx.beginPath();
                if (!CP.tall) ctx.arc(CX, BOWR.y, R, Math.PI, Math.PI * (1 + bow));
                else { const all = Math.PI * R + leg * 2; ctx.setLineDash([all * bow, all * 2]); ctx.moveTo(CX - R, LAND); ctx.arc(CX, BOWR.y, R, Math.PI, TAU); ctx.lineTo(CX + R, LAND); }
                ctx.stroke(); });
              ctx.restore();
            }
          }
          layerOf(ctx, S, 'art');
          for (const p of S.wet) { ctx.globalAlpha = clamp(p.t / 2, 0, 0.42); ctx.fillStyle = '#a8def2'; oval(ctx, p.x, p.y + 10, 44, 14); ctx.fill(); } ctx.globalAlpha = 1;
          const items = [...S.folk.map(o => ({ y: o.y, o })), ...S.pots.map(p => ({ y: p.y, p })), ...S.flames.filter(f => f.k < 1).map(f => ({ y: f.y, f }))].sort((p, q) => p.y - q.y);
          for (const i of items) {
            if (i.f) flameArt(ctx, i.f, t); else if (i.p) potArt(ctx, i.p, i.p.x, i.p.y, t);
            else { const o = i.o, glad = g.over || cheer > 0 || o.wet > 0; CP.art.resident(ctx, o.id, o.x, o.y, o.s, { happy: glad, wave: glad, talk: CP.speaking === o.id }); umbrella(ctx, o.x + 4, o.y - 212 * o.s, o.s, o.k, o.col); }
          }
          ctx.restore();
        };
        // 换景：两处并排，一起往左滑过整块屏幕那么宽，接缝对齐屏幕像素
        if (st === 'pan') { const px = ctx.getTransform().a || 1, D = Math.max(W, ctx.canvas.width / px), dx = Math.round(D * e * px) / px; scene(stages[si], -dx); scene(stages[si + 1], D - dx); }
        else {
          if (st === 'done' && tm > 0.3 && warmed !== si) { warmed = si; const S = stages[si + 1]; if (S.def.back) layerOf(ctx, S, 'back'); layerOf(ctx, S, 'art'); } // 先画好下一处，滑动时不卡
          scene(cur(), 0);
        }
        for (const m of mists) mistArt(ctx, m, t);

        const ex = aim.x + (tip.x - aim.x) * tip.k, ey = aim.y + (tip.y - aim.y) * tip.k; // 浇中时水落在火苗头顶，看得见它喝水的样子
        const y = fly.y + Math.sin(t * 2.6) * 6, k = 0.8 + 0.12 * morph, u = k * 0.56;
        if (sky) {
          pilot(ctx, fly.x, y, k, { morph, sup, power: 1, happy: g.over });
          if (b > 0) for (const s of [-1, 1]) jet(ctx, fly.x + s * 236 * u, y - 240 * u, aim.x + s * 16, aim.y, a, b, t, 0.9);
          if (st === 'sky' || b > 0) for (let i = 0; i < 26 && b >= 1; i++) { // 洒下来的小雨点
            const q = (t * 0.9 + i * 0.379) % 1; ctx.globalAlpha = (1 - q) * 0.9; ctx.strokeStyle = '#bfeeff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; const x = aim.x + Math.sin(i * 7.1) * (60 + 260 * q), yy = aim.y - 20 + q * q * 360; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x, yy + 13); ctx.stroke();
          }
          ctx.globalAlpha = 1;
        } else {
          const c = Math.cos(fly.tilt), s = Math.sin(fly.tilt), ox = -16 * u, oy = 146 * u;
          jet(ctx, fly.x + ox * c - oy * s, y + ox * s + oy * c, ex, ey, a, b, t);
          pilot(ctx, fly.x, y, k, { mode: 'heli', tilt: fly.tilt, happy: cheer > 0 });
        }
        if (b >= 1) splashArt(ctx, ex, ey, t, sky ? 0.8 : 1 - tip.k * 0.25);
        if (g.over) for (let i = 0; i < 10; i++) { const x = at(150 + i * 109, 54 + i * 68), v = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.9); ctx.globalAlpha = v; ctx.fillStyle = '#fffbe0'; ctx.beginPath(); const yy = at(120 + (i * 67) % 210, 190 + (i * 97) % 400); for (let j = 0; j < 8; j++) { const r = j % 2 ? 4 : 15; ctx.lineTo(x + Math.cos(j * TAU / 8) * r, yy + Math.sin(j * TAU / 8) * r); } ctx.fill(); } ctx.globalAlpha = 1;
        dots(ctx, g.over ? 4 : si + (st === 'done' || st === 'pan' || sky ? 1 : 0), 4, '#ffcf45');
      },
      hand(ctx, p) { // 手指按住不放，水就一直喷
        const n = left()[0], m = st === 'sky' ? { x: SKYAIM[0], y: SKYAIM[1] - 10 } : n ? mid(n) : null; if (!m) return;
        const q = p % 3, k = clamp(q / 0.6, 0, 1), press = q > 0.6;
        if (press) splashArt(ctx, m.x, m.y, p, 0.8);
        CP.art.hand(ctx, m.x + (1 - k) * 50, m.y + 10 + (1 - k) * 60, { press });
      }
    };
  });
})();
