// 各场景共用的部分：台词登记、名单、存档核对、角色和图案的画法、滑动翻页，都放在 CP.flow 里。
// 依赖 core、audio、art、heroes、kit、islands、missions、scenes/islands；要在其他场景文件之前加载
(() => {
  const CP = window.CP = window.CP || {};
  const { util: U, save } = CP;
  // 横版 1280×720、竖版 720×1280 两套排版：at(横, 竖) 取当前要用的那个
  // W、H 会随屏幕方向变，每个场景文件自己留一份，在 CP.onStage 里更新；本文件最先登记，所以最先更新
  let W;
  CP.onStage(() => { W = CP.W; });
  const at = (wide, tall) => CP.tall ? tall : wide;
  const TAU = Math.PI * 2;

  // 几个场景都要读写的数据放这里，用的时候写 state.xxx，不要解构出来（解构出来的是旧值）
  const state = {
    two: false, // 两人轮流玩。map 改；game 读
    haul: 0, // 这趟路上接到的星星。fly 飞完时写，party 加进罐子后清零
    sinceRest: 0, // 上次休息后玩了几局，重玩也算。party 加一，rest 清零
    own: null, // 去做别人的专长任务时，孩子原来选的 { hero, mates }，见 borrow
    job: '', // 刚做完的任务，回地图时它的小岛多一面旗。party 写；map 用完清掉
    grew: null, // 刚送完的小岛 { id, from 送之前几级 }，回地图时当面长大。party 写；map 用完清掉
    visit: null, // 最近一次降落的情况 { id 哪座岛, who 来玩的客人, … }。arrive 写；party 读
  };

  // ---------- 台词：全部固定文本，登记后由配音工具统一生成 ----------
  const book = CP.lines = CP.lines || [];
  const L = (who, ...list) => {
    for (const text of list) book.push({ who, text });
    return { who, list, last: -1 };
  };
  const HEROES = CP.heroIds, INFO = CP.hero.info;
  // 每位主角各有一套说法，写在 js/heroes/<id>.js 的 lines 里；没写的用这里的通用句
  const COMMON = {
    rest: h => ['哈——啊，我的' + (h.rotor.length ? '桨叶' : '翅膀') + '有点累了。我们喝口水，看看远远的地方吧。', '飞了好久呀，我想眯一会儿。你也去伸个大懒腰吧！'],
    unlock: h => ['星星罐装满啦！我的' + (h.rotor.length ? '桨叶' : '翅膀') + '会画画咯！'],
    hello: () => ['小队长，你来啦！我们出发吧！'], me: h => ['小队长好，我是' + h.name + '！'], join: () => ['好呀，一起去！'],
    mate: () => ['一起飞，真开心！'], tickle: () => ['哈哈哈，好痒呀！'], go: () => ['准备好啦，用手指带我飞吧！'],
    superGo: h => [(h.sup || '超级飞甲') + '，展开！'], morph: () => ['看我变身！'], praise: () => ['小队长，你真棒！'],
  };
  const each = key => {
    const by = {};
    for (const id of HEROES) {
      const base = (INFO[id].lines || {})[key];
      by[id] = L(id, ...(base || COMMON[key](INFO[id])));
      for (const f of CP.hero.forms(id).slice(1)) { // 其他形态自己的说法；没写变身台词时用形态名现编一句
        const h = CP.hero.look(id, f), own = (h.lines || {})[key];
        if (own && own !== base) by[id + ' ' + f] = L(id, ...own);
        else if (key === 'superGo' && h.sup !== INFO[id].sup) by[id + ' ' + f] = L(id, ...COMMON.superGo(h));
      }
    }
    return { by };
  };
  const saysOf = (set, id) => set.by[id + ' ' + save.form[id]] || set.by[id];
  // 同一组里不连续说同一句；id 指定由谁来说，默认当前主角
  const talk = (set, id) => {
    if (set.by) set = saysOf(set, id || save.hero);
    let i = Math.floor(Math.random() * set.list.length);
    if (i === set.last) i = (i + 1) % set.list.length;
    set.last = i;
    return CP.audio.say(set.list[i], { who: set.who });
  };
  // 有家人录音就播录音，没有就用角色配音
  const voice = async (slot, set) => { if (!await CP.audio.rec.play(slot)) await talk(set); };

  // 台词表：这里只放几个场景都用的，其余写在用到它的场景文件里，用 words({…}) 并进来。
  // readyHero 会把整张表提前下载，所以每个场景的台词都要并进来
  const T = {
    hello: each('hello'),
    join: each('join'),
    tickle: each('tickle'),
    morph: each('morph'),
    locked: L('hero', '这张还在小岛上等我们呢！'),
    medalLocked: L('hero', '做完这个任务，奖章就是我们的啦！'),
  };
  const words = more => Object.assign(T, more);

  // 岛的数据在 js/scenes/islands.js；这里把台词文字登记成配音
  const ISLANDS = CP.islands, IDS = Object.keys(ISLANDS);
  for (const id of IDS) for (const k of ['ask', 'thanks', 'poke', 'visit']) ISLANDS[id][k] = L(id, ...ISLANDS[id][k]);
  // 任务都在 js/missions/<id>.js 里登记；host 主持庆祝的岛民，ground 庆祝时的场景
  const MISSIONS = CP.missions, MIDS = Object.keys(MISSIONS);
  for (const id of MIDS) { const m = MISSIONS[id]; m.thanks = L(m.host, ...(m.thanks || ['谢谢小队长！'])); }
  // 存档里的角色可能已经不在了
  if (!HEROES.includes(save.hero)) save.hero = HEROES[0];
  save.mates = save.mates.filter((k, i, all) => HEROES.includes(k) && k !== save.hero && all.indexOf(k) === i).slice(0, 3);
  const jobsOf = id => MIDS.filter(k => MISSIONS[k].by === id); // 某位主角的专长任务
  const TEAMS = MIDS.filter(k => !MISSIONS[k].by); // 合作任务和没写 by 的任务，谁都能去
  const jobs = () => [...jobsOf(save.hero), ...TEAMS];
  const fewest = list => list.slice().sort((a, b) => (save.medals[a] || 0) - (save.medals[b] || 0))[0]; // 做得最少的先推荐
  const mates = () => save.mates.filter(k => k !== save.hero).slice(0, 3);
  const pageOf = (list, page, n) => list.slice(page * n, page * n + n);
  const pages = (list, n) => Math.max(1, Math.ceil(list.length / n));
  const tint = () => save.paint || look(save.hero).color;
  const TRAIL_STEP = 30; // 每攒这么多星星，多一种拖尾
  const trailMax = () => Math.min(4, 1 + Math.floor(save.stars / TRAIL_STEP)); // 第一种一开始就有

  const hit = (x, y, bx, by, r) => U.dist(x, y, bx, by) < r;
  const total = () => IDS.reduce((n, id) => n + (save.stickers[id] ? 1 : 0), 0);
  // 角色的属性（speed 速度、gear 起落架高、flair 飞行特效、color 代表色、sup 形态名、bump 撞云得几颗星、top 头顶高、blade/tip 桨叶）
  // 都从这里读，会跟着孩子选的形态变
  const look = id => CP.hero.now(id);
  // 换成下一种形态，立即存档
  function nextForm(id) {
    const all = CP.hero.forms(id), f = all[(all.indexOf(save.form[id] || 'base') + 1) % all.length];
    if (f === 'base') delete save.form[id]; else save.form[id] = f;
    CP.persist(); CP.hero.warm(id);
  }
  const portrait = (ctx, id, x, y, r, o) => CP.hero.portrait(ctx, id, x, y, r, o); // 圆形头像
  // 画主角、伙伴一律用 hero / buddy / stand / portrait，场景里不直接调用 CP.hero.draw
  const hero = (ctx, x, y, s, o) => CP.hero.draw(ctx, save.hero, x, y, s, { paint: save.paint, hat: save.hat, ...o });
  // 伙伴：各戴各的帽子、各用各的颜色，由引擎按角色去找（heroes.js 的 outfit）
  const buddy = (ctx, id, x, y, s, o) => id === save.hero ? hero(ctx, x, y, s, o) : CP.hero.draw(ctx, id, x, y, s, o);
  // 从中心到落脚点的距离：起落架各不相同，变成机器人后都一样高
  const legs = (id, m) => U.lerp(look(id).gear, 135, U.ease(m || 0));
  const stand = (ctx, id, x, foot, s, o) => buddy(ctx, id, x, foot - legs(id, o.morph) * s, s, o);
  // 配音按需加载；没网、加载失败都不影响流程
  const loadVoice = id => { try { return Promise.resolve(CP.audio.loadVoice && CP.audio.loadVoice(id)).catch(() => {}); } catch { return Promise.resolve(); } };
  // 提前下载：set 是一组 L() 台词，by 的取某位主角那一套
  const wordsOf = (id, ...sets) => sets.flatMap(q => { if (q && q.by) q = saysOf(q, id); return q && q.list ? q.list.map(t => [q.who === 'hero' ? id : q.who, t]) : []; });
  const readyHero = () => CP.audio.preload(wordsOf(save.hero, T.hello, T.pick, T.go, T.land, T.landed, T.morph, T.praise, T.cheer, T.seed, T.gear, T.superOn, T.superOff, T.medal, ...Object.values(T)));
  const readyGame = id => CP.audio.preload([...CP.linesOf(id), ...wordsOf(save.hero, ...Object.values(ISLANDS[id] || MISSIONS[id] || {}))]);
  const tapHand = (ctx, x, y) => CP.art.hand(ctx, x, y, { press: CP.time % 1 < 0.5 });
  const click = (scene, params) => { CP.audio.sfx('click'); CP.go(scene, params); };
  // 去做任务：换成擅长它的主角，从地图上飞到那座小岛再开始（见 map.js 的 trip）；任务还没准备好时只响一声
  const start = id => { if (!CP.minigames[id]) return CP.audio.sfx('pop'); borrow(id); click('map', { to: id }); };
  const homeHit = (x, y) => hit(x, y, W - 65, 62, 60);

  function text(ctx, s, x, y, size, color = '#fff', stroke = '#2f7d86') {
    ctx.save();
    // 手机上字不能小于 17 像素；字落在整像素上，边缘才利落
    const m = ctx.getTransform(), k = CP.view.k;
    if (!m.b && ctx.canvas.id === 'game') { size = Math.min(size * 1.3, Math.max(size, 17 / k)); size = Math.round(size * m.a) / m.a; x = (Math.round(x * m.a + m.e) - m.e) / m.a; y = (Math.round(y * m.d + m.f) - m.f) / m.d; }
    ctx.font = `900 ${size}px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.17; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y);
    ctx.fillStyle = color; ctx.fillText(s, x, y);
    ctx.restore();
  }
  function disc(ctx, x, y, r, fill, on) {
    ctx.save(); ctx.fillStyle = fill; ctx.strokeStyle = on ? '#2f7d86' : '#ffffffcc'; ctx.lineWidth = on ? 10 : 6;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
  }

  // 被点到的角色做一个小动作
  const TRICKS = ['spin', 'jump', 'hide'];
  const actor = () => ({ trick: '', t: 0, n: 0 });
  function poke(a) { a.trick = TRICKS[a.n++ % 3]; a.t = 0; CP.audio.sfx('pop'); }
  const TRICK_T = { spin: 1.2, jump: 1, hide: 2.5 };
  function stepActor(a, dt) { if (a.trick && (a.t += dt / TRICK_T[a.trick]) >= 1) a.trick = ''; }
  const acted = (a, o) => a.trick ? { ...o, trick: a.trick, tt: a.t } : o;

  // 桨叶拖尾：1 亮片 2 泡泡 3 小星星 4 彩带
  const RAIN = ['#ff8f6b', '#ffcf4a', '#a9dd5b', '#6bb8ff'];
  function drawTrail(ctx, kind, pts) {
    if (!kind) return;
    ctx.save();
    if (kind === 4) {
      ctx.lineWidth = 9; ctx.lineCap = ctx.lineJoin = 'round'; ctx.globalAlpha = 0.75;
      RAIN.forEach((c, k) => {
        ctx.strokeStyle = c; ctx.beginPath();
        pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y + k * 9 - 14));
        ctx.stroke();
      });
    } else pts.forEach((p, i) => {
      if (i % 4) return;
      const k = (i + 1) / pts.length, y = p.y + Math.sin(p.n) * 26;
      ctx.globalAlpha = k * 0.9;
      if (kind === 3) CP.art.star(ctx, p.x, y, 7 + 10 * k, {});
      else {
        ctx.beginPath();
        if (kind === 1) { // 会翻面的小菱形，一闪一闪
          const r = 6 + 11 * k, w = r * (0.25 + 0.6 * Math.abs(Math.cos(p.n * 1.7 + CP.time * 5)));
          ctx.moveTo(p.x, y - r); ctx.lineTo(p.x + w, y); ctx.lineTo(p.x, y + r); ctx.lineTo(p.x - w, y); ctx.closePath();
          ctx.fillStyle = i % 8 ? save.paint || '#ffd84d' : '#ffffff'; ctx.fill(); ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 2; ctx.stroke();
        }
        else { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.fillStyle = '#ffffff55'; ctx.arc(p.x, y, 5 + 11 * k, 0, TAU); ctx.fill(); ctx.stroke(); }
      }
    });
    ctx.restore();
  }

  // ---------- 任务图案与奖章 ----------
  const INK = '#22304d';
  function shape(ctx, fill, w, path) {
    ctx.beginPath(); path(); ctx.fillStyle = fill; ctx.fill();
    if (w) { ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.stroke(); }
  }
  const poly = (ctx, ...p) => () => { p.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](q[0], q[1])); ctx.closePath(); };
  // 图案画在 100×100 的格子里，r 是半径
  function emblem(ctx, id, x, y, r) {
    ctx.save(); ctx.translate(x, y); ctx.scale(r / 50, r / 50); ctx.lineJoin = ctx.lineCap = 'round';
    if (MISSIONS[id].emblem) MISSIONS[id].emblem(ctx, { shape, poly });
    else CP.art.star(ctx, 0, 0, 42, { glow: false, face: true });
    ctx.restore();
  }
  function medal(ctx, id, x, y, r, o = {}) {
    const lock = o.locked;
    ctx.save(); ctx.translate(x, y); ctx.scale(r / 100, r / 100); ctx.lineJoin = 'round';
    for (const k of [-1, 1]) { // 绶带
      ctx.save(); ctx.scale(k, 1); ctx.rotate(-0.3);
      shape(ctx, lock ? '#c3ccd8' : MISSIONS[id].color, lock ? 0 : 6, poly(ctx, [-24, 60], [28, 60], [28, 158], [2, 138], [-24, 158])); ctx.restore();
    }
    shape(ctx, lock ? '#d5dce8' : '#ffc63d', lock ? 0 : 6, () => { for (let i = 0; i <= 48; i++) { const q = 96 + Math.cos(i * TAU / 4) * 6, t = i * TAU / 48; ctx.lineTo(Math.cos(t) * q, Math.sin(t) * q); } ctx.closePath(); });
    if (lock) shape(ctx, '#eef1f7', 0, () => ctx.arc(0, 0, 74, 0, TAU));
    else {
      shape(ctx, '#fff0a8', 0, () => ctx.arc(0, 0, 83, 0, TAU));
      const g = ctx.createLinearGradient(0, -74, 0, 74); g.addColorStop(0, '#e4f6ff'); g.addColorStop(1, '#9bd3f2');
      shape(ctx, g, 5, () => ctx.arc(0, 0, 73, 0, TAU));
    }
    if (lock) ctx.globalAlpha = 0.28;
    emblem(ctx, id, 0, 0, 56);
    if (!lock) { ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 85, 3.5, 4.3); ctx.stroke(); }
    ctx.restore();
  }
  // 任务入口的内容：谁来做 + 做什么；中心点 x,y，约 130×100
  function missionFace(ctx, id, x, y, k) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    const { crew, by } = MISSIONS[id];
    if (crew) {
      crew.slice(0, 4).forEach((h, i) => portrait(ctx, h, i % 2 ? 37 : -37, i > 1 ? 30 : -30, 24, { happy: true }));
      emblem(ctx, id, 0, 0, 27);
    } else if (!by) emblem(ctx, id, 0, 0, 48);
    else { emblem(ctx, id, 19, 17, 37); portrait(ctx, by, -30, -26, 29, { happy: true }); }
    ctx.restore();
  }

  // ---------- 换主角、来访的朋友、小玩具 ----------
  // 换主角：立即存档，主角不会同时是伙伴
  function setHero(id) {
    if (id === save.hero) return;
    save.mates = save.mates.filter(k => k !== id);
    save.looks[save.hero] = { ...save.looks[save.hero], hat: save.hat, paint: save.paint, trail: save.trail }; // 每位主角各有一套打扮：先收好这一位的，再换上那一位的
    const mine = save.looks[id] || {}; save.hat = typeof mine.hat === 'string' ? mine.hat : ''; save.paint = /^#[0-9a-f]{6}$/i.test(mine.paint) ? mine.paint : ''; save.trail = Number.isFinite(mine.trail) ? mine.trail : Math.min(1, trailMax());
    save.hero = id; CP.persist(); CP.hero.warm(id); readyHero();
  }
  // 任务由擅长的主角去做：先记下孩子选的主角和伙伴，回到地图再换回来
  function borrow(job) { const by = MISSIONS[job].by; if (!by || by === save.hero) return; state.own = state.own || { hero: save.hero, mates: [...save.mates] }; setHero(by); }
  function giveBack() { const o = state.own; if (!o) return; state.own = null; setHero(o.hero); save.mates = o.mates; CP.persist(); }
  const friends = id => IDS.filter(k => k !== id && save.stickers[k]);
  // 小玩具静止时的样子，s 是大小
  const still = s => ({ s, t: CP.time, q: 99, n: 0 });

  // ---------- 翻页 ----------
  // 翻页箭头：上下页共用返回图标的样子，朝右的镜像
  // list：[[x, y, 1], [x, y, -1]] 左右箭头；faces：箭头旁边头像的位置，也能点
  function flips(ctx, page, n, list) {
    list.forEach(([x, y, d], i) => {
      if (i ? page >= n - 1 : page <= 0) return;
      ctx.save(); ctx.translate(x + Math.sin(CP.time * 4) * 4 * -d, y); ctx.scale(d, 1); CP.art.icon(ctx, 'back', 0, 0, 38); ctx.restore();
    });
  }
  const flipHit = (x, y, page, n, list, faces) => {
    const i = list.findIndex(([a, b], k) => (k ? page < n - 1 : page > 0) && (hit(x, y, a, b, 56) || (faces && hit(x, y, ...faces[k], 42))));
    return i < 0 ? 0 : i ? 1 : -1;
  };
  // 左右滑动翻页：手指按下先不动作，横着拖动时画面跟手，抬手才决定是翻页还是点击，滑过就不会误点
  // off：每一排现在偏移多少；zone：按在哪一排（空的不能滑）
  const sw = { zone: '', held: false, drag: false, gone: false, x: 0, y: 0, base: 0, t: 0, off: {} };
  const pitch = () => W + CP.view.mx * 2 + 40; // 相邻两页隔多远
  function swReset() { Object.assign(sw, { held: false, drag: false, off: {} }); }
  function swDown(x, y, zone) { Object.assign(sw, { zone, held: true, drag: false, gone: false, x, y, base: sw.off[zone] || 0, t: CP.time }); }
  function swMove(x, y, can) { // can：[能往前翻, 能往后翻]
    if (!sw.held) return;
    const dx = x - sw.x;
    if (!sw.drag && Math.abs(y - sw.y) > 60) sw.gone = true;
    if (!sw.drag && sw.zone && Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(y - sw.y)) sw.drag = true;
    if (sw.drag) sw.off[sw.zone] = sw.base + dx * (can[dx < 0 ? 1 : 0] ? 1 : 0.25); // 到头了还能拖一点，有弹性
  }
  // 返回 'tap' 点击 / -1、1 翻页 / 0 什么都不做
  function swUp(x, can) {
    if (!sw.held) return 0;
    sw.held = false;
    if (!sw.drag) return sw.gone ? 0 : 'tap';
    sw.drag = false;
    const dx = x - sw.x, d = dx < 0 ? 1 : -1;
    if (!can[d > 0 ? 1 : 0] || !(Math.abs(dx) > 130 || (Math.abs(dx) > 45 && CP.time - sw.t < 0.35))) return 0;
    return d;
  }
  // 翻到新的一页：新页从屏幕外接着滑进来
  function swTurn(zone, d) { sw.off[zone] = (sw.off[zone] || 0) + d * pitch(); CP.audio.sfx('whoosh'); }
  function swStep(dt) { for (const k in sw.off) if (!(sw.drag && sw.zone === k)) { sw.off[k] *= Math.exp(-dt * 11); if (Math.abs(sw.off[k]) < 0.5) sw.off[k] = 0; } }
  // 画当前页，滑动时再画旁边那页；draw(第几页的偏移)
  function swDraw(ctx, zone, draw) {
    const o = sw.off[zone] || 0;
    for (const d of o > 0 ? [0, -1] : o < 0 ? [0, 1] : [0]) { ctx.save(); ctx.translate(Math.round(o + d * pitch()), 0); draw(d); ctx.restore(); }
  }
  // 提示小手：从右往左划一下
  function swHand(ctx, y) { const k = U.ease((CP.time * 0.6) % 1 * 1.35); CP.art.hand(ctx, W / 2 + 170 - k * 340, y, { press: true }); }

  CP.flow = {
    state, at, TAU, INK, // 共享数据、横竖取值、常数
    L, each, talk, voice, T, words, wordsOf, readyHero, readyGame, loadVoice, // 台词
    HEROES, ISLANDS, IDS, MISSIONS, MIDS, TEAMS, jobsOf, jobs, fewest, mates, friends, setHero, borrow, giveBack, // 名单
    TRAIL_STEP, trailMax, total, pageOf, pages, // 存档换算、分页
    look, nextForm, tint, hero, buddy, stand, portrait, // 角色
    text, disc, shape, poly, emblem, medal, missionFace, drawTrail, still, tapHand, // 画法
    actor, poke, stepActor, acted, // 点一下做个小动作
    hit, homeHit, click, start, // 点击与跳转
    flips, flipHit, sw, swReset, swDown, swMove, swUp, swTurn, swStep, swDraw, swHand, // 翻页
    openParent() {}, // parent.js 装上真正的实现
  };
})();
