// 飞行器引擎：登记角色、画飞行器 / 机器人 / 超级形态、头像、机械臂和场地道具
// 每个角色在 js/heroes/<id>.js 里登记，加新角色见 docs/extend/hero.md；一位角色可以有多种形态，见下面“形态”一节
// 机身零件用 SVG 描述，首次使用时画进离屏画布；桨叶、表情、火焰实时绘制
(function () {
  'use strict';
  const CP = window.CP = window.CP || {};
  const TAU = Math.PI * 2;
  let bare = false; // 为真时不画静态风扇，改由实时转动的风扇代替

  // ───────── SVG 绘图工具 ─────────
  let uid = 0, INK = '#17564d', swap = null, pat = null; // swap：派生角色的换色表；pat：正在画的花纹，印在主色的面板上
  const tone = c => swap && swap[c] || c;
  const f = n => Math.round(n * 10) / 10, D2R = Math.PI / 180;
  const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const lite = (c, k) => mix(c, '#ffffff', k), dark = (c, k) => mix(c, INK, k);
  const G = (s, x = 0, y = 0, r = 0, k = 1, ky = k) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${k} ${ky})">${s}</g>`;
  const M = s => s + `<g transform="scale(-1 1)">${s}</g>`;
  const P = (d, fill = 'none', w = 5, ink = INK, extra = '') => `<path d="${d}" fill="${tone(fill)}" stroke="${w ? ink : 'none'}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
  const E = (x, y, rx, ry, fill, w = 5, extra = '') => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${tone(fill)}" stroke="${w ? INK : 'none'}" stroke-width="${w}" ${extra}/>`;
  const eD = (x, y, rx, ry) => `M${f(x - rx)} ${f(y)}A${rx} ${ry} 0 1 1 ${f(x + rx)} ${f(y)}A${rx} ${ry} 0 1 1 ${f(x - rx)} ${f(y)}Z`;
  // 有体积的部件：暗部 + 主色渐变 + 高光边 + 描边；inner 会被裁在形状内
  function S(d, c, o = {}) {
    c = tone(c);
    const i = 's' + (++uid), t = o.t ?? 9, w = (o.w ?? 5) * .78, rim = Math.max(3, t * .7);
    const deco = pat && c === pat.on ? `<pattern id="${i}p" patternUnits="userSpaceOnUse" width="${pat.w}" height="${pat.h || pat.w}" patternTransform="rotate(${pat.rot || 0})">${pat.tile(pat.color)}</pattern><rect x="-450" y="-450" width="900" height="900" fill="url(#${i}p)"/>` : ''; // 花纹压在主色上、条纹和描边下面
    return `<clipPath id="${i}"><path d="${d}"/></clipPath><linearGradient id="${i}g" x1=".1" y1="0" x2=".32" y2="1"><stop offset="0" stop-color="${lite(c, .52)}"/><stop offset=".22" stop-color="${lite(c, .2)}"/><stop offset=".55" stop-color="${c}"/><stop offset=".86" stop-color="${dark(c, .13)}"/><stop offset="1" stop-color="${dark(c, .2)}"/></linearGradient>
    <linearGradient id="${i}r" x1="0" y1="0" x2=".3" y2="1"><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#d9f1ff" stop-opacity=".55"/></linearGradient>
    <g clip-path="url(#${i})"><path d="${d}" fill="${dark(c, .36)}"/><path d="${d}" fill="${dark(c, .2)}" transform="translate(${f(-t * .3)} ${f(-t * .45)})"/><path d="${d}" fill="url(#${i}g)" transform="translate(${f(-t * .7)} ${-t})"/>${deco}${o.inner || ''}
    <path d="${d}" fill="none" stroke="${dark(c, .5)}" stroke-opacity=".16" stroke-width="${f(rim * 2.6)}"/><path d="${d}" fill="none" stroke="url(#${i}r)" stroke-width="${f(w + rim)}"/>
    <path d="${d}" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="${f(t * .9)}" transform="translate(${f(t * .6)} ${f(t * .75)})" stroke-dasharray="${o.dash || '96 900'}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="${f(Math.max(1.6, t * .26))}" transform="translate(${f(t * .55)} ${f(t * .7)})" stroke-dasharray="${o.dash || '70 900'}" stroke-linecap="round"/></g>` + P(d, 'none', w);
  }
  function cap(x1, y1, x2, y2, r1, r2, c, o) {                       // 上下粗细不同的胶囊
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a);
    return S(`M${f(x1 + nx * r1)} ${f(y1 + ny * r1)}A${r1} ${r1} 0 0 1 ${f(x1 - nx * r1)} ${f(y1 - ny * r1)}L${f(x2 - nx * r2)} ${f(y2 - ny * r2)}A${r2} ${r2} 0 0 1 ${f(x2 + nx * r2)} ${f(y2 + ny * r2)}Z`, c, { t: 6, ...o });
  }
  const glow = (x, y, r, c, a = .8) => { const i = 'w' + (++uid); c = tone(c); return `<radialGradient id="${i}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${i})"/>`; };
  const core = (r, c) => glow(0, 0, r * 2.4, c, .7) + E(0, 0, r, r, '#fff8e2') + E(0, 0, r * .66, r * .66, c, 3) + E(-r * .22, -r * .25, r * .2, r * .16, '#fff', 0);
  // 面板缝：一道暗线，旁边压一道亮边，看起来是凹下去的
  const seam = (d, w = 3) => P(d, 'none', w * .7, '#ffffff', 'stroke-opacity=".5" transform="translate(1.4 1.6)"') + P(d, 'none', w * .72, INK, 'stroke-opacity=".5"');
  // 一排铆钉：从 a 到 b，n 颗
  const rivets = (x1, y1, x2, y2, n) => Array.from({ length: n }, (_, i) => { const k = n > 1 ? i / (n - 1) : 0, x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k; return E(x + .5, y + .8, 2.5, 2.5, '#ffffff', 0, 'opacity=".7"') + E(x, y, 2, 2, INK, 0, 'opacity=".5"'); }).join('');
  // 散热格栅
  const vent = (x, y, w, h, n = 3) => P(box(x, y, w, h, 4), dark(ST, .62), 2.4) + Array.from({ length: n }, (_, i) => P(`M${x + 4} ${f(y + h * (i + .75) / (n + .5))}H${x + w - 4}`, 'none', 2, lite(ST, .3), 'stroke-opacity=".85"')).join('');

  // ───────── 零件 ─────────
  function R(p, r = 10) {                                            // 圆角多边形
    let d = ''; const n = p.length;
    p.forEach((b, i) => { const a = p[(i + n - 1) % n], c = p[(i + 1) % n], q = b[2] ?? r;
      const go = t => { const l = Math.hypot(t[0] - b[0], t[1] - b[1]), k = Math.min(q, l / 2) / l; return f(b[0] + (t[0] - b[0]) * k) + ' ' + f(b[1] + (t[1] - b[1]) * k); };
      d += (i ? 'L' : 'M') + go(a) + `Q${f(b[0])} ${f(b[1])} ${go(c)}`; });
    return d + 'Z';
  }
  const box = (x, y, w, h, r) => R([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r);
  const ST = '#b8c5d1', GL = '#26405f';
  // 玻璃里映着的天光：上面亮蓝，往下变深，底边泛一点亮
  const sheen = c => { const i = 'h' + (++uid); return `<linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0f2" stop-opacity=".5"/><stop offset=".42" stop-color="#8fd0f2" stop-opacity=".1"/><stop offset=".5" stop-color="${dark(tone(c), .35)}" stop-opacity=".28"/><stop offset="1" stop-color="#9fe0ff" stop-opacity=".16"/></linearGradient><rect x="-300" y="-130" width="600" height="260" fill="url(#${i})"/>`; };
  const glass = (d, inner = '', c = GL) => S(d, c, { t: 5, dash: '60 900', inner: sheen(c) + P('M-300 260L40 -260H86L-254 260ZM-230 260L110 -260H124L-216 260Z', '#fff', 0, INK, 'opacity=".13"') + inner });
  const mast = (x, y, h) => cap(x, y, x, y - h, 9, 7, ST) + P(`M${x - 18} ${y - h * .35}H${x + 18}`, 'none', 7) + P(`M${x - 14} ${y - h * .35}L${x - 12} ${y - h}M${x + 14} ${y - h * .35}L${x + 12} ${y - h}`, 'none', 4);
  const prop = (n, L, c, a0 = 20) => bare ? '' : E(0, 0, L, L, c, 0, 'opacity=".16"') + Array.from({ length: n }, (_, i) => G(S(box(0, -6, L, 12, 5), c, { t: 3, w: 4 }), 0, 0, a0 + i * 360 / n)).join('') + E(0, 0, 9, 9, ST, 4);
  const wheel = (x, y, r) => E(x, y, r, r, '#39465b', 4) + `<circle cx="${x}" cy="${y}" r="${f(r * .8)}" fill="none" stroke="#6b7a93" stroke-width="${f(r * .1)}"/><path d="M${f(x - r * .66)} ${f(y - r * .5)}A${f(r * .84)} ${f(r * .84)} 0 0 1 ${f(x + r * .3)} ${f(y - r * .78)}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="${f(r * .12)}" stroke-linecap="round"/>` + E(x, y, r * .5, r * .5, ST, 3) + E(x - r * .08, y - r * .1, r * .32, r * .3, lite(ST, .5), 0) +
    [0, 72, 144, 216, 288].map(a => E(x + Math.cos(a * D2R) * r * .32, y + Math.sin(a * D2R) * r * .32, r * .06, r * .06, INK, 0, 'opacity=".6"')).join('') + E(x, y, r * .13, r * .13, dark(ST, .35), 0);
  const ring = (r, w, c) => `<circle r="${r}" fill="none" stroke="${INK}" stroke-width="${w + 9}"/><circle r="${r}" fill="none" stroke="${tone(c)}" stroke-width="${w}"/><circle r="${r + w * .22}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3"/>`;
  const wingBlade = (L, w, c, tip) => S(R([[0, -w * .45], [L * .3, -w], [L * .92, -w * .8], [L, w * .3], [L * .3, w * .75], [0, w * .45]], 9), c, { t: 7, inner: P(`M${L * .8} -90H${L + 20}V90H${L * .74}Z`, tip, 4) + seam(`M${L * .1} 0H${L * .74}M${L * .34} ${-w}V${w}`, 4) });
  const truss = (x1, y1, x2, y2, h1, h2, n, c) => { let z = ''; for (let i = 0; i <= n; i++) { const k = i / n, x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k, h = (h1 + (h2 - h1) * k) * (i % 2 ? 1 : -1); z += (i ? 'L' : 'M') + f(x) + ' ' + f(y + h); } const d = z + `M${x1} ${y1 - h1}L${x2} ${y2 - h2}M${x1} ${y1 + h1}L${x2} ${y2 + h2}`; return P(d, 'none', 14) + P(d, 'none', 6, c); };
  const bolts = a => a.map(([x, y]) => E(x, y, 4, 4, '#fff', 3)).join('');

  const fist = c => G(S(box(-19, 0, 38, 34, 11), c, { t: 5 }) + seam('M-7 14V32M6 14V32') + S(box(-27, 4, 16, 22, 7), c, { t: 3, w: 4 }), 0, 62);

  // ───────── 角色表 ─────────
  // face：[x,y,眼距,大小]；rotor：[x,y,叶数,长,宽,转向]；fans：超级形态的风扇 [x,y,半径,叶数]；hat：[x,y,角度,大小]
  // gear：中心到起落架底的距离；main：配音放在 voices.js 里、随游戏一起加载的默认主角
  const HEROES = {}, IDS = [], LOOKS = {}; // LOOKS[角色][形态]：合成好的外观
  // 在 base 的机身上改：part 只换写了的零件，def.swap 里的颜色连桨叶、尾桨一起换
  function derive(h, base, def) {
    const c = v => def.swap && def.swap[v] || v;
    h.part = { ...base.part, main: c(base.part.main), sec: c(base.part.sec), light: c(base.part.light), ...def.part };
    for (const k of ['color', 'blade', 'blade2', 'tip', 'fan']) if (!def[k] && base[k]) h[k] = c(base[k]);
    if (base.tail && !def.tail) h.tail = [...base.tail.slice(0, 4), c(base.tail[4])];
  }
  // 登记角色。def.like 借用已有角色的机身，def.swap 换颜色 { 原色: 新色 }，def.part 只写要改的零件，def.forms 登记形态
  function add(id, def) {
    const base = HEROES[def.like] || {};
    if (def.like && !HEROES[def.like]) throw new Error('角色 ' + id + ' 借用的 ' + def.like + ' 还没登记');
    const h = { gear: 100, bump: 1, speed: 2.6, ...base, main: false, flair: null, lines: {}, voice: null, ...def, id };
    delete h.forms; // 形态只存在 LOOKS 里；借用机身时不继承对方的形态，各人的形态各自登记
    h.swap = { ...base.swap, ...def.swap };
    if (def.like) derive(h, base, def);
    if (!HEROES[id]) IDS.push(id);
    HEROES[id] = h; LOOKS[id] = Object.create(null); TEX.set(h, { tex: {} });
    CP.audio.addVoice(id, h.voice, !h.main); // 没写声线就用默认的系统语音参数
    for (const k in def.forms) form(id, k, def.forms[k]);
  }
  const known = id => HEROES[id] ? id : IDS[0]; // 不认识的一律用第一位

  // ───────── 形态 ─────────
  // 形态 = 角色本体改一部分，没写的都跟本体一样。登记时就合成好，之后每次取到的是同一个对象
  // name 是形态名，存成 label，也是超级形态的默认名字；写 null 表示去掉本体的这一项（如 tail、fans、under）
  function form(id, key, def) {
    if (!IDS.includes(id)) throw new Error('形态 ' + key + ' 要加给角色 ' + id + '，但这个角色还没登记');
    if (key === 'base') throw new Error('角色 ' + id + ' 的形态不能叫 base，它指本体');
    if (!/^[a-z][a-z0-9]*$/.test(key)) throw new Error('角色 ' + id + ' 的形态 id “' + key + '” 只能用小写字母和数字，并以字母开头');
    const base = HEROES[id], h = { ...base, ...def, id, key, name: base.name, label: def.name || key, sup: def.sup || def.name || base.sup, main: base.main, voice: base.voice };
    derive(h, base, def);
    for (const k of ['tail', 'blade2']) if (def[k] === null) h[k] = null;
    h.part.fine = { ...base.part.fine, ...(def.part && def.part.fine) };
    h.lines = { ...base.lines, ...def.lines };
    h.swap = { ...def.swap }; // 叠加：本体换过的颜色，再按形态的表换一次
    for (const k in base.swap) if (!h.swap[k]) h.swap[k] = h.swap[base.swap[k]] || base.swap[k];
    LOOKS[id][key] = h; TEX.set(h, { tex: {}, base, own: changed(h, base) });
  }
  const forms = id => ['base', ...Object.keys(LOOKS[known(id)])];
  const look = (id, key) => { id = known(id); return key && LOOKS[id][key] || HEROES[id]; };
  // 现在该用的样子：key 是任务或场景指定的形态；没指定，或这位角色没有它，就用孩子在机库里选的
  const now = (id, key) => { id = known(id); return key === 'base' ? HEROES[id] : LOOKS[id][key] || look(id, ((CP.save || {}).form || {})[id]); };

  const K = 0.56, PX = 1.5, HI = 2.6; // 设计稿尺寸 → 游戏尺寸；贴图平时和放大显示时的像素密度

  // ───────── 分层贴图 ─────────
  // 每层：[内容, 取景框 x, y, 宽, 高]
  // 关节：外圈、内圈、中心螺栓
  const joint = (x, y, r) => E(x, y, r, r, ST, 3.4) + E(x - r * .1, y - r * .12, r * .62, r * .62, lite(ST, .45), 2) + E(x, y, r * .22, r * .22, dark(ST, .45), 0);
  // 大腿：两道箍和一根液压杆
  const thigh = o => cap(o.lx - 10, 62, o.lx, 122, 19, 17, ST) + seam(`M${o.lx - 27} 80L${o.lx + 9} 76M${o.lx - 25} 90L${o.lx + 11} 86`) + P(`M${o.lx + 1} 82L${o.lx + 5} 112`, 'none', 7) + P(`M${o.lx + 1} 82L${o.lx + 5} 112`, 'none', 3.6, lite(ST, .6));
  const fine = (o, name) => o.fine && o.fine[name] ? o.fine[name]() : ''; // 各角色自己的细节：铆钉、面板缝、格栅
  const arm1 = (o, s) => cap(0, 0, 0, 58, 15, 13, ST) + seam('M-14 38H14M-13 46H13') + joint(0, 60, 13) + o.shoulder(s);
  const LAYERS = {
    heli: o => [o.heli() + fine(o, 'heli'), -290, -225, 580, 440],
    legs: o => [o.legs ? o.legs() : '', -290, -40, 580, 255], // 原装起落架：单独一层的机型，装上浮筒这类“换掉原装”的零件时可以收起来
    back: o => [o.back(), -230, -290, 460, 420],
    wings: o => { bare = true; const s = o.wings(!!o.isLate); bare = false; return [s, -350, -300, 700, 440]; },
    wingsTop: o => { bare = true; const s = o.wings(true); bare = false; return [s, -350, -300, 700, 440]; },
    leg0: o => [thigh(o) + G(o.shin(false), o.lx + 4, 122), 0, 36, 150, 224],
    leg1: o => [thigh(o) + G(o.shin(true), o.lx + 4, 122, -5), 0, 36, 170, 224],
    upper0: o => [arm1(o, 0), -60, -70, 130, 156],
    upper1: o => [arm1(o, 1), -70, -90, 180, 180],
    fore0: o => [o.fist(1) + o.fore(0), -56, -24, 112, 138],
    fore1: o => [o.fist(1) + o.fore(1), -60, -90, 140, 204],
    hips: o => [S(R([[-46, 30], [46, 30], [38, 72], [16, 92], [-16, 92], [-38, 72]], 9), o.sec, { t: 6 }) + seam('M-30 50H30') + rivets(-24, 41, 24, 41, 4) + E(0, 68, 6.5, 6.5, ST, 2.6) + P('M-3.6 68H3.6', 'none', 2.2), -60, 20, 120, 84],
    chest0: o => [cap(0, -92, 0, -112, 17, 15, ST) + o.chest(false) + fine(o, 'chest'), -125, -140, 250, 200],
    chest1: o => [cap(0, -92, 0, -112, 17, 15, ST) + o.chest(true), -125, -140, 250, 210],
    head0: o => [o.head(false, false), -110, -125, 220, 200],
    head1: o => [o.head(true, true), -140, -180, 280, 260]
  };
  // 每个零件 / 字段影响哪些图层；形态只重画改到的，其余直接用本体那张
  // 空的表示只用在实时绘制里；表里没有的（main、自己加的字段）说不准谁在用，全部重画
  const DEPS = {
    heli: ['heli'], legs: ['legs'], back: ['back'], wings: ['wings', 'wingsTop'], isLate: ['wings'], shin: ['leg0', 'leg1'], lx: ['leg0', 'leg1'],
    shoulder: ['upper0', 'upper1'], fist: ['fore0', 'fore1'], fore: ['fore0', 'fore1'], sec: ['hips'], chest: ['chest0', 'chest1'], head: ['head0', 'head1'],
    sx: [], sy: [], fire: [], light: []
  };
  const FINE = { heli: ['heli'], chest: ['chest0'] }; // part.fine 里的细节
  function changed(h, base) {
    const all = Object.keys(LAYERS), own = new Set(), p = h.part, q = base.part, fp = p.fine, fq = q.fine || {};
    if (h.ink !== base.ink || Object.keys(h.swap).some(k => h.swap[k] !== ((base.swap || {})[k] || k))) return new Set(all); // 描边色或换色变了
    for (const k in p) if (k !== 'fine' && p[k] !== q[k]) for (const n of DEPS[k] || all) own.add(n);
    for (const k in fp) if (fp[k] !== fq[k]) for (const n of FINE[k] || []) own.add(n);
    return own;
  }
  // h 是角色本体或某个形态；贴图跟着外观走
  const TEX = new WeakMap(); // 外观 → { tex: 贴图, base: 本体, own: 形态要自己画的图层 }
  // d：叮当工厂的零件，画自己那一层（name 是 '零件 id/under' 或 '零件 id/over'）；零件的样子按当时的外观画，不借本体的
  function layer(h, name, d) {
    let t = TEX.get(h);
    if (!d && t.own && !t.own.has(name)) { h = t.base; t = TEX.get(h); }
    if (t.tex[name]) return t.tex[name];
    const l = t.tex[name] = { look: h, name, d, img: null, hi: null, wait: false, used: 0 };
    const [, x, y, w, high] = source(l);
    Object.assign(l, { x, y, w, h: high });
    raster(l, PX, c => { l.img = c; });
    return l;
  }
  function source(l) { const h = l.look; INK = h.ink; swap = h.swap; pat = h.pat ? { ...h.pat, on: tone(h.part.main) } : null; const z = l.d ? [l.d(h), ...l.d.box] : LAYERS[l.name](h.part); pat = null; return z; }
  function raster(l, px, done) {
    const [svg, x, y, w, h] = source(l), im = new Image(), pw = Math.round(w * px), ph = Math.round(h * px);
    im.onload = () => {
      if (l.dead) return; // 等图的时候这套涂装已经换掉了
      const c = document.createElement('canvas'); c.width = pw; c.height = ph;
      c.getContext('2d').drawImage(im, 0, 0, pw, ph); done(c); // 之后只画位图，保证流畅
    };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="${x} ${y} ${w} ${h}">${svg}</svg>`);
  }
  // 放大显示时才另做一份高清贴图，总共不超过 1400 万像素（约 56 MB），太久没用的先丢掉
  const sharp = [];
  function sharpen(l) {
    l.wait = true;
    raster(l, HI, c => {
      l.hi = c; l.wait = false; sharp.push(l);
      let sum = sharp.reduce((n, q) => n + q.hi.width * q.hi.height, 0);
      sharp.sort((a, b) => a.used - b.used);
      while (sum > 14e6 && sharp.length > 1) { const q = sharp.shift(); sum -= q.hi.width * q.hi.height; q.hi = null; q.rest = CP.time + 4; }
    });
  }
  const put = (c, h, name, d) => {
    let l = layer(h, name, d);
    if (!l.img) { const t = TEX.get(h); if (!t.plain) return; l = layer(t.plain, name, d); if (!l.img) return; } // 新涂装还没画好：先用没涂的那张，不闪
    const m = c.getTransform(), big = Math.hypot(m.a, m.b) > PX * 1.04;
    if (big) { l.used = CP.time; if (!l.hi && !l.wait && !(l.rest > CP.time)) sharpen(l); }
    c.drawImage(big && l.hi || l.img, l.x, l.y, l.w, l.h);
  };
  const ready = id => !!layer(now(id), 'heli').img; // 直升机贴图画好了没有
  function warm(id, key) { const h = now(id, key); for (const n in LAYERS) if (n !== 'legs' || h.part.legs) layer(h, n); for (const d of worn(id)) for (const w of ['under', 'over']) { const a = art(h, d, w); if (a) layer(h, d.id + '/' + w, a); } } // 只预热没涂装的那一套；换了涂装的用到哪层画哪层，没画好先用这一套顶着 // 预热：提前画好贴图

  // ───────── 叮当工厂：涂装、花纹、零件、贴花 ─────────
  // 都是登记式的：CP.hero.pattern / part / decal(id, def)。def.from = { id: 岛或任务, n: 第几次完成 } 写明从哪儿得到，不写就是一开始就有
  // 花纹 { w, h, rot, tile(色) 返回一块 SVG 图案 }；贴花 { draw(ctx, r) }。零件和贴花只在飞行器的样子上，变成机器人时收起来
  // 零件是专属的：for 写明是哪位主角的，别人看不到也装不上。直接画在这架飞机自己的设计稿坐标里，没有公用的挂点位置
  //   { for, slot: lift 桨叶或机翼 / light 灯 / back 背上 / land 起落架, box: [x, y, 宽, 高] 贴图取景框, icon: [中心 x, 中心 y, 大小], from, was,
  //     under() 画在机身后面的 SVG, over() 画在机身前面的 SVG, liveUnder / live(ctx, { t, h }) 会动的部分, rotor: 换桨叶, swap: 收起原装起落架, fit: { 形态: 要改的几项 } }
  const PATTERNS = {}, PARTS = {}, DECALS = {}, SLOTS = ['lift', 'light', 'back', 'land'];
  const reg = (box, kind) => (id, def) => { if (!/^[a-z][a-z0-9]*$/.test(id)) throw new Error(kind + ' id “' + id + '” 只能用小写字母和数字，并以字母开头'); if (kind === '零件') { if (!SLOTS.includes(def.slot)) throw new Error('零件 ' + id + ' 的 slot 要写 ' + SLOTS.join(' / ') + ' 之一'); if (!HEROES[def.for]) throw new Error('零件 ' + id + ' 要用 for 写明是哪位主角的'); for (const w of def.was || []) WAS[def.for + '/' + def.slot + '/' + w] = id; } box[id] = { id, ...def }; };
  const WAS = {}; // 早先大家共用的零件 → 这位主角自己的那一件。旧存档、旧照片里装着的照样认得
  const has = def => { const s = CP.save, f = def && def.from; return !!def && (!f || (def.was || []).some(k => (s.kept || []).includes(k)) || ((s.stickers[f.id] || 0) + (s.medals[f.id] || 0)) >= (f.n || 1)); };
  // 完成第 n 次 id（岛或任务）时新得到的东西
  const prizes = (id, n, who = CP.save.hero) => [...Object.values(PARTS).filter(d => d.for === who), ...Object.values(PATTERNS)].filter(d => d.from && d.from.id === id && (d.from.n || 1) === n);
  const partsOf = (who, slot) => Object.values(PARTS).filter(d => d.for === who && (!slot || d.slot === slot));
  // 这个位置上装的是哪一件：不是这位主角的不算
  const fitted = (who, slot, parts) => { const k = parts && parts[slot], d = k && (PARTS[k] || PARTS[WAS[who + '/' + slot + '/' + k]]); return d && d.for === who && d.slot === slot ? d : undefined; };
  const worn = (who, parts = ((CP.save.looks || {})[who] || {}).parts) => SLOTS.map(k => fitted(who, k, parts)).filter(Boolean);
  // 零件的一层画：形态的机身不一样时，用 fit 里给这个形态的那一份
  const of = (h, d, k) => { const a = d.fit && d.fit[h.key]; return a && k in a ? a[k] : d[k]; };
  const ART = new Map();
  function art(h, d, w) { const fn = of(h, d, w); if (!fn) return null; let a = ART.get(fn); if (!a) { a = l => fn(l); a.box = of(h, d, 'box') || [-290, -225, 580, 440]; ART.set(fn, a); } return a; }
  // 检查用：零件的贴图碰到取景框的边，就是被切掉了
  function cut(id, form) {
    const h = look(id, form), bad = [];
    for (const d of partsOf(id)) for (const w of ['under', 'over']) { const a = art(h, d, w), l = a && layer(h, d.id + '/' + w, a); if (!l || !l.img) continue;
      const { width: W, height: H } = l.img, g = l.img.getContext('2d'), any = (...r) => g.getImageData(...r).data.some((v, i) => i % 4 === 3 && v > 40);
      if (any(0, 0, W, 1) || any(0, H - 1, W, 1) || any(0, 0, 1, H) || any(W - 1, 0, 1, H)) bad.push(`零件 ${d.id} 的 ${w} 画出了 box`); }
    return bad;
  }
  function wearOne(c, h, d, w) { const a = art(h, d, w), live = of(h, d, w === 'under' ? 'liveUnder' : 'live'); if (a) put(c, h, d.id + '/' + w, a); if (live) { c.save(); live(c, { t: CP.time, h }); c.restore(); } }
  // 装了零件，接星星的范围大一点点：每件 8，最多 24。只用在飞行路上接星星，任务的判定不变
  const bonus = id => Math.min(24, 8 * worn(id).length);
  // 换了副色或花纹的样子：机身要重画，只留最近用过的几套。副色 = 角色写的 trim；没写就用桨叶的颜色，桨叶和代表色一样时用点缀色。代表色不换
  const DRESS = [];
  function dressed(h, o) {
    if (o.plain) return h; // 小图里不重画机身
    const trim = h.trim || (h.blade !== h.color ? h.blade : h.tip), paint = o.paint && trim && o.paint !== trim ? o.paint : '', p = PATTERNS[o.pat];
    if (!paint && !p) return h;
    const key = paint + '|' + (p ? p.id : '');
    let e = DRESS.find(e => e.h === h && e.key === key);
    if (!e) {
      const sw = { ...h.swap };
      if (paint) { for (const k in sw) if (sw[k] === trim) sw[k] = paint; sw[trim] = paint; }
      const d = { ...h, swap: sw, pat: p ? { ...p, color: paint || (h.color === h.part.main ? '#ffffff' : h.color) } : null }; // 机身本来就是代表色的，花纹用白色才看得见
      TEX.set(d, { tex: {}, plain: h }); DRESS.push(e = { h, key, d, used: 0 });
      if (DRESS.length > 6) { DRESS.sort((a, b) => a.used - b.used); const old = DRESS.shift().d; for (let i = sharp.length; i--;) if (sharp[i].look === old) sharp.splice(i, 1);
        for (const l of Object.values(TEX.get(old).tex)) { l.dead = true; for (const k of ['img', 'hi']) if (l[k]) { l[k].width = 0; l[k] = null; } } } // 马上放掉画布的内存，不等浏览器回收 // 丢掉最久没用的，连同它的高清贴图
    }
    e.used = CP.time; return e.d;
  }
  // 零件或花纹的小图，画在半径 53 的圆里。o：{ color 花纹用什么色, dim 没得到, still 不动, h 按哪位主角的描边色画 }
  const SWATCH = {};
  function icon(ctx, d, x, y, o = {}) {
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, 53, 0, TAU); ctx.clip();
    if (d.tile) {
      const col = o.color || '#ff9447', k = d.id + col;
      const im = SWATCH[k] || (SWATCH[k] = Object.assign(new Image(), { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="212" height="212" viewBox="0 0 106 106"><pattern id="p" patternUnits="userSpaceOnUse" width="${d.w}" height="${d.h || d.w}" patternTransform="rotate(${d.rot || 0}) scale(.8)">${d.tile(col)}</pattern><rect width="106" height="106" fill="url(#p)"/></svg>`) }));
      if (im.complete && im.naturalWidth) ctx.drawImage(im, x - 53, y - 53, 106, 106);
    } else {
      const h = now(d.for), [cx, cy, k] = of(h, d, 'icon') || [0, 0, 0.18], g = ctx.globalAlpha;
      ctx.translate(x, y); ctx.lineJoin = ctx.lineCap = 'round'; if (o.dim) ctx.globalAlpha = g * 0.4;
      if (d.rotor) bladeIcon(ctx, h, d.rotor);
      else { ctx.scale(k, k); ctx.translate(-cx, -cy); wearOne(ctx, h, d, 'under'); ctx.globalAlpha *= 0.4; if (h.part.legs && !d.swap) put(ctx, h, 'legs'); put(ctx, h, 'heli'); ctx.globalAlpha = o.dim ? g * 0.4 : g; wearOne(ctx, h, d, 'over'); } // 机身淡淡地衬在后面，看得出装在哪儿
    }
    ctx.restore();
  }
  // 拆开看看用：单画机器人的一块，放进半径 r 的圆里
  const PIECES = { head: 'head0', chest: 'chest0', arms: 'fore0', legs: 'leg0', back: 'back' };
  function piece(ctx, id, name, x, y, r) { const l = layer(now(id), PIECES[name]); if (!l.img) return; const k = 2 * r / Math.max(l.w, l.h); ctx.drawImage(l.img, x - l.w * k / 2, y - l.h * k / 2, l.w * k, l.h * k); }
  function wear(c, h, o, w) {
    for (const d of worn(h.id, o.parts || null)) wearOne(c, h, d, w);
    if (w === 'over' && h.decal && DECALS[o.decal]) { const [x, y, r, a] = h.decal; c.save(); c.translate(x, y); c.rotate(a || 0); DECALS[o.decal].draw(c, r); c.restore(); }
  }

  // ───────── 实时部分 ─────────
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seg = (k, a, b) => clamp((k - a) / (b - a), 0, 1);
  const ease = t => t * t * (3 - 2 * t);
  const snap = t => { const u = t - 1; return t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.9 * u * u * u + 1.9 * u * u; };
  function fillS(c, fill, ink, w) { if (fill) { c.fillStyle = fill; c.fill(); } if (ink) { c.strokeStyle = ink; c.lineWidth = w; c.stroke(); } }

  // 主旋翼：半透明转盘 + 一片片桨叶，k 是展开程度
  // st：换上的桨叶 { n 几片, w 宽几倍, L 长几倍, flare 往外变宽多少（0 是一样宽，1 是外头宽一倍）, sweep 往后弯多少（设计稿里的长度）, tip 翼尖从哪儿开始,
  //   col 桨叶颜色, tipCol 翼尖颜色, band: [[从, 到, 颜色]…], hub(ctx, { t, h, i }) 画在桨毂上面，i 是第几副旋翼 }
  const widthAt = (st, w, t) => w * (1 + (st.flare || 0) * (t - 0.5));
  // 一片桨叶：q(t, v) 把“离桨毂多远、偏离中线多少”换成画布上的点
  function drawBlade(c, h, st, w, base, tipCol, q0, lw) {
    const q = (t, v) => q0(t, v + (st.sweep || 0) * t * t), many = st.flare || st.sweep ? 6 : 1, tip = st.tip || 0.86;
    const part = (t0, t1, a, col, end = 1) => {
      c.beginPath();
      for (const s of [1, -1]) for (let i = 0; i <= many; i++) { const u = s > 0 ? i / many : 1 - i / many, t = t0 + (t1 - t0) * u; c.lineTo(...q(t, s * (a || widthAt(st, w, t)) * (1 + (end - 1) * u))); }
      c.closePath(); fillS(c, col, h.ink, lw);
    };
    part(0.06, 0.2, 8, ST); part(0.18, tip, 0, base); for (const [a, b, col] of st.band || []) part(a, b, 0, col); part(tip, 1, 0, tipCol, 0.8);
    c.beginPath(); for (let i = 0; i <= many; i++) { const t = 0.22 + 0.74 * i / many; c.lineTo(...q(t, -widthAt(st, w, t) * 0.45)); } fillS(c, null, 'rgba(255,255,255,.5)', 2);
  }
  function drawRotor(c, h, r, i, k, paint, st) {
    st = st || {};
    const [x, y, n0, L0, w0, dir] = r, n = st.n || n0, L = L0 * k * (st.L || 1), sq = 0.2, base = paint || st.col || (i && h.blade2) || h.blade;
    if (L < 20) return;
    c.save(); c.translate(x, y); c.lineJoin = 'round';
    c.globalAlpha *= 0.16; c.beginPath(); c.ellipse(0, 0, L, L * sq, 0, 0, TAU); fillS(c, base); c.globalAlpha /= 0.16;
    const w = Math.max(w0, 15) * (st.w || 1), list = [];
    for (let j = 0; j < n; j++) list.push(CP.time * 11 * dir + j * TAU / n + i);
    list.sort((p, q) => Math.sin(p) - Math.sin(q));
    for (const a of list) { const C = Math.cos(a), Z = Math.sin(a); drawBlade(c, h, st, w, base, st.tipCol || h.tip, (t, v) => [C * L * t - Z * v * dir, (Z * L * t + C * v * dir) * sq - 10 * t * (1 - t)], 3); }
    c.beginPath(); c.roundRect ? c.roundRect(-20, -14, 40, 20, 8) : c.rect(-20, -14, 40, 20); fillS(c, ST, h.ink, 5);
    c.beginPath(); c.ellipse(0, -15, 10, 6, 0, 0, TAU); fillS(c, h.tip, h.ink, 4);
    if (st.hub) { c.save(); st.hub(c, { t: CP.time, h, i }); c.restore(); }
    c.restore();
  }
  // 格子里的小图：一片斜着放大的桨叶
  function bladeIcon(c, h, st) { c.save(); c.translate(-34, 16); c.rotate(-0.42); c.scale(0.5, 0.5); drawBlade(c, h, st, 24 * (st.w || 1), st.col || h.blade, st.tipCol || h.tip, (t, v) => [165 * t * (st.L || 1), v], 6); c.beginPath(); c.arc(0, 0, 17, 0, TAU); fillS(c, ST, h.ink, 7); c.restore(); }
  // 超级形态的风扇，也用来画尾桨
  function drawFan(c, h, x, y, r, n, col, speed) {
    c.save(); c.translate(x, y); c.rotate(CP.time * (speed || 12));
    c.globalAlpha *= 0.2; c.beginPath(); c.arc(0, 0, r, 0, TAU); fillS(c, col); c.globalAlpha /= 0.2;
    for (let i = 0; i < n; i++) { c.rotate(TAU / n); c.beginPath(); c.moveTo(0, -5); c.lineTo(r, -7); c.lineTo(r, 5); c.lineTo(0, 4); c.closePath(); fillS(c, col, h.ink, 4); }
    c.beginPath(); c.arc(0, 0, Math.min(10, r * 0.3), 0, TAU); fillS(c, ST, h.ink, 4); c.restore();
  }
  // 灯光表情：眨眼、笑、困、说话
  function drawFace(c, h, spot, o) {
    const [x, y, gap, k] = spot, t = CP.time;
    c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = c.lineJoin = 'round';
    const g = c.createRadialGradient(0, 4, 2, 0, 4, gap * 2.1); g.addColorStop(0, h.led + '59'); g.addColorStop(1, h.led + '00');
    c.fillStyle = g; c.fillRect(-gap * 2.1, 4 - gap * 2.1, gap * 4.2, gap * 4.2);
    const p = (t + h.name.charCodeAt(0) % 5) % 3.9, open = p < 0.16 ? 1 - Math.sin(p / 0.16 * Math.PI) : 1;
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * gap, 0); c.beginPath();
      if (o.sleepy) { c.arc(0, -4, 12, 0.15 * Math.PI, 0.85 * Math.PI); fillS(c, null, h.led, 6); }
      else if (o.happy && !o.bold) { c.arc(0, 8, 13, 1.12 * Math.PI, 1.88 * Math.PI); fillS(c, null, h.led, 8); }
      else {
        c.scale(1, Math.max(0.12, open));
        if (o.bold) { c.scale(-s, 1); c.moveTo(-13, -15); c.quadraticCurveTo(0, -14, 12, -7); c.lineTo(12, 7); c.quadraticCurveTo(12, 17, 0, 17); c.quadraticCurveTo(-13, 17, -13, 6); c.closePath(); }
        else c.ellipse(0, 0, 11, 17, 0, 0, TAU);
        fillS(c, h.led); c.beginPath(); c.ellipse(-3, -7, 4, 5, 0, 0, TAU); fillS(c, '#fff');
      }
      c.restore();
    }
    c.beginPath();
    if (o.talk) { c.ellipse(0, 28, 11, 3 + 9 * Math.abs(Math.sin(t * 9) * Math.cos(t * 3.7)), 0, 0, TAU); fillS(c, h.led); }
    else if (o.sleepy) { c.arc(0, 26, 5, 0, TAU); fillS(c, null, h.led, 5); }
    else { const d = o.happy ? 17 : 14; c.moveTo(-d, 21); c.quadraticCurveTo(0, o.happy ? 43 : 37, d, 21); if (o.happy) { c.closePath(); fillS(c, h.led, h.led, 5); } else fillS(c, null, h.led, 6); }
    c.restore();
  }
  function drawHat(c, id, x, y, a, k) { c.save(); c.translate(x, y); c.rotate(a + Math.sin(CP.time * 3.4) * 0.03); c.scale(k, k); CP.art.hat(c, id); c.restore(); }

  // ───────── 加速装备 ─────────
  // 一只加速风扇：圆滚滚的筒，前面进气、后面喷气。不要画成尖头，会像武器
  // 原点在中间，头朝右；wing 是顶上的稳定片弹开多少，fire 是喷气多大
  function pod(c, col, tip, ink, wing, fire) {
    if (fire > 0) for (const [w, q, f] of [[21, 1, '#7fdcff'], [12, 0.62, '#f2fdff']]) {
      const L = (90 + Math.sin(CP.time * 40) * 14) * fire * q; c.beginPath(); c.moveTo(-62, -w); c.quadraticCurveTo(-62 - L * 0.55, -w * 1.1, -62 - L, 0); c.quadraticCurveTo(-62 - L * 0.55, w * 1.1, -62, w); c.closePath(); fillS(c, f);
    }
    if (wing > 0) { c.beginPath(); c.moveTo(-6, -26); c.quadraticCurveTo(-26, -30 - 30 * wing, -52, -30 - 32 * wing); c.quadraticCurveTo(-60, -40, -46, -22); c.closePath(); fillS(c, tip, ink, 5); }
    c.beginPath(); c.moveTo(-42, -21); c.lineTo(-64, -25); c.lineTo(-64, 25); c.lineTo(-42, 21); c.closePath(); fillS(c, ST, ink, 5); // 喷口
    const hull = () => { c.beginPath(); c.moveTo(-46, -23); c.quadraticCurveTo(-10, -42, 36, -36); c.lineTo(36, 36); c.quadraticCurveTo(-10, 42, -46, 23); c.closePath(); };
    hull(); fillS(c, col); c.save(); c.clip();
    c.fillStyle = tip; c.fillRect(2, -50, 15, 100); c.fillStyle = 'rgba(255,255,255,.36)'; c.fillRect(-60, -25, 120, 10); c.fillStyle = 'rgba(20,30,70,.18)'; c.fillRect(-60, 14, 120, 40);
    c.restore(); hull(); fillS(c, null, ink, 5);
    for (const x of [-30, -14]) { c.beginPath(); c.arc(x, 0, 4.5, 0, TAU); fillS(c, fire > 0.5 ? '#fff3a8' : ST, ink, 2.5); }
    c.beginPath(); c.ellipse(38, 0, 17, 40, 0, 0, TAU); fillS(c, ST, ink, 5); c.beginPath(); c.ellipse(40, 0, 11, 30, 0, 0, TAU); fillS(c, '#26405f', ink, 3); // 圆圆的进气口
    c.save(); c.translate(40, 0); c.scale(0.36, 1); c.rotate(CP.time * (6 + fire * 16)); c.fillStyle = '#d9ecf6';
    for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.moveTo(0, -4); c.lineTo(26, -8); c.lineTo(26, 5); c.lineTo(0, 4); c.fill(); }
    c.beginPath(); c.arc(0, 0, 8, 0, TAU); fillS(c, tip); c.restore();
  }
  // 点缀色和主色太接近时，换成奶白，看得清
  const accent = h => { const n = k => [1, 3, 5].map(i => parseInt(h[k].slice(i, i + 2), 16)), p = n('color'), q = n('tip'); return p.reduce((v, x, i) => v + Math.abs(x - q[i]), 0) < 90 ? '#fff3dc' : h.tip; };
  // 左右各一只，从后面飞来扣上；k 是安装进度 0~1，最后一段才点火。near 是靠近我们这边的
  function rig(c, h, near, k, power) {
    const e = snap(seg(k, near ? 0.3 : 0, near ? 0.68 : 0.42)); if (e <= 0) return;
    const [x, y] = h.boost || [-108, 72];
    c.save(); c.globalAlpha *= clamp(e * 2, 0, 1); c.translate(x + (near ? 0 : 34) - (1 - e) * 380, y - (near ? 0 : 44) + (1 - e) * 70);
    if (near) { c.beginPath(); c.moveTo(4, -30); c.lineTo(16, -54); c.lineTo(42, -54); c.lineTo(34, -30); c.closePath(); fillS(c, ST, h.ink, 5); } // 挂架
    pod(c, h.color, accent(h), h.ink, near ? seg(k, 0.7, 0.88) : 0, seg(k, 0.88, 1) * (0.4 + 0.6 * power)); c.restore();
  }

  // 直升机：侧推桨 → 机身贴图 → 尾桨 → 表情 → 帽子 → 主旋翼
  function drawHeli(c, h, o, fold) {
    if (h.side) { // 侧面看过去的尾部推进桨
      const [x, y, L] = h.side, q = Math.abs(Math.sin(CP.time * 13)) * 0.8 + 0.2;
      c.beginPath(); c.ellipse(x, y, 13, L, 0, 0, TAU); c.globalAlpha *= 0.25; fillS(c, h.color); c.globalAlpha /= 0.25;
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x - 6, y + s * L * q); c.lineTo(x + 6, y + s * L * q); c.lineTo(x + 8, y); c.closePath(); fillS(c, h.tip, h.ink, 5); }
      c.beginPath(); c.moveTo(x - 22, y); c.lineTo(x + 8, y - 16); c.lineTo(x + 8, y + 16); c.closePath(); fillS(c, ST, h.ink, 5);
    }
    wear(c, h, o, 'under');
    const land = fitted(h.id, 'land', o.parts), lift = fitted(h.id, 'lift', o.parts);
    if (h.part.legs && !(land && land.swap)) put(c, h, 'legs');
    put(c, h, 'heli');
    wear(c, h, o, 'over');
    // 和机身共用倾角、缩放和变形进度的活动零件（如翼灯和涡扇）
    if (h.airframe) {
      c.save(); h.airframe(c, o, drawFan); c.restore();
    }
    if (h.tail) drawFan(c, h, h.tail[0], h.tail[1], h.tail[2], h.tail[3], h.tail[4], 15);
    drawFace(c, h, h.heli, o);
    if (o.hat) drawHat(c, o.hat, ...h.hat);
    h.rotor.forEach((r, i) => drawRotor(c, h, r, i, fold, o.paint, lift && lift.rotor));
  }
  // s 为 ±1；a、b 是上臂、前臂角度
  function drawArm(c, h, s, a, b, armor) {
    const o = h.part;
    c.save(); c.scale(s, 1); c.translate(o.sx, o.sy === undefined ? -62 : o.sy); c.rotate(a);
    c.save(); c.translate(0, 62); c.rotate(b); put(c, h, 'fore' + armor); c.restore();
    put(c, h, 'upper' + armor); c.restore();
  }
  function flames(c, h, o, power) {
    for (const s of [-1, 1]) {
      const L = (70 + Math.sin(CP.time * 38 + s) * 12) * power + 14;
      c.save(); c.translate(s * (o.lx + 12), 236);
      for (const [w, q, col] of [[19, 1, o.fire[0]], [11, 0.66, o.fire[1]]]) {
        c.beginPath(); c.moveTo(-w, 0); c.bezierCurveTo(-w * 1.5, L * 0.4 * q, -w * 0.3, L * 0.6 * q, 0, L * q); c.bezierCurveTo(w * 0.3, L * 0.6 * q, w * 1.5, L * 0.4 * q, w, 0); c.closePath(); fillS(c, col);
      }
      c.restore();
    }
  }
  // p：0..1 组装进度，零件从四周飞来扣上；k：0..1 装甲进度
  function drawRobot(c, h, o, p, k) {
    const q = h.part, t = CP.time;
    const ap = o.apart || 0; // 拆开看看：零件往四周挪开一点；pulse 是哪一块在晃
    const from = (a, b, dx, dy, draw, name) => {
      const e = snap(seg(p, a, b)); if (e <= 0) return;
      const j = name && name === o.pulse ? Math.abs(Math.sin(t * 9)) : 0, far = ap * 0.34 + j * 0.07;
      c.save(); c.globalAlpha *= clamp(e * 1.5, 0, 1); c.translate(dx * (1 - e + far), dy * (1 - e + far)); if (j && !dx && !dy) c.scale(1 + j * 0.08, 1 + j * 0.08); draw(); c.restore();
    };
    const pop = (v, draw) => { c.save(); const e = 1 + 0.18 * Math.sin(seg(v, 0, 1) * Math.PI); c.scale(e, e); draw(); c.restore(); };
    const w = snap(seg(k, 0.1, 0.42)), body = seg(k, 0.44, 0.6), leg = seg(k, 0.6, 0.76), top = seg(k, 0.78, 0.94);
    if (k > 0) {
      const g = c.createRadialGradient(0, -50, 20, 0, -50, 285); g.addColorStop(0, q.light + 'cc'); g.addColorStop(1, q.light + '00');
      c.save(); c.globalAlpha *= k; c.fillStyle = g; c.fillRect(-285, -335, 570, 570); c.restore();
    }
    if (w < 1) from(0.55, 0.85, 0, -160, () => { c.globalAlpha *= 1 - w; put(c, h, 'back'); }, 'back');
    if (w > 0) {
      const late = top > 0 && h.late, flap = Math.sin(t * 4) * 0.02;
      c.save(); c.translate(0, -40); c.scale(w * (1 + flap), w * (1 - flap)); c.translate(0, 40);
      put(c, h, top > 0 ? 'wingsTop' : 'wings');
      if (h.fans && (late || !h.late)) for (const [x, y, r, n] of h.fans) for (const s of [-1, 1]) drawFan(c, h, s * x, y, r, n, h.fan, s * 10);
      c.restore();
    }
    if (leg > 0) flames(c, q, q, (o.power || 0) * leg);
    from(0.15, 0.5, 0, 190, () => { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); pop(leg, () => put(c, h, leg > 0 ? 'leg1' : 'leg0')); c.restore(); } put(c, h, 'hips'); }, 'legs');
    const e = ease(seg(k, 0.2, 0.5)), mix = (a, b) => a + (b - a) * e, wave = o.happy ? Math.sin(t * 7) * 0.22 : Math.sin(t * 2) * 0.05, ar = body > 0 ? 1 : 0;
    const salute = h.salute && !o.sleepy;
    from(0.3, 0.65, -220, 0, () => drawArm(c, h, -1, mix(salute ? -2.14 : -0.28 + Math.sin(t * 2) * 0.03, -0.6), mix(salute ? -2.05 : -0.24, -1.95), ar), 'arms');
    if (!o.noArm) from(0.38, 0.72, 220, 0, () => drawArm(c, h, 1, mix(o.happy && !salute ? -1.19 : -0.3, -0.6), mix(o.happy && !salute ? -1.26 + wave : -0.3 + wave, -1.95), ar), 'arms');
    from(0, 0.35, 0, 0, () => pop(body, () => put(c, h, body > 0 ? 'chest1' : 'chest0')), 'chest');
    from(0.5, 0.85, 0, -210, () => {
      c.save(); c.translate(0, -154 + Math.sin(t * 2.2) * 2); pop(top, () => put(c, h, top > 0 ? 'head1' : 'head0')); c.restore();
      drawFace(c, h, h.head, { ...o, bold: k > 0.3 && !h.soft });
      if (o.hat && k <= 0.02) drawHat(c, o.hat, 0, h.top, 0.08, 1.45);
    }, 'head');
  }

  // 角色或形态自带的实时绘制：under 在机身后面，over 在机身前面，坐标和零件的设计稿一样
  // 画完自动恢复画布；函数里自己写的 save 和 restore 要成对
  function extra(ctx, h, name, m, k, o) {
    if (!h[name]) return;
    ctx.save(); h[name](ctx, { m, k, t: CP.time, power: o.power || 0 }); ctx.restore();
  }

  // o={mode:'heli'|'robot', morph:0..1, sup:0..1, boost:0..1（加速装备装上多少，只在直升机时有）, power, tilt, happy, sleepy, talk, hat, paint, noArm, form}
  // 打扮由引擎自己找：调用的地方没写 hat、paint，就用这位角色自己那一套（当前主角的在存档顶层，其余的在 save.looks）。
  // 以后的配色、零件、贴花也在这里解析，任务和场景不用一处处传
  function outfit(id, o) {
    const s = CP.save || {}, mine = (s.looks || {})[id] || {}, top = id === s.hero ? s : mine; // 帽子、颜色：当前主角的在存档顶层
    return { hat: top.hat, paint: top.paint, pat: mine.pat, decal: mine.decal, parts: mine.parts, ...o };
  }
  function draw(ctx, id, x, y, s, o) {
    id = known(id); o = outfit(id, o);
    const h = dressed(now(id, o.form), o), sup = clamp(o.sup || 0, 0, 1);
    const m = clamp(typeof o.morph === 'number' ? o.morph : o.mode === 'robot' ? 1 : 0, 0, 1);
    o = { ...o, talk: o.talk || CP.speaking === id };
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.tilt || 0); ctx.scale(s * K, s * K); ctx.lineJoin = ctx.lineCap = 'round';
    extra(ctx, h, 'under', m, sup, o);
    if (m < 0.5) { // 桨叶收拢，机头抬起，缩进光里
      const e = ease(seg(m, 0.08, 0.5));
      ctx.save(); ctx.rotate(-e * 1.35); ctx.scale(1 - e * 0.55, 1 - e * 0.55); ctx.globalAlpha *= 1 - ease(seg(m, 0.36, 0.5));
      if (o.boost > 0) rig(ctx, h, false, o.boost, o.power || 0);
      drawHeli(ctx, h, o, 1 - ease(seg(m, 0, 0.28)));
      if (o.boost > 0) rig(ctx, h, true, o.boost, o.power || 0);
      ctx.restore();
    }
    if (m > 0.34) drawRobot(ctx, h, o, seg(m, 0.34, 1), sup);
    extra(ctx, h, 'over', m, sup, o);
    if (m > 0.2 && m < 0.75) { // 变身的白光，盖在最上面
      const a = Math.sin(seg(m, 0.2, 0.75) * Math.PI), g = ctx.createRadialGradient(0, -20, 5, 0, -20, 260);
      g.addColorStop(0, `rgba(255,255,255,${0.95 * a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-260, -280, 520, 520);
    }
    ctx.restore();
  }

  // 圆形头像
  function portrait(ctx, id, x, y, r, o) {
    o = o || {};
    const h = now(id, o.form);
    ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); fillS(ctx, h.bg, o.on ? '#ffb52e' : '#fff', o.on ? r * 0.17 : r * 0.1);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, TAU); ctx.clip(); ctx.scale(r / 100, r / 100); ctx.translate(0, 168);
    put(ctx, h, 'chest0'); ctx.save(); ctx.translate(0, -154); put(ctx, h, 'head0'); ctx.restore(); drawFace(ctx, h, h.head, o); ctx.restore(); ctx.restore();
  }
  // 伸缩机械臂：肩 → 手；grab 握紧
  function reach(ctx, id, x1, y1, x2, y2, grab, form) {
    const h = now(id, form), a = Math.atan2(y2 - y1, x2 - x1), d = Math.max(20, Math.hypot(x2 - x1, y2 - y1)), n = 4;
    ctx.save(); ctx.translate(x1, y1); ctx.rotate(a); ctx.lineJoin = 'round';
    for (let i = 0; i < n; i++) { const w = 13 - i * 1.8; ctx.beginPath(); ctx.rect(d * i / n - 3, -w, d / n + 3, w * 2); fillS(ctx, i % 2 ? '#e3eaf0' : ST, h.ink, 3.5); }
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); fillS(ctx, h.color, h.ink, 4);
    ctx.translate(d, 0); ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); fillS(ctx, h.part.sec, h.ink, 4); // 手掌与三根手指
    for (const s of [-1, 0, 1]) { ctx.save(); ctx.rotate(s * (grab ? 0.45 : 0.8)); ctx.beginPath(); ctx.rect(9, -5, grab ? 14 : 20, 10); fillS(ctx, h.part.sec, h.ink, 3.5); ctx.restore(); }
    ctx.restore();
  }

  // ───────── 道具与场地 ─────────
  // 飞在路上的加速装备：接住后装到直升机上
  function booster(ctx, x, y, s) {
    const t = CP.time;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = ctx.lineCap = 'round';
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 120); g.addColorStop(0, 'rgba(255,240,150,.95)'); g.addColorStop(1, 'rgba(120,230,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-120, -120, 240, 240);
    ctx.save(); ctx.rotate(t * 1.2); // 外面一圈转动的光
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, 80, i * TAU / 4, i * TAU / 4 + 1); for (const [w, c] of [[14, '#22304d'], [7, i % 2 ? '#45c8f0' : '#ffb52e']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); } }
    ctx.restore();
    const k = 0.66 + Math.sin(t * 5) * 0.04; ctx.rotate(-0.22); ctx.scale(k, k); ctx.translate(14, 0);
    pod(ctx, '#ff8a3d', '#ffd84d', '#22304d', 1, 0.3); ctx.restore();
  }
  // 灯环：前后两半分开画，直升机从中间穿过
  function hoop(ctx, x, y, s, front, lit) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const a0 = front ? -Math.PI / 2 : Math.PI / 2;
    for (const [w, c] of [[24, '#22304d'], [15, lit ? '#fff3a8' : '#ff8a4a']]) { ctx.beginPath(); ctx.ellipse(0, 0, 42, 118, 0, a0, a0 + Math.PI); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
    for (let i = 0; i < 6; i++) { const a = a0 + (i + 0.5) * Math.PI / 6; ctx.beginPath(); ctx.arc(Math.cos(a) * 42, Math.sin(a) * 118, 5.5, 0, TAU); fillS(ctx, (Math.floor(CP.time * 6) + i) % 2 || lit ? '#fff' : '#ffd84d'); }
    ctx.restore();
  }
  // 停机坪：圆形、H 标志、一圈指示灯
  function pad(ctx, x, y, s, o) {
    const t = CP.time, w = o.wind || 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.ellipse(0, 14, 140, 42, 0, 0, TAU); fillS(ctx, '#55657a', '#33415a', 7);
    ctx.beginPath(); ctx.ellipse(0, 0, 140, 42, 0, 0, TAU); fillS(ctx, '#8796aa', '#33415a', 7);
    ctx.beginPath(); ctx.ellipse(0, 0, 104, 30, 0, 0, TAU); fillS(ctx, null, '#ffcf45', 7);
    ctx.save(); ctx.scale(1, 0.3); ctx.beginPath(); ctx.moveTo(-32, -50); ctx.lineTo(-32, 50); ctx.moveTo(32, -50); ctx.lineTo(32, 50); ctx.moveTo(-32, 0); ctx.lineTo(32, 0); fillS(ctx, null, '#fff', 20); ctx.restore();
    if (o.glow) { const g = ctx.createLinearGradient(0, -130, 0, 10); g.addColorStop(0, 'rgba(255,240,150,0)'); g.addColorStop(1, 'rgba(255,240,150,.55)'); ctx.beginPath(); ctx.moveTo(-138, -130); ctx.lineTo(-104, 0); ctx.lineTo(104, 0); ctx.lineTo(138, -130); ctx.closePath(); fillS(ctx, g); }
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ctx.beginPath(); ctx.arc(Math.cos(a) * 124, Math.sin(a) * 36, 6, 0, TAU); fillS(ctx, (Math.floor(t * 5) + i) % 3 ? '#fff2b0' : '#ff8a4a', '#33415a', 2.5); }
    if (w > 0.05) for (let i = 0; i < 3; i++) { const p = (t * 1.1 + i / 3) % 1, r = 50 + p * 105; ctx.beginPath(); for (const d of [0, Math.PI]) { ctx.moveTo(Math.cos(d - 0.55) * r, Math.sin(d - 0.55) * r * 0.3); ctx.ellipse(0, 0, r, r * 0.3, 0, d - 0.55, d + 0.55); } fillS(ctx, null, `rgba(255,255,255,${0.8 * w * Math.sin(p * Math.PI)})`, 5); }
    ctx.restore();
  }

  CP.heroIds = IDS;
  CP.hero = { add, form, forms, look, now, info: HEROES, svg: { G, M, P, E, eD, S, cap, glow, core, seam, R, box, ST, GL, glass, mast, prop, wheel, ring, wingBlade, truss, bolts, fist, rivets, vent },
    draw, portrait, reach, booster, hoop, pad, ready, warm,
    pattern: reg(PATTERNS, '花纹'), part: reg(PARTS, '零件'), decal: reg(DECALS, '贴花'), patterns: PATTERNS, parts: PARTS, decals: DECALS, slots: SLOTS, has, prizes, partsOf, fitted, cut, bonus, icon, piece, pieces: Object.keys(PIECES) };
})();
