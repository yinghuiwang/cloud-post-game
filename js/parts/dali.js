// 大力的零件：运输机加工程车。绿机身、藏青件、黄色警示条，零件都像工地上的大家伙
// 坐标就是 js/heroes/dali.js 里机身的坐标：机背 y -52（两座桨塔之间 x -92~100，帽子占 x -8~90），机腹 y≈110，圆窗 y 4，桨毂在 (-176, -178) 和 (150, -130)，吊钩在 x -40
(function () {
  'use strict';
  const CP = window.CP, { G, P, E, eD, S, R, box, ST, wheel, glass, cap, seam, rivets, bolts } = CP.hero.svg;
  const GR = '#4faa86', YE = '#ffcf45', DK = '#34566b', OR = '#ff9f3c', RUB = '#39465b', TAU = Math.PI * 2;
  const lamp = (c, x, y, r, col, k) => { c.save(); c.translate(x, y); const g = c.createRadialGradient(0, 0, 1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, col); g.addColorStop(1, col + '00'); c.globalAlpha *= Math.max(0, k); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };
  // 黄底斜条，和机身上那一道一样
  const hazard = (x, y, w, h) => P(box(x, y, w, h, 1), YE, 0) + Array.from({ length: Math.ceil(w / 22) }, (_, i) => P(`M${x + i * 22} ${y + h}l10 ${-h}h10l-10 ${h}Z`, DK, 0)).join('');
  // 桨座整流罩：从桨塔顶上长出来，把细桨轴包住
  const cowl = (x, y0, y1, c) => S(`M${x - 36} ${y0}C${x - 30} ${y0 - 12} ${x - 19} ${y0 - 14} ${x - 16} ${y1}H${x + 16}C${x + 19} ${y0 - 14} ${x + 30} ${y0 - 12} ${x + 36} ${y0}Q${x} ${y0 + 8} ${x - 36} ${y0}Z`, c, { t: 5, w: 5 }) + rivets(x - 24, y0 - 1, x + 24, y0 - 1, 5);
  const cowls = c => cowl(-177, -136, -166, c) + cowl(151, -86, -118, c);
  const cover = (c, d, col, ink, w = 5) => { c.beginPath(); d(); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = ink; c.lineWidth = w; c.stroke(); };
  // 机腹安装座和粗液压支柱：上筒粗、下杆细
  const seat = x => S(box(x - 32, 94, 64, 28, 8), DK, { t: 4, w: 5 }) + rivets(x - 24, 117, x + 24, 117, 4);
  const leg = (x, y) => cap(x, 110, x, y, 8, 8, ST, { t: 4 }) + cap(x, 112, x, 132, 15, 15, YE, { t: 5 });
  // 机背上的底座：底边压在机背那条线上
  const saddle = (x0, x1) => S(`M${x0} -42L${x0 + 6} -62H${x1 - 6}L${x1} -42Z`, DK, { t: 4, w: 5 }) + rivets(x0 + 12, -48, x1 - 12, -48, 4);

  CP.hero.kit('dali', {
    own: 'tower',
    lift: {
      // 警示条桨叶：黄一段、青一段，和机身的斜条是一套
      stripes: { rotor: { w: 1.25, tip: .82, band: [[.3, .43, YE], [.56, .69, YE]] } },
      // 大船桨：外头很宽的绿桨叶，两座桨塔顶上都包着黄色的圆罩
      oars: { box: [-225, -180, 425, 105], over: () => cowls(GR),
        rotor: { col: GR, w: 1.5, flare: 1.1, tip: .7, hub(c, { h }) { cover(c, () => { c.moveTo(-27, 5); c.quadraticCurveTo(-27, -27, 0, -27); c.quadraticCurveTo(27, -27, 27, 5); }, h.swap[YE] || YE, h.ink); c.beginPath(); c.moveTo(-14, -9); c.quadraticCurveTo(-11, -18, -2, -19); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4; c.stroke(); } } },
      // 五片金镰桨：一副五片，往后弯，力气最大
      five: { box: [-225, -180, 425, 105], over: () => cowls(YE),
        rotor: { n: 5, col: YE, tipCol: DK, w: 1.05, sweep: 34, tip: .78, hub(c, { h }) { const k = h.swap[DK] || DK; cover(c, () => c.ellipse(0, -4, 29, 12, 0, 0, TAU), k, h.ink); cover(c, () => c.ellipse(0, -12, 15, 9, 0, 0, TAU), h.swap[YE] || YE, h.ink, 4); } } }
    },
    light: {
      // 保险杠大灯：黄色保险杠两端顺着机头的弧线弯过去，用两只支耳拧在机头下沿，嵌两只大圆灯
      bumper: { box: [120, 34, 134, 78], icon: [186, 68, .62],
        over: () => [166, 203].map(x => S(box(x, 80, 20, 28, 6), ST, { t: 3, w: 4.5 }) + bolts([[x + 10, 100]])).join('') +
          S('M148 47C170 54 198 54 220 46C234 40 243 44 243 54C243 68 237 80 228 88C222 92 214 90 206 90C188 92 170 91 156 87C142 83 136 76 137 62C138 50 141 44 148 47Z', YE, { t: 6, w: 5 }) + [[166, 14], [210, 17]].map(([x, r]) => E(x, 70, r, r, DK, 4) + E(x, 70, r - 5, r - 5, '#fff6c8', 3)).join(''),
        live(c, { t }) { const k = .7 + .25 * Math.sin(t * 2); lamp(c, 166, 70, 30, '#ffe08a', k); lamp(c, 210, 70, 36, '#ffe08a', k); } },
      // 暖窗灯：四扇圆窗装上黄窗框，窗里的灯一扇接一扇亮
      cabin: { box: [-204, -34, 240, 76], icon: [-84, 4, .4],
        over: () => [-168, -112, -56, 0].map(x => P(eD(x, 4, 23, 23) + eD(x, 4, 15, 15), YE, 4, undefined, 'fill-rule="evenodd"') + E(x, 4, 15, 15, '#ffb84a', 3.5) + P(`M${x - 14} 4H${x + 14}M${x} -10V18`, 'none', 3.5) + P(`M${x - 8} -3Q${x - 5} -8 ${x - 1} -8`, 'none', 3, '#ffffff')).join(''),
        live(c, { t }) { [-168, -112, -56, 0].forEach((x, i) => lamp(c, x, 4, 38, '#ffe28a', .12 + .85 * Math.max(0, Math.sin(t * 1.8 - i * .8)))); } },
      // 桨塔工作灯：一圈藏青箍抱住前桨塔，上面三盏方灯，最前面那盏朝前照
      works: { box: [92, -96, 150, 62], icon: [164, -62, .56],
        over: () => S('M104 -50L112 -80Q114 -86 121 -86H200Q207 -86 210 -79L215 -52Q211 -39 199 -43Q180 -51 150 -50Z', DK, { t: 5, w: 5 }) + [[134, 0], [163, 0], [192, 4]].map(([x, dy]) => S(box(x - 12, -79 + dy, 24, 23, 5), YE, { t: 3, w: 4 }) + P(box(x - 7, -74 + dy, 14, 13, 3), '#fff6c8', 2.5)).join(''),
        live(c, { t }) { c.save(); c.translate(212, -62); c.rotate(.2); const g = c.createLinearGradient(0, 0, 230, 0); g.addColorStop(0, 'rgba(255,240,170,.75)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -12); c.lineTo(230, -62); c.lineTo(230, 62); c.lineTo(0, 12); c.fill(); c.restore();
          [[134, -67], [163, -67], [192, -63]].forEach(([x, y], i) => lamp(c, x, y, 26, '#ffe28a', .45 + .5 * Math.sin(t * 3 - i * 1.1))); } }
    },
    back: {
      // 大绞盘：两片黄轮盘夹着一卷粗缆绳，架在机背的底座上，绳头垂下来轻轻晃
      spool: { box: [-110, -132, 104, 100], icon: [-58, -82, .66],
        over: () => saddle(-100, -14) + [-88, -27].map(x => P(`M${x - 9} -56L${x} -86L${x + 9} -56`, 'none', 14) + P(`M${x - 9} -56L${x} -86L${x + 9} -56`, 'none', 6, ST)).join('') +
          [-77, -67.5, -58, -48.5, -39].map(x => S(box(x - 6.5, -111, 13, 44, 6), '#ecd3a0', { t: 4, w: 4 }) + P(`M${x - 4} -95l8 -6M${x - 4} -79l8 -6`, 'none', 2.4)).join('') +
          [-88, -27].map(x => S(box(x - 8, -121, 16, 64, 8), YE, { t: 5, w: 5 }) + E(x, -89, 5, 8, DK, 3.5)).join(''),
        live(c, { t, h }) { c.translate(-58, -70); c.rotate(Math.sin(t * 1.7) * .14); c.lineCap = 'round'; for (const [w, col] of [[12, h.ink], [5.5, '#ecd3a0']]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 8); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.beginPath(); c.arc(0, 15, 7, 0, TAU); c.stroke(); } } },
      // 小塔吊：盖楼用的吊车，长在机背转盘上，吊着一块积木慢慢晃；整个比桨叶低
      crane: { box: [-108, -138, 104, 106], icon: [-54, -86, .6],
        over: () => saddle(-86, -30) + P('M-69 -60V-100M-47 -60V-100M-69 -62L-47 -80L-69 -98', 'none', 12.5) + P('M-69 -60V-100M-47 -60V-100M-69 -62L-47 -80L-69 -98', 'none', 6, YE) +
          P('M-92 -108L-58 -128L-14 -107', 'none', 4.5) + P('M-58 -128V-106', 'none', 12) + P('M-58 -128V-106', 'none', 6, YE) +
          S(box(-98, -114, 89, 14, 4), YE, { t: 4, w: 4.5 }) + S(box(-102, -112, 21, 25, 5), DK, { t: 4, w: 5 }) + S(box(-74, -106, 33, 25, 6), GR, { t: 4, w: 4.5 }) + P(box(-60, -101, 14, 12, 3), '#8fd0f2', 3),
        live(c, { t, h }) { c.translate(-23, -100); c.fillStyle = h.ink; c.fillRect(-7, -2, 14, 7); c.rotate(Math.sin(t * 1.8) * .11); c.strokeStyle = h.ink; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 12); c.moveTo(-9, 20); c.lineTo(0, 11); c.lineTo(9, 20); c.stroke();
          c.beginPath(); c.roundRect ? c.roundRect(-13, 19, 26, 21, 4) : c.rect(-13, 19, 26, 21); c.fillStyle = OR; c.fill(); c.lineWidth = 4.5; c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-8, 23, 16, 4); } },
      // 积木货架：方块、圆柱、拱门三块大积木叠在黄栏杆货架里
      blocks: { box: [-110, -140, 118, 108], icon: [-50, -84, .64],
        over: () => S(box(-85, -88, 35, 36, 4), OR, { t: 5, w: 5 }) + S('M-47 -85V-54H-13V-85Z', '#4fa8e0', { t: 5, w: 5 }) + E(-30, -86, 17, 6, '#a9dcf7', 4.5) +
          S('M-85 -90V-116Q-85 -121 -80 -121H-32Q-27 -121 -27 -116V-90H-42Q-43 -106 -56 -106Q-69 -106 -70 -90Z', '#e8604c', { t: 5, w: 5 }) +
          P('M-92 -48V-80M-6 -48V-80M-92 -65H-6', 'none', 12.5) + P('M-92 -48V-80M-6 -48V-80M-92 -65H-6', 'none', 6, YE) + S('M-100 -42L-96 -57H-4L0 -42Z', DK, { t: 4, w: 5 }) + rivets(-86, -49, -12, -49, 5) }
    },
    land: {
      // 卡车双联轮：前后各两只大轮子，中间一根摇臂，上面盖着黄挡泥板
      bogie: { swap: true, box: [-210, 86, 420, 122], icon: [-2, 146, .24],
        under: () => [-126, 124].map(x => seat(x) + leg(x, 164) + cap(x - 32, 172, x + 32, 172, 8, 8, ST, { t: 4 }) + [-32, 32].map(d => wheel(x + d, 174, 25) + E(x + d, 174, 11, 11, YE, 4) + E(x + d, 174, 3.5, 3.5, DK, 0)).join('') + S(`M${x - 68} 166C${x - 64} 138 ${x - 34} 136 ${x} 138C${x + 34} 136 ${x + 64} 138 ${x + 68} 166L${x + 56} 164C${x + 48} 150 ${x + 20} 148 ${x} 156C${x - 20} 148 ${x - 48} 150 ${x - 56} 164Z`, YE, { t: 4, w: 5 })).join('') },
      // 压路机滚筒：前后各一只大钢滚筒，黄色叉架从机腹外面的安装座伸下来夹住轴
      rollers: { swap: true, box: [-184, 82, 370, 128], icon: [2, 146, .27],
        under: () => [-126, 124].map(x => S(`M${x - 10} 128H${x + 18}A35 35 0 0 1 ${x + 18} 198H${x - 10}Z`, '#93a5b4', { t: 7, w: 5.5, inner: P(`M${x + 24} 120Q${x + 40} 163 ${x + 24} 206`, 'none', 3, '#ffffff', 'stroke-opacity=".5"') }) + E(x - 10, 163, 35, 35, ST) + E(x - 10, 163, 26, 26, '#dfe7ed', 3.5)).join(''),
        liveUnder(c, { t, h }) { for (const x of [-126, 124]) for (let i = 0; i < 4; i++) { const a = t * .8 + i * TAU / 4; c.beginPath(); c.arc(x - 10 + Math.cos(a) * 17, 163 + Math.sin(a) * 17, 4.5, 0, TAU); c.fillStyle = h.swap[DK] || DK; c.fill(); } },
        over: () => [-126, 124].map(x => S(R([[x - 25, 100], [x + 22, 100], [x + 4, 134], [x - 1, 172], [x - 19, 172], [x - 21, 134]], 8), YE, { t: 5, w: 5 }) + E(x - 10, 163, 7, 7, DK, 4) + S(box(x - 32, 91, 64, 23, 7), DK, { t: 4, w: 5 }) + rivets(x - 23, 102, x + 23, 102, 4)).join('') },
      // 气垫：黄甲板下面一圈鼓鼓的橡胶围裙，水上、泥地都能停
      cushion: { swap: true, box: [-232, 86, 468, 122], icon: [2, 146, .21],
        under: () => [-126, 124].map(x => seat(x) + leg(x, 164)).join('') + S('M-198 174C-222 176 -230 197 -204 199H208C234 197 226 176 202 174Z', RUB, { t: 6, w: 5.5 }) + P(Array.from({ length: 9 }, (_, i) => `M${-164 + i * 41} 180Q${-170 + i * 41} 190 ${-164 + i * 41} 197`).join(''), 'none', 4) +
          S(box(-210, 163, 424, 17, 8), YE, { t: 4, w: 5, inner: hazard(-212, 163, 100, 17) + hazard(118, 163, 100, 17) }) }
    }
  });
})();
