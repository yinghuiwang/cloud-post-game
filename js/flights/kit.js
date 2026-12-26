// 飞行路上的随机事件和风景：登记在这里，scenes/fly.js 每趟随机挑几件。只依赖 kit。写法见 docs/extend/flight.md
// CP.kit.event(id, { at, who, limit, lines }, g => ({ … }))  要小队长帮个小忙的事，一趟三件
//   at    只在去这几座岛的路上出现 ['rain']；who 只有这几位主角会遇到 ['anan']；都不写就是谁去哪儿都可能遇到
//   limit 等多少秒没人理就自己过去，默认 9
//   like  题材相近的写同一个词，不会在一趟里都来
//   lines { hello: ['hero', '一句', '另一种说法'], ok: ['rain', '…'] }  第一项是谁来说
// CP.kit.sight(id, { at, r }, g => ({ … }))  背景里路过的风景，不说话，点一下会有小反应
(() => {
  const CP = window.CP, events = {}, sights = {};
  CP.flights = { events, sights };
  CP.kit.event = (id, meta, setup) => { events[id] = { id, limit: 9, lines: {}, ...meta, setup }; };
  CP.kit.sight = (id, meta, setup) => { sights[id] = { id, r: 90, ...meta, setup }; };
})();
