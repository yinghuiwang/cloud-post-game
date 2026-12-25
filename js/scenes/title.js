// 标题：主角和三位伙伴飞进来，点一下出发，点伙伴就换主角。依赖 scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const { at, readyHero, loadVoice, HEROES, mates, setHero, tint, hero, buddy, text, tapHand, hit, click } = CP.flow;

  let titleT = 0, warmed = false;
  // 当前主角先准备好，其余分批，不卡开场
  function warmUp() {
    if (warmed) return;
    warmed = true;
    CP.hero.warm(save.hero);
    HEROES.filter(k => k !== save.hero).forEach((k, i) => setTimeout(() => CP.hero.warm(k), 500 + i * 450));
    [save.hero, ...mates()].forEach(loadVoice); readyHero();
  }
  let W, WING, STAR; // WING：三位伙伴；STAR：主角 [x, y, 大小]
  CP.onStage(() => {
    W = CP.W;
    WING = at([[215, 330, 0.62], [1085, 300, 0.62], [1010, 545, 0.52]], [[165, 370, 0.6], [560, 400, 0.6], [545, 935, 0.56]]);
    STAR = at([640, 375, 1.35], [355, 680, 1.5]);
  });
  let wing = [], picked = 0; // 标题页的三位伙伴，点谁谁当主角；picked 是点中后过了多久
  scenes.title = {
    enter() {
      titleT = 0; picked = 0; warmUp(); CP.audio.music('title');
      const rest = HEROES.filter(k => k !== save.hero), at = Math.floor(Math.random() * rest.length); // 每次来的伙伴不一样
      wing = rest.slice(at).concat(rest.slice(0, at)).slice(0, 3);
    },
    update(dt) { titleT += dt; if (picked && (picked += dt) > 1.9) this.leave(); },
    leave() { picked = 0; click('map', { hello: true }); },
    draw(ctx) {
      CP.art.sky(ctx, 'title', CP.time * 40);
      wing.forEach((id, i) => { // 伙伴们一架架飞进来
        const [x, y, s] = WING[i], k = 1 - U.ease((titleT - 0.9 - i * 0.35) / 1.1);
        buddy(ctx, id, x + (i ? 1 : -1) * k * (480 + CP.view.mx) + Math.sin(CP.time * 0.9 + i * 2) * 16, y + Math.sin(CP.time * 1.7 + i * 2) * 12, s, { mode: 'heli', happy: true });
      });
      hero(ctx, STAR[0] + Math.sin(CP.time * 0.8) * 24, STAR[1] + Math.sin(CP.time * 2) * 12, STAR[2], { morph: picked ? U.clamp((picked - 0.1) / 1, 0, 1) : 0, happy: true, tilt: picked ? 0 : Math.sin(CP.time * 0.8) * 0.05 });
      text(ctx, '天空有多大', W / 2, at(110, 170), at(104, 118));
      CP.art.icon(ctx, 'play', W / 2, at(612, 1110), at(76, 92) + Math.sin(CP.time * 4) * 5);
      if (titleT > 5 && !picked) { // 小手轮流指：出发、换一位主角
        const i = Math.floor((titleT - 5) / 3) % 4;
        if (i % 2 && wing[i >> 1]) tapHand(ctx, WING[i >> 1][0] + 30, WING[i >> 1][1] + 25); else tapHand(ctx, W / 2 + 30, at(637, 1140));
      }
    },
    down(x, y) {
      const i = picked || titleT < 1 ? -1 : WING.findIndex(([a, b, s], k) => wing[k] && hit(x, y, a, b, 190 * s));
      if (i < 0) return this.leave();
      const old = save.hero;
      setHero(wing[i]); loadVoice(save.hero); wing[i] = old; picked = 0.01;
      CP.audio.sfx('transform'); CP.fx.burst(WING[i][0], WING[i][1], tint(), 18); CP.fx.burst(STAR[0], STAR[1], tint(), 26);
    },
  };
})();
