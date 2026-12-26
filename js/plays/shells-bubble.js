// 贝壳湾 · 音乐泡泡：螃蟹举起哪种颜色的旗子，就戳哪种颜色的泡泡，可以按住一路划过去；别的颜色也能戳着玩。最后来一场泡泡雨
(function () {
  'use strict';
  const CP = window.CP, { play, say, at, blob, face, pilot, handDrag, hop, clamp, dist, sfx, burst, INK, FONT, TAU } = CP.kit;
  const R = (...a) => say('shells', ...a), COL = ['#ff8f7a', '#ffcf5a', '#7fd6a4', '#7fb8f2'];
  // 每种颜色配一个图案，看不出颜色也能玩：红圆、黄星、绿三角、蓝方块
  function mark(c, i, r) {
    c.beginPath();
    if (i === 0) c.arc(0, 0, r * 0.9, 0, TAU);
    else if (i === 1) { for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * TAU / 10, q = k % 2 ? r * 0.6 : r * 1.2; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }
    else if (i === 2) { c.moveTo(0, -r * 1.1); c.lineTo(r * 1.15, r * 0.85); c.lineTo(-r * 1.15, r * 0.85); c.closePath(); }
    else CP.kit.rr(c, -r * 0.88, -r * 0.88, r * 1.76, r * 1.76, r * 0.25);
  }
  play('shells', 'bubble', {
    tall: true,
    lines: {
      'bubble.hello': R('音乐泡泡来啦！看我的小旗子，戳一样颜色的！', '嚓嚓嚓，泡泡乐队开演！旗子是什么颜色，就戳什么颜色！'),
      'bubble.hint': R('看看我的旗子，找一样颜色的泡泡！', '那边那边，那个泡泡就是！'),
      'bubble.red': R('红色，戳红色的泡泡！'), 'bubble.yellow': R('黄色，戳黄色的泡泡！'), 'bubble.green': R('绿色，戳绿色的泡泡！'), 'bubble.blue': R('蓝色，戳蓝色的泡泡！'),
      'bubble.free': R('泡泡雨来啦！随便戳，戳个痛快！'),
      'bubble.end': R('叮叮咚咚，泡泡音乐会真热闹！', '嘿，我的钳子都忍不住想戳啦！')
    }
  }, g => {
    const need = [4, 5, 6][g.level], ROUNDS = 3, colors = CP.util.shuffle([0, 1, 2, 3]).slice(0, ROUNDS), NAME = ['red', 'yellow', 'green', 'blue'], HOST = at([1120, 640], [560, 1220]), ME = at([140, 300], [120, 380]), X = at([250, 1000], [80, 640]), V = [70, 85, 100][g.level];
    const list = []; let round = 0, got = 0, wait = 0, st = 'pop', tm = 0, free = 0, dry = 0, made = 0;
    const goal = () => colors[round];
    function make(c, big) { list.push({ c, x: CP.util.rand(...X), y: CP.frame().b + 70, r: big || CP.util.rand(50, 62), v: V * CP.util.rand(0.85, 1.25) * (st === 'free' ? 1.7 : 1) * at(1, 1.35), s: Math.random() * 9 }); }
    for (let i = 0; i < 5; i++) { make(i % 2 ? goal() : (goal() + i) % 4); list[i].y = at(620, 1080) - i * at(80, 130); }
    function pop(b) {
      b.dead = true; CP.audio.note(b.c + (st === 'free' ? made++ % 4 : 0)); sfx('pop'); burst(b.x, b.y, COL[b.c], 14);
      if (st === 'free') { free++; return; } if (st !== 'pop' || b.c !== goal()) return; // 换旗子的那一会儿戳到的不算，不然这一轮一直换不了
      got++; dry = 0; g.turn();
      if (got >= need) { sfx('good'); burst(HOST[0], HOST[1] - 150, COL[goal()], 20); st = 'next'; tm = 0; }
    }
    return {
      hello: 'bubble.hello', hint: () => 'bubble.hint', busy: () => st !== 'pop',
      down(x, y) { const b = list.map(b => [dist(x, y, b.x, b.y) - b.r, b]).sort((a, c) => a[0] - c[0])[0]; if (b && b[0] < 22 + dry * 2) return pop(b[1]); sfx('click'); },
      move(x, y) { if (st === 'next') return; const b = list.find(b => !b.dead && dist(x, y, b.x, b.y) < b.r + 6); if (b) pop(b); }, // 整幕都可以按住一路划过去：划到旗子颜色的才算数，别的只是破掉
      tick(dt) {
        tm += dt; dry += st === 'pop' ? dt : 0;
        if (!g.over && (wait -= dt) <= 0) { wait = st === 'free' ? 0.2 : at(0.85, 0.75); const lack = list.filter(b => b.c === goal()).length < 2; make(st === 'free' ? Math.floor(Math.random() * 4) : lack || Math.random() < 0.4 ? goal() : Math.floor(Math.random() * 4)); }
        for (const b of list) { b.y -= b.v * dt; b.x += Math.sin(g.t * 1.4 + b.s) * 16 * dt; if (dry > 9 && b.c === goal()) b.v = Math.max(20, b.v - 30 * dt); if (b.y < CP.frame().t - 90) b.dead = true; }
        for (let i = list.length; i--;) if (list[i].dead) list.splice(i, 1);
        if (st === 'next' && tm > 1.3) { round++; got = 0; tm = 0; if (round < ROUNDS) { st = 'pop'; g.say('bubble.' + NAME[goal()]); } else { round = ROUNDS - 1; st = 'free'; got = need; g.say('bubble.free'); } }
        if (st === 'free' && tm > 10 && !g.over) g.finish('bubble.end');
      },
      draw(ctx) {
        CP.art.ground(ctx, 'shells'); const t = g.t, c = COL[goal()];
        pilot(ctx, ME[0], ME[1] + Math.sin(t * 2.2) * 8, 0.62, { mode: 'heli', happy: got > 0 });
        for (const b of list) { ctx.save(); ctx.translate(b.x, b.y); const q = 1 + Math.sin(t * 4 + b.s) * 0.03; ctx.scale(q, 2 - q); ctx.globalAlpha = 0.82; ctx.fillStyle = COL[b.c]; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.stroke(); ctx.lineCap = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(0, 0, b.r * 0.7, 3.5, 4.4); ctx.stroke(); if (b.c === goal() && st === 'pop' && dry > 7) { ctx.lineWidth = 7; ctx.strokeStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(0, 0, b.r + 12 + Math.sin(t * 6) * 5, 0, TAU); ctx.stroke(); } ctx.lineJoin = 'round'; mark(ctx, b.c, b.r * 0.56); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); face(ctx, 0, b.c === 2 ? 9 : 3, b.r / 78, true); ctx.restore(); }
        CP.art.resident(ctx, 'shells', HOST[0], HOST[1] - (g.over || st === 'free' ? hop(t) : 0), 0.95, { happy: true, wave: st === 'free', talk: CP.speaking === 'shells' });
        // 小旗子：颜色和还差几个
        const fx = HOST[0] - at(120, 150), fy = HOST[1] - at(270, 280); ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(fx, fy - 60); ctx.lineTo(fx, HOST[1] - 60); ctx.stroke(); ctx.strokeStyle = '#e6b06a'; ctx.lineWidth = 6; ctx.stroke();
        const w = Math.sin(t * 4) * 6; ctx.beginPath(); ctx.moveTo(fx, fy - 60); ctx.quadraticCurveTo(fx + 74, fy - 78 + w, fx + 150, fy - 54 - w); ctx.lineTo(fx + 150, fy + 44 - w); ctx.quadraticCurveTo(fx + 74, fy + 24 + w, fx, fy + 44); ctx.closePath(); blob(ctx, st === 'free' ? '#fffaf0' : c, 6);
        if (st === 'free') COL.forEach((k, i) => { ctx.save(); ctx.translate(fx + 26 + i * 33, fy - 8); mark(ctx, i, 12); blob(ctx, k, 4); ctx.restore(); });
        else { ctx.save(); ctx.translate(fx + 75, fy - 6); mark(ctx, goal(), 38); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill(); ctx.restore(); ctx.font = '900 52px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; const s = Math.max(0, need - got); if (s) { ctx.strokeText(s, fx + 75, fy - 4); ctx.fillStyle = '#fff'; ctx.fillText(s, fx + 75, fy - 4); } else CP.art.star(ctx, fx + 75, fy - 6, 36, { glow: true, face: true }); }
        CP.kit.dots(ctx, round + (st === 'next' || st === 'free' ? 1 : 0), ROUNDS, '#ff8f7a');
      },
      hand(ctx, p) { const b = list.filter(b => b.c === goal() && b.y < CP.H - 60 && b.y > 130)[0]; if (b) handDrag(ctx, { x: b.x - 150, y: b.y + 90 }, { x: b.x + 40, y: b.y - 20 }, p); }
    };
  });
})();
