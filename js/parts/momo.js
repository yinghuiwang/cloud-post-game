// 默默的零件：静音机的装备，轻轻的、会发光的。零件像从光滑的机身里长出来，炭灰和灰白配青柠色的灯
// 坐标就是 js/heroes/momo.js 里机身的坐标：背脊从尾巴 (-226, -76) 过 (-144, -90)、(-111, -102)、(-84, -111) 接到顶包，机腹底 y≈116，听音圆盘在 (-30, -34) 半径 32
// 桨毂在 (6, -174)，桨盘很低（到 y≈-131），背上的零件最高到 -130。伸出机身轮廓的部分，外面也套一圈浅色描边（画在 under 里）
(function () {
  'use strict';
  const CP = window.CP, { G, P, E, eD, S, R, box, ST, glass } = CP.hero.svg;
  const M = '#59657a', SE = '#dfe6e6', D = '#3d475a', LM = '#c6f04d', WM = '#fff3b8', NI = '#26303f', RIM = '#eef6da', TAU = Math.PI * 2;
  const rim = d => P(d, 'none', 15, RIM);
  const strip = (d, w = 7) => P(d, 'none', w + 5, NI) + P(d, 'none', w, LM) + P(d, 'none', w * .32, '#fbffe6');
  const lamp = (c, x, y, r, col, k) => { c.save(); c.translate(x, y); const g = c.createRadialGradient(0, 0, 1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, col); g.addColorStop(1, col + '00'); c.globalAlpha *= k; c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };
  // 支柱和原装的在同一个位置、一样粗：机身的浅色描边在这里留了缺口
  const legs = () => P('M-34 104L-46 152M100 104L112 152', 'none', 24) + P('M-34 104L-46 152M100 104L112 152', 'none', 14, ST);
  const star = (x, y, r) => { let d = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } return d + 'Z'; };
  const TAIL = [[-231, -46, 10], [-205, -60, 9], [-187, -90, 9], [-165, -108, 11], [-169, -62, 10]]; // 尾巴侧面的五颗星：从护罩、尾梁连到圆尾鳍
  const MOON = 'M-224 -171C-256 -182 -282 -160 -282 -136C-282 -110 -254 -94 -224 -106C-244 -110 -256 -122 -256 -138C-256 -154 -244 -167 -224 -171Z';
  // 小剧场的窗：上沿顺着背脊，下沿顺着灯带，右边让开听音圆盘
  const STAGE = 'M-150 -80C-120 -88 -84 -108 -52 -112C-60 -94 -76 -78 -76 -42C-76 -26 -74 -14 -74 0C-98 -2 -122 -20 -148 -40C-152 -54 -152 -68 -150 -80Z';
  const SCREEN = 'M-141 -72C-116 -80 -90 -96 -68 -100C-80 -84 -86 -62 -86 -40C-86 -28 -85 -18 -84 -11C-104 -16 -122 -28 -140 -44C-142 -54 -142 -64 -141 -72Z';
  const EAVE = 'M-155 -91C-122 -98 -86 -119 -58 -126C-50 -127 -46 -117 -54 -113C-86 -105 -119 -86 -151 -79C-160 -79 -162 -89 -155 -91Z';
  // 月相：半径 r 的圆里，亮的那部分占 f
  const phase = (r, f) => `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${Math.max(.1, Math.abs(1 - 2 * f) * r).toFixed(1)} ${r} 0 0 ${f > .5 ? 1 : 0} 0 ${-r}Z`;
  const PHASES = [[-28, 85, .16], [11, 93, .34], [51, 96, .5], [92, 95, .76], [131, 90, 1]];
  const DROPS = [[-34, 76, .72], [2, 86, .95], [44, 95, 1.1], [88, 94, .95], [126, 84, .72]]; // 露珠挂在灯带下面
  const DROP = 'M0 -17C4 -9 11 -2 11 6A11 11 0 0 1 -11 6C-11 -2 -4 -9 0 -17Z';
  const DOME = [-106, -93, -15], BOWL = 'M-36 0C-36 -24 -20 -36 0 -36C20 -36 36 -24 36 0Z'; // 顶窗画在自己的方框里，再顺着背脊歪过来

  CP.hero.kit('momo', {
    own: 'shadow',
    lift: {
      // 悄悄桨：三片宽宽圆圆的灰白桨叶，转得慢，声音轻
      hush: { rotor: { n: 3, w: 1.7, flare: .5, tip: .84, col: SE } },
      // 月牙桨：四片往后弯的青柠色桨叶，像四道月牙
      crescent: { rotor: { n: 4, L: .95, w: 1.35, flare: -.3, sweep: 74, tip: .8, col: LM, tipCol: SE, hub(c, { h }) { c.beginPath(); c.moveTo(-28, 4); c.quadraticCurveTo(-22, -24, 0, -25); c.quadraticCurveTo(22, -24, 28, 4); c.closePath(); c.fillStyle = h.swap[D] || D; c.fill(); c.strokeStyle = h.ink; c.lineWidth = 5; c.stroke(); c.beginPath(); c.moveTo(-17, -7); c.quadraticCurveTo(0, -14, 17, -7); c.strokeStyle = h.swap[LM] || LM; c.lineWidth = 5; c.lineCap = 'round'; c.stroke(); } } },
      // 星灯桨：七片细桨，每片嵌三颗小灯，转起来是三圈光
      starry: { rotor: { n: 7, w: .95, tip: .9, col: D, tipCol: WM, band: [[.36, .42, WM], [.54, .6, LM], [.72, .78, WM]],
        hub(c, { t, h }) { c.beginPath(); c.arc(0, -13, 17, 0, TAU); c.fillStyle = h.swap[D] || D; c.fill(); c.strokeStyle = h.ink; c.lineWidth = 5; c.stroke(); c.fillStyle = WM; c.fill(new Path2D(star(0, -13, 12))); lamp(c, 0, -13, 26, '#fff3b8', .4 + .25 * Math.sin(t * 2.4)); } } }
    },
    light: {
      // 露珠灯：五颗水滴挂在灯带下面，顺着肚皮排开，像清早的露水
      dew: { box: [-54, 48, 200, 74], icon: [46, 86, .5],
        over: () => DROPS.map(([x, y, k]) => G(P(DROP, NI, 11, NI) + S(DROP, LM, { t: 3, w: 4 }) + E(-3.5, 2, 2.6, 4, '#ffffff', 0), x, y, 0, k)).join(''),
        live(c, { t }) { DROPS.forEach(([x, y, k], i) => lamp(c, x, y + 4, 32 * k, '#dcff7a', .1 + .8 * Math.max(0, Math.sin(t * 1.8 - i * .7)))); } },
      // 月相灯：肚皮里嵌一条夜空色的灯槽，从弯弯的月亮一点点亮成满月
      phases: { box: [-52, 60, 208, 58], icon: [52, 92, .5],
        over: () => P('M-28 85Q52 108 131 90', 'none', 33) + P('M-28 85Q52 108 131 90', 'none', 26, NI) + PHASES.map(([x, y, f]) => G(E(0, 0, 10.5, 10.5, D, 0) + P(phase(10.5, f), WM, 0), x, y)).join(''),
        live(c, { t }) { PHASES.forEach(([x, y, f], i) => lamp(c, x + (1 - f) * 5, y, 16 + 14 * f, '#ffe9a0', .1 + .7 * Math.max(0, Math.sin(t * 1.4 - i * .6)))); } },
      // 星座灯：五颗大星星嵌在尾巴侧面，用细线连起来，轮流眨眼
      stars: { box: [-250, -130, 104, 104], icon: [-198, -78, .8],
        over: () => { const d = 'M' + TAIL.map(p => p[0] + ' ' + p[1]).join('L'); return P(d, 'none', 7, NI) + P(d, 'none', 3, LM) + TAIL.map(([x, y, r]) => P(star(x, y, r * 1.45), WM, 4)).join(''); },
        live(c, { t }) { TAIL.forEach(([x, y, r], i) => lamp(c, x, y, r * 2.8, i % 2 ? '#dcff7a' : '#ffe9a0', .15 + .75 * Math.max(0, Math.sin(t * 1.7 - i)))); } }
    },
    back: {
      // 月牙灯：一弯发亮的月牙用底座立在尾巴尖上，小星星挂在上面的尖尖上
      moon: { box: [-294, -190, 100, 120], icon: [-244, -134, .82],
        under: () => rim(MOON) + rim('M-246 -92H-214V-80H-246Z'),
        over: () => S('M-250 -108H-232L-224 -92H-246Z', ST, { t: 3, w: 4 }) + S('M-252 -84C-250 -96 -240 -98 -230 -97C-218 -96 -210 -92 -206 -82C-220 -86 -238 -88 -252 -84Z', D, { t: 4, w: 4.5 }) + S(MOON, LM, { t: 6, w: 5 }),
        live(c, { t, h }) { lamp(c, -268, -138, 52, '#dcff7a', .25 + .15 * Math.sin(t * 1.6)); c.translate(-226, -170); c.rotate(Math.sin(t * 1.5) * .1); c.strokeStyle = h.ink; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 22); c.stroke(); c.lineWidth = 7; const p = new Path2D(star(0, 32, 13)); c.stroke(p); c.fillStyle = WM; c.fill(p); } },
      // 影子小剧场：窗子顺着背脊和灯带的弧线开在蒙皮上，檐压着背脊，幕布拉开，一架小飞机的影子在里面飞
      theater: { box: [-172, -136, 138, 146], icon: [-106, -62, .68],
        under: () => rim(EAVE),
        over: () => S(STAGE, D, { t: 4, w: 5 }) + P(SCREEN, WM, 3.5),
        live(c, { t, h }) { const lm = h.swap[LM] || LM, se = h.swap[SE] || SE; lamp(c, -110, -54, 74, '#ffe9a0', .3 + .1 * Math.sin(t * 2));
          c.save(); c.clip(new Path2D(SCREEN)); c.translate(-109 + Math.sin(t * .7) * 3, -50 + Math.sin(t * 1.5) * 3); c.rotate(Math.sin(t * 1.1) * .06); c.fillStyle = h.ink; 
          c.fill(new Path2D('M23 0C23 -4 17 -6 11 -6H5L-6 -21H-13L-8 -6H-14L-19 -12H-24L-21 0L-24 12H-19L-14 6H-8L-13 21H-6L5 6H11C17 6 23 4 23 0Z')); c.restore();
          c.lineJoin = c.lineCap = 'round'; c.strokeStyle = h.ink; c.lineWidth = 3.5;
          p2(c, 'M-141 -72L-124 -78C-126 -66 -133 -58 -138 -56C-136 -51 -135 -46 -135 -41L-140 -44C-142 -54 -142 -64 -141 -72Z', lm); p2(c, 'M-82 -95L-68 -100C-80 -84 -86 -62 -86 -40C-86 -28 -85 -18 -84 -11L-90 -13C-91 -26 -90 -34 -87 -42C-91 -54 -90 -74 -82 -95Z', lm);
          for (let i = 0; i < 6; i++) { const q = i / 6, x = -150 + q * 94, y = -78 - 31 * q - 3 * Math.sin(q * 3.14); c.save(); c.translate(x, y); c.rotate(-.32); p2(c, 'M0 -2H16.6V2A8.3 7 0 0 1 0 2Z', i % 2 ? lm : se); c.restore(); } // 一排圆圆的檐帘
          p2(c, EAVE, h.swap[D] || D, 4); c.strokeStyle = lm; c.lineWidth = 3.5; c.stroke(new Path2D('M-149 -85C-120 -92 -86 -112 -58 -119')); } },
      // 星空顶窗：背脊上半个玻璃球，两道窗框，里面一架小投影灯朝天上打出星星
      dome: { box: [-162, -142, 112, 76], icon: [-106, -106, .92],
        under: () => G(rim(BOWL), ...DOME),
        over: () => G(glass(BOWL, '', '#4d86a3') + S('M-9 0V-9H9V0Z', SE, { t: 3, w: 3.5 }) + S('M-6 -9L-9 -17H9L6 -9Z', D, { t: 2, w: 3.5 }) + P('M-15 0C-15 -18 -11 -30 -6 -35M15 0C15 -18 11 -30 6 -35', 'none', 5, SE) + S('M-39 -2Q-39 -5 -36 -5H36Q39 -5 39 -2C38 4 24 7 0 7C-24 7 -38 4 -39 -2Z', SE, { t: 3, w: 4.5 }), ...DOME),
        live(c, { t, h }) { c.translate(DOME[0], DOME[1]); c.rotate(DOME[2] * Math.PI / 180); c.save(); c.clip(new Path2D(BOWL)); c.fillStyle = '#fff3b8'; c.globalAlpha = .35 + .1 * Math.sin(t * 1.6); c.beginPath(); c.moveTo(-7, -17); c.lineTo(-26, -40); c.lineTo(26, -40); c.lineTo(7, -17); c.fill(); c.restore();
          [[-24, -13, 6], [25, -14, 6], [0, -27, 6.5]].forEach(([x, y, r], i) => { c.globalAlpha = .45 + .55 * Math.max(0, Math.sin(t * 1.8 - i * 2)); c.fillStyle = i === 2 ? '#ffffff' : h.led; c.fill(new Path2D(star(x, y, r))); }); } }
    },
    land: {
      // 云朵软垫：踩在两团云上，落地一点声音都没有
      clouds: { swap: true, box: [-108, 84, 282, 100], icon: [33, 136, .36],
        under: () => legs() + [-48, 114].map(x => G(S('M-42 171C-58 171 -58 151 -43 151C-42 138 -26 132 -16 141C-8 127 16 128 20 142C32 134 46 142 43 153C58 154 56 171 42 171Z', SE, { t: 6, w: 5, inner: P('M-70 166H70', 'none', 9, LM) }), x, 0)).join('') },
      // 月牙摇脚：两只弯弯的月牙，落地时轻轻一摇，不出声
      rockers: { swap: true, box: [-114, 84, 294, 100], icon: [33, 136, .34],
        under: () => legs() + [-48, 114].map(x => G(S('M-57 134C-44 184 44 184 57 134C59 128 50 126 47 131C32 157 -32 157 -47 131C-50 126 -59 128 -57 134Z', SE, { t: 6, w: 5, dash: '1 999' }) + P('M-42 152C-24 167 24 167 42 152', 'none', 5, LM) + S('M-17 151Q-16 140 -8 140H8Q16 140 17 151Q0 155 -17 151Z', D, { t: 3, w: 4 }), x, 0)).join('') },
      // 卷卷雪橇：两头卷起来的细橇，一整条灯带嵌在里面
      sleigh: { swap: true, box: [-164, 84, 390, 100], icon: [32, 138, .24],
        under: () => { const d = 'M-122 140C-124 128 -144 128 -146 143C-146 158 -130 163 -112 163H160C188 163 208 152 206 132C204 114 180 114 180 130C180 138 188 140 192 136'; return legs() + P(d, 'none', 17) + P(d, 'none', 9, SE) + P('M-112 163H160', 'none', 3.5, LM) + S('M-74 158C-70 146 -28 146 -20 158Z', D, { t: 4, w: 4.5 }) + S('M86 158C92 146 134 146 140 158Z', D, { t: 4, w: 4.5 }); } }
    }
  });
  function p2(c, d, col, w) { const p = new Path2D(d); c.fillStyle = col; c.fill(p); if (w) c.lineWidth = w; c.stroke(p); }
})();
