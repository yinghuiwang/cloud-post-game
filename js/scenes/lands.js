// 天心岛和云海里的未知小岛：样子、位置、谁缺什么。地图 map.js 和探索 explore.js 都用。只依赖 kit、scenes/islands
// CP.lands   未知小岛的种类，一行一种，往后加一行，还没找到的岛里就会出现：
//   { id, name, say 找到它时咕咚说的话, col:[草地, 草边, 岩石], draw(c, t, p) }  draw 画地标，地面在 y=0，约 180 宽、120 高；p 是点它之后的晃动 0~1
// CP.world   无限地图：at(cx, cy) 返回第几格的小岛（没有就是 null），每次算出来都一样，不用存；known 是已知六座岛的位置
(() => {
  const CP = window.CP, { blob, rr, face, TAU } = CP.kit;
  const oval = (c, x, y, a, b, f, w = 5) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); blob(c, f, w); };
  const line = (c, col, w, ...p) => { c.beginPath(); p.forEach(q => c.lineTo(q[0], q[1])); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = CP.kit.INK; c.lineWidth = w + 6; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const box = (c, x, y, w, h, r, f) => { rr(c, x, y, w, h, r); blob(c, f, 5); };
  const G = ['#a4dd74', '#6fb84e', '#c98c5a'];
  CP.lands = [
    { id: 'bell', name: '风铃岛', say: '嗬嗬嗬，是风铃岛！风一来，它就唱歌！', col: ['#bfe8d8', '#7cc7ae', '#8a9fc0'],
      draw(c, t, p) { line(c, '#e6b06a', 9, [-72, 0], [-66, -92], [66, -92], [72, 0]); for (let i = 0; i < 5; i++) { const x = -48 + i * 24, a = Math.sin(t * 2 + i) * (0.08 + p * 0.5); c.save(); c.translate(x, -90); c.rotate(a); line(c, '#fff', 2, [0, 0], [0, 18 + i % 2 * 12]); c.translate(0, 18 + i % 2 * 12); c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(-7, 18, -12, 22); c.lineTo(12, 22); c.quadraticCurveTo(7, 18, 5, 0); c.closePath(); blob(c, ['#ff9f8a', '#ffd25e', '#7fd6a4', '#8fbdf0', '#b3a4f0'][i], 4); c.restore(); } } },
    { id: 'jelly', name: '果冻岛', say: '哇，果冻岛！踩一脚，弹三下！', col: ['#ffe3a8', '#f2b968', '#d98a6a'],
      draw(c, t, p) { for (const [x, r, f, k] of [[-52, 34, '#8fdcc0', 0], [48, 38, '#ffb067', 2], [0, 50, '#ff9a8a', 1]]) { const q = 1 + Math.sin(t * 3 + k) * 0.03 + Math.sin(p * 22 + k) * p * 0.16; c.save(); c.translate(x, 4); c.scale(2 - q, q); c.beginPath(); c.moveTo(-r, 0); c.bezierCurveTo(-r, -r * 2, r, -r * 2, r, 0); c.closePath(); blob(c, f, 5); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-r * 0.4, -r * 1.05, r * 0.16, r * 0.26, 0.5, 0, TAU); c.fill(); face(c, 0, -r * 0.6, r / 48, true); c.restore(); } } },
    { id: 'brolly', name: '雨伞岛', say: '是雨伞岛！这里的树，都会撑伞！', col: G,
      draw(c, t, p) { for (const [x, h, f, k] of [[-58, 74, '#6cc5ea', 0], [56, 66, '#ffcf5a', 2], [0, 104, '#ff8a5c', 1]]) { c.save(); c.translate(x, 2); c.rotate(Math.sin(t * 1.4 + k) * 0.04 + Math.sin(p * 18) * p * 0.12); line(c, '#e6d3b0', 7, [0, 0], [0, -h]); const r = 44, y = -h; c.beginPath(); c.arc(0, y, r, Math.PI, 0); for (let i = 0; i < 4; i++) c.quadraticCurveTo(r - 11 - i * 22, y - 13, r - 22 - i * 22, y); c.closePath(); blob(c, f, 5); face(c, 0, y - 20, 0.75, true); c.restore(); } } },
    { id: 'pot', name: '茶壶岛', say: '找到茶壶岛啦！白云，是它冒的热气！', col: ['#d9e8a0', '#a3bf62', '#a98668'],
      draw(c, t, p) { for (let i = 0; i < 3; i++) { const k = (t * 0.3 + i / 3) % 1; c.globalAlpha = (1 - k) * 0.9; CP.art.cloud(c, 84 + k * 22, -74 - k * 70, 0.14 + k * 0.2, {}); } c.globalAlpha = 1; c.save(); c.rotate(p * Math.sin(p * 14) * 0.15); c.beginPath(); c.moveTo(38, -30); c.quadraticCurveTo(66, -34, 74, -66); c.lineTo(90, -62); c.quadraticCurveTo(84, -12, 40, -8); c.closePath(); blob(c, '#7fb8e8', 5); c.beginPath(); c.arc(-58, -38, 24, 0, TAU); c.lineWidth = 16; c.strokeStyle = CP.kit.INK; c.stroke(); c.lineWidth = 8; c.strokeStyle = '#7fb8e8'; c.stroke(); oval(c, 0, -38, 58, 44, '#8fc6f2'); oval(c, 0, -78, 34, 10, '#ffd25e'); oval(c, 0, -92, 9, 9, '#ff9a6b'); face(c, 0, -36, 1.1, true); c.restore(); } },
    { id: 'lamp', name: '台灯岛', say: '台灯岛！谁来了，它就给谁照亮！', col: ['#b8b4ee', '#8783cf', '#5d5a9c'],
      draw(c, t, p) { for (const [x, h, d, f] of [[-46, 78, 1, '#ffb067'], [48, 58, -1, '#7fd6a4']]) { c.save(); c.translate(x, 0); const a = Math.sin(t * 1.1 + x) * 0.06 + Math.sin(p * 14) * p * 0.3; c.fillStyle = `rgba(255,240,150,${0.45 + Math.sin(t * 2 + x) * 0.1 + p * 0.3})`; c.beginPath(); c.moveTo(d * 16, -h); c.lineTo(d * 74, -4); c.lineTo(d * 6, -4); c.closePath(); c.fill(); oval(c, 0, -3, 24, 8, f); line(c, '#e8e4f8', 6, [0, -6], [-d * 16, -h * 0.55], [d * 8, -h]); c.translate(d * 8, -h); c.rotate(d * (0.5 + a)); c.beginPath(); c.moveTo(-11, -14); c.lineTo(11, -14); c.lineTo(27, 18); c.lineTo(-27, 18); c.closePath(); blob(c, f, 5); face(c, 0, 5, 0.55, true); c.restore(); } } },
    { id: 'drum', name: '鼓鼓岛', say: '咚咚咚！原来是鼓鼓岛在打招呼！', col: ['#f6d08a', '#d79a4e', '#a8674a'],
      draw(c, t, p) { for (const [x, w, h, f, k] of [[-56, 30, 40, '#6cc5ea', 0], [54, 34, 48, '#7fce8c', 2], [0, 44, 64, '#ff8b7b', 1]]) { const b = Math.max(0, Math.sin(p * 20 + k * 2)) * p * 12; c.beginPath(); c.moveTo(x - w, -h); c.quadraticCurveTo(x - w - 7, -h / 2, x - w, 0); c.quadraticCurveTo(x, 14, x + w, 0); c.quadraticCurveTo(x + w + 7, -h / 2, x + w, -h); c.closePath(); blob(c, f, 5); oval(c, x, -h + b * 0.4, w, 13, '#fff6e0'); face(c, x, -h / 2 + 4, w / 44, true); if (p) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(x, -h - 12, 14 + (1 - p) * 30, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); } } } },
    { id: 'button', name: '纽扣岛', say: '纽扣岛！大大小小，扣在一起真好看！', col: ['#a9dcc8', '#6eb39a', '#7f8fb0'],
      draw(c, t, p) { for (const [x, y, r, f, n] of [[-54, -30, 32, '#ffd25e', 4], [54, -26, 28, '#ff9a8a', 2], [2, -58, 46, '#7fb8f2', 4]]) { c.save(); c.translate(x, y); c.rotate(Math.sin(t + x) * 0.06 + p * 6); oval(c, 0, 0, r, r, f); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r * 0.74, 0, TAU); c.stroke(); for (let i = 0; i < n; i++) { const a = i * TAU / n + 0.78; oval(c, Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, r * 0.12, r * 0.12, '#5b4a42', 0); } c.restore(); } } },
    { id: 'pillow', name: '枕头岛', say: '嘘，这是枕头岛，软得想打呼噜！', col: ['#e4dcfa', '#b9addf', '#8d86b8'],
      draw(c, t, p) { [['#8fbdf0', 0, 62], ['#ffd9a0', -8, 54], ['#a9dcb0', 6, 46]].forEach(([f, x, w], i) => { c.save(); c.translate(x, -16 - i * 32 - Math.sin(p * 16 + i) * p * 6); c.rotate(Math.sin(t * 1.2 + i) * 0.03 + (i - 1) * 0.05); c.beginPath(); c.moveTo(-w, -16); c.quadraticCurveTo(0, -26, w, -16); c.quadraticCurveTo(w - 8, 0, w, 16); c.quadraticCurveTo(0, 26, -w, 16); c.quadraticCurveTo(-w + 8, 0, -w, -16); c.closePath(); blob(c, f, 5); if (i === 2) face(c, 0, -2, 0.8, true); c.restore(); }); } },
    { id: 'mirror', name: '镜子岛', say: '镜子岛！你看，天空也在水里！', col: ['#cfe8a4', '#93bf62', '#7d9bb5'],
      draw(c, t, p) { oval(c, 0, -14, 76, 24, '#9fe0f0'); c.save(); c.beginPath(); c.ellipse(0, -14, 72, 21, 0, 0, TAU); c.clip(); CP.art.cloud(c, Math.sin(t * 0.4) * 40, -10, 0.2, {}); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4; for (let i = 0; i < 2; i++) { const r = (t * 0.3 + i / 2 + p) % 1; c.globalAlpha = 1 - r; c.beginPath(); c.ellipse(20, -14, r * 60, r * 18, 0, 0, TAU); c.stroke(); } c.restore(); for (const x of [-70, 72]) { line(c, '#6fae57', 5, [x, 0], [x, -46]); oval(c, x, -54, 8, 18, '#b9804f', 4); } } },
    { id: 'kite', name: '飘带岛', say: '飘带岛！风往哪儿吹，一看就知道！', col: ['#c6ec9a', '#83bd55', '#c08a62'],
      draw(c, t, p) { [['#ff8f7a', -54, 84], ['#6cc5ea', 0, 112], ['#ffcf5a', 54, 76]].forEach(([f, x, h], i) => { line(c, '#f3e2c0', 7, [x, 0], [x, -h]); c.beginPath(); const n = 8, w = 58, y = k => -h + 6 + Math.sin(t * (4 + p * 9) - k * 0.8 + i) * k * 1.6; c.moveTo(x, y(0)); for (let k = 1; k <= n; k++) c.lineTo(x + k * w / n, y(k)); for (let k = n; k >= 0; k--) c.lineTo(x + k * w / n, y(k) + 20 - k); c.closePath(); blob(c, f, 5); }); } },
    { id: 'spring', name: '弹簧岛', say: '弹簧岛！小花一跳，比小鸟还高！', col: ['#ffd9b0', '#e8a56a', '#9a7fb0'],
      draw(c, t, p) { [['#ff8b7b', -52, 50], ['#ffd25e', 0, 70], ['#8fbdf0', 52, 44]].forEach(([f, x, h], i) => { h += Math.sin(t * 3 + i * 2) * 5 + Math.abs(Math.sin(p * 12 + i)) * p * 34; const pts = Array.from({ length: 9 }, (_, k) => [x + (k % 2 ? 12 : -12) * (k && k < 8 ? 1 : 0), -k * h / 8]); line(c, '#cfd8e2', 5, ...pts); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + t * 0.3; oval(c, x + Math.cos(a) * 18, -h - 16 + Math.sin(a) * 18, 11, 11, f, 4); } oval(c, x, -h - 16, 15, 15, '#fff3c0', 4); face(c, x, -h - 17, 0.45, true); }); } },
    { id: 'gem', name: '水晶岛', say: '亮晶晶的水晶岛！阳光一照，彩虹就来啦！', col: ['#d2f0ee', '#8fcac8', '#7a86b8'],
      draw(c, t, p) { c.save(); c.globalAlpha = 0.55 + Math.sin(t * 1.5) * 0.15 + p * 0.3; ['#ff9f8a', '#ffd25e', '#8fdc9a', '#8fbdf0'].forEach((k, i) => { c.strokeStyle = k; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 118 - i * 7, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }); c.restore(); for (const [x, h, w, f, r] of [[-46, 58, 17, '#a5d8ff', -0.25], [46, 52, 16, '#b8f0d0', 0.25], [0, 88, 23, '#d0c4ff', 0]]) { c.save(); c.translate(x, 2); c.rotate(r + Math.sin(p * 16) * p * 0.08); c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -h * 0.68); c.lineTo(0, -h); c.lineTo(w, -h * 0.68); c.lineTo(w, 0); c.closePath(); blob(c, f, 5); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(-w * 0.6, -6); c.lineTo(-w * 0.6, -h * 0.64); c.lineTo(-w * 0.1, -h * 0.84); c.lineTo(-w * 0.1, -6); c.fill(); c.restore(); } } }
  ];

  // 小岛的底座：岩石、草地和垫在下面的云。s=1 约 240 宽
  function base(c, [top, edge, rock]) {
    c.lineJoin = c.lineCap = 'round';
    c.beginPath(); c.moveTo(-104, 8); c.bezierCurveTo(-84, 44, -58, 38, -40, 62); c.quadraticCurveTo(-12, 96, 14, 74); c.quadraticCurveTo(38, 78, 54, 48); c.bezierCurveTo(70, 34, 92, 38, 104, 8); c.closePath(); blob(c, rock, 5);
    c.beginPath(); c.moveTo(-116, 4); c.bezierCurveTo(-112, -30, 112, -30, 116, 4); for (let i = 0; i < 6; i++) { const a = 116 - i * 232 / 6, b = a - 232 / 6; c.bezierCurveTo(a, 26, b, 26, b, 5); } c.closePath(); blob(c, edge, 5);
    c.beginPath(); c.ellipse(0, -7, 104, 13, 0, 0, TAU); c.fillStyle = top; c.fill();
  }
  const pillows = c => { for (const [x, y, s] of [[-74, 42, 0.36], [76, 44, 0.33]]) CP.art.cloud(c, x, y, s, {}); };
  // 小信箱：送到过好天气的岛就挂上一只，加入送信的路线
  function mailbox(c, x, y, col, t, p) {
    line(c, '#e6b06a', 7, [x, y], [x, y - 34]); c.beginPath(); c.moveTo(x - 20, y - 32); c.lineTo(x - 20, y - 52); c.arc(x, y - 52, 20, Math.PI, 0); c.lineTo(x + 20, y - 32); c.closePath(); blob(c, col, 5);
    rr(c, x - 11, y - 54, 22, 6, 3); c.fillStyle = '#fff'; c.fill(); c.save(); c.translate(x + 20, y - 42); c.rotate(Math.sin(t * 3) * 0.08 - p); line(c, '#ffd84d', 4, [0, 0], [0, -20]); c.restore();
  }
  // stage 1 刚找到，2 收到了好天气。o：{ col 信箱颜色, play 点它后的晃动 }
  function land(c, L, x, y, s, stage, o = {}) {
    const t = CP.time, p = o.play || 0; c.save(); c.translate(x, y + Math.sin(t * 1.3 + x * 0.01) * 5); c.scale(s, s);
    base(c, L.col); if (stage > 1) for (const [a, b, f] of [[-92, 2, '#fff'], [-30, 8, '#ffd84d'], [36, 9, '#ff9f8a'], [70, 4, '#fff']]) { for (let i = 0; i < 5; i++) { const q = i * TAU / 5; c.fillStyle = f; c.beginPath(); c.arc(a + Math.cos(q) * 5, b + Math.sin(q) * 5, 4, 0, TAU); c.fill(); } c.fillStyle = '#ffb52e'; c.beginPath(); c.arc(a, b, 3, 0, TAU); c.fill(); }
    c.save(); c.translate(0, -8); L.draw(c, t + Math.abs(x) % 100, p); c.restore();
    if (stage > 1) { mailbox(c, 98, 2, o.col || '#ff8a5c', t, p); CP.art.bird(c, -96, -30 - Math.abs(Math.sin(p * 9)) * p * 40, 0.42, { flap: p > 0, happy: true }); }
    pillows(c); c.restore();
  }
  // 任务发生的小岛（js/places/）：底座、地标，做完过几次就多几面小旗。play 是点它之后的晃动
  function site(c, id, x, y, s, o = {}) {
    const L = CP.places[id], n = Math.min(3, CP.save.medals[id] || 0), t = CP.time + Math.abs(L.x) % 100; c.save(); c.translate(x, y + Math.sin(CP.time * 1.3 + L.x * 0.01) * 5); c.scale(s, s);
    base(c, L.col); c.save(); c.translate(0, -8); L.draw(c, t, o.play || 0, n); c.restore();
    for (let i = 0; i < n; i++) { c.save(); c.translate([-102, 102, 80][i], [2, 2, 12][i]); const w = Math.sin(t * 3 + i) * 3; line(c, '#fff3d2', 4, [0, 0], [0, -34]); c.beginPath(); c.moveTo(1, -36); c.quadraticCurveTo(14, -40 + w, 25, -29 + w); c.quadraticCurveTo(12, -24 + w, 1, -20); c.closePath(); blob(c, CP.missions[id].color, 4); c.restore(); }
    pillows(c); c.restore();
  }
  // 天心岛：左边机库，右边云朵邮局（门口挂铃铛），中间停机坪；inside(c) 画停机坪上的主角
  CP.homeland = (c, x, y, s, inside) => {
    const t = CP.time; c.save(); c.translate(x, y + Math.sin(t * 1.3) * 4); c.scale(s, s); base(c, G);
    c.beginPath(); c.moveTo(-98, -4); c.lineTo(-98, -44); c.bezierCurveTo(-96, -86, -26, -86, -24, -44); c.lineTo(-24, -4); c.closePath(); blob(c, '#ff9f5c', 5);
    c.beginPath(); c.moveTo(-86, -4); c.lineTo(-86, -40); c.bezierCurveTo(-84, -70, -38, -70, -36, -40); c.lineTo(-36, -4); c.closePath(); blob(c, '#fff3d2', 4);
    box(c, 40, -56, 54, 54, 6, '#fff1d0'); c.beginPath(); c.moveTo(32, -54); c.lineTo(67, -88); c.lineTo(102, -54); c.closePath(); blob(c, '#5aa9ee', 5); box(c, 58, -30, 18, 28, 8, '#7cc7ae');
    line(c, '#8a6a4f', 3, [67, -88], [67, -98]); c.save(); c.translate(67, -100); c.scale(Math.cos(t * 7), 1); rr(c, -20, -4, 40, 7, 3); blob(c, '#ffd84d', 4); c.restore();
    c.save(); c.translate(100, -44); c.rotate(Math.sin(t * 2.4) * 0.14); c.beginPath(); c.moveTo(-4, -4); c.quadraticCurveTo(-5, 7, -9, 11); c.lineTo(9, 11); c.quadraticCurveTo(5, 7, 4, -4); c.closePath(); blob(c, '#ffd84d', 4); c.restore();
    if (inside) inside(c); pillows(c); c.restore();
  };

  // ---------- 无限地图 ----------
  const CX = 1000, CY = 900, HOME = [640, 395], memo = new Map();
  const known = { home: [0, 0] }; for (const id in CP.islands) known[id] = [(CP.islands[id].x - HOME[0]) * 2.6, (CP.islands[id].y - HOME[1]) * 3];
  const hash = (a, b, n) => { let h = Math.imul(a + 7919, 374761393) ^ Math.imul(b + 104729, 668265263) ^ Math.imul(n + 1, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const NEEDS = ['rain', 'sun', 'snow', 'wind', 'light'];
  function at(cx, cy) {
    const key = cx + ',' + cy; if (memo.has(key)) return memo.get(key);
    const x = cx * CX + (hash(cx, cy, 1) - 0.5) * 380, y = cy * CY + (hash(cx, cy, 2) - 0.5) * 320; let q = null;
    if (!(Math.abs(x) < 1750 && Math.abs(y) < 1300) && hash(cx, cy, 3) < 0.66) { // 挨着的岛不重样；找到过的岛按存档里记的种类，以后加了新种类也不会变样
      const n = CP.lands.length, k = (((cx * 5 + cy * 3) % n) + n) % n, a = hash(cx, cy, 6) * TAU, got = CP.save.lands[key];
      q = { key, x, y, land: (got && CP.lands.find(l => l.id === got[0])) || CP.lands[k], need: NEEDS[Math.floor(hash(cx, cy, 5) * 5)], gx: x + Math.cos(a) * 400, gy: y + Math.sin(a) * 330 };
    }
    if (memo.size > 3000) memo.clear(); memo.set(key, q); return q;
  }
  const within = (l, t, r, b) => { const out = []; for (let i = Math.floor(l / CX); i <= Math.ceil(r / CX); i++) for (let j = Math.floor(t / CY); j <= Math.ceil(b / CY); j++) { const q = at(i, j); if (q) out.push(q); } return out; };
  // 睡着的岛盖的云被子：每朵云的位置
  const PUFF = [[-95, 6], [-52, -52], [4, -84], [62, -50], [100, 4], [34, 16], [-32, 12]];
  // 屏幕边上的圆气泡，尖角朝 a 指着方向；draw(ctx) 画里面的图案
  function pin(c, x, y, a, draw) {
    const go = (f) => { c.beginPath(); f(); c.fillStyle = '#ffffffee'; c.fill(); };
    c.save(); c.translate(x, y); c.save(); c.rotate(a); go(() => { c.moveTo(44, -22); c.lineTo(74 + Math.sin(CP.time * 5) * 4, 0); c.lineTo(44, 22); c.closePath(); }); c.restore(); go(() => c.arc(0, 0, 54, 0, TAU)); draw(c); c.restore();
  }
  // 还没找到的岛：云缝里透出暖暖的光（glow，画在云被子下面），云上面有小星星一闪一闪（sparkle，画在云被子上面），
  // 看得出“这团云里有东西”。a 是透明度
  function glow(c, x, y, s, a = 1) {
    const k = (0.8 + Math.sin(CP.time * 2.2 + x * 0.01) * 0.2) * a; c.save(); c.translate(x, y); c.scale(s, s);
    const g = c.createRadialGradient(0, -20, 20, 0, -20, 215); g.addColorStop(0, `rgba(255,226,120,${k})`); g.addColorStop(0.6, `rgba(255,222,100,${0.5 * k})`); g.addColorStop(1, 'rgba(255,220,110,0)');
    c.fillStyle = g; c.fillRect(-250, -270, 500, 500); c.restore();
  }
  function sparkle(c, x, y, s, a = 1) {
    c.save(); c.translate(x, y); c.scale(s, s);
    [[-140, -78], [128, -100], [6, -168], [-70, 40], [96, 30]].forEach(([px, py], i) => { const q = Math.max(0, Math.sin(CP.time * 2.6 + i * 1.9 + x * 0.01)); if (q < 0.05) return; c.globalAlpha = Math.min(1, q * 1.4) * a; CP.art.star(c, px, py, 12 + q * 12, { glow: false }); });
    c.restore();
  }
  CP.world = { known, at, within, hash, drawLand: land, site, PUFF, pin, glow, sparkle };
})();
