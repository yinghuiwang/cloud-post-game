// 铜铜·修音乐钟：按住齿轮、发条、摇把画圈，钟楼一层层动起来，小门打开，居民出来跳舞
(function () {
  'use strict';
  const CP = window.CP;
  const K = CP.kit;
  const { at, mission, pack, lines, say, blob, rr, dots, hop, clamp, dist, sfx, burst, INK, TAU } = CP.kit;

  lines({
    'clock.hello': say('tongtong', '小队长，音乐钟睡着啦。咱们一起把它叫醒！', '这座大钟不唱歌了。别急，咱们一层一层修！'),
    'clock.gear': say('tongtong', '大齿轮装好啦。按住它，画圆圈！', '齿轮就位！手指按住，转一转！'),
    'clock.spring': say('tongtong', '该上发条啦！按住把手，转呀转！', '发条像小蜗牛，咱们把它卷紧一点！'),
    'clock.door': say('tongtong', '转一转摇把，看看小门后面有谁！', '咦，门后面有人在笑。快转摇把！'),
    'clock.face': say('tongtong', '最后是大钟面！让指针跑起来吧！'),
    'clock.hint': say('tongtong', '手指按住，画个大圆圈！', '往左转，往右转，都可以！', '不用画得很圆，转起来就行！'),
    'clock.good': say('tongtong', '听，齿轮在说谢谢呢！', '转得真顺！这一层修好啦！', '好听吧？这是你转出来的音乐！'),
    'clock.show': say('tongtong', '修好啦！听，大钟唱歌喽！'),
    'clock.end': say('tongtong', '小队长，你转一转，整座楼都跳起舞来啦！', '叮叮咚！这首歌，是咱们一起修出来的！'),
    'clock.in.rain': say('rain', '嘿嘿，门开啦！我要跳个舞！'),
    'clock.in.hoist': say('hoist', '等了好久，终于可以跳舞啦！'),
    'clock.in.stars': say('stars', '真好听呀，我也来转个圈。'),
    'clock.in.shells': say('shells', '音乐一响，我就停不下来啦！'),
    'clock.in.bridge': say('bridge', '大家好，我跳得慢，可是很认真。')
  });

  // 内容表 clock.look：钟楼的样子，按完成次数轮换。再加一座，在新文件里 pack('clock.look', [{ … }]) 就行
  //   id
  //   top     屋顶形状：0 瓦片尖顶，1 圆顶，2 带两座小塔，3 三层叠顶
  //   颜色    wall 墙、brick 砖纹、trim 线脚、room 屋里、paper 墙纸、roof 屋顶、acc 点缀
  pack('clock.look', [
    { id: 'gable', top: 0, wall: '#f6dcae', brick: '#e8c48b', trim: '#fff6e0', room: '#8f6a5c', paper: '#a27a68', roof: '#3f8f86', acc: '#e8704f' },
    { id: 'dome', top: 1, wall: '#bcd8ea', brick: '#9dc2da', trim: '#f6fbff', room: '#7b6a8e', paper: '#8a789c', roof: '#e58a4a', acc: '#ffcf4f' },
    { id: 'manor', top: 2, wall: '#f2b79a', brick: '#e29d7f', trim: '#fff1dc', room: '#7a7358', paper: '#8b8469', roof: '#4a6fb0', acc: '#ffd86b' },
    { id: 'pagoda', top: 3, wall: '#cfe0a8', brick: '#b5cb88', trim: '#fffbe6', room: '#7a6078', paper: '#8c7089', roof: '#d2603f', acc: '#5fb8c4' }
  ]);
  // 内容表 clock.tune：钟楼的小调，按完成次数轮换，请自己编。再加一首，在新文件里 pack('clock.tune', [{ … }]) 就行
  //   id
  //   notes   五句，每句八个音，一层楼用一句；最后表演时奏第一句和第五句。只用 0~3：do mi sol 高音 do
  pack('clock.tune', [
    { id: 'morning', notes: [[0, 1, 0, 2, 1, 2, 3, 2], [2, 2, 1, 3, 2, 1, 0, 1], [1, 0, 1, 2, 3, 3, 2, 3], [3, 2, 1, 1, 2, 0, 1, 2], [0, 2, 1, 3, 2, 3, 1, 0]] },
    { id: 'evening', notes: [[2, 1, 2, 0, 1, 1, 2, 3], [3, 1, 3, 2, 2, 0, 1, 0], [0, 0, 2, 1, 3, 1, 2, 2], [1, 3, 2, 3, 0, 2, 1, 1], [3, 2, 0, 1, 2, 1, 3, 0]] }
  ]);
  const HW = 250, BASE = 44, FH = 268, TH = 300, RH = 210; // 半宽、台阶、楼层、钟面层、屋顶
  const BRASS = '#eebb52', COPPER = '#d08a52', MINT = '#6fbfa4', CREAM = '#fff6e0', WOOD = '#c98f58', RED = '#e8704f';
  const spring = t => { const u = clamp(t, 0, 1) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; };

  function cogPath(c, r, n, d) {
    c.beginPath();
    for (let j = 0; j < n; j++) for (const [a, e] of [[-.27, 0], [-.15, d], [.15, d], [.27, 0]]) { const w = (j + a) * TAU / n; c.lineTo(Math.cos(w) * (r + e), Math.sin(w) * (r + e)); }
    c.closePath();
  }
  function cog(c, x, y, r, n, rot, col, d) {
    c.save(); c.translate(x, y); c.rotate(rot);
    cogPath(c, r, n, d || 13); blob(c, col, 5);
    c.beginPath(); c.arc(0, 0, r * .82, 0, TAU); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 4; c.stroke();
    const k = r > 55 ? 5 : 4;
    for (let i = 0; i < k; i++) { c.save(); c.rotate(i * TAU / k); c.beginPath(); c.arc(0, 0, r * .68, -.4, .4); c.arc(0, 0, r * .34, .28, -.28, true); c.closePath(); blob(c, 'rgba(70,46,52,.75)', 4); c.restore(); }
    c.beginPath(); c.arc(0, 0, r * .2, 0, TAU); blob(c, CREAM, 4);
    c.restore();
  }
  function tune(c, x, y, s, col) { // 小音符
    c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-.12);
    for (const [ink, w] of [[1, 6], [0, 0]]) {
      c.beginPath(); c.ellipse(-6, 14, 10, 7.5, -.4, 0, TAU); c.moveTo(1, 13); c.lineTo(1, -20); c.quadraticCurveTo(18, -16, 14, 2); c.quadraticCurveTo(13, -8, 5, -9); c.lineTo(5, 13); c.closePath();
      if (ink) { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); } else { c.fillStyle = col; c.fill(); }
    }
    c.restore();
  }

  mission('clock', {
    name: '修音乐钟', by: 'tongtong', host: 'boss', ground: 'bridge', color: '#c07a3c', music: 'play', tall: true,
    thanks: ['大钟又唱歌啦！以后送信，我都踩着拍子走。'],
    emblem(ctx, { shape, poly }) { // 齿轮钟面
      shape(ctx, '#d08a52', 4, () => { for (let j = 0; j < 10; j++) for (const [a, e] of [[-.27, 34], [-.15, 45], [.15, 45], [.27, 34]]) { const w = (j + a) * TAU / 10; ctx.lineTo(Math.cos(w) * e, Math.sin(w) * e); } ctx.closePath(); });
      shape(ctx, '#fff6e0', 4, () => ctx.arc(0, 0, 26, 0, TAU));
      shape(ctx, '#2f6b55', 0, poly(ctx, [-4, 3], [0, -20], [4, 3]));
      shape(ctx, '#e8704f', 0, poly(ctx, [-2, -4], [15, 8], [-3, 4]));
      shape(ctx, '#eebb52', 3, () => ctx.arc(0, 0, 5, 0, TAU));
    },
    toy: { // 八音盒：点一下，盖子打开，小桨叶转着唱歌
      play(n) { const tune = n % 2 ? [0, 2, 4, 3, 5, 4, 2, 0] : [4, 2, 3, 1, 2, 0, 1, 4]; tune.forEach((k, i) => setTimeout(() => { if (CP.sceneName === 'toys') CP.audio.note(k); }, 250 + i * 300)); },
      draw(ctx, { s, t, q, n }) {
        const on = q < 2.9, up = on ? Math.min(1, q * 4) * Math.min(1, (2.9 - q) * 4) : 0;
        ctx.save(); ctx.scale(s, s);
        ctx.save(); ctx.translate(0, -6); ctx.scale(1, 0.18 + up * 0.82); K.rr(ctx, -50, -46, 100, 46, 12); K.blob(ctx, '#8a5a3a', 4); K.rr(ctx, -39, -36, 78, 30, 8); ctx.fillStyle = '#bfe4d2'; ctx.fill(); ctx.restore();
        if (up > 0) { // 弹出来的小桨叶
          ctx.save(); ctx.translate(0, -8 - 46 * up); ctx.strokeStyle = K.INK; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 46 * up); ctx.stroke();
          const w = Math.cos(t * 9); for (const j of [-1, 1]) { ctx.beginPath(); ctx.ellipse(j * w * 22, 0, Math.abs(w) * 21 + 3, 6, 0, 0, TAU); K.blob(ctx, j > 0 ? '#f0b545' : '#6fc3b0', 3); }
          ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); K.blob(ctx, '#fff6e0', 3); ctx.restore();
          for (let i = 0; i < 3; i++) { const p = (q * 0.8 + i / 3) % 1, x = (i - 1) * 40 + Math.sin(p * 7) * 8, y = -50 - p * 70; ctx.save(); ctx.globalAlpha = Math.sin(p * Math.PI) * up; ctx.fillStyle = ['#ff8f5c', '#35a9c9', '#6fb52e'][(i + n) % 3]; ctx.beginPath(); ctx.ellipse(x, y, 8, 6, -0.3, 0, TAU); ctx.fill(); ctx.fillRect(x + 5, y - 24, 4, 24); ctx.restore(); }
        }
        K.rr(ctx, -54, -8, 108, 56, 13); K.blob(ctx, '#c98a52', 5); K.rr(ctx, -54, -8, 108, 13, 6); K.blob(ctx, '#e7b274', 4);
        ctx.save(); ctx.translate(-20, 27); ctx.rotate(on ? t * 2.4 : 0); for (let j = 0; j < 8; j++) { ctx.rotate(TAU / 8); ctx.fillStyle = '#eebb52'; ctx.fillRect(-4, -18, 8, 9); } ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); K.blob(ctx, '#eebb52', 3); ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); K.blob(ctx, '#fff6e0', 2); ctx.restore();
        K.face(ctx, 20, 24, 0.75, on);
        ctx.save(); ctx.translate(58, 20); ctx.scale(1, on ? Math.cos(t * 5) : 1); ctx.strokeStyle = K.INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(8, 0); ctx.stroke(); for (const j of [-1, 1]) { ctx.beginPath(); ctx.arc(14, j * 9, 8, 0, TAU); K.blob(ctx, '#eebb52', 3); } ctx.restore();
        ctx.restore();
      }
    }
  }, g => {
    CP.hero.warm('tongtong');
    const U = CP.util, turn = list => list[g.times % list.length], look = turn(pack('clock.look')), roofKind = look.top, tunes = turn(pack('clock.tune')).notes;
    const plan = [['gear', 'spring', 'door', 'face'], ['gear', 'door', 'spring', 'door', 'face'], ['spring', 'gear', 'door', 'door', 'face']][g.level];
    const NEED = [3.6, 3.7, 4.2][g.level] * TAU, EASY = [1.25, 1.1, 1][g.level], last = plan.length - 1;
    const folk = U.shuffle(['rain', 'hoist', 'stars', 'shells', 'bridge']);
    // 楼层：p 进度（弧度），rot 转到哪里，goal 要转到哪里，lit 亮灯
    const floors = plan.map((kind, i) => ({ kind, i, y: -(BASE + i * FH + (kind === 'face' ? TH : FH) / 2), p: 0, rot: 0, goal: 0, lit: 0, note: 0, on: false, fit: 0, who: [], dir: 1 }));
    const dancers = [];
    floors.filter(f => f.kind === 'door').forEach(f => { for (const s of [-1, 1]) { const d = { id: folk[dancers.length], s, f, out: 0, open: 0 }; f.who.push(d); dancers.push(d); } });
    const TOP = BASE + last * FH + TH, TALL = TOP + RH;
    const bits = [];                                       // 飘起来的音符
    const cam = { y: floors[0].y, z: 1.22 }, fly = { x: CP.W + 140 + CP.view.mx, y: 170, morph: 0, tilt: 0 };
    // CX 钟楼中线，MID 正在修的那层停在多高（竖版放低，手指够得着），PARK 铜铜等在哪里，END 表演时广场的高度
    const CX = CP.W / 2, MID = at(392, 800), PARK = at([1115, 235], [548, 262]), END = at(655, 1000);
    // bring 铜铜送零件 / turn 画圈 / done 这层动起来 / show 全楼表演
    let cur = 0, st = 'bring', tm = -0.6, px = 0, py = 0, stroke = 0, played = 0, bell = 0, showN = 0, noteT = 0, praise = 0;
    let talking = false, talkNo = 0, pend = '';
    function chat(k) { const no = ++talkNo; talking = true; pend = ''; g.say(k).then(() => { if (no === talkNo) talking = false; }); }
    const later = k => { if (talking) pend = k; else chat(k); };

    const F = () => floors[cur], R = k => k === 'face' ? 104 : k === 'door' ? 58 : k === 'spring' ? 74 : 76;
    const hub = f => f.kind === 'door' ? f.y - 4 : f.y;     // 转动的中心
    const sx = x => CX + x * cam.z, sy = y => MID + (y - cam.y) * cam.z;

    function ring(f, i, vol) { // 响一个音，飘出一个音符
      CP.audio.note(i); bell = Math.min(1, bell + (vol || .3));
      const a = U.rand(-2.6, -.5), r = (R(f.kind) + 16) * (st === 'show' ? 2.2 : 1);
      bits.push({ x: Math.cos(a) * r, y: hub(f) + Math.sin(a) * r, vx: U.rand(-40, 40), t: 0, c: ['#ffd84f', '#7fd6c0', '#ff9f7a', '#8fc6ff'][i], s: U.rand(.95, 1.3) });
    }
    function push(rad, signed) {
      const f = F();
      if (st !== 'turn') return;
      f.p += rad * EASY * (1 + Math.max(0, tm - 7) / 3);  // 转了很久还没好，就越来越省力
      f.goal += signed; if (signed) f.dir = Math.sign(signed);
      const k = Math.min(8, Math.floor(f.p / NEED * 8));
      if (k > f.note) { f.note = k; ring(f, tunes[f.i][k - 1]); }
      if (f.kind === 'door') f.who.forEach((d, i) => { if (!d.on && f.p > NEED * (i ? .98 : .5)) { d.on = true; sfx('pop'); burst(sx(d.s * 160), sy(f.y), look.acc, 10); later('clock.in.' + d.id); } });
      if (f.p >= NEED) {
        f.on = true; st = 'done'; tm = 0; sfx('good');
        for (const s of [-1, 1]) burst(sx(s * 150), sy(f.y - 60), '#ffe27a', 9);
        if (f.kind !== 'door' && f.kind !== 'face' && praise++ < 2) later('clock.good');
      }
    }

    function step(dt) {
      tm += dt;
      const f = F(), hx = sx(0), hy = sy(hub(f)); let [gx, gy] = PARK;
      if (st === 'bring') {
        const k = clamp(tm / 1.25, 0, 1);
        if (tm < 1.25) { gx = PARK[0] + (hx + 6 - PARK[0]) * U.ease(k); gy = PARK[1] + (hy - 205 - PARK[1]) * U.ease(k); }
        if (tm > 1.2 && !f.fit) { f.fit = .01; sfx('drop'); }
        if (tm > 1.85) { st = 'turn'; tm = 0; f.fit = 1; if (cur) later('clock.' + f.kind); }
        fly.x += (gx - fly.x) * (1 - Math.exp(-dt * 9)); fly.y += (gy - fly.y) * (1 - Math.exp(-dt * 9));
      } else if (st !== 'show') {
        fly.x += (gx - fly.x) * (1 - Math.exp(-dt * 3.4)); fly.y += (gy - fly.y) * (1 - Math.exp(-dt * 3.4));
        if (st === 'turn' && cur === 0 && g.idle > 3.2 && !f.told) { f.told = true; later('clock.' + f.kind); }
        if (st === 'done' && tm > (f.kind === 'door' ? 2.4 : 1.7)) {
          if (cur === last) { st = 'show'; tm = 0; sfx('transform'); chat('clock.show'); }
          else { cur++; st = 'bring'; tm = 0; sfx('hoist'); g.turn(); }
        }
      } else show(dt);
      if (st !== 'show') { // 镜头
        const e = 1 - Math.exp(-dt * 4); cam.y += ((F().kind === 'face' ? F().y - 10 : F().y) - cam.y) * e;
      }
    }
    // 镜头拉远，钟楼把整首小调奏一遍，居民到广场上跳舞
    function show(dt) {
      const z = at(620, 890) / (TALL + 70), k = U.ease(clamp(tm / 1.6, 0, 1));
      cam.z += (z - cam.z) * (1 - Math.exp(-dt * 3.2));
      const want = (END - MID) / cam.z; cam.y += (-want - cam.y) * (1 - Math.exp(-dt * 4)); // 地面停在画面下方
      fly.x += (at(1018, 606) - fly.x) * (1 - Math.exp(-dt * 3)); fly.y += ((tm < 1.6 ? at(330, 760) : at(532, 1115)) - fly.y) * (1 - Math.exp(-dt * 3)); fly.morph = clamp((tm - 1) / 1.1, 0, 1);
      dancers.forEach((d, i) => { d.land = clamp((tm - 1.7 - i * .2) / .9, 0, 1); });
      if (k >= 1 && (noteT -= dt) <= 0 && showN < 16) {
        const f = floors[Math.min(last, Math.floor(showN / 16 * plan.length))]; noteT = .3;
        ring(f, tunes[showN < 8 ? 0 : 4][showN % 8], .5); showN++;
        if (showN % 4 === 0) burst(CX + U.rand(-260, 260), at(U.rand(90, 260), U.rand(180, 520)), U.pick(['#ffe27a', '#8fe3ff', '#b6f09a', '#ffab7a']), 12);
      }
      if (showN >= 16 && tm > 7.4) g.finish('clock.end');
    }

    // ---------- 静态部分：画进离屏画布 ----------
    let scene = null;
    function build(px) {
      const mk = (w, h, k, draw) => { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const q = c.getContext('2d'); q.scale(k, k); q.lineJoin = q.lineCap = 'round'; draw(q); return c; };
      const rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(77 + pack('clock.look').indexOf(look));
      const M = CP.bleed() + 20, WW = CP.W + M * 2; // 两侧多画一点，铺满宽屏
      // 远处小镇：两层屋顶
      const town = mk(WW, 640, Math.min(px, 2), c => {
        c.translate(M, 0); c.beginPath(); c.rect(-M, 0, WW, 640); c.clip();
        for (const [y, cols, win, h0] of [[150, ['#a9cfd8', '#b9d6d2', '#9cc6d6'], '#d8ecec', 120], [230, ['#f0c9a0', '#e6b494', '#c9d6a6', '#f3d9b0'], '#fff4d0', 90]]) {
          let x = -30 - M, i = 0;
          while (x < CP.W + 20 + M) {
            const w = 82 + rnd() * 60, h = h0 + rnd() * 70, col = cols[i++ % cols.length];
            c.fillStyle = col; c.fillRect(x, y + 130 - h, w - 6, 700);
            c.fillStyle = y > 200 ? ['#c9705a', '#6f9a94', '#8a7fae'][i % 3] : '#88b4c6'; c.beginPath();
            if (i % 3) { c.moveTo(x - 9, y + 132 - h); c.lineTo(x + w / 2 - 3, y + 78 - h); c.lineTo(x + w + 3, y + 132 - h); } else { c.moveTo(x - 6, y + 132 - h); c.quadraticCurveTo(x + w / 2, y + 60 - h, x + w, y + 132 - h); }
            c.fill(); c.fillStyle = win;
            for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { rr(c, x + 15 + a * (w / 2 - 6), y + 148 - h + b * 40, 18, 25, 8); c.fill(); }
            x += w;
          }
        }
      });
      const TW = 720, tower = mk(TW, TALL + 130, px, c => { c.translate(TW / 2, TALL + 60); towerArt(c, rnd); });
      return { town, tower, TW, M, WW };
    }
    function skyArt(c) { // 天空、太阳：按屏幕像素画，铺满整块屏幕
      const q = c.createLinearGradient(0, 0, 0, CP.H), X = at(215, 150), Y = at(190, 270); q.addColorStop(0, '#7cc4e8'); q.addColorStop(.55, '#c8e9ee'); q.addColorStop(1, '#ffeac2'); c.fillStyle = q; CP.flood(c);
      const s = c.createRadialGradient(X, Y, 30, X, Y, 330); s.addColorStop(0, 'rgba(255,240,170,.95)'); s.addColorStop(.2, 'rgba(255,240,170,.5)'); s.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = s; c.fillRect(X - 330, Y - 330, 660, 660);
      c.beginPath(); c.arc(X, Y, 52, 0, TAU); c.fillStyle = '#fff3b8'; c.fill();
    }

    function towerArt(c, rnd) {
      const L = look;
      // 台阶
      rr(c, -320, -20, 640, 34, 12); blob(c, '#cdb9a4', 5); rr(c, -292, -BASE, 584, 32, 10); blob(c, '#e2d1bb', 5);
      floors.forEach(f => {
        const h = f.kind === 'face' ? TH : FH, b = f.y + h / 2, t = f.y - h / 2;
        const q = c.createLinearGradient(-HW, 0, HW, 0); q.addColorStop(0, L.wall); q.addColorStop(.75, L.wall); q.addColorStop(1, L.brick);
        c.beginPath(); c.rect(-HW, t, HW * 2, h); blob(c, q, 6);
        c.save(); c.beginPath(); c.rect(-HW + 3, t, HW * 2 - 6, h); c.clip();
        for (let y = t + 26, k = 0; y < b - 20; y += 25, k++) for (const s of [-1, 1]) { rr(c, s * 236 - 22 + (k % 2 ? 7 : -7), y, 40, 17, 5); c.fillStyle = rnd() < .75 ? L.brick : L.trim; c.fill(); }
        c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-HW, t, 9, h); c.restore();
        if (f.kind === 'face') { // 钟面层：四角花纹
          c.beginPath(); c.arc(0, f.y, 140, 0, TAU); blob(c, L.acc, 6); c.beginPath(); c.arc(0, f.y, 126, 0, TAU); blob(c, L.trim, 5);
          for (const a of [-1, 1]) for (const d of [-1, 1]) { c.beginPath(); c.arc(a * 176, f.y + d * 100, 15, 0, TAU); blob(c, L.acc, 4.5); c.beginPath(); c.arc(a * 176, f.y + d * 100, 6, 0, TAU); c.fillStyle = L.trim; c.fill(); }
        } else { // 剖开的房间
          c.beginPath(); c.moveTo(-204, b - 18); c.lineTo(-204, t + 70); c.quadraticCurveTo(-204, t + 24, -150, t + 24); c.lineTo(150, t + 24); c.quadraticCurveTo(204, t + 24, 204, t + 70); c.lineTo(204, b - 18); c.closePath();
          blob(c, L.trim, 6); c.save(); c.translate(0, f.y + 3); c.scale(.95, .92); c.translate(0, -f.y - 3); c.fillStyle = L.room; c.fill(); c.clip();
          c.fillStyle = L.paper;
          if (f.i % 2) for (let x = -210; x < 220; x += 44) c.fillRect(x, t, 20, h);
          else for (let y = t + 40, k = 0; y < b; y += 38, k++) for (let x = -210 + k % 2 * 25; x < 220; x += 50) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-7, -7, 14, 14); c.restore(); }
          c.fillStyle = '#c08a5a'; c.fillRect(-220, b - 46, 440, 60); c.fillStyle = 'rgba(80,45,35,.25)'; c.fillRect(-220, b - 46, 440, 6); for (let x = -180; x < 220; x += 62) c.fillRect(x, b - 40, 3, 40);
          const s = c.createLinearGradient(0, t + 20, 0, t + 90); s.addColorStop(0, 'rgba(30,15,40,.4)'); s.addColorStop(1, 'rgba(30,15,40,0)'); c.fillStyle = s; c.fillRect(-220, t, 440, 100);
          c.restore();
        }
        rr(c, -HW - 22, t - 11, HW * 2 + 44, 24, 10); blob(c, L.trim, 5); // 腰线
        c.fillStyle = L.acc; for (let x = -240; x <= 240; x += 40) { c.beginPath(); c.arc(x, t + 1, 5, 0, TAU); c.fill(); }
      });
      // 屋顶
      const y = -TOP, F2 = L.roof;
      const tiles = (h, w) => { c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = 5; for (let r = 0; r < 6; r++) for (let x = -300 + r % 2 * 24; x < 300; x += 48) { c.beginPath(); c.arc(x, y - 14 - r * 34, 24, .25, Math.PI - .25); c.stroke(); } c.restore(); };
      if (roofKind === 0) { c.beginPath(); c.moveTo(-HW - 34, y - 8); c.quadraticCurveTo(-90, y - 60, -16, y - RH + 26); c.quadraticCurveTo(0, y - RH + 8, 16, y - RH + 26); c.quadraticCurveTo(90, y - 60, HW + 34, y - 8); c.closePath(); blob(c, F2, 6); tiles(); }
      else if (roofKind === 1) { c.beginPath(); c.moveTo(-HW - 10, y - 8); c.bezierCurveTo(-HW - 10, y - 120, -120, y - RH + 24, 0, y - RH + 20); c.bezierCurveTo(120, y - RH + 24, HW + 10, y - 120, HW + 10, y - 8); c.closePath(); blob(c, F2, 6); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 8; for (const s of [-1, 1]) for (const w of [205, 128]) { c.beginPath(); c.moveTo(s * w, y - 18); c.quadraticCurveTo(s * w * .9, y - 130, s * w * .22, y - 180); c.stroke(); } }
      else if (roofKind === 2) { for (const s of [-1, 1]) { rr(c, s * 214 - 34, y - 78, 68, 74, 6); blob(c, L.wall, 5); c.beginPath(); c.moveTo(s * 214 - 48, y - 74); c.lineTo(s * 214, y - 140); c.lineTo(s * 214 + 48, y - 74); c.closePath(); blob(c, F2, 5); rr(c, s * 214 - 12, y - 58, 24, 34, 12); blob(c, L.acc, 4); }
        c.beginPath(); c.moveTo(-176, y - 8); c.lineTo(-140, y - 120); c.lineTo(-60, y - RH + 20); c.lineTo(60, y - RH + 20); c.lineTo(140, y - 120); c.lineTo(176, y - 8); c.closePath(); blob(c, F2, 6); tiles(); }
      else { [[HW + 30, 0, 66], [180, 58, 62], [112, 112, 70]].forEach(([w, h, k]) => { c.beginPath(); c.moveTo(-w, y - 8 - h); c.lineTo(-w + 30, y - 8 - h - k); c.lineTo(w - 30, y - 8 - h - k); c.lineTo(w, y - 8 - h); c.closePath(); blob(c, h === 58 ? L.trim : F2, 6); }); }
      // 挂钟的小拱窗
      c.beginPath(); c.moveTo(-54, y - 14); c.lineTo(-54, y - 84); c.arc(0, y - 84, 54, Math.PI, 0); c.lineTo(54, y - 14); c.closePath(); blob(c, L.trim, 6);
      c.beginPath(); c.moveTo(-40, y - 14); c.lineTo(-40, y - 84); c.arc(0, y - 84, 40, Math.PI, 0); c.lineTo(40, y - 14); c.closePath(); blob(c, '#54476a', 4);
    }

    // ---------- 会动的部分 ----------
    const room = (c, f) => { const h = FH; rr(c, -194, f.y - h / 2 + 30, 388, h - 54, 40); };
    function shaft(c, f, x) { // 把力气传到上一层的转轴
      const t = f.y - FH / 2 + 24, b = f.y + FH / 2 - 20;
      c.save(); rr(c, x - 9, t, 18, b - t, 6); blob(c, '#e9d3a2', 4); c.clip(); c.strokeStyle = COPPER; c.lineWidth = 7;
      for (let y = t - 30 + (f.rot * 12 % 26 + 26) % 26; y < b + 20; y += 26) { c.beginPath(); c.moveTo(x - 14, y + 12); c.lineTo(x + 14, y - 6); c.stroke(); }
      c.restore();
    }
    function part(c, f) { // 铜铜送来的主要零件，原点是转动中心
      const r = f.rot;
      if (f.kind === 'gear') cog(c, 0, 0, 76, 16, r, BRASS);
      else if (f.kind === 'spring') {
        c.save(); c.rotate(r);
        for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 48, 0, 40, 32, 0, 0, TAU); blob(c, BRASS, 5.5); c.beginPath(); c.ellipse(s * 52, 0, 19, 14, 0, 0, TAU); blob(c, '#7a5648', 4.5); }
        rr(c, -24, -17, 48, 34, 12); blob(c, COPPER, 5); c.beginPath(); c.arc(0, 0, 8, 0, TAU); blob(c, CREAM, 4); c.restore();
      } else if (f.kind === 'door') {
        cog(c, 0, 0, 50, 12, r, COPPER, 11); c.save(); c.rotate(r); rr(c, -10, -12, 72, 24, 12); blob(c, WOOD, 5); c.beginPath(); c.arc(50, 0, 19, 0, TAU); blob(c, RED, 5); c.beginPath(); c.arc(45, -6, 5, 0, TAU); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill(); c.restore();
      } else for (const [a, w, l, col] of [[r / 12 + .9, 10, 56, '#2f6b55'], [r, 8, 88, RED]]) { // 时针、分针
        c.save(); c.rotate(a); c.beginPath(); c.moveTo(-w, 16); c.lineTo(-w * .8, -l * .55); c.lineTo(-w * 1.7, -l * .58); c.lineTo(0, -l); c.lineTo(w * 1.7, -l * .58); c.lineTo(w * .8, -l * .55); c.lineTo(w, 16); c.closePath(); blob(c, col, 5); c.restore();
      }
      if (f.kind === 'face') { c.beginPath(); c.arc(0, 0, 13, 0, TAU); blob(c, BRASS, 5); }
    }
    function floorArt(c, f) {
      const k = clamp(f.p / NEED, 0, 1), y = hub(f), b = f.y + FH / 2 - 22, top = f.y - (f.kind === 'face' ? TH : FH) / 2 + 1;
      for (let i = 0; i < 8; i++) { // 每响一个音，楼层上方亮一盏小灯
        const on = f.note > i, x = -140 + i * 40;
        if (on) { c.beginPath(); c.arc(x, top, 19 + 3 * Math.sin(g.t * 5 + i), 0, TAU); c.fillStyle = 'rgba(255,208,80,.45)'; c.fill(); }
        c.beginPath(); c.arc(x, top, 8.5, 0, TAU); blob(c, on ? '#ffd23f' : '#cbb9a6', 3.5);
      }
      if (f.lit > 0 && f.kind !== 'face') { // 屋里亮起暖光
        const q = c.createRadialGradient(0, f.y, 30, 0, f.y, 235); q.addColorStop(0, `rgba(255,222,130,${.62 * f.lit})`); q.addColorStop(1, `rgba(255,190,100,${.16 * f.lit})`);
        room(c, f); c.fillStyle = q; c.fill();
      }
      if (f.kind === 'gear') {
        shaft(c, f, 172);
        c.strokeStyle = INK; c.lineWidth = 15; c.beginPath(); c.moveTo(-130, y + 44); c.lineTo(-130, b); c.moveTo(0, y); c.lineTo(0, b); c.stroke(); c.strokeStyle = WOOD; c.lineWidth = 7; c.stroke();
        cog(c, -124, y + 34, 43, 9, -f.rot * 16 / 9 + .2, MINT, 12); cog(c, 118, y - 46, 40, 8, -f.rot * 2 + .35, RED, 12);
      } else if (f.kind === 'spring') {
        shaft(c, f, 172);
        c.beginPath(); c.arc(0, y, 96, 0, TAU); blob(c, '#f3dcae', 6);
        c.beginPath(); // 发条越转越紧
        const turns = 3 + k * 3; for (let a = 0; a <= turns * TAU; a += .22) { const r = 12 + (76 - k * 12) * a / (turns * TAU); c.lineTo(Math.cos(a + f.rot) * r, y + Math.sin(a + f.rot) * r); }
        c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); c.strokeStyle = MINT; c.lineWidth = 4; c.stroke();
        const a = Math.sin(f.on ? g.t * 3.4 : f.rot * .5) * (f.on ? .38 : .16); // 摆锤
        c.save(); c.translate(-148, y - 88); c.rotate(a * .8); rr(c, -5, 0, 10, 122, 4); blob(c, BRASS, 4); c.translate(0, 130); c.beginPath(); c.arc(0, 0, 25, 0, TAU); blob(c, COPPER, 5);
        if (roofKind % 2) CP.art.star(c, 0, 0, 14); else { c.beginPath(); c.arc(0, 0, 12, 0, TAU); blob(c, CREAM, 4); } c.restore();
      } else if (f.kind === 'door') {
        for (const d of f.who) {
          const x = d.s * 134, e = clamp(d.open, 0, 1.1), hinge = d.s * 48;
          const arch = w => { c.beginPath(); c.moveTo(-48 * w, b); c.lineTo(-48 * w, b - 108); c.arc(0, b - 108, 48 * w, Math.PI, 0); c.lineTo(48 * w, b); c.closePath(); };
          c.save(); c.translate(x, 0); arch(1.12); blob(c, look.trim, 5); arch(1); blob(c, '#ffd98a', 4);
          c.save(); arch(1); c.clip(); c.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 10; i++) { c.beginPath(); c.moveTo(0, b - 70); c.arc(0, b - 70, 150, i * TAU / 10 + g.t * .3, i * TAU / 10 + .3 + g.t * .3); c.fill(); } c.restore();
          c.save(); c.translate(hinge, 0); c.scale(Math.max(.13, 1 - e * .87), 1); c.translate(-hinge, 0); arch(1); blob(c, look.roof, 5);
          rr(c, -30, b - 116, 60, 48, 20); blob(c, look.acc, 4); rr(c, -30, b - 56, 60, 40, 8); blob(c, look.acc, 4); c.beginPath(); c.arc(-hinge * .72, b - 62, 6, 0, TAU); blob(c, BRASS, 3.5); c.restore(); c.restore();
        }
      } else { // 钟面
        c.beginPath(); c.arc(0, y, 118, 0, TAU); blob(c, f.lit > .5 ? '#fff8dc' : '#efe6d2', 5);
        for (let i = 0; i < 12; i++) {
          const a = i * TAU / 12 - TAU / 4, on = k * 12 > i;
          if (on) { c.beginPath(); c.arc(Math.cos(a) * 97, y + Math.sin(a) * 97, 17, 0, TAU); c.fillStyle = 'rgba(255,205,80,.4)'; c.fill(); }
          c.beginPath(); c.arc(Math.cos(a) * 97, y + Math.sin(a) * 97, i % 3 ? 7 : 11, 0, TAU); blob(c, on ? '#ffd23f' : '#cdbfae', 3.5);
        }
        CP.kit.face(c, 0, y + 34, 1.15, f.lit > .2);
      }
      if (f.fit > 0) { c.save(); c.translate(0, y); const e = 1 + .16 * Math.sin(Math.min(1, f.fit) * Math.PI); c.scale(e, e); part(c, f); c.restore(); }
      else { c.save(); c.setLineDash([6, 13]); c.beginPath(); c.arc(0, y, R(f.kind) * .8, 0, TAU); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 5; c.stroke(); c.restore(); }
      const dark = (1 - f.lit) * (f === F() ? .12 : .5); // 没修好的楼层暗一些
      if (dark > .02) { if (f.kind === 'face') { c.beginPath(); c.arc(0, y, 121, 0, TAU); } else room(c, f); c.fillStyle = `rgba(44,34,74,${dark})`; c.fill(); }
      if (f.kind === 'door' && st !== 'show') for (const d of f.who) if (d.out > 0) folkArt(c, d, d.s * 134, b + 14 - Math.sin(Math.min(1, d.out) * Math.PI) * 46, .74 * spring(d.out));
    }
    function folkArt(c, d, x, y, s) {
      const q = (g.t * .55 + dancers.indexOf(d) * .3) % 2, dance = d.on && d.out >= 1;
      c.save(); c.translate(x, y); if (dance) c.rotate(Math.sin(g.t * 6 + d.s) * .07);
      CP.art.resident(c, d.id, 0, 0, s, { happy: true, wave: true, talk: CP.speaking === d.id, ...(dance && q < 1 ? { trick: d.s > 0 ? 'spin' : 'jump', tt: q } : {}) }); c.restore();
    }
    function guide(c, f) { // 进度圈和转动箭头
      const y = hub(f), r = R(f.kind) + 34, k = clamp(f.p / NEED, 0, 1);
      c.save(); c.translate(0, y); c.lineCap = 'round';
      c.beginPath(); c.arc(0, 0, r, 0, TAU); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 11; c.stroke();
      if (k > 0) { for (const [col, w] of [[INK, 17], ['#ffcf3f', 10]]) { c.beginPath(); c.arc(0, 0, r, -TAU / 4, -TAU / 4 + k * TAU); c.strokeStyle = col; c.lineWidth = w; c.stroke(); } }
      if (!g.held) { c.rotate(f.rot * .3 + g.t * 1.1); for (const h of [0, Math.PI]) { c.save(); c.rotate(h); c.beginPath(); c.moveTo(r - 15, -8); c.lineTo(r + 15, -8); c.lineTo(r, 16); c.closePath(); blob(c, '#fff', 4); c.restore(); } }
      c.restore();
    }
    function roofLive(c) {
      const y = -TOP, lift = st === 'show' ? spring((tm - 1.2) / .8) : 0;
      c.save(); c.translate(0, y - 112); c.rotate(Math.sin(g.t * 9) * .4 * Math.min(1, bell)); // 铃
      c.beginPath(); c.arc(0, 62, 9, 0, TAU); blob(c, COPPER, 4);
      c.beginPath(); c.moveTo(-32, 58); c.quadraticCurveTo(-22, 46, -21, 24); c.bezierCurveTo(-20, -4, 20, -4, 21, 24); c.quadraticCurveTo(22, 46, 32, 58); c.closePath(); blob(c, BRASS, 5); c.restore();
      c.save(); c.translate(0, y - RH + 24); c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -34 - lift * 14); c.stroke(); c.strokeStyle = BRASS; c.lineWidth = 4; c.stroke();
      c.translate(0, -44 - lift * 16); c.rotate(Math.sin(g.t * 2) * .12 * (1 + lift)); CP.art.star(c, 0, 0, 24 + lift * 14, { glow: lift, face: lift > .5, happy: true }); c.restore();
    }

    return {
      start() { chat('clock.hello'); g.turn(true); },
      hint: () => 'clock.hint',
      busy: () => st !== 'turn',
      down(x, y) {
        px = x; py = y; stroke = 0;
        if (st !== 'turn') return;
        const f = F(), near = dist(x, y, sx(0), sy(hub(f))) < (R(f.kind) + 45) * cam.z;
        push(near ? .85 : .7, .5 * f.dir); sfx('tap'); // 点一下，也会转动一小格
      },
      move(x, y) {
        const f = F(), cx = sx(0), cy = sy(hub(f)), d = dist(x, y, px, py);
        if (d < 3) return;
        const a = Math.atan2(y - cy, x - cx) - Math.atan2(py - cy, px - cx), da = Math.atan2(Math.sin(a), Math.cos(a));
        const near = dist(x, y, cx, cy) > 18 && dist(px, py, cx, cy) > 18;
        const turn = near ? clamp(da, -.7, .7) : 0, slide = Math.min(.5, d / 250); // 圈画歪了、画在旁边，也按划过的距离算
        px = x; py = y;
        if (st !== 'turn') return;
        push(Math.max(Math.abs(turn), slide), Math.abs(turn) > .012 ? turn : slide * f.dir);
        stroke += d; if (stroke > 190) { stroke = 0; sfx('tap'); }
      },
      tick(dt) {
        step(dt);
        if (pend && !talking) chat(pend);
        bell *= Math.exp(-dt * 1.1);
        for (const f of floors) {
          if (f.fit > 0) f.fit = Math.min(1, f.fit + dt * 2.2);
          if (f.on) { f.goal += dt * (f.kind === 'face' ? 1.6 : 1) * f.dir; f.lit = Math.min(1, f.lit + dt * 1.6); }
          f.rot += (f.goal - f.rot) * (1 - Math.exp(-dt * 16));
          f.who.forEach((d, i) => { // 门先开一条缝，再整个打开
            const want = d.on ? 1 : clamp(f.p / NEED * 2 - i, 0, 1) * .45; d.open += (want - d.open) * (1 - Math.exp(-dt * 7));
            if (d.on) d.out = Math.min(1, d.out + dt * 1.9);
          });
        }
        for (let i = bits.length - 1; i >= 0; i--) { const q = bits[i]; q.t += dt; q.x += (q.vx + Math.sin(q.t * 5) * 30) * dt; q.y -= 95 * dt / Math.max(.6, cam.z); if (q.t > 1.7) bits.splice(i, 1); }
      },
      draw(ctx) {
        // 钟楼会放大到 1.22 倍，贴图也要密一点；屏幕大小变了就重画
        const pr = clamp(Math.ceil(ctx.getTransform().a * 1.22 * 4) / 4, 1, 2.5), f0 = CP.frame(), low = f0.b;
        if (!scene || scene.pr !== pr || scene.M < CP.view.mx) { scene = build(pr); scene.pr = pr; }
        const z = cam.z, gy = sy(0);
        CP.backdrop(ctx, 'clock-sky', skyArt);
        for (let i = 0; i < at(6, 8); i++) CP.art.cloud(ctx, (i * 293 + 90 + g.t * (7 + i % 3 * 4)) % (CP.W + 220 + scene.M * 2) - 110 - scene.M, at(90, 40) + (i * 137) % at(260, 620), .6 + i % 3 * .22, {});
        const ty = Math.min(at(330, 680) + (gy - END) * .28, low); // 小镇比钟楼远，动得慢
        if (ty < low) ctx.drawImage(scene.town, -scene.M, ty, scene.WW, 640);
        // 广场
        if (gy - 70 < low) {
          const q = ctx.createLinearGradient(0, gy - 60, 0, gy + 200); q.addColorStop(0, '#f3d9a8'); q.addColorStop(1, '#d9ab74');
          ctx.beginPath(); ctx.moveTo(CX - 1140, gy - 10); ctx.lineTo(CX - 650, gy - 24); ctx.quadraticCurveTo(CX, gy - 62, CX + 650, gy - 24); ctx.lineTo(CX + 1140, gy - 10); ctx.lineTo(CX + 1140, low + 20); ctx.lineTo(CX - 1140, low + 20); ctx.closePath(); blob(ctx, q, 5);
          ctx.strokeStyle = 'rgba(150,100,60,.3)'; ctx.lineWidth = 4; for (let i = 0; i < at(3, 6); i++) { ctx.beginPath(); ctx.ellipse(CX, gy + 14, 380 + i * 150, 34 + i * 24, 0, 0, TAU); ctx.stroke(); }
        }
        if (st === 'show') { // 背后的光芒
          const a = clamp(tm - 1, 0, 1), cy = sy(-TALL * .62); ctx.save(); ctx.translate(CX, cy); ctx.rotate(g.t * .12); ctx.fillStyle = `rgba(255,240,170,${.34 * a})`;
          for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-112, -1150); ctx.lineTo(112, -1150); ctx.closePath(); ctx.fill(); } ctx.restore();
        }
        ctx.save(); ctx.translate(CX, sy(0)); ctx.scale(z, z);
        ctx.drawImage(scene.tower, -scene.TW / 2, -TALL - 60, scene.TW, TALL + 130);
        for (const f of floors) { const y = sy(f.y); if (y > f0.t - 230 && y < low + 230) floorArt(ctx, f); }
        if (sy(-TOP) > f0.t) roofLive(ctx);
        if (st === 'turn') guide(ctx, F());
        ctx.restore();
        // 等在广场上的邮局局长
        const bx = st === 'show' ? at(250, 100) : at(165, 130), by = st === 'show' ? at(30, 240) : at(30, 232); // 竖版站到台阶前面，不挡着要转的零件
        if (gy + by - 210 < low) CP.art.resident(ctx, 'boss', bx, gy + by - (st === 'show' ? hop(g.t) * .6 : 0), st === 'show' ? .84 : 1, { happy: st === 'show', wave: true });
        if (st === 'show') dancers.forEach((d, i) => { // 从小门跳到广场
          const e = d.land || 0, m = dancers.length, slot = m === 2 ? at([420, 850], [272, 448])[i] : at([120, 405, 860, 1175], [180, 272, 360, 448])[i], front = at(34 + (i % 3 ? 0 : 14), m === 2 || i % 2 ? 240 : 66);
          const x0 = sx(d.s * 134), y0 = sy(d.f.y + FH / 2 - 8), s0 = .74 * z;
          const x = x0 + (slot - x0) * U.ease(e), y = y0 + (gy + front - y0) * e * e - Math.sin(e * Math.PI) * 130; folkArt(ctx, d, x, y, s0 + (.84 - s0) * e);
        });
        for (const q of bits) { ctx.globalAlpha = clamp((1.7 - q.t) * 2, 0, 1); tune(ctx, sx(q.x), sy(q.y), q.s * 1.25 * spring(q.t * 4), q.c); } ctx.globalAlpha = 1;
        // 铜铜和吊着的零件
        const f = F(), m = fly.morph, bob = Math.sin(g.t * 2.3) * 7;
        if (st === 'bring' && !f.fit) {
          ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(fly.x, fly.y + 40); ctx.lineTo(fly.x, fly.y + 160); ctx.stroke(); ctx.strokeStyle = '#ffe2a0'; ctx.lineWidth = 3; ctx.stroke();
          ctx.save(); ctx.translate(fly.x, fly.y + 205); ctx.rotate(Math.sin(g.t * 4) * .06); ctx.scale(z, z); part(ctx, f); ctx.restore();
        }
        CP.hero.draw(ctx, 'tongtong', fly.x, fly.y + bob * (1 - m) - (g.over ? hop(g.t) : 0), .82, { morph: m, tilt: st === 'bring' ? -.06 : 0, happy: st === 'done' || st === 'show', hat: CP.save.hat, paint: CP.save.paint });
        dots(ctx, floors.filter(q => q.on).length, plan.length, '#ffcf45');
      },
      hand(ctx, p) { // 手指按住画圈
        const f = F(), r = R(f.kind) * cam.z * .82, a = p * 3.2 - 1.2, x = sx(0), y = sy(hub(f));
        ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(x, y, r, a - 1.7, a); ctx.stroke(); ctx.restore();
        CP.art.hand(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, { press: true });
      }
    };
  });
})();
