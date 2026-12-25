// 萝卜岛：浇水、拔萝卜。客人来吃饭的玩法在 rain-feast.js
(function () {
  'use strict';
  const CP = window.CP, { define, lines, say, at, blob, face, pilot, arm, dots, handDrag, hop, near, clamp, dist, sfx, burst, TAU } = CP.kit;
  const R = say, T = (...a) => say('hero', ...a);

  lines({
    'rain.hello': [...T('呀，萝卜口渴啦！拖着小雨云去浇水吧！'), ...R('rain', '小队长，快让小雨云来帮帮忙呀！')],
    'rain.hint': T('把小雨云，拖到蔫蔫的萝卜上！', '这边这边，萝卜还渴着呢！'),
    'rain.ripe': [...T('喝饱啦！点一点，把它拔出来！', '哇，长胖啦！快拔呀！'), ...R('rain', '熟啦熟啦！快拔萝卜！')],
    'rain.pullHint': T('点一点胖萝卜，往上拽！', '萝卜等着你来拔呢！'),
    'rain.heave': T('咕啾……啵！', '使劲拔呀！', '用力，嘿！'),
    'rain.big': [...T('哇！一个超级大萝卜！'), ...R('rain', '天哪，它比我还胖！')],
    'rain.good': [...T('啵！拔出来啦！', '哈哈，好胖呀！', '小队长，力气真大！'), ...R('rain', '哇，好香的萝卜！', '嘻嘻，今晚喝萝卜汤！')],
    'rain.end': R('rain', '满满一筐！谢谢你，小队长！', '好多萝卜呀！我要蹦起来啦！')
  });

  function carrot(ctx, t, k, s, big) {
    const droop = 1 - k;
    ctx.save(); ctx.scale(s, s);
    ctx.save(); ctx.translate(0, -28);
    for (const a of [-1, 0, 1]) {
      ctx.save();
      ctx.rotate(a * (0.45 + droop * 1.15) + (a ? 0 : droop * 0.9) + Math.sin(t * 2 + a) * 0.05);
      ctx.beginPath(); ctx.moveTo(0, 4);
      ctx.bezierCurveTo(-24, -26, -18, -66, 0, -78);
      ctx.bezierCurveTo(18, -66, 24, -26, 0, 4);
      blob(ctx, droop > 0.5 ? '#b9bf6a' : '#6cc26a'); ctx.restore();
    }
    ctx.restore();
    ctx.scale(1 + 0.15 * k, 1);
    ctx.beginPath(); ctx.moveTo(-50, 0);
    ctx.bezierCurveTo(-52, -44, 52, -44, 50, 0);
    ctx.bezierCurveTo(46, 60, 14, 110, 0, 120);
    ctx.bezierCurveTo(-14, 110, -46, 60, -50, 0); ctx.closePath();
    blob(ctx, droop > 0.5 ? '#eab07a' : big ? '#ff8a3d' : '#ff9a45');
    face(ctx, 0, 2, big ? 1.15 : 0.95, big || k >= 1);
    ctx.restore();
  }
  CP.kit.carrot = carrot; // 给同一座岛的其他玩法用

  define('rain', g => {
    const need = [2.4, 3, 3.4][g.level], reach = [135, 122, 115][g.level];
    const giant = Math.random() < 0.35 || g.times % 3 === 2;
    const n = Math.min(giant ? 4 : 5, 3 + g.level + (Math.random() < 0.4 ? 1 : 0));
    const big = giant ? Math.floor(Math.random() * n) : -1;
    const gap = at(760, 560) / n, HOST = at([1165, 660], [600, 880]);
    const carrots = Array.from({ length: n }, (_, i) => ({
      x: at(270, 90) + gap * (i + 0.5) + CP.util.rand(-1, 1) * Math.max(0, gap - 145) * 0.3,
      y: CP.tall ? (i % 2 ? 1130 : 985) + CP.util.rand(-10, 10) : CP.util.rand(565, 612), // 竖版前后错开两排
      size: i === big ? 1.45 : CP.util.rand(0.84, 1.08),
      big: i === big, need: need * (i === big ? 1.4 : 1),
      w: 0, step: 0, pop: 0, lift: 0, st: 'dry', tm: 0 // dry → ripe → fly → home
    }));
    const TX = at(135, 140), TY = at(455, 745), BX = at(135, 112), BY = at(645, 1215); // 主角、菜筐
    const [CX, CY] = at([1085, 200], [500, 330]), SKY = at([90, 1180, 170, 330], [90, 630, 230, 560]);
    const cloud = { x: CX, y: CY, tx: CX, ty: CY };
    const drops = [];
    let dropT = 0, splashT = 0, count = 0, raining = false, morph = 0, press = '', pull = null, py = 0;

    const aim = (x, y) => { raining = true; cloud.tx = clamp(x, SKY[0], SKY[1]); cloud.ty = clamp(y, SKY[2], SKY[3]); };
    const byX = (st, x) => carrots.filter(c => c.st === st).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    const scaleOf = c => c.size * (0.62 + 0.5 * c.w / c.need) + Math.sin(c.pop * 14) * c.pop * 0.12;
    const crown = c => { // 萝卜头顶（叶子根部）
      const s = scaleOf(c);
      return { x: c.x, y: c.y - (12 + 48 * c.w / c.need + c.lift * 70) * s };
    };

    const carrotArt = (ctx, k, s, big) => carrot(ctx, g.t, k, s, big);
    function planted(ctx, c) {
      const s = scaleOf(c), k = c.w / c.need, w = 74 * c.size;
      ctx.save(); ctx.translate(c.x, c.y);
      if (c.st !== 'fly' && c.st !== 'home') {
        if (c.st === 'ripe' && !pull) {
          ctx.fillStyle = 'rgba(255,240,150,' + (0.35 + Math.sin(g.t * 5) * 0.15) + ')';
          ctx.beginPath(); ctx.arc(0, -55 * s, 105 * c.size, 0, TAU); ctx.fill();
        }
        ctx.save();
        ctx.beginPath(); ctx.rect(-220, -460, 440, 472); ctx.clip();
        ctx.translate(0, -(12 + 48 * k + c.lift * 70) * s);
        ctx.rotate(c.st === 'ripe' ? Math.sin(g.t * (pull && pull.c === c ? 26 : 4)) * 0.05 : 0);
        carrotArt(ctx, k, s, c.big);
        ctx.restore();
      }
      ctx.beginPath(); ctx.ellipse(0, 14, w, 17, 0, 0, TAU);
      blob(ctx, c.st === 'fly' || c.st === 'home' ? '#7d5238' : '#a9744f', 5);
      ctx.restore();
    }
    const flyPos = c => {
      const k = CP.util.ease(clamp(c.tm / 0.7, 0, 1));
      return { k, x: c.fx + (BX - c.fx) * k, y: c.fy + (BY - 40 - c.fy) * k - Math.sin(k * Math.PI) * 150 };
    };

    function startPull(c, y) {
      pull = { c, reach: 0, auto: false, t: 0 }; py = y;
      sfx('hoist'); g.say('rain.heave');
    }
    function pluck(c) {
      const p = crown(c);
      c.st = 'fly'; c.tm = 0; c.fx = p.x; c.fy = p.y; pull = null; count++;
      sfx('pop'); sfx('good'); burst(c.x, c.y - 30, '#a9744f', 14); burst(c.x, c.y - 90, '#ffb13b', 14);
      if (count < n) { g.say(c.big ? 'rain.big' : 'rain.good'); g.turn(); }
    }

    return {
      hello: 'rain.hello',
      hint: () => byX('ripe', 0) ? 'rain.pullHint' : 'rain.hint',
      busy: () => !!pull || count >= n,
      down(x, y) {
        if (pull) { press = ''; return; }
        const ripe = carrots.filter(c => c.st === 'ripe');
        let c = near(ripe.map(c => ({ x: c.x, y: c.y - 60 * c.size, c })), x, y, 125);
        c = c ? c.c : dist(x, y, TX, TY) < 130 ? byX('ripe', TX) : null;
        if (c) { press = 'pull'; startPull(c, y); }
        else { press = 'cloud'; aim(x, y); }
      },
      move(x, y) {
        if (press === 'cloud') aim(x, y);
        else if (press === 'pull' && pull) pull.c.lift = Math.max(pull.c.lift, clamp((py - y) / 110, 0, 1));
      },
      up() { if (press === 'pull' && pull) pull.auto = true; press = ''; }, // 只点一下也会自己拔出来
      tick(dt) {
        const f = 1 - Math.exp(-dt * 9);
        cloud.x += (cloud.tx - cloud.x) * f;
        cloud.y += (cloud.ty - cloud.y) * f;
        const robot = g.over || pull || carrots.some(c => c.st === 'ripe' || c.st === 'fly');
        if (robot && morph === 0) sfx('transform');
        morph = clamp(morph + (robot ? dt : -dt) * 2.4, 0, 1);
        for (const c of carrots) {
          c.pop = Math.max(0, c.pop - dt * 1.6);
          if (c.st !== 'fly') continue;
          c.tm += dt;
          if (c.tm < 0.75) continue;
          c.st = 'home'; sfx('drop');
          if (count === n && carrots.every(q => q.st === 'home')) g.finish('rain.end');
        }
        if (pull) {
          const p = pull;
          p.t += dt; p.reach = Math.min(1, p.reach + dt * 4);
          if (p.t > 1.5) p.auto = true;
          if (p.auto && p.reach >= 1) p.c.lift = Math.min(1, p.c.lift + dt * (p.c.big ? 1 : 1.8));
          if (p.reach >= 1 && p.c.lift >= 1) pluck(p.c);
        }
        // 雨滴
        if (raining && !g.over) {
          dropT -= dt;
          while (dropT <= 0) {
            dropT += 0.035;
            drops.push({ x: cloud.x + CP.util.rand(-62, 62), y: cloud.y + 40, v: 420 });
          }
        }
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.v += 700 * dt; d.y += d.v * dt;
          if (d.y > at(590, 1050)) drops.splice(i, 1);
        }
        splashT -= dt;
        const c = raining && !g.over ? byX('dry', cloud.x) : null;
        if (!c || Math.abs(c.x - cloud.x) > reach) return;
        g.wake(); // 正在浇水就不催
        if (splashT <= 0) { splashT = 0.8; sfx('splash'); }
        c.w = Math.min(c.need, c.w + dt);
        const step = Math.floor(c.w / c.need * 3 + 1e-6);
        if (step > c.step) {
          c.step = step; c.pop = 1; sfx('grow');
          if (step >= 3) { c.w = c.need; c.st = 'ripe'; burst(c.x, c.y - 90, '#8fdc7f', 14); g.say('rain.ripe'); }
        }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'rain');
        CP.art.resident(ctx, 'rain', HOST[0], HOST[1] - (g.over ? hop(g.t) : 0), 0.95, { happy: count > 0, wave: g.over });
        carrots.forEach(c => planted(ctx, c));
        ctx.save(); ctx.strokeStyle = '#6fbfee'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath();
        for (const d of drops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y + 15); }
        ctx.stroke(); ctx.restore();
        CP.art.cloud(ctx, cloud.x, cloud.y + Math.sin(g.t * 2) * 5, 1.25, { face: true });
        pilot(ctx, TX, TY + Math.sin(g.t * 2.4) * 5 * (1 - morph) - (g.over ? hop(g.t) : 0), 0.78, { morph, happy: count > 0 || !!pull,
          noArm: !!pull || carrots.some(c => c.st === 'fly' && flyPos(c).k < 0.95) });
        // 菜筐
        ctx.save(); ctx.beginPath(); ctx.ellipse(BX, BY - 22, 88, 20, 0, 0, TAU); blob(ctx, '#b57d45');
        carrots.filter(c => c.st === 'home').forEach((c, i) => {
          ctx.save(); ctx.translate(BX - 46 + i * (92 / Math.max(1, n - 1)), BY - 44); ctx.rotate((i % 2 ? 1 : -1) * 0.14);
          carrotArt(ctx, 1, 0.5 * Math.min(1.3, c.size), c.big); ctx.restore();
        });
        ctx.beginPath(); ctx.moveTo(BX - 90, BY - 22); ctx.quadraticCurveTo(BX, BY + 4, BX + 90, BY - 22);
        ctx.lineTo(BX + 72, BY + 46); ctx.quadraticCurveTo(BX, BY + 62, BX - 72, BY + 46); ctx.closePath(); blob(ctx, '#e6b06a');
        ctx.restore();
        const sx = TX + 50, sy = TY + 14;
        if (pull) {
          const p = crown(pull.c), k = CP.util.ease(pull.reach), yy = p.y - 48 * pull.c.size;
          arm(ctx, sx, sy, sx + (p.x - sx) * k, sy + (yy - sy) * k, pull.reach >= 1);
        }
        for (const c of carrots) if (c.st === 'fly') {
          const p = flyPos(c), s = scaleOf(c) * (1 - p.k) + 0.5 * p.k;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.k * Math.PI) * -0.5); carrotArt(ctx, 1, s, c.big); ctx.restore();
          if (p.k < 0.95) arm(ctx, sx, sy, p.x, p.y - 48 * s, true);
        }
        dots(ctx, count, n, '#ff9a45');
      },
      hand(ctx, p) {
        const r = byX('ripe', cloud.x), c = byX('dry', cloud.x);
        if (r) handDrag(ctx, { x: r.x, y: r.y - 60 * r.size }, { x: r.x, y: r.y - 60 * r.size - 130 }, p);
        else if (c) handDrag(ctx, { x: cloud.x, y: cloud.y + 20 }, { x: c.x, y: at(290, 480) }, p);
      }
    };
  }, true);
})();
