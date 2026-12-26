// 澜澜的零件：消防吊运机的装备，围着“喷水”和“鼓劲”来想。红机身、奶白条、水蓝的水管，零件用同样的颜色
// 坐标就是 js/heroes/lanlan.js 里机身的坐标：脊梁上沿从 (-240, -76) 斜到 (-90, -92)，下沿 y≈-46；水箱是 (-16, 50) 的椭圆 94×80，
// 水箱窗在 (16, 44)，水管盘在 (-78, 42)，驾驶舱肚子 y≈68，桨毂在 (-14, -168)。支柱根在脊梁下沿的 (-176, -44)、(-44, -44) 两处
(function () {
  'use strict';
  const CP = window.CP, { G, P, E, eD, S, R, box, ST, rivets, bolts } = CP.hero.svg;
  const RED = '#d9432f', CR = '#fff0d2', DK = '#4a5768', AQ = '#4fc0e6', Y = '#ffc93f', FOAM = '#effcff', TAU = Math.PI * 2;
  const hue = (h, c) => h.swap[c] || c;
  const lamp = (c, x, y, r, col, k) => { if (k <= 0) return; c.save(); c.translate(x, y); const g = c.createRadialGradient(0, 0, 1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, col); g.addColorStop(1, col + '00'); c.globalAlpha *= k; c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };
  const dot = (c, x, y, r, col, ink, w = 3) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); if (ink) { c.strokeStyle = ink; c.lineWidth = w; c.stroke(); } };
  // 机身上的水管、支柱是同样的画法：描边、管身、高光
  const pipe = (d, w, c) => P(d, 'none', w + 10) + P(d, 'none', w, c) + P(d, 'none', w * .22, '#ffffff', `stroke-opacity=".45" transform="translate(-2 ${-w * .2})"`);
  const leg = (d, w = 9) => P(d, 'none', w + 9) + P(d, 'none', w, ST);
  const line = (c, w, col, ink, path) => { c.lineCap = 'round'; for (const [q, k] of [[w + 7, ink], [w, col]]) { if (!k) continue; c.beginPath(); path(); c.strokeStyle = k; c.lineWidth = q; c.stroke(); } };
  // 起落架的安装座：两块夹板夹住脊梁下沿，一块从驾驶舱肚子里伸出来
  const clamps = () => [-174, -45].map(x => S(R([[x - 17, -53], [x + 17, -53], [x + 13, -33], [x - 13, -33]], 5), DK, { t: 4, w: 4 }) + bolts([[x - 8, -44], [x + 8, -44]])).join('');
  const socket = () => S(R([[138, 56], [190, 56], [180, 80], [148, 80]], 6), DK, { t: 4, w: 4 }) + rivets(152, 74, 176, 74, 3);

  // 水位灯管：贴着水箱右边的弧线，a 从下往上 0~1
  const GA = a => { const q = (.86 - 1.72 * a); return [-16 + Math.cos(q) * 88, 50 + Math.sin(q) * 75]; }, CELLS = 7;
  const tube = (a, b) => Array.from({ length: 13 }, (_, i) => GA(a + (b - a) * i / 12)).map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join('');
  // 彩虹花洒灯的六种颜色
  const BOW = [RED, '#ff9a3c', '#ffd84f', '#5fd08a', AQ, '#4a78e0'];
  // 卷起来的消防水带：一圈压一圈，外头露出水带接头
  const coil = (x, y, r) => {
    const q = i => { const k = i / 64, w = -TAU / 4 - k * 1.7 * TAU, l = (r - 7) - k * (r - 21); return (x + Math.cos(w) * l).toFixed(1) + ' ' + (y + Math.sin(w) * l).toFixed(1); }, top = y - r + 7;
    const d = `M${x + r * .5} ${top - 1}L` + Array.from({ length: 65 }, (_, i) => q(i)).join('L');
    return E(x, y, r - 2.5, r - 2.5, '#2a5f7d') + P(d, 'none', 15) + P(d, 'none', 7, AQ) + P(d, 'none', 1.8, '#ffffff', 'stroke-opacity=".5" transform="translate(-.6 -1.4)"') + S(box(x + r * .5 - 3, top - 9.5, 14, 17, 4), CR, { t: 3, w: 4 });
  };
  const hub = (x, y, r) => E(x, y, r, r, RED) + [0, 60, 120].map(a => G(P(`M${-r * .72} 0H${r * .72}`, 'none', 4.5, CR), x, y, a)).join('') + E(x, y, r * .3, r * .3, ST, 3);
  // 水柱起落架：两只花洒的中心和半宽
  const JETS = [[-134, 130, 34], [174, 130, 30]];

  // 一只雨靴：脚踝在 (x, 116)，靴底落在原装轮子的高度
  const boot = (x, k) => G(S('M-26 -74H24V-34C46 -32 64 -24 66 -4V2H-30C-24 -26 -30 -48 -26 -74Z', RED, { t: 8, w: 5, inner: P('M40 -40Q34 -18 46 6H80V-40Z', CR, 4) }) + S(box(-34, -6, 104, 14, 6), DK, { t: 3, w: 4 }) + S(box(-32, -84, 62, 19, 8), CR, { t: 4, w: 5 }) + P('M0 -52C7 -43 9 -39 9 -34A9 9 0 0 1 -9 -34C-9 -39 -7 -43 0 -52Z', AQ, 3.5), x, 193 - 8 * k, 0, k);
  // 一柱水花：上窄下宽，水纹往下跑，脚下一圈泡沫
  const spray = (c, t, x, y, w) => {
    const top = y + 8, end = 178; c.save(); c.lineCap = 'round';
    const g = c.createLinearGradient(0, top, 0, end); g.addColorStop(0, '#5cc6e8'); g.addColorStop(1, '#bdeefc'); c.fillStyle = g; c.globalAlpha *= .92;
    c.beginPath(); c.moveTo(x - w + 4, top); c.quadraticCurveTo(x - w, end - 20, x - w - 3, end); c.lineTo(x + w + 3, end); c.quadraticCurveTo(x + w, end - 20, x + w - 4, top); c.strokeStyle = '#3f9dc2'; c.lineWidth = 6; c.stroke(); c.fill();
    c.setLineDash([12, 10]); c.lineDashOffset = -t * 60; c.lineWidth = 5; for (let i = -2; i <= 2; i++) { c.strokeStyle = i % 2 ? '#ffffff' : '#e4f9ff'; c.beginPath(); c.moveTo(x + i * w * .36, top + 2); c.quadraticCurveTo(x + i * w * .38, end - 20, x + i * w * .5, end); c.stroke(); } c.setLineDash([]);
    for (const [r, col] of [[3, '#3f9dc2'], [0, '#ffffff']]) for (let i = -3; i <= 3; i++) dot(c, x + i * (w + 2) / 3, 179 + Math.sin(t * 4 + i * 2) * 1.5, 9 - Math.abs(i) + r, col);
    c.restore();
  };

  CP.hero.kit('lanlan', {
    own: 'fire',
    lift: {
      // 消防红桨：四片又宽又直的红桨叶
      red: { rotor: { n: 4, w: 1.45, flare: .25, col: RED, tipCol: CR, tip: .82, band: [[.62, .7, CR]] } },
      // 水瓢桨：三片大桨叶，越往外越宽，桨毂上扣着一滴水
      scoop: { rotor: { n: 3, w: 1.75, flare: 1.15, col: AQ, tipCol: CR, tip: .8, band: [[.7, .75, FOAM]],
        hub(c, { h }) { c.beginPath(); c.moveTo(-26, 2); c.bezierCurveTo(-28, -18, -10, -22, 0, -40); c.bezierCurveTo(10, -22, 28, -18, 26, 2); c.closePath(); c.fillStyle = hue(h, AQ); c.fill(); c.strokeStyle = h.ink; c.lineWidth = 5; c.stroke(); c.beginPath(); c.moveTo(-14, -7); c.quadraticCurveTo(-11, -16, -5, -21); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4; c.stroke(); } } },
      // 洒水桨：六片往后弯的桨叶，桨尖甩出一圈水珠
      sprinkle: { rotor: { n: 6, w: 1.1, flare: .2, sweep: 58, col: CR, tipCol: AQ, tip: .66, band: [[.58, .66, RED]],
        hub(c, { t, h }) {
          for (let i = 0; i < 12; i++) { const q = (t * .8 + i * .37) % 1, a = i * 2.4 + t * 1.6, r = 238 + q * 34; c.globalAlpha = .9 * (1 - q); dot(c, Math.cos(a) * r, Math.sin(a) * r * .2 + q * q * 34, 6.5 - q * 3, i % 3 ? AQ : FOAM); } c.globalAlpha = 1;
          c.beginPath(); c.moveTo(-27, 4); c.lineTo(-20, -18); c.quadraticCurveTo(0, -30, 20, -18); c.lineTo(27, 4); c.quadraticCurveTo(0, 12, -27, 4); c.closePath(); c.fillStyle = hue(h, RED); c.fill(); c.strokeStyle = h.ink; c.lineWidth = 5; c.stroke();
          for (const [x, y] of [[-13, -2], [0, 1], [13, -2], [-7, -12], [7, -12]]) dot(c, x, y, 3, FOAM); } } }
    },
    light: {
      // 水滴灯：一颗小水滴顺着奶白条躺着，圆头包住下巴尖，里面亮着暖光
      drop: { box: [170, 26, 86, 50], icon: [214, 50, 1],
        over: () => S('M178 46C196 48 206 34 230 34A16 16 0 0 1 230 66C206 66 194 54 178 46Z', AQ, { t: 4, w: 5, inner: P('M230 26C222 40 222 60 230 76H266V26Z', '#fff3c4', 4) }) + P('M205 45C210 41 214 40 217 40', 'none', 3.8, '#ffffff', 'stroke-opacity=".85"'),
        live(c, { t }) { lamp(c, 237, 50, 28, '#ffe48a', .5 + .35 * Math.sin(t * 2.2)); } },
      // 水位灯管：竖在水箱侧面，贴着水箱的弧线，水蓝光一格格涨上去
      gauge: { box: [22, -24, 74, 148], icon: [56, 50, .62],
        over: () => P(tube(0, 1), 'none', 24) + P(tube(0, 1), 'none', 15, '#26405f') + [0, 1].map(a => { const [x, y] = GA(a); return G(S(box(-15, -8, 30, 16, 5), CR, { t: 3, w: 4 }) + bolts([[0, 0]]), x, y, a ? -46 : 46); }).join(''),
        live(c, { t }) { const up = (t * .42 % 1.35) * (CELLS + .5); c.lineCap = 'butt';
          for (let i = 0; i < CELLS; i++) { const a = .1 + i * .8 / CELLS, k = Math.max(0, Math.min(1, up - i)); c.beginPath(); for (let j = 0; j <= 4; j++) c.lineTo(...GA(a + j / 4 * .8 / CELLS * .74)); c.lineWidth = 12; c.strokeStyle = '#3d6284'; c.stroke(); if (!k) continue; c.save(); c.globalAlpha *= k; c.strokeStyle = '#7fe6ff'; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffffff'; c.stroke(); const [x, y] = GA(a + .04); lamp(c, x, y, 20, '#7fe6ff', .45); c.restore(); } } },
      // 彩虹花洒灯：水箱底下的大花洒，洒的不是水，是一小片彩虹光
      rainbow: { box: [-68, 104, 98, 60], icon: [-16, 148, .66],
        liveUnder(c, { t }) { c.translate(-14, 137); c.rotate(.1); const L = 58; BOW.forEach((col, i) => { const g = c.createLinearGradient(0, 8, 0, L); g.addColorStop(0, col); g.addColorStop(.45, col + 'cc'); g.addColorStop(1, col + '00'); c.globalAlpha = .8 + .14 * Math.sin(t * 3 - i); c.fillStyle = g; const x = -30 + i * 10, k = 1.35; c.beginPath(); c.moveTo(x, 6); c.lineTo(x * k, L); c.lineTo((x + 10) * k + .6, L); c.lineTo(x + 10.4, 6); c.fill(); }); },
        over: () => G(S(box(-27, -26, 54, 15, 6), DK, { t: 3, w: 4 }) + bolts([[-17, -19], [17, -19]]) + S('M-14 -14H14C16 -7 34 -9 36 5H-36C-34 -9 -16 -7 -14 -14Z', CR, { t: 5, w: 5 }) + S(box(-40, 0, 80, 14, 6), RED, { t: 3, w: 4 }), -14, 137, 5.7),
        live(c, { t }) { c.translate(-14, 137); c.rotate(.1); BOW.forEach((col, i) => { dot(c, -28 + i * 11.2, 7.5, 4, col); lamp(c, -28 + i * 11.2, 7.5, 12, col, .4 + .3 * Math.sin(t * 3 - i)); }); } }
    },
    back: {
      // 加油喇叭：一长一短两只铜喇叭，从发动机尾巴上接气，托架卡在脊梁上
      horns: { box: [-212, -146, 124, 82], icon: [-150, -106, .62],
        over: () => S(R([[-176, -97], [-150, -100], [-146, -78], [-184, -74]], 5), DK, { t: 3, w: 4 }) + bolts([[-172, -83], [-157, -85]]) +
          S('M-112 -119C-136 -119 -150 -122 -160 -134L-166 -110C-150 -112 -136 -109 -112 -109Z', Y, { t: 4, w: 4 }) + G(E(0, 0, 6, 14, RED, 4) + E(-1, 0, 3, 8, '#6d2430', 0), -163, -122, 12) +
          S('M-110 -105C-146 -105 -170 -108 -188 -126L-196 -84C-174 -94 -146 -93 -110 -93Z', Y, { t: 6, w: 5 }) + G(E(0, 0, 9, 23, RED, 5) + E(-2, 0, 4.5, 15, '#6d2430', 0), -192, -105, 10) +
          S(box(-122, -126, 22, 40, 7), RED, { t: 4, w: 4 }) + P('M-118 -106H-104', 'none', 5, CR),
        live(c, { t }) { c.translate(-196, -105); c.rotate(.17); c.lineCap = 'round'; for (let i = 0; i < 2; i++) { const q = (t * .9 + i * .5) % 1; c.globalAlpha = Math.sin(q * Math.PI) * .95; c.beginPath(); c.arc(16, 0, 28 + q * 20, Math.PI - .55, Math.PI + .55); c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.stroke(); } } },
      // 彩虹消防栓：大消防栓骑在脊梁上，底座用螺栓压住脊梁侧面，两边哗哗冒水；脊梁背后升起一道彩虹
      hydrant: { box: [-222, -142, 128, 96], icon: [-158, -94, .6],
        under: () => { const arc = (r, w, col) => P(`M${-158 - r} -64V-80A${r} ${r} 0 0 1 ${-158 + r} -80V-64`, 'none', w, col); return arc(39, 33) + arc(50, 8, RED) + arc(42, 9, '#ffd84f') + arc(33.5, 9, '#5fd08a') + arc(25, 8, AQ); },
        over: () => S(box(-192, -101, 68, 18, 6), AQ, { t: 4, w: 4.5 }) + P('M-183 -101V-83M-133 -101V-83', 'none', 4) + S(box(-174, -107, 32, 48, 5), CR, { t: 6, w: 5 }) + S(box(-162, -128, 8, 12, 3), RED, { t: 2, w: 4 }) + S('M-176 -103C-175 -126 -141 -126 -140 -103Z', RED, { t: 5, w: 5 }) + S(box(-181, -109, 46, 9, 4), RED, { t: 3, w: 4.5 }) + S(box(-184, -66, 52, 13, 5), RED, { t: 4, w: 4.5 }) + bolts([[-175, -59.5], [-141, -59.5]]) + P('M-158 -96C-150 -86 -148 -82 -148 -78A10 10 0 0 1 -168 -78C-168 -82 -166 -86 -158 -96Z', AQ, 3.5),
        live(c, { t }) { for (const s of [-1, 1]) { c.save(); c.translate(-158, -93); c.scale(s, 1); const way = () => { c.moveTo(34, 1); c.quadraticCurveTo(44, 0, 45, 38); }; line(c, 11, '#2f9cc4', null, way); line(c, 8, '#8fe0f8', null, way); line(c, 4, '#ffffff', null, () => { c.setLineDash([9, 11]); c.lineDashOffset = -t * 46; way(); }); c.setLineDash([]); for (let i = 0; i < 3; i++) { const q = (t * 1.5 + i / 3) % 1; c.globalAlpha = 1 - q; dot(c, 45 + (i - 1) * 8 * q, 38 + q * 10, 4.5 - q * 2, FOAM); } c.restore(); } } },
      // 小云梯：短短胖胖一架梯子，两头各有一个托架，靠发动机那头是转轴，另一头慢慢抬起来又放下
      ladder: { box: [-206, -112, 112, 64], icon: [-154, -98, .66],
        over: () => [[-120, -91], [-182, -85]].map(([x, y]) => S(R([[x - 12, y - 4], [x + 12, y - 6], [x + 15, y + 27], [x - 15, y + 27]], 5), DK, { t: 4, w: 4 }) + bolts([[x - 7, y + 19], [x + 7, y + 19]])).join(''),
        live(c, { t, h }) { const a = .02 + .09 * Math.sin(t * .9), rung = () => { for (let i = 0; i < 4; i++) { c.moveTo(-12 - i * 20, -27); c.lineTo(-12 - i * 20, 5); } }, rail = () => { for (const y of [-27, 5]) { c.moveTo(2, y); c.lineTo(-80, y); } };
          c.translate(-116, -95); line(c, 5, ST, h.ink, () => { c.moveTo(-12, 22); c.lineTo(-34 * Math.cos(a), 4 - 34 * Math.sin(a)); });
          c.rotate(a); line(c, 6, hue(h, CR), h.ink, rung); line(c, 7, hue(h, CR), h.ink, rail); dot(c, 0, 5, 7.5, hue(h, RED), h.ink, 4); } }
    },
    land: {
      // 消防靴：支柱穿着一双大雨靴，奶白靴口、厚厚的靴底
      boots: { swap: true, box: [-198, -76, 450, 278], icon: [28, 140, .25],
        under: () => leg('M-44 -58L-134 120M-134 120L-176 -62M160 50L172 120') + socket() + boot(-134, 1) + boot(172, .92),
        over: clamps },
      // 水带轮：两盘卷起来的消防水带当轮子，红轮毂穿在支柱上
      coils: { swap: true, box: [-198, -76, 430, 278], icon: [16, 142, .25],
        under: () => leg('M-44 -58L-134 156M-134 156L-176 -62M160 50L174 160') + socket() + [[-134, 156, 38], [174, 159, 35]].map(([x, y, r]) => coil(x, y, r) + hub(x, y, 15)).join(''),
        over: clamps },
      // 踩水花：两只大花洒往下喷水，花洒外面各有一圈脚环，停下来时稳稳踩在地上
      jets: { swap: true, box: [-202, -76, 430, 278], icon: [18, 146, .25],
        under: () => leg('M-44 -58L-134 112M-134 112L-176 -62M160 50L174 112') + socket() + pipe('M-26 132C-60 150 -84 116 -112 118', 9, AQ) + pipe('M-6 132C50 156 90 112 154 118', 9, AQ) + JETS.map(([x, , w]) => P(eD(x, 181, w + 13, 8), 'none', 13) + P(eD(x, 181, w + 13, 8), 'none', 5, ST)).join(''),
        over: () => clamps() + JETS.map(([x, y, w]) => [-1, 1].map(s => leg(`M${x + s * w} ${y + 8}L${x + s * (w + 13)} 181`, 6)).join('') + leg(`M${x - w - 13} 181A${w + 13} 7 0 0 0 ${x + w + 13} 181`, 6) + S(`M${x - 12} ${y - 24}H${x + 12}C${x + 14} ${y - 12} ${x + w} ${y - 14} ${x + w} ${y + 4}H${x - w}C${x - w} ${y - 14} ${x - 14} ${y - 12} ${x - 12} ${y - 24}Z`, RED, { t: 5, w: 5 }) + S(box(x - w - 4, y, 2 * w + 8, 12, 5), CR, { t: 3, w: 4 })).join(''),
        liveUnder(c, { t, h }) { for (const j of JETS) spray(c, t, ...j); } }
    }
  });
})();
