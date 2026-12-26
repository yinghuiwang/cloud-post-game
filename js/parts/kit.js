// 叮当工厂的零件套件：每位主角一套，四个位置各三件，只有这位主角能装，照这架飞机的机身量身画（js/parts/<主角>.js）
// CP.hero.kit(主角, { own: 专属任务, lift: { 名字: {…}, 名字: {…}, 名字: {…} }, light: {…}, back: {…}, land: {…} })
// 每个位置按写的顺序排：第一件一开始就有，后两件从哪儿来看下面的表；零件里自己写了 from 的照自己写的。零件怎么画见 docs/extend/workshop.md
(function () {
  'use strict';
  const part = window.CP.hero.part;
  const CREW = ['anan', 'paopao', 'dali', 'jifeng']; // 「一起出动」的四位
  const FROM = (who, own) => ({
    lift: [null, { id: 'rain', n: 3 }, { id: 'stars', n: 3 }],
    light: [null, { id: 'firework' }, own ? { id: own, n: 2 } : { id: 'stars' }],
    back: [null, own ? { id: own } : { id: 'rain' }, CREW.includes(who) ? { id: 'team' } : { id: 'bridge', n: 3 }], // 第一次做完自己的专属任务，得到最能代表自己的那一件
    land: [null, { id: 'hoist', n: 3 }, { id: 'shells', n: 3 }]
  });
  // 早先九位共用的零件，现在对应哪一件：旧存档里得到过、装着的，换成这位主角自己的
  const WAS = {
    lift: [['bands'], ['wide', 'tips'], ['gold']],
    light: [['glow'], ['fairy', 'bell'], ['searchlight', 'beacon']],
    back: [['pinwheel'], ['netpack', 'flag', 'antenna'], ['windsock', 'pennant']],
    land: [['shoes'], ['skis', 'bucket'], ['float']]
  };
  window.CP.hero.kit = (who, { own, ...slots }) => {
    const from = FROM(who, own);
    for (const slot in slots) Object.entries(slots[slot]).forEach(([name, def], i) => {
      part(who + name, { for: who, slot, was: WAS[slot][i], ...(from[slot][i] ? { from: from[slot][i] } : {}), ...def });
    });
  };
})();
