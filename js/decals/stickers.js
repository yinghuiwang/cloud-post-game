// 贴花：得到过的贴纸和奖章，都能贴到机身上。依赖 scenes/common
// 加一种：CP.hero.decal(id, { draw(ctx, r), from })，见 docs/extend/workshop.md
(function () {
  'use strict';
  const CP = window.CP, { IDS, MIDS, medal } = CP.flow;
  IDS.forEach(id => CP.hero.decal(id, { from: { id }, draw: (c, r) => CP.art.sticker(c, id, 0, 0, r, {}) }));
  MIDS.forEach(id => CP.hero.decal('m' + id, { from: { id }, draw: (c, r) => medal(c, id, 0, -r * 0.2, r * 0.82) }));
})();
