// 地图：中间是天心岛（点它进机库），五座小岛围着它；两个推荐任务、去云海探索的入口和一排按钮。手指拖着能往四面八方看，远处的岛点一下就飞过去。依赖 scenes/common、scenes/parent（长按齿轮打开家长设置）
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
  const { world } = CP;
  const map = { px: 0, py: 0, vx: 0, vy: 0, grab: null, back: false, idle: 0, gear: 0, said: 0, puffs: [], spots: [] };
  let nudge = 1; // 每次打开游戏只晃一回，拖过就不晃
  let SX, SY; // 云海里的距离缩小多少倍，画到地图上
  let W, H, SPOTS, ISLE, HOME, GO, MB; // SPOTS：两个任务气泡；ISLE：小岛；HOME：天心岛；GO：探索入口；MB：一排按钮
  CP.onStage(() => {
    W = CP.W; H = CP.H; [SX, SY] = at([2.6, 3], [3.2, 2]); map.px = map.py = map.vx = map.vy = 0; map.grab = null;
    ISLE = Object.fromEntries(IDS.map(k => [k, at([ISLANDS[k].x, ISLANDS[k].y], ISLANDS[k].tall)]));
    SPOTS = at([[442, 318], [838, 318]], [[105, 640], [615, 640]]);
    HOME = at([640, 405], [360, 640]); GO = [95, at(632, 1180)]; MB = at([245, 370, 1065, 1195, 645], [255, 385, 520, 650, 1205]);
  });
  // 屏幕上看得见的远处小岛 [{ q, x, y }]，坐标是地图上的，没减去拖动的距离
  function lands() {
    const f = CP.frame(), l = f.l + map.px - 130, r = f.r + map.px + 130, t = f.t + map.py - 130, b = f.b + map.py + 130;
    return world.within((l - HOME[0]) * SX, (t - HOME[1]) * SY, (r - HOME[0]) * SX, (b - HOME[1]) * SY).map(q => ({ q, x: HOME[0] + q.x / SX, y: HOME[1] + q.y / SY })).filter(o => o.x > l && o.x < r && o.y > t && o.y < b);
  }
  // 拖远了，屏幕边上的天心岛气泡：点一下回到中间
  function backPin() {
    const dx = HOME[0] - map.px - W / 2, dy = HOME[1] - map.py - H / 2; if (Math.abs(dx) < W / 2 + 60 && Math.abs(dy) < H / 2 + 40) return null;
    const k = Math.min((W / 2 - 74) / Math.abs(dx || 1), (H / 2 - 200) / Math.abs(dy || 1)); return { x: W / 2 + dx * k, y: H / 2 + dy * k, a: Math.atan2(dy, dx) };
  }
  // 任务气泡：主角专长、一起出动；同类有好几个时推荐做得最少的
  const spotId = i => map.spots[i];
  // 按“好天气转一圈”的顺序推荐：刚收到的那座岛，下一趟就是送东西的岛
  const RING = [IDS[0]];
  for (let k; (k = IDS.find(id => ISLANDS[id].from === RING[RING.length - 1])) && !RING.includes(k);) RING.push(k);
  RING.push(...IDS.filter(k => !RING.includes(k)));
  const suggest = () => RING.find(id => !save.stickers[id]) || RING[Math.floor(CP.time / 5) % RING.length];
  scenes.map = {
    enter(p) {
      Object.assign(map, { px: 0, py: 0, vx: 0, vy: 0, grab: null, back: false, idle: 0, gear: 0, said: 0, puffs: [], grew: state.grew, grow: 0, spots: [fewest(jobsOf(save.hero)), fewest(TEAMS)] });
      state.grew = null;
      CP.audio.music('map');
      talk(p.hello ? T.hello : p.wake ? T.wake : T.pick);
    },
    update(dt) {
      map.idle += dt;
      if (map.back) { const k = 1 - Math.exp(-dt * 6); map.px -= map.px * k; map.py -= map.py * k; if (Math.hypot(map.px, map.py) < 2) { map.px = map.py = 0; map.back = false; } }
      else if (nudge > 0 && !map.grab && map.idle > 1.6 && !map.grew) { nudge = Math.max(0, nudge - dt / 1.8); const k = Math.sin((1 - nudge) * Math.PI); map.px = k * k * 120; if (!nudge) map.px = 0; } // 刚打开时轻轻晃一下，露出右边的岛：地图能拖
      else if (!map.grab) { map.px += map.vx * dt; map.py += map.vy * dt; const k = Math.exp(-dt * 4); map.vx *= k; map.vy *= k; } // 松手后再滑一小段
      else { const k = Math.exp(-dt * 12); map.vx *= k; map.vy *= k; }
      if (map.grew) { // 刚帮过的小岛，当着孩子的面多出旗子和花
        const was = map.grow; map.grow += dt;
        if (was < 1.2 && map.grow >= 1.2) { CP.audio.sfx('grow'); CP.fx.burst(ISLE[map.grew.id][0] - map.px, ISLE[map.grew.id][1] - map.py, '#ffd84d', 26); }
        if (map.grow > 2.4) map.grew = null;
      }
      for (const c of map.puffs) c.t += dt;
      map.puffs = map.puffs.filter(c => c.t < 1.6);
      if (map.idle > 14 && map.said < 2) { map.said++; map.idle = 5; talk(T.pick); }
      if (map.gear && (map.gear += dt) > 1.5) { map.gear = 0; CP.flow.openParent(); }
    },
    draw(ctx) {
      CP.art.sky(ctx, 'map', CP.time * 12 + map.px * 0.6); // 远处的云跟着慢慢挪
      const tip = suggest();
      ctx.save(); ctx.translate(-map.px, -map.py); // 从这里开始的东西跟着手指走
      for (const { q, x, y } of lands()) {
        const got = save.lands[q.key];
        if (got) { world.drawLand(ctx, q.land, x, y, 0.72, got[1]); text(ctx, q.land.name, x, y + 88, 26); }
        else { world.glow(ctx, x, y, 0.72); [0, 1, 2, 3, 4, 6, 5].forEach(i => { const [a, b] = world.PUFF[i]; CP.art.cloud(ctx, x + a * 0.8, y + b * 0.8 + Math.sin(CP.time * 1.4 + i) * 3, 0.6, { face: i === 5 }); }); world.sparkle(ctx, x, y, 0.72); } // 有小脸的那朵最后画，不被旁边的云盖住
      }
      for (const c of map.puffs) {
        ctx.save(); ctx.globalAlpha = Math.min(1, (1.6 - c.t) * 2);
        CP.art.cloud(ctx, c.x, c.y - c.t * 50, 0.5 * U.ease(c.t * 5), { face: true }); ctx.restore();
      }
      for (const id of IDS) {
        const i = ISLANDS[id], [ix, iy] = ISLE[id], y = iy + Math.sin(CP.time * 1.3 + ix) * 7;
        const g = map.grew && map.grew.id === id ? map.grew : null, old = g && map.grow < 1.2, z = g && !old ? 1 + Math.sin(U.clamp((map.grow - 1.2) / 0.6, 0, 1) * Math.PI) * 0.18 : 1;
        ctx.save(); ctx.translate(ix, y); ctx.scale(z, z); CP.art.island(ctx, id, 0, 0, 1, { done: old ? g.from > 0 : !!save.stickers[id], level: old ? Math.min(3, g.from) : level(id), pulse: id === tip }); ctx.restore();
        text(ctx, i.name, ix, iy + 114, 30); // 字不跟着飘，看得清
      }
      const land = ISLANDS[tip];
      if (!map.grew && land.need && ISLE[land.from]) { // 多的那座岛，把好天气送到缺的那座岛：淡淡的影子被填满
        const [sx, sy] = ISLE[land.from], bx = ISLE[tip][0] - 92, by = ISLE[tip][1] - 88, k = U.ease(U.clamp(((CP.time % 5) / 5 - 0.2) / 0.5, 0, 1));
        ctx.save(); ctx.globalAlpha = 0.92;
        for (const [x, y, r] of [[bx, by, 36], [bx + 32, by + 35, 8], [bx + 45, by + 48, 5]]) shape(ctx, '#fff', 0, () => ctx.arc(x, y, r, 0, TAU));
        ctx.globalAlpha = k < 1 ? 0.28 : 1; CP.art.goods(ctx, land.need, bx, by, 26); ctx.restore();
        if (k < 1) CP.art.goods(ctx, land.need, U.lerp(sx, bx, k), U.lerp(sy - 75, by, k) - Math.sin(k * Math.PI) * 60, 28);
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
      // 天心岛：机库、邮局和停机坪上的主角
      CP.homeland(ctx, ...HOME, at(1, 1.15), c => stand(c, save.hero, 8, 4 - Math.abs(Math.sin(CP.time * 1.5)) * 4, 0.36, { morph: 0, happy: true }));
      mates().forEach((id, i, all) => portrait(ctx, id, HOME[0] + (i - (all.length - 1) / 2) * 50, HOME[1] + 82, 22, { happy: true }));
      text(ctx, '天心岛', HOME[0], HOME[1] + 124, 32);
      if (map.idle > 5 && !map.px && !map.py) tapHand(ctx, ISLE[tip][0] + 20, ISLE[tip][1] + 20);
      ctx.restore(); // 下面的按钮固定不动
      { // 底下一排云，托着按钮；拖到下面的岛藏到云后面
        const f = CP.frame(), y = MB[4] + 38, o = ((map.px * 0.8) % 110 + 110) % 110;
        for (const [d, r, c] of [[55, 74, '#e6f6fd'], [0, 66, '#ffffff']]) { ctx.fillStyle = c; ctx.beginPath(); for (let x = f.l - 220 - o + d; x < f.r + 120; x += 110) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fill(); }
        ctx.fillRect(f.l, y, f.w, Math.max(0, f.b - y));
      }
      const pin = backPin(); if (pin) world.pin(ctx, pin.x, pin.y, pin.a, () => CP.homeland(ctx, 0, 14, 0.36));
      // 去云海探索：一架小飞机从云里飞出来
      { const [x, y] = GO, b = Math.sin(CP.time * 2) * 3; shape(ctx, '#ffffff', 0, () => ctx.arc(x, y, 80, 0, TAU)); shape(ctx, '#6fc3ee', 0, () => ctx.arc(x, y, 71, 0, TAU));
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, 71, 0, TAU); ctx.clip(); CP.art.cloud(ctx, x - 44, y - 38, 0.26, {}); CP.art.cloud(ctx, x + 40, y + 46, 0.5, {}); CP.art.cloud(ctx, x - 40, y + 54, 0.5, {}); ctx.restore();
        stand(ctx, save.hero, x, y + 34 + b, 0.42, { morph: 0, happy: true }); }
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
    },
    down(x, y) {
      map.idle = 0;
      if (hit(x, y, W - 65, 62, 55)) { map.gear = 0.01; return; }
      if (hit(x, y, MB[3], MB[4], 64)) return click('book');
      if (hit(x, y, MB[2], MB[4], 64)) return click('toys');
      if (hit(x, y, MB[0], MB[4], 62)) return click('workshop');
      if (hit(x, y, MB[1], MB[4], 62)) { state.two = !state.two; CP.audio.sfx('good'); talk(state.two ? T.two : T.one); return; }
      if (hit(x, y, ...GO, 84)) return click('explore');
      const pin = backPin(); if (pin && hit(x, y, pin.x, pin.y, 72)) { map.back = true; CP.audio.sfx('pop'); return; }
      map.back = false; map.vx = map.vy = 0; map.grab = { x, y, x0: x, y0: y, t: CP.time, far: false };
    },
    move(x, y) {
      const g = map.grab; if (!g) return; map.idle = 0;
      if (!g.far) { if (U.dist(x, y, g.x0, g.y0) < 22) return; g.far = true; nudge = 0; g.x = x; g.y = y; g.t = CP.time; return; } // 手抖一下不算拖
      const dx = g.x - x, dy = g.y - y, dt = Math.max(0.008, CP.time - g.t); map.px += dx; map.py += dy;
      map.vx = U.lerp(map.vx, U.clamp(dx / dt, -2400, 2400), 0.4); map.vy = U.lerp(map.vy, U.clamp(dy / dt, -2400, 2400), 0.4); g.x = x; g.y = y; g.t = CP.time;
    },
    cancel() { map.grab = null; map.gear = 0; },
    flip() { map.grab = null; },
    up(sx, sy) {
      map.gear = 0; const g = map.grab; map.grab = null; if (!g || g.far) return;
      const x = g.x0 + map.px, y = g.y0 + map.py; // 没有拖，才算点了地图上的东西
      if (hit(x, y, ...HOME, 118)) return click('hangar');
      const m = SPOTS.findIndex(([a, b], i) => spotId(i) && hit(x, y, a, b, 78));
      if (m >= 0) { CP.fx.burst(g.x0, g.y0, MISSIONS[spotId(m)].color); return start(spotId(m)); }
      const id = IDS.find(k => hit(x, y, ...ISLE[k], 125));
      if (id) { CP.audio.sfx('pop'); CP.fx.burst(g.x0, g.y0); CP.go('fly', { id }); return; }
      const o = lands().find(o => hit(x, y, o.x, o.y, 100)); if (o) { CP.fx.burst(g.x0, g.y0); CP.audio.sfx('click'); return CP.go('explore', { to: [o.q.x, o.q.y] }); }
      CP.audio.sfx('pop');
      if (map.puffs.length < 8) map.puffs.push({ x, y, t: 0 });
    },
    far: () => lands().map(o => [o.x - map.px, o.y - map.py, o.q.key]), back: backPin, // 检查工具用：看得见的远处小岛、回家气泡在哪儿
  };
})();
