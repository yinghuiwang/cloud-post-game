// 巡巡的零件：双发固定翼巡逻机的装备。没有旋翼，lift 换的是翼尖和襟翼
// 坐标就是 js/heroes/xunxun.js 里机身的坐标：近处机翼上沿 (-60,-1)→(-265,25)，远处机翼上沿到 (249,-83)，机背 (-150,-80)→(-4,-98)，机腹底 y≈116
// 翼灯 (-250,37) (241,-67)、涡扇 (-62,71) (235,3) 和机顶警灯由 airframe 在零件之后画，零件要给它们让位置
(function () {
  'use strict';
  const CP = window.CP, { G, P, E, S, box, ST, wheel, cap, rivets } = CP.hero.svg;
  const W = '#f6faff', NV = '#213e72', GD = '#ffc432', TAU = Math.PI * 2;
  const T = (h, c) => (h.swap || {})[c] || c; // 线条和实时画的部分要自己跟着换色
  const line = (h, d, w, c) => P(d, 'none', w + 8) + P(d, 'none', w, T(h, c));
  const fill = (c, h, col, w) => { c.fillStyle = col; c.fill(); if (w) { c.strokeStyle = h.ink; c.lineWidth = w; c.stroke(); } };
  const lamp = (c, x, y, r, col, k) => { if (k <= 0) return; c.save(); c.translate(x, y); const g = c.createRadialGradient(0, 0, 1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, col); g.addColorStop(1, col + '00'); c.globalAlpha *= k; c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };
  const star = 'M0 -27L9 -8L27 0L9 8L0 27L-9 8L-27 0L-9 -8Z'; // 星盾上的四角星
  // 支柱和安装座：座子从藏蓝机腹下面露出一截
  const strut = (x1, y1, x2, y2) => cap(x1, y1, x2, y2, 9, 8, ST, { t: 4, w: 5 });
  const foot = (x, y = 100) => S(box(x - 21, y, 42, 24, 7), GD, { t: 4, w: 4 });

  // 襟翼：一整条翼板，根部 (x1, y1)→(x2, y2) 压在机翼下面，两头往后伸 d1、d2，收窄的那头靠机身；中间两道细缝，后沿一道藏蓝边
  const flap = (c, h, x1, y1, x2, y2, d1, d2, lean) => {
    const at = (k, v) => [x1 + (x2 - x1) * k + lean * v, y1 + (y2 - y1) * k - (d1 + (d2 - d1) * k) * v];
    const path = () => { c.beginPath(); c.moveTo(...at(0, -.5)); c.lineTo(...at(0, .75)); c.quadraticCurveTo(...at(0, 1), ...at(.05, 1)); c.lineTo(...at(.95, 1)); c.quadraticCurveTo(...at(1, 1), ...at(1, .75)); c.lineTo(...at(1, -.5)); c.closePath(); };
    path(); fill(c, h, T(h, GD)); c.save(); c.clip(); c.beginPath(); c.moveTo(...at(-.1, .95)); c.lineTo(...at(1.1, .95)); c.strokeStyle = T(h, NV); c.lineWidth = 11; c.stroke(); c.restore();
    c.strokeStyle = h.ink; c.lineWidth = 3; for (const k of [.36, .7]) { c.beginPath(); c.moveTo(...at(k, 0)); c.lineTo(...at(k, 1)); c.stroke(); } path(); c.lineWidth = 4.5; c.stroke();
  };
  // 襟翼的铰链座：细长的水滴罩，从翼面伸到襟翼上，把两边连起来
  const seat = (c, h, x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -19); c.quadraticCurveTo(7, -8, 6, 5); c.quadraticCurveTo(5, 14, 0, 15); c.quadraticCurveTo(-5, 14, -6, 5); c.quadraticCurveTo(-7, -8, 0, -19); c.closePath(); fill(c, h, ST, 3.6); c.restore(); };
  // 金环：一条有厚度的扁带子
  const band = (h, d) => line(h, d, 14, GD) + P(d, 'none', 5, h.ink, 'stroke-opacity=".28" transform="translate(2.5 3.5)"') + P(d, 'none', 3, '#ffffff', 'stroke-opacity=".7" transform="translate(-1.5 -3)"');
  // 机翼前缘灯：近处三只、远处三只
  const EDGE = [[[-232, 61], [-208, 65], [-184, 67]], [[205, -35], [223, -40], [241, -45]]];
  // 软网的粗绳
  const NET = 'M-146 -80C-158 -108 -136 -146 -100 -149C-84 -151 -74 -146 -60 -148C-28 -150 -10 -122 -18 -92C-60 -92 -104 -88 -146 -80Z', ROPE = 'M-150 -140L-106 -96M-106 -140L-54 -88M-62 -140L-14 -92M-150 -96L-106 -140M-114 -88L-62 -140M-62 -96L-14 -144', HEM = 'M-134 -90L-118 -69L-100 -95L-82 -74L-64 -99L-47 -79L-30 -101';
  // 液压支脚：上筒、亮杆、球头，踩着一只大圆盘
  const pad = (h, x, y) => S(box(x - 17, y - 8, 34, 24, 6), GD, { t: 4, w: 4 }) + cap(x, y + 6, x, 156, 6, 6, ST, { t: 3, w: 4 }) + S(box(x - 11, y + 8, 22, 20, 5), W, { t: 3, w: 4 }) +
    S(`M${x - 37} 165V170C${x - 34} 187 ${x + 34} 187 ${x + 37} 170V165Z`, GD, { t: 3, w: 4.5 }) + E(x, 165, 37, 13.5, GD, 4.5) + E(x, 165, 30, 9.8, NV, 2.5) + `<path d="${star}" transform="translate(${x} 166.5) scale(.92 .29)" fill="${T(h, GD)}"/>` + E(x, 154, 8, 6.5, ST, 4);
  // 收放式起落架：机腹舱门往两边打开，中间放下一只大轮
  const door = (h, s) => G(S('M15 -4H42L60 32Q61 37 55 38L35 41Q29 41 27 36Z', NV, { t: 4, w: 4.5 }) + `<path d="${star}" transform="translate(40 18) rotate(-20) scale(.44)" fill="${T(h, GD)}"/>`, 0, 0, 0, s, 1);
  const bay = (h, x, y, r) => G(door(h, 1) + door(h, -1), x, y) + strut(x, y, x, 182 - r) + wheel(x, 182 - r, r) + E(x, 182 - r, 7, 7, GD, 3);

  CP.hero.kit('xunxun', {
    own: 'thief',
    lift: {
      // 翘翼尖：两边翼尖各立起一片小翼，根部顺着翼尖包过来
      winglet: { box: [-296, -150, 580, 190], icon: [-246, 4, .8],
        under: () => S('M204 -78C222 -86 226 -104 230 -132Q231 -139 238 -139H252Q259 -139 260 -132C264 -110 268 -92 272 -60L214 -56Z', NV, { t: 5, inner: P('M200 -150H280V-122H200Z', GD, 0) }),
        over: () => S('M-204 15C-232 14 -250 2 -262 -20Q-265 -26 -271 -26H-280Q-288 -26 -287 -18C-287 0 -284 16 -274 32L-222 34Z', NV, { t: 5, inner: P('M-300 -50H-240L-246 -9H-300Z', GD, 0) }) },
      // 大襟翼：机翼后沿放下一整排金色襟翼，藏蓝后沿，轻轻抬放
      flaps: { icon: [-154, 10, .5],
        liveUnder(c, { t, h }) { flap(c, h, 136, -74, 236, -83, 8, 21 + Math.sin(t * 1.6) * 2, -8); },
        live(c, { t, h }) {
          c.save(); c.beginPath(); c.moveTo(-290, 27); c.lineTo(-265, 25); c.quadraticCurveTo(-194, 8, -60, -1); c.lineTo(-60, -80); c.lineTo(-290, -80); c.closePath(); c.clip(); flap(c, h, -232, 19, -78, 1, 31 + Math.sin(t * 1.6) * 3, 11, -16); c.restore();
          c.beginPath(); c.moveTo(-246, 22); c.quadraticCurveTo(-180, 8, -66, -1); c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = h.ink; c.stroke();
          seat(c, h, -204, 16, -.45); seat(c, h, -146, 10, -.45); seat(c, h, 172, -73, -.2); seat(c, h, 208, -76, -.2); } },
      // 金环翼尖：扁扁的金带从翼面弯上去，绕一圈再接回翼面，两个根部都包在藏蓝整流罩里
      loop: { box: [-300, -140, 590, 176], icon: [-246, -6, .75],
        under: h => band(h, 'M194 -80C200 -108 226 -124 252 -120C278 -116 276 -92 254 -78') + S('M178 -66C182 -88 192 -96 204 -95C222 -90 236 -90 250 -94C262 -96 270 -86 272 -66Z', NV, { t: 4, w: 4.5 }),
        over: h => band(h, 'M-206 8C-210 -16 -238 -32 -264 -30C-292 -28 -292 -4 -266 12') + S('M-279 24C-280 8 -270 0 -258 3C-242 8 -228 5 -214 -1C-202 -4 -192 2 -187 13C-214 14 -240 18 -262 25Q-276 30 -279 24Z', NV, { t: 4, w: 4.5 }) + rivets(-262, 13, -205, 6, 4) }
    },
    light: {
      // 队尾灯：机尾扣着一只圆灯笼，外面有竖骨架，守在队尾时大家都看得见
      tail: { box: [-264, -78, 82, 86], icon: [-226, -34, .95],
        over: h => S('M-215 -58Q-207 -66 -197 -68C-203 -46 -203 -24 -196 1L-214 -9C-219 -26 -219 -44 -215 -58Z', NV, { t: 3, w: 4.5 }) + E(-232, -34, 21, 25, '#ffe9a8', 4.5) + P('M-238 -58C-250 -46 -250 -22 -238 -10M-226 -58C-214 -46 -214 -22 -226 -10M-232 -59V-9', 'none', 3.4, T(h, NV)) + S(box(-243, -66, 22, 11, 4), GD, { t: 2, w: 4 }) + S(box(-243, -13, 22, 11, 4), GD, { t: 2, w: 4 }),
        live(c, { t }) { const k = .3 + .25 * Math.sin(t * 1.8), g = c.createRadialGradient(-232, -34, 4, -232, -34, 44); g.addColorStop(0, '#fff3c4'); g.addColorStop(.45, 'rgba(255,224,138,.6)'); g.addColorStop(1, 'rgba(255,224,138,0)'); c.globalAlpha *= k; c.fillStyle = g; c.fillRect(-276, -78, 88, 88); } },
      // 机翼前缘灯：灯槽嵌在两边机翼的前缘，一边亮完换另一边
      edge: { box: [-256, -66, 520, 152], icon: [-208, 58, .85],
        over: h => line(h, 'M-234 61Q-208 66 -182 67', 21, GD) + line(h, 'M205 -35L241 -45', 17, GD) + EDGE.map((e, j) => e.map(([x, y]) => E(x, y, j ? 7 : 8.5, j ? 7 : 8.5, '#fff3c4', 3)).join('')).join(''),
        live(c, { t }) { EDGE.forEach((e, j) => { const k = Math.min(1, Math.max(0, Math.sin(t * 3 + j * Math.PI) * 1.5)); for (const [x, y] of e) lamp(c, x, y, j ? 24 : 30, '#ffe9a0', k); }); } },
      // 跟我来灯牌：嵌在机腹侧面的弧形灯板，金色箭头一格一格往前跑
      follow: { from: { id: 'escort' }, box: [28, 44, 166, 72], icon: [110, 80, .54],
        over: () => S('M50 55C92 66 134 68 174 62Q184 61 182 70C176 90 156 101 128 105C100 108 74 108 54 106Q42 105 41 94V63Q41 53 50 55Z', GD, { t: 4, w: 5 }) + P('M54 63C94 73 134 75 172 70C166 84 150 92 126 96C100 99 76 99 56 97Q50 96 50 90V68Q50 62 54 63Z', '#16294d', 3.4),
        live(c, { t, h }) { for (let i = 0; i < 4; i++) { const x = 68 + i * 26, k = Math.max(0, Math.sin(t * 3.4 - i * .9)), y = 82 + i * .6; c.save(); c.translate(x, y); c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-6, -11); c.lineTo(6, 0); c.lineTo(-6, 11); c.globalAlpha *= .35 + .65 * k; c.strokeStyle = '#ffd35a'; c.lineWidth = 7; c.stroke(); c.restore(); lamp(c, x, y, 24, '#ffd35a', k * .5); } } }
    },
    back: {
      // 观察泡：机背上的圆玻璃顶，里面平放着一只金色罗盘，四角星指针慢慢转
      compass: { box: [-102, -148, 100, 72], icon: [-50, -108, .85],
        over: () => P('M-84 -96C-84 -124 -70 -139 -50 -139C-30 -139 -16 -124 -16 -98Z', '#c8ebfa', 4.5) + E(-50, -104, 31, 10, GD, 3.4) + S('M-96 -85C-94 -96 -88 -100 -78 -98C-60 -92 -40 -93 -22 -99C-12 -102 -7 -98 -6 -94C-38 -94 -68 -91 -96 -85Z', NV, { t: 3, w: 4.5 }) + P('M-84 -94C-62 -88 -40 -89 -16 -95', 'none', 4, GD),
        live(c, { t, h }) {
          c.save(); c.translate(-50, -106); c.scale(1, .4); c.rotate(Math.sin(t * .7) * 1.6 + t * .3); c.lineJoin = 'round'; const p = new Path2D(star); c.strokeStyle = h.ink; c.lineWidth = 7; c.stroke(p); c.fillStyle = T(h, NV); c.fill(p); c.beginPath(); c.moveTo(0, -8); c.lineTo(26, 0); c.lineTo(0, 8); c.closePath(); c.fillStyle = '#ffffff'; c.fill(); c.restore(); // 白色的一角是指针
          c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 5; c.beginPath(); c.moveTo(-75, -118); c.quadraticCurveTo(-71, -128, -61, -132); c.stroke(); } },
      // 软网背包：机背整流舱的盖子打开，一大团粗绳软网从舱口鼓出来，网边搭在舱沿外面，坠着圆圆的软浮球
      net: { box: [-172, -160, 172, 104], icon: [-84, -108, .58],
        over: () => S(NET, '#8fb8de', { t: 4, w: 5, inner: P(ROPE, 'none', 12) + P(ROPE, 'none', 6.5, '#fff3cf') }) + P(NET, 'none', 12) + P(NET, 'none', 6.5, '#fff3cf') +
          S('M-164 -72C-160 -84 -150 -89 -138 -87C-104 -97 -66 -103 -28 -104C-14 -106 -4 -102 -3 -94C-36 -95 -66 -91 -94 -86C-122 -83 -144 -79 -164 -72Z', NV, { t: 4, w: 5 }) + P(HEM, 'none', 12) + P(HEM, 'none', 6.5, '#fff3cf') + [[-118, -69], [-82, -74], [-47, -79]].map(([x, y]) => E(x, y, 8, 8, GD, 4)).join('') },
      // 转盘雷达：机背支架托着一只大圆盘，慢慢转，看得见很远的队员
      dish: { box: [-112, -168, 126, 90], icon: [-48, -124, .62],
        over: () => cap(-64, -92, -56, -136, 7, 6, ST, { t: 3, w: 4 }) + cap(-32, -96, -40, -136, 7, 6, ST, { t: 3, w: 4 }) + S('M-88 -86C-82 -98 -72 -102 -58 -103H-36C-24 -103 -16 -102 -10 -94C-36 -93 -64 -90 -88 -86Z', NV, { t: 3, w: 4 }) +
          S('M-106 -146C-104 -132 -76 -126 -48 -126C-20 -126 8 -132 10 -146Z', NV, { t: 4, w: 5 }) + E(-48, -146, 58, 14, W, 4.5),
        live(c, { t, h }) { c.beginPath(); c.ellipse(-48, -146, 54, 11.5, 0, 0, TAU); c.clip(); c.translate(-48, -146); c.scale(1, .24); c.rotate(t * 1.3); c.fillStyle = T(h, GD); c.fillRect(-60, -11, 120, 22); c.beginPath(); c.arc(0, 0, 21, 0, TAU); fill(c, h, T(h, NV)); c.fillStyle = '#ffffff'; c.scale(.65, .65); c.fill(new Path2D(star)); } }
    },
    land: {
      // 收放式起落架：机腹舱门往两边打开，门上有四角星，中间放下一只大轮
      bay: { swap: true, box: [-114, 84, 332, 104], icon: [50, 140, .31],
        under: h => bay(h, -46, 110, 25) + bay(h, 148, 108, 25) },
      // 液压支脚：三只伸缩腿踩着藏蓝金边的大圆盘，盘面有四角星
      pads: { swap: true, box: [-112, 84, 308, 104], icon: [42, 140, .33],
        under: h => pad(h, -68, 118) + pad(h, 40, 118) + pad(h, 148, 106) },
      // 水翼：每条细支柱下面横着一片扁平翼板，能贴着海面滑
      foil: { swap: true, box: [-144, 84, 362, 104], icon: [38, 140, .27],
        under: () => foot(-46) + foot(148, 92) + [[-46, 112, -22], [148, 104, 140]].map(([x, y, x2]) => S(`M${x - 12} ${y}H${x + 12}L${x2 + 8} 168H${x2 - 10}Z`, ST, { t: 4, w: 4.5 })).join('') +
          ['M-120 176L-40 160C-14 154 34 146 62 146Q74 148 66 156L30 172C10 181 -70 184 -110 184Q-124 183 -120 176Z', 'M64 176L122 160C146 154 178 146 200 146Q212 148 204 156L178 172C160 181 110 184 74 184Q60 183 64 176Z'].map((d, i) => S(d, W, { t: 6, w: 5, inner: P(i ? 'M50 160H92L84 190H50ZM180 140H220V170H172Z' : 'M-130 160H-88L-98 190H-130ZM40 140H80V170H30Z', GD, 4) })).join('') + S(box(-40, 156, 36, 13, 6), NV, { t: 3, w: 4 }) + S(box(122, 156, 36, 13, 6), NV, { t: 3, w: 4 }) }
    }
  });
})();
