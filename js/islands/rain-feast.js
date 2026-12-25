// 萝卜岛的第二种玩法：客人来吃饭。来了几位客人，就拔几根萝卜；去过以后，隔一次换成它
(function () {
  'use strict';
  const CP = window.CP, { play, say, at, carrot, blob, rr, face, pilot, arm, handTap, hop, near, clamp, dist, sfx, burst, TAU } = CP.kit;
  const R = say;

  // 客人来吃饭：来了几位客人，就拔几根萝卜。一开始萝卜直接飞进盘子；难一点时先放进筐里，自己数够了再摇铃
  play('rain', 'feast', {
    tall: true,
    lines: {
      'feast.hello': R('rain', '客人来吃饭啦！一位客人，一根萝卜！'),
      'feast.hint': R('rain', '看看哪位客人的盘子，还是空空的？', '一位客人，一根萝卜。点一点，拔出来！'),
      'feast.bell': R('rain', '够了吗？摇一摇铃铛，开饭啦！'),
      'feast.more': R('rain', '咦，还有盘子是空的。再拔一根吧！'),
      'feast.right': R('rain', '一人一根，刚刚好！'),
      'feast.spare': R('rain', '多出来的归我啦！嘎吱嘎吱，真脆！'),
      'feast.end': R('rain', '大家都吃得饱饱的！谢谢你，小队长！'),
      ...Object.fromEntries(['一根', '两根', '三根', '四根', '五根', '六根', '七根'].map((t, i) => ['feast.n' + (i + 1), R('rain', t + '萝卜！')]))
    }
  }, g => {
    const m = [3, 3, 4][g.level] + (Math.random() < 0.5 ? 1 : 0), own = g.level > 0, n = m + 2;
    const SP = at(150, 132), HOST = at([1165, 665], [630, 1235]); // 座位间距、小兔子的位置
    const guests = CP.util.shuffle(['shells', 'hoist', 'stars', 'bridge', 'boss']).slice(0, m).map((id, i) => ({ id, x: CP.W / 2 + (i - (m - 1) / 2) * SP, full: 0 }));
    const gap = 760 / n, top = Math.ceil(n / 2), BX = at(135, 112), BY = at(645, 1215), TX = at(135, 150), TY = at(455, 480), BELL = at([1165, 345], [590, 470]), DISH = at(398, 800);
    const veg = Array.from({ length: n }, (_, i) => ({ ...(CP.tall ? i < top ? { x: 360 + (i - (top - 1) / 2) * 160, y: 985 } : { x: 370 + (i - top - (n - top - 1) / 2) * 140, y: 1125 } : { x: 270 + gap * (i + 0.5), y: i % 2 ? 612 : 588 }), size: 0.85, st: 'ripe', tm: 0, lift: 0 }));
    let up = null, picked = 0, asked = false, serving = false, ring = 9, spare = 0, wait = 0, endT = 0, morph = 0;
    const direct = () => !own || asked; // 直接送进盘子
    const crown = c => ({ x: c.x, y: c.y - (60 + c.lift * 70) * c.size });
    const seat = i => ({ x: guests[i].x, y: DISH - 14 });
    const inBasket = () => veg.filter(c => c.st === 'basket');
    const nextSeat = () => guests.findIndex(q => !q.on);
    function fly(c, to, st) { Object.assign(c, { st: 'fly', tm: 0, fx: c.px, fy: c.py, to, then: st }); }
    function toDish(c) { const i = nextSeat(); guests[i].on = true; c.seat = i; fly(c, seat(i), 'dish'); }
    function pluck(c) {
      const p = crown(c); c.px = p.x; c.py = p.y; up = null; picked++;
      sfx('pop'); burst(c.x, c.y - 30, '#a9744f', 12);
      if (direct()) toDish(c); else fly(c, { x: BX - 50 + inBasket().length * 20, y: BY - 40 }, 'basket');
      g.say('feast.n' + (asked ? guests.filter(q => q.on).length : picked));
      if (picked < m) g.turn();
    }
    function bell() {
      ring = 0; sfx('star'); CP.audio.note(4);
      if (serving || asked || up || veg.some(c => c.st === 'fly')) return;
      const got = inBasket();
      if (!got.length) { g.say('feast.hint'); return; }
      serving = true; wait = 0;
      if (got.length !== m) { g.miss(); g.miss(); } // 数得不准就先不加难
    }
    return {
      hello: 'feast.hello',
      hint: () => own && !asked && picked >= m ? 'feast.bell' : 'feast.hint',
      busy: () => !!up || serving || endT > 0,
      down(x, y) {
        if (dist(x, y, ...BELL) < 85 && own) return bell();
        if (up || serving || endT || nextSeat() < 0) { sfx('tap'); return; }
        const c = near(veg.filter(c => c.st === 'ripe').map(c => ({ x: c.x, y: c.y - 55, c })), x, y, 95);
        const q = guests.find(q => dist(x, y, q.x, DISH - 60) < 70);
        if (c) { up = c.c; c.c.st = 'up'; c.c.tm = 0; sfx('hoist'); }
        else if (q) { q.hopT = 0.6; sfx('pop'); }
        else { sfx('tap'); burst(x, y, '#ffffff', 5); }
      },
      tick(dt) {
        ring += dt;
        const busy = g.over || up || veg.some(c => c.st === 'fly');
        if (busy && morph === 0) sfx('transform');
        morph = clamp(morph + (busy ? dt : -dt) * 2.4, 0, 1);
        for (const q of guests) q.hopT = Math.max(0, (q.hopT || 0) - dt);
        if (up) { up.tm += dt; up.lift = clamp((up.tm - 0.25) / 0.45, 0, 1); if (up.lift >= 1) pluck(up); }
        for (const c of veg) if (c.st === 'fly' && (c.tm += dt) > 0.7) {
          c.st = c.then; c.px = c.to.x; c.py = c.to.y;
          if (c.st === 'dish') { guests[c.seat].full = 1; guests[c.seat].hopT = 0.6; sfx('good'); burst(c.px, c.py, '#ffd84d', 8); }
          else if (c.st === 'spare') { spare++; sfx('pop'); burst(c.px, c.py, '#ffb13b', 8); }
          else sfx('drop');
        }
        // 上菜：一根一根送到盘子里，多出来的归小兔子
        if (serving && (wait -= dt) <= 0) {
          const c = inBasket()[0]; wait = 0.45;
          if (c && nextSeat() >= 0) toDish(c);
          else if (c) fly(c, { x: HOST[0], y: HOST[1] - 105 }, 'spare');
          else if (!veg.some(q => q.st === 'fly')) { serving = false; if (nextSeat() >= 0) { asked = true; sfx('pop'); g.say('feast.more'); } }
        }
        // 全都拔完了还没摇铃，铃铛自己响
        if (own && !asked && !serving && !up && picked === n && inBasket().length === n && ring > 4) bell();
        if (!serving && guests.every(q => q.full) && !g.over) {
          if (!endT) g.say(spare ? 'feast.spare' : 'feast.right');
          endT += dt; if (endT > 2.6) g.finish('feast.end');
        }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'rain');
        for (const [i, q] of guests.entries()) CP.art.resident(ctx, q.id, q.x, DISH - 6 - (g.over ? hop(g.t + i) : Math.sin(q.hopT / 0.6 * Math.PI) * 26), 0.6, { happy: !!q.full, wave: !q.full && Math.sin(g.t * 1.3 + i * 2) > 0.4, talk: CP.speaking === q.id });
        // 长桌和盘子：空盘子一眼就能看见
        const w = m * SP + 30, mid = CP.W / 2, ty = DISH - 398;
        for (const k of [-1, 1]) { rr(ctx, mid + k * (w / 2 - 34) - 10, 410 + ty, 20, 66, 6); blob(ctx, '#a9744f', 5); }
        rr(ctx, mid - w / 2, 388 + ty, w, 40, 16); blob(ctx, '#fff3d6', 5);
        ctx.fillStyle = '#8fd0b5'; for (let x = mid - w / 2 + 18; x < mid + w / 2 - 22; x += 34) { ctx.beginPath(); ctx.arc(x + 8, 417 + ty, 6, 0, TAU); ctx.fill(); }
        for (const q of guests) {
          ctx.beginPath(); ctx.ellipse(q.x, DISH, 46, 12, 0, 0, TAU); blob(ctx, '#ffffff', 4);
          if (!q.full && !g.over) { ctx.save(); ctx.setLineDash([8, 8]); ctx.strokeStyle = '#ff9a45'; ctx.lineWidth = 4; ctx.globalAlpha = 0.6 + Math.sin(g.t * 4) * 0.3; ctx.beginPath(); ctx.ellipse(q.x, DISH - 1, 32, 7, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
        }
        const lying = (c, x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.rotate(-1.35); ctx.translate(0, -18 * s); carrot(ctx, g.t, 1, s, false); ctx.restore(); };
        for (const c of veg) if (c.st === 'dish') lying(c, c.px - 8, c.py + 2, 0.4);
        CP.art.resident(ctx, 'rain', HOST[0], HOST[1] - (g.over ? hop(g.t) : 0), 0.95, { happy: spare > 0 || g.over, wave: g.over, talk: CP.speaking === 'rain' });
        if (own) { // 开饭铃
          const [x, y] = BELL, glow = !asked && !serving && picked >= 1, a = ring < 1.4 ? Math.sin(ring * 22) * 0.35 * (1 - ring / 1.4) : 0;
          if (glow) { ctx.fillStyle = `rgba(255,226,120,${0.45 + Math.sin(g.t * 4) * 0.2})`; ctx.beginPath(); ctx.arc(x, y, 74, 0, TAU); ctx.fill(); }
          ctx.save(); ctx.translate(x, y - 44); ctx.rotate(a);
          ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); blob(ctx, '#fff3d6', 5); ctx.beginPath(); ctx.arc(0, 84, 11, 0, TAU); blob(ctx, '#c98a3c', 5);
          ctx.beginPath(); ctx.moveTo(-46, 76); ctx.quadraticCurveTo(-30, 62, -30, 40); ctx.bezierCurveTo(-30, 0, 30, 0, 30, 40); ctx.quadraticCurveTo(30, 62, 46, 76); ctx.closePath(); blob(ctx, '#ffcf45', 6); face(ctx, 0, 44, 0.8, ring < 1.4);
          ctx.restore();
        }
        pilot(ctx, TX, TY + Math.sin(g.t * 2.4) * 5 * (1 - morph) - (g.over ? hop(g.t) : 0), 0.78, { morph, happy: picked > 0, noArm: !!up });
        for (const c of veg) {
          if (c.st === 'ripe' || c.st === 'up') {
            ctx.save(); ctx.beginPath(); ctx.rect(c.x - 130, 0, 260, c.y + 12); ctx.clip(); const p = crown(c);
            ctx.translate(p.x, p.y); ctx.rotate(Math.sin(g.t * (c === up ? 26 : 3) + c.x) * 0.05); carrot(ctx, g.t, 1, c.size, false); ctx.restore();
          }
          ctx.beginPath(); ctx.ellipse(c.x, c.y + 14, 56, 14, 0, 0, TAU); blob(ctx, c.st === 'ripe' || c.st === 'up' ? '#a9744f' : '#7d5238', 5);
        }
        ctx.beginPath(); ctx.ellipse(BX, BY - 22, 88, 20, 0, 0, TAU); blob(ctx, '#b57d45');
        inBasket().forEach((c, i) => { ctx.save(); ctx.translate(BX - 58 + i * 20, BY - 40); ctx.rotate((i % 2 ? 1 : -1) * 0.12); carrot(ctx, g.t, 1, 0.42, false); ctx.restore(); });
        ctx.beginPath(); ctx.moveTo(BX - 90, BY - 22); ctx.quadraticCurveTo(BX, BY + 4, BX + 90, BY - 22); ctx.lineTo(BX + 72, BY + 46); ctx.quadraticCurveTo(BX, BY + 62, BX - 72, BY + 46); ctx.closePath(); blob(ctx, '#e6b06a');
        if (up) { const p = crown(up), k = CP.util.ease(up.tm / 0.25), sx = TX + 50, sy = TY + 14; arm(ctx, sx, sy, sx + (p.x - sx) * k, sy + (p.y - 40 - sy) * k, k >= 1); }
        for (const c of veg) if (c.st === 'fly') { const k = CP.util.ease(c.tm / 0.7), x = c.fx + (c.to.x - c.fx) * k, y = c.fy + (c.to.y - c.fy) * k - Math.sin(k * Math.PI) * 90; ctx.save(); ctx.translate(x, y); ctx.rotate(-1.35 * k); carrot(ctx, g.t, 1, 0.85 - 0.45 * k, false); ctx.restore(); }
      },
      hand(ctx, p) {
        if (own && !asked && picked >= m) return handTap(ctx, ...BELL, p);
        const c = veg.find(c => c.st === 'ripe'); if (c && nextSeat() >= 0) handTap(ctx, c.x, c.y - 55, p);
      }
    };
  });
})();
