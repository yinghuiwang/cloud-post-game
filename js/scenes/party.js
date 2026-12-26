// 庆祝：送贴纸或奖章、新帽子、小玩具，星星飞进罐子。依赖 scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const {
    state, at, TAU, L, each, talk, voice, words, ISLANDS, IDS, MISSIONS, mates, friends, TRAIL_STEP, trailMax, total, look, buddy,
    stand, disc, medal, drawTrail, still, tapHand, actor, poke, stepActor, acted, hit, click,
  } = CP.flow;

  const T = words({
    cheer: L('hero', '小队长，你真棒！这张贴纸送给你！', '哇，我们做到啦！来，抱一个！', '有你帮忙，真是太好啦！'),
    medal: L('hero', '小队长，你真棒！这枚奖章送给你！', '哇，我们做到啦！来，抱一个！', '有你帮忙，真是太好啦！'),
    praise: each('praise'),
    hatNew: L('hero', '看，这是送给我们的新帽子！', '哇，新帽子！戴上试一试！'),
    partNew: L('hero', '哇，得到新东西啦！去叮当工厂看一看吧！', '看，这是给我们的新装备！'),
    toyNew: L('hero', '奖章里藏着一个小玩具！点一点，拿去玩吧！'),
    unlock: each('unlock'),
    all: L('boss', '嗬嗬嗬，五座小岛都有好天气啦！小队长，我给你敬个礼！'),
  });
  let W, GIFT, PT; // GIFT：小玩具；PT：其余的位置
  CP.onStage(() => {
    W = CP.W;
    GIFT = at([425, 135], [130, 400]);
    PT = at({ hero: n => [n ? 310 : 330, 610], host: [1060, 635], guest: [820, 640], team: [[105, 640], [495, 640], [775, 640]], mates: [[108, 640], [505, 640]], hat: [500, 395], play: [600, 630], again: [745, 640] },
      { hero: () => [215, 910], host: [530, 930], guest: [625, 1190], team: [[95, 1190], [625, 1190], [360, 640]], mates: [[90, 1190], [215, 1200]], hat: [360, 560], play: [375, 1165], again: [500, 1180] });
  });
  const job = id => MISSIONS[id];
  let p;
  scenes.party = {
    enter({ id }) {
      const job = MISSIONS[id], before = trailMax(), from = save.stars, fresh = !job && !save.stickers[id];
      const box = job ? save.medals : save.stickers;
      box[id] = (box[id] || 0) + 1;
      if (job) { state.job = id; state.grew = null; } else state.job = '';
      if (!job) state.grew = { id, from: state.grew && state.grew.id === id ? state.grew.from : box[id] - 1 };
      save.stars += state.haul;
      const unlock = trailMax() > before;
      if (unlock && !before) save.trail = 1; // 第一次自动用上，以后只展示，不改孩子选的
      // 这一次完成新得到的零件、花纹：这位主角那个位置还空着，就先装上；已经有的不动，只拿出来看
      const won = CP.hero.prizes(id, box[id]), mine0 = save.looks[save.hero] || (save.looks[save.hero] = {});
      for (const d of won) {
        if (d.slot) { if (!CP.hero.fitted(save.hero, d.slot, mine0.parts)) mine0.parts = { ...mine0.parts, [d.slot]: d.id }; }
        else if (!mine0.pat) mine0.pat = d.id;
      }
      CP.persist();
      state.sinceRest++;
      const fr = job ? [] : friends(id), team = !!(job && job.crew);
      p = { id, job, team, t: 0, next: 0, all: fresh && total() === IDS.length, from, got: state.haul, fed: 0, unlock, kinds: Array.from({ length: trailMax() - before }, (_, i) => before + 1 + i), rest: save.rest > 0 && state.sinceRest >= save.rest,
        gift: !!(job && job.toy && box[id] === 1), // 第一次拿到奖章：送出里面的小玩具
        won, hat: fresh && id !== IDS[0] ? id : '', worn: save.hat, // 第一座岛的帽子一开始就有，不再送一遍 // 第一次送完这座岛：当场收到新帽子
        host: actor(), guest: actor(), mates: team ? job.crew.filter(k => k !== save.hero).slice(0, 3) : mates(),
        who: job ? '' : state.visit && state.visit.id === id ? state.visit.who : fr.length ? U.pick(fr) : '' };
      state.haul = 0;
      CP.audio.music('party'); CP.audio.sfx('win');
      const mine = p, alive = () => CP.sceneName === 'party' && p === mine;
      (async () => {
        await talk((job || ISLANDS[id]).thanks);
        if (alive() && mine.gift) await talk(T.toyNew);
        if (alive() && mine.hat) await talk(T.hatNew);
        if (alive() && mine.won.length) await talk(T.partNew);
        if (alive() && mine.unlock) await talk(T.unlock);
        if (alive()) await voice('cheer', Math.random() < 0.6 ? T.praise : job ? T.medal : T.cheer);
        if (alive() && mine.all) await talk(T.all);
        if (alive() && mine.mates.length) await talk(T.praise, U.pick(mine.mates));
      })();
    },
    update(dt) {
      p.t += dt; p.next -= dt;
      stepActor(p.host, dt); stepActor(p.guest, dt);
      if (p.next <= 0) { p.next = 2.4; CP.fx.confetti(); }
      if (p.hat && !p.landed && p.t > 2.6) this.land();
      const n = Math.min(p.got, Math.floor(Math.max(0, p.t - 1.6) * 9));
      if (n > p.fed) { p.fed = n; if (n % 2) CP.audio.sfx('star'); }
    },
    // 帽子落下：头上空着就直接戴，已经戴着别的就停在旁边，点一下才换
    land() {
      p.landed = true;
      if (p.worn) { CP.audio.sfx('drop'); return; }
      save.hat = p.hat; CP.persist(); CP.audio.sfx('good');
      const [x, y] = this.head(); CP.fx.burst(x, y, '#ffd84d', 20);
    },
    exit() { if (p.hat && !p.landed) this.land(); }, // 走得急也不会丢
    head() { const n = p.mates.length, s = n ? 1.05 : 1.15; const [hx, hf] = PT.hero(n); return [hx, hf - 135 * s + look(save.hero).top * 0.56 * s]; },
    draw(ctx) {
      CP.art.ground(ctx, p.job ? p.job.ground : p.id);
      if (p.kinds.length && p.t > 2.2) { // 新拖尾画给孩子看，有几种就轮流
        const k = p.kinds[Math.floor((p.t - 2.2) / 2.2) % p.kinds.length], q = U.clamp((p.t - 2.2) / 0.8, 0, 1);
        drawTrail(ctx, k, Array.from({ length: Math.round(46 * q) }, (_, i) => ({ x: 60 + i * 11, y: at(345, 480) + Math.sin(i / 7 + CP.time * 2) * 34, n: i * 0.5 + CP.time * 2 })));
      }
      const hop = o => -Math.abs(Math.sin(CP.time * 4 + o)) * 34, bot = { morph: 1, happy: true };
      const guest = p.all ? 'boss' : p.who, n = p.mates.length;
      if (guest) CP.art.resident(ctx, guest, PT.guest[0], PT.guest[1] + hop(2), 0.85, acted(p.guest, { happy: true, wave: true }));
      CP.art.resident(ctx, p.job ? p.job.host : p.id, PT.host[0], PT.host[1] + hop(1), 1.2, acted(p.host, { happy: true, wave: true }));
      if (p.team) p.mates.forEach((id, i) => stand(ctx, id, ...PT.team[i].map((v, k) => k ? v + hop(i + 1) : v), at(0.86, 0.7), bot));
      else p.mates.forEach((id, i) => i < 2 ? stand(ctx, id, ...PT.mates[i].map((v, k) => k ? v + hop(i + 1) : v), 0.7, bot) // 第三位在空中绕一绕
        : buddy(ctx, id, at(900, 560) + Math.sin(CP.time) * 40, at(170, 480) + Math.sin(CP.time * 2.2) * 14, 0.6, { mode: 'heli', happy: true }));
      stand(ctx, save.hero, PT.hero(n)[0], PT.hero(n)[1] + hop(0), n ? 1.05 : 1.15, bot);
      const s = U.clamp((p.t - 0.5) * 2, 0, 1), r = (p.job ? 112 : 120) * U.ease(s) * (1 + Math.sin(s * Math.PI) * 0.35);
      if (r > 1) { if (p.job) medal(ctx, p.id, W / 2, at(165, 260), r); else CP.art.sticker(ctx, p.id, W / 2, at(235, 270), r, {}); }
      // 星星一颗颗飞进罐子
      const sum = p.from + p.fed, full = sum >= TRAIL_STEP * 4;
      if (!p.job || p.got) CP.art.jar(ctx, 105, 130, 0.9, { fill: full || Math.floor(sum / TRAIL_STEP) > Math.floor(p.from / TRAIL_STEP) ? 1 : (sum % TRAIL_STEP) / TRAIL_STEP });
      for (let i = 0; i < p.got; i++) {
        const k = (p.t - 1 - i / 9) / 0.6;
        if (k > 0 && k < 1) CP.art.star(ctx, U.lerp(PT.hero(1)[0], 105, k), U.lerp(at(380, 700), 80, k) - Math.sin(k * Math.PI) * 90, 24, { glow: true });
      }
      if (p.hat && p.t > 1.5 && (p.worn ? save.hat !== p.hat : !p.landed)) { // 新帽子从贴纸里蹦出来
        const k = U.ease((p.t - 1.5) / 1.1), [hx, hy] = p.worn ? PT.hat : this.head();
        const x = U.lerp(W / 2, hx, k), y = U.lerp(at(235, 270), hy, k) - Math.sin(k * Math.PI) * 110 + (p.landed ? Math.sin(CP.time * 3) * 6 : 0);
        if (p.landed) { ctx.save(); ctx.fillStyle = '#fffaf0d9'; ctx.strokeStyle = '#ffb52e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y - 18, 56, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
        ctx.save(); ctx.translate(x, y); ctx.rotate((1 - k) * 5); ctx.scale(1.1, 1.1); CP.art.hat(ctx, p.hat); ctx.restore();
      }
      p.won.forEach((d, i) => { // 新零件、新花纹：从上面蹦出来，停在主角头顶旁边，不挡奖章和小玩具
        const k = U.ease(U.clamp((p.t - 1.3 - i * 0.3) / 0.9, 0, 1)); if (!k) return;
        const [hx, hy] = PT.hero(1), x = hx + at(-80, 160) + i * 125, y = U.lerp(-80, hy - at(395, 410), k) + Math.sin(CP.time * 3 + i) * 6;
        ctx.save(); ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#ffb52e'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y, 58, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
        CP.hero.icon(ctx, d, x, y, { color: look(save.hero).color, h: look(save.hero) });
      });
      if (p.gift && p.t > 1.6) { // 小玩具从奖章里滚出来
        const k = U.ease((p.t - 1.6) / 0.9), x = U.lerp(W / 2, GIFT[0], k), y = U.lerp(at(165, 260), GIFT[1], k) - Math.sin(k * Math.PI) * 60 + Math.sin(CP.time * 3) * 5 * k;
        disc(ctx, x, y, 74 * k, '#fffaf0'); ctx.save(); ctx.translate(x, y); ctx.rotate((1 - k) * 5); job(p.id).toy.draw(ctx, still(k * 0.8)); ctx.restore();
      }
      if (p.t > 2.5) { // 该休息时只有月亮，不放“再玩一次”
        CP.art.icon(ctx, p.rest ? 'moon' : 'play', ...PT.play, 64 + Math.sin(CP.time * 4) * 4);
        if (!p.rest) CP.art.icon(ctx, 'again', ...PT.again, 50);
      }
      if (p.t > 10) tapHand(ctx, PT.play[0] + 25, PT.play[1] + 20);
    },
    down(x, y) {
      if (p.t > 2.5 && hit(x, y, ...PT.play, at(95, 85))) return click(p.rest ? 'rest' : 'map');
      if (p.t > 2.5 && !p.rest && hit(x, y, ...PT.again, 62)) return click('game', { id: p.id });
      if (p.gift && p.t > 2.5 && hit(x, y, ...GIFT, 80)) {
        if (!p.rest) return click('toys', { add: p.id });
        CP.audio.sfx('star'); CP.fx.burst(x, y); return; // 该休息了，玩具先收好
      }
      if (p.hat && p.worn && p.landed && save.hat !== p.hat && hit(x, y, PT.hat[0], PT.hat[1] - 18, 75)) {
        save.hat = p.hat; CP.persist(); CP.audio.sfx('good'); CP.fx.burst(...this.head(), '#ffd84d', 20); return;
      }
      if (hit(x, y, PT.host[0], PT.host[1] - 135, 140)) { poke(p.host); return; }
      if ((p.who || p.all) && hit(x, y, PT.guest[0], PT.guest[1] - 80, 90)) { poke(p.guest); return; }
      CP.audio.sfx('pop'); CP.fx.burst(x, y);
    },
  };
})();
