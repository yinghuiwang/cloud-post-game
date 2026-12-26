// 巡巡 · 双发固定翼巡逻机。机顶灯、翼尖灯和星盾跟着机身变形。
(() => {
  'use strict';
  const CP = window.CP;
  const { G, M, P, E, S, R, box, glass, wheel, fist, ring, seam, rivets } = CP.hero.svg;
  const ink = '#192e52', white = '#f6faff', navy = '#213e72', gold = '#ffc432';
  const red = '#ff493f', blue = '#1685ff';
  const wingLights = {
    enabled: true, // 只控制翼灯，机顶灯始终保留
    left: { color: blue, plane: [-250, 37, -6], armor: [-297, -192, 31] },
    right: { color: red, plane: [241, -67, -8], armor: [297, -192, -31] }
  };
  const body = { sx: 99, lx: 46, main: white, sec: navy, fire: ['#ff8c32', '#fff2ae'], light: '#72e7ff' };

  // 同一枚四角星盾从机舱移到胸前。
  function badge(k, x, y) {
    const shield = 'M0 -46Q21 -36 43 -33V-4Q43 29 0 51Q-43 29 -43 -4V-33Q-21 -36 0 -46Z';
    return G(S(shield, gold, { t: 5 }) + G(P(shield, navy, 3), 0, 0, 0, .79) +
      P('M0 -27L9 -8L27 0L9 8L0 27L-9 8L-27 0L-9 -8Z', gold, 0) +
      P('M0 -27L0 0L-27 0L-9 -8Z', '#fff6b1', 0), x, y, 0, k);
  }
  const beacon = () => S('M-57 12Q-53 -17 -32 -17H32Q53 -17 57 12Z', blue, {
    t: 5, inner: P('M0 -20H62V14H0Z', red, 0) + P('M-5 -20H5V15H-5Z', white, 0) +
      P('M-37 -9H-20M16 -9H32', 'none', 4, '#fff')
  }) + P(box(-56, 11, 112, 6, 3), navy, 3);
  const fan = () => E(0, 0, 35, 35, ink) + ring(34, 7, gold);
  const engine = (x, y, k) => G(S('M-91 -23Q-108 0 -91 23L0 38V-38Z', white, {
    t: 8, inner: P('M-110 4L2 21V42H-110Z', navy, 0) + seam('M-62 -32V32')
  }) + G(fan(), 0, 0, 0, .78, 1), x, y, 0, k);
  const fin = () => S(R([[-233, -40], [-254, -154], [-213, -154], [-133, -40]], 11), navy, {
    inner: P('M-270 -157H-193V-141H-270Z', white, 0) + P('M-261 -101L-132 -83V-63L-261 -81Z', gold, 0)
  });
  body.heli = () =>
    G(fin(), 77, -6) + fin() +
    S('M-139 -67Q-225 -75 -267 -51Q-278 -42 -252 -39L-128 -30Z', white) +
    S('M49 -37Q151 -96 249 -83Q277 -78 268 -55L95 -7Z', white, {
      inner: P('M208 -96L235 -48L221 -39L186 -93Z', gold, 0) + P('M216 -90L242 -35H280V-95Z', navy, 0)
    }) + S(box(207, -56, 24, 53, 6), navy) + engine(235, 3, .86) +
    S('M-225 -46Q-202 -77 -94 -89Q55 -108 113 -84Q173 -66 207 1C245 87 166 114 74 116H-19Q-92 116 -133 50L-218 -13Q-239 -27 -225 -46Z', white, {
      t: 12, inner: P('M-233 -25C-75 2 93 75 237 32V140H-240Z', navy, 0) +
        P('M-233 -25C-75 2 93 75 237 32', 'none', 14, gold)
    }) +
    [-148, -114, -80].map(x => glass(box(x, -52, 21, 31, 10))).join('') +
    glass('M67 -75Q142 -84 180 -30Q199 -6 202 14Q139 33 65 8Q44 -27 67 -75Z') +
    G(beacon(), 66, -103, 4, 1.22) +
    S('M-60 -1Q-194 8 -265 25Q-289 34 -266 53Q-142 76 -47 48L-21 22Z', white, {
      t: 7, inner: P('M-299 17L-245 9L-187 76H-300Z', navy, 0) + P('M-243 14L-226 9L-168 68H-191Z', gold, 0)
    }) + engine(-62, 71, 1.08) + badge(.99, -5, -2) +
    rivets(42, 73, 148, 76, 7) + E(195, 55, 10, 7, '#fff1a5', 3);
  // 原装起落架单独一层，换起落架时收起来
  body.legs = () => P('M-47 95V145M149 86V145', 'none', 17) + P('M-47 95V145M149 86V145', 'none', 8, '#bacce1') + wheel(-47, 157, 24) + wheel(149, 160, 21);

  body.head = (_, hero) => S(box(-68, -58, 136, 116, 44), white, { t: 7 }) +
    M(S(box(58, -23, 21, 49, 10), gold, { t: 4 })) +
    glass(box(-56, -34, 112, 77, 24)) + G(beacon(), 0, -62) +
    (hero ? S(R([[-17, -46], [0, -62], [17, -46], [0, -32]], 4), gold, { t: 3 }) : '');
  body.chest = hero => S(R([[-87, -96], [87, -96], [81, -28], [51, 39], [-51, 39], [-81, -28]], 21), hero ? navy : white, {
    inner: P('M-100 -34L0 0L100 -34V54H-100Z', navy, 0) +
      P('M-91 -41L0 -10L91 -41', 'none', hero ? 15 : 9, gold) +
      (hero ? P('M-100 -78L0 -39L100 -78', 'none', 20, white) : rivets(-64, -82, 64, -82, 8))
  }) + badge(hero ? 1.38 : 1.06, 0, -35);
  body.fist = () => fist(navy);
  body.fore = hero => S(R([[-22, -4], [22, -4], [hero ? 36 : 27, 63], [-28, 63]], 10), navy, {
    t: 6, inner: P('M-37 8H42V23H-37Z', white, 0) + P('M-34 44H40V53H-34Z', gold, 0)
  });
  body.shoulder = hero => S(R([[-29, 20], [-33, -24], [0, -39], [hero ? 55 : 37, -23], [36, 24]], 15), white, {
    inner: P('M-44 -9L60 12V43H-44Z', navy, 0) + P('M-40 -9L52 9', 'none', 8, gold)
  });
  body.shin = hero => S(R([[-23, -5], [22, -5], [hero ? 39 : 29, 90], [-30, 90]], 12), white, {
    inner: P('M-45 82L47 21V59L-45 110Z', navy, 0) + P('M-40 69L48 11', 'none', 9, gold)
  }) + S(box(-17, -12, 34, 32, 10), navy, { t: 4 }) +
    S(R([[-32, 80], [31, 80], [54, 103], [51, 119], [-35, 119]], 12), navy, {
      t: 6, inner: P('M-50 105H60V115H-50Z', gold, 0)
    }) + (hero ? '' : wheel(29, 83, 16));
  body.back = () => M(S(R([[47, -100], [124, -103], [88, 44], [54, 19]]), white) +
    G(fan(), 112, -87) + G(CP.hero.svg.prop(7, 27, '#6b91bc'), 112, -87));
  body.wings = () => M(
    S(R([[33, -56], [231, 72], [180, 86], [45, 37]]), navy, {
      inner: P('M149 9L125 76H150L177 22Z', gold, 0)
    }) + G(fan(), 116, -184, 0, 1.33) +
    S('M36 -88L304 -221Q338 -233 326 -196L221 -86L69 -6Z', white, {
      inner: P('M54 -44L348 -209L237 -66L50 1Z', navy, 0) +
        P('M245 -207L265 -143L282 -158L263 -216Z', gold, 0) + P('M263 -216L288 -135L350 -192V-240Z', navy, 0) +
        seam('M119 -103L228 -160')
    })
  );

  // 红蓝交替渐亮，只有灯罩附近发光。停在坪面时保留灯罩本色。
  function lamp(c, [x, y, angle], color, level, roof) {
    c.save(); c.translate(x, y); c.rotate(angle * Math.PI / 180);
    if (!roof) {
      const lens = c.createLinearGradient(0, -16, 0, 16);
      lens.addColorStop(0, '#d6f4ff'); lens.addColorStop(.4, color); lens.addColorStop(.79, color); lens.addColorStop(1, ink);
      c.beginPath(); c.ellipse(0, 0, 25, 16, 0, 0, 2 * Math.PI);
      c.fillStyle = lens; c.fill(); c.lineWidth = 5; c.strokeStyle = ink; c.stroke();
      c.beginPath(); c.ellipse(-7, -6, 8, 3, -.18, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill();
    }
    if (level > 0) {
      c.globalAlpha *= level;
      const g = c.createRadialGradient(0, 0, 3, 0, 0, 62);
      g.addColorStop(0, '#fff'); g.addColorStop(.32, color); g.addColorStop(1, color + '00');
      c.fillStyle = g; c.fillRect(-62, -62, 124, 124);
      c.beginPath(); c.ellipse(0, 0, roof ? 19 : 13, 5, 0, 0, Math.PI * 2);
      c.fillStyle = '#fff'; c.fill();
    }
    c.restore();
  }
  function lights(c, active, armor) {
    const phase = Math.sin(CP.time * 2 * Math.PI);
    for (const s of [-1, 1]) {
      const side = s < 0 ? wingLights.left : wingLights.right;
      const level = active ? Math.min(1, Math.max(0, .12 + phase * s * 1.35)) : 0;
      lamp(c, armor ? [s * 28, -218 + Math.sin(CP.time * 2.2) * 2, 0] : [66 + s * 34, -105 + s * 2, 4], s < 0 ? blue : red, level, true);
      if (!wingLights.enabled) continue;
      if (armor) {
        const flap = Math.sin(CP.time * 4) * .02, [x, y, angle] = side.armor;
        lamp(c, [x * (1 + flap), (y + 40) * (1 - flap) - 40, angle], side.color, level, false);
      } else lamp(c, side.plane, side.color, level, false);
    }
  }
  // 护盾从前臂展开，加速时也会在机头前方出现。
  function shield(c, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k, k);
    c.beginPath(); c.moveTo(0, -88); c.lineTo(71, -60);
    c.bezierCurveTo(71, 28, 54, 57, 0, 92); c.bezierCurveTo(-54, 57, -71, 28, -71, -60); c.closePath();
    const g = c.createLinearGradient(0, -88, 0, 92);
    g.addColorStop(0, '#b4ffffbd'); g.addColorStop(.5, '#18caf674'); g.addColorStop(1, '#55ecffbb');
    c.fillStyle = g; c.fill(); c.lineWidth = 10; c.strokeStyle = '#27c5ea'; c.stroke();
    c.lineWidth = 5; c.strokeStyle = '#eaffff'; c.stroke(); c.restore();
  }

  CP.hero.add('xunxun', {
    decal: [-214, -121, 22], // 贴花贴在哪儿 [x, y, 半径]
    name: '巡巡', part: body, ink, led: '#ffe388', color: navy, bg: '#d4edff', sup: '护航飞甲',
    heli: [124, -35, 29, .9], head: [0, -155, 25, .83], hat: [63, -118, .06, 1.28], top: -232,
    gear: 102, rotor: [], blade: navy, tip: gold, boost: [-171, 103], soft: true, salute: true,
    fans: [[116, -184, 37, 8]], fan: '#5077ab', wingLights, siren: true,
    airframe(c, o, drawFan) {
      // 机翼涂装和风扇跟随机身一起倾转。
      if (o.paint) {
        c.lineWidth = 14; c.strokeStyle = o.paint;
        c.beginPath(); c.moveTo(-208, 33); c.lineTo(-86, 18);
        c.moveTo(167, -58); c.lineTo(207, -67); c.stroke();
      }
      for (const [x, y, k] of [[-62, 71, 1.08], [235, 3, .86]]) {
        c.save(); c.translate(x, y); c.scale(.78 * k, k);
        drawFan(c, this, 0, 0, 27, 8, this.fan, 10); c.restore();
      }
      lights(c, o.airborne ?? CP.scenes[CP.sceneName]?.airborne, false);
    },
    over(c, { k, m }) {
      if (m < 1 || k < .8) return;
      const visible = Math.min(1, (k - .8) * 5);
      c.globalAlpha *= visible;
      lights(c, true, true);
      shield(c, -174, -58, visible * (1 + .035 * Math.sin(CP.time * 4)));
    },
    flair(c, f, k) { shield(c, f.x + 148, f.y, .63 * k); },
    voice: { pitch: .96, rate: .98, cue: [65, 72], by: 'horn' },
    lines: {
      hello: ['小队长好！我是巡巡，今天我来护航！'],
      me: ['我是巡巡，看到我的小警灯了吗？'],
      join: ['收到！我来守住队尾。'],
      mate: ['左边看过啦，右边也看过啦，大家都在！'],
      tickle: ['哈哈，别挠啦，我还在敬礼呢！', '咦，我的警灯也怕痒！'],
      go: ['警灯亮，翅膀平，小队长带我起飞吧！'],
      superGo: ['护航飞甲，展开！大家跟我飞！'],
      morph: ['收好机翼，站稳，敬礼！'],
      praise: ['小队长，大家都到啦！给你敬个礼！'],
      unlock: ['星星罐装满啦！看，我的机翼会画画咯！'],
      rest: ['哈——啊，让翅膀歇一歇吧。小队长，也喝口水吧！']
    }
  });
})();
