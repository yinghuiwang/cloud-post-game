// 叮当工厂：飞机停在转台上，孩子围着它动手。分几个区，点左边（竖版在中间）的圆按钮换区：
//   涂装台 paint：颜色（有旋翼的涂桨叶，没有的涂机身彩条）、帽子、拖尾          形态台 form：直升机 / 机器人的样子、这位主角的各种形态
// 以后的区（改装台、零件箱……）在 ZONES 里加一项：{ id, icon(ctx), items() 返回格子列表 }。
// 格子：{ on 选中了吗, locked 没得到, draw(ctx, x, y), tap() }，都排在同一张 4 列的格子里。
// 每位主角各有一套打扮，存在 save.looks，见 scenes/common.js 的 setHero。依赖 scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const { at, TAU, L, talk, words, IDS, trailMax, look, tint, hero, text, disc, shape, poly, drawTrail, tapHand, hit, click } = CP.flow;

  const T = words({
    paint: L('hero', '帮我打扮打扮吧！点我，我还会变身哦！'),
    pretty: L('hero', '哇，我好喜欢这个！', '嘿嘿，我是不是很神气？', '换上新的，我觉得能飞得更高！'),
    hatLocked: L('hero', '送完这座岛的包裹，就能戴这顶帽子啦！'),
    trailLocked: L('hero', '再接一些星星，就能用这个啦！'),
  });
  const BLADES = ['', '#ff7f5c', '#ffe04f', '#6bb8ff', '#a9dd5b', '#ffffff']; // 桨叶颜色，'' 为原色
  const HATS = ['', ...IDS];
  const ws = { t: 9, robot: false, zone: 'paint', idle: 0, said: false, cells: [] };
  let W, STAND, TABS, TITLE; // STAND：转台上的主角 [x, y, 大小]；TABS：第 i 个分区按钮的位置；TITLE：招牌
  CP.onStage(() => {
    W = CP.W;
    STAND = at([430, 380, 1.3], [360, 350, 1.2]); TITLE = at([430, 52, 46], [400, 52, 42]);
    TABS = i => at([92, 240 + i * 150], [W / 2 + (i - (ZONES.length - 1) / 2) * 190, 625]);
  });
  const cellAt = i => at([765 + (i % 4) * 130, 165 + Math.floor(i / 4) * 135], [112 + (i % 4) * 165, 775 + Math.floor(i / 4) * 132]);
  const stage = () => [STAND[0], STAND[1] - 135]; // 换上东西时冒星星的地方
  function wear(k, v) { save[k] = v; CP.persist(); CP.audio.sfx('good'); CP.fx.burst(...stage(), tint(), 24); talk(T.pretty); }
  function morph(robot) { if (ws.robot === robot || ws.t < 1.9) return; ws.robot = robot; ws.t = 0; CP.audio.sfx('transform'); talk(CP.flow.T.morph); }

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
  function hatCell(id) {
    const locked = !!id && !save.stickers[id];
    return { on: save.hat === id, locked, tap: () => locked ? (CP.audio.sfx('pop'), talk(T.hatLocked)) : wear('hat', id), draw(ctx, x, y) {
      if (locked) return CP.art.sticker(ctx, id, x, y, 50, { locked: true });
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, 53, 0, TAU); ctx.clip(); hero(ctx, x, y + 74, 0.7, { morph: 1, hat: id }); ctx.restore(); // 只露出头顶，帽子看得更清楚
    } };
  }
  function trailCell(i) {
    const locked = i >= trailMax();
    return { on: !locked && save.trail === i + 1, locked, fill: locked ? '#c9d3d8' : '#8fd6ee', tap: () => locked ? (CP.audio.sfx('pop'), talk(T.trailLocked)) : wear('trail', save.trail === i + 1 ? 0 : i + 1), draw(ctx, x, y) {
      if (locked) return CP.art.star(ctx, x, y, 24, { color: '#eef2f4' });
      drawTrail(ctx, i + 1, Array.from({ length: 16 }, (_, j) => ({ x: x - 32 + j * 4.2, y, n: j * 0.5 })));
    } };
  }
  // ───────── 形态台 ─────────
  function viewCell(robot) { // 看直升机的样子、机器人的样子
    return { on: ws.robot === robot, tap: () => morph(robot), draw(ctx, x, y) {
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, 53, 0, TAU); ctx.clip(); hero(ctx, x, y + (robot ? 12 : 4), robot ? 0.3 : 0.2, { morph: robot ? 1 : 0, happy: true }); ctx.restore();
    } };
  }
  function formCell(f) {
    const id = save.hero, on = (save.form[id] || 'base') === f;
    return { on, name: CP.hero.look(id, f).sup || '', tap() {
      if (on) return CP.audio.sfx('pop');
      if (f === 'base') delete save.form[id]; else save.form[id] = f;
      CP.persist(); CP.hero.warm(id); CP.audio.sfx('transform'); CP.fx.burst(...stage(), look(id).color, 26); if (CP.flow.T.superGo) talk(CP.flow.T.superGo, id);
    }, draw(ctx, x, y) { CP.hero.portrait(ctx, id, x, y, 50, { happy: true, form: f }); } };
  }
  const ZONES = [
    { id: 'paint', items: () => [...BLADES.map(bladeCell), ...HATS.map(hatCell), ...[0, 1, 2, 3].map(trailCell)],
      icon(ctx) { ctx.save(); ctx.rotate(-0.7); ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = CP.flow.INK; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(6, 0); ctx.stroke(); ctx.strokeStyle = '#e6b06a'; ctx.lineWidth = 8; ctx.stroke();
        shape(ctx, tint(), 4, () => { ctx.moveTo(6, -13); ctx.quadraticCurveTo(40, -16, 40, 0); ctx.quadraticCurveTo(40, 16, 6, 13); ctx.closePath(); }); ctx.restore(); } },
    { id: 'form', items: () => [viewCell(false), viewCell(true), ...(CP.hero.forms(save.hero).length > 1 ? [null, null, ...CP.hero.forms(save.hero).map(formCell)] : [])], // null 是空格，形态另起一行
      icon(ctx) { CP.hero.portrait(ctx, save.hero, -4, 2, 34, { happy: true }); ctx.strokeStyle = '#ff9f43'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 44, -1.9, -0.5); ctx.stroke(); shape(ctx, '#ff9f43', 0, poly(ctx, [44, -26], [30, -14], [48, -8])); } },
  ];
  const cells = () => (ws.cells = ZONES.find(z => z.id === ws.zone).items());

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
    enter(p) { Object.assign(ws, { t: 9, robot: false, zone: p && ZONES.some(z => z.id === p.zone) ? p.zone : 'paint', idle: 0, said: false }); cells(); talk(T.paint); },
    update(dt) { ws.t += dt; ws.idle += dt; if (ws.idle > 9 && !ws.said) { ws.said = true; talk(T.paint); } }, // 停 5 秒出小手，9 秒再说一句
    draw(ctx) {
      CP.backdrop(ctx, 'workshop' + CP.tall, room);
      const k = U.clamp(ws.t / 1.8, 0, 1), [hx, hy, hs] = STAND, y = hy + Math.sin(CP.time * 2) * 8;
      if (save.trail) drawTrail(ctx, Math.min(save.trail, trailMax()), Array.from({ length: 60 }, (_, i) => ({ x: hx - at(330, 300) + i * 4, y: y + Math.sin(i / 9 + CP.time * 3) * 18, n: i * 0.3 + CP.time * 2 })));
      hero(ctx, hx, y, hs, { morph: ws.robot ? k : 1 - k, happy: true });
      text(ctx, '叮当工厂', TITLE[0], TITLE[1], TITLE[2], '#fff', '#c9703a');
      ZONES.forEach((z, i) => { const [x, ty] = TABS(i), on = z.id === ws.zone; disc(ctx, x, ty, on ? 64 : 58, on ? '#fff0b3' : '#fffaf0', on); ctx.save(); ctx.translate(x, ty); z.icon(ctx); ctx.restore(); });
      cells().forEach((c, i) => {
        if (!c) return; const [x, cy] = cellAt(i);
        if (!c.locked || c.fill) disc(ctx, x, cy, c.on ? 60 : 55, c.fill || (c.on ? '#fff0b3' : '#fffaf0'), c.on);
        c.draw(ctx, x, cy); if (c.name) text(ctx, c.name, x, cy + 76, 22, '#fff', '#c9703a');
      });
      CP.art.icon(ctx, 'back', 75, 75, 48);
      if (ws.idle > 5) { const i = ws.cells.findIndex(c => c && !c.on && !c.locked); if (i >= 0) { const [x, cy] = cellAt(i); tapHand(ctx, x + 22, cy + 24); } else tapHand(ctx, hx + 40, hy + 30); } // 指一个还没换上、已经得到的格子
    },
    down(x, y) {
      ws.idle = 0;
      if (hit(x, y, 75, 75, 66)) return click('map');
      const z = ZONES.findIndex((_, i) => hit(x, y, ...TABS(i), 70));
      if (z >= 0) { if (ZONES[z].id !== ws.zone) { ws.zone = ZONES[z].id; CP.audio.sfx('click'); CP.fx.burst(...TABS(z), tint(), 10); } return; }
      const c = cells().find((c, i) => c && hit(x, y, ...cellAt(i), 64));
      if (c) return c.tap();
      if (hit(x, y, STAND[0], STAND[1], 210)) return morph(!ws.robot);
      CP.audio.sfx('pop'); CP.fx.burst(x, y); // 点空的地方也有回应
    },
    zones: () => ZONES.map(z => z.id), // 检查工具用
  };
})();
