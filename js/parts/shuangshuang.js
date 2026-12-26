// 霜霜的零件：极地里用得上的装备。天青机身、奶白腹、深蓝件，灯是暖黄色，冰片是极光的青绿
// 坐标就是 js/heroes/shuangshuang.js 里机身的坐标：圆机身中心 (15,5) x -116~146、底 114，短舱在 x ±168（窗 y -82、底嘴 y -4~11），尾翼 x -276~-186
// 帽子在 (14,-112)，原装三颗灯在 y 52~92，都别压到
(function () {
  'use strict';
  const CP = window.CP, { G, P, E, eD, S, R, box, ST, wheel, cap, bolts } = CP.hero.svg;
  const B = '#45b9e0', W = '#f3faff', DK = '#2b5c86', Y = '#ffe27a', AU = '#4fe3c1', RUB = '#39465b', TAU = Math.PI * 2;
  const lamp = (c, x, y, r, col, k) => { c.save(); c.translate(x, y); const g = c.createRadialGradient(0, 0, 1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, col); g.addColorStop(1, col + '00'); c.globalAlpha *= k; c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };
  // 机腹上的安装座
  const foot = (x, y) => S(box(x - 24, y, 48, 24, 8), DK, { t: 4, w: 4 });
  // 毛线帽的白边：从 (x1,y1) 到 (x2,y2)，n 个绒团
  const fluff = (x1, y1, x2, y2, r, n) => { const at = i => [x1 + (x2 - x1) * i / (n - 1), y1 + (y2 - y1) * i / (n - 1)], a = Array.from({ length: n }, (_, i) => at(i)); return a.map(([x, y]) => E(x, y, r, r, W, 9)).join('') + a.map(([x, y]) => E(x, y, r, r, W, 0)).join('') + a.map(([x, y]) => P(`M${x - r * .4} ${y + r * .45}Q${x} ${y + r * .75} ${x + r * .45} ${y + r * .4}`, 'none', 2.5, '#a9c8dc')).join(''); };

  // 冰片：三片圆钝的短冰，像小扇子一样张开；右边一把，左边照镜子（机身中线在 x=15）。每片：[角度, 长]
  const ICES = [[32, 56], [14, 68], [-4, 72]];
  const shard = L => R([[0, -9], [L * .74, -15, 4], [L, -7, 5], [L, 7, 5], [L * .74, 15, 4], [0, 9]], 4);
  const glint = (c, a, L, k) => lamp(c, 132 + Math.cos(a * Math.PI / 180) * L * .82, 66 + Math.sin(a * Math.PI / 180) * L * .82, 15, '#eafffb', k); // 冰片尖上的一点闪光
  const ice = (id, d) => `<linearGradient id="${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#36d9b4"/><stop offset=".55" stop-color="#7fe6e2"/><stop offset="1" stop-color="#d3f1ff"/></linearGradient>` + P(d, `url(#${id})`, 5, undefined, 'fill-opacity=".92"');
  const both = s => G(s, 0, 0) + `<g transform="translate(30 0) scale(-1 1)">${s}</g>`;

  // 胖雪胎：前面一圈胎块，后面露出宽宽的胎面
  const tire = (x, y, r) => S(`M${x} ${y - r}H${x + 24}A${r} ${r} 0 0 1 ${x + 24} ${y + r}H${x}Z`, RUB, { t: 5 }) + P([-.62, -.2, .22, .64].map(k => `M${x + 24 + r * Math.sqrt(1 - k * k) - 15} ${y + r * k}h15`).join(''), 'none', 6, '#7f90a8') +
    E(x, y, r, r, RUB, 5) + P(eD(x, y, r - 6, r - 6), 'none', 6, '#7f90a8', 'stroke-dasharray="7 9"') + wheel(x, y, r - 11) + E(x, y, 9, 9, Y, 3.5);
  // 雪地履带：前面翘起，里面五个轮子
  const track = (x, y, k = 1) => G(P('M-142 -20C-156 -48 -138 -58 -112 -58H128C160 -58 186 -48 178 -30C166 -10 146 0 120 0H-104C-124 0 -134 -6 -142 -20Z', 'none', 15, undefined, 'stroke-dasharray="6 17"') + S('M-142 -20C-156 -48 -138 -58 -112 -58H128C160 -58 186 -48 178 -30C166 -10 146 0 120 0H-104C-124 0 -134 -6 -142 -20Z', RUB, { t: 5 }) +
    S('M-124 -26C-132 -42 -122 -46 -106 -46H126C148 -46 166 -42 160 -32C150 -18 134 -12 116 -12H-100C-114 -12 -118 -16 -124 -26Z', B, { t: 4, w: 4, inner: P('M-160 -60H200V-39H-160Z', W, 0) }) + [-96, -46, 4, 54, 104].map(a => E(a, -21, 14, 14, ST, 4) + E(a, -21, 5, 5, DK, 0)).join('') + E(140, -31, 9, 9, ST, 4), x, y, 0, k);
  // 雪鞋：圆头木框，中间编着网，踩脚的横板上接支柱
  const shoe = (x, y, k) => { const d = 'M-82 4C-58 -4 -38 -21 6 -21C48 -21 72 -12 72 0C72 13 48 21 6 21C-38 21 -58 10 -82 4Z';
    return G(P(d, 'none', 19) + S(d, '#dff1fb', { t: 3, w: 4, inner: [-60, -36, -12, 12, 36, 60].map(a => P(`M${a - 20} -24L${a + 20} 24M${a + 20} -24L${a - 20} 24`, 'none', 4, DK)).join('') }) + P(d, 'none', 10, Y) + S(box(-24, -11, 48, 19, 7), DK, { t: 3, w: 4 }), x, y, 0, k); };

  CP.hero.kit('shuangshuang', {
    own: 'snow',
    lift: {
      // 雪铲桨：外头宽宽的，像两把小雪铲
      shovel: { rotor: { w: 1.1, flare: 1.3, tip: .62, band: [[.5, .62, W]] } },
      // 雪花桨：六片细桨叶，转起来像一朵大雪花
      flake: { rotor: { n: 6, w: .95, tip: .72, col: W, tipCol: B, hub(c, { h }) { c.strokeStyle = h.ink; c.fillStyle = W; c.lineWidth = 4.5; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, r = i % 2 ? 10 : 25; c.lineTo(Math.sin(a) * r, -16 - Math.cos(a) * r * .62); } c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.ellipse(0, -16, 6, 4.5, 0, 0, TAU); c.fillStyle = h.swap[B] || B; c.fill(); } } },
      // 极光桨：青绿色弯桨，冰做的圆罩
      aurora: { rotor: { w: 1.15, flare: .5, sweep: 44, tip: .68, col: '#36d9b4', tipCol: '#d3f1ff', hub(c, { h }) { c.beginPath(); c.moveTo(-23, 2); c.quadraticCurveTo(-22, -26, 0, -28); c.quadraticCurveTo(22, -26, 23, 2); c.closePath(); c.fillStyle = '#a8f0e6'; c.fill(); c.strokeStyle = h.ink; c.lineWidth = 5; c.stroke(); c.beginPath(); c.moveTo(-12, -10); c.quadraticCurveTo(-9, -19, 1, -20); c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.stroke(); } } }
    },
    light: {
      // 短舱方灯：两只短舱上各嵌一盏长方大灯，顶上一块平平的挡雪檐
      square: { box: [-206, -118, 412, 58], icon: [-168, -88, .74],
        over: () => [-168, 168].map(x => S(box(x - 26, -101, 52, 34, 7), DK, { t: 4, w: 4.5 }) + S(box(x - 19, -92, 38, 19, 4), Y, { t: 3, w: 3.5 }) + P(`M${x - 6.5} -91V-74M${x + 6.5} -91V-74`, 'none', 3.5) + S(R([[x - 26, -110], [x + 26, -110], [x + 32, -98], [x - 32, -98]], 4), W, { t: 3, w: 4 })).join(''),
        live(c, { t }) { for (const x of [-168, 168]) lamp(c, x, -82, 34, Y, .42 + .22 * Math.sin(t * 2.2)); } },
      // 极光光带：从机翼下沿的灯槽里垂下来，从短舱后面飘到两边
      curtain: { box: [-142, -86, 284, 26], icon: [172, -26, .4],
        liveUnder(c, { t }) { // 一竖条一竖条地画，每条高低不同，连起来就是飘着的光带；过了短舱继续往外飘，越远越淡
          const make = (a, b) => { const g = c.createLinearGradient(0, 0, 0, 104); g.addColorStop(0, '#f2fff9'); g.addColorStop(.1, a); g.addColorStop(.5, b + 'c0'); g.addColorStop(1, b + '00'); return g; };
          const g0 = make('#22cf9a', '#2fd6a4'), g1 = make('#45b4f2', '#7a9cf5'), k = c.globalAlpha;
          for (let x = -290; x < 290; x += 9) { if (Math.abs(x) < 72) continue; // 正中间被机身挡住，不画
            const out = Math.max(0, Math.abs(x) - 176) / 114, y = -72 + out * 26 + Math.sin(x * .05 - Math.sign(x) * t * 2) * 13 * Math.min(1, out * 2.5), m = .28 + .28 * Math.sin(x * .022 + t * .7);
            c.save(); c.translate(x, y); c.globalAlpha = k * (1 - out) ** .7 * (.82 + .18 * Math.sin(x * .19 + t * 1.5)); c.fillStyle = g0; c.fillRect(0, 0, 9.4, 104); c.globalAlpha *= m; c.fillStyle = g1; c.fillRect(0, 0, 9.4, 104); c.restore(); } },
        over: () => cap(-126, -73, -98, -71, 5, 5, AU, { t: 2, w: 4 }) + cap(119, -71, 127, -72, 5, 5, AU, { t: 2, w: 4 }) },
      // 探雪灯：短舱底嘴装上转灯，两束光照着下面的雪路
      beams: { box: [-202, -12, 404, 58], icon: [-168, 22, .62],
        liveUnder(c, { t }) { const a = Math.sin(t * .9) * .1; for (const s of [-1, 1]) { c.save(); c.translate(s * 168, 30); c.rotate(-s * .12 + a); const g = c.createLinearGradient(0, 0, 0, 165); g.addColorStop(0, 'rgba(255,240,170,.8)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-18, 0); c.lineTo(-52, 165); c.lineTo(52, 165); c.lineTo(18, 0); c.fill(); c.restore(); } },
        over: () => [-168, 168].map(x => S(`M${x - 15} 8H${x + 15}L${x + 27} 30H${x - 27}Z`, B, { t: 4, w: 4.5 }) + S(box(x - 22, -7, 44, 17, 7), DK, { t: 4, w: 4 }) + S(eD(x, 31, 27, 9), Y, { t: 3, w: 4.5 }) + E(x - 8, 29, 7, 2.6, '#fff', 0)).join(''),
        live(c, { t }) { for (const x of [-168, 168]) lamp(c, x, 32, 34, Y, .55 + .2 * Math.sin(t * 2.2)); } }
    },
    back: {
      // 尾翼毛线帽：外侧那片尾翼戴一顶大大的毛线帽，毛球轻轻晃
      knit: { box: [-302, -96, 104, 104], icon: [-256, -48, .66],
        over: () => S(R([[-288, -62, 16], [-254, -84, 20], [-226, -62, 12], [-222, -20, 5], [-284, -8, 5]], 8), Y, { t: 6, w: 4.5, inner: P('M-300 -40L-276 -28L-262 -48L-246 -34L-232 -52L-210 -40', 'none', 9, DK) }) + fluff(-283, -9, -224, -20, 10, 5),
        live(c, { t, h }) { const a = Math.sin(t * 3) * 2.6; c.beginPath(); for (let i = 0; i < 20; i++) { const g = i * TAU / 20, k = i % 2 ? 15 : 18.5; c.lineTo(-259 + a + Math.cos(g) * k, -86 + Math.sin(g) * k); } c.closePath(); c.fillStyle = W; c.fill(); c.strokeStyle = h.ink; c.lineWidth = 4; c.stroke(); } },
      // 扫雪滚刷：尾梁底下的安装座伸出一对斜臂，把短短胖胖的滚刷提在后面，边飞边转
      brush: { box: [-284, 24, 172, 78], icon: [-206, 74, .7],
        liveUnder(c, { t, h }) { // 刷毛：一格黄一格白，斜着绕在滚筒上往下滚
          const x0 = -270, x1 = -178, y0 = 72, y1 = 107, n = 4, p = new Path2D(); p.moveTo(x0 + 6, y0); p.lineTo(x1 - 6, y0); p.quadraticCurveTo(x1 + 4, (y0 + y1) / 2, x1 - 5, y1); for (let i = n; i > 0; i--) { const a = x0 + 5 + (x1 - x0 - 10) * (i - 1) / n; p.quadraticCurveTo(a + 10, y1 + 8 + 2 * Math.sin(t * 8 + i * 2), a, y1); } p.quadraticCurveTo(x0 - 4, (y0 + y1) / 2, x0 + 6, y0); p.closePath();
          c.fillStyle = W; c.fill(p); c.save(); c.clip(p); c.fillStyle = h.swap[Y] || Y; const o = t * 40 % 40; for (let x = x0 - 80; x < x1 + 40; x += 40) { c.beginPath(); c.moveTo(x + o, y0 - 4); c.lineTo(x + 20 + o, y0 - 4); c.lineTo(x + 42 + o, y1 + 6); c.lineTo(x + 22 + o, y1 + 6); c.fill(); } c.restore(); c.strokeStyle = h.ink; c.lineWidth = 5; c.stroke(p);
          for (let i = 0; i < 4; i++) { const q = (t * .7 + i / 4) % 1; c.save(); c.globalAlpha *= Math.sin(q * Math.PI); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-266 - q * 24 + i * 5, 110 - q * 24 + i * 4, 4 + q * 4, 0, TAU); c.fill(); c.restore(); } },
        over: () => cap(-130, 58, -190, 80, 7, 6, ST, { t: 3, w: 4 }) + cap(-158, 47, -212, 70, 7, 6, ST, { t: 3, w: 4 }) + S(R([[-166, 34], [-116, 53], [-118, 68], [-168, 50]], 5), DK, { t: 3, w: 4 }) + bolts([[-153, 47], [-130, 56]]) + S('M-278 86C-278 66 -266 60 -248 60H-198C-180 60 -170 68 -170 86Z', B, { t: 5, dash: '1 999', inner: P('M-290 78H-100V95H-290Z', W, 0) }) },
      // 冰晶扇：机身两边各一把小冰扇，根部卡在深蓝的座子里
      crystal: { box: [-186, 36, 402, 76], icon: [15, 70, .25],
        over: () => both(ICES.map(([a, L], i) => G(ice('ssIce' + i, shard(L)) + P(`M${L * .4} 0H${L * .74}L${L - 2} -5M${L * .74} 0L${L - 2} 5`, 'none', 3.5, '#fff', 'stroke-opacity=".85"'), 132, 66, a)).join('') + S(R([[118, 46], [142, 42], [147, 62], [138, 88], [108, 92]], 8), DK, { t: 4, w: 4.5 }) + bolts([[132, 55], [125, 78]])),
        live(c, { t }) { for (const s of [1, -1]) { c.save(); if (s < 0) { c.translate(30, 0); c.scale(-1, 1); } ICES.forEach(([a, L], i) => glint(c, a, L, .15 + .55 * Math.max(0, Math.sin(t * 2 - i)))); c.restore(); } } }
    },
    land: {
      // 胖雪胎：四只又宽又鼓的大轮子，压在软软的雪上也不陷
      tires: { swap: true, box: [-130, 84, 330, 100], icon: [32, 134, .32],
        under: () => foot(-30, 96) + foot(76, 94) + tire(18, 146, 25) + tire(140, 144, 25) + P('M-70 134H150', 'none', 18) + P('M-70 134H150', 'none', 9, ST) + cap(-30, 104, -66, 140, 11, 10, B, { t: 4 }) + cap(76, 104, 88, 140, 11, 10, B, { t: 4 }) + tire(-74, 142, 34) + tire(78, 142, 34) },
      // 雪地履带：长长的两条，前头翘起来
      tracks: { swap: true, box: [-170, 84, 420, 102], icon: [34, 134, .25],
        under: () => track(46, 156, .92) + foot(-52, 90) + foot(82, 92) + cap(-52, 104, -62, 138, 13, 12, ST, { t: 4 }) + cap(82, 104, 94, 138, 13, 12, ST, { t: 4 }) + track(-8, 172) },
      // 雪鞋：两只网编的圆头大雪鞋，踩在雪上不会陷
      snowshoes: { swap: true, box: [-160, 80, 330, 104], icon: [6, 140, .3],
        under: () => foot(-46, 90) + foot(80, 90) + shoe(94, 145, .9) + cap(80, 100, 93, 139, 12, 10, ST, { t: 4 }) + shoe(-66, 148, .96) + cap(-46, 100, -63, 142, 12, 10, ST, { t: 4 }) }
    }
  });
})();
