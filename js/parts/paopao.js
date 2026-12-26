// 泡泡的零件：爱画画的轻型机。大圆窗、黄机身、青色条，零件像颜料和肥皂泡
// 坐标就是 js/heroes/paopao.js 里机身的坐标：圆窗中心 (74, 4)，机腹底 y≈114，发动机 x -74~2、底 y 60，桨毂在 (-22, -166)
// 尾梁是镂空的桁架：上管 (-30, -40)→(-236, -65)，下管 (-30, 32)→(-236, -43)。装在尾梁上的都用卡箍抱住管子
(function () {
  'use strict';
  const CP = window.CP, { G, P, E, eD, S, R, box, ST, glass, cap } = CP.hero.svg;
  const Y = '#ffc93c', T = '#2fa7a0', OR = '#ff6f4e', GA = '#3b7f98', CR = '#fffbe0', BL = '#5aa9f0', GN = '#8fd05a', TAU = Math.PI * 2;
  const PAINT = [OR, '#ffd84a', GN, BL];
  const lamp = (c, x, y, r, col, k) => { c.save(); c.translate(x, y); const g = c.createRadialGradient(0, 0, 1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, col); g.addColorStop(1, col + '00'); c.globalAlpha *= k; c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };
  // 尾梁的两根管子：给 x，算出管子中线的 y
  const up = x => -40 + 25 * (x + 30) / 206, low = x => 32 + 75 * (x + 30) / 206, UA = 6.9, LA = 20;
  const clamp = (x, y, a) => G(S(box(-6.5, -11, 13, 22, 4), ST, { t: 3, w: 4 }), x, y, a);
  // 起落架：安装座从发动机底和机腹下面露出来，支柱插在里面
  const seat = () => S(box(-58, 50, 48, 24, 7), Y, { t: 4, w: 4 }) + G(S(box(-23, -14, 46, 28, 7), Y, { t: 4, w: 4 }), 107, 108, -14);
  const strut = (x1, y1, x2, y2) => cap(x1, y1, x2, y2, 9, 7, ST, { t: 4, w: 5 });

  const dome = (c, h, r, col) => { c.beginPath(); c.moveTo(-r, 2); c.bezierCurveTo(-r, -r * 1.35, r, -r * 1.35, r, 2); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = h.ink; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); c.beginPath(); c.moveTo(-r * .55, -r * .4); c.quadraticCurveTo(-r * .4, -r * .8, 0, -r * .85); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4; c.lineCap = 'round'; c.stroke(); };

  CP.hero.kit('paopao', {
    own: 'paint',
    lift: {
      // 小桨板：三片短短宽宽的青色桨叶
      paddle: { rotor: { n: 3, L: .9, w: 1.3, flare: .5, tip: .8, col: T, tipCol: Y } },
      // 画笔桨：黄笔杆、银笔箍、蘸满橙色颜料的宽笔头
      brush: { rotor: { w: 1.6, flare: 1.3, tip: .68, band: [[.57, .68, ST]], hub(c, { h }) { dome(c, h, 25, h.swap[T] || T); } } },
      // 彩虹桨：四片奶白弯桨刷上一段段颜料，桨毂是个小玻璃泡，桨轴外面套着收腰的整流罩
      rainbow: { box: [-72, -152, 100, 76],
        over: () => S('M-60 -84C-42 -92 -39 -116 -38 -146H-6C-5 -116 -2 -92 16 -84C-6 -79 -38 -79 -60 -84Z', T, { t: 5, w: 5, inner: P('M-70 -108H30', 'none', 9, Y) }),
        rotor: { n: 4, w: 1.25, flare: .45, sweep: 44, tip: .84, col: CR, tipCol: BL, band: [[.3, .43, OR], [.43, .56, '#ffd84a'], [.56, .7, GN]],
          hub(c, { t, h }) { dome(c, h, 24, '#9fdcf0'); for (let i = 0; i < 3; i++) { const a = t * 1.6 + i * TAU / 3; c.beginPath(); c.arc(Math.cos(a) * 10, -9 + Math.sin(a) * 3, 4.5, 0, TAU); c.fillStyle = PAINT[i]; c.fill(); } } } }
    },
    light: {
      // 肥皂泡大灯：灯座嵌在原来小灯的位置，托着一只玻璃泡，颜料的颜色在泡里慢慢转
      soap: { box: [122, 38, 86, 92], icon: [166, 80, .86],
        over: () => S('M134 66C146 62 158 70 164 84C170 98 182 104 192 102C186 114 172 122 152 118C136 114 128 98 128 82C128 74 130 68 134 66Z', T, { t: 5, w: 5 }) + S(eD(171, 76, 29, 29), '#dff4fb', { t: 5, w: 5 }),
        live(c, { t, h }) { c.translate(171, 76); lamp(c, 0, 0, 54, '#dff4fb', .3 + .1 * Math.sin(t * 2)); c.save(); c.beginPath(); c.arc(0, 0, 26.5, 0, TAU); c.clip(); c.fillStyle = '#f2fcff'; c.fillRect(-30, -30, 60, 60);
          // 皂泡膜上的彩光：几道长短不一的弧贴着泡边慢慢转，越往里越淡，中间透亮
          c.lineCap = 'round'; [[21, 17, 0, 1.5, 0], [21, 17, 1.6, 1.3, 3], [21, 17, 3.1, 1.4, 2], [21, 17, 4.7, 1.3, 1]].forEach(([r, w, a, len, i]) => { const b = a + t * .5; c.strokeStyle = PAINT[i]; for (const [k, g] of [[1, .45], [.6, .6]]) { c.globalAlpha = g; c.lineWidth = w * k; c.beginPath(); c.arc(0, 0, r, b, b + len); c.stroke(); } }); c.restore();
          c.lineCap = 'round'; c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 19, Math.PI * 1.08, Math.PI * 1.42); c.stroke(); c.strokeStyle = h.ink; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 28.5, 0, TAU); c.stroke(); } },
      // 颜料灯泡：三只彩色灯泡，用卡箍挂在尾梁的下管上
      bulbs: { box: [-190, -36, 118, 104], icon: [-132, 16, .72],
        over: () => [[-95, OR], [-131, '#ffd84a'], [-167, BL]].map(([x, col]) => { const y = low(x); return P(`M${x} ${y}V${y + 18}`, 'none', 7) + clamp(x, y, LA) + S(eD(x, y + 36, 14, 16), col, { t: 4, w: 4.5 }) + S(box(x - 8, y + 14, 16, 11, 3), ST, { t: 3, w: 4 }); }).join(''),
        live(c, { t }) { [[-95, '#ff8f6b'], [-131, '#ffe26a'], [-167, '#8cc8ff']].forEach(([x, col], i) => lamp(c, x, low(x) + 37, 32, col, .25 + .7 * Math.max(0, Math.sin(t * 2.2 - i * 1.2)))); } },
      // 霓虹窗框：圆窗的窗框和窗沿换成灯管，颜料的颜色在里面慢慢流
      neon: { box: [-46, -114, 236, 180], icon: [70, -20, .42],
        over: () => ['M44 -98C18 -50 16 0 26 42', 'M-29 38Q60 62 174 38'].map(d => P(d, 'none', 19) + P(d, 'none', 11, CR)).join('') + S(box(14, 36, 26, 22, 7), Y, { t: 3, w: 4 }) + S(G2(44, -97), Y, { t: 3, w: 4 }),
        live(c, { t }) { const F = new Path2D('M43 -84C19 -44 17 -4 24 32'), W = [new Path2D('M10 45Q-10 43 -28 39'), new Path2D('M44 49Q110 52 173 38.5')];
          c.lineCap = 'butt'; for (const p of [F, ...W]) PAINT.forEach((col, i) => { c.setLineDash([22, 66]); c.lineDashOffset = -i * 22 - t * 16; c.strokeStyle = col; c.globalAlpha = .28; c.lineWidth = 24; c.stroke(p); c.globalAlpha = 1; c.lineWidth = 9; c.stroke(p); });
          c.setLineDash([]); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.5; for (const p of [F, ...W]) c.stroke(p); } }
    },
    back: {
      // 蜡笔盒：四支圆头蜡笔高高低低、东倒西歪地插着，露出纸套；盒子用两只卡箍抱在尾梁上管
      crayons: { box: [-196, -122, 112, 92], icon: [-138, -78, .76],
        over: () => G([[-23, OR, 40, -17], [-9, GN, 51, -5], [8, BL, 38, 7], [22, '#ffd84a', 47, 19]].map(([x, col, H, a]) => G(S(`M-9 0V${15 - H}L-5 ${3 - H}Q-4 ${-H} 0 ${-H}Q4 ${-H} 5 ${3 - H}L9 ${15 - H}V0Z`, col, { t: 3, w: 4, inner: P(`M-12 ${17 - H}H12V4H-12Z`, CR, 3) }), x, -6, a)).join('') +
          S(R([[-40, -23], [40, -23], [35, 3], [-35, 3]], 8), T, { t: 5, w: 5, inner: P('M-50 -10Q0 -4 50 -10', 'none', 7, Y) }), -138, up(-138) - 6, UA) + clamp(-160, up(-160), UA) + clamp(-116, up(-116), UA) },
      // 调色盘：立在尾梁上管上，两只卡箍扣住盘子的下沿；蘸了橙色的画笔斜着横过盘子
      palette: { box: [-200, -120, 122, 92], icon: [-138, -76, .74],
        over: () => S('M-188 -70C-188 -96 -162 -111 -132 -110C-104 -109 -86 -94 -88 -76C-90 -62 -102 -64 -108 -56C-114 -46 -132 -42 -152 -45C-172 -47 -188 -54 -188 -70ZM-112 -66A8 6.5 0 1 0 -128 -66A8 6.5 0 1 0 -112 -66Z', CR, { t: 6, w: 5 }) +
          [[-170, -82, BL, 9], [-150, -96, '#ffd84a', 9.5], [-124, -98, GN, 9], [-146, -56, T, 7.5]].map(([x, y, col, r]) => S(eD(x, y, r, r * .9), col, { t: 3, w: 3.5 })).join('') +
          G(S('M-54 -2.5L-6 -5V5L-54 2.5Q-58 0 -54 -2.5Z', Y, { t: 3, w: 4 }) + S(box(-8, -6, 14, 12, 2), ST, { t: 3, w: 4 }) + S('M5 -6C16 -11 26 -7 34 1C24 8 14 9 5 6Z', OR, { t: 3, w: 4 }), -124, -77, -21) +
          clamp(-166, up(-166) + 1, UA) + clamp(-120, up(-120) + 1, UA) },
      // 泡泡机：玻璃皂水罐坐在尾梁的托架上，弯管朝上，泡泡从尾桨上面飘走
      bubbler: { box: [-192, -120, 110, 88], icon: [-136, -80, .76],
        over: () => P('M-132 -70C-152 -66 -164 -72 -164 -92', 'none', 16) + P('M-132 -70C-152 -66 -164 -72 -164 -92', 'none', 8, ST) + S('M-172 -88L-181 -104H-147L-156 -88Z', Y, { t: 3, w: 4 }) + P(eD(-164, -105, 17, 6), CR, 12) + P(eD(-164, -105, 17, 6), 'none', 5, OR) +
          glass(eD(-117, -80, 25, 25), P('M-150 -80Q-134 -86 -119 -80T-88 -80V-40H-150Z', T, 3) + E(-124, -68, 4, 4, CR, 0) + E(-110, -72, 3, 3, CR, 0), GA) + S(box(-127, -112, 20, 11, 4), Y, { t: 3, w: 4 }) +
          S('M-150 -62C-138 -56 -98 -50 -86 -56L-90 -44L-146 -50Z', Y, { t: 4, w: 4.5 }) + clamp(-140, up(-140), UA) + clamp(-98, up(-98), UA),
        live(c, { t }) { for (let i = 0; i < 6; i++) { const q = (t * .22 + i / 6) % 1, x = -164 - Math.pow(q, 1.3) * 118 + Math.sin(t * 1.3 + i * 2.6) * 7 * q, y = -110 - (1 - (1 - q) * (1 - q)) * 74, r = 5 + 13 * Math.min(1, q * 1.8) * (.7 + .3 * Math.sin(i * 2.4));
          c.globalAlpha = q > .85 ? (1 - q) / .15 : 1; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = 'rgba(190,240,255,.45)'; c.fill(); c.strokeStyle = PAINT[i % 4]; c.lineWidth = 4; c.stroke(); c.beginPath(); c.arc(x - r * .35, y - r * .35, r * .25, 0, TAU); c.fillStyle = '#ffffff'; c.fill(); } } }
    },
    land: {
      // 皮球轮：两只大花皮球当轮子，叉架从安装座伸下来扣住球心
      balls: { swap: true, box: [-100, 44, 266, 142], icon: [34, 130, .36],
        under: () => seat() + [[-34, 66, -56], [104, 108, 122]].map(([x1, y1, x]) => S(eD(x, 146, 33, 33), CR, { t: 7, w: 5, inner: P(`M${x} 146C${x - 22} 128 ${x - 24} 112 ${x - 22} 104H${x + 22}C${x + 24} 112 ${x + 22} 128 ${x} 146Z`, OR, 4) + P(`M${x} 146C${x + 8} 174 ${x + 18} 184 ${x + 24} 190H${x + 60}V134C${x + 30} 132 ${x + 14} 136 ${x} 146Z`, T, 4) + P(`M${x} 146C${x - 8} 174 ${x - 18} 184 ${x - 24} 190H${x - 60}V134C${x - 30} 132 ${x - 14} 136 ${x} 146Z`, Y, 4) }) + strut(x1, y1, x, 146) + E(x, 146, 10, 10, ST, 4.5) + E(x, 146, 3.5, 3.5, CR, 2)).join('') },
      // 充气圈：一整只鼓鼓的彩色泳圈，四根支柱踩在圈上，能浮在水面
      ring: { swap: true, box: [-142, 44, 350, 142], icon: [32, 130, .27],
        under: () => strut(-20, 66, -10, 138) + strut(90, 100, 84, 138) + S('M-134 154C-134 134 -70 126 32 126C134 126 198 134 198 154C198 172 136 180 32 180C-72 180 -134 172 -134 154Z', Y, { t: 8, dash: '1 999', inner: [[-104, -60, -112, -72], [-14, 38, -18, 42], [100, 148, 112, 164]].map(([a, b, d, e]) => P(`M${a} 110Q${a - 8} 150 ${d} 190H${e}Q${b + 8} 150 ${b} 110Z`, T, 4)).join('') }) + P(eD(32, 138, 104, 7), GA, 4) +
          seat() + strut(-40, 66, -60, 152) + strut(108, 108, 124, 152) + S(box(-78, 146, 36, 14, 6), ST, { t: 3, w: 4 }) + S(box(106, 146, 36, 14, 6), ST, { t: 3, w: 4 }) },
      // 弹簧腿：两根粗弹簧，踩着宽宽的橡胶脚
      springs: { swap: true, box: [-108, 44, 278, 142], icon: [34, 126, .34],
        under: () => seat() + [[-34, 68, -48], [104, 108, 116]].map(([x1, y1, x]) => { const top = 124, n = 3, H = 32 / n; let d = `M${x - 17} ${top + 3}`; for (let i = 0; i < n; i++) d += `L${x + 17} ${top + 3 + H * (i + .5)}L${x - 17} ${top + 3 + H * (i + 1)}`;
          return P(`M${x} ${top}V160`, 'none', 12) + P(`M${x} ${top}V160`, 'none', 5, ST) + P(d, 'none', 12) + P(d, 'none', 6, OR) + strut(x1, y1, x, top - 6) + S(box(x - 25, top - 9, 50, 13, 6), Y, { t: 3, w: 4 }) + S(`M${x - 42} 179C${x - 44} 164 ${x - 26} 157 ${x} 157C${x + 26} 157 ${x + 44} 164 ${x + 42} 179Z`, T, { t: 5, w: 5, inner: P(`M${x - 60} 175H${x + 60}`, 'none', 7, CR) }); }).join('') }
    }
  });
  function G2(x, y) { return R([[x - 14, y - 7], [x + 11, y - 9], [x + 8, y + 13], [x - 17, y + 10]], 6); } // 窗框顶上的小卡子
})();
