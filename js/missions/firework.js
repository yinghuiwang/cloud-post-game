// 任务：云上烟花（澜澜、铜铜、霜霜、默默合作）。点一下开一朵，拖着手指就沿路线开出一串；四位轮流上场，最后合成大图案
(function () {
  'use strict';
  const CP = window.CP, U = CP.util, kit = CP.kit;
  const { at, mission, pack, lines, say, blob, dots, handDrag, hop, clamp, dist, sfx, INK, TAU } = CP.kit;

  lines({
    'firework.hello': say('lanlan', '小队长，天黑啦！我们一起放烟花吧！', '烟花都装好啦！小队长，快来点亮天空！'),
    'firework.hint': say('lanlan', '点一点天空，或者用手指画一条线！', '手指画到哪儿，烟花就开到哪儿！'),
    'firework.lanlan': say('lanlan', '看我的喷泉烟花，哗啦啦！', '轮到我啦！喷泉烟花，冲呀！'),
    'firework.tongtong': say('tongtong', '不急不急，我的烟花会转圈圈。', '嗯，让你看看老师傅的转转烟花。'),
    'firework.shuangshuang': say('shuangshuang', '哈哈哈，下雪啦！是会发光的雪！', '哈哈，我来放一场亮晶晶的雪花！'),
    'firework.momo': say('momo', '我的烟花很安静，像星星在眨眼。', '嘘，看，天上开了一把小扇子。'),
    'firework.wow': say('stars', '哇，好漂亮呀！', '我把眼睛睁得大大的！'),
    'firework.all': say('tongtong', '准备好了吗？我们四个，一起来！'),
    'firework.last': say('shuangshuang', '小队长，点一点我们，把大烟花送上去！'),
    'firework.end': say('momo', '亮了。小队长，这是送给你的。')
  });

  const CREW = ['lanlan', 'tongtong', 'shuangshuang', 'momo'];
  const PAL = {
    lanlan: ['#ff6a4d', '#ffd25e', '#4fc3ff'], tongtong: ['#ff9f2e', '#ffdf5c', '#3fd6a0'],
    shuangshuang: ['#5fe0ff', '#e8fbff', '#5c9dff'], momo: ['#b4f23c', '#f2f79a', '#3fe0b8']
  };
  // 光点贴图：每种颜色只画一次
  const sparks = {};
  function spark(col) {
    if (sparks[col]) return sparks[col];
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const x = c.getContext('2d'), g = x.createRadialGradient(24, 24, 1, 24, 24, 24); x.scale(2, 2);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.16, '#ffffff'); g.addColorStop(0.34, col); g.addColorStop(0.5, col + 'aa'); g.addColorStop(1, col + '00');
    x.fillStyle = g; x.fillRect(0, 0, 48, 48);
    return sparks[col] = c;
  }
  const dot = (c, col, x, y, r) => c.drawImage(spark(col), x - r, y - r, r * 2, r * 2);

  // 四种烟花：k 是 0~1 的进度，R 是半径
  const BLOOM = {
    lanlan(c, b, k, R) { // 喷泉：向上喷出再落下
      for (let i = 0; i < 26; i++) {
        const v = (i / 25 - 0.5) * 1.9, up = 1.25 + (i * 7 % 5) * 0.16, t = clamp(k * 1.25 - (i % 4) * 0.05, 0, 1);
        dot(c, b.pal[i % 3], b.x + v * R * t * 1.2, b.y - (up * t - 1.5 * t * t) * R * 1.3, 15 - t * 6);
      }
    },
    tongtong(c, b, k, R) { // 两圈反向转动的光环，外圈有齿
      const e = 1 - Math.pow(1 - k, 3);
      for (let i = 0; i < 24; i++) { const a = i * TAU / 24 + k * 1.8, q = R * e * (i % 2 ? 1.02 : 0.84); dot(c, b.pal[i % 2], b.x + Math.cos(a) * q, b.y + Math.sin(a) * q, 14); }
      for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - k * 2.6, q = R * e * 0.45; dot(c, b.pal[2], b.x + Math.cos(a) * q, b.y + Math.sin(a) * q, 12); }
    },
    shuangshuang(c, b, k, R) { // 六瓣冰晶
      const e = 1 - Math.pow(1 - k, 3);
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6 + b.a, C = Math.cos(a), S = Math.sin(a);
        for (let j = 1; j < 5; j++) dot(c, b.pal[j % 3], b.x + C * R * e * j / 4, b.y + S * R * e * j / 4 + k * k * 26, 15 - j);
        for (const s of [-1, 1]) { const q = R * e * 0.72, d = a + s * 0.34; dot(c, b.pal[1], b.x + Math.cos(d) * q, b.y + Math.sin(d) * q + k * k * 26, 11); }
      }
    },
    momo(c, b, k, R) { // 一层层展开的小扇子
      for (let j = 0; j < 3; j++) {
        const e = U.ease(k * 1.8 - j * 0.22), n = 7 + j * 3;
        if (e > 0) for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.5 * e, q = R * (0.42 + j * 0.3); dot(c, b.pal[j], b.x + Math.cos(a) * q, b.y + R * 0.35 + Math.sin(a) * q, 11 + 4 * Math.sin(CP.time * 9 + i + j)); }
      }
    }
  };
  // 内容表 firework：压轴大图案，按完成次数轮换。再加一种，在新文件里 pack('firework', [{ … }]) 就行
  //   id
  //   at(t)   轮廓上的点 [x, y]，都在 -1~1 左右；t 从 0 到 1 正好绕一圈，会取 72 个点
  pack('firework', [
    { id: 'heart', at: t => { const a = t * TAU; return [Math.pow(Math.sin(a), 3), -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15]; } },
    { id: 'star', at: t => { const p = t * 10, i = Math.floor(p), v = q => { const a = q * TAU / 10 - Math.PI / 2, r = q % 2 ? 0.5 : 1.05; return [Math.cos(a) * r, Math.sin(a) * r]; }, a = v(i), b = v(i + 1); return [U.lerp(a[0], b[0], p - i), U.lerp(a[1], b[1], p - i)]; } },
    { id: 'cloud', at: t => { const a = t * TAU, r = 0.78 + 0.2 * Math.abs(Math.sin(a * 2.5)); return [Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.8]; } }
  ]);

  mission('firework', {
    name: '云上烟花', by: CREW, host: 'stars', ground: 'stars', color: '#5a63b8', music: 'party', tall: true,
    thanks: ['今晚的天空，比我的梦还要好看！'],
    emblem(ctx, { shape }) { // 三朵烟花
      ctx.lineCap = 'round';
      for (const [x, y, r, col] of [[-6, -10, 32, '#ff8f5c'], [24, 20, 19, '#35a9c9'], [-24, 28, 15, '#6fb52e']]) {
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ctx.strokeStyle = col; ctx.lineWidth = r / 5; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); }
        shape(ctx, '#ffd84d', 0, () => ctx.arc(x, y, r * 0.22, 0, TAU));
      }
    },
    toy: { // 烟花筒：点一下，放一朵小烟花，每次形状和颜色不同
      play(n) { CP.audio.sfx('whoosh'); setTimeout(() => { if (CP.sceneName === 'toys') { CP.audio.sfx('pop'); CP.audio.note(n % 5); } }, 620); },
      draw(ctx, { s, t, q, n }) {
        const col = ['#ff8f5c', '#35a9c9', '#8ccf4d', '#ffd84d'], c = col[n % 4], kick = q < 0.25 ? Math.sin(q / 0.25 * Math.PI) : 0;
        ctx.save(); ctx.scale(s, s); ctx.lineCap = 'round';
        if (q < 0.62) { const y = -50 - q / 0.62 * 130; ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(0, y + 34); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, y, 9, 0, TAU); ctx.fill(); }
        else if (q < 2.4) {
          const k = (q - 0.62) / 1.78, R = 92 * (1 - Math.exp(-k * 5)), m = 10 + n % 3 * 3; ctx.save(); ctx.translate(0, -180 + k * k * 34); ctx.globalAlpha = Math.min(1, (1 - k) * 1.8);
          for (let i = 0; i < m; i++) { const a = i * TAU / m, r = R * (n % 2 ? 1 : 0.72 + 0.28 * Math.cos(a * 5)), x = Math.cos(a), y = Math.sin(a); ctx.strokeStyle = i % 2 ? c : col[(n + 1) % 4]; ctx.lineWidth = 8 * (1 - k) + 2; ctx.beginPath(); ctx.moveTo(x * r * 0.5, y * r * 0.5); ctx.lineTo(x * r, y * r); ctx.stroke(); }
          ctx.restore();
        }
        ctx.translate(0, kick * 7); ctx.scale(1 + kick * 0.12, 1 - kick * 0.14);
        for (const j of [-1, 1]) { ctx.beginPath(); ctx.moveTo(j * 24, 28); ctx.lineTo(j * 46, 52); ctx.lineTo(j * 18, 50); ctx.closePath(); kit.blob(ctx, '#e8a24a', 4); }
        kit.rr(ctx, -30, -40, 60, 92, 12); kit.blob(ctx, '#5a63b8', 5);
        ctx.fillStyle = '#ffd84d'; ctx.fillRect(-27, 34, 54, 8); ctx.fillRect(-27, -26, 54, 7);
        ctx.beginPath(); ctx.ellipse(0, -40, 30, 9, 0, 0, TAU); kit.blob(ctx, '#363d7e', 4);
        ctx.beginPath(); ctx.arc(0, 6, 21, 0, TAU); ctx.fillStyle = '#fff3d6'; ctx.fill(); kit.face(ctx, 0, 3, 0.6, q < 2.4);
        ctx.restore();
      }
    }
  }, g => {
    const order = g.times ? U.shuffle(CREW) : CREW.slice(), pics = pack('firework'), pic = pics[g.times % pics.length];
    const need = 10 + g.level * 2;            // 每位要开几朵
    const HOME = at([[115, 505], [1165, 505], [235, 625], [1045, 625]], [[100, 925], [620, 925], [100, 1070], [620, 1070]]);
    const CX = CP.W / 2, STAGE = at(545, 985), UP = i => at([250 + i * 260, i % 3 ? 555 : 520], [185 + i % 2 * 350, 802 + (i >> 1) * 238]); // 轮到谁站哪里、变身后站哪里
    // 天空里能开花的范围；最后大图案的中心和大小
    const SKY = at([90, 1190, 100, 470], [100, 620, 170, 780]), PIC = at([275, 190], [400, 232]), BIG = at(1, 1.2);
    const crew = order.map((id, i) => ({ id, x: HOME[i][0], y: HOME[i][1], hx: HOME[i][0], hy: HOME[i][1], m: 0, sup: 0, joy: 0, on: false }));
    const folk = ['rain', 'hoist', 'stars', 'shells', 'bridge'].map((id, i) => ({ id, x: at(420 + i * 110, 90 + i * 135), joy: 0 }));
    let round = 0, got = 0, st = 'show', stT = 0, blooms = [], trail = [], last = null, cool = 0, scale = 0, finT = 0, warmed = 0, tailN = 0;
    const to = s => { st = s; stT = 0; };
    const cur = () => crew[Math.min(round, 3)];

    function bloom(x, y, id, big) {
      if (blooms.length > 13) blooms.shift();
      blooms.push({ x: clamp(x, SKY[0], SKY[1]), y: clamp(y, SKY[2], SKY[3]), id, pal: PAL[id], t: 0, life: big ? 2.8 : 2.3, R: (big ? 185 : 125) * BIG * U.rand(0.88, 1.12), a: U.rand(0, 1) });
      CP.audio.note([0, 1, 2, 3, 5, 4, 6, 3][scale++ % 8]);
      folk[scale % 5].joy = 1;
    }
    function launch(x, y) { // 一次真正的绽放，算进度
      if (cool > 0 || st !== 'show') return;
      cool = 0.3; bloom(x, y, cur().id, false); cur().joy = 1; got++;
      if (got === Math.ceil(need / 2)) g.say('firework.wow');
      if (got >= need) {
        for (let i = 0; i < 3; i++) bloom(at(340 + i * 300, 160 + i * 200), at(200 + i % 2 * 90, [330, 620, 380][i]), cur().id, true);
        sfx('good'); cur().on = true; to('next');
      }
    }
    function lift() { // 压轴：点一位，他就变成超级形态飞上去
      const h = crew.find(q => !q.up);
      if (!h || stT < 0.5) return;
      stT = 0; h.up = true; sfx('transform'); CP.fx.burst(h.x, h.y - 40, PAL[h.id][0], 20); g.turn();
      if (crew.every(q => q.up)) to('rise');
    }

    return {
      start() { g.say('firework.hello'); g.turn(true); },
      hint: () => st === 'crew' ? 'firework.last' : 'firework.hint',
      busy: () => st === 'next' || st === 'rise' || st === 'big',
      tick(dt) {
        stT += dt; cool -= dt;
        if (warmed < 4 && g.t > 0.2 + warmed * 0.4) CP.hero.warm(crew[warmed++].id);
        for (const b of blooms) b.t += dt;
        blooms = blooms.filter(b => b.t < b.life);
        for (const p of trail) p.t += dt;
        trail = trail.filter(p => p.t < 0.6);
        folk.forEach(q => { q.joy = Math.max(0, q.joy - dt); });
        crew.forEach((h, i) => {
          h.joy = Math.max(0, h.joy - dt);
          const act = st === 'show' && i === round;
          let tx = h.hx, ty = h.hy;
          if (act) { tx = CX; ty = STAGE; }
          if (h.up) { [tx, ty] = UP(i); h.m = Math.min(1, h.m + dt / 0.8); if (h.m === 1) h.sup = Math.min(1, h.sup + dt); }
          const k = 1 - Math.exp(-dt * 3.2); h.x = U.lerp(h.x, tx, k); h.y = U.lerp(h.y, ty, k);
        });
        if (st === 'next' && stT > 2) {
          round++; got = 0;
          if (round < 4) { to('show'); g.say('firework.' + cur().id); g.turn(); }
          else { to('crew'); g.say('firework.all'); }
        }
        if (st === 'crew' && stT > 9) lift(); // 停太久就自己来
        if (st === 'rise' && stT > 1.9) { to('big'); finT = 0; sfx('win'); }
        if (st === 'big') {
          finT += dt;
          if (finT > tailN * 0.55 + 0.9 && tailN < 7) { const s = tailN++; bloom(s % 2 ? U.rand(CP.W - at(300, 150), CP.W - 130) : U.rand(130, at(300, 150)), at(U.rand(130, 400), s % 4 < 2 ? U.rand(170, 220) : U.rand(620, 740)), CREW[s % 4], false); }
          if (finT > 4.6) g.finish('firework.end');
        }
      },
      draw(c) {
        CP.art.sky(c, 'stars', 0);
        const glow = blooms.reduce((n, b) => n + Math.max(0, 1 - b.t / b.life), 0);
        if (glow > 0) { c.save(); c.globalAlpha = Math.min(0.22, glow * 0.05); c.fillStyle = PAL[cur().id][0]; CP.flood(c); c.restore(); }
        c.save();
        for (const b of blooms) { const k = b.t / b.life; c.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4; BLOOM[b.id](c, b, U.clamp(k * 1.15, 0, 1), b.R); }
        for (const p of trail) { c.globalAlpha = 1 - p.t / 0.6; dot(c, p.col, p.x, p.y, 13 * (1 - p.t)); }
        if (st === 'big' || g.over) { // 大图案，四种颜色合在一起
          const e = U.ease(finT / 1.1), n = 72;
          c.globalAlpha = 1;
          for (let ring = 0; ring < 2; ring++) for (let i = 0; i < n; i++) {
            const [x, y] = pic.at(i / n), q = PIC[1] * (ring ? 0.62 : 1) * e;
            dot(c, PAL[CREW[Math.floor(i / n * 4)]][ring], CX + x * q, PIC[0] + y * q, 17 + 5 * Math.sin(CP.time * 8 + i * 1.7));
          }
        }
        c.restore();
        // 云台、观众
        c.save(); c.beginPath(); const f = CP.frame(), n = Math.ceil(CP.view.mx / 140) + 1, y0 = at(668, 1165); c.moveTo(f.l - 200, f.b); c.lineTo(f.l - 200, y0 - 8);
        for (let i = -n; i < CP.W / 140 + n; i++) c.arc(80 + i * 140, y0, 78, Math.PI, 0);
        c.lineTo(f.r + 200, y0); c.lineTo(f.r + 200, f.b); c.closePath(); c.fillStyle = '#8791cf'; c.fill(); c.restore();
        crew.forEach((h, i) => {
          const act = st === 'show' && i === round;
          CP.hero.draw(c, h.id, h.x, h.y + Math.sin(CP.time * 2 + i * 1.7) * 6 - hop(h.joy) * 0.6, h.up ? at(0.72, 0.78) : act ? at(0.8, 1) : at(0.5, 0.52), { morph: h.m, sup: h.sup, power: 0.8, happy: h.joy > 0 || h.on || h.up });
        });
        folk.forEach(q => { CP.art.resident(c, q.id, q.x, at(715, 1255) - hop(q.joy) * 0.8, at(0.42, 0.62), { happy: q.joy > 0 || g.over, wave: g.over }); });
        if (st === 'show' || st === 'next') { // 竖版放得窄一点，让开回家按钮
          const k = at(1, Math.min(1, 560 / (need * 50))); c.save(); c.translate(0, 50 * (1 - k)); c.scale(k, k); dots(c, st === 'next' ? need : got, need, PAL[cur().id][0]); c.restore();
        }
        // 右上角（竖版在圆点下面）：现在轮到谁
        order.forEach((id, i) => { const x = at(1010 - (3 - i) * 62, (g.two ? 225 : 62) + i * 66), y = at(58, 122); c.save(); if (i > round) c.globalAlpha = 0.45; CP.hero.portrait(c, id, x, y, at(25, 27), { on: i === round && st === 'show', happy: crew[i].on }); c.restore(); });
      },
      down(x, y) {
        last = { x, y };
        if (st === 'crew') return lift();
        if (st === 'show') launch(x, y); else { trail.push({ x, y, t: 0, col: '#fff3b0' }); sfx('pop'); }
      },
      move(x, y) {
        if (!last) return;
        if (trail.length < 60) trail.push({ x, y, t: 0, col: PAL[cur().id][trail.length % 3] });
        if (st === 'show' && dist(x, y, last.x, last.y) > 125) { last = { x, y }; launch(x, y); }
      },
      up() { last = null; },
      hand(c, p) {
        if (st === 'crew') { const h = crew.find(q => !q.up); if (h) CP.art.hand(c, h.x + 20, h.y, { press: CP.time % 1 < 0.5 }); }
        else handDrag(c, at({ x: 360, y: 330 }, { x: 160, y: 700 }), at({ x: 900, y: 240 }, { x: 540, y: 400 }), p);
      }
    };
  });
})();
