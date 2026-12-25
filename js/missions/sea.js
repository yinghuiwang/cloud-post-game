// 任务：雾海寻人（安安）。拖动探照灯找到小船，再点亮航标灯，带大家回灯塔。
(function () {
  'use strict';
  const CP = window.CP, kit = CP.kit, { at, INK, TAU, clamp, dist, sfx, burst, blob, rr } = kit;
  const say = kit.say;
  kit.lines({
    'sea.hello': say('anan', '海上起雾啦。小队长，拖动灯光，找找小船吧！', '小船迷路了，别担心，我们用灯光去接它们！'),
    'sea.hint': say('anan', '手指按住灯光，慢慢移过去！', '看，那边有小灯在闪，照照它！'),
    'sea.rain': say('rain', '哇，看见光啦！我在这儿呀！'),
    'sea.hoist': say('hoist', '呼，好亮好暖和！谢谢你！'),
    'sea.stars': say('stars', '太好啦，你们找到我啦！'),
    'sea.shells': say('shells', '嘿嘿，我就知道你会来！'),
    'sea.bridge': say('bridge', '这里这里！我一点儿都不怕！'),
    'sea.bell': say('anan', '叮叮当，是小浮标在唱歌！'),
    'sea.whale': say('anan', '嘘，大鲸鱼在做美梦呢！'),
    'sea.last': say('anan', '还有最后一艘，我们一定能找到！'),
    'sea.home': say('anan', '全都找到啦！点亮航标灯，一起回家！'),
    'sea.homeHint': say('anan', '把灯光移到航标灯上，小船会跟上来！'),
    'sea.port': say('anan', '灯塔就在前面，带大家靠岸吧！'),
    'sea.tower': say('anan', '最后，用灯光照亮灯塔，把雾赶跑吧！'),
    'sea.clear': say('anan', '哇，雾散开啦！看，满天都是星星！'),
    'sea.end': [...say('anan', '大家都平安到家啦！小队长，你真可靠！'), ...say('boss', '灯塔亮堂堂，欢迎大家回家！')]
  });

  // ---------- 离屏贴图 ----------
  function layer(w, h, k, fn) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = Math.round(w * k); c.height = Math.round(h * k); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; fn(g);
    return c;
  }
  const soft = (r, stops) => layer(r * 2, r * 2, 1, g => {
    const q = g.createRadialGradient(r, r, 0, r, r, r); stops.forEach(([p, c]) => q.addColorStop(p, c)); g.fillStyle = q; g.fillRect(0, 0, r * 2, r * 2);
  });
  const vg = (g, y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
  const sharp = () => clamp(document.getElementById('game').width / CP.frame().w, 1, 3); // 主画布每个舞台单位有几个像素
  // 横竖两套位置：SEA 海平线，TY 灯塔往下挪多少，MOON 月亮；每局开始时更新
  let SEA, TY, MOON, LAMP, PORT, DOCK, art = null, artK = 0;
  function place() {
    SEA = at(292, 470); TY = at(0, 130); MOON = at([1010, 112], [390, 108]);
    LAMP = { x: 130, y: 238 + TY };                                 // 灯塔的灯
    PORT = { x: 415, y: 570 + TY };                                 // 码头入口
    DOCK = at([[305, 676], [495, 688], [520, 552], [340, 480], [690, 655]], [[255, 838], [470, 850], [605, 720], [450, 640], [130, 960]]);
  }
  function build() {
    const k = sharp();
    if (art && artK >= k - 0.01) return art;
    art = {}; artK = k;
    art.hole = soft(128, [[0, 'rgba(0,0,0,1)'], [0.62, 'rgba(0,0,0,.96)'], [0.82, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]);
    art.warm = soft(128, [[0, 'rgba(255,226,140,.85)'], [0.35, 'rgba(255,206,110,.35)'], [1, 'rgba(255,190,90,0)']]);
    art.spot = soft(128, [[0, 'rgba(255,253,232,.2)'], [0.72, 'rgba(255,251,222,.3)'], [0.9, 'rgba(255,247,205,.17)'], [1, 'rgba(255,244,196,0)']]);
    art.fog = layer(420, 180, 0.5, g => { // 一团横着的雾
      [[88, 96, 82], [165, 82, 78], [250, 86, 84], [334, 96, 80], [210, 112, 66]].forEach(([x, y, r]) => {
        const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(206,220,250,.5)'); q.addColorStop(1, 'rgba(206,220,250,0)');
        g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
      });
    });
    art.tower = layer(540, 620, k, tower);
    return art;
  }
  // 静态背景，画满整块屏幕：天空往上、海面往下、两边的小岛和星星都接着画
  function back(g, f) {
      g.fillStyle = vg(g, at(0, -60), SEA, '#2b3f86', '#5872bd', '#a9b9e6'); g.fillRect(f.l, f.t, f.w, SEA + 4 - f.t);
      const rnd = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); }; // 固定的随机数，星星不会排成一条线
      const sky = SEA - 56 - f.t, stars = Math.round(90 * f.w * sky / (1280 * 236));
      for (let i = 0; i < stars; i++) { g.fillStyle = 'rgba(255,250,220,' + (0.35 + (i * 37 % 60) / 100) + ')'; g.beginPath(); g.arc(f.l + rnd(i) * f.w, f.t + rnd(i + 500) * sky, 1 + (i % 4) * 0.55, 0, TAU); g.fill(); }
      // 月亮
      const [mx, my] = MOON;
      g.fillStyle = 'rgba(255,243,200,.14)'; g.beginPath(); g.arc(mx, my, 92, 0, TAU); g.fill();
      g.beginPath(); g.arc(mx, my, 54, 0, TAU); g.fillStyle = '#fff1bd'; g.fill(); g.strokeStyle = '#e9cf8a'; g.lineWidth = 5; g.stroke();
      g.fillStyle = '#f5dc98'; [[-20, -14, 10], [16, 16, 8], [12, -20, 5]].forEach(([x, y, r]) => { g.beginPath(); g.arc(mx + x, my + y, r, 0, TAU); g.fill(); });
      // 远处的小岛和小窗
      at([['#7488c6', -190, 170, 46], ['#7488c6', 470, 150, 44], ['#667bbb', 660, 210, 64], ['#7488c6', 900, 180, 40], ['#667bbb', 1190, 200, 56], ['#7488c6', 1480, 160, 42]],
        [['#7488c6', -60, 130, 50], ['#7488c6', 345, 130, 48], ['#667bbb', 560, 170, 76], ['#7488c6', 790, 130, 50]]).forEach(([c, x, w, h]) => {
        g.beginPath(); g.moveTo(x - w, SEA + 2); g.bezierCurveTo(x - w * 0.6, SEA - h * 0.4, x - w * 0.4, SEA - h, x, SEA - h); g.bezierCurveTo(x + w * 0.4, SEA - h, x + w * 0.6, SEA - h * 0.3, x + w, SEA + 2); g.fillStyle = c; g.fill();
      });
      g.fillStyle = '#ffdf8e'; at([[640, 262], [662, 256], [686, 268], [1176, 266], [1204, 262], [462, 276], [1470, 272]], [[536, 432], [560, 422], [586, 440], [338, 448], [366, 454]]).forEach(([x, y]) => { rr(g, x, y, 9, 11, 3); g.fill(); });
      g.fillStyle = vg(g, SEA, CP.H, '#86addd', '#4d86c6', '#376cb0', '#2b5b9d'); g.fillRect(f.l, SEA, f.w, f.b - SEA);
      g.fillStyle = 'rgba(255,241,190,.34)'; // 月光倒影
      for (let i = 0; i < 9; i++) { const w = 86 - i * 3 + (i % 2) * 26; rr(g, mx - w / 2 + (i % 3 - 1) * 12, SEA + 14 + i * 23, w, 7, 3.5); g.fill(); }
  }
  // 灯塔、礁石和小码头（贴图原点在 -100,120；竖版再往下挪 TY）
  function tower(g) {
    g.translate(100, -120);
    const rock = (x, y, w, h, c) => { g.beginPath(); g.moveTo(x - w, y + h); g.bezierCurveTo(x - w * 1.05, y, x - w * 0.5, y - h * 0.5, x, y - h * 0.45); g.bezierCurveTo(x + w * 0.6, y - h * 0.4, x + w * 1.05, y, x + w, y + h); g.closePath(); blob(g, c, 6); };
    const wall = () => { g.beginPath(); g.moveTo(66, 556); g.lineTo(88, 286); g.lineTo(172, 286); g.lineTo(194, 556); g.quadraticCurveTo(130, 576, 66, 556); g.closePath(); };
    rock(60, 560, 110, 80, '#7c8aab'); rock(205, 580, 90, 56, '#8f9cbc');
    wall(); blob(g, '#fff8ea', 6); g.save(); g.clip();
    g.fillStyle = '#ff7d54'; for (const y of [318, 420, 522]) { g.beginPath(); g.moveTo(40, y); g.quadraticCurveTo(130, y + 18, 220, y); g.lineTo(220, y + 48); g.quadraticCurveTo(130, y + 66, 40, y + 48); g.fill(); }
    g.fillStyle = 'rgba(60,60,110,.14)'; g.fillRect(148, 280, 60, 300); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(90, 280, 10, 300);
    g.restore(); wall(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
    for (const y of [388, 486]) { rr(g, 117, y - 14, 26, 34, 12); blob(g, '#ffdf8e', 5); }
    rr(g, 104, 516, 50, 58, 22); blob(g, '#4d76a8', 5); g.beginPath(); g.arc(143, 548, 4, 0, TAU); g.fillStyle = '#ffdf8e'; g.fill();
    rr(g, 70, 270, 120, 22, 9); blob(g, '#4d76a8', 6);
    rr(g, 92, 206, 76, 66, 10); blob(g, '#ffe9a0', 6); g.beginPath(); g.moveTo(118, 208); g.lineTo(118, 270); g.moveTo(143, 208); g.lineTo(143, 270); g.lineWidth = 4; g.stroke();
    g.beginPath(); g.moveTo(78, 208); g.quadraticCurveTo(130, 128, 182, 208); g.closePath(); blob(g, '#ff7d54', 6);
    g.beginPath(); g.arc(130, 160, 8, 0, TAU); blob(g, '#ffdf8e', 5);
    g.strokeStyle = 'rgba(235,247,255,.85)'; g.lineWidth = 7; g.beginPath(); g.moveTo(-10, 640); for (let x = 0; x < 300; x += 50) g.quadraticCurveTo(x + 12, 628 + (x / 50 % 2) * 22, x + 40, 640); g.stroke();
    // 码头
    for (const x of [212, 290, 368]) { rr(g, x, 592, 16, 62, 7); blob(g, '#8a5f45', 5); }
    rr(g, 150, 574, 252, 26, 10); blob(g, '#c98f5f', 6);
    g.lineWidth = 3; g.globalAlpha = 0.5; for (let x = 190; x < 390; x += 38) { g.beginPath(); g.moveTo(x, 580); g.lineTo(x, 595); g.stroke(); } g.globalAlpha = 1;
  }
  const put = (c, img, x, y, rx, ry) => c.drawImage(img, x - rx, y - ry, rx * 2, ry * 2);

  const HULLS = [['#ff8a5c', '#fff1d6'], ['#4fb3c8', '#fff1d6'], ['#ffc94f', '#ff8a5c'], ['#6fbf83', '#fff1d6'], ['#8f8ae0', '#ffe08a']];
  const LIFT = 64;                                                  // 光圈在手指上方，不被手挡住

  // 小船：居民坐在船里，船头挂一盏灯
  function boatArt(ctx, b, t, calm) {
    const bob = Math.sin(t * 1.8 + b.seed) * 5, on = b.lit || b.flash > 0;
    ctx.save(); ctx.translate(b.x, b.y + bob); ctx.scale(b.s, b.s);
    ctx.fillStyle = 'rgba(16,44,88,.3)'; ctx.beginPath(); ctx.ellipse(0, 36 - bob, 92, 15, 0, 0, TAU); ctx.fill();
    ctx.rotate(Math.sin(t * 1.4 + b.seed) * 0.05);
    ctx.save(); ctx.beginPath(); ctx.rect(-120, -190, 240, 196); ctx.clip();
    CP.art.resident(ctx, b.id, -6, 28, 0.6, { happy: b.lit && !calm, wave: b.lit, talk: CP.speaking === b.id, noShadow: true });
    ctx.restore();
    ctx.save(); ctx.scale(b.dir, 1);
    ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(70, 0); ctx.quadraticCurveTo(72, -58, 90, -62); ctx.stroke();
    ctx.strokeStyle = '#c98f5f'; ctx.lineWidth = 4; ctx.stroke();
    if (on) { ctx.globalAlpha = b.lit ? 1 : clamp(b.flash * 2, 0, 1); put(ctx, art.warm, 90, -44, 62, 62); ctx.globalAlpha = 1; }
    rr(ctx, 79, -60, 22, 30, 9); blob(ctx, on ? '#fff0a0' : '#a3aecb', 4);
    const hull = () => { ctx.beginPath(); ctx.moveTo(-90, -14); ctx.quadraticCurveTo(0, 14, 96, -20); ctx.quadraticCurveTo(88, 26, 56, 40); ctx.quadraticCurveTo(0, 50, -58, 40); ctx.quadraticCurveTo(-84, 24, -90, -14); ctx.closePath(); };
    hull(); ctx.fillStyle = b.col[0]; ctx.fill(); ctx.save(); ctx.clip();
    ctx.strokeStyle = b.col[1]; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(-96, 6); ctx.quadraticCurveTo(0, 30, 100, 2); ctx.stroke();
    ctx.fillStyle = 'rgba(40,40,90,.16)'; ctx.fillRect(-100, 28, 200, 30); ctx.restore();
    hull(); ctx.strokeStyle = INK; ctx.lineWidth = 5.5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-84, 40); ctx.quadraticCurveTo(-60, 32, -38, 42); ctx.quadraticCurveTo(-10, 50, 16, 41); ctx.quadraticCurveTo(46, 32, 82, 41); ctx.stroke();
    ctx.restore();
  }
  // 航标灯：回家路上一盏一盏点亮
  function lampArt(ctx, p, t, next) {
    ctx.save(); ctx.translate(p.x, p.y + Math.sin(t * 1.7 + p.x) * 4);
    ctx.fillStyle = 'rgba(16,44,88,.3)'; ctx.beginPath(); ctx.ellipse(0, 26, 52, 11, 0, 0, TAU); ctx.fill();
    if (next) { const k = (t * 0.8) % 1; ctx.strokeStyle = 'rgba(255,230,140,' + (1 - k) + ')'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, -20, 40 + k * 46, 0, TAU); ctx.stroke(); }
    if (p.on) put(ctx, art.warm, 0, -44, 110, 110);
    ctx.beginPath(); ctx.moveTo(-15, 4); ctx.lineTo(-9, -28); ctx.lineTo(9, -28); ctx.lineTo(15, 4); blob(ctx, '#fff8ea', 5);
    rr(ctx, -17, -62, 34, 36, 13); blob(ctx, p.on ? '#fff0a0' : '#b7c3df', 5);
    ctx.beginPath(); ctx.moveTo(-21, -60); ctx.quadraticCurveTo(0, -84, 21, -60); ctx.closePath(); blob(ctx, '#4d76a8', 5);
    ctx.beginPath(); ctx.ellipse(0, 12, 40, 18, 0, 0, TAU); blob(ctx, '#4fb3c8', 5); ctx.beginPath(); ctx.ellipse(0, 6, 26, 8, 0, 0, TAU); blob(ctx, '#fff8ea', 4);
    ctx.restore();
  }
  // 惊喜：会响的浮标、睡着的鲸鱼
  function extraArt(ctx, e, t) {
    ctx.save(); ctx.translate(e.x, e.y + Math.sin(t * 1.6 + e.x) * 4); ctx.lineCap = ctx.lineJoin = 'round'; ctx.globalAlpha = e.a;
    ctx.fillStyle = 'rgba(16,44,88,.3)'; ctx.beginPath(); ctx.ellipse(0, 28, 66, 12, 0, 0, TAU); ctx.fill();
    if (e.kind === 'bell') {
      ctx.rotate(Math.sin(t * (e.on > 0 ? 12 : 1.6)) * (e.on > 0 ? 0.14 : 0.06));
      ctx.beginPath(); ctx.moveTo(-26, 4); ctx.lineTo(-13, -62); ctx.lineTo(13, -62); ctx.lineTo(26, 4); blob(ctx, '#ffe9a0', 5);
      ctx.beginPath(); ctx.moveTo(-14, -16); ctx.quadraticCurveTo(-13, -44, 0, -44); ctx.quadraticCurveTo(13, -44, 14, -16); ctx.closePath(); blob(ctx, '#ffb83f', 4);
      ctx.beginPath(); ctx.arc(0, -11, 5, 0, TAU); blob(ctx, '#fff', 3); ctx.beginPath(); ctx.arc(0, -72, 10, 0, TAU); blob(ctx, '#ff7d54', 5);
      ctx.beginPath(); ctx.ellipse(0, 12, 50, 22, 0, 0, TAU); blob(ctx, '#ff7d54', 5); ctx.beginPath(); ctx.ellipse(0, 5, 34, 10, 0, 0, TAU); blob(ctx, '#fff8ea', 4);
    } else {
      if (e.on > 0) { // 喷出一小朵水花
        const k = clamp((2.6 - e.on) * 2.5, 0, 1) * clamp(e.on * 2, 0, 1); ctx.strokeStyle = '#dff3ff'; ctx.lineWidth = 9;
        for (const d of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(-14, -46); ctx.quadraticCurveTo(-14 + d * 10, -46 - 58 * k, -14 + d * 34 * k, -46 - (d ? 40 : 62) * k); ctx.stroke(); }
      }
      ctx.beginPath(); ctx.moveTo(70, 4); ctx.quadraticCurveTo(80, -26, 62, -46); ctx.quadraticCurveTo(82, -50, 90, -36); ctx.quadraticCurveTo(102, -52, 118, -40); ctx.quadraticCurveTo(108, -14, 92, 14); ctx.closePath(); blob(ctx, '#6f9fe0', 5);
      ctx.beginPath(); ctx.moveTo(-88, 22); ctx.bezierCurveTo(-96, -28, -50, -50, -10, -48); ctx.bezierCurveTo(44, -46, 66, -14, 96, 8); ctx.quadraticCurveTo(80, 28, 40, 28); ctx.lineTo(-60, 30); ctx.quadraticCurveTo(-84, 32, -88, 22); ctx.closePath(); blob(ctx, '#82b1ee', 5);
      ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.arc(-46, -8, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); ctx.beginPath(); ctx.arc(-66, 8, 7, 0.2, 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,140,140,.5)'; ctx.beginPath(); ctx.ellipse(-34, 6, 9, 6, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-96, 28); ctx.quadraticCurveTo(-40, 18, 0, 29); ctx.quadraticCurveTo(50, 38, 100, 26); ctx.stroke();
    }
    ctx.restore();
  }

  kit.mission('sea', {
    name: '雾海寻人', by: 'anan', host: 'shells', ground: 'shells', color: '#3f7fc4', music: 'night', tall: true,
    thanks: ['小船都回家啦！你们的灯，比月亮还亮！'],
    emblem(ctx, { shape, poly }) { // 灯光照着小船
      shape(ctx, '#fff0a0cc', 0, poly(ctx, [-34, -46], [42, 6], [-14, 26]));
      shape(ctx, '#ffd84d', 4, () => ctx.arc(-35, -38, 10, 0, TAU));
      shape(ctx, '#ffffff', 4, poly(ctx, [6, -24], [32, 10], [6, 10]));
      shape(ctx, '#ff7f5c', 4, poly(ctx, [-26, 14], [42, 14], [28, 36], [-14, 36]));
      ctx.strokeStyle = '#8fd6ee'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-42, 42); for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(-32 + i * 21, i % 2 ? 50 : 34, -21 + i * 21, 42); ctx.stroke();
    },
    toy: { // 小灯塔：点一下开灯，再点一下关灯
      play(n) { CP.audio.sfx(n % 2 ? 'star' : 'click'); },
      draw(ctx, { s, t, q, n }) {
        const TAU = kit.TAU, on = n % 2 === 1 ? Math.min(1, q * 3) : 0;
        ctx.save(); ctx.scale(s, s);
        if (on) { // 两道光慢慢转
          const w = Math.cos(t * 1.1);
          for (const j of [-1, 1]) { const L = j * w * 230, G = ctx.createLinearGradient(0, 0, L || 1, 0); G.addColorStop(0, `rgba(255,238,150,${0.85 * on})`); G.addColorStop(1, 'rgba(255,238,150,0)'); ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(0, -56); ctx.lineTo(L, -96); ctx.lineTo(L, -6); ctx.lineTo(0, -42); ctx.fill(); }
          const G = ctx.createRadialGradient(0, -49, 4, 0, -49, 80); G.addColorStop(0, `rgba(255,244,180,${0.9 * on})`); G.addColorStop(1, 'rgba(255,244,180,0)'); ctx.fillStyle = G; ctx.fillRect(-80, -129, 160, 160);
        }
        ctx.beginPath(); ctx.ellipse(0, 50, 50, 15, 0, 0, TAU); kit.blob(ctx, '#8fb7a4', 5);
        const body = () => { ctx.beginPath(); ctx.moveTo(-31, 50); ctx.lineTo(-19, -30); ctx.lineTo(19, -30); ctx.lineTo(31, 50); ctx.closePath(); };
        body(); kit.blob(ctx, '#fff8ea', 5); ctx.save(); body(); ctx.clip(); ctx.fillStyle = '#3f9fc4'; ctx.fillRect(-40, -18, 80, 16); ctx.fillRect(-40, 32, 80, 20); ctx.restore(); body(); ctx.strokeStyle = kit.INK; ctx.lineWidth = 5; ctx.stroke();
        kit.face(ctx, 0, 14, 0.62, on > 0);
        kit.rr(ctx, -16, -64, 32, 30, 6); kit.blob(ctx, on ? '#fff0a0' : '#8c9db5', 4); kit.rr(ctx, -27, -37, 54, 11, 5); kit.blob(ctx, '#5c7391', 4);
        ctx.beginPath(); ctx.moveTo(-23, -63); ctx.quadraticCurveTo(0, -98, 23, -63); ctx.closePath(); kit.blob(ctx, '#f0b545', 4);
        ctx.restore();
      }
    }
  }, g => {
    place(); build();
    const U = CP.util, n = 3 + g.level, R = [172, 152, 136][g.level], dark = [0.62, 0.7, 0.75][g.level], blink = [2.6, 4.2, 6.5][g.level];
    const near = at(y => 0.86 + (y - 420) / 1000, y => 0.94 + (y - 700) / 2500); // 小船越近越大
    // 小船能去的范围：左右、上下
    const AX = at([250, 1180], [105, 615]), AY = at([400, 655], [650, 1185]);
    const mask = document.createElement('canvas'); // 夜色蒙版，半分辨率足够柔和，也更流畅；大小跟着屏幕
    const mc = mask.getContext('2d');
    // 随机摆放小船和惊喜，彼此留出空隙
    const slots = U.shuffle(at([425, 530, 632].flatMap((y, r) => [0, 1, 2, 3].map(i => [535 + (r % 2) * 50 + i * 172, y])),
      [[585, 700], [130, 890], [350, 850], [570, 870], [150, 1035], [380, 1005], [590, 1035], [130, 1180], [355, 1165], [585, 1180]]).map(([x, y]) => ({ x: x + U.rand(-16, 16), y: y + U.rand(-10, 10) })));
    const used = [];
    function take() {
      for (const gap of [210, 180, 145, 0]) {
        const i = slots.findIndex(p => used.every(q => dist(p.x, p.y * 1.4, q.x, q.y * 1.4) > gap));
        if (i >= 0) { used.push(slots[i]); return slots.splice(i, 1)[0]; }
      }
    }
    const ids = U.shuffle(['rain', 'hoist', 'stars', 'shells', 'bridge']), cols = U.shuffle(HULLS);
    const boats = Array.from({ length: n }, (_, i) => {
      const p = take();
      return { id: ids[i], x: p.x, y: p.y, bx: p.x, by: p.y, s: near(p.y), seed: i * 1.7, dir: Math.random() < 0.5 ? -1 : 1, col: cols[i], k: 0, lit: false, glow: 0, flash: 0, next: 1.2 + i * blink / n, home: false };
    });
    const extras = U.shuffle(['bell', 'whale']).slice(0, g.level === 0 ? 1 : 2).map(kind => ({ kind, ...take(), k: 0, on: 0, seen: false, a: 1 }));
    // 回家的航标灯，从右往左，高低随机
    const up = Math.random() < 0.5, lamps = at([1110, 960, 815, 670, 540], [1175, 1080, 980, 885, 790]).map((v, i) => { const side = (i % 2 === 0) === up; return { ...at({ x: v, y: side ? 440 : 620 }, { x: side ? 215 : 520, y: v }), on: false, k: 0 }; });
    const fogs = Array.from({ length: at(10, 13) }, (_, i) => ({ x: i * 160, y: SEA - 2 + (i * 137) % at(390, 800), s: U.rand(0.9, 1.6), v: U.rand(8, 20) * (i % 2 ? 1 : -1) }));
    const L = at({ x: 300, y: 450, tx: 300, ty: 450 }, { x: 330, y: 800, tx: 330, ty: 800 }), fly = at({ x: 420, y: 150, tilt: 0 }, { x: 400, y: 250, tilt: 0 });
    let st = 'seek', touched = false, found = 0, order = [], clear = 0, morph = 0, later = null, tm = 0, lampK = 0, towerK = 0; // seek → lead → dock → tower → clear → end

    const aim = (x, y) => { if (st === 'dock' || st === 'clear') return; touched = true; L.tx = clamp(x, at(110, 70), at(1200, 650)); L.ty = clamp(y - LIFT, at(st === 'tower' ? 200 : 370, st === 'tower' ? 330 : 610), at(650, 1190)); };
    const ease = s => Math.max(0, tm - s); // 一步停留太久就悄悄放宽，乱点也能走完
    const lost = () => boats.filter(b => !b.lit).sort((a, b) => dist(a.x, a.y, L.x, L.y) - dist(b.x, b.y, L.x, L.y))[0];
    const nextLamp = () => lamps.find(p => !p.on);
    const inLight = (o, m) => dist(o.x, o.y - 12, L.x, L.y) < R * m;

    function light(b) {
      b.lit = true; b.flash = 0; found++; order.push(b);
      tm = 0; sfx('good'); burst(b.x, b.y - 50, '#ffe27a', 18); g.say('sea.' + b.id);
      if (found === n) { st = 'lead'; tm = 0; later = ['sea.home', 2.6]; }
      else { if (found === n - 1 && !g.two) later = ['sea.last', 2.6]; g.turn(); }
    }
    // 朝目标平滑移动，限速；返回是否到达
    function sail(b, x, y, v, dt) {
      const d = dist(b.x, b.y, x, y); if (d < 2) return true;
      const q = Math.min(d, Math.min(v, d * 2.4 + 24) * dt), dx = (x - b.x) / d;
      if (d > 20 && Math.abs(dx) > 0.35) b.dir = dx > 0 ? 1 : -1;
      b.x += dx * q; b.y += (y - b.y) / d * q; b.s = near(b.y);
      return false;
    }

    return {
      hello: 'sea.hello',
      hint: () => st === 'seek' ? 'sea.hint' : st === 'tower' ? 'sea.tower' : nextLamp() ? 'sea.homeHint' : 'sea.port',
      busy: () => st === 'dock' || st === 'clear',
      down: aim, move: aim,
      tick(dt) {
        if (Math.floor((tm + dt) / 18) > Math.floor(tm / 18)) g.miss(); // 一步停留很久，说明还不需要加难度
        tm += dt; if (st !== 'seek') lampK = Math.min(1, lampK + dt * 1.5);
        // 探照灯有一点惯性，不会瞬间扫完整片海
        const d = dist(L.x, L.y, L.tx, L.ty);
        if (d > 0.5) { const q = Math.min(1, Math.min(520, d * 8) * dt / d); L.x += (L.tx - L.x) * q; L.y += (L.ty - L.y) * q; }
        const gx = g.over ? at(760, 460) : at(clamp(L.x - 70, 390, 1010), clamp(L.x - 30, 330, 590)), gy = g.over ? at(270, 370) : at(118 + (L.y - 370) * 0.12, 235 + (L.y - 610) * 0.09), f = 1 - Math.exp(-dt * 4), px = fly.x;
        fly.x += (gx - fly.x) * f; fly.y += (gy - fly.y) * f;
        fly.tilt += (clamp((fly.x - px) / Math.max(dt, 0.001) / 1500, -0.22, 0.22) - fly.tilt) * f;
        if (st === 'clear' || g.over) clear = Math.min(1, clear + dt * 0.6);
        if (g.over) { if (morph === 0) sfx('transform'); morph = Math.min(1, morph + dt * 1.5); }
        if (later && (later[1] -= dt) <= 0) { const k = later[0]; later = null; if (!g.over && st !== 'dock') g.say(k); }
        for (const q of fogs) { const f = CP.frame(); q.x += q.v * dt; if (q.x > f.r + 340) q.x = f.l - 340; if (q.x < f.l - 340) q.x = f.r + 340; }

        // 约 12 秒没有新发现，最近的小船会慢慢漂向灯光，越等越快
        const shy = st === 'seek' && tm > 12 ? lost() : null;
        if (shy) {
          const d2 = dist(shy.x, shy.y, L.x, L.y + 12), q = Math.min(1, Math.min(130, 30 + ease(12) * 9) * dt / Math.max(d2, 1));
          if (d2 > 60) { shy.bx = clamp(shy.bx + (L.x - shy.x) * q, ...AX); shy.by = clamp(shy.by + (L.y + 12 - shy.y) * q, ...AY); shy.x = shy.bx; shy.y = shy.by; shy.s = near(shy.y); }
        }
        for (const b of boats) {
          if (b.lit) { b.glow = Math.min(1, b.glow + dt * 2.5); continue; }
          if (g.level === 2) { b.x = b.bx + Math.sin(g.t * 0.35 + b.seed) * 34; b.y = b.by + Math.sin(g.t * 0.27 + b.seed) * 8; } // 稍难：小船轻轻漂
          b.flash = Math.max(0, b.flash - dt); b.next -= dt;
          if (b.next <= 0) { b.next = blink + U.rand(0, 1.2); b.flash = 0.9; }
          if (touched && inLight(b, 0.86 + Math.min(0.5, ease(12) * 0.05))) {
            if (b.k === 0) sfx('click');
            b.k += dt / 0.8; g.wake();
            if (b.k >= 1) light(b);
          }
        }
        for (const e of extras) {
          e.on = Math.max(0, e.on - dt);
          if (st !== 'seek') e.a = Math.max(0, e.a - dt); // 返航时让出航道
          const hit = touched && st === 'seek' && inLight(e, 0.7); e.k = hit ? e.k + dt : 0;
          if (e.k > 0.35 && !e.seen) { // 每个惊喜只响应一次，不打断找船
            e.seen = true; e.on = 2.6; sfx(e.kind === 'bell' ? 'star' : 'splash');
            if (!later && !boats.some(b => !b.lit && b.k > 0)) g.say('sea.' + e.kind);
          }
        }
        if (st === 'lead') {
          order.forEach((b, i) => { // 一艘跟着一艘
            const a = i ? order[i - 1] : L, dd = dist(a.x, a.y, b.x, b.y), gap = i ? 132 : 60;
            if (dd > gap) sail(b, b.x + (a.x - b.x) * (1 - gap / dd), clamp(b.y + (a.y - b.y) * (1 - gap / dd), AY[0], AY[1] + 5), 155, dt);
          });
          for (let i = 1; i < order.length; i++) for (let j = 0; j < i; j++) { // 挤在一起时轻轻让开
            const p = order[i], q = order[j], dx = p.x - q.x || 1, dy = p.y - q.y, d2 = Math.hypot(dx, dy * 1.5);
            if (d2 < 165) { const v = (165 - d2) * 1.6 * dt / Math.max(d2, 1); p.x = clamp(p.x + dx * v, AX[0] - 20, AX[1]); p.y = clamp(p.y + dy * v, AY[0], AY[1] + 10); }
          }
          if (nextLamp()) { // 灯光照着、领头的小船也跟到了，灯就亮；顺序随意，久了只要路过就亮
            for (const p of lamps) if (!p.on && tm > 1 && (tm > 16 || inLight(p, 0.9)) && order.some((b, i) => (!i || tm > 16) && dist(b.x, b.y, p.x, p.y - 10) < 145 + ease(16) * 16)) {
              g.wake(); p.k += dt;
              if (p.k >= 1) { p.on = true; sfx('star'); burst(p.x, p.y - 44, '#ffe27a', 14); if (!nextLamp()) { later = null; g.say('sea.port'); } }
            }
          } else if (dist(L.x, L.y, PORT.x, PORT.y) < 165 + ease(22) * 16) { st = 'dock'; tm = 0; later = null; L.tx = PORT.x; L.ty = PORT.y; }
        } else if (st === 'dock') {
          let all = true;
          order.forEach((b, i) => {
            if (b.home) return;
            if (tm < i * 0.45 || !(sail(b, DOCK[i][0], DOCK[i][1], 170, dt) || dist(b.x, b.y, ...DOCK[i]) < 14)) { all = false; return; }
            b.home = true; b.dir = 1; sfx('star'); burst(b.x, b.y - 60, '#ffe27a', 10);
          });
          if (all || tm > 9) { st = 'tower'; tm = 0; g.say('sea.tower'); }
        } else if (st === 'tower') { // 照亮灯塔，雾就散了；久了会越来越容易
          if (touched && dist(L.x, L.y, LAMP.x, LAMP.y) < 150 + ease(6) * 24) {
            g.wake(); towerK += dt / 1.2;
            if (towerK >= 1) { st = 'clear'; tm = 0; sfx('grow'); burst(LAMP.x, LAMP.y, '#ffe27a', 30); g.say('sea.clear'); L.tx = at(560, 400); L.ty = at(470, 900); }
          }
        } else if (st === 'clear' && tm > 3) { st = 'end'; g.finish('sea.end'); }
      },
      draw(ctx) {
        const t = g.t, a = art, glowK = 0.75 + Math.sin(t * 3) * 0.08, tip = nextLamp(), f = CP.frame();
        CP.backdrop(ctx, 'sea', back);
        // 一排排小波浪
        ctx.lineCap = 'round';
        for (let r = 0; ; r++) {
          const y = SEA + 26 + r * r * 5.2 + r * 24; if (y > f.b + 20) break;
          const w = 16 + r * 5, sp = 150 + r * 16; ctx.strokeStyle = 'rgba(215,238,255,' + (0.32 + r * 0.03) + ')'; ctx.lineWidth = 3 + r * 0.4;
          ctx.beginPath();
          const at0 = t * (7 + r * 3) * (r % 2 ? 1 : -1) + r * 61;
          for (let x = at0 - Math.ceil((at0 - f.l + w) / sp) * sp; x < f.r + w; x += sp) { ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w / 2, y - 8 - r, x, y); ctx.quadraticCurveTo(x + w / 2, y + 7 + r, x + w, y); }
          ctx.stroke();
        }
        ctx.drawImage(a.tower, -100, 120 + TY, 540, 620);
        const items = [...boats, ...extras.filter(e => e.a > 0), ...(lampK > 0 ? lamps.map(p => ({ y: p.y - 30, p })) : [])].sort((p, q) => p.y - q.y);
        for (const o of items) {
          if (o.p) { ctx.save(); ctx.globalAlpha = lampK; lampArt(ctx, o.p, t, o.p === tip); ctx.restore(); }
          else if (o.kind) extraArt(ctx, o, t); else boatArt(ctx, o, t, st === 'lead' && CP.speaking !== o.id);
        }

        // 夜色和雾：先铺满，再把有光的地方擦掉
        const night = 1 - clear;
        if (night > 0) {
          const m = mc, H = (x, y, rx, ry, al) => { m.globalAlpha = al; put(m, a.hole, x, y, rx, ry || rx); };
          const mw = Math.ceil(f.w / 2), mh = Math.ceil(f.h / 2); if (mask.width !== mw || mask.height !== mh) { mask.width = mw; mask.height = mh; }
          m.setTransform(0.5, 0, 0, 0.5, -f.l / 2, -f.t / 2); m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1; m.clearRect(f.l, f.t, f.w + 2, f.h + 2);
          m.fillStyle = 'rgba(44,62,128,' + dark + ')'; m.fillRect(f.l, f.t, f.w + 2, f.h + 2);
          for (const q of fogs) m.drawImage(a.fog, q.x - 210 * q.s, q.y - 90 * q.s + Math.sin(t * 0.4 + q.x * 0.01) * 10, 420 * q.s, 180 * q.s);
          m.globalCompositeOperation = 'destination-out';
          H(L.x, L.y, R * 1.12, R, 1); H(LAMP.x, LAMP.y, 190, 150, 0.85); H(...MOON, 150, 150, 0.8); H(130, 440 + TY, 170, 270, 0.55); H(fly.x, fly.y, 180, 120, 0.4);
          if (st !== 'seek') { H(PORT.x - 20, PORT.y + 20, 220, 130, 0.7); for (const p of lamps) H(p.x, p.y - 26, p.on ? 130 : 90, p.on ? 120 : 90, lampK * (p.on ? 0.9 : 0.55)); }
          for (const b of boats) { if (b.lit) H(b.x, b.y - 36, 138, 118, 0.94 * b.glow); else if (b.flash > 0) H(b.x + b.dir * 78, b.y - 38, 62, 62, clamp(b.flash * 2, 0, 0.9)); }
          ctx.globalAlpha = night; ctx.drawImage(mask, f.l, f.t, mw * 2, mh * 2); ctx.globalAlpha = 1;
        }
        if (st === 'tower') {
          const k = (t * 0.6) % 1; ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(255,230,140,' + (1 - k) + ')'; ctx.beginPath(); ctx.arc(LAMP.x, LAMP.y, 60 + k * 60, 0, TAU); ctx.stroke();
          ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.strokeStyle = '#ffd34f'; ctx.beginPath(); ctx.arc(LAMP.x, LAMP.y, 92, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(towerK, 0, 1)); ctx.stroke();
        }
        if (st === 'lead' && !tip) for (let i = 0; i < 3; i++) { // 码头入口的光圈
          const k = (t * 0.6 + i / 3) % 1; ctx.strokeStyle = 'rgba(255,226,130,' + (1 - k) * 0.9 + ')'; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(PORT.x, PORT.y + 20, 40 + k * 100, 16 + k * 44, 0, 0, TAU); ctx.stroke();
        }
        // 光：灯塔、小船灯、探照灯
        ctx.save();
        { const q = 150 + towerK * 90; ctx.globalAlpha = (0.6 + 0.35 * towerK) * glowK; put(ctx, a.warm, LAMP.x, LAMP.y, q, q); }
        const beam = Math.sin(t * 0.5) * 0.24 + (st === 'seek' ? -0.12 : 0.3), bg = ctx.createLinearGradient(130, 0, 900, 0); // 灯塔慢慢扫光
        bg.addColorStop(0, 'rgba(255,248,212,.7)'); bg.addColorStop(1, 'rgba(255,232,150,0)');
        ctx.save(); ctx.globalAlpha = 0.75; ctx.translate(LAMP.x, LAMP.y); ctx.rotate(beam); ctx.translate(-130, -238); ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(150, 230); ctx.lineTo(900, 160); ctx.lineTo(900, 316); ctx.lineTo(150, 246); ctx.fill(); ctx.restore();
        for (const b of boats) if (b.lit || b.flash > 0) { ctx.globalAlpha = b.lit ? 0.5 * glowK * b.glow : clamp(b.flash * 2, 0, 1); put(ctx, a.warm, b.x + b.dir * 78 * b.s, b.y - 42 * b.s, b.lit ? 80 : 58, b.lit ? 80 : 58); }
        if (night > 0) {
          const ox = fly.x + 62, oy = fly.y + 34, an = Math.atan2(L.y - oy, L.x - ox), len = Math.max(60, dist(ox, oy, L.x, L.y)), w = R * 0.94, sg = ctx.createLinearGradient(ox, oy, L.x, L.y);
          sg.addColorStop(0, 'rgba(255,251,220,.85)'); sg.addColorStop(0.5, 'rgba(255,250,222,.32)'); sg.addColorStop(1, 'rgba(255,232,160,.03)');
          ctx.globalAlpha = night; ctx.fillStyle = sg; ctx.save(); ctx.translate(ox, oy); ctx.rotate(an);
          ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(len, -w); ctx.lineTo(len, w); ctx.lineTo(0, 8); ctx.closePath(); ctx.restore(); ctx.fill();
          put(ctx, a.spot, L.x, L.y, R * 1.12, R);
        }
        ctx.restore();
        // 点亮进度环
        for (const b of boats) if (!b.lit && b.k > 0) {
          ctx.lineCap = 'round'; ctx.lineWidth = 15; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(b.x, b.y - 30, 98, 0, TAU); ctx.stroke();
          ctx.lineWidth = 11; ctx.strokeStyle = '#ffd34f'; ctx.beginPath(); ctx.arc(b.x, b.y - 30, 98, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(b.k, 0, 1)); ctx.stroke();
        }
        CP.hero.draw(ctx, 'anan', fly.x, fly.y + Math.sin(t * 2.4) * 6, 0.62 + morph * 0.3, { hat: CP.save.hat, paint: CP.save.paint, tilt: fly.tilt, morph, happy: st === 'clear' || g.over || boats.some(b => b.lit && b.glow < 1) });
        kit.dots(ctx, found, n, '#ffd34f');
      },
      hand(ctx, p) { // 手指停在光圈下方，和真实操作一致
        const b = lost(), q = nextLamp(), to = st === 'seek' && b ? b : q ? { x: q.x, y: q.y - 20 } : st === 'tower' ? LAMP : PORT;
        kit.handDrag(ctx, { x: L.x, y: L.y + LIFT }, { x: to.x, y: to.y + LIFT - 10 }, p);
      }
    };
  });
})();
