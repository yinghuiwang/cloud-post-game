// 小游戏的外壳：创建玩法、转发触摸、完成后去庆祝，并悄悄调难度。依赖 minigames、missions、scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const { state, MISSIONS, homeHit, click } = CP.flow;

  let g = null;
  // 每做完一步（进度点多亮一颗）就得一颗星星，飞到右上角；整局没有进度点的玩法，做完时一次给 3 颗。星星在庆祝时进罐子
  let step = { n: 0, got: 0, fly: [] };
  function award(k, x, y) { state.haul += k; step.got += k; for (let i = 0; i < k; i++) step.fly.push({ x: x + i * 30, y, t: -i * 0.12 }); CP.audio.sfx('star'); }
  let W;
  CP.onStage(() => { W = CP.W; });
  // 悄悄调难度：连续两次很顺才升，连续两次不顺就降
  function adapt(id, smooth) {
    const s = U.clamp((save.streak[id] || 0), -2, 2), n = smooth ? Math.max(0, s) + 1 : Math.min(0, s) - 1;
    const lv = save.skill[id] || 0;
    if (Math.abs(n) >= 2) { save.skill[id] = U.clamp(lv + Math.sign(n), 0, 2); save.streak[id] = 0; }
    else save.streak[id] = n;
  }
  scenes.game = {
    enter({ id }) {
      this.airborne = !!MISSIONS[id]?.airborne;
      CP.audio.stopSay();
      CP.audio.music(MISSIONS[id] ? MISSIONS[id].music : id === 'stars' ? 'night' : 'play');
      let done = false; step = { n: 0, got: 0, fly: [] }; state.haul = state.haul || 0;
      g = CP.minigames[id].create({
        level: save.skill[id] || 0, times: (MISSIONS[id] ? save.medals : save.stickers)[id] || 0, two: state.two,
        say: (t, who = 'hero') => CP.audio.say(t, { who }),
        done(r) {
          if (done || CP.sceneName !== 'game') return;
          done = true; if (!step.got) award(3, W / 2, CP.H / 2);
          if (!state.two) adapt(id, !!(r && r.smooth));
          CP.go('party', { id });
        },
      });
    },
    update(dt) {
      if (g.update) g.update(dt);
      const p = CP.kit.progress(), n = p.t >= CP.time - 0.5 ? p.n : step.n; // 这一帧没画进度点就不动
      if (n > step.n) award(n - step.n, 52 + (n - 1) * 50, 50);
      step.n = n; // 换了一段、进度点从头数，也跟着从头
      for (const s of step.fly) s.t += dt * 1.6; step.fly = step.fly.filter(s => s.t < 1);
    },
    draw(ctx) {
      g.draw(ctx); CP.art.icon(ctx, 'home', W - 65, 62, 42);
      const tx = W - 62, ty = 142;
      if (step.got) { CP.art.star(ctx, tx, ty, 22, { glow: true }); if (step.got > 1) { ctx.save(); ctx.font = '800 26px ' + CP.kit.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.strokeText(step.got, tx, ty + 38); ctx.fillStyle = '#c9703a'; ctx.fillText(step.got, tx, ty + 38); ctx.restore(); } }
      for (const s of step.fly) if (s.t > 0) { const k = U.ease(s.t); CP.art.star(ctx, U.lerp(s.x, tx, k), U.lerp(s.y, ty, k) - Math.sin(k * Math.PI) * 70, 20 + Math.sin(k * Math.PI) * 14, { glow: true }); }
    },
    down(x, y) { if (homeHit(x, y)) return click('map'); if (g.down) g.down(x, y); },
    move(x, y) { if (g.move) g.move(x, y); },
    up(x, y) { if (g.up) g.up(x, y); },
  };
})();
