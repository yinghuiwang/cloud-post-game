// 叮当工厂：飞机停在转台上，孩子围着它动手。左边（竖版在中间）的大圆按钮换区，每个区上面一排小签换类别：
//   涂装台 paint：副色、花纹、贴花（能自己画）、帽子     改装台 parts：桨叶（固定翼是机翼）、灯、背上、起落架，都是这位主角专属的
//   形态台 form：样子和各种形态、拆开看看              飞行台 fly：试飞和拍照（相册）、拖尾、喇叭声
// 加一个区：在 ZONES 里加一项 { id, icon(ctx), tabs: [{ id, icon(ctx), items() }] }；只有一类时写 items() 不写 tabs。最多 4 个区、每个区 4 张小签
// 格子：{ on 选中了吗, locked 没得到, draw(ctx, x, y), tap() }。一页 12 格（没有小签的区 16 格），放不下时最后一格是“下一页”
// 花纹、零件、贴花都是登记来的（js/patterns、js/parts、js/decals），这里不写死；从哪儿得到，画在没得到的格子右下角
// 每位主角各有一套打扮，存在 save.looks[主角]，引擎自己取（heroes.js 的 outfit）。依赖 scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const { state, at, TAU, L, talk, words, IDS, ISLANDS, MISSIONS, MIDS, setHero, trailMax, look, tint, hero, text, disc, shape, poly, medal, drawTrail, tapHand, hit, click } = CP.flow, H = CP.hero;

  const T = words({
    paint: L('hero', '帮我打扮打扮吧！点我，我还会变身哦！'),
    pretty: L('hero', '哇，我好喜欢这个！', '嘿嘿，我是不是很神气？', '换上新的，我觉得能飞得更高！'),
    trailLocked: L('hero', '再接一些星星，就能用这个啦！'),
  });
  const BLADES = ['', '#ff7f5c', '#ffe04f', '#6bb8ff', '#a9dd5b', '#ffffff']; // 桨叶颜色，'' 为原色
  const HATS = ['', ...IDS];
  const ws = { t: 9, robot: false, zone: 'paint', tab: {}, page: 0, idle: 0, said: false, cells: [], apart: 0, pulse: '', pulseT: 0, flash: 0, pad: null, card: null }; // apart：拆开了多少；pad：正在画的贴花 // tab：每个区停在哪张小签
  let W, STAND, TABS, TITLE; // STAND：转台上的主角 [x, y, 大小]；TABS：第 i 个分区按钮的位置；TITLE：招牌
  CP.onStage(() => {
    W = CP.W;
    STAND = at([430, 380, 1.3], [360, 350, 1.2]); TITLE = at([430, 52, 46], [400, 52, 42]);
    TABS = i => at([92, 388 + (i - (shown().length - 1) / 2) * 135], [W / 2 + (i - (shown().length - 1) / 2) * 170, 625]);
  });
  const REST = 360; // 在工厂里累计这么多秒，算玩了一局，出门时该休息就去休息
  const cellAt = i => at([765 + (i % 4) * 130, 165 + Math.floor(i / 4) * 135], [112 + (i % 4) * 165, 775 + Math.floor(i / 4) * 132]);
  const stage = () => [STAND[0], STAND[1] - 135]; // 换上东西时冒星星的地方
  const mine = () => save.looks[save.hero] || (save.looks[save.hero] = {}); // 这位主角的那一套；帽子、颜色、拖尾另在存档顶层有一份
  function wear(k, v) { save[k] = v; done(); }
  function done() { CP.persist(); CP.audio.sfx('good'); CP.fx.burst(...stage(), tint(), 24); talk(T.pretty); }
  function fit(k, v) { mine()[k] = v; if (ws.robot) morph(false, true); done(); } // 花纹、贴花：变成机器人时看不到零件和贴花，先变回来
  function plug(slot, id) { const m = mine(); m.parts = { ...m.parts, [slot]: id }; if (ws.robot) morph(false, true); done(); }
  // ───────── 说明卡：点了还没得到的东西，告诉孩子去哪儿、做几次就能得到 ─────────
  // 画面：来源的图 → 这件东西，下面几个圈是一共要做几次、已经做了几次，再下面的大按钮直接带孩子去。咕咚把同样的话说出来
  const TIMES = ['', '一次', '两次', '三次', '四次', '五次'], WHERE = {};
  for (const id of IDS) for (const n of [1, 2, 3]) WHERE[id + n] = L('boss', `给${ISLANDS[id].name}送${TIMES[n]}包裹，就能得到它啦！`);
  for (const id of MIDS) { const by = MISSIONS[id].by; WHERE[id + 1] = L('boss', `${by ? `和${H.info[by].name}一起` : '去'}玩“${MISSIONS[id].name}”，玩好了就送给你！`); if (by && Object.values(H.parts).some(d => d.from && d.from.id === id && d.from.n === 2)) WHERE[id + 2] = L('boss', `和${H.info[by].name}一起玩两次“${MISSIONS[id].name}”，就送给你！`); }
  const count = id => (ISLANDS[id] ? save.stickers : save.medals)[id] || 0;
  let CARD; CP.onStage(() => { CARD = at([640, 345], [360, 560]); });
  function ask(from, draw, line) { ws.card = { from, draw, line: line || WHERE[from.id + (from.n || 1)], t: 0 }; CP.audio.sfx('pop'); if (ws.card.line) talk(ws.card.line); }
  function drawCard(ctx) {
    const c = ws.card, { from } = c, [cx, cy] = CARD, k = Math.min(1, 0.7 + c.t * 2), job = MISSIONS[from.id], isle = ISLANDS[from.id];
    ctx.save(); ctx.fillStyle = 'rgba(40,50,80,.6)'; ctx.fillRect(-3000, -3000, 9000, 9000);
    ctx.translate(cx, cy); ctx.scale(k, k); ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-325, -250, 650, 500, 48) : ctx.rect(-325, -250, 650, 500); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.strokeStyle = '#ffb52e'; ctx.lineWidth = 10; ctx.stroke();
    text(ctx, job ? job.name : isle ? isle.name : '接星星', 0, -200, 40, '#fff', '#c9703a'); // 给大人看的
    if (job) { medal(ctx, from.id, -185, -85, 72); if (job.by) H.portrait(ctx, job.by, -268, -10, 34, { happy: true }); }
    else if (isle) CP.art.sticker(ctx, from.id, -185, -65, 88, {});
    else CP.art.star(ctx, -185, -65, 70, { glow: true, face: true });
    const s = Math.sin(CP.time * 5) * 6; shape(ctx, '#ff9f43', 5, poly(ctx, [-42 + s, -80], [2 + s, -80], [2 + s, -104], [46 + s, -65], [2 + s, -26], [2 + s, -50], [-42 + s, -50]));
    disc(ctx, 185, -65, 88, '#fff0b3'); ctx.save(); ctx.translate(185, -65); ctx.scale(1.55, 1.55); c.draw(ctx); ctx.restore();
    if (from.id) { const n = from.n || 1, got = count(from.id); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 64; disc(ctx, x, 62, 24, i < got ? '#5fc7a8' : '#e3e8ec'); if (i < got) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x - 10, 62); ctx.lineTo(x - 2, 70); ctx.lineTo(x + 12, 54); ctx.stroke(); } } }
    CP.art.icon(ctx, 'play', 0, 162, 58); ctx.restore();
    if (c.t > 3) tapHand(ctx, cx + 24, cy + 188);
  }
  function cardDown(x, y) {
    const { from, line } = ws.card, [cx, cy] = CARD;
    if (hit(x, y, cx, cy + 162, 70)) { // 直接去：岛上送包裹，或者去玩那个任务（专属任务换成那位主角）
      ws.card = null; rested();
      if (MISSIONS[from.id]) { if (MISSIONS[from.id].by) setHero(MISSIONS[from.id].by); return click('ready', { id: from.id }); }
      return ISLANDS[from.id] ? click('fly', { id: from.id }) : click('map');
    }
    if (Math.abs(x - cx) < 325 && Math.abs(y - cy) < 250) { CP.audio.sfx('pop'); return line && talk(line); } // 点卡片：再说一遍
    ws.card = null; CP.audio.sfx('click');
  }
  function rested() { if (state.shop >= REST) { state.shop = 0; state.sinceRest++; } } // 在工厂里待够了时间，算玩了一局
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
    return { on: (mine().pat || '') === id && !locked, locked, fill: locked ? '#dfe5ea' : base, tap: () => locked ? ask(p.from, c => H.icon(c, p, 0, 0, {})) : fit('pat', id), draw(ctx, x, y) {
      if (!p) return;
      H.icon(ctx, p, x, y, { color: locked ? '#8f9aa8' : save.paint || (h.color === base ? '#ffffff' : h.color) });
      if (locked) source(ctx, p.from, x, y);
    } };
  }
  function decalCell(id) {
    const d = H.decals[id], locked = !!d && !H.has(d);
    const on = (mine().decal || '') === id && !locked, blank = !!d && d.mine && !CP.sketch.has(id); // 自己画的：还没画过，或者已经贴着，点了就打开画板
    return { on, locked, jump: !!d && d.mine && (blank || on), fill: locked ? '#dfe5ea' : 0, tap: () => locked ? ask(d.from, c => d.draw(c, 46)) : d && d.mine && (blank || on) ? openPad(id) : fit('decal', id), draw(ctx, x, y) {
      if (!d) return bare(ctx, x, y);
      if (blank) { ctx.save(); ctx.translate(x, y); ctx.lineJoin = ctx.lineCap = 'round'; ICON.pencil(ctx); ctx.restore(); return; }
      ctx.save(); ctx.translate(x, y); if (locked) ctx.globalAlpha = 0.3; d.draw(ctx, 42); ctx.restore();
    } };
  }
  function trailCell(i) {
    const locked = i >= trailMax();
    return { on: !locked && save.trail === i + 1, locked, fill: locked ? '#c9d3d8' : '#8fd6ee', tap: () => locked ? ask({}, c => drawTrail(c, i + 1, Array.from({ length: 16 }, (_, j) => ({ x: -32 + j * 4.2, y: 0, n: j * 0.5 }))), T.trailLocked) : wear('trail', save.trail === i + 1 ? 0 : i + 1), draw(ctx, x, y) {
      if (locked) return CP.art.star(ctx, x, y, 24, { color: '#eef2f4' });
      drawTrail(ctx, i + 1, Array.from({ length: 16 }, (_, j) => ({ x: x - 32 + j * 4.2, y, n: j * 0.5 })));
    } };
  }
  // ───────── 改装台 ─────────
  function bare(ctx, x, y) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, 53, 0, TAU); ctx.clip(); hero(ctx, x, y + 4, 0.2, { hat: '', parts: {}, decal: '', happy: true }); ctx.restore(); } // 第一格永远是原装：什么都不加的样子
  function hatCell(id) {
    const locked = !!id && id !== IDS[0] && !save.stickers[id]; // 第一顶一开始就有
    return { on: save.hat === id, locked, tap: () => locked ? ask({ id }, c => { c.translate(0, 18); CP.art.hat(c, id); }) : wear('hat', id), draw(ctx, x, y) {
      if (locked) return CP.art.sticker(ctx, id, x, y, 50, { locked: true });
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, 53, 0, TAU); ctx.clip(); hero(ctx, x, y + 74, 0.7, { morph: 1, hat: id }); ctx.restore(); // 只露出头顶，帽子看得更清楚
    } };
  }
  function partCell(slot, id) {
    const d = H.parts[id], locked = !!d && !H.has(d), now = (H.fitted(save.hero, slot, mine().parts) || { id: '' }).id;
    return { on: now === id && !locked, locked, fill: locked ? '#dfe5ea' : 0, tap: () => locked ? ask(d.from, c => H.icon(c, d, 0, 0)) : plug(slot, id), draw(ctx, x, y) {
      if (!d) return bare(ctx, x, y);
      H.icon(ctx, d, x, y, { dim: locked });
      if (locked) source(ctx, d.from, x, y);
    } };
  }
  const slotItems = slot => () => { const own = H.partsOf(save.hero, slot); return own.length ? ['', ...own.map(d => d.id)].map(id => partCell(slot, id)) : []; }; // 只有这位主角自己的零件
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
  // ───────── 拆开看看 ─────────
  function pieceCell(name) { // 机器人的一块：点一下，转台上那一块晃一晃
    return { on: ws.pulse === name && ws.pulseT > 0, tap() { ws.pulse = name; ws.pulseT = 1.4; CP.audio.sfx('click'); CP.fx.burst(...stage(), tint(), 8); }, draw(ctx, x, y) { H.piece(ctx, save.hero, name, x, y, 44); } };
  }
  // ───────── 飞行台：试飞、拍照、相册、喇叭声 ─────────
  // 照片存的是“配方”（这位主角当时的一整套打扮），不是图片；点一张照片就换回那一套。存在单独的 cloud-post-album 里，最多 24 张，满了换掉最早的
  const ALBUM = 'cloud-post-album', BG = ['#cfeaff', '#ffe9b8', '#d9f5d0', '#ffe0d2', '#e3e0ff'];
  let album = [];
  try { const d = JSON.parse(localStorage.getItem(ALBUM)); if (Array.isArray(d)) album = d.filter(p => p && typeof p.hero === 'string').slice(-24); } catch { /* 坏了就当没拍过 */ }
  function shoot() {
    const m = mine();
    album.push({ hero: save.hero, form: save.form[save.hero] || '', hat: save.hat, paint: save.paint, trail: save.trail, pat: m.pat || '', decal: m.decal || '', parts: { ...m.parts }, horn: m.horn || '', bg: BG[album.length % BG.length] });
    if (album.length > 24) album.shift();
    try { localStorage.setItem(ALBUM, JSON.stringify(album)); } catch { /* 无痕模式 */ }
    ws.flash = 1; CP.audio.sfx('click'); CP.audio.sfx('good'); CP.fx.burst(...stage(), '#ffffff', 30);
  }
  function photoCell(p) {
    return { tap() { // 换回照片上的那一套
      const m = mine(); save.hat = p.hat; save.paint = p.paint; save.trail = Math.min(p.trail || 0, trailMax()); Object.assign(m, { pat: p.pat, decal: p.decal, parts: { ...p.parts }, horn: p.horn });
      if (p.form && H.forms(save.hero).includes(p.form)) save.form[save.hero] = p.form; else delete save.form[save.hero];
      if (ws.robot) morph(false, true); done();
    }, fill: p.bg, draw(ctx, x, y) {
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, 53, 0, TAU); ctx.clip(); hero(ctx, x, y + 6, 0.21, { ...p, form: p.form || 'base', plain: true, happy: true }); ctx.restore(); // 小图不重画机身，只带帽子、零件、贴花和桨叶颜色
    } };
  }
  function soundCell(id) {
    const d = CP.audio.sounds[id];
    return { on: (mine().horn || '') === id, tap() { mine().horn = id; CP.persist(); CP.audio.honk(id, save.hero); CP.fx.burst(...stage(), tint(), 16); }, draw(ctx, x, y) {
      ctx.save(); ctx.translate(x, y); ctx.lineJoin = ctx.lineCap = 'round'; if (d) d.icon(ctx); else { H.portrait(ctx, save.hero, -6, 4, 36, { happy: true }); ctx.translate(30, -26); ICON.note(ctx); } ctx.restore(); // 第一格：这位主角自己的声音
    } };
  }
  const goCell = { jump: true, fill: '#bfe6ff', tap: () => click('trial'), draw(ctx, x, y) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, 53, 0, TAU); ctx.clip(); hero(ctx, x - 6, y + 10, 0.19, { plain: true, happy: true, tilt: -0.2 }); ctx.restore(); CP.art.star(ctx, x + 30, y - 28, 15, { glow: false }); } };
  const camCell = { fill: '#fff0b3', tap: shoot, draw(ctx, x, y) { ctx.save(); ctx.translate(x, y); ctx.lineJoin = ctx.lineCap = 'round'; ICON.camera(ctx); ctx.restore(); } };
  // ───────── 画板：自己画一张贴花 ─────────
  const INKS = ['#ff7f5c', '#ffd84d', '#8fdc6a', '#6bb8ff', '#22304d', '#ffffff'];
  let PAD; CP.onStage(() => { PAD = at({ c: [640, 325], R: 212, pal: i => [640 + (i - 3.5) * 122, 640] }, { c: [360, 520], R: 300, pal: i => [360 + (i % 4 - 1.5) * 150, 940 + Math.floor(i / 4) * 135] }); });
  function openPad(id) { ws.pad = { id, list: CP.sketch.get(id), cur: null, ink: INKS[0] }; CP.audio.sfx('click'); }
  function closePad() {
    const p = ws.pad; ws.pad = null; CP.sketch.set(p.id, p.list);
    if (p.list.length) fit('decal', p.id); else { if (mine().decal === p.id) mine().decal = ''; CP.persist(); CP.audio.sfx('click'); }
  }
  function drawPad(ctx) {
    const p = ws.pad, [cx, cy] = PAD.c, R = PAD.R;
    ctx.save(); ctx.fillStyle = 'rgba(40,50,80,.6)'; ctx.fillRect(-3000, -3000, 9000, 9000);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.save(); ctx.clip(); ctx.translate(cx, cy); CP.sketch.strokes(ctx, p.list, R); ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.lineWidth = 12; ctx.strokeStyle = '#ffb52e'; ctx.stroke(); ctx.restore();
    INKS.forEach((c, i) => { const [x, y] = PAD.pal(i); disc(ctx, x, y, p.ink === c ? 58 : 52, c, p.ink === c); });
    let [x, y] = PAD.pal(6); CP.art.icon(ctx, 'trash', x, y, 50);
    [x, y] = PAD.pal(7); disc(ctx, x, y, 56, '#5fc7a8', false); ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(x - 24, y + 2); ctx.lineTo(x - 6, y + 20); ctx.lineTo(x + 26, y - 18); ctx.stroke(); ctx.restore();
    if (ws.idle > 5 && !p.list.length) tapHand(ctx, cx + 30, cy + 40);
  }
  const padAt = (x, y) => { const [cx, cy] = PAD.c, R = PAD.R, d = Math.hypot(x - cx, y - cy), k = d > R * 0.93 ? R * 0.93 / d : 1; return [+((x - cx) * k / R).toFixed(3), +((y - cy) * k / R).toFixed(3)]; };
  function padDown(x, y) {
    const p = ws.pad, [cx, cy] = PAD.c, i = [0, 1, 2, 3, 4, 5, 6, 7].find(i => hit(x, y, ...PAD.pal(i), 60));
    if (i < 6) { p.ink = INKS[i]; return CP.audio.sfx('click'); }
    if (i === 6) { p.list = []; return CP.audio.sfx('pop'); }
    if (i === 7) return closePad();
    if (Math.hypot(x - cx, y - cy) < PAD.R && p.list.length < 60) { p.cur = [p.ink, ...padAt(x, y)]; p.list.push(p.cur); }
  }
  function padMove(x, y) { const c = ws.pad.cur; if (!c || c.length > 400) return; const [nx, ny] = padAt(x, y); if (Math.hypot(nx - c[c.length - 2], ny - c[c.length - 1]) > 0.02) c.push(nx, ny); }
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
    lift(ctx) { if (!look(save.hero).rotor.length) { shape(ctx, '#6bb8ff', 4, poly(ctx, [-34, 12], [8, -22], [30, -22], [14, 12])); shape(ctx, '#ff7f5c', 4, poly(ctx, [8, -22], [30, -22], [26, -13], [-3, -13])); return; } /* 固定翼：一片机翼 */ ctx.save(); ctx.rotate(-0.3); shape(ctx, '#6bb8ff', 4, () => ctx.rect(-32, -8, 50, 16)); shape(ctx, '#ff7f5c', 4, () => ctx.rect(18, -8, 14, 16)); ctx.restore(); shape(ctx, '#c8d2de', 4, () => ctx.arc(-26, 10, 8, 0, TAU)); },
    look(ctx) { H.portrait(ctx, save.hero, 0, 2, 34, { happy: true }); },
    inside(ctx) { for (const [x, y, w, h, c] of [[-28, -26, 24, 22, '#ff9447'], [4, -30, 24, 26, '#6bb8ff'], [-30, 6, 26, 22, '#8fdc6a'], [6, 4, 22, 24, '#ffd84d']]) shape(ctx, c, 4, () => ctx.rect(x, y, w, h)); },
    plane(ctx) { shape(ctx, '#ffffff', 4, poly(ctx, [-32, -6], [34, -22], [6, 28], [-2, 6])); line(ctx, '#c8d2de', 3, () => { ctx.moveTo(-2, 6); ctx.lineTo(34, -22); }); },
    play(ctx) { ICON.plane(ctx); CP.art.star(ctx, -22, 20, 12, { glow: false }); },
    note(ctx) { line(ctx, '#ff9447', 5, () => { ctx.moveTo(4, 12); ctx.lineTo(4, -20); ctx.lineTo(18, -14); }); shape(ctx, '#ff9447', 3.5, () => ctx.ellipse(-4, 13, 10, 8, -0.3, 0, TAU)); },
    sound(ctx) { ctx.save(); ctx.scale(1.3, 1.3); ctx.translate(-4, 2); ICON.note(ctx); ctx.restore(); },
    camera(ctx) { shape(ctx, '#5aa9ee', 4.5, () => { ctx.rect(-34, -20, 68, 46); }); shape(ctx, '#5aa9ee', 4.5, () => ctx.rect(-14, -30, 28, 12)); shape(ctx, '#ffffff', 4.5, () => ctx.arc(0, 4, 15, 0, TAU)); shape(ctx, '#22304d', 0, () => ctx.arc(0, 4, 7, 0, TAU)); },
    pencil(ctx) { ctx.save(); ctx.rotate(0.75); shape(ctx, '#ffd84d', 4, () => ctx.rect(-9, -34, 18, 50)); shape(ctx, '#ffe9c4', 4, poly(ctx, [-9, 16], [9, 16], [0, 34])); shape(ctx, '#ff7f5c', 4, () => ctx.rect(-9, -42, 18, 10)); ctx.restore(); },
    land(ctx) { line(ctx, '#c8d2de', 6, () => { ctx.moveTo(0, -28); ctx.lineTo(0, 4); }); shape(ctx, '#3d4a63', 4, () => ctx.arc(0, 8, 19, 0, TAU)); shape(ctx, '#c8d2de', 0, () => ctx.arc(0, 8, 8, 0, TAU)); },
  };
  const ZONES = [
    { id: 'paint', icon: ICON.brush, tabs: [
      { id: 'color', icon: ICON.color, items: () => BLADES.map(bladeCell) },
      { id: 'pattern', icon: ICON.pattern, items: () => ['', ...Object.keys(H.patterns)].map(patCell) },
      { id: 'decal', icon: ICON.decal, items: () => look(save.hero).decal ? ['', ...Object.keys(H.decals).sort((a, b) => !!H.decals[b].mine - !!H.decals[a].mine)].map(decalCell) : [] }, // 自己画的排在前面
      { id: 'hat', icon: ICON.hat, items: () => HATS.map(hatCell) }] },
    { id: 'parts', icon: ICON.wrench, tabs: H.slots.map(slot => ({ id: slot, icon: ICON[slot], items: slotItems(slot) })) },
    { id: 'form', icon: ICON.turn, tabs: [
      { id: 'look', icon: ICON.look, items: () => [viewCell(false), viewCell(true), ...(H.forms(save.hero).length > 1 ? [null, null, ...H.forms(save.hero).map(formCell)] : [])] }, // null 是空格，形态另起一行
      { id: 'inside', icon: ICON.inside, items: () => H.pieces.map(pieceCell) }] },
    { id: 'fly', icon: ICON.plane, tabs: [
      { id: 'play', icon: ICON.play, items: () => [goCell, camCell, ...album.filter(p => p.hero === save.hero).reverse().map(photoCell)] },
      { id: 'trail', icon: ICON.trail, items: () => [0, 1, 2, 3].map(trailCell) },
      { id: 'sound', icon: ICON.sound, items: () => ['', ...Object.keys(CP.audio.sounds)].map(soundCell) }] },
  ];
  // 现在这个区的小签（这位主角用不上的不出现）、这张小签的格子、翻到的这一页
  const shown = () => ZONES.filter(z => !z.tabs || tabs(z).length); // 还没有自己零件的新主角，不出现改装台
  const zone = () => shown().find(z => z.id === ws.zone) || ZONES[0];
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
    enter(p) { Object.assign(ws, { apart: 0, pulseT: 0, flash: 0, pad: null, card: null, t: 9, robot: false, zone: p && ZONES.some(z => z.id === p.zone) ? p.zone : 'paint', tab: p && p.tab ? { [p.zone]: p.tab } : {}, page: p && p.page || 0, idle: 0, said: false }); cells(); talk(T.paint); },
    update(dt) {
      ws.t += dt; ws.idle += dt; state.shop = (state.shop || 0) + dt; ws.flash = Math.max(0, ws.flash - dt * 2.5); ws.pulseT = Math.max(0, ws.pulseT - dt);
      const open = ws.zone === 'form' && tab(zone()).id === 'inside'; if (open && !ws.robot) morph(true, true); // 拆开看的是机器人的样子
      ws.apart = U.clamp(ws.apart + (open && ws.robot && ws.t > 1.8 ? dt : -dt) * 2.2, 0, 1);
      if (ws.card) ws.card.t += dt;
      if (ws.idle > 9 && !ws.said && !ws.pad && !ws.card) { ws.said = true; talk(T.paint); } // 停 5 秒出小手，9 秒再说一句
    },
    draw(ctx) {
      CP.backdrop(ctx, 'workshop' + CP.tall, room);
      const k = U.clamp(ws.t / 1.8, 0, 1), [hx, hy, hs] = STAND, y = hy + Math.sin(CP.time * 2) * 8;
      if (save.trail) drawTrail(ctx, Math.min(save.trail, trailMax()), Array.from({ length: 60 }, (_, i) => ({ x: hx - at(330, 300) + i * 4, y: y + Math.sin(i / 9 + CP.time * 3) * 18, n: i * 0.3 + CP.time * 2 })));
      hero(ctx, hx, y, hs, { morph: ws.robot ? k : 1 - k, happy: true, apart: ws.apart, pulse: ws.pulseT > 0 ? ws.pulse : '' });
      text(ctx, '叮当工厂', TITLE[0], TITLE[1], TITLE[2], '#fff', '#c9703a');
      shown().forEach((z, i) => { const [x, ty] = TABS(i), on = z.id === ws.zone; disc(ctx, x, ty, on ? 64 : 58, on ? '#fff0b3' : '#fffaf0', on); ctx.save(); ctx.translate(x, ty); z.icon(ctx); ctx.restore(); });
      const z = zone(), now = tab(z);
      tabs(z).forEach((t, i) => { const [x, ty] = cellAt(i), on = t === now; disc(ctx, x, ty, on ? 58 : 52, on ? '#bfe6ff' : '#e9f5ff', on); ctx.save(); ctx.translate(x, ty); ctx.lineJoin = ctx.lineCap = 'round'; t.icon(ctx); ctx.restore(); });
      cells().forEach((c, i) => {
        if (!c) return; const [x, cy] = cellAt(i);
        if (!c.locked || c.fill) disc(ctx, x, cy, c.on ? 60 : 55, c.fill || (c.on ? '#fff0b3' : '#fffaf0'), c.on);
        c.draw(ctx, x, cy); if (c.name) text(ctx, c.name, x, cy + 76, 22, '#fff', '#c9703a');
      });
      CP.art.icon(ctx, 'back', 75, 75, 48);
      if (ws.flash > 0) { ctx.save(); ctx.globalAlpha = ws.flash; ctx.fillStyle = '#fff'; ctx.fillRect(-3000, -3000, 9000, 9000); ctx.restore(); } // 拍照闪一下
      if (ws.pad) return drawPad(ctx);
      if (ws.card) return drawCard(ctx);
      if (ws.idle > 5) { const i = ws.cells.findIndex(c => c && !c.on && !c.locked && !c.more); if (i >= 0) { const [x, cy] = cellAt(i); tapHand(ctx, x + 22, cy + 24); } else tapHand(ctx, hx + 40, hy + 30); } // 指一个还没换上、已经得到的格子
    },
    move(x, y) { if (ws.pad) { ws.idle = 0; padMove(x, y); } },
    up() { if (ws.pad) ws.pad.cur = null; },
    down(x, y) {
      ws.idle = 0;
      if (ws.pad) return padDown(x, y);
      if (ws.card) return cardDown(x, y);
      if (hit(x, y, 75, 75, 66)) { // 在工厂里待够了时间，算玩了一局；该休息了就先去休息
        rested();
        return save.rest > 0 && state.sinceRest >= save.rest ? (CP.audio.sfx('click'), CP.go('rest')) : click('map');
      }
      const zs = shown(), zi = zs.findIndex((_, i) => hit(x, y, ...TABS(i), 70));
      if (zi >= 0) { if (zs[zi].id !== ws.zone) { ws.zone = zs[zi].id; ws.page = 0; CP.audio.sfx('click'); CP.fx.burst(...TABS(zi), tint(), 10); } return; }
      const z = zone(), ti = tabs(z).findIndex((_, i) => hit(x, y, ...cellAt(i), 62));
      if (ti >= 0) { const t = tabs(z)[ti]; if (t !== tab(z)) { ws.tab[z.id] = t.id; ws.page = 0; CP.audio.sfx('click'); CP.fx.burst(...cellAt(ti), '#8fd6ee', 8); } return; }
      const c = cells().find((c, i) => c && hit(x, y, ...cellAt(i), 64));
      if (c) return c.tap();
      if (hit(x, y, STAND[0], STAND[1], 210)) return ws.apart ? CP.audio.sfx('pop') : morph(!ws.robot);
      CP.audio.sfx('pop'); CP.fx.burst(x, y); // 点空的地方也有回应
    },
    // 检查工具用：有哪些区、每个区有哪些小签；现在屏幕上能点的东西各在哪儿
    zones: () => shown().map(z => z.id), tabs: id => tabs(ZONES.find(z => z.id === id)).map(t => t.id),
    show(z, t, page) { Object.assign(ws, { zone: z, page: page || 0, pad: null, card: null, t: 9, robot: false, apart: 0 }); if (t) ws.tab[z] = t; const now = tab(zone()); cells(); return ws.zone + '/' + (now ? now.id : ''); }, // 直接翻到某一页，不走过场
    asking: () => { const c = ws.card; ws.card = null; return c && (c.line ? 'ok' : '没有台词'); }, // 说明卡开着没有，顺手关掉
    probe: () => ({ zones: shown().map((_, i) => TABS(i)), tabs: tabs(zone()).map((_, i) => cellAt(i)), cells: cells().map((c, i) => c && [...cellAt(i), !!c.locked, !!(c.more || c.jump)]).filter(Boolean) }),
  };
})();
