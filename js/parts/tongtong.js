// 铜铜的零件：老工匠用黄铜、木头、皮带亲手做的，配古铜机身和墨绿漆
// 坐标就是 js/heroes/tongtong.js 里机身的坐标：细尾巴上沿从 (-70, -50) 到 (-226, -66)，表盘脸圆心 (124, 4) 半径 77，机腹 y≈102（x -40~150），桨毂在 (-20, -164)
// 敞篷座舱（x -56~92, y -112~-46）和人字桨架要空着，背上的零件都装在细尾巴上（x -190~-130）
(function () {
  'use strict';
  const CP = window.CP, { G, P, E, S, R, box, cap, seam, rivets, bolts } = CP.hero.svg;
  const CO = '#b8743a', GN = '#2f6b55', BR = '#e6b54c', WD = '#d39a5c', LE = '#7a4a30', DI = '#fff3d6', RUB = '#4a3a36', GRAIN = '#a86c38', TAU = Math.PI * 2;
  const lamp = (c, x, y, r, col, k) => { c.save(); c.translate(x, y); const g = c.createRadialGradient(0, 0, 1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, col); g.addColorStop(1, col + '00'); c.globalAlpha *= Math.max(0, k); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };
  const pen = (c, h) => (col, w = 4.5) => { if (col) { c.fillStyle = h.swap[col] || col; c.fill('evenodd'); } c.strokeStyle = h.ink; c.lineWidth = w; c.stroke(); };
  // 画布上的齿轮：r 齿根半径，n 齿数，d 齿高
  const cogPath = (c, r, n, d) => { c.beginPath(); for (let i = 0; i < n; i++) for (const [a, q] of [[0, r], [.14, r + d], [.42, r + d], [.56, r]]) { const w = (i + a) * TAU / n; c.lineTo(Math.cos(w) * q, Math.sin(w) * q); } c.closePath(); };
  // 桨轴上的木头或黄铜罩子
  const dome = (c, h, col, k = 1) => { const f = pen(c, h); c.beginPath(); c.moveTo(-28 * k, 5); c.quadraticCurveTo(-24 * k, -22, 0, -24); c.quadraticCurveTo(24 * k, -22, 28 * k, 5); c.closePath(); f(col, 5); c.beginPath(); c.arc(0, -27, 7, 0, TAU); f(BR, 4); };
  // 机腹上的黄铜安装板，四角有螺栓
  const plate = (x, y, w = 52, a = 0) => G(S(box(-w / 2, -11, w, 22, 7), BR, { t: 4, w: 4.5 }) + bolts([[-w / 2 + 10, 0], [w / 2 - 10, 0]]), x, y, a);
  // 木头车轮：细轮胎、宽木圈、八根木辐条、黄铜轴头
  const cart = (x, y, r) => E(x, y, r, r, RUB) + E(x, y, r * .86, r * .86, WD, 3.5) + E(x, y, r * .6, r * .6, DI, 3.5) + G([0, 45, 90, 135].map(a => G(P(`M${-r * .62} 0H${r * .62}`, 'none', 9) + P(`M${-r * .66} 0H${r * .66}`, 'none', 4.5, WD), 0, 0, a)).join(''), x, y) + E(x, y, r * .27, r * .27, BR, 4);
  // 车床车出来的木腿：上下细、中间鼓
  const spindle = (x1, y1, x2, y2) => { const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI - 90; return G(S(`M-7 0C-8 ${L * .2} -15 ${L * .3} -13 ${L * .5}C-12 ${L * .7} -7 ${L * .8} -7 ${L}H7C7 ${L * .8} 12 ${L * .7} 13 ${L * .5}C15 ${L * .3} 8 ${L * .2} 7 0Z`, WD, { t: 5, w: 5 }) + P(`M-13 ${L * .38}H13M-12 ${L * .6}H12`, 'none', 8) + P(`M-12 ${L * .38}H12M-11 ${L * .6}H11`, 'none', 3.5, GN), x1, y1, a); };

  CP.hero.kit('tongtong', {
    own: 'clock',
    lift: {
      // 铜箍木桨：木桨叶上打三道黄铜箍
      hoops: { rotor: { w: 1.35, tip: .84, tipCol: BR, band: [[.28, .34, BR], [.48, .54, BR], [.68, .74, BR]] } },
      // 老吊扇桨：四片又短又宽的木叶子，中间一个绿圆罩
      parlor: { rotor: { n: 4, L: .88, w: 1.35, flare: .7, tip: .6, band: [[.24, .32, BR]], hub: (c, { h }) => dome(c, h, GN) } },
      // 指针桨：三根墨绿钟表指针，桨毂是一只慢慢转的黄铜齿轮
      hands: { rotor: { n: 3, col: GN, tipCol: BR, w: .95, flare: 1.7, tip: .64, hub(c, { t, h }) { const f = pen(c, h); c.save(); c.translate(0, -5); c.scale(1, .5); c.rotate(t * .8); cogPath(c, 29, 10, 9); c.restore(); f(BR, 4.5); c.beginPath(); c.ellipse(0, -9, 13, 8, 0, 0, TAU); f(GN, 4); } } }
    },
    light: {
      // 提灯：黄铜弯臂从机头伸出来，挂一盏会晃的玻璃油灯
      lantern: { box: [168, 2, 104, 88], icon: [232, 52, .56],
        over: () => P('M194 66C236 74 218 14 256 16', 'none', 15) + P('M194 66C236 74 218 14 256 16', 'none', 7, BR) + G(plate(0, 0, 40), 194, 64, -62) + E(256, 17, 6, 6, BR, 4),
        live(c, { t, h }) { const f = pen(c, h); c.translate(256, 18); c.rotate(Math.sin(t * 1.9) * .1); c.beginPath(); c.arc(0, 12, 9, 0, TAU); f(null, 4); c.beginPath(); c.moveTo(-9, 18); c.lineTo(9, 18); c.lineTo(20, 32); c.lineTo(-20, 32); c.closePath(); f(BR);
          c.beginPath(); c.moveTo(-15, 32); c.quadraticCurveTo(-23, 52, -15, 70); c.lineTo(15, 70); c.quadraticCurveTo(23, 52, 15, 32); c.closePath(); f('#ffe9a8', 4); lamp(c, 0, 53, 44, '#ffc55a', .8 + .15 * Math.sin(t * 7) * Math.sin(t * 3.1));
          c.beginPath(); c.moveTo(0, 41); c.quadraticCurveTo(11, 55, 0, 65); c.quadraticCurveTo(-11, 55, 0, 41); c.fillStyle = '#ff9a2e'; c.fill(); c.beginPath(); c.roundRect ? c.roundRect(-20, 69, 40, 13, 4) : c.rect(-20, 69, 40, 13); f(GN); } },
      // 整点灯：表盘铜圈上嵌十二颗小灯，像秒针一样一颗颗亮过去
      hours: { box: [38, -82, 172, 172], icon: [124, 4, .54],
        over: () => Array.from({ length: 12 }, (_, i) => { const a = i * TAU / 12, x = 124 + Math.cos(a) * 69, y = 4 + Math.sin(a) * 69; return E(x, y, 10, 10, GN, 4) + E(x, y, 5.5, 5.5, '#fff3c4', 0); }).join(''),
        live(c, { t }) { for (let i = 0; i < 12; i++) { const a = i * TAU / 12 - TAU / 4, back = ((t * 4 - i) % 12 + 12) % 12; lamp(c, 124 + Math.cos(a) * 69, 4 + Math.sin(a) * 69, 25, '#ffd36b', Math.max(.12, 1 - back / 4)); } } },
      // 工作台灯：老工匠桌上的折臂灯，夹在机腹前头，绿灯罩轻轻点头
      bench: { box: [146, 24, 142, 106], icon: [236, 74, .46],
        over: () => cap(172, 95, 228, 112, 7, 6, BR, { t: 4 }) + cap(228, 112, 254, 48, 6, 6, BR, { t: 4 }) + P('M236 108L258 56', 'none', 3.5) + E(228, 112, 10, 10, GN, 4) + plate(172, 90, 46, -18) + E(254, 48, 9, 9, GN, 4),
        live(c, { t, h }) { const f = pen(c, h); c.translate(254, 46); c.rotate(.5 + Math.sin(t * 1.3) * .07); const g = c.createLinearGradient(30, 0, 220, 0); g.addColorStop(0, 'rgba(255,225,130,.75)'); g.addColorStop(1, 'rgba(255,225,130,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(34, -24); c.lineTo(220, -84); c.lineTo(220, 84); c.lineTo(34, 24); c.fill();
          c.beginPath(); c.ellipse(34, 0, 11, 13, 0, 0, TAU); f('#fff3c4', 3.5); c.beginPath(); c.moveTo(-10, -9); c.lineTo(3, -11); c.quadraticCurveTo(12, -28, 34, -30); c.quadraticCurveTo(26, 0, 34, 30); c.quadraticCurveTo(12, 28, 3, 11); c.lineTo(-10, 9); c.closePath(); f(GN, 5); c.beginPath(); c.moveTo(10, -14); c.quadraticCurveTo(16, -21, 25, -23); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 4; c.stroke(); lamp(c, 38, 0, 30, '#ffe08a', .8); } }
    },
    back: {
      // 工具皮包：搭在细尾巴上，一条宽皮带从包盖外面绕尾巴一整圈扣紧，扳手和锤子露出头
      satchel: { box: [-206, -128, 92, 160], icon: [-161, -46, .42],
        under: () => G(P('M0 0V-52', 'none', 15) + P('M0 0V-52', 'none', 7, WD) + S(box(-19, -64, 38, 18, 5), '#b8c5d1', { t: 4, w: 4.5 }), -170, -50, -8) + G(S('M-6 0V-36C-20 -42 -18 -60 -7 -62V-49H7V-62C18 -60 20 -42 6 -36V0Z', BR, { t: 4, w: 4.5 }), -146, -48, 12),
        over: () => S('M-187 -62Q-160 -66 -134 -59L-133 -14Q-133 0 -147 1H-175Q-189 0 -189 -14Z', '#9a5f3c', { t: 6, w: 5, inner: P('M-181 -40V-14Q-181 -7 -174 -7H-148Q-141 -7 -141 -14V-40', 'none', 2.6, DI, 'stroke-dasharray="6 5"') }) + S('M-192 -66Q-160 -73 -129 -62L-132 -34Q-160 -20 -190 -36Z', GN, { t: 5, w: 5 }) +
          S('M-169 -69Q-160 -71 -151 -68L-149 24Q-158 20 -167 11Z', LE, { t: 4, w: 4.5 }) + P(box(-174, -30, 29, 23, 5), BR, 4.5) + P(box(-166, -24, 13, 11, 2), LE, 3) + P('M-170 -18H-157', 'none', 3.5) },
      // 发条钥匙：上弦用的蝴蝶形大铜片，插在尾巴的铜锁座上，咔嗒咔嗒慢慢转
      windkey: { box: [-198, -80, 72, 40], icon: [-162, -84, .62],
        over: () => S('M-193 -52L-189 -66L-178 -67L-175 -76H-149L-147 -51Q-170 -56 -193 -52Z', BR, { t: 5, w: 5 }) + bolts([[-183, -59]]),
        live(c, { t, h }) { const f = pen(c, h), q = t * .8, a = (Math.floor(q) + Math.min(1, (q % 1) * 2.2)) * TAU / 8, k = Math.cos(a), s = Math.abs(k) < .18 ? .18 : k;
          c.translate(-162, -74); c.beginPath(); c.rect(-6, -14, 12, 16); f(BR, 4.5); c.translate(0, -20);
          const wing = () => { c.beginPath(); c.moveTo(0, -10); c.bezierCurveTo(10, -26, 44, -30, 45, -14); c.bezierCurveTo(46, -4, 36, 1, 34, 4); c.bezierCurveTo(36, 18, 14, 22, 0, 12); c.bezierCurveTo(-14, 22, -36, 18, -34, 4); c.bezierCurveTo(-36, 1, -46, -4, -45, -14); c.bezierCurveTo(-44, -30, -10, -26, 0, -10); c.closePath(); };
          c.save(); c.scale(s, 1); wing(); c.fillStyle = h.swap[BR] || BR; c.fill(); c.clip(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-50, -30, 100, 13); c.fillStyle = 'rgba(90,50,20,.16)'; c.fillRect(-50, 5, 100, 20); c.restore(); c.save(); c.scale(s, 1); wing(); c.restore(); f(null, 5.5);
          c.beginPath(); c.roundRect ? c.roundRect(-7, -15, 14, 32, 5) : c.rect(-7, -15, 14, 32); f(BR, 4.5); } },
      // 小钟屋：木头挂钟骑在尾巴上，指针会走，钟摆垂下来左右摆
      cuckoo: { box: [-206, -136, 86, 114], icon: [-161, -70, .5],
        over: () => S('M-188 -98H-134V-54Q-160 -62 -188 -58Z', WD, { t: 5, w: 5, inner: P('M-178 -100V-50M-144 -100V-50', 'none', 3, GRAIN) }) + S('M-194 -50L-191 -64Q-161 -70 -131 -58L-128 -44Q-160 -54 -194 -50Z', LE, { t: 4, w: 4.5 }) + S('M-161 -129L-125 -101Q-122 -92 -132 -92L-161 -112L-190 -92Q-200 -92 -197 -101Z', GN, { t: 5, w: 5 }) + E(-161, -84, 17, 17, BR, 4.5) + E(-161, -84, 12, 12, DI, 3),
        live(c, { t, h }) { const f = pen(c, h); c.lineCap = 'round'; c.save(); c.translate(-161, -84); for (const [a, L, w] of [[t * .5, 9, 3.5], [t * .06 + 4, 6, 4]]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(a) * L, -Math.cos(a) * L); c.strokeStyle = '#d9572f'; c.lineWidth = w; c.stroke(); } c.restore();
          c.translate(-161, -52); c.rotate(Math.sin(t * 2.6) * .26); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 34); f(null, 9); c.strokeStyle = h.swap[BR] || BR; c.lineWidth = 4; c.stroke(); c.beginPath(); c.arc(0, 42, 12, 0, TAU); f(BR, 4.5); c.beginPath(); c.arc(-3, 38, 3.5, 0, TAU); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); } }
    },
    land: {
      // 马车轮：两只一样大的木辐条轮，上面是黄铜弹簧片
      cart: { swap: true, box: [-122, 76, 262, 122], icon: [8, 140, .38],
        under: () => [[-70, 88], [88, 96]].map(([x, y]) => cap(x, y, x, 150, 8, 7, BR, { t: 4 }) + cart(x, 155, 34)).join(''),
        over: () => [[-70, 97, 14], [88, 103, 0]].map(([x, y, a]) => P(`M${x - 38} 120Q${x} ${y - 4} ${x + 38} 120Q${x} 140 ${x - 38} 120Z`, 'none', 14) + P(`M${x - 38} 120Q${x} ${y - 4} ${x + 38} 120Q${x} 140 ${x - 38} 120Z`, 'none', 6, BR) + bolts([[x - 38, 120], [x + 38, 120]]) + plate(x, y, 44, a)).join('') },
      // 摇椅脚：两条弯木板，车床车的木腿，停下来会像摇椅一样
      rocker: { swap: true, box: [-186, 76, 412, 122], icon: [18, 140, .24],
        under: () => P('M-68 134H116', 'none', 14) + P('M-68 134H116', 'none', 6.5, WD) + spindle(-58, 92, -72, 170) + spindle(108, 96, 122, 168),
        over: () => S('M-166 138Q18 213 206 130Q216 126 218 135Q218 141 210 146Q18 228 -172 154Q-180 148 -176 141Q-173 135 -166 138Z', WD, { t: 5, w: 5, inner: P('M-150 151Q18 218 190 146', 'none', 3, GRAIN) }) + plate(-60, 99, 46, 12) + plate(108, 100, 46, -4) },
      // 齿轮脚：两只会转的大铜齿轮，用一条皮带连着一起转
      cogs: { swap: true, box: [-114, 76, 250, 122], icon: [8, 144, .36],
        over: () => cap(86, 100, 86, 148, 9, 6, GN, { t: 4 }) + cap(-68, 94, -72, 156, 9, 6, GN, { t: 4 }) + plate(87, 100, 54, -3) + plate(-66, 95, 50, 14) + E(86, 148, 9, 9, BR, 4) + E(-72, 156, 8, 8, BR, 4),
        liveUnder(c, { t, h }) { const f = pen(c, h), A = [86, 148, 32, 11], B = [-72, 156, 25, 9];
          c.lineJoin = 'round'; for (const [w, col] of [[13, h.ink], [6, LE]]) { c.beginPath(); c.moveTo(86, 133); c.lineTo(-72, 144); c.arc(-72, 156, 12, -TAU / 4, TAU / 4, true); c.lineTo(86, 163); c.arc(86, 148, 15, TAU / 4, -TAU / 4, true); c.closePath(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
          for (const [x, y, r, n] of [A, B]) { c.save(); c.translate(x, y); c.rotate(t * .9 * 32 / r); cogPath(c, r, n, 9); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .4, q = r * .66, z = r * .17; c.moveTo(Math.cos(a) * q + z, Math.sin(a) * q); c.arc(Math.cos(a) * q, Math.sin(a) * q, z, 0, TAU); } f(BR, 5); c.restore(); c.beginPath(); c.arc(x, y, r * .82, 3.5, 4.6); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 4; c.stroke(); } } }
    }
  });
})();
