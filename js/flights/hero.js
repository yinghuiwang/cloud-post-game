// 飞行事件：九位主角各有一件拿手的，动手的办法都不一样。写法见 docs/extend/flight.md
//   安安  放下救生圈接小羊    泡泡  穿过白云，变成毛毛虫   大力  钩住睡帽，往上提太阳
//   疾风  飞到前面带小飞鼠    澜澜  沿着水珠喷出彩虹       铜铜  点发条
//   霜霜  用头顶接雪球        默默  找出藏着的变色龙       巡巡  点警灯，请云停一停
(() => {
  const CP = window.CP, { event, blob, face, INK, TAU } = CP.kit, U = CP.util, PI = Math.PI;
  const S = Math.sin, sfx = n => CP.audio.sfx(n), ease = U.ease, lerp = U.lerp, clamp = U.clamp;

  // ───────── 画画的小工具 ─────────
  const shp = (c, fill, path, lw) => { c.beginPath(); path(); blob(c, fill, lw); };
  const ell = (c, x, y, rx, ry, fill, lw, rot) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); blob(c, fill, lw); };
  // 粗线带描边：绳子、小胳膊
  const cord = (c, w, col, path) => { c.lineCap = c.lineJoin = 'round'; for (const [ww, cc] of [[w + 8, INK], [w, col]]) { c.beginPath(); path(); c.strokeStyle = cc; c.lineWidth = ww; c.stroke(); } };
  // 几个圆连成一团：先描边再填色，里面没有线
  const puff = (c, list, fill, lw = 5, ink = INK) => { for (const [col, d] of [[ink, lw], [fill, 0]]) { c.fillStyle = col; c.beginPath(); for (const [x, y, r] of list) { c.moveTo(x + r + d, y); c.arc(x, y, r + d, 0, TAU); } c.fill(); } };
  const shine = (c, x, y, rx, ry, rot = -.5) => { c.fillStyle = '#ffffffb0'; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
  const put = (c, x, y, s, rot, draw) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s, s); draw(); c.restore(); };
  const spring = t => { const u = clamp(t, 0, 1) - 1; return 1 + 2.9 * u * u * u + 1.9 * u * u; };
  const doze = (c, x, y, s) => { c.save(); c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 4 * s; for (const k of [-1, 1]) { c.beginPath(); c.arc(x + k * 17 * s, y, 7 * s, .15 * PI, .85 * PI); c.stroke(); } c.beginPath(); c.arc(x, y + 15 * s, 4 * s, 0, TAU); c.stroke(); c.restore(); };
  const tear = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - r * 1.7); c.quadraticCurveTo(x + r * 1.5, y + r, x, y + r); c.quadraticCurveTo(x - r * 1.5, y + r, x, y - r * 1.7); c.fill(); };
  // 贴图：同一个样子只画一次，之后直接贴，省掉每帧的渐变和描边。draw 画在原点，(l, t, w, h) 是它占的范围
  const stamps = new Map();
  function stamp(c, key, [l, t, w, h], draw) {
    const m = c.getTransform(), k = clamp(Math.ceil(Math.hypot(m.a, m.b) * 2) / 2, 1, 3), id = key + k; let q = stamps.get(id);
    if (!q) { q = document.createElement('canvas'); q.width = Math.ceil(w * k); q.height = Math.ceil(h * k); const x = q.getContext('2d'); x.scale(k, k); x.translate(-l, -t); draw(x); stamps.set(id, q); if (stamps.size > 24) stamps.delete(stamps.keys().next().value); }
    c.drawImage(q, l, t, w, h);
  }
  // 云的贴图：mood 是 ''、face、blink、happy
  const BLINK = () => (CP.time + 9.59) % 3.7 < .16;
  const puffy = (c, mood) => stamp(c, 'cloud' + mood, [-80, -52, 160, 100], x => CP.art.cloud(x, 0, 0, .95, mood ? { face: true, happy: mood === 'happy', blink: mood === 'blink' ? 1 : 0 } : {}));
  const bigCloud = c => stamp(c, 'big', [-177, -114, 354, 220], x => CP.art.cloud(x, 0, 0, 2.1)); // 大云按原大存，贴在整数位置上最省
  // 收场时跟着世界往左走掉
  const away = (g, from) => { const q = Math.max(0, g.over - from); return -q * q * 2600; };
  const come = (o, x, dt) => { o.x = lerp(o.x, x, 1 - Math.exp(-dt * 2.6)); };

  // 主角身上的一点，跟着他上下浮动和倾斜（和 scenes/fly.js 的画法对应）。数值看着机身量的
  function body(g) {
    let oy = g.y, v = 0;
    return {
      get tilt() { return clamp(v / 1400, -.25, .25) + g.tilt; },
      tick(dt) { v = lerp(v, (g.y - oy) / Math.max(dt, .001), .2); oy = g.y; },
      at(dx, dy) { const a = this.tilt, k = Math.cos(a), s = S(a); return { x: g.x + dx * k - dy * s, y: g.y + S(CP.time * 3) * 6 + dx * s + dy * k }; },
    };
  }

  // ───────── 安安：小羊的云太小，救生圈放下去当秋千 ─────────
  // 平放的救生圈，分成后半圈和前半圈，中间坐得下一位
  function buoy(c, front) {
    const a = front ? 0 : PI; c.lineCap = 'butt';
    for (const [w, col] of [[33, INK], [24, '#ffffff']]) { c.beginPath(); c.ellipse(0, 0, 66, 23, 0, a, a + PI); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
    c.strokeStyle = '#ff6b3d'; c.lineWidth = 24;
    for (const q of [.02, .4, .78]) { c.beginPath(); c.ellipse(0, 0, 66, 23, 0, a + q * PI, a + (q + .2) * PI); c.stroke(); }
  }
  function lamb(c, happy) {
    const k = S(CP.time * (happy ? 13 : 5)) * (happy ? 5 : 2);
    for (const [x, d] of [[-30, k], [-14, -k], [12, k], [28, -k]]) cord(c, 9, '#8a6a58', () => { c.moveTo(x, 22); c.lineTo(x + d, 47); });
    puff(c, [[-34, 2, 22], [-16, -16, 24], [12, -17, 24], [30, 4, 20], [6, 14, 24], [-18, 14, 22], [-54, -2, 10]], '#fffaf0');
    c.strokeStyle = '#e8d9c4'; c.lineWidth = 4; for (const [x, y] of [[-32, 4], [-8, -8], [2, 14]]) { c.beginPath(); c.arc(x, y, 8, .4, 3.4); c.stroke(); }
    ell(c, 18, -20, 15, 8, '#f0cda4', 4, .5); ell(c, 70, -20, 15, 8, '#f0cda4', 4, -.5);
    ell(c, 45, -14, 25, 28, '#f7dcb8', 5); puff(c, [[32, -38, 11], [46, -43, 13], [59, -37, 10]], '#fffaf0', 4);
    face(c, 47, -14, .72, happy);
  }
  event('anan-lamb', { who: ['anan'], limit: 10, lines: { hello: ['anan', '小羊的云朵太小啦。别着急，飞到它上面，放救生圈！'], ok: ['anan', '坐稳啦，像荡秋千一样。有我陪着你。'] } }, g => {
    const o = { x: g.R + 160, y: g.fy(505) }, nub = { x: 0, y: 0 }, ring = { x: g.x, y: g.y + 60 }, B = body(g); let len = 40, sat = 0, hop, out = false, sway = 0;
    const seat = (c, on) => { buoy(c, false); if (on) put(c, -2, -26, .92, 0, () => lamb(c, true)); buoy(c, true); };
    return {
      things: () => [o, ring], hand: () => ({ x: o.x + 5, y: o.y - 230 }),
      tick(dt) {
        B.tick(dt); if (!sat) come(o, g.at(770, 430), dt);
        const top = B.at(-5, 30), above = g.y < o.y - 90 && Math.abs(g.x - o.x) < 270;
        len += clamp((sat ? 200 : above ? clamp(o.y + 26 - top.y, 90, 420) : 40) - len, -330 * dt, 420 * dt);
        const q = 1 - Math.exp(-dt * 9), ox = ring.x; ring.x = lerp(ring.x, top.x, q); ring.y = top.y + len; sway = lerp(sway, (ring.x - ox) / Math.max(dt, .001) / 1500, .1);
        if (!sat && g.t > 1.1 && (U.dist(ring.x, ring.y, o.x, o.y + 26) < 85 || g.near(o.x, o.y, 120))) { sat = .001; hop = { x: o.x, y: o.y }; nub.x = o.x; nub.y = o.y + 60; sfx('pop'); g.star(o.x, o.y - 40, 3); g.done(2.3); }
        if (sat) { sat += dt; nub.y -= 90 * dt; nub.x -= 260 * dt * sat; }
        if (g.over > 2.15 && !out) { out = true; g.join(ring.x, ring.y, c => put(c, 0, 10, .62, 0, () => { CP.art.cloud(c, 0, 34, 1.15); seat(c, true); })); }
      },
      draw(c) {
        const w = S(CP.time * 7);
        if (sat) CP.art.cloud(c, nub.x, nub.y, .8, { face: true, happy: true });
        else CP.art.cloud(c, o.x + w * 10, o.y + 60, .62, { face: true });
        if (len > 45 && !out) {
          const top = B.at(-5, 30), s = clamp((len - 40) / 80, .2, 1), swing = sat ? S(sat * 4) * .22 * Math.min(1, sat * 2) - sway : -sway, land = ease(sat / .35);
          put(c, top.x, top.y, 1, swing, () => {
            const x = ring.x - top.x;
            cord(c, 5, '#ffd9a0', () => { c.moveTo(0, 0); c.lineTo(x, len - 92 * s); for (const k of [-1, 1]) { c.moveTo(x, len - 92 * s); c.lineTo(x + k * 62 * s, len - 4); } });
            put(c, x, len, s, 0, () => seat(c, land >= 1));
          });
          if (sat && land < 1) put(c, lerp(hop.x, ring.x, land), lerp(hop.y, ring.y - 26, land) - S(land * PI) * 60, .92, 0, () => lamb(c, true));
        }
        if (!sat) put(c, o.x + w * 6, o.y, .92, w * .13, () => lamb(c, len > 80));
      },
    };
  });

  // ───────── 泡泡：三朵白云穿过去就染上颜色，手拉手变成毛毛虫 ─────────
  const HUES = [['#ffc93c', '#ff9a4d'], ['#4fc9bd', '#d6fff4'], ['#ff9a4d', '#ffe27a']];
  function lump(c, i, k, look) { // 一节云；k 是染上了多少
    const list = [[-38, 10, 27], [-14, -16, 32], [22, -13, 31], [42, 12, 25], [2, 18, 32]], [col, dot] = HUES[i];
    if (look) for (const d of [-1, 1]) cord(c, 9, dot, () => { c.moveTo(d * 20, 42); c.lineTo(d * 20 + S(CP.time * 12 + i * 2 + d) * 7, 58); });
    puff(c, list, '#ffffff', 5, k > .5 ? INK : '#8fb8d2');
    if (k > 0) {
      c.save(); c.beginPath(); for (const [x, y, r] of list) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.clip();
      c.fillStyle = col; c.beginPath(); c.arc(-60 + 60 * k, 0, 125 * k, 0, TAU); c.fill();
      c.fillStyle = dot; if (k > .6) for (const [x, y, r] of [[-42, 14, 10], [-22, -28, 9], [32, -24, 11], [44, 18, 9], [-8, 40, 10]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
      c.restore();
    }
    shine(c, -24, -30, 10, 5);
  }
  function feelers(c) { for (const d of [-1, 1]) { cord(c, 5, '#ffc93c', () => { c.moveTo(d * 13, -40); c.quadraticCurveTo(d * 16, -64, d * 30 + S(CP.time * 6) * 4, -70); }); ell(c, d * 31 + S(CP.time * 6) * 4, -72, 9, 9, '#4fc9bd', 4); } }
  function worm(c, n, gap) { // 头在右边，一拱一拱
    for (let j = n - 1; j >= 0; j--) put(c, (1 - j) * gap, S(CP.time * 7 - j * 1.3) * 11, 1 - j * .1, 0, () => { if (!j) feelers(c); lump(c, j, 1, true); if (!j) face(c, 6, -2, 1, true); });
  }
  event('paopao-worm', { who: ['paopao'], limit: 10, lines: { hello: ['paopao', '哇，白白的小云想穿花衣服！我们从它们中间穿过去！'], ok: ['paopao', '嘻嘻，变成一条云朵毛毛虫啦！'] } }, g => {
    const at = i => [g.at([470, 680, 890][i], [170, 350, 530][i]), g.fy([235, 480, 260][i])];
    const list = [0, 1, 2].map(i => ({ x: g.R + 160 + i * 190, y: at(i)[1], k: 0, on: false })), smoke = [], B = body(g); let hue = 0, puffT = 0, mid, out = false;
    return {
      things: () => [...list, ...smoke, ...(mid ? [mid] : [])], hand: () => list.find(o => !o.on) || null,
      tick(dt) {
        B.tick(dt);
        list.forEach((o, i) => {
          if (!g.over) { come(o, at(i)[0], dt); o.y = at(i)[1]; }
          if (o.on) o.k = Math.min(1, o.k + dt / .45);
          else if (g.t > .9 && g.near(o.x, o.y, 135)) { o.on = true; hue = i; sfx('pop'); g.star(o.x, o.y, 1); CP.fx.burst(o.x, o.y, HUES[i][0], 16); }
        });
        // 尾巴后面拖出彩色的烟
        puffT -= dt; if (puffT < 0 && !g.over) { puffT = .07; const p = B.at(-112, -22); smoke.push({ x: p.x, y: p.y, t: 0, c: HUES[hue][smoke.length % 2 ? 1 : 0] }); if (smoke.length > 16) smoke.shift(); }
        for (const s of smoke) { s.t += dt; s.x -= 260 * dt; }
        if (!g.over && list.every(o => o.on && o.k > .8)) { mid = { x: g.x, y: g.y }; g.star(mid.x, mid.y, 2); g.done(2.6); }
        if (mid) { const q = 1 - Math.exp(-dt * 7); mid.x = lerp(mid.x, clamp(g.x - 20, g.L + 180, g.R - 180), q); mid.y = lerp(mid.y, g.y + (g.y < g.mid ? 250 : -235), q); } // 在主角上面或下面空的地方排队
        if (g.over) list.forEach((o, i) => { const q = 1 - Math.exp(-dt * 6); o.x = lerp(o.x, mid.x + (1 - i) * 92, q); o.y = lerp(o.y, mid.y, q); });
        if (g.over > 2.45 && !out) { out = true; g.join(mid.x, mid.y, c => put(c, 0, 0, .46, 0, () => worm(c, 3, 92))); }
      },
      draw(c) {
        for (const s of smoke) if (s.t < 1) { c.globalAlpha = .75 * (1 - s.t); c.fillStyle = s.c; c.beginPath(); c.arc(s.x, s.y, 10 + s.t * 26, 0, TAU); c.fill(); } c.globalAlpha = 1;
        if (out) return;
        if (g.over > .75) return put(c, mid.x, mid.y - Math.abs(S((g.over - .75) * 6)) * 26 * Math.max(0, 1.7 - g.over), 1, 0, () => worm(c, 3, 92));
        for (let i = 2; i >= 0; i--) { const o = list[i], b = S(CP.time * 3 + i * 2) * 9; put(c, o.x, o.y + b * (g.over ? 0 : 1), o.on ? spring(o.k) * .25 + .8 * Math.max(.7, 1 - i * .1 * (g.over ? 1 : 0)) : 1, 0, () => { if (g.over && !i) feelers(c); lump(c, i, o.k); face(c, 4, 0, .95, o.on); }); }
      },
    };
  });

  // ───────── 大力：太阳宝宝赖床，钩住睡帽往上提，“啵”地拔出来 ─────────
  function sunny(c, r, awake) {
    const n = 12, k = .25 + awake * .75;
    c.save(); c.rotate(CP.time * .35 * awake);
    for (let i = 0; i < n; i++) { c.rotate(TAU / n); shp(c, i % 2 ? '#ffb52e' : '#ff9a3d', () => { c.moveTo(-15, -r + 4); c.quadraticCurveTo(-8, -r - 30 * k, 0, -r - (i % 2 ? 48 : 36) * k); c.quadraticCurveTo(8, -r - 30 * k, 15, -r + 4); }, 4); }
    c.restore(); ell(c, 0, 0, r, r, '#ffd84d', 5.5); shine(c, -r * .45, -r * .5, r * .22, r * .12, -.7);
    if (awake > .5) face(c, 0, -2, 1.7, true); else { doze(c, 0, 0, 1.45); c.fillStyle = 'rgba(255,120,90,.4)'; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 46, 14, 10, 0, TAU); c.fill(); } }
  }
  // 睡帽：帽口中点在原点，帽尖的小环在 (tx, ty)
  function nightcap(c, tx, ty) {
    const path = () => { c.moveTo(-52, 0); c.bezierCurveTo(-56, -46, tx * .5 - 26, ty * .9 - 18, tx - 9, ty + 4); c.lineTo(tx + 9, ty + 8); c.bezierCurveTo(tx * .4 + 30, ty * .55, 58, -40, 52, 0); c.closePath(); };
    c.beginPath(); c.arc(tx, ty - 6, 13, 0, TAU); c.strokeStyle = INK; c.lineWidth = 14; c.stroke(); c.strokeStyle = '#ffd84d'; c.lineWidth = 6; c.stroke();
    shp(c, '#5b9ad6', path); c.save(); c.beginPath(); path(); c.clip(); c.strokeStyle = '#d6ecff'; c.lineWidth = 11; for (const q of [.3, .62]) { c.beginPath(); c.moveTo(tx * q - 70, ty * q + 6); c.quadraticCurveTo(tx * q, ty * q - 22, tx * q + 70, ty * q + 2); c.stroke(); } c.restore();
    c.beginPath(); c.roundRect(-60, -10, 120, 24, 12); blob(c, '#fff6e0', 5);
  }
  event('dali-sun', { who: ['dali'], limit: 11, lines: { hello: ['dali', '太阳宝宝赖床啦。飞到它上面，钩住帽子，往上提！'], ok: ['dali', '嘿哟……啵！太阳起床啦，暖乎乎的。'] } }, g => {
    const R0 = 72, o = { x: g.R + 260, y: g.fy(625) }, sun = { x: 0, y: 0 }, cap = { x: 0, y: 0 }, B = body(g); let st = 0, len = 0, rise = 0, open = 0;
    const loop = () => ({ x: o.x - 62, y: o.y - 230 }); // 帽尖小环待着的地方
    return {
      things: () => [o, sun, cap], hand: () => st ? { x: o.x - 42, y: g.top + 5 } : { x: o.x - 42, y: Math.max(g.top + 45, o.y - 230 - 185) },
      tick(dt) {
        B.tick(dt); if (!g.over) come(o, g.at(740, 410), dt);
        const p = B.at(-20, 78), q = loop();
        if (!st) {
          const over = Math.abs(p.x - q.x) < 190 && p.y < q.y + 10;
          len += clamp((over ? clamp(q.y - 22 - p.y, 0, 460) : 0) - len, -500 * dt, 460 * dt);
          if (g.t > 1.1 && Math.abs(p.x - q.x) < 75 && Math.abs(p.y + len - q.y + 22) < 45) { st = 1; sfx('click'); g.cheer(.5); }
        } else if (st === 1) {
          len = Math.max(20, len - (g.y < g.top + 75 ? 170 : 22) * dt); // 绞盘也帮一点忙，本来就飞得很高也提得动
          rise = Math.max(0, q.y - 22 - (p.y + len));
          if (rise > 125) { st = 2; sun.x = o.x; sun.y = o.y - 120 - rise * .55; sfx('pop'); sfx('bump'); CP.fx.burst(o.x, o.y - 110, '#ffffff', 26); g.star(sun.x, sun.y, 3); g.done(2.5); }
        } else { open = Math.min(1, open + dt / .5); len = Math.max(70, len - 200 * dt); const side = g.x + 275 < g.R - 90 ? 275 : -285, e = 1 - Math.exp(-dt * 4.5); sun.x = lerp(sun.x, clamp(g.x + side, g.L + 118, g.R - 118), e); sun.y = lerp(sun.y, g.y + g.at(95, 60), e); if (g.over > 1.8) sun.y -= (g.over - 1.8) * 2300 * dt; }
      },
      draw(c) {
        const p = B.at(-20, 74), hook = { x: p.x, y: p.y + len }, q = loop(), dx = away(g, 1.8), tug = st === 1 ? S(CP.time * 34) * Math.min(3, rise * .04) : 0;
        if (st === 2) { // 起床啦：身后一圈暖光
          put(c, Math.round(sun.x), Math.round(sun.y), Math.max(.13, spring(open)), 0, () => stamp(c, 'glow', [-330, -330, 660, 660], x => { const a = x.createRadialGradient(0, 0, 40, 0, 0, 330); a.addColorStop(0, '#fff2a8dd'); a.addColorStop(1, '#fff2a800'); x.fillStyle = a; x.beginPath(); x.arc(0, 0, 330, 0, TAU); x.fill(); }));
          put(c, sun.x, sun.y, 1 + S(Math.min(1, open) * PI) * .18, S(CP.time * 5) * .06, () => { for (const d of [-1, 1]) cord(c, 12, '#ffd84d', () => { c.moveTo(d * 62, 24); c.quadraticCurveTo(d * 96, 18, d * 112, -14 + S(CP.time * 9) * 10); }); sunny(c, R0, open); });
        } else {
          const sy = o.y - 120 - rise * .55, tip = st ? { x: hook.x, y: hook.y + 26 } : q;
          put(c, o.x + tug, sy, 1, 0, () => sunny(c, R0, 0));
          put(c, o.x - 6 + tug, sy - 52, 1, -.1, () => nightcap(c, tip.x - o.x + 6, tip.y - sy + 52));
        }
        // 云被窝：提起来时被拱得高高的
        put(c, Math.round(o.x + dx), Math.round(o.y + 6), 1, 0, () => { c.scale(1 - rise * .0006, 1 + rise * .0016 * (st < 2)); bigCloud(c); });
        if (!st) for (let i = 0; i < 2; i++) { const z = (CP.time * .5 + i * .5) % 1, x = o.x + 82 + z * 34, y = o.y - 185 - z * 74, s = 9 + z * 9; c.globalAlpha = S(z * PI); cord(c, 5, '#ffffff', () => { c.moveTo(x - s, y - s); c.lineTo(x + s, y - s); c.lineTo(x - s, y + s); c.lineTo(x + s, y + s); }); } c.globalAlpha = 1;
        if (len > 4 || st) {
          cord(c, 6, '#ffc94a', () => { c.moveTo(p.x, p.y - 12); c.lineTo(hook.x, hook.y); });
          if (st === 2) { c.globalAlpha = 1 - ease((g.over - 1.9) / .5); put(c, hook.x, hook.y + 100, .9, S(CP.time * 6) * .16, () => nightcap(c, 0, -80)); c.globalAlpha = 1; }
          cord(c, 8, '#d5dee6', () => { c.moveTo(hook.x, hook.y - 4); c.lineTo(hook.x, hook.y + 14); c.arc(hook.x - 11, hook.y + 16, 11, 0, PI * .95); });
          ell(c, hook.x, hook.y - 4, 9, 9, '#4faa86', 4);
        }
      },
    };
  });

  // ───────── 疾风：飞到小飞鼠前面，尾推桨的风带它翻个大跟头 ─────────
  function glider(c, happy, flap) { // 张开四肢滑翔的小飞鼠，头朝右
    const f = flap * 7;
    shp(c, '#a87a50', () => { c.moveTo(-48, -6); c.bezierCurveTo(-78, -40, -128, -38, -134, -8 + f); c.bezierCurveTo(-130, 18, -80, 22, -48, 10); c.closePath(); });
    c.strokeStyle = '#d9b083'; c.lineWidth = 6; c.beginPath(); c.moveTo(-114, -8 + f * .6); c.quadraticCurveTo(-84, -14, -58, 0); c.stroke();
    shp(c, '#f3d6a8', () => { c.moveTo(38, -48 - f); c.quadraticCurveTo(-8, -32, -54, -56 - f); c.quadraticCurveTo(-42, 0, -56, 52 + f); c.quadraticCurveTo(-6, 34, 40, 50 + f); c.quadraticCurveTo(26, 0, 38, -48 - f); });
    for (const [x, y] of [[40, -50 - f], [-55, -57 - f], [-57, 54 + f], [42, 52 + f]]) ell(c, x, y, 9, 8, '#c4935f', 4);
    ell(c, -6, 0, 50, 26, '#b98a5e', 5); shp(c, '#8d6340', () => { c.moveTo(-50, -4); c.quadraticCurveTo(-10, -12, 22, -6); c.lineTo(22, 4); c.quadraticCurveTo(-10, -1, -50, 4); c.closePath(); }, 0);
    shp(c, '#4fc0e6', () => { c.moveTo(22, 12); c.quadraticCurveTo(-2, 24 + f, -30, 14 + f * 2); c.lineTo(-26, 32 + f * 2); c.quadraticCurveTo(4, 38, 30, 22); c.closePath(); }, 4); // 小围巾
    for (const y of [-24, -14]) ell(c, 28 + (y + 24), y - 8, 9, 12, '#b98a5e', 4, -.3);
    ell(c, 44, -4, 30, 27, '#c4935f', 5); ell(c, 54, 6, 18, 13, '#fff0d2', 0);
    for (const [x, y] of [[40, -9], [62, -9]]) { c.fillStyle = INK; if (happy) { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(x, y + 2, 7, PI, 0); c.stroke(); } else { c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 2, y - 3, 2.6, 0, TAU); c.fill(); } }
    c.fillStyle = INK; c.beginPath(); c.ellipse(55, 1, 5, 3.6, 0, 0, TAU); c.fill(); shp(c, happy ? '#c0564a' : INK, () => c.arc(55, 7, happy ? 7 : 3, 0, PI), happy ? 3 : 2);
  }
  event('jifeng-ride', { who: ['jifeng'], limit: 10, lines: { hello: ['jifeng', '小飞鼠想兜风！快飞到它前面，让它跟着我的风！'], ok: ['jifeng', '呼——翻了个大跟头！走，一起兜风去！'] } }, g => {
    const o = { x: g.R + 160, y: g.fy(330) }, B = body(g), tail = []; let p = 0, a = 0, from, out = false;
    return {
      things: () => [o, ...tail, ...(from ? [from] : [])], hand: () => ({ x: g.at(860, 570), y: o.y }),
      tick(dt) {
        B.tick(dt);
        if (!g.over) {
          come(o, g.x > o.x - 60 ? g.at(420, 170) : g.at(620, 480), dt); /* 主角超过去，它就落到后面 */ o.y = lerp(o.y, g.fy(330) + S(CP.time * 1.8) * 16 - (Math.abs(g.x - o.x) < 210 ? 95 : 0), 1 - Math.exp(-dt * 6)); // 主角从身边过时让一让
          const ahead = g.t > 1.2 && g.x > o.x + g.at(190, 165) && Math.abs(g.y - o.y) < 150;
          if (ahead && !p) sfx('whoosh'); p = clamp(p + (ahead ? dt / .65 : -dt), 0, 1);
          if (p >= 1) { from = { x: o.x, y: o.y }; g.star(o.x, o.y, 3); g.done(2.7); }
          return;
        }
        // 从尾巴后面出发，越过头顶，兜一大圈回来
        a = ease((g.over - .1) / 1.75); const w = PI + a * TAU, k = ease(g.over / .45);
        o.x = lerp(from.x, g.x + Math.cos(w) * g.at(270, 235), k); o.y = lerp(from.y, g.y + 10 + S(w) * 205, k);
        tail.push({ x: o.x, y: o.y }); if (tail.length > 22) tail.shift(); for (const t of tail) t.x -= 120 * dt;
        if (g.over > 2.5 && !out) { out = true; g.join(o.x, o.y, c => put(c, 14, 0, .62, S(CP.time * 3) * .08, () => glider(c, true, S(CP.time * 11)))); }
      },
      paint(c) {
        if (out) return;
        if (tail.length > 3) for (const [w, col] of [[26, '#bfe4ff88'], [9, '#ffffffcc']]) { c.beginPath(); tail.forEach((t, i) => i ? c.lineTo(t.x, t.y) : c.moveTo(t.x, t.y)); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
        const spin = g.over ? a * TAU : S(CP.time * 1.8) * .07; put(c, o.x, o.y, 1, spin, () => glider(c, p > .2 || g.over > 0, S(CP.time * (p > .1 || g.over ? 20 : 5))));
      },
      draw(c) {
        const m = B.at(-134, -4), on = g.over ? Math.max(0, 1 - g.over / .5) : p;
        if (on > 0) { // 从尾推桨卷出来的风，裹住小飞鼠
          c.strokeStyle = '#ffffff'; c.lineCap = 'round'; c.globalAlpha = Math.min(1, on * 1.6) * .85;
          for (let i = 0; i < 5; i++) {
            const e = (i - 2) * 30; c.lineWidth = 9 - Math.abs(i - 2) * 2; c.beginPath();
            for (let j = 0; j <= 14; j++) { const q = j / 14, x = lerp(m.x, o.x - 110, q), y = lerp(m.y, o.y, q) + e * (.45 + q) + S(q * 9 - CP.time * 16 + i) * 9 * q; j ? c.lineTo(x, y) : c.moveTo(x, y); }
            c.setLineDash([46, 30]); c.lineDashOffset = -CP.time * 620; c.stroke();
          }
          c.setLineDash([]); c.globalAlpha = 1;
        }
        if (g.over) { c.strokeStyle = '#ffffffaa'; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const x = g.R + 200 - (g.over * 1500 + i * 367) % (g.R - g.L + 500), y = g.fy(110 + (i * 173) % 480); c.lineWidth = 4 + i % 3 * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 130, y); c.stroke(); } }
        if (!g.over || o.y < g.y) this.paint(c);
      },
      front(c) { if (g.over && o.y >= g.y) this.paint(c); }, // 兜到前面来时，画在主角前面
    };
  });

  // ───────── 澜澜：沿着水珠飞，喷出一道彩虹，小鸭子滑过去找妈妈 ─────────
  function duck(c, s, happy, seed, step) { // 脚底在原点，脸朝右
    c.save(); c.scale(s, s); const k = step ? S(CP.time * 16 + seed) : 0;
    for (const [x, d] of [[-8, k], [10, -k]]) ell(c, x + d * 6, -3 - Math.max(0, d) * 6, 11, 5, '#ff9447', 4);
    shp(c, '#ffd84d', () => { c.moveTo(-46, -46); c.quadraticCurveTo(-30, -38, -12, -44); c.bezierCurveTo(40, -44, 40, -6, 2, -6); c.bezierCurveTo(-32, -6, -42, -22, -46, -46); });
    ell(c, 18, -58, 24, 23, '#ffd84d', 5); shp(c, '#ff9447', () => { c.moveTo(38, -62); c.quadraticCurveTo(58, -62, 60, -54); c.quadraticCurveTo(54, happy ? -42 : -48, 37, -50); c.closePath(); }, 4);
    c.fillStyle = c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); if (happy) { c.arc(23, -62, 6, PI, 0); c.stroke(); } else { c.arc(23, -63, 5, 0, TAU); c.fill(); }
    cord(c, 3, '#ffd84d', () => { c.moveTo(14, -81); c.quadraticCurveTo(10, -92, 2, -90); });
    c.save(); c.translate(-14, -30); c.rotate(happy ? S(CP.time * 18 + seed) * .5 - .4 : 0); ell(c, -4, 2, 17, 10, '#ffbe3a', 4, .2); c.restore(); c.restore();
  }
  const BANDS = ['#ff7d5c', '#ffb04d', '#ffe36b', '#7fd68a', '#6cc0f2', '#8f97ea'];
  event('lanlan-slide', { who: ['lanlan'], limit: 11, lines: { hello: ['lanlan', '小鸭子要去找妈妈！沿着小水珠飞，看我喷出彩虹！'], ok: ['lanlan', '彩虹滑梯，成功！小鸭子，加油滑！'] } }, g => {
    const B = body(g); let p = 0, off = 1, note = 0;
    const RX = () => g.at(300, 205), RY = () => g.at(215, 330), CX = () => g.at(620, 350), BY = () => g.fy(585);
    const arc = (q, k = 0) => ({ x: CX() - Math.cos(q * PI) * (RX() + k), y: BY() - S(q * PI) * (RY() + k) });
    const way = q => { const d = arc(q); return { x: d.x + 10, y: Math.max(g.top, d.y - 150 - 110 * q * q * q) }; }; // 主角飞的路，在彩虹上方
    const shift = () => off * off * 1100 + away(g, 2.75);
    return {
      things: () => [], hand: () => way(Math.min(1, p + .2)),
      tick(dt) {
        B.tick(dt); off = Math.max(0, off - dt / .9);
        if (g.over || g.t < 1) return;
        const old = p; for (let i = 0; i < 4 && p < 1 && U.dist(g.x, g.y, way(Math.min(1, p + .06)).x, way(Math.min(1, p + .06)).y) < 165 && p - old < dt / 1.5; i++) p = Math.min(1, p + dt / 5);
        if (p > old && Math.floor(p * 6) > note) { note++; CP.audio.note((note - 1) % 4); if (note % 2) sfx('splash'); }
        if (p >= 1) { g.star(arc(1).x, arc(1).y - 60, 4); g.done(3.3); }
      },
      draw(c) {
        c.save(); c.translate(shift(), 0);
        if (p > 0) { // 彩虹长到水喷到的地方
          c.lineCap = 'butt'; BANDS.forEach((col, i) => { c.beginPath(); c.ellipse(CX(), BY(), RX() - i * 13, RY() - i * 13, 0, PI, PI + PI * p); c.strokeStyle = col; c.lineWidth = 14; c.stroke(); });
          c.beginPath(); c.ellipse(CX(), BY(), RX() + 4, RY() + 4, 0, PI, PI + PI * p); c.strokeStyle = '#ffffffb0'; c.lineWidth = 5; c.stroke();
        }
        for (let i = 1; i <= 9; i++) { const q = i / 9; if (q < p + .05 || g.over) continue; const w = way(q), b = 1 + S(CP.time * 6 - i) * .18; tear(c, w.x, w.y, 16 * b, '#2f86bd'); tear(c, w.x, w.y, 11 * b, '#8fdcff'); }
        const A = arc(0), Z = arc(1);
        CP.art.cloud(c, A.x - 38, A.y + 22, 1.25, {}); CP.art.cloud(c, Z.x + 22, Z.y + 22, 1.6, {});
        if (g.over || p > 0) { c.fillStyle = '#ffffffcc'; for (const q of [A, Z]) { if (q === Z && p < 1) continue; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(q.x - 48 + i * 26, q.y + 2 + (i % 2) * 5, 16, 0, TAU); c.fill(); } } }
        const slid = i => clamp((g.over - .15 - i * .28) / 1.5, 0, 1);
        put(c, Z.x + 74, Z.y + 8 - (g.over > 1.4 ? Math.abs(S(CP.time * 9)) * 14 : 0), 1, 0, () => { c.scale(-1, 1); duck(c, 1.25, g.over > 0, 0, g.over > 1.4); });
        for (let i = 2; i >= 0; i--) {
          const q = slid(i), wait = { x: A.x - 78 + (2 - i) * 34, y: A.y + 6 };
          if (!q) { put(c, wait.x, wait.y - Math.abs(S(CP.time * 5 + i)) * (p > .1 ? 16 : 5), 1, 0, () => duck(c, .66, p > .1, i, true)); continue; }
          const e = q * q * .55 + q * .45, u = e * (1 - i * .035), d = arc(u, 7), slope = Math.atan2(-Math.cos(u * PI) * RY(), S(u * PI) * RX()), home = ease((q - .92) / .08);
          put(c, d.x - home * (2 + i * 36), d.y, 1, slope * (1 - home) * .85, () => duck(c, .66, true, i, q >= 1 || q < .4));
        }
        c.restore();
        if (!g.over && p > 0 && p < 1) { // 从机腹水箱底下的喷口洒出来
          const n = B.at(-9, 74), d = arc(p);
          for (let i = 0; i < 16; i++) { const q = (CP.time * 2.3 + i / 16) % 1, w = ((i * 7) % 5 - 2) * 17 * q; tear(c, lerp(n.x, d.x, q) + w, lerp(n.y, d.y, q * q * .7 + q * .3), 5 + q * 6, i % 3 ? '#7fd0f7' : '#e2f8ff'); }
        }
      },
    };
  });

  // ───────── 铜铜：给铁皮小乌龟上发条，上满了它跑得飞快 ─────────
  function tinTurtle(c, turn, wake, fast) { // turn 发条角度；wake 0~1 醒了多少
    const k = S(CP.time * (fast ? 30 : 6)) * wake;
    c.save(); c.translate(-72, -6); c.scale(1, Math.abs(Math.cos(turn)) * .8 + .2); // 发条钥匙，在尾巴这头
    for (const d of [-1, 1]) ell(c, -34, d * 21, 17, 19, '#ffc94a', 5); for (const d of [-1, 1]) ell(c, -34, d * 21, 6, 7, '#fff3cf', 4); c.restore();
    cord(c, 9, '#d9a441', () => { c.moveTo(-94, -6); c.lineTo(-60, -6); });
    for (const [x, d] of [[-34, k], [34, -k]]) { c.save(); c.translate(x, 28); c.rotate(d * .6 + .25); c.beginPath(); c.roundRect(-13, -6, 26, 38, 13); blob(c, '#e9c07a', 5); c.restore(); }
    c.save(); c.translate(60, 4 + (1 - wake) * 14); c.rotate((1 - wake) * .35); // 头，没劲时耷拉着
    ell(c, 24, -12, 31, 28, '#f2d08a', 5); shine(c, 10, -27, 7, 4);
    if (wake > .95) face(c, 28, -14, .9, true); else if (wake > .3) face(c, 28, -14, .85); else doze(c, 28, -14, .8); c.restore();
    shp(c, '#4f9f8b', () => { c.moveTo(-72, 18); c.bezierCurveTo(-72, -72, 66, -72, 68, 18); c.closePath(); });
    c.save(); c.strokeStyle = '#2f7565'; c.lineWidth = 5; c.beginPath(); c.moveTo(-26, -44); c.lineTo(-36, 14); c.moveTo(24, -44); c.lineTo(34, 14); c.stroke(); c.restore();
    shp(c, '#b8743a', () => c.arc(-1, -18, 14, 0, TAU), 4); c.save(); c.translate(-1, -18); c.rotate(turn); c.strokeStyle = '#ffe3a6'; c.lineWidth = 5; c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.stroke(); c.restore(); // 螺丝
    c.beginPath(); c.roundRect(-82, 8, 162, 22, 11); blob(c, '#ffc94a', 5); c.fillStyle = '#a06a1f'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-64 + i * 25, 19, 3.4, 0, TAU); c.fill(); }
    shine(c, -38, -30, 12, 6, -.8);
    cord(c, 7, '#d5dee6', () => { c.moveTo(0, -52); c.lineTo(0, -74); }); // 壳顶的小螺旋桨
    const w = wake > .05 ? Math.cos(CP.time * (8 + wake * 26)) : .92; if (wake > .5) { c.fillStyle = '#ffffff66'; c.beginPath(); c.ellipse(0, -78, 66, 12, 0, 0, TAU); c.fill(); }
    for (const d of [-1, 1]) ell(c, d * 33 * w, -78 + (wake > .05 ? 0 : d * 4), Math.max(4, 31 * Math.abs(w)), 9, '#ff9447', 4); ell(c, 0, -78, 8, 8, '#ffc94a', 4);
  }
  event('tongtong-turtle', { who: ['tongtong'], limit: 11, lines: { hello: ['tongtong', '铁皮小乌龟停住啦。小队长，点一点它的金色发条。'], ok: ['tongtong', '发条上满了。哎呀，乌龟跑得比我还快。'] } }, g => {
    const o = { x: g.R + 200, y: g.fy(330) }, B = body(g); let n = 0, turn = 0, wake = 0, reach = 0, out = false, tilt = 0, from;
    const key = () => ({ x: o.x - 112, y: o.y - 4 });
    return {
      things: () => [o, ...(from ? [from] : [])], hand: () => { const k = key(); return { x: k.x, y: k.y, tap: true }; },
      tap(x, y) { if (g.over || g.t < .3 || U.dist(x, y, key().x + 40, key().y) > 135) return false; if (reach < .25) { n++; reach = 1; sfx('hoist'); CP.fx.burst(key().x, key().y, '#ffd84d', 8); g.cheer(.4); } return true; },
      tick(dt) {
        B.tick(dt); reach = Math.max(0, reach - dt / .6); turn = lerp(turn, n * PI, 1 - Math.exp(-dt * 8)); wake = lerp(wake, n / 3, 1 - Math.exp(-dt * 6));
        if (!g.over) {
          come(o, clamp(g.x + g.at(400, 345), g.at(560, 420), g.R - 175), dt); const y = g.R - 175 - g.x > 265 ? g.y + 10 : g.y + (g.y > g.mid ? -245 : 245); o.y = lerp(o.y, clamp(y, g.top + 40, g.low), 1 - Math.exp(-dt * 2)); // 主角太靠右，就待到他上面或下面
          if (n >= 3 && reach < .3) { from = { x: o.x, y: o.y }; g.star(o.x, o.y, 3); sfx('whoosh'); g.done(3); }
          return;
        }
        turn -= dt * 22; const t = g.over; // 先蹲一下，嗖地冲出去，再从后面追上来，绕到前头
        if (t < .35) { o.x = from.x - ease(t / .35) * 46; tilt = -.12; }
        else if (t < 1) { o.x += (t - .3) * 5200 * dt; o.y -= 120 * dt; tilt = -.1; }
        else if (t < 2) { const q = ease(t - 1); o.x = lerp(g.L - 190, g.x + g.at(330, 290), q); o.y = g.y - S(q * PI) * 215 + 10; tilt = Math.cos(q * PI) * -.45; }
        else { tilt = lerp(tilt, 0, .1); o.x = lerp(o.x, g.x + g.at(320, 285), .08); o.y = lerp(o.y, g.y - 10, .08); }
        if (t > 2.85 && !out) { out = true; g.join(o.x, o.y, c => put(c, 8, 8, .56, 0, () => tinTurtle(c, -CP.time * 9, 1, true))); }
      },
      draw(c) {
        if (out) return; const s = 1.12;
        if (g.over && g.over < 2) { c.strokeStyle = '#ffffffcc'; c.lineCap = 'round'; c.lineWidth = 8; if (g.over > .35) for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(o.x - 130, o.y - 48 + i * 30); c.lineTo(o.x - 220 - (i * 61) % 100, o.y - 48 + i * 30); c.stroke(); } }
        if (!g.over || g.over < .6) { const q = g.over ? from : o; CP.art.cloud(c, q.x + 4, q.y + 74 + S(CP.time * 2) * 3 + g.over * 120, 1.35 - g.over, {}); }
        put(c, o.x, o.y + S(CP.time * 2) * 3, s, tilt + S(CP.time * 26) * .025 * wake * (g.over ? 0 : 1), () => tinTurtle(c, turn, wake, g.over > 0));
        if (reach > 0 && !g.over) { // 伸出小扳手，转发条
          const a = B.at(100, 20), k = key(), q = S(Math.min(1, (1 - reach) * 1.25) * PI), x = lerp(a.x, k.x - 30, Math.min(1, q * 1.4)), y = lerp(a.y, k.y, Math.min(1, q * 1.4));
          cord(c, 11, '#b8743a', () => { c.moveTo(a.x - 14, a.y); c.lineTo(x, y); }); put(c, x, y, 1, S(CP.time * 14) * .4, () => { c.beginPath(); c.arc(16, 0, 17, .6, TAU - .6); c.strokeStyle = INK; c.lineWidth = 19; c.stroke(); c.strokeStyle = '#d5dee6'; c.lineWidth = 11; c.stroke(); });
        }
      },
    };
  });

  // ───────── 霜霜：两边是倾转桨，头顶正好空着，接住雪球堆雪人 ─────────
  const ball = (c, r) => { ell(c, 0, 0, r, r, '#ffffff', 5); c.save(); c.strokeStyle = '#cfe6f3'; c.lineWidth = r * .2; c.beginPath(); c.arc(0, 0, r * .74, .3, 1.75); c.stroke(); c.restore(); shine(c, -r * .4, -r * .4, r * .2, r * .12); };
  const snowHat = c => { shp(c, '#ff9447', () => { c.moveTo(-23, 0); c.lineTo(-17, -36); c.quadraticCurveTo(0, -42, 17, -36); c.lineTo(23, 0); c.closePath(); }); c.beginPath(); c.roundRect(-34, -6, 68, 13, 6); blob(c, '#ffc94a', 4.5); ell(c, 0, -40, 9, 9, '#fff6e0', 4); };
  // 雪人：底下那个球的底边在原点。n 是堆了几样
  function snowman(c, n, wave) {
    if (n > 0) { if (wave) for (const d of [-1, 1]) { const a = d < 0 ? .3 : 1 + S(CP.time * 14) * .35, x = d * (34 + 24 * Math.cos(a)), y = -40 - 34 * S(a); cord(c, 8, '#ffffff', () => { c.moveTo(d * 30, -40); c.lineTo(x, y); }); ell(c, x, y, 10, 10, '#45b9e0', 4); } c.save(); c.translate(0, -34); ball(c, 38); c.restore(); }
    if (n > 1) {
      c.save(); c.translate(0, -90); ball(c, 29); c.fillStyle = INK; for (const d of [-9, 13]) { if (wave) { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(d, -3, 5, PI, 0); c.stroke(); } else { c.beginPath(); c.arc(d, -5, 4.5, 0, TAU); c.fill(); } }
      shp(c, '#ff8a3d', () => { c.moveTo(4, -1); c.quadraticCurveTo(26, 2, 34, 8); c.quadraticCurveTo(18, 11, 3, 8); c.closePath(); }, 3.5); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(1, 9, 9, .5, 2.4); c.stroke(); c.restore();
      cord(c, 9, '#45b9e0', () => { c.moveTo(-22, -68); c.quadraticCurveTo(0, -60, 22, -68); c.moveTo(-15, -65); c.lineTo(-24, -42); });
      c.fillStyle = INK; for (const y of [-42, -25]) { c.beginPath(); c.arc(4, y, 3.6, 0, TAU); c.fill(); }
    }
    if (n > 2) put(c, 1, -112, 1, -.1, () => snowHat(c));
  }
  event('shuangshuang-snowman', { like: 'snowman', who: ['shuangshuang'], limit: 11, lines: { hello: ['shuangshuang', '哈哈，掉雪球啦！我们飞到下面，用头顶接住它！'], ok: ['shuangshuang', '哈哈哈，雪人坐在我头上！你好呀！'] } }, g => {
    const B = body(g), SEAT = -60, tops = [-34, -90, -112], o = { x: g.at(640, 420), y: -90 }; let n = 0, land = 1, fly = null, out = false, wob = 0;
    const next = () => { o.x = clamp(g.x + (n % 2 ? -1 : 1) * g.at(240, 190) + (n % 2 && g.x < g.at(500, 330) ? g.at(480, 380) : 0), g.at(300, 170), g.at(900, 560)); if (n === 1 || n === 2) o.x = o.x > g.at(890, 550) ? g.at(640, 330) : o.x; o.y = g.H > g.W ? 60 : -80; };
    next();
    const piece = (c, i) => i < 2 ? ball(c, [38, 29][i]) : snowHat(c);
    return {
      things: () => [o, ...(fly ? [fly] : [])], hand: () => fly ? null : { x: o.x, y: g.fy(430) },
      tick(dt) {
        B.tick(dt); land = Math.min(1, land + dt / .45); wob = Math.max(0, wob - dt);
        if (fly) { // 接住了，跳到头顶上摆好
          fly.t += dt / .28; if (fly.t < 1) return; fly = null; n++; land = 0; wob = .6; sfx(n < 3 ? 'bump' : 'pop'); const p = B.at(0, SEAT + tops[n - 1]); CP.fx.burst(p.x, p.y, '#ffffff', 12); g.star(p.x, p.y, 1);
          if (n === 3) { g.done(2.4); for (let i = 0; i < 3; i++) CP.fx.burst(p.x + (i - 1) * 90, p.y - 20, '#ffffff', 12); } else next(); return;
        }
        if (n < 3) {
          o.y += g.at(250, 380) * dt * (g.t < .6 ? .4 : 1);
          const p = B.at(0, SEAT + tops[n]);
          if (Math.abs(o.x - p.x) < 130 && o.y > p.y - 40 && o.y < g.y + 80) fly = { x: o.x, y: o.y, t: 0 };
          else if (o.y > g.H + 80) next(); // 没接着，再掉一个
        }
        if (g.over > 2.25 && !out) { out = true; const p = B.at(0, SEAT); g.join(p.x, p.y, c => put(c, 0, 34, .66, 0, () => { CP.art.cloud(c, 0, 8, 1.1); snowman(c, 3, true); })); }
      },
      draw(c) {
        c.fillStyle = '#ffffffd0'; for (let i = 0; i < 14; i++) { const y = (CP.time * (70 + i % 4 * 26) + i * 131) % g.H, x = g.L + (i * 211 + S(CP.time + i) * 22) % (g.R - g.L); c.beginPath(); c.arc(x, y, 4 + i % 3 * 2, 0, TAU); c.fill(); }
        if (n < 3 && !fly) {
          CP.art.cloud(c, o.x, g.at(24, 120), 1.35, { face: true, happy: o.y > 60 }); if (o.y < g.at(20, 100)) return;
          c.strokeStyle = '#ffffffb0'; c.lineWidth = 7; c.lineCap = 'round'; for (const d of [-22, 0, 22]) { c.beginPath(); c.moveTo(o.x + d, o.y - 58); c.lineTo(o.x + d, o.y - 88 - (d ? 0 : 20)); c.stroke(); }
          put(c, o.x, o.y, 1.15, S(CP.time * 4) * .2, () => piece(c, n));
        }
      },
      front(c) {
        if (out) return; const p = B.at(0, SEAT), sq = 1 - S(land * PI) * .16;
        if (n) { c.save(); c.translate(p.x, p.y); c.rotate(B.tilt + S(CP.time * 15) * wob * .13); c.scale(2 - sq, sq); snowman(c, n, g.over > 0); c.restore(); }
        if (fly) { const e = ease(fly.t), q = B.at(0, SEAT + tops[n]); put(c, lerp(fly.x, q.x, e), lerp(fly.y, q.y, e) - S(e * PI) * 46, 1.1, 0, () => piece(c, n)); }
      },
    };
  });

  // ───────── 默默：眼睛最尖，找出和云一样白的变色龙 ─────────
  const HIDE = '#eef7fd', EDGE = '#c3dcea';
  // k = [尾巴, 身子, 脑袋] 各露出来多少
  function chameleon(c, k, lick) {
    const skin = i => k[i] > .5 ? ['#ffb84d', '#6cc46a', '#8fd65c'][i] : HIDE, ink = i => k[i] > .5 ? INK : EDGE, lw = 6;
    const part = (i, path, fill, w = lw) => { c.beginPath(); path(); c.fillStyle = fill || skin(i); c.fill(); c.strokeStyle = ink(i); c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
    // 卷起来的尾巴
    for (const [w, col] of [[34, ink(0)], [22, skin(0)]]) { c.beginPath(); c.moveTo(-62, 14); for (let j = 0; j <= 34; j++) { const q = j / 34, a = 1.1 + q * TAU * 1.35, r = 50 * (1 - q * .82); c.lineTo(-122 - Math.cos(a) * r * -1, 8 - S(a) * r * -1 - 14); } c.strokeStyle = col; c.lineWidth = w * (col === skin(0) ? 1 : 1); c.lineCap = c.lineJoin = 'round'; c.stroke(); }
    for (const [x, d] of [[-36, -8], [38, 8]]) { for (const [w, col] of [[26, ink(1)], [15, skin(1)]]) { c.beginPath(); c.moveTo(x, 30); c.lineTo(x + d, 62); c.lineTo(x + d + 15, 64); c.strokeStyle = col; c.lineWidth = w; c.stroke(); } }
    part(1, () => { c.moveTo(-74, 28); c.bezierCurveTo(-82, -20, -50, -62, 0, -62); c.bezierCurveTo(52, -60, 72, -20, 66, 22); c.bezierCurveTo(40, 50, -44, 52, -74, 28); });
    if (k[1] > .5) { c.fillStyle = '#ffe27a'; for (const [x, y, r] of [[-40, -8, 12], [-8, -30, 13], [-12, 14, 11], [26, -4, 12]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } }
    if (lick > 0) { const x = 128 + lick * 105; for (const [w, col] of [[17, INK], [9, '#ff7d5c']]) { c.beginPath(); c.moveTo(112, 4); c.quadraticCurveTo(120 + lick * 40, -14, x, -26); c.strokeStyle = col; c.lineWidth = w; c.stroke(); } ell(c, x, -26, 12, 11, '#ff7d5c', 4); }
    part(2, () => { c.moveTo(44, -46); c.bezierCurveTo(48, -98, 80, -96, 98, -58); c.bezierCurveTo(128, -46, 144, -14, 126, 4); c.bezierCurveTo(104, 26, 62, 22, 48, 0); c.closePath(); });
    if (k[2] > .5) { c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(126, -2); c.quadraticCurveTo(104, 12, 82, 0); c.stroke(); c.fillStyle = 'rgba(255,120,90,.45)'; c.beginPath(); c.arc(76, -2, 9, 0, TAU); c.fill(); }
    // 圆鼓鼓的眼睛一直看得见，会转着偷看
    part(2, () => c.arc(92, -36, 21, 0, TAU), k[2] > .5 ? '#ffe27a' : '#fafdff', 5); const b = CP.time % 2.6 < .14 ? .15 : 1, a = S(CP.time * 1.7) * 1.4 + PI;
    c.fillStyle = k[2] > .5 ? INK : '#7d9db3'; c.beginPath(); c.ellipse(92 + Math.cos(a) * 7, -36 + S(a) * 6, 8, 9 * b, 0, 0, TAU); c.fill();
  }
  const SPOTS = [[-120, -4], [-6, -8], [92, -34]]; // 尾巴、身子、脑袋
  event('momo-hide', { who: ['momo'], limit: 11, lines: { hello: ['momo', '嗯……云里好像藏着谁。一闪一闪的地方，点点看？'], ok: ['momo', '原来是小变色龙……它藏得真好呀。'] } }, g => {
    const o = { x: g.R + 280, y: g.at(380, 310) }, B = body(g), k = [0, 0, 0], on = [false, false, false], Z = 1.3; let jump = 0, lick = 0, out = false, got = 0, side = 1, rest = 1.2;
    const spot = i => ({ x: o.x + SPOTS[i][0] * Z, y: o.y + SPOTS[i][1] * Z }), left = () => on.indexOf(false);
    return {
      things: () => [o], hand: () => { const i = left(); return i < 0 ? null : { ...spot(i), tap: true }; },
      tap(x, y) {
        if (g.t < .3) return false;
        const list = [0, 1, 2].filter(i => !on[i]).sort((a, b) => U.dist(x, y, spot(a).x, spot(a).y) - U.dist(x, y, spot(b).x, spot(b).y)), i = list[0];
        if (i === undefined || U.dist(x, y, spot(i).x, spot(i).y) > 105) return U.dist(x, y, o.x, o.y) < 190; // 点在云上别处，主角不用飞过来
        on[i] = true; sfx('pop'); g.star(spot(i).x, spot(i).y, 1); CP.fx.burst(spot(i).x, spot(i).y, ['#ffb84d', '#6cc46a', '#8fd65c'][i], 14); g.cheer(.5); return true;
      },
      tick(dt) {
        B.tick(dt); if (!g.over) { // 主角挡住它了，就挪到另一边
          rest -= dt; if (rest < 0 && g.near(o.x, o.y, 290)) { side = -side; rest = 1.6; }
          come(o, side > 0 ? g.at(830, 385) : g.at(330, 385), dt); o.y = lerp(o.y, side > 0 ? g.at(380, 310) : g.at(380, 900), 1 - Math.exp(-dt * 3));
        }
        for (let i = 0; i < 3; i++) if (on[i]) k[i] = Math.min(1, k[i] + dt / .25);
        if (!g.over && k.every(q => q >= 1)) g.done(2.7);
        if (g.over) { jump = S(clamp(g.over / .6, 0, 1) * PI); lick = S(clamp((g.over - .9) / .7, 0, 1) * PI); if (!got && g.over > 1.25) { got = 1; sfx('tap'); g.star(o.x + 230 * Z, o.y - 26 * Z, 2); } }
        if (g.over > 2.5 && !out) { out = true; g.join(o.x, o.y, c => put(c, 6, 0, .42, 0, () => { CP.art.cloud(c, 0, 82, 2.2); chameleon(c, [1, 1, 1], 0); })); }
      },
      draw(c) {
        if (out) return; const i = left();
        CP.art.cloud(c, o.x + 6, o.y + 24, 3.6, {}); // 它趴着的大云
        if (g.over > .9 && !got) CP.art.star(c, o.x + 233 * Z, o.y - 26 * Z, 30, { glow: true });
        put(c, o.x, o.y - jump * 60, Z, 0, () => chameleon(c, k, lick));
        c.fillStyle = '#f5fbff'; for (let j = 0; j < 6; j++) { c.beginPath(); c.arc(o.x - 170 + j * 68, o.y + 116 + (j % 2) * 8, 40, 0, TAU); c.fill(); }
        if (g.over || i < 0 || g.t < .7) return;
        const s = spot(i), m = B.at(87, 37), q = S(CP.time * 5) * .5 + .5; // 机头小灯悄悄照过去
        c.fillStyle = '#d8f77a40'; c.beginPath(); const a = Math.atan2(s.y - m.y, s.x - m.x), r = 62; c.moveTo(m.x, m.y); c.lineTo(s.x - S(a) * r, s.y + Math.cos(a) * r); c.arc(s.x, s.y, r, a + PI / 2, a - PI / 2, true); c.closePath(); c.fill();
        c.strokeStyle = '#a8d62e'; c.lineWidth = 6; c.globalAlpha = .9 - q * .4; c.setLineDash([18, 14]); c.lineDashOffset = -CP.time * 40; c.beginPath(); c.arc(s.x, s.y, r + q * 7, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      },
    };
  });

  // ───────── 巡巡：点亮警灯，请云朵停一停，小企鹅坐气球过马路 ─────────
  event('xunxun-cross', { who: ['xunxun'], limit: 10, lines: { hello: ['xunxun', '云朵太多，小企鹅过不去。小队长，点一下我的警灯！'], ok: ['xunxun', '收到！云朵都停好了，小企鹅安全通过！'] } }, g => {
    const B = body(g), COL = ['#ff9447', '#5fd3b5', '#6bb8ff'], X = () => g.at(790, 480), LOW = () => g.at(590, 1010);
    const cars = [0, 1, 2, 3, 4, 5].map(i => ({ x: g.R + 120 + i * g.at(230, 170), y: 0, lane: i % 3, v: 1, i })); let on = 0, slide = 1, go = 0;
    const laneY = o => g.at([215, 335, 455][o.lane], 330 + [0, 3, 1, 4, 2, 5][o.i] * 114); // 竖版窄，六朵各走一行，停下来都看得见
    return {
      things: () => cars, hand: () => { if (on) return null; const p = B.at(34, -50); return { x: p.x, y: p.y, tap: true }; },
      tap(x, y) { if (on || g.t < .3 || U.dist(x, y, g.x + 10, g.y - 15) > 130) return false; on = .001; sfx('good'); g.cheer(3); return true; },
      tick(dt) {
        B.tick(dt); slide = Math.max(0, slide - dt / .8); if (on) on += dt;
        const stop = on > 0 && !g.over;
        for (const o of cars) {
          const wait = X() + g.at(185 + Math.floor(o.i / 3) * 190 + o.lane * 14, 158); // 停在斑马线右边，一朵挨一朵
          const brake = stop && o.x > wait - 40; o.v = lerp(o.v, brake ? 0 : 1, 1 - Math.exp(-dt * (brake ? 9 : 4)));
          if (brake) o.x = lerp(o.x, wait, 1 - Math.exp(-dt * 5)); else o.x -= g.at(330, 260) * dt * (g.over ? 1.6 + g.over : 1);
          if (o.x < g.L - 130 && !g.over) o.x = stop ? g.R + 160 + (o.i % 2) * 120 : g.R + 120; o.y = laneY(o);
        }
        if (on > .55) go += dt;
        if (go > 2.7 && !g.over) { g.star(X(), g.top + 20, 3); g.done(1.7); }
      },
      draw(c) {
        const x = X(), dy = slide * 260, k = ease(on / .4); c.globalAlpha = 1 - ease(g.over / .5);
        if (k > 0 && g.over < .5) for (let i = 0, n = g.at(8, 14), y0 = LOW() + 30; i < n; i++) { if (!i) c.beginPath(); const q = clamp(k * n - i * .6, 0, 1); if (q) c.roundRect(x - 84 * q, y0 - i * 82, 168 * q, 42, 19); if (i === n - 1) { c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = '#a5cce6'; c.lineWidth = 4; c.stroke(); } } c.globalAlpha = 1; // 云做的斑马线
        for (const o of cars) { // 赶路的云，停下来时往前一倾
          const b = on && !g.over ? 1 - o.v : 0, sy = o.y + S(CP.time * 4 + o.i) * 5; if (o.x > g.R + 100) continue; if (o.v > .4) { c.strokeStyle = '#ffffffb8'; c.lineWidth = 7; c.lineCap = 'round'; for (const d of [-16, 12]) { c.beginPath(); c.moveTo(o.x + 84, o.y + d); c.lineTo(o.x + 130 + d, o.y + d); c.stroke(); } }
          put(c, Math.round(o.x), Math.round(sy), 1, -S(Math.min(1, b * 1.1) * PI) * .3, () => puffy(c, b > .8 ? 'happy' : BLINK() ? 'blink' : 'face'));
        }
        put(c, Math.round(x + 4), Math.round(LOW() + 74 + dy + g.over * 260), 1, 0, () => bigCloud(c));
        for (let i = 0; i < 3; i++) { // 一位接一位，坐着气球升上去
          const t = Math.max(0, go - i * .42), q = ease(t / 1.9), y = lerp(LOW() + 16 - (t ? 0 : Math.abs(S(CP.time * 5 + i)) * 8), g.at(-140, -110), q) + dy, px = x + lerp((i - 1) * 74, 0, ease(t / .5)) + S(t * 4) * 12 * (t > 0);
          if (y < -CP.view.my - 60) continue; // 已经飞出屏幕
          CP.art.balloon(c, px + 8, y - 112, .72, { color: COL[i], tilt: S(CP.time * 2 + i) * .06 }); CP.art.chick(c, px, y, .95, { color: COL[i], happy: t > 0 || on > 0 });
        }
      },
      front(c) { // 车顶的警灯和两边翼尖灯
        if (!on || g.over > .6) return; const p = B.at(34, -52), red = S(CP.time * 11) > 0, a = Math.min(1, on * 4) * (1 - g.over / .6);
        for (const [d, col] of [[-1, '#3f8cff'], [1, '#ff5a45']]) {
          const bright = (d > 0) === red, t = d > 0 ? B.at(124, -34) : B.at(-134, 19), w = d > 0 ? -.35 : PI + .35; c.fillStyle = c.strokeStyle = col; c.lineCap = 'round';
          for (let i = 0; i < 3; i++) { const q = (CP.time * 1.1 + i / 3) % 1; c.globalAlpha = a * (1 - q) * .8; c.lineWidth = 15 - q * 6; c.beginPath(); c.arc(p.x, p.y, 48 + q * g.at(190, 150), w - .5, w + .5); c.stroke(); } // 一圈圈往外传的光
          c.globalAlpha = a * (bright ? .5 : .12); for (const [q, r] of [[{ x: p.x + d * 16, y: p.y }, 36], [t, 30]]) { c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.fill(); }
        }
        c.globalAlpha = 1;
      },
    };
  });
})();
