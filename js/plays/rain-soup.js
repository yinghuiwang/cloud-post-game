// 萝卜岛 · 煮汤：照着菜谱一样一样放进锅里，再拿大勺子搅一搅，盛给大家喝
(function () {
  'use strict';
  const CP = window.CP, { play, say, at, pack, blob, rr, face, pilot, handTap, hop, clamp, dist, sfx, burst, TAU } = CP.kit;
  const R = (...a) => say('rain', ...a);
  const oval = (c, x, y, a, b, f, w = 5, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); blob(c, f, w); };
  // 内容表 soup：食材。id；color 放进去后汤往这个颜色变；draw(c) 约 80×80，原点在中心
  pack('soup', [
    { id: 'carrot', color: '#ffb067', draw(c) { c.save(); c.translate(0, -8); CP.kit.carrot(c, 0, 1, 0.42, false); c.restore(); } },
    { id: 'tomato', color: '#ff8a70', draw(c) { oval(c, 0, 6, 34, 30, '#f2604c'); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - 1.57, r = i % 2 ? 7 : 19; c.lineTo(Math.cos(a) * r, -20 + Math.sin(a) * r * 0.6); } c.closePath(); blob(c, '#5fae5c', 4); } },
    { id: 'corn', color: '#ffe07a', draw(c) { oval(c, 0, -4, 21, 36, '#ffd84d'); c.fillStyle = '#f0b53a'; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(-10 + i % 3 * 10, -26 + (i / 3 | 0) * 13, 3.4, 0, TAU); c.fill(); } for (const m of [-1, 1]) { c.beginPath(); c.moveTo(0, 38); c.quadraticCurveTo(m * 34, 24, m * 24, -10); c.quadraticCurveTo(m * 10, 14, 0, 38); blob(c, '#7ccf72', 4); } } },
    { id: 'mush', color: '#f3dcc0', draw(c) { rr(c, -12, 0, 24, 34, 9); blob(c, '#fff3d6', 5); c.beginPath(); c.moveTo(-38, 6); c.bezierCurveTo(-36, -44, 36, -44, 38, 6); c.closePath(); blob(c, '#c98f5f', 5); c.fillStyle = '#fff3d6'; for (const [x, y] of [[-14, -14], [8, -22], [18, -6]]) { c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); } } },
    { id: 'pea', color: '#b9dd8a', draw(c) { c.save(); c.rotate(-0.4); oval(c, 0, 0, 42, 18, '#6fbf5f'); for (const x of [-21, 0, 21]) oval(c, x, -2, 10, 10, '#a8e07f', 3.5); c.restore(); } },
    { id: 'potato', color: '#f0d49a', draw(c) { oval(c, 0, 2, 38, 27, '#dcae72', 5, 0.25); c.fillStyle = '#a97d48'; for (const [x, y] of [[-14, -6], [10, 6], [16, -8]]) { c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); } } }
  ]);
  const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

  play('rain', 'soup', {
    tall: true,
    lines: {
      'soup.hello': R('来煮香香的汤吧！看看菜谱，先放哪一样？', '大锅准备好啦！照着菜谱，一样一样放进去！'),
      'soup.hint': R('看看菜谱上，发光的是哪一样？', '找一样的，点一点！'),
      'soup.other': R('这个等一下再放，先看看菜谱！', '咦，菜谱上发光的不是它哦！'),
      'soup.good': R('扑通！', '好香呀！', '对啦，就是它！'),
      'soup.stir': R('都放好啦！拿起大勺子，转圈圈，搅一搅！'),
      'soup.stirHint': R('手指按住勺子，在锅里画圈圈！'),
      'soup.end': R('汤煮好啦！咕嘟咕嘟，大家一起喝！', '哇，暖暖的，真好喝！')
    }
  }, g => {
    const all = CP.util.shuffle(pack('soup').slice()), foods = all.slice(0, 4 + Math.min(1, g.level)), len = 4 + g.level;
    const list = []; while (list.length < len) { const q = CP.util.pick(foods); if (q !== list[list.length - 1] && list.filter(k => k === q).length < 2) list.push(q); }
    const POT = at({ x: 640, y: 470 }, { x: 360, y: 660 }), RX = at(150, 165);
    const tray = foods.map((q, i) => ({ q, x: at(640 + (i - (foods.length - 1) / 2) * 165, foods.length > 4 ? [140, 360, 580, 250, 470][i] : [230, 490, 230, 490][i]), y: at(650, i < Math.ceil(foods.length / 2) ? 960 : 1130), wob: 0, hop: 0 }));
    const NOTE = at({ x: 640, y: 120, s: 104 }, { x: 360, y: 230, s: 100 }), HOST = at([1100, 560], [628, 850]), ME = at([165, 330], [120, 430]);
    const need = [15, 20, 26][g.level]; // 要搅多少弧度
    let at1 = 0, fly = [], soup = '#cfeaf2', goal = soup, from = soup, soupK = 1, st = 'add', turned = 0, ang = 0.6, last = null, wrong = 0, slow = 0, endT = 0, splash = 0, bowls = 0;
    const next = () => list[at1];
    return {
      hello: 'soup.hello', hint: () => st === 'add' ? 'soup.hint' : 'soup.stirHint', busy: () => endT > 0,
      down(x, y) {
        if (st === 'stir') { last = [x, y]; return; }
        if (st !== 'add' || at1 >= len) return;
        const c = tray.map(q => [dist(x, y, q.x, q.y), q]).sort((a, b) => a[0] - b[0])[0]; if (c[0] > 92) { sfx('pop'); return; }
        const q = c[1];
        if (q.q !== next() && ++wrong < 4) { q.wob = 1; g.miss(); sfx('oops'); g.say('soup.other'); return; }
        const r = tray.find(k => k.q === next()); wrong = 0; r.hop = 1; fly.push({ q: r.q, x: r.x, y: r.y, t: 0 }); at1++; sfx('whoosh');
      },
      move(x, y) {
        if (st !== 'stir' || !last) return;
        const a = Math.atan2((y - POT.y) * 2, x - POT.x), b = Math.atan2((last[1] - POT.y) * 2, last[0] - POT.x); let d = a - b; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
        d = clamp(d, -0.8, 0.8); ang += d; turned += Math.abs(d) + Math.hypot(x - last[0], y - last[1]) / 700; last = [x, y]; g.wake(); // 不会画圈，来回划也算
      },
      up() { last = null; },
      tick(dt) {
        splash = Math.max(0, splash - dt * 2); soupK = Math.min(1, soupK + dt * 0.9); soup = mix(from, goal, CP.util.ease(soupK)); // 记进度再算颜色：每帧在上一帧的颜色上挪一点，取整后会停在半路
        for (const q of tray) { q.wob = Math.max(0, q.wob - dt * 1.6); q.hop = Math.max(0, q.hop - dt * 2); }
        for (const f of fly) if ((f.t += dt) > 0.7 && !f.in) {
          f.in = true; splash = 1; from = soup; goal = f.q.color; soupK = 0; sfx('splash'); CP.audio.note(Math.min(7, at1)); burst(POT.x, POT.y - 20, f.q.color, 14);
          if (fly.filter(k => k.in).length === len) { st = 'stir'; g.say('soup.stir'); g.wake(); } else { if (fly.length % 2) g.say('soup.good'); g.turn(); }
        }
        if (st === 'stir') {
          slow += dt; if (slow > 22) turned += dt * 3; // 太久没搅好，勺子自己转
          const step = Math.floor(turned / 3); if (step !== bowls) { bowls = step; sfx('pop'); splash = 0.5; }
          if (turned >= need) { st = 'done'; endT = 0.01; sfx('star'); burst(POT.x, POT.y - 60, '#ffe27a', 24); }
        }
        if (endT && !g.over) { endT += dt; if (endT > 1.4) g.finish('soup.end'); }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'rain'); const t = g.t, done = st === 'done';
        // 菜谱
        const w = len * NOTE.s + 40; rr(ctx, NOTE.x - w / 2, NOTE.y - 62, w, 124, 26); blob(ctx, '#fffaf0', 6);
        list.forEach((q, i) => {
          const x = NOTE.x + (i - (len - 1) / 2) * NOTE.s, on = i === at1 && st === 'add';
          if (on) { ctx.fillStyle = `rgba(255,214,90,${0.65 + Math.sin(t * 5) * 0.25})`; ctx.beginPath(); ctx.arc(x, NOTE.y, 48, 0, TAU); ctx.fill(); }
          ctx.save(); ctx.translate(x, NOTE.y); const s = on ? 0.98 : 0.85; ctx.scale(s, s); ctx.globalAlpha = i < at1 ? 0.35 : 1; q.draw(ctx); ctx.restore();
          if (i < at1) { ctx.strokeStyle = '#35b57c'; ctx.lineWidth = 11; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - 20, NOTE.y); ctx.lineTo(x - 5, NOTE.y + 16); ctx.lineTo(x + 22, NOTE.y - 16); ctx.stroke(); }
        });
        CP.art.resident(ctx, 'rain', HOST[0], HOST[1] - (done ? hop(t) : 0), 0.85, { happy: at1 > 0, wave: done, talk: CP.speaking === 'rain' });
        pilot(ctx, ME[0], ME[1] + Math.sin(t * 2.2) * 6, 0.7, { mode: 'robot', happy: at1 > 0 });
        // 火和锅
        for (let i = -2; i <= 2; i++) { const h = 34 + Math.sin(t * 9 + i * 2) * 8; ctx.beginPath(); ctx.moveTo(POT.x + i * 44 - 20, POT.y + 142); ctx.quadraticCurveTo(POT.x + i * 44 - 14, POT.y + 142 - h, POT.x + i * 44, POT.y + 136 - h * 1.4); ctx.quadraticCurveTo(POT.x + i * 44 + 16, POT.y + 142 - h, POT.x + i * 44 + 20, POT.y + 142); ctx.closePath(); ctx.fillStyle = i % 2 ? '#ffd24d' : '#ff9a45'; ctx.fill(); }
        for (const m of [-1, 1]) { ctx.beginPath(); ctx.arc(POT.x + m * (RX + 14), POT.y + 34, 20, 0, TAU); ctx.lineWidth = 19; ctx.strokeStyle = '#5b4a42'; ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = '#7a90a8'; ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(POT.x - RX, POT.y); ctx.bezierCurveTo(POT.x - RX, POT.y + 160, POT.x + RX, POT.y + 160, POT.x + RX, POT.y); ctx.closePath(); blob(ctx, '#7a90a8', 7); face(ctx, POT.x, POT.y + 74, 1.5, at1 > 0);
        oval(ctx, POT.x, POT.y, RX, 46, '#93a8bd', 7); oval(ctx, POT.x, POT.y + 2, RX - 18, 35, soup, 4);
        ctx.save(); ctx.beginPath(); ctx.ellipse(POT.x, POT.y + 2, RX - 18, 35, 0, 0, TAU); ctx.clip();
        fly.filter(k => k.in).forEach((k, i) => { const a = ang * 0.8 + i * 1.9, r = 40 + i % 3 * 28; ctx.save(); ctx.translate(POT.x + Math.cos(a) * r, POT.y + 2 + Math.sin(a) * r * 0.26 + Math.sin(t * 3 + i) * 2); ctx.scale(0.42, 0.42); k.q.draw(ctx); ctx.restore(); });
        ctx.restore();
        if (at1 > 1) for (let i = 0; i < 3; i++) { const k = (t * 0.45 + i / 3) % 1; ctx.globalAlpha = (1 - k) * 0.7; ctx.strokeStyle = '#fff'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); const x = POT.x + (i - 1) * 60, y = POT.y - 40 - k * 80; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 18, y - 18, x, y - 36); ctx.stroke(); ctx.globalAlpha = 1; }
        if (st !== 'add') { // 大勺子
          const x = POT.x + Math.cos(ang) * (RX - 60), y = POT.y + Math.sin(ang) * 20; ctx.lineCap = 'round';
          for (const [w, c] of [[24, '#5b4a42'], [13, '#d9a066']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 50, y - 170); ctx.stroke(); }
          if (st === 'stir') { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(POT.x, POT.y + 66, 120, Math.PI * 0.8, Math.PI * 0.2, true); ctx.stroke(); ctx.strokeStyle = '#ffc93c'; ctx.beginPath(); ctx.arc(POT.x, POT.y + 66, 120, Math.PI * 0.8, Math.PI * (0.8 - 0.6 * clamp(turned / need, 0, 1)), true); ctx.stroke(); }
        }
        for (const f of fly) if (!f.in) { const k = clamp(f.t / 0.7, 0, 1); ctx.save(); ctx.translate(f.x + (POT.x - f.x) * k, f.y + (POT.y - 10 - f.y) * k - Math.sin(k * Math.PI) * 190); ctx.rotate(k * 5); f.q.draw(ctx); ctx.restore(); }
        if (st === 'add') for (const q of tray) {
          oval(ctx, q.x, q.y + 26, 68, 24, '#e6b06a', 5); ctx.save(); ctx.translate(q.x + Math.sin(q.wob * 24) * q.wob * 10, q.y - 8 - Math.sin(q.hop * Math.PI) * 30); ctx.scale(1.15, 1.15); q.q.draw(ctx); ctx.restore();
        }
        if (done) for (let i = 0; i < 3; i++) { // 盛好的三碗
          const x = CP.W / 2 + (i - 1) * 170, y = at(650, 1040), k = clamp(endT * 2 - i * 0.4, 0, 1); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.beginPath(); ctx.moveTo(-58, -14); ctx.quadraticCurveTo(-46, 44, 0, 44); ctx.quadraticCurveTo(46, 44, 58, -14); ctx.closePath(); blob(ctx, ['#ff9a8a', '#8fd0b5', '#8fbdf0'][i], 5); oval(ctx, 0, -14, 58, 16, soup, 5); ctx.restore();
        }
      },
      hand(ctx, p) {
        if (st === 'add') { const r = tray.find(k => k.q === next()); if (r) handTap(ctx, r.x, r.y, p); }
        else if (st === 'stir') CP.art.hand(ctx, POT.x + Math.cos(p * 3) * 90, POT.y + Math.sin(p * 3) * 34, { press: true });
      }
    };
  });
})();
