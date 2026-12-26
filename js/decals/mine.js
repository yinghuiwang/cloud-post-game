// 自己画的贴花：三张，画的是一笔一笔的线，存在单独的 cloud-post-draw 里（和存档分开，画多了也不会挤掉贴纸）
// 一笔：[颜色, x0, y0, x1, y1, …]，坐标以贴花的半径为 1
(function () {
  'use strict';
  const CP = window.CP, KEY = 'cloud-post-draw', TAU = Math.PI * 2, IDS = ['my1', 'my2', 'my3'], cache = {};
  let all = {};
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === 'object') for (const id of IDS) if (Array.isArray(d[id])) all[id] = d[id].filter(s => Array.isArray(s) && typeof s[0] === 'string').slice(0, 60); } catch { /* 坏了就当没画过 */ }
  // 把笔画画进半径 r 的圆里（圆心在原点）
  function strokes(c, list, r) {
    c.save(); c.lineCap = c.lineJoin = 'round'; c.lineWidth = r * 0.1;
    for (const s of list) { c.strokeStyle = s[0]; c.beginPath(); c.moveTo(s[1] * r, s[2] * r); for (let i = 3; i < s.length; i += 2) c.lineTo(s[i] * r, s[i + 1] * r); if (s.length < 5) c.lineTo(s[1] * r + 0.01, s[2] * r); c.stroke(); }
    c.restore();
  }
  function image(id) { // 画一次存成小图，之后只贴图
    if (cache[id]) return cache[id];
    const cv = cache[id] = document.createElement('canvas'); cv.width = cv.height = 192; const g = cv.getContext('2d');
    g.translate(96, 96); g.beginPath(); g.arc(0, 0, 90, 0, TAU); g.fillStyle = '#fffdf6'; g.fill(); g.save(); g.clip(); strokes(g, all[id] || [], 90); g.restore();
    g.lineWidth = 9; g.strokeStyle = '#22304d'; g.stroke();
    return cv;
  }
  CP.sketch = {
    ids: IDS, strokes, has: id => !!(all[id] && all[id].length), get: id => (all[id] || []).map(s => s.slice()),
    set(id, list) { all[id] = list.slice(0, 60); delete cache[id]; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* 无痕模式 */ } }
  };
  IDS.forEach(id => CP.hero.decal(id, { mine: true, draw(c, r) { if (CP.sketch.has(id)) c.drawImage(image(id), -r, -r, r * 2, r * 2); } }));
})();
