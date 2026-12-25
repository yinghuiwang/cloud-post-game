// 大力·盖高楼：点一下放下一层，歪一点自动扶正；每层住进一位岛民，封顶后整栋亮灯
(function () {
  'use strict';
  const CP = window.CP = window.CP || {};
  const { at, mission, lines, say, blob, rr, face, hop, clamp, sfx, burst, INK, TAU } = CP.kit;

  lines({
    'tower.hello': say('dali', '嘿嘿，我来吊楼层。小队长，点一下，我就放！', '小队长，咱们盖一座高楼吧！对准了，就点一下！'),
    'tower.hint': say('dali', '飞到高楼正上方，就点一下！', '不着急，看准了再点。'),
    'tower.miss': say('dali', '哎哟，弹回来啦！没事，再放一次。', '嘿嘿，偏了一点点。咱们慢慢来。'),
    'tower.perfect': say('dali', '哇，放得正正好！', '稳稳当当！小队长，真准呀！'),
    'tower.roof': say('dali', '楼层都盖好啦！还差一个大屋顶！'),
    'tower.lights': say('dali', '封顶啦！看，灯要亮起来喽！'),
    'tower.end': say('dali', '好高的楼呀！小队长，咱俩真有劲儿！', '家家都亮灯啦，我心里暖乎乎的！'),
    'tower.in.rain': say('rain', '哇，我的小房间！窗户好大呀！'),
    'tower.in.hoist': say('hoist', '真舒服，今晚我住这儿！'),
    'tower.in.stars': say('stars', '住得高高的，看星星真方便！'),
    'tower.in.shells': say('shells', '嘿，从这儿能看见大海！'),
    'tower.in.bridge': say('bridge', '这楼真结实，我跺跺脚都不晃！'),
    'tower.in.boss': say('boss', '呵呵，这间屋子，我喜欢！')
  });

  const FH = 112, HW = 132, ROOF = 150, PLOT = 26;              // 楼层高、半宽、屋顶高、地基高
  const SETS = [
    ['#ff9d7a', '#ffd27a', '#8fd6c4', '#9cc4f5', '#ffb8a8', '#c9e08a'],
    ['#7fc8ea', '#fff0cf', '#ffb27a', '#8fd6b4', '#ffd98a', '#a9b8f2'],
    ['#ffcf7a', '#f59a86', '#fff0cf', '#7ecfc0', '#f7b98d', '#96bdf0'],
    ['#a4d98f', '#ffe3a0', '#86c3ee', '#ffa98c', '#fff0cf', '#7dd0c8']
  ];
  const ROOFS = ['#e8705c', '#4f8fd0', '#3fa592', '#e59a3c'];
  const BULBS = ['#ffe27a', '#ff9f7a', '#8fe3ff', '#b6f09a'];
  const DAY = [[111, 196, 240], [186, 230, 247], [255, 240, 208]], DUSK = [[38, 42, 104], [104, 86, 158], [255, 170, 128]];
  const rgb = (a, b, k) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',') + ')';
  const bounce = (t, a, w, d) => a * Math.exp(-t * d) * Math.cos(t * w);

  mission('tower', {
    name: '盖高楼', by: 'dali', host: 'bridge', ground: 'bridge', color: '#4faa86', music: 'play', tall: true,
    thanks: ['好高的楼呀！站在上面，能看见我的家。'],
    emblem(ctx, { shape, poly }) { // 高楼
      ['#ffcf45', '#6bb8ff', '#ff8f6b'].forEach((c, i) => {
        shape(ctx, c, 4, () => ctx.rect(-26 + i % 2 * 4, 18 - i * 22, 48, 22));
        for (const k of [0, 1]) shape(ctx, '#fff8dc', 0, () => ctx.rect(-17 + i % 2 * 4 + k * 20, 24 - i * 22, 10, 10));
      });
      shape(ctx, '#4faa86', 4, poly(ctx, [-34, -26], [-2, -48], [30, -26]));
    }
  }, g => {
    CP.hero.warm('dali');
    const n = 4 + g.level, U = CP.util;
    const AMP = at([225, 270, 305], [180, 195, 208])[g.level], SPEED = [0.8, 0.95, 1.05][g.level], TOL = at([135, 118, 95], [120, 106, 88])[g.level];
    // CX 楼的中线，GY 地面，KEEP 楼顶露出多高以后镜头才跟着升（竖版能同时看到三四层），FLY 大力飞多高
    const CX = CP.W / 2, GY = at(610, 1120), KEEP = at(118, 372), FLY = at(140, 300), OUT = () => -270 - CP.view.mx;
    const set = U.shuffle(U.pick(SETS)), roofCol = U.pick(ROOFS), roofKind = (g.times + Math.floor(Math.random() * 2)) % 4;
    const wins = U.shuffle([0, 1, 2, 3, 0, 1]), decos = U.shuffle([0, 1, 2, 3, 1, 2]);
    const folk = U.shuffle(['rain', 'hoist', 'stars', 'shells', 'bridge', 'boss']).slice(0, n);
    const make = i => i < n
      ? { i, h: FH, col: set[i], win: wins[i], deco: decos[i], who: folk[i], x: 0, t: 0, pop: 0, lit: 0 }
      : { i, h: ROOF, roof: roofKind, col: roofCol, x: 0, t: 0, pop: 0, lit: 0 };
    const stack = [], dust = [], tall = n * FH + ROOF;
    const heli = { x: OUT(), y: FLY, vx: 0, morph: 0 };
    // come 吊来 / swing 左右飞 / aim 自动对准 / fall 下落 / bounce 弹回 / settle 落定 / show 亮灯
    let block = make(0), st = 'come', tm = 0, ph = -Math.PI / 2, swing = 0, vs = 0; // 吊着的楼层、摆角
    let fall = null, miss = 0, sway = 9, gy = GY, zoom = 1, dusk = 0, lightT = 0, litN = 0;
    let talking = false, talkNo = 0, pend = '', kick = 0;

    // 说话排队：不打断还没说完的话
    function chat(k) { const no = ++talkNo; talking = true; pend = ''; g.say(k).then(() => { if (no === talkNo) talking = false; }); }
    const later = k => { if (talking) pend = k; else chat(k); };

    const topH = () => PLOT + stack.reduce((s, b) => s + b.h, 0);
    const swingX = () => CX + Math.sin(ph) * AMP;
    const tol = () => TOL + miss * 40;
    const hung = () => ({ x: heli.x + Math.sin(swing) * 128, y: heli.y + 60 + Math.cos(swing) * 56 }); // 楼层顶边中点
    const lined = () => st === 'swing' && Math.abs(hung().x - CX) < tol();

    function puff(x, h, k) { // 尘土：世界坐标，h 为离地高度
      for (let i = 0; i < k; i++) {
        const d = i % 2 ? 1 : -1;
        dust.push({ x: x + d * U.rand(60, HW), h: h + U.rand(0, 10), vx: d * U.rand(70, 260), vh: U.rand(10, 90), r: U.rand(10, 22), t: 0, d: U.rand(0.5, 0.9) });
      }
    }
    function drop() {
      const p = hung();
      fall = { x: p.x, y: p.y, v: 60, rot: swing * 0.6 };
      st = 'fall'; tm = 0; kick = 1; sfx('whoosh');
    }
    function land() {
      const off = fall.x - CX;
      if (Math.abs(off) > tol()) { // 小云垫接住，弹回吊钩
        g.miss(); miss++; st = 'bounce'; tm = 0; fall.x0 = fall.x; fall.y0 = fall.y; sfx('bump'); chat('tower.miss'); return;
      }
      const b = block, h = topH();
      b.x = b.off = off; b.good = Math.abs(off) < 34 && !miss; stack.push(b); block = fall = null;
      sway = 0; miss = 0; st = 'settle'; tm = 0;
      sfx('drop'); puff(CX + off, h, 14);
      if (b.good) { sfx('star'); burst(CX - 110, gy - h, '#ffe27a', 9); burst(CX + 110, gy - h, '#ffe27a', 9); }
    }

    function step(dt) {
      tm += dt;
      const vx0 = heli.vx; let nx = heli.x;
      if (st === 'come') {
        const k = clamp(tm / 1.9, 0, 1), e = 1 - Math.pow(1 - k, 3);
        ph = -Math.PI / 2; nx = OUT() + (swingX() - OUT()) * e;
        if (k >= 1) { st = 'swing'; tm = 0; }
      } else if (st === 'swing') {
        ph += dt * SPEED * (miss ? 0.75 : 1); nx = swingX();
      } else if (st === 'aim') { // 连着放偏两次：大力自己飞到正上方再放
        nx = heli.x + (CX - heli.x) * (1 - Math.exp(-dt * 7));
        if (tm > 0.3 && Math.abs(hung().x - CX) < 40 || tm > 1.5) drop();
      } else if (st === 'fall') {
        fall.v += 2300 * dt; fall.y += fall.v * dt; fall.rot *= Math.exp(-dt * 5);
        nx = heli.x + heli.vx * 0.9 * dt;
        const goal = gy - topH() - block.h;
        if (fall.y >= goal) { fall.y = goal; land(); }
      } else if (st === 'bounce') {
        const k = clamp((tm - 0.14) / 0.75, 0, 1), p = hung();
        if (k > 0) {
          fall.x = fall.x0 + (p.x - fall.x0) * U.ease(k);
          fall.y = fall.y0 + (p.y - fall.y0) * k - Math.sin(k * Math.PI) * 70;
          fall.rot = Math.sin(k * Math.PI) * 0.22;
        }
        if (k >= 1) { fall = null; st = 'swing'; tm = 0; vs += 1.2; ph = Math.asin(clamp((heli.x - CX) / AMP, -1, 1)); sfx('hoist'); }
      } else if (st === 'settle') {
        const b = stack[stack.length - 1];
        if (b.who && !b.in && tm > 0.55) { b.in = true; sfx('pop'); chat(b.good && Math.random() < 0.4 ? 'tower.perfect' : 'tower.in.' + b.who); }
        if (tm > 1.1) nx = heli.x + Math.min(900, tm * 520) * dt;
        if (stack.length > n) { if (tm > 1.1) { st = 'show'; tm = 0; heli.fx = heli.x; heli.fy = heli.y; chat('tower.lights'); } }
        else if (tm > 2.7) {
          block = make(stack.length); st = 'come'; tm = 0; nx = heli.x = OUT(); heli.vx = 0; swing = 0.2; sfx('hoist');
          if (g.two) g.turn(); else if (stack.length === n) later('tower.roof');
        }
      } else if (st === 'show') show(dt);
      if (st !== 'show') {
        heli.vx += ((nx - heli.x) / Math.max(dt, 1e-3) - heli.vx) * (1 - Math.exp(-dt * 14));
        heli.x = nx;
      }
      // 吊绳随机身加速度轻轻晃
      const acc = clamp((heli.vx - vx0) / Math.max(dt, 1e-3), -1600, 1600);
      vs += (-30 * Math.sin(swing) - acc * 0.0035 - vs * 2.6) * dt;
      swing = clamp(swing + vs * dt, -0.3, 0.3);
    }

    // 封顶：镜头拉远看全楼，天色变晚，从下到上亮灯
    function show(dt) {
      dusk = Math.min(1, dusk + dt / 1.8);
      const m = heli.morph; heli.morph = clamp((tm - 0.9) / 1, 0, 1);
      if (m === 0 && heli.morph > 0) sfx('transform');
      if (tm > 1.7 && litN < stack.length) {
        lightT -= dt;
        if (lightT <= 0) {
          const b = stack[litN], y = gy - (PLOT + litN * FH + b.h / 2) * zoom;
          b.on = true; CP.audio.note(litN % 4); lightT = 0.45;
          burst(CX - HW * zoom, y, '#ffe27a', 7); burst(CX + HW * zoom, y, '#ffe27a', 7);
          litN++; if (litN === stack.length) tm = 10;
        }
      }
      if (litN === stack.length && tm > 14) g.finish('tower.end');
    }

    // ---------- 画 ----------
    function backdrop(ctx) {
      const up = gy - GY, f = CP.frame(), ex = CP.bleed(), G = ctx.createLinearGradient(0, 0, 0, CP.H);
      G.addColorStop(0, rgb(DAY[0], DUSK[0], dusk)); G.addColorStop(0.55, rgb(DAY[1], DUSK[1], dusk)); G.addColorStop(1, rgb(DAY[2], DUSK[2], dusk));
      ctx.fillStyle = G; CP.flood(ctx);
      ctx.save();
      if (dusk > 0) {
        ctx.fillStyle = '#fff6c8';
        for (let i = 0; i < at(46, 80); i++) { ctx.globalAlpha = dusk * (0.5 + 0.4 * Math.sin(g.t * 2 + i * 2.3)); ctx.beginPath(); ctx.arc((i * 379 + at(0, i * i * 37) + 40) % (CP.W + ex * 2) - ex, (i * 151 + 20) % (at(430, 860) - f.t) + f.t, 1.6 + i % 3, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
      // 太阳落下，月亮升起
      const ball = (y, a, b) => { ctx.fillStyle = a; ctx.beginPath(); ctx.arc(at(1010, 560), y, 92, 0, TAU); ctx.fill(); ctx.fillStyle = b; ctx.beginPath(); ctx.arc(at(1010, 560), y, 58, 0, TAU); ctx.fill(); };
      ball(at(170, 260) + up * 0.08 + dusk * at(760, 1300), 'rgba(255,240,170,.35)', '#fff0a8');
      if (dusk > 0) ball(at(960, 1560) - dusk * at(790, 1310), 'rgba(255,245,205,.16)', '#fff3c4');
      // 远处的小城剪影
      const city = at(648, 1150) + up * 0.35, tallK = at(1, 1.5); // 竖版的小城高一些
      for (const [col, y, k] of [[rgb([158, 214, 226], [84, 74, 142], dusk), city - 46, 1], [rgb([134, 202, 206], [66, 60, 124], dusk), city, 2]]) {
        if (y - 200 * tallK > f.b) continue;
        ctx.fillStyle = col; ctx.beginPath();
        for (let i = -Math.ceil(ex / 104); i < CP.W / 104 + 1 + ex / 104; i++) {
          const n = i + 13, w = 74 + (n * k * 37) % 46, h = (70 + (n * k * 53) % 130) * tallK, x = i * 104 - 30 + k * 20;
          ctx.moveTo(x + w, y - h); ctx.arc(x + w / 2, y - h, w / 2, 0, Math.PI, true); ctx.lineTo(x, f.b + 9); ctx.lineTo(x + w, f.b + 9); ctx.closePath();
        }
        ctx.fill();
        if (dusk > 0.3) { ctx.fillStyle = 'rgba(255,226,130,' + (dusk - 0.3) + ')'; for (let i = 0; i < 26; i++) ctx.fillRect((i * 83 * k + 34) % (f.w - 10) + f.l, y - at(60, 100) + (i * 41) % 90, 9, 12); }
      }
      for (let i = 0; i < 12; i++) {
        const y = at(330, 800) - i * 150 + up * 0.6, x = (i * 467 + 120 + g.t * 9 * (1 + i % 3 * 0.4)) % (CP.W + 280 + ex * 2) - 140 - ex + (i % 2 ? 1 : -1) * dusk * dusk * 1500; // 入夜时云朵向两边散开
        if (y > f.t - 90 && y < f.b + 90) CP.art.cloud(ctx, x, y, 0.8 + (i % 3) * 0.28, {});
      }
      ctx.restore();
    }

    const late = h => rgb([1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [58, 62, 122], dusk * 0.5); // 草木随天色变暗
    function tree(ctx, x, y, s, col) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      rr(ctx, -10, -60, 20, 64, 8); blob(ctx, late('#b98a5c'), 5);
      ctx.beginPath(); ctx.arc(-24, -78, 30, TAU * 0.25, TAU * 0.72); ctx.arc(0, -108, 34, TAU * 0.55, TAU * 0.95); ctx.arc(26, -76, 30, TAU * 0.78, TAU * 0.25); ctx.closePath(); blob(ctx, late(col), 5);
      ctx.fillStyle = 'rgba(255,255,255,' + 0.35 * (1 - dusk * 0.6) + ')'; ctx.beginPath(); ctx.ellipse(-12, -114, 12, 7, -0.5, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // 地面：以楼底中心为原点
    function meadow(ctx) {
      const gr = ctx.createLinearGradient(0, -20, 0, 260); gr.addColorStop(0, late('#a5dc7c')); gr.addColorStop(1, late('#5fae62'));
      ctx.beginPath(); ctx.moveTo(-1400, 60); ctx.quadraticCurveTo(-600, -34, 0, -16); ctx.quadraticCurveTo(600, -34, 1400, 60); ctx.lineTo(1400, 700); ctx.lineTo(-1400, 700); ctx.closePath(); blob(ctx, gr, 6);
      ctx.beginPath(); ctx.moveTo(-90, 6); ctx.bezierCurveTo(-150, 60, -40, 90, -120, 170); ctx.quadraticCurveTo(-190, 270, -170, 700); ctx.lineTo(240, 700); ctx.quadraticCurveTo(230, 300, 130, 170); ctx.bezierCurveTo(170, 90, 70, 60, 90, 6); ctx.closePath(); ctx.fillStyle = late('#f7e2b0'); ctx.fill();
      if (CP.tall) { tree(ctx, -430, 8, 1.1, '#94d07a'); tree(ctx, -292, 2, 1.3, '#7cc46a'); tree(ctx, 440, 10, 1.2, '#74bd68'); tree(ctx, 300, 0, 1.15, '#8bcb72'); }
      else { tree(ctx, -575, 8, 1.15, '#7cc46a'); tree(ctx, -720, 20, 0.9, '#94d07a'); tree(ctx, 560, 6, 1.05, '#8bcb72'); tree(ctx, 700, 18, 1.25, '#74bd68'); }
      rr(ctx, -HW - 34, -PLOT, HW * 2 + 68, PLOT + 14, 14); blob(ctx, '#d9d3c6', 5);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(ctx, -HW - 22, -PLOT + 6, HW * 2 + 44, 7, 4); ctx.fill();
      folk.forEach((w, i) => { // 等着搬家的岛民
        if (stack[i] && stack[i].in) return;
        const q = i >> 1, x = (i % 2 ? 1 : -1) * at(245 + q * 118, [225, 300, 125][q]); // 竖版站成前后两排
        CP.art.resident(ctx, w, x, at(34 + (i % 3) * 6, [50, 140, 168][q]) - Math.max(0, Math.sin(g.t * 3 + i * 1.7)) * 8, at(0.62, 0.68), { happy: true, wave: i === stack.length });
      });
    }

    function winPath(ctx, kind, w, h) {
      const y = -57;
      if (kind === 1) { ctx.beginPath(); ctx.moveTo(-w / 2, y + h / 2); ctx.lineTo(-w / 2, y - h / 2 + 34); ctx.bezierCurveTo(-w / 2, y - h / 2 - 12, w / 2, y - h / 2 - 12, w / 2, y - h / 2 + 34); ctx.lineTo(w / 2, y + h / 2); ctx.closePath(); }
      else if (kind === 2) { ctx.beginPath(); ctx.ellipse(0, y, w / 2 - 4, h / 2 + 3, 0, 0, TAU); }
      else rr(ctx, -w / 2, y - h / 2, w, h, 12);
    }
    const glass = b => rgb([166, 219, 238], [255, 224, 120], b.lit);

    // 楼层：底边中点为原点
    function floorArt(ctx, b) {
      const h = FH;
      rr(ctx, -HW, -h + 4, HW * 2, h - 4, 14); blob(ctx, b.col, 6);
      ctx.save(); rr(ctx, -HW + 3, -h + 7, HW * 2 - 6, h - 10, 12); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(-HW, -h, 20, h);
      ctx.fillStyle = 'rgba(70,40,60,.12)'; ctx.fillRect(HW - 24, -h, 24, h);
      ctx.restore();
      // 两侧小窗与装饰
      for (const s of [-1, 1]) {
        const x = s * 97;
        if (b.deco === 0) { ctx.beginPath(); ctx.arc(x, -58, 17, 0, TAU); blob(ctx, '#fff8e6', 4.5); ctx.beginPath(); ctx.arc(x, -58, 10, 0, TAU); blob(ctx, glass(b), 3); }
        else if (b.deco === 1) { rr(ctx, x - 16, -84, 32, 50, 9); blob(ctx, '#fff8e6', 4.5); rr(ctx, x - 9, -77, 18, 36, 5); blob(ctx, glass(b), 3); }
        else if (b.deco === 2) { for (const y of [-74, -44]) { rr(ctx, x - 14, y - 11, 28, 22, 7); blob(ctx, glass(b), 4.5); } }
        else { // 壁灯
          if (b.lit > 0) { ctx.fillStyle = 'rgba(255,228,130,' + 0.4 * b.lit + ')'; ctx.beginPath(); ctx.arc(x, -62, 34, 0, TAU); ctx.fill(); }
          rr(ctx, x - 5, -58, 10, 28, 4); blob(ctx, '#7d6a62', 4); ctx.beginPath(); ctx.arc(x, -66, 14, 0, TAU); blob(ctx, b.lit > 0.4 ? '#fff0a0' : '#fffaf0', 4.5);
        }
      }
      // 大窗
      winPath(ctx, b.win, 134, 92); blob(ctx, '#fff8e6', 5);
      ctx.save(); winPath(ctx, b.win, 118, 78); ctx.fillStyle = glass(b); ctx.fill(); ctx.clip();
      if (b.lit < 1) { ctx.fillStyle = 'rgba(255,255,255,' + 0.4 * (1 - b.lit) + ')'; ctx.beginPath(); ctx.moveTo(-50, -10); ctx.lineTo(-8, -110); ctx.lineTo(14, -110); ctx.lineTo(-28, -10); ctx.closePath(); ctx.fill(); }
      if (b.pop > 0) {
        const q = b.pop - 1, e = 1 + 2.6 * q * q * q + 1.6 * q * q, low = (b.who === 'shells' ? 0 : 14) + (b.win === 3 ? 10 : 0);
        CP.art.resident(ctx, b.who, 0, low + (1 - e) * 120 - (st === 'show' ? hop(g.t + b.i) * 0.35 : 0), 0.6, { happy: true, wave: b.t < 3 || st === 'show', talk: CP.speaking === b.who });
      }
      ctx.restore();
      winPath(ctx, b.win, 118, 78); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
      if (b.win === 3) { // 条纹雨篷
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-60 + i * 20, -106); ctx.lineTo(-40 + i * 20, -106); ctx.lineTo(-48 + i * 24, -90); ctx.arc(-60 + i * 24, -90, 12, 0, Math.PI); ctx.closePath(); blob(ctx, i % 2 ? '#fff8e6' : '#ff8f6b', 3.5); }
      } else if (b.win === 0) { // 小阳台
        rr(ctx, -72, -31, 144, 22, 8); blob(ctx, '#fff8e6', 4.5);
        ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.beginPath(); for (let i = -2; i <= 2; i++) { ctx.moveTo(i * 24, -26); ctx.lineTo(i * 24, -13); } ctx.stroke();
      }
      // 楼板
      rr(ctx, -HW - 9, -14, HW * 2 + 18, 16, 8); blob(ctx, '#fff3dc', 5);
      if (b.lit > 0) { // 彩灯串
        for (let i = 0; i < 9; i++) {
          const x = -HW + 4 + i * (HW * 2 - 8) / 8, on = 0.55 + 0.45 * Math.sin(g.t * 5 + i * 1.6 + b.i);
          ctx.globalAlpha = b.lit * on * 0.75; ctx.fillStyle = BULBS[(i + b.i) % 4]; ctx.beginPath(); ctx.arc(x, -5, 15, 0, TAU); ctx.fill();
          ctx.globalAlpha = b.lit; ctx.beginPath(); ctx.arc(x, -5, 6, 0, TAU); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }

    function roofArt(ctx, b) {
      const c = b.col, on = b.lit, lamp = rgb([255, 248, 230], [255, 226, 110], on);
      if (b.roof === 0) { // 圆穹顶
        const w = Math.sin(g.t * 5) * 5;
        ctx.beginPath(); ctx.moveTo(0, -90); ctx.lineTo(0, -142); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -142); ctx.quadraticCurveTo(20, -150 + w, 44, -132 + w); ctx.lineTo(0, -114); ctx.closePath(); blob(ctx, '#ffd05a', 4.5);
        ctx.beginPath(); ctx.moveTo(-HW + 6, -14); ctx.bezierCurveTo(-HW + 6, -122, HW - 6, -122, HW - 6, -14); ctx.closePath(); blob(ctx, c, 6);
        ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-74, -22); ctx.quadraticCurveTo(-64, -76, -14, -90); ctx.moveTo(74, -22); ctx.quadraticCurveTo(64, -76, 14, -90); ctx.stroke();
      } else if (b.roof === 1) { // 尖尖瓦顶
        ctx.beginPath(); ctx.moveTo(-HW - 22, -12); ctx.quadraticCurveTo(-64, -34, -12, -122); ctx.quadraticCurveTo(0, -136, 12, -122); ctx.quadraticCurveTo(64, -34, HW + 22, -12); ctx.closePath(); blob(ctx, c, 6);
        ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (const [x, y] of [[-14, -92], [14, -92], [-80, -30], [80, -30]]) { ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.quadraticCurveTo(x, y + 11, x + 13, y); ctx.stroke(); }
        CP.art.star(ctx, 0, -130, 25, { glow: on > 0.3 });
      } else if (b.roof === 2) { // 瞭望灯室
        rr(ctx, -HW + 8, -50, HW * 2 - 16, 40, 14); blob(ctx, c, 6);
        rr(ctx, -46, -104, 92, 58, 10); blob(ctx, lamp, 5.5);
        face(ctx, 0, -78, 0.9, true);
        ctx.beginPath(); ctx.moveTo(-62, -100); ctx.quadraticCurveTo(0, -172, 62, -100); ctx.closePath(); blob(ctx, c, 6);
        ctx.beginPath(); ctx.arc(0, -142, 9, 0, TAU); blob(ctx, '#ffd05a', 4.5);
      } else { // 大钟顶
        rr(ctx, -HW + 2, -40, HW * 2 - 4, 30, 12); blob(ctx, c, 6);
        ctx.beginPath(); ctx.moveTo(-76, -38); ctx.lineTo(-76, -82); ctx.quadraticCurveTo(0, -196, 76, -82); ctx.lineTo(76, -38); ctx.closePath(); blob(ctx, c, 6);
        ctx.beginPath(); ctx.arc(0, -82, 34, 0, TAU); blob(ctx, lamp, 5.5);
        ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -82); ctx.lineTo(0, -104); ctx.moveTo(0, -82); ctx.lineTo(Math.cos(g.t) * 17, -82 + Math.sin(g.t) * 17); ctx.stroke();
      }
      if (b.roof < 2) face(ctx, 0, -50, 0.95, true);
      rr(ctx, -HW - 14, -16, HW * 2 + 28, 18, 9); blob(ctx, '#fff3dc', 5);
    }
    const art = (ctx, b) => b.who ? floorArt(ctx, b) : roofArt(ctx, b);

    function sling(ctx, p, rot, b) {
      const w = HW - (b.who ? 26 : 6), dy = b.who ? 6 : b.h - 16, c = Math.cos(rot), s = Math.sin(rot);
      ctx.save(); ctx.lineCap = 'round';
      for (const [col, lw] of [[INK, 9], ['#ffcf45', 4]]) {
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
        for (const k of [-1, 1]) { ctx.moveTo(heli.x, heli.y + 56); ctx.lineTo(p.x + k * w * c - dy * s, p.y + k * w * s + dy * c); }
        ctx.stroke();
      }
      ctx.restore();
    }
    function hangArt(ctx, x, y, rot, b, sq) { // x,y 为顶边中点
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.translate(0, b.h); ctx.scale(1 + (1 - sq) * 0.5, sq); art(ctx, b); ctx.restore();
    }
    function trampoline(ctx) {
      const k = clamp(Math.min(tm * 9, (0.89 - tm) * 4), 0, 1), dip = Math.sin(clamp(tm / 0.22, 0, 1) * Math.PI) * 24;
      if (k > 0.02) CP.art.cloud(ctx, fall.x0, gy - topH() + 34 + dip, 1.75 * k, { face: true });
    }
    function progress(ctx) { // 左边的小楼：盖好几层亮几层
      ctx.save(); ctx.translate(68, at(440, 880));
      rr(ctx, -40, -(n * 28) - 58, 80, n * 28 + 78, 24); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
      for (let i = 0; i < n; i++) { rr(ctx, -24, -(i + 1) * 28 + 4, 48, 24, 6); blob(ctx, i < stack.length ? set[i] : 'rgba(255,255,255,.7)', 4); }
      ctx.beginPath(); ctx.moveTo(-31, -n * 28 + 1); ctx.lineTo(0, -n * 28 - 32); ctx.lineTo(31, -n * 28 + 1); ctx.closePath(); blob(ctx, stack.length > n ? roofCol : 'rgba(255,255,255,.7)', 4);
      ctx.restore();
    }

    return {
      start() { chat('tower.hello'); g.turn(true); },
      hint: () => 'tower.hint',
      busy: () => st !== 'swing',
      down() {
        if (st !== 'swing' || tm < 0.12) return;
        if (miss >= 2 && !lined()) { st = 'aim'; tm = 0; sfx('tap'); } else drop();
      },
      tick(dt) {
        step(dt);
        if (pend && !talking) chat(pend);
        sway += dt; kick = Math.max(0, kick - dt * 2.4);
        for (const b of stack) {
          b.t += dt;
          b.x = b.off * (b.t < 0.12 ? 1 : Math.exp(-(b.t - 0.12) * 9)); // 自动扶正
          if (b.in) b.pop = Math.min(1, b.pop + dt * 2.6);
          if (b.on) b.lit = Math.min(1, b.lit + dt * 4);
        }
        for (let i = dust.length - 1; i >= 0; i--) {
          const d = dust[i]; d.t += dt; d.x += d.vx * dt; d.h += d.vh * dt; d.vx *= Math.exp(-dt * 3.4);
          if (d.t > d.d) dust.splice(i, 1);
        }
        const end = st === 'show', gz = end ? Math.min(at(1, 1.2), at(590, 930) / (tall + PLOT)) : 1, goal = end ? at(668, 1130) : GY + Math.max(0, topH() - KEEP);
        const f = 1 - Math.exp(-dt * (end ? 2.6 : 3.2));
        zoom += (gz - zoom) * f; if (st !== 'fall' && st !== 'bounce') gy += (goal - gy) * f;
        if (end) { // 大力落到楼旁边，变成机器人一起看灯
          const k = U.ease(clamp(tm / 1.3, 0, 1));
          heli.x = heli.fx + (at(268, 125) - heli.fx) * k; heli.y = heli.fy + (at(560, 1120) - heli.fy) * k; heli.vx *= 0.94;
        }
      },
      draw(ctx) {
        backdrop(ctx);
        const low = CP.frame().b;
        ctx.save(); ctx.translate(CX, gy); ctx.scale(zoom, zoom);
        if (gy - 200 < low) meadow(ctx);
        const amp = 13 * Math.exp(-sway * 2.6) * Math.sin(sway * 13), total = topH(), roof = stack[n], last = stack[stack.length - 1];
        if (litN > 0) { // 整栋暖光
          const r = 560, G = ctx.createRadialGradient(0, -total / 2, 60, 0, -total / 2, r);
          G.addColorStop(0, 'rgba(255,220,130,' + 0.5 * litN / stack.length + ')'); G.addColorStop(1, 'rgba(255,220,130,0)'); ctx.fillStyle = G; ctx.fillRect(-r, -total / 2 - r, r * 2, r * 2);
        }
        if (roof && roof.lit > 0) { // 屋顶光束
          ctx.save(); ctx.translate(0, -total + 60); ctx.rotate(g.t * 0.35); 
          const G = ctx.createRadialGradient(0, 0, 60, 0, 0, 440); G.addColorStop(0, 'rgba(255,238,160,' + 0.34 * roof.lit + ')'); G.addColorStop(1, 'rgba(255,238,160,0)'); ctx.fillStyle = G;
          for (let i = 0; i < 6; i++) { ctx.rotate(TAU / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-52, -430); ctx.lineTo(52, -430); ctx.closePath(); ctx.fill(); }
          ctx.restore();
        }
        // 落点提示：易一直有，中只亮一条线，稍难时弹回过或停住才给
        if (block && st !== 'bounce' && (g.level < 2 || miss > 0 || g.idle > 5)) {
          const ok = lined() || st === 'fall';
          ctx.save(); ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.strokeStyle = ok ? '#fff27a' : 'rgba(255,255,255,.75)';
          if (g.level === 0 || miss > 0) { ctx.setLineDash([4, 17]); ctx.lineDashOffset = -g.t * 22; rr(ctx, -HW, -total - block.h + 8, HW * 2, block.h - 10, 14); if (ok) { ctx.fillStyle = 'rgba(255,242,122,.28)'; ctx.fill(); } ctx.stroke(); }
          else { ctx.beginPath(); ctx.moveTo(-HW + 14, -total - 7); ctx.lineTo(HW - 14, -total - 7); ctx.stroke(); }
          ctx.restore();
        }
        let h = PLOT;
        stack.forEach((b, i) => {
          if (gy - (h + b.h) * zoom < low + 40) {
            const lag = clamp(1 - (stack.length - 1 - i) * 0.3, 0, 1), sq = 1 - bounce(last.t, 0.17 * lag, 17, 5.5); // 下面几层跟着压一下
            ctx.save(); ctx.translate(b.x + amp * (i + 1) / (n + 1), -h);
            ctx.rotate(b.x * 0.0011 + bounce(b.t, b.off * 0.0005, 14, 5)); ctx.scale(1 + (1 - sq) * 0.45, sq);
            art(ctx, b); ctx.restore();
          }
          h += b.h;
        });
        ctx.fillStyle = '#fff6e2'; ctx.strokeStyle = 'rgba(150,120,95,.55)'; ctx.lineWidth = 3;
        for (const d of dust) { const k = d.t / d.d; ctx.globalAlpha = 0.9 * (1 - k); ctx.beginPath(); ctx.arc(d.x - CX, -d.h, d.r * (0.6 + k * 1.1), 0, TAU); ctx.fill(); ctx.stroke(); }
        ctx.globalAlpha = 1; ctx.restore();

        if (st === 'bounce') trampoline(ctx);
        const p = hung(), rot = swing * 0.6;
        if (block && !fall) { sling(ctx, p, rot, block); hangArt(ctx, p.x, p.y, rot, block, 1); }
        else if (block) hangArt(ctx, fall.x, fall.y, fall.rot, block, st === 'bounce' ? 1 - Math.sin(clamp(tm / 0.2, 0, 1) * Math.PI) * 0.2 : 1.05);
        const m = heli.morph;
        CP.hero.draw(ctx, 'dali', heli.x, heli.y + Math.sin(g.t * 2.4) * 5 * (1 - m) - Math.sin(kick * Math.PI) * 16 - (g.over ? hop(g.t) : 0), 0.86 - m * 0.06,
          { morph: m, tilt: clamp(heli.vx / 700, -1, 1) * 0.16 * (1 - m), happy: st === 'settle' || st === 'show', hat: CP.save.hat, paint: CP.save.paint });
        progress(ctx);
      },
      hand(ctx, p) { // 对准时手指按下，教孩子看时机
        const ok = lined(), x = CX + 50, y = at(520, 660);
        if (ok) { ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(x, y, 34 + (p * 60) % 40, 0, TAU); ctx.stroke(); ctx.restore(); }
        CP.art.hand(ctx, x, y + (ok ? 0 : 18), { press: ok });
      }
    };
  });
})();
