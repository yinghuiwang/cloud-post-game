// 小游戏的外壳：创建玩法、转发触摸、完成后去庆祝，并悄悄调难度。依赖 minigames、missions、scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const { state, MISSIONS, homeHit, click } = CP.flow;

  let g = null;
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
      let done = false;
      g = CP.minigames[id].create({
        level: save.skill[id] || 0, times: (MISSIONS[id] ? save.medals : save.stickers)[id] || 0, two: state.two,
        say: (t, who = 'hero') => CP.audio.say(t, { who }),
        done(r) {
          if (done || CP.sceneName !== 'game') return;
          done = true;
          if (!state.two) adapt(id, !!(r && r.smooth));
          CP.go('party', { id });
        },
      });
    },
    update(dt) { if (g.update) g.update(dt); },
    draw(ctx) { g.draw(ctx); CP.art.icon(ctx, 'home', W - 65, 62, 42); },
    down(x, y) { if (homeHit(x, y)) return click('map'); if (g.down) g.down(x, y); },
    move(x, y) { if (g.move) g.move(x, y); },
    up(x, y) { if (g.up) g.up(x, y); },
  };
})();
