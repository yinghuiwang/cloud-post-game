// 第一批零件：谁都能装的小东西。每个挂点有一件一开始就有（不写 from），其余的第一次完成一个任务得到一件。都不是武器
// 画在设计稿坐标里，原点是挂点：light 在机头下面，back 在机背上（往上是负），land 在起落架底（地面那条线）；机头朝右
// 加一件：CP.hero.part(id, { slot, from, draw(ctx, { t, h }), under, icon: [dx, dy, 大小] })，见 docs/extend/workshop.md
(function () {
  'use strict';
  const CP = window.CP, add = CP.hero.part, TAU = Math.PI * 2;
  const ST = '#b8c5d1';
  const fill = (c, f, ink, w = 5) => { if (f) { c.fillStyle = f; c.fill(); } if (ink) { c.strokeStyle = ink; c.lineWidth = w; c.stroke(); } };
  const pole = (c, ink, x, y) => { c.beginPath(); c.moveTo(0, 4); c.lineTo(x, y); fill(c, null, ink, 11); fill(c, null, ST, 5); };
  const struts = (c, h) => { c.beginPath(); for (const x of [-78, 92]) { c.moveTo(x, -4); c.lineTo(x + 8, -78); } fill(c, null, h.ink, 15); fill(c, null, ST, 7); }; // 两根支柱，从零件撑到机腹
  const RAINBOW = ['#ff7f5c', '#ffd84d', '#8fdc6a', '#6bb8ff'];

  // ───────── 灯 light ─────────
  add('glow', { slot: 'light', icon: [0, -12, 1], draw(c, { t, h }) { // 小夜灯：一开始就有，暖暖的一小团光
    const k = 0.5 + 0.5 * Math.sin(t * 2.4);
    c.globalAlpha *= 0.25 + k * 0.2; c.beginPath(); c.arc(0, 16, 34, 0, TAU); fill(c, '#fff3a8'); c.globalAlpha /= 0.25 + k * 0.2;
    c.beginPath(); c.arc(0, 16, 15, 0, TAU); fill(c, '#fff3a8', h.ink, 4.5); c.beginPath(); c.rect(-9, -4, 18, 8); fill(c, ST, h.ink, 4);
  } });
  add('searchlight', { slot: 'light', from: { id: 'shadow' }, icon: [-6, -14, 0.7], draw(c, { t, h }) { // 探照灯：一束暖光照向前下方
    const a = 0.5 + Math.sin(t * 1.3) * 0.12, g = c.createLinearGradient(0, 0, 210, 150); g.addColorStop(0, 'rgba(255,240,170,.75)'); g.addColorStop(1, 'rgba(255,240,170,0)');
    c.save(); c.rotate(a); c.beginPath(); c.moveTo(18, -14); c.lineTo(250, -80); c.lineTo(250, 80); c.lineTo(18, 14); c.closePath(); c.fillStyle = g; c.fill();
    c.beginPath(); c.moveTo(-20, -16); c.lineTo(14, -24); c.lineTo(14, 24); c.lineTo(-20, 16); c.closePath(); fill(c, ST, h.ink);
    c.beginPath(); c.ellipse(15, 0, 8, 24, 0, 0, TAU); fill(c, '#fff3a8', h.ink, 4); c.restore();
    c.beginPath(); c.arc(0, 0, 8, 0, TAU); fill(c, h.color, h.ink, 4);
  } });
  add('fairy', { slot: 'light', from: { id: 'firework' }, icon: [38, -14, 0.62], draw(c, { t, h }) { // 彩灯串：挂在机腹下的一串小灯泡
    const P = i => [-i * 34, 6 + Math.sin(i / 5 * Math.PI) * 26];
    c.beginPath(); for (let i = 0; i <= 5; i++) c.lineTo(...P(i)); fill(c, null, h.ink, 4);
    for (let i = 0; i <= 5; i++) { const [x, y] = P(i), on = Math.sin(t * 5 + i * 1.7) > -0.2; c.beginPath(); c.ellipse(x, y + 10, 8, 11, 0, 0, TAU); fill(c, on ? RAINBOW[i % 4] : '#eef2f4', h.ink, 3.5); if (on) { c.globalAlpha *= 0.3; c.beginPath(); c.arc(x, y + 10, 18, 0, TAU); fill(c, RAINBOW[i % 4]); c.globalAlpha /= 0.3; } }
  } });
  add('beacon', { slot: 'light', from: { id: 'escort' }, icon: [0, -10, 0.95], draw(c, { t, h }) { // 小闪灯：一明一暗的暖黄灯
    const k = 0.5 + 0.5 * Math.sin(t * 6);
    c.globalAlpha *= 0.2 + k * 0.4; c.beginPath(); c.arc(0, 14, 36 + k * 12, 0, TAU); fill(c, '#ffd84d'); c.globalAlpha /= 0.2 + k * 0.4;
    c.beginPath(); c.moveTo(-17, 2); c.lineTo(17, 2); c.quadraticCurveTo(17, 30, 0, 30); c.quadraticCurveTo(-17, 30, -17, 2); c.closePath(); fill(c, k > 0.5 ? '#fff3a8' : '#ffc23d', h.ink, 4.5);
    c.beginPath(); c.rect(-21, -6, 42, 9); fill(c, ST, h.ink, 4);
  } });
  add('bell', { slot: 'light', from: { id: 'clock' }, icon: [0, -18, 0.95], draw(c, { t, h }) { // 小铃铛：飞起来一晃一晃
    c.rotate(Math.sin(t * 5) * 0.25); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 10); fill(c, null, h.ink, 5);
    c.beginPath(); c.moveTo(-6, 10); c.quadraticCurveTo(-22, 14, -22, 38); c.lineTo(22, 38); c.quadraticCurveTo(22, 14, 6, 10); c.closePath(); fill(c, '#ffc63d', h.ink, 4.5);
    c.beginPath(); c.arc(0, 42, 6, 0, TAU); fill(c, '#ff9447', h.ink, 3.5); c.beginPath(); c.moveTo(-12, 22); c.quadraticCurveTo(-12, 16, -6, 15); fill(c, null, 'rgba(255,255,255,.8)', 3.5);
  } });

  // ───────── 背上 back ─────────
  add('pinwheel', { slot: 'back', icon: [0, 34, 0.85], draw(c, { t, h }) { // 小风车：一开始就有，飞起来呼呼转
    pole(c, h.ink, -4, -62);
    c.translate(-4, -64); c.rotate(-t * 7);
    for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.beginPath(); c.moveTo(0, 0); c.lineTo(26, -4); c.lineTo(15, 13); c.closePath(); fill(c, RAINBOW[i], h.ink, 3.5); }
    c.beginPath(); c.arc(0, 0, 5, 0, TAU); fill(c, '#ffffff', h.ink, 3);
  } });
  add('flag', { slot: 'back', from: { id: 'paint' }, icon: [14, 34, 0.85], draw(c, { t, h }) { // 彩虹小旗
    pole(c, h.ink, -8, -78);
    const w = i => Math.sin(t * 6 - i * 0.9) * 5, Y = k => -76 + k * 40;
    RAINBOW.forEach((col, j) => { c.beginPath(); for (let i = 0; i <= 4; i++) c.lineTo(-10 - i * 16, Y(j / 4) + w(i) + i * (2 - j) * 1.2); for (let i = 4; i >= 0; i--) c.lineTo(-10 - i * 16, Y((j + 1) / 4) + w(i) + i * (1 - j) * 1.2); c.closePath(); fill(c, col); });
    c.beginPath(); for (let i = 0; i <= 4; i++) c.lineTo(-10 - i * 16, Y(0) + w(i) + i * 2.4); for (let i = 4; i >= 0; i--) c.lineTo(-10 - i * 16, Y(1) + w(i) - i * 2.4); c.closePath(); fill(c, null, h.ink, 4.5);
    c.beginPath(); c.arc(-8, -80, 6, 0, TAU); fill(c, '#ffd84d', h.ink, 3.5);
  } });
  add('netpack', { slot: 'back', from: { id: 'thief' }, icon: [0, 26, 0.95], draw(c, { t, h }) { // 抓捕网包：卷好的软网，扎着一圈小软球
    c.beginPath(); c.rect(-26, -10, 52, 12); fill(c, ST, h.ink, 4);
    c.beginPath(); c.arc(0, -34, 28, 0, TAU); fill(c, '#d9f1ff', h.ink, 5); c.save(); c.clip(); c.beginPath(); for (let i = -3; i <= 3; i++) { c.moveTo(i * 15 - 30, -64); c.lineTo(i * 15 + 30, -4); c.moveTo(i * 15 + 30, -64); c.lineTo(i * 15 - 30, -4); } fill(c, null, '#4c6a86', 3); c.restore();
    for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI / 4; c.beginPath(); c.arc(Math.cos(a) * 28, -34 + Math.sin(a) * 28 + Math.sin(t * 5 + i) * 1.5, 6, 0, TAU); fill(c, '#ffd84d', h.ink, 3); }
  } });
  add('antenna', { slot: 'back', from: { id: 'tower' }, icon: [0, 36, 0.85], draw(c, { t, h }) { // 天线：顶上的小球一闪一闪，发出一圈圈信号
    pole(c, h.ink, -4, -70);
    for (let i = 0; i < 2; i++) { const p = (t * 0.9 + i / 2) % 1; c.globalAlpha *= 1 - p; c.beginPath(); c.arc(-4, -74, 12 + p * 26, -2.5, -0.65); fill(c, null, '#6bd0ff', 5); c.globalAlpha /= 1 - p; }
    c.beginPath(); c.arc(-4, -74, 9, 0, TAU); fill(c, Math.sin(t * 6) > 0 ? '#ff8a4a' : '#ffd84d', h.ink, 4);
  } });
  add('windsock', { slot: 'back', from: { id: 'chase' }, icon: [34, 30, 0.8], draw(c, { t, h }) { // 风向袋：一节橙一节白，往后飘
    pole(c, h.ink, -4, -66);
    const P = (i, s) => [-8 - i * 22, -66 + Math.sin(t * 7 - i * 0.8) * (2 + i * 1.5) + s * (17 - i * 2.4)];
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(...P(i, -1)); c.lineTo(...P(i + 1, -1)); c.lineTo(...P(i + 1, 1)); c.lineTo(...P(i, 1)); c.closePath(); fill(c, i % 2 ? '#ffffff' : '#ff9447', h.ink, 4); }
  } });
  add('pennant', { slot: 'back', from: { id: 'team' }, icon: [30, 34, 0.8], draw(c, { t, h }) { // 队旗：一根绳上三面小三角旗
    pole(c, h.ink, -4, -72);
    c.beginPath(); c.moveTo(-4, -72); c.quadraticCurveTo(-60, -52, -112, -30 + Math.sin(t * 4) * 6); fill(c, null, h.ink, 3.5);
    for (let i = 0; i < 3; i++) { const x = -26 - i * 30, y = -64 + i * 12 + Math.sin(t * 4 + i) * 3; c.beginPath(); c.moveTo(x + 11, y - 3); c.lineTo(x - 13, y + 6); c.lineTo(x + 2, y + 30 + Math.sin(t * 8 + i) * 3); c.closePath(); fill(c, [h.color, '#ffd84d', '#6bb8ff'][i], h.ink, 4); }
  } });

  // ───────── 桨叶 lift：只有带旋翼的机型有。rotor 改桨叶的样子，draw 只用来画格子里的小图 ─────────
  const blade = (w, tip, band = []) => (c, { h }) => { // 小图：一片横着的桨叶
    c.rotate(-0.3); const seg = (a, b, col) => { c.beginPath(); c.rect(-60 + a * 120, -w, (b - a) * 120, w * 2); fill(c, col, h.ink, 4); };
    seg(0, tip, h.blade); band.forEach(([a, b, col]) => seg(a, b, col)); seg(tip, 1, h.tip);
  };
  add('bands', { slot: 'lift', icon: [0, 0, 0.72], rotor: { band: [[0.34, 0.46, '#ffffff'], [0.58, 0.7, '#ffffff']] }, draw: blade(10, 0.86, [[0.34, 0.46, '#ffffff'], [0.58, 0.7, '#ffffff']]) }); // 彩条桨叶：一开始就有
  add('wide', { slot: 'lift', from: { id: 'hoist', n: 3 }, icon: [0, 0, 0.72], rotor: { w: 1.7, L: 0.92 }, draw: blade(17, 0.86) }); // 宽桨叶
  add('gold', { slot: 'lift', from: { id: 'stars', n: 3 }, icon: [0, 0, 0.72], rotor: { band: [[0.2, 0.86, '#ffd84d']] }, draw: blade(10, 0.86, [[0.2, 0.86, '#ffd84d']]) }); // 金色桨叶
  add('tips', { slot: 'lift', from: { id: 'rain', n: 3 }, icon: [0, 0, 0.72], rotor: { w: 1.2, tip: 0.6 }, draw: blade(12, 0.6) }); // 长翼尖

  // ───────── 机腹和起落架 land ─────────
  add('shoes', { slot: 'land', icon: [0, 4, 0.27], draw(c, { h }) { // 软垫：一开始就有，垫在轮子下面，落地软软的。做成一整条，轮子在哪儿都接得住
    const path = () => { c.beginPath(); c.moveTo(-190, -22); c.quadraticCurveTo(0, -12, 190, -22); c.quadraticCurveTo(208, -8, 190, 8); c.lineTo(-190, 8); c.quadraticCurveTo(-208, -8, -190, -22); c.closePath(); };
    path(); fill(c, h.color); c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.45)'; for (let x = -180; x < 200; x += 60) c.fillRect(x, -30, 24, 50); c.restore(); path(); fill(c, null, h.ink, 5);
  } });
  add('float', { slot: 'land', swap: true, from: { id: 'sea' }, icon: [-2, 14, 0.27], draw(c, { h }) { // 浮筒：能停在水上的胖胖筒。swap：机型把原装起落架单独画的话，装上它就收起轮子
    c.translate(0, -20); struts(c, h);
    c.beginPath(); c.moveTo(-150, -16); c.lineTo(120, -16); c.quadraticCurveTo(176, -18, 186, -34); c.quadraticCurveTo(190, 18, 130, 20); c.lineTo(-140, 20); c.quadraticCurveTo(-172, 20, -172, 2); c.quadraticCurveTo(-172, -16, -150, -16); c.closePath(); fill(c, '#ffd35c', h.ink);
    c.save(); c.clip(); c.fillStyle = h.color; c.fillRect(-60, -40, 26, 70); c.fillRect(40, -40, 26, 70); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-180, -14, 370, 8); c.restore();
  } });
  add('skis', { slot: 'land', swap: true, from: { id: 'snow' }, icon: [-4, 14, 0.27], draw(c, { h }) { // 雪橇板：前头翘起来
    c.translate(0, -18); struts(c, h);
    c.beginPath(); c.moveTo(-168, 10); c.lineTo(140, 10); c.quadraticCurveTo(184, 8, 196, -26); for (const [w, col] of [[17, h.ink], [9, '#8fd6ff']]) { c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
    c.beginPath(); c.moveTo(-150, 8); c.lineTo(130, 8); fill(c, null, 'rgba(255,255,255,.7)', 3);
  } });
  add('bucket', { slot: 'land', under: true, from: { id: 'fire' }, icon: [58, 40, 0.9], draw(c, { t, h }) { // 小水桶：挂在机腹下面晃
    c.translate(-70, -96); c.rotate(Math.sin(t * 3) * 0.14);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 30); fill(c, null, h.ink, 4);
    c.beginPath(); c.moveTo(-22, 30); c.lineTo(22, 30); c.lineTo(16, 70); c.lineTo(-16, 70); c.closePath(); fill(c, '#6bb8ff', h.ink, 4.5);
    c.beginPath(); c.ellipse(0, 30, 22, 6, 0, 0, TAU); fill(c, '#d9f1ff', h.ink, 4); c.beginPath(); c.moveTo(-18, 46); c.lineTo(18, 46); fill(c, null, '#ffffff', 4);
  } });
})();
