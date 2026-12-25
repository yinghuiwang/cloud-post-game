// 任务 team「一起出动」：四个难题各选一位直升机来帮忙，最后四架变身，把大星星灯托上天
// 每个动作都有明显进展；停下来也会慢慢自己继续，不会卡住
(function () {
  'use strict';
  const CP = window.CP, K = CP.kit;
  const { at, mission, lines, say, blob, rr, dots, handTap, handDrag, clamp, dist, sfx, burst, INK, TAU } = K;
  const { rand, pick, shuffle, ease, lerp } = CP.util;
  let W = 1280, H = 720;
  CP.onStage(() => { W = CP.W; H = CP.H; });
  const seg = (v, a, b) => clamp((v - a) / (b - a), 0, 1);

  lines({
    'team.hello': [...say('anan', '小队长，今晚我们一起，点亮大星星！'), ...say('jifeng', '四架一起上！小队长，出发咯！')],
    'team.rock': say('rain', '哎呀，路被挡住啦，小车过不去啦！'),
    'team.wind': say('shells', '乌云把太阳藏起来啦，好冷呀！'),
    'team.dark': say('hoist', '天好黑呀，给我的小船照照路吧！'),
    'team.grey': say('stars', '咦，彩虹的颜色不见啦！'),
    'team.rock.hint': say('dali', '搬重重的东西？嗯，大力来。'),
    'team.wind.hint': say('jifeng', '请乌云挪一挪？哈，疾风最拿手！'),
    'team.dark.hint': say('anan', '别怕，安安有一盏很亮的灯。'),
    'team.grey.hint': say('paopao', '涂颜色呀？选我选我，泡泡会！'),
    'team.rock.go': say('dali', '嘿——哟！小队长，点一点，一起使劲！'),
    'team.wind.go': say('jifeng', '大风来咯！小队长，左右划一划！'),
    'team.dark.go': say('anan', '我来照亮海面。小队长，点一点，慢慢找。'),
    'team.grey.go': say('paopao', '彩虹烟准备好啦！顺着彩虹，滑过去！'),
    'team.anan.no': say('anan', '嗯，灯光帮不上忙。我们请伙伴来吧。'),
    'team.paopao.no': say('paopao', '噗噗噗，哈哈，没变化！换个伙伴试试？'),
    'team.dali.no': say('dali', '唔……钩子用不上呀。请别人来吧。'),
    'team.jifeng.no': say('jifeng', '呼——这招不管用！快，请伙伴上场！'),
    'team.rock.anan': say('anan', '哈哈，它戴上墨镜，晒太阳啦！可是，它不想动。'),
    'team.rock.paopao': say('paopao', '哇，它变成彩虹色啦！可是，它还在这儿呢。'),
    'team.rock.jifeng': say('jifeng', '看，它吹了个新发型！哎呀，它还是没走。'),
    'team.rock.yes': say('rain', '路通啦！大力，你的力气真大呀！'),
    'team.wind.yes': say('shells', '太阳出来啦，暖洋洋的！谢谢疾风！'),
    'team.dark.yes': say('hoist', '看见灯塔啦！谢谢安安，我回家咯！'),
    'team.grey.yes': say('stars', '哇，彩虹又亮起来啦！泡泡真棒！'),
    'team.gather': say('boss', '大家都到齐啦！小队长，点一点，请他们变身吧！'),
    'team.anan.sup': say('anan', '晨光亮起来，我准备好了。'),
    'team.paopao.sup': say('paopao', '哇哈，泡泡闪闪亮！'),
    'team.dali.sup': say('dali', '嗯！大力，站稳啦。'),
    'team.jifeng.sup': say('jifeng', '疾风就位，马上起飞！'),
    'team.lift': say('anan', '小队长，点一点，一起把星星托上天！'),
    'team.lit': say('paopao', '亮啦亮啦！快看，大星星！'),
    'team.end': [...say('anan', '小队长，谢谢你，把大家聚在一起。'), ...say('boss', '今晚的星星最亮啦！谢谢小队长！')]
  });

  const IDS = ['anan', 'paopao', 'dali', 'jifeng'];
  const HERO = { rock: 'dali', wind: 'jifeng', dark: 'anan', grey: 'paopao' };
  const TINT = { anan: '#ff9a63', paopao: '#ffd84d', dali: '#7ee0a8', jifeng: '#7cc4ff' };
  const RAIN = ['#ff8f7d', '#ffbf6b', '#ffe97f', '#97df9f', '#84cbf5', '#b9adf0'];
  let lastFirst = ''; // 上一次最先出现的难题，重玩时换一个

  // ───────── 画法小工具 ─────────
  const circ = (c, x, y, r, f, ink, w) => { c.beginPath(); c.arc(x, y, r, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (ink) { c.strokeStyle = ink; c.lineWidth = w || 5; c.stroke(); } };
  const oval = (c, x, y, a, b, f, ink, w) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (ink) { c.strokeStyle = ink; c.lineWidth = w || 5; c.stroke(); } };
  const vg = (c, y0, y1, ...cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((q, i) => g.addColorStop(i / (cs.length - 1), q)); return g; };
  const glow = (c, x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  // f 是屏幕露出来的整块范围，波形按 1280 宽算，横竖一样圆润
  const hill = (c, f, base, amp, freq, ph, col) => { const x0 = Math.floor(f.l / 20) * 20; c.beginPath(); c.moveTo(x0, f.b); for (let x = x0; x <= f.r + 20; x += 20) c.lineTo(x, base - (Math.sin(x / 1280 * freq * Math.PI + ph) * .5 + .5) * amp); c.lineTo(f.r + 20, f.b); c.closePath(); c.fillStyle = col; c.fill(); };
  const fill = (c, f, col, y0 = f.t, y1 = f.b) => { c.fillStyle = col; c.fillRect(f.l, y0, f.w, y1 - y0); };
  // 在露出来的范围里撒 n 个小东西，y0~y1 之间；out 只要舞台外的
  const strew = (f, n, y0, y1, fn, out) => { for (let i = 0; i < n; i++) { const x = f.l + (i * .7549 + .13) % 1 * f.w, y = y0 + (i * .5698 + .07) % 1 * (y1 - y0); if (!out || x < 0 || x > W || y < 0 || y > H) fn(x, y, i); } };
  const puff = (c, x, y, s, f) => { c.fillStyle = f; c.beginPath(); for (const [a, b, r] of [[-48, 8, 28], [-14, -12, 38], [28, -4, 32], [58, 12, 22]]) { c.moveTo(x + (a + r) * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, TAU); } c.fill(); rr(c, x - 72 * s, y + 6 * s, 150 * s, 30 * s, 15 * s); c.fill(); };
  const tree = (c, x, y, s, a, b) => { c.save(); c.translate(x, y); c.scale(s, s); rr(c, -9, -46, 18, 50, 7); blob(c, '#a8764f', 5); c.beginPath(); c.moveTo(-46, -62); c.bezierCurveTo(-58, -150, 58, -150, 46, -62); c.bezierCurveTo(40, -30, -40, -30, -46, -62); c.closePath(); blob(c, a, 5); c.fillStyle = b; c.beginPath(); c.ellipse(-14, -100, 15, 10, -.5, 0, TAU); c.fill(); c.restore(); };
  const house = (c, x, y, s, wall, roof, lit) => {
    c.save(); c.translate(x, y); c.scale(s, s);
    rr(c, -46, -70, 92, 74, 10); blob(c, wall, 5);
    c.beginPath(); c.moveTo(-62, -64); c.quadraticCurveTo(-4, -138, 0, -132); c.quadraticCurveTo(4, -138, 62, -64); c.closePath(); blob(c, roof, 5);
    rr(c, -34, -50, 26, 26, 6); blob(c, lit ? '#ffe28a' : '#bfe6f7', 4); rr(c, 6, -44, 28, 48, 10); blob(c, '#a8764f', 4); c.restore();
  };

  // ───────── 五幅背景（按屏幕像素各画一次，f 是露出来的整块范围） ─────────
  const flower = c => (x, y, i) => circ(c, x, y, 4 + i % 3, i % 3 ? 'rgba(255,255,255,.75)' : '#ffe27a');
  const bush = (c, x, y, s, col) => { c.save(); c.translate(x, y); c.scale(s, s); const all = () => { c.beginPath(); for (const [a, b, r] of [[-34, 0, 26], [0, -14, 34], [36, 0, 24]]) { c.moveTo(a + r, b); c.arc(a, b, r, 0, TAU); } }; c.lineWidth = 10; c.strokeStyle = INK; all(); c.stroke(); rr(c, -58, 0, 118, 26, 13); c.stroke(); c.fillStyle = col; all(); c.fill(); rr(c, -58, 0, 118, 26, 13); c.fill(); c.restore(); };
  const daisy = (c, x, y, s, q) => { c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(6, 22, 0, 40); c.strokeStyle = '#3f8f55'; c.lineWidth = 6; c.stroke(); oval(c, 13, 28, 12, 6, '#3f8f55'); for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5); oval(c, 0, -14, 10, 13, q, INK, 3.5); c.restore(); } circ(c, 0, 0, 9, '#ffb52e', INK, 3.5); c.restore(); };
  const towerBody = c => { c.beginPath(); c.moveTo(1112, 470); c.lineTo(1132, 236); c.lineTo(1208, 236); c.lineTo(1228, 470); c.closePath(); };
  function lightTower(c) { // 灯塔，位置按横版写
    towerBody(c); blob(c, '#fff3e2', 6); c.save(); c.clip(); c.fillStyle = '#ff8a63'; c.fillRect(1090, 286, 160, 44); c.fillRect(1090, 376, 160, 46); c.restore();
    towerBody(c); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
    rr(c, 1120, 224, 100, 18, 9); blob(c, '#55657a', 5); rr(c, 1140, 172, 60, 54, 8); blob(c, '#6f7f95', 5);
    c.beginPath(); c.moveTo(1128, 174); c.quadraticCurveTo(1170, 118, 1212, 174); c.closePath(); blob(c, '#ff8a63', 5);
  }
  const BG = {
    rock(c, f) {
      const d = at(0, 320), road = (x0, x1) => { // 路面：上沿往右走，下沿走回来
        c.beginPath(); c.moveTo(x0, 494 + d); c.lineTo(-20, 482 + d); c.quadraticCurveTo(640, 466 + d, 1300, 482 + d); c.lineTo(x1, 494 + d); c.lineTo(x1, 576 + d); c.lineTo(1300, 566 + d); c.quadraticCurveTo(640, 552 + d, -20, 566 + d); c.lineTo(x0, 576 + d); c.closePath();
      };
      fill(c, f, vg(c, 0, 500 + d, '#7fcdf0', '#c9ecf6', '#fff1d6'));
      const [sx, sy] = at([180, 130], [150, 230]);
      circ(c, sx, sy, 74, 'rgba(255,240,170,.4)'); circ(c, sx, sy, 50, '#ffe27a');
      for (const [x, y, k, a] of at([[420, 120, .9, .9], [960, 170, 1.1, .85], [-150, 210, 1, .85], [1420, 90, .9, .85], [700, -50, .9, .7], [180, -70, .7, .6]], [[470, 250, 1.1, .9], [120, 420, .9, .85], [600, 520, .85, .8], [250, -50, .9, .7], [780, 330, .9, .8]])) puff(c, x, y, k, `rgba(255,255,255,${a})`);
      hill(c, f, 440 + d, at(130, 190), 3, .4, '#b9e2c4'); hill(c, f, 470 + d, at(90, 120), 5, 2, '#94d19f'); hill(c, f, 480 + d, 40, 2, 1, '#7cc477');
      if (CP.tall) { house(c, 520, 762, .95, '#fff1d6', '#ff9a72'); house(c, 636, 770, .8, '#e5f2fb', '#6fb6e6'); } else { house(c, 1010, 446, .74, '#fff1d6', '#ff9a72'); house(c, 1104, 452, .6, '#e5f2fb', '#6fb6e6'); }
      for (const [x, y, s] of at([[70, 462, .95], [330, 446, .7], [600, 444, .62], [1210, 474, 1], [-90, 456, .75], [1370, 460, .8], [-210, 470, 1], [1490, 474, .95]], [[54, 786, 1.15], [330, 768, .9], [410, 776, .7], [-80, 780, 1.1], [716, 792, 1.1], [806, 780, .9]])) tree(c, x, y, s, '#58b06b', 'rgba(255,255,255,.3)');
      road(-520, 1800); c.fillStyle = '#efd3a2'; c.fill(); c.strokeStyle = '#c99f69'; c.lineWidth = 6; c.stroke();
      c.strokeStyle = 'rgba(190,140,85,.45)'; c.lineWidth = 7; c.lineCap = 'round';
      for (const x of [60, 210, 380, 560, 760, 930, 1100, 1220, -80, -230, 1360, 1480]) { c.beginPath(); c.moveTo(x, 508 + d + Math.abs(x) % 24); c.lineTo(x + 46, 507 + d + Math.abs(x) % 24); c.stroke(); }
      c.fillStyle = vg(c, 560 + d, H, '#7cc477', '#57a862'); c.beginPath(); c.moveTo(-500, 576 + d); c.lineTo(0, 566 + d); c.quadraticCurveTo(640, 552 + d, 1280, 566 + d); c.lineTo(1780, 576 + d); c.lineTo(1780, f.b); c.lineTo(-500, f.b); c.fill();
      const dab = flower(c);
      if (CP.tall) { strew(f, 70, 912, f.b, dab); for (const [x, y, k, q] of [[70, 1010, 1, '#ff9f8a'], [668, 950, .9, '#ffd166'], [214, 1120, 1.2, '#ffffff'], [640, 1150, 1.25, '#ff9f8a'], [420, 1236, 1.35, '#ffd166'], [120, 1270, 1.2, '#8fc4ee'], [560, 1350, 1.3, '#ffffff']]) daisy(c, x, y, k, q); bush(c, 30, 1180, 1.3, '#4fa866'); bush(c, 690, 1290, 1.4, '#4fa866'); bush(c, 260, 1370, 1.2, '#4fa866'); }
      else { for (let i = 0; i < 26; i++) dab((i * 197 + 30) % W, 586 + i * 53 % 120, i); strew(f, 60, 590, f.b, dab, true); }
    },
    wind(c, f) {
      const d = at(0, 455), shore = dy => { const x0 = Math.floor(f.l / 20) * 20; c.beginPath(); c.moveTo(x0, f.b); for (let x = x0; x <= f.r + 20; x += 20) c.lineTo(x, 480 + d + dy + Math.sin(x / 90) * 8); c.lineTo(f.r + 20, f.b); c.closePath(); };
      fill(c, f, vg(c, 0, 430 + d, '#6fc8ee', '#bfe9f5', '#fff0cf'));
      fill(c, f, vg(c, 384 + d, 480 + d, '#4dbfd2', '#8fe0dc'), 392 + d, 510 + d);
      const ix = at(930, 470); c.beginPath(); c.moveTo(ix, 396 + d); c.quadraticCurveTo(ix + 160, 296 + d, ix + 360, 396 + d); c.closePath(); blob(c, '#8fd3a0', 5);
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = -4; i < 16; i++) { const x = i * 113 + 20, y = 414 + d + (i + 4) * 29 % 46; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 18, y - 8, x + 40, y); c.stroke(); }
      shore(0); c.fillStyle = '#fff'; c.fill(); shore(13); c.fillStyle = vg(c, 480 + d, H, '#ffe9b8', '#f3c987'); c.fill();
      const sand = (x, y) => circ(c, x, y, 3, 'rgba(200,146,80,.35)');
      if (CP.tall) {
        strew(f, 80, 990, f.b, sand);
        for (const [x, y, r, q] of [[96, 1190, 30, '#ff9f8a'], [612, 1230, 34, '#ffc65c'], [350, 1330, 28, '#ff9f8a']]) { c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10, R = i % 2 ? r * .55 : r * 1.15; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); blob(c, q, 5); c.restore(); } // 海星
        for (const [x, y, k] of [[250, 1240, 1], [470, 1160, .85]]) { c.save(); c.translate(x, y); c.scale(k, k); c.beginPath(); c.moveTo(-10, 18); c.lineTo(-32, -8); c.quadraticCurveTo(0, -44, 32, -8); c.lineTo(10, 18); c.closePath(); blob(c, '#fff3e2', 5); c.lineWidth = 3.5; c.strokeStyle = 'rgba(200,146,80,.7)'; c.beginPath(); for (const a of [-14, 0, 14]) { c.moveTo(a * .3, 12); c.lineTo(a, -18); } c.stroke(); c.restore(); } // 贝壳
      } else { for (let i = 0; i < 34; i++) sand((i * 263 + 40) % W, 520 + i * 71 % 180); strew(f, 60, 520, f.b, sand, true); }
    },
    dark(c, f) {
      const d = at(0, 240), [mx, my] = at([160, 120], [150, 240]);
      fill(c, f, vg(c, 0, 440 + d, '#26376f', '#4a63a6', '#8d8fc8'));
      circ(c, mx, my, 62, 'rgba(255,244,190,.18)'); circ(c, mx, my, 40, '#fff0b8');
      const dot = (x, y, i) => circ(c, x, y, 1.4 + i % 3 * .7, 'rgba(255,250,220,.75)');
      if (CP.tall) strew(f, 90, f.t, 560, dot); else { for (let i = 0; i < 60; i++) dot((i * 313 + 40) % W, (i * 97) % 340, i); strew(f, 70, f.t, 340, dot, true); }
      if (CP.tall) { puff(c, 430, 210, 1.1, 'rgba(190,200,240,.35)'); puff(c, 260, 420, .8, 'rgba(190,200,240,.3)'); } else { puff(c, 520, 120, 1, 'rgba(190,200,240,.35)'); puff(c, 930, 80, .8, 'rgba(190,200,240,.3)'); }
      fill(c, f, vg(c, 420 + d, H, '#4f86bf', '#28518f'), 420 + d);
      // 灯塔与小码头
      c.save(); c.translate(at(0, -586), d);
      c.beginPath(); c.moveTo(1010, 560); c.quadraticCurveTo(1060, 450, 1160, 452); c.lineTo(1300, 456); c.lineTo(1800, 470); c.lineTo(1800, 580); c.closePath(); blob(c, '#7b9a86', 6);
      lightTower(c); c.restore();
    },
    grey(c, f) {
      const d = at(0, 350);
      fill(c, f, vg(c, 0, 500 + d, '#86d0f2', '#cdeef8', '#fff3da'));
      for (const [x, y, k] of at([[1000, 90, .8], [250, 110, .9], [-130, 180, .9], [1420, 150, .9], [620, -60, .9]], [[180, 200, .95], [520, 270, .8], [360, -40, .9], [-60, 330, .8], [790, 180, .8]])) puff(c, x, y, k, 'rgba(255,255,255,.8)');
      hill(c, f, 490 + d, at(110, 180), 4, 1.2, '#c3e6c0'); hill(c, f, 500 + d, at(60, 90), 3, 3, '#9dd69a');
      c.fillStyle = vg(c, 480 + d, H, '#83cc7c', '#5bad68'); c.beginPath(); c.moveTo(-500, 522 + d); c.lineTo(0, 502 + d); c.quadraticCurveTo(W / 2, 462 + d, W, 502 + d); c.lineTo(W + 500, 522 + d); c.lineTo(W + 500, f.b); c.lineTo(-500, f.b); c.fill();
      if (CP.tall) { // 小河弯弯流到屏幕底
        c.beginPath(); c.moveTo(396, 834); c.bezierCurveTo(560, 890, 300, 960, 430, 1080); c.bezierCurveTo(500, 1160, 470, 1260, 380, f.b); c.lineTo(660, f.b); c.bezierCurveTo(720, 1240, 660, 1130, 600, 1070); c.bezierCurveTo(440, 940, 660, 890, 470, 832); c.closePath(); c.fillStyle = '#8fdaf0'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 6; c.stroke();
        strew(f, 50, 900, f.b, (x, y, i) => { if (x < 290 || x > 700) flower(c)(x, y, i); });
        house(c, 280, 872, .9, '#fff1d6', '#ff9a72'); house(c, 604, 876, 1, '#eaf6e4', '#ffc65c');
        tree(c, 40, 876, 1, '#58b06b', 'rgba(255,255,255,.3)'); tree(c, 694, 884, 1.05, '#4fa866', 'rgba(255,255,255,.3)'); tree(c, -84, 890, 1.1, '#4fa866', 'rgba(255,255,255,.3)'); tree(c, 800, 880, .9, '#58b06b', 'rgba(255,255,255,.3)');
        for (const [x, y, k, q] of [[250, 1010, 1, '#ff9f8a'], [70, 1110, 1.2, '#ffd166'], [286, 1180, 1.3, '#ffffff'], [150, 1290, 1.3, '#8fc4ee'], [690, 990, 1, '#ffd166']]) daisy(c, x, y, k, q); bush(c, 40, 1230, 1.3, '#4fa866'); bush(c, 250, 1370, 1.2, '#4fa866');
        return;
      }
      c.beginPath(); c.moveTo(560, 486); c.bezierCurveTo(700, 520, 520, 560, 640, 720); c.quadraticCurveTo(685, 780, 710, f.b + 60); c.lineTo(990, f.b + 60); c.quadraticCurveTo(927, 780, 860, 720); c.bezierCurveTo(680, 560, 790, 520, 640, 484); c.closePath(); c.fillStyle = '#8fdaf0'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 6; c.stroke();
      house(c, 470, 512, .8, '#fff1d6', '#ff9a72'); house(c, 800, 510, .72, '#ffe9ee', '#6fb6e6'); house(c, 905, 518, .86, '#eaf6e4', '#ffc65c'); house(c, 1430, 526, .84, '#fff1d6', '#6fb6e6');
      tree(c, 360, 516, .8, '#58b06b', 'rgba(255,255,255,.3)'); tree(c, 1015, 524, 1, '#4fa866', 'rgba(255,255,255,.3)');
      tree(c, -76, 526, 1, '#4fa866', 'rgba(255,255,255,.3)'); tree(c, -190, 530, .8, '#58b06b', 'rgba(255,255,255,.3)'); tree(c, 1348, 530, .9, '#58b06b', 'rgba(255,255,255,.3)');
    },
    night(c, f) {
      fill(c, f, vg(c, 0, at(560, 880), '#1d2a5e', '#3d4a94', '#7b6fb8', '#e8a39a'));
      const dot = (x, y, i) => circ(c, x, y, 1.2 + i % 4 * .6, 'rgba(255,250,220,.8)');
      if (CP.tall) strew(f, 130, f.t, 680, dot); else { for (let i = 0; i < 90; i++) dot((i * 337 + 20) % W, (i * 89) % 400, i); strew(f, 110, f.t, 400, dot, true); }
      hill(c, f, at(560, 860), at(120, 150), 4, .6, '#4b4a8c');
    }
  };
  function nightHill(c, f) { // 单独一层，托举时往下移
    const b = f.b + 60, dy = at(0, 300), mid = at(640, 360);
    c.beginPath(); c.moveTo(-500, b); c.lineTo(-500, 640 + dy); c.lineTo(mid - 650, 596 + dy); c.quadraticCurveTo(mid, 500 + dy, mid + 650, 596 + dy); c.lineTo(1780, 640 + dy); c.lineTo(1780, b); c.closePath(); blob(c, vg(c, 530 + dy, H + 40, '#5d9a7a', '#3a6f68'), 6);
    for (const [x, y, s, i] of at([[52, 604, .8, 0], [1230, 606, .8, 1], [-110, 616, .8, 1], [1400, 616, .8, 0]], [[84, 880, .95, 0], [636, 880, .95, 1], [-76, 896, .95, 1], [800, 896, .95, 0]])) house(c, x, y, s, '#fff1d6', i ? '#6fb6e6' : '#ff9a72', true);
  }

  const res = (c, id, x, y, s, o) => CP.art.resident(c, id, x, y, s, Object.assign({ talk: CP.speaking === id }, o));

  // ───────── 四种能力的演出 ─────────
  function beam(c, x, y, tx, ty, r, a) {
    const n = Math.atan2(ty - y, tx - x) + Math.PI / 2, dx = Math.cos(n), dy = Math.sin(n);
    const g = c.createLinearGradient(x, y, tx, ty); g.addColorStop(0, `rgba(255,246,190,${.85 * a})`); g.addColorStop(1, `rgba(255,246,190,${.28 * a})`);
    c.beginPath(); c.moveTo(x + dx * 9, y + dy * 9); c.lineTo(tx + dx * r, ty + dy * r); c.arc(tx, ty, r, n, n + Math.PI, true); c.lineTo(x - dx * 9, y - dy * 9); c.closePath(); c.fillStyle = g; c.fill();
  }
  function gust(c, x0, x1, y, t, a) {
    if (a <= .02) return;
    c.save(); c.lineCap = 'round'; c.strokeStyle = '#fff';
    for (let i = 0; i < 9; i++) {
      const p = (t * 1.5 + i * .37) % 1, len = 110 + i % 3 * 40, x = lerp(x0, x1, p), yy = y + (i - 4) * 26 * (.45 + p * .75);
      c.globalAlpha = a * Math.sin(p * Math.PI); c.lineWidth = 6 + i % 3 * 3;
      c.beginPath(); c.moveTo(x - len, yy); c.quadraticCurveTo(x - len / 2, yy - 16, x, yy);
      if (i % 3 === 1) c.arc(x, yy - 17, 17, Math.PI / 2, -Math.PI * .9, true);
      c.stroke();
    }
    c.restore();
  }
  function hook(c, x, y, len, sw) {
    c.save(); c.translate(x, y); c.rotate(sw); c.lineCap = c.lineJoin = 'round';
    for (const [w, q] of [[9, INK], [4, '#ffd88a']]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, len); c.strokeStyle = q; c.lineWidth = w; c.stroke(); }
    circ(c, 0, len, 9, '#ffcf45', INK, 4);
    for (const [w, q] of [[15, INK], [7, '#d8e1ea']]) { c.beginPath(); c.moveTo(0, len + 9); c.lineTo(0, len + 20); c.arc(-9, len + 28, 13, -.6, Math.PI * .95); c.strokeStyle = q; c.lineWidth = w; c.stroke(); }
    c.restore();
  }

  // ───────── 道具 ─────────
  function boulder(c, x, y, s, awake, t, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
    c.beginPath(); c.moveTo(-104, 40); c.bezierCurveTo(-122, -20, -76, -92, -16, -90); c.bezierCurveTo(50, -96, 112, -44, 106, 26); c.bezierCurveTo(104, 74, 58, 84, 0, 84); c.bezierCurveTo(-60, 84, -96, 82, -104, 40); c.closePath();
    blob(c, vg(c, -90, 84, '#cbd2dc', '#98a3b5'), 6 / s);
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-44, -54, 24, 12, -.6, 0, TAU); c.fill();
    c.fillStyle = 'rgba(90,100,120,.25)'; for (const [a, b, r] of [[66, -30, 10], [-76, 34, 9], [62, 48, 13]]) { c.beginPath(); c.ellipse(a, b, r * 1.3, r, 0, 0, TAU); c.fill(); }
    c.fillStyle = '#86cf7a'; c.beginPath(); c.moveTo(-30, -89); c.bezierCurveTo(0, -112, 50, -92, 62, -70); c.bezierCurveTo(44, -62, 34, -76, 20, -70); c.bezierCurveTo(4, -64, -10, -76, -30, -89); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round';
    for (const k of [-1, 1]) { c.beginPath(); if (awake) { c.fillStyle = INK; c.arc(k * 26, -6, 7, 0, TAU); c.fill(); } else { c.arc(k * 26, -10, 10, .15 * Math.PI, .85 * Math.PI); c.stroke(); } }
    c.beginPath(); if (awake) c.arc(0, 12, 10, .1 * Math.PI, .9 * Math.PI); else c.arc(0, 18, 4 + Math.sin(t * 2) * 2, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(255,130,120,.4)'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * 48, 12, 11, 7, 0, 0, TAU); c.fill(); }
    c.restore();
  }
  function log(c, x, y, awake, t) {
    c.save(); c.translate(x, y);
    rr(c, -134, -50, 256, 104, 48); blob(c, vg(c, -50, 54, '#d59c66', '#a86f43'), 6);
    c.strokeStyle = 'rgba(100,58,30,.4)'; c.lineWidth = 6; c.lineCap = 'round'; for (const [a, b, l] of [[-96, -24, 70], [-20, 34, 62], [-104, 24, 40], [0, -32, 40]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(a + l, b); c.stroke(); }
    oval(c, 104, 2, 36, 52, '#f3d3a0', INK, 6); oval(c, 104, 2, 22, 34, null, '#cf9a62', 5); oval(c, 104, 2, 9, 15, null, '#cf9a62', 5);
    c.beginPath(); c.moveTo(-84, -48); c.quadraticCurveTo(-92, -86, -62, -90); c.lineTo(-52, -50); c.closePath(); blob(c, '#c98f5a', 5); oval(c, -54, -92, 17, 11, '#7cc477', INK, 4);
    c.strokeStyle = INK; for (const k of [-1, 1]) { c.beginPath(); if (awake) { c.fillStyle = INK; c.arc(-20 + k * 22, -4, 7, 0, TAU); c.fill(); } else { c.arc(-20 + k * 22, -8, 9, .15 * Math.PI, .85 * Math.PI); c.stroke(); } }
    c.beginPath(); if (awake) c.arc(-20, 10, 9, .1 * Math.PI, .9 * Math.PI); else c.arc(-20, 16, 4 + Math.sin(t * 2) * 2, 0, TAU); c.stroke(); c.restore();
  }
  function load(c, v, x, y, awake, t, held) { // 三种挡路的东西
    if (v === 2) log(c, x, y + 24, awake, t);
    else if (v === 1) { boulder(c, x - 62, y + 38, .56, awake, t, 0); boulder(c, x + 64, y + 40, .54, awake, t + 1, 0); boulder(c, x, y - 40, .56, awake, t + 2, 0); }
    else boulder(c, x, y, 1, awake, t, 0);
    if (held) { // 吊带
      c.save(); c.lineCap = c.lineJoin = 'round'; const b = v === 2 ? [100, 80, 24] : [98, 88, 10];
      for (const [w, q] of [[13, INK], [6, '#ffcf45']]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(x, y - 128); c.lineTo(x - b[0] * .72, y - b[2]); c.quadraticCurveTo(x - b[0] * .6, y + b[1], x - 26, y + b[1]); c.moveTo(x, y - 128); c.lineTo(x + b[0] * .72, y - b[2]); c.quadraticCurveTo(x + b[0] * .6, y + b[1], x + 26, y + b[1]); c.stroke(); }
      c.restore();
    }
  }
  // 请错伙伴的笑话：墨镜、彩虹色、新发型，可以叠在一起，一直留到搬走
  const FACE = [[[0, 0, 1]], [[0, -40, .56], [-62, 38, .56], [64, 40, .54]], [[-20, 26, .86]]];
  function funny(c, v, x, y, fun, t) {
    const pop = k => { const q = clamp((fun[k] || 0) * 2.2, 0, 1); return q * (1 + Math.sin(q * Math.PI) * .35); };
    for (const [i, [fx, fy, s]] of FACE[v].entries()) {
      c.save(); c.translate(x + fx, y + fy); c.scale(s, s); c.lineCap = c.lineJoin = 'round';
      const p = pop('paopao'), h = pop('jifeng'), a = pop('anan');
      if (p > 0) { // 彩虹条纹，只染在身上
        c.save(); c.beginPath(); if (v === 2) rr(c, -129, -55, 228, 115, 50); else c.ellipse(0, -2, 102, 84, 0, 0, TAU); c.clip(); c.globalAlpha = .62 * Math.min(1, p);
        RAIN.forEach((q, j) => { c.strokeStyle = q; c.lineWidth = 20; c.beginPath(); for (let u = -130; u <= 130; u += 20) c.lineTo(u, -82 + j * 30 + Math.sin(u / 34 + t * 1.6) * 7); c.stroke(); }); c.restore();
        c.strokeStyle = INK; c.lineWidth = 6; for (const k of [-1, 1]) { c.beginPath(); c.fillStyle = INK; c.arc(k * 26, -6, 7, 0, TAU); c.fill(); } c.beginPath(); c.arc(0, 14, 10, .1 * Math.PI, .9 * Math.PI); c.stroke();
      }
      if (h > 0) { // 被风吹得竖起来的头发
        c.save(); c.translate(0, v === 2 ? -78 : -80); c.scale(h, h); for (let j = -2; j <= 2; j++) { const w = Math.sin(t * 5 + j) * 5; c.beginPath(); c.moveTo(j * 17 - 11, 8); c.quadraticCurveTo(j * 21 + 6, -34, j * 25 + 26 + w, -62 + Math.abs(j) * 9); c.quadraticCurveTo(j * 21 + 22, -24, j * 17 + 11, 8); c.closePath(); blob(c, i % 2 ? '#8ccf7d' : '#6cc26a', 5); } c.restore();
      }
      if (a > 0) { // 墨镜
        c.save(); c.translate(0, -8 - (1 - Math.min(1, a)) * 60); c.scale(Math.max(.01, a), Math.max(.01, a)); c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(-56, -8); c.lineTo(56, -8); c.stroke();
        for (const k of [-1, 1]) { rr(c, k * 29 - 24, -14, 48, 32, 12); blob(c, '#37476b', 5); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 5; c.beginPath(); c.moveTo(k * 29 - 11, 6); c.lineTo(k * 29 - 2, -6); c.stroke(); } c.restore();
      }
      c.restore();
    }
  }
  function cart(c, x, t, move, happy, wave) {
    const base = at(0, 320), y = 520 + base - (move ? Math.abs(Math.sin(t * 13)) * 5 : 0);
    oval(c, x, 530 + base, 104, 12, 'rgba(120,80,40,.22)');
    res(c, 'rain', x - 14, y - 34, .72, { happy, wave });
    c.save(); c.translate(x, y); c.lineCap = c.lineJoin = 'round';
    CP.art.star(c, 56, -78, 24, { glow: happy ? 1 : .3 });
    c.beginPath(); c.moveTo(-90, -62); c.lineTo(90, -62); c.lineTo(74, -8); c.lineTo(-74, -8); c.closePath(); blob(c, '#ff9d6b', 6);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 7; c.beginPath(); c.moveTo(-70, -46); c.lineTo(66, -46); c.stroke();
    for (const k of [-1, 1]) { c.save(); c.translate(k * 48, -6); c.rotate(move ? t * 9 : 0); circ(c, 0, 0, 24, '#ffe3a1', INK, 6); c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(Math.cos(i * TAU / 6) * 19, Math.sin(i * TAU / 6) * 19); c.lineTo(-Math.cos(i * TAU / 6) * 19, -Math.sin(i * TAU / 6) * 19); } c.strokeStyle = '#a8764f'; c.lineWidth = 4; c.stroke(); circ(c, 0, 0, 6, INK); c.restore(); }
    c.restore();
  }
  function washing(c, t, up, wind) { // 晾衣绳：淋湿时耷拉着，出太阳后飘起来
    c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK;
    for (const x of [720, 1080]) { c.lineWidth = 15; c.beginPath(); c.moveTo(x, 540); c.lineTo(x, 372); c.stroke(); c.lineWidth = 7; c.strokeStyle = '#e0a56c'; c.stroke(); c.strokeStyle = INK; }
    c.lineWidth = 5; c.beginPath(); c.moveTo(720, 384); c.quadraticCurveTo(900, 410, 1080, 384); c.stroke();
    [['#ffd166', 0], ['#7cc4ff', 1], ['#ff9f8a', 0]].forEach(([q, k], i) => {
      c.save(); c.translate(800 + i * 100, 396 + (i === 1 ? 2 : -2)); c.transform(1, 0, -Math.sin(t * (4 + wind * 8) + i) * (.08 + wind * .3) * up - wind * .3, .8 + up * .25, 0, 0);
      c.beginPath(); if (k) { c.moveTo(-26, 0); c.lineTo(26, 0); c.lineTo(30, 78); c.lineTo(4, 78); c.lineTo(0, 36); c.lineTo(-4, 78); c.lineTo(-30, 78); } else { c.moveTo(-22, 0); c.lineTo(22, 0); c.lineTo(46, 24); c.lineTo(32, 40); c.lineTo(24, 32); c.lineTo(24, 78); c.lineTo(-24, 78); c.lineTo(-24, 32); c.lineTo(-32, 40); c.lineTo(-46, 24); } c.closePath(); blob(c, q, 5); c.restore();
    });
    c.restore();
  }
  function parasol(c, t, up) { // 沙滩伞和小桶：出太阳后撑开
    oval(c, 910, 545, 130, 15, 'rgba(180,120,60,.22)');
    c.save(); c.translate(900, 545); c.rotate(.08); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 15; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -180); c.stroke(); c.strokeStyle = '#fff3e2'; c.lineWidth = 7; c.stroke();
    const w = lerp(26, 134, up), h = lerp(112, 74, up); c.translate(0, -186 + (1 - up) * 8);
    for (let i = 0; i < 4; i++) { const a = -w + i * w / 2; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(a, h * .2, a, h); c.quadraticCurveTo(a + w / 4, h - 14 * up, a + w / 2, h); c.quadraticCurveTo(a + w / 2, h * .2, 0, 0); c.closePath(); blob(c, i % 2 ? '#fff6e6' : '#ff9270', 5); }
    circ(c, 0, -3, 8, '#ffcf45', INK, 4); c.restore();
    c.save(); c.translate(1060, 542); c.beginPath(); c.moveTo(-32, -48); c.lineTo(32, -48); c.lineTo(24, 0); c.lineTo(-24, 0); c.closePath(); blob(c, '#6fc3ee', 5); c.beginPath(); c.arc(0, -48, 28, Math.PI, 0); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.restore();
  }
  function boat(c, v, x, y, t, happy) {
    const r = Math.sin(t * 1.6) * .05;
    c.save(); c.translate(x, y + Math.sin(t * 1.9) * 5); c.rotate(r); c.lineCap = c.lineJoin = 'round';
    if (v === 2) { // 浮冰
      res(c, 'hoist', 0, -6, .62, { happy, wave: true });
      c.beginPath(); c.moveTo(-88, -10); c.lineTo(-50, -22); c.lineTo(58, -20); c.lineTo(90, -6); c.lineTo(66, 30); c.lineTo(-64, 30); c.closePath(); blob(c, vg(c, -20, 30, '#ffffff', '#a8daf0'), 6);
    } else if (v === 1) { // 圆木盆
      res(c, 'hoist', 0, 2, .62, { happy, wave: true });
      c.beginPath(); c.moveTo(-78, -32); c.quadraticCurveTo(0, -16, 78, -32); c.lineTo(60, 34); c.quadraticCurveTo(0, 46, -60, 34); c.closePath(); blob(c, '#e6ae6d', 6); c.strokeStyle = '#8a9bb0'; c.lineWidth = 9; c.beginPath(); c.moveTo(-70, 0); c.quadraticCurveTo(0, 14, 70, 0); c.stroke();
    } else {
      c.strokeStyle = INK; c.lineWidth = 12; c.beginPath(); c.moveTo(40, -20); c.lineTo(40, -160); c.stroke(); c.lineWidth = 5; c.strokeStyle = '#e0a56c'; c.stroke();
      c.beginPath(); c.moveTo(48, -156); c.quadraticCurveTo(112, -96, 104, -44); c.lineTo(48, -44); c.closePath(); blob(c, '#fff3d0', 5);
      res(c, 'hoist', -26, -4, .6, { happy, wave: true });
      c.beginPath(); c.moveTo(-98, -34); c.lineTo(104, -34); c.quadraticCurveTo(88, 34, 48, 36); c.lineTo(-54, 36); c.quadraticCurveTo(-90, 30, -98, -34); c.closePath(); blob(c, '#ff8f66', 6); c.strokeStyle = '#fff3e2'; c.lineWidth = 9; c.beginPath(); c.moveTo(-82, -12); c.lineTo(86, -12); c.stroke();
    }
    c.restore();
    c.save(); c.strokeStyle = 'rgba(225,245,255,.75)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (const k of [-1, 1]) { c.moveTo(x + k * 60, y + 40); c.quadraticCurveTo(x + k * 90, y + 32, x + k * 124, y + 40); } c.stroke(); c.restore();
  }
  function lifebuoy(c, x, y, r) {
    c.save(); c.translate(x, y); c.scale(1, .62);
    circ(c, 0, 0, r, null, INK, r * .72); circ(c, 0, 0, r, null, '#fff', r * .48);
    c.strokeStyle = '#ff6b3d'; c.lineWidth = r * .48; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, r, i * TAU / 4 + .4, i * TAU / 4 + 1.17); c.stroke(); } c.restore();
  }
  function lamp(c, x, y, k, t) { // 大星星灯：k 为亮度
    c.save(); c.translate(x, y);
    if (k > 0) {
      c.save(); c.globalAlpha = k * .55; c.rotate(t * .16); c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, R = 250 + 190 * k + (i % 2) * 50; c.moveTo(0, 0); c.arc(0, 0, R, a - .075, a + .075); c.lineTo(0, 0); }
      const g = c.createRadialGradient(0, 0, 60, 0, 0, 440); g.addColorStop(0, 'rgba(255,240,160,.8)'); g.addColorStop(1, 'rgba(255,240,160,0)'); c.fillStyle = g; c.fill(); c.restore();
      glow(c, 0, 0, 180 + 170 * k, '255,236,150', .8 * k);
    }
    c.lineCap = c.lineJoin = 'round';
    circ(c, 0, -122, 17, null, INK, 15); circ(c, 0, -122, 17, null, '#ffcf45', 7);
    circ(c, 0, 0, 112, null, INK, 24); circ(c, 0, 0, 112, null, '#f0b545', 13);
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + .3; circ(c, Math.cos(a) * 112, Math.sin(a) * 112, 6.5, k > (i + .5) / 10 ? '#fffbe0' : '#b98a3a', INK, 3); }
    circ(c, 0, 0, 100, `rgba(255,248,205,${.16 + k * .4})`);
    CP.art.star(c, 0, 4, 88, { color: '#a9b3c6' });
    if (k > 0) { c.globalAlpha = Math.min(1, k * 1.15); CP.art.star(c, 0, 4, 88 * (1 + Math.sin(t * 4) * .02 * k), { color: '#ffd84f', face: true, happy: k > .9 }); }
    c.restore();
  }

  mission('team', {
    name: '一起出动', by: ['anan', 'paopao', 'dali', 'jifeng'], host: 'boss', ground: 'stars', color: '#6b6fcf', music: 'party', tall: true,
    thanks: ['嗬嗬嗬，四架一起上，什么都难不倒你们！']
  }, g => {
    const need = [4, 5, 6][g.level], glowAt = [5, 7, 9][g.level];
    const kinds = g.level === 2 ? 3 : g.level === 1 || g.times > 0 ? 2 : 1; // 每个难题有几种画面
    let order = shuffle(Object.keys(HERO));
    if (order[0] === lastFirst) order.push(order.shift());
    lastFirst = order[0];
    const list = order.map(k => ({ k, hero: HERO[k], v: Math.floor(Math.random() * kinds), fun: {}, p: 0, ct: 0, out: false }));

    // 横版、竖版各一套位置
    const PX = at({ anan: 370, paopao: 550, dali: 730, jifeng: 910 }, { anan: 111, paopao: 277, dali: 443, jifeng: 609 }), PY = at(634, 1184), PR = at(66, 70), PICK = at(90, 86); // 底部头像
    const FORM = at({ anan: [-196, 118], paopao: [-392, -30], dali: [196, 118], jifeng: [392, -30] }, { anan: [-186, 214], paopao: [-214, -186], dali: [186, 214], jifeng: [214, -186] }); // 托星星时的队形
    const CX = W / 2, OUT = W + 280 + CP.view.mx, IN = 200 + CP.view.mx;
    const ROCK = at({ x: 740, y: 440, to: 1070, cart: 300, drive: 460, top: 210, dy: 0, set: 0 }, { x: 440, y: 760, to: 500, cart: 128, drive: 420, top: 500, dy: 320, set: 250 }); // set：放下时再往下多少（竖版放到路边草地上）
    const SUN = at([730, 190], [470, 380]), BOAT = at([900, 476], [430, 960]), TOW = at([80, 20], [40, 40]), TOWER = at([1170, 200], [584, 440]);

    // 四架直升机：平滑飞向目标点
    const crew = {};
    IDS.forEach((id, i) => { crew[id] = { id, x: -200 - CP.view.mx - i * 230, y: 170 + (i % 2) * 120, tx: -200 - CP.view.mx - i * 230, ty: 170 + (i % 2) * 120, vx: 0, sp: 3.6, morph: 0, sup: 0, on: 0, shake: 0, happy: true }; });

    let st = 'intro', tm = 0, idx = 0, goal = 0, prog = 0, rest = 0, kick = 0, askT = 0, poke = 0, tray = 0, slide = 0, ahead = '';
    let trial = null, wrongs = 0, picked = '', tried = {}, px = 0, swipe = 0, sawT = 0, warmed = 0, hits = 0;
    let mi = 0, lift = 0, liftGoal = 0, litT = 0, shot = 0;
    const smoke = [], works = [];
    const cur = () => list[idx];
    const set = s => { st = s; tm = 0; };
    const doing = () => st === 'work' || st === 'cheer';

    const bg = (c, k) => CP.backdrop(c, 'team:' + k, BG[k]); // ahead：等着提前画好的下一幅

    // 彩虹的三种走法：一道大弧、波浪、两座小拱
    // 竖版：高高的一道弧、从下往上弯的 S 形滑道、两座高拱
    const SL = [270, Math.PI * 130, 220, Math.PI * 130, 270], SUM = SL.reduce((a, b) => a + b);
    function snake(u) {
      let l = clamp(u, 0, 1) * SUM, i = 0; while (i < 4 && l > SL[i]) l -= SL[i++];
      if (i === 0) return { x: 200 + l, y: 800 };
      if (i === 1) { const a = l / 130; return { x: 470 + Math.sin(a) * 130, y: 670 + Math.cos(a) * 130 }; }
      if (i === 2) return { x: 470 - l, y: 540 };
      if (i === 3) { const a = l / 130; return { x: 250 - Math.sin(a) * 130, y: 410 + Math.cos(a) * 130 }; }
      return { x: 250 + l, y: 280 };
    }
    function path(v, u) {
      if (CP.tall) {
        if (v === 1) return snake(u);
        if (v === 2) { const h = u < .5 ? u * 2 : u * 2 - 1, a = Math.PI * (1 - h); return { x: (u < .5 ? 216 : 504) + Math.cos(a) * 144, y: 790 - Math.sin(a) * 300 }; }
        const a = Math.PI * (1 - u); return { x: 360 + Math.cos(a) * 252, y: 800 - Math.sin(a) * 440 };
      }
      if (v === 1) return { x: 130 + u * 940, y: 270 - Math.sin(u * TAU * 1.25) * 88 };
      if (v === 2) { const h = u < .5 ? u * 2 : u * 2 - 1, a = Math.PI * (1 - h); return { x: (u < .5 ? 360 : 850) + Math.cos(a) * 245, y: 420 - Math.sin(a) * 240 }; }
      const a = Math.PI * (1 - u); return { x: 610 + Math.cos(a) * 470, y: 446 - Math.sin(a) * 296 };
    }
    const RIB = {}; // 每种走法预先取点和法线
    function rib(v) {
      return RIB[v] || (RIB[v] = Array.from({ length: 81 }, (_, i) => {
        const u = i / 80, a = path(v, Math.max(0, u - .004)), b = path(v, Math.min(1, u + .004)), d = Math.hypot(b.x - a.x, b.y - a.y) || 1, p = path(v, u);
        return { x: p.x, y: p.y, nx: (b.y - a.y) / d, ny: -(b.x - a.x) / d, a: Math.atan2(b.y - a.y, b.x - a.x) };
      }));
    }
    function ribbon(c, v, u, colors, w) {
      const R = rib(v), end = Math.floor(u * 80), n = colors.length; if (end < 1) return;
      c.save(); c.lineCap = 'butt'; c.lineJoin = 'round';
      const run = off => { c.beginPath(); R.forEach((p, i) => { if (i > end) return; const x = p.x + p.nx * off, y = p.y + p.ny * off; i ? c.lineTo(x, y) : c.moveTo(x, y); }); };
      run(0); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = w * n + 12; c.stroke();
      colors.forEach((q, i) => { run(((n - 1) / 2 - i) * w); c.strokeStyle = q; c.lineWidth = w + 1; c.stroke(); });
      c.restore();
    }

    // 每个难题：直升机站位、手势位置
    const lampAt = e => { // 探照灯照到哪里；竖版先扫到右边，再弯回来找到小船
      const k = ease(seg(e, 0, .62)), q = 1 - k;
      return CP.tall ? { x: q * q * 170 + 2 * q * k * 800 + k * k * BOAT[0], y: q * q * 770 + 2 * q * k * 790 + k * k * (BOAT[1] - 16) } : { x: lerp(430, 900, k), y: 460 };
    };
    function spot(s) {
      const e = s.p, q = s.ct;
      if (s.k === 'rock') return q <= 0 ? { x: ROCK.x, y: ROCK.top - 42 * e } : q < 1.5 ? { x: ROCK.to, y: ROCK.top - 42 + at(42, 200) * ease(seg(q, .9, 1.4)) } : { x: OUT - 60, y: at(60, 200) };
      if (s.k === 'wind') return { x: at(240, 162) + kick * 26, y: at(250, 660) - kick * at(0, 14) };
      if (s.k === 'dark') return CP.tall ? { x: lerp(150, 230, ease(seg(e, 0, .62))) + 118 * ease(seg(e, .62, .85)) + (q > 0 ? 60 * seg(q, 0, 1.2) : 0), y: lerp(430, 590, ease(seg(e, .3, .85))) } : { x: lerp(210, 640, ease(seg(e, 0, .62))) + 130 * ease(seg(e, .62, .85)) + (q > 0 ? 130 * seg(q, 0, 1.2) : 0), y: 190 };
      const p = path(s.v, e); return { x: p.x, y: p.y };
    }
    const focus = s => s.k === 'rock' ? { x: ROCK.x, y: ROCK.y } : s.k === 'wind' ? { x: SUN[0], y: SUN[1] + 20 } : s.k === 'dark' ? lampAt(s.p) : path(s.v, clamp(s.p + .04, 0, 1));

    function choose(id) {
      const s = cur(), h = crew[id];
      picked = id; crew[id].on = 1; poke = 0;
      if (trial && trial.id !== id) leave(crew[trial.id]);
      trial = null;
      h.x = PX[id]; h.y = PY + 26; h.vx = 0; h.happy = true; h.sp = 4.4; h.shake = 0; h.out = false;
      burst(PX[id], PY - 40, TINT[id], 12);
      if (id === s.hero) {
        const p = spot(s); h.tx = p.x; h.ty = p.y; h.sp = s.k === 'grey' ? 5 : 4.4;
        sfx('good'); sfx('whoosh'); g.say('team.' + s.k + '.go'); goal = prog = 0; rest = 0; hits = 0; set('go');
      } else {
        h.tx = at(330, 190); h.ty = at(220, 470); trial = { id, t: 0, said: false }; tried[id] = true; wrongs++; sfx('whoosh');
        if (s.wrong) g.miss(); // 头一次选错多半是想看看会怎样，不算不顺
        s.wrong = true;
      }
    }
    function leave(h, up) { h.out = true; h.tx = OUT; h.ty = up ? at(40, 180) : at(120, 330); h.sp = 2.6; h.shake = 0; }

    // 推进：d 为 0..1 的进度
    function push(d, x, y, loud) {
      if (st !== 'work' || goal >= 1) return;
      goal = Math.min(1, goal + d); rest = 0;
      if (!loud) return;
      kick = 1; hits++;
      const s = cur(), f = focus(s);
      sfx(s.k === 'rock' ? 'hoist' : s.k === 'wind' ? 'whoosh' : s.k === 'grey' ? 'splash' : 'star');
      burst(x, y, '#ffffff', 5); burst(f.x, f.y, s.k === 'rock' ? '#e2c08c' : s.k === 'grey' ? pick(RAIN) : '#fff3b0', 8);
    }
    function solved() {
      const s = cur(), f = focus(s);
      s.ct = .001; set('cheer'); crew[s.hero].happy = true;
      sfx('good'); burst(f.x, f.y, '#ffd84d', 22); burst(f.x, f.y, TINT[s.hero], 14);
      g.say('team.' + s.k + '.yes');
      if (idx < 3) g.turn();
      ahead = idx < 3 ? list[idx + 1].k : 'night'; // 提前画好下一幅
    }
    function nextSup() {
      const id = ['anan', 'paopao', 'dali', 'jifeng'][mi++], h = crew[id];
      h.go = .001; sfx('transform'); g.say('team.' + id + '.sup'); burst(h.x, h.y, TINT[id], 20); sawT = 0;
    }

    function tick(dt) {
      tm += dt; kick = Math.max(0, kick - dt * 2.6); sawT += dt;
      if (warmed < 4 && g.t > .25 + warmed * .45) { const id = IDS[warmed++]; CP.hero.warm(id); if (CP.audio.loadVoice) Promise.resolve(CP.audio.loadVoice(id)).catch(() => {}); }
      const s = cur();
      if (s) for (const k in s.fun) s.fun[k] += dt;
      tray = clamp(tray + (st === 'ask' ? dt : -dt) * 3, 0, 1);

      if (st === 'intro') {
        IDS.forEach((id, i) => { const h = crew[id], q = tm - i * .28; h.x = lerp(-230 - CP.view.mx, OUT, clamp(q / 2.7, 0, 1)); h.y = at(180 + (i % 2) * 130, 300 + i * 165) + Math.sin(q * 3 + i) * 16; h.tx = h.x; h.ty = h.y; h.vx = 560; });
        if (tm > (g.two ? 4.9 : 3.6)) { set('ask'); askT = 0; g.say('team.' + s.k); sfx('pop'); }
      } else if (st === 'ask') {
        askT += dt;
        if (!trial && (wrongs > 3 ? askT > glowAt + 3 : askT > 30)) { choose(s.hero); return; } // 同一个难题请错四次以上，又没去点发亮的那位，他就自己飞来；一直没请到人（比如只点难题本身），半分钟后也自己来
        if (trial) {
          const h = crew[trial.id]; trial.t += dt;
          if (trial.t > 1.9 && !trial.said) { trial.said = true; h.shake = 1; sfx('pop'); g.say(s.k === 'rock' ? 'team.rock.' + trial.id : 'team.' + trial.id + '.no'); }
          if (s.k === 'rock' && trial.t > 1.3) { if (!s.fun[trial.id]) { s.fun[trial.id] = .001; sfx('good'); burst(ROCK.x, ROCK.y - 20, TINT[trial.id], 16); } }
          if (trial.t > 4.1) { leave(h); trial = null; askT = Math.max(askT, glowAt - .5); }
        }
      } else if (st === 'go') {
        const h = crew[s.hero];
        if (tm > .7 && dist(h.x, h.y, h.tx, h.ty) < 22) { set('work'); g.wake(); }
      } else if (st === 'work') {
        rest += dt;
        if (rest > 1.6) goal = Math.min(1, goal + dt * .075); // 停下也会慢慢继续
        prog += clamp((goal - prog) * 7, 0, .62) * dt;
        if (goal >= 1 && prog > .985) prog = 1;
        s.p = prog; const q = spot(s), h = crew[s.hero];
        h.tx = q.x; h.ty = q.y; if (s.k === 'grey') { h.x = q.x; h.y = q.y; }
        if (s.k === 'grey' && goal > prog + .01) for (let i = 0; i < 2; i++) puffAt(h.x - 70, h.y + 20, -60);
        if (prog >= 1) solved();
      } else if (st === 'cheer') {
        s.ct += dt; const h = crew[s.hero], q = spot(s);
        if (s.k === 'rock') { h.sp = 3.4; if (s.ct < 1.5) { h.tx = q.x; h.ty = q.y; } else if (!h.out) { leave(h, true); sfx('drop'); burst(ROCK.to, ROCK.y + ROCK.set + 90, '#e2c08c', 16); } }
        else if (s.ct < 1.7) { h.tx = q.x; h.ty = s.k === 'grey' ? at(300, 260) : q.y; } else if (!h.out) leave(h, true);
        if (tm > (g.two ? 3.6 : 2.9)) { set('slide'); slide = 0; sfx('whoosh'); tried = {}; wrongs = 0; picked = ''; }
      } else if (st === 'slide') {
        slide = Math.min(1, slide + dt / 1.15);
        if (slide >= 1) {
          slide = 0; idx++; askT = 0; poke = 0;
          if (idx < 4) { set('ask'); g.say('team.' + cur().k); sfx('pop'); }
          else { set('gather'); g.setTurn(true); g.say('team.gather'); IDS.forEach((id, i) => { const h = crew[id]; h.out = false; h.x = i < 2 ? -IN : W + IN; h.y = at(120, 300); h.sp = 2.8; h.happy = true; h.shake = 0; }); }
        }
      } else if (st === 'gather') { if (tm > 1.7) { set('morph'); g.wake(); } }
      else if (st === 'morph') {
        if (mi < 4 && sawT > (mi ? 1.75 : 2.6)) nextSup();
        if (mi === 4 && sawT > 2.4) { set('lift'); g.wake(); rest = 0; g.say('team.lift'); }
      } else if (st === 'lift') {
        rest += dt; if (rest > 1.8) liftGoal = Math.min(1, liftGoal + dt * .085);
        lift += clamp((liftGoal - lift) * 6, 0, .34) * dt; if (liftGoal >= 1 && lift > .985) lift = 1;
        if (lift >= 1) { set('lit'); sfx('win'); sfx('star'); for (const q of ['#fff3b0', '#ffd84d', '#ff9a63']) burst(CX, lampY() - 6, q, 26); g.say('team.lit'); }
      }
      if (st === 'lit') {
        litT += dt; shot -= dt;
        if (shot <= 0) { shot = rand(.16, .34); const n = works.length; works.push({ x: CP.tall ? (n % 2 ? rand(400, 640) : rand(80, 320)) : n % 2 ? rand(740, 1180) : rand(90, 540), y: at(rand(80, 400), rand(120, 640)), t: 0, c: pick(Object.values(TINT).concat('#ff9fb0', '#fff3b0')), n: 16 + Math.floor(rand(0, 8)), r: rand(120, 200), star: Math.random() < .4, a: rand(0, 6) }); if (Math.random() < .5) sfx('pop'); }
        for (const w of works) w.t += dt;
        if (litT > 3 && !g.over) g.finish('team.end');
        while (works.length > 12) works.shift();
      }

      // 进入合体段落后的站位和变身进度
      if (['gather', 'morph', 'lift', 'lit'].includes(st)) for (const id of IDS) {
        const h = crew[id], [fx, fy] = FORM[id], k = ease(seg(litT, .3, 1.6)), y = lampY();
        h.tx = CX + fx * (1 + k * (Math.abs(fx) < 200 ? at(.3, .15) : at(.04, 0))); h.ty = y + fy + (Math.abs(fx) < 200 ? k * 46 : k * 44) + Math.sin(g.t * 2 + fx) * 5; if (st === 'lift') h.sp = 7;
        if (h.go) { h.go += dt; h.morph = clamp(h.go / 1, 0, 1); h.sup = clamp((h.go - .9) / 1.4, 0, 1); }
      }
      for (const id of IDS) {
        const h = crew[id], ox = h.x, f = 1 - Math.exp(-dt * h.sp);
        h.on = Math.max(0, h.on - dt * 2);
        if (st !== 'intro') { h.x += (h.tx - h.x) * f; h.y += (h.ty - h.y) * f; h.vx = lerp(h.vx, (h.x - ox) / Math.max(dt, .001), .2); }
      }
      for (let i = smoke.length - 1; i >= 0; i--) { const p = smoke[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t > .9) smoke.splice(i, 1); }
      if (trial && trial.id === 'paopao' && trial.t > .8 && trial.t < 1.9) puffAt(crew.paopao.x + 120, crew.paopao.y + 30, 330);
    }
    const lampY = () => at(392 - 176 * ease(lift), 640 - 190 * ease(lift));
    function puffAt(x, y, vx) { if (smoke.length < 70) smoke.push({ x: x + rand(-14, 14), y: y + rand(-16, 16), vx: vx + rand(-40, 40), vy: rand(-30, 30), t: 0, r: rand(13, 26), c: pick(RAIN) }); }

    // ───────── 画面 ─────────
    function heroDraw(c, id, s, o) {
      const h = crew[id]; if (h.x < -640 || h.x > 1930) return;
      const me = id === CP.save.hero, sh = h.shake ? Math.sin(g.t * 15) : 0;
      CP.hero.draw(c, id, h.x + sh * 13, h.y + Math.sin(g.t * 2.6 + PX[id]) * 5 * (1 - h.sup), s, Object.assign({
        morph: h.morph, sup: h.sup, happy: h.happy, tilt: clamp(h.vx * .0005, -.2, .24) * (1 - h.morph) + sh * .05,
        hat: me ? CP.save.hat : '', paint: me ? CP.save.paint : ''
      }, o));
    }
    const blow = (c, x0, y0, x1, y1, a) => { c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0)); gust(c, 40, dist(x0, y0, x1, y1) + 60, 0, g.t, a); c.restore(); }; // 斜着吹
    // 帮不上忙的那位，认真试一下
    function tryFx(c) {
      if (!trial) return;
      const h = crew[trial.id], k = seg(trial.t, .7, 1) * (1 - seg(trial.t, 1.9, 2.4)), f = focus(cur()); if (k <= 0) return;
      if (trial.id === 'anan') beam(c, h.x + 118, h.y + 40, lerp(h.x + 130, f.x, k), f.y, 70, k * .8);
      if (trial.id === 'dali') hook(c, h.x - 8, h.y + 62, 110 * k, Math.sin(g.t * 7) * .4);
      if (trial.id === 'jifeng') CP.tall ? blow(c, h.x + 60, h.y + 30, f.x + 20, f.y, k) : gust(c, h.x + 150, f.x + 120, lerp(h.y, f.y, .4), g.t, k);
    }

    const VIEW = {
      rock(c, s) {
        const h = crew.dali, act = doing() && s === cur(), q = s.ct;
        const down = ease(seg(q, .95, 1.45)), up = ease(s.p) * (q > 0 ? 1 - down : 1);
        const held = act && q < 1.5, x = s.p > 0 && q < 1.5 && act ? (s.rx = lerp(s.rx || ROCK.x, q > 0 ? h.x : ROCK.x + (h.x - ROCK.x) * .5, .3)) : q > 0 ? s.rx || ROCK.to : ROCK.x;
        const drive = ease(seg(q, .7, 2.9)), y = ROCK.y + (s.v === 1 ? 6 : 0) - up * 96 + (q > 0 ? down * ROCK.set : 0) + (kick && act && !q ? Math.sin(g.t * 46) * 4 * kick : 0);
        if (q > 0 && s.rx > 0 && q > 1.5) s.rx = lerp(s.rx, ROCK.to, .1);
        oval(c, x, ROCK.y + 88 + (q > 0 ? down * ROCK.set : 0), 118 - up * 30, 15 - up * 4, 'rgba(120,80,40,.25)');
        const show = () => {
          if (held) { c.save(); c.lineCap = 'round'; for (const [w, k] of [[10, INK], [4, '#ffd88a']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(h.x - 8, h.y + 50); c.lineTo(x, y - 126); c.stroke(); } c.restore(); }
          const jolly = Object.keys(s.fun).length > 0;
          load(c, s.v, x, y, s.p > .15 || jolly, g.t, held); if (jolly) funny(c, s.v, x, y, s.fun, g.t); if (held) circ(c, x, y - 128, 11, '#ffcf45', INK, 5);
          if (!s.p && !jolly) for (let i = 0; i < 2; i++) { const p = (g.t * .4 + i * .5) % 1; c.save(); c.globalAlpha = Math.sin(p * Math.PI) * .8; circ(c, x + 74 + p * 46, y - 74 - p * 60, 6 + p * 8, null, '#fff', 5); c.restore(); }
        };
        if (q > 0) { show(); cart(c, ROCK.cart + drive * ROCK.drive, g.t, drive > 0 && drive < 1, true, true); }
        else { cart(c, ROCK.cart, g.t, false, s.p > .3 || Object.keys(s.fun).length > 0, st === 'ask'); show(); }
      },
      wind(c, s) {
        const e = s.p, warm = ease(e), q = s.ct;
        // 太阳
        const [sx, sy] = SUN; glow(c, sx, sy, 150 + 190 * warm, '255,238,150', .35 + .45 * warm);
        c.save(); c.translate(sx, sy); c.rotate(g.t * .25); c.strokeStyle = '#ffcf45'; c.lineWidth = 13; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, r = 92 + (i % 2) * 6; c.moveTo(Math.cos(a) * 82, Math.sin(a) * 82); c.lineTo(Math.cos(a) * (r + 18 * warm), Math.sin(a) * (r + 18 * warm)); } c.stroke(); c.restore();
        circ(c, sx, sy, 68, '#ffdf6b', '#eba32f', 6); K.face(c, sx, sy, 1.35, e > .4);
        c.fillStyle = `rgba(62,78,118,${.36 * (1 - warm)})`; CP.flood(c);
        const wnd = s === cur() && st === 'work' ? kick : 0;
        c.save(); c.translate(at(0, -400), at(0, 475)); if (s.v === 1) washing(c, g.t, warm, wnd); else parasol(c, g.t, warm); c.restore();
        const shiver = e < .4 ? Math.sin(g.t * 34) * 2.5 : 0;
        res(c, 'shells', at(530, s.v === 1 ? 160 : 190) + shiver, at(548, 1030) - (q > 0 ? K.hop(g.t) : 0), at(.8, .95), { happy: e > .5, wave: q > 0 });
        // 乌云：一朵接一朵被吹走
        const set3 = s.v === 2 ? [[730, 205, 2.7, 0]] : s.v === 1 ? [[640, 190, 1.35, .24], [790, 160, 1.5, .1], [880, 236, 1.3, 0]] : [[636, 226, 1.35, .3], [738, 160, 1.55, .15], [838, 226, 1.4, 0]];
        for (const [x, y, k, a] of set3) {
          const m = seg(e, a, a + .7), xx = x + SUN[0] - 730 + (760 + CP.view.mx) * m * m + 90 * m + Math.sin(g.t * 1.3 + x) * 7 + wnd * 14; if (xx > W + 220 + CP.view.mx) continue;
          const yy = y + SUN[1] - 190 - m * at(50, 260); CP.art.cloud(c, xx, yy, k * (1 - m * .25) * (1 + wnd * .05 * Math.sin(g.t * 30)), { mood: 'grumpy' });
          if (s.v === 1 && m < .5) { c.save(); c.globalAlpha = 1 - m * 2; c.strokeStyle = '#a9dcf7'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 6; i++) { const p = (g.t * 1.2 + i * .37) % 1, dx = xx - 60 + i * 24, dy = yy + m * at(50, 0) + 70 + p * at(210, 420); c.moveTo(dx, dy); c.lineTo(dx - 3, dy + 18); } c.stroke(); c.restore(); }
        }
        if (s === cur() && doing()) { const a = st === 'work' ? .28 + kick * .72 : 1 - seg(q, 0, .7); CP.tall ? blow(c, crew.jifeng.x + 70, crew.jifeng.y - 30, SUN[0] + 120, SUN[1] - 30, a) : gust(c, crew.jifeng.x + 150, 1180, 230, g.t, a); }
      },
      dark(c, s) {
        const e = s.p, q = s.ct, h = crew.anan, act = s === cur() && doing(), found = e > .58;
        const tow = ease(seg(q, .3, 1.8)), bx = BOAT[0] + tow * TOW[0], by = BOAT[1] + tow * TOW[1], F = CP.frame();
        // 海浪
        c.save(); c.strokeStyle = 'rgba(200,228,255,.5)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); const wave = (x, y) => { c.moveTo(x, y); c.quadraticCurveTo(x + 22, y - 10, x + 46, y); };
        if (CP.tall) for (let i = 0; i < 46; i++) { const x = F.l - 50 + (i * 173 + g.t * 9) % (F.w + 50), y = 690 + i * 47 % (F.b - 700); if (y > 812 || x < 330) wave(x, y); }
        else {
          for (let i = 0; i < 14; i++) wave((i * 173 + g.t * 9) % 1080 - 20, 452 + i * 47 % 210);
          if (F.l < -20) for (let i = 0; i < 6; i++) wave(F.l - 50 + (i * 97 + g.t * 9) % (-F.l), 452 + i * 47 % 250); // 舞台外的浪
          if (F.b > 740) for (let i = 0; i < 12; i++) wave(F.l - 50 + (i * 173 + g.t * 9) % (F.w + 50), 700 + i * 37 % (F.b - 700));
        } c.stroke(); c.restore();
        // 半路上照到的漂流瓶和小浮标
        c.save(); c.translate(at(600, 550), at(492, 886) + Math.sin(g.t * 2) * 5); c.rotate(Math.sin(g.t * 1.7) * .1); c.beginPath(); c.moveTo(-30, 14); c.lineTo(-17, -40); c.lineTo(17, -40); c.lineTo(30, 14); c.closePath(); blob(c, '#ffcf45', 5); c.fillStyle = '#ff7f5c'; c.fillRect(-23, -20, 46, 15); circ(c, 0, -52, 11, '#fff3b0', INK, 5); oval(c, 0, 16, 38, 12, '#ff7f5c', INK, 5); c.restore();
        boat(c, s.v, bx, by, g.t, found);
        const lx = lampAt(act ? e : 0).x, ly = lampAt(act ? e : 0).y, r = 92 + (found ? 46 : 0) + kick * 12;
        // 夜色：半尺寸画布挖出灯光，盖满整块屏幕
        const mw = Math.ceil(F.w / 2), mh = Math.ceil(F.h / 2); if (!dark || dark.width !== mw || dark.height !== mh) dark = Object.assign(document.createElement('canvas'), { width: mw, height: mh });
        const d = dark.getContext('2d');
        d.setTransform(.5, 0, 0, .5, -F.l / 2, -F.t / 2); d.globalCompositeOperation = 'copy'; d.fillStyle = `rgba(13,20,54,${.8 * (1 - .8 * ease(seg(q, .2, 1.4)))})`; d.fillRect(F.l, F.t, mw * 2, mh * 2);
        d.globalCompositeOperation = 'destination-out';
        const hole = (x, y, R, a) => { const G = d.createRadialGradient(x, y, R * .45, x, y, R); G.addColorStop(0, `rgba(0,0,0,${a})`); G.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = G; d.fillRect(x - R, y - R, R * 2, R * 2); };
        hole(...at([160, 120], [150, 240]), 130, .8);
        if (act) { hole(lx, ly, r * 1.7, 1); hole(h.x, h.y, 230, .75); d.fillStyle = 'rgba(0,0,0,.45)'; d.beginPath(); d.moveTo(h.x + 118, h.y + 34); d.lineTo(lx - r, ly - 10); d.lineTo(lx + r, ly - 10); d.closePath(); d.fill(); }
        c.drawImage(dark, F.l, F.t, mw * 2, mh * 2);
        if (act) beam(c, h.x + 118, h.y + 40, lx, ly, r, .5 * (1 - seg(q, .6, 1.2)));
        // 小船自己的小灯一闪一闪
        if (!found) { const a = .5 + .5 * Math.sin(g.t * 4); glow(c, bx - 4, by - 92, 70, '255,220,130', .35 + .55 * a); circ(c, bx - 4, by - 92, 9 + a * 3, '#ffeaa0'); }
        // 灯塔亮起来
        const on = seg(q, .5, 1.1); if (on > 0) { const [X, Y] = TOWER; glow(c, X, Y, 200 * on, '255,240,160', .95 * on); c.save(); c.globalAlpha = on * .6; beam(c, X, Y, at(760, 150) + Math.sin(g.t) * at(90, 70), Y + at(130, 190), 70, .9); c.restore(); rr(c, X - 24, Y - 22, 48, 42, 6); c.fillStyle = '#fff3b0'; c.fill(); }
        // 救生圈放下去
        const L = ease(seg(e, .64, .96)); if (L > 0) { const x0 = h.x - 6, y0 = h.y + 52, x1 = lerp(x0, bx - 84, L), y1 = lerp(y0 + 20, by + 24, L); c.save(); c.lineCap = 'round'; if (act && !h.out) for (const [w, k] of [[9, INK], [4, '#ffd88a']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 - 18, (y0 + y1) / 2 + 20, x1, y1 - 12); c.stroke(); } c.restore(); lifebuoy(c, x1, y1, 34); }
      },
      grey(c, s) {
        const e = s.p, q = s.ct, act = s === cur() && doing();
        ribbon(c, s.v, 1, ['#e9ecf0', '#d9dee5', '#c9d0d9', '#dbe0e7', '#cbd2db', '#bcc5d0'], 15);
        if (e < .5) { c.save(); c.globalAlpha = 1 - e * 2; const m = path(s.v, s.v === 2 ? .25 : .5); c.fillStyle = '#7f8b9c'; K.face(c, m.x, m.y, 1, false); c.restore(); }
        ribbon(c, s.v, e, RAIN, 15);
        for (const u of s.v === 2 ? [0, .5, 1] : [0, 1]) { const p = path(s.v, u); CP.art.cloud(c, p.x, p.y + 22, .95, {}); }
        if (act && e < 1) { // 前方的小亮点，告诉手指往哪儿滑
          for (let i = 1; i <= 5; i++) { const u = e + .02 + i * .045; if (u > 1) break; const p = path(s.v, u), k = .5 + .5 * Math.sin(g.t * 7 - i); c.save(); c.globalAlpha = 1 - i * .13; circ(c, p.x, p.y, 8 + k * 4, '#fff', '#ffb52e', 4); c.restore(); }
        }
        if (q > 0) { const p = path(s.v, (q * .7) % 1); CP.art.star(c, p.x, p.y, 20, { glow: 1 }); const w = path(s.v, (q * .7 + .5) % 1); CP.art.star(c, w.x, w.y, 15, { glow: 1 }); }
        res(c, 'stars', at(175, 130), at(560, 1030) - (q > 0 ? K.hop(g.t) : 0), at(.84, .95), { happy: e > .4, wave: q > 0 });
      }
    };
    let dark = null;

    function finale(c) {
      bg(c, 'night');
      const y = lampY(), k = st === 'lit' ? 1 : ease(lift) * .72 + (mi === 4 ? seg(sawT, 0, 2) * .1 : 0), sink = 46 * ease(lift);
      for (const w of works) if (w.t < 1.7) { // 烟花
        const R = w.r * (1 - Math.exp(-w.t * 3.4)), a = clamp((1.7 - w.t) * 1.1, 0, 1); c.save(); c.globalAlpha = a; c.fillStyle = c.strokeStyle = w.c; c.lineCap = 'round';
        if (w.t < .3) glow(c, w.x, w.y, 110, '255,250,220', .7 * (1 - w.t / .3));
        for (const [q, n, wd, col] of [[1, w.n, 8, w.c], [.62, w.n, 6, '#fff3c4'], [.32, w.n >> 1, 6, w.c]]) { // 三圈光丝，越飞越细
          c.beginPath();
          for (let i = 0; i < n; i++) { const b = w.a + (i + q) * TAU / n, z = R * q * (w.star ? .8 + .28 * Math.cos((b - w.a) * 5) : 1), y0 = 60 * w.t * w.t, z0 = z * (.55 + .4 * seg(w.t, 0, 1.4)); c.moveTo(w.x + Math.cos(b) * z0, w.y + Math.sin(b) * z0 + y0 * .7); c.lineTo(w.x + Math.cos(b) * z, w.y + Math.sin(b) * z + y0); }
          c.lineWidth = wd * (.35 + .65 * a); c.strokeStyle = col; c.stroke();
        }
        c.restore();
      }
      c.save(); c.translate(0, sink); nightHill(c, CP.frame());
      const joy = st === 'lit', shade = 1 - k;
      if (lift < .1 || st !== 'lit') { const py = at(498, 746); rr(c, CX - 74, py + 14, 148, at(62, 84), 18); blob(c, '#8796aa', 6); rr(c, CX - 92, py, 184, 26, 13); blob(c, '#aab7c7', 6); }
      ['rain', 'shells', 'boss', 'hoist', 'stars', 'bridge'].forEach((id, i) => {
        const [x, y0] = CP.tall ? [[112, 1050], [360, 1086], [232, 1226], [608, 1050], [488, 1226], [620, 1244]][i] : [[150, 252, 356, 930, 1032, 1140][i], 668];
        res(c, id, x, y0 - (joy ? Math.abs(Math.sin(g.t * 5 + i)) * 20 : 0), id === 'boss' ? at(.7, .9) : at(.6, .8), { happy: joy || lift > .4 || mi > 0, wave: joy || (id === 'boss' && st === 'gather') });
      });
      c.restore();
      c.fillStyle = `rgba(20,26,70,${.26 * shade})`; CP.flood(c);
      if (k > 0) glow(c, CX, y, 620, '255,226,150', .3 * k);
      // 能量光索：从胸口连到星星灯
      if (mi === 4 || st === 'lift' || st === 'lit') for (const id of IDS) {
        const h = crew[id], a = (st === 'lit' ? 1 - seg(litT, .2, 1) : 1) * h.sup; if (a <= 0) continue;
        const an = Math.atan2(h.y - 20 - y, h.x - CX), ex = CX + Math.cos(an) * 112, ey = y + Math.sin(an) * 112, w = 1 + kick * .8;
        c.save(); c.lineCap = 'round'; c.globalAlpha = a * .35; c.strokeStyle = TINT[id]; c.lineWidth = 26 * w; c.beginPath(); c.moveTo(h.x, h.y - 26); c.lineTo(ex, ey); c.stroke();
        c.globalAlpha = a; c.lineWidth = 9 * w; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 4 * w; c.setLineDash([16, 20]); c.lineDashOffset = -g.t * 130; c.stroke(); c.restore();
      }
      lamp(c, CX, y, k, g.t);
      if (st === 'lit' && litT < 1.2) { c.save(); c.globalAlpha = 1 - litT / 1.2; circ(c, CX, y, 120 + litT * 620, null, '#fff3b0', 26 * (1 - litT / 1.2) + 2); c.restore(); }
      for (const id of ['paopao', 'jifeng', 'anan', 'dali']) {
        const h = crew[id];
        if (!h.go && st === 'morph' && IDS[mi] === id) glow(c, h.x, h.y, 170, '255,244,180', .4 + .3 * Math.sin(g.t * 6));
        if (h.go > 0 && h.go < 2.3) { // 光柱与能量环
          const v = h.go, a = Math.sin(seg(v, 0, 2.3) * Math.PI), G = c.createLinearGradient(h.x - 90, 0, h.x + 90, 0); G.addColorStop(0, 'rgba(255,250,210,0)'); G.addColorStop(.5, `rgba(255,250,210,${.62 * a})`); G.addColorStop(1, 'rgba(255,250,210,0)'); c.fillStyle = G; { const F = CP.frame(); c.fillRect(h.x - 90, F.t, 180, F.h); }
          c.save(); c.strokeStyle = TINT[id]; for (let i = 0; i < 3; i++) { const p = (v * .9 + i / 3) % 1; c.globalAlpha = a * (1 - p); c.lineWidth = 10 * (1 - p) + 2; c.beginPath(); c.ellipse(h.x, h.y + 100 - p * 210, 105, 30, 0, 0, TAU); c.stroke(); } c.restore();
        }
        heroDraw(c, id, at(.68, .72), { power: st === 'lift' ? .55 + kick * .45 : st === 'lit' ? .6 : .35 });
      }
    }

    function drawTray(c) {
      if (tray <= 0) return;
      const my = CP.view.my, off = (1 - ease(tray)) * (at(190, 250) + my), [x0, y0, w0] = at([268, 546, 744], [18, 1084, 684]); c.save(); c.translate(0, off); // 一直接到屏幕底
      rr(c, x0, y0 + 8, w0, H + my + 80 - y0, 60); c.fillStyle = 'rgba(60,70,110,.2)'; c.fill(); rr(c, x0, y0, w0, H + my + 80 - y0, 60); c.fillStyle = 'rgba(255,250,238,.93)'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 7; c.stroke();
      const hint = lit();
      IDS.forEach((id, i) => {
        const good = hint && id === cur().hero, x = PX[id], y = PY + Math.sin(g.t * 2.4 + i) * 3 - (good ? Math.abs(Math.sin(g.t * 4)) * 9 : 0), pop = 1 + crew[id].on * .14 + (good ? .05 : 0);
        if (good) { const p = g.t % 1.1 / 1.1; glow(c, x, y, 128, '255,205,70', .95); c.save(); c.globalAlpha = 1 - p; circ(c, x, y, PR + 6 + p * 34, null, '#ffb52e', 8); c.restore(); }
        c.save(); if (tried[id]) c.globalAlpha = .5;
        circ(c, x, y + 6, PR * pop + 3, 'rgba(70,60,60,.22)'); CP.hero.portrait(c, id, x, y, PR * pop, { on: good || picked === id && !!trial, happy: true }); c.restore();
      });
      c.restore();
    }
    const lit = () => st === 'ask' && !trial && (askT >= glowAt || poke > 3);

    function drawScene(c, i) {
      if (i > 3) return finale(c);
      const s = list[i]; bg(c, s.k); VIEW[s.k](c, s);
    }

    return {
      hello: 'team.hello',
      hint: () => st === 'ask' ? 'team.' + cur().k + '.hint' : st === 'work' ? 'team.' + cur().k + '.go' : st === 'lift' ? 'team.lift' : 'team.gather',
      busy: () => !(st === 'ask' && !trial || st === 'work' || st === 'morph' && mi < 4 || st === 'lift'),
      tick,
      draw(c) {
        if (ahead && st === 'cheer' && tm > .5) { bg(c, ahead); ahead = ''; } // 下一幅先画好，马上会被眼前这幅盖住
        c.lineJoin = c.lineCap = 'round';
        if (st === 'slide') {
          // 两幅并排往左滑过整块屏幕那么宽，接缝对齐屏幕像素，再用一排云盖住
          const F = CP.frame(), z = c.getTransform().a || 1, D = Math.max(W, c.canvas.width / z), e = Math.round(ease(slide) * D * z) / z, cut = F.l + 2 + D - e, lap = (l, r) => { c.beginPath(); c.rect(l, F.t, r - l, F.h); c.clip(); };
          c.save(); lap(F.l, cut); c.translate(-e, 0); drawScene(c, idx); c.restore();
          c.save(); lap(cut, F.r); c.translate(D - e, 0); drawScene(c, idx + 1); c.restore();
          c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; F.t + i * 92 < F.b + 92; i++) { const x = cut + (i % 2 ? 22 : -22), r = 62 + i % 3 * 12, y = F.t + i * 92; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); // 接缝处的云
        } else drawScene(c, idx);
        for (const p of smoke) { const k = p.t / .9; c.globalAlpha = .85 * (1 - k); circ(c, p.x, p.y, p.r * (1 + k), p.c); } c.globalAlpha = 1;
        if (idx < 4) {
          tryFx(c);
          for (const id of IDS) heroDraw(c, id, st === 'intro' ? at(.62, .8) : id === 'paopao' && cur().k === 'grey' && !trial ? .62 : .84, null);
          if (st === 'work' && cur().k !== 'grey') { const f = focus(cur()), p = g.t % 1 / 1; c.save(); c.globalAlpha = .75 * (1 - p); circ(c, f.x, f.y, 60 + p * 60, null, '#fff', 8); c.restore(); }
          drawTray(c); dots(c, idx + (st === 'cheer' || st === 'slide' ? 1 : 0), 4, '#ffcf45');
        }
      },
      down(x, y) {
        px = x; swipe = 0;
        if (st === 'ask') {
          const id = IDS.find(k => dist(PX[k], PY, x, y) < PICK);
          if (id && tray > .5) { if (!trial || trial.id !== id) choose(id); return; }
          poke++; sfx('tap'); burst(x, y, '#ffffff', 6); return; // 点别处也有回应；点几次就亮出提示
        }
        if (st === 'work') push(1 / need, x, y, true);
        else if (st === 'morph' && mi < 4 && sawT > .75) nextSup();
        else if (st === 'lift') { liftGoal = Math.min(1, liftGoal + 1 / (need + 2)); rest = 0; kick = 1; sfx(Math.random() < .5 ? 'star' : 'grow'); burst(x, y, '#fff3b0', 9); burst(CX, lampY(), pick(Object.values(TINT)), 10); }
        else { sfx('tap'); burst(x, y, '#ffffff', 5); }
      },
      move(x, y) {
        const d = Math.abs(x - px); px = x; if (st !== 'work') return;
        const s = cur();
        if (s.k === 'wind') { // 左右划
          swipe += d; push(d / at(2300, 1500), x, y, false); kick = Math.min(1, kick + d / 260);
          if (swipe > 260) { swipe = 0; sfx('whoosh'); burst(x, y, '#ffffff', 5); }
        } else if (s.k === 'grey') { // 顺着彩虹滑：只认手指附近、稍微靠前的一段
          let best = -1, bd = 150; for (let u = goal; u <= Math.min(1, goal + .22); u += .02) { const p = path(s.v, u), q = dist(p.x, p.y, x, y); if (q < bd) { bd = q; best = u; } }
          if (best > goal) { push(best - goal + (best > .95 ? .06 : 0), x, y, false); if ((swipe += d) > 150) { swipe = 0; sfx('star'); burst(x, y, pick(RAIN), 5); } }
        } else push(d / 6000, x, y, false);
      },
      hand(c, p) {
        if (st === 'ask') { if (lit()) handTap(c, PX[cur().hero], PY, p); return; }
        if (st === 'work') {
          const s = cur(), f = focus(s);
          if (s.k === 'wind') handDrag(c, ...at([{ x: 560, y: 380 }, { x: 860, y: 380 }], [{ x: 200, y: 830 }, { x: 540, y: 830 }]), p);
          else if (s.k === 'grey') { const k = ease(clamp((p % 2.2 - .4) / 1.3, 0, 1)), q = path(s.v, clamp(s.p + k * .22, 0, 1)); CP.art.hand(c, q.x, q.y, { press: k < 1 }); }
          else handTap(c, f.x, f.y, p);
        } else if (st === 'morph') { const h = crew[IDS[Math.min(3, mi)]]; handTap(c, h.x, h.y, p); }
        else if (st === 'lift') handTap(c, CX, lampY() + 20, p);
      }
    };
  });
})();
