// 默默：没有外露尾桨的静音机，害羞温柔，眼睛最尖，擅长发现小细节
(function () {
  'use strict';
  const CP = window.CP;
  const { G, M, P, E, eD, S, cap, glow, core, seam, R, box, ST, glass, rivets, vent } = CP.hero.svg;

  // ───────── 机身零件 ─────────
  const HM = { sx: 98, lx: 42, main: '#59657a', sec: '#dfe6e6', deep: '#3d475a', lime: '#c6f04d', fire: ['#b9ea3e', '#fbffe0'], light: '#e2f7a6' };
  const RIM = '#eef6da', TAU = Math.PI * 2;
  const n1 = v => Math.round(v * 10) / 10;
  const rim = (d, w = 13) => P(d, 'none', w, RIM);                   // 描边外再套一圈浅色，夜空里也看得清
  const Q = (d, c, o) => rim(d) + S(d, c, o);
  const strip = (d, w = 8) => P(d, 'none', w + 13, HM.lime, 'opacity=".28"') + P(d, 'none', w + 5, '#26303f') + P(d, 'none', w, HM.lime) + P(d, 'none', w * .32, '#fbffe6'); // 柔和的灯带
  const lamp = (x, y, r, c = HM.lime) => glow(x, y, r * 2.6, c, .75) + E(x, y, r, r, c, 3.5) + E(x - r * .25, y - r * .3, r * .32, r * .28, '#fff', 0);
  const hush = r => E(0, 0, r, r, HM.deep, 5) + P(eD(0, 0, r * .62, r * .62), 'none', r * .17, HM.lime) + E(0, 0, r * .24, r * .24, HM.lime, 0); // 静音圆盘

  HM.heli = () => {
    const body = 'M-226 -76C-164 -72 -128 -104 -52 -118C78 -140 206 -100 212 4C216 88 134 118 26 116C-74 114 -116 36 -178 -8C-196 -20 -212 -24 -226 -26Z';
    const nozzle = 'M-254 -92C-240 -98 -222 -92 -210 -82V-20C-222 -10 -240 -4 -254 -10Z', hump = 'M-66 -108C-56 -142 -26 -152 4 -152C40 -152 66 -140 78 -108Z';
    // 起落架在机身后面单独一层：浅色描边在两根支柱的位置留出缺口，不会横着盖住支柱
    const gaps = '<clipPath id="mrim"><path clip-rule="evenodd" d="M-300 -240H300V240H-300ZM-42.2 89.5L-19.8 95.3L-34.8 153L-57.2 147ZM108.2 89.5L123.2 147L100.8 153L85.8 95.3Z"/></clipPath>';
    return gaps + P(body, 'none', 15, RIM, 'clip-path="url(#mrim)"') + rim(nozzle, 15) + rim(hump, 15) +
      S('M-206 -62C-196 -106 -176 -128 -150 -126C-134 -124 -136 -104 -144 -88L-152 -62Z', HM.sec, { t: 5 }) +
      cap(6, -140, 6, -164, 15, 10, ST) + S(hump, HM.deep, { t: 7, inner: P('M-34 -128H40', 'none', 6, '#26303f') }) +
      S(nozzle, HM.sec, { t: 5 }) + E(-254, -51, 13, 41, '#26303f') + P('M-256 -80C-248 -66 -248 -36 -256 -22', 'none', 7, HM.lime) +
      S(body, HM.main, { t: 12, dash: '1 999', inner: P('M-130 20C-60 78 60 88 230 58V140H-130Z', HM.sec, 0) + P('M-60 -92C-10 -108 30 -112 58 -110', 'none', 9, '#fff', 'opacity=".45"') }) +
      strip('M-204 -44C-140 -34 -108 14 -46 48C24 84 120 82 188 52') +
      glass('M66 -100C146 -98 196 -54 200 -2C202 30 164 42 116 40C62 38 34 18 34 -28C34 -66 44 -98 66 -100Z') +
      G(hush(30), -30, -34) + seam('M-84 -96C-92 -54 -80 -6 -58 24') + lamp(170, 74, 10, '#fff3b8');
  };
  HM.legs = () => { // 原装起落架单独一层，换别的起落架时收起来
    const foot = x => S(`M${x - 36} 170C${x - 36} 142 ${x + 36} 142 ${x + 36} 170Z`, HM.deep, { t: 4 });
    return P('M-34 104L-46 150M100 104L112 150', 'none', 24) + P('M-34 104L-46 150M100 104L112 150', 'none', 14, ST) + foot(-48) + foot(114);
  };
  HM.fist = () => G(Q(box(-20, 0, 40, 34, 15), HM.sec, { t: 5 }) + seam('M-7 16V31M6 16V31') + S(box(-28, 3, 16, 22, 8), HM.sec, { t: 3, w: 4 }), 0, 60);
  HM.fore = s => Q(s ? 'M-22 -8C-10 -14 12 -14 24 -8C38 14 40 48 28 64C12 72 -12 72 -28 64C-38 44 -36 12 -22 -8Z' : 'M-17 -4C-8 -8 8 -8 17 -4C28 18 30 46 23 62C8 68 -8 68 -23 62C-30 44 -28 18 -17 -4Z', HM.main, { t: 6 }) + strip(s ? 'M-29 46C-12 54 14 54 30 46' : 'M-24 46C-10 52 10 52 24 46', 6);
  HM.shoulder = s => { const d = s ? 'M-38 20C-48 -26 -12 -58 26 -52C66 -46 76 -4 58 28C30 40 -10 38 -38 20Z' : eD(3, -4, 34, 32); return Q(d, HM.main, { t: 8 }) + (s ? strip('M-32 12C-6 24 32 26 58 18', 7) + G(hush(17), 14, -18) : G(hush(14), 4, -8)); };
  HM.shin = s => Q(s ? 'M-24 -4C-8 -14 10 -14 26 -4C44 24 48 70 34 106C14 118 -16 118 -34 106C-48 70 -42 24 -24 -4Z' : 'M-19 0C-6 -6 8 -6 21 0C34 28 38 60 32 90H-30C-36 60 -34 28 -19 0Z', HM.main, { t: 7 }) + E(1, 18, 15, 15, HM.sec, 4) + strip(s ? 'M-38 78C-14 88 16 88 39 78' : 'M-32 66C-12 73 14 73 34 66', 7) +
    (s ? '' : Q('M-42 122C-46 92 -22 78 6 78C40 78 62 96 58 122Z', HM.deep, { t: 6 }));
  // 折好的幕布像短披肩垂在身后
  HM.back = () => M([[74, 44, 62], [54, 60, 52], [34, 72, 40]].map(([a, x, w], i) => G(Q('M-16 0C-28 60 -30 104 -24 142C-8 154 10 154 24 142C30 104 26 60 16 0Z', i % 2 ? HM.sec : HM.main, { t: 6 }) + lamp(0, 126, 6), 44, -78, -a + 12)).join(''));
  // 背后左右两幅折叠幕布：一道道褶子，灯串横着挂过去
  const at = (a, r) => { const t = a * Math.PI / 180; return [n1(Math.cos(t) * r), n1(Math.sin(t) * r)]; };
  const hem = a => 262 + 44 * Math.pow(Math.cos((a + 14) * Math.PI / 180), 6);       // 中间长、两头短的下摆
  const zig = (from, to, n, k) => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return at(a, hem(a) * k * (i % 2 ? 1 : .965)); });
  const line = ps => ps.map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join('');
  HM.wings = t => {
    const A = -66, B = 36, N = 12, out = zig(A, B, N, 1), inn = Array.from({ length: N + 1 }, (_, i) => at(A + (B - A) * i / N, 40));
    const all = line(out) + 'L' + inn.slice().reverse().map(p => p.join(' ')).join('L') + 'Z';
    const pleats = inn.slice(1).map((p, i) => P(line([inn[i], out[i], out[i + 1], p]) + 'Z', i % 2 ? HM.deep : '#6d7a90', 4)).join('');
    const wire = Array.from({ length: 7 }, (_, i) => at(A + 7 + (B - A - 14) * i / 6, hem(A + 7 + (B - A - 14) * i / 6) * .7));
    const swag = wire.map((p, i) => { if (!i) return 'M' + p.join(' '); const o = wire[i - 1]; return `Q${n1((p[0] + o[0]) / 2 * .93)} ${n1((p[1] + o[1]) / 2 * .93)} ${p.join(' ')}`; }).join('');
    const bar = a => { const q = at(a, hem(a) + 6); return P(`M0 0L${q.join(' ')}`, 'none', 24, RIM) + P(`M0 0L${q.join(' ')}`, 'none', 17) + P(`M0 0L${q.join(' ')}`, 'none', 8, HM.sec); };
    return G(M(rim(all, 16) + pleats + P(line(zig(A, B, N, .93)), 'none', 20) + P(line(zig(A, B, N, .93)), 'none', 12, HM.lime) + P(line(zig(A, B, N, .93)), 'none', 4, '#fbffe6') +
      bar(A) + bar(B) + P(swag, 'none', 5) + wire.map(p => lamp(...p, t ? 8 : 6.5, '#ffe9a0')).join('')), 0, -40);
  };
  HM.chest = s => Q('M-62 -104C-30 -114 30 -114 62 -104C88 -84 88 -28 66 10C48 40 24 46 0 46C-24 46 -48 40 -66 10C-88 -28 -88 -84 -62 -104Z', HM.main, { t: 9, inner: P('M-100 2C-50 26 50 26 100 2V70H-100Z', HM.sec, 0) }) +
    (s ? S('M-80 -98C-44 -122 44 -122 80 -98C94 -58 74 -8 0 34C-74 -8 -94 -58 -80 -98Z', HM.deep, { t: 8, inner: '' }) + strip('M-72 -72C-60 -30 -34 -4 0 14C34 -4 60 -30 72 -72', 8) + G(core(26, '#c6f04d'), 0, -54)
      : strip('M-66 -70C-40 -52 40 -52 66 -70', 7) + G(hush(25), 0, -18) + lamp(-14, 26, 4) + lamp(0, 29, 4) + lamp(14, 26, 4));
  // 圆头，头顶一道灯带，两侧是厚厚的静音耳罩
  HM.head = (b, t) => {
    const d = 'M-66 0C-68 -46 -38 -72 0 -72C38 -72 68 -46 66 0C66 38 38 58 0 58C-38 58 -66 38 -66 0Z';
    const slat = a => G(Q('M-9 0L-15 -40C-12 -54 12 -54 15 -40L9 0Z', a ? HM.main : HM.sec, { t: 4 }) + lamp(0, -36, 6, '#fff3a0'), 0, -62, a);
    return (t ? slat(-38) + slat(38) + slat(0) : '') + rim(d) + M(rim(box(56, -36, 30, 62, 15))) + S(d, HM.main, { t: 8 }) + strip('M-54 -38C-32 -64 32 -64 54 -38', 8) +
      glass('M-54 0C-54 -26 -30 -36 0 -36C30 -36 54 -26 54 0C54 32 30 44 0 44C-30 44 -54 32 -54 0Z') + M(S(box(56, -36, 30, 62, 15), HM.sec, { t: 5 }) + E(72, -5, 7, 15, HM.lime, 4));
  };

  // 机身细节：铆钉、面板缝、散热格栅
  HM.fine = {
    heli: () => rivets(-160, -24, -76, -56, 5) + vent(-88, 6, 38, 14) + rivets(-34, 94, 108, 94, 8)
  };

  CP.hero.add('momo', {
    decal: [-129, 14, 26], // 贴花贴在哪儿 [x, y, 半径]
    name: '默默', soft: true, part: HM, ink: '#212938', led: '#dcff7a', color: '#59657a', bg: '#dcebc0', sup: '星幕飞甲',
    heli: [122, -34, 30, 0.88], head: [0, -152, 24, 0.76], rotor: [[6, -174, 5, 214, 15, 1]], blade: '#59657a', tip: '#c6f04d', hat: [60, -112, 0.22, 1.25], top: -224,
    gear: 97,
    voice: { pitch: 1.12, rate: 0.86, cue: [72, 76], by: 'pluck' },
    // 超级飞行：身后拖着一片缓缓起伏的小灯
    flair(ctx, f, k) {
      const t = CP.time;
      for (let i = 0; i < 4; i++) {
        const y = q => f.y + (i - 1.5) * 46 * (1 + q * 0.5) + Math.sin(t * 2.6 - q * 5 + i * 0.7) * 16 * q;
        ctx.globalAlpha = k * 0.3; ctx.strokeStyle = '#e2f7a6'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); for (let j = 0; j <= 8; j++) ctx.lineTo(f.x - 70 - j * 38, y(j / 8)); ctx.stroke();
        for (let j = 1; j < 5; j++) {
          const q = (j / 5 + t * 0.16) % 1; ctx.globalAlpha = k * (1 - q) * (0.65 + 0.35 * Math.sin(t * 6 + i * 2 + j));
          ctx.fillStyle = (i + j) % 2 ? '#fff6b8' : '#dcff7a'; ctx.beginPath(); ctx.arc(f.x - 70 - q * 304, y(q), 8 - q * 3, 0, TAU); ctx.fill();
        }
      }
    },
    lines: {
      hello: ['啊，小队长，你来啦。我是默默，我……我好开心。', '嘘，你听，风好轻呀。我们一起出发，好不好？'],
      me: ['小队长好，我叫默默。我飞起来，一点声音都没有哦。'],
      join: ['我也可以一起去吗？太好啦。', '嗯，我跟在旁边，帮大家看路。'],
      mate: ['你看，那边有一朵小小的云，好可爱。', '和大家一起飞，心里暖暖的。'],
      tickle: ['呀，好痒呀，嘻嘻。', '被你发现啦，我脸都红了。', '嘻嘻，轻一点，灯都笑得一闪一闪的。'],
      go: ['准备好啦。你带着我，我们轻轻地飞。', '灯带亮起来啦，跟着小队长走。'],
      superGo: ['星幕飞甲，展开！小灯，都亮起来吧！'],
      morph: ['我要变身啦，你……你要看着我哦。', '轻轻收好桨叶，站起来，好啦！'],
      praise: ['小队长，你看得真仔细，我好佩服你。', '我们做到啦！今天的事，我会一直记得。']
    }
  });
})();
