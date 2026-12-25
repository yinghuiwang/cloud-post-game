// 雪糕山 · 雪糕店：看客人想要哪种雪糕，从下往上一球一球叠起来
(function () {
  'use strict';
  const CP = window.CP, { play, say, at, pack, blob, rr, face, pilot, dots, handTap, hop, clamp, dist, sfx, burst, TAU } = CP.kit;
  const R = (...a) => say('hoist', ...a);
  // 内容表 cone：口味。id；col 雪糕颜色；bit 上面配料的颜色；mark 配料的形状（heart tri square star ring，不写就是小点点）。颜色不能是唯一线索，每种口味的配料形状都不一样
  pack('cone', [{ id: 'milk', col: '#fff3dc', bit: '#ffb067' }, { id: 'berry', mark: 'heart', col: '#ff8f8a', bit: '#fff0d0' }, { id: 'mint', mark: 'tri', col: '#8fdcc0', bit: '#5b4a42' }, { id: 'cocoa', mark: 'square', col: '#b98462', bit: '#ffe9b0' }, { id: 'mango', mark: 'star', col: '#ffc84d', bit: '#ff8a3d' }, { id: 'blue', mark: 'ring', col: '#8fbdf5', bit: '#ffffff' }]);
  function ball(c, x, y, r, q, sq = 0) { // 一球雪糕
    c.save(); c.translate(x, y); c.scale(1 + sq * 0.16, 1 - sq * 0.2); c.beginPath(); c.arc(0, 0, r, Math.PI * 0.98, Math.PI * 0.02);
    for (let i = 0; i < 4; i++) c.arc(r * (0.75 - i * 0.5), r * 0.12, r * 0.27, 0, Math.PI); c.closePath(); blob(c, q.col, r > 34 ? 5.5 : 4);
    c.fillStyle = q.bit;
    if (!q.mark) for (const [a, b] of [[-0.4, -0.4], [0.2, -0.65], [0.5, -0.2], [-0.05, -0.2], [-0.62, -0.05]]) { c.beginPath(); c.arc(a * r, b * r, r * 0.08, 0, TAU); c.fill(); }
    else { // 一个大大的配料，认形状也能分清
      const m = r * 0.3; c.save(); c.translate(r * 0.08, -r * 0.36); c.beginPath();
      if (q.mark === 'heart') { c.moveTo(0, m * 0.9); c.bezierCurveTo(-m * 1.5, -m * 0.1, -m * 0.6, -m * 1.2, 0, -m * 0.4); c.bezierCurveTo(m * 0.6, -m * 1.2, m * 1.5, -m * 0.1, 0, m * 0.9); }
      else if (q.mark === 'tri') { c.moveTo(0, -m); c.lineTo(m, m * 0.8); c.lineTo(-m, m * 0.8); }
      else if (q.mark === 'square') c.rect(-m * 0.8, -m * 0.8, m * 1.6, m * 1.6);
      else if (q.mark === 'star') for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, k = i % 2 ? m * 0.5 : m * 1.15; c.lineTo(Math.cos(a) * k, Math.sin(a) * k); }
      else { c.arc(0, 0, m, 0, TAU); c.moveTo(m * 0.45, 0); c.arc(0, 0, m * 0.45, 0, TAU, true); }
      c.closePath(); c.lineJoin = 'round'; c.strokeStyle = CP.kit.INK; c.lineWidth = Math.max(2.5, r * 0.07); c.stroke(); c.fill('evenodd'); c.restore();
    }
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-r * 0.4, -r * 0.62, r * 0.2, r * 0.1, -0.6, 0, TAU); c.fill(); c.restore();
  }
  function wafer(c, x, y, r) { c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.lineTo(x, y + r * 2.3); c.closePath(); blob(c, '#e6b06a', r > 34 ? 5.5 : 4); c.save(); c.clip(); c.strokeStyle = '#c98f45'; c.lineWidth = 3; for (let i = -3; i < 4; i++) { c.beginPath(); c.moveTo(x + i * r * 0.5 - r, y); c.lineTo(x + i * r * 0.5 + r, y + r * 2.3); c.moveTo(x + i * r * 0.5 + r, y); c.lineTo(x + i * r * 0.5 - r, y + r * 2.3); c.stroke(); } c.restore(); }

  play('hoist', 'cone', {
    tall: true,
    lines: {
      'cone.hello': R('雪糕店开门啦！看看客人想要哪一种，从下往上叠！', '客人来买雪糕咯！照着样子，一球一球叠！'),
      'cone.hint': R('看看泡泡里的雪糕，下一球是什么颜色？', '从下面往上数，找一样的颜色！'),
      'cone.other': R('咦，再看看客人要的颜色！', '差一点点，看看泡泡里的样子！'),
      'cone.good': R('叠好啦，拿稳哦！', '哇，和客人想要的一模一样！'),
      'cone.next': R('下一位客人来啦！', '咦，又来一位客人！'),
      'cone.end': R('雪糕都卖完啦！小队长，你也来一个！', '每位客人都笑眯眯的，谢谢你！')
    }
  }, g => {
    const tall = [[2, 3, 3], [3, 3, 4], [3, 4, 5]][g.level], tubs = CP.util.shuffle(pack('cone').slice()).slice(0, 4), who = CP.util.shuffle(['rain', 'stars', 'shells', 'bridge', 'boss']).slice(0, 3);
    const TUB = tubs.map((q, i) => ({ q, x: at(430 + i * 200, [200, 520, 200, 520][i]), y: at(630, i < 2 ? 1010 : 1165), wob: 0, hop: 0 }));
    const CONE = at({ x: 560, y: 420 }, { x: 250, y: 760 }), BUB = at({ x: 905, y: 215 }, { x: 330, y: 330 }), GUEST = at([1110, 520], [560, 800]), ME = at([170, 330], [120, 520]), r = at(46, 50);
    let round = 0, order, got, st, tm, fly = null, wrong = 0, gx = 400, peek = 9;
    function open() { order = []; while (order.length < tall[round]) { const q = CP.util.pick(tubs); if (order.length < 2 || q !== order[order.length - 1]) order.push(q); } got = []; st = 'come'; tm = 0; wrong = 0; gx = 420; peek = 5; }
    open();
    const top = i => CONE.y - 14 - i * r * 1.12, hide = () => g.level === 2 && peek <= 0 && !wrong && g.idle < 5; // 最难一档：看一会儿就要记住；点泡泡能再看
    return {
      hello: 'cone.hello', hint: () => 'cone.hint', busy: () => st !== 'make' || !!fly,
      down(x, y) {
        if (st !== 'make' || fly) return;
        if (dist(x, y, BUB.x, BUB.y) < 130) { peek = 3; sfx('pop'); return; }
        const c = TUB.map(q => [dist(x, y, q.x, q.y), q]).sort((a, b) => a[0] - b[0])[0]; if (c[0] > 95) { sfx('pop'); return; }
        const want = order[got.length]; if (c[1].q !== want && ++wrong < 4) { c[1].wob = 1; g.miss(); sfx('oops'); g.say('cone.other'); return; }
        const q = TUB.find(k => k.q === want); q.hop = 1; wrong = 0; fly = { q: want, x: q.x, y: q.y - 30, t: 0 }; sfx('whoosh');
      },
      tick(dt) {
        tm += dt; peek -= st === 'make' ? dt : 0; gx += ((st === 'go' ? 420 : 0) - gx) * (1 - Math.exp(-dt * 4)); for (const q of TUB) { q.wob = Math.max(0, q.wob - dt * 1.6); q.hop = Math.max(0, q.hop - dt * 2); }
        for (const b of got) b.sq = Math.max(0, b.sq - dt * 2.5);
        if (st === 'come' && tm > 0.8) { st = 'make'; tm = 0; }
        if (fly && (fly.t += dt) > 0.6) { got.forEach(b => { b.sq = Math.max(b.sq, 0.6); }); got.push({ q: fly.q, sq: 1 }); fly = null; CP.audio.note(Math.min(7, got.length)); sfx('drop'); burst(CONE.x, top(got.length - 1), got[got.length - 1].q.col, 10);
          if (got.length === order.length) { st = 'give'; tm = 0; sfx('good'); g.say('cone.good'); g.turn(); } }
        if (st === 'give' && tm > 2.2) { if (round === 2) { if (!g.over) g.finish('cone.end'); } else { st = 'go'; tm = 0; } }
        if (st === 'go' && tm > 1) { round++; open(); g.say('cone.next'); }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'hoist'); const t = g.t, k = st === 'give' || g.over ? CP.util.ease(clamp((tm - 0.4) / 0.8, 0, 1)) : 0;
        // 小店的条纹棚子和柜台
        const cw = at([330, 800], [30, 660]), cy = at(505, 905);
        CP.art.resident(ctx, 'hoist', at(300, 110), at(500, 900) - (g.over ? hop(t) : 0), at(0.7, 0.75), { happy: got.length > 0, wave: st === 'come', talk: CP.speaking === 'hoist' });
        pilot(ctx, ME[0], ME[1] + Math.sin(t * 2.2) * 6, 0.62, { mode: 'heli', happy: got.length > 0 });
        CP.art.resident(ctx, who[round], GUEST[0] + (st === 'go' || st === 'come' ? gx : 0), GUEST[1] - (k > 0.9 ? hop(t) : 0), 0.85, { happy: st === 'give' || g.over, wave: st === 'come', talk: false });
        rr(ctx, cw[0], cy, cw[1], at(230, 330), 26); blob(ctx, '#fffaf0', 6); ctx.save(); rr(ctx, cw[0], cy, cw[1], at(230, 330), 26); ctx.clip(); for (let x = cw[0], i = 0; x < cw[0] + cw[1]; x += 50, i++) { ctx.fillStyle = i % 2 ? '#8fd6ee' : '#ffffff'; ctx.fillRect(x, cy, 50, 34); } ctx.restore();
        rr(ctx, cw[0], cy, cw[1], 34, 14); ctx.strokeStyle = CP.kit.INK; ctx.lineWidth = 5; ctx.stroke();
        for (const q of TUB) { const x = q.x + Math.sin(q.wob * 24) * q.wob * 10; ball(ctx, x, q.y - 10 - Math.sin(q.hop * Math.PI) * 30, 48, q.q); rr(ctx, x - 62, q.y, 124, 52, 16); blob(ctx, '#7fb7d6', 5); }
        // 客人想要的样子
        if (st !== 'go') { const show = clamp(st === 'come' ? tm * 2 - 0.4 : 1, 0, 1); ctx.save(); ctx.translate(BUB.x, BUB.y); ctx.scale(show, show); ctx.beginPath(); ctx.arc(at(70, 150), 118, 13, 0, TAU); blob(ctx, '#fff', 4); ctx.beginPath(); ctx.ellipse(0, 0, at(108, 112), 118 + (order.length > 4 ? 12 : 0), 0, 0, TAU); blob(ctx, '#fff', 6);
          const s = order.length > 3 ? 25 : 30, y0 = 12 + order.length * 7; wafer(ctx, 0, y0 + 10, s);
          order.forEach((q, i) => { const on = i === got.length && st === 'make', hid = hide(); ball(ctx, 0, y0 - i * s * 1.12, s, hid ? { col: '#dfe6ee', bit: '#dfe6ee' } : q); if (on && (g.level === 0 || g.idle > 4 || wrong)) { ctx.strokeStyle = `rgba(255,150,60,${0.6 + Math.sin(t * 6) * 0.4})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, y0 - i * s * 1.12 - 4, s + 7, 0, TAU); ctx.stroke(); } }); ctx.restore(); }
        // 正在叠的雪糕，做好了递给客人
        ctx.save(); ctx.translate((GUEST[0] - 95 - CONE.x) * k, (GUEST[1] - 90 - CONE.y) * k - Math.sin(k * Math.PI) * 60); const z = 1 - k * 0.35; ctx.translate(CONE.x, CONE.y); ctx.scale(z, z); ctx.rotate(Math.sin(t * 2) * 0.02 * got.length); ctx.translate(-CONE.x, -CONE.y);
        if (st !== 'go') { wafer(ctx, CONE.x, CONE.y, r); got.forEach((b, i) => ball(ctx, CONE.x, top(i), r, b.q, b.sq)); if (got.length === order.length) face(ctx, CONE.x, top(got.length - 1) - 14, 0.9, true); } ctx.restore();
        if (fly) { const q = clamp(fly.t / 0.6, 0, 1), y1 = top(got.length); ball(ctx, fly.x + (CONE.x - fly.x) * q, fly.y + (y1 - fly.y) * q - Math.sin(q * Math.PI) * 150, r, fly.q); }
        dots(ctx, round + (st === 'give' || st === 'go' || g.over ? 1 : 0), 3, '#8fdcc0');
      },
      hand(ctx, p) { if (st !== 'make') return; const q = TUB.find(k => k.q === order[got.length]); if (q) handTap(ctx, q.x, q.y, p); }
    };
  });
})();
