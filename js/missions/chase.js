// 疾风·追风筝：从停机坪起飞，拖着飞去追被风吹走的风筝；穿灯环加速，最后把风筝送回小岛
(function () {
  'use strict';
  const CP = window.CP = window.CP || {};
  const { at, mission, pack, lines, say, blob, face, dots, handDrag, hop, clamp, dist, sfx, burst, INK, TAU } = CP.kit;

  lines({
    'chase.hello': say('jifeng', '起飞！小队长，拖着我，去追风筝！', '风筝被吹跑啦！小队长，拖着我去追！'),
    'chase.hint': say('jifeng', '按住我，拖到风筝旁边！', '风筝在前面呢，快靠过去！'),
    'chase.good': say('jifeng', '抓到啦，漂亮！', '哈哈，又来一只！', '小队长，飞得真快！'),
    'chase.away': say('jifeng', '让它兜一圈，一会儿还回来！'),
    'chase.dodge': say('jifeng', '哟，它还会躲！再追！'),
    'chase.ring': say('jifeng', '看，灯环！穿过去！'),
    'chase.boost': say('jifeng', '呼——加速啦！', '哇哈，像风一样快！'),
    'chase.last': say('jifeng', '就剩最后一只，冲呀！'),
    'chase.home': say('jifeng', '全抓到啦！走，送它们回家！'),
    'chase.end': say('jifeng', '痛快！小队长，下次还一起飞！'),
    'chase.end.rain': say('rain', '风筝都回来啦！谢谢小队长！'),
    'chase.end.stars': say('stars', '哇，满天都是风筝，真好看！')
  });

  const PALS = [
    ['#ff8f6b', '#ffd45c', '#fff4d8', '#5cc3c4'], ['#5fa8f0', '#fff0c4', '#ffb14d', '#7fd6b4'],
    ['#ffc53f', '#ff7f66', '#fff6e0', '#6aa9e8'], ['#7fd08c', '#ffe27a', '#ffffff', '#ff9a62'],
    ['#f27d72', '#fff2d0', '#8fd3f0', '#ffcb52'], ['#48bfb2', '#ffe08a', '#ff9c70', '#fffaf0'],
    ['#8f9ff0', '#ffd98a', '#fff6e8', '#ff9478']
  ];
  const poly = (c, p) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
  const ring = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
  // 外形裁剪后填色块，再描粗边
  function patch(c, path, fills) {
    path(); c.save(); c.clip(); fills(); c.restore(); path(); c.strokeStyle = INK; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke();
  }
  // 内容表 chase：八种风筝，每局随机抽五到七种，不重复。再加一种，在新文件里 pack('chase', [{ … }]) 就会一起参加抽选
  //   id
  //   draw(c, p)   以中心为原点，约 130 大；p 是四种配色。返回一两个飘带的系绳点 [[x, y], …]
  pack('chase', [
    { id: 'diamond', draw(c, p) { // 菱形四色
      patch(c, () => poly(c, [[0, -70], [54, -12], [0, 72], [-54, -12]]), () => {
        [[-60, -80, 60, 68, 0], [0, -80, 60, 68, 1], [-60, -12, 60, 90, 3], [0, -12, 60, 90, 0]].forEach(q => { c.fillStyle = p[q[4]]; c.fillRect(q[0], q[1], q[2], q[3]); });
      });
      c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -68); c.lineTo(0, 70); c.moveTo(-52, -12); c.lineTo(52, -12); c.stroke();
      ring(c, 0, -8, 27); blob(c, p[2], 4); face(c, 0, -11, 0.72, true); return [[0, 72]];
    } },
    { id: 'delta', draw(c, p) { // 三角翼
      patch(c, () => { c.beginPath(); c.moveTo(0, -66); c.quadraticCurveTo(54, -10, 88, 46); c.quadraticCurveTo(44, 34, 0, 58); c.quadraticCurveTo(-44, 34, -88, 46); c.quadraticCurveTo(-54, -10, 0, -66); c.closePath(); }, () => {
        c.fillStyle = p[0]; c.fillRect(-100, -80, 200, 160);
        [[p[1], 34], [p[2], 4]].forEach(q => { c.fillStyle = q[0]; poly(c, [[0, q[1] - 60], [110, q[1] + 60], [110, q[1] + 92], [0, q[1] - 28], [-110, q[1] + 92], [-110, q[1] + 60]]); c.fill(); });
      });
      face(c, 0, 24, 0.75, true); return [[-86, 46], [86, 46]];
    } },
    { id: 'hexagon', draw(c, p) { // 六角拼块
      const v = Array.from({ length: 6 }, (_, i) => [Math.cos(i * TAU / 6 - TAU / 4) * 64, Math.sin(i * TAU / 6 - TAU / 4) * 64]);
      patch(c, () => poly(c, v), () => v.forEach((q, i) => { c.fillStyle = p[i % 3]; poly(c, [[0, 0], q, v[(i + 1) % 6]]); c.fill(); }));
      ring(c, 0, 0, 30); blob(c, p[3], 4.5); face(c, 0, -3, 0.8, true); return [[-28, 50], [28, 50]];
    } },
    { id: 'ring', draw(c, p) { // 大圆环
      c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(-58, 0); c.lineTo(58, 0); c.moveTo(0, -58); c.lineTo(0, 58); c.stroke();
      c.lineWidth = 34; c.strokeStyle = INK; ring(c, 0, 0, 52); c.stroke(); c.lineWidth = 23;
      for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(0, 0, 52, i * TAU / 8, (i + 1) * TAU / 8 + 0.01); c.strokeStyle = p[i % 2 ? 2 : i % 4 ? 1 : 0]; c.stroke(); }
      ring(c, 0, 0, 25); blob(c, p[1], 4.5); face(c, 0, -3, 0.68, true); return [[0, 68]];
    } },
    { id: 'box', draw(c, p) { // 双层方盒
      c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); for (const x of [-46, 12, 48]) { c.moveTo(x, -56); c.lineTo(x, 56); } c.stroke();
      for (const y of [-60, 16]) {
        poly(c, [[-50, y], [14, y + 8], [14, y + 48], [-50, y + 40]]); blob(c, y < 0 ? p[0] : p[3], 5);
        poly(c, [[14, y + 8], [52, y - 6], [52, y + 34], [14, y + 48]]); blob(c, y < 0 ? p[1] : p[2], 5);
      }
      c.save(); c.transform(1, 0.12, 0, 1, -18, -37); face(c, 0, 0, 0.7, true); c.restore(); return [[-46, 58], [48, 52]];
    } },
    { id: 'pinwheel', draw(c, p) { // 四角风车
      for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * TAU / 4 + TAU / 8); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -74); c.quadraticCurveTo(48, -56, 42, -10); c.closePath(); blob(c, p[i % 2], 5.5); c.beginPath(); c.moveTo(2, -10); c.lineTo(3, -58); c.quadraticCurveTo(22, -46, 26, -22); c.closePath(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(); c.restore(); }
      ring(c, 0, 0, 27); blob(c, p[2], 5); face(c, 0, -3, 0.72, true); return [[0, 54]];
    } },
    { id: 'rainbow', draw(c, p) { // 半圆彩虹伞
      const arch = r => { c.beginPath(); c.arc(0, 26, r, Math.PI, 0); c.closePath(); };
      patch(c, () => { c.beginPath(); c.arc(0, 26, 76, Math.PI, 0); for (let i = 0; i < 4; i++) c.arc(57 - i * 38, 26, 19, 0, Math.PI, true); c.closePath(); }, () => [[90, 0], [58, 1], [40, 2]].forEach(q => { arch(q[0]); c.fillStyle = p[q[1]]; c.fill(); }));
      face(c, 0, -2, 0.8, true); return [[-57, 12], [57, 12]];
    } },
    { id: 'discs', draw(c, p) { // 一串圆片
      c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -30); c.lineTo(0, 70); c.stroke();
      [[62, 17, 3], [34, 25, 1]].forEach(q => { ring(c, 0, q[0], q[1]); blob(c, p[q[2]], 5); });
      ring(c, 0, -24, 44); blob(c, p[0], 6); ring(c, 0, -24, 31); c.fillStyle = p[2]; c.fill(); face(c, 0, -28, 0.85, true); return [[0, 78]];
    } }
  ]);
  function kiteArt(c, k, x, y, s, rot, t, wind) {
    c.save(); c.translate(x, y); c.scale(s, s); c.rotate(rot); c.lineCap = c.lineJoin = 'round';
    const tails = k.kind.draw(c, k.pal);
    c.rotate(-rot);
    tails.forEach(([a, b], j) => {
      const q = a * Math.cos(rot) - b * Math.sin(rot), r = a * Math.sin(rot) + b * Math.cos(rot), L = tails.length > 1 ? 62 : 92, pt = u => [q - u * L * wind + Math.sin(t * 6 - u * 5 + j + k.seed) * 9 * u, r + u * L * (1.15 - wind * 0.7) + Math.cos(t * 5 - u * 5 + k.seed) * 7 * u];
      for (const [col, w] of [[INK, 8], [k.pal[(j + 1) % 4], 4]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(q, r); for (let i = 1; i <= 6; i++) c.lineTo(...pt(i / 6)); c.stroke(); }
      for (let i = 1; i <= (tails.length > 1 ? 2 : 3); i++) { // 小蝴蝶结
        const [bx, by] = pt(i / (tails.length > 1 ? 2 : 3));
        c.save(); c.translate(bx, by); c.rotate(Math.sin(t * 5 + i) * 0.4);
        for (const d of [-1, 1]) { poly(c, [[0, 0], [d * 15, -9], [d * 15, 9]]); blob(c, k.pal[(i + j) % 4], 3.5); } c.restore();
      }
    });
    c.restore();
  }

  const ISLES = ['rain', 'hoist', 'shells', 'bridge', 'stars'];

  mission('chase', {
    name: '追风筝', by: 'jifeng', host: 'hoist', ground: 'hoist', color: '#4c86ee', music: 'fly', tall: true,
    thanks: ['风筝都找回来啦！宝宝们开心得直拍手！'],
    emblem(ctx, { shape, poly }) { // 风筝
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-8, 16); ctx.quadraticCurveTo(-40, 14, -22, 32); ctx.quadraticCurveTo(-12, 44, -38, 46); ctx.stroke();
      ctx.save(); ctx.translate(8, -10); ctx.rotate(0.5);
      shape(ctx, '#ffcf45', 4.5, poly(ctx, [0, -38], [28, -6], [0, 36], [-28, -6]));
      shape(ctx, '#ff7f5c', 0, poly(ctx, [0, -34], [25, -6], [0, -6])); shape(ctx, '#ff7f5c', 0, poly(ctx, [0, -6], [-25, -6], [0, 32]));
      ctx.restore();
      for (const [a, b] of [[-28, 22], [-24, 42]]) shape(ctx, '#6fce8a', 3, () => ctx.arc(a, b, 6, 0, TAU));
    }
  }, g => {
    CP.hero.warm('jifeng');
    const U = CP.util, total = 5 + g.level, REACH = [165, 145, 128][g.level], SPEED = at([150, 178, 205], [112, 134, 156])[g.level]; // 竖版窄，风筝飘慢一点，上下跨度更大
    const EDGE = CP.W - at(160, 60), LANE = at([185, 525], [250, 960]), SKY = at([165, 555], [215, 1010]); // 飘进 EDGE 才抓得到；出场高度、飘动范围
    const FLY = at([170, 1060, 160, 570], [150, 560, 230, 1060]), PAD = at([430, 560], [300, 960]); // 疾风能飞到的范围、起飞的停机坪
    const ISLE = at([850, 560], [360, 940]), IN = () => CP.W + 120 + CP.view.mx;
    const home = g.times ? U.pick(ISLES) : 'rain'; // 送去哪座岛，也决定天空
    const kinds = U.shuffle(pack('chase')), pals = U.shuffle(PALS), sizes = [1, 0.92, 1.08];
    const wild = i => g.level === 2 ? i % 2 === 1 : g.level === 1 && i === 3; // 会躲一下的风筝
    const kites = Array.from({ length: total }, (_, i) => ({
      i, kind: kinds[i], pal: pals[i % pals.length], seed: U.rand(0, 6), size: sizes[i % 3], x: IN(), y: 300, rot: 0, st: 'wait', t: 0,
      wave: U.pick([0, 1, 2]), dodge: wild(i) ? 1 : 0, dy: 0
    }));
    // 路线：抓完第几只后出现灯环；形状随机（平、上坡、下坡、波浪）
    const ringAt = U.shuffle([1, 2, 3, 4]).slice(0, 2);
    const hoops = [], streaks = [], hist = [], sparks = [];
    const heli = { x: PAD[0], y: PAD[1], vx: 0, vy: 0, tx: PAD[0], ty: PAD[1], tilt: 0 };
    let st = 'lift', tm = 0, scroll = U.rand(0, 1200), speed = 0, boost = 0, lift = 0; // lift 起飞 / fly / home 送风筝
    let got = 0, gap = 1.2, lane = U.rand(LANE[0], LANE[1]), arm = null, isle = ISLE[0] + 850, morph = 0, sup = 0, talking = false, talkNo = 0, saidDodge = false, saidAway = false, ringSaid = false, boosted = false;
    const chain = [];
    let tailSide = -1, tailBend = -1; // 竖版：队伍往上还是往下弯

    function chat(k) { const no = ++talkNo; talking = true; g.say(k).then(() => { if (no === talkNo) talking = false; }); }
    const soft = k => { if (!talking) { chat(k); return true; } return false; };
    const live = () => kites.filter(k => k.st === 'air');
    const slot = i => { // 第 i 只跟在后面的位置：沿疾风飞过的轨迹
      if (CP.tall) { // 竖版左边窄，队伍像一条长尾巴从身后弯开：飞得高就往下垂，飞得低就往上飘
        const gapY = Math.min(92, (tailSide > 0 ? 1230 - heli.y : heli.y - 130) / (chain.length + 0.6)), h = hist[Math.min(hist.length - 1, (i + 1) * 5)] || heli;
        return { x: Math.max(66 + i % 2 * 26, heli.x - 128 - i * 22 + (h.x - heli.x) * 0.4) + Math.sin(g.t * 3 - i * 0.9) * 13, y: heli.y + (66 + i * gapY) * tailBend + (h.y - heli.y) * 0.25 };
      }
      const gapX = Math.min(88, (heli.x + 40) / (chain.length + 0.6)), lag = Math.min(hist.length - 1, Math.round((i + 1) * 5));
      const h = hist[lag] || heli;
      return { x: heli.x - 175 - i * gapX + (h.x - heli.x) * 0.25, y: h.y + 6 + Math.sin(g.t * 3 - i * 0.9) * 13 };
    };
    function launch(k) {
      k.st = 'air'; k.t = 0; k.x = IN();
      let y = 300, n = 0; // 换一条高度，并且离疾风远一点，要拖过去才抓得到
      do y = U.rand(LANE[0], LANE[1]); while (n++ < 40 && (Math.abs(y - heli.y) < REACH - 5 || Math.abs(y - lane) < 90 && n < 20));
      k.base = lane = k.y = y; k.dy = 0;
    }
    function rings() {
      const y = at(U.rand(270, 430), U.rand(420, 800)), shape = Math.floor(Math.random() * 4), m = 3;
      for (let i = 0; i < m; i++) hoops.push({ x: IN() + 20 + i * 330, y: clamp(y + [0, i * 75 - 50, 50 - i * 75, Math.sin(i * 2) * 85][shape] * at(1, 1.6), at(230, 300), at(500, 940)), lit: 0, past: false });
      if (!ringSaid) ringSaid = soft('chase.ring');
    }
    function grab(k) {
      k.st = 'fly'; k.t = 0; k.fx = k.x; k.fy = k.y; got++; chain.push(k); arm = { t: 0, k };
      g.wake(); sfx('pop'); CP.audio.note((got - 1) % 4); burst(k.x, k.y, k.pal[0], 12); burst(k.x, k.y, '#fff3b0', 8);
      if (got === total) { chat('chase.home'); st = 'home'; tm = 0; heli.hx = heli.x; heli.hy = heli.y; return; }
      if (got === total - 1) chat('chase.last'); else soft('chase.good');
      g.turn(); gap = ringAt.includes(got) ? 7.2 : 3.2;
      if (ringAt.includes(got)) rings();
    }

    function flight(dt) {
      // 场上的风筝：易难度一次一只，其余最多两只
      gap -= dt;
      const air = live(), wait = kites.filter(k => k.st === 'wait');
      if (gap <= 0 && wait.length && air.length < (g.level ? 2 : 1)) { launch(wait[0]); gap = 3.8; }
      for (const k of air) {
        k.t += dt;
        const v = SPEED * (boost > 0 ? 1.7 : 1) * (k.x > CP.W - 130 ? 1.5 : 1);
        k.x -= v * dt;
        const w = [Math.sin(k.t * 1.6) * 32, Math.sin(k.t * 1.1) * 70, Math.sin(k.t * 2.4) * 24 + Math.sin(k.t * 0.8) * 46][k.wave] * (0.6 + g.level * 0.2);
        k.dy *= Math.exp(-dt * 0.5);
        const gy = clamp(k.base + w + k.dy, SKY[0], SKY[1]), y0 = k.y; k.y += (gy - k.y) * (1 - Math.exp(-dt * 5));
        k.rot = Math.sin(k.t * 2.6 + k.seed) * 0.14 + clamp((k.y - y0) / Math.max(dt, 1e-3) / 900, -0.4, 0.4);
        const d = dist(k.x, k.y, heli.x + 40, heli.y);
        if (k.dodge && d < REACH + 85 && k.x < EDGE) { // 只躲一次
          k.dodge = 0; k.dy = k.y > CP.H / 2 ? -190 : 190; sfx('whoosh');
          if (!saidDodge) saidDodge = soft('chase.dodge');
        } else if (d < REACH && k.x < EDGE) { grab(k); if (st !== 'fly') return; }
        else if (k.x < -120 - CP.view.mx) { k.x = IN(); k.t = 0; k.dodge = 0; k.base = clamp(heli.y + U.rand(-90, 90), LANE[0] + 15, LANE[1] - 25); if (!saidAway && g.idle < 8) saidAway = soft('chase.away'); }
      }
      if (g.idle > 9) for (const k of air) k.base += (heli.y - k.base) * dt * 0.25; // 停太久，风筝会飘近一点
    }

    function finale(dt) {
      isle = Math.max(ISLE[0], isle - 520 * dt * clamp((isle - ISLE[0] + 50) / 200, 0.12, 1));
      if (tm > 0.6) { const m = morph; morph = Math.min(1, morph + dt * 1.1); if (!m) sfx('transform'); }
      if (morph >= 1 && tm > 1.7) sup = Math.min(1, sup + dt * 0.9);
      const e = U.ease(clamp(tm / 1.5, 0, 1));
      heli.x = heli.hx + (at(270, 360) - heli.hx) * e; heli.y = heli.hy + (at(330, 340) - heli.hy) * e;
      if (tm > 1.9 && !chain.freed) { chain.freed = true; sfx('whoosh'); chain.forEach((k, i) => { k.st = 'show'; k.t = -i * 0.16; k.fx = k.x; k.fy = k.y; }); }
      if (tm > 7.2) g.finish(home === 'rain' || home === 'stars' ? 'chase.end.' + home : 'chase.end'); // 岛主在场就由岛主道谢
    }

    const bounceUp = () => st === 'home' && chain.freed ? hop(g.t) * 0.8 : 0;
    const HAND = () => ({ x: isle + 62, y: ISLE[1] - 15 - bounceUp() });
    function drawHost(ctx) {
      CP.art.resident(ctx, home, isle + 10, ISLE[1] + 80 - bounceUp(), 0.85, { happy: true, wave: true, talk: CP.speaking === home });
    }
    function backdrop(ctx) {
      CP.art.sky(ctx, home, scroll);
      if (lift < 1) { // 停机坪和草坡往后下方退去
        const e = lift * lift, y = e * 520, x = -Math.pow(lift, 1.6) * 620;
        ctx.save(); ctx.translate(x + PAD[0] - 430, y + PAD[1] - 560);
        const far = CP.view.mx + 130, G = ctx.createLinearGradient(0, 610, 0, 760); G.addColorStop(0, '#a8dd80'); G.addColorStop(1, '#63b066');
        ctx.beginPath(); ctx.moveTo(-60 - far, 700); ctx.lineTo(-60, 660); ctx.quadraticCurveTo(430, 565, 1100, 615); ctx.quadraticCurveTo(1600, 660, 2300, 760); ctx.lineTo(2300, 1200); ctx.lineTo(-60 - far, 1200); ctx.closePath(); blob(ctx, G, 6);
        CP.hero.pad(ctx, 430, 643, 1.15, { wind: clamp(1.4 - lift * 1.4, 0, 1), glow: true });
        // 风向袋
        ctx.translate(at(0, -70), 0);
        ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(760, 650); ctx.lineTo(760, 500); ctx.stroke();
        for (let i = 0; i < 4; i++) { const a = i * 30, w = q => Math.sin(g.t * 8 - q * 0.03) * q * 0.09; poly(ctx, [[762 + a, 502 + i * 3 + w(a)], [792 + a, 505 + i * 3 + w(a + 30)], [792 + a, 531 - i * 3 + w(a + 30)], [762 + a, 536 - i * 3 + w(a)]]); blob(ctx, i % 2 ? '#fff8e6' : '#ff8f6b', 4.5); }
        ctx.restore();
      }
    }

    return {
      start() { chat('chase.hello'); g.turn(true); sfx('hoist'); },
      hint: () => 'chase.hint',
      busy: () => st !== 'fly' || !live().length,
      down(x, y) { if (st !== 'home') { heli.tx = clamp(x, FLY[0], FLY[1]); heli.ty = clamp(y, FLY[2], FLY[3]); } },
      move(x, y) { if (st !== 'home') { heli.tx = clamp(x, FLY[0], FLY[1]); heli.ty = clamp(y, FLY[2], FLY[3]); } },
      tick(dt) {
        tm += dt;
        const want = st === 'lift' ? 60 + 700 * U.ease(clamp((tm - 0.9) / 1.6, 0, 1)) : st === 'home' ? Math.max(40, 460 - tm * 160) : boost > 0 ? 1080 : 420;
        speed += (want - speed) * (1 - Math.exp(-dt * (boost > 0 ? 7 : 2.4))); scroll += speed * dt;
        if (st === 'lift') { // 桨叶转起来 → 离地 → 抬头冲进云里
          lift = clamp((tm - 0.8) / 2, 0, 1);
          if (tm > 0.8 && tm - dt <= 0.8) sfx('whoosh');
          if (!g.held && tm < 2.6) { heli.tx = PAD[0]; heli.ty = PAD[1] - at(245, 330) * U.ease(lift); }
          else if (tm < 0.8) { heli.tx = PAD[0]; heli.ty = PAD[1]; }
          if (tm > 2.8) { st = 'fly'; tm = 0; }
        } else if (st === 'fly') flight(dt);
        else finale(dt);
        if (st !== 'home') { // 弹簧跟手，机头随速度俯仰
          const x0 = heli.x, y0 = heli.y, f = 1 - Math.exp(-dt * (boost > 0 ? 11 : 8));
          heli.x += (heli.tx - heli.x) * f; heli.y += (heli.ty - heli.y) * f;
          heli.vx += ((heli.x - x0) / Math.max(dt, 1e-3) - heli.vx) * f; heli.vy += ((heli.y - y0) / Math.max(dt, 1e-3) - heli.vy) * f;
        } else { heli.vx *= 0.92; heli.vy *= 0.92; }
        const goal = clamp(heli.vx / 1400 + heli.vy / 2200, -0.3, 0.3) + (boost > 0 ? 0.12 : 0.03) - (st === 'lift' ? Math.sin(lift * Math.PI) * 0.26 : 0);
        heli.tilt += (goal - heli.tilt) * (1 - Math.exp(-dt * 9));
        hist.unshift({ x: heli.x, y: heli.y }); if (hist.length > 60) hist.pop();
        boost = Math.max(0, boost - dt);
        if (heli.y > 780) tailSide = -1; else if (heli.y < 560) tailSide = 1;
        tailBend += (tailSide - tailBend) * (1 - Math.exp(-dt * 5));
        // 灯环：从中间穿过就加速，没穿过也没关系
        for (const h of hoops) {
          h.x -= (SPEED + 130) * (boost > 0 ? 1.7 : 1) * dt; h.lit = Math.max(0, h.lit - dt);
          if (!h.past && h.x < heli.x + 20) {
            h.past = true;
            if (Math.abs(h.y - heli.y) < 125 && h.x > heli.x - 160) {
              h.lit = 1; boost = 1.7; g.wake(); sfx('star'); sfx('whoosh'); burst(h.x, h.y - 90, '#ffe27a', 9); burst(h.x, h.y + 90, '#8ff0ff', 9);
              if (!boosted || Math.random() < 0.3) boosted = soft('chase.boost') || boosted;
            }
          }
        }
        while (hoops.length && hoops[0].x < -120 - CP.view.mx) hoops.shift();
        // 速度线与尾迹
        if (speed > 640 && streaks.length < at(26, 34)) streaks.push({ x: CP.W + 50 + CP.view.mx, y: U.rand(60 - CP.view.my, CP.H - 30 + CP.view.my), l: U.rand(90, 260), v: U.rand(1500, 2500) });
        for (let i = streaks.length - 1; i >= 0; i--) { streaks[i].x -= streaks[i].v * dt; if (streaks[i].x < -300 - CP.view.mx) streaks.splice(i, 1); }
        if (boost > 0 && st !== 'home') sparks.push({ x: heli.x - 130, y: heli.y + U.rand(-26, 26), r: U.rand(7, 15), t: 0, c: U.pick(['#6ff2ff', '#fff3a8', '#ffffff']) });
        for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt * 2; s.x -= speed * 0.8 * dt; if (s.t > 1) sparks.splice(i, 1); }
        if (arm && (arm.t += dt * 2.6) > 1) arm = null;
        // 排队的风筝
        const H = HAND();
        chain.forEach((k, i) => {
          k.t += dt;
          if (k.st === 'fly') { // 打个转，飞进队伍
            const p = slot(i), q = clamp(k.t / 0.8, 0, 1), e = U.ease(q);
            k.x = k.fx + (p.x - k.fx) * e; k.y = k.fy + (p.y - k.fy) * e - Math.sin(q * Math.PI) * 90; k.rot = e * TAU;
            if (q >= 1) { k.st = 'tail'; k.rot = 0; }
          } else if (k.st === 'tail') {
            const p = slot(i), f = 1 - Math.exp(-dt * 10), y0 = k.y;
            k.x += (p.x - k.x) * f; k.y += (p.y - k.y) * f; k.rot += (clamp((k.y - y0) / Math.max(dt, 1e-3) / 700, -0.4, 0.4) + Math.sin(g.t * 3 + i) * 0.08 - k.rot) * f;
          } else if (k.st === 'show') { // 在小岛上空排成一道弧
            const a = -Math.PI * (0.9 - 0.8 * i / (total - 1)), px = isle + at(15, 0) + Math.cos(a) * at(318, 282), py = ISLE[1] - 80 + Math.sin(a) * (at(302, 330) - (i % 2) * 36) + Math.sin(g.t * 2.2 + i) * 9;
            const e = U.ease(clamp(k.t / 1.3, 0, 1)); k.x = k.fx + (px - k.fx) * e; k.y = k.fy + (py - k.fy) * e; k.rot = Math.sin(g.t * 2.4 + i * 1.3) * 0.13 + (1 - e) * 0.5;
          }
        });
      },
      draw(ctx) {
        backdrop(ctx);
        ctx.save();
        if (boost > 0) { const z = 1 + 0.035 * Math.sin(clamp((1.7 - boost) / 1.7, 0, 1) * Math.PI); ctx.translate(heli.x, heli.y); ctx.scale(z, z); ctx.translate(-heli.x, -heli.y); }
        ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 6; ctx.beginPath();
        for (const l of streaks) { ctx.moveTo(l.x, l.y); ctx.lineTo(l.x + l.l, l.y); } ctx.stroke();
        if (st === 'home') CP.art.island(ctx, home, isle, ISLE[1], at(2.1, 2.4), { level: 1 });
        // 引线
        const freed = chain.freed, H = HAND();
        const cord = (x1, y1, x2, y2, sag) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag, x2, y2); ctx.stroke(); };
        for (const [col, w] of [['rgba(91,74,66,.55)', 5], ['#fff8e0', 2.5]]) {
          ctx.strokeStyle = col; ctx.lineWidth = w;
          let px = heli.x - 100, py = heli.y + 14;
          for (const k of chain) { if (k.st === 'show') cord(H.x, H.y, k.x, k.y, 24); else if (k.st === 'tail' && !freed) { cord(px, py, k.x, k.y, 14); px = k.x; py = k.y; } }
          for (const k of live()) cord(k.x, k.y, k.x - 60, k.y + 150, 26 + Math.sin(g.t * 5 + k.seed) * 14);
        }
        if (st === 'home') drawHost(ctx);
        for (const k of live()) { // 快靠近时发亮
          const d = clamp((k.x > EDGE ? 0 : 1) * (1.6 - dist(k.x, k.y, heli.x + 40, heli.y) / REACH / 1.4), 0, 1), G = ctx.createRadialGradient(k.x, k.y, 20, k.x, k.y, 125);
          G.addColorStop(0, 'rgba(255,248,190,' + (0.4 + 0.5 * d) + ')'); G.addColorStop(1, 'rgba(255,248,190,0)'); ctx.fillStyle = G; ctx.fillRect(k.x - 125, k.y - 125, 250, 250);
        }
        const wind = clamp(speed / 520, 0.25, 1.15);
        chain.slice().reverse().forEach(k => { if (k.st !== 'fly') kiteArt(ctx, k, k.x, k.y, k.st === 'show' ? 0.78 : 0.66, k.rot, g.t, k.st === 'show' ? 0.25 : wind); });
        for (const s of sparks) { ctx.globalAlpha = 1 - s.t; ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (1 - s.t * 0.6), 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1;
        for (const h of hoops) CP.hero.hoop(ctx, h.x, h.y, 1.12, false, h.lit > 0);
        for (const k of live()) kiteArt(ctx, k, k.x, k.y, k.size, k.rot, g.t, 0.75);
        const bob = Math.sin(g.t * 3) * (st === 'lift' && tm < 0.8 ? 1.5 : 5), hy = heli.y + bob - (g.over ? hop(g.t) : 0);
        CP.hero.draw(ctx, 'jifeng', heli.x, hy, 0.82, { morph, sup, power: sup, tilt: heli.tilt * (1 - morph), happy: !!arm || boost > 0 || st === 'home', hat: CP.save.hat, paint: CP.save.paint });
        if (arm && st !== 'home') { // 机械臂一把捞住
          const e = Math.sin(clamp(arm.t, 0, 1) * Math.PI), sx = heli.x + 30, sy = hy + 52;
          CP.hero.reach(ctx, 'jifeng', sx, sy, sx + (arm.k.x - sx) * e, sy + (arm.k.y - sy) * e, arm.t > 0.4);
        }
        for (const k of chain) if (k.st === 'fly') kiteArt(ctx, k, k.x, k.y, 1 - 0.34 * clamp(k.t / 0.8, 0, 1), k.rot, g.t, wind);
        for (const h of hoops) CP.hero.hoop(ctx, h.x, h.y, 1.12, true, h.lit > 0);
        ctx.restore();
        dots(ctx, got, total, '#6fb1f5');
      },
      hand(ctx, p) {
        const k = live().sort((a, b) => a.x - b.x)[0];
        if (k) handDrag(ctx, { x: heli.x + 30, y: heli.y + 30 }, { x: clamp(k.x, at(200, 110), at(1060, 620)), y: k.y + 20 }, p);
      }
    };
  });
})();
