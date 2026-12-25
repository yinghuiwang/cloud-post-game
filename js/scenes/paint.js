// 打扮主角：桨叶颜色、帽子、拖尾。依赖 scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const { at, TAU, L, talk, words, IDS, trailMax, look, tint, hero, disc, shape, poly, drawTrail, hit, click } = CP.flow;

  const T = words({
    paint: L('hero', '帮我打扮打扮吧！点我，我还会变身哦！'),
    pretty: L('hero', '哇，我好喜欢这个！', '嘿嘿，我是不是很神气？', '换上新的，我觉得能飞得更高！'),
    hatLocked: L('hero', '送完这座岛的包裹，就能戴这顶帽子啦！'),
    trailLocked: L('hero', '再接一些星星，就能用这个啦！'),
  });
  const BLADES = ['', '#ff7f5c', '#ffe04f', '#6bb8ff', '#a9dd5b', '#ffffff']; // 桨叶颜色，'' 为原色
  const HATS = ['', ...IDS];
  const hatAt = i => CP.tall ? [140 + (i % 3) * 220, 905 + Math.floor(i / 3) * 130] : [100 + (i % 2) * 135, 215 + Math.floor(i / 2) * 135];
  const trailAt = i => CP.tall ? [120 + i * 160, 1185] : [1165, 175 + i * 120];
  const bladeAt = i => CP.tall ? [140 + (i % 3) * 220, 625 + Math.floor(i / 3) * 135] : [215 + i * 170, 638];
  const MIRROR = () => at([660, 335, 1.45], [360, 330, 1.35]);
  const dress = { t: 9, robot: false };
  scenes.paint = {
    enter() { dress.t = 9; dress.robot = false; talk(T.paint); },
    update(dt) { dress.t += dt; },
    draw(ctx) {
      CP.art.sky(ctx, 'title', CP.time * 20);
      const k = U.clamp(dress.t / 1.8, 0, 1), [hx, hy, hs] = MIRROR(), y = hy + Math.sin(CP.time * 2) * 8;
      if (save.trail) {
        const pts = [];
        for (let i = 0; i < 60; i++) pts.push({ x: hx - at(330, 300) + i * 4, y: y + Math.sin(i / 9 + CP.time * 3) * 18, n: i * 0.3 + CP.time * 2 });
        drawTrail(ctx, Math.min(save.trail, trailMax()), pts);
      }
      hero(ctx, hx, y, hs, { morph: dress.robot ? k : 1 - k, happy: true });
      BLADES.forEach((c, i) => { // 小桨叶慢慢转
        const [x, by] = bladeAt(i), on = c === save.paint;
        disc(ctx, x, by, on ? 60 : 55, on ? '#fff0b3' : '#fffaf0', on);
        ctx.save(); ctx.translate(x, by); ctx.rotate(CP.time * (on ? 1.6 : 0.4) + i); ctx.lineJoin = 'round';
        for (let j = 0; j < 3; j++) { ctx.rotate(TAU / 3); shape(ctx, c || look(save.hero).blade, 4, poly(ctx, [6, -7], [43, -12], [43, 9], [6, 5])); if (!c) shape(ctx, look(save.hero).tip, 0, poly(ctx, [33, -9], [41, -10], [41, 7], [33, 6.5])); }
        shape(ctx, '#ffffff', 4, () => ctx.arc(0, 0, 9, 0, TAU)); ctx.restore();
      });
      HATS.forEach((id, i) => {
        const [x, hy] = hatAt(i);
        if (id && !save.stickers[id]) return CP.art.sticker(ctx, id, x, hy, 50, { locked: true });
        disc(ctx, x, hy, 56, '#fffaf0', save.hat === id);
        ctx.save(); ctx.beginPath(); ctx.arc(x, hy, 53, 0, TAU); ctx.clip(); // 只露出头顶，帽子看得更清楚
        hero(ctx, x, hy + 74, 0.7, { morph: 1, hat: id }); ctx.restore();
      });
      for (let i = 0; i < 4; i++) {
        const [x, ty] = trailAt(i), open = i < trailMax();
        disc(ctx, x, ty, 50, open ? '#8fd6ee' : '#c9d3d8', open && save.trail === i + 1);
        if (open) {
          const pts = [];
          for (let j = 0; j < 16; j++) pts.push({ x: x - 32 + j * 4.2, y: ty, n: j * 0.5 });
          drawTrail(ctx, i + 1, pts);
        } else CP.art.star(ctx, x, ty, 24, { color: '#eef2f4' });
      }
      CP.art.icon(ctx, 'back', 75, 75, 48);
    },
    down(x, y) {
      if (hit(x, y, 75, 75, 66)) return click('map');
      const wear = (k, v) => { save[k] = v; CP.persist(); CP.audio.sfx('good'); CP.fx.burst(MIRROR()[0], MIRROR()[1] - 135, tint(), 24); talk(T.pretty); };
      const h = HATS.findIndex((id, i) => hit(x, y, ...hatAt(i), 64));
      if (h >= 0) { if (h && !save.stickers[HATS[h]]) { CP.audio.sfx('pop'); talk(T.hatLocked); } else wear('hat', HATS[h]); return; }
      const r = [0, 1, 2, 3].findIndex(i => hit(x, y, ...trailAt(i), 60));
      if (r >= 0) { if (r >= trailMax()) { CP.audio.sfx('pop'); talk(T.trailLocked); } else wear('trail', save.trail === r + 1 ? 0 : r + 1); return; }
      const c = BLADES.findIndex((_, i) => hit(x, y, ...bladeAt(i), at(78, 66)));
      if (c >= 0) return wear('paint', BLADES[c]);
      if (hit(x, y, MIRROR()[0], MIRROR()[1], 210) && dress.t > 1.9) { dress.robot = !dress.robot; dress.t = 0; CP.audio.sfx('transform'); talk(T.morph); }
    },
  };
})();
