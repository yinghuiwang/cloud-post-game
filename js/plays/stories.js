// 五座岛每趟玩哪几幕。每行是一趟，按去过的次数轮换；每一幕的写法见 js/islands/ 和 js/plays/
(function () {
  'use strict';
  const { story } = CP.kit;
  story('rain', [['seed', 'main', 'soup'], ['seed', 'main', 'feast'], ['main', 'soup', 'feast']]);
  story('hoist', [['main', 'sled', 'cone'], ['cone', 'main', 'sled'], ['sled', 'cone', 'main']]);
  story('stars', [['main', 'lantern', 'memory'], ['memory', 'main', 'lantern'], ['lantern', 'memory', 'main']]);
  story('shells', [['main', 'pearl', 'bubble'], ['bubble', 'main', 'pearl'], ['pearl', 'bubble', 'main']]);
  story('bridge', [['main', 'train', 'rails'], ['train', 'rails', 'main'], ['rails', 'main', 'train']]);
})();
