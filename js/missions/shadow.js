// 任务：影子配对（默默）。傍晚的影子小剧场，把物品拖到形状一样的影子上，它就活过来演一小段；三幕之后一起谢幕
(function () {
  'use strict';
  const CP = window.CP;
  const { at, mission, pack, lines, say, blob, rr, face, dots, handTap, handDrag, clamp, dist, sfx, burst, INK, TAU } = CP.kit;
  const PI = Math.PI;

  lines({
    'shadow.hello': say('momo', '小剧场要开演啦。小队长，帮物品找到它的影子吧！', '你看，幕布上有影子。它们是谁的呢？'),
    'shadow.hint': say('momo', '看看它的样子，拖到一样的影子上。', '哪个影子和它长得一样呀？'),
    'shadow.pick': say('momo', '选好啦，再点一点它的影子。'),
    'shadow.miss': say('momo', '嗯……样子不太像。我们再看一看。', '没关系，换一个影子试试吧。'),
    'shadow.turn': say('momo', '第二幕！影子歪过来啦，还认得出来吗？'),
    'shadow.more': say('momo', '最后一幕，影子变多啦，还会晃呢！'),
    'shadow.umbrella': say('momo', '是小雨伞！滴滴答答，它转起来啦。'),
    'shadow.can': say('momo', '是浇水壶！哗啦啦，花儿喝饱啦。'),
    'shadow.hat': say('momo', '是大草帽！它跳得好高呀。'),
    'shadow.boat': say('momo', '是小帆船！摇呀摇，开船啦。'),
    'shadow.key': say('momo', '是金钥匙！咔嗒，亮晶晶的。'),
    'shadow.mill': say('momo', '是小风车！呼呼呼，转得真欢。'),
    'shadow.glove': say('momo', '是厚手套！它在跟你打招呼呢。'),
    'shadow.kite': say('momo', '是风筝！飞呀飞，飞起来啦。'),
    'shadow.ladder': say('momo', '是小梯子！哈，它会自己走路。'),
    'shadow.glasses': say('momo', '是大眼镜！它冲你眨眼睛呢。'),
    'shadow.bell': say('momo', '是小铃铛！叮铃铃，真好听。'),
    'shadow.guitar': say('momo', '是小吉他！它给我们弹首歌。'),
    'shadow.end': say('momo', '大家一起谢幕啦！小队长，你的眼睛真亮。', '演出成功！嘻嘻，我都舍不得走啦。')
  });

  // ---------- 十二件物品 ----------
  // 内容表 shadow：每局用七到十二件，按完成次数接着往下轮。再加一件，在新文件里 pack('shadow', [{ … }]) 就行
  //   id     同时要登记台词「shadow.<id>」，配对成功时说
  //   col    代表色
  //   draw(c, p, k)     画在 ±70 的格子里；p 是动作进度，k 是动作幅度。k 为 0 时就是静止的样子，影子也用它来画，外形要好认
  //   extra(c, t, k)    活过来时旁边的小特效
  //   face   [x, y, 大小]，活过来后的表情；自己在 draw 里画了表情就不写，或者写 own: true
  //   follow(c, p, k)   身体会动时，让表情跟着动：和 draw 里一样的平移、旋转。不动就不写
  const shp = (c, col, path, lw) => { c.beginPath(); path(); blob(c, col, lw); };
  const shine = (c, path, w, a) => { c.save(); c.beginPath(); path(); c.strokeStyle = 'rgba(255,255,255,' + (a || 0.6) + ')'; c.lineWidth = w || 6; c.lineCap = 'round'; c.stroke(); c.restore(); };
  const bar = (c, pts, w, col) => { for (const [ww, cc] of [[w + 9, INK], [w, col]]) { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.strokeStyle = cc; c.lineWidth = ww; c.lineCap = c.lineJoin = 'round'; c.stroke(); } };
  const inside = (c, path, paint) => { c.save(); c.beginPath(); path(); c.clip(); paint(); c.restore(); };
  function drop(c, x, y, r, col) { c.beginPath(); c.moveTo(x, y - r * 1.7); c.quadraticCurveTo(x + r * 1.2, y - r * 0.2, x + r * 0.7, y + r * 0.5); c.arc(x, y + r * 0.3, r * 0.75, 0.2, PI - 0.2); c.quadraticCurveTo(x - r * 1.2, y - r * 0.2, x, y - r * 1.7); c.fillStyle = col; c.fill(); }
  function note(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = c.fillStyle = col; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(8, 8); c.lineTo(8, -22); c.quadraticCurveTo(14, -12, 22, -12); c.stroke(); c.beginPath(); c.ellipse(0, 9, 10, 7, -0.4, 0, TAU); c.fill(); c.restore(); }

  const ITEMS = {
    umbrella: {
      col: '#ff8a5c', face: [0, -26, 0.8],
      draw(c, p, k) {
        bar(c, [[0, -20], [0, 48]], 7, '#c98a4b');
        for (const [w, s] of [[16, INK], [7, '#c98a4b']]) { c.beginPath(); c.arc(-13, 48, 13, 0, PI); c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }
        const top = () => { c.moveTo(-70, 4); c.bezierCurveTo(-64, -84, 64, -84, 70, 4); for (const x of [46, 0, -46]) c.quadraticCurveTo(x, -14, x - 23, 4); c.closePath(); };
        shp(c, '#fff', () => c.rect(-3, -70, 6, 12), 5);
        shp(c, '#ff8a5c', top);
        inside(c, top, () => { for (let i = 0; i < 4; i++) { const a = -PI / 2 + (i * PI / 2 + p * 3) % TAU, x = Math.sin(a) * 74, z = Math.cos(a); if (z <= 0) continue; c.beginPath(); c.moveTo(0, -66); c.quadraticCurveTo(x * 1.05, -52, x, 12); c.lineTo(x * 0.62 + (x < 0 ? 28 : -28) * 0.4, 12); c.quadraticCurveTo(x * 0.6, -50, 0, -66); c.fillStyle = '#ffd76e'; c.fill(); } });
        c.beginPath(); top(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); shine(c, () => c.arc(-6, 2, 56, 1.12 * PI, 1.32 * PI));
      },
      extra(c, t, k) { for (let i = 0; i < 7; i++) { const q = (t * 1.3 + i * 0.37) % 1, x = -78 + i * 26; c.globalAlpha = k * (1 - q); drop(c, x + (q > 0.55 ? (x < 0 ? -1 : 1) * (q - 0.55) * 50 : 0), q < 0.55 ? -122 + q * 110 : -62 - Math.sin((q - 0.55) / 0.45 * PI) * 16, 7, '#5fb4ee'); } }
    },
    can: {
      col: '#5bb6e0', face: [6, 20, 0.85],
      follow(c, p, k) { c.translate(0, -14 * k); c.rotate(-0.34 * k * (0.7 + 0.3 * Math.sin(p * 4))); },
      draw(c, p, k) {
        c.save(); c.translate(0, -14 * k); c.rotate(-0.34 * k * (0.7 + 0.3 * Math.sin(p * 4)));
        for (const [w, s] of [[21, INK], [11, '#ffcf5a']]) { c.beginPath(); c.moveTo(40, -20); c.bezierCurveTo(84, -44, 84, 46, 40, 36); c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }
        shp(c, '#5bb6e0', () => { c.moveTo(-26, 40); c.lineTo(-62, -22); c.lineTo(-50, -30); c.lineTo(-20, 2); c.closePath(); });
        shp(c, '#ffcf5a', () => { c.moveTo(-74, -20); c.lineTo(-48, -42); c.lineTo(-42, -30); c.lineTo(-64, -12); c.closePath(); });
        shp(c, '#3f93c4', () => c.ellipse(8, -26, 34, 11, 0, 0, TAU));
        shp(c, '#5bb6e0', () => { c.moveTo(-26, -26); c.quadraticCurveTo(8, -10, 42, -26); c.lineTo(48, 46); c.quadraticCurveTo(8, 64, -32, 46); c.closePath(); });
        shine(c, () => { c.moveTo(-15, -6); c.lineTo(-18, 34); }); c.restore();
      },
      extra(c, t, k) { for (let i = 0; i < 8; i++) { const q = (t * 1.5 + i / 8) % 1; c.globalAlpha = k * Math.min(1, (1 - q) * 3); drop(c, -80 - q * 26 + (i % 3) * 7, -8 + q * q * 74, 6.5, '#8fdcff'); }
        c.globalAlpha = k; c.save(); c.translate(-104, 74); c.strokeStyle = '#4f9f5b'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -30 * k); c.stroke(); c.translate(0, -30 * k); c.scale(k, k); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(Math.cos(i * TAU / 5 + t) * 10, Math.sin(i * TAU / 5 + t) * 10, 8, 0, TAU); c.fillStyle = '#ff9f5a'; c.fill(); } c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fillStyle = '#fff3b0'; c.fill(); c.restore(); }
    },
    hat: {
      col: '#f2c766', face: [0, 2, 0.7],
      follow(c, p, k) { c.translate(0, -Math.abs(Math.sin(p * 5)) * 26 * k); c.rotate(Math.sin(p * 5) * 0.12 * k); },
      draw(c, p, k) {
        const h = Math.abs(Math.sin(p * 5)) * 26 * k; c.save(); c.translate(0, -h); c.rotate(Math.sin(p * 5) * 0.12 * k);
        shp(c, '#f2c766', () => c.ellipse(0, 26, 72, 20, 0, 0, TAU));
        const dome = () => { c.moveTo(-40, 24); c.bezierCurveTo(-42, -40, -28, -48, -8, -44); c.quadraticCurveTo(0, -38, 8, -44); c.bezierCurveTo(28, -48, 42, -40, 40, 24); c.quadraticCurveTo(0, 38, -40, 24); };
        shp(c, '#f8d784', dome); inside(c, dome, () => { c.fillStyle = '#e8705c'; c.beginPath(); c.moveTo(-60, 6); c.quadraticCurveTo(0, 26, 60, 6); c.lineTo(60, 60); c.lineTo(-60, 60); c.fill(); }); c.beginPath(); dome(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
        shine(c, () => { c.moveTo(-26, -12); c.quadraticCurveTo(-26, -28, -17, -31); }); shine(c, () => c.ellipse(0, 26, 60, 12, 0, 0.6 * PI, 0.85 * PI), 5, 0.5); c.restore();
      },
      extra(c, t, k) { for (let i = 0; i < 5; i++) { const q = (t * 0.9 + i / 5) % 1, a = -PI / 2 + (i - 2) * 0.5; c.globalAlpha = k * (1 - q); CP.art.star(c, Math.cos(a) * (50 + q * 62), 30 + Math.sin(a) * (70 + q * 80), 12, {}); } }
    },
    boat: {
      col: '#e8705c', face: [0, 42, 0.62],
      follow(c, p, k) { c.translate(0, Math.sin(p * 4) * 6 * k); c.rotate(Math.sin(p * 3) * 0.17 * k); },
      draw(c, p, k) {
        c.save(); c.translate(0, Math.sin(p * 4) * 6 * k); c.rotate(Math.sin(p * 3) * 0.17 * k);
        bar(c, [[-4, -62], [-4, 24]], 6, '#c98a4b');
        shp(c, '#fff6dd', () => { c.moveTo(5, -58); c.quadraticCurveTo(52, -26, 54, 14); c.lineTo(5, 14); c.closePath(); });
        shp(c, '#ffd05e', () => { c.moveTo(-13, -44); c.quadraticCurveTo(-42, -18, -46, 14); c.lineTo(-13, 14); c.closePath(); });
        shp(c, '#5fc3b0', () => { c.moveTo(-4, -70); c.lineTo(18, -62); c.lineTo(-4, -55); c.closePath(); }, 4);
        shp(c, '#e8705c', () => { c.moveTo(-70, 22); c.lineTo(70, 22); c.quadraticCurveTo(60, 62, 36, 64); c.lineTo(-38, 64); c.quadraticCurveTo(-60, 58, -70, 22); c.closePath(); });
        shine(c, () => { c.moveTo(-54, 32); c.lineTo(-30, 32); }); c.restore();
      },
      extra(c, t, k) { c.globalAlpha = k; for (const [y, col, v] of [[64, '#8fd3f2', 3], [76, '#4fa9dc', -2.4]]) { c.beginPath(); c.moveTo(-96, y + 18); for (let x = -96; x <= 96; x += 8) c.lineTo(x, y + Math.sin(x / 13 + t * v) * 5); c.lineTo(96, y + 18); c.closePath(); c.fillStyle = col; c.fill(); } }
    },
    key: {
      col: '#ffc845', face: [0, -30, 0.72],
      follow(c, p, k) { c.rotate(Math.sin(p * 4) * 0.75 * k); },
      draw(c, p, k) {
        c.save(); c.rotate(Math.sin(p * 4) * 0.75 * k);
        shp(c, '#ffc845', () => { c.moveTo(-9, -6); c.lineTo(9, -6); c.lineTo(9, 24); c.lineTo(34, 24); c.lineTo(34, 38); c.lineTo(20, 38); c.lineTo(20, 46); c.lineTo(34, 46); c.lineTo(34, 62); c.lineTo(9, 62); c.lineTo(0, 70); c.lineTo(-9, 62); c.closePath(); });
        shp(c, '#ffc845', () => { for (const [x, y, q] of [[-21, -20, 22], [21, -20, 22], [0, -46, 24]]) { c.moveTo(x + q, y); c.arc(x, y, q, 0, TAU); } }); // 三叶形的柄
        c.fillStyle = '#ffd96e'; for (const [x, y, q] of [[-21, -20, 19.5], [21, -20, 19.5], [0, -46, 21.5], [0, -27, 16]]) { c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); }
        shine(c, () => c.arc(0, -46, 15, 1.05 * PI, 1.5 * PI)); shine(c, () => { c.moveTo(-3, 10); c.lineTo(-3, 52); }, 5); c.restore();
      },
      extra(c, t, k) { for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t * 0.8; c.globalAlpha = k * Math.max(0, Math.sin(t * 6 + i * 2.1)); CP.art.star(c, Math.cos(a) * 82, Math.sin(a) * 78, 11, { color: '#fff0a0' }); } }
    },
    mill: {
      col: '#5fc3b0', face: [0, -22, 0.42],
      draw(c, p, k) {
        bar(c, [[0, -18], [0, 66]], 7, '#c98a4b'); c.save(); c.translate(0, -22); c.rotate(p * 7);
        ['#ff8a5c', '#ffd05e', '#5fc3b0', '#6fb0f2'].forEach(q => { shp(c, q, () => { c.moveTo(0, 0); c.lineTo(0, -50); c.quadraticCurveTo(40, -48, 38, -14); c.closePath(); }); shp(c, 'rgba(255,255,255,.45)', () => { c.moveTo(0, 0); c.lineTo(0, -46); c.lineTo(15, -16); c.closePath(); }, 0); c.rotate(PI / 2); });
        c.restore(); shp(c, '#fff3d0', () => c.arc(0, -22, k > 0 ? 15 : 9, 0, TAU), 4);
      },
      extra(c, t, k) { c.strokeStyle = '#7cc4dd'; c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const q = (t * 0.9 + i * 0.27) % 1, y = -66 + i * 34; c.globalAlpha = k * Math.sin(q * PI) * 0.8; c.beginPath(); c.moveTo(-118 + q * 90, y); c.quadraticCurveTo(-98 + q * 90, y - 9, -78 + q * 90, y); c.stroke(); } }
    },
    glove: {
      col: '#6f9bea', face: [6, -10, 0.8],
      follow(c, p, k) { c.translate(0, 58); c.rotate(Math.sin(p * 8) * 0.3 * k); c.translate(0, -58); },
      draw(c, p, k) {
        c.save(); c.translate(0, 58); c.rotate(Math.sin(p * 8) * 0.3 * k); c.translate(0, -58);
        shp(c, '#6f9bea', () => { c.moveTo(-28, 34); c.lineTo(-30, 12); c.bezierCurveTo(-74, -4, -70, -40, -48, -36); c.quadraticCurveTo(-36, -32, -30, -20); c.bezierCurveTo(-34, -80, 46, -86, 46, -20); c.lineTo(42, 34); c.closePath(); });
        shp(c, '#fff3d6', () => { c.roundRect ? c.roundRect(-38, 32, 90, 32, 13) : c.rect(-38, 32, 90, 32); });
        for (const x of [-18, 0, 18, 34]) { c.beginPath(); c.moveTo(x, 40); c.lineTo(x, 56); c.strokeStyle = '#e6c793'; c.lineWidth = 5; c.stroke(); }
        shine(c, () => c.arc(6, -20, 30, 1.1 * PI, 1.4 * PI)); c.restore();
      },
      extra(c, t, k) { c.strokeStyle = '#ffb648'; c.lineWidth = 6; c.lineCap = 'round'; c.globalAlpha = k * (0.5 + 0.5 * Math.sin(t * 8)); for (const s of [-1, 1]) for (const r of [70, 88]) { c.beginPath(); c.arc(0, -10, r + 8, s > 0 ? -0.95 : PI + 0.5, s > 0 ? -0.5 : PI + 0.95); c.stroke(); } }
    },
    kite: {
      col: '#ffb14a', face: [0, -20, 0.75],
      follow(c, p, k) { c.translate(Math.sin(p * 2.2) * 20 * k, (Math.cos(p * 4.4) * 9 - 12) * k); c.rotate(Math.sin(p * 2.2) * 0.2 * k); },
      draw(c, p, k) {
        c.save(); c.translate(Math.sin(p * 2.2) * 20 * k, (Math.cos(p * 4.4) * 9 - 12) * k); c.rotate(Math.sin(p * 2.2) * 0.2 * k);
        c.beginPath(); c.moveTo(0, 34); const w = x => Math.sin(x / 7 - p * 7) * 6 * k; for (let y = 34; y <= 70; y += 4) c.lineTo(Math.sin((y - 34) / 11) * 14 + w(y), y); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
        for (const [x, y, q] of [[14, 50, '#5fc3b0'], [0, 68, '#e8705c']]) shp(c, q, () => { const X = x + w(y); c.moveTo(X, y); c.lineTo(X - 15, y - 8); c.lineTo(X - 15, y + 8); c.lineTo(X + 15, y - 8); c.lineTo(X + 15, y + 8); c.closePath(); }, 4);
        const d = () => { c.moveTo(0, -72); c.lineTo(46, -22); c.lineTo(0, 36); c.lineTo(-46, -22); c.closePath(); };
        shp(c, '#ffb14a', d); inside(c, d, () => { c.fillStyle = '#6fb0f2'; c.fillRect(0, -80, 60, 58); c.fillRect(-60, -22, 60, 70); }); c.beginPath(); d(); c.moveTo(0, -70); c.lineTo(0, 34); c.moveTo(-44, -22); c.lineTo(44, -22); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
        shp(c, '#fff3d6', () => c.arc(0, -16, k > 0 ? 25 : 12, 0, TAU), 4); c.restore();
      },
      extra(c, t, k) { for (let i = 0; i < 2; i++) { c.globalAlpha = 0.85 * k; CP.art.cloud(c, (i ? 86 : -88) + Math.sin(t + i) * 8, i ? -34 : 26, 0.36, {}); } }
    },
    ladder: {
      col: '#d99a54', face: [0, -3, 0.62],
      follow(c, p, k) { const q = Math.sin(p * 6); c.translate(q * 14 * k, -Math.abs(q) * 7 * k + 66); c.rotate(q * 0.13 * k); c.translate(0, -66); },
      draw(c, p, k) {
        const s = Math.sin(p * 6); c.save(); c.translate(s * 14 * k, -Math.abs(s) * 7 * k + 66); c.rotate(s * 0.13 * k); c.translate(0, -66);
        for (const y of [-46, -16, 14, 44]) bar(c, [[-28 - y * 0.12, y], [28 + y * 0.12, y]], 8, '#ffd98f');
        for (const q of [-1, 1]) { bar(c, [[q * 23, -66], [q * 38, 64]], 9, '#d99a54'); shine(c, () => { c.moveTo(q * 24 - 2, -58); c.lineTo(q * 31 - 2, 0); }, 3, 0.5); }
        if (k > 0) shp(c, '#fff3d6', () => c.ellipse(0, -1, 27, 21, 0, 0, TAU), 4); c.restore();
      },
      extra(c, t, k) { c.fillStyle = '#e2cfa8'; for (let i = 0; i < 4; i++) { const q = (t * 1.4 + i / 4) % 1; c.globalAlpha = k * (1 - q) * 0.9; c.beginPath(); c.arc((i % 2 ? 1 : -1) * (46 + q * 36), 70 - q * 14, 6 + q * 9, 0, TAU); c.fill(); } }
    },
    glasses: {
      col: '#4fae9a',
      draw(c, p, k) {
        const b = Math.abs(Math.sin(p * 4)) * 14 * k; c.save(); c.translate(0, -b); c.rotate(Math.sin(p * 4) * 0.09 * k);
        for (const s of [-1, 1]) for (const [w, q] of [[17, INK], [8, '#4fae9a']]) { c.beginPath(); c.moveTo(s * 66, -8); c.quadraticCurveTo(s * 76, -34, s * 58, -40); c.strokeStyle = q; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); } // 折起来的镜腿
        for (const [w, q] of [[18, INK], [9, '#4fae9a']]) { c.beginPath(); c.arc(0, 2, 11, 1.1 * PI, 1.9 * PI); c.strokeStyle = q; c.lineWidth = w; c.stroke(); }
        for (const s of [-1, 1]) {
          c.beginPath(); c.arc(s * 38, 4, 27, 0, TAU); c.fillStyle = k > 0 ? '#f4fdff' : 'rgba(200,236,250,.55)'; c.fill();
          for (const [w, q] of [[18, INK], [9, '#4fae9a']]) { c.beginPath(); c.arc(s * 38, 4, 28, 0, TAU); c.strokeStyle = q; c.lineWidth = w; c.stroke(); }
          if (k > 0) { const wink = s > 0 && Math.sin(p * 3) > 0.5; c.beginPath(); if (wink) { c.arc(38, 9, 10, 1.1 * PI, 1.9 * PI); c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.stroke(); } else { c.arc(s * 38 + Math.sin(p * 2) * 5, 5, 10, 0, TAU); c.fillStyle = INK; c.fill(); c.beginPath(); c.arc(s * 38 + Math.sin(p * 2) * 5 - 3, 1, 3.5, 0, TAU); c.fillStyle = '#fff'; c.fill(); } }
          else shine(c, () => { c.moveTo(s * 38 - 10, 8); c.lineTo(s * 38 + 4, -8); }, 6, 0.9);
        }
        if (k > 0) { c.beginPath(); c.arc(0, 34, 13, 0.15 * PI, 0.85 * PI); c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.stroke(); } c.restore();
      },
      extra(c, t, k) { for (const s of [-1, 1]) { c.globalAlpha = k * Math.max(0, Math.sin(t * 5 + s)); CP.art.star(c, s * 74, -50, 13, { color: '#fff0a0' }); } }
    },
    bell: {
      col: '#ffd05e', face: [0, 2, 0.85],
      follow(c, p, k) { c.translate(0, -52); c.rotate(Math.sin(p * 8) * 0.42 * k); c.translate(0, 52); },
      draw(c, p, k) {
        const a = Math.sin(p * 8); c.save(); c.translate(0, -52); c.rotate(a * 0.42 * k); c.translate(0, 52);
        shp(c, '#e59a3c', () => c.arc(-a * 16 * k, 48, 14, 0, TAU));
        for (const [w, q] of [[17, INK], [8, '#e8705c']]) { c.beginPath(); c.arc(0, -54, 12, 0, TAU); c.strokeStyle = q; c.lineWidth = w; c.stroke(); }
        shp(c, '#ffd05e', () => { c.moveTo(-62, 44); c.bezierCurveTo(-38, 26, -46, -44, 0, -44); c.bezierCurveTo(46, -44, 38, 26, 62, 44); c.closePath(); });
        c.beginPath(); c.moveTo(-42, 29); c.lineTo(42, 29); c.strokeStyle = '#e59a3c'; c.lineWidth = 6; c.stroke();
        shine(c, () => { c.moveTo(-26, 12); c.quadraticCurveTo(-24, -20, -11, -29); }, 7); c.restore();
      },
      extra(c, t, k) { c.strokeStyle = '#ff9a4d'; c.lineWidth = 6; c.lineCap = 'round'; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const q = (t * 1.6 + i / 2) % 1; c.globalAlpha = k * (1 - q); c.beginPath(); c.arc(s * 40, 10, 34 + q * 34, s > 0 ? -0.5 : PI - 0.5, s > 0 ? 0.5 : PI + 0.5); c.stroke(); } }
    },
    guitar: {
      col: '#e08b4c', face: [0, 48, 0.55],
      draw(c, p, k) {
        c.save(); c.rotate(0.3 + Math.sin(p * 5) * 0.13 * k); c.translate(0, -4);
        shp(c, '#a86738', () => c.rect(-7, -56, 14, 56)); shp(c, '#c98a4b', () => { c.moveTo(-13, -72); c.lineTo(13, -72); c.lineTo(9, -50); c.lineTo(-9, -50); c.closePath(); });
        for (const s of [-1, 1]) shp(c, '#fff3d6', () => c.arc(s * 16, -62, 4.5, 0, TAU), 4);
        const body = () => { c.moveTo(0, -16); c.bezierCurveTo(38, -26, 40, 8, 27, 18); c.bezierCurveTo(56, 32, 46, 76, 0, 74); c.bezierCurveTo(-46, 76, -56, 32, -27, 18); c.bezierCurveTo(-40, 8, -38, -26, 0, -16); };
        shp(c, '#e9a05c', body); shp(c, '#6b4530', () => c.arc(0, 18, 12, 0, TAU), 4);
        c.strokeStyle = '#fff6e0'; c.lineWidth = 2.5; for (const x of [-4, 0, 4]) { c.beginPath(); c.moveTo(x, -50); c.quadraticCurveTo(x + Math.sin(p * 40 + x) * 4 * k, 0, x, 34); c.stroke(); }
        shine(c, () => { c.moveTo(-36, 46); c.quadraticCurveTo(-35, 34, -26, 28); }); if (k > 0) { face(c, 0, 50, 0.6, true); } c.restore();
      },
      own: true,
      extra(c, t, k) { for (let i = 0; i < 4; i++) { const q = (t * 0.7 + i / 4) % 1; c.globalAlpha = k * Math.sin(q * PI); note(c, (i % 2 ? 1 : -1) * (58 + q * 24) + Math.sin(t * 4 + i) * 6, 20 - q * 100, 0.9, ['#5fc3b0', '#ff8a5c', '#6f9bea', '#e59a3c'][i]); } }
    }
  };
  const ORDER = ['umbrella', 'key', 'boat', 'glove', 'mill', 'glasses', 'hat', 'bell', 'ladder', 'can', 'guitar', 'kite'];
  pack('shadow', ORDER.map(id => ({ id, ...ITEMS[id] })));
  const item = id => pack('shadow').find(q => q.id === id);

  // 物品本身的动作，表情跟着身体一起动
  function live(c, id, p, k) {
    const m = item(id); c.save(); m.draw(c, p, Math.max(0.001, k)); c.restore();
    if (m.own || !m.face) return;
    const [x, y, s] = m.face; c.save();
    if (m.follow) m.follow(c, p, k);
    face(c, x, y, s, true); c.restore();
  }

  // ---------- 贴图：物品、影子、发光轮廓只画一次 ----------
  const sharp = () => clamp(document.getElementById('game').width / CP.frame().w, 1, 3); // 主画布每个舞台单位有几个像素
  const BOX = 200, cache = {};
  function mk(w, h, k) { const n = document.createElement('canvas'); n.width = w * k; n.height = h * k; const c = n.getContext('2d'); c.scale(k, k); c.lineJoin = c.lineCap = 'round'; return c; }
  function sprite(id) {
    // 影子最大放大到约 1.5 倍，贴图按这个备足像素
    const PX = clamp(Math.ceil(sharp() * 3) / 2, 2, 3);
    if (cache[id] && cache[id].PX >= PX) return cache[id];
    const base = mk(BOX, BOX, PX); base.translate(BOX / 2, BOX / 2); item(id).draw(base, 0, 0);
    const tint = (col, k) => { const c = mk(BOX, BOX, k); c.drawImage(base.canvas, 0, 0, BOX, BOX); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, BOX, BOX); return c.canvas; };
    return (cache[id] = { PX, full: base.canvas, dark: tint('#4b4a78', PX), glow: tint('#ffd23f', 2), white: tint('#fffdf0', 2) });
  }
  const stamp = (c, img, s) => c.drawImage(img, -BOX / 2 * s, -BOX / 2 * s, BOX * s, BOX * s);

  // 幕布 SX SY SW SH；FOOT 台口木板；FX 台口比幕布宽出多少；LAMP 默默打灯的位置
  let SX, SW, SY, SH, CX, CY, FOOT, FX, LAMP;
  CP.onStage(() => { [SX, SW, SY, SH, FOOT, FX] = at([250, 860, 104, 352, 652, 58], [42, 636, 306, 504, 1108, 34]); CX = SX + SW / 2; CY = SY + SH / 2; LAMP = at([126, 330], [330, 186]); });
  function scenery(c, f) { // 傍晚的草坡和小戏台，画满整块屏幕
    const rnd = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); }; // 固定的随机数，星星和草不会排成一条线
    const D = at(0, 400), G = FOOT + 38; // D：远山和草坡往下挪多少；G：台脚
    const lin = (y0, y1, ...cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((q, i) => g.addColorStop(i / (cs.length - 1), q)); return g; };
    c.fillStyle = lin(0, 560 + D, '#2f3f77', '#4d6a9e', '#8fa3b8', '#f3b783', '#ffd9a0'); c.fillRect(f.l, f.t, f.w, f.h);
    const sky = 236 - f.t; for (let i = 0; i < 46 * f.w * sky / (1280 * 236); i++) { c.globalAlpha = 0.35 + (i * 37 % 60) / 100; c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(f.l + rnd(i) * f.w, f.t + rnd(i + 300) * (sky - 6) + 6, 1.4 + i % 3 * 0.8, 0, TAU); c.fill(); } c.globalAlpha = 1;
    const ux = at(1190, 640), uy = 452 + D, sun = c.createRadialGradient(ux, uy, 10, ux, uy, 190); sun.addColorStop(0, '#fff3c4'); sun.addColorStop(0.25, 'rgba(255,226,150,.9)'); sun.addColorStop(1, 'rgba(255,214,140,0)'); c.fillStyle = sun; c.fillRect(ux - 200, uy - 200, 400, 400);
    const hill = (y, a, v, col, o) => { y += D; c.beginPath(); c.moveTo(f.l - 16, f.b); for (let x = f.l - 16; x <= f.r + 16; x += 16) c.lineTo(x, y + Math.sin(x / v + o) * a); c.lineTo(f.r + 16, f.b); c.closePath(); c.fillStyle = col; c.fill(); };
    hill(470, 24, 150, '#6f86a0', 1); hill(508, 20, 110, '#4f7a83', 3);
    for (const [x, y, s] of at([[40, 498, 1], [196, 512, 0.8], [1240, 500, 0.9], [-110, 506, 1.1], [-210, 512, 0.8], [1390, 506, 1], [1490, 512, 0.8]], [[-44, 900, 1], [-96, 912, 0.8], [768, 900, 0.9], [830, 912, 1]])) { c.fillStyle = '#3b5f6d'; c.fillRect(x - 5, y, 10, 52); for (const [dx, dy, r] of [[0, -26, 34], [-22, 0, 25], [22, 0, 25]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill(); } }
    c.fillStyle = lin(540 + D, CP.H, '#5d9a72', '#3c7660'); c.beginPath(); c.moveTo(f.l, f.b); for (let x = f.l; x <= f.r + 16; x += 16) c.lineTo(x, D + 547 + 19 * ((x - CP.W / 2) / 640) ** 2); c.lineTo(f.r + 16, f.b); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(190,230,150,.5)'; c.lineWidth = 4; const gh = f.b - 6 - 590 - D; for (let i = 0; i < 44 * f.w * gh / (1280 * 124); i++) { const x = f.l + rnd(i + 600) * f.w, y = 590 + D + rnd(i + 900) * gh; c.beginPath(); c.moveTo(x - 6, y - 9); c.lineTo(x, y); c.lineTo(x + 6, y - 10); c.stroke(); }
    // 台子
    c.fillStyle = 'rgba(25,40,60,.25)'; c.beginPath(); c.ellipse(CX, G, SW / 2 + at(70, 34), 26, 0, 0, TAU); c.fill();
    c.fillStyle = lin(SY + SH + 60, G, '#e6b277', '#c98d55'); c.beginPath(); c.moveTo(SX - 24, SY + SH + 12); c.lineTo(SX + SW + 24, SY + SH + 12); c.lineTo(SX + SW + FX, FOOT + 4); c.lineTo(SX - FX, FOOT + 4); c.closePath(); blob(c, c.fillStyle, 6);
    c.strokeStyle = 'rgba(120,75,45,.32)'; c.lineWidth = 3; for (let i = 1; i < 9; i++) { const k = i / 9; c.beginPath(); c.moveTo(SX - 24 + (SW + 48) * k, SY + SH + 14); c.lineTo(SX - FX + (SW + FX * 2) * k, FOOT + 2); c.stroke(); }
    c.fillStyle = 'rgba(80,50,60,.2)'; c.fillRect(SX - 20, SY + SH + 14, SW + 40, 18);
    rr(c, SX - FX - 4, FOOT, SW + FX * 2 + 8, 40, 10); blob(c, '#a96c42', 6); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(SX - FX + 4, FOOT + 6, SW + FX * 2 - 8, 7);
    // 幕布：灯照得中间最亮
    rr(c, SX - 22, SY - 22, SW + 44, SH + 44, 18); blob(c, '#a96c42', 6); rr(c, SX - 8, SY - 8, SW + 16, SH + 16, 10); c.fillStyle = '#7c4a32'; c.fill();
    const g = c.createRadialGradient(CX - at(60, 0), CY - at(0, 60), 60, CX, CY, at(540, 460)); g.addColorStop(0, '#fffbe6'); g.addColorStop(0.55, '#ffeebb'); g.addColorStop(1, '#f2c283'); c.fillStyle = g; c.fillRect(SX, SY, SW, SH);
    c.strokeStyle = 'rgba(180,120,60,.07)'; c.lineWidth = 2; for (let y = SY + 8; y < SY + SH; y += 11) { c.beginPath(); c.moveTo(SX, y); c.lineTo(SX + SW, y); c.stroke(); }
    c.fillStyle = 'rgba(200,140,80,.22)'; c.beginPath(); c.moveTo(SX, SY + SH); c.lineTo(SX, SY + SH - 34); for (let x = 0; x <= SW; x += 20) c.lineTo(SX + x, SY + SH - 36 + Math.sin(x / 90) * 12); c.lineTo(SX + SW, SY + SH); c.fill();
  }
  let cloth = null, clothH = 0;
  function curtain() { // 半幅幕帘，拉动时横向压缩
    if (cloth && clothH === SH) return cloth;
    clothH = SH; const c = mk(440, SH + 12, sharp()), h = SH + 12;
    for (let i = 0; i < 11; i++) { const g = c.createLinearGradient(i * 40, 0, i * 40 + 40, 0); g.addColorStop(0, '#1f6a72'); g.addColorStop(0.45, '#4bb0ad'); g.addColorStop(1, '#23737a'); c.fillStyle = g; c.fillRect(i * 40, 0, 41, h); }
    c.fillStyle = '#ffcf5a'; c.fillRect(0, h - 26, 440, 14); c.strokeStyle = '#e8a93c'; c.lineWidth = 5; for (let i = 0; i < 44; i++) { c.beginPath(); c.moveTo(5 + i * 10, h - 12); c.lineTo(5 + i * 10, h - 3); c.stroke(); }
    return (cloth = c.canvas);
  }
  function valance(c) { // 顶上的短帷和一串小灯泡
    const n = at(9, 7); for (let i = 0; i < n; i++) { const x = SX - 14 + i * (SW + 28) / n, w = (SW + 28) / n; c.beginPath(); c.moveTo(x, SY - 16); c.lineTo(x + w, SY - 16); c.quadraticCurveTo(x + w, SY + 26, x + w / 2, SY + 30); c.quadraticCurveTo(x, SY + 26, x, SY - 16); c.closePath(); blob(c, i % 2 ? '#3f9f9f' : '#2f8488', 4); c.beginPath(); c.moveTo(x + 5, SY + 9); c.quadraticCurveTo(x + w / 2, SY + 30, x + w - 5, SY + 9); c.strokeStyle = '#ffcf5a'; c.lineWidth = 5; c.stroke(); }
    rr(c, SX - 30, SY - 30, SW + 60, 20, 10); blob(c, '#c98a4b', 5);
  }

  mission('shadow', {
    name: '影子配对', by: 'momo', host: 'stars', ground: 'stars', color: '#5a6f9e', music: 'night', tall: true,
    thanks: ['影子戏真好看！谢谢你们，陪我过了一个好晚上。'],
    emblem(ctx, { shape }) { // 幕布上的帆船和它的影子
      shape(ctx, '#fff0be', 5, () => ctx.rect(-42, -34, 84, 66));
      const boat = (x, y, a, b) => { shape(ctx, a, a === b ? 0 : 4, () => { ctx.moveTo(x - 23, y + 9); ctx.lineTo(x + 23, y + 9); ctx.lineTo(x + 13, y + 23); ctx.lineTo(x - 13, y + 23); ctx.closePath(); }); shape(ctx, b, a === b ? 0 : 4, () => { ctx.moveTo(x - 1, y - 24); ctx.lineTo(x + 18, y + 4); ctx.lineTo(x - 1, y + 4); ctx.closePath(); }); };
      boat(-11, -7, '#5b5a8c', '#5b5a8c'); boat(13, 8, '#ff8a5c', '#ffd05e');
      shape(ctx, '#2f8488', 4, () => { ctx.moveTo(-46, -40); ctx.lineTo(46, -40); ctx.lineTo(46, -30); ctx.quadraticCurveTo(31, -18, 15, -30); ctx.quadraticCurveTo(0, -18, -15, -30); ctx.quadraticCurveTo(-31, -18, -46, -30); ctx.closePath(); });
    }
  }, g => {
    CP.hero.warm('momo');
    const U = CP.util, PLAN = [[2, 3, 3], [2, 3, 4], [3, 4, 5]][g.level], total = PLAN[0] + PLAN[1] + PLAN[2];
    const TILT = [0.4, 0.95, 1.9][g.level], TOL = [130, 120, 110][g.level];
    // 每次重玩从物品表的下一段开始取，再打乱
    const list = pack('shadow'), from = g.times * total % list.length, cast = U.shuffle(Array.from({ length: total }, (_, i) => list[(from + i) % list.length].id));
    const folk = U.shuffle(['rain', 'hoist', 'shells', 'bridge']).slice(0, 2);
    let act = -1, items = [], shades = [], st = 'open', tm = 0, open = 0, stuck = 0, sel = null, held = null, moved = 0, dx = 0, dy = 0, sx0 = 0, sy0 = 0, got = 0, morph = 0, cheer = 0;
    const done = []; // 谢幕名单

    function setup() {
      act++; const ids = cast.splice(0, PLAN[act]), n = ids.length, s = at([0, 0, 1.36, 1.3, 1.16, 1.02], [0, 0, 1.5, 1.4, 1.36, 1.14])[n], gap = Math.min(250, 800 / n);
      const spot = U.shuffle(ids.map((_, i) => i)); if (spot.every((v, i) => v === i)) spot.reverse(); // 影子和物品不上下对齐
      const home = 760 / n;
      // 竖版：影子分两排错开，物品多了也站两排（相对幕布中心、相对台面第一排）
      const SPOT = { 2: [[-128, -98], [128, 108]], 3: [[-150, -98], [150, -78], [0, 122]], 4: [[-145, -98], [145, -82], [-145, 118], [145, 134]], 5: [[-208, -84], [0, -108], [208, -84], [-112, 124], [112, 124]] }[n];
      const SEAT = n < 4 ? Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * [0, 0, 270, 215][n], 60]) : { 4: [[-190, 0], [70, 0], [-70, 134], [190, 134]], 5: [[-215, 0], [0, 0], [215, 0], [-112, 134], [112, 134]] }[n];
      const seat = i => at([CX + (i - (n - 1) / 2) * home, 574], CP.tall && [CX + SEAT[i][0], 902 + SEAT[i][1]]);
      shades = ids.map((id, i) => {
        const j = spot[i], side = Math.random() < 0.5 ? -1 : 1;
        return { id, x: CX + at((j - (n - 1) / 2) * gap, SPOT[j] && SPOT[j][0]), y: CY + at(12 + (n > 2 ? (j % 2 ? 24 : -20) : 0), SPOT[j] && SPOT[j][1]), s, rot: act === 1 ? side * U.rand(0.7, 1) * TILT : act === 2 ? side * U.rand(0, 0.45) * TILT : 0, flip: act > 0 && g.level > 0 && Math.random() < 0.5 ? -1 : 1, ph: Math.random() * 6, full: false, wig: 0, glow: 0 };
      });
      items = ids.map((id, i) => ({ id, hx: seat(i)[0], hy: seat(i)[1], x: seat(i)[0], y: seat(i)[1], st: 'home', t: 0, p: 0, k: 0, rot: 0, sh: shades[i], pop: -i * 0.1 }));
      ids.forEach(sprite); st = 'open'; tm = 0; stuck = 0; sel = held = null;
    }
    setup();

    const rest = () => items.filter(q => q.st === 'home' || q.st === 'back' || q.st === 'drag');
    const swayOf = s => act === 2 && !s.full ? Math.sin(g.t * 1.5 + s.ph) * 0.13 : 0;
    // 停滞一阵后：正确的影子发光，吸附范围一点点变大
    const patience = () => g.t > 80 ? 2.5 : g.t > 50 ? 5 : 8;
    const help = () => Math.max(0, stuck - patience());
    const target = () => held || sel || rest()[0];
    const reach = () => TOL + help() * 55;

    function place(it) {
      const s = it.sh; s.full = true; it.st = 'snap'; it.t = 0; it.x0 = it.x; it.y0 = it.y; it.r0 = it.rot;
      if (held === it) held = null; if (sel === it) sel = null;
      stuck = 0; got++; sfx('good'); g.turn();
    }
    function wrong(it, s) { g.miss(); it.st = 'back'; it.t = 0; it.x0 = it.x; it.y0 = it.y; s.wig = 1; sfx('oops'); g.say('shadow.miss'); }
    const shadeAt = (x, y, r) => { let b = null, bd = r; for (const s of shades) { if (s.full) continue; const d = dist(x, y, s.x, s.y); if (d < bd) { bd = d; b = s; } } return b; };
    // 把物品交给 (x,y) 处的影子：1 配上了，-1 放错，0 附近没有影子
    function give(it, x, y) {
      if (dist(x, y, it.sh.x, it.sh.y) < reach()) { const o = shadeAt(x, y, 70); if (!o || o === it.sh || help() > 0) { place(it); return 1; } }
      const s = shadeAt(x, y, 105); if (!s) return 0;
      wrong(it, s); return -1;
    }

    return {
      hello: 'shadow.hello',
      hint: () => sel ? 'shadow.pick' : 'shadow.hint',
      busy: () => st !== 'play',
      down(x, y) {
        moved = 0;
        const star = items.find(q => q.st === 'live' && dist(x, y, q.x, q.y) < 75); // 点一点已经活过来的，再演一次
        if (star) { star.t = 0; sfx('star'); burst(x, y, undefined, 6); if (!help()) return; }
        if (st !== 'play') return star ? undefined : sfx('pop');
        let it = null, bd = 88; for (const q of rest()) { const d = dist(x, y, q.x, q.y); if (d < bd) { bd = d; it = q; } }
        if (it) { held = it; it.st = 'drag'; dx = it.x - x; dy = it.y - y; sx0 = x; sy0 = y; sfx('pop'); return; }
        if (sel) { if (give(sel, x, y) === 0) sfx('pop'); return; }
        const t = target(); // 没选物品，但点在发光的影子上：物品自己飞过去
        if (t && help() > 0 && dist(x, y, t.sh.x, t.sh.y) < reach()) return place(t);
        const s = shadeAt(x, y, 90); if (s) { s.wig = 1; sfx('drop'); } else sfx('pop');
      },
      move(x, y) {
        if (!held) return;
        moved = Math.max(moved, dist(x, y, sx0, sy0)); held.x = clamp(x + dx, 60, at(1200, 660)); held.y = clamp(y + dy, at(90, 250), at(650, 1190));
        if (moved > 30 && dist(held.x, held.y, held.sh.x, held.sh.y) < TOL * 0.55 + Math.min(help() * 30, 90)) place(held); // 靠近就吸附
      },
      up() {
        const it = held; if (!it) return; held = null;
        if (moved < 18) { // 当作点选
          it.st = 'home'; it.x = it.hx; it.y = it.hy; if (sel === it) { sel = null; return; }
          sel = it; if (!g.two && got < 2) g.say('shadow.pick'); return;
        }
        sel = null; if (give(it, it.x, it.y) === 0) { it.st = 'back'; it.t = 0; it.x0 = it.x; it.y0 = it.y; sfx('whoosh'); }
      },
      tick(dt) {
        tm += dt;
        const want = st === 'close' || st === 'open' && tm < 0.25 ? 0 : 1;
        open += clamp(want - open, -dt * 1.5, dt * 1.35);
        cheer = clamp(cheer + (st === 'cheer' || st === 'final' ? dt * 3 : -dt * 2), 0, 1);
        if (st === 'play') { stuck += dt; if (Math.floor(stuck / 16) > Math.floor((stuck - dt) / 16)) g.miss(); }
        const tar = st === 'play' && help() > 0 ? target() : null;
        for (const s of shades) {
          s.wig = Math.max(0, s.wig - dt * 1.8);
          const on = sel && sel.sh === s && g.level === 0 ? 0.45 : 0; s.glow += ((tar && tar.sh === s ? 1 : on) - s.glow) * Math.min(1, dt * 4);
        }
        for (const it of items) {
          it.t += dt; it.pop = Math.min(1, it.pop + dt * 2.6);
          if (it.st === 'drag') { // 靠近正确的影子时，物品自己转到一样的方向
            const near = clamp(1.5 - dist(it.x, it.y, it.sh.x, it.sh.y) / 170, 0, 1); it.rot += (it.sh.rot * near - it.rot) * Math.min(1, dt * 12);
          } else if (it.st === 'back') {
            const q = U.ease(it.t / 0.45); it.x = it.x0 + (it.hx - it.x0) * q; it.y = it.y0 + (it.hy - it.y0) * q - Math.sin(q * PI) * 40; it.rot *= 1 - Math.min(1, dt * 9); if (it.t > 0.45) { it.st = 'home'; it.rot = 0; }
          } else if (it.st === 'snap') {
            const q = U.ease(it.t / 0.28), s = it.sh; it.x = it.x0 + (s.x - it.x0) * q; it.y = it.y0 + (s.y - it.y0) * q; it.rot = it.r0 + (s.rot - it.r0) * q;
            if (it.t > 0.28) { it.st = 'live'; it.t = 0; it.x = s.x; it.y = s.y; burst(s.x, s.y, item(it.id).col, 12); burst(s.x, s.y, '#fff3b0', 8); sfx('star'); if (!g.over) g.say('shadow.' + it.id); }
          } else if (it.st === 'live') {
            const big = it.t < 2.5 || st === 'cheer' || st === 'final'; it.k += ((big ? 1 : 0.22) - it.k) * Math.min(1, dt * 5); it.p += dt * (0.35 + it.k * 0.75); it.rot += -it.rot * Math.min(1, dt * 4);
          }
        }
        if (st === 'open' && open >= 1) { st = 'play'; tm = 0; }
        else if (st === 'play' && !rest().length && items.every(q => q.st === 'live' && q.t > 1.5)) { st = 'cheer'; tm = 0; sfx('grow'); for (let i = 0; i < 4; i++) burst(CX + U.rand(-1, 1) * at(330, 240), CY + U.rand(-90, 60), undefined, 8); }
        else if (st === 'cheer' && tm > 1.9) { st = 'close'; tm = 0; sfx('whoosh'); }
        else if (st === 'close' && open <= 0 && tm > 0.75) {
          done.push(...items);
          if (act < 2) { setup(); g.say(act === 1 ? 'shadow.turn' : 'shadow.more'); }
          else { // 全体谢幕：两排站好
            st = 'final'; tm = 0; shades = []; items = done; const row = Math.ceil(total / at(2, 3)); // 竖版站三排
            items.forEach((it, i) => { const r = Math.floor(i / row), n = Math.min(row, total - r * row), j = i - r * row; it.st = 'live'; it.t = 0; it.x = CX + (j - (n - 1) / 2) * at(Math.min(178, 800 / n), Math.min(200, 610 / n)); it.y = CY + at([-62, 88], [-136, 22, 178])[r]; it.pop = -0.35 - i * 0.09; it.rot = 0; });
            sfx('transform');
          }
        }
        if (st === 'final') { morph = Math.min(1, morph + dt * 0.9); if (tm > 2.6 && !g.over) g.finish('shadow.end'); }
      },
      draw(ctx) {
        const t = g.t, fin = st === 'final', glad = cheer > 0.3;
        CP.backdrop(ctx, 'shadow', scenery);
        // 默默的灯照着幕布，画在影子下面
        if (!fin && CP.tall) { // 竖版从上往下照
          const [x, y] = [LAMP[0] + 30, LAMP[1] + 40], b = ctx.createLinearGradient(0, y, 0, CY + 60); b.addColorStop(0, 'rgba(255,246,190,.75)'); b.addColorStop(1, 'rgba(255,250,220,0)');
          ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y); ctx.lineTo(CX + 270, CY + 60); ctx.lineTo(CX - 270, CY + 60); ctx.closePath(); ctx.fill();
        } else if (!fin) {
          const b = ctx.createLinearGradient(150, 0, 640, 0); b.addColorStop(0, 'rgba(255,246,190,.75)'); b.addColorStop(1, 'rgba(255,250,220,0)');
          ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(180, 351); ctx.lineTo(640, 130); ctx.lineTo(640, 456); ctx.lineTo(180, 365); ctx.closePath(); ctx.fill();
        }
        ctx.save(); ctx.beginPath(); ctx.rect(SX, SY, SW, SH); ctx.clip();
        // 影子
        for (const s of shades) {
          if (s.full) continue; const im = sprite(s.id), q = s.glow, z = s.s * (1 + s.wig * Math.sin(s.wig * 16) * 0.05);
          ctx.save(); ctx.translate(s.x + Math.sin(s.wig * 22) * 9 * s.wig, s.y); ctx.rotate(s.rot + swayOf(s)); ctx.scale(s.flip, 1);
          if (q > 0.02) { const b = 1 + Math.sin(t * 5) * 0.03; ctx.globalAlpha = q * 0.5; stamp(ctx, im.glow, z * 1.24 * b); ctx.globalAlpha = q; stamp(ctx, im.glow, z * 1.13 * b); }
          ctx.globalAlpha = 0.2; stamp(ctx, im.dark, z * 1.07); ctx.globalAlpha = 0.86; stamp(ctx, im.dark, z); ctx.restore();
        }
        // 活过来的物品
        for (const it of items) if (it.st === 'live') {
          const s = fin ? at(total > 9 ? 0.76 : 0.92, total > 9 ? 0.88 : 1) : it.sh.s * 0.94, e = fin ? U.ease(it.pop) : 1; if (e <= 0) continue;
          const f = fin ? 1 : it.sh.flip * (1 - U.ease(it.t / 0.4)) + U.ease(it.t / 0.4), hop = fin ? -Math.abs(Math.sin(tm * 4.2 - it.x / 190)) * 15 : 0;
          const pop = 1 + Math.sin(clamp(it.t / 0.35, 0, 1) * PI) * 0.22 * (fin ? 0 : 1);
          ctx.save(); ctx.translate(it.x, it.y + hop + (1 - e) * 260);
          ctx.globalAlpha = 0.16; ctx.fillStyle = '#4b4a78'; ctx.beginPath(); ctx.ellipse(0, 76 * s, 56 * s, 9, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
          ctx.scale(s * pop, s * pop); if (!fin && it.k > 0.3) { ctx.save(); item(it.id).extra(ctx, t, clamp((it.k - 0.3) / 0.6, 0, 1)); ctx.restore(); }
          ctx.scale(Math.abs(f) < 0.1 ? 0.1 : f, 1); ctx.rotate(it.rot); live(ctx, it.id, it.p, fin ? it.k * 0.6 : it.k); ctx.restore();
        }
        // 幕帘
        const w = (SW / 2 + 4) * (1 - U.ease(open) * 0.955);
        ctx.drawImage(curtain(), SX, SY - 4, w, SH + 8); ctx.save(); ctx.translate(SX + SW, 0); ctx.scale(-1, 1); ctx.drawImage(curtain(), 0, SY - 4, w, SH + 8); ctx.restore();
        ctx.restore(); valance(ctx);
        // 一圈小灯泡
        const lights = at(16, 13); for (let i = 0; i < lights; i++) { const x = SX - 12 + i * (SW + 24) / (lights - 1), y = SY - 20, on = 0.55 + 0.45 * Math.sin(t * (2 + cheer * 6) + i * 1.7); ctx.globalAlpha = 0.35 * on; ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(x, y, 15, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); blob(ctx, on > 0.5 ? '#fff6b8' : '#ffcf5a', 3); }
        // 观众
        folk.forEach((id, i) => CP.art.resident(ctx, id, at(i ? 1196 : 84, i ? 610 : 110), at(700, 1262), at(0.62, 0.8), { happy: glad, wave: glad, talk: CP.speaking === id }));
        // 台上的小垫子和待选物品
        if (!fin) for (const it of items) {
          const s = 0.96 * U.ease(it.pop); if (s <= 0) continue;
          ctx.save(); ctx.translate(it.hx, it.hy + at(54, 62)); ctx.scale(U.ease(it.pop), U.ease(it.pop)); ctx.beginPath(); ctx.ellipse(0, 4, 72, 15, 0, 0, TAU); ctx.fillStyle = 'rgba(110,65,40,.35)'; ctx.fill(); ctx.beginPath(); ctx.ellipse(0, 0, 70, 14, 0, 0, TAU); ctx.fillStyle = it === sel ? '#ffe27a' : '#f8dfae'; ctx.fill(); ctx.restore();
        }
        const order = fin ? [] : items.filter(q => q.st !== 'live'); order.sort((a, b) => (a.st !== 'home') - (b.st !== 'home'));
        for (const it of order) {
          const up = it === sel ? 14 + Math.sin(t * 6) * 5 : 0, dr = it.st === 'drag', q = it.st === 'snap' ? U.ease(it.t / 0.28) : 0, s = (at(0.94, items.length > 3 ? 0.96 : 1.08) * U.ease(it.pop) * (dr ? 1.14 : it === sel ? 1.08 : 1)) * (1 - q) + it.sh.s * q; if (s <= 0) continue;
          ctx.save(); ctx.translate(it.x, it.y - up); ctx.rotate(it.rot + (it.st === 'home' && !up ? Math.sin(t * 1.8 + it.hx) * 0.035 : 0));
          if (it.st === 'snap' && it.sh.flip < 0) ctx.scale(1 - 2 * q || 0.05, 1);
          if (dr || it === sel) { ctx.globalAlpha = 0.95; stamp(ctx, sprite(it.id).white, s * 1.09); ctx.globalAlpha = 1; } stamp(ctx, sprite(it.id).full, s); ctx.restore();
        }
        // 默默：平时打灯，谢幕时变身站到台上
        const e = U.ease(tm / 1.4), [ax, ay] = LAMP, mx = fin ? ax + (CX - ax) * e : ax, my = fin ? ay + (at(566, 958) - ay) * e - Math.sin(e * PI) * 40 : ay + Math.sin(t * 1.9) * 9;
        CP.hero.draw(ctx, 'momo', mx, my - (g.over ? Math.abs(Math.sin(t * 5)) * 10 : 0), 0.62 + (fin ? at(0.06, 0.4) * e : 0), { morph: fin ? morph : 0, happy: glad, tilt: fin ? 0 : 0.05 + Math.sin(t * 1.3) * 0.02, hat: CP.save.hat, paint: CP.save.paint });
        // 三幕进度：完成一幕亮一颗
        dots(ctx, fin ? 3 : act + (st === 'cheer' || st === 'close' ? 1 : 0), 3, '#ffcf45');
      },
      hand(ctx, p) {
        const it = target(); if (!it || it.st === 'snap') return;
        if (sel) handTap(ctx, it.sh.x, it.sh.y, p); else handDrag(ctx, { x: it.hx, y: it.hy }, it.sh, p);
      }
    };
  });
})();
