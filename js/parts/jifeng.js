// 疾风的零件：兜风的装备。蓝机身、浅灰腹、橙色条，每件都顺着风往后收
// 坐标就是 js/heroes/jifeng.js 里机身的坐标：尾梁上沿 (-240,-26)→(-90,-56)，发动机罩 x -90~104、y -100~-46，机腹 (-150,34)→(-40,92)→(170,88)→机头 (262,48)
(function () {
  'use strict';
  const CP = window.CP, { G, P, E, S, R, box, ST, wheel, ring, cap, rivets } = CP.hero.svg;
  const B = '#3f6fe6', W = '#e4ebf3', Y = '#ffb52e', DK = '#53627f', ICE = '#6ff2ff', TAU = Math.PI * 2;
  const lamp = (c, x, y, r, col, k) => { c.save(); c.translate(x, y); const g = c.createRadialGradient(0, 0, 1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, col); g.addColorStop(1, col + '00'); c.globalAlpha *= k; c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };
  // 机腹上的安装座
  const foot = x => S(box(x - 21, 78, 42, 19, 7), DK, { t: 4, w: 4 });
  // 桨毂上的水滴罩
  const nose = (c, h, col, w, high) => { c.beginPath(); c.moveTo(-w, 4); c.bezierCurveTo(-w, -high * .7, -w * .45, -high, 0, -high); c.bezierCurveTo(w * .45, -high, w, -high * .7, w, 4); c.closePath(); c.fillStyle = h.swap[col] || col; c.fill(); c.strokeStyle = h.ink; c.lineWidth = 5; c.stroke(); c.beginPath(); c.moveTo(-w * .55, -high * .45); c.quadraticCurveTo(-w * .4, -high * .74, -w * .08, -high * .8); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4; c.stroke(); };
  // 两副桨叶中间的桨轴套上流线罩
  const sleeve = col => S('M-34 -98C-26 -108 -22 -140 -18 -166H6C10 -140 14 -108 22 -98Z', col, { t: 5, w: 4 });
  // 贴着机腹的灯管，两头收尖藏进机腹
  const TUBE = 'M-84 72L-60 83Q-38 91 -12 90.5L138 88Q164 87 188 78';
  // 三道流线灯：[尾 x, 尾 y, 头 x, 头 y]，顺着尾梁，一道比一道短
  const STREAKS = [[-212, -19, -122, -36], [-188, -8, -120, -20], [-160, 0, -121, -4]];

  CP.hero.kit('jifeng', {
    own: 'chase',
    lift: {
      // 顺风桨：往后弯的细长桨叶
      breeze: { rotor: { sweep: 62, w: 1.05, tip: .7 } },
      // 五叶快桨：一圈五片，橙色水滴罩
      five: { box: [-50, -180, 90, 95], over: () => sleeve(Y), rotor: { n: 5, w: .82, tip: .9, band: [[.7, .8, Y]], hub(c, { h }) { nose(c, h, Y, 25, 30); } } },
      // 旋风桨：外头宽宽的大弯刀叶，青色的梢
      gale: { box: [-50, -180, 90, 95], over: () => sleeve(B), rotor: { w: 1.35, flare: 1.1, sweep: 84, tip: .72, tipCol: ICE, band: [[.6, .72, Y]], hub(c, { h, i }) { nose(c, h, i ? W : B, 28, 32); } } }
    },
    light: {
      // 流线大灯：嵌在机头橙条下面
      swift: { box: [120, 34, 140, 66], icon: [190, 66, .56],
        over: () => S('M134 76C160 58 204 51 243 50C228 66 196 79 156 86C138 88 128 82 134 76Z', Y, { t: 4, w: 4.5 }) + S('M160 73C178 63 202 58 224 57C212 67 190 75 168 79C158 80 154 77 160 73Z', '#fff6c8', { t: 3, w: 3.5 }),
        live(c, { t }) { lamp(c, 200, 66, 42, '#ffe08a', .62 + .28 * Math.sin(t * 2.2)); } },
      // 流线灯：尾梁上三道长短不一的光，从后往前跑
      streaks: { box: [-226, -52, 122, 66], icon: [-166, -20, .74],
        over: () => STREAKS.map(([a, b, x, y]) => cap(a, b, x, y, 4, 6, '#9ff3ff', { t: 2, w: 4 })).join(''),
        live(c, { t }) { STREAKS.forEach(([a, b, x, y], i) => { const q = (t * .8 + i * .22) % 1, k = Math.sin(q * Math.PI); lamp(c, a + (x - a) * q, b + (y - b) * q, 15, ICE, k); lamp(c, x, y, 13, ICE, .3 + .4 * q * k); }); } },
      // 流光底灯：灯管嵌在机腹的弧线里，光往脚下和两边慢慢淡掉
      glide: { box: [-125, 44, 350, 62], icon: [48, 86, .29],
        liveUnder(c, { t }) { c.translate(46, 84); c.scale(1, .5); const g = c.createRadialGradient(0, 0, 20, 0, 0, 172); g.addColorStop(0, ICE); g.addColorStop(.5, ICE + 'a0'); g.addColorStop(1, ICE + '00'); c.globalAlpha *= .8 + .15 * Math.sin(t * 2); c.fillStyle = g; c.fillRect(-172, -172, 344, 344); },
        over: () => S('M-116 53L-64 78Q-38 91 -12 90.5L138 88Q170 86 216 69C184 92 164 97 138 98L-12 100.5C-42 101 -66 91 -116 53Z', Y, { t: 3, w: 4.5 }) + P(TUBE, 'none', 9) + P(TUBE, 'none', 5, '#eaffff'),
        live(c, { t }) { c.strokeStyle = '#22cdee'; c.lineWidth = 5; c.setLineDash([34, 30]); c.lineDashOffset = -t * 60; c.stroke(new Path2D(TUBE)); } }
    },
    back: {
      // 小尾翼：一片后掠的立柱从尾梁里长出来，托着长长薄薄的翼板，两端有小立板
      spoiler: { box: [-186, -108, 124, 82], icon: [-120, -66, .68],
        over: () => S(R([[-138, -45], [-98, -54], [-108, -78], [-138, -80]], 4), Y, { t: 4, w: 4 }) + S('M-152 -42C-132 -52 -104 -58 -82 -57L-84 -48C-106 -48 -130 -43 -148 -36Z', W, { t: 3, w: 4 }) +
          S('M-166 -87C-136 -88 -106 -84 -76 -75C-104 -73 -138 -75 -166 -79Z', B, { t: 3, w: 4 }) + S(R([[-176, -98], [-163, -98], [-154, -72], [-167, -70]], 5), Y, { t: 3, w: 4 }) + S(R([[-91, -88], [-81, -86], [-72, -68], [-83, -66]], 5), Y, { t: 3, w: 4 }) },
      // 涡轮风扇：嵌在发动机罩里，风从后面鸭尾形整流罩的缝里吹出来，顺着尾梁跑
      turbo: { box: [-150, -108, 242, 72], icon: [-28, -74, .46],
        over: () => S('M-48 -94C-78 -90 -104 -78 -140 -53C-142 -48 -138 -45 -132 -46C-108 -51 -84 -54 -58 -54Z', Y, { t: 5, w: 4.5 }) + P('M-82 -77C-78 -72 -78 -66 -81 -60M-98 -69C-95 -65 -95 -61 -97 -57', 'none', 7, '#26405f') + S(R([[-74, -51], [-46, -96], [40, -96], [82, -51]], 13), B, { t: 6, inner: P('M-90 -62H100V-40H-90Z', Y, 0) }) + rivets(-44, -86, -58, -64, 3) + rivets(40, -86, 60, -64, 3) + E(4, -74, 24, 24, Y, 5) + E(4, -74, 17, 17, '#26405f', 4),
        live(c, { t, h }) {
          c.save(); c.translate(4, -74); c.rotate(t * 7); c.fillStyle = '#d9ecf6'; for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.moveTo(0, -3); c.quadraticCurveTo(9, -8, 14, -4); c.lineTo(14, 3); c.lineTo(0, 3); c.fill(); }
          c.beginPath(); c.arc(0, 0, 5.5, 0, TAU); c.fillStyle = h.tip; c.fill(); c.strokeStyle = h.ink; c.lineWidth = 3; c.stroke(); c.restore();
          for (let i = 0; i < 3; i++) { const q = (t * .9 + i / 3) % 1, x = -112 - q * 80, y = -80 + i * 7 + q * 3; c.save(); c.globalAlpha *= Math.sin(q * Math.PI) * .95; c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 14, y - 5, x - 28, y); c.stroke(); c.restore(); } } },
      // 飞行员围巾：绕着发动机罩围一圈，在后面打个结，一条大尾巴顺着尾梁上沿飘
      scarf: { box: [-112, -96, 222, 62], icon: [-32, -62, .42],
        live(c, { t, h }) {
          const N = 12, at = (u, s) => [-86 - 67 * u, -60 + 10 * u + Math.sin(t * 5 - u * 5) * 3 * u + s * (7 + 4 * u)], fill = col => { c.fillStyle = h.swap[col] || col; c.fill(); };
          const strip = (u0, u1) => { c.beginPath(); for (let i = 0; i <= N; i++) c.lineTo(...at(u0 + (u1 - u0) * i / N, -1)); for (let i = N; i >= 0; i--) c.lineTo(...at(u0 + (u1 - u0) * i / N, 1)); c.closePath(); };
          strip(0, 1); fill(Y); strip(.5, .64); fill(B); strip(.77, .91); fill(B); strip(0, 1); c.strokeStyle = h.ink; c.lineWidth = 4.5; c.stroke();
          c.beginPath(); c.ellipse(-85, -63, 12, 14, -.3, 0, TAU); fill(Y); c.stroke(); c.beginPath(); c.moveTo(-88, -70); c.quadraticCurveTo(-92, -63, -88, -56); c.lineWidth = 3; c.stroke(); },
        over: () => S('M-72 -80C-34 -64 44 -64 78 -80C92 -72 102 -62 102 -52C56 -40 -46 -38 -94 -50C-94 -62 -84 -74 -72 -80Z', Y, { t: 6, inner: P('M-54 -90L-66 -30M-38 -90L-48 -30M56 -90L70 -30M40 -90L50 -30', 'none', 7, B) + P('M-86 -60C-40 -50 50 -50 98 -62', 'none', 3, '#1c2750', 'stroke-opacity=".28"') }) }
    },
    land: {
      // 跑车轮：往后拖的摇臂，橙色轮圈
      racer: { swap: true, box: [-130, 70, 300, 115], icon: [24, 130, .33],
        under: () => foot(-18) + foot(134) + cap(-40, 92, -62, 142, 6, 5, ST, { t: 3, w: 4 }) + cap(112, 90, 92, 142, 6, 5, ST, { t: 3, w: 4 }) + cap(-14, 92, -72, 146, 12, 9, B, { t: 5 }) + cap(138, 90, 82, 146, 12, 9, B, { t: 5 }) +
          [[-74, 146], [80, 146]].map(([x, y]) => wheel(x, y, 29) + G(ring(15, 6, Y), x, y)).join('') },
      // 弯弓滑橇：一整条从机头下面弯到尾梁下面，底下有橙色的垫条
      bow: { swap: true, box: [-165, 14, 410, 170], icon: [34, 110, .27],
        under: () => G(S('M-142 40C-154 128 -120 176 -58 176H92C158 176 204 132 214 66L192 78C182 126 148 156 88 156H-54C-100 156 -130 118 -118 48Z', DK, { t: 4 }), 14, -14) + foot(-2) + foot(92) + cap(-2, 92, -20, 164, 8, 6, ST, { t: 4 }) + cap(92, 90, 104, 160, 8, 6, ST, { t: 4 }) +
          S('M-142 40C-154 128 -120 176 -58 176H92C158 176 204 132 214 66L192 78C182 126 148 154 88 154H-54C-100 154 -130 118 -118 48Z', B, { t: 6, dash: '1 999', inner: P('M-170 166H240V190H-170Z', Y, 4) }) },
      // 大滑板：两根支柱踩在板面上，前后翘起，底下两组小橙轮
      skate: { swap: true, box: [-170, 72, 400, 114], icon: [28, 134, .27],
        under: () => foot(-34) + foot(108) + [-88, 134].map(x => S(R([[x - 20, 146], [x + 28, 146], [x + 14, 162], [x - 6, 162]], 4), ST, { t: 3, w: 4 }) + [[x + 21, 157, 15], [x - 13, 160, 16]].map(([a, y, r]) => E(a, y, r, r, Y, 5) + E(a, y, r * .42, r * .42, W, 3.5)).join('')).join('') +
          S('M-154 110C-134 114 -126 130 -102 130H158C182 130 190 112 212 104C220 102 224 112 218 117C198 130 188 149 160 149H-104C-132 149 -140 132 -160 124C-166 120 -162 110 -154 110Z', B, { t: 5, dash: '1 999', inner: P('M-118 126H176V137H-118Z', DK, 0) }) + cap(-34, 92, -44, 126, 10, 9, ST, { t: 4 }) + cap(108, 90, 118, 126, 10, 9, ST, { t: 4 }) + [-44, 118].map(x => S(box(x - 21, 121, 42, 13, 6), Y, { t: 3, w: 4 })).join('') }
    }
  });
})();
