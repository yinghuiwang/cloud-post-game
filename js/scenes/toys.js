// 贴贴乐园：自由摆放，没有对错。存档里记的是横版坐标。依赖 scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const {
    at, TAU, L, talk, words, HEROES, ISLANDS, IDS, MISSIONS, MIDS, pageOf, pages, buddy, disc, medal, actor, poke, stepActor, acted,
    hit, click,
  } = CP.flow;

  const T = words({
    toys: L('hero', '你来当导演！想让谁站在这里呀？'),
  });
  const BOSS = L('boss', '嗬嗬，我的帽子有没有戴歪呀？', '有信吗？有信吗？我来送信啦！');
  const TOYS = MIDS.filter(k => MISSIONS[k].toy); // 奖章里的小玩具，得到奖章就能玩
  const FOLK = Object.keys(CP.residents), POKE = {}; // 后来登记的岛民，见 docs/extend/resident.md
  for (const id of FOLK) POKE[id] = L(id, ...(CP.residents[id].poke || ['嘿嘿！']));
  const KINDS = [...HEROES, 'boss', ...IDS, ...FOLK, ...TOYS, 'bird', 'star', 'cloud', 'balloon'];
  const PAGES = Array.from({ length: pages(KINDS, 10) }, (_, i) => pageOf(KINDS, i, 10)); // 托盘一页十个，最右边是翻页箭头
  // 托盘：横版一排十一格，竖版两排，最后一格都是翻页
  let W, H, TRAY; // TRAY：托盘顶边
  CP.onStage(() => {
    W = CP.W; H = CP.H;
    TRAY = at(596, 1020);
  });
  const trayX = i => CP.tall ? (i === 10 ? 648 : 72 + i % 5 * 115) : 62 + i * 115.5, trayY = i => CP.tall ? (i === 10 ? 1150 : 1085 + (i > 4) * 125) : 658;
  // 乐园存档按横版坐标存，竖版摆放时换算
  const toStage = o => ({ x: o.x * W / 1280, y: o.y * TRAY / 596 }), toSave = o => ({ x: Math.round(o.x * 1280 / W), y: Math.round(o.y * 596 / TRAY) });
  const isOpen = k => ISLANDS[k] ? !!save.stickers[k] : !MISSIONS[k] || !!save.medals[k];
  const toy = { list: [], lost: [], drag: null, from: null, brush: '', moved: false, idle: 0, page: 0 };
  // cy：角色脚底定位，抓取点取身体中央
  const midY = o => o.y - (ISLANDS[o.kind] || o.kind === 'boss' || POKE[o.kind] ? 75 : 0);
  function drawToy(ctx, o, s) {
    const act = o.act || actor(), k = act.trick ? Math.sin(act.t * Math.PI) : 0, t = CP.time * 2 + o.x;
    if (MISSIONS[o.kind]) { ctx.save(); ctx.translate(o.x, o.y); MISSIONS[o.kind].toy.draw(ctx, { s: s * 1.15, t: CP.time + o.x, q: act.n ? act.q : 99, n: act.n }); ctx.restore(); }
    else if (HEROES.includes(o.kind)) {
      const m = act.trick ? U.clamp(act.t * 1.6, 0, 1) : 1; // 点一下变身，再点变回来
      buddy(ctx, o.kind, o.x, o.y - k * 50, 0.7 * s, { morph: act.n % 2 ? m : act.n ? 1 - m : 0, happy: true });
    }
    else if (o.kind === 'bird') CP.art.bird(ctx, o.x, o.y - k * 50, s, { flap: CP.time * 2, happy: true });
    else if (o.kind === 'star') CP.art.star(ctx, o.x, o.y, (44 + k * 22) * s, { glow: true, face: true });
    else if (o.kind === 'cloud') CP.art.cloud(ctx, o.x + Math.sin(t / 2) * 6 * s, o.y, s, { face: true, rain: act.n % 2 === 1 });
    else if (o.kind === 'balloon') CP.art.balloon(ctx, o.x, o.y - k * 70, s, { color: '#ffcf4a' });
    else CP.art.resident(ctx, o.kind, o.x, o.y, 0.85 * s, acted(act, { happy: true }));
  }
  const keepToys = () => { save.toys = [...toy.list.map(o => ({ kind: o.kind, ...toSave(o) })), ...toy.lost].slice(0, 24); CP.persist(); };
  function addToy(kind, x, y) {
    if (toy.list.length >= 24) toy.list.shift();
    const o = { kind, x, y, act: actor() };
    toy.list.push(o);
    return o;
  }
  scenes.toys = {
    enter({ add } = {}) {
      // 旧存档里的老朋友换成安安
      toy.list = save.toys.map(o => ({ ...o, ...toStage(o), kind: o.kind === 'tuantuan' ? HEROES[0] : o.kind, act: actor() })).filter(o => KINDS.includes(o.kind));
      toy.lost = save.toys.filter(o => o.kind !== 'tuantuan' && !KINDS.includes(o.kind)); // 现在不认识的先收着，不删
      if (!ISLANDS[save.ground]) save.ground = 'rain';
      Object.assign(toy, { drag: null, brush: '', idle: 0, page: 0 });
      if (MISSIONS[add] && isOpen(add)) { // 刚拿到的玩具直接摆出来
        toy.page = PAGES.findIndex(l => l.includes(add));
        if (!toy.list.some(o => o.kind === add)) { addToy(add, W / 2, at(400, 640)); CP.fx.burst(W / 2, at(400, 640)); keepToys(); }
      }
      CP.audio.music('title'); talk(T.toys);
    },
    exit: keepToys,
    flip() { const pw = at(720, 1280), pt = at(1020, 596); toy.drag = null; for (const o of toy.list) { o.x *= W / pw; o.y *= TRAY / pt; } },
    update(dt) { toy.idle += dt; for (const o of toy.list) { stepActor(o.act, dt); o.act.q = (o.act.q || 0) + dt; } },
    draw(ctx) {
      CP.art.ground(ctx, save.ground);
      for (const o of toy.list.slice().sort((m, n) => m.y - n.y)) if (o !== toy.drag) drawToy(ctx, o, 1);
      ctx.fillStyle = '#fdf6ea'; CP.flood(ctx, TRAY, H - TRAY);
      CP.art.icon(ctx, 'play', trayX(10), trayY(10), 46);
      PAGES.forEach((_, i) => { ctx.fillStyle = i === toy.page ? '#ff9447' : '#d8cdb8'; ctx.beginPath(); ctx.arc(trayX(10) + (i - (PAGES.length - 1) / 2) * 18, trayY(10) + at(52, 70), 5, 0, TAU); ctx.fill(); });
      PAGES[toy.page].forEach((k, i) => {
        const x = trayX(i), ty = trayY(i);
        if (toy.brush === k) disc(ctx, x, ty, 50, '#ffe9a8', true);
        if (!isOpen(k)) MISSIONS[k] ? medal(ctx, k, x, ty - 13, 38, { locked: true }) : CP.art.sticker(ctx, k, x, ty, 42, { locked: true });
        else drawToy(ctx, { kind: k, x, y: ty + (ISLANDS[k] || k === 'boss' || POKE[k] ? 42 : 2) }, HEROES.includes(k) ? 0.45 : 0.5);
      });
      if (toy.drag) drawToy(ctx, toy.drag, 1.12);
      CP.art.icon(ctx, 'back', 75, 75, 48);
      CP.art.island(ctx, IDS[(IDS.indexOf(save.ground) + 1) % IDS.length], W - 90, 80, 0.55, { pulse: true });
      if (toy.idle > 5 && !toy.list.length) {
        const k = U.ease((CP.time * 0.5) % 1 * 1.3);
        CP.art.hand(ctx, U.lerp(trayX(0), at(500, 360), k), U.lerp(trayY(0), at(400, 640), k), { press: true });
      }
    },
    down(x, y) {
      toy.idle = 0; toy.moved = false; toy.from = { x, y };
      if (hit(x, y, 75, 75, 70)) return click('map');
      if (hit(x, y, W - 90, 80, 80)) { save.ground = IDS[(IDS.indexOf(save.ground) + 1) % IDS.length]; CP.audio.sfx('whoosh'); keepToys(); return; }
      if (y > TRAY) {
        const n = CP.tall ? (x > 590 ? 10 : U.clamp(Math.round((x - 72) / 115), 0, 4) + (y > 1147 ? 5 : 0)) : U.clamp(Math.round((x - 62) / 115.5), 0, 10), k = PAGES[toy.page][n];
        if (n === 10) { toy.page = (toy.page + 1) % PAGES.length; toy.brush = toy.fresh = ''; CP.audio.sfx('click'); return; }
        if (!k) return;
        if (!isOpen(k)) { CP.audio.sfx('pop'); talk(MISSIONS[k] ? T.medalLocked : T.locked); return; }
        CP.audio.sfx('tap'); toy.brush = k; toy.fresh = k;
        return;
      }
      toy.fresh = '';
      const o = toy.list.slice().sort((m, n) => n.y - m.y).find(q => hit(x, y, q.x, midY(q), 85));
      if (o) { toy.drag = o; toy.dx = o.x - x; toy.dy = o.y - y; }
      else if (toy.brush) { // 先点贴纸，再点位置
        const n = addToy(toy.brush, x, y); n.y += y - midY(n); n.y = Math.min(n.y, TRAY - 6);
        toy.brush = ''; CP.audio.sfx('drop'); CP.fx.burst(x, y); keepToys();
      }
    },
    move(x, y) {
      if (U.dist(x, y, toy.from.x, toy.from.y) > 14) toy.moved = true;
      if (toy.fresh && toy.moved && y < TRAY + 20) { // 从托盘拖出来
        toy.drag = addToy(toy.fresh, x, y); toy.dx = 0; toy.dy = y - midY(toy.drag);
        toy.fresh = toy.brush = '';
      }
      if (toy.drag && toy.moved) { toy.drag.x = U.clamp(x + toy.dx, 40, W - 40); toy.drag.y = y + toy.dy; }
    },
    up(x, y) {
      const o = toy.drag;
      toy.drag = null; toy.fresh = '';
      if (!o) return;
      if (toy.moved && y > TRAY + 10) { toy.list.splice(toy.list.indexOf(o), 1); CP.audio.sfx('pop'); }
      else if (toy.moved) { o.y = Math.min(o.y, TRAY - 6); CP.audio.sfx('drop'); }
      else {
        poke(o.act); o.act.q = 0;
        if (MISSIONS[o.kind]) MISSIONS[o.kind].toy.play(o.act.n);
        else if (ISLANDS[o.kind]) talk(ISLANDS[o.kind].poke);
        else if (o.kind === 'boss') talk(BOSS);
        else if (POKE[o.kind]) talk(POKE[o.kind]);
        else if (HEROES.includes(o.kind)) { CP.audio.sfx('transform'); talk(T.tickle, o.kind); }
        else CP.fx.burst(o.x, o.y);
      }
      keepToys();
    },
  };
})();
