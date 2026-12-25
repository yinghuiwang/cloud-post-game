// 萝卜岛 · 播种：直升机来回飞，看准小土坑，点一下撒种子；种好以后小鸟来做客，点一点，送它一颗
(function () {
  'use strict';
  const CP = window.CP, { play, say, at, blob, pilot, dots, handTap, hop, clamp, sfx, burst, TAU } = CP.kit;
  const R = (...a) => say('rain', ...a);
  play('rain', 'seed', {
    tall: true,
    lines: {
      'seed.hello': R('春天来啦！飞到小土坑上面，点一下，撒种子！', '来种萝卜吧！看准小土坑，点一下！'),
      'seed.hint': R('飞到土坑上面的时候，点一下！', '还有小土坑空着呢！'),
      'seed.good': R('种下去啦！', '咕噜，滚进去啦！', '小芽芽，快快长！'),
      'seed.side': R('哎呀，滚到旁边啦！再来一颗！', '没关系，小鸟说它喜欢吃！'),
      'seed.bird': R('咦，小鸟也想尝一尝！点点它，送它一颗种子！'),
      'seed.birdHint': R('点一点小鸟，请它吃种子！'),
      'seed.end': R('全都种好啦！哇，小芽冒出来啦！')
    }
  }, g => {
    const n = 6 + g.level, GUESTS = 6 + g.level * 2, SKY = at(210, 340), speed = [0.62, 0.78, 0.95][g.level], X0 = at(230, 90), X1 = at(1080, 630);
    const holes = Array.from({ length: n }, (_, i) => ({ x: X0 + (X1 - X0) * (i + 0.5) / n, y: at(i % 2 ? 625 : 560, i % 2 ? 1120 : 930), k: 0, st: 0 })); // st 0 空、1 种下
    const heli = { x: X0, dir: 1, tilt: 0 }, seeds = [], HOST = at([1185, 660], [600, 850]);
    let missed = 0, count = 0, cd = 0, talk = 0, bird = 0, bx = 0, guests = null, fed = 0, call = 0; // guests：来做客的小鸟，播完种才有
    const empty = x => holes.filter(h => !h.st && !h.to).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    function feed(b) { b.st = 'eat'; b.t = 0; fed++; CP.audio.note(fed % 8); sfx('good'); burst(b.x, b.y - 30, '#ffd84d', 12); if (fed < GUESTS) g.turn(); }
    function invite() { // 落到一棵没有小鸟的小芽旁边
      const h = CP.util.pick(holes.filter(h => !guests.some(b => b.h === h))); guests.push({ h, x: h.x + 10, y: h.y - 70, sy: -120, st: 'come', t: 0, wait: 0 });
    }
    return {
      hello: 'seed.hello', hint: () => guests ? 'seed.birdHint' : 'seed.hint', busy: () => !guests && count === n,
      down(x, y) {
        if (guests) { // 点小鸟
          const b = guests.map(b => [Math.hypot(x - b.x, y - b.y + 20), b]).filter(q => q[1].st === 'sit').sort((a, c) => a[0] - c[0])[0];
          if (b && b[0] < 105) feed(b[1]); else sfx('pop'); return;
        }
        if (cd > 0 || g.over || !empty(0)) return;
        cd = 0.9; sfx('drop');
        const h = empty(heli.x), d = Math.abs(h.x - heli.x), ok = d < 34 + missed * 20;
        if (ok) h.to = true;
        seeds.push({ x: heli.x, y: SKY + 60, x0: heli.x, x1: ok ? h.x : heli.x, y1: ok ? h.y : at(600, 1030), t: 0, h: ok ? h : null });
      },
      tick(dt) {
        cd -= dt; talk -= dt; bird = Math.max(0, bird - dt);
        const v = (X1 - X0) / 5.2 * speed * (g.over ? 0.3 : 1);
        heli.x += heli.dir * v * dt; if (heli.x > X1) heli.dir = -1; if (heli.x < X0) heli.dir = 1;
        heli.tilt += (heli.dir * 0.09 - heli.tilt) * Math.min(1, dt * 4);
        for (const s of seeds) {
          s.t += dt; const k = clamp(s.t / 0.75, 0, 1); s.x = s.x0 + (s.x1 - s.x0) * k; s.y = SKY + 60 + (s.y1 - SKY - 60) * k * k;
          if (k < 1) continue; s.dead = true;
          if (s.h) {
            s.h.st = 1; missed = 0; count++; CP.audio.note((count - 1) % 8); burst(s.h.x, s.h.y - 10, '#a9744f', 12);
            if (count < n) { if (talk <= 0) { talk = 3; g.say('seed.good'); } g.turn(); }
          } else { missed++; g.miss(); sfx('pop'); bird = 1.6; bx = s.x; if (talk <= 0) { talk = 3; g.say('seed.side'); } }
        }
        for (let i = seeds.length; i--;) if (seeds[i].dead) seeds.splice(i, 1);
        if (count === n && !guests && holes.every(h => h.k >= 1)) { guests = []; g.say('seed.bird'); }
        if (guests && !g.over) {
          call -= dt; if (call <= 0 && guests.length < 2 && fed + guests.filter(b => b.st !== 'eat').length < GUESTS) { call = 0.7; invite(); }
          for (const b of guests) {
            b.t += dt; if (b.st === 'come' && b.t > 0.7) { b.st = 'sit'; sfx('pop'); }
            if (b.st === 'sit' && (b.wait += dt) > 7) feed(b); // 没点到，种子也会自己蹦过去
            if (b.st === 'eat' && b.t > 1.5) b.gone = true;
          }
          guests = guests.filter(b => !b.gone); if (fed >= GUESTS && !guests.length) g.finish('seed.end');
        }
        for (const h of holes) if (h.st) h.k = Math.min(1, h.k + dt * 0.8);
      },
      draw(ctx) {
        CP.art.ground(ctx, 'rain'); const next = empty(heli.x);
        if (!g.over && next && !guests) { // 飞机正下方的指示光
          const near = Math.abs(next.x - heli.x) < 34 + missed * 20; ctx.fillStyle = near ? 'rgba(255,240,140,.5)' : 'rgba(255,255,255,.22)';
          ctx.beginPath(); ctx.moveTo(heli.x - 14, SKY + 60); ctx.lineTo(heli.x + 14, SKY + 60); ctx.lineTo(heli.x + 46, at(640, 1140)); ctx.lineTo(heli.x - 46, at(640, 1140)); ctx.fill();
        }
        CP.art.resident(ctx, 'rain', HOST[0], HOST[1] - (g.over ? hop(g.t) : 0), 0.85, { happy: count > 0, wave: g.over });
        for (const h of holes) {
          ctx.save(); ctx.translate(h.x, h.y);
          ctx.beginPath(); ctx.ellipse(0, 6, 54, 20, 0, 0, TAU); blob(ctx, '#a9744f', 5); ctx.beginPath(); ctx.ellipse(0, 3, 34, 11, 0, 0, TAU); ctx.fillStyle = h.st ? '#8f5f3f' : '#6b442d'; ctx.fill();
          if (h.k > 0) { // 小芽
            const s = h.k * (1 + Math.sin(g.t * 3 + h.x) * 0.04) * (g.over ? 1.35 : 1); ctx.scale(s, s); ctx.rotate(Math.sin(g.t * 2 + h.x) * 0.08);
            ctx.strokeStyle = '#4e9a55'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -36); ctx.stroke();
            for (const m of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -34); ctx.quadraticCurveTo(m * 12, -66, m * 42, -58); ctx.quadraticCurveTo(m * 34, -30, 0, -34); ctx.closePath(); blob(ctx, '#7ccf72', 5); }
          }
          ctx.restore();
        }
        if (bird > 0) CP.art.bird(ctx, bx, at(560, 980) - Math.abs(Math.sin(bird * 5)) * 26 - (1 - Math.min(1, bird)) * 160, 0.8, { flap: CP.time * 3, happy: true });
        for (const b of guests || []) {
          const k = b.st === 'come' ? CP.util.ease(clamp(b.t / 0.7, 0, 1)) : 1, up = b.st === 'eat' ? Math.max(0, b.t - 0.7) : 0;
          CP.art.bird(ctx, b.x + (1 - k) * 220 - up * 260, b.y - (1 - k) * 380 - up * up * 900 - (b.st === 'eat' && !up ? hop(b.t * 2) : 0), 1.05, { flap: b.st === 'sit' ? 0 : CP.time * 3, happy: b.st === 'eat' });
          if (b.st === 'sit') { const y = b.y - 86 + Math.sin(g.t * 4) * 4; ctx.beginPath(); ctx.arc(b.x + 38, y, 30, 0, TAU); blob(ctx, '#fff', 5); ctx.beginPath(); ctx.ellipse(b.x + 38, y, 9, 14, 0.4, 0, TAU); blob(ctx, '#ffcf6b', 4); }
        }
        for (const s of seeds) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.t * 5); ctx.beginPath(); ctx.ellipse(0, 0, 13, 19, 0, 0, TAU); blob(ctx, '#ffcf6b', 5); ctx.restore(); }
        pilot(ctx, heli.x, SKY + Math.sin(g.t * 2.4) * 6, 0.8, { mode: 'heli', tilt: heli.tilt, happy: g.over || cd > 0 });
        dots(ctx, guests ? fed : count, guests ? GUESTS : n, guests ? '#ffcf6b' : '#7ccf72');
      },
      hand(ctx, p) { if (guests) { const b = guests.find(b => b.st === 'sit'); if (b) handTap(ctx, b.x, b.y, p); return; } const h = empty(heli.x); if (h && Math.abs(h.x - heli.x) < 30 + missed * 20) handTap(ctx, h.x, h.y - 60, p); }
    };
  });
})();
