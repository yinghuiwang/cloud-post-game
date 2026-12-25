// 「雾海点灯」的另一种玩法：听回声。点一下海里，声波一圈圈荡开，碰到沉在海底的乐器，它就响一声、亮起来；
// 点亮着的乐器，安安潜下去捞上来还给岛民。最后大家一起演奏。安安穿着潮声飞甲时直接玩这个
// 没点着也有用：离得最近的乐器会送回一道小波纹，告诉孩子声音从哪边来
(function () {
  'use strict';
  const CP = window.CP;
  const { at, play, pack, say, blob, rr, dots, handTap, dist, clamp, sfx, burst, INK, TAU } = CP.kit;
  const line = (c, w, pts, col = INK) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.stroke(); };

  // 内容表 echo：沉在海底的乐器。id；who 是谁的（岛民 id，台词 echo.<id> 由他来说）；draw(c) 画在约 100×100 的格子里，原点在中心
  pack('echo', [
    { id: 'bell', who: 'rain', draw(c) {
      c.beginPath(); c.arc(0, 32, 11, 0, TAU); blob(c, '#ff8a3d', 5);
      c.beginPath(); c.moveTo(-42, 28); c.quadraticCurveTo(-27, 14, -26, -10); c.quadraticCurveTo(-22, -40, 0, -40); c.quadraticCurveTo(22, -40, 26, -10); c.quadraticCurveTo(27, 14, 42, 28); c.closePath(); blob(c, '#ffd049', 6);
      c.beginPath(); c.arc(0, -44, 9, 0, TAU); blob(c, '#fff3dc', 5); line(c, 6, [[-12, -20], [-14, 6]], '#fff6cf');
    } },
    { id: 'drum', who: 'shells', draw(c) {
      c.beginPath(); c.moveTo(-40, -16); c.lineTo(-34, 30); c.quadraticCurveTo(0, 48, 34, 30); c.lineTo(40, -16); c.closePath(); blob(c, '#ef5f4c', 6);
      line(c, 5, [[-38, 2], [-20, 34], [0, 6], [20, 34], [38, 2]], '#ffe9b0');
      c.beginPath(); c.ellipse(0, -18, 42, 16, 0, 0, TAU); blob(c, '#fff8ea', 6);
      line(c, 7, [[-34, -46], [-8, -20]]); line(c, 7, [[34, -46], [8, -20]]);
    } },
    { id: 'horn', who: 'bridge', draw(c) {
      c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 22; c.beginPath(); c.moveTo(-44, -4); c.lineTo(14, -4); c.stroke(); c.strokeStyle = '#ffc23d'; c.lineWidth = 11; c.stroke();
      c.lineWidth = 19; c.strokeStyle = INK; c.beginPath(); c.ellipse(-8, 14, 21, 16, 0, 0, TAU); c.stroke(); c.strokeStyle = '#ffc23d'; c.lineWidth = 9; c.stroke();
      c.beginPath(); c.moveTo(8, -12); c.quadraticCurveTo(28, -14, 40, -36); c.lineTo(40, 28); c.quadraticCurveTo(28, 6, 8, 4); c.closePath(); blob(c, '#ffc23d', 6);
      c.beginPath(); c.ellipse(41, -4, 9, 32, 0, 0, TAU); blob(c, '#ffe9a0', 5);
    } },
    { id: 'box', who: 'stars', draw(c) {
      rr(c, -40, -8, 80, 46, 10); blob(c, '#7a74d6', 6); rr(c, -28, 6, 56, 18, 8); blob(c, '#ffe08a', 4);
      c.beginPath(); c.moveTo(-40, -10); c.lineTo(-30, -44); c.lineTo(34, -44); c.lineTo(40, -10); c.closePath(); blob(c, '#a9a4f0', 6);
      line(c, 7, [[40, 14], [50, 14], [50, 0]]); c.beginPath(); c.arc(50, -3, 6, 0, TAU); blob(c, '#ff8a3d', 4); CP.art.star(c, 2, -27, 12, {});
    } },
    { id: 'chime', who: 'hoist', draw(c) {
      ['#59c7d8', '#ffd049', '#ff8a5c', '#7fce8d'].forEach((col, i) => { rr(c, -37 + i * 20, -28, 14, 66 - i * 10, 6); blob(c, col, 4.5); });
      rr(c, -46, -42, 92, 18, 9); blob(c, '#c98f5f', 6);
    } },
    { id: 'tri', who: 'boss', draw(c) {
      const tri = () => { c.beginPath(); c.moveTo(20, 32); c.lineTo(-36, 32); c.lineTo(0, -30); c.lineTo(34, 26); };
      tri(); c.strokeStyle = INK; c.lineWidth = 21; c.stroke(); tri(); c.strokeStyle = '#8fdce6'; c.lineWidth = 10; c.stroke();
      line(c, 5, [[0, -34], [0, -48]], '#ff8a3d'); line(c, 15, [[14, 10], [46, -20]]); line(c, 6, [[14, 10], [46, -20]], '#ffd049');
    } }
  ]);

  play('sea', 'echo', {
    tall: true, form: 'tide',
    lines: {
      'echo.hello': say('anan', '乐器都掉进海里啦！小队长，点一点海水，听听回声吧！', '嘘，大海里藏着好听的声音！点一点海水试试！'),
      'echo.hint': say('anan', '点一点海水，声音就会荡开！', '换个地方，再听听看！'),
      'echo.tap': say('anan', '亮起来啦！点一点它，我就潜下去！'),
      'echo.far': say('anan', '听，回声从那边来的！', '小波纹在给我们指路呢！'),
      'echo.last': say('anan', '还有最后一个，我听见它啦！'),
      'echo.bell': say('rain', '叮铃铃！我的铃铛回来啦，蹦蹦跳！'),
      'echo.drum': say('shells', '嚓嚓嚓！我的小鼓，还是这么响！'),
      'echo.horn': say('bridge', '嘟——是我的小号，太谢谢你啦！'),
      'echo.box': say('stars', '嘘……我的音乐盒，又唱歌啦。'),
      'echo.chime': say('hoist', '叮叮咚咚，宝宝们最爱听它了！'),
      'echo.tri': say('boss', '嗬嗬嗬，我的三角铁，叮，真清脆！'),
      'echo.show': say('anan', '乐器都找齐啦！来，我们一起演奏！'),
      'echo.end': say('anan', '真好听！小队长，你的耳朵真灵！')
    }
  }, g => {
    const U = CP.util, all = pack('echo'), n = Math.min(g.level ? 5 : 4, all.length);
    const SEA = at(292, 452), SHOW = at(9, 11);                      // SEA 海面；SHOW 亮多久
    const reach = [225, 200, 180][g.level], stay = [1e9, 14, 9][g.level];
    const HOME = at({ x: 235, y: 214 }, { x: 330, y: 212 });         // 安安浮在海面的位置
    const slots = U.shuffle(at(
      [[130, 610], [330, 470], [390, 640], [600, 540], [760, 645], [840, 440], [1010, 590], [1165, 480], [1150, 655]],
      [[130, 720], [360, 660], [585, 740], [250, 880], [500, 910], [120, 1040], [370, 1080], [600, 1080], [180, 1190], [500, 1200]]));
    const spots = []; for (const gap of [270, 220, 170, 0]) for (const s of slots) if (spots.length < n && !spots.includes(s) && spots.every(q => dist(...s, ...q) > gap)) spots.push(s);
    // 从第几件开始拿：每次重玩往后挪一位
    const RAFT = at({ x: 800, w: 620 }, { x: 360, w: 610 }), step = RAFT.w / n;
    const list = Array.from({ length: n }, (_, i) => ({
      ...all[(g.round + i) % all.length], i, x: spots[i][0], y: spots[i][1], bx: spots[i][0], by: spots[i][1],
      sx: RAFT.x - RAFT.w / 2 + step * (i + .5), lit: 0, ring: 0, state: 'sea', hop: 0   // sea 沉着 → want 点过了 → up 正在捞 → home 到家
    }));
    const jelly = [[.2, .34], [.55, .2], [.86, .5]].map(([a, b], i) => ({ x: CP.W * a, y: SEA + (CP.H - SEA) * b, glow: 0, i }));
    const rings = [], back = [];                                    // 荡开的声波、送回来的小波纹
    const me = { x: HOME.x, y: HOME.y, tilt: 0, wet: false };
    let job = null, jt = 0, calm = 0, got = 0, st = 'play', showT = 0, beat = -1, morph = 0, told = false, far = 0, next = null, nt = 0;
    const lost = () => list.filter(q => q.state === 'sea');
    const lits = () => lost().filter(q => q.lit > 0);
    const ease = s => Math.max(0, calm - s);                         // 很久没进展就悄悄放宽

    function hear(q) {
      const first = q.lit <= 0;
      q.lit = stay; q.ring = 1; CP.audio.note(q.i % 5 + 1); burst(q.x, q.y, '#fff0a0', first ? 14 : 5);
      if (first && !told) { told = true; next = 'echo.tap'; nt = .5; }
    }
    function ping(x, y) {
      if (rings.some(r => r.r < r.max * .8)) { burst(x, y, '#d9fbff', 5); return; } // 上一圈还没荡完：只冒几个泡泡，一次听一处
      rings.push({ x, y, r: 12, max: reach + ease(12) * 14, hit: new Set(), any: false }); sfx('pop');
    }
    function drop(q) { // 乐器送到主人手里
      q.state = 'home'; q.hop = 1.6; got++; calm = 0; sfx('good'); CP.audio.note(q.i % 5 + 1); burst(q.sx, SEA - 90, '#ffd84d', 20);
      g.say('echo.' + q.id);
      if (got === n) { st = 'show'; showT = 0; next = null; } else { if (got === n - 1 && !g.two) { next = 'echo.last'; nt = 3.2; } g.turn(); }
    }

    return {
      hello: 'echo.hello',
      hint: () => lits().length ? 'echo.tap' : 'echo.hint',
      busy: () => !!job || st !== 'play',
      down(x, y) {
        if (st !== 'play') { sfx('pop'); burst(x, y, '#ffe27a', 8); return; }
        const pad = 78 + ease(10) * 7, q = lits().map(q => [dist(x, y, q.x, q.y), q]).sort((a, b) => a[0] - b[0])[0];
        if (q && q[0] < pad) { q[1].state = 'want'; q[1].lit = 1; sfx('star'); return; }
        if (y < SEA - 6) { // 点到海面上：拍拍水花，安安或岛民开心一下
          const r = list.find(k => Math.abs(x - k.sx) < step / 2 && y > SEA - 170);
          if (r) r.hop = Math.max(r.hop, .7);
          sfx('pop'); burst(x, y, '#ffffff', 6); return;
        }
        ping(x, y);
      },
      tick(dt) {
        const t = g.t;
        if (next && (nt -= dt) <= 0) { if (!g.over) g.say(next); next = null; }
        if (st === 'play' && !job) { if (Math.floor((calm + dt) / 20) > Math.floor(calm / 20)) g.miss(); calm += dt; }
        far = Math.max(0, far - dt);
        for (const r of rings) {
          r.r += (170 + r.r * .4) * dt;
          for (const q of lost()) if (!r.hit.has(q) && r.r < r.max && dist(r.x, r.y, q.x, q.y) < r.r) { r.hit.add(q); r.any = true; hear(q); }
          for (const j of jelly) if (dist(r.x, r.y, j.x, j.y) < r.r) j.glow = Math.max(j.glow, r.hit.has(j) ? 0 : 1), r.hit.add(j);
          if (r.r >= r.max && !r.end) { // 谁也没碰着：最近的那个送回一道小波纹
            r.end = true;
            const q = !r.any && !lits().length && lost().sort((a, b) => dist(a.x, a.y, r.x, r.y) - dist(b.x, b.y, r.x, r.y))[0];
            if (q) { back.push({ a: q, x: r.x, y: r.y, k: 0 }); CP.audio.note(0); if (!far) { far = 9; g.say('echo.far'); } }
          }
        }
        for (let i = rings.length; i--;) if (rings[i].r > rings[i].max * 1.15) rings.splice(i, 1);
        for (const b of back) b.k += dt / 1.5;
        for (let i = back.length; i--;) if (back[i].k >= 1) back.splice(i, 1);
        for (const j of jelly) j.glow = Math.max(0, j.glow - dt * .5);
        for (const q of list) {
          q.ring = Math.max(0, q.ring - dt * 1.3); q.hop = Math.max(0, q.hop - dt);
          if (q.state === 'sea' && q.lit > 0) q.lit = Math.max(0, q.lit - dt);
          if (q.state === 'sea' && g.level === 2) { q.x = q.bx + Math.sin(t * .5 + q.i * 2) * 24; q.y = q.by + Math.sin(t * .8 + q.i) * 8; }
        }
        // 等了很久还没找到：最近的一个自己亮起来，叮一声
        if (st === 'play' && !job && calm > 16 && !lits().length && !list.some(q => q.state === 'want') && lost().length) hear(lost()[0]);

        if (!job && st === 'play') { job = list.find(q => q.state === 'want'); if (job) { job.state = 'up'; jt = 0; me.x0 = me.x; me.y0 = me.y; sfx('whoosh'); } }
        const px = me.x;
        if (job) { // 潜下去 1 秒 → 抓住 → 游到木筏边 1.1 秒
          jt += dt; const q = job;
          if (jt < 1) { const k = U.ease(jt); me.x = U.lerp(me.x0, q.x - 42, k); me.y = U.lerp(me.y0, q.y - 62, k); }
          else {
            if (jt - dt < 1) sfx('hoist');
            const k = U.ease(clamp((jt - 1.15) / 1.1, 0, 1)); me.x = U.lerp(q.bx - 42, q.sx - 42, k); me.y = U.lerp(q.by - 62, SEA - 20, k); q.x = me.x + 42; q.y = me.y + 62;
            if (jt >= 2.3) { job = null; drop(q); }
          }
        } else { const f = 1 - Math.exp(-dt * 3.2), tx = st === 'play' ? HOME.x : at(322, 330), ty = st === 'play' ? HOME.y : at(176, 212); me.x += (tx - me.x) * f; me.y += (ty - me.y) * f; }
        me.tilt += (clamp((me.x - px) / Math.max(dt, .001) / 1800, -.25, .25) - me.tilt) * Math.min(1, dt * 6);
        const wet = me.y > SEA - 10; if (wet !== me.wet) { me.wet = wet; sfx('splash'); burst(me.x, SEA, '#e8fbff', 18); }

        if (st !== 'play') { // 一起演奏
          showT += dt; if (showT > 1.2) { if (!morph) sfx('transform'); morph = Math.min(1, morph + dt * 1.1); }
          if (showT > 2 && showT - dt <= 2) g.say('echo.show');
          const b = Math.floor((showT - 2) / .36);
          if (b > beat && b >= 0 && !g.over) { beat = b; const q = list[[0, 1, 2, 1, 0, 2, 1, 0][b % 8] % n]; q.hop = .5; q.ring = 1; CP.audio.note([1, 2, 3, 5, 3, 2, 1, 3][b % 8]); burst(q.sx, SEA - 130, ['#ffd84d', '#7fe3dc', '#ff9f6e'][b % 3], 6); }
          if (showT > SHOW - 3) g.finish('echo.end');
        }
      },
      draw(ctx) {
        const t = g.t, f = CP.frame(); ctx.lineCap = ctx.lineJoin = 'round';
        CP.backdrop(ctx, 'echo', (c, f) => scene(c, f, SEA));
        // 水里的光柱
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) { const x = CP.W * (i + .5) / 4 + Math.sin(t * .3 + i * 2) * 40; ctx.fillStyle = `rgba(120,230,220,${.05 + .025 * Math.sin(t * .8 + i)})`; ctx.beginPath(); ctx.moveTo(x - 26, SEA); ctx.lineTo(x + 30, SEA); ctx.lineTo(x + 120, f.b); ctx.lineTo(x - 40, f.b); ctx.fill(); }
        ctx.restore();
        for (const j of jelly) jellyArt(ctx, j.x + Math.sin(t * .4 + j.i * 2) * 36, j.y + Math.sin(t * .9 + j.i) * 14, j.glow, t + j.i);
        // 乐器冒出来的小气泡，是给细心孩子的线索
        for (const q of lost()) for (let i = 0; i < 2; i++) { const k = (t * .35 + q.i * .37 + i * .5) % 1; ctx.globalAlpha = (1 - k) * .55; ctx.strokeStyle = '#d9fbff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.x + Math.sin(t * 2 + i * 3 + q.i) * 10, q.y - 20 - k * 110, 5 + i * 3, 0, TAU); ctx.stroke(); }
        ctx.globalAlpha = 1;
        for (const q of list) if (q.state === 'sea' || q.state === 'want') treasure(ctx, q, t);

        ctx.save(); ctx.beginPath(); ctx.rect(f.l, SEA, f.w, f.b - SEA); ctx.clip();
        for (const r of rings) for (let i = 0; i < 3; i++) { const R = r.r - i * 30; if (R <= 0) continue; ctx.globalAlpha = clamp(1.15 - r.r / r.max, 0, 1) * (1 - i * .28); ctx.strokeStyle = i ? '#9ff3ec' : '#ffffff'; ctx.lineWidth = 9 - i * 2; ctx.beginPath(); ctx.arc(r.x, r.y, R, 0, TAU); ctx.stroke(); }
        for (const b of back) { // 从乐器那边游回来的小波纹
          const a = Math.atan2(b.a.y - b.y, b.a.x - b.x), d = Math.min(300, dist(b.a.x, b.a.y, b.x, b.y) * .8) * (1 - b.k); ctx.strokeStyle = '#ffe27a';
          for (let i = 0; i < 3; i++) { ctx.globalAlpha = Math.sin(b.k * Math.PI) * (1 - i * .25); ctx.lineWidth = 10 - i * 2; ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * (d + i * 24 - 60), b.y + Math.sin(a) * (d + i * 24 - 60), 60, a - .55, a + .55); ctx.stroke(); }
        }
        ctx.restore(); ctx.globalAlpha = 1;

        // 木筏和岛民
        const bob = Math.sin(t * 1.5) * 4; ctx.save(); ctx.translate(0, bob);
        for (const q of list) {
          const s = at(.6, n > 4 ? .5 : .56), up = q.hop > 0 ? Math.abs(Math.sin(q.hop * 8)) * 20 : 0;
          CP.art.resident(ctx, q.who, q.sx - (q.state === 'home' ? 16 : 0), SEA - 18 - up, s, { happy: q.state === 'home' || q.hop > 0, wave: q.hop > 0, talk: CP.speaking === q.who });
          if (q.state === 'home') { ctx.save(); ctx.translate(q.sx + 30, SEA - 46 - up); ctx.rotate(Math.sin(t * 14) * .16 * Math.min(1, q.ring * 2)); ctx.scale(.66 + q.ring * .14, .66 + q.ring * .14); q.draw(ctx); ctx.restore(); }
        }
        const L = RAFT.x - RAFT.w / 2 - 14, W = RAFT.w + 28;
        rr(ctx, L, SEA - 24, W, 34, 15); blob(ctx, '#d79a63', 6);
        for (let x = L + 58; x < L + W - 20; x += 62) line(ctx, 4, [[x, SEA - 20], [x, SEA + 6]], '#a56c3f');
        ctx.restore();
        if (me.y > SEA - 60 && me.wet) for (let i = 0; i < 4; i++) { const k = (t * .9 + i / 4) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#e6fdff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(me.x - 70 + Math.sin(i * 5 + t * 3) * 16, me.y - k * 80, 6 + i * 2, 0, TAU); ctx.stroke(); }
        ctx.globalAlpha = 1;
        if (job && jt >= 1) { ctx.save(); ctx.translate(job.x, job.y + 14); job.draw(ctx); ctx.restore(); }
        const sup = clamp((showT - 2.4) / 1.4, 0, 1);
        CP.hero.draw(ctx, 'anan', me.x, me.y + Math.sin(t * 2.2) * 5, .72 + morph * .06, { form: 'tide', hat: CP.save.hat, paint: CP.save.paint, tilt: me.tilt, morph, sup, power: sup * .5, happy: got > 0 && list.some(q => q.hop > 0) || st !== 'play' });
        if (!morph && !me.wet && !CP.tall) wave(ctx, t, me.x - 95, me.x + 110, SEA - 6);
        wave(ctx, t, f.l - 40, f.r + 40, SEA + 2);
        dots(ctx, got, n, '#ffd34f');
      },
      hand(ctx, p) {
        const q = lits()[0] || lost()[0]; if (!q) return;
        handTap(ctx, q.lit > 0 ? q.x : clamp(q.x + (q.x > CP.W / 2 ? -90 : 90), 80, CP.W - 80), q.lit > 0 ? q.y : Math.max(SEA + 60, q.y - 60), p);
      }
    };
  });

  // 海面的小波浪
  function wave(ctx, t, x0, x1, y) {
    ctx.strokeStyle = 'rgba(240,255,255,.9)'; ctx.lineWidth = 6; ctx.beginPath();
    for (let x = x0; x <= x1; x += 14) ctx[x === x0 ? 'moveTo' : 'lineTo'](x, y + Math.sin(x * .035 + t * 2.2) * 5); ctx.stroke();
  }
  function treasure(ctx, q, t) {
    const on = q.lit > 0; ctx.save(); ctx.translate(q.x, q.y);
    if (!on) { ctx.globalAlpha = .16; ctx.fillStyle = '#06303f'; ctx.beginPath(); ctx.ellipse(0, 22, 46, 24, 0, 0, TAU); ctx.fill(); ctx.restore(); return; } // 只有一团淡淡的影子
    ctx.globalAlpha = q.state === 'want' ? 1 : clamp(q.lit / 1.5, .3, 1);
    const G = ctx.createRadialGradient(0, 0, 10, 0, 0, 104); G.addColorStop(0, 'rgba(255,246,176,.95)'); G.addColorStop(1, 'rgba(255,236,140,0)'); ctx.fillStyle = G; ctx.fillRect(-104, -104, 208, 208);
    const k = t * .8 % 1; ctx.strokeStyle = `rgba(255,240,150,${1 - k})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 56 + k * 36, 0, TAU); ctx.stroke();
    ctx.rotate(Math.sin(t * 16) * .2 * q.ring); const s = 1.05 + q.ring * .25; ctx.scale(s, s); q.draw(ctx); ctx.restore();
  }
  function jellyArt(ctx, x, y, glow, t) { // 听见声音会亮一下的小水母
    ctx.save(); ctx.translate(x, y - glow * 16); ctx.globalAlpha = .4 + glow * .55; ctx.lineCap = 'round';
    for (let i = -1; i < 2; i++) { ctx.strokeStyle = '#bff4f0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(i * 13, 8); ctx.quadraticCurveTo(i * 13 + Math.sin(t * 3 + i) * 9, 24, i * 15, 40); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-28, 10); ctx.bezierCurveTo(-30, -34, 30, -34, 28, 10); ctx.quadraticCurveTo(14, 2, 0, 10); ctx.quadraticCurveTo(-14, 2, -28, 10); ctx.closePath(); ctx.fillStyle = glow > .1 ? '#fff0a8' : '#8fe0de'; ctx.fill();
    ctx.fillStyle = '#1b5968'; for (const k of [-8, 8]) { ctx.beginPath(); ctx.arc(k, -4, 3, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // 静态背景：傍晚的天、远处的小岛、海水和海底，画满整块屏幕
  function scene(c, f, SEA) {
    const fill = (y0, y1, ...cols) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((v, i) => g.addColorStop(i / (cols.length - 1), v)); return g; };
    c.fillStyle = fill(f.t, SEA, '#7fc4e8', '#ffe0ae', '#ffc78f'); c.fillRect(f.l, f.t, f.w, SEA - f.t + 2);
    const sx = CP.W * at(.36, .74); c.fillStyle = 'rgba(255,248,214,.5)'; c.beginPath(); c.arc(sx, SEA - 30, 104, 0, TAU); c.fill(); c.fillStyle = '#fff3bf'; c.beginPath(); c.arc(sx, SEA - 30, 68, 0, TAU); c.fill();
    for (const [x, y, s] of at([[420, 96, 1], [900, 70, 1.2], [1190, 130, .8]], [[330, 120, 1], [560, 190, .8]])) CP.art.cloud(c, x, y, s);
    c.fillStyle = '#a9b9d6'; for (const [k, w, h] of [[.02, 150, 48], [.62, 190, 62], [1.02, 170, 44]]) { c.beginPath(); c.ellipse(CP.W * k, SEA + 6, w, h, 0, Math.PI, 0); c.fill(); }
    c.fillStyle = fill(SEA, f.b, '#4fc3cd', '#2590a8', '#17607f', '#124a68'); c.fillRect(f.l, SEA, f.w, f.b - SEA);
    const floor = (y, amp, col, k) => { c.fillStyle = col; c.beginPath(); c.moveTo(f.l, f.b + 2); for (let x = f.l; x <= f.r + 20; x += 20) c.lineTo(x, y + Math.sin(x * .008 + k) * amp + Math.sin(x * .021 + k * 2) * amp * .4); c.lineTo(f.r + 20, f.b + 2); c.fill(); };
    floor(CP.H - 110, 26, '#1f7490', 1); floor(CP.H - 34, 14, '#d9b987', 4);
    c.fillStyle = 'rgba(150,110,70,.35)'; for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(f.l + (i * 173 % 997) / 997 * f.w, CP.H + 4 + i * 37 % 40, 3 + i % 3, 0, TAU); c.fill(); }
    for (const [x, s] of at([[60, 1], [500, .8], [920, 1.1], [1245, .9]], [[40, 1], [430, .8], [690, 1.1]])) for (let i = -1; i < 2; i++) { // 海草
      c.strokeStyle = i ? '#2f9c86' : '#48b894'; c.lineWidth = 13 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + i * 16 * s, CP.H - 20); c.bezierCurveTo(x + i * 16 - 22 * s, CP.H - 60 * s, x + i * 30 + 20 * s, CP.H - 90 * s, x + i * 26 * s, CP.H - (130 - Math.abs(i) * 34) * s); c.stroke();
    }
  }
})();
