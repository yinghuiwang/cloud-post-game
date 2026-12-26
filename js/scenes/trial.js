// 试飞场：从叮当工厂出来试一试新打扮。没有目标、没有输赢，也不算星星：手指带着飞，接星星、穿灯环，点一下主角按喇叭
// 在这里的时间和工厂里的一起算（见 workshop.js 的 REST）。依赖 scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const { state, at, L, talk, words, hero, drawTrail, trailMax, tapHand, hit, click } = CP.flow;
  const T = words({ testGo: L('hero', '试飞开始！用手指带我飞吧，点点我还会按喇叭！') });
  let f;
  const horn = () => ((save.looks[save.hero] || {}).horn) || '';
  scenes.trial = {
    enter() { f = { t: 0, x: -140, y: CP.H / 2, tx: at(380, 300), ty: CP.H / 2, vy: 0, items: [], next: 1, n: 0, pts: [], idle: 0, joy: 0 }; CP.audio.music('fly'); talk(T.testGo); },
    update(dt) {
      f.t += dt; f.idle += dt; f.joy = Math.max(0, f.joy - dt); state.shop = (state.shop || 0) + dt;
      const q = 1 - Math.exp(-dt * 6), oy = f.y; f.x = U.lerp(f.x, f.tx, q); f.y = U.lerp(f.y, f.ty, q); f.vy = U.lerp(f.vy, (f.y - oy) / Math.max(dt, 0.001), 0.2);
      for (const p of f.pts) p.x -= 420 * dt;
      f.pts.unshift({ x: f.x - 96, y: f.y + 8, n: f.t * 3 }); if (f.pts.length > 44) f.pts.pop();
      if ((f.next -= dt) <= 0) { f.next = 0.85; f.items.push({ kind: ++f.n % 6 ? 'star' : 'hoop', x: CP.W + 120 + CP.view.mx, y: U.rand(150, CP.H - 170) }); }
      for (const o of f.items) {
        o.x -= 300 * dt;
        if (o.kind === 'star' && U.dist(o.x, o.y, f.x, f.y) < 125 + CP.hero.bonus(save.hero)) { o.dead = true; f.joy = 0.6; CP.audio.sfx('star'); CP.fx.burst(o.x, o.y, '#ffd84d', 11); }
        if (o.kind === 'hoop' && !o.done && o.x < f.x) { o.done = true; if (Math.abs(o.y - f.y) < 100) { o.lit = true; f.joy = 1; CP.audio.sfx('good'); CP.fx.burst(o.x, o.y, '#fff3a8', 22); } }
      }
      f.items = f.items.filter(o => !o.dead && o.x > -200 - CP.view.mx);
    },
    draw(ctx) {
      CP.art.sky(ctx, 'rain', f.t * 120);
      for (const o of f.items) if (o.kind === 'hoop') CP.hero.hoop(ctx, o.x, o.y, 1, false, o.lit);
      if (save.trail) drawTrail(ctx, Math.min(save.trail, trailMax()), f.pts);
      hero(ctx, f.x, f.y + Math.sin(f.t * 2.4) * 6, 0.8, { mode: 'heli', tilt: U.clamp(f.vy * 0.0007, -0.25, 0.25), happy: f.joy > 0 });
      for (const o of f.items) if (o.kind === 'hoop') CP.hero.hoop(ctx, o.x, o.y, 1, true, o.lit); else CP.art.star(ctx, o.x, o.y + Math.sin(CP.time * 4 + o.x / 90) * 5, 36, { glow: true, face: true });
      CP.art.icon(ctx, 'back', 75, 75, 48);
      if (f.idle > 5) tapHand(ctx, f.x + 60, f.y + 50); // 停手了：提醒可以点主角
    },
    steer(x, y) { f.tx = U.clamp(x, 120, CP.W - 120); f.ty = U.clamp(y, 120, CP.H - 120); },
    down(x, y) {
      f.idle = 0;
      if (hit(x, y, 75, 75, 66)) return click('workshop', { zone: 'fly' });
      if (hit(x, y, f.x, f.y, 115)) { CP.audio.honk(horn(), save.hero); f.joy = 0.9; CP.fx.burst(f.x + 60, f.y - 60, '#ffd84d', 8); }
      this.steer(x, y);
    },
    move(x, y) { f.idle = 0; this.steer(x, y); },
  };
})();
