// 泡泡：玻璃泡座舱轻型机，好奇爱笑，擅长画画
(function () {
  'use strict';
  const CP = window.CP;
  const { G, M, P, E, eD, S, core, seam, R, box, ST, glass, mast, prop, ring, wingBlade, truss, bolts, fist, rivets, vent } = CP.hero.svg;

  // ───────── 机身零件 ─────────
  const HA = { sx: 92, lx: 42, main: '#ffc93c', sec: '#2fa7a0', fire: ['#ffad33', '#fff6c2'], light: '#ffe48a' };
  const lA = '#8ff5ee', gA = '#3b7f98';
  HA.heli = () => truss(-30, -4, -236, -54, 36, 11, 9, HA.main) + P('M-214 -36L-236 10', 'none', 13) + P('M-214 -36L-236 10', 'none', 5, HA.main) +
    mast(-22, -84, 78) + S(box(-74, -40, 76, 100, 12), ST, { t: 7, inner: [-22, -8, 6, 20, 34].map(y => seam(`M-68 ${y}H-26`, 5)).join('') }) + S(box(-84, -88, 104, 40, 20), HA.main, { t: 6, inner: P('M-46 -100V-40M-6 -100V-40', 'none', 6, HA.sec) }) +
    glass(eD(74, 4, 112, 106), '', gA) + S('M-38 32Q60 62 184 34C176 88 128 114 72 114C10 114 -28 88 -38 32Z', HA.main, { t: 9, inner: P('M-50 60Q70 92 190 62', 'none', 9, HA.sec) }) + P('M44 -98C18 -50 16 0 26 42', 'none', 6) + G(S(eD(0, 0, 15, 13), '#fffbe0', { t: 3 }), 162, 82) + bolts([[-8, 62], [30, 74]]);
  HA.legs = () => P('M-34 70L-54 164M106 86L118 164', 'none', 18) + P('M-34 70L-54 164M106 86L118 164', 'none', 9, ST) + P('M-128 168H150Q180 168 190 144', 'none', 23) + P('M-128 168H150Q180 168 190 144', 'none', 12, HA.sec); // 原装滑橇单独一层，换别的起落架时收起来
  HA.fist = () => fist(HA.sec);
  HA.fore = s => S(R(s ? [[-26, -6], [28, -6], [34, 34], [24, 66], [-24, 66], [-30, 34]] : [[-19, -4], [19, -4], [24, 64], [-24, 64]], 9), HA.main, { t: 6, inner: P('M-50 48H50', 'none', 9, HA.sec) }) + (s ? glass(eD(4, 20, 14, 16), '', gA) : '');
  HA.shoulder = s => s ? glass('M-40 24C-42 -34 -16 -50 6 -50C36 -50 52 -20 48 24Z', core(11, HA.main), gA) + S(box(-46, 14, 100, 20, 9), HA.main, { t: 4 }) : S(eD(0, 0, 27, 27), HA.main, { t: 6 }) + E(0, 0, 9, 9, HA.sec, 4);
  HA.shin = s => S(R(s ? [[-26, 0], [26, 0], [40, 52], [30, 112], [-28, 112], [-34, 52]] : [[-20, 0], [20, 0], [25, 84], [-25, 84]], 10), HA.main, { t: 7, inner: P('M-50 66H60', 'none', 9, HA.sec) }) + (s ? glass(eD(0, 26, 17, 19), '', gA) : P('M-22 104H46Q64 104 68 88', 'none', 32) + P('M-22 104H46Q64 104 68 88', 'none', 21, HA.sec) + E(0, 0, 14, 14, ST, 4));
  HA.back = () => M(truss(40, -50, 118, -170, 13, 7, 4, HA.main)) + M(G(wingBlade(150, 13, HA.main, '#ff6f4e'), 30, -40, 62));
  HA.wings = t => M(truss(40, -30, 268, -196, 30, 9, 8, HA.main) + truss(40, 0, 230, 62, 22, 8, 7, HA.main) + G(wingBlade(262, 24, HA.sec, '#ff6f4e'), 46, -44, -20) + (t ? G(prop(4, 48, HA.sec, 20) + ring(50, 8, HA.main), 268, -196) + G(prop(4, 32, HA.sec, 40) + ring(34, 7, HA.main), 234, 62) : ''));
  HA.chest = s => S(R([[-76, -98], [76, -98], [70, -10], [44, 38], [-44, 38], [-70, -10]], 18), HA.main, { t: 9 }) + (s ? S(R([[-92, -98], [-30, -108], [0, -88], [30, -108], [92, -98], [80, -14], [0, 48], [-80, -14]], 10), HA.main, { t: 9, inner: P('M-100 -60L0 14L100 -60', 'none', 10, HA.sec) }) : '') + glass(eD(0, -42, 47, 45), '', gA) + (s ? G(core(24, '#ff9f3c'), 0, -42) : P('M0 -87V2M-46 -42H46', 'none', 4)) + bolts([[-60, -82], [60, -82]]);
  HA.head = (b, t) => (t ? M(G(wingBlade(92, 14, HA.sec, '#ff6f4e'), 26, -46, -52)) : M(P('M46 -30L64 -72', 'none', 11) + P('M46 -30L64 -72', 'none', 4, ST) + E(64, -74, 8, 8, '#ff6f4e', 4))) + M(S(box(56, -20, 20, 42, 8), HA.sec, { t: 4 })) + glass(eD(0, 0, 66, 60), '', gA) + S('M-67 12Q0 44 67 12C62 50 34 64 0 64C-34 64 -62 50 -67 12Z', HA.main, { t: 6 }) + S(box(-24, -72, 48, 20, 8), HA.main, { t: 4 }) + (t ? G(core(13, '#ff9f3c'), 0, -66) : '');

  // 机身细节：铆钉、面板缝、散热格栅
  HA.fine = {
    heli: () => seam('M76 66V102') + rivets(14, 78, 62, 94, 4) + rivets(90, 94, 138, 76, 4),
    chest: () => rivets(-58, -84, 58, -84, 7) + vent(-24, 14, 48, 15)
  };

  CP.hero.add('paopao', {
    decal: [70, 58, 24], // 贴花贴在哪儿 [x, y, 半径]
    name: '泡泡', part: HA, ink: '#2b3a4a', led: '#8ff5ee', color: '#ffc93c', bg: '#c9efe9', sup: '穹顶飞甲',
    heli: [108, -30, 32, 1.02], head: [0, -168, 27, 0.86], rotor: [[-22, -166, 2, 268, 16, 1]], blade: '#ffc93c', tip: '#ff6f4e', tail: [-246, -62, 50, 2, '#2fa7a0'],
    fans: [[268, -196, 46, 4], [234, 62, 30, 4]], fan: '#2fa7a0', late: true, hat: [88, -98, 0.12, 1.35], top: -222,
    gear: 97,
    voice: { pitch: 1.5, rate: 1.06, cue: [84, 88, 91], by: 'xylo' },
    // 超级飞行：身后拖着彩色烟
    flair(ctx, f, k) {
      const colors = ['#ff8f6b', '#ffcf4a', '#a9dd5b', '#6bb8ff', '#c9a2ff'];
      f.trail.forEach((q, i) => {
        if (i % 3) return;
        const a = 1 - i / f.trail.length;
        ctx.globalAlpha = k * (0.75 - a * 0.6); ctx.fillStyle = colors[Math.floor(q.n / 0.9) % 5];
        ctx.beginPath(); ctx.arc(q.x + 30, q.y + 40 + Math.sin(q.n) * 14, 16 + a * 30, 0, Math.PI * 2); ctx.fill();
      });
    },
    lines: {
      hello: ['哇，小队长！我是泡泡，今天会遇到什么好玩的呀？', '嘻嘻，你来啦！我的玻璃窗擦得亮晶晶，快来看外面！'],
      me: ['嗨嗨，我是泡泡！你看，我的大圆窗亮不亮？'],
      join: ['带上我带上我！人多才热闹嘛！'],
      mate: ['哇，快看下面，房子变得好小好小！', '嘻嘻，我接到一颗星星啦！'],
      tickle: ['咯咯咯，别挠啦，我的窗户要起雾了！', '嘻嘻，再来一下，再来一下！', '看我转圈圈，哎呀，头晕啦！'],
      go: ['起飞起飞！你的手指去哪儿，我就去哪儿！', '咕噜噜，我浮起来啦！快带我去看看！'],
      superGo: ['穹顶飞甲，亮起来！哇，我变得好闪呀！'],
      morph: ['咔嗒咔嗒，变！猜猜我的手藏在哪儿？', '转一转，跳一跳，泡泡站起来咯！'],
      praise: ['耶！耶！我高兴得想翻三个跟头！', '太好玩啦！下次还要一起来，拉钩钩！']
    }
  });
})();
