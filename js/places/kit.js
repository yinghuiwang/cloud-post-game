// 每个任务发生的地方：天心岛周围一座真的小岛，地图和云海里都在同一处。只依赖 kit、missions。写法见 docs/extend/mission.md
// CP.kit.place(id, { col: [草地, 草边, 岩石], draw(c, t, p, n) })
//   draw 画地标，地面在 y=0，约 180 宽、120 高（和 lands.js 的小岛一样）；t 时间，p 点它之后的晃动 0~1，n 做完过几次（0~3），越多越热闹
// 位置写在 SPOTS：[世界 x, 世界 y] 是云海里的位置，横版地图按比例换算；后面的 [x, y] 是竖版地图上的位置，不写也按比例换算
// 避开了 lands.js 里会出现小岛的格子；没写位置的新任务依次用 SPARE 里的
(() => {
  const CP = window.CP, places = CP.places = {};
  const SPOTS = {
    paint: [-450, -300, [105, 684]], clock: [450, -300, [615, 684]], shadow: [-600, -840, [105, 190]], tower: [600, -840, [612, 212]],
    snow: [-1350, 50, [262, 1074]], sea: [1350, 50, [458, 1074]], chase: [-350, 450, [360, 880]], fire: [350, 450, [360, 415]],
    escort: [-2250, 400], thief: [-2300, -500], team: [2400, -400], firework: [950, -1750],
  };
  const SPARE = [[-1600, -1450], [-2300, 1050], [-450, 1950], [-500, -2200], [0, -1900], [1600, -1400], [1750, 1400], [400, 2000]];
  const G = ['#a4dd74', '#6fb84e', '#c98c5a'];
  // 还没画地标的任务：一块画着星星的木牌
  const plain = c => { CP.kit.rr(c, -8, -60, 16, 60, 4); CP.kit.blob(c, '#e6b06a', 5); CP.kit.rr(c, -52, -112, 104, 64, 12); CP.kit.blob(c, '#fff3d2', 5); CP.art.star(c, 0, -80, 22, {}); };
  const put = (id, meta) => { if (!places[id]) { const [x, y, tall] = SPOTS[id] || SPARE.shift() || [0, 1600]; places[id] = { id, x, y, tall, col: G, draw: plain }; } return Object.assign(places[id], meta); };
  CP.kit.place = put;
  for (const id in CP.missions) put(id);
})();
