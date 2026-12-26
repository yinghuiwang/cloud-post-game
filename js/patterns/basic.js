// 花纹：印在机身主色的面板上，颜色跟着孩子选的副色走。条纹一开始就有，其余的第二次送完那座岛得到
// 加一种：CP.hero.pattern(id, { w, h, rot, tile(色) 返回铺满一格的 SVG, from })，见 docs/extend/workshop.md
(function () {
  'use strict';
  const add = window.CP.hero.pattern;
  const star = (x, y, r) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.46 : r; return (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); }).join('L') + 'Z';
  add('stripe', { w: 46, rot: 28, tile: c => `<rect width="19" height="46" fill="${c}" opacity=".34"/>` });
  add('dots', { w: 50, from: { id: 'rain', n: 2 }, tile: c => `<g fill="${c}" opacity=".4"><circle cx="13" cy="13" r="9"/><circle cx="38" cy="38" r="9"/></g>` });
  add('zig', { w: 48, h: 34, from: { id: 'hoist', n: 2 }, tile: c => `<path d="M0 24L12 8L24 24L36 8L48 24" fill="none" stroke="${c}" stroke-width="8" stroke-linejoin="round" opacity=".38"/>` });
  add('star', { w: 72, rot: -12, from: { id: 'stars', n: 2 }, tile: c => `<g fill="${c}" opacity=".45"><path d="${star(18, 18, 14)}"/><path d="${star(54, 54, 14)}"/></g>` });
  add('wave', { w: 60, h: 30, from: { id: 'shells', n: 2 }, tile: c => `<path d="M0 15Q15 0 30 15T60 15" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" opacity=".38"/>` });
  add('check', { w: 52, from: { id: 'bridge', n: 2 }, tile: c => `<g fill="${c}" opacity=".3"><rect width="26" height="26"/><rect x="26" y="26" width="26" height="26"/></g>` });
})();
