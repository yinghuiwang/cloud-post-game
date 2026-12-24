// 角色设计稿：用代码画 SVG。四套均为原创造型，每套三个形态 + 分步变身。
let uid = 0, INK = '#17564d';
const f = n => Math.round(n * 10) / 10, D2R = Math.PI / 180;
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const lite = (c, k) => mix(c, '#ffffff', k), dark = (c, k) => mix(c, INK, k);
const G = (s, x = 0, y = 0, r = 0, k = 1, ky = k) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${k} ${ky})">${s}</g>`;
const M = s => s + `<g transform="scale(-1 1)">${s}</g>`;
const P = (d, fill = 'none', w = 5, ink = INK, extra = '') => `<path d="${d}" fill="${fill}" stroke="${w ? ink : 'none'}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const E = (x, y, rx, ry, fill, w = 5, extra = '') => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" stroke="${w ? INK : 'none'}" stroke-width="${w}" ${extra}/>`;
const eD = (x, y, rx, ry) => `M${f(x - rx)} ${f(y)}A${rx} ${ry} 0 1 1 ${f(x + rx)} ${f(y)}A${rx} ${ry} 0 1 1 ${f(x - rx)} ${f(y)}Z`;
// 有体积的部件：暗部 + 主色渐变 + 高光边 + 描边；inner 会被裁在形状内
function S(d, c, o = {}) {
  const i = 's' + (++uid), t = o.t ?? 9, w = o.w ?? 5;
  return `<clipPath id="${i}"><path d="${d}"/></clipPath><linearGradient id="${i}g" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${lite(c, .38)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${dark(c, .1)}"/></linearGradient>
  <g clip-path="url(#${i})"><path d="${d}" fill="${dark(c, .34)}"/><path d="${d}" fill="url(#${i}g)" transform="translate(${-t * .7} ${-t})"/>${o.inner || ''}<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="${t * .55}" transform="translate(${t * .55} ${t * .7})" stroke-dasharray="${o.dash || '70 900'}" stroke-linecap="round"/></g>` + P(d, 'none', w);
}
function spline(p, closed = true) {
  const n = p.length, at = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
function cap(x1, y1, x2, y2, r1, r2, c, o) {                       // 上下粗细不同的胶囊
  const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a);
  return S(`M${f(x1 + nx * r1)} ${f(y1 + ny * r1)}A${r1} ${r1} 0 0 1 ${f(x1 - nx * r1)} ${f(y1 - ny * r1)}L${f(x2 - nx * r2)} ${f(y2 - ny * r2)}A${r2} ${r2} 0 0 1 ${f(x2 + nx * r2)} ${f(y2 + ny * r2)}Z`, c, { t: 6, ...o });
}
function coil(x1, y1, x2, y2, r, c, n = 6) {
  let s = ''; const a = Math.atan2(y2 - y1, x2 - x1) / D2R;
  for (let i = 0; i < n; i++) { const k = (i + .5) / n; s += G(E(0, 0, Math.hypot(x2 - x1, y2 - y1) / n * .62, r, i % 2 ? c : lite(c, .3), 4), x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, a); }
  return s;
}
// 俯视压扁的一圈桨叶；prof 为 [沿长度 0..1, 前缘宽, 后缘宽]
function rotor(n, L, prof, c, o = {}) {
  const sq = o.sq ?? .27, out = [];
  for (let i = 0; i < n; i++) {
    const a = (o.a0 ?? 12) * D2R + i * 2 * Math.PI / n, C = Math.cos(a), Z = Math.sin(a);
    const q = (t, w) => [C * L * t - Z * w, (Z * L * t + C * w) * sq - (o.lift ?? 8) * t];
    const d = spline([...prof.map(p => q(p[0], p[1])), ...prof.slice().reverse().map(p => q(p[0], -p[2]))]);
    const v = P(spline([q(.2, 0), q(.55, 2), q(.86, 0)], false), 'none', 3, o.vein || '#fff', 'stroke-opacity=".65"');
    out.push([Z, o.glass ? P(d, c, 4, INK, 'fill-opacity=".62"') + v : S(d, Array.isArray(c) ? c[i % c.length] : c, { t: 4, w: 4 }) + v]);
  }
  return out.sort((a, b) => a[0] - b[0]).map(x => x[1]).join('');
}
const starD = (r, n = 5, k = .5) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * k : r; d += (i ? 'L' : 'M') + f(Math.cos(a) * q) + ' ' + f(Math.sin(a) * q); } return d + 'Z'; };
const leafD = (L, w) => `M0 0C${f(L * .18)} ${-w} ${f(L * .65)} ${f(-w * 1.05)} ${L} 0C${f(L * .7)} ${f(w * .75)} ${f(L * .25)} ${f(w * .85)} 0 0Z`;
const glow = (x, y, r, c, a = .8) => { const i = 'w' + (++uid); return `<radialGradient id="${i}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${i})"/>`; };
const flame = (L, w, a, b) => glow(0, L * .4, L * .8, a, .35) + P(`M${-w} 0C${-w * 1.5} ${L * .4} ${-w * .3} ${L * .6} 0 ${L}C${w * .3} ${L * .6} ${w * 1.5} ${L * .4} ${w} 0Z`, a, 0) + P(`M${-w * .55} 0C${-w * .8} ${L * .3} ${-w * .1} ${L * .45} 0 ${L * .66}C${w * .1} ${L * .45} ${w * .8} ${L * .3} ${w * .55} 0Z`, b, 0);
const core = (r, c) => glow(0, 0, r * 2.4, c, .7) + E(0, 0, r, r, '#fff8e2') + E(0, 0, r * .66, r * .66, c, 3) + E(-r * .22, -r * .25, r * .2, r * .16, '#fff', 0);
// 表情：眼型、间距、虹膜色按角色区分；bold 为超级形态的坚定眼神
function face(o) {
  const { gap = 42, rx = 17, ry = 22, iris = '#3a7f76', w = 26, bold, cheek = '#ff9d84' } = o, i = 'e' + (++uid);
  const eye = x => `<clipPath id="${i}${x < 0 ? 'l' : 'r'}"><rect x="${x - 40}" y="${bold ? -ry * .62 : -60}" width="80" height="120" transform="rotate(${bold ? (x < 0 ? 9 : -9) : 0} ${x} 0)"/></clipPath><g clip-path="url(#${i}${x < 0 ? 'l' : 'r'})">` +
    E(x, 0, rx, ry, INK, 0) + E(x, ry * .3, rx * .72, ry * .58, iris, 0) + E(x, ry * .1, rx * .42, ry * .45, INK, 0) + E(x - rx * .3, -ry * .32, rx * .36, ry * .3, '#fff', 0) + E(x + rx * .36, ry * .42, rx * .17, ry * .15, '#fff', 0) + '</g>' +
    (bold ? P(`M${x - rx * 1.1} ${x < 0 ? -ry * .85 : -ry * .45}Q${x} ${-ry * .82} ${x + rx * 1.1} ${x < 0 ? -ry * .45 : -ry * .85}`, 'none', 6) : '');
  return eye(-gap) + eye(gap) + E(-gap - rx * 1.35, ry * 1.25, 13, 8, cheek, 0, 'opacity=".75"') + E(gap + rx * 1.35, ry * 1.25, 13, 8, cheek, 0, 'opacity=".75"') +
    G(P(`M${-w} 0Q0 ${bold ? 7 : 5} ${w} 0Q${w * .8} ${w} 0 ${w}Q${-w * .8} ${w} ${-w} 0Z`, '#7c2f3a', 4) + E(0, w * .74, w * .46, w * .2, '#ff8c7c', 0), 0, ry * .95, 0, bold ? .85 : 1);
}
const seam = (d, w = 3) => P(d, 'none', w, INK, 'stroke-opacity=".45"');
const bolt = (x, y, r = 5) => E(x, y, r, r, '#fff6dc', 3);

/* ───────── A 团团：茶壶 × 向日葵 ───────── */
INK = '#17564d';
const A = { mint: '#5fd3b5', cream: '#fff3d6', gold: '#ffb13b', leaf: '#6cbf4b', core: '#ff8a45' };
const petalD = (L, w) => `M0 0C${f(L * .2)} ${-w * .7} ${f(L * .5)} ${f(-w * 1.25)} ${f(L * .8)} ${-w}C${f(L * 1.05)} ${f(-w * .7)} ${f(L * 1.05)} ${f(w * .7)} ${f(L * .8)} ${w}C${f(L * .5)} ${f(w * 1.25)} ${f(L * .2)} ${f(w * .7)} 0 0Z`;
const petals = (n, L, w, c, r0 = 0) => Array.from({ length: n }, (_, i) => G(S(petalD(L, w), Array.isArray(c) ? c[i % c.length] : c, { t: 4, w: 4 }) + seam(`M${L * .3} 0L${L * .8} 0`), 0, 0, r0 + i * 360 / n)).join('');
const pot = (r, inner) => S(`M${-r * .42} ${-r * .88}C${-r * 1.25} ${-r * .75} ${-r * 1.28} ${r * .55} ${-r * .55} ${r * .86}Q0 ${r * 1.05} ${r * .55} ${r * .86}C${r * 1.28} ${r * .55} ${r * 1.25} ${-r * .75} ${r * .42} ${-r * .88}Q0 ${-r} ${-r * .42} ${-r * .88}Z`, A.mint, { t: 13, dash: '90 900', inner });
const aHandle = (x, y, k = 1) => G(P('M0 -38C62 -52 62 46 0 36', 'none', 27) + P('M0 -38C62 -52 62 46 0 36', 'none', 17, A.mint) + P('M6 -41C52 -48 52 0 46 10', 'none', 4, lite(A.mint, .55)), x, y, 0, k);
const aLid = S('M-52 6Q-46 -30 0 -32Q46 -30 52 6Q0 20 -52 6Z', A.gold, { t: 6 });
A.heli = () => {
  const spout = S('M-88 28C-150 26 -160 -36 -196 -62L-232 -40C-206 20 -180 92 -84 84Z', A.mint, { t: 9 }) + G(S(eD(0, 0, 26, 13), A.gold, { t: 4 }), -214, -52, -33);
  const tail = G(petals(5, 40, 13, [A.gold, '#ffd06a'], 10) + E(0, 0, 10, 10, A.core, 4), -178, 22);
  return E(0, 210, 160, 14, INK, 0, 'opacity=".12"') + aHandle(112, 10, 1.15) + spout + tail +
    M(cap(58, 118, 70, 166, 8, 8, A.gold)) + S('M-112 160H108Q134 158 140 136Q158 138 152 160Q142 186 108 186H-112Q-128 184 -128 173Q-128 162 -112 160Z', A.gold, { t: 6 }) +
    pot(132, E(16, 74, 104, 84, A.cream, 0) + seam('M-122 -46Q0 -84 122 -46')) + [-86, -50, 78].map(x => bolt(x, x < -80 ? -42 : -52 - (x === -50 ? 5 : 0))).join('') +
    G(face({ gap: 46, rx: 19, ry: 25 }), 16, 10) + G(aLid, 0, -112) + cap(0, -142, 0, -166, 10, 9, A.leaf) +
    G(rotor(5, 190, [[.06, 9, 9], [.4, 40, 34], [.75, 44, 38], [.95, 24, 20], [1, 4, 4]], [A.gold, '#ffc65c'], { a0: 20 }) + S(eD(0, -6, 25, 16), A.core, { t: 5 }), 0, -172);
};
function aHead(k, bold, crown) {
  return G((crown || '') + pot(118, E(0, 62, 96, 82, A.cream, 0)) + M(aHandle(100, 0, .72)) + G(aLid, 0, -100, 0, .95) + G(face({ gap: 42, rx: 19, ry: 25, bold }), 0, 4), 0, 0, 0, k);
}
const aBoot = (c = A.gold) => S('M-26 -30H24V4Q58 8 58 34Q58 42 48 42H-28Q-34 42 -34 34Q-34 0 -26 -30Z', c, { t: 7 }) + seam('M-32 26H56');
const aHand = S('M-20 -16Q-26 -34 -10 -36Q6 -40 18 -28Q34 -14 26 6Q18 26 -4 24Q-24 20 -22 2Q-38 4 -38 -8Q-34 -20 -20 -16Z', A.cream, { t: 6 });
A.robot = () => E(0, 246, 140, 13, INK, 0, 'opacity=".12"') +
  M(coil(38, 138, 46, 200, 13, A.gold, 4) + G(aBoot(), 44, 202)) +
  coil(-62, 56, -142, 110, 13, A.gold, 7) + G(aHand, -156, 122, -20) + coil(62, 56, 148, -4, 13, A.gold, 7) + G(aHand, 164, -26, 50, -1, 1) +
  S('M-62 34Q-84 128 -48 146Q0 162 48 146Q84 128 62 34Z', A.mint, { t: 9, inner: E(0, 108, 46, 50, A.cream, 0) }) + G(petals(6, 25, 9, A.gold) + E(0, 0, 9, 9, A.core, 3), 0, 104) + M(E(64, 54, 17, 17, A.gold)) +
  G(aHead(1, 0, G(petals(12, 172, 29, [A.gold, '#ffcb62'], 15), 0, -8)), 0, -82);
A.super = (n = 4) => {
  const lf = (x, y, r, L, w) => G(S(leafD(L, w), A.leaf, { t: 8, inner: P(`M0 0L${L} 0`, 'none', 5, '#e5ffc2') + [.3, .5, .7].map(t => seam(`M${L * t} 0l${-L * .1} ${-w}M${L * t} 0l${-L * .1} ${w}`, 4)).join('') + P(`M${L * .8} -60H${L + 20}V60H${L * .8}Q${L * .74} 0 ${L * .8} -60Z`, A.gold, 4) }), x, y, r);
  const wings = M(lf(38, 20, 24, 210, 33) + lf(40, 4, -8, 270, 40) + lf(40, -14, -38, 300, 44)) + M(E(52, 8, 22, 22, A.gold));
  return (n > 3 ? glow(0, -110, 250, '#ffe27a', .75) : '') + (n > 0 ? wings : '') + (n > 3 ? G(petals(16, 236, 26, ['#ffc64f', A.gold], 11.25), 0, -92, 0, .8) : '') +
    M((n > 2 ? G(flame(92, 19, '#ff9d3c', '#fff3b0'), 62, 246) : '') + cap(34, 122, 50, 172, 20, 18, A.mint) + (n > 2 ? cap(50, 176, 60, 218, 25, 33, A.gold) + G(S('M-26 20Q-34 -34 0 -54Q34 -34 26 20Q0 32 -26 20Z', A.mint, { t: 6 }) + G(S(leafD(44, 12), A.leaf, { t: 3, w: 4 }), 0, 8, -90), 56, 198, -6) : G(aBoot(), 54, 204, 0, .86))) +
    M(cap(76, 28, 122, 70, 17, 15, A.cream)) + M((n > 1 ? cap(122, 74, 148, 28, 21, 28, A.gold) : '') + G(aHand, 154, 0, 60, -.95, .95)) +
    S('M-74 14Q-66 96 -40 132Q0 152 40 132Q66 96 74 14Q0 -10 -74 14Z', A.mint, { t: 9 }) +
    (n > 1 ? S('M0 22L-82 2Q-92 58 -46 92L0 110L46 92Q92 58 82 2Z', A.gold, { t: 8, inner: seam('M-74 34L-28 50M74 34L28 50') }) + M(S('M54 28Q50 -22 92 -28Q134 -20 126 32Q92 54 54 28Z', A.mint, { t: 7, inner: P('M50 22Q92 44 132 24V50H50Z', A.gold, 4) }) + bolt(92, -4, 6)) + G(petals(10, 43, 10, ['#fff0b8', '#ffd467']) + core(23, A.core), 0, 60) : G(petals(6, 25, 9, A.gold) + E(0, 0, 9, 9, A.core, 3), 0, 84)) +
    G(aHead(.8, 1), 0, -92) +
    (n > 3 ? G(M(G(S(leafD(62, 15), A.leaf, { t: 4 }), 12, -8, -42)) + G(S(leafD(80, 17), A.leaf, { t: 4 }), 0, -4, -90) + S('M-62 -4Q0 -30 62 -4L50 20Q0 0 -50 20Z', A.gold, { t: 5 }) + E(0, -4, 12, 12, A.core, 4), 0, -158) : '');
};

/* ───────── B 浪浪：小鲸鱼 × 浪花 ───────── */
INK = '#173a6b';
const B = { blue: '#4a93e6', belly: '#eefaff', aqua: '#7fe3ee', coral: '#ff8f5e', pearl: '#55d6e8' };
const finD = (L, w) => `M0 ${-w * .5}C${L * .4} ${-w * 1.1} ${L * .85} ${-w * .5} ${L} ${w * .35}C${L * .7} ${w * .45} ${L * .35} ${w * .9} 0 ${w * .5}Z`;
const fluke = S('M-8 14C-20 -28 -66 -30 -92 -62C-62 -74 -20 -66 0 -34C20 -66 62 -74 92 -62C66 -30 20 -28 8 14Z', B.blue, { t: 7 });
const splash = k => G(S('M-11 18C-15 -14 -18 -28 -48 -36C-56 -12 -76 -20 -70 -42C-60 -68 -18 -64 0 -34C18 -64 60 -68 70 -42C76 -20 56 -12 48 -36C18 -28 15 -14 11 18Z', B.aqua, { t: 5 }) + E(-30, -76, 7, 10, B.aqua, 4) + E(28, -80, 6, 8, B.aqua, 4), 0, 0, 0, k);
B.heli = () => {
  const body = 'M-226 -58C-190 -20 -150 -66 -92 -96C-20 -134 104 -126 146 -46C178 22 140 112 40 124C-70 134 -132 70 -170 22C-190 0 -214 -14 -226 -58Z';
  return E(0, 210, 170, 14, INK, 0, 'opacity=".12"') + G(fluke, -222, -52, -28, .92) +
    M(cap(52, 112, 62, 160, 8, 8, B.blue)) + G(S('M-130 0Q-130 -24 -104 -24H110Q160 -22 172 -2Q150 24 110 24H-104Q-130 24 -130 0Z', B.coral, { t: 8, inner: P('M-140 6H190', 'none', 7, '#fff3e6') }), 0, 174) +
    S(body, B.blue, { t: 14, dash: '120 900', inner: P('M-180 40C-80 50 -20 22 60 34C120 40 150 26 190 0V160H-160Z', B.belly, 0) + [0, 1, 2].map(i => seam(`M${-104 + i * 26} ${72 + i * 14}Q${-30 + i * 12} ${92 + i * 11} ${40 + i * 6} ${84 + i * 13}`, 4)).join('') + E(-100, -52, 12, 8, B.aqua, 0) + E(-70, -72, 8, 6, B.aqua, 0) + E(-124, -28, 7, 5, B.aqua, 0) }) +
    G(face({ gap: 47, rx: 17, ry: 23, iris: '#2f7fc0', w: 27 }), 52, -10) + G(S(finD(96, 46), B.blue, { t: 7 }), -44, 44, 128) +
    G(S(eD(0, 0, 34, 14), B.coral, { t: 4 }), 4, -118, -3) + S('M-13 -118C-6 -138 -14 -150 -20 -164H26C18 -150 14 -138 21 -118Z', B.aqua, { t: 5 }) +
    G(rotor(4, 200, [[.05, 10, 10], [.35, 18, 30], [.7, 12, 48], [1, -22, 34]], [B.aqua, '#a8f0f4'], { a0: 24, lift: 14 }) + S(eD(0, -8, 24, 15), B.coral, { t: 5 }) + E(-86, -56, 6, 9, B.aqua, 4) + E(74, -62, 8, 11, B.aqua, 4), 3, -170);
};
function bHead(k, bold, crest) {
  return G((crest || '') + S('M0 -104C96 -108 152 -50 146 14C140 78 70 92 0 92C-70 92 -140 78 -146 14C-152 -50 -96 -108 0 -104Z', B.blue, { t: 13, dash: '90 900', inner: P('M-170 6C-120 -34 -50 -20 0 -44C50 -20 120 -34 170 6V120H-170Z', B.belly, 0) + M(E(64, -74, 10, 7, B.aqua, 0) + E(92, -56, 7, 5, B.aqua, 0)) }) + G(face({ gap: 66, rx: 18, ry: 24, iris: '#2f7fc0', w: 32, bold }), 0, 16), 0, 0, 0, k);
}
const bBoot = S('M-24 -26H24Q28 -4 52 8Q72 24 60 40H-34Q-50 40 -46 22Q-30 4 -24 -26Z', B.coral, { t: 7, inner: P('M-60 27H80', 'none', 6, '#fff3e6') });
B.robot = () => E(0, 246, 140, 13, INK, 0, 'opacity=".12"') + G(fluke, 92, 146, 62, .95) +
  M(cap(36, 148, 42, 188, 19, 17, B.blue) + G(bBoot, 46, 204)) +
  G(S(finD(132, 60), B.blue, { t: 8, inner: P('M96 -60H150V70H88Z', B.aqua, 4) }), -66, 38, 132) + G(S(finD(136, 60), B.blue, { t: 8, inner: P('M98 -60H150V70H90Z', B.aqua, 4) }), 64, 42, -34, 1, -1) +
  S('M-74 10Q-98 118 -58 152Q0 174 58 152Q98 118 74 10Z', B.blue, { t: 10, inner: E(0, 116, 60, 72, B.belly, 0) + [98, 116, 134].map(y => seam(`M-44 ${y}Q0 ${y + 13} 44 ${y}`, 4)).join('') }) +
  S('M-76 38Q0 82 76 38L72 62Q0 104 -72 62Z', B.coral, { t: 5 }) + G(E(0, 0, 17, 17, '#fff8ef') + E(-5, -5, 5, 4, '#fff', 0), 0, 80) +
  G(bHead(1), 0, -76) + G(splash(.95), 0, -188);
B.super = (n = 4) => {
  const manta = S('M20 -26C100 -110 210 -150 318 -236C322 -140 296 -78 236 -30C250 -26 262 -20 270 -8C220 22 186 24 158 34C160 48 158 58 150 68C100 62 60 56 20 44Z', B.blue, { t: 11, dash: '1 999', inner: P('M20 60C110 40 190 10 330 -130V120H20Z', B.aqua, 4) + P('M40 10C130 -30 220 -90 306 -214M50 30C110 20 170 0 226 -30', 'none', 5, '#d9fbff') + E(170, -76, 11, 11, B.belly, 0) + E(206, -108, 8, 8, B.belly, 0) + E(138, -46, 7, 7, B.belly, 0) });
  return (n > 3 ? glow(0, -40, 270, '#a5f3ff', .7) : '') + (n > 0 ? M(manta) + G(fluke, 0, 176, 180, .8) : '') +
    M((n > 2 ? G(flame(98, 20, '#57cfee', '#f2ffff'), 64, 244) : '') + cap(38, 118, 52, 170, 21, 18, B.blue) + (n > 2 ? cap(52, 172, 62, 218, 25, 32, B.coral) + G(S(finD(66, 32), B.aqua, { t: 5 }), 80, 206, -52) + G(S('M-24 22Q-30 -28 0 -48Q30 -28 24 22Z', B.blue, { t: 6 }), 57, 190, -6) : G(bBoot, 56, 204, 0, .84))) +
    M(cap(82, 26, 128, 64, 19, 17, B.belly) + (n > 1 ? G(S(finD(98, 34), B.aqua, { t: 6 }), 128, 72, 14) + cap(128, 68, 152, 24, 22, 28, B.blue) : '') + G(S(eD(0, 0, 25, 24), B.belly, { t: 6 }), 158, 0)) +
    S('M-82 6Q-74 96 -44 132Q0 152 44 132Q74 96 82 6Z', B.blue, { t: 9, inner: E(0, 112, 38, 60, B.belly, 0) }) +
    (n > 1 ? S('M0 12C-34 -6 -76 -8 -92 6C-96 56 -52 84 0 116C52 84 96 56 92 6C76 -8 34 -6 0 12Z', B.coral, { t: 8, inner: P('M-92 34Q-40 40 0 92Q40 40 92 34', 'none', 6, '#fff3e6') }) + M(S('M56 26C44 -22 86 -46 144 -50C136 -26 146 6 122 34Q88 46 56 26Z', B.blue, { t: 7, inner: P('M60 30Q100 12 146 -40V60H60Z', B.aqua, 4) })) + G(core(27, B.pearl), 0, 52) : S('M-80 30Q0 72 80 30L76 52Q0 94 -76 52Z', B.coral, { t: 5 })) +
    G(bHead(.8, 1, n > 3 ? M(G(S(finD(120, 44), B.aqua, { t: 6 }), 96, -66, -38)) : ''), 0, -84) +
    (n > 3 ? G(M(G(S(finD(78, 30), B.coral, { t: 5 }), 26, -2, -50)) + S('M-20 12C-26 -40 -14 -84 0 -112C14 -84 26 -40 20 12Z', B.coral, { t: 6 }) + S('M-66 8Q0 -26 66 8L54 28Q0 6 -54 28Z', '#ffd27a', { t: 5 }) + E(0, 6, 12, 12, B.pearl, 4), 0, -166) : G(splash(.6), 0, -178)) +
    (n > 3 ? M(E(232, 60, 9, 12, B.aqua, 4) + E(262, 26, 6, 8, B.aqua, 4) + E(196, 96, 6, 8, B.aqua, 4)) : '');
};

/* ───────── C 灯灯：小灯笼 × 萤火虫 ───────── */
INK = '#3b2f66';
const C = { gold: '#ffcf4d', indigo: '#5a57b0', glow: '#fff0a0', wing: '#c6f3ff', star: '#ff9f43' };
const bugWing = (L, w, pat) => P(leafD(L, w), C.wing, 5, INK, 'fill-opacity=".78"') + P(`M${L * .08} 0Q${L * .5} ${-w * .5} ${L * .86} -2M${L * .12} 3Q${L * .5} ${w * .3} ${L * .8} 4`, 'none', 3, '#fff') + (pat || '');
const lantern = (w, h, inner = '') => S(`M${-w * .55} ${-h}C${-w * 1.15} ${-h * .7} ${-w * 1.15} ${h * .7} ${-w * .55} ${h}H${w * .55}C${w * 1.15} ${h * .7} ${w * 1.15} ${-h * .7} ${w * .55} ${-h}Z`, C.gold, { t: 11, dash: '90 900', inner: glow(0, h * .1, w * 1.1, '#fffbe0', .95) + [.32, .68].map(k => seam(`M${-w * .55 * k * 1.3} ${-h}Q${-w * 1.35 * k} 0 ${-w * .55 * k * 1.3} ${h}M${w * .55 * k * 1.3} ${-h}Q${w * 1.35 * k} 0 ${w * .55 * k * 1.3} ${h}`, 3)).join('') + inner });
const roof = (w, k = 1) => S(`M${-w} 12Q${-w * .8} -4 ${-w * .55} -26Q0 -44 ${w * .55} -26Q${w * .8} -4 ${w} 12Q0 26 ${-w} 12Z`, C.indigo, { t: 6, inner: P(`M${-w} 4Q0 18 ${w} 4`, 'none', 5, C.gold) });
const moonD = 'M-128 0C-108 46 108 46 128 0C140 22 120 66 0 66C-120 66 -140 22 -128 0Z';
C.heli = () => E(0, 212, 150, 14, INK, 0, 'opacity=".12"') + glow(0, 0, 230, '#ffe680', .6) +
  P('M-84 -36C-150 -70 -206 -40 -206 14', 'none', 22) + P('M-84 -36C-150 -70 -206 -40 -206 14', 'none', 12, C.indigo) + G(glow(0, 0, 66, '#ffe680', .9) + S(starD(37, 5, .58), C.star, { t: 5 }), -206, 42, 12) +
  M(cap(50, 108, 60, 148, 8, 8, C.indigo)) + G(S(moonD, C.indigo, { t: 8, inner: P(starD(8), C.gold, 0, INK, 'transform="translate(-60 48)"') + P(starD(8), C.gold, 0, INK, 'transform="translate(60 48)"') + P(starD(11), C.gold, 0, INK, 'transform="translate(0 54)"') }), 0, 132) +
  lantern(126, 108) + G(face({ gap: 48, rx: 20, ry: 24, iris: '#8a63d2' }), 14, 2) + G(roof(82), 0, -106) + G(roof(74), 0, 110, 180, 1, .6) +
  cap(0, -140, 0, -168, 9, 8, C.star) + G(rotor(4, 196, [[.05, 7, 7], [.4, 26, 22], [.78, 46, 40], [1, 16, 12]], C.wing, { a0: 28, glass: 1, lift: 14 }) + S(eD(0, -8, 21, 14), C.star, { t: 5 }), 0, -172);
const antenna = M(P('M22 -96C30 -140 56 -150 76 -146', 'none', 12) + P('M22 -96C30 -140 56 -150 76 -146', 'none', 5, C.indigo) + glow(80, -146, 34, '#ffe680', .9) + E(80, -146, 13, 13, C.gold, 4));
function cHead(k, bold, crest) {
  return G((crest || '') + antenna + S('M0 -98C74 -98 108 -46 106 2C104 58 58 84 0 84C-58 84 -104 58 -106 2C-108 -46 -74 -98 0 -98Z', C.indigo, { t: 12, dash: '80 900', inner: P(starD(9), C.gold, 0, INK, 'transform="translate(-64 -52)"') + P(starD(6), C.gold, 0, INK, 'transform="translate(60 -62)"') }) +
    S('M-84 8C-84 -40 -48 -42 0 -30C48 -42 84 -40 84 8C84 56 40 70 0 70C-40 70 -84 56 -84 8Z', '#fff4c4', { t: 5 }) + G(face({ gap: 40, rx: 19, ry: 24, iris: '#8a63d2', w: 22, bold }), 0, 8), 0, 0, 0, k);
}
const cBoot = S('M-20 -24H20Q22 2 46 6Q66 0 64 -18Q88 10 60 34Q50 42 -26 42Q-36 42 -34 30Q-24 8 -20 -24Z', C.indigo, { t: 6, inner: P('M-50 30H90', 'none', 5, C.gold) });
const cHand = S(eD(0, 0, 22, 21), '#fff4c4', { t: 5 });
C.robot = () => E(0, 246, 130, 13, INK, 0, 'opacity=".12"') + glow(0, 90, 170, '#ffe680', .6) +
  M(G(bugWing(172, 34), 40, 40, 24) + G(bugWing(200, 40), 40, 30, -14)) +
  M(cap(30, 150, 36, 192, 13, 12, C.star) + G(cBoot, 40, 204)) +
  cap(-70, 52, -112, 104, 12, 12, C.star) + G(cHand, -120, 118) + cap(70, 52, 124, 6, 12, 12, C.star) +
  G(P('M0 0V34', 'none', 5) + glow(0, 58, 64, '#ffe680', .9) + G(lantern(26, 24), 0, 58), 138, 0) + G(cHand, 134, -8) +
  G(lantern(78, 62), 0, 92) + G(S(starD(26, 5, .56), C.star, { t: 4 }), 0, 94) + G(roof(66), 0, 34) + G(roof(58), 0, 154, 180, 1, .5) + G(cHead(1.04), 0, -74);
C.super = (n = 4) => {
  const dots = (a) => a.map(([x, y, r]) => E(x, y, r, r, C.gold, 3) + E(x, y, r * .45, r * .45, '#fff', 0)).join('');
  const up = S('M14 -10C40 -130 150 -238 292 -240C316 -190 290 -150 268 -128C276 -96 244 -60 214 -54C170 -8 90 14 14 20Z', C.indigo, { t: 10, dash: '1 999', inner: P('M20 6C70 -90 150 -180 262 -204C262 -140 180 -40 20 6Z', C.wing, 4) + P('M20 6C100 -60 180 -120 252 -196M20 6C90 -100 130 -140 200 -184', 'none', 3, '#fff') + dots([[200, -130, 21], [262, -168, 9], [234, -96, 9]]) });
  const low = S('M14 6C90 0 180 10 222 62C214 92 196 100 180 100C176 130 150 142 126 138C80 120 34 70 14 36Z', C.indigo, { t: 9, dash: '1 999', inner: P('M22 18C90 14 150 30 186 66C160 100 80 80 22 18Z', C.wing, 4) + dots([[136, 60, 15], [190, 82, 6], [142, 118, 6]]) });
  const halo = `<circle r="150" fill="none" stroke="${INK}" stroke-width="20"/><circle r="150" fill="none" stroke="${C.gold}" stroke-width="11"/>` + Array.from({ length: 8 }, (_, i) => { const a = (-90 + i * 45) * D2R; return G(S(i % 2 ? eD(0, 0, 11, 11) : starD(25, 4, .42), i % 2 ? C.wing : C.star, { t: 3, w: 4 }), Math.cos(a) * 150, Math.sin(a) * 150, a / D2R + 90); }).join('');
  return (n > 3 ? glow(0, -90, 280, '#ffe680', .8) : '') + (n > 0 ? M(low + up) : '') + (n > 3 ? G(halo, 0, -104) : '') +
    M((n > 2 ? G(flame(92, 16, '#ffd23f', '#fffde0'), 54, 246) : '') + cap(28, 122, 42, 174, 15, 13, C.star) + (n > 2 ? cap(42, 170, 52, 222, 20, 27, C.indigo) + G(S(starD(32, 4, .5), C.gold, { t: 5 }), 44, 172) : G(cBoot, 48, 204, 0, .84))) +
    M(cap(70, 24, 116, 66, 13, 12, C.star) + (n > 1 ? cap(116, 66, 140, 20, 17, 25, C.indigo) + G(P('M-26 -4Q0 10 26 -4', 'none', 6, C.gold), 138, 22, 28) : '') + G(cHand, 146, -4)) +
    G(lantern(70, 62), 0, 74) + G(roof(54), 0, 136, 180, 1, .5) +
    (n > 1 ? S('M0 24L-78 0C-94 34 -78 74 -44 92C-52 60 -30 44 0 44C30 44 52 60 44 92C78 74 94 34 78 0Z', C.indigo, { t: 7, inner: P('M-84 20Q-50 34 0 34Q50 34 84 20', 'none', 5, C.gold) }) + M(S('M48 20C52 -22 88 -40 118 -34C108 -18 116 -4 138 -2C132 30 82 48 48 20Z', C.indigo, { t: 6, inner: P('M46 14Q90 36 140 -2V50H46Z', C.gold, 4) })) + G(core(29, C.star) + P(starD(15), '#fff8d8', 0), 0, 78) : G(roof(60), 0, 18) + G(S(starD(23, 5, .56), C.star, { t: 4 }), 0, 78)) +
    G(cHead(.88, 1), 0, -88) + (n > 3 ? G(S('M-60 6C-40 -8 -26 -30 -34 -62C-12 -46 -6 -34 0 -16C6 -34 12 -46 34 -62C26 -30 40 -8 60 6Q0 26 -60 6Z', C.gold, { t: 5 }) + G(S(starD(19, 4, .45), C.star, { t: 3, w: 4 }), 0, 0), 0, -164) : '');
};

/* ───────── D 栗栗：橡果 × 枫叶翅果 ───────── */
INK = '#5a2a1c';
const D = { nut: '#d9814a', cream: '#ffe9c6', bark: '#8a5638', red: '#f0633a', gold: '#ffb932', leaf: '#7db554' };
const nutD = r => `M${-r} ${-r * .3}C${-r * 1.02} ${r * .4} ${-r * .5} ${r * .86} 0 ${r * 1.02}C${r * .5} ${r * .86} ${r * 1.02} ${r * .4} ${r} ${-r * .3}Q0 ${-r * .7} ${-r} ${-r * .3}Z`;
const cupD = (w, h) => `M${-w} 0C${-w * 1.04} ${-h * .8} ${-w * .4} ${-h} 0 ${-h}C${w * .4} ${-h} ${w * 1.04} ${-h * .8} ${w} 0Q${w * .92} 16 ${w * .74} 12Q${w * .6} 24 ${w * .4} 17Q${w * .2} 28 0 20Q${-w * .2} 28 ${-w * .4} 17Q${-w * .6} 24 ${-w * .74} 12Q${-w * .92} 16 ${-w} 0Z`;
const cup = (w, h) => { let s = ''; for (let r = 0; r < 4; r++) for (let i = -5; i < 5; i++) s += seam(`M${(i + (r % 2) / 2) * w * .27} ${-h * .8 + r * h * .28}q${w * .135} ${h * .24} ${w * .27} 0`, 3.5); return S(cupD(w, h), D.bark, { t: 9, inner: s, dash: '1 999' }); };
const curl = k => { const d = 'M0 0C-70 8 -120 -40 -106 -104C-92 -160 -14 -156 -10 -104C-8 -70 -52 -62 -58 -92'; return G(P(d, 'none', 58) + P(d, 'none', 47, D.nut) + P(d, 'none', 17, D.cream) + P('M-118 -76C-116 -138 -62 -164 -28 -146', 'none', 5, '#ffd6a8'), 0, 0, 0, k); };
const mapleD = 'M0 6L38 -34L34 -86L74 -66L98 -132L126 -98L190 -128L178 -70L262 -54L204 -14L236 34L160 24L142 66L104 30L60 48L48 18Z';
const maple = (c, k = 1) => G(S(mapleD, c, { t: 10, dash: '1 999', inner: P('M0 6L240 -46M60 -8L96 -112M112 -18L180 -112M74 -8L140 56M140 -24L216 26', 'none', 5, '#ffe3a0') }), 0, 0, 0, k);
const samara = (L, c) => S(`M0 -12C${L * .3} ${-L * .3} ${L * .8} ${-L * .36} ${L} ${-L * .1}C${L * .9} ${L * .1} ${L * .4} ${L * .1} 0 12Z`, c, { t: 6, inner: seam(`M10 0Q${L * .5} ${-L * .16} ${L * .92} ${-L * .1}M20 2Q${L * .5} ${-L * .04} ${L * .8} 0`, 3) });
D.heli = () => E(0, 212, 150, 14, INK, 0, 'opacity=".12"') + G(curl(1.05), -84, 66) + G(petals(3, 34, 12, [D.red, D.gold], 20) + E(0, 0, 9, 9, D.cream, 4), -146, -36) +
  M(cap(48, 98, 66, 158, 8, 8, D.bark)) + S('M-108 158H100L128 134Q142 132 142 146L118 180Q112 186 100 186H-108Q-126 186 -126 172Q-126 158 -108 158Z', D.bark, { t: 6 }) + G(S(leafD(44, 13), D.leaf, { t: 4, w: 4 }), 132, 138, -58) +
  S(nutD(128), D.nut, { t: 13, dash: '1 999', inner: E(14, 48, 100, 84, D.cream, 0) }) + G(face({ gap: 46, rx: 18, ry: 23, iris: '#4f8a3c' }), 14, 14) + G(cup(140, 96), 0, -42) +
  cap(0, -134, 0, -166, 10, 9, D.bark) + G(rotor(3, 206, [[.05, 11, 11], [.3, 20, 34], [.7, 16, 58], [1, -6, 34]], [D.red, D.gold, '#f98b3c'], { a0: 14, lift: 14 }) + S(eD(0, -8, 27, 17), D.leaf, { t: 5 }), 0, -172);
function dHead(k, bold, crest) {
  return G((crest || '') + S(nutD(112), D.nut, { t: 11, dash: '1 999', inner: E(0, 42, 92, 74, D.cream, 0) }) + G(face({ gap: 42, rx: 18, ry: 23, iris: '#4f8a3c', bold, w: 24 }), 0, 12) + G(cup(124, 84), 0, -36) + (bold ? '' : P('M0 -118Q2 -140 16 -148', 'none', 13, D.bark) + G(S(leafD(46, 15), D.leaf, { t: 4 }), 10, -140, -14)), 0, 0, 0, k);
}
const dBoot = S('M-30 -28H26Q30 0 56 8Q66 24 58 42H-36Q-44 10 -30 -28Z', D.red, { t: 7, inner: P('M-60 30H80', 'none', 6, D.cream) + P('M-40 -18H40', 'none', 8, D.cream) });
const dHand = S('M-24 -10Q-22 -32 4 -32Q32 -30 32 0Q30 28 2 28Q-22 28 -24 12Q-42 12 -42 -2Q-38 -14 -24 -10Z', D.red, { t: 6 });
D.robot = () => E(0, 246, 140, 13, INK, 0, 'opacity=".12"') + G(curl(1.08), 40, 160, 0, -1, 1) +
  M(cap(38, 148, 44, 190, 20, 18, D.nut) + G(dBoot, 48, 204)) +
  cap(-68, 54, -122, 96, 17, 15, D.nut) + G(dHand, -138, 110, -16, 1.05) + cap(68, 54, 128, 10, 17, 15, D.nut) + G(dHand, 142, -12, 40, -1.05, 1.05) +
  S('M-72 22Q-94 118 -54 150Q0 172 54 150Q94 118 72 22Z', D.nut, { t: 9, inner: E(0, 118, 54, 66, D.cream, 0) }) +
  S('M-74 34Q0 74 74 34L70 58Q0 98 -70 58Z', D.leaf, { t: 5 }) + G(S(leafD(60, 16), D.leaf, { t: 4 }), 20, 74, 66) + E(14, 74, 12, 12, D.gold, 4) + G(dHead(1.05), 0, -66);
D.super = (n = 4) => {
  const w1 = M(G(maple(D.gold, .95), 30, 36, 24) + G(maple(D.red, 1.22), 26, 6, -26));
  return (n > 3 ? glow(0, -60, 280, '#ffd982', .8) : '') + (n > 0 ? w1 : '') +
    M((n > 2 ? G(flame(96, 20, '#ff7a35', '#ffe79a'), 64, 246) : '') + cap(38, 118, 52, 170, 21, 19, D.nut) + (n > 2 ? cap(52, 172, 62, 218, 26, 34, D.red) + G(cup(38, 38), 54, 176, -8) + G(samara(66, D.gold), 84, 212, -50) : G(dBoot, 54, 204, 0, .84))) +
    M(cap(80, 26, 126, 66, 18, 16, D.nut) + (n > 1 ? cap(126, 70, 150, 26, 21, 29, D.bark) + P('M130 36Q152 50 174 42', 'none', 6, D.gold) : '') + G(dHand, 156, -4, 50, -.95, .95)) +
    S('M-78 10Q-72 96 -44 132Q0 152 44 132Q72 96 78 10Z', D.nut, { t: 9, inner: E(0, 116, 36, 50, D.cream, 0) }) +
    (n > 1 ? S('M0 14L-46 -6L-92 4L-82 36L-94 62L-52 70L-34 100L0 116L34 100L52 70L94 62L82 36L92 4L46 -6Z', D.red, { t: 8, inner: P('M0 112V60M0 60L-80 14M0 60L80 14M0 72L-52 66M0 72L52 66', 'none', 5, '#ffd27c') }) + M(G(samara(112, D.gold), 88, -2, -34) + G(cup(47, 48), 94, 22, 12)) + G(core(26, '#ff7a35') + G(S(leafD(26, 8), '#ffe9b0', { t: 2, w: 3 }), 0, 12, -90), 0, 56) : S('M-78 26Q0 64 78 26L74 50Q0 90 -74 50Z', D.leaf, { t: 5 })) +
    G(dHead(.82, 1), 0, -84) +
    (n > 3 ? G(M(P('M30 0C44 -40 78 -50 92 -92M62 -40C84 -42 98 -40 116 -54', 'none', 22) + P('M30 0C44 -40 78 -50 92 -92M62 -40C84 -42 98 -40 116 -54', 'none', 12, D.gold) + G(S(leafD(32, 10), D.leaf, { t: 3, w: 4 }), 92, -90, -70) + G(S(leafD(30, 10), D.red, { t: 3, w: 4 }), 114, -54, -25)) + S('M-74 14Q0 -22 74 14L60 36Q0 8 -60 36Z', D.gold, { t: 5 }) + G(S(leafD(58, 17), D.red, { t: 4 }), 0, 12, -90), 0, -142) : '');
};

const SETS = [
  { id: 'A', name: '团团', sub: '茶壶 × 向日葵', sup: '太阳花飞甲', ink: '#17564d', bg: ['#e9fbf3', '#fff8e0'], art: A, pal: [A.mint, A.gold, A.cream, A.leaf, A.core], mood: '热心、爱笑。现有主角的精修版，孩子不用重新认识它。',
    map: [['花瓣桨叶', '脑后的花冠', '十六瓣日轮'], ['壶把手', '一对圆耳朵', '头盔侧环'], ['橙色滑橇', '短靴子', '喷射战靴'], ['壶盖里的叶片', '收在背后', '六片叶翼']], steps: ['背后弹出六片叶翼', '太阳胸甲合拢', '喷射战靴点火', '日轮花冠绽放'] },
  { id: 'B', name: '浪浪', sub: '小鲸鱼 × 浪花', sup: '潮汐飞甲', ink: '#173a6b', bg: ['#e4f4ff', '#fff3ea'], art: B, pal: [B.blue, B.aqua, B.belly, B.coral, '#ffd27a'], mood: '憨厚、胆子大，一高兴就喷水花。圆滚滚的轮廓最软萌。',
    map: [['水柱和浪花桨叶', '头顶小喷泉', '三叉珊瑚冠'], ['鲸鱼尾巴', '身后的小尾巴', '下方平衡尾翼'], ['珊瑚色浮筒', '浮筒靴', '水流喷射靴'], ['两侧胸鳍', '挥动的手臂', '前臂鳍刃与大蝠翼']], steps: ['胸鳍展成大翼', '珍珠胸甲合拢', '浮筒变成喷水靴', '水花变成珊瑚冠'] },
  { id: 'C', name: '灯灯', sub: '小灯笼 × 萤火虫', sup: '星月飞甲', ink: '#3b2f66', bg: ['#e8e6ff', '#fff6d2'], art: C, pal: [C.gold, C.indigo, C.wing, C.star, '#fff4c4'], mood: '安静、好奇，肚子会发光。夜航最漂亮，适合睡前玩。',
    map: [['四片萤火翅', '背后的薄翅', '四片星纹蝶翼'], ['灯笼机身', '发光的肚子', '星星核心'], ['月牙滑橇', '翘头月牙鞋', '星光战靴'], ['尾巴上的星灯', '手里的小提灯', '脑后的星环']], steps: ['薄翅长成星纹蝶翼', '月牙胸甲扣上', '星光战靴点亮', '星环在脑后升起'] },
  { id: 'D', name: '栗栗', sub: '橡果 × 枫叶翅果', sup: '枫火飞甲', ink: '#5a2a1c', bg: ['#fff1de', '#eef7dc'], art: D, pal: [D.nut, D.red, D.gold, D.bark, D.leaf], mood: '机灵、跑得快，尾巴卷卷的。暖色最醒目，动作感最强。',
    map: [['翅果桨叶', '收进橡果帽', '肩部翅果翼'], ['橡果壳顶', '橡果帽', '头盔、护肩和护膝'], ['树枝滑橇', '小红靴', '枫火喷射靴'], ['卷卷尾巴', '身后的大尾巴', '展开成枫叶翼']], steps: ['尾巴散成枫叶翼', '枫叶胸甲合拢', '护膝喷射靴就位', '长出金枝鹿角冠'] },
];
function draw(set, form, n) { INK = set.ink; return set.art[form](n); }
