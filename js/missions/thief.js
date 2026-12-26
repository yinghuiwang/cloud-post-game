// 追踪小偷：星星岛的星星灯被偷了。点云找线索 → 手指带着飞，从险阻的空隙里钻过去 → 点小偷发射抓捕网，三网抓住，送去警局。
// 抓捕网是软软的绳网，只兜住人，不打人；小偷滑稽，不吓人。三段都不会失败：点不中、撞上了，都会越来越容易
(function () {
  'use strict';
  const CP = window.CP;
  const { at, mission, stages, lines, say, pilot, blob, rr, dots, handTap, handDrag, clamp, dist, sfx, burst, TAU } = CP.kit;
  const INK = '#22304d', ease = t => t * t * (3 - 2 * t), mix = (a, b, k) => a + (b - a) * k;
  lines({
    'thief.hello': say('xunxun', '小队长，小偷偷走了星星灯！找找看，哪朵云露出了线索？'),
    'thief.look': say('xunxun', '有一朵云后面，露出了一点东西，点点它！'),
    'thief.no': say('xunxun', '这朵云后面没有。再找找！', '嗯，不在这儿。换一朵看看！'),
    'thief.cloth': say('xunxun', '条纹布！是小偷衣服上的，快追！'),
    'thief.dust': say('xunxun', '亮晶晶的星星粉！是星星灯掉下来的！'),
    'thief.glove': say('xunxun', '一只小手套！小偷就在前面！'),
    'thief.print': say('xunxun', '小脚印！他往那边跑啦！'),
    'thief.fly': say('xunxun', '前面不好走！手指带我飞，从空隙里钻过去！'),
    'thief.gap': say('xunxun', '看小星星！带我飞到它那儿去！'),
    'thief.aim': say('xunxun', '追上小偷了！点一点他，发射抓捕网！'),
    'thief.net': say('xunxun', '对准小偷，点一下！'),
    'thief.miss': say('xunxun', '哎呀，网飘走了。再来一次！'),
    'thief.lamp': say('xunxun', '星星灯抢回来啦！再来一网！'),
    'thief.air': say('xunxun', '他的气球漏气啦！最后一网！'),
    'thief.got': say('xunxun', '抓住小偷啦！我们送他去警局！'),
    'thief.end': say('xunxun', '任务完成！小队长，敬礼！')
  });

  // ───────── 画法 ─────────
  const oval = (c, x, y, w, h, color, lw = 0, a = 0) => { c.beginPath(); c.ellipse(x, y, w, h, a, 0, TAU); blob(c, color, lw); };
  const poly = (c, pts, color, lw = 0) => { c.beginPath(); pts.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); blob(c, color, lw); };
  function lamp(c, x, y, s, t) { // 星星灯
    c.save(); c.translate(x, y); c.scale(s, s);
    const g = c.createRadialGradient(0, 0, 8, 0, 0, 80); g.addColorStop(0, 'rgba(255,240,150,.85)'); g.addColorStop(1, 'rgba(255,240,150,0)'); c.fillStyle = g; c.fillRect(-80, -80, 160, 160);
    c.beginPath(); c.arc(0, -34, 13, Math.PI, 0); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
    rr(c, -26, -32, 52, 64, 18); blob(c, '#fff7d0', 5); rr(c, -20, -38, 40, 11, 5); blob(c, '#ffb13b', 4); rr(c, -22, 27, 44, 11, 5); blob(c, '#ffb13b', 4);
    CP.art.star(c, 0, 0, 19 + Math.sin(t * 5) * 1.5, { color: '#ffd84d' }); c.restore();
  }
  // 小偷的头：圆脸、毛线帽、黑眼罩。mood：0 得意 1 慌张 2 认栽
  function head(c, mood, t) {
    oval(c, -31, 4, 9, 12, '#e9b98d', 4); oval(c, 31, 4, 9, 12, '#e9b98d', 4); oval(c, 0, 4, 34, 32, '#f3c79c', 4.5);
    rr(c, -35, -9, 70, 21, 10); blob(c, '#2f3a52', 0);
    const look = mood === 1 ? Math.sin(t * 9) * 4 : mood ? 0 : -3;
    for (const d of [-1, 1]) { oval(c, d * 14, 1, 8, mood === 1 ? 9 : 7, '#fff'); oval(c, d * 14 + look, mood > 1 ? 4 : 1, 3.6, 4, INK); if (!mood) { c.beginPath(); c.rect(d * 14 - 9, -9, 18, 6); c.fillStyle = '#2f3a52'; c.fill(); } }
    oval(c, 0, 13, 7, 5, '#e39a72', 3);
    c.beginPath(); if (mood > 1) c.arc(0, 32, 8, 1.15 * Math.PI, 1.85 * Math.PI); else if (mood) c.ellipse(0, 26, 6, 5, 0, 0, TAU); else { c.moveTo(-10, 22); c.quadraticCurveTo(4, 33, 13, 19); }
    c.lineWidth = 4; c.lineCap = 'round'; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.moveTo(-34, -8); c.quadraticCurveTo(-34, -44, 0, -44); c.quadraticCurveTo(34, -44, 34, -8); c.closePath(); blob(c, '#4c6a86', 4.5);
    rr(c, -38, -17, 76, 13, 6); blob(c, '#7fa0ba', 4); oval(c, 4, -47, 9, 9, '#ffd84d', 4);
  }
  function thief(c, x, y, s, t, o) { // 坐着打补丁的旧气球。air：气球还有多鼓；sack：麻袋里装着灯
    c.save(); c.translate(x, y); c.scale(s, s); c.rotate(Math.sin(t * 2.3) * 0.06); c.lineJoin = c.lineCap = 'round';
    if (o.air > 0) {
      const k = o.air, by = -158 * (0.6 + 0.4 * k); c.lineWidth = 4; c.strokeStyle = INK;
      for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 40, 26); c.lineTo(d * 44 * k, by + 66 * k); c.stroke(); }
      c.save(); c.translate(0, by); c.scale(k * (1 + (1 - k) * 0.25 * Math.sin(t * 22)), k);
      oval(c, 0, 0, 92, 84, '#8a9a6a', 6); c.save(); c.beginPath(); c.ellipse(0, 0, 89, 81, 0, 0, TAU); c.clip(); oval(c, 0, 0, 34, 90, '#a6b684'); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-66, -50, 16, 44); c.restore();
      c.save(); c.translate(-46, 26); c.rotate(-0.3); rr(c, -19, -15, 38, 30, 5); blob(c, '#ffb469', 4); c.setLineDash([5, 5]); c.lineWidth = 3; c.strokeStyle = '#fff'; c.strokeRect(-13, -9, 26, 18); c.restore();
      c.save(); c.translate(44, -28); c.rotate(0.4); rr(c, -15, -15, 30, 30, 5); blob(c, '#6bb8ff', 4); c.restore(); c.restore();
    }
    if (o.sack) { oval(c, 50, 0, 36, 40, '#b98a56', 5); poly(c, [[36, -34], [66, -34], [58, -50], [44, -50]], '#b98a56', 5); lamp(c, 52, 2, 0.52, t); }
    rr(c, -34, 20, 68, 52, 18); blob(c, '#f4f1e6', 5); c.save(); rr(c, -32, 22, 64, 48, 16); c.clip(); c.fillStyle = '#4c6a86'; for (let i = 0; i < 3; i++) c.fillRect(-40, 28 + i * 17, 80, 8); c.restore();
    c.save(); c.translate(0, -8); head(c, o.mood || 0, t); c.restore();
    if (o.air > 0) { rr(c, -52, 50, 104, 46, 14); blob(c, '#c98f4e', 5); c.lineWidth = 3; c.strokeStyle = '#8a5a2c'; for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(i * 28 - 8, 58); c.lineTo(i * 28 + 8, 88); c.moveTo(i * 28 + 8, 58); c.lineTo(i * 28 - 8, 88); c.stroke(); } }
    c.restore();
  }
  // 抓捕网：k 是张开多少；边上一圈小软球
  function net(c, x, y, r, k, a = 0) {
    c.save(); c.translate(x, y); c.rotate(a); const R = r * (0.25 + 0.75 * k);
    c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fillStyle = 'rgba(150,225,255,.22)'; c.fill(); c.save(); c.clip();
    for (const [w, col] of [[5, 'rgba(34,48,77,.55)'], [2.6, '#fff']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (let i = -2; i <= 2; i++) { const q = (i + 0.5) * R / 1.5; c.moveTo(q - R, -R); c.lineTo(q + R, R); c.moveTo(q + R, -R); c.lineTo(q - R, R); } c.stroke(); }
    c.restore(); for (const [w, col] of [[11, INK], [6, '#ffd84d']]) { c.beginPath(); c.arc(0, 0, R, 0, TAU); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
    for (let i = 0; i < 8; i++) oval(c, Math.cos(i * TAU / 8) * R, Math.sin(i * TAU / 8) * R, 9, 9, '#5aa9ee', 3.5); c.restore();
  }
  function badge(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(0, -40); c.lineTo(36, -28); c.quadraticCurveTo(38, 20, 0, 42); c.quadraticCurveTo(-38, 20, -36, -28); c.closePath(); blob(c, '#2568bb', 5); CP.art.star(c, 0, -2, 22, { color: '#ffd84d' }); c.restore(); }
  function station(c, x, y, s, t) { // 云上的警局
    c.save(); c.translate(x, y); c.scale(s, s);
    for (const [px, py, r] of [[-190, 40, 62], [-90, 66, 80], [30, 70, 88], [150, 58, 74], [215, 34, 50]]) oval(c, px, py, r * 1.25, r * 0.75, '#ffffff');
    rr(c, -150, -170, 300, 210, 16); blob(c, '#f3f7fb', 6); c.fillStyle = '#2568bb'; c.fillRect(-147, -30, 294, 26);
    poly(c, [[-176, -166], [-128, -226], [128, -226], [176, -166]], '#2568bb', 6);
    const on = Math.sin(t * 7) > 0; oval(c, -18, -240, 15, 13, on ? '#ff6b5c' : '#ffc6bd', 4); oval(c, 18, -240, 15, 13, on ? '#bfe0ff' : '#4fa3ff', 4);
    for (const d of [-1, 1]) { rr(c, d * 98 - 27, -130, 54, 62, 9); blob(c, '#ffe9a0', 5); c.lineWidth = 5; c.strokeStyle = INK; c.beginPath(); c.moveTo(d * 98, -130); c.lineTo(d * 98, -68); c.stroke(); }
    rr(c, -36, -44, 72, 84, 12); blob(c, '#4c6a86', 5); oval(c, 20, 2, 5, 5, '#ffd84d', 3); badge(c, 0, -108, 1.05); c.restore();
  }
  // 四种线索，原点在中心
  const CLUES = [
    { id: 'cloth', draw(c) { c.beginPath(); c.moveTo(-34, -22); c.lineTo(30, -28); c.lineTo(36, 4); c.lineTo(24, 12); c.lineTo(28, 26); c.lineTo(-28, 28); c.lineTo(-22, 10); c.closePath(); blob(c, '#f4f1e6', 5); c.save(); c.clip(); c.fillStyle = '#4c6a86'; for (let i = 0; i < 3; i++) c.fillRect(-45, -20 + i * 18, 90, 9); c.restore(); } },
    { id: 'dust', draw(c, t) { for (const [x, y, r] of [[-20, 10, 16], [16, -14, 20], [22, 20, 12], [-14, -22, 11]]) CP.art.star(c, x, y, r + Math.sin(t * 6 + x) * 1.5, { glow: true, color: '#ffe26a' }); } },
    { id: 'glove', draw(c) { for (const [x, y, a] of [[-20, -18, -0.35], [-4, -26, 0], [13, -20, 0.3]]) oval(c, x, y, 9, 18, '#ff9447', 4.5, a); oval(c, 27, 4, 8, 15, '#ff9447', 4.5, 0.9); oval(c, 0, 4, 25, 21, '#ff9447', 4.5); rr(c, -23, 18, 46, 16, 7); blob(c, '#ffd84d', 4.5); } },
    { id: 'print', draw(c) { for (const [x, y, a] of [[-18, 14, -0.2], [18, -12, 0.2]]) { c.save(); c.translate(x, y); c.rotate(a); oval(c, 0, -8, 13, 18, '#7a5a3c', 4); oval(c, 0, 17, 10, 9, '#7a5a3c', 4); c.restore(); } } }
  ];
  const dash = (c, y, t) => { c.save(); c.globalAlpha = 0.35; c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const x = CP.W + 100 - ((t * 700 + i * 260) % (CP.W + 300)); c.beginPath(); c.moveTo(x, y(i)); c.lineTo(x + 90, y(i)); c.stroke(); } c.restore(); };

  // ───────── 一、找线索：哪朵云露出了东西 ─────────
  const search = (g, next) => {
    const total = 3 + (g.level > 1 ? 1 : 0), spots = at([[540, 210], [800, 150], [1080, 250], [620, 500], [880, 440], [1120, 560]], [[170, 560], [440, 500], [590, 700], [180, 800], [400, 900], [570, 1090]]);
    const home = at([240, 350], [330, 270]), clues = Array.from({ length: total }, (_, i) => CLUES[(i + g.times) % CLUES.length]);
    let n = 0, idx = -1, st = 'in', tm = 0, wrong = 0, age = 0, shown = [], shake = -1, shakeT = 0, no = false, p = home.slice(), from = home;
    const deal = () => { let k; do k = Math.floor(Math.random() * spots.length); while (k === idx); idx = k; wrong = age = 0; st = 'in'; tm = 0; shown = spots.map((q, i) => i).filter(i => i === idx || (i + n) % 6 < 3 + g.level); }; // 难度越高云越多
    deal();
    return {
      hello: 'thief.hello', hint: () => 'thief.look', busy: () => st !== 'find',
      tick(dt) {
        tm += dt; shakeT = Math.max(0, shakeT - dt);
        if (st === 'in' && tm > 0.7) { st = 'find'; tm = 0; } else if (st === 'find') age += dt;
        const goal = st === 'got' ? [spots[idx][0] - at(190, 60), spots[idx][1] - at(20, 190)] : home, q = 1 - Math.exp(-dt * 4); p = [mix(p[0], goal[0], q), mix(p[1], goal[1], q)];
        if (st === 'got' && tm > 2.3) { if (n === total) return next(); g.turn(); deal(); }
      },
      down(x, y) {
        if (st !== 'find') return;
        let k = shown.find(i => dist(x, y, ...spots[i]) < 105);
        if (k !== idx && (wrong >= 3 || (age > 12 && k !== undefined))) k = idx; // 找了好久：点哪儿都算找到
        if (k === idx) { st = 'got'; tm = 0; n++; sfx('good'); burst(...spots[idx], '#ffffff', 26); g.say('thief.' + clues[n - 1].id); return; }
        wrong++; if (k === undefined) { sfx('pop'); burst(x, y, '#ffffff', 6); return; }
        g.miss(); shake = k; shakeT = 0.6; sfx('pop'); if (!no || wrong === 3) { no = true; g.say('thief.no'); }
      },
      hand(c, q) { handTap(c, spots[idx][0], spots[idx][1], q); },
      draw(c) {
        const t = g.t, slide = st === 'in' ? (1 - ease(clamp(tm / 0.7, 0, 1))) * CP.W : 0; CP.art.sky(c, 'stars', t * 30 + n * 160);
        const clue = clues[st === 'got' ? n - 1 : Math.min(n, total - 1)];
        for (const i of shown) {
          const [sx, sy] = spots[i], x = sx + slide + (i === shake ? Math.sin(shakeT * 40) * shakeT * 22 : 0), y = sy + Math.sin(t * 1.6 + i * 2) * 7, mineIt = i === idx, open = mineIt && st === 'got' ? clamp(tm / 0.4, 0, 1) : 0;
          if (mineIt) { // 露出来的一角一晃一晃；找到后飞出来变大
            const peek = age > 5 ? 1.25 : 1; c.save(); c.translate(mix(x + 66, x, open), mix(y - 54 - Math.abs(Math.sin(t * 3)) * 12 * peek, y, open)); c.rotate(Math.sin(t * 4) * 0.12 * (1 - open)); const s = mix(1.15 * peek, 2, open); c.scale(s, s); if (open) { c.save(); c.globalAlpha = 0.5; oval(c, 0, 0, 50, 50, '#fff3a8'); c.restore(); } clue.draw(c, t); c.restore();
          }
          if (open < 1) { c.save(); c.globalAlpha = 1 - open; CP.art.cloud(c, x, y + 8, 1.12 + open * 0.5, { face: true, happy: i === shake && shakeT > 0 }); c.restore(); }
        }
        if (st === 'got') { const k = clamp((tm - 0.6) / 1.6, 0, 1); if (k > 0 && k < 1) thief(c, mix(CP.W - 160, CP.W + 220, k), at(215, 400) - k * 40, 0.62, t, { air: 1, sack: true }); } // 远远地看见他溜走
        pilot(c, p[0], p[1] + Math.sin(t * 2.4) * 6, at(0.8, 0.76), { airborne: true, happy: st === 'got' });
        dots(c, n, total, '#ffcf45');
      }
    };
  };

  // ───────── 二、闯险阻：雷云、冰柱、旋风，从空隙里钻过去 ─────────
  const dodge = (g, next) => {
    const total = 4 + g.level, px = at(330, 210), lo = at(150, 230), hi = at(585, 1060), half = at(152, 205) - g.level * 10, SP = at(380, 330), pick = () => mix(lo + 60, hi - 60, Math.random());
    let y = at(360, 640), ty = y, tilt = 0, n = 0, gx = CP.W + 260, gy = pick(), stuck = 0, bump = 0, out = 0, last = null;
    return {
      hello: 'thief.fly', hint: () => 'thief.gap', busy: () => !stuck,
      tick(dt) {
        const oy = y; if (stuck > 3) ty = mix(ty, gy, 1 - Math.exp(-dt * 2)); // 卡住一会儿，巡巡自己慢慢找到空隙
        y = mix(y, ty, 1 - Math.exp(-dt * 7)); tilt = mix(tilt, clamp((y - oy) / Math.max(dt, 0.001) * 0.0006, -0.25, 0.25), 0.2); bump = Math.max(0, bump - dt);
        if (last) { last.x -= SP * dt; if (last.x < -260) last = null; }
        if (n === total) { if ((out += dt) > 0.9) next(); return; }
        const near = gx - SP * dt < px + 185, ok = Math.abs(y - gy) < half - at(58, 52);
        if (near && !ok && gx > px + 60) { if (!stuck) { bump = 0.5; sfx('pop'); g.miss(); } stuck += dt; return; } // 前面过不去：停在空隙外面等，不会撞坏
        stuck = 0; gx -= SP * dt;
        if (gx < px - 40) { n++; burst(px, y, '#ffe875', 16); sfx('star'); g.turn(); last = { x: gx, y: gy, k: n - 1 }; gx = CP.W + 300; let v; do v = pick(); while (Math.abs(v - gy) < at(110, 180)); gy = v; }
      },
      down(x, v) { ty = clamp(v, lo, hi); }, move(x, v) { ty = clamp(v, lo, hi); },
      hand(c, q) { handDrag(c, { x: px + 40, y }, { x: px + 40, y: gy }, q); },
      draw(c) {
        const t = g.t; CP.art.sky(c, 'stars', t * 150); dash(c, i => at(110, 200) + i * at(80, 140), t);
        const wall = (x, cy, k, shut) => { // 上面一截、下面一截，中间是空隙
          for (const d of [-1, 1]) {
            const edge = cy + d * half; c.save(); c.translate(x, edge); c.scale(1, d); const kind = k % 3;
            if (kind === 0) for (let i = 9; i >= 0; i--) { const q = i * 88 + 46; oval(c, Math.sin(i * 2.1) * 26 - 34, q, 70, 60, '#5c6b8f', 5); oval(c, Math.sin(i * 1.3) * 22 + 36, q + 14, 66, 56, '#71819f', 5); if (i % 2 === 0) { const f = Math.sin(t * 6 + i) > 0.2; poly(c, [[-6, q - 28], [18, q - 28], [6, q - 4], [22, q - 4], [-12, q + 34], [-2, q + 6], [-18, q + 6]], f ? '#ffe04f' : '#ffc63d', 4); } }
            else if (kind === 1) { for (const [dx, h, w] of [[-52, 40, 40], [50, 56, 44], [0, 0, 54]]) { c.beginPath(); c.moveTo(dx - w, 900); c.lineTo(dx - w * 0.8, h + 120); c.quadraticCurveTo(dx - w * 0.3, h, dx, h); c.quadraticCurveTo(dx + w * 0.3, h, dx + w * 0.8, h + 120); c.lineTo(dx + w, 900); c.closePath(); blob(c, '#a9def5', 5); c.beginPath(); c.moveTo(dx - w * 0.4, 880); c.lineTo(dx - w * 0.2, h + 70); c.lineWidth = 9; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke(); } }
            else for (let i = 12; i >= 0; i--) oval(c, Math.sin(t * 5 + i * 0.7) * 20, i * 62 + 28, 48 + i * 7, 32, i % 2 ? '#b9c9da' : '#d6e2ee', 5);
            c.restore();
          }
          if (!shut) return; const s = 1 + Math.sin(t * 6) * 0.08; c.save(); c.setLineDash([10, 16]); c.lineDashOffset = -t * 40; c.lineWidth = 6; c.strokeStyle = '#fff3a8'; c.beginPath(); c.ellipse(x, cy, 62 * s, half * 0.62 * s, 0, 0, TAU); c.stroke(); c.restore(); CP.art.star(c, x, cy, 36 * s, { glow: true, face: true });
        };
        if (last) wall(last.x, last.y, last.k, false);
        if (n < total) wall(gx, gy, n, true);
        thief(c, CP.W - at(130, 105) + Math.sin(t) * 20 + out * 260, at(200, 330) + Math.sin(t * 1.7) * 30, at(0.6, 0.55), t, { air: 1, sack: true }); // 小偷一直在前头
        pilot(c, px + Math.sin(bump * 40) * bump * 24, y + Math.sin(t * 2.4) * 5, at(0.62, 0.56), { airborne: true, tilt, happy: !stuck });
        dots(c, n, total, '#ffcf45');
      }
    };
  };

  // ───────── 三、抓捕：三网 ─────────
  const capture = g => {
    const me = at([250, 420], [330, 960]), S = at(1.15, 1.2), END = at([870, 520], [400, 960]);
    let n = 0, st = 'in', tm = 0, wrong = 0, age = 0, shot = null, ph = 0, air = 1, pos = [CP.W + 200, at(300, 360)], lampAt = null, hang = 0, fin = 0;
    const where = () => { const a = [1, 0.8, 0.5][Math.min(n, 2)], u = Math.sin(ph), v = Math.sin(ph * 0.63 + 1); return at([930 + v * 110 * a, 345 + u * 150 * a], [370 + u * 170 * a, 420 + v * 110 * a]); };
    const muzzle = () => [me[0] + at(120, 90), me[1] + at(10, -60)];
    return {
      hello: 'thief.aim', hint: () => 'thief.net', busy: () => st !== 'aim' || !!shot,
      tick(dt) {
        tm += dt; if (g.over) { fin += dt; return; }
        if (st === 'carry') { hang = Math.min(1, tm / 0.9); if (tm > 4.2) g.finish('thief.end'); return; }
        if (st === 'in' && tm > 1.5) st = 'aim'; // 等小偷飞进画面再瞄准
        const hold = shot && shot.hit || (st === 'hit' && tm < 0.7); if (!hold) ph += dt * [1.25, 1.05, 0.8][Math.min(n, 2)] * (age > 9 ? 0.6 : 1);
        const w = where(), q = 1 - Math.exp(-dt * 3.5); if (!hold) pos = [mix(pos[0], w[0], q), mix(pos[1], w[1], q)];
        if (n >= 2) air = Math.max(0.55, air - dt * 0.3);
        if (lampAt) lampAt.t += dt;
        if (shot && (shot.t += dt) > (shot.hit ? 0.55 : 1.1)) {
          if (!shot.hit) { shot = null; g.say('thief.miss'); }
          else { shot = null; n++; st = n === 3 ? 'carry' : 'hit'; tm = 0; sfx('good'); burst(pos[0], pos[1], '#ffe875', 26); if (n === 1) lampAt = { t: 0, from: pos.slice() }; g.say(['thief.lamp', 'thief.air', 'thief.got'][n - 1]); }
        } else if (st === 'aim' && !shot) age += dt;
        if (st === 'hit' && tm > 1.8) { st = 'aim'; tm = wrong = age = 0; g.turn(); }
      },
      down(x, y) {
        if (st !== 'aim' || shot) return;
        const ok = dist(x, y, pos[0], pos[1] - 40) < 165 + wrong * 45 || wrong >= 2 || age > 12; // 越点不中越好中
        if (!ok) { wrong++; g.miss(); }
        shot = { t: 0, hit: ok, x: clamp(x, 120, CP.W - 120), y: clamp(y, 130, CP.H - 130) }; sfx('whoosh');
      },
      hand(c, q) { handTap(c, pos[0], pos[1] - 20, q); },
      draw(c) {
        const t = g.t, far = st === 'carry' || g.over ? 1 : 0, go = far ? ease(clamp((g.over ? 9 : tm - 1.1) / 2.2, 0, 1)) : 0;
        CP.art.sky(c, 'stars', t * 90); if (!far) dash(c, i => at(110, 200) + i * at(80, 140), t);
        const hover = Math.sin(t * 2.4) * 6;
        if (far) { // 吊着网里的小偷，飞到警局，轻轻放下
          const land = g.over ? ease(clamp(fin / 0.7, 0, 1)) : 0, sx = mix(CP.W + 420, END[0], go), at0 = mix(me[0], END[0] - at(330, 110), go), ay = mix(me[1], at(220, 480), ease(hang)) + hover;
          station(c, sx, END[1], at(1.12, 1.2), t);
          const tx = mix(mix(pos[0], at0 + 10, ease(hang)), END[0] - at(235, 210), land), yy = mix(mix(pos[1], ay + 215, ease(hang)), END[1] - at(20, 10), land);
          if (land < 0.95) { c.save(); c.globalAlpha = hang * (1 - land); c.beginPath(); c.moveTo(at0, ay + 50); c.lineTo(tx, yy - 92); for (const [w, col] of [[9, INK], [4, '#ffd84d']]) { c.lineWidth = w; c.strokeStyle = col; c.stroke(); } c.restore(); }
          thief(c, tx, yy, 1.05, t, { air: 0, mood: 2 }); net(c, tx, yy + 12, 98, 1, Math.sin(t * 2) * 0.06);
          pilot(c, at0, ay, at(0.86, 0.84), { airborne: true, happy: true, tilt: go > 0 && go < 1 ? 0.06 : 0 }); lamp(c, at0 + at(150, 130), ay - 90, 0.62, t);
        } else {
          thief(c, pos[0], pos[1], S, t, { air, sack: n < 1, mood: n || shot ? 1 : 0 });
          if (n === 2) for (let i = 0; i < 4; i++) { const k = (t * 1.6 + i / 4) % 1; c.save(); c.globalAlpha = 0.7 * (1 - k); oval(c, pos[0] + 70 + k * 90, pos[1] - 150 - k * 20, 10 + k * 16, 9 + k * 14, '#ffffff'); c.restore(); }
          pilot(c, me[0], me[1] + hover, at(0.9, 0.88), { airborne: true, happy: st === 'hit' });
          if (lampAt) { const k = ease(clamp(lampAt.t / 1.2, 0, 1)); lamp(c, mix(lampAt.from[0] + 60, me[0] + at(150, 130), k), mix(lampAt.from[1], me[1] - 100 + hover, k) - Math.sin(k * Math.PI) * 90, mix(0.6, 0.62, k), t); }
          if (shot) { const [mx, my] = muzzle(), k = clamp(shot.t / 0.5, 0, 1), gx = shot.hit ? pos[0] : shot.x, gy = shot.hit ? pos[1] - 20 : shot.y; c.save(); if (shot.t > 0.6) c.globalAlpha = 1 - (shot.t - 0.6) / 0.5; net(c, mix(mx, gx, k), mix(my, gy, k) - Math.sin(k * Math.PI) * 50 + (shot.t > 0.5 ? (shot.t - 0.5) * 160 : 0), shot.hit ? 150 : 120, k, (1 - k) * 4); c.restore(); }
          else if (st === 'aim') { c.save(); c.translate(pos[0], pos[1] - 40); c.rotate(t * 0.8); c.setLineDash([26, 20]); c.lineWidth = 7; c.strokeStyle = '#ffe04f'; c.beginPath(); c.arc(0, 0, 165 + Math.sin(t * 5) * 6, 0, TAU); c.stroke(); c.restore(); } // 瞄准圈
        }
        dots(c, n, 3, '#ffcf45');
      }
    };
  };

  mission('thief', {
    name: '追踪小偷', by: 'xunxun', tall: true, airborne: true, host: 'stars', ground: 'stars', color: '#2568bb', music: 'fly',
    thanks: ['呼——星星灯回来啦！谢谢你们抓住小偷！'],
    emblem(c) { oval(c, 0, 0, 47, 47, '#bfe6ff', 0); c.save(); c.translate(0, 6); c.scale(0.86, 0.86); head(c, 2, 0); c.restore(); net(c, 0, 0, 42, 1); },
    toy: { play(n) { sfx('whoosh'); CP.audio.note(n % 5); }, draw(c, { s, t, q }) { c.save(); c.scale(s, s); const p = clamp(q / 0.9, 0, 1); lamp(c, 0, 0, 0.85, t); if (p < 1) net(c, 0, -70 * (1 - p) * Math.sin(p * Math.PI), 56, Math.sin(p * Math.PI), p * 3); c.restore(); } }
  }, g => stages(g, [search, dodge, capture]));
})();
