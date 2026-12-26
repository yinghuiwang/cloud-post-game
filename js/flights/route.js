// 五座岛的路上各两件特有的事：看见它，就知道快到哪座岛了。写法见 docs/extend/flight.md
// 每件事只有一个锚点 o 会动（转屏也只换算它），其他东西都画在相对 o 的位置上
(() => {
  const CP = window.CP, { event, blob, rr, face, burst, sfx, INK, TAU } = CP.kit, U = CP.util, { sin, cos, abs, PI, max, min } = Math;
  const BRICK = ['#ff8a5c', '#ffc94a', '#5aa9ee', '#7ed08a', '#b9b3e2', '#ff7d6b', '#5fd3c5'];
  // ───────── 公共小工具 ─────────
  const slide = (o, x, y, dt, k = 2.4) => { const q = 1 - Math.exp(-dt * k); o.x = U.lerp(o.x, x, q); o.y = U.lerp(o.y, y, q); };
  const leave = (o, g, from, dt) => { if (g.over > from) o.x -= 3200 * (g.over - from) * dt; }; // 玩完了往左飘走
  const READY = 1.5; // 秒：东西停稳了才算，飘进来的路上碰到不算
  const bob = (a = 8, w = 2.4, p = 0) => sin(CP.time * w + p) * a;
  const seg = (t, a, b) => U.clamp((t - a) / (b - a), 0, 1);
  const spring = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-k * 6) * cos(k * 11); // 弹出来
  const ell = (c, x, y, a, b, fill, lw, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); blob(c, fill, lw); };
  const box = (c, x, y, w, h, r, fill, lw) => { rr(c, x, y, w, h, r); blob(c, fill, lw); };
  const poly = (c, p, fill, lw) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); blob(c, fill, lw); };
  const stroke = (c, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
  const who = (c, id, x, y, s, o) => CP.art.resident(c, id, x, y, s, { noShadow: true, ...o });
  const cloud = (c, x, y, s, o) => CP.art.cloud(c, x, y, s, o || {});
  // 岛民从云后面探出来：k 0 藏着，1 全出来；(x, y) 是云的位置
  function peek(c, id, x, y, s, k) {
    if (k <= 0) return;
    c.save(); c.beginPath(); c.rect(x - 200 * s, y - 330 * s, 400 * s, 330 * s); c.clip(); who(c, id, x, y + (1 - spring(k)) * 215 * s, s, { happy: true, wave: true }); c.restore();
    cloud(c, x, y + 6, s * 1.15 * min(1, k * 4));
  }
  // 从主角那边吹过去的风
  function gust(c, x0, y0, x1, y1) {
    c.beginPath();
    for (let i = 0; i < 5; i++) { const q = (CP.time * 1.7 + i / 5) % 1, x = U.lerp(x0, x1, q), y = U.lerp(y0, y1, q) + (i - 2) * 30; c.moveTo(x, y); c.quadraticCurveTo(x + 26, y - 16, x + 56, y); }
    stroke(c, '#ffffffd9', 7);
  }

  // ═════════ 萝卜岛 ═════════
  // 一片胖萝卜叶：从 (0,0) 往上长
  function leaf(c, len, w, fill) {
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-w * 1.1, -len * 0.25, -w, -len * 0.85, 0, -len); c.bezierCurveTo(w, -len * 0.85, w * 1.1, -len * 0.25, 0, 0); blob(c, fill, 5);
    c.beginPath(); c.moveTo(0, -len * 0.12); c.lineTo(0, -len * 0.78); stroke(c, '#4c8a3b', 4);
  }
  // 跳跳抓着的萝卜叶降落伞，脚底在 (0,0)；k 是打开多少
  function chute(c, k) {
    c.save(); c.translate(0, -168);
    c.beginPath(); for (const d of [-1, 1]) { c.moveTo(d * 24, 78); c.lineTo(d * 74 * k, -44); } stroke(c, INK, 5);
    c.translate(0, -30); for (const a of [-1.28, 1.28, -0.66, 0.66, 0]) { c.save(); c.rotate(a * k); leaf(c, 118 * (0.35 + 0.65 * k), 34, abs(a) > 1 ? '#6fbf4b' : a ? '#86cf5f' : '#a5df78'); c.restore(); }
    ell(c, 0, 0, 15, 12, '#ff9447', 5); c.restore();
    who(c, 'rain', 0, 0, 0.82, { happy: true });
  }

  // 一：跳跳踩着云蹦蹦跳，扁扁的云点一点才蓬起来
  event('rainhop', { at: ['rain'], limit: 12, lines: { hello: ['hero', '跳跳要蹦过来，云朵扁扁的！点一点，让云鼓起来！'], ok: ['rain', '蹦！蹦！蹦！好高呀，我跟你们一起飞！'] } }, g => {
    const o = { x: g.R + 460, y: g.at(350, 640) }, puff = [1, 0, 0, 0], pop = [9, 9, 9, 9]; let n = 0, hop = -1, joined = false;
    const at = i => g.at([[-310, 110], [-110, 60], [95, 0], [290, -60]], [[-215, 270], [-65, 110], [75, -60], [205, -220]])[i];
    return {
      things: () => [o],
      hand() { const i = puff.indexOf(0), p = at(i < 0 ? 3 : i); return { x: o.x + p[0], y: o.y + p[1], tap: true }; },
      tap(x, y) {
        const i = [0, 1, 2, 3].find(k => U.dist(x, y, o.x + at(k)[0], o.y + at(k)[1]) < 92); if (i === undefined) return false;
        pop[i] = 0; sfx('pop'); if (!puff[i]) { puff[i] = 0.01; burst(o.x + at(i)[0], o.y + at(i)[1], '#ffffff', 12); } return true;
      },
      tick(dt) {
        if (!g.over) slide(o, g.at(790, 360), g.at(465, 830), dt);
        for (let i = 0; i < 4; i++) { pop[i] += dt; if (puff[i]) puff[i] = min(1, puff[i] + dt * 3); }
        if (g.over) { if (g.over > 1.15 && !joined) { joined = true; const p = at(3); g.join(o.x + p[0] + 30, o.y + p[1] - 90, c => { c.save(); c.translate(0, 62); c.scale(0.5, 0.5); c.rotate(bob(0.08, 2)); chute(c, 1); c.restore(); }); } return; }
        if (hop >= 0) { hop += dt / 0.55; if (hop >= 1) { hop = -1; n++; pop[n] = 0; CP.audio.note(n); g.star(o.x + at(n)[0], o.y + at(n)[1] - 60, 1); if (n === 3) g.done(2.2); } }
        else if (n < 3 && puff[n + 1] >= 1) { hop = 0; g.cheer(); }
      },
      draw(c) {
        const gone = seg(g.over, 1.2, 2.1);
        for (let i = 3; i >= 0; i--) {
          const [x, y] = at(i), k = puff[i] ? spring(puff[i]) : 0, j = max(0, 1 - pop[i] / 0.6) * sin(pop[i] * 22) * 0.16;
          const z = 1 - U.ease(gone); if (!z) continue; c.save(); c.translate(o.x + x, o.y + y + 30 + bob(4, 2, i)); c.scale((1.12 - 0.06 * k + j) * z, (0.46 + 0.54 * k - j) * z); cloud(c, 0, -28, 1.12, puff[i] ? { face: true, happy: k > 0.9 } : { face: true, blink: 1 }); c.restore();
        }
        if (joined) return;
        const a = at(n), b = at(min(3, n + 1)), q = max(0, hop); let x = U.lerp(a[0], b[0], q), y = U.lerp(a[1], b[1], q) - sin(q * PI) * 120 - 22, open = 0;
        if (g.over) { const t = seg(g.over, 0.15, 1.15); y -= U.ease(t) * 80; x += t * 30; open = spring(seg(g.over, 0.35, 0.9)); }
        else if (hop < 0) y -= abs(sin(CP.time * 5)) * 12;
        c.save(); c.translate(o.x + x, o.y + y); if (open) { const z = 1 - 0.45 * U.ease(seg(g.over, 0.3, 1.15)); c.scale(z, z); chute(c, open); } else who(c, 'rain', 0, 0, 0.82, { happy: hop >= 0, wave: true }); c.restore();
      },
    };
  });

  // 二：坐在云上的大汤锅吐出三个香香的热气圈，钻过去就变成一朵菜云；最后跳跳顶开锅盖
  const VEG = [
    c => { c.save(); c.rotate(0.5); for (const a of [-0.55, 0.55, 0]) { c.save(); c.translate(0, -26); c.rotate(a); leaf(c, 40, 11, '#86cf5f'); c.restore(); } c.beginPath(); c.moveTo(-24, -20); c.bezierCurveTo(-18, -38, 18, -38, 24, -20); c.bezierCurveTo(24, 12, 8, 46, 0, 48); c.bezierCurveTo(-8, 46, -24, 12, -24, -20); blob(c, '#ff9447', 5); c.restore(); face(c, 0, -4, 0.62, true); },
    c => { box(c, -17, -6, 34, 44, 14, '#fff4e0', 5); c.beginPath(); c.moveTo(-44, 0); c.bezierCurveTo(-44, -54, 44, -54, 44, 0); c.quadraticCurveTo(0, 14, -44, 0); blob(c, '#d98a4e', 5); c.fillStyle = '#ffe9c4'; for (const [x, y, r] of [[-20, -18, 7], [8, -28, 8], [26, -10, 5]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } face(c, 0, 18, 0.5, true); },
    c => { for (const [x, y] of [[-20, -12], [20, -12], [0, -28]]) ell(c, x, y, 24, 22, '#7cc95c', 5); box(c, -14, -4, 28, 44, 12, '#cdea9e', 5); face(c, 0, 14, 0.5, true); },
  ];
  event('rainsoup', { at: ['rain'], limit: 12, lines: { hello: ['hero', '好香呀，是萝卜汤！从热气圈中间钻过去吧！'], ok: ['rain', '嘻嘻，汤煮好啦！闻一闻，香不香？'] } }, g => {
    const o = { x: g.R + 620, y: g.at(360, 640) }, hit = [0, 0, 0]; let n = 0;
    const at = i => g.at([[-290, -70], [-95, 95], [95, -100]], [[-165, 50], [20, -150], [170, -340]])[i], pot = () => g.at([262, 185], [175, 200]);
    const ring = (c, i, front) => {
      if (hit[i]) return; const [x, y] = at(i);
      c.save(); c.translate(o.x + x, o.y + y + bob(9, 2, i * 1.7)); const s = 1 + bob(0.04, 3, i); c.scale(s, s);
      for (const [col, w] of [[INK, 38], ['#ffdf9e', 28], ['#fffaf0', 12]]) { c.beginPath(); c.ellipse(0, 0, 52, 112, 0, front ? -PI / 2 : PI / 2, front ? PI / 2 : PI * 1.5); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.stroke(); } c.restore();
    };
    return {
      things: () => [o],
      hand() { const p = at(min(2, hit.indexOf(0) < 0 ? 2 : hit.indexOf(0))); return { x: o.x + p[0], y: o.y + p[1] }; },
      tick(dt) {
        for (let i = 0; i < 3; i++) if (hit[i]) hit[i] += dt;
        if (g.over) { leave(o, g, 2.7, dt); return; }
        slide(o, g.at(850, 370), g.at(360, 800), dt);
        if (g.t > READY) for (let i = 0; i < 3; i++) { const x = o.x + at(i)[0], y = o.y + at(i)[1]; if (!hit[i] && g.near(x, y, 115)) { hit[i] = 0.01; CP.audio.note(n++); burst(x, y, '#ffe9b8', 18); g.star(x, y, 1); if (n === 3) g.done(3.5); } }
      },
      draw(c) {
        const [px, py] = pot(), out = seg(g.over, 0.1, 0.5), jump = out * abs(sin(min(g.over, 9) * 4)) * 14, lid = g.over ? spring(out) : 0, x = o.x + px, y = o.y + py + bob(5, 2);
        cloud(c, x, y + 78, 1.7);
        if (g.over) who(c, 'rain', x, y + 36 + (1 - spring(out)) * 85 - 40 - jump, 0.95, { happy: true });
        box(c, x - 118, y - 26, 34, 22, 10, '#c98a4a', 5); box(c, x + 84, y - 26, 34, 22, 10, '#c98a4a', 5);
        c.beginPath(); c.moveTo(x - 94, y - 44); c.lineTo(x + 94, y - 44); c.bezierCurveTo(x + 104, y + 74, x + 50, y + 86, x, y + 86); c.bezierCurveTo(x - 50, y + 86, x - 104, y + 74, x - 94, y - 44); blob(c, '#ef7f45', 6);
        c.beginPath(); c.moveTo(x - 72, y - 18); c.quadraticCurveTo(x - 72, y + 34, x - 48, y + 54); stroke(c, '#ffb887', 9);
        face(c, x, y + 14, 1.15, !!g.over); box(c, x - 104, y - 58, 208, 24, 12, '#ffc27a', 6);
        c.save(); c.translate(x + lid * 84, y - 60 - lid * 118 + (g.over ? 0 : -abs(sin(CP.time * 7)) * 6)); c.rotate(lid * 0.95 + (g.over ? 0 : bob(0.05, 14))); // 锅盖咕嘟咕嘟地顶
        c.beginPath(); c.moveTo(-88, 0); c.bezierCurveTo(-74, -46, 74, -46, 88, 0); c.closePath(); blob(c, '#f4965c', 6); ell(c, 0, -42, 13, 11, '#ffc94a', 5); c.restore();
        for (let i = 0; i < 3; i++) { // 圈变成菜，围着汤锅转
          ring(c, i, false); if (!hit[i]) continue;
          const [rx, ry] = at(i), k = U.ease(seg(g.over, 0.1, 0.8)), a = CP.time * 1.6 + i * TAU / 3, vx = U.lerp(o.x + rx, x - g.at(45, 40) + cos(a) * g.at(150, 130), k), vy = U.lerp(o.y + ry - 20 + bob(8, 3, i), y - 185 + sin(a) * 62, k), s = spring(hit[i] * 1.6) * 1.05;
          c.save(); c.translate(vx, vy); c.scale(s, s); c.rotate(bob(0.14, 4, i)); VEG[i](c); c.restore();
        }
      },
      front(c) { for (let i = 0; i < 3; i++) ring(c, i, true); },
    };
  });

  // ═════════ 雪糕山 ═════════
  // 三：圆圆的雪橇陷在雪堆里，从后面推一把，就冲出去绕一个大圈
  const SNOW = ['#ff9f7a', '#ffd84d', '#7fd6a4', '#6cb8f0'];
  event('hoistsled', { at: ['hoist'], limit: 11, lines: { hello: ['hero', '圆圆的雪橇卡在雪堆里啦！飞到后面，推一推！'], ok: ['hoist', '哇，滑起来啦！宝宝坐稳咯，真快呀！'] } }, g => {
    const o = { x: g.R + 330, y: g.at(400, 700) }; let p = 0, tick = 0; const trail = [];
    const from = () => [g.x + 105, g.y + 10];
    // 冲出去的路：先往前一小段，绕一个大圈，再飞走
    const path = t => {
      const r = g.at(135, 120), a = seg(t, 0, 0.35), b = seg(t, 0.35, 1.45), e = seg(t, 1.45, 2.6), x0 = o.x + g.at(60, 20), th = U.ease(b) * TAU;
      return e > 0 ? [x0 + e * e * 900 + e * 260, o.y - e * 130, -0.2 * e] : b > 0 ? [x0 + sin(th) * r, o.y - r + cos(th) * r, -th] : [U.lerp(o.x + 50, x0, a), o.y, 0];
    };
    return {
      things: () => [o], hand: () => ({ x: o.x - g.at(215, 200), y: o.y - 20 }),
      tick(dt) {
        if (g.over) { const q = path(g.over); trail.push(q); if (trail.length > 60) trail.shift(); return; }
        slide(o, g.at(820, 470), g.at(410, 890), dt);
        const on = g.t > READY && g.x < o.x - 60 && g.near(o.x - g.at(215, 200), o.y - 20, 135);
        if (on) { p += dt / 1.5; tick -= dt; if (tick < 0) { tick = 0.4; sfx('bump'); burst(o.x + 90, o.y + 30, '#ffffff', 8); } }
        if (p >= 1) { sfx('whoosh'); burst(o.x + 100, o.y + 20, '#ffffff', 34); g.star(o.x, o.y - 60, 3); g.done(2.7); }
      },
      draw(c) {
        const push = !g.over && p > 0 && g.near(o.x - g.at(215, 200), o.y - 20, 135);
        if (trail.length > 1) for (let i = 0; i < 4; i++) { c.beginPath(); trail.forEach(([x, y, a], j) => { const d = 26 + i * 11; c[j ? 'lineTo' : 'moveTo'](x - sin(a) * d - cos(a) * 40, y + cos(a) * d - sin(a) * 40); }); stroke(c, SNOW[i], 12); } // 身后留下一条彩雪路
        const [x, y, a] = g.over ? path(g.over) : [o.x + p * 50 + (push ? bob(5, 34) : 0), o.y + bob(4, 2), 0.13 - p * 0.13];
        const pile = 1 - seg(g.over, 0, 0.5);
        if (pile) cloud(c, o.x + 40, o.y + 30 + 62 * pile, 2.15 * pile);
        c.save(); c.translate(x, y); c.rotate(a);
        for (const d of [-40, 52]) { c.beginPath(); c.moveTo(d, 14); c.lineTo(d, 42); stroke(c, INK, 13); c.beginPath(); c.moveTo(d, 14); c.lineTo(d, 42); stroke(c, '#ffc94a', 5); }
        for (const [q, w] of [[INK, 17], ['#ffc94a', 8]]) { c.beginPath(); c.moveTo(-92, 44); c.lineTo(88, 44); c.bezierCurveTo(128, 44, 130, 4, 100, 2); stroke(c, q, w); }
        CP.art.chick(c, -58, -28, 0.95, { happy: !!g.over, color: '#ffc94a' }); who(c, 'hoist', 28, 12, 0.8, { happy: !!g.over, wave: push });
        box(c, -104, -2, 200, 24, 11, '#ff8a5c', 5); c.beginPath(); c.moveTo(-84, 8); c.lineTo(74, 8); stroke(c, '#ffc3a0', 5); c.restore();
        if (pile) { // 挡在前面的雪堆
          c.save(); c.translate(o.x + 132 + p * 26, o.y + 78 + p * 10); const z = (1.3 - p * 0.3) * pile; c.scale(z, z);
          c.beginPath(); c.moveTo(-84, 0); c.bezierCurveTo(-96, -34, -66, -48, -48, -40); c.bezierCurveTo(-44, -84, 8, -96, 26, -66); c.bezierCurveTo(54, -78, 74, -52, 64, -34); c.bezierCurveTo(92, -34, 98, -6, 82, 0); c.closePath(); blob(c, '#ffffff', 5);
          c.beginPath(); c.moveTo(-62, -12); c.quadraticCurveTo(0, -24, 62, -12); stroke(c, '#cfe8f7', 11); for (let i = 0; i < 7; i++) { c.fillStyle = SNOW[i % 4]; c.beginPath(); c.arc(-58 + i * 19, -34 - sin(i * 1.7) * 18, 6, 0, TAU); c.fill(); } c.restore();
        }
      },
    };
  });

  // 四：雪人的帽子、鼻子、围巾被小风带走了，接住就飞回雪人身上
  const HAT = c => { c.beginPath(); c.moveTo(-42, 0); c.bezierCurveTo(-42, -66, 42, -66, 42, 0); c.closePath(); blob(c, '#4fa3e0', 5); box(c, -50, -10, 100, 22, 11, '#ffe9d6', 5); ell(c, 0, -52, 14, 14, '#ffd84d', 5); };
  const NOSE = c => { c.beginPath(); c.moveTo(-8, -13); c.quadraticCurveTo(28, -8, 52, 5); c.quadraticCurveTo(22, 16, -8, 13); c.bezierCurveTo(-18, 8, -18, -8, -8, -13); blob(c, '#ff9447', 5); c.beginPath(); c.moveTo(10, -6); c.lineTo(12, 1); c.moveTo(24, 9); c.lineTo(24, 3); stroke(c, '#c9661f', 4); };
  const SCARF = (c, fly) => {
    if (fly) { const w = () => { c.beginPath(); c.moveTo(-58, 0); c.bezierCurveTo(-30, -26 + bob(9, 6), -8, 26 + bob(9, 6), 20, 4); c.quadraticCurveTo(38, -12, 58, 2 + bob(8, 6)); }; w(); stroke(c, INK, 34); w(); stroke(c, '#ff7d4d', 24); c.setLineDash([11, 19]); w(); c.lineCap = 'butt'; c.lineWidth = 24; c.strokeStyle = '#ffd84d'; c.stroke(); c.setLineDash([]); return; }
    c.save(); c.translate(26, 8); c.rotate(-0.12 + bob(0.12, 5)); box(c, -11, 0, 26, 56, 9, '#ff7d4d', 5); c.beginPath(); c.moveTo(-9, 34); c.lineTo(13, 34); stroke(c, '#ffd84d', 8); c.restore(); c.beginPath(); c.moveTo(-46, -6); c.quadraticCurveTo(0, 18, 46, -6); stroke(c, INK, 32); c.beginPath(); c.moveTo(-46, -6); c.quadraticCurveTo(0, 18, 46, -6); stroke(c, '#ff7d4d', 22); };
  event('hoistsnow', { like: 'snowman', at: ['hoist'], limit: 12, lines: { hello: ['hero', '雪人的帽子、鼻子和围巾飘走啦！帮它接住吧！'], ok: ['hoist', '哎呀，雪人戴好啦，它跳起舞来啦！'] } }, g => {
    const o = { x: g.R + 560, y: g.at(420, 760) }, got = [0, 0, 0], start = [null, null, null], PART = [HAT, NOSE, SCARF], PIN = [[0, -140, 1], [8, -88, 0.9], [0, -50, 1]]; let n = 0;
    const at = i => g.at([[-460, -210], [-200, -190], [-330, 110]], [[-300, -500], [40, -470], [-290, -40]])[i];
    const pos = i => [o.x + at(i)[0] + bob(16, 1.7, i * 2), o.y + at(i)[1] + bob(12, 2.3, i)];
    return {
      things: () => [o], hand() { const p = pos(min(2, got.indexOf(0) < 0 ? 2 : got.indexOf(0))); return { x: p[0], y: p[1] }; },
      tick(dt) {
        for (let i = 0; i < 3; i++) if (got[i]) got[i] += dt;
        if (g.over) { leave(o, g, 2.6, dt); return; }
        slide(o, g.at(985, 510), g.at(440, 860), dt);
        if (g.t > READY) for (let i = 0; i < 3; i++) { const [x, y] = pos(i); if (!got[i] && g.near(x, y, 150)) { got[i] = 0.01; start[i] = [x - o.x, y - o.y]; sfx('pop'); g.star(x, y, 1); if (++n === 3) g.done(3.4); } }
      },
      draw(c) {
        const t = g.over, hop = t > 0.6 ? abs(sin((t - 0.6) * 6)) * 34 : 0, turn = t > 0.6 ? sin((t - 0.6) * 6) * 0.14 : bob(0.03, 2);
        peek(c, 'hoist', o.x + g.at(188, -170), o.y + g.at(74, 270), 0.85, seg(t, 0.35, 0.75));
        cloud(c, o.x, o.y + 112, 2);
        c.save(); c.translate(o.x, o.y + 84 - hop); c.rotate(turn); c.translate(0, -84);
        for (const d of [-1, 1]) { const up = t > 0.6 ? -0.9 + sin(t * 12 + d) * 0.4 : 0.15; c.save(); c.translate(d * 62, 0); c.scale(d, 1); c.rotate(up); c.beginPath(); c.moveTo(0, 0); c.lineTo(54, -6); c.moveTo(36, -4); c.lineTo(50, -24); stroke(c, INK, 13); c.beginPath(); c.moveTo(0, 0); c.lineTo(54, -6); c.moveTo(36, -4); c.lineTo(50, -24); stroke(c, '#a8703f', 5); c.restore(); }
        ell(c, 0, 26, 80, 68, '#ffffff', 5.5); c.fillStyle = '#d3e9f7'; c.beginPath(); c.ellipse(0, 66, 56, 18, 0, 0, TAU); c.fill(); for (let i = 0; i < 3; i++) ell(c, 0, 8 + i * 22, 6, 6, BRICK[i + 1], 3);
        ell(c, 0, -92, 60, 54, '#ffffff', 5.5);
        const happy = n > 0; c.fillStyle = INK; for (const d of [-1, 1]) { c.beginPath(); if (happy) { c.arc(d * 24, -100, 9, PI, 0); stroke(c, INK, 5); } else { c.arc(d * 24, -102, 7, 0, TAU); c.fill(); } c.fillStyle = 'rgba(255,130,100,.45)'; c.beginPath(); c.arc(d * 40, -80, 9, 0, TAU); c.fill(); c.fillStyle = INK; }
        c.beginPath(); c.arc(0, -78, happy ? 16 : 9, 0.35, PI - 0.35); stroke(c, INK, 5);
        for (const i of [2, 1, 0]) if (got[i]) { // 飞回身上
          const k = U.ease(got[i] / 0.55), [px, py, s] = PIN[i], x = U.lerp(start[i][0], px, k), y = U.lerp(start[i][1], py, k) - sin(k * PI) * 70; c.save(); c.translate(x, y); c.rotate((1 - k) * TAU); c.scale(s, s); PART[i](c); c.restore();
        }
        c.restore();
        for (let i = 0; i < 3; i++) if (!got[i]) { const [x, y] = pos(i); c.save(); c.translate(x, y); c.beginPath(); c.moveTo(-96, 24); c.quadraticCurveTo(-70, 42, -46, 22); c.moveTo(-104, -6); c.quadraticCurveTo(-82, 8, -62, -6); stroke(c, '#ffffffd9', 7); c.rotate(bob(0.3, 2.2, i)); c.scale(1.3, 1.3); if (i === 1) c.translate(-16, 0); if (i === 0) c.translate(0, 24); PART[i](c, true); c.restore(); }
      },
    };
  });

  // ═════════ 星星岛（夜空） ═════════
  // 五：眨眨睡在月亮摇篮里，月亮灯也睡着了；停在旁边用灯照一照，月亮从暗到亮
  function moon(c, fill, edge) { c.beginPath(); c.arc(0, 0, 158, -0.32, PI + 0.32); c.bezierCurveTo(-112, 36, -62, 74, 0, 74); c.bezierCurveTo(62, 74, 112, 36, 150, -50); c.closePath(); c.fillStyle = fill; c.fill(); stroke(c, edge, 7); }
  event('starmoon', { at: ['stars'], limit: 10, lines: { hello: ['hero', '嘘，月亮灯睡着啦。停在旁边，轻轻照亮它。'], ok: ['stars', '嘘……月亮亮啦，星星也醒啦，跟我来吧。'] } }, g => {
    const o = { x: g.R + 260, y: g.at(340, 540) }; let p = 0, step = 0;
    const stay = () => ({ x: o.x - g.at(330, 300), y: o.y }), nearby = () => g.near(stay().x, stay().y, 185);
    return {
      things: () => [o], hand: stay,
      tick(dt) {
        if (g.over) { if (g.over > 2.6) o.y -= 3600 * (g.over - 2.6) * dt; return; } // 亮堂堂地升上去
        slide(o, g.at(880, 450), g.at(480, 870), dt);
        if (g.t > READY && nearby()) { p += dt / 2; if (p * 3 > step) CP.audio.note(step++); }
        if (p >= 1) { p = 1; g.star(o.x, o.y + 60, 3); g.done(3.4); }
      },
      draw(c) {
        const t = g.over, k = min(1, p), lit = p > 0 && !t && nearby();
        if (lit) { // 主角脸上的灯，稳稳的一束
          const a = Math.atan2(o.y - g.y, o.x - g.x), x = g.x + cos(a) * 70, y = g.y + sin(a) * 70, nx = -sin(a), ny = cos(a);
          c.fillStyle = 'rgba(255,240,170,.34)'; c.beginPath(); c.moveTo(x + nx * 16, y + ny * 16); c.arc(o.x, o.y, 178, a + PI / 2, a - PI / 2, true); c.lineTo(x - nx * 16, y - ny * 16); c.fill();
        }
        if (k) { c.fillStyle = `rgba(255,226,130,${0.16 * k})`; for (const r of [235, 195]) { c.beginPath(); c.arc(o.x, o.y + 10, (r + bob(6, 2)) * k, 0, TAU); c.fill(); } }
        for (let i = 0; i < 7; i++) { // 醒来的小星星，一颗一颗蹦出来
          const s = spring(seg(t, 0.15 + i * 0.11, 0.65 + i * 0.11)); if (!s) continue; const a = PI + (i + 0.5) / 7 * PI; CP.art.star(c, o.x + cos(a) * (175 + s * 45), o.y - 40 + sin(a) * s * 190 + bob(6, 3, i), 25 * s, { face: i % 2 === 0, happy: true });
        }
        c.save(); c.translate(o.x, o.y + bob(8, 1.6)); c.rotate(bob(t ? 0.09 : 0.04, t ? 3 : 1.3));
        c.beginPath(); for (const d of [-1, 1]) { c.moveTo(d * 146, -52); c.quadraticCurveTo(d * 96, -170, 0, -236); } stroke(c, '#d9d6ff', 6); CP.art.star(c, 0, -240, 24, { color: k > 0.5 ? '#ffd84f' : '#b9b6ea' }); // 吊着月亮摇篮的绳子
        moon(c, '#8f93d4', '#e4e4ff'); if (k) { c.save(); c.globalAlpha = k; moon(c, '#ffd95e', '#fff4c4'); c.restore(); }
        c.fillStyle = k > 0.5 ? '#f3bd3f' : '#7a7ec2'; for (const [x, y, r] of [[-104, 62, 13], [92, 82, 16], [112, 34, 8]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
        c.save(); c.translate(0, 112); c.beginPath(); for (const d of [-1, 1]) { c.moveTo(d * 24 + 10, 0); c.arc(d * 24, 0, 10, 0, PI, k > 0.98 ? true : false); } c.moveTo(9, 12); c.arc(0, 12, 9, 0, PI); stroke(c, '#5b4a62', 5.5); c.restore();
        who(c, 'stars', 0, 78 - (t ? abs(sin(t * 5)) * 16 : 0), 0.92, t ? { happy: true, wave: true } : { blink: k > 0.6 ? 0.55 : 1 });
        c.beginPath(); c.moveTo(-72, 46); c.quadraticCurveTo(0, 30, 72, 46); c.bezierCurveTo(92, 78, 62, 92, 0, 92); c.bezierCurveTo(-62, 92, -92, 78, -72, 46); blob(c, '#6f8fe0', 5); c.beginPath(); c.moveTo(-70, 50); c.quadraticCurveTo(0, 34, 70, 50); stroke(c, '#eef0ff', 9); for (const [x, y] of [[-40, 70], [0, 64], [40, 70]]) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(x, y, 5.5, 0, TAU); c.fill(); } c.restore();
        if (!t) for (let i = 0; i < 3; i++) { const q = (CP.time * 0.45 + i / 3) % 1, s = 11 + q * 15, x = o.x + 78 + q * 60, y = o.y - 60 - q * 95; c.globalAlpha = sin(q * PI) * (1 - k); c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y - s); c.lineTo(x - s, y + s); c.lineTo(x + s, y + s); stroke(c, '#ffffff', 7); } c.globalAlpha = 1;
      },
    };
  });

  // 六：小流星想有人陪它跑一段，跟着它一上一下地飞，尾巴越跑越长
  const TAIL = ['#ffb14a', '#ffe27a', '#8fe6d8', '#9cc4ff'];
  function meteor(c, s, happy, len) {
    c.save(); c.scale(s, s);
    for (let i = 0; i < 4; i++) { const y = -27 + i * 18, l = len * (0.72 + 0.28 * sin(CP.time * 7 + i * 1.9)); c.beginPath(); c.moveTo(-10, y * 0.8); c.quadraticCurveTo(-l * 0.5, y + bob(8, 6, i), -l, y * 0.6 + bob(10, 5, i)); stroke(c, TAIL[i], 15); }
    CP.art.star(c, 0, 0, 58, { face: true, happy }); c.restore();
  }
  event('starcomet', { at: ['stars'], limit: 12, lines: { hello: ['hero', '小流星想找人一起跑！跟着它，一上一下地飞！'], ok: ['stars', '哇……好多流星，像在跟你说谢谢呢。'] } }, g => {
    const o = { x: g.R + 160, y: g.at(340, 560) }; let p = 0, a = 0, step = 0, joined = false, on = false; const lamps = [];
    return {
      things: () => [o, ...lamps], hand: () => ({ x: o.x - g.at(210, 150), y: o.y + g.at(20, 120) }),
      tick(dt) {
        for (const q of lamps) { q.t += dt; q.x -= 150 * g.speed * dt; }
        if (g.over) { if (g.over > 2.3 && !joined) { joined = true; g.join(g.x - 90, g.y - 90, c => meteor(c, 0.62, true, 110)); } return; }
        on = g.t > READY && g.near(o.x - g.at(210, 150), o.y + g.at(20, 120), 215); a += dt * (on ? 1.75 : 0.5); // 没跟上就慢慢等
        slide(o, g.at(800, 470), g.at(350, 520) + sin(a) * g.at(165, 230), dt, 4);
        if (on) p += dt / 3.6;
        if (p * 5 > step + 0.5) { CP.audio.note(step); lamps.push({ x: o.x - 60, y: o.y, t: 0, i: step++ }); }
        if (p >= 1) { sfx('whoosh'); g.star(o.x, o.y, 3); g.done(2.9); }
      },
      draw(c) {
        const t = g.over;
        lamps.forEach(q => CP.art.star(c, q.x, q.y + bob(5, 3, q.i), 27 * spring(q.t * 2), { color: ['#ffd84f', '#9fe6d2', '#ffb98a'][q.i % 3], face: true, happy: true }));
        if (t) { // 一场流星雨
          for (let i = 0; i < 11; i++) { const q = seg(t, 0.2 + i * 0.13, 1.25 + i * 0.13); if (!q || q === 1) continue; const x = g.L + (i * 0.618 % 1) * (g.R - g.L) * 1.1 + 160 - q * 620, y = -90 + (i % 4) * 60 + q * g.at(620, 900); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 110, y - 124); stroke(c, TAIL[i % 4], 10); CP.art.star(c, x, y, 21 + i % 3 * 6, {}); }
          peek(c, 'stars', g.at(1010, 520), g.at(610, 960), 0.95, seg(t, 0.3, 0.7) * (1 - seg(t, 2.5, 2.9)));
          if (joined) return;
          const q = U.ease(seg(t, 0, 2.3)), th = q * TAU * 1.5; c.save(); c.translate(U.lerp(o.x, g.x - 90, q) + sin(th) * 150, U.lerp(o.y, g.y - 90, q) - (1 - cos(th)) * 70); c.rotate(-0.25 * sin(th)); meteor(c, 1.05 - q * 0.43, true, 190); c.restore(); return;
        }
        c.save(); c.translate(o.x, o.y); c.rotate(cos(a) * 0.3 * (on ? 1 : 0.3)); meteor(c, 1.05, on, 130 + p * 170); c.restore();
      },
    };
  });

  // ═════════ 贝壳湾 ═════════
  // 扇贝：开口朝上，铰合处在 (0,0)
  function scallop(c, s, fill, rib) {
    c.save(); c.scale(s, s); c.beginPath(); c.moveTo(-16, 0); c.lineTo(-92, -58); for (let i = 0; i < 5; i++) { const a = PI + 0.42 + i * 0.46, b = a + 0.46, m = a + 0.23; c.quadraticCurveTo(cos(m) * 138, sin(m) * 138 - 4, i === 4 ? 92 : cos(b) * 108, i === 4 ? -58 : sin(b) * 108 - 8); } c.lineTo(16, 0); c.closePath(); blob(c, fill, 5 / s);
    c.beginPath(); for (let i = -2; i < 3; i++) { c.moveTo(i * 5, -8); c.lineTo(i * 34, -88 + abs(i) * 13); } stroke(c, rib, 5); c.restore();
  }
  // 七：夹夹的贝壳小船没有风，停在船后面吹鼓船帆
  event('shellboat', { at: ['shells'], limit: 11, lines: { hello: ['hero', '夹夹的贝壳船没有风，跑不动。去船后面，吹吹帆！'], ok: ['shells', '嚓嚓嚓！开船啦！顺着浪花，跟我来！'] } }, g => {
    const o = { x: g.R + 300, y: g.at(420, 720) }; let p = 0, beat = 0;
    const back = () => ({ x: o.x - g.at(330, 280), y: o.y - g.at(60, 80) }), on = () => g.t > READY && g.x < o.x - 90 && g.near(back().x, back().y, 210);
    return {
      things: () => [o], hand: back,
      tick(dt) {
        if (g.over) { beat -= dt; if (beat < 0) { beat = 0.36; sfx('click'); } return; }
        slide(o, g.at(880, 480), g.at(450, 930), dt);
        if (on()) { if (!p) sfx('whoosh'); p += dt / 1.7; } else p = max(0, p - dt * 0.15);
        if (p >= 1) { p = 1; sfx('pop'); burst(o.x + 40, o.y - 120, '#ffffff', 24); g.star(o.x, o.y - 120, 3); g.done(2.7); }
      },
      draw(c) {
        const t = g.over, go = seg(t, 0.55, 2.6), x = o.x + go * go * 1150 - sin(seg(t, 0, 0.55) * PI) * 40, y = o.y + bob(7, 2.2) - sin(go * PI * 2.5) * 46, k = t ? 1 : p, sway = k * (0.5 + 0.5 * sin(CP.time * 11));
        if (!t && p > 0 && on()) gust(c, g.x + 90, g.y, o.x - 70, o.y - 90);
        if (go) for (let i = 0; i < 3; i++) { c.beginPath(); for (let j = 0; j <= 14; j++) { const q = x - 60 - (1 - j / 14) * min(460, x - o.x + 130); c.lineTo(q, y + 92 + i * 13 + sin(j * 1.1 + CP.time * 5) * (4 + (14 - j) * 1.2)); } stroke(c, ['#ffffff', '#8fe6df', '#3fb3c8'][i], 13); } // 船尾的浪
        c.save(); c.translate(x, y); c.rotate(t ? -0.1 + bob(0.07, 7) : bob(0.045, 1.8));
        c.beginPath(); c.moveTo(-34, 40); c.lineTo(-34, -210); stroke(c, INK, 18); c.beginPath(); c.moveTo(-34, 40); c.lineTo(-34, -210); stroke(c, '#d9a066', 9);
        const b = 20 + k * 118 + sway * 9, sag = (1 - k) * 34; // 帆：没风时耷拉着，吹鼓以后圆圆的
        const sail = () => { c.beginPath(); c.moveTo(-34, -200); c.bezierCurveTo(-34 + b * 0.9, -196 + sag, -34 + b * 1.35, -110 + sag, -30 + b * 0.62, -52 + sag * 0.6); c.quadraticCurveTo(-34 + b * 0.3, -44 + sag, -34, -58); c.closePath(); };
        sail(); blob(c, '#fff6e2', 6); c.save(); sail(); c.clip(); for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-40, -164 + i * 54); c.quadraticCurveTo(b * 0.6, -160 + i * 54 + sag, b * 1.3, -140 + i * 54 + sag); stroke(c, i ? '#4fcad0' : '#ff8a5c', 20); } c.restore(); sail(); stroke(c, INK, 6);
        poly(c, [-34, -212, 26 * (0.4 + 0.6 * k) - 34, -226 + bob(4, 9) + (1 - k) * 22, -34, -240], '#ffc94a', 5);
        who(c, 'shells', 52, 34, 0.74, { happy: !!t || p > 0.55, wave: !t });
        c.beginPath(); c.moveTo(-140, 4); c.quadraticCurveTo(0, 34, 152, -8); c.bezierCurveTo(150, 74, 70, 104, 0, 104); c.bezierCurveTo(-78, 104, -138, 68, -140, 4); blob(c, '#ff9a72', 6); // 船身是半个大贝壳
        c.beginPath(); for (let i = -2; i < 3; i++) { c.moveTo(i * 14, 94 - abs(i) * 4); c.lineTo(i * 50, 32 + (i === 2 ? -6 : 2)); } stroke(c, '#d9674c', 6); c.beginPath(); c.moveTo(-138, 8); c.quadraticCurveTo(0, 38, 150, -4); stroke(c, '#ffd2ba', 8); c.restore();
        if (!go) { const z = 1 - U.ease(seg(t, 0.1, 0.55)); if (z) { cloud(c, o.x - 82, o.y + 124, 1.25 * z); cloud(c, o.x + 84, o.y + 128, 1.35 * z); } }
      },
    };
  });

  // 八：会飞的小鱼一条一条在浪花云上蹦，靠近就跟上来，围着主角转圈，最后一起跃出一道水花
  const FISH = ['#ff9a5c', '#ffd24a', '#4fcad0', '#6fa8f0'];
  function fish(c, s, col, happy, w = 0) {
    c.save(); c.scale(s, s); const f = sin(CP.time * 14 + w);
    c.beginPath(); c.moveTo(-38, 0); c.quadraticCurveTo(-62, -36 + f * 5, -76, -30 + f * 6); c.quadraticCurveTo(-66, 0, -76, 28 + f * 6); c.quadraticCurveTo(-60, 30 + f * 5, -38, 0); blob(c, '#fff0c8', 5);
    c.beginPath(); c.moveTo(-46, 0); c.bezierCurveTo(-28, -40, 34, -44, 54, -4); c.bezierCurveTo(38, 38, -22, 38, -46, 0); blob(c, col, 5);
    c.fillStyle = '#fff6e2'; c.beginPath(); c.ellipse(10, 17, 28, 11, -0.12, 0, TAU); c.fill();
    c.save(); c.translate(-2, -6); c.rotate(-0.5 - f * 0.45); c.beginPath(); c.moveTo(8, 4); c.bezierCurveTo(0, -30, -26, -58, -52, -52); c.quadraticCurveTo(-46, -30, -36, -26); c.quadraticCurveTo(-34, -6, -22, 0); c.closePath(); blob(c, '#ddf8f6', 5); c.restore();
    c.fillStyle = INK; c.beginPath(); if (happy) { c.arc(28, -8, 7, PI, 0); stroke(c, INK, 4.5); } else { c.arc(28, -9, 6, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(30, -11, 2.2, 0, TAU); c.fill(); } c.beginPath(); c.arc(40, 2, 7, 0.4, 2.2); stroke(c, INK, 4); c.restore();
  }
  event('shelljump', { at: ['shells'], limit: 12, lines: { hello: ['hero', '会飞的小鱼在蹦高高！飞过去，请它们一起来玩！'], ok: ['shells', '嚓、嚓、哗！小鱼跳得最整齐啦！'] } }, g => {
    const o = { x: g.R + 480, y: g.at(400, 660) }, got = [0, 0, 0, 0], from = [], launch = []; let n = 0, joined = false;
    const at = i => g.at([[-330, 60], [-150, -130], [40, 110], [150, -110]], [[-200, 210], [70, 90], [-190, -330], [120, -260]])[i];
    const pos = i => [o.x + at(i)[0], o.y + at(i)[1] + 40 - abs(sin(CP.time * 2.6 + i * 1.3)) * 105];
    const orbit = i => { const a = CP.time * 2.1 + i * TAU / 4; return [g.x + cos(a) * g.at(215, 190), g.y + 14 + sin(a) * 118, a]; };
    const swim = (c, front) => {
      if (joined) return;
      for (let i = 0; i < 4; i++) { if (!got[i]) continue; const [x, y, a] = orbit(i); if (sin(a) > 0 !== front) continue; const k = U.ease(got[i] / 0.5), t = g.over ? seg(g.over, 0.35 + i * 0.2, 1.75 + i * 0.2) : 0; if (t) continue; c.save(); c.translate(U.lerp(from[i][0], x, k), U.lerp(from[i][1], y, k)); if (-sin(a) < 0) c.scale(-1, 1); c.rotate(cos(a) * 0.35); fish(c, 0.92, FISH[i], true, i); c.restore(); }
    };
    return {
      things: () => [o], hand() { const i = got.indexOf(0), p = at(i < 0 ? 3 : i); return { x: min(o.x + p[0], g.at(950, 590)), y: o.y + p[1] }; },
      tick(dt) {
        for (let i = 0; i < 4; i++) if (got[i]) got[i] += dt;
        if (g.over) { if (g.over > 2.5 && !joined) { joined = true; g.join(g.x - 40, g.y + 330, c => fish(c, 0.8, FISH[1], true)); } return; }
        slide(o, g.at(830, 370), g.at(370, 720), dt);
        if (g.t > READY) for (let i = 0; i < 4; i++) { const x = o.x + at(i)[0], y = o.y + at(i)[1]; if (!got[i] && g.near(x, y, 150)) { from[i] = pos(i); got[i] = 0.01; CP.audio.note(n); burst(x, y + 30, '#a8f0f4', 14); g.star(x, y, 1); if (++n === 4) g.done(3.1); } }
      },
      draw(c) {
        const t = g.over;
        for (let i = 0; i < 4; i++) { // 每条小鱼下面一朵浪花
          const x = o.x + at(i)[0], y = o.y + at(i)[1] + 74, a = got[i] ? 1 - seg(got[i], 0.1, 0.7) : 1; if (!a) continue; c.save(); c.translate(x, y); c.scale(a, a);
          if (!got[i]) { const [fx, fy] = pos(i), v = cos(CP.time * 2.6 + i * 1.3) * Math.sign(sin(CP.time * 2.6 + i * 1.3)); c.save(); c.translate(fx - x, fy - y); c.rotate(-v * 0.65); fish(c, 1.12, FISH[i], false, i); c.restore(); }
          c.beginPath(); c.moveTo(-74, 22); c.bezierCurveTo(-86, -10, -52, -26, -36, -8); c.bezierCurveTo(-30, -38, 18, -38, 24, -10); c.bezierCurveTo(44, -28, 82, -8, 74, 22); c.quadraticCurveTo(0, 42, -74, 22); blob(c, '#7fdfe6', 5); c.beginPath(); c.moveTo(-52, 6); c.quadraticCurveTo(-40, -4, -28, 8); c.moveTo(-6, 4); c.quadraticCurveTo(6, -8, 18, 6); stroke(c, '#ffffff', 6); c.restore();
        }
        if (t) {
          peek(c, 'shells', g.at(1000, 500), g.at(610, 990), 0.95, seg(t, 0.3, 0.7) * (1 - seg(t, 2.6, 3)));
          if (!joined) for (let i = 0; i < 4; i++) { // 排成一队跃过头顶，后面跟着一道水
            const q = seg(t, 0.35 + i * 0.2, 1.75 + i * 0.2); if (!q || q === 1) continue; const w = g.at(360, 230), h = g.at(300, 400), cx = U.clamp(g.x, g.at(420, 250), g.at(820, 470)), ob = launch[i] = launch[i] || orbit(i), cy = max(g.y + 40, g.at(420, 640)), P = s => { const k = U.ease(seg(s, 0, 0.3)); return [U.lerp(ob[0], cx - cos(s * PI) * w, k), U.lerp(ob[1], cy - sin(s * PI) * h * (1 - i * 0.07) + s * s * s * 420, k)]; }, [x, y] = P(q);
            c.beginPath(); for (let j = 0; j <= 9; j++) { const e = P(max(0, q - j * 0.045)); c.lineTo(e[0], e[1]); } stroke(c, FISH[i], 13); c.save(); c.translate(x, y); c.rotate(-cos(q * PI) * 1.15 * seg(q, 0, 0.25)); fish(c, 1.05, FISH[i], true, i); c.restore();
          }
        }
        swim(c, false);
      },
      front: c => swim(c, true),
    };
  });

  // ═════════ 积木岛 ═════════
  // 九：噜噜的积木飞船没劲了，点一点后面的大发条，转一圈多一样会动的
  event('bridgeship', { at: ['bridge'], limit: 12, lines: { hello: ['hero', '噜噜的积木飞船飞不动啦！点一点大发条，让它转起来！'], ok: ['bridge', '咚咚咚！转起来啦，结实的飞船出发咯！'] } }, g => {
    const o = { x: g.R + 330, y: g.at(400, 640) }; let n = 0, key = 0, spin = 0, wob = 9; const up = [0, 0, 0], puffs = []; let puffIn = 0;
    const fly = () => { const q = seg(g.over, 0.5, 2.6); return [o.x + q * q * 1250, o.y + (3 - n) * 12 - sin(q * PI * 0.9) * 130, g.over ? -0.16 * sin(q * PI) : 0.12 - n * 0.04]; };
    return {
      things: () => [o], hand: () => ({ x: o.x - 188, y: o.y + 34, tap: true }),
      tap(x, y) {
        if (U.dist(x, y, o.x - 175, o.y + 34) > 105 && !(abs(x - o.x) < 175 && abs(y - o.y + 10) < 150)) return false;
        if (n < 3) { n++; wob = 0; sfx('click'); CP.audio.note(n); g.cheer(); g.star(o.x - 150, o.y - 20, 1); if (n === 3) { sfx('whoosh'); g.done(2.7); } } return true;
      },
      tick(dt) {
        if (!g.over) slide(o, g.at(800, 440), g.at(400, 890), dt);
        key = U.lerp(key, n, 1 - Math.exp(-dt * 7)); spin += dt * n * 7; wob += dt; for (let i = 0; i < 3; i++) if (n > i) up[i] = min(1, up[i] + dt * 1.8);
        if (n === 3 && (puffIn -= dt) < 0) { puffIn = 0.16; const [x, y] = fly(); puffs.push({ x: x - 60, y: y - 150, t: 0, i: puffs.length }); } for (const q of puffs) { q.t += dt; q.y -= 70 * dt; q.x -= 40 * dt; }
      },
      draw(c) {
        for (const q of puffs) if (q.t < 1.4) { const s = 15 + q.t * 17; c.globalAlpha = 1 - q.t / 1.4; c.save(); c.translate(q.x, q.y); c.rotate(q.t * 1.5 + q.i); if (q.i % 3 === 0) box(c, -s, -s, s * 2, s * 2, 8, BRICK[q.i % 7], 5); else if (q.i % 3 === 1) ell(c, 0, 0, s, s, BRICK[q.i % 7], 5); else poly(c, [0, -s * 1.2, s * 1.1, s * 0.8, -s * 1.1, s * 0.8], BRICK[q.i % 7], 5); c.restore(); c.globalAlpha = 1; } // 烟囱吐积木
        const [x, y, a] = fly(), j = max(0, 1 - wob / 0.5) * sin(wob * 30) * 0.05;
        c.save(); c.translate(x, y + bob(5 + n * 2, 2.2)); c.rotate(a + j);
        c.save(); c.translate(-138, 34); c.scale(1, cos(key * TAU) * 0.94 + (cos(key * TAU) < 0 ? -0.06 : 0.06)); // 大发条
        c.beginPath(); c.moveTo(10, 0); c.lineTo(-34, 0); stroke(c, INK, 20); c.beginPath(); c.moveTo(10, 0); c.lineTo(-34, 0); stroke(c, '#ffd76e', 10);
        for (const d of [-1, 1]) { c.beginPath(); c.ellipse(-52, d * 27, 23, 27, 0, 0, TAU); stroke(c, INK, 23); c.beginPath(); c.ellipse(-52, d * 27, 23, 27, 0, 0, TAU); stroke(c, '#ffc53a', 13); } c.restore();
        poly(c, [-132, 0, -132, -84, -78, 0], '#7ed08a', 6); // 尾翼
        box(c, -84, -96, 40, 92, 9, '#ff8a5c', 6); box(c, -92, -110, 56, 22, 9, '#ffc94a', 6); // 烟囱
        who(c, 'bridge', 34, 22, 0.86, { happy: n === 3, wave: n > 0 });
        { const k = spring(up[1]); if (k) { c.save(); /* 弹出来的滑板 */ c.translate(-10, 92); c.scale(k, k); box(c, -74, -16, 150, 24, 10, '#ffc94a', 6); for (const d of [-52, 0, 52]) ell(c, d, -4, 5, 5, '#fff6dc', 3); c.restore(); } }
        box(c, -138, -8, 92, 86, 14, '#5aa9ee', 6); box(c, -50, -8, 92, 86, 14, '#ffd45e', 6); box(c, 38, -8, 84, 86, 14, '#ff8a5c', 6);
        for (const [x0, k] of [[-92, 0], [-4, 1], [80, 2]]) ell(c, x0, 34, 20, 20, n > k ? '#fff7b8' : '#d3e6ef', 5); // 舷窗，一圈亮一盏
        c.beginPath(); c.moveTo(122, -6); c.quadraticCurveTo(168, 4, 168, 35); c.quadraticCurveTo(168, 66, 122, 76); c.closePath(); blob(c, '#7ed08a', 6);
        c.save(); c.translate(182, 35); const s = n ? cos(spin) : 0.9; for (const d of [-1, 1]) { c.save(); c.scale(1, d * (0.25 + 0.75 * abs(s))); box(c, -10, 6, 22, 62, 10, '#b9b3e2', 5); c.restore(); } if (n) { c.beginPath(); c.ellipse(1, 0, 14, 72, 0, 0, TAU); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill(); } ell(c, 1, 0, 13, 13, '#ffc53a', 5); c.restore();
        if (up[2]) { const k = spring(up[2]); c.beginPath(); c.moveTo(-122, -84); c.lineTo(-122, -84 - 66 * k); stroke(c, INK, 7); poly(c, [-122, -84 - 66 * k, -122 - 50 * k, -84 - 50 * k + bob(4, 12), -122, -84 - 32 * k], '#ffc94a', 5); } c.restore();
      },
    };
  });

  // 十：云上站着一排积木，碰倒第一块，哗啦啦一路倒过去，撞开盒子，噜噜蹦出来
  event('bridgedomino', { at: ['bridge'], limit: 11, lines: { hello: ['hero', '好多积木排成队！飞过去，轻轻碰倒第一块！'], ok: ['bridge', '哗啦啦——咚！嘿嘿，我藏在盒子里呢！'] } }, g => {
    const o = { x: g.R + 420, y: g.at(470, 760) }, N = 6; let mark = 0;
    const gap = () => g.at(76, 58), X = i => g.at(-290, -165) + i * gap(), hgt = i => 104 + i * 9, box0 = () => g.at(250, 256), HIT = 0.2 + N * 0.17;
    const push = () => ({ x: o.x + X(0) - g.at(150, 65), y: o.y - 50 });
    return {
      things: () => [o], hand: push,
      tick(dt) {
        if (g.over) {
          while (mark < N && g.over > 0.1 + mark * 0.17) { CP.audio.note(mark++); }
          if (mark === N && g.over > HIT) { mark++; sfx('pop'); burst(o.x + box0(), o.y - 100, '#ffd84d', 30); g.star(o.x + box0(), o.y - 130, 2); g.cheer(1.6); }
          leave(o, g, 3.3, dt); return;
        }
        slide(o, g.at(850, 370), g.at(490, 930), dt);
        if (g.t > READY && (g.near(push().x, push().y, 105) || g.near(o.x + X(0), o.y - 50, 120))) { sfx('bump'); g.star(o.x + X(0), o.y - 90, 1); g.done(4.1); }
      },
      draw(c) {
        const t = g.over, y = o.y + bob(4, 1.8), bx = o.x + box0(), open = seg(t, HIT, HIT + 0.4), jump = open ? abs(sin((t - HIT) * 4.6)) * 34 : 0, s = g.at(1, 0.86);
        for (const d of g.at([-300, -120, 70, 270], [-190, -40, 110, 245])) cloud(c, o.x + d, y + 52, g.at(1.45, 1.2));
        if (open) { // 撞开以后蹦出来的小积木
          for (let i = 0; i < 8; i++) { const q = seg(t, HIT, HIT + 1.7), a = -PI / 2 + (i - 3.5) * 0.3; if (q < 1) { c.save(); c.globalAlpha = 1 - q * q; c.translate(bx + cos(a) * q * 330, y - 110 + sin(a) * q * 330 + q * q * 260); c.rotate(q * 7 + i); if (i % 2) box(c, -15, -15, 30, 30, 7, BRICK[i % 7], 5); else poly(c, [0, -18, 18, 14, -18, 14], BRICK[i % 7], 5); c.restore(); } }
          who(c, 'bridge', bx, y - 58 + (1 - spring(open)) * 150 - jump, s, { happy: true });
        }
                const w = 74 * g.at(1, 0.86); c.save(); c.translate(bx + w, y - 112); c.rotate(1.75 * spring(open) + (t ? 0 : abs(bob(0.05, 3)))); box(c, -w * 2 - 8, -20, w * 2 + 16, 28, 11, '#ffc94a', 6); c.restore(); // 盖子，偶尔自己掀一下
        box(c, bx - w, y - 104, w * 2, 122, 14, '#5aa9ee', 6); c.save(); c.translate(bx, y - 42); CP.art.star(c, 0, 0, 34, {}); c.restore();
        box(c, o.x + g.at(-345, -205), y + 14, g.at(700, 545), 24, 12, '#e0a45e', 6); // 木板
        for (let i = N - 1; i >= 0; i--) { // 从右往左画，倒下的压在下一块上
          const q = seg(t, i * 0.17, i * 0.17 + 0.34), a = q * q * (i === N - 1 ? 0.62 : 1.02) + (t || i ? 0 : max(0, bob(0.05, 3))), h = hgt(i);
          c.save(); c.translate(o.x + X(i) + 21, y + 14); c.rotate(a); box(c, -42, -h, 42, h, 10, BRICK[i % 7], 6); c.fillStyle = '#ffffffb0'; for (let k = 0; k <= i % 3; k++) { c.beginPath(); c.arc(-21, -h + 24 + k * 23, 6.5, 0, TAU); c.fill(); } if (!i) face(c, -21, -h + 62, 0.62, !!t); c.restore();
        }
      },
    };
  });
})();
