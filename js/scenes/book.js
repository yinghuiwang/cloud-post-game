// 贴纸册：上面五张贴纸，下面先是任务奖章，再往后翻是云海里认识的小岛（每种一格）。依赖 scenes/common、scenes/lands
(() => {
  const CP = window.CP, { scenes, save } = CP;
  const {
    at, L, talk, words, ISLANDS, IDS, MISSIONS, MIDS, total, pageOf, pages, text, disc, medal, still, hit, click, flips, flipHit,
    sw, swReset, swDown, swMove, swUp, swTurn, swStep, swDraw,
  } = CP.flow;

  const T = words({
    book: L('hero', '这是我们的贴纸，点一点，听听是谁送的！'),
    bookEmpty: L('hero', '送完包裹，就能得到亮晶晶的贴纸哦！'),
  });
  // 上面贴纸，下面任务奖章，一页五枚；竖版各分两排：三枚、两枚
  const SX = i => CP.tall ? (i < 3 ? 130 + i * 230 : 245 + (i - 3) * 230) : 160 + i * 240;
  const SY = i => CP.tall ? (i < 3 ? 260 : 490) : 250, MY = i => CP.tall ? (i < 3 ? 745 : 975) : 500;
  const count = (ctx, n, x, y) => { if (n > 0) text(ctx, '×' + n, x, y, 36); };
  let bookPage = 0, shake = null; // shake：刚点过的小岛 { id, t }，晃一晃
  // 下面一排：先是任务奖章，后面是云海里的小岛，每种一格。认识到哪一步看存档里同一种里走得最远的那座
  const ROW = () => [...MIDS, ...CP.lands];
  const landStage = id => Math.max(0, ...Object.values(save.lands).filter(v => v[0] === id).map(v => v[1] || 1));
  const landCount = id => Object.values(save.lands).filter(v => v[0] === id).length;
  function landCell(ctx, q, x, y) {
    const st = landStage(q.id);
    if (!st) { CP.world.glow(ctx, x, y + 22, 0.55); [0, 1, 2, 3, 4, 6, 5].forEach(i => { const [a, b] = CP.world.PUFF[i]; CP.art.cloud(ctx, x + a * 0.66, y + 22 + b * 0.66 + Math.sin(CP.time * 1.4 + i) * 2, 0.56, { face: i === 5 }); }); CP.world.sparkle(ctx, x, y + 22, 0.55); return; }
    CP.world.drawLand(ctx, q, x, y + 18, 0.78, st, { play: shake && shake.id === q.id ? 1 - shake.t : 0 });
    text(ctx, q.name, x, y + 116, 26); count(ctx, landCount(q.id), x + 84, y + 82);
  }
  let W, BFLIP; // BFLIP：翻页箭头
  CP.onStage(() => {
    W = CP.W;
    BFLIP = at([[42, 500, 1], [1238, 500, -1]], [[250, 1170, 1], [470, 1170, -1]]);
  });
  scenes.book = {
    flip: swReset, cancel() { sw.held = sw.drag = false; },
    update(dt) { swStep(dt); if (shake && (shake.t += dt / 1.2) >= 1) shake = null; },
    enter() { bookPage = 0; shake = null; swReset(); talk(total() || MIDS.some(k => save.medals[k]) || Object.keys(save.lands).length ? T.book : T.bookEmpty); },
    draw(ctx) {
      CP.art.sky(ctx, 'map', CP.time * 6);
      text(ctx, save.name ? save.name + '的贴纸册' : '贴纸册', W / 2, at(80, 78), at(64, 54));
      IDS.forEach((id, i) => {
        const n = save.stickers[id] || 0;
        CP.art.sticker(ctx, id, SX(i), SY(i), 98, { locked: !n });
        count(ctx, n, SX(i) + 84, SY(i) + 98);
      });
      flips(ctx, bookPage, pages(ROW(), 5), BFLIP);
      swDraw(ctx, 'medal', dp => pageOf(ROW(), bookPage + dp, 5).forEach((id, i) => {
        if (id.draw) return landCell(ctx, id, SX(i), MY(i));
        medal(ctx, id, SX(i), MY(i), 82, { locked: !save.medals[id] });
        count(ctx, save.medals[id] || 0, SX(i) + 84, MY(i) + 82);
        if (save.medals[id] && MISSIONS[id].toy) { // 这枚奖章带小玩具，点一下拿去乐园
          disc(ctx, SX(i) - 78, MY(i) + 88, 42, '#fffaf0'); ctx.save(); ctx.translate(SX(i) - 78, MY(i) + 88); MISSIONS[id].toy.draw(ctx, still(0.45)); ctx.restore();
        }
      }));
      CP.art.icon(ctx, 'back', 75, 75, 48);
      CP.art.icon(ctx, 'album', W - 70, 75, 48);
    },
    can: () => [bookPage > 0, bookPage < pages(ROW(), 5) - 1],
    turn(d) { bookPage += d; swTurn('medal', d); },
    down(x, y) { swDown(x, y, y > at(375, 610) ? 'medal' : ''); },
    move(x, y) { swMove(x, y, this.can()); },
    up(x) { const d = swUp(x, this.can()); if (d === 'tap') this.tap(sw.x, sw.y); else if (d) this.turn(d); },
    tap(x, y) {
      if (hit(x, y, 75, 75, 72)) return click('map');
      if (hit(x, y, W - 70, 75, 70)) return click('toys');
      const turn = flipHit(x, y, bookPage, pages(ROW(), 5), BFLIP);
      if (turn) return this.turn(turn);
      const row = pageOf(ROW(), bookPage, 5), land = row.find((q, k) => q.draw && hit(x, y, SX(k), MY(k) + 20, 112));
      if (land) { // 认识的小岛晃一晃，咕咚再介绍一遍；还盖着云的，提醒去云海里找
        if (landStage(land.id)) { shake = { id: land.id, t: 0 }; CP.audio.sfx('star'); CP.fx.burst(x, y); talk(land.line); } else { CP.audio.sfx('pop'); talk(CP.flow.T.asleep); }
        return;
      }
      const gift = row.find((id, k) => !id.draw && MISSIONS[id].toy && save.medals[id] && hit(x, y, SX(k) - 78, MY(k) + 88, 52));
      if (gift) return click('toys', { add: gift });
      const j = row.find((id, k) => !id.draw && hit(x, y, SX(k), MY(k) + 20, 112));
      if (j) {
        if (save.medals[j]) { CP.audio.sfx('star'); CP.fx.burst(x, y, MISSIONS[j].color); talk(MISSIONS[j].thanks); }
        else { CP.audio.sfx('pop'); talk(T.medalLocked); }
        return;
      }
      const i = IDS.findIndex((id, k) => hit(x, y, SX(k), SY(k), at(118, 112)));
      if (i < 0) return;
      if (save.stickers[IDS[i]]) { CP.audio.sfx('star'); CP.fx.burst(x, y); talk(ISLANDS[IDS[i]].thanks); }
      else { CP.audio.sfx('pop'); talk(T.locked); }
    },
  };
})();
