// 休息：天黑了，大家打哈欠；不强制退出。依赖 scenes/common
(() => {
  const CP = window.CP, { scenes, save } = CP;
  const { state, at, TAU, INK, L, talk, words, mates, buddy, text, shape, tapHand, hit, click } = CP.flow;

  const T = words({
    rest: L('hero', '哈——啊，我的桨叶有点累了。我们喝口水，看看远远的地方吧。', '飞了好久呀，我想眯一会儿。你也去伸个大懒腰吧！'),
    lamps: L('hero', '点一点小灯，帮大家关灯睡觉吧。'),
    night: L('hero', '灯都关好啦。晚安，小队长。'),
  });
  // 点一点小灯，伙伴就睡着；不点也会慢慢自己睡着。全睡着以后才出现“醒来”
  let nap = null;
  let W, NAP, NB; // NAP：每位睡觉的位置 [x, y, 大小]；NB：醒来按钮
  CP.onStage(() => {
    W = CP.W;
    NAP = at([[640, 385, 1.3], [230, 500, 0.62], [1040, 430, 0.62], [235, 200, 0.62]], [[340, 560, 1.3], [170, 930, 0.62], [540, 960, 0.62], [180, 260, 0.62]]); NB = at([1160, 620], [600, 1190]);
  });
  function lantern(ctx, x, y, k) { // k：亮度
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = ctx.lineCap = 'round';
    if (k > 0) { const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 120); g.addColorStop(0, `rgba(255,226,140,${0.75 * k})`); g.addColorStop(1, 'rgba(255,226,140,0)'); ctx.fillStyle = g; ctx.fillRect(-120, -120, 240, 240); }
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -30, 13, Math.PI, 0); ctx.stroke();
    shape(ctx, '#7d8db8', 5, () => ctx.ellipse(0, 0, 25, 29, 0, 0, TAU));
    ctx.globalAlpha = k; shape(ctx, '#ffe38a', 5, () => ctx.ellipse(0, 0, 25, 29, 0, 0, TAU)); ctx.globalAlpha = 1;
    for (const q of [-28, 28]) shape(ctx, '#e8a24a', 4, () => ctx.ellipse(0, q, 17, 6, 0, 0, TAU));
    ctx.restore();
  }
  scenes.rest = {
    flip() { nap.list.forEach((o, i) => { [o.x, o.y, o.s] = NAP[i]; }); },
    enter() {
      state.sinceRest = 0;
      nap = { t: 0, idle: 0, end: 0, asked: false, list: [save.hero, ...mates()].map((id, i) => ({ id, x: NAP[i][0], y: NAP[i][1], s: NAP[i][2], off: 0 })) };
      const mine = nap;
      CP.audio.music('night');
      talk(T.rest).then(() => { if (CP.sceneName === 'rest' && nap === mine && !mine.end && !mine.asked) { mine.asked = true; talk(T.lamps); } });
    },
    lampAt: o => [o.x + 165 * o.s + 12, o.y + 118 * o.s + 14],
    sleep(o, quiet) {
      o.off = 0.01; nap.idle = quiet ? 13 : 0; nap.asked = true;
      CP.audio.sfx('click'); CP.audio.note(Math.max(0, nap.list.filter(q => !q.off).length));
      if (nap.list.every(q => q.off)) { nap.end = 0.01; talk(T.night); }
    },
    update(dt) {
      nap.t += dt; nap.idle += dt;
      for (const o of nap.list) if (o.off) o.off = Math.min(1, o.off + dt * 1.4);
      if (nap.end) nap.end += dt;
      else if (nap.idle > 17) this.sleep(nap.list.slice().reverse().find(o => !o.off), true); // 没人点，就一个接一个自己睡着
    },
    draw(ctx) {
      CP.art.sky(ctx, 'stars', CP.time * 5);
      const dark = nap.list.reduce((n, o) => n + o.off, 0) / nap.list.length;
      CP.art.cloud(ctx, W / 2, NAP[0][1] + 135, at(3.2, 2.9), {});
      for (const o of nap.list.slice().reverse()) {
        const big = o.id === save.hero, y = o.y + Math.sin(CP.time * 1.1 + o.x) * 5;
        if (!big) CP.art.cloud(ctx, o.x, o.y + 62, 1.7, {});
        buddy(ctx, o.id, o.x, y, o.s, { mode: 'heli', sleepy: o.off > 0.3 });
      }
      ctx.fillStyle = `rgba(16,20,58,${0.42 * dark})`; CP.flood(ctx);
      for (const o of nap.list) {
        lantern(ctx, ...this.lampAt(o), 1 - o.off);
        if (o.off >= 1) for (let i = 0; i < 2; i++) {
          const k = (CP.time * 0.3 + i / 2 + o.x * 0.01) % 1, z = 0.5 + o.s * 0.5;
          ctx.save(); ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9; text(ctx, 'Z', o.x + 115 * o.s + k * 70, o.y - 70 * o.s - k * 110 * z, (24 + k * 26) * z, '#fff', '#5a5aa8'); ctx.restore();
        }
      }
      if (nap.end > 4) CP.art.icon(ctx, 'play', ...NB, at(48, 60));
      const o = nap.list.find(q => !q.off);
      if (o && nap.idle > 6) { const [x, y] = this.lampAt(o); tapHand(ctx, x + 10, y + 14); }
    },
    down(x, y) {
      if (nap.end > 4 && hit(x, y, ...NB, 85)) return click('map', { wake: true });
      const o = nap.list.slice().reverse().find(q => hit(x, y, q.x, q.y, 165 * q.s + 25) || hit(x, y, ...this.lampAt(q), 60));
      if (o && !o.off) return this.sleep(o);
      if (o) { CP.audio.note(0); return; } // 睡着了就不吵醒
      if (!nap.end) CP.audio.sfx('star');
      CP.fx.burst(x, y, '#fff3b0', nap.end ? 3 : 8);
    },
  };
})();
