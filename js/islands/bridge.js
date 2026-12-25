// 积木岛：吊着积木补小桥
(function () {
  'use strict';
  const CP = window.CP, { define, lines, say, at, pilot, blob, rr, face, dots, handDrag, hop, near, clamp, dist, sfx, burst, TAU } = CP.kit;
  const R = say, T = (...a) => say('hero', ...a);

  lines({
    'bridge.hello': [...T('小桥破了洞！把积木吊过去，补好它！'), ...R('bridge', '小队长，帮我补补小桥吧！')],
    'bridge.hint': T('拖一块积木，找一样的洞洞！', '看看积木，它的家在哪里？'),
    'bridge.good': [...T('咔嗒！刚刚好！', '哇，补上啦！', '小队长，好眼力！'), ...R('bridge', '哇，真结实！', '太好啦，又补一块！')],
    'bridge.last': [...T('只剩最后一块啦！'), ...R('bridge', '还差一块，我就能过桥啦！')],
    'bridge.fixed': R('bridge', '小桥好啦！我来咯！', '咚咚咚，我要过桥啦！'),
    'bridge.end': R('bridge', '过来啦！谢谢小队长！', '哈哈，你真会修桥！'),
    'bridge.circle': T('圆滚滚的，找圆圆的洞洞！', '咕噜噜，圆圆的家在哪儿？'), 'bridge.square': T('方方的，找方方的洞洞！', '咦，方方的家在哪儿？'),
    'bridge.triangle': T('尖尖的，找尖尖的洞洞！', '小尖尖，你的家在哪儿？'), 'bridge.star': T('小星星，快快回家吧！', '星星积木想回家啦！'),
    'bridge.heart': T('爱心，找爱心洞洞！', '爱心积木想回家啦！'), 'bridge.plus': T('小十字，找十字洞洞！', '十字积木想回家啦！')
  });

  define('bridge', g => {
    const TOP = at(390, 740), HY = TOP + 67, L = at(236, 92), RIVER = at(540, 890), SNAP = [165, 135, 115][g.level];
    // 六种形状里每次挑四种，桥洞和托盘的顺序都随机
    const KINDS = CP.util.shuffle([
      { k: 'circle', color: '#ff8b7b' }, { k: 'square', color: '#6db7ee' }, { k: 'triangle', color: '#ffc94f' },
      { k: 'star', color: '#7fce8c' }, { k: 'heart', color: '#ff9f6b' }, { k: 'plus', color: '#a9a2ee' }
    ]).slice(0, 4);
    const holes = KINDS.map((d, i) => ({ d, x: at(355 + i * 190, 162 + i * 132), y: HY, full: false, glow: 0 }));
    let order = CP.util.shuffle([0, 1, 2, 3]);
    if (order.every((v, i) => v === i)) order = [1, 0, 3, 2]; // 避免正好上下对齐
    const pieces = order.map((k, i) => {
      const x = at(340 + i * 200, 225 + i % 2 * 270), y = at(630, 1035 + (i >> 1) * 150);
      return { d: KINDS[k], hole: holes[k], x, y, hx: x, hy: y, tries: 0, done: false, err: false, wob: 0, pop: 0 };
    });
    const MID = CP.W / 2, AIR = at([120, 165, 250], [250, 400, 540]); // 主角的高度：最高、平时、最低
    const heli = { x: MID, y: AIR[1], vx: 0 };
    let drag = null, ox = 0, oy = 0, placed = 0, walk = 0, stepT = 0, holdT = 0, hook = 0;

    function shape(ctx, k, R) {
      ctx.beginPath();
      if (k === 'circle') ctx.arc(0, 0, R, 0, TAU);
      else if (k === 'square') rr(ctx, -R * 0.9, -R * 0.9, R * 1.8, R * 1.8, 12);
      else if (k === 'triangle') { ctx.moveTo(0, -R); ctx.lineTo(R * 1.08, R * 0.85); ctx.lineTo(-R * 1.08, R * 0.85); ctx.closePath(); }
      else if (k === 'heart') {
        ctx.moveTo(0, R * 0.98);
        ctx.bezierCurveTo(-R * 1.5, R * 0.05, -R * 1.05, -R * 1.25, 0, -R * 0.5);
        ctx.bezierCurveTo(R * 1.05, -R * 1.25, R * 1.5, R * 0.05, 0, R * 0.98); ctx.closePath();
      } else if (k === 'plus') {
        const a = R * 0.42, b = R;
        for (const p of [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]]) ctx.lineTo(p[0], p[1]);
        ctx.closePath();
      } else {
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? R * 0.56 : R * 1.1;
          ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q);
        }
        ctx.closePath();
      }
    }
    function drawPiece(ctx, p) {
      const s = 1 + (p === drag ? 0.1 : 0) + Math.sin(p.pop * 12) * p.pop * 0.12;
      ctx.save(); ctx.translate(p.x + Math.sin(p.wob * 24) * p.wob * 10, p.y); ctx.scale(s, s);
      if (p === drag) ctx.rotate(clamp(heli.vx / 900, -0.16, 0.16));
      shape(ctx, p.d.k, 56); blob(ctx, p.d.color, 6);
      face(ctx, 0, p.d.k === 'triangle' ? 14 : 0, p.d.k === 'plus' ? 0.85 : 1, p.done || p === drag);
      ctx.restore();
    }
    const left = () => pieces.filter(p => !p.done);
    // 什么时候让正确的洞亮起来
    const tell = p => p.err || g.idle > 5 || holdT > [0, 1.5, 5][g.level];

    return {
      hello: 'bridge.hello',
      hint: () => 'bridge.hint',
      busy: () => placed >= 4,
      down(x, y) {
        drag = near(left(), x, y, 105);
        if (!drag) return;
        ox = drag.x - x; oy = drag.y - y; holdT = 0; hook = 0; sfx('hoist');
      },
      move(x, y) { if (drag) { drag.x = clamp(x + ox, 60, CP.W - 60); drag.y = clamp(y + oy, 60, CP.H - 50); } },
      up() {
        const p = drag; drag = null;
        if (!p) return;
        const d = dist(p.x, p.y, p.hole.x, p.hole.y);
        const other = near(holes.filter(h => !h.full && h !== p.hole), p.x, p.y, 130);
        // 以自己的洞为准，吸附范围大；明显放到别的洞上才提醒
        if (++p.tries > 3 || (d < SNAP && !(other && dist(p.x, p.y, other.x, other.y) < d))) { // 试了三次还没对，就自己回家
          p.done = true; p.pop = 1; p.hole.full = true; placed++;
          sfx('drop'); sfx('good'); burst(p.hole.x, p.hole.y, p.d.color, 16);
          g.say(placed === 4 ? 'bridge.fixed' : placed === 3 ? 'bridge.last' : 'bridge.good');
          if (placed < 4) g.turn();
        } else if (other) {
          p.wob = 1; p.err = true; g.miss(); sfx('oops'); g.say('bridge.' + p.d.k);
        } else sfx('whoosh');
      },
      tick(dt) {
        const f = 1 - Math.exp(-dt * 10);
        holdT = drag ? holdT + dt : 0;
        hook = drag ? Math.min(1, hook + dt * 7) : 0;
        for (const p of pieces) {
          p.wob = Math.max(0, p.wob - dt * 1.6); p.pop = Math.max(0, p.pop - dt * 1.6);
          if (p === drag) continue;
          const tx = p.done ? p.hole.x : p.hx, ty = p.done ? p.hole.y : p.hy;
          p.x += (tx - p.x) * f; p.y += (ty - p.y) * f;
        }
        // 主角在积木上方跟着飞；没有积木时停在空中等
        const gx = drag ? drag.x : MID + Math.sin(g.t * 0.8) * 40;
        const gy = drag ? clamp(drag.y - 205, AIR[0], AIR[2]) : AIR[1];
        const q = 1 - Math.exp(-dt * (drag ? 11 : 3)), x0 = heli.x;
        heli.x += (gx - heli.x) * q; heli.y += (gy - heli.y) * q;
        heli.vx += ((heli.x - x0) / Math.max(dt, 1e-3) - heli.vx) * f;
        for (const h of holes) h.glow = drag && drag.hole === h && tell(drag) ? 1 : Math.max(0, h.glow - dt * 3);
        if (placed < 4 || g.over) return;
        // 大象过桥
        walk = Math.min(1, walk + dt / 4);
        stepT -= dt;
        if (stepT <= 0) { stepT = 0.5; sfx('bump'); }
        if (walk >= 1) g.finish('bridge.end');
      },
      draw(ctx) {
        CP.art.ground(ctx, 'bridge');
        ctx.save();
        // 小河
        ctx.fillStyle = '#8fd6ee'; CP.flood(ctx, RIVER);
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (let i = 0; i < 9 * at(1, 3); i++) {
          const x = (i * 170 + g.t * 26) % 1530 - 100, y = RIVER + 26 + (i % at(3, 8)) * 58;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 22, y - 10, x + 44, y); ctx.stroke();
        }
        // 两岸
        for (const m of [0, 1]) {
          ctx.save(); if (m) { ctx.translate(CP.W, 0); ctx.scale(-1, 1); }
          rr(ctx, -540, TOP, 554 + L, 900, 34); blob(ctx, '#d9a878', 6);
          rr(ctx, -540, TOP, 554 + L, 48, 24); blob(ctx, '#8ed07c', 6);
          ctx.restore();
        }
        // 桥面
        rr(ctx, L, TOP, CP.W - L * 2, 132, 22); blob(ctx, '#e9bd84', 6);
        for (const h of holes) {
          ctx.save(); ctx.translate(h.x, h.y); shape(ctx, h.d.k, 59 + h.glow * Math.sin(g.t * 6) * 3);
          blob(ctx, h.glow > 0 ? '#fff3a8' : '#8a6248', 6); ctx.restore();
        }
        // 积木托盘
        if (placed < 4) { rr(ctx, ...at([246, 556, 788, 150], [125, 950, 470, 320]), 40); ctx.globalAlpha = 0.85; ctx.fillStyle = '#fff6e2'; ctx.fill(); ctx.globalAlpha = 1; }
        ctx.restore();
        pieces.forEach(p => { if (p !== drag) drawPiece(ctx, p); });
        const ex = at(118 + 1040 * walk, 100 + 530 * walk), moving = walk > 0 && walk < 1;
        CP.art.resident(ctx, 'bridge', ex, TOP + 10 - (moving ? Math.abs(Math.sin(g.t * 6.3)) * 12 : g.over ? hop(g.t) : 0), at(0.95, 0.85), { happy: placed > 0, wave: g.over || (!placed && g.t < 4) });
        const hy = heli.y + Math.sin(g.t * 2) * 5;
        if (drag) { // 吊绳和小夹子
          const y0 = hy + 40, x1 = heli.x + (drag.x - heli.x) * hook, y1 = y0 + (drag.y - 52 - y0) * hook;
          ctx.save(); ctx.strokeStyle = '#8a6a4f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(heli.x, y0); ctx.quadraticCurveTo(heli.x, (y0 + y1) / 2, x1, y1); ctx.stroke();
          ctx.restore(); drawPiece(ctx, drag);
          ctx.save(); ctx.beginPath(); ctx.arc(x1, y1, 13, 0, TAU); blob(ctx, '#ffb13b'); ctx.restore();
        }
        pilot(ctx, heli.x, hy, at(0.7, 0.85), { mode: 'heli', tilt: clamp(heli.vx / 900, -0.2, 0.2), happy: placed > 0 || !!drag });
        dots(ctx, placed, 4, '#6db7ee');
      },
      hand(ctx, p) {
        const q = drag || left()[0];
        if (q) handDrag(ctx, { x: q.x, y: q.y }, { x: q.hole.x, y: q.hole.y }, p);
      }
    };
  }, true);
})();
