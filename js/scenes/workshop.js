// 叮当工厂：飞机停在转台上，孩子围着它动手。左边（竖版在中间）的大圆按钮换区，每个区上面一排小签换类别：
//   涂装台 paint：副色、花纹、贴花、拖尾     改装台 parts：帽子、灯、背上、起落架     形态台 form：飞行器 / 机器人的样子、各种形态
// 加一个区：在 ZONES 里加一项 { id, icon(ctx), tabs: [{ id, icon(ctx), items() }] }；只有一类时写 items() 不写 tabs。最多 4 个区、每个区 4 张小签
// 格子：{ on 选中了吗, locked 没得到, draw(ctx, x, y), tap() }。一页 12 格（没有小签的区 16 格），放不下时最后一格是“下一页”
// 花纹、零件、贴花都是登记来的（js/patterns、js/parts、js/decals），这里不写死；从哪儿得到，画在没得到的格子右下角
// 每位主角各有一套打扮，存在 save.looks[主角]，引擎自己取（heroes.js 的 outfit）。依赖 scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const { state, at, TAU, L, talk, words, IDS, ISLANDS, trailMax, look, tint, hero, text, disc, shape, poly, medal, drawTrail, tapHand, hit, click } = CP.flow, H = CP.hero;

  const T = words({
    paint: L('hero', '帮我打扮打扮吧！点我，我还会变身哦！'),
    pretty: L('hero', '哇，我好喜欢这个！', '嘿嘿，我是不是很神气？', '换上新的，我觉得能飞得更高！'),
    hatLocked: L('hero', '送完这座岛的包裹，就能戴这顶帽子啦！'),
    trailLocked: L('hero', '再接一些星星，就能用这个啦！'),
    locked: L('hero', '这个还没有拿到。看旁边的小图案，去那里就能得到它！'),
  });
  const BLADES = ['', '#ff7f5c', '#ffe04f', '#6bb8ff', '#a9dd5b', '#ffffff']; // 桨叶颜色，'' 为原色
  const HATS = ['', ...IDS];
  const ws = { t: 9, robot: false, zone: 'paint', tab: {}, page: 0, idle: 0, said: false, cells: [] }; // tab：每个区停在哪张小签
  let W, STAND, TABS, TITLE; // STAND：转台上的主角 [x, y, 大小]；TABS：第 i 个分区按钮的位置；TITLE：招牌
  CP.onStage(() => {
    W = CP.W;
    STAND = at([430, 380, 1.3], [360, 350, 1.2]); TITLE = at([430, 52, 46], [400, 52, 42]);
    TABS = i => at([92, 240 + i * 150], [W / 2 + (i - (ZONES.length - 1) / 2) * 190, 625]);
  });
  const REST = 360; // 在工厂里累计这么多秒，算玩了一局，出门时该休息就去休息
  const cellAt = i => at([765 + (i % 4) * 130, 165 + Math.floor(i / 4) * 135], [112 + (i % 4) * 165, 775 + Math.floor(i / 4) * 132]);
  const stage = () => [STAND[0], STAND[1] - 135]; // 换上东西时冒星星的地方
  const mine = () => save.looks[save.hero] || (save.looks[save.hero] = {}); // 这位主角的那一套；帽子、颜色、拖尾另在存档顶层有一份
  function wear(k, v) { save[k] = v; done(); }
  function done() { CP.persist(); H.warm(save.hero); CP.audio.sfx('good'); CP.fx.burst(...stage(), tint(), 24); talk(T.pretty); }
  function fit(k, v) { mine()[k] = v; if (ws.robot) morph(false, true); done(); } // 花纹、贴花：变成机器人时看不到零件和贴花，先变回来
  function plug(slot, id) { const m = mine(); m.parts = { ...m.parts, [slot]: id }; if (ws.robot) morph(false, true); done(); }
  const nope = () => { CP.audio.sfx('pop'); talk(T.locked); };
  // 没得到的东西从哪儿来：右下角画那座岛的贴纸或那个任务的奖章
  function source(ctx, from, x, y) { if (ISLANDS[from.id]) CP.art.sticker(ctx, from.id, x + 34, y + 32, 24, {}); else medal(ctx, from.id, x + 34, y + 26, 24); }
  function morph(robot, quiet) { if (ws.robot === robot || ws.t < 1.9) return; ws.robot = robot; ws.t = 0; CP.audio.sfx('transform'); if (!quiet) talk(CP.flow.T.morph); }

  // ───────── 涂装台 ─────────
  function bladeCell(c) {
    return { on: c === save.paint, tap: () => wear('paint', c), draw(ctx, x, y) {
      const h = look(save.hero); ctx.save(); ctx.translate(x, y); ctx.lineJoin = ctx.lineCap = 'round';
      if (h.rotor.length) { // 有旋翼的：小桨叶慢慢转
        ctx.rotate(CP.time * (this.on ? 1.6 : 0.4) + x);
        for (let j = 0; j < 3; j++) { ctx.rotate(TAU / 3); shape(ctx, c || h.blade, 4, poly(ctx, [6, -7], [43, -12], [43, 9], [6, 5])); if (!c) shape(ctx, h.tip, 0, poly(ctx, [33, -9], [41, -10], [41, 7], [33, 6.5])); }
        shape(ctx, '#ffffff', 4, () => ctx.arc(0, 0, 9, 0, TAU));
      } else { // 没有旋翼的机型：颜色涂在机身的彩条上，画一道彩条；原色是一道空心的
        ctx.rotate(-0.25); ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.strokeStyle = CP.flow.INK; ctx.lineWidth = 26; ctx.stroke(); ctx.strokeStyle = c || '#ffffff'; ctx.lineWidth = 17; ctx.stroke();
        if (!c) { ctx.strokeStyle = h.tip; ctx.lineWidth = 5; ctx.setLineDash([2, 12]); ctx.stroke(); ctx.setLineDash([]); }
      }
      ctx.restore();
    } };
  }
  function patCell(id) {
    const p = H.patterns[id], locked = !!p && !H.has(p), h = look(save.hero), base = h.part.main;
    return { on: (mine().pat || '') === id && !locked, locked, fill: locked ? '#dfe5ea' : base, tap: () => locked ? nope() : fit('pat', id), draw(ctx, x, y) {
      if (!p) return;
      H.icon(ctx, p, x, y, { color: locked ? '#8f9aa8' : save.paint || (h.color === base ? '#ffffff' : h.color) });
      if (locked) source(ctx, p.from, x, y);
    } };
  }
  function decalCell(id) {
    const d = H.decals[id], locked = !!d && !H.has(d);
    return { on: (mine().decal || '') === id && !locked, locked, fill: locked ? '#dfe5ea' : 0, tap: () => locked ? nope() : fit('decal', id), draw(ctx, x, y) {
      if (!d) return bare(ctx, x, y);
      ctx.save(); ctx.translate(x, y); if (locked) ctx.globalAlpha = 0.3; d.draw(ctx, 42); ctx.restore();
    } };
  }
  function trailCell(i) {
    const locked = i >= trailMax();
    return { on: !locked && save.trail === i + 1, locked, fill: locked ? '#c9d3d8' : '#8fd6ee', tap: () => locked ? (CP.audio.sfx('pop'), talk(T.trailLocked)) : wear('trail', save.trail === i + 1 ? 0 : i + 1), draw(ctx, x, y) {
      if (locked) return CP.art.star(ctx, x, y, 24, { color: '#eef2f4' });
      drawTrail(ctx, i + 1, Array.from({ length: 16 }, (_, j) => ({ x: x - 32 + j * 4.2, y, n: j * 0.5 })));
    } };
  }
  // ───────── 改装台 ─────────
  function bare(ctx, x, y) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, 53, 0, TAU); ctx.clip(); hero(ctx, x, y + 4, 0.2, { hat: '', parts: {}, decal: '', happy: true }); ctx.restore(); } // 第一格永远是原装：什么都不加的样子
  function hatCell(id) {
    const locked = !!id && !save.stickers[id];
    return { on: save.hat === id, locked, tap: () => locked ? (CP.audio.sfx('pop'), talk(T.hatLocked)) : wear('hat', id), draw(ctx, x, y) {
      if (locked) return CP.art.sticker(ctx, id, x, y, 50, { locked: true });
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, 53, 0, TAU); ctx.clip(); hero(ctx, x, y + 74, 0.7, { morph: 1, hat: id }); ctx.restore(); // 只露出头顶，帽子看得更清楚
    } };
  }
  function partCell(slot, id) {
    const d = H.parts[id], locked = !!d && !H.has(d), now = (mine().parts || {})[slot] || '';
    return { on: now === id && !locked, locked, fill: locked ? '#dfe5ea' : 0, tap: () => locked ? nope() : plug(slot, id), draw(ctx, x, y) {
      if (!d) return bare(ctx, x, y);
      H.icon(ctx, d, x, y, { dim: locked, still: !this.on, h: look(save.hero) }); // 装着的那件才动
      if (locked) source(ctx, d.from, x, y);
    } };
  }
  const slotItems = slot => () => H.mount(look(save.hero), slot) ? ['', ...Object.keys(H.parts).filter(k => H.parts[k].slot === slot)].map(id => partCell(slot, id)) : [];
  // ───────── 形态台 ─────────
  function viewCell(robot) { // 看飞行器的样子、机器人的样子
    return { on: ws.robot === robot, tap: () => morph(robot), draw(ctx, x, y) {
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, 53, 0, TAU); ctx.clip(); hero(ctx, x, y + (robot ? 12 : 4), robot ? 0.3 : 0.2, { morph: robot ? 1 : 0, happy: true }); ctx.restore();
    } };
  }
  function formCell(f) {
    const id = save.hero, on = (save.form[id] || 'base') === f;
    return { on, name: H.look(id, f).sup || '', tap() {
      if (on) return CP.audio.sfx('pop');
      if (f === 'base') delete save.form[id]; else save.form[id] = f;
      CP.persist(); H.warm(id); CP.audio.sfx('transform'); CP.fx.burst(...stage(), look(id).color, 26); if (CP.flow.T.superGo) talk(CP.flow.T.superGo, id);
    }, draw(ctx, x, y) { H.portrait(ctx, id, x, y, 50, { happy: true, form: f }); } };
  }
  // ───────── 小图标 ─────────
  const line = (ctx, c, w, f) => { ctx.beginPath(); f(); ctx.strokeStyle = CP.flow.INK; ctx.lineWidth = w + 7; ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
  const ICON = {
    brush(ctx) { ctx.save(); ctx.rotate(-0.7); line(ctx, '#e6b06a', 8, () => { ctx.moveTo(-30, 0); ctx.lineTo(6, 0); }); shape(ctx, tint(), 4, () => { ctx.moveTo(6, -13); ctx.quadraticCurveTo(40, -16, 40, 0); ctx.quadraticCurveTo(40, 16, 6, 13); ctx.closePath(); }); ctx.restore(); },
    wrench(ctx) { ctx.save(); ctx.rotate(0.75); line(ctx, '#c8d2de', 12, () => { ctx.moveTo(0, -14); ctx.lineTo(0, 34); }); shape(ctx, '#c8d2de', 4, () => { ctx.arc(0, -24, 19, -0.9, Math.PI + 0.9); ctx.lineTo(-7, -22); ctx.lineTo(7, -22); ctx.closePath(); }); ctx.restore(); },
    turn(ctx) { H.portrait(ctx, save.hero, -4, 2, 34, { happy: true }); ctx.strokeStyle = '#ff9f43'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 44, -1.9, -0.5); ctx.stroke(); shape(ctx, '#ff9f43', 0, poly(ctx, [44, -26], [30, -14], [48, -8])); },
    color(ctx) { [['#ff7f5c', -13, -9], ['#ffe04f', 13, -9], ['#6bb8ff', 0, 13]].forEach(([c, x, y]) => shape(ctx, c, 3.5, () => ctx.arc(x, y, 15, 0, TAU))); },
    pattern(ctx) { shape(ctx, '#ffffff', 4, () => ctx.arc(0, 0, 28, 0, TAU)); for (const [x, y] of [[-11, -9], [10, -11], [-1, 11], [15, 9], [-16, 9]]) shape(ctx, '#ff9447', 0, () => ctx.arc(x, y, 5.5, 0, TAU)); },
    decal(ctx) { shape(ctx, '#ffffff', 4, () => ctx.arc(0, 0, 28, 0, TAU)); CP.art.star(ctx, 0, 1, 19, { glow: false }); },
    trail(ctx) { drawTrail(ctx, 1, Array.from({ length: 14 }, (_, j) => ({ x: -28 + j * 4.2, y: Math.sin(j / 3) * 6, n: j * 0.5 }))); },
    hat(ctx) { ctx.save(); ctx.translate(0, 16); ctx.scale(0.8, 0.8); CP.art.hat(ctx, IDS[0]); ctx.restore(); },
    light(ctx) { ctx.save(); ctx.globalAlpha = 0.35; shape(ctx, '#ffd84d', 0, () => ctx.arc(0, -4, 30, 0, TAU)); ctx.restore(); shape(ctx, '#fff3a8', 4, () => { ctx.arc(0, -6, 17, Math.PI * 0.75, Math.PI * 0.25); ctx.lineTo(8, 16); ctx.lineTo(-8, 16); ctx.closePath(); }); shape(ctx, '#c8d2de', 4, () => ctx.rect(-8, 16, 16, 9)); },
    back(ctx) { line(ctx, '#c8d2de', 5, () => { ctx.moveTo(-14, 28); ctx.lineTo(-14, -26); }); shape(ctx, '#ff7f5c', 4, poly(ctx, [-12, -26], [24, -14], [-12, 0])); },
    land(ctx) { line(ctx, '#c8d2de', 6, () => { ctx.moveTo(0, -28); ctx.lineTo(0, 4); }); shape(ctx, '#3d4a63', 4, () => ctx.arc(0, 8, 19, 0, TAU)); shape(ctx, '#c8d2de', 0, () => ctx.arc(0, 8, 8, 0, TAU)); },
  };
  const ZONES = [
    { id: 'paint', icon: ICON.brush, tabs: [
      { id: 'color', icon: ICON.color, items: () => BLADES.map(bladeCell) },
      { id: 'pattern', icon: ICON.pattern, items: () => ['', ...Object.keys(H.patterns)].map(patCell) },
      { id: 'decal', icon: ICON.decal, items: () => look(save.hero).decal ? ['', ...Object.keys(H.decals)].map(decalCell) : [] },
      { id: 'trail', icon: ICON.trail, items: () => [0, 1, 2, 3].map(trailCell) }] },
    { id: 'parts', icon: ICON.wrench, tabs: [
      { id: 'hat', icon: ICON.hat, items: () => HATS.map(hatCell) },
      ...H.slots.map(slot => ({ id: slot, icon: ICON[slot], items: slotItems(slot) }))] },
    { id: 'form', icon: ICON.turn, items: () => [viewCell(false), viewCell(true), ...(H.forms(save.hero).length > 1 ? [null, null, ...H.forms(save.hero).map(formCell)] : [])] }, // null 是空格，形态另起一行
  ];
  // 现在这个区的小签（这位主角用不上的不出现）、这张小签的格子、翻到的这一页
  const zone = () => ZONES.find(z => z.id === ws.zone);
  const tabs = z => (z.tabs || []).filter(t => t.items().length);
  const tab = z => { const ts = tabs(z); return ts.find(t => t.id === ws.tab[z.id]) || ts[0]; };
  function cells() {
    const z = zone(), t = tab(z), all = (t || z).items(), row = t ? 4 : 0, room = 16 - row; // row：小签占掉的第一排
    let list = all;
    if (all.length > room) { const n = Math.ceil(all.length / (room - 1)); ws.page %= n; list = all.slice(ws.page * (room - 1), (ws.page + 1) * (room - 1)); while (list.length < room - 1) list.push(null);
      list.push({ more: true, tap() { ws.page++; CP.audio.sfx('click'); }, draw(ctx, x, y) { shape(ctx, '#ff9f43', 4, poly(ctx, [x - 14, y - 22], [x + 20, y], [x - 14, y + 22])); } }); } // 最后一格：下一页，翻到头回到第一页
    else ws.page = 0;
    return (ws.cells = [...Array(row).fill(null), ...list]);
  }

  // 屋子：暖色的墙、圆窗、木地板、工具板和转台。只画一次
  function room(g, f) {
    g.lineJoin = g.lineCap = 'round';
    const floor = at(500, 465), [sx, sy] = STAND;
    let s = g.createLinearGradient(0, f.t, 0, floor); s.addColorStop(0, '#ffe2a8'); s.addColorStop(1, '#fff3d9'); g.fillStyle = s; g.fillRect(f.l, f.t, f.w, floor - f.t);
    g.strokeStyle = '#f5d193'; g.lineWidth = 3; for (let x = Math.floor(f.l / 90) * 90; x < f.r; x += 90) { g.beginPath(); g.moveTo(x, f.t); g.lineTo(x, floor); g.stroke(); } // 墙板
    s = g.createLinearGradient(0, floor, 0, f.b); s.addColorStop(0, '#e9b877'); s.addColorStop(1, '#d59c5c'); g.fillStyle = s; g.fillRect(f.l, floor, f.w, f.b - floor);
    g.strokeStyle = '#c98a4a'; g.lineWidth = 3; for (let y = floor + 46; y < f.b; y += 58) { g.beginPath(); g.moveTo(f.l, y); g.lineTo(f.r, y); g.stroke(); }
    g.fillStyle = '#b97a3f'; g.fillRect(f.l, floor - 5, f.w, 10);
    // 圆窗，外面是天
    const wx = sx, wy = sy - at(100, 95), r = at(172, 165);
    g.save(); g.beginPath(); g.arc(wx, wy, r, 0, TAU); g.clip(); s = g.createLinearGradient(0, wy - r, 0, wy + r); s.addColorStop(0, '#7fd0f5'); s.addColorStop(1, '#e2f7ff'); g.fillStyle = s; g.fillRect(wx - r, wy - r, r * 2, r * 2);
    CP.art.cloud(g, wx - r * 0.45, wy - r * 0.35, 0.6, {}); CP.art.cloud(g, wx + r * 0.5, wy + r * 0.1, 0.45, {}); g.restore();
    g.beginPath(); g.arc(wx, wy, r, 0, TAU); g.strokeStyle = '#e07f3c'; g.lineWidth = 22; g.stroke(); g.strokeStyle = '#ffb469'; g.lineWidth = 11; g.stroke();
    // 转台
    const ty = sy + 120 * STAND[2];
    for (const [dy, c] of [[16, '#8a96a8'], [0, '#c8d2de']]) { g.beginPath(); g.ellipse(sx, ty + dy, 250 * STAND[2] / 1.3, 46, 0, 0, TAU); g.fillStyle = c; g.fill(); g.strokeStyle = CP.flow.INK; g.lineWidth = 5; g.stroke(); }
    g.beginPath(); g.ellipse(sx, ty, 200 * STAND[2] / 1.3, 34, 0, 0, TAU); g.strokeStyle = '#ffd35c'; g.lineWidth = 8; g.setLineDash([30, 22]); g.stroke(); g.setLineDash([]);
  }
  scenes.workshop = {
    enter(p) { Object.assign(ws, { t: 9, robot: false, zone: p && ZONES.some(z => z.id === p.zone) ? p.zone : 'paint', tab: p && p.tab ? { [p.zone]: p.tab } : {}, page: p && p.page || 0, idle: 0, said: false }); cells(); talk(T.paint); },
    update(dt) { ws.t += dt; ws.idle += dt; state.shop = (state.shop || 0) + dt; if (ws.idle > 9 && !ws.said) { ws.said = true; talk(T.paint); } }, // 停 5 秒出小手，9 秒再说一句
    draw(ctx) {
      CP.backdrop(ctx, 'workshop' + CP.tall, room);
      const k = U.clamp(ws.t / 1.8, 0, 1), [hx, hy, hs] = STAND, y = hy + Math.sin(CP.time * 2) * 8;
      if (save.trail) drawTrail(ctx, Math.min(save.trail, trailMax()), Array.from({ length: 60 }, (_, i) => ({ x: hx - at(330, 300) + i * 4, y: y + Math.sin(i / 9 + CP.time * 3) * 18, n: i * 0.3 + CP.time * 2 })));
      hero(ctx, hx, y, hs, { morph: ws.robot ? k : 1 - k, happy: true });
      text(ctx, '叮当工厂', TITLE[0], TITLE[1], TITLE[2], '#fff', '#c9703a');
      ZONES.forEach((z, i) => { const [x, ty] = TABS(i), on = z.id === ws.zone; disc(ctx, x, ty, on ? 64 : 58, on ? '#fff0b3' : '#fffaf0', on); ctx.save(); ctx.translate(x, ty); z.icon(ctx); ctx.restore(); });
      const z = zone(), now = tab(z);
      tabs(z).forEach((t, i) => { const [x, ty] = cellAt(i), on = t === now; disc(ctx, x, ty, on ? 58 : 52, on ? '#bfe6ff' : '#e9f5ff', on); ctx.save(); ctx.translate(x, ty); ctx.lineJoin = ctx.lineCap = 'round'; t.icon(ctx); ctx.restore(); });
      cells().forEach((c, i) => {
        if (!c) return; const [x, cy] = cellAt(i);
        if (!c.locked || c.fill) disc(ctx, x, cy, c.on ? 60 : 55, c.fill || (c.on ? '#fff0b3' : '#fffaf0'), c.on);
        c.draw(ctx, x, cy); if (c.name) text(ctx, c.name, x, cy + 76, 22, '#fff', '#c9703a');
      });
      CP.art.icon(ctx, 'back', 75, 75, 48);
      if (ws.idle > 5) { const i = ws.cells.findIndex(c => c && !c.on && !c.locked && !c.more); if (i >= 0) { const [x, cy] = cellAt(i); tapHand(ctx, x + 22, cy + 24); } else tapHand(ctx, hx + 40, hy + 30); } // 指一个还没换上、已经得到的格子
    },
    down(x, y) {
      ws.idle = 0;
      if (hit(x, y, 75, 75, 66)) { // 在工厂里待够了时间，算玩了一局；该休息了就先去休息
        if (state.shop >= REST) { state.shop = 0; state.sinceRest++; }
        return save.rest > 0 && state.sinceRest >= save.rest ? (CP.audio.sfx('click'), CP.go('rest')) : click('map');
      }
      const zi = ZONES.findIndex((_, i) => hit(x, y, ...TABS(i), 70));
      if (zi >= 0) { if (ZONES[zi].id !== ws.zone) { ws.zone = ZONES[zi].id; ws.page = 0; CP.audio.sfx('click'); CP.fx.burst(...TABS(zi), tint(), 10); } return; }
      const z = zone(), ti = tabs(z).findIndex((_, i) => hit(x, y, ...cellAt(i), 62));
      if (ti >= 0) { const t = tabs(z)[ti]; if (t !== tab(z)) { ws.tab[z.id] = t.id; ws.page = 0; CP.audio.sfx('click'); CP.fx.burst(...cellAt(ti), '#8fd6ee', 8); } return; }
      const c = cells().find((c, i) => c && hit(x, y, ...cellAt(i), 64));
      if (c) return c.tap();
      if (hit(x, y, STAND[0], STAND[1], 210)) return morph(!ws.robot);
      CP.audio.sfx('pop'); CP.fx.burst(x, y); // 点空的地方也有回应
    },
    // 检查工具用：有哪些区、每个区有哪些小签；现在屏幕上能点的东西各在哪儿
    zones: () => ZONES.map(z => z.id), tabs: id => tabs(ZONES.find(z => z.id === id)).map(t => t.id),
    probe: () => ({ zones: ZONES.map((_, i) => TABS(i)), tabs: tabs(zone()).map((_, i) => cellAt(i)), cells: cells().map((c, i) => c && [...cellAt(i), !!c.locked, !!c.more]).filter(Boolean) }),
  };
})();
