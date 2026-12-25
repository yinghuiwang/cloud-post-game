// 积木岛 · 转铁轨：点一下铁轨转个方向，从车站一路接到大象家，火车就开过去
(function () {
  'use strict';
  const CP = window.CP, { play, say, at, blob, rr, pilot, dots, handTap, hop, clamp, sfx, burst, INK, TAU } = CP.kit;
  const R = (...a) => say('bridge', ...a);
  // 走法：从最左上角外面进来，R 右 D 下 U 上 L 左。横版 5×3 格，竖版 4×5 格
  const WIDE = ['RRDRR', 'RDRRDR', 'DRRURR', 'RDDRURR', 'DDRRUURR', 'DRDRRUR'], TALL = ['DRDRD', 'RDDRDD', 'DRRDLDD', 'RRDDLDD', 'DDRRDRD', 'RDRDDLD'];
  play('bridge', 'rails', {
    tall: true,
    lines: {
      'rails.hello': R('铁轨歪掉啦！点一点，转一转，把它接起来！', '小火车想来我家玩！帮它把铁轨接通吧！'),
      'rails.hint': R('点一点铁轨，它会转圈圈！', '看看发光的那块，该往哪边转？'),
      'rails.good': R('咔嗒，接上啦！', '又通了一段！'),
      'rails.go': R('呜——！接通啦，开过来咯！'),
      'rails.next': R('还有一条铁轨，也来修一修吧！'),
      'rails.end': R('小火车开到家啦！我请大家吃苹果！', '咚咚咚，路都通啦，真棒！')
    }
  }, g => {
    const C = at(5, 4), RO = at(3, 5), S = at(138, 158), X0 = at(640 - 2 * 138 - 10, 360 - 1.5 * 158), Y0 = at(300, 440), DIR = { R: [1, 0, 0], D: [0, 1, 1], L: [-1, 0, 2], U: [0, -1, 3] }, ROUNDS = 2 + (g.level > 0 ? 1 : 0);
    const pool = CP.util.shuffle(at(WIDE, TALL).slice().sort((a, b) => a.length - b.length).slice(g.level, g.level + 4)); let round = 0, tiles, path, st, tm, spin = 0, dry = 0;
    const px = (c, r) => [X0 + c * S, Y0 + r * S];
    function open() {
      const way = pool[round]; let c = 0, r = 0, from = at(2, 3); tiles = []; // from：从哪边进来（0 右 1 下 2 左 3 上）
      const steps = [...way].map(k => DIR[k]);
      for (const [dx, dy, out] of steps) { if (c < 0 || r < 0 || c >= C || r >= RO) break; tiles.push({ c, r, a: from, b: out, rot: 0, want: 0, ok: false, pop: 0 }); from = (out + 2) % 4; c += dx; r += dy; }
      if (c >= 0 && r >= 0 && c < C && r < RO) tiles.push({ c, r, a: from, b: at(0, 1), rot: 0, want: 0, ok: false, pop: 0 });
      // 打乱：直的转一格，弯的随机转；最多留一块本来就对的
      tiles.forEach((q, i) => { const line = (q.a + 2) % 4 === q.b; q.line = line; q.rot = q.want = line ? (i && Math.random() < 0.25 ? 0 : 1) : 1 + Math.floor(Math.random() * 3); q.ok = !q.rot; });
      if (tiles.every(q => q.ok)) { tiles[0].rot = tiles[0].want = 1; tiles[0].ok = false; }
      const e = tiles[tiles.length - 1]; path = []; const side = { 0: [S / 2, 0], 1: [0, S / 2], 2: [-S / 2, 0], 3: [0, -S / 2] };
      for (const q of tiles) { const [x, y] = px(q.c, q.r), a = side[q.a], b = side[q.b]; for (let k = 0; k < 10; k++) { const t = k / 10, u = 1 - t; path.push(q.line ? [x + a[0] * u + b[0] * t, y + a[1] * u + b[1] * t] : [x + a[0] * u * u + b[0] * t * t, y + a[1] * u * u + b[1] * t * t]); } }
      const [ex, ey] = px(e.c, e.r); path.push([ex + side[e.b][0], ey + side[e.b][1]]); st = 'turn'; tm = 0;
    }
    open();
    const next = () => tiles.find(q => !q.ok), first = () => px(0, 0), endP = () => path[path.length - 1];
    function rail(ctx, q) {
      const side = [[S / 2, 0], [0, S / 2], [-S / 2, 0], [0, -S / 2]], a = side[q.a], b = side[q.b], go = () => { ctx.beginPath(); ctx.moveTo(...a); if (q.line) ctx.lineTo(...b); else ctx.quadraticCurveTo(0, 0, ...b); };
      ctx.lineCap = 'butt'; ctx.strokeStyle = '#b98a5c'; ctx.lineWidth = 62; ctx.setLineDash([13, 13]); go(); ctx.stroke(); ctx.setLineDash([]);
      for (const [w, col] of [[44, INK], [36, q.ok ? '#ffd76a' : '#d5dee7'], [24, INK], [17, '#e9d9bd']]) { ctx.strokeStyle = col; ctx.lineWidth = w; go(); ctx.stroke(); }
    }
    return {
      hello: 'rails.hello', hint: () => 'rails.hint', busy: () => st !== 'turn',
      down(x, y) {
        if (st !== 'turn') { sfx('pop'); return; } let q = tiles.find(q => { const [a, b] = px(q.c, q.r); return Math.abs(a - x) < S / 2 && Math.abs(b - y) < S / 2; }); if ((!q || q.ok) && dry > 9) { q = next(); dry = 5; } // 好一会儿没进展，点哪儿都帮着转
        if (!q) { sfx('pop'); return; } if (q.ok) { q.pop = 0.6; sfx('click'); return; } q.want--; sfx('click'); // 每点一下转 90 度，转对了就锁住
        if (q.want <= 0) { q.ok = true; q.pop = 1; dry = 0; const n = tiles.filter(k => k.ok).length; CP.audio.note(Math.min(7, n - 1)); sfx('drop'); burst(...px(q.c, q.r), '#ffd84d', 12); if (n === tiles.length) { st = 'ready'; tm = 0; sfx('good'); g.say('rails.go'); } else { if (n % 2 === 0) g.say('rails.good'); g.turn(); } }
      },
      tick(dt) {
        tm += dt; dry += st === 'turn' ? dt : 0; spin += dt * (st === 'run' ? 8 : 0); for (const q of tiles) { q.rot += (q.want - q.rot) * (1 - Math.exp(-dt * 14)); q.pop = Math.max(0, q.pop - dt * 1.8); }
        if (st === 'ready' && tm > 1) { st = 'run'; tm = 0; sfx('whoosh'); }
        if (st === 'run') { if (Math.floor(tm / 0.4) !== Math.floor((tm - dt) / 0.4)) sfx('tap'); if (tm > 3.4) { burst(...endP(), '#ffe27a', 20); if (round === ROUNDS - 1) { if (!g.over) g.finish('rails.end'); st = 'end'; } else { st = 'swap'; tm = 0; } } }
        if (st === 'swap' && tm > 0.7) { round++; open(); g.say('rails.next'); g.turn(); }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'bridge'); const t = g.t, [sx, sy] = first(), [ex, ey] = endP(), lead = next();
        for (let c = 0; c < C; c++) for (let r = 0; r < RO; r++) { const [x, y] = px(c, r); rr(ctx, x - S / 2 + 4, y - S / 2 + 4, S - 8, S - 8, 22); ctx.fillStyle = (c + r) % 2 ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.5)'; ctx.fill(); }
        // 车站：积木小房子；终点：大象
        const hx = at(sx - S * 1.05, sx), hy = at(sy + 34, sy - S * 0.62); ctx.save(); ctx.translate(hx, hy); ctx.scale(at(1, 0.8), at(1, 0.8)); rr(ctx, -50, -76, 100, 76, 10); blob(ctx, '#ffe9c2', 6); ctx.beginPath(); ctx.moveTo(-64, -74); ctx.lineTo(0, -122); ctx.lineTo(64, -74); ctx.closePath(); blob(ctx, '#ff8a5c', 6); rr(ctx, -17, -44, 34, 44, 12); blob(ctx, '#6db7ee', 5); ctx.restore();
        CP.art.resident(ctx, 'bridge', at(Math.min(ex + 95, 1180), Math.min(620, ex + (ex > 450 ? -150 : 160))), at(ey + 70, Math.min(1245, ey + 72)) - (st === 'end' || g.over ? hop(t) : 0), 0.72, { happy: st !== 'turn', wave: st === 'run' || g.over, talk: CP.speaking === 'bridge' });
        pilot(ctx, at(150, 590), at(560, 250) + Math.sin(t * 2.2) * 7, 0.6, { mode: 'heli', happy: st !== 'turn' });
        for (const q of tiles) { const [x, y] = px(q.c, q.r); ctx.save(); ctx.translate(x, y); const z = 1 + Math.sin(q.pop * Math.PI) * 0.07; ctx.scale(z, z); rr(ctx, -S / 2 + 4, -S / 2 + 4, S - 8, S - 8, 22); blob(ctx, q.ok ? '#d9f3c4' : q === lead && (g.level === 0 || g.idle > 4) ? '#fff0a8' : '#fffaf0', 5); ctx.rotate(-q.rot * Math.PI / 2); ctx.save(); rr(ctx, -S / 2 + 4, -S / 2 + 4, S - 8, S - 8, 22); ctx.clip(); rail(ctx, q); ctx.restore(); ctx.restore(); }
        // 火车沿着接好的铁轨开
        const k = st === 'run' ? clamp(tm / 3.4, 0, 1) : st === 'end' || st === 'swap' ? 1 : 0, n = path.length - 1, on = d => { const u = clamp(k * n - d, 0, n), i = Math.min(n - 1, Math.floor(u)), a = path[i], b = path[i + 1]; return [a[0] + (b[0] - a[0]) * (u - i), a[1] + (b[1] - a[1]) * (u - i)]; };
        for (let i = 2; i >= 0; i--) { const [x, y] = on(i * 5.5); if (i && k * n < i * 5.5) continue; ctx.save(); ctx.translate(x, y + 20); ctx.scale(i ? 0.62 : 0.68, i ? 0.62 : 0.68); if (i) { ctx.save(); ctx.translate(0, -66); CP.kit.train.toy(ctx, i + 1, 32); ctx.restore(); rr(ctx, -44, -40, 88, 32, 10); blob(ctx, '#8fbdf0', 6); CP.kit.train.wheel(ctx, -22, -6, 15, spin); CP.kit.train.wheel(ctx, 22, -6, 15, spin); } else CP.kit.train.engine(ctx, spin, t); ctx.restore(); }
        dots(ctx, round + (st !== 'turn' && st !== 'ready' ? 1 : 0), ROUNDS, '#6db7ee');
      },
      hand(ctx, p) { const q = next(); if (q && st === 'turn') handTap(ctx, ...px(q.c, q.r), p); }
    };
  });
})();
