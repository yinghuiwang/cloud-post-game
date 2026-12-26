// 到达：降落、变身、和居民打招呼（arrive），以及任务前的亮相（ready）。依赖 scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const {
    state, at, TAU, L, talk, words, readyGame, loadVoice, ISLANDS, MISSIONS, mates, friends, look, tint, hero, buddy, stand, shape,
    emblem, tapHand, actor, poke, stepActor, acted, hit, homeHit, click,
  } = CP.flow;

  const T = words({
    land: L('hero', '看到停机坪了吗？带我轻轻落下去。', '到啦到啦！把我放到停机坪上吧！'),
    landed: L('hero', '稳稳落地！点点我，我要变身啦！'),
  });
  // ---------- 降落、变身、和居民打招呼 ----------
  // step：0 手动降落 1 等孩子点变身 2 变身中 3 打招呼
  let a;
  // 主角变成机器人后的中心、停机坪坪面；AR：居民、客人、对话框、出发按钮的位置
  let W, H, PX, PY, PAD, AR;
  CP.onStage(() => {
    W = CP.W; H = CP.H;
    [PX, PY] = at([400, 430], [220, 770]); PAD = PY + 162;
    AR = at({ host: [880, 620], guest: [1150, 600], bubble: [830, 190], play: [640, 640], box: [1015, 630] }, { host: [525, 965], guest: [600, 1190], bubble: [360, 300], play: [360, 1170], box: [375, 985] });
  });
  scenes.arrive = {
    get airborne() { return a.step === 0; },
    enter({ id, pal }) {
      const fr = friends(id);
      a = state.visit = { id, pal, t: 0, s: 0, step: 0, x: -150 - CP.view.mx, y: PY - 260, tx: PX + 40, ty: PY - 250, idle: 0, held: false, auto: false, host: actor(), guest: actor(),
        who: fr.length && Math.random() < 0.6 ? U.pick(fr) : '', met: false, line: '', gy: PAD - PY - look(save.hero).gear * 1.2, mates: mates(), n: 0 };
      CP.audio.music('play');
      talk(T.land);
    },
    next(step) { a.step = step; a.s = 0; },
    update(dt) {
      a.t += dt; a.s += dt;
      stepActor(a.host, dt); stepActor(a.guest, dt);
      if (a.step === 0) {
        if (!a.held) a.idle += dt;
        if (a.idle > 5 || a.t > 16) a.auto = true; // 停手，或一直没对准，就自己慢慢落下去
        if (a.auto) { a.tx = PX; a.ty = PY + a.gy; }
        const k = 1 - Math.exp(-dt * (a.auto ? 2.5 : 5));
        a.x = U.lerp(a.x, a.tx, k); a.y = U.lerp(a.y, a.ty, k);
        if (a.t > 0.8 && U.dist(a.x, a.y, PX, PY + a.gy) < (a.auto ? 12 : 130)) {
          this.next(1); a.held = false;
          CP.audio.sfx('drop'); CP.fx.burst(PX, PAD, tint(), 26); talk(T.landed);
        }
      } else {
        a.x = U.lerp(a.x, PX, 0.2); a.y = U.lerp(a.y, PY + a.gy * (1 - U.ease(a.step === 2 ? a.s / 2 : a.step - 1)), 0.2);
        if (a.step === 1 && a.s > 6) this.morph();
        else if (a.step === 2 && a.s > 2.1) { this.next(3); CP.audio.sfx('good'); this.ask(); }
        else if (a.step === 3 && a.who && !a.met && a.s > 6) { a.met = true; poke(a.guest); talk(ISLANDS[a.who].visit); }
        else if (a.step === 3 && !a.who && a.mates.length && !a.met && a.s > 6) { a.met = true; talk(T.join, a.mates[0]); }
      }
    },
    morph() { this.next(2); CP.audio.sfx('transform'); talk(T.morph); },
    ask() { const q = ISLANDS[a.id].ask; talk(q); a.line = q.list[q.last]; },
    draw(ctx) {
      const m = a.step < 2 ? 0 : a.step === 2 ? U.clamp(a.s / 2, 0, 1) : 1;
      const wind = a.step === 0 ? U.clamp(1 - U.dist(a.x, a.y, PX, PY) / 420, 0, 1) : a.step === 1 ? 0.25 : 0;
      CP.art.ground(ctx, a.id);
      CP.hero.pad(ctx, PX, PAD - 4, 1.25, { wind, glow: a.step === 0 });
      if (a.step === 2) {
        ctx.save(); ctx.translate(PX, PY - 10); ctx.rotate(CP.time * 0.7); ctx.fillStyle = '#fff6b066';
        for (let k = 0; k < 12; k++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-120, -1600); ctx.lineTo(120, -1600); ctx.fill(); }
        ctx.restore();
      }
      if (a.who) CP.art.resident(ctx, a.who, ...AR.guest, 0.9, acted(a.guest, { happy: true, wave: a.step < 3 }));
      CP.art.resident(ctx, a.id, ...AR.host, 1.3, acted(a.host, { wave: a.step < 3, talk: a.step === 3 && a.s < 3.5, happy: a.step < 3 }));
      // 伙伴：第一位落在旁边，其余在空中等着
      a.mates.forEach((id, i) => {
        const k = U.ease((a.t - 0.5 - i * 0.3) / 1.6);
        if (i) buddy(ctx, id, U.lerp(-140 - CP.view.mx, i === 1 ? 110 : at(330, 560), k), (i === 1 ? at(215, 470) : at(120, 560)) + Math.sin(CP.time * 2 + i * 2) * 10, 0.5, { mode: 'heli', happy: true });
        else stand(ctx, id, at(112, 125), U.lerp(at(330, 760), at(640, 1190), U.ease((a.t - 1.4) / 1.4)), 0.62, { morph: m, happy: true });
      });
      if (a.pal) CP.art.bird(ctx, W / 2 + Math.sin(CP.time) * 60, at(330, 520) + Math.sin(CP.time * 3) * 18, 0.8, { flap: CP.time * 3, happy: true });
      hero(ctx, a.x, a.y - (a.step === 2 ? Math.sin(m * Math.PI) * 40 : 0), 1.2, { morph: m, happy: a.step > 0, tilt: a.step ? 0 : U.clamp((a.tx - a.x) / 900, -0.15, 0.15) });
      { // 包裹：跟着落地，放到居民脚边，打招呼时好天气升起来
        const go = a.step === 0 ? 0 : a.step === 1 ? U.ease(a.s / 0.6) : 1, up = a.step === 3 ? U.ease(a.s / 1.4) : 0, need = ISLANDS[a.id].need;
        const bx = U.lerp(a.x, AR.box[0], go), by = U.lerp(a.y + 142, AR.box[1], go);
        if (need) CP.art.goods(ctx, need, bx, by - 40 - up * 120 + (up ? Math.sin(CP.time * 2.5) * 6 : 0), 24 + up * 26);
        CP.art.parcel(ctx, bx, by, 0.6, a.id);
      }
      if (a.step === 0 && a.idle > 1.8 && !a.auto) {
        const k = U.ease((CP.time * 0.7) % 1 * 1.3);
        CP.art.hand(ctx, U.lerp(a.x, PX, k), U.lerp(a.y, PY + a.gy, k), { press: true });
      }
      if (a.step === 1 && a.s > 1.5) tapHand(ctx, PX + 30, PY + 20);
      if (a.step === 3) {
        CP.art.bubble(ctx, a.line, ...AR.bubble, at(460, 560), { size: at(34, 38) });
        CP.art.icon(ctx, 'play', ...AR.play, 62 + Math.sin(CP.time * 4) * 4);
        if (a.s > 7) tapHand(ctx, AR.play[0] + 25, AR.play[1] + 15);
      }
      CP.art.icon(ctx, 'home', W - 65, 62, 42);
    },
    down(x, y) {
      if (homeHit(x, y)) return click('map');
      if (a.step === 0) { a.held = true; this.move(x, y); return; }
      if (a.step === 1) { if (a.s > 0.4 && hit(x, y, PX, PY, 200)) this.morph(); return; }
      if (a.step !== 3) return;
      if (hit(x, y, ...AR.play, 90)) return click('game', { id: a.id });
      if (a.who && hit(x, y, AR.guest[0], AR.guest[1] - 90, 95)) { poke(a.guest); talk(ISLANDS[a.who].poke); }
      else if (hit(x, y, AR.host[0], AR.host[1] - 140, 150)) { poke(a.host); talk(ISLANDS[a.id].poke); }
      else if (hit(x, y, ...AR.bubble, 200)) this.ask();
      else if (hit(x, y, PX, PY, 180)) { CP.audio.sfx('pop'); CP.fx.burst(x, y, tint()); talk(T.tickle); }
      else { CP.audio.sfx('pop'); CP.fx.burst(x, y); }
    },
    move(x, y) {
      if (a.step || a.auto || !a.held) return;
      a.idle = 0; a.tx = U.clamp(x, 130, W - 130); a.ty = U.clamp(y, 120, PY + a.gy);
    },
    flip() { a.tx = PX; a.ty = Math.min(PY + a.gy, PY - 100); if (a.step) { a.x = PX; a.y = a.ty; } },
    up() { a.held = false; },
  };

  // ---------- 任务前的亮相：约 2 秒，点一下就跳过 ----------
  let r = null;
  scenes.ready = {
    enter({ id }) {
      r = { id, t: 0, mark: 0, gone: false, all: MISSIONS[id].crew };
      readyGame(id);
      if (r.all) r.all.forEach(loadVoice); // 都要开口；加载不了就用系统语音
      CP.audio.stopSay(); CP.audio.music(MISSIONS[id].music); CP.audio.sfx('transform');
    },
    update(dt) {
      r.t += dt;
      if (r.t > [0.75, 1.15, 1.6][r.mark]) { r.mark++; CP.audio.sfx(['pop', 'click', 'good'][r.mark - 1]); CP.fx.burst(W / 2, H / 2 + 20, tint(), 14); }
      if (r.t > 2.3) this.go();
    },
    go() { if (!r.gone) { r.gone = true; CP.go('game', { id: r.id }); } },
    draw(ctx) {
      const c = MISSIONS[r.id].color, m = U.clamp(r.t / 0.95, 0, 1), k = U.clamp((r.t - 0.95) / 0.95, 0, 1);
      const g = ctx.createRadialGradient(W / 2, H / 2 + 20, 60, W / 2, H / 2 + 20, 800); g.addColorStop(0, '#fff8d8'); g.addColorStop(1, c); ctx.fillStyle = g; CP.flood(ctx); // 主角飞到了任务小岛跟前，在它前面亮相
      ctx.save(); ctx.translate(W / 2, H / 2 + 20); ctx.rotate(CP.time * 0.3); ctx.fillStyle = '#ffffff55';
      for (let i = 0; i < 14; i++) { ctx.rotate(TAU / 14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-95, -1200); ctx.lineTo(95, -1200); ctx.fill(); }
      ctx.restore();
      const z = at(r.all ? 2.3 : 2.5, 2.5) * U.lerp(0.8, 1, U.ease(U.clamp(r.t / 0.9, 0, 1)));
      for (const [x, y, s] of at([[120, 690, 1.5], [1180, 700, 1.7], [700, 740, 1.4]], [[60, 1190, 1.5], [660, 1210, 1.6], [350, 1250, 1.3]])) CP.art.cloud(ctx, x, y, s, {});
      CP.world.site(ctx, r.id, ...(r.all ? at([640, 580], [360, 1100]) : at([890, 500], [360, 1100])), z);
      const o = { morph: m, sup: m === 1 ? k : 0, power: k, happy: true };
      if (r.all) r.all.slice(0, 4).forEach((id, i, all) => CP.tall ? buddy(ctx, id, all.length < 3 ? 360 : 190 + i % 2 * 340, 420 + (all.length < 3 ? i : i >> 1) * 300 + Math.sin(CP.time * 3 + i) * 10, 0.78, o)
        : buddy(ctx, id, all.length < 4 ? 640 + (i - (all.length - 1) / 2) * 420 : [165, 400, 880, 1115][i], (all.length < 4 || i % 3 ? 250 : 440) + Math.sin(CP.time * 3 + i) * 10, 0.72, o)); // 排成弧形，中间露出小岛
      else hero(ctx, at(420, 360), at(400, 490), at(1.35, 1.35), o);
      const q = U.ease(r.t * 2.5);
      ctx.save(); ctx.translate(r.all ? W / 2 : at(150, 120), r.all ? at(100, 160) : at(150, 170)); ctx.scale(q, q); shape(ctx, '#fffaf0', 0, () => ctx.arc(0, 0, 82, 0, TAU)); ctx.strokeStyle = c; ctx.lineWidth = 9; ctx.stroke(); emblem(ctx, r.id, 0, 0, 60); ctx.restore();
    },
    down() { if (r.t > 0.4) this.go(); },
  };
})();
