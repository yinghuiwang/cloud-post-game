// 飞行：接星星、路上的随机事件和风景（登记在 js/flights/，这里只管挑、开场、收尾）、加速装备、伙伴编队。全程都是飞行的样子，不变机器人。依赖 scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const {
    state, at, TAU, L, each, talk, voice, words, wordsOf, readyGame, mates, trailMax, look, tint, hero, buddy, text, drawTrail, hit, homeHit,
    click,
  } = CP.flow;

  const T = words({
    mate: each('mate'),
    go: each('go'),
    seed: L('hero', '哇，是加速装备！快接住它！'),
    gear: L('hero', '咔嗒，咔嗒！加速装备，装好啦！'),
    superOn: L('hero', '呼——！飞得好快呀！冲过灯环！', '抓稳咯，我们加速啦！'),
    superOff: L('hero', '加速装备收好啦！刚才真痛快！'),
  });
  const FLY = 30; // 秒
  const SLOTS = [4.5, 12, 19.5]; // 三件事最早什么时候来
  const { events, sights } = CP.flights;
  for (const e of Object.values(events)) for (const k in e.lines) e.lines[k] = L(...e.lines[k]); // 台词登记成配音；飞之前只下载这一趟会用到的
  const TOP = () => look(save.hero).speed; // 加速时的速度
  let f; // f：这一趟飞行的全部状态
  const seen = []; // 最近遇到过的，新的在后面。下一趟先挑别的
  let W, H;
  CP.onStage(() => { W = CP.W; H = CP.H; });
  // 飞行的上下范围：竖版更高，按比例拉开；mid 是正中
  const fy = y => CP.tall ? 230 + (y - 120) * 1.55 : y;
  const fmid = () => fy(360);
  // 从名单里挑一个：最近没遇到过的随便挑，都遇到过就挑最久没见的
  function choose(list, skip = 0) {
    if (!list.length) return null;
    const fresh = list.filter(k => !seen.slice(-14).includes(k)), id = fresh.length ? U.pick(fresh) : skip ? null : list.slice().sort((a, b) => seen.lastIndexOf(a) - seen.lastIndexOf(b))[0];
    if (id) seen.push(id); if (seen.length > 40) seen.shift(); return id;
  }
  const fits = (o, land) => (!o.at || o.at.includes(land)) && (!o.who || o.who.includes(save.hero));
  // 一趟三件：这条路上特有的一件、主角拿手的一件（隔几趟轮到）、谁都会遇到的
  function deal(land) {
    const all = Object.values(events).filter(o => fits(o, land)), ids = q => all.filter(q).map(o => o.id), out = [choose(ids(o => o.at)), choose(ids(o => o.who), 1)].filter(Boolean);
    if (out.length > 1 && events[out[0]].like && events[out[0]].like === events[out[1]].like) out.pop(); // 两件都是堆雪人，只留一件
    while (out.length < SLOTS.length) { const k = choose(ids(o => !o.at && !o.who && !out.includes(o.id))); if (!k) break; out.push(k); }
    return U.shuffle(out);
  }
  // 孩子动手了，就多等一会儿；最多多等 14 秒，已经飘走的不再等
  const more = (box, s) => { if (!box.off) box.limit = Math.max(box.limit, Math.min(box.t + s, box.def.limit + 14)); };
  // 给事件和风景用的工具：位置、奖励、完成
  function tools(box) {
    return {
      get t() { return box.t; }, get over() { return box.over; }, // 来了几秒；完成后过了几秒，没完成是 0
      get x() { return f.x; }, get y() { return f.y; }, get tilt() { return f.lean; }, get speed() { return f.speed; }, // 主角的位置；世界往左走的倍数
      get W() { return W; }, get H() { return H; }, get L() { return -CP.view.mx; }, get R() { return W + CP.view.mx; }, get top() { return at(120, 230); }, get low() { return fy(600); }, get mid() { return fmid(); },
      at, fy, land: f.id, friend: f.id, hero: save.hero, mates: f.mates.map(w => w.id),
      near: (x, y, r) => U.dist(x, y, f.x, f.y) < r,
      star: (x, y, n = 1) => { more(box, 7); scenes.fly.gain(x, y, n); }, // 得 n 颗星，带声音和闪光
      drop: (x, y) => f.items.push({ kind: 'star', x, y }), // 放一颗能接的星星，会往左飘
      say: k => box.def.lines && box.def.lines[k] && talk(box.def.lines[k]),
      done(wait = 1.6) { if (box.over) return; box.over = 0.001; box.wait = wait; f.joy = 1.5; CP.audio.sfx('good'); if (box.def.lines && box.def.lines.ok) talk(box.def.lines.ok); },
      carry: (x, y) => { f.tx = U.clamp(x, 130, at(950, 590)); f.ty = U.clamp(y, at(120, 230), fy(600)); }, // 带着主角走一小段，只能用一两秒
      more: (s = 6) => more(box, s), get away() { return box.t >= box.limit; }, // 孩子动手了，再等 s 秒；已经开始飘走
      cheer: (s = 0.8) => { more(box, 7); f.joy = Math.max(f.joy, s); },
      bow: () => { f.bow = 6; }, pal(x, y) { f.pal = 1; f.px = x; f.py = y; }, gift: () => { f.gift = 1; }, // 彩虹；小鸟一路同行；多带一件礼物
      join(x, y, draw) { if (f.joined.length > 1) f.joined.shift(); f.joined.push({ x, y, draw }); }, // 请它跟着飞完这一程：draw(ctx, t) 画在原点，约 90 大
    };
  }
  function open(def) { const box = { def, limit: def.limit, t: 0, over: 0, wait: 1.6, off: 0 }; box.g = tools(box); box.game = def.setup(box.g); return box; }
  const SHAPES = [
    i => [i * 120, 0], i => [i * 120, Math.sin(i * 1.3) * 90],
    i => [i * 120, -Math.sin(i / 4 * Math.PI) * 130], i => [180 + Math.cos(i / 5 * TAU) * 110, Math.sin(i / 5 * TAU) * 110],
  ];
  scenes.fly = {
    airborne: true,
    enter({ id }) {
      readyGame(id); // 飞行时把下一关的台词先下好
      f = { id, t: 0, x: -150 - CP.view.mx, y: fmid(), tx: at(330, 260), ty: fmid(), vy: 0, items: [], spawn: 1.2, wave: Math.floor(Math.random() * 4), stars: 0, bump: 0, joy: 0,
        touched: false, leaving: false, ev: null, plan: [], met: 0, sight: null, look: U.rand(1, 3), joined: [], speed: 1, drive: 0, boostAt: U.pick([3, 9.5, 16.5]), pal: 0, gift: 0, bow: 0, trail: [], n: 0, said: false, mates: mates().map((id, i) => ({ id, x: -260 - CP.view.mx - i * 120, y: fmid(), joy: 0 })),
        seed: null, seeds: 0, sup: null, k: 0, lean: 0, scroll: 0, pops: [], calm: 0, combo: 0, roll: 0, press: null };
      f.plan = deal(id); CP.audio.preload(wordsOf(save.hero, ...f.plan.flatMap(k => Object.values(events[k].lines))));
      CP.audio.music(id === 'stars' ? 'night' : 'fly');
      voice('start', T.go);
    },
    update(dt) {
      const speed = f.speed = this.boost(dt);
      f.scroll += dt * speed;
      if (!f.sup && !(f.ev && f.t > FLY - 1.5)) f.t += dt * (f.seed || (f.ev && f.ev.t > 5) ? 0.15 : 1); // 加速是额外的时间，不占路程；等着接装备、手上的事做得久，路程也走得慢，三件事都遇得到
      f.drive = Math.max(0, f.drive - dt);
      f.roll = Math.max(0, f.roll - dt / 0.7);
      f.bump = Math.max(0, f.bump - dt); f.joy = Math.max(0, f.joy - dt); f.bow = Math.max(0, f.bow - dt);
      const ending = f.t > FLY;
      if (ending) { f.tx = W + 320 + CP.view.mx; f.ty = fy(330); }
      const k = 1 - Math.exp(-dt * (ending ? 1.6 : 5)), oy = f.y;
      f.x = U.lerp(f.x, f.tx, k); f.y = U.lerp(f.y, f.ty, k);
      f.vy = U.lerp(f.vy, (f.y - oy) / Math.max(dt, 0.001), 0.2);
      f.lean = U.lerp(f.lean, f.sup && f.sup.step === 'on' ? 0.13 : 0, 1 - Math.exp(-dt * 5));
      this.follow(dt);
      for (const p of f.trail) p.x -= 300 * speed * dt;
      f.trail.push({ x: f.x - 90, y: f.y, n: f.n += 0.3 });
      if (f.trail.length > 60) f.trail.shift();

      // 路上的事：到了时候，手上又没有别的事，就来一件
      if (!f.ev && !f.seed && !f.sup && f.plan.length && f.t > SLOTS[f.met] && f.t < FLY - 4 && (!f.met || f.calm > 2) && (f.met !== 1 || !f.mates.length || (f.said && f.calm > 3.5))) {
        f.met++; f.ev = open(events[f.plan.shift()]); f.ev.g.say('hello');
      }
      this.scenery(dt);
      f.calm += dt;
      if (f.ev) this.meet(f.ev, dt);

      f.spawn -= dt;
      if (f.spawn <= 0 && !f.ev && !f.sup && f.t < FLY - 3) {
        f.spawn = 2.7;
        const shape = SHAPES[f.wave++ % 4], y0 = fy(U.rand(260, 470));
        for (let i = 0; i < 5; i++) { const [dx, dy] = shape(i); f.items.push({ kind: 'star', x: W + 80 + CP.view.mx + dx, y: U.clamp(y0 + dy, 130, fy(600)) }); }
        if (f.wave % 2 === 0) f.items.push({ kind: 'cloud', x: W + 330 + CP.view.mx, y: fy(y0 > fmid() ? U.rand(110, 150) : U.rand(580, 610)) });
      }
      for (const o of f.items) {
        o.x -= 270 * speed * dt;
        if (o.kind === 'hoop') {
          if (!o.hit && o.x < f.x + 20) {
            o.hit = 1;
            if (Math.abs(o.y - f.y) < 150) { o.lit = true; CP.audio.note(f.combo++ % 4); this.gain(o.x, o.y, 1); }
          }
          continue;
        }
        if (o.kind === 'star') { // 伙伴把近处的星星接住
          const w = f.mates.find(q => U.dist(q.x, q.y, o.x, o.y) < (o.by === q.id ? 700 : 170));
          if (w) {
            o.by = w.id; const q = 1 - Math.exp(-dt * 8); o.x = U.lerp(o.x, w.x, q); o.y = U.lerp(o.y, w.y, q);
            if (U.dist(o.x, o.y, w.x, w.y) < 62) { o.dead = true; w.joy = 0.7; this.gain(o.x, o.y, 1); continue; }
          }
        }
        const sup = f.sup && f.sup.step === 'on', d = U.dist(o.x, o.y, f.x, f.y);
        if (sup && o.kind === 'star' && d < 360) { const q = 1 - Math.exp(-dt * 9); o.x = U.lerp(o.x, f.x, q); o.y = U.lerp(o.y, f.y, q); } // 吸星星
        if (sup && o.kind === 'cloud' && d < 170) { // 撞开云朵，变成星星
          o.dead = true; CP.audio.sfx('pop'); CP.fx.burst(o.x, o.y, '#ffffff', 18); this.gain(o.x, o.y, look(save.hero).bump);
          if (look(save.hero).bump > 1) f.pops.push({ x: o.x, y: o.y, t: 0 }); // 大力一撞，蹦出好几颗星星
          continue;
        }
        if (o.kind === 'star' && U.dist(o.x, o.y, f.x, f.y) < 125 + CP.hero.bonus(save.hero)) { /* 装了零件，接星星的范围大一点点 */ o.dead = true; this.gain(o.x, o.y, 1); }
        else if (o.kind === 'cloud' && !o.hit && U.dist(o.x, o.y, f.x, f.y) < 135) {
          o.hit = 1; f.bump = 0.7; CP.audio.sfx('bump');
          f.ty = U.clamp(f.y + (f.y < o.y ? -130 : 130), 120, fy(600));
        }
        if (o.hit) o.hit += dt;
      }
      f.items = f.items.filter(o => !o.dead && o.x > -250 - CP.view.mx);
      if (f.x > W + 130 + CP.view.mx * 0.8 && !f.leaving) { f.leaving = true; state.haul = f.stars; CP.go('arrive', { id: f.id, pal: f.pal }); }
    },
    // 伙伴编队：跟在后上、后下和正后方；主角贴着左边时，挪到上下两侧
    follow(dt) {
      const q = 1 - Math.exp(-dt * 3.4);
      const near = U.clamp((330 - f.x) / 200, 0, 1) * (f.t > 1 ? 1 : 0), low = f.y > fmid() ? -1 : 1;
      f.mates.forEach((w, i) => {
        const [dx, dy] = [[-190, -105], [-195, 95], [-335, -8]][i];
        let x = f.x + U.lerp(dx, [-20, 40, 215][i], near), y = f.y + U.lerp(dy, [200, 315, 190][i] * low, near);
        if (!near && y < 95) y = 95;
        w.x = U.lerp(w.x, f.t > 1 && f.t < FLY ? Math.max(80, x) : x, q); w.y = U.lerp(w.y, U.clamp(y, 95, H - 80), q);
        w.joy = Math.max(0, w.joy - dt);
      });
      for (const o of f.pops) o.t += dt;
      f.pops = f.pops.filter(o => o.t < 0.8);
      // 第一件事过后，伙伴说一句
      if (!f.said && f.mates.length && f.met && !f.ev && !f.sup && (f.calm > 1.8 || (f.calm > 0.4 && !CP.speaking))) { f.said = true; f.calm = 0; talk(T.mate, U.pick(f.mates).id); }
    },
    // 加速装备：接住 → 装上（fit）→ 加速（on）→ 收起（off）。返回世界的速度倍数；f.k 是装上了多少
    boost(dt) {
      if (!f.sup) {
        if (!f.seed && !f.ev && !f.seeds && f.t > f.boostAt && f.t < 24.5) {
          f.seeds++; f.seed = { x: W + 120 + CP.view.mx, y: fy(U.rand(260, 420)), t: 0 }; talk(T.seed);
        }
        const q = f.seed;
        if (!q) return 1;
        q.t += dt;
        if (q.t < 6) q.x = U.lerp(q.x, at(760, 520), 1 - Math.exp(-dt * 2)); else q.x -= 330 * dt;
        if (q.t > 0.6 && U.dist(q.x, q.y, f.x, f.y) < 165) {
          f.seed = null; f.seeds = 2; f.combo = 0; f.roll = 0;
          f.sup = { step: 'fit', t: 0, mark: 0, wave: 0 };
          CP.audio.sfx('good'); CP.fx.burst(q.x, q.y, '#ffd84d', 30); talk(T.gear);
        } else if (q.x < -150 - CP.view.mx) f.seed = null;
        return 1;
      }
      const u = f.sup;
      u.t += dt;
      if (u.step === 'fit') {
        f.k = U.clamp((u.t - 0.35) / 1.5, 0, 1);
        f.tx = at(470, 330); f.ty = fy(370);
        // 两只加速舱扣上、小翼弹开、点火，各响一声
        const marks = [0.34, 0.6, 0.78, 0.9];
        if (u.mark < marks.length && f.k > marks[u.mark]) {
          CP.audio.sfx(['click', 'click', 'pop', 'star'][u.mark++]);
          CP.fx.burst(f.x - 40, f.y + 40, U.pick(['#ffd84d', '#6ff2ff', '#ffffff']), 12);
        }
        if (u.t > 2.3) { u.step = 'on'; u.t = 0; CP.audio.sfx('whoosh'); talk(T.superOn); }
        return 0.35;
      }
      if (u.step === 'on') {
        u.wave -= dt;
        if (u.wave <= 0 && u.t < 7) {
          u.wave = 1.15; u.n = (u.n || 0) + 1;
          const y = fmid() + Math.sin(u.n * 1.25) * at(170, 260);
          f.items.push({ kind: 'hoop', x: W + 140 + CP.view.mx, y });
          for (let i = 0; i < 3; i++) f.items.push({ kind: 'star', x: W + 330 + CP.view.mx + i * 95, y: U.clamp(y + U.rand(-120, 120), 130, fy(600)) });
          if (u.n % 2) f.items.push({ kind: 'cloud', x: W + 470 + CP.view.mx, y: fmid() + Math.sin((u.n + 0.5) * 1.25) * at(170, 260) });
        }
        if (u.t > 9) { u.step = 'off'; u.t = 0; CP.audio.sfx('drop'); CP.fx.burst(f.x, f.y, tint(), 20); talk(T.superOff); }
        return U.lerp(1, TOP(), U.ease(u.t / 0.6));
      }
      f.k = 1 - U.clamp(u.t / 1.1, 0, 1);
      if (u.t > 1.2) { f.sup = null; f.k = 0; f.spawn = 0.6; }
      return U.lerp(TOP(), 1, U.ease(u.t / 1.2));
    },
    gain(x, y, n) {
      f.stars += n; f.joy = 0.6; CP.audio.sfx('star'); CP.fx.burst(x, y, '#ffd84d', 9 + n * 2);
    },
    // 正在发生的事：没人理会，到时间就自己过去，什么都不会少
    meet(e, dt) {
      e.t += dt; if (e.over) e.over += dt;
      if (!e.off) { // 飘走以后就不再算进度，免得在看不见的地方做完
        e.game.tick(dt);
        const p = !e.over && f.drive > 0 && e.game.hand && e.game.hand(); if (p && !p.tap && U.dist(p.x, p.y, f.x, f.y) < 330) more(e, 4); // 手指正带着主角往那儿飞
      }
      if (!e.over && e.t > e.limit) { e.off -= 340 * (1 + (e.t - e.limit)) * dt; if (e.off < -W - CP.view.mx * 2 - 400) e.over = 99; }
      if (e.over > e.wait) { f.ev = null; f.calm = 0; f.spawn = 0.3; }
    },
    // 背景里的风景：一次一样，自己飘过去；tick 返回假就是飘走了
    scenery(dt) {
      if (f.sight) { f.sight.t += dt; if (f.sight.game.tick(dt) === false || f.sight.t > 40) { f.sight = null; f.look = U.rand(1.5, 4); } }
      else if ((f.look -= dt) < 0 && f.t < FLY - 5) { const id = choose(Object.values(sights).filter(o => fits(o, f.id)).map(o => o.id)); if (id) f.sight = open(sights[id]); else f.look = 99; }
    },
    // 点一下：先看是不是点在正发生的事上，再看背景的风景
    poke(x, y) {
      const e = f.ev, s = f.sight;
      if (e && !e.over && !e.off && e.game.tap && e.game.tap(x, y)) { more(e, 7); return true; }
      if (hit(x, y, f.x, f.y, 115)) return false; // 按着主角，是要带它飞
      if (!s) return false;
      const p = s.game.spot(); if (!p || !hit(x, y, p.x, p.y, Math.max(70, p.r || s.def.r))) return false;
      s.game.tap(); if (!s.got) { s.got = true; this.gain(p.x, p.y, 1); } else CP.audio.sfx('pop'); return false; // 风景只是应一声，手指照样能带着主角飞
    },
    draw(ctx) {
      const fitting = f.sup && f.sup.step === 'fit', fast = f.sup && f.sup.step === 'on';
      CP.art.sky(ctx, f.id, f.scroll * 190);
      if (f.sight) { ctx.save(); f.sight.game.draw(ctx); ctx.restore(); }
      // 安装特写：镜头推近，光束从主角身后散开
      const zoom = fitting ? U.ease(f.sup.t / 0.4) * (1 - U.ease((f.sup.t - 1.85) / 0.4)) : 0;
      ctx.save();
      this.gang(ctx, 1 - zoom);
      if (zoom) {
        const z = 1 + zoom * 0.5;
        ctx.translate(U.lerp(f.x, W / 2, zoom), U.lerp(f.y, H / 2 + 10, zoom)); ctx.scale(z, z); ctx.translate(-f.x, -f.y);
        ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = zoom;
        ctx.fillStyle = '#2f7d8699'; ctx.fillRect(-1700, -1700, 3400, 3400);
        ctx.rotate(CP.time * 0.35); ctx.fillStyle = '#ffe58a77';
        for (let i = 0; i < 14; i++) { ctx.rotate(TAU / 14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-110, -1500); ctx.lineTo(110, -1500); ctx.fill(); }
        ctx.restore();
      }
      if (fast) { // 速度线
        ctx.save(); ctx.strokeStyle = '#ffffffb0'; ctx.lineCap = 'round';
        for (let i = 0; i < 16; i++) {
          const x = W + 200 + CP.view.mx - ((f.scroll * 640 + i * 397) % (W + 500 + CP.view.mx * 2)), y = 95 + (i * 173) % (H - 160);
          ctx.lineWidth = 3 + i % 3 * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 110 + i % 4 * 45, y); ctx.stroke();
        }
        ctx.restore();
      }
      if (f.bow) CP.art.rainbow(ctx, W / 2, at(520, 860), at(1.5, 1.15), Math.min(1, f.bow, (6 - f.bow) * 1.5) * 0.8);
      for (const o of f.items) {
        if (o.kind === 'hoop') CP.hero.hoop(ctx, o.x, o.y, 1.15, false, o.lit);
        else if (o.kind === 'star') CP.art.star(ctx, o.x, o.y + Math.sin(CP.time * 4 + o.x / 90) * 5, 36, { glow: true, face: true });
        else CP.art.cloud(ctx, o.x, o.y, 1.15 + (o.hit ? Math.sin(o.hit * 18) * 0.12 * Math.max(0, 1 - o.hit) : 0), { face: true });
      }
      drawTrail(ctx, Math.min(save.trail, trailMax()), f.trail);
      if (f.k > 0.5) this.flair(ctx, (f.k - 0.5) * 2);
      const e = f.ev;
      if (e) { ctx.save(); ctx.translate(e.off, 0); e.game.draw(ctx); ctx.restore(); }
      f.joined.forEach((o, i) => { // 请来同行的朋友，排在主角后下方
        o.x = U.lerp(o.x, Math.max(-CP.view.mx + 60, f.x - 175 - i * 105), 0.06); o.y = U.lerp(o.y, U.clamp(f.y + (i ? -70 : 75), 90, H - 70), 0.06);
        ctx.save(); ctx.translate(o.x, o.y + Math.sin(CP.time * 2.6 + i * 2) * 8); o.draw(ctx, CP.time); ctx.restore();
      });
      if (f.pal) {
        const over = f.mates.length > 0; // 有伙伴时，小鸟飞到前面带路
        f.px = U.lerp(f.px, f.x + (over ? 165 : -175), 0.07); f.py = U.lerp(f.py, f.y - (over ? 120 : 45), 0.07);
        CP.art.bird(ctx, f.px, f.py + Math.sin(CP.time * 5) * 8, 0.8, { flap: CP.time * 3, happy: true });
      }
      CP.art.goods(ctx, CP.islands[f.id].need, f.x + (f.gift ? -28 : 4), f.y + 84 + Math.sin(CP.time * 3) * 3, 20); // 包裹里装着的好天气，从盒口探出头
      CP.art.parcel(ctx, f.x + (f.gift ? -28 : 4), f.y + 118, 0.5, f.id);
      if (f.gift) CP.art.parcel(ctx, f.x + 38, f.y + 122, 0.42, 'boss');
      if (f.seed) {
        CP.hero.booster(ctx, f.seed.x, f.seed.y + Math.sin(CP.time * 3) * 12, 1.05);
        if (f.seed.t > 2.5 && f.seed.t < 6) CP.art.hand(ctx, U.lerp(f.x, f.seed.x, (CP.time * 0.7) % 1), U.lerp(f.y, f.seed.y, (CP.time * 0.7) % 1), { press: true });
      }
      const tilt = U.clamp(f.vy / 1400, -0.25, 0.25) + (f.bump ? Math.sin(f.bump * 26) * 0.2 * f.bump : 0), hy = f.y + Math.sin(CP.time * 3) * 6;
      hero(ctx, f.x, hy, 0.92, { boost: f.k, power: fast ? 1 : 0.3, happy: f.sup ? f.k > 0.6 : f.joy > 0 || f.roll > 0,
        tilt: tilt - U.ease(1 - f.roll) * TAU * (f.roll > 0) + f.lean });
      for (const o of f.items) if (o.kind === 'hoop') CP.hero.hoop(ctx, o.x, o.y, 1.15, true, o.lit);
      if (e && e.game.front) { ctx.save(); ctx.translate(e.off, 0); e.game.front(ctx); ctx.restore(); } // 要画在主角前面的
      { const p = e && !e.over && !e.off && e.t > 3 && e.game.hand && e.game.hand(); // 小手：带着飞过去，或点一下
        if (p && p.tap) CP.art.hand(ctx, p.x, p.y, { press: CP.time % 1 < 0.5 }); else if (p && U.dist(p.x, p.y, f.x, f.y) > 90) CP.art.hand(ctx, U.lerp(f.x, p.x, (CP.time * 0.7) % 1), U.lerp(f.y, p.y, (CP.time * 0.7) % 1), { press: true }); }
      for (const o of f.pops) for (let i = 0; i < 3; i++) { ctx.save(); ctx.globalAlpha = 1 - o.t / 0.8; CP.art.star(ctx, o.x + (i - 1) * o.t * 200, o.y - Math.sin(o.t * 3.6) * 110, 30, { glow: true }); ctx.restore(); }
      ctx.restore();
      const [bx, by, bw] = at([390, 50, 500], [80, 150, 480]);
      CP.art.star(ctx, 62, 60, 32, { glow: true });
      text(ctx, String(f.stars), 128, 62, 48);
      const p = U.clamp(f.t / FLY, 0, 1);
      if (fast) { // 能量格一格格用掉，看得出还能飞多久
        const left = Math.ceil((1 - f.sup.t / 9) * 8);
        for (let i = 0; i < 8; i++) { ctx.save(); ctx.translate(235, 62); ctx.rotate(i * TAU / 8 - TAU / 4); ctx.fillStyle = i < left ? '#ffc63d' : '#ffffff66'; ctx.fillRect(17, -6, 16, 12); ctx.restore(); }
        ctx.save(); ctx.fillStyle = look(save.hero).color; ctx.beginPath(); ctx.arc(235, 62, 12, 0, TAU); ctx.fill(); ctx.restore();
      }
      ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 16; ctx.strokeStyle = '#ffffff99';
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by); ctx.stroke();
      ctx.strokeStyle = '#ffcf4a'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw * p, by); ctx.stroke(); ctx.restore();
      CP.art.island(ctx, f.id, bx + bw + 40, by + 5, 0.36, {});
      CP.art.icon(ctx, 'home', W - 65, 62, 42);
      if (!f.touched && f.t > 2 && !e && !f.seed && !f.sup) CP.art.hand(ctx, at(400, 330), fmid() + 20 + Math.sin(CP.time * 2.4) * at(110, 170), { press: true });
    },
    // 伙伴们：主角装上加速装备时，也一起装上
    gang(ctx, alpha) {
      if (!f.mates.length || alpha <= 0) return;
      ctx.save(); ctx.globalAlpha = alpha;
      f.mates.forEach((w, i) => buddy(ctx, w.id, w.x, w.y + Math.sin(CP.time * 2.6 + i * 2) * 7, 0.42, { boost: f.k, power: 0.8, happy: w.joy > 0 || f.joy > 0.3, tilt: U.clamp((f.y - w.y) / 1500, -0.1, 0.1) + f.lean }));
      ctx.restore();
    },
    // 加速飞行时，每位各有一点自己的味道（只是好看），画法在角色文件里
    flair(ctx, k) {
      const draw = look(save.hero).flair;
      if (!draw) return;
      ctx.save(); ctx.globalAlpha = k; draw(ctx, f, k); ctx.restore();
    },
    // 转了屏幕：都挪进新的范围里
    flip() {
      const to = o => { o.x = o.x * W / at(720, 1280); o.y = CP.tall ? fy(o.y) : (o.y - 230) / 1.55 + 120; };
      for (const o of [f, ...f.items, ...f.mates, ...f.trail, ...f.pops, ...f.joined, f.seed, ...[f.ev, f.sight].flatMap(b => b && b.game.things ? b.game.things() : [])]) if (o) to(o);
      f.tx = U.clamp(f.x, 130, at(950, 590)); f.ty = f.y;
      if (f.t > FLY) f.x = f.tx;
    },
    down(x, y) {
      if (homeHit(x, y)) return click('map');
      if (this.poke(x, y)) { f.press = null; f.hold = true; return; }
      f.hold = false; f.press = hit(x, y, f.x, f.y, 115) ? { x, y, t: CP.time } : null;
      this.move(x, y);
    },
    // 轻点主角：翻跟头
    up(x, y) {
      const q = f.press; f.press = null;
      if (f.hold) { f.hold = false; if (f.ev && f.ev.game.up) f.ev.game.up(x, y); return; }
      if (q && !f.sup && !f.roll && CP.time - q.t < 0.35 && U.dist(x, y, q.x, q.y) < 25) {
        f.roll = 1; CP.audio.sfx('whoosh'); CP.fx.burst(f.x, f.y, tint(), 16);
      }
    },
    move(x, y) {
      if (f.hold && f.ev && f.ev.game.move) f.ev.game.move(x, y); // 按住事件里的东西拖着走
      if (f.hold || f.t > FLY || (f.sup && f.sup.step === 'fit')) return;
      f.touched = true; f.drive = 2;
      f.tx = U.clamp(x, 130, at(950, 590)); f.ty = U.clamp(y, at(120, 230), fy(600));
    },
    // 检查工具用：马上来一件指定的事或风景；看现在的情况
    force(id) { if (events[id]) { f.seed = f.sup = null; f.k = 0; f.seeds = 9; f.plan = []; f.items = []; f.spawn = 99; f.t = 5; f.ev = open(events[id]); f.ev.g.say('hello'); } else f.sight = open(sights[id]); },
    probe: () => ({ t: f.t, x: f.x, y: f.y, stars: f.stars, plan: f.plan.slice(), ev: f.ev && { id: f.ev.def.id, t: f.ev.t, over: f.ev.over, off: f.ev.off, hand: !f.ev.over && f.ev.game.hand ? f.ev.game.hand() : null }, sight: f.sight && { id: f.sight.def.id, ...f.sight.game.spot() }, done: f.leaving }),
  };
})();
