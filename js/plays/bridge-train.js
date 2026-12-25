// 积木岛 · 规律小火车：看看车厢上的积木是怎么排的，缺的那节该放哪一块
(function () {
  'use strict';
  const CP = window.CP, { play, say, at, blob, rr, face, pilot, dots, handTap, hop, clamp, dist, sfx, burst, INK, TAU } = CP.kit;
  const R = (...a) => say('bridge', ...a);
  const KIND = [['circle', '#ff8b7b'], ['square', '#6db7ee'], ['tri', '#ffc94f'], ['star', '#7fce8c'], ['plus', '#a9a2ee']];
  function toy(c, k, r) { // 一块积木
    const [name, col] = KIND[k]; c.beginPath();
    if (name === 'circle') c.arc(0, 0, r, 0, TAU); else if (name === 'square') rr(c, -r * 0.88, -r * 0.88, r * 1.76, r * 1.76, r * 0.2); else if (name === 'tri') { c.moveTo(0, -r); c.lineTo(r * 1.06, r * 0.84); c.lineTo(-r * 1.06, r * 0.84); c.closePath(); }
    else if (name === 'star') { for (let i = 0; i < 10; i++) { const a = -1.571 + i * TAU / 10, q = i % 2 ? r * 0.56 : r * 1.1; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); } else { const a = r * 0.42; for (const [x, y] of [[-a, -r], [a, -r], [a, -a], [r, -a], [r, a], [a, a], [a, r], [-a, r], [-a, a], [-r, a], [-r, -a], [-a, -a]]) c.lineTo(x, y); c.closePath(); }
    blob(c, col, Math.max(3.5, r / 9)); face(c, 0, name === 'tri' ? r * 0.25 : 0, r / 50, true);
  }
  const wheel = (c, x, y, r, a) => { c.beginPath(); c.arc(x, y, r, 0, TAU); blob(c, '#6b7a93', 5); c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = '#e6eef5'; c.lineWidth = 4; for (let i = 0; i < 3; i++) { c.rotate(TAU / 6); c.beginPath(); c.moveTo(-r * 0.6, 0); c.lineTo(r * 0.6, 0); c.stroke(); } c.restore(); };
  function engine(c, a, t, load) { // 火车头，朝右；原点在车底中间
    c.save(); rr(c, -58, -108, 58, 84, 10); blob(c, '#ff8a5c', 6); rr(c, -46, -94, 34, 34, 8); blob(c, '#cfefff', 5); rr(c, -68, -122, 78, 18, 8); blob(c, '#5c86c6', 5);
    rr(c, 26, -112, 22, 44, 6); blob(c, '#5c86c6', 5); rr(c, -6, -74, 74, 52, 20); blob(c, '#ffc94f', 6); face(c, 38, -50, 0.75, true); rr(c, -62, -30, 134, 18, 8); blob(c, '#5c86c6', 5); wheel(c, -34, -8, 19, a); wheel(c, 14, -8, 19, a); wheel(c, 54, -8, 15, a);
    for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; c.globalAlpha = (1 - k) * 0.8; c.fillStyle = '#fff'; c.beginPath(); c.arc(37 - k * 50, -126 - k * 60, 9 + k * 16, 0, TAU); c.fill(); } c.globalAlpha = 1; if (load) load(c); c.restore();
  }
  CP.kit.train = { engine, wheel, toy }; // 给铁轨那一幕用
  play('bridge', 'train', {
    tall: true,
    lines: {
      'train.hello': R('小火车要出发啦！看看车厢怎么排的，缺了哪一块？', '咦，有节车厢空空的！找出规律，帮它补上吧！'),
      'train.hint': R('从头念一念，下一个该是谁呀？', '看看前面的车厢，是怎么排队的？'),
      'train.other': R('嗯……从头再看一遍好不好？', '好像不是它呢，再看看前面！'),
      'train.good': R('咔嗒，对啦！', '你发现规律啦！'),
      'train.go': R('呜——！开车咯！', '呜——！真整齐，出发！'),
      'train.end': R('三列火车都开走啦！小队长真会想！', '哈哈，我的耳朵也想当车厢！')
    }
  }, g => {
    const RULE = [[[0, 1], [0, 1], [0, 0, 1]], [[0, 1], [0, 1, 1], [0, 1, 2]], [[0, 0, 1], [0, 1, 2], [0, 1, 1]]][g.level], N = 6, /* 规律最长三节：六节车厢里至少完整出现一遍，缺的两节才推得出来 */ GAPS = [1, 1, 2], ROW = at(400, 560), cw = at(148, 104), ENG = at(1090, 0), HOST = at([1185, 690], [600, 1235]), ME = at([640, 170], [360, 290]);
    let round = 0, seq, gaps, opts, st, tm, wrong, off, spin = 0, fly = null;
    // 竖版分两排：第二排接在第一排后面
    const spot = i => CP.tall ? { x: 175 + i % 3 * 150, y: i < 3 ? 560 : 780 } : { x: 230 + i * cw, y: ROW + 40 };
    function open() {
      const ks = CP.util.shuffle([0, 1, 2, 3, 4]), r = RULE[round]; seq = Array.from({ length: N }, (_, i) => ks[r[i % r.length]]);
      const m = Math.min(GAPS[round] + (g.level === 2 ? 1 : 0), 2); gaps = m === 2 ? [4, 5] : [g.level ? CP.util.pick([4, 5]) : 5]; const used = [...new Set(seq)]; opts = CP.util.shuffle([...used, ...ks.filter(k => !used.includes(k))].slice(0, 3)).map((k, i) => ({ k, x: at(440 + i * 200, 160 + i * 200), y: at(620, 965), wob: 0 })); st = 'in'; tm = 0; wrong = 0; fly = null; off = -CP.W - 200;
    }
    open();
    return {
      hello: 'train.hello', hint: () => 'train.hint', busy: () => st !== 'ask' || !!fly,
      down(x, y) {
        if (st !== 'ask' || fly) { const c = Math.floor(Math.random() * 3); if (st === 'go') CP.audio.note(c); return; }
        const car = seq.findIndex((k, i) => !gaps.includes(i) && dist(x, y, spot(i).x, spot(i).y - 66) < 62); if (car >= 0) { CP.audio.note(seq[car]); burst(spot(car).x, spot(car).y - 80, KIND[seq[car]][1], 6); return; } // 点车厢会唱出它的音，听也能听出规律
        const o = opts.find(o => dist(x, y, o.x, o.y) < 92); if (!o) { sfx('pop'); return; }
        const want = seq[gaps[0]]; if (o.k !== want && ++wrong < 3) { o.wob = 1; g.miss(); sfx('oops'); g.say('train.other'); return; } const q = opts.find(o => o.k === want); fly = { k: want, x: q.x, y: q.y, t: 0 }; sfx('hoist');
      },
      tick(dt) {
        tm += dt; for (const o of opts) o.wob = Math.max(0, o.wob - dt * 1.6);
        if (st === 'in') { const v = off; off += (0 - off) * (1 - Math.exp(-dt * 3.2)); spin += (off - v) / 20; if (off > -6) { off = 0; st = 'ask'; tm = 0; } }
        if (fly && (fly.t += dt) > 0.75) { const i = gaps.shift(), s = spot(i); fly = null; wrong = 0; CP.audio.note(seq[i]); sfx('drop'); burst(s.x, s.y - 70, KIND[seq[i]][1], 14); if (gaps.length) { g.say('train.good'); g.turn(); } else { st = 'sing'; tm = 0; } }
        if (st === 'sing') { const b = Math.floor(tm / 0.3); if (b < N && tm - dt < b * 0.3) { CP.audio.note(seq[b]); burst(spot(b).x, spot(b).y - 80, KIND[seq[b]][1], 6); } if (tm > N * 0.3 + 0.3) { st = 'go'; tm = 0; g.say('train.go'); sfx('good'); } } // 从头到尾唱一遍规律
        if (st === 'go') { const v = 60 + tm * 620; off += v * dt; spin += v * dt / 20; if (tm > 2.1) { if (round === 2) { if (!g.over) g.finish('train.end'); } else { round++; open(); g.turn(); } } }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'bridge'); const t = g.t, f = CP.frame(), rows = CP.tall ? [560, 780] : [ROW + 40];
        for (const y of rows) { ctx.fillStyle = '#b98a5c'; for (let x = f.l - 10; x < f.r + 30; x += 44) ctx.fillRect(x, y + 10, 18, 22); ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(f.l - 10, y + 13); ctx.lineTo(f.r + 10, y + 13); ctx.stroke(); ctx.strokeStyle = '#b8c5d1'; ctx.lineWidth = 6; ctx.stroke(); }
        CP.art.resident(ctx, 'bridge', HOST[0], HOST[1] - (st === 'go' || g.over ? hop(t) : 0), at(0.72, 0.85), { happy: round > 0 || st === 'go', wave: st === 'go', talk: CP.speaking === 'bridge' });
        const hx = fly ? fly.x + (spot(gaps[0]).x - fly.x) * CP.util.ease(clamp(fly.t / 0.75, 0, 1)) : ME[0]; pilot(ctx, hx, ME[1] + Math.sin(t * 2.2) * 7, 0.72, { mode: 'heli', happy: st !== 'ask' || !!fly });
        const jump = i => st === 'sing' && Math.floor(tm / 0.3) === i ? -18 : 0;
        if (!g.over || st !== 'go') seq.forEach((k, i) => {
          const s = spot(i), x = s.x + off, y = s.y; if (x < f.l - 120 || x > f.r + 120) return; ctx.save(); ctx.translate(x, y); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(44, -22); ctx.lineTo(cw - 40, -22); ctx.stroke();
          const gap = gaps.includes(i); ctx.save(); ctx.translate(0, -78 + jump(i)); if (gap) { ctx.setLineDash([10, 10]); ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.fillStyle = i === gaps[0] ? `rgba(255,240,150,${0.5 + Math.sin(t * 5) * 0.25})` : 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(0, 0, 40, 0, TAU); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); } else toy(ctx, k, 38); ctx.restore();
          rr(ctx, -52, -42, 104, 32, 10); blob(ctx, ['#8fbdf0', '#ffb98a', '#a9dcb0'][round], 6); wheel(ctx, -28, -8, 17, spin); wheel(ctx, 28, -8, 17, spin); ctx.restore();
        });
        ctx.save(); ctx.translate(CP.tall ? 625 + off : ENG + 28 + off, CP.tall ? 780 : ROW + 40); if (CP.tall) ctx.scale(0.95, 0.95); engine(ctx, spin, t); ctx.restore();
        if (st === 'ask' || st === 'in') { rr(ctx, ...at([330, 545, 620, 150], [45, 875, 630, 180]), 44); ctx.fillStyle = 'rgba(255,250,235,.85)'; ctx.fill(); for (const o of opts) { ctx.save(); ctx.translate(o.x + Math.sin(o.wob * 24) * o.wob * 10, o.y + Math.sin(t * 2 + o.x) * 3); toy(ctx, o.k, at(54, 62)); ctx.restore(); } }
        if (fly) { const s = spot(gaps[0]), k = CP.util.ease(clamp(fly.t / 0.75, 0, 1)), x = fly.x + (s.x - fly.x) * k, y = fly.y + (s.y - 78 - fly.y) * k - Math.sin(k * Math.PI) * 60; ctx.strokeStyle = '#8a6a4f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hx, ME[1] + 40); ctx.lineTo(x, y - 36); ctx.stroke(); ctx.save(); ctx.translate(x, y); toy(ctx, fly.k, 44); ctx.restore(); }
        dots(ctx, round + (st === 'go' || st === 'sing' || g.over ? 1 : 0), 3, '#6db7ee');
      },
      hand(ctx, p) { if (st === 'ask' && gaps.length) { const o = opts.find(o => o.k === seq[gaps[0]]); handTap(ctx, o.x, o.y, p); } }
    };
  });
})();
