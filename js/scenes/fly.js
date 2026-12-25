// 飞行：接星星、三种偶遇、超级形态、伙伴编队。依赖 scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const {
    state, at, TAU, L, each, talk, voice, words, readyGame, mates, trailMax, look, tint, hero, buddy, text, drawTrail, hit, homeHit,
    click,
  } = CP.flow;

  const T = words({
    mate: each('mate'),
    go: each('go'),
    storm: L('hero', '咦，乌云在生闷气，我们靠近点，吹吹它！'),
    stormOk: L('hero', '呼——！哇，彩虹出来啦！'),
    bird: L('hero', '有只小鸟！停在它旁边，陪陪它吧。'),
    birdOk: L('hero', '小鸟跟我们一起飞啦！'),
    balloon: L('hero', '气球上挂着礼物，快去接住它！'),
    balloonOk: L('hero', '接到啦！里面全是亮晶晶的星星！'),
    seed: L('hero', '哇，是能量核！快接住它！'),
    superGo: each('superGo'),
    superOn: L('hero', '呼——！飞得好快呀！冲过灯环！', '抓稳咯，我们加速啦！'),
    superOff: L('hero', '嘿嘿，变回来啦！刚才真痛快！'),
  });
  const FLY = 23; // 秒
  const TOP = () => look(save.hero).speed; // 超级形态的速度
  let f, lastSkip = ''; // f：这一趟飞行的全部状态
  let W, H;
  CP.onStage(() => { W = CP.W; H = CP.H; });
  // 飞行的上下范围：竖版更高，按比例拉开；mid 是正中
  const fy = y => CP.tall ? 230 + (y - 120) * 1.55 : y;
  const fmid = () => fy(360);
  const SHAPES = [
    i => [i * 120, 0], i => [i * 120, Math.sin(i * 1.3) * 90],
    i => [i * 120, -Math.sin(i / 4 * Math.PI) * 130], i => [180 + Math.cos(i / 5 * TAU) * 110, Math.sin(i / 5 * TAU) * 110],
  ];
  scenes.fly = {
    enter({ id }) {
      readyGame(id); // 飞行时把下一关的台词先下好
      // 三种偶遇里每趟出两种，轮流缺席
      const skip = U.pick(['storm', 'bird', 'balloon'].filter(k => k !== lastSkip));
      lastSkip = skip;
      f = { id, t: 0, x: -150 - CP.view.mx, y: fmid(), tx: at(330, 260), ty: fmid(), vy: 0, items: [], spawn: 1.2, wave: Math.floor(Math.random() * 4), stars: 0, bump: 0, joy: 0,
        touched: false, leaving: false, ev: null, plan: U.shuffle(['storm', 'bird', 'balloon'].filter(k => k !== skip)), pal: 0, gift: 0, bow: 0, trail: [], n: 0, said: false, mates: mates().map((id, i) => ({ id, x: -260 - CP.view.mx - i * 120, y: fmid(), joy: 0 })),
        seed: null, seeds: 0, sup: null, m: 0, k: 0, lean: 0, scroll: 0, pops: [], calm: 0, combo: 0, roll: 0, press: null };
      CP.audio.music(id === 'stars' ? 'night' : 'fly');
      voice('start', T.go);
    },
    update(dt) {
      const speed = this.boost(dt);
      f.scroll += dt * speed;
      if (!f.sup) f.t += dt; // 超级形态是额外的时间，不占路程
      f.roll = Math.max(0, f.roll - dt / 0.7);
      f.bump = Math.max(0, f.bump - dt); f.joy = Math.max(0, f.joy - dt); f.bow = Math.max(0, f.bow - dt);
      const ending = f.t > FLY;
      if (ending) { f.tx = W + 320 + CP.view.mx; f.ty = fy(330); }
      const k = 1 - Math.exp(-dt * (ending ? 1.6 : 5)), oy = f.y;
      f.x = U.lerp(f.x, f.tx, k); f.y = U.lerp(f.y, f.ty, k);
      f.vy = U.lerp(f.vy, (f.y - oy) / Math.max(dt, 0.001), 0.2);
      f.lean = U.lerp(f.lean, f.sup && f.sup.step === 'on' ? 0.42 : 0, 1 - Math.exp(-dt * 5));
      this.follow(dt);
      for (const p of f.trail) p.x -= 300 * speed * dt;
      f.trail.push({ x: f.x - 90, y: f.y, n: f.n += 0.3 });
      if (f.trail.length > 60) f.trail.shift();

      // 偶遇：第 6.5、13.5 秒
      if (!f.ev && !f.seed && !f.sup && f.plan.length && f.t > (f.plan.length === 2 ? 6.5 : 13.5) && (f.plan.length === 2 || !f.mates.length || (f.said && f.calm > 3.5))) {
        const kind = f.plan.shift();
        f.ev = { kind, t: 0, x: W + 200 + CP.view.mx, y: fy(U.rand(230, 420)), p: 0, ok: 0 };
        talk(T[kind]);
      }
      f.calm += dt;
      if (f.ev) this.meet(f.ev, dt);

      f.spawn -= dt;
      if (f.spawn <= 0 && !f.ev && !f.sup && f.t < FLY - 4) {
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
        if (o.kind === 'star' && U.dist(o.x, o.y, f.x, f.y) < 125) { o.dead = true; this.gain(o.x, o.y, 1); }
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
      // 第一场偶遇过后，伙伴说一句
      if (!f.said && f.mates.length && f.plan.length < 2 && !f.ev && !f.sup && (f.calm > 1.8 || (f.calm > 0.4 && !CP.speaking))) { f.said = true; f.calm = 0; talk(T.mate, U.pick(f.mates).id); }
    },
    // 能量核与超级形态；返回世界的速度倍数
    boost(dt) {
      if (!f.sup) {
        if (!f.seed && !f.ev && f.seeds < 2 && f.t > (f.seeds ? 11 : 3.4) && f.t < 14) {
          f.seeds++; f.seed = { x: W + 120 + CP.view.mx, y: fy(U.rand(260, 420)), t: 0 }; talk(T.seed);
        }
        const q = f.seed;
        if (!q) return 1;
        q.t += dt;
        if (q.t < 7) q.x = U.lerp(q.x, at(760, 520), 1 - Math.exp(-dt * 2)); else q.x -= 330 * dt;
        if (q.t > 0.6 && U.dist(q.x, q.y, f.x, f.y) < 165) {
          f.seed = null; f.seeds = 2; f.combo = 0; f.roll = 0;
          f.sup = { step: 'morph', t: 0, mark: 0, wave: 0 };
          CP.audio.sfx('transform'); CP.fx.burst(q.x, q.y, '#ffd84d', 30); talk(T.superGo);
        } else if (q.x < -150 - CP.view.mx) f.seed = null;
        return 1;
      }
      const u = f.sup;
      u.t += dt;
      if (u.step === 'morph') {
        f.m = U.clamp((u.t - 0.2) / 1.15, 0, 1); f.k = U.clamp((u.t - 1.35) / 1.4, 0, 1);
        f.tx = at(470, 330); f.ty = fy(370);
        // 每扣上一块装甲，响一声、亮一下
        const marks = [0.12, 0.34, 0.5, 0.68, 0.86];
        if (u.mark < marks.length && f.k > marks[u.mark]) {
          CP.audio.sfx(['pop', 'pop', 'click', 'star', 'good'][u.mark++]);
          CP.fx.burst(f.x, f.y, U.pick(['#ffd84d', '#6ff2ff', '#ffffff']), 12);
        }
        if (u.t > 3) { u.step = 'on'; u.t = 0; CP.audio.sfx('whoosh'); talk(T.superOn); }
        return 0.2;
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
        if (u.t > 9) { u.step = 'off'; u.t = 0; CP.audio.sfx('grow'); CP.fx.burst(f.x, f.y, tint(), 34); talk(T.superOff); }
        return U.lerp(1, TOP(), U.ease(u.t / 0.6));
      }
      f.k = 1 - U.clamp(u.t / 0.6, 0, 1); f.m = 1 - U.clamp((u.t - 0.55) / 0.9, 0, 1);
      if (u.t > 1.5) { f.sup = null; f.m = f.k = 0; f.spawn = 0.6; }
      return U.lerp(TOP(), 1, U.ease(u.t / 1.5));
    },
    gain(x, y, n) {
      f.stars += n; f.joy = 0.6; CP.audio.sfx('star'); CP.fx.burst(x, y, '#ffd84d', 9 + n * 2);
    },
    // 三种偶遇：来到面前等一会儿，没理它就自己飘走
    meet(e, dt) {
      e.t += dt;
      const near = U.dist(e.x, e.y, f.x, f.y);
      if (e.ok) {
        e.ok += dt;
        if (e.kind === 'storm') { e.x += 420 * dt; e.y -= 60 * dt; }
      } else if (e.t < 6.5) {
        e.x = U.lerp(e.x, at(800, 560), 1 - Math.exp(-dt * 2.2));
        const reach = e.kind === 'storm' ? 380 : e.kind === 'bird' ? 260 : 190;
        if (near < reach && e.t > 1) {
          if (!e.p && e.kind === 'storm') CP.audio.sfx('whoosh');
          e.p += dt / (e.kind === 'storm' ? 1.3 : e.kind === 'bird' ? 0.9 : 0.1);
        }
        if (e.p >= 1) {
          e.ok = 0.001; f.joy = 1.5;
          CP.audio.sfx('good');
          talk(T[e.kind + 'Ok']);
          if (e.kind === 'storm') { f.bow = 6; this.gain(e.x, e.y, 3); }
          else if (e.kind === 'bird') { f.pal = 1; f.px = e.x; f.py = e.y; this.gain(e.x, e.y, 3); }
          else { f.gift = 1; this.gain(e.x, e.y, 5); }
        }
      } else e.x -= 320 * dt;
      if (e.ok > 1.6 || e.x < -250 - CP.view.mx) { f.ev = null; f.calm = 0; f.spawn = 0.3; }
    },
    draw(ctx) {
      const morphing = f.sup && f.sup.step === 'morph', fast = f.sup && f.sup.step === 'on';
      CP.art.sky(ctx, f.id, f.scroll * 190);
      // 变身特写：镜头推近，光束从主角身后散开
      const zoom = morphing ? U.ease(f.sup.t / 0.5) * (1 - U.ease((f.sup.t - 2.4) / 0.5)) : 0;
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
      if (e) {
        const bob = Math.sin(CP.time * 3) * 10;
        if (e.kind === 'storm') {
          CP.art.cloud(ctx, e.x + (e.p && !e.ok ? Math.sin(CP.time * 40) * 5 : 0), e.y + bob, 1.9, { face: true, mood: e.ok ? '' : 'grumpy' });
          if (e.p && !e.ok) { // 桨叶吹出的风
            ctx.save(); ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 7; ctx.lineCap = 'round';
            for (let i = 0; i < 5; i++) {
              const q = (CP.time * 1.8 + i / 5) % 1, x = U.lerp(f.x + 100, e.x - 90, q), y = U.lerp(f.y, e.y, q) + (i - 2) * 28;
              ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 28, y - 16, x + 60, y); ctx.stroke();
            }
            ctx.restore();
          }
        } else if (e.kind === 'bird') {
          if (!e.ok) {
            CP.art.bird(ctx, e.x, e.y + bob, 1.2, { flap: CP.time * 3, happy: e.p > 0 });
            if (e.p) { ctx.save(); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(e.x, e.y + bob, 85, -TAU / 4, -TAU / 4 + TAU * e.p); ctx.stroke(); ctx.restore(); }
          }
        } else if (!e.ok) CP.art.balloon(ctx, e.x, e.y + bob, 1.3, { color: '#ff8f6b', parcel: f.id });
        if (!e.ok && e.t > 3 && e.t < 6.5 && !e.p) CP.art.hand(ctx, U.lerp(f.x, e.x, (CP.time * 0.7) % 1), U.lerp(f.y, e.y, (CP.time * 0.7) % 1), { press: true });
      }
      if (f.pal) {
        const over = f.mates.length > 0; // 有伙伴时，小鸟飞到前面带路
        f.px = U.lerp(f.px, f.x + (over ? 165 : -175), 0.07); f.py = U.lerp(f.py, f.y - (over ? 120 : 45), 0.07);
        CP.art.bird(ctx, f.px, f.py + Math.sin(CP.time * 5) * 8, 0.8, { flap: CP.time * 3, happy: true });
      }
      const tuck = U.ease(f.m) * 34, ph = 1 - f.m * 0.25; // 变身后包裹换到身侧，不挡住身体
      CP.art.parcel(ctx, f.x + (f.gift ? -28 : 4) + tuck * 2.6, f.y + 118 - tuck, 0.5 * ph, f.id);
      if (f.gift) CP.art.parcel(ctx, f.x + 38 + tuck * 2.6, f.y + 122 - tuck * 0.6, 0.42 * ph, 'stars');
      if (f.seed) {
        CP.hero.energy(ctx, f.seed.x, f.seed.y + Math.sin(CP.time * 3) * 12, 1.05);
        if (f.seed.t > 3 && f.seed.t < 7) CP.art.hand(ctx, U.lerp(f.x, f.seed.x, (CP.time * 0.7) % 1), U.lerp(f.y, f.seed.y, (CP.time * 0.7) % 1), { press: true });
      }
      const tilt = U.clamp(f.vy / 1400, -0.25, 0.25) + (f.bump ? Math.sin(f.bump * 26) * 0.2 * f.bump : 0), hy = f.y + Math.sin(CP.time * 3) * 6;
      hero(ctx, f.x, hy - (morphing ? Math.sin(f.m * Math.PI) * 24 : 0), 0.92, { morph: f.m, sup: f.m === 1 ? f.k : 0, power: fast ? 1 : f.k * 0.5, happy: f.sup ? f.k > 0.6 : f.joy > 0 || f.roll > 0,
        tilt: (tilt - U.ease(1 - f.roll) * TAU * (f.roll > 0)) * (1 - f.m * 0.6) + f.lean });
      for (const o of f.items) if (o.kind === 'hoop') CP.hero.hoop(ctx, o.x, o.y, 1.15, true, o.lit);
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
    // 伙伴们：平时是小直升机，主角变身时一起变
    gang(ctx, alpha) {
      if (!f.mates.length || alpha <= 0) return;
      ctx.save(); ctx.globalAlpha = alpha;
      f.mates.forEach((w, i) => buddy(ctx, w.id, w.x, w.y + Math.sin(CP.time * 2.6 + i * 2) * 7, 0.42, { morph: f.m, sup: f.m === 1 ? f.k : 0, power: 0.8, happy: w.joy > 0 || f.joy > 0.3, tilt: U.clamp((f.y - w.y) / 1500, -0.1, 0.1) + f.lean }));
      ctx.restore();
    },
    // 超级飞行时，每位各有一点自己的味道（只是好看），画法在角色文件里
    flair(ctx, k) {
      const draw = look(save.hero).flair;
      if (!draw) return;
      ctx.save(); ctx.globalAlpha = k; draw(ctx, f, k); ctx.restore();
    },
    // 转了屏幕：都挪进新的范围里
    flip() {
      const to = o => { o.x = o.x * W / at(720, 1280); o.y = CP.tall ? fy(o.y) : (o.y - 230) / 1.55 + 120; };
      for (const o of [f, ...f.items, ...f.mates, ...f.trail, ...f.pops, f.seed, f.ev]) if (o) to(o);
      f.tx = U.clamp(f.x, 130, at(950, 590)); f.ty = f.y;
      if (f.t > FLY) f.x = f.tx;
    },
    down(x, y) {
      if (homeHit(x, y)) return click('map');
      f.press = hit(x, y, f.x, f.y, 115) ? { x, y, t: CP.time } : null;
      this.move(x, y);
    },
    // 轻点主角：翻跟头
    up(x, y) {
      const q = f.press; f.press = null;
      if (q && !f.sup && !f.roll && CP.time - q.t < 0.35 && U.dist(x, y, q.x, q.y) < 25) {
        f.roll = 1; CP.audio.sfx('whoosh'); CP.fx.burst(f.x, f.y, tint(), 16);
      }
    },
    move(x, y) {
      if (f.t > FLY || (f.sup && f.sup.step === 'morph')) return;
      f.touched = true;
      f.tx = U.clamp(x, 130, at(950, 590)); f.ty = U.clamp(y, at(120, 230), fy(600));
    },
  };
})();
