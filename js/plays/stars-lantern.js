// 星星岛 · 灯笼排队：第一轮从小到大，第二轮按星星从少到多，挂到绳子上
(function () {
  'use strict';
  const CP = window.CP, { play, say, at, blob, rr, face, pilot, dots, handDrag, hop, clamp, dist, sfx, burst, INK, TAU } = CP.kit;
  const R = (...a) => say('stars', ...a);
  const COL = ['#ff9f6b', '#ffd25e', '#7fd6a4', '#7fb8f2', '#b3a4f0'];
  play('stars', 'lantern', {
    tall: true,
    lines: {
      'lantern.hello': R('灯笼要排队啦！从小到大，挂到绳子上！', '最小的站前面，最大的站后面，帮它们排好队吧！'),
      'lantern.hint': R('拖一个灯笼，挂到绳子上！', '找找看，下一个是谁？'),
      'lantern.other': R('嗯……它好像站在别的地方呀。', '再比一比，谁大谁小？'),
      'lantern.good': R('亮啦！', '对啦，就是这儿！', '哇，站得真整齐！'),
      'lantern.count': R('这次数一数星星！一颗、两颗，从少到多排！'),
      'lantern.more': R('数一数，它有几颗星星？', '再数一数，轻轻地数！'),
      'lantern.end': R('灯笼排好队，路都照亮啦！', '真好看，像一条亮亮的小河！')
    }
  }, g => {
    const n = 4 + Math.min(1, g.level), ROPE = at(250, 470), X = i => at(640 + (i - (n - 1) / 2) * 190, 360 + (i - (n - 1) / 2) * (n > 4 ? 134 : 160)), HOOK = i => ROPE + Math.sin((i + 0.5) / n * Math.PI) * 36;
    const HOST = at([1150, 660], [600, 1235]), ME = at([120, 420], [110, 670]);
    let round = 0, list, drag = null, ox = 0, oy = 0, st = 'play', tm = 0, dry = 0; // dry：多久没挂上一个
    const size = i => at([0.6, 0.78, 0.98, 1.2, 1.42], [0.52, 0.68, 0.86, 1.04, 1.22])[n === 4 ? [0, 1, 3, 4][i] : i];
    function open() {
      const cols = CP.util.shuffle(COL.slice()), spots = CP.util.shuffle(Array.from({ length: n }, (_, i) => i)); st = 'play'; tm = 0; drag = null;
      list = Array.from({ length: n }, (_, i) => { const p = spots[i], x = at(230 + p * (740 / (n - 1 || 1)), [130, 360, 590, 240, 480][p]), y = at(555, p < 3 ? 890 : 1090); return { i, col: cols[i], s: round ? at(0.95, 0.84) : size(i), dots: round ? i + 1 : 0, x, y, hx: x, hy: y, on: false, wob: 0, err: 0, lit: 0 }; });
    }
    open();
    const slot = i => ({ x: X(i), y: HOOK(i) + 62 * (round ? at(0.95, 0.84) : size(i)) + 16 });
    function lamp(ctx, q) {
      ctx.save(); ctx.translate(q.x + Math.sin(q.wob * 24) * q.wob * 10, q.y); if (q.on) ctx.rotate(Math.sin(g.t * 1.6 + q.i) * 0.05); const s = q.s * (q === drag ? 1.08 : 1); ctx.scale(s, s);
      if (q.lit > 0) { const G = ctx.createRadialGradient(0, 0, 10, 0, 0, 125); G.addColorStop(0, `rgba(255,236,150,${0.85 * q.lit})`); G.addColorStop(1, 'rgba(255,236,150,0)'); ctx.fillStyle = G; ctx.fillRect(-125, -125, 250, 250); }
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(0, -76); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 56); ctx.lineTo(0, 82); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 86, 7, 0, TAU); blob(ctx, '#ffb13b', 4);
      ctx.beginPath(); ctx.ellipse(0, 0, 62, 50, 0, 0, TAU); blob(ctx, q.col, 6); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 5; for (const w of [22, 45]) { ctx.beginPath(); ctx.ellipse(0, 0, w, 48, 0, 0, TAU); ctx.stroke(); }
      for (const y of [-60, 44]) { rr(ctx, -26, y, 52, 15, 6); blob(ctx, '#ffe9b0', 5); }
      if (q.dots) { const P = [[[0, 0]], [[-20, 0], [20, 0]], [[-24, 12], [24, 12], [0, -18]], [[-19, -16], [19, -16], [-19, 17], [19, 17]], [[-25, -17], [25, -17], [0, 1], [-25, 19], [25, 19]]][q.dots - 1]; for (const [x, y] of P) CP.art.star(ctx, x, y, 15, { color: '#fff6c8' }); }
      else face(ctx, 0, -2, 1.05, q.on || q === drag); ctx.restore();
    }
    const left = () => list.filter(q => !q.on);
    return {
      hello: 'lantern.hello', hint: () => round ? 'lantern.more' : 'lantern.hint', busy: () => st !== 'play',
      down(x, y) { if (st !== 'play') return; const q = left().map(q => [dist(x, y, q.x, q.y), q]).sort((a, b) => a[0] - b[0])[0]; if (!q || q[0] > (dry > 8 ? 400 : 105)) { sfx('pop'); return; } drag = q[1]; ox = drag.x - x; oy = drag.y - y; sfx('click'); },
      move(x, y) { if (drag) { drag.x = clamp(x + ox, 50, CP.W - 50); drag.y = clamp(y + oy, 110, CP.H - 50); } },
      up() {
        const q = drag; drag = null; if (!q) return; const s = slot(q.i), free = Array.from({ length: n }, (_, i) => i).filter(i => !list[i].on), to = free.map(i => [Math.abs(X(i) - q.x), i]).sort((a, b) => a[0] - b[0])[0], high = q.y < at(440, 760);
        if ((high && to && to[1] === q.i) || q.err >= 2) { q.on = true; dry = 0; q.x = s.x; q.y = s.y; CP.audio.note(q.i + 1); sfx('star'); burst(s.x, s.y, q.col, 16); if (left().length) { g.say('lantern.good'); g.turn(); } else { st = 'show'; tm = 0; sfx('good'); } }
        else if (high) { q.err++; q.wob = 1; g.miss(); sfx('oops'); g.say(round ? 'lantern.more' : 'lantern.other'); } else { q.err += 1; sfx('whoosh'); }
      },
      tick(dt) {
        tm += dt; dry += dt; for (const q of list) { q.wob = Math.max(0, q.wob - dt * 1.6); if (q.on) q.lit = Math.min(1, q.lit + dt * 2); else if (q !== drag) { const f = 1 - Math.exp(-dt * 9); q.x += (q.hx - q.x) * f; q.y += (q.hy - q.y) * f; } }
        if (st === 'show') { const b = Math.floor(tm / 0.28); if (b < n && tm - dt < b * 0.28) CP.audio.note(b + 1); if (tm > 2.4) { if (round === 0) { round = 1; open(); g.say('lantern.count'); g.turn(); } else if (!g.over) g.finish('lantern.end'); } }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'stars'); ctx.strokeStyle = '#e8d9b8'; ctx.lineWidth = 8; ctx.lineCap = 'round'; const a = X(0) - at(120, 90), b = X(n - 1) + at(120, 90); ctx.beginPath(); ctx.moveTo(a, ROPE - 8); ctx.quadraticCurveTo((a + b) / 2, ROPE + 82, b, ROPE - 8); ctx.stroke();
        for (const x of [a, b]) { ctx.beginPath(); ctx.arc(x, ROPE - 8, 13, 0, TAU); blob(ctx, '#ffd84d', 5); }
        list.forEach((q, i) => { if (q.on) return; const s = slot(i), k = round ? at(0.95, 0.84) : g.level === 0 ? size(i) : 0.8, tell = drag && drag.i === i && (drag.err >= 1 || g.level === 0); // 空位：简单时按大小画出轮廓
          ctx.save(); ctx.translate(s.x, HOOK(i) + 62 * k + 16); ctx.scale(k, k); ctx.setLineDash([10, 12]); ctx.lineWidth = 6; ctx.strokeStyle = tell ? '#ffe27a' : 'rgba(255,255,255,.75)'; ctx.fillStyle = tell ? `rgba(255,226,122,${0.35 + Math.sin(g.t * 6) * 0.2})` : 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.ellipse(0, 0, 62, 50, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
          if (round && (g.level === 0 || tell)) { ctx.font = '900 52px ' + CP.kit.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff'; ctx.fillText(i + 1, 0, 4); } ctx.restore(); });
        CP.art.resident(ctx, 'stars', HOST[0], HOST[1] - (st === 'show' ? hop(g.t) : 0), 0.85, { happy: left().length < n, wave: st === 'show', talk: CP.speaking === 'stars' }); pilot(ctx, ME[0], ME[1] + Math.sin(g.t * 2) * 6, 0.62, { mode: 'robot', happy: left().length < n });
        for (const q of list) if (q !== drag) lamp(ctx, q); if (drag) lamp(ctx, drag); dots(ctx, round + (st === 'show' || g.over ? 1 : 0), 2, '#ffd84d');
      },
      hand(ctx, p) { const q = left()[0]; if (q && st === 'play') handDrag(ctx, q, slot(q.i), p); }
    };
  });
})();
