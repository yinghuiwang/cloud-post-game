// 飞行事件，见 docs/extend/flight.md
// 谁去哪儿都可能遇到的六件事：云朵鲸鱼、纸飞机、晾衣绳、热气球、藏东西的泡泡、风河
(() => {
  const CP = window.CP, { event, TAU, face } = CP.kit, U = CP.util;
  const ease = (a, b, k, dt) => U.lerp(a, b, 1 - Math.exp(-k * dt));
  const pop = t => t >= 1 ? 1 : 1 + Math.sin(t * 7) * (1 - t) * 0.45 - (1 - t) ** 3; // 弹一下变大
  function paint(c, fill, line, w = 5) { if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); } }
  function poly(c, pts) { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); }
  const ball = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
  const put = (c, x, y, s, a, fn) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); fn(c); c.restore(); };

  // ───────── 云朵鲸鱼 ─────────
  // 头朝右，约 430 宽；喷水孔在 (70, -104)。k 是憋气鼓起来多少，wag 是尾巴摆动
  const HOLE = { x: 70, y: -104 }, DEEP = '#3c769c';
  function whale(c, k, wag, happy) {
    c.save(); c.scale(1 + k * 0.03, 1 + k * 0.09);
    c.save(); c.translate(-140, -8); c.rotate(wag); // 尾巴
    c.beginPath(); c.moveTo(30, 34); c.quadraticCurveTo(-34, 14, -50, -42);
    c.bezierCurveTo(-78, -34, -116, -52, -112, -84); c.bezierCurveTo(-88, -100, -58, -92, -40, -70);
    c.bezierCurveTo(-34, -100, 0, -120, 26, -104); c.bezierCurveTo(28, -72, 6, -46, -16, -42);
    c.quadraticCurveTo(-2, -16, 40, -30); paint(c, '#79c3ec', DEEP, 6); c.restore();
    c.beginPath(); c.moveTo(-158, -8); c.bezierCurveTo(-100, -52, -40, -104, 62, -104);
    c.bezierCurveTo(160, -104, 212, -44, 208, 22); c.bezierCurveTo(202, 92, 120, 118, 30, 116);
    c.bezierCurveTo(-70, 114, -130, 62, -158, -8); c.closePath(); paint(c, '#8fd0f3', DEEP, 6);
    c.save(); c.clip(); // 云朵肚皮，和背上两小团云
    c.fillStyle = '#ffffff'; for (const [x, y, r] of [[-110, 86, 52], [-48, 92, 50], [20, 92, 54], [92, 88, 50], [160, 82, 52], [216, 62, 40]]) { ball(c, x, y, r); c.fill(); }
    c.fillStyle = '#b9e4fa'; for (const [x, y, r] of [[-62, -62, 24], [-34, -76, 28], [-4, -72, 20]]) { ball(c, x, y, r); c.fill(); }
    c.restore();
    c.beginPath(); c.ellipse(HOLE.x, HOLE.y + 5, 19 + k * 4, 6, 0, 0, TAU); paint(c, '#4f93bd', DEEP, 4);
    put(c, 14, 48, 1, 0.5 + wag * 1.6, q => { q.beginPath(); q.ellipse(-26, 14, 44, 19, 0.35, 0, TAU); paint(q, '#79c3ec', DEEP, 5); }); // 小鳍
    face(c, 126, 0, 1.7 + k * 0.1, happy);
    if (k > 0.2) { c.fillStyle = '#ff9d8caa'; ball(c, 178, 20, 14 * k); c.fill(); ball(c, 78, 20, 14 * k); c.fill(); }
    c.restore();
  }
  event('whale', { limit: 11, lines: { hello: ['hero', '云里浮上来一条大鲸鱼！飞到它头顶上看看！'], ok: ['hero', '哇，它把我们托得好高呀！谢谢大鲸鱼！'] } }, g => {
    const o = { x: g.at(690, 380), y: g.H + 260 }; let k = 0, up = 0, n = 0;
    const deep = () => g.at(596, 1062), spot = () => ({ x: o.x + HOLE.x, y: g.at(300, 700) }), high = () => g.at(165, 420);
    const head = () => o.y + HOLE.y;
    return {
      things: () => [o], hand: () => up ? { x: o.x + HOLE.x, y: high() } : spot(),
      tick(dt) {
        if (g.over) { up = Math.max(0, up - dt * 1.3); k = 0; if (g.over > 0.8) o.y += (g.over - 0.8) * 420 * dt; return; }
        o.x = ease(o.x, g.at(690, 380), 3, dt); o.y = ease(o.y, deep(), 2.6, dt);
        const above = g.t > 0.9 && Math.abs(g.x - o.x - HOLE.x) < 175 && g.y < head() - 50;
        if (!up) {
          if (above && !g.away) { if (!k) CP.audio.sfx('pop'); g.more(); k += dt / 0.65; } else k = Math.max(0, k - dt);
          if (k >= 1) { up = 0.001; g.more(9); CP.audio.sfx('whoosh'); g.cheer(2.5); CP.fx.burst(o.x + HOLE.x, head(), '#d9f4ff', 20); }
          return;
        }
        k = Math.max(0, k - dt * 4); up = Math.min(1, up + dt / 0.75); n += dt;
        g.carry(o.x + HOLE.x + Math.sin(n * 4) * 16, high() + Math.sin(n * 7) * 14);
        if (Math.floor(n / 0.55) !== Math.floor((n - dt) / 0.55)) g.star(g.x + U.rand(-90, 90), g.y + 90, 1);
        if (n > 2) { for (const [x, y] of [[230, -40], [330, 60], [430, -20]]) g.drop(o.x + x, g.at(330, 640) + y); g.done(2.3); }
      },
      draw(ctx) {
        const y = o.y + Math.sin(g.t * 2.2) * 8, bx = o.x + HOLE.x, by = y + HOLE.y + 6;
        if (up) { // 星星泉：水柱顶到主角脚下，再往两边撒开
          const h = (by - high() - 128) * U.ease(up), top = by - h, w = 34, s = Math.sin(g.t * 11) * 5;
          ctx.beginPath(); ctx.moveTo(bx - 15, by); for (const d of [-1, 1]) { // 左边从下往上，右边从上往下；两头打着卷垂下来
            const q = [[20, by - h * 0.4], [24 + s, by - h * 0.72], [w + 22, top + 34], [w + 40, top + 32], [w + 46, top + 62], [w + 34, top + 78], [w + 62, top + 96], [w + 98, top + 70], [w + 84, top + 34], [w + 66, top - 18], [30, top - 34 - s * d], [0, top - 14]].map(([x, yy]) => [bx + d * x, yy]);
            if (d < 0) for (let i = 0; i < 12; i += 3) ctx.bezierCurveTo(...q[i], ...q[i + 1], ...q[i + 2]);
            else { const z = [...q].reverse(); z.push([bx + 15, by]); for (let i = 1; i < 13; i += 3) ctx.bezierCurveTo(...z[i], ...z[i + 1], ...(z[i + 2])); }
          } ctx.closePath(); paint(ctx, '#dff6ff', '#63b2dc', 6);
          ctx.lineCap = 'round'; ctx.strokeStyle = '#a5dcf5'; ctx.lineWidth = 6;
          for (let i = 0; i < 4; i++) { const q = (g.t * 1.9 + i / 4) % 1, yy = by - h * q * 0.8; ctx.beginPath(); ctx.moveTo(bx + (i % 2 ? 9 : -9), yy); ctx.lineTo(bx + (i % 2 ? 11 : -11), yy - 22); ctx.stroke(); }
          for (let i = 0; i < 8; i++) { const q = (g.t * 0.95 + i / 8) % 1, d = i % 2 ? 1 : -1; CP.art.star(ctx, bx + d * (60 + q * 190), top + 8 - Math.sin(q * 2.6) * 95 + q * q * 210, (13 + (i % 3) * 5) * Math.min(1, up * 1.5) * (1 - q * 0.35), {}); }
        }
        const dive = g.over > 0.8 ? Math.min(0.42, (g.over - 0.8) * 0.5) : 0;
        put(ctx, o.x + (k ? Math.sin(g.t * 45) * 2.5 * k : 0), y, 1, dive, c => whale(c, k, Math.sin(g.t * (up ? 7 : 2.4)) * (up ? 0.22 : 0.1), up > 0 || g.over));
        for (const [x, d, s] of [[-190, 0, 1.5], [-20, 1, 1.9], [170, 2, 1.6]]) CP.art.cloud(ctx, o.x + x, g.at(722, 1212) + Math.max(0, g.over - 1.3) * 240 + Math.max(0, 1 - g.t) * 260 + Math.sin(g.t * 2 + d) * 6, s);
      },
    };
  });

  // ───────── 纸飞机 ─────────
  // 白纸，每追上一次多涂一块颜色；n 涂了几块。头朝右，约 140 长
  function paper(c, n) {
    const L = '#4d5f7a', nose = [70, 2];
    poly(c, [nose, [-54, -62], [-30, -8]]); paint(c, n > 0 ? '#ffd24a' : '#ffffff', L, 5);
    if (n > 0) { c.strokeStyle = '#ffffffb0'; c.lineWidth = 6; for (const q of [0.3, 0.55]) { c.beginPath(); c.moveTo(U.lerp(-50, 60, q), U.lerp(-50, -5, q)); c.lineTo(U.lerp(-32, 60, q), U.lerp(-18, -4, q)); c.stroke(); } }
    poly(c, [nose, [-30, -8], [-22, 50]]); paint(c, n > 2 ? '#ff8f5c' : '#d7e3f2', L, 5);
    poly(c, [nose, [-82, 32], [-30, -8]]); paint(c, n > 1 ? '#63c6ea' : '#f4f8fd', L, 5);
    c.fillStyle = L; for (const x of [4, 24]) { ball(c, x, 1, 4.2); c.fill(); } c.strokeStyle = L; c.lineWidth = 3.5; c.beginPath(); c.arc(14, 5, 5, 0.3, Math.PI - 0.3); c.stroke();
  }
  event('paper', { limit: 11, lines: { hello: ['hero', '看，纸飞机在跟我们玩！快跟上它！'], ok: ['hero', '追上啦！它也想跟我们一起飞！'] } }, g => {
    const spots = () => g.at([[620, 230], [880, 470], [680, 330]], [[430, 470], [560, 900], [330, 660]]);
    const o = { x: g.R + 160, y: g.at(200, 420) }, tail = []; let a = 0, leg = 0, k = 0, n = 0, from = { x: o.x, y: o.y }, gone = false, flash = 0;
    return {
      things: () => [o, from, ...tail], hand: () => ({ x: spots()[leg][0], y: spots()[leg][1] }),
      tick(dt) {
        const ox = o.x, oy = o.y; flash = Math.max(0, flash - dt * 2);
        for (const p of tail) p.x -= 60 * g.speed * dt;
        if (g.over) { // 绕着主角转一圈，然后排进队伍
          if (gone) { tail.splice(0, 3); return; }
          const q = Math.min(1, g.over / 1.25), w = -0.5 + U.ease(q) * TAU * 1.2; o.x = ease(o.x, g.x + Math.cos(w) * 215, 14, dt); o.y = ease(o.y, g.y + Math.sin(w) * 165, 14, dt);
          if (q >= 1) { gone = true; g.join(o.x, o.y, (c, t) => put(c, 0, 0, 0.72, Math.sin(t * 2.6) * 0.14 - 0.06, h => paper(h, 3))); }
        } else {
          const [x, y] = spots()[leg];
          if (k < 1) { // 飞到下一站，路上翻一个圈
            k = Math.min(1, k + dt / (leg ? 1 : 1.1)); const e = U.ease(k), r = Math.sin(k * Math.PI) * g.at(105, 130), w = k * TAU * 1.0;
            o.x = U.lerp(from.x, x, e) + Math.sin(w) * r; o.y = U.lerp(from.y, y, e) - (1 - Math.cos(w)) * r * 0.75;
          } else {
            o.x = ease(o.x, x + Math.sin(g.t * 3) * 14, 6, dt); o.y = ease(o.y, y + Math.sin(g.t * 5) * 14, 6, dt);
            if (g.near(o.x, o.y, 205) && !g.away) { g.more();
              n++; flash = 1; g.star(o.x, o.y, 1); g.cheer(0.6); CP.fx.burst(o.x, o.y, ['#ffd24a', '#63c6ea', '#ff8f5c'][n - 1], 16);
              if (n === 3) g.done(2); else { leg++; k = 0; from = { x: o.x, y: o.y }; CP.audio.sfx('whoosh'); }
            }
          }
        }
        const vx = (o.x - ox) / Math.max(dt, 0.001), vy = (o.y - oy) / Math.max(dt, 0.001), fast = Math.hypot(vx, vy);
        const want = fast > 200 ? Math.atan2(vy, vx) : Math.sin(g.t * 3) * 0.14 - 0.08; a += Math.atan2(Math.sin(want - a), Math.cos(want - a)) * (1 - Math.exp(-dt * 13));
        if (fast > 130) tail.push({ x: o.x, y: o.y }); if (tail.length > 95) tail.shift();
      },
      line(ctx) { // 身后画出来的弯弯的线
        if (tail.length < 3) return;
        ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); tail.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y));
        ctx.setLineDash([20, 22]); ctx.strokeStyle = '#4d86b066'; ctx.lineWidth = 13; ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.stroke(); ctx.restore();
      },
      body(ctx) { if (!gone) put(ctx, o.x, o.y, 1.15 + flash * 0.25, a, c => { if (Math.cos(a) < 0) c.scale(1, -1); paper(c, n); }); },
      draw(ctx) { this.line(ctx); if (!g.over || o.y < g.y) this.body(ctx); },
      front(ctx) { if (g.over && o.y >= g.y) this.body(ctx); },
    };
  });

  // ───────── 晾衣绳 ─────────
  // 原点在夹子夹住的地方，往下垂约 100
  const WEAR = {
    sock(c) {
      c.beginPath(); c.moveTo(-21, 0); c.lineTo(21, 0); c.lineTo(20, 48); c.quadraticCurveTo(62, 52, 60, 76); c.quadraticCurveTo(56, 96, 26, 95); c.quadraticCurveTo(-24, 96, -22, 56); c.closePath(); paint(c, '#ffd24a', '#8a5a1c', 5);
      c.save(); c.clip(); c.fillStyle = '#ff8a5c'; c.fillRect(-30, 20, 60, 13); c.fillRect(-30, 44, 56, 12); ball(c, 62, 82, 23); c.fill(); c.fillStyle = '#fff6df'; c.fillRect(-30, -2, 60, 13); c.restore();
      c.beginPath(); c.moveTo(-21, 0); c.lineTo(21, 0); c.lineTo(20, 48); c.quadraticCurveTo(62, 52, 60, 76); c.quadraticCurveTo(56, 96, 26, 95); c.quadraticCurveTo(-24, 96, -22, 56); c.closePath(); paint(c, null, '#8a5a1c', 5);
      put(c, 4, 70, 0.62, 0, q => face(q, 0, 0, 1, true));
    },
    glove(c) {
      c.beginPath(); c.moveTo(-19, 14); c.lineTo(19, 14); c.quadraticCurveTo(24, 32, 30, 36); c.bezierCurveTo(48, 24, 62, 40, 50, 54); c.quadraticCurveTo(40, 66, 32, 68); c.bezierCurveTo(30, 108, -34, 108, -34, 64); c.quadraticCurveTo(-34, 36, -19, 14); c.closePath(); paint(c, '#58c3b4', '#1f6b66', 5);
      CP.kit.rr(c, -25, -2, 50, 19, 9); paint(c, '#fff6df', '#1f6b66', 5);
      put(c, -1, 60, 0.72, 0, q => face(q, 0, 0, 1, true));
    },
  };
  event('socks', { limit: 11, lines: { hello: ['hero', '小风把袜子手套吹跑啦！飞过去，一件件接住！'], ok: ['hero', '都挂好啦！你看，它们在跳舞呢！'] } }, g => {
    const wear = [['sock', 1], ['glove', 2], ['glove', 3]].map(([kind, slot], i) => ({ kind, slot, i, x: g.R + 150 + i * 90, y: g.fy(300 + i * 60), a: 0, s: 0, got: false, t: 0 }));
    const wind = { x: g.R + 300, y: g.at(470, 860) }, rope = { x: g.R + 460, y: g.at(118, 300) };
    const spots = () => g.at([[560, 500], [740, 560], [900, 440]], [[330, 940], [560, 900], [480, 700]]);
    const half = () => g.at(260, 250), peg = i => ({ x: rope.x + (i - 1.5) * g.at(118, 112), y: rope.y + 34 - Math.abs(i - 1.5) * 9 + Math.sin(g.t * 3 + i) * 3 });
    const under = () => ({ x: rope.x, y: rope.y + g.at(262, 270) }); let hang = 0, wait = 0;
    const hop = i => g.over ? Math.max(0, Math.sin(g.over * 9 + (i % 2) * Math.PI)) : 0;
    return {
      things: () => [...wear, wind, rope],
      hand() { const i = wear.findIndex(o => !o.got); return i < 0 ? under() : { x: spots()[i][0], y: spots()[i][1] }; },
      tick(dt) {
        rope.x = ease(rope.x, g.at(780, 420), 2.6, dt); rope.y = ease(rope.y, g.at(118, 300), 3, dt);
        const left = wear.filter(o => !o.got);
        wind.x = ease(wind.x, left.length ? left[0].x + 95 : rope.x + half() + 20, 3, dt); wind.y = ease(wind.y, left.length ? left[0].y - 50 : rope.y + 175, 3, dt);
        for (const o of wear) {
          if (!o.got) { // 在风里翻跟头
            const [x, y] = spots()[o.i]; o.x = ease(o.x, x + Math.sin(g.t * 1.7 + o.i * 2) * 26, 2.4, dt); o.y = ease(o.y, y + Math.sin(g.t * 2.6 + o.i) * 22, 2.4, dt); o.a = Math.sin(g.t * 2.3 + o.i * 2) * 0.7;
            if (g.t > 1 && !g.away && g.near(o.x, o.y + 30, 165)) { g.more(); o.got = true; o.t = 0; o.n = wear.filter(q => q.got).length - 1; g.star(o.x, o.y, 1); g.cheer(0.7); }
          } else if (!o.hung) { // 跟在主角身后飘着
            o.x = ease(o.x, g.x - g.at(168, 150) - o.n * g.at(64, 40), 10 - o.n * 2, dt); o.y = ease(o.y, g.y - 30 + o.n * g.at(14, 58) + Math.sin(g.t * 7 - o.n) * 12, 10 - o.n * 2, dt); o.a = ease(o.a, 0.95 + Math.sin(g.t * 9 - o.n) * 0.18, 9, dt);
          } else { const p = peg(o.slot); o.t += dt; o.x = ease(o.x, p.x, 11, dt); o.y = ease(o.y, p.y, 11, dt); o.a = ease(o.a, 0, 8, dt); }
        }
        if (g.over || left.length) return;
        const p = under(); if (hang || (!g.away && Math.abs(g.x - p.x) < 330 && g.y < p.y + 95)) {
          g.more(); wait -= dt; if (wait <= 0 && hang < 3) { wear.find(o => o.n === hang).hung = true; hang++; wait = 0.3; CP.audio.sfx('click'); } else if (hang === 3 && wait <= -0.25) { g.star(rope.x, rope.y + 60, 2); g.done(2.6); }
        }
      },
      draw(ctx) {
        const w = half(), y = rope.y; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(rope.x - w, y); ctx.quadraticCurveTo(rope.x, y + 62, rope.x + w, y); ctx.strokeStyle = '#7a5a3c'; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = '#ffe9bd'; ctx.lineWidth = 4; ctx.stroke();
        for (const s of [-1, 1]) CP.art.cloud(ctx, rope.x + s * w, y + Math.sin(g.t * 2 + s) * 5, 0.95, { face: true, happy: !!g.over });
        const one = (kind, x, yy, a, i, pegged) => {
          const h = hop(i), flip = i === 3 ? -1 : 1; // 袜子踏步，手套拍手
          ctx.save(); ctx.translate(x + (g.over && kind === 'glove' ? (i === 2 ? 1 : -1) * h * 17 : 0), yy); ctx.rotate(a + (g.over ? (kind === 'sock' ? (h - 0.4) * -0.55 : (i === 2 ? -1 : 1) * h * 0.4) : 0)); ctx.scale(flip, 1); WEAR[kind](ctx); ctx.restore();
          if (pegged) { CP.kit.rr(ctx, x - 7, yy - 17, 14, 30, 5); paint(ctx, '#ff9447', '#8a4a1c', 4); }
        };
        const p = peg(0); one('sock', p.x, p.y, Math.sin(g.t * 2.4) * 0.08, 0, true);
        for (let i = 1; i < 4; i++) if (!wear.some(o => o.slot === i && o.hung)) { const q = peg(i); CP.kit.rr(ctx, q.x - 7, q.y - 17, 14, 30, 5); paint(ctx, '#ff9447', '#8a4a1c', 4); }
        gust(ctx, wind.x, wind.y, 1, !!g.over);
        for (const o of wear) one(o.kind, o.x, o.y, o.a, o.slot, o.hung && o.t > 0.25);
      },
    };
  });
  // 小风：一个打卷的小家伙，尾巴拖出三道风
  function gust(c, x, y, s, happy) {
    const t = CP.time; c.save(); c.translate(x, y + Math.sin(t * 3) * 6); c.scale(s, s); c.lineCap = c.lineJoin = 'round';
    for (const [w, col] of [[21, '#5aa9c9'], [12, '#e6f8ff']]) {
      c.strokeStyle = col; c.lineWidth = w;
      c.beginPath(); c.moveTo(118, 26 + Math.sin(t * 6) * 5); c.quadraticCurveTo(70, 44, 22, 36); c.moveTo(96, 2 + Math.sin(t * 6 + 1) * 5); c.lineTo(48, 6); c.stroke();
    }
    ball(c, 0, 0, 40); paint(c, '#e6f8ff', '#5aa9c9', 5);
    c.beginPath(); c.moveTo(34, -20); c.bezierCurveTo(28, -66, -26, -66, -22, -36); c.bezierCurveTo(-18, -22, 2, -28, -2, -40); paint(c, '#e6f8ff', '#5aa9c9', 5);
    face(c, -4, 0, 0.95, happy); c.restore();
  }

  // ───────── 热气球 ─────────
  // 原点在篮子底。k 鼓起来多少：0 软塌塌地歪着，1 圆滚滚
  function hotair(c, k, happy, t) {
    const L = '#7a4526', w = 66 + 38 * k, h = 118 + 78 * k, lean = 46 * (1 - k), neck = -86, top = neck - h;
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = L; c.lineWidth = 4; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 30, -44); c.lineTo(d * 20, neck); c.stroke(); }
    const wob = Math.sin(t * 3) * 5 * (1 - k), skin = m => { // m：从正中往两边第几道，画一瓣一瓣的条纹
      c.beginPath(); c.moveTo(-22 * m, neck); c.bezierCurveTo(-28 * m, neck - 26, -w * m + lean * 0.2, neck - h * 0.28, -w * m + lean * 0.4 + wob, neck - h * 0.58);
      c.bezierCurveTo(-w * m + lean * 0.5, top + h * 0.06, -w * 0.5 * m + lean, top, lean + wob, top + (1 - k) * 14);
      c.bezierCurveTo(w * 0.5 * m + lean * 1.5, top, w * m + lean * 1.2, top + h * 0.08, w * m + lean * 0.5 + wob, neck - h * 0.55); c.bezierCurveTo(w * m, neck - h * 0.26, 28 * m, neck - 26, 22 * m, neck); c.closePath();
    };
    skin(1); paint(c, '#ff9447', L, 6); skin(0.68); paint(c, '#fff0c9'); skin(0.36); paint(c, '#46bfc0'); skin(1); paint(c, null, L, 6);
    if (k < 0.75) { c.strokeStyle = '#7a452688'; c.lineWidth = 4; for (const [x, y] of [[-34, 0.3], [30, 0.4]]) { c.beginPath(); c.moveTo(x, neck - h * y); c.quadraticCurveTo(x + 12, neck - h * y + 9, x + 24, neck - h * y - 2); c.stroke(); } } // 皱褶
    const fx = lean * 0.45 + wob, fy = neck - h * 0.56, s = 1.15 + k * 0.35; // 脸：没气时眯着眼，鼓起来就笑
    ball(c, fx, fy + 3, 36 * s * 0.92); paint(c, '#fff8e6'); if (k < 0.45) { c.strokeStyle = '#5b4a42'; c.lineWidth = 5; for (const d of [-1, 1]) { c.beginPath(); c.arc(fx + d * 16, fy - 6, 7, 0.2, Math.PI - 0.2); c.stroke(); } c.beginPath(); c.arc(fx, fy + 16, 5, 0, TAU); c.stroke(); } else face(c, fx, fy, s, happy);
    for (const [d, col] of [[-1, '#ffd05c'], [1, '#9fe0c8']]) put(c, d * 20, -57 - (happy ? 4 + Math.abs(Math.sin(t * 8 + d)) * 12 : 0), 0.74, 0, q => { // 两只搭气球的小鸟，探头
      ball(q, 0, 0, 24); paint(q, col, L, 6); poly(q, [[-6, 4], [6, 4], [0, 13]]); paint(q, '#ff8a3d', L, 3); q.fillStyle = L; for (const e of [-9, 9]) { ball(q, e, -4, 3.6); q.fill(); }
      if (happy) { q.strokeStyle = L; q.lineWidth = 7; for (const e of [-1, 1]) { q.beginPath(); q.moveTo(e * 22, 2); q.lineTo(e * 36, -16); q.stroke(); } }
    });
    CP.kit.rr(c, -40, -46, 80, 46, 14); paint(c, '#c98a4b', L, 6); c.strokeStyle = '#a5672f'; c.lineWidth = 4; for (const y of [-28, -15]) { c.beginPath(); c.moveTo(-30, y); c.lineTo(30, y); c.stroke(); }
    CP.kit.rr(c, -46, -54, 92, 15, 7); paint(c, '#ffd24a', L, 5);
  }
  event('hotair', { limit: 11, lines: { hello: ['hero', '热气球没力气啦！飞到篮子下面，往上托一托！'], ok: ['hero', '鼓起来啦！它越飞越高，在跟我们招手呢！'] } }, g => {
    const o = { x: g.R + 180, y: g.at(400, 720) }; let k = 0, held = 0, low = 0;
    const X = () => g.at(740, 430), rest = () => g.at(440, 800), goal = () => g.at(316, 560), GAP = 132;
    return {
      things: () => [o], hand: () => held ? { x: o.x, y: goal() + GAP } : { x: o.x, y: Math.min(g.low, o.y + GAP + 14) },
      tick(dt) {
        low = Math.max(0, low - dt * 3);
        if (g.over) { k = ease(k, 1, 6, dt); if (g.over > 0.9) { o.y -= (g.over - 0.9) * 330 * dt; o.x += 60 * dt; } return; }
        const on = g.t > 1 && !g.away && Math.abs(g.x - o.x) < 150 && g.y > o.y + 45 && g.y < o.y + 260;
        if (on) {
          if (!held) { CP.audio.sfx('drop'); low = 1; g.cheer(2); } held += dt; g.more();
          o.x = ease(o.x, g.x, 5, dt); o.y = ease(o.y, U.clamp(g.y - GAP, goal() - 20, rest() + 10) - Math.min(40, held * 14), 9, dt); // 托住了就跟着主角走
          k = U.clamp(Math.max(k + dt * 0.18, (rest() - o.y) / (rest() - goal()) * 0.85), k, Math.min(0.8, k + dt * 0.42)); // 往上托鼓得快，停在下面也会慢慢鼓
          if (k >= 0.78) { g.star(o.x, o.y - 180, 3); CP.audio.sfx('pop'); CP.fx.burst(o.x, o.y - 190, '#ffd24a', 26); for (const [x, y] of [[150, 20], [250, 90]]) g.drop(o.x + x, o.y + y); g.done(2.4); }
        } else { held = 0; o.x = ease(o.x, X(), 2.2, dt); o.y = ease(o.y, rest() - k * 90, 1.6, dt); k = Math.max(0, k - dt * 0.05); }
      },
      draw(ctx) {
        if (held && !g.over) { ctx.strokeStyle = '#ffffffdd'; ctx.lineCap = 'round'; ctx.lineWidth = 7; for (let i = 0; i < 5; i++) { const q = (g.t * 2.2 + i * 0.37) % 1, x = o.x + (i - 2) * 38; ctx.beginPath(); ctx.moveTo(x, o.y + 78 - q * 52); ctx.quadraticCurveTo(x + 9, o.y + 66 - q * 52, x, o.y + 54 - q * 52); ctx.stroke(); } } // 往上托的风
        const big = g.over ? pop(Math.min(1, g.over / 0.8)) : 1;
        ctx.save(); ctx.translate(o.x, o.y + (held ? 0 : Math.sin(g.t * 2) * 9)); ctx.rotate(Math.sin(g.t * 1.8) * (g.over ? 0.03 : 0.06)); const z = g.at(0.92, 1.12) * big; ctx.scale(z * (1 + low * 0.08), z * (1 - low * 0.12)); hotair(ctx, k, !!g.over, g.t); ctx.restore();
      },
    };
  });

  // ───────── 泡泡 ─────────
  // 每样约 80 大，原点在中间；t 是出来以后几秒，在泡泡里时是 0
  const INSIDE = [
    { note: 0, draw(c, t) { CP.art.chick(c, 0, 26, 0.7, { happy: true }); c.beginPath(); c.moveTo(0, -4); c.lineTo(0, -34); paint(c, null, '#8a4a1c', 5); c.beginPath(); c.moveTo(-34, -28); c.bezierCurveTo(-28, -66, 28, -66, 34, -28); c.quadraticCurveTo(17, -38, 0, -28); c.quadraticCurveTo(-17, -38, -34, -28); c.closePath(); paint(c, '#ff8f5c', '#8a4a1c', 5); } }, // 撑伞的小鸡
    { note: 1, draw(c, t) { const w = Math.sin(CP.time * 12) * 0.4; put(c, -26, 0, 1, w, q => { q.beginPath(); q.moveTo(6, 0); q.quadraticCurveTo(-22, -32, -26, -14); q.quadraticCurveTo(-18, 0, -26, 14); q.quadraticCurveTo(-22, 32, 6, 0); q.closePath(); paint(q, '#ffb13b', '#a85a18', 5); }); c.beginPath(); c.ellipse(4, 0, 34, 25, 0, 0, TAU); paint(c, '#ff9447', '#a85a18', 5); c.strokeStyle = '#fff0c9'; c.lineWidth = 6; c.beginPath(); c.arc(-14, 0, 15, -0.9, 0.9); c.stroke(); face(c, 16, -3, 0.62, true); } }, // 小鱼
    { note: 2, draw(c, t) { c.rotate(Math.sin(CP.time * (t ? 13 : 3)) * (t ? 0.35 : 0.1)); ball(c, 0, 30, 9); paint(c, '#ff9447', '#8a5a1c', 5); c.beginPath(); c.moveTo(-34, 25); c.quadraticCurveTo(-22, 12, -22, -8); c.bezierCurveTo(-20, -42, 20, -42, 22, -8); c.quadraticCurveTo(22, 12, 34, 25); c.closePath(); paint(c, '#ffd24a', '#8a5a1c', 5); ball(c, 0, -36, 7); paint(c, null, '#8a5a1c', 5); face(c, 0, -2, 0.7, true); } }, // 铃铛
    { note: 3, draw(c, t) { CP.art.cloud(c, 0, -8, 0.6, { face: true, happy: true, rain: true }); } }, // 会下雨的小云
    { note: 4, draw(c, t) { c.rotate(Math.sin(CP.time * 2) * 0.12); c.beginPath(); c.arc(0, 0, 36, 0.9, TAU - 0.9); c.quadraticCurveTo(-8, 0, 36 * Math.cos(0.9), 36 * Math.sin(0.9)); c.closePath(); paint(c, '#ffe27a', '#8a6a1c', 5); face(c, -17, -2, 0.5, true); put(c, -6, -33, 1.15, -0.16, q => { poly(q, [[-24, 6], [16, 4], [6, -26]]); paint(q, '#4c86ee', '#27457f', 5); ball(q, 6, -27, 7); paint(q, '#ffffff', '#27457f', 4); }); } }, // 戴睡帽的月亮
    { note: 5, draw(c, t) { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 44); paint(c, null, '#7a5a3c', 7); c.save(); c.translate(0, -8); c.rotate(CP.time * (t ? 13 : 2)); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -36); c.quadraticCurveTo(30, -34, 24, -10); c.closePath(); paint(c, i % 2 ? '#46bfc0' : '#ffd24a', '#2f6a70', 5); } ball(c, 0, 0, 8); paint(c, '#ff8f5c', '#2f6a70', 4); c.restore(); } }, // 小风车
  ];
  event('bubbles', { limit: 11, lines: { hello: ['hero', '泡泡里藏着小东西！点一点，看看是谁！'], ok: ['hero', '哇，全都跑出来啦！它们围着我们转圈圈！'] } }, g => {
    const NEED = 4, kinds = U.shuffle(INSIDE.map((_, i) => i)).slice(0, 5);
    const spots = () => g.at([[590, 210], [770, 330], [610, 470], [930, 190], [930, 500]], [[270, 420], [530, 480], [360, 660], [580, 760], [280, 910]]);
    const list = kinds.map((kind, i) => ({ kind, i, r: [78, 88, 74, 72, 80][i], x: g.R + 130 + i * 70, y: g.fy(spots()[i][1] > 600 ? 420 : spots()[i][1]), t: 0, open: false }));
    const foam = Array.from({ length: 9 }, (_, i) => ({ x: g.R + U.rand(60, 500), y: g.fy(U.rand(150, 580)), r: U.rand(9, 24), i })); let n = 0, wait = 0;
    const burstOne = o => { if (o.open) return; g.more(); o.open = true; o.t = 0; n++; CP.audio.sfx('pop'); CP.audio.note(INSIDE[o.kind].note); CP.fx.burst(o.x, o.y, '#e6fbff', 18); g.star(o.x, o.y, 1); };
    const next = () => list.find(o => !o.open) || list[0];
    return {
      things: () => [...list, ...foam], hand: () => ({ x: next().x, y: next().y, tap: true }),
      tap(x, y) { if (g.t < 0.6 || !!g.away) return false; let best = null, d = 1e9; for (const o of list) { const q = U.dist(x, y, o.x, o.y); if (!o.open && q < o.r + 22 && q < d) { best = o; d = q; } } if (best) burstOne(best); return !!best; },
      tick(dt) {
        for (const o of foam) { o.x -= (50 + o.r * 3) * g.speed * dt; o.y += Math.sin(g.t * 2 + o.i) * 14 * dt; }
        list.forEach((o, i) => {
          if (o.open) o.t += dt;
          if (g.over) { const w = i * TAU / 5 + g.over * 3.1, far = g.over > 2 ? (g.over - 2) * 900 : 0; o.x = ease(o.x, g.x + Math.cos(w) * (g.at(235, 215) + far), 7, dt); o.y = ease(o.y, g.y + 10 + Math.sin(w) * (g.at(165, 220) + far), 7, dt); return; }
          const [x, y] = spots()[i]; o.x = ease(o.x, x + Math.sin(g.t * 1.1 + i * 2) * 14, 2.3, dt); o.y = ease(o.y, y + Math.sin(g.t * 1.6 + i) * 16 - (o.open ? Math.abs(Math.sin(o.t * 5)) * 26 : 0), o.open ? 8 : 2.3, dt);
          if (!o.open && g.t > 1.2 && !g.away && g.near(o.x, o.y, 118)) burstOne(o); // 飞过去碰到也算
        });
        if (!g.over && n >= NEED) { wait += dt; if (wait > 0.4) { list.forEach(burstOne); g.done(2.6); } }
      },
      one(ctx, o) {
        const bob = Math.sin(g.t * 3 + o.i) * 0.05;
        if (o.open) { put(ctx, o.x, o.y, 1.3 * pop(Math.min(1, o.t / 0.6)), bob * 2, c => INSIDE[o.kind].draw(c, o.t || 0.01)); return; }
        put(ctx, o.x, o.y, 1.12, bob, c => INSIDE[o.kind].draw(c, 0)); shell(ctx, o.x, o.y, o.r, g.t * 3 + o.i);
      },
      draw(ctx) { for (const o of foam) shell(ctx, o.x, o.y, o.r, o.i); for (const o of list) if (!g.over || o.y < g.y) this.one(ctx, o); },
      front(ctx) { if (g.over) for (const o of list) if (o.y >= g.y) this.one(ctx, o); },
    };
  });
  function shell(c, x, y, r, t) {
    const q = Math.sin(t) * 0.035; c.save(); c.translate(x, y); c.scale(1 + q, 1 - q); c.lineCap = 'round';
    ball(c, 0, 0, r); paint(c, '#d8f6ff2e', '#4d9fc4', Math.min(5, r * 0.2)); if (r < 30) { ball(c, -r * 0.3, -r * 0.3, r * 0.2); c.fillStyle = '#ffffff'; c.fill(); c.restore(); return; }
    c.lineWidth = 7; c.strokeStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, r - 12, Math.PI * 1.08, Math.PI * 1.42); c.stroke(); ball(c, r * 0.02 - 6, -r + 13, 4); c.fillStyle = '#ffffff'; c.fill();
    c.lineWidth = 5; c.strokeStyle = '#ffe48acc'; c.beginPath(); c.arc(0, 0, r - 11, 0.25, 0.95); c.stroke(); c.strokeStyle = '#9fe8d0cc'; c.beginPath(); c.arc(0, 0, r - 11, 1.1, 1.6); c.stroke(); c.restore();
  }

  // ───────── 风河 ─────────
  event('stream', { limit: 11, lines: { hello: ['hero', '看，天上有一条风做的河！快飞进去！'], ok: ['hero', '呼——滑得真痛快！小风鱼也跳起来啦！'] } }, g => {
    const WIDE = 86, o = { x: g.R + 80, y: g.mid }, end = { x: g.R + 2600, y: 0 }; let ride = 0, flow = 0, next = 0;
    const wave = x => g.mid + Math.sin(x / g.at(190, 165) + g.t * (ride ? 2.4 : 1.1)) * g.at(105, 150); // 河心的高低
    const mouth = () => g.at(520, 330), GAPS = 190, sx = i => mouth() + 250 + i * GAPS - flow; // 星星在河里的位置
    const N = 7, on = () => g.at(560, 360);
    const jump = Array.from({ length: 3 }, (_, i) => ({ i, dx: (i - 1) * 125 }));
    return {
      things: () => [o, end], hand: () => ride ? { x: on(), y: wave(on()) } : { x: mouth() + 60, y: wave(mouth() + 60) },
      tick(dt) {
        if (!ride) {
          o.x = ease(o.x, mouth(), 2.4, dt);
          if (g.t > 1 && !g.away && g.x > o.x - 130 && Math.abs(g.y - wave(g.x)) < 160) { ride = 0.001; g.more(12); CP.audio.sfx('whoosh'); g.cheer(3); CP.fx.burst(g.x, g.y, '#d6fbff', 24); }
          return;
        }
        ride += dt; o.x -= Math.min(1300, 500 + ride * 700) * dt; const v = Math.min(1, ride / 0.5) * 560; flow += v * dt;
        if (!g.over) g.carry(ease(g.x, on(), 5, 0.2), wave(g.x + 70));
        while (next < N && sx(next) < g.x + 40) { g.star(sx(next), wave(sx(next)), 1); next++; }
        if (next >= N && !g.over) { end.x = g.R + 120; g.done(2.3); CP.audio.sfx('whoosh'); }
        if (g.over) end.x -= 1150 * dt;
      },
      // 一段河：上下两条波浪边，头和尾收成圆圆的
      band(ctx, w, dy) {
        const a = Math.max(o.x, g.L - 80), b = Math.min(end.x, g.R + 80), up = [], down = []; if (b - a < 40) return false;
        const cap = u => u >= 1 ? 1 : Math.sqrt(Math.max(0, 1 - (1 - u) ** 2)), R = 110; // 两头是圆的
        for (let x = a; ; x += x - o.x < 26 || end.x - x < 40 ? 4 : 22) { const q = Math.min(x, b), k = Math.min(cap((q - o.x) / R), cap((end.x - q) / R)), y = wave(q) + dy, r = w * k + Math.sin(q / 46 - g.t * 9) * 4 * k; up.push([q, y - r]); down.push([q, y + r]); if (q === b) break; }
        ctx.beginPath(); [...up, ...down.reverse()].forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); ctx.closePath(); return true;
      },
      threads(ctx, rows, col, lw) { // 河里一道道往后流的风
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; const span = g.R - g.L + 300, v = g.t * 170 + flow * 1.15;
        for (const [dy, off, n, len] of rows) for (let i = 0; i < n; i++) {
          const x0 = g.L - 200 + ((((i + off) * span / n - v) % span) + span) % span; if (x0 < o.x + 60 || x0 + len > end.x - 60) continue;
          ctx.beginPath(); for (let j = 0; j <= 4; j++) { const x = x0 + len * j / 4; ctx[j ? 'lineTo' : 'moveTo'](x, wave(x) + dy); } ctx.stroke();
        }
      },
      draw(ctx) {
        if (this.band(ctx, WIDE, 0)) { paint(ctx, '#8fe3eacc', '#2f93a8', 6); this.band(ctx, WIDE * 0.62, -8); paint(ctx, '#c9f6f6cc'); }
        this.threads(ctx, [[-52, 0, 4, 130], [-16, 0.4, 3, 170], [22, 0.75, 4, 120]], '#ffffff', 8);
        for (let i = next; i < N; i++) { const x = sx(i); if (x > o.x + 70 && x < g.R + 60) CP.art.star(ctx, x, wave(x) + Math.sin(g.t * 5 + i) * 6, 31, { face: true }); }
        if (!g.over) for (const [dx, d] of [[315, 0], [600, 2.4]]) { const x = on() + dx - (ride ? 0 : 60) + Math.sin(g.t * 1.3 + d) * 30; if (x > o.x + 80) fish(ctx, x, wave(x) + (d ? -46 : 48), 0.8, Math.cos(x / 190 + g.t) * 0.2); }
      },
      front(ctx) {
        if (ride) { ctx.globalAlpha = 0.85; this.threads(ctx, [[58, 0.2, 4, 150], [80, 0.6, 3, 110]], '#e9ffff', 7); ctx.globalAlpha = 1; }
        if (g.over) for (const q of jump) { // 小风鱼从主角头上跳过去
          const k = (g.over - (2 - q.i) * 0.34) / 1.3; if (k <= 0 || k >= 1) continue; const x = g.x - 250 + k * 520, y = g.y + 90 - Math.sin(k * Math.PI) * 285; fish(ctx, x, y, 1.15, -Math.cos(k * Math.PI) * 0.95);
        }
      },
    };
  });
  // 小风鱼：半透明，尾巴是两缕风，头朝右
  function fish(c, x, y, s, a) {
    put(c, x, y, s, a, q => {
      const w = Math.sin(CP.time * 13 + x * 0.01) * 9, L = '#23788c';
      q.beginPath(); q.moveTo(-26, 0); q.bezierCurveTo(-46, -8, -52, -34 + w, -74, -30 + w); q.bezierCurveTo(-66, -14, -62, -4, -56, 0); q.bezierCurveTo(-62, 6, -66, 18, -72, 30 + w); q.bezierCurveTo(-50, 32, -44, 10, -26, 0); q.closePath(); paint(q, '#ffe48a', L, 5);
      q.beginPath(); q.moveTo(-34, 0); q.bezierCurveTo(-10, -36, 40, -34, 50, 0); q.bezierCurveTo(40, 32, -10, 32, -34, 0); q.closePath(); paint(q, '#f3ffff', L, 5);
      q.beginPath(); q.moveTo(-6, -24); q.quadraticCurveTo(2, -46, 24, -40); q.quadraticCurveTo(18, -30, 22, -25); paint(q, '#ffe48a', L, 5);
      face(q, 20, -2, 0.62, true);
    });
  }
})();
