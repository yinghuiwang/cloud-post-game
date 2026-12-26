// 探索云海：从天心岛出发，按住哪儿就往哪儿飞，飞不到头。没去过的岛盖着云被子，桨风一吹就露出来；再把它缺的好天气送过去，就会挂上小信箱
// 找到过的岛记在 save.lands：{ '格子x,格子y': [种类, 1 找到了 | 2 送到了] }。依赖 scenes/common、scenes/lands
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const { state, at, TAU, L, talk, words, ISLANDS, IDS, MISSIONS, MIDS, portrait, mates, hero, buddy, tint, text, shape, tapHand, hit, homeHit, click, readyGame } = CP.flow, { world } = CP;
  const T = words({
    roam: L('hero', '天空有多大？我们飞去看看！按住哪儿，就往哪儿飞！'),
    asleep: L('hero', '咦，这团云下面藏着什么？靠近一点，吹一吹！'),
    lack: L('hero', '它也缺一样好天气！就在旁边，去接过来吧！'),
    caught: L('hero', '接住啦！送给小岛吧！'),
    joined: L('hero', '哇，小岛热闹起来啦！挂上小信箱，我们常通信！'),
    lost: L('hero', '想回家，就点一点小房子！')
  });
  for (const q of CP.lands) q.line = L('boss', q.say);
  const DAY = ['#b4e2f6', '#d3effa'], NIGHT = ['#7fb0d8', '#9cc6e6'];
  const { PUFF } = world; // 云被子
  let e, W, H, START; // START：起飞的地方，在天心岛旁边，不挡住它
  CP.onStage(() => { W = CP.W; H = CP.H; START = at([340, 60], [0, 300]); });
  const isle = id => world.known[id] || [CP.places[id].x, CP.places[id].y]; // 近岛或任务小岛的位置
  const stage = q => (save.lands[q.key] || [])[1] || 0;
  const mark = (q, n) => { save.lands[q.key] = [q.land.id, n]; CP.persist(); };
  const sx = x => W / 2 + (x - e.cx) * e.z, sy = y => H / 2 + (y - e.cy) * e.z;
  const view = (pad = 260) => { const f = CP.frame(); return [e.cx + (f.l - W / 2) / e.z - pad, e.cy + (f.t - H / 2) / e.z - pad, e.cx + (f.r - W / 2) / e.z + pad, e.cy + (f.b - H / 2) / e.z + pad]; };
  const SCOPE = () => [W - 75, H - 75];
  const puffs = q => e.puffs[q.key] || (e.puffs[q.key] = PUFF.map(p => ({ x: p[0] * 1.5, y: p[1] * 1.5, k: 0, go: false })));
  function nearestAsleep() { // 附近还在睡觉的岛，给孩子指个方向
    let best = null, d = 1e9; for (const q of world.within(e.x - 3500, e.y - 3200, e.x + 3500, e.y + 3200)) if (!stage(q)) { const k = U.dist(q.x, q.y, e.x, e.y); if (k < d) { d = k; best = q; } } return best;
  }
  // 附近有岛缺好天气，先指给孩子去哪儿接
  const wanting = () => e.give ? null : world.within(e.x - 1100, e.y - 1000, e.x + 1100, e.y + 1000).filter(q => stage(q) === 1).sort((a, b) => U.dist(a.gx, a.gy, e.x, e.y) - U.dist(b.gx, b.gy, e.x, e.y))[0];
  // 下一步该去哪儿：送过去 > 去接 > 找新的岛
  function goal() { const c = e.carry, w = !c && wanting(); return c ? { kind: 'give', q: c.q, x: c.q.x, y: c.q.y, goods: c.kind } : w ? { kind: 'fetch', q: w, x: w.gx, y: w.gy, goods: w.need } : e.next && { kind: 'cloud', q: e.next, x: e.next.x, y: e.next.y }; }
  // 屏幕边上的小气泡：家在哪边、下一步去哪边
  function pins() {
    const out = [], f = CP.frame(), m = 74, l = f.l + m, r = f.r - m, t = Math.max(f.t + m, at(120, 130)), b = f.b - m;
    const add = (kind, x, y, q) => { const X = sx(x), Y = sy(y); if (X > f.l + 30 && X < f.r - 30 && Y > f.t + 30 && Y < f.b - 30) return; const dx = X - W / 2, dy = Y - H / 2, k = Math.min(dx ? (dx > 0 ? r - W / 2 : W / 2 - l) / Math.abs(dx) : 9, dy ? (dy > 0 ? b - H / 2 : H / 2 - t) / Math.abs(dy) : 9); out.push({ kind, wx: x, wy: y, q, x: U.clamp(W / 2 + dx * k, 60, W - 60), y: U.clamp(H / 2 + dy * k, 60, H - 60), a: Math.atan2(dy, dx) }); };
    add('home', 0, 0); const to = goal(); if (to) add(to.kind, to.x, to.y, to);
    const S = SCOPE(); for (const p of out) if (hit(p.x, p.y, ...S, 140)) p.y = S[1] - 145; if (out.length > 1 && hit(out[0].x, out[0].y, out[1].x, out[1].y, 130)) out[1].y += out[1].y > H / 2 ? -135 : 135;
    return out;
  }
  function wake(q) { mark(q, 1); e.show = { q, t: 0 }; CP.audio.sfx('good'); CP.fx.burst(sx(q.x), sy(q.y), '#ffffff', 26); talk(q.land.line); e.say = { set: T.lack, t: 3.6 }; e.next = nearestAsleep(); }
  scenes.explore = {
    airborne: true,
    enter(arg) { // arg.to：从地图上点了远处的哪座岛 [世界 x, y]，从离它不远的地方飞过去
      e = { x: START[0], y: START[1], cx: START[0] * 0.5, cy: START[1] * 0.5, vx: 0, vy: 0, z: 1, far: false, auto: null, finger: null, press: null, run: 0, k: 0, idle: 0, said: 0, t: 0, puffs: {}, carry: null, give: null, show: null, say: null, play: null, notes: 0, trail: mates().map((id, i) => ({ id, x: START[0] - 140 - i * 90, y: START[1] + 20 })), next: null, home: 0, hint: false, look: 1, land: null }; // land：点了哪座近岛，飞到跟前就降落
      const to = arg && arg.to;
      if (to) {
        const d = Math.hypot(...to), k = Math.max(0, 1 - 900 / d); if (d > 1300) { e.x = e.cx = to[0] * k; e.y = e.cy = to[1] * k; e.trail.forEach((w, i) => { w.x = e.x - 140 - i * 90; w.y = e.y + 20; }); }
        e.auto = [to[0], to[1] + 215];
      }
      e.next = nearestAsleep(); CP.audio.music('fly'); talk(T.roam);
    },
    update(dt) {
      e.t += dt; e.z = U.lerp(e.z, e.far ? 0.3 : 1, 1 - Math.exp(-dt * 5));
      let tx = 0, ty = 0;
      if (e.finger && (e.press.t += dt) > 0.16) { const dx = e.finger[0] - sx(e.x), dy = e.finger[1] - sy(e.y), d = Math.hypot(dx, dy); if (d > 45) { const v = Math.min(560, d * 2.4); tx = dx / d * v; ty = dy / d * v; e.auto = null; } }
      else if (e.auto) { const dx = e.auto[0] - e.x, dy = e.auto[1] - e.y, d = Math.hypot(dx, dy); if (d < 40) e.auto = null; else { const v = Math.min(560, d * 2 + 60); tx = dx / d * v; ty = dy / d * v; } }
      const fast = Math.hypot(tx, ty) > 400; e.run = fast ? e.run + dt : 0; const was = e.k; e.k = U.clamp(e.k + (e.run > 2.2 ? dt : -dt) * 1.6, 0, 1); if (!was && e.k) CP.audio.sfx('whoosh'); // 一直往前飞，加速装备自己扣上
      const boost = 1 + e.k * 0.8, q = 1 - Math.exp(-dt * 4); e.vx = U.lerp(e.vx, tx * boost, q); e.vy = U.lerp(e.vy, ty * boost, q); e.x += e.vx * dt; e.y += e.vy * dt;
      const near = [...Object.values(world.known), ...MIDS.map(k => [CP.places[k].x, CP.places[k].y]), ...world.within(e.x - 600, e.y - 600, e.x + 600, e.y + 600).map(q => [q.x, q.y])].sort((a, b) => U.dist(...a, e.x, e.y) - U.dist(...b, e.x, e.y))[0];
      const pull = 0.55 * U.clamp((560 - U.dist(...near, e.x, e.y)) / 260, 0, 1), c = 1 - Math.exp(-dt * 3.5); // 靠近小岛时，镜头朝它偏一点，整座岛都看得见
      e.cx = U.lerp(e.cx, U.lerp(e.x, near[0], pull), c); e.cy = U.lerp(e.cy, U.lerp(e.y, near[1], pull), c); if (Math.abs(e.vx) > 40) e.look = Math.sign(e.vx);
      e.trail.forEach((w, i) => { const f = 1 - Math.exp(-dt * 2.6); w.x = U.lerp(w.x, e.x - e.look * (130 + i * 85), f); w.y = U.lerp(w.y, e.y + (i % 2 ? 80 : -60), f); });
      if (e.land) { const job = MISSIONS[e.land]; if (U.dist(...isle(e.land), e.x, e.y) < 330) { const id = e.land; e.land = null; if (job) CP.flow.borrow(id); CP.go(job ? 'ready' : 'arrive', { id }); } else if (!e.auto) e.land = null; } // 半路改了方向就不降落了
      if (e.finger || e.auto) e.idle = 0; else e.idle += dt;
      if (e.idle > 12 && e.said < 2) { e.said++; e.idle = 6; talk(Math.hypot(e.x, e.y) > 1500 ? T.lost : T.asleep); }
      if (e.say && (e.say.t -= dt) <= 0) { talk(e.say.set); e.say = null; }
      if (e.show && (e.show.t += dt) > 1) e.show = null;
      for (const q of world.within(e.x - 900, e.y - 900, e.x + 900, e.y + 900)) {
        const s = stage(q), d = U.dist(q.x, q.y, e.x, e.y);
        if (!s && d < 700) {
          if (d < 520 && !e.hint) { e.hint = true; talk(T.asleep); }
          let left = 0; for (const p of puffs(q)) { if (!p.go && U.dist(q.x + p.x, q.y + p.y, e.x, e.y) < 350) { p.go = true; CP.audio.sfx('pop'); } if (p.go) p.k = Math.min(1, p.k + dt * 1.3); else left++; }
          if (!left) wake(q);
        } else if (s === 1) {
          if (!e.carry && !e.give && U.dist(q.gx, q.gy, e.x, e.y) < 120) { e.carry = { q, kind: q.need }; CP.audio.sfx('star'); CP.fx.burst(sx(e.x), sy(e.y + 60), '#ffe27a', 14); e.say = null; talk(T.caught); }
          else if (e.carry && e.carry.kind === q.need && d < 260) { e.auto = null; e.give = { q, t: 0, x: e.x, y: e.y + 95 }; e.carry = null; CP.audio.sfx('drop'); }
        }
      }
      if (e.give && (e.give.t += dt) > 0.8) { const g = e.give.q; e.give = null; mark(g, 2); if (++state.sinceRest >= save.rest && save.rest > 0) e.nap = 5; /* 送到一次好天气，和送一件包裹一样算一次；该休息了，看完小岛热闹起来就去 */ e.play = { key: g.key, t: 0 }; e.notes = 0; CP.audio.sfx('grow'); CP.fx.burst(sx(g.x), sy(g.y), '#ffd84d', 30); CP.fx.confetti(); talk(T.joined); }
      if (e.nap && (e.nap -= dt) <= 0) { e.nap = 0; CP.go('rest'); }
      if (e.play) { e.play.t += dt; if (e.notes < 5 && e.play.t > e.notes * 0.2) { const h = e.play.key.length + [...e.play.key].reduce((n, k) => n + k.charCodeAt(0), 0); CP.audio.note((h + e.notes * (h % 3 + 2)) % 8); e.notes++; } if (e.play.t > 1.6) e.play = null; }
    },
    draw(ctx) {
      CP.backdrop(ctx, 'explore', (g, f) => { const s = g.createLinearGradient(0, f.t, 0, f.b); s.addColorStop(0, '#6fc3ee'); s.addColorStop(0.6, '#a6e0f5'); s.addColorStop(1, '#dcf4fb'); g.fillStyle = s; g.fillRect(f.l, f.t, f.w, f.h); });
      const f = CP.frame(), high = U.clamp((-e.cy - 2500) / 6000, 0, 0.62); if (high) { ctx.fillStyle = `rgba(38,40,110,${high})`; ctx.fillRect(f.l, f.t, f.w, f.h); } // 越往上，越像夜空
      for (const [k, size, step, a] of [[0.25, 0.5, 430, 0], [0.55, 0.85, 620, 1]]) { // 远近两层云
        const px = e.cx * k * e.z, py = e.cy * k * e.z; 
        for (let i = Math.floor((px + f.l - 200) / step); i <= (px + f.r + 200) / step; i++) for (let j = Math.floor((py + f.t - 150) / step); j <= (py + f.b + 150) / step; j++) { const h = world.hash(i, j, step); if (h < 0.6) CP.art.cloud(ctx, i * step + h * 300 - px, j * step + (h * 7 % 1) * 260 - py, size * (0.7 + h * 0.6), { soft: high > 0.2 ? NIGHT[a] : DAY[a] }); }
      }
      const zoom = e.z, box = view();
      ctx.save(); ctx.translate(W / 2 - e.cx * zoom, H / 2 - e.cy * zoom); ctx.scale(zoom, zoom);
      for (const id in world.known) {
        const [x, y] = world.known[id]; if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) continue;
        if (id === 'home') CP.homeland(ctx, x, y, 1.7); else CP.art.island(ctx, id, x, y, 1.45, { done: !!save.stickers[id], level: Math.min(3, save.stickers[id] || 0) });
        const big = 1 / Math.max(zoom, 0.45); text(ctx, id === 'home' ? '天心岛' : ISLANDS[id].name, x, y + 150 + (big - 1) * 26, 34 * big);
      }
      for (const id of MIDS) { // 任务发生的小岛，点一下飞过去就开始
        const [x, y] = isle(id), m = MISSIONS[id]; if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) continue;
        const big = 1 / Math.max(zoom, 0.45); world.site(ctx, id, x, y, 1.15); if (m.by) portrait(ctx, m.by, x + 118, y + 26, 30 * big, { happy: true }); text(ctx, m.name, x, y + 124 + (big - 1) * 26, 30 * big, '#fff', m.color);
      }
      for (const q of world.within(...box)) {
        if (q.x < box[0] || q.x > box[2] || q.y < box[1] || q.y > box[3]) continue;
        const s = stage(q), pl = e.play && e.play.key === q.key ? U.clamp(1 - e.play.t / 1.6, 0, 1) : 0;
        if (!s) { // 睡着的岛：底下透出一点点影子
          const list = puffs(q); const dim = 1 - list.reduce((n, p) => n + p.k, 0) / 7; world.glow(ctx, q.x, q.y, 1.35, dim); if (list.some(p => p.go)) { ctx.save(); ctx.globalAlpha = list.reduce((n, p) => n + p.k, 0) / 7; world.drawLand(ctx, q.land, q.x, q.y, 1.4, 1); ctx.restore(); }
          [0, 1, 2, 3, 4, 6, 5].forEach(i => { const p = list[i]; if (p.k >= 1) return; /* 有小脸的那朵最后画 */ const g = p.k * 260, d = Math.hypot(p.x, p.y) || 1; ctx.save(); ctx.globalAlpha = 1 - p.k; CP.art.cloud(ctx, q.x + p.x + p.x / d * g, q.y + p.y + p.y / d * g + Math.sin(CP.time * 1.4 + i) * 5, 1.12, { face: i === 5 }); ctx.restore(); });
          world.sparkle(ctx, q.x, q.y, 1.35, dim); continue;
        }
        const pop = e.show && e.show.q === q ? 1 + Math.sin(e.show.t * Math.PI) * 0.12 : 1; world.drawLand(ctx, q.land, q.x, q.y, 1.4 * pop, s, { play: pl, col: '#ff8a5c' });
        const big = 1 / Math.max(zoom, 0.45); text(ctx, q.land.name, q.x, q.y + 142 + (big - 1) * 26, 32 * big);
        if (s === 1 && !(e.give && e.give.q === q)) { const bx = q.x - 150, by = q.y - 130; ctx.globalAlpha = 0.92; for (const [x, y, r] of [[bx, by, 48], [bx + 44, by + 46, 11], [bx + 62, by + 62, 6]]) shape(ctx, '#fff', 0, () => ctx.arc(x, y, r, 0, TAU)); ctx.globalAlpha = 0.28; CP.art.goods(ctx, q.need, bx, by, 34); ctx.globalAlpha = 1;
          if (!e.carry || e.carry.q !== q) { const y = q.gy + Math.sin(CP.time * 2) * 12, r = 62 + Math.sin(CP.time * 4) * 4; shape(ctx, 'rgba(255,255,255,.5)', 0, () => ctx.arc(q.gx, y, r, 0, TAU)); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.stroke(); CP.art.goods(ctx, q.need, q.gx, y, 42); } }
      }
      const tilt = U.clamp(e.vx / 3200, -0.2, 0.2), hs = 0.72 / Math.max(zoom, 0.5); // 看远处时画大一点，才认得出自己
      const flip = (x, y, draw) => { ctx.save(); ctx.translate(x, y + Math.sin(CP.time * 2.2 + x * 0.001) * 6); ctx.scale(e.look, 1); draw(); ctx.restore(); };
      e.trail.forEach(w => flip(w.x, w.y, () => buddy(ctx, w.id, 0, 0, hs * 0.55, { mode: 'heli', happy: true, tilt: tilt * e.look })));
      flip(e.x, e.y, () => hero(ctx, 0, 0, hs, { mode: 'heli', happy: true, tilt: tilt * e.look, boost: e.k, power: e.k }));
      if (e.carry) { ctx.strokeStyle = '#8a6a4f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(e.x, e.y + 50); ctx.lineTo(e.x - e.vx * 0.03, e.y + 90); ctx.stroke(); CP.art.goods(ctx, e.carry.kind, e.x - e.vx * 0.03, e.y + 124, 38); }
      if (e.give) { const k = U.ease(e.give.t / 0.8), g = e.give; CP.art.goods(ctx, g.q.need, U.lerp(g.x, g.q.x, k), U.lerp(g.y, g.q.y - 60, k) - Math.sin(k * Math.PI) * 90, 38 + k * 14); }
      ctx.restore();
      const ps = pins();
      for (const p of ps) { // 边上的气泡，尖角指着方向
        world.pin(ctx, p.x, p.y, p.a, () => { if (p.kind === 'home') CP.homeland(ctx, 0, 14, 0.36); else if (p.q.goods) CP.art.goods(ctx, p.q.goods, 0, 0, 32); else CP.art.cloud(ctx, 0, 4, 0.52, { face: true }); });
      }
      const [ax, ay] = SCOPE(); // 望远镜：看得更远
      shape(ctx, '#fff', 0, () => ctx.arc(ax, ay, 54, 0, TAU)); shape(ctx, e.far ? '#ffb63b' : '#5aa9ee', 0, () => ctx.arc(ax, ay, 46, 0, TAU));
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(-0.5); ctx.lineJoin = 'round'; ctx.fillStyle = '#fff'; for (const [x, y, w, h] of [[-28, -8, 20, 16], [-8, -11, 18, 22], [10, -15, 18, 30]]) { CP.kit.rr(ctx, x, y, w, h, 5); ctx.fill(); } ctx.restore();
      CP.art.icon(ctx, 'home', W - 65, 62, 42);
      if (e.idle > 4) { const p = ps.find(p => p.kind !== 'home'); if (p) tapHand(ctx, p.x + 12, p.y + 14); else { const to = goal(); if (to) tapHand(ctx, sx(to.x), sy(to.y)); } }
    },
    down(x, y) {
      e.idle = 0; e.land = null; if (homeHit(x, y)) return click('map');
      if (hit(x, y, ...SCOPE(), 66)) { e.far = !e.far; CP.audio.sfx('click'); return; }
      if (e.give || e.play) return; // 先看小岛热闹起来
      const p = pins().find(p => hit(x, y, p.x, p.y, 72)); if (p) { e.auto = p.kind === 'home' ? [...START] : [p.wx, p.wy + (p.kind === 'fetch' ? 0 : 215)]; CP.audio.sfx('pop'); return; }
      e.finger = [x, y]; e.press = { x, y, t: 0, far: false };
    },
    move(x, y) { if (!e.finger) return; e.finger = [x, y]; if (U.dist(x, y, e.press.x, e.press.y) > 30) e.press.far = true; },
    up(x, y) {
      const p = e.press, tap = e.finger && p && p.t < 0.3 && !p.far; e.finger = null; if (!tap) return;
      const wx = e.cx + (x - W / 2) / e.z, wy = e.cy + (y - H / 2) / e.z, r = 175 / Math.max(e.z, 0.6);
      if (U.dist(wx, wy, 0, 0) < r && Math.hypot(e.x, e.y) > 400) { e.auto = [...START]; CP.audio.sfx('pop'); return; }
      const id = [...IDS, ...MIDS].filter(k => U.dist(wx, wy, ...isle(k)) < r).sort((a, b) => U.dist(wx, wy, ...isle(a)) - U.dist(wx, wy, ...isle(b)))[0]; if (id) { CP.audio.sfx('pop'); CP.fx.burst(x, y); readyGame(id); e.land = id; e.auto = [isle(id)[0], isle(id)[1] + 215]; return; } // 先飞到跟前再降落，已经在旁边就马上降落（见 update）
      const q = world.within(wx - 900, wy - 900, wx + 900, wy + 900).find(q => U.dist(wx, wy, q.x, q.y) < r);
      if (q && stage(q) === 2) { e.play = { key: q.key, t: 0 }; e.notes = 0; CP.fx.burst(x, y, tint()); } else CP.audio.sfx('pop');
      if (!q || stage(q) < 2 || U.dist(q.x, q.y, e.x, e.y) > 700) e.auto = [wx, wy]; // 点一下，就自己飞过去
    },
    cancel() { if (e) e.finger = null; },
    guide() { const p = pins().find(p => p.kind !== 'home'), to = goal(); return p ? [p.x, p.y] : to && [sx(to.x), sy(to.y)]; }, // 检查工具用：下一步该点哪儿
    flip() { if (e) e.finger = null; }
  };
})();
