// 地图：五座小岛、两个推荐任务、机库小屋和一排按钮。依赖 scenes/common、scenes/parent（长按齿轮打开家长设置）
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const {
    state, at, TAU, L, talk, words, ISLANDS, IDS, MISSIONS, TEAMS, jobsOf, fewest, mates, stand, portrait, text, shape, missionFace,
    tapHand, hit, click, start,
  } = CP.flow;

  const T = words({
    wake: L('hero', '睡饱啦！小队长，我又有力气咯！'),
    pick: L('hero', '下一个包裹，送给谁呢？', '想去哪座小岛，点一点吧！', '嗯……这次飞去哪儿好呢？'),
    two: L('hero', '两个人一起玩，更好玩！大人和宝贝轮流来！'),
    one: L('hero', '好呀，小队长自己来！'),
  });
  const level = id => Math.min(3, save.stickers[id] || 0);
  const map = { idle: 0, gear: 0, said: 0, puffs: [], spots: [] };
  let W, H, SPOTS, ISLE, HOME, MB; // SPOTS：两个任务气泡；ISLE：小岛；HOME：机库小屋往下挪多少；MB：一排按钮
  CP.onStage(() => {
    W = CP.W; H = CP.H;
    ISLE = Object.fromEntries(IDS.map(k => [k, at([ISLANDS[k].x, ISLANDS[k].y], ISLANDS[k].tall)]));
    SPOTS = at([[443, 235], [862, 235]], [[185, 520], [530, 470]]);
    HOME = H - 720; MB = at([245, 370, 1065, 1195, 645], [255, 385, 520, 650, 1205]);
  });
  // 任务气泡：主角专长、一起出动；同类有好几个时推荐做得最少的
  const spotId = i => map.spots[i];
  const suggest = () => IDS.find(id => !save.stickers[id]) || IDS[Math.floor(CP.time / 5) % IDS.length];
  scenes.map = {
    enter(p) {
      Object.assign(map, { idle: 0, gear: 0, said: 0, puffs: [], spots: [fewest(jobsOf(save.hero)), fewest(TEAMS)] });
      CP.audio.music('map');
      talk(p.hello ? T.hello : p.wake ? T.wake : T.pick);
    },
    update(dt) {
      map.idle += dt;
      for (const c of map.puffs) c.t += dt;
      map.puffs = map.puffs.filter(c => c.t < 1.6);
      if (map.idle > 14 && map.said < 2) { map.said++; map.idle = 5; talk(T.pick); }
      if (map.gear && (map.gear += dt) > 1.5) { map.gear = 0; CP.flow.openParent(); }
    },
    draw(ctx) {
      CP.art.sky(ctx, 'map', CP.time * 12);
      const tip = suggest();
      for (const c of map.puffs) {
        ctx.save(); ctx.globalAlpha = Math.min(1, (1.6 - c.t) * 2);
        CP.art.cloud(ctx, c.x, c.y - c.t * 50, 0.5 * U.ease(c.t * 5), { face: true }); ctx.restore();
      }
      for (const id of IDS) {
        const i = ISLANDS[id], [ix, iy] = ISLE[id], y = iy + Math.sin(CP.time * 1.3 + ix) * 7;
        CP.art.island(ctx, id, ix, y, 1, { done: !!save.stickers[id], level: level(id), pulse: id === tip });
        text(ctx, i.name, ix, iy + 114, 30); // 字不跟着飘，看得清
      }
      SPOTS.forEach(([x, y0], i) => {
        const id = spotId(i);
        if (!id) return;
        const y = y0 + Math.sin(CP.time * 1.6 + i * 2) * 8;
        ctx.save(); ctx.strokeStyle = MISSIONS[id].color;
        shape(ctx, '#ffffffe8', 0, () => ctx.arc(x, y, 66, 0, TAU)); ctx.lineWidth = 7; ctx.stroke(); ctx.restore();
        missionFace(ctx, id, x, y, 0.96);
        text(ctx, MISSIONS[id].name, x, y0 + 90, 25, '#fff', MISSIONS[id].color);
      });
      // 机库小屋
      ctx.save(); ctx.lineJoin = 'round'; ctx.translate(0, HOME);
      shape(ctx, '#ff9f5c', 6, () => { ctx.moveTo(8, 696); ctx.lineTo(8, 570); ctx.quadraticCurveTo(12, 490, 95, 488); ctx.quadraticCurveTo(178, 490, 182, 570); ctx.lineTo(182, 696); ctx.closePath(); });
      shape(ctx, '#fff3d2', 5, () => { ctx.moveTo(24, 696); ctx.lineTo(24, 576); ctx.quadraticCurveTo(28, 510, 95, 508); ctx.quadraticCurveTo(162, 510, 166, 576); ctx.lineTo(166, 696); ctx.closePath(); });
      ctx.restore();
      CP.hero.pad(ctx, 95, 670 + HOME, 0.56, {});
      stand(ctx, save.hero, 95, 672 + HOME - Math.abs(Math.sin(CP.time * 1.5)) * 5, 0.5, { morph: 0, happy: true });
      mates().forEach((id, i, all) => portrait(ctx, id, 95 + (i - (all.length - 1) / 2) * 50, 486 + HOME, 24, { happy: true }));
      CP.art.icon(ctx, 'hat', MB[0], MB[4], 52);
      CP.art.icon(ctx, 'two', MB[1], MB[4], 52);
      if (state.two) { ctx.save(); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(MB[1], MB[4], 60, 0, TAU); ctx.stroke(); ctx.restore(); }
      CP.art.icon(ctx, 'album', MB[2], MB[4], 52);
      CP.art.icon(ctx, 'book', MB[3], MB[4], 52);
      CP.art.icon(ctx, 'gear', W - 65, 62, 38);
      if (map.gear) {
        ctx.save(); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.arc(W - 65, 62, 48, -TAU / 4, -TAU / 4 + TAU * map.gear / 1.5); ctx.stroke(); ctx.restore();
      }
      if (map.idle > 5) tapHand(ctx, ISLE[tip][0] + 20, ISLE[tip][1] + 20);
    },
    down(x, y) {
      map.idle = 0;
      if (hit(x, y, W - 65, 62, 55)) { map.gear = 0.01; return; }
      if (hit(x, y, MB[3], MB[4], 64)) return click('book');
      if (hit(x, y, MB[2], MB[4], 64)) return click('toys');
      if (hit(x, y, MB[0], MB[4], 62)) return click('paint');
      if (hit(x, y, MB[1], MB[4], 62)) { state.two = !state.two; CP.audio.sfx('good'); talk(state.two ? T.two : T.one); return; }
      if (x < 184 && y > 462 + HOME) return click('hangar');
      const m = SPOTS.findIndex(([a, b], i) => spotId(i) && hit(x, y, a, b, 78));
      if (m >= 0) { CP.fx.burst(x, y, MISSIONS[spotId(m)].color); return start(spotId(m)); }
      const id = IDS.find(k => hit(x, y, ...ISLE[k], 125));
      if (id) { CP.audio.sfx('pop'); CP.fx.burst(x, y); CP.go('fly', { id }); return; }
      CP.audio.sfx('pop');
      if (map.puffs.length < 8) map.puffs.push({ x, y, t: 0 });
    },
    up() { map.gear = 0; },
  };
})();
