// 贝壳湾 · 珍珠在哪里：珍珠躲进贝壳，贝壳换来换去，盯紧它！翻错的贝壳里也有小惊喜
(function () {
  'use strict';
  const CP = window.CP, { play, say, at, blob, face, pilot, dots, handTap, hop, clamp, sfx, burst, TAU } = CP.kit;
  const R = (...a) => say('shells', ...a), COL = ['#ff8f7a', '#ffcf5a', '#7fd6a4', '#7fb8f2'];
  play('shells', 'pearl', {
    tall: true,
    lines: {
      'pearl.hello': R('小珍珠要捉迷藏！盯紧它躲进哪个贝壳！', '睁大眼睛！看看小珍珠躲到哪儿去啦！'),
      'pearl.ask': R('珍珠在哪个贝壳里？', '停！猜猜它在哪儿？'),
      'pearl.hint': R('点一个贝壳，打开看看！'),
      'pearl.other': R('嘿嘿，里面是只小海星！再找找！', '啵，是个小泡泡！珍珠在别的地方！'),
      'pearl.good': R('找到啦，你的眼睛真尖！', '哇，就在这儿！'),
      'pearl.next': R('再来一次，这回转得多一点哦！', '看仔细啦，又要换位置咯！'),
      'pearl.end': R('珍珠都被你找到啦！佩服佩服！', '嚓嚓嚓，我都看花眼啦，你真厉害！')
    }
  }, g => {
    const n = g.level === 2 ? 4 : 3, SW = [[2, 3, 4], [3, 4, 5], [4, 5, 6]][g.level], T = [0.85, 0.7, 0.58][g.level], X = i => at(600 + (i - (n - 1) / 2) * 215, n === 4 ? 360 + (i - 1.5) * 165 : 360 + (i - 1) * 215), Y = at(500, 830), HOST = at([1145, 640], [560, 1190]), ME = at([120, 330], [140, 420]), Z = n === 4 && CP.tall ? 0.78 : 1;
    const list = Array.from({ length: n }, (_, i) => ({ i, slot: i, x: X(i), y: Y, open: 0, want: 0, col: COL[i], wob: 0, seen: false })); let pearl = Math.floor(Math.random() * n), round = 0, st = 'show', tm = 0, left = 0, sw = null, ask = false, wrong = 0;
    const home = () => list[pearl]; home().want = 1;
    function swap() { const a = CP.util.pick(list), b = CP.util.pick(list.filter(q => q !== a)); const c = Math.random() < 0.65 && a !== home() && b !== home() ? home() : a; sw = { a: c, b: c === a ? b : a, t: 0, ax: X(c.slot), bx: X((c === a ? b : a).slot) }; sfx('whoosh'); }
    function clam(ctx, q) {
      ctx.save(); ctx.translate(q.x + Math.sin(q.wob * 24) * q.wob * 10, q.y); ctx.scale(Z, Z); const o = q.open;
      ctx.fillStyle = 'rgba(120,90,50,.18)'; ctx.beginPath(); ctx.ellipse(0, 64, 96, 16, 0, 0, TAU); ctx.fill();
      const lid = (s, col) => { ctx.beginPath(); ctx.moveTo(-86, 0); for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 1) * Math.PI / 5, m = a - Math.PI / 10; ctx.quadraticCurveTo(Math.cos(m) * 108, Math.sin(m) * 92 * s, Math.cos(a) * 86, Math.sin(a) * 66 * s); } ctx.closePath(); blob(ctx, col, 6); };
      if (o > 0.05) { ctx.save(); ctx.translate(0, 6 - o * 34); lid(1, q.col); ctx.save(); ctx.scale(0.8, 0.78); lid(1, '#fff1e2'); ctx.restore(); ctx.restore(); }
      if (o > 0.25) { const z = clamp(o * 1.5 - 0.4, 0, 1); if (q === home()) { ctx.beginPath(); ctx.arc(0, -4, 30 * z, 0, TAU); blob(ctx, '#fffaf4', 5); ctx.fillStyle = 'rgba(160,200,255,.45)'; ctx.beginPath(); ctx.arc(8, 4, 17 * z, 0, TAU); ctx.fill(); face(ctx, 0, -6, 0.75 * z, true); } else { ctx.save(); ctx.translate(0, -6 - Math.abs(Math.sin(g.t * 5)) * 8); ctx.scale(z, z); ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.57 + i * TAU / 10, r = i % 2 ? 15 : 33; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.lineJoin = 'round'; blob(ctx, '#ffb36b', 6); face(ctx, 0, -2, 0.55, true); ctx.restore(); } }
      ctx.save(); ctx.scale(1, -0.72); lid(1, q.col); ctx.restore(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (const a of [-0.6, 0, 0.6]) { ctx.beginPath(); ctx.moveTo(Math.sin(a) * 40, 14); ctx.lineTo(Math.sin(a) * 74, 42 - Math.abs(a) * 14); ctx.stroke(); }
      if (o <= 0.05) { lid(0.95, q.col); ctx.strokeStyle = 'rgba(255,255,255,.6)'; for (const a of [-0.75, -0.38, 0, 0.38, 0.75]) { ctx.beginPath(); ctx.moveTo(Math.sin(a) * 28, -12); ctx.lineTo(Math.sin(a) * 78, -24 - Math.cos(a) * 32); ctx.stroke(); } face(ctx, 0, 8, 1.1, st === 'ask'); }
      ctx.restore();
    }
    return {
      hello: 'pearl.hello', hint: () => 'pearl.hint', busy: () => st !== 'ask',
      down(x, y) {
        const q = list.find(q => Math.abs(q.x - x) < 100 * Z && Math.abs(q.y - y) < 120); if (!q) { sfx('pop'); return; } if (st !== 'ask') { sfx('click'); return; } if (q.want) return;
        q.want = 1; if (q === home()) { st = 'found'; tm = 0; sfx('good'); CP.audio.note(4 + round); burst(q.x, q.y - 30, '#fff3b0', 24); g.say('pearl.good'); g.turn(); } else { q.wob = 1; wrong++; g.miss(); sfx('pop'); g.say('pearl.other'); }
      },
      tick(dt) {
        tm += dt; for (const q of list) { q.open += (q.want - q.open) * (1 - Math.exp(-dt * 9)); if (Math.abs(q.want - q.open) < 0.02) q.open = q.want; q.wob = Math.max(0, q.wob - dt * 1.6); }
        if (st === 'show' && tm > (round ? 2.6 : 3.8)) { home().want = 0; st = 'hide'; tm = 0; sfx('drop'); }
        else if (st === 'hide' && tm > 0.9) { st = 'mix'; left = SW[round]; swap(); }
        else if (st === 'mix') { sw.t += dt / T; const k = CP.util.ease(clamp(sw.t, 0, 1)), h = Math.sin(k * Math.PI) * 74; sw.a.x = sw.ax + (sw.bx - sw.ax) * k; sw.b.x = sw.bx + (sw.ax - sw.bx) * k; sw.a.y = Y + h; sw.b.y = Y - h; if (sw.t >= 1) { const s = sw.a.slot; sw.a.slot = sw.b.slot; sw.b.slot = s; sw.a.y = sw.b.y = Y; if (--left > 0) swap(); else { st = 'ask'; tm = 0; g.wake(); g.say('pearl.ask'); } } }
        else if (st === 'found' && tm > 2.4) { if (round === 2) { if (!g.over) g.finish('pearl.end'); } else { round++; for (const q of list) q.want = 0; pearl = Math.floor(Math.random() * n); st = 'again'; tm = 0; } }
        else if (st === 'again' && tm > 0.7) { home().want = 1; st = 'show'; tm = 0; g.say('pearl.next'); }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'shells'); CP.art.resident(ctx, 'shells', HOST[0], HOST[1] - (g.over || st === 'found' ? hop(g.t) : 0), 0.9, { happy: st === 'found' || round > 0, wave: st === 'ask', talk: CP.speaking === 'shells' }); pilot(ctx, ME[0], ME[1] + Math.sin(g.t * 2.2) * 8, 0.62, { mode: 'heli', happy: st === 'found' });
        if (st === 'ask' && (g.idle > 6 || wrong > n)) { const q = home(); ctx.fillStyle = `rgba(255,243,160,${0.5 + Math.sin(g.t * 5) * 0.25})`; ctx.beginPath(); ctx.arc(q.x, q.y, 118 * Z, 0, TAU); ctx.fill(); }
        for (const q of list.slice().sort((a, b) => a.y - b.y)) clam(ctx, q); dots(ctx, round + (st === 'found' || g.over ? 1 : 0), 3, '#ff8f7a');
      },
      hand(ctx, p) { if (st === 'ask') handTap(ctx, home().x, home().y + 10, p); }
    };
  });
})();
