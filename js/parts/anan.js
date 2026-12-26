// 安安的零件：救援机的装备。白机身、藏蓝顶、橙色条，零件用同样的三种颜色和同样的圆角
// 坐标就是 js/heroes/anan.js 里机身的坐标：机腹底 y≈108，藏蓝顶盖 y -112（x -72~62），尾梁上沿 (-236,-52)→(-96,-60)，桨毂在 (2, -164)
// 潮声飞甲（tide）的机身更鼓，机头下面有听音圆盘，贴着机头和机腹的零件在 fit.tide 里另画一份
(function () {
  'use strict';
  const CP = window.CP, { G, P, E, S, R, box, ST, wheel, glass, cap, rivets, seam } = CP.hero.svg;
  const W = '#f3f7fb', OR = '#ff6b3d', NV = '#35558f', TAU = Math.PI * 2;
  const T = (h, c) => (h.swap || {})[c] || c; // 线条和实时画的部分要自己跟着换色
  const line = (h, d, w, c) => P(d, 'none', w + 7) + P(d, 'none', w, T(h, c)); // 带描边的一条
  const fill = (c, h, col, w) => { c.fillStyle = col; c.fill(); if (w) { c.strokeStyle = h.ink; c.lineWidth = w; c.stroke(); } };
  const lamp = (c, x, y, r, col, k) => { if (k <= 0) return; c.save(); c.translate(x, y); const g = c.createRadialGradient(0, 0, 1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, col); g.addColorStop(1, col + '00'); c.globalAlpha *= k; c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };
  // 支柱：从机腹里伸出来，根部有一块露在机腹外面的安装座
  const strut = (x1, y1, x2, y2) => cap(x1, y1, x2, y2, 9, 7, ST, { t: 4, w: 5 });
  const foot = x => S(box(x - 21, 94, 42, 23, 7), NV, { t: 4, w: 4 });
  // 桨毂整流罩
  const dome = (r, high, col) => (c, { h }) => { c.beginPath(); c.moveTo(-r, 4); c.quadraticCurveTo(-r * .87, -high * .93, 0, -high); c.quadraticCurveTo(r * .87, -high * .93, r, 4); c.closePath(); fill(c, h, T(h, col), 5); c.beginPath(); c.moveTo(-r * .5, -high * .4); c.quadraticCurveTo(-r * .33, -high * .71, 0, -high * .75); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4; c.stroke(); };

  // 一排沿着机身走的小灯：先铺灯槽，再嵌灯
  const strip = (paths, dots) => ({
    over: h => paths.map(d => line(h, d, 13, NV)).join('') + dots.map(([x, y]) => E(x, y, 6, 6, '#fff3c4', 2.6)).join(''),
    live(c, { t }) { dots.forEach(([x, y], i) => lamp(c, x, y, 23, i % 2 ? '#ffb347' : '#fff0a0', Math.sin(t * 3.2 - i * .7))); }
  });
  // 半嵌在机头下沿的大灯：(x, y) 是机腹轮廓上的一点，a 是那里的倾角，k 是大小。灯窝开在蒙皮上，灯头只露出一小截
  const search = (x, y, a, k) => ({
    over: () => G(S('M-35 4C-34 -13 -20 -20 -1 -20C16 -20 29 -11 34 4C22 9 -22 9 -35 4Z', NV, { t: 4, w: 4.5 }) + rivets(-24, -7, -16, -13, 2), x, y, a, k),
    live(c, { t, h }) {
      const L = 125; c.translate(x + 2, y - 1); c.scale(k, k); c.rotate(.2 + Math.sin(t * .9) * .16);
      const g = c.createLinearGradient(12, 0, L, 0); g.addColorStop(0, 'rgba(255,240,170,.85)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(12, -14); c.lineTo(L, -40); c.lineTo(L, 40); c.lineTo(12, 14); c.fill();
      c.beginPath(); c.moveTo(12, -17); c.lineTo(0, -17); c.arc(0, 0, 17, -TAU / 4, TAU / 4, true); c.lineTo(12, 17); c.closePath(); fill(c, h, T(h, OR), 4.5);
      c.beginPath(); c.arc(0, 0, 11, Math.PI, Math.PI * 1.45); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4; c.stroke();
      c.beginPath(); c.ellipse(12, 0, 8, 17.5, 0, 0, TAU); fill(c, h, '#fff6c8', 4);
    }
  });
  const chinLive = dots => (c, { t }) => dots.forEach(([x, y, r], i) => lamp(c, x, y, r, '#ffe08a', .55 + .3 * Math.sin(t * 2.2 - i)));
  const lens = (x, y, r) => E(x, y, r, r, ST, 4) + E(x, y, r * .7, r * .7, '#fff6c8', 2.6) + E(x - r * .22, y - r * .26, r * .2, r * .16, '#ffffff', 0);

  // 起落架：潮声飞甲的机腹深一些，整套往下挪一点，停在地面上刚好
  const low = def => { const [x, y, w, h] = def.box; return { ...def, fit: { tide: { box: [x, y, w, h + 10], under: h => G(def.under(h), 0, 9), over: def.over && (h => G(def.over(h), 0, 9)), ...def.tide } } }; };
  // 船形浮筒：船头翘起来，尾巴上有一片小水舵
  const boat = (h, c1, c2) => S(R([[-176, 146], [-160, 146], [-150, 186], [-172, 190]], 6), NV, { t: 3, w: 4 }) +
    S('M-160 160C-160 150 -150 148 -136 148H140C176 148 198 150 218 146C222 170 200 193 156 193H-112C-142 193 -160 180 -160 160Z', c1, { t: 8, dash: '1 999', inner: P('M-180 172C-40 180 120 180 240 162V210H-180Z', c2, 0) + P('M-72 140V200M128 140V200', 'none', 16, W) }) +
    S(box(-76, 139, 44, 14, 6), NV, { t: 3, w: 4 }) + S(box(98, 139, 44, 14, 6), NV, { t: 3, w: 4 });

  // 充气浮囊：一节一节鼓起来，节和节之间用带子扎紧
  const bags = () => [[-134, 60, 40], [-68, 76, 47], [10, 80, 49], [90, 80, 49], [166, 76, 45]].map(([x, w, d], i) => S(box(x - w / 2 - 4, 169 - d / 2, w + 8, d, 22), i % 2 ? '#fffdf6' : '#ee4f2b', { t: 7, w: 5 })).join('') +
    [-101, -30, 50, 129].map(x => S(box(x - 6, 150, 12, 38, 5), NV, { t: 2, w: 4 })).join('') + S(box(-76, 139, 44, 14, 6), NV, { t: 3, w: 4 }) + S(box(98, 139, 44, 14, 6), NV, { t: 3, w: 4 });

  CP.hero.kit('anan', {
    own: 'sea',
    lift: {
      // 救援条桨叶：五片细长的桨，藏蓝和白一节一节的
      rescue: { rotor: { n: 5, w: .92, tip: .84, band: [[.34, .46, W], [.6, .72, W]], hub: dome(17, 25, NV) } },
      // 宽叶桨：三片大桨，越往外越宽，桨毂是橙色的大圆罩
      broad: { rotor: { n: 3, w: 1.45, flare: .85, tip: .74, band: [[.66, .74, W]], hub: dome(30, 28, OR) } },
      // 晨光弯桨：金色，往后弯
      dawn: { rotor: { col: '#ffc23d', w: 1.2, flare: .3, sweep: 50, tip: .8, hub: dome(24, 24, '#ffc23d') } }
    },
    light: {
      // 下巴灯：整块机头下沿换成藏蓝灯罩，一大一小两只圆灯，原来的小灯包在里面
      chin: { box: [112, 42, 118, 80], icon: [168, 80, .72],
        over: () => S('M206 54Q216 52 217 62C214 94 174 111 128 112Q118 111 124 104C130 98 144 98 156 86C170 70 180 57 206 54Z', NV, { t: 5, w: 5 }) + lens(191, 77, 15) + lens(160, 95, 9) + rivets(136, 102, 146, 98, 2),
        live: chinLive([[191, 77, 30], [160, 95, 18]]),
        fit: { tide: { box: [148, 46, 86, 90], icon: [186, 88, .8],
          over: () => S('M210 61Q221 58 221 70C216 101 194 118 166 122Q154 122 160 111C172 100 172 68 210 61Z', NV, { t: 5, w: 5 }) + lens(196, 87, 15) + lens(174, 109, 7.5),
          live: chinLive([[196, 87, 30], [174, 109, 15]]) } } },
      // 灯带：沿着橙色条纹嵌一排小灯，从尾梁一路亮到机头
      ribbon: { box: [-206, -34, 400, 116], icon: [-4, 24, .235],
        ...strip(['M-184 -14L-116 -12C-98 -4 -86 9 -68 20', 'M56 58C96 63 130 64 166 63'], [[-180, -14], [-158, -13.5], [-136, -13], [-114, -11], [-94, 1], [-74, 16], [62, 59], [86, 61.5], [110, 63], [134, 63.5], [158, 63.3]]),
        // 潮声飞甲：改成贴着肚子的水线灯，绕开舷窗、救生圈和圆盘
        fit: { tide: { box: [-136, 34, 370, 90], icon: [30, 76, .25],
          ...strip(['M-112 58C-88 86 -50 101 10 103H78', 'M168 76L202 70'], [[-108, 63], [-91, 78], [-70, 89], [-47, 97], [-22, 101], [3, 103], [28, 103], [53, 103], [76, 103], [172, 75], [196, 71]]) } } },
      // 搜索灯：灯窝开在机头下沿，圆灯头露出一截，灯光慢慢扫
      search: { box: [128, 72, 82, 50], icon: [180, 100, .75], ...search(169, 101, -18, 1), fit: { tide: { ...search(182, 108, -25, .88), box: [142, 78, 80, 56], icon: [192, 108, .78] } } }
    },
    back: {
      // 后掠鳍：从顶盖后面顺着尾梁长出来，根部的藏蓝底座包住尾梁上沿，鳍尖一颗小灯
      fin: { box: [-206, -130, 116, 92], icon: [-146, -82, .62],
        over: () => S('M-100 -57C-122 -62 -132 -72 -146 -92L-158 -110C-161 -115 -165 -117 -171 -117H-183C-189 -117 -190 -113 -188 -108L-170 -53Z', OR, { t: 6, w: 5, inner: P('M-200 -101H-140L-130 -87H-200Z', W, 0) + seam('M-160 -80L-150 -58') }) +
          S('M-186 -49C-184 -59 -176 -61 -160 -62C-136 -64 -116 -64 -98 -59L-97 -50C-124 -51 -156 -48 -184 -43Z', NV, { t: 3, w: 4 }) + rivets(-172, -53, -112, -56, 5) + E(-179, -117, 6, 5, '#ffb08a', 3),
        live(c, { t }) { lamp(c, -179, -118, 22, '#ff8a4a', Math.sin(t * 4)); } },
      // 救援绞车：绞盘坐在顶盖后面，吊臂伸到尾梁上方，救生圈挂在尾梁外侧下面，不挡舱门和舱窗
      winch: { box: [-192, -122, 180, 78], icon: [-118, -10, .4],
        over: () => cap(-88, -58, -128, -88, 6, 5, ST, { t: 3, w: 4 }) + cap(-62, -86, -168, -94, 9, 6, OR, { t: 4, w: 4 }) + P('M-112 -98L-113 -83M-130 -98L-131 -84', 'none', 6, W) +
          S('M-98 -57L-78 -103Q-75 -110 -67 -110H-34Q-25 -110 -24 -102L-20 -64Q-60 -64 -98 -57Z', NV, { t: 5, w: 4 }) + E(-55, -86, 18, 18, OR, 4) + E(-55, -86, 10.5, 10.5, ST, 3) + E(-55, -86, 3.5, 3.5, NV, 0) + rivets(-82, -66, -32, -71, 4) + E(-168, -94, 9, 9, ST, 4),
        live(c, { t, h }) {
          const red = h.key === 'tide' ? '#ee4f2b' : T(h, OR); // 潮声飞甲自己的救生圈是红白的
          c.translate(-168, -90); c.rotate(Math.sin(t * 1.8) * .035); c.lineCap = 'round';
          for (const [w, col] of [[7, h.ink], [2.6, '#e6eef5']]) { c.beginPath(); c.moveTo(0, 6); c.lineTo(0, 128); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
          c.beginPath(); c.arc(0, 128, 5.5, 0, TAU); fill(c, h, ST, 3.5);
          c.translate(0, 154); for (const [w, col] of [[21, h.ink], [13, '#ffffff']]) { c.beginPath(); c.arc(0, 0, 19, 0, TAU); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
          c.strokeStyle = red; c.lineCap = 'butt'; c.lineWidth = 13; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, 19, i * TAU / 4 + .5, i * TAU / 4 + 1.07); c.stroke(); }
        } },
      // 设备箱：流线型的硬壳箱，鞍座卡在尾梁上，橙色箱盖两只搭扣，箱身上一枚小太阳
      medkit: { box: [-202, -122, 112, 92], icon: [-146, -78, .66],
        over: h => S('M-190 -46V-90C-190 -102 -182 -108 -170 -108H-140C-120 -108 -108 -90 -100 -53C-130 -56 -160 -52 -190 -46Z', W, { t: 6, inner: P('M-210 -120H-90V-88H-210Z', OR, 0) + P('M-200 -88H-100', 'none', 4) }) +
          S('M-196 -51C-160 -58 -124 -61 -95 -58L-94 -46C-126 -48 -160 -45 -194 -38Z', NV, { t: 3, w: 4 }) + rivets(-184, -48, -106, -54, 5) + S(box(-181, -94, 11, 13, 3), ST, { t: 2, w: 3 }) + S(box(-131, -94, 11, 13, 3), ST, { t: 2, w: 3 }) +
          P('M-160 -65A10 10 0 0 1 -140 -65Z', OR, 3) + P('M-167 -65H-133M-150 -81V-80M-163 -75L-161.5 -73.5M-137 -75L-138.5 -73.5', 'none', 3.6, T(h, NV)) }
    },
    land: {
      // 整流罩轮子：前圆后尖的水滴罩，轮子露出下面一截
      spats: low({ swap: true, box: [-136, 80, 330, 120], icon: [28, 140, .29],
        under: () => foot(-42) + foot(126) + strut(-42, 104, -54, 150) + strut(126, 104, 136, 150) + wheel(-52, 169, 24) + wheel(136, 170, 22),
        over: h => S('M-122 169C-100 142 -78 130 -50 130C-26 130 -14 146 -14 164C-14 172 -20 176 -28 176H-92C-106 176 -114 174 -122 169Z', OR, { t: 6, w: 5 }) + S('M72 170C92 146 112 134 138 134C160 134 170 148 170 164C170 172 165 176 157 176H98C86 176 78 174 72 170Z', OR, { t: 6, w: 5 }) +
          P('M-92 160C-74 148 -58 146 -34 148M98 161C114 150 130 148 151 150', 'none', 6, T(h, NV)) }),
      // 担架滑橇：两根圆管绷着橙色布面，前后伸出藏蓝把手
      stretcher: low({ swap: true, box: [-206, 80, 442, 122], icon: [14, 144, .23],
        under: h => { const tube = (y, x1, x2) => line(h, `M${x1} ${y - 9}Q${x1 + 8} ${y} ${x1 + 22} ${y}H${x2 - 22}Q${x2 - 8} ${y} ${x2} ${y - 9}`, 7, ST) + line(h, `M${x1} ${y - 9}L${x1 + 13} ${y - 1.5}M${x2 - 13} ${y - 1.5}L${x2} ${y - 9}`, 9, NV);
          return foot(-42) + foot(112) + tube(163, -168, 208) + S('M-136 162H176L190 186H-150Z', h.key === 'tide' ? '#ee4f2b' : OR, { t: 5, w: 4, inner: P('M-92 150L-102 200M132 150L142 200', 'none', 15, W) }) + strut(-42, 104, -54, 182) + strut(112, 104, 122, 182) + tube(186, -188, 224) + S(box(-72, 176, 34, 18, 6), NV, { t: 3, w: 4 }) + S(box(105, 176, 34, 18, 6), NV, { t: 3, w: 4 }); } }),
      // 浮筒：像两只小船，能停在水上
      floats: low({ swap: true, box: [-190, 80, 430, 124], icon: [24, 142, .225],
        under: () => foot(-46) + foot(112) + strut(-46, 104, -54, 146) + strut(112, 104, 120, 146) + strut(-46, 104, 22, 156),
        over: h => boat(h, OR, NV),
        tide: { over: () => G(bags(), 0, 9) } }) // 潮声飞甲原装就是硬浮筒，这一对换成鼓鼓的充气浮囊
    }
  });
})();
