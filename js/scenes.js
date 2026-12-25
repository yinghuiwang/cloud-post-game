// 场景流程：标题 → 地图 → 飞行 → 降落变身 → 小游戏 → 庆祝；另有机库、任务、打扮、贴纸册、乐园、休息
(() => {
  const CP = window.CP = window.CP || {};
  const { util: U, scenes, save } = CP;
  // 横版 1280×720、竖版 720×1280 两套排版：at(横, 竖) 取当前要用的那个；X/Y 按比例换算横版坐标
  let W = CP.W, H = CP.H;
  const at = (wide, tall) => CP.tall ? tall : wide;
  const TAU = Math.PI * 2;

  // ---------- 台词：全部固定文本，登记后由配音工具统一生成 ----------
  const book = CP.lines = CP.lines || [];
  const L = (who, ...list) => {
    for (const text of list) book.push({ who, text });
    return { who, list, last: -1 };
  };
  const HEROES = CP.heroIds, INFO = CP.hero.info;
  // 每位主角各有一套说法，写在 js/heroes/<id>.js 的 lines 里；没写的用这里的通用句
  const COMMON = {
    hello: () => ['小队长，你来啦！我们出发吧！'], me: h => ['小队长好，我是' + h.name + '！'], join: () => ['好呀，一起去！'],
    mate: () => ['一起飞，真开心！'], tickle: () => ['哈哈哈，好痒呀！'], go: () => ['准备好啦，用手指带我飞吧！'],
    superGo: h => [(h.sup || '超级飞甲') + '，展开！'], morph: () => ['看我变身！'], praise: () => ['小队长，你真棒！'],
  };
  const each = key => {
    const by = {};
    for (const id of HEROES) by[id] = L(id, ...((INFO[id].lines || {})[key] || COMMON[key](INFO[id])));
    return { by };
  };
  // 同一组里不连续说同一句；id 指定由谁来说，默认当前主角
  const talk = (set, id) => {
    if (set.by) set = set.by[id || save.hero];
    let i = Math.floor(Math.random() * set.list.length);
    if (i === set.last) i = (i + 1) % set.list.length;
    set.last = i;
    return CP.audio.say(set.list[i], { who: set.who });
  };
  // 有家人录音就播录音，没有就用角色配音
  const voice = async (slot, set) => { if (!await CP.audio.rec.play(slot)) await talk(set); };

  const T = {
    hello: each('hello'),
    // 机库里的亮相
    me: each('me'),
    join: each('join'),
    mate: each('mate'),
    tickle: each('tickle'),
    go: each('go'),
    storm: L('hero', '咦，乌云在生闷气，我们靠近点，吹吹它！'),
    stormOk: L('hero', '呼——！哇，彩虹出来啦！'),
    bird: L('hero', '有只小鸟！停在它旁边，陪陪它吧。'),
    birdOk: L('hero', '小鸟跟我们一起飞啦！'),
    balloon: L('hero', '气球上挂着礼物，快去接住它！'),
    balloonOk: L('hero', '接到啦！里面全是亮晶晶的星星！'),
    seed: L('hero', '哇，是能量核！快接住它！'),
    superGo: each('superGo'),
    superOn: L('hero', '呼——！飞得好快呀！冲过灯环！', '抓稳咯，我们加速啦！'),
    superOff: L('hero', '嘿嘿，变回来啦！刚才真痛快！'),
    land: L('hero', '看到停机坪了吗？带我轻轻落下去。', '到啦到啦！把我放到停机坪上吧！'),
    landed: L('hero', '稳稳落地！点点我，我要变身啦！'),
    morph: each('morph'),
    cheer: L('hero', '小队长，你真棒！这张贴纸送给你！', '哇，我们做到啦！来，抱一个！', '有你帮忙，真是太好啦！'),
    medal: L('hero', '小队长，你真棒！这枚奖章送给你！', '哇，我们做到啦！来，抱一个！', '有你帮忙，真是太好啦！'),
    praise: each('praise'),
    hatNew: L('hero', '看，这是送给我们的新帽子！', '哇，新帽子！戴上试一试！'),
    toyNew: L('hero', '奖章里藏着一个小玩具！点一点，拿去玩吧！'),
    unlock: L('hero', '星星罐装满啦！我的桨叶会画画咯！'),
    all: L('boss', '嗬嗬嗬，五座小岛都有好天气啦！小队长，我给你敬个礼！'),
    rest: L('hero', '哈——啊，我的桨叶有点累了。我们喝口水，看看远远的地方吧。', '飞了好久呀，我想眯一会儿。你也去伸个大懒腰吧！'),
    lamps: L('hero', '点一点小灯，帮大家关灯睡觉吧。'),
    night: L('hero', '灯都关好啦。晚安，小队长。'),
    wake: L('hero', '睡饱啦！小队长，我又有力气咯！'),
    pick: L('hero', '下一个包裹，送给谁呢？', '想去哪座小岛，点一点吧！', '嗯……这次飞去哪儿好呢？'),
    hangar: L('hero', '欢迎来到机库！点一点，今天谁来当主角呀？', '想带上谁一起飞？点一点小加号吧！'),
    book: L('hero', '这是我们的贴纸，点一点，听听是谁送的！'),
    bookEmpty: L('hero', '送完包裹，就能得到亮晶晶的贴纸哦！'),
    locked: L('hero', '这张还在小岛上等我们呢！'),
    medalLocked: L('hero', '做完这个任务，奖章就是我们的啦！'),
    paint: L('hero', '帮我打扮打扮吧！点我，我还会变身哦！'),
    pretty: L('hero', '哇，我好喜欢这个！', '嘿嘿，我是不是很神气？', '换上新的，我觉得能飞得更高！'),
    hatLocked: L('hero', '送完这座岛的包裹，就能戴这顶帽子啦！'),
    trailLocked: L('hero', '再接一些星星，就能用这个啦！'),
    toys: L('hero', '你来当导演！想让谁站在这里呀？'),
    two: L('hero', '两个人一起玩，更好玩！大人和宝贝轮流来！'),
    one: L('hero', '好呀，小队长自己来！'),
  };

  const ISLANDS = CP.islands = {
    rain: { name: '萝卜岛', x: 225, y: 285,
      ask: L('rain', '我的萝卜渴得弯了腰，快帮帮它们吧！', '太阳太晒啦，萝卜们想喝水！', '小队长，你带小雨云来了吗？太好啦！'),
      thanks: L('rain', '萝卜喝饱啦，胖得都抱不动咯！', '嘻嘻，晚上我们喝萝卜汤！', '谢谢小队长！我高兴得想蹦高高！'),
      poke: L('rain', '别挠啦，我的耳朵会打结！', '嘿嘿，看我蹦！'),
      visit: L('rain', '我也来玩啦！我给大家带了萝卜！') },
    hoist: { name: '雪糕山', x: 500, y: 480,
      ask: L('hoist', '小企鹅滑到山下面，爬不上来啦！', '宝宝们玩滑梯，滑得太远啦！', '快来快来，小家伙们等你去接呢！'),
      thanks: L('hoist', '宝宝们都回家了，抱一抱！', '小吊篮真厉害，谢谢你们！', '太好了，一个都没少！'),
      poke: L('hoist', '是我啦，我的肚子咕噜噜叫了！', '哎呀，我滑了一跤，哈哈！'),
      visit: L('hoist', '我摇摇摆摆，走了好远来看你们！') },
    stars: { name: '星星岛', x: 660, y: 225,
      ask: L('stars', '星星打瞌睡，忘记亮起来了。', '嘘……你能把星星轻轻叫醒吗？', '天好黑呀，我找不到我的小枕头啦。'),
      thanks: L('stars', '哇，天空像撒了糖一样亮！', '真美呀，我都舍不得睡觉了。', '谢谢你们，今晚一定有好梦。'),
      poke: L('stars', '呼……啊，我没有睡着哦！', '嘘，我在找一颗打呼噜的星星。'),
      visit: L('stars', '我睡醒啦，来看看热闹。') },
    shells: { name: '贝壳湾', x: 850, y: 490,
      ask: L('shells', '贝壳想唱歌，谁来和它们一起唱？', '嚓嚓嚓！音乐会要开始啦！', '快竖起小耳朵，听听贝壳唱什么！'),
      thanks: L('shells', '真好听，我的钳子都跳起舞啦！', '再来一首，再来一首！', '你们是最棒的小乐队！'),
      poke: L('shells', '让开让开，我要横着走啦！', '嘿，跟我的钳子击个掌！'),
      visit: L('shells', '我一路横着走过来的，嚓嚓嚓！') },
    bridge: { name: '积木岛', x: 1065, y: 275,
      ask: L('bridge', '小桥缺了几块，我过不去呀。', '哎呀，桥上怎么有好多洞洞？', '你能帮我把小桥拼好吗？'),
      thanks: L('bridge', '桥修好了，我可以去找朋友啦！', '真结实！我跺跺脚都不怕！', '谢谢你，你是了不起的小工程师！'),
      poke: L('bridge', '呜——！我的鼻子会吹喇叭！', '呵呵，你挠到我的大耳朵啦。'),
      visit: L('bridge', '我走过小桥，来找你们玩啦！') },
  };
  const IDS = Object.keys(ISLANDS);
  const BOSS = L('boss', '嗬嗬，我的帽子有没有戴歪呀？', '有信吗？有信吗？我来送信啦！');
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
  const BLADES = ['', '#ff7f5c', '#ffe04f', '#6bb8ff', '#a9dd5b', '#ffffff']; // 桨叶颜色，'' 为原色
  const tint = () => save.paint || INFO[save.hero].color;
  const TRAIL_STEP = 30; // 每攒这么多星星，多一种拖尾
  const trailMax = () => Math.min(4, Math.floor(save.stars / TRAIL_STEP));

  const hit = (x, y, bx, by, r) => U.dist(x, y, bx, by) < r;
  const total = () => IDS.reduce((n, id) => n + (save.stickers[id] ? 1 : 0), 0);
  const level = id => Math.min(3, save.stickers[id] || 0);
  const hero = (ctx, x, y, s, o) => CP.hero.draw(ctx, save.hero, x, y, s, { paint: save.paint, hat: save.hat, ...o });
  // 伙伴；帽子和桨叶颜色只属于主角
  const buddy = (ctx, id, x, y, s, o) => id === save.hero ? hero(ctx, x, y, s, o) : CP.hero.draw(ctx, id, x, y, s, o);
  // 从中心到落脚点的距离：起落架各不相同，变成机器人后都一样高
  const legs = (id, m) => U.lerp(INFO[id].gear, 135, U.ease(m || 0));
  const stand = (ctx, id, x, foot, s, o) => buddy(ctx, id, x, foot - legs(id, o.morph) * s, s, o);
  // 配音按需加载；没网、加载失败都不影响流程
  const loadVoice = id => { try { return Promise.resolve(CP.audio.loadVoice && CP.audio.loadVoice(id)).catch(() => {}); } catch { return Promise.resolve(); } };
  // 提前下载：set 是一组 L() 台词，by 的取某位主角那一套
  const wordsOf = (id, ...sets) => sets.flatMap(q => { if (q && q.by) q = q.by[id]; return q && q.list ? q.list.map(t => [q.who === 'hero' ? id : q.who, t]) : []; });
  const readyHero = () => CP.audio.preload(wordsOf(save.hero, T.hello, T.pick, T.go, T.land, T.landed, T.morph, T.praise, T.cheer, T.seed, T.superGo, T.superOn, T.superOff, T.medal, ...Object.values(T)));
  const readyGame = id => CP.audio.preload([...CP.linesOf(id), ...wordsOf(save.hero, ...Object.values(ISLANDS[id] || MISSIONS[id] || {}))]);
  const tapHand = (ctx, x, y) => CP.art.hand(ctx, x, y, { press: CP.time % 1 < 0.5 });
  const click = (scene, params) => { CP.audio.sfx('click'); CP.go(scene, params); };
  // 去做任务；任务还没准备好时只响一声
  const start = id => { if (CP.minigames[id]) click('ready', { id }); else CP.audio.sfx('pop'); };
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
      crew.slice(0, 4).forEach((h, i) => CP.hero.portrait(ctx, h, i % 2 ? 37 : -37, i > 1 ? 30 : -30, 24, { happy: true }));
      emblem(ctx, id, 0, 0, 27);
    } else if (!by) emblem(ctx, id, 0, 0, 48);
    else { emblem(ctx, id, 19, 17, 37); CP.hero.portrait(ctx, by, -30, -26, 29, { happy: true }); }
    ctx.restore();
  }

  // ---------- 标题 ----------
  let titleT = 0, warmed = false;
  // 当前主角先准备好，其余分批，不卡开场
  function warmUp() {
    if (warmed) return;
    warmed = true;
    CP.hero.warm(save.hero);
    HEROES.filter(k => k !== save.hero).forEach((k, i) => setTimeout(() => CP.hero.warm(k), 500 + i * 450));
    [save.hero, ...mates()].forEach(loadVoice); readyHero();
  }
  // 换主角：立即存档，主角不会同时是伙伴
  function setHero(id) {
    if (id === save.hero) return;
    save.mates = save.mates.filter(k => k !== id);
    save.hero = id; CP.persist(); CP.hero.warm(id); readyHero();
  }
  let WING, STAR; // STAR：标题页主角 [x, y, 大小]
  let wing = [], picked = 0; // 标题页的三位伙伴，点谁谁当主角；picked 是点中后过了多久
  scenes.title = {
    enter() {
      titleT = 0; picked = 0; warmUp(); CP.audio.music('title');
      const rest = HEROES.filter(k => k !== save.hero), at = Math.floor(Math.random() * rest.length); // 每次来的伙伴不一样
      wing = rest.slice(at).concat(rest.slice(0, at)).slice(0, 3);
    },
    update(dt) { titleT += dt; if (picked && (picked += dt) > 1.9) this.leave(); },
    leave() { picked = 0; click('map', { hello: true }); },
    draw(ctx) {
      CP.art.sky(ctx, 'title', CP.time * 40);
      wing.forEach((id, i) => { // 伙伴们一架架飞进来
        const [x, y, s] = WING[i], k = 1 - U.ease((titleT - 0.9 - i * 0.35) / 1.1);
        buddy(ctx, id, x + (i ? 1 : -1) * k * (480 + CP.view.mx) + Math.sin(CP.time * 0.9 + i * 2) * 16, y + Math.sin(CP.time * 1.7 + i * 2) * 12, s, { mode: 'heli', happy: true });
      });
      hero(ctx, STAR[0] + Math.sin(CP.time * 0.8) * 24, STAR[1] + Math.sin(CP.time * 2) * 12, STAR[2], { morph: picked ? U.clamp((picked - 0.1) / 1, 0, 1) : 0, happy: true, tilt: picked ? 0 : Math.sin(CP.time * 0.8) * 0.05 });
      text(ctx, '云朵快递队', W / 2, at(110, 170), at(104, 118));
      CP.art.icon(ctx, 'play', W / 2, at(612, 1110), at(76, 92) + Math.sin(CP.time * 4) * 5);
      if (titleT > 5 && !picked) { // 小手轮流指：出发、换一位主角
        const i = Math.floor((titleT - 5) / 3) % 4;
        if (i % 2 && wing[i >> 1]) tapHand(ctx, WING[i >> 1][0] + 30, WING[i >> 1][1] + 25); else tapHand(ctx, W / 2 + 30, at(637, 1140));
      }
    },
    down(x, y) {
      const i = picked || titleT < 1 ? -1 : WING.findIndex(([a, b, s], k) => wing[k] && hit(x, y, a, b, 190 * s));
      if (i < 0) return this.leave();
      const old = save.hero;
      setHero(wing[i]); loadVoice(save.hero); wing[i] = old; picked = 0.01;
      CP.audio.sfx('transform'); CP.fx.burst(WING[i][0], WING[i][1], tint(), 18); CP.fx.burst(STAR[0], STAR[1], tint(), 26);
    },
  };

  // ---------- 地图 ----------
  let two = false; // 两人轮流
  const map = { idle: 0, gear: 0, said: 0, puffs: [], spots: [] };
  let SPOTS, ISLE, HOME, MB; // 任务气泡：主角专长、一起出动；同类有好几个时推荐做得最少的
  const spotId = i => map.spots[i];
  const suggest = () => IDS.find(id => !save.stickers[id]) || IDS[Math.floor(CP.time / 5) % IDS.length];
  scenes.map = {
    enter(p) {
      Object.assign(map, { idle: 0, gear: 0, said: 0, puffs: [], spots: [fewest(jobsOf(save.hero)), fewest(TEAMS)] });
      CP.audio.music('map');
      talk(p.hello ? T.hello : p.wake ? T.wake : T.pick);
    },
    update(dt) {
      map.idle += dt;
      for (const c of map.puffs) c.t += dt;
      map.puffs = map.puffs.filter(c => c.t < 1.6);
      if (map.idle > 14 && map.said < 2) { map.said++; map.idle = 5; talk(T.pick); }
      if (map.gear && (map.gear += dt) > 1.5) { map.gear = 0; openParent(); }
    },
    draw(ctx) {
      CP.art.sky(ctx, 'map', CP.time * 12);
      const tip = suggest();
      for (const c of map.puffs) {
        ctx.save(); ctx.globalAlpha = Math.min(1, (1.6 - c.t) * 2);
        CP.art.cloud(ctx, c.x, c.y - c.t * 50, 0.5 * U.ease(c.t * 5), { face: true }); ctx.restore();
      }
      for (const id of IDS) {
        const i = ISLANDS[id], [ix, iy] = ISLE[id], y = iy + Math.sin(CP.time * 1.3 + ix) * 7;
        CP.art.island(ctx, id, ix, y, 1, { done: !!save.stickers[id], level: level(id), pulse: id === tip });
        text(ctx, i.name, ix, iy + 114, 30); // 字不跟着飘，看得清
      }
      SPOTS.forEach(([x, y0], i) => {
        const id = spotId(i);
        if (!id) return;
        const y = y0 + Math.sin(CP.time * 1.6 + i * 2) * 8;
        ctx.save(); ctx.strokeStyle = MISSIONS[id].color;
        shape(ctx, '#ffffffe8', 0, () => ctx.arc(x, y, 66, 0, TAU)); ctx.lineWidth = 7; ctx.stroke(); ctx.restore();
        missionFace(ctx, id, x, y, 0.96);
        text(ctx, MISSIONS[id].name, x, y0 + 90, 25, '#fff', MISSIONS[id].color);
      });
      // 机库小屋
      ctx.save(); ctx.lineJoin = 'round'; ctx.translate(0, HOME);
      shape(ctx, '#ff9f5c', 6, () => { ctx.moveTo(8, 696); ctx.lineTo(8, 570); ctx.quadraticCurveTo(12, 490, 95, 488); ctx.quadraticCurveTo(178, 490, 182, 570); ctx.lineTo(182, 696); ctx.closePath(); });
      shape(ctx, '#fff3d2', 5, () => { ctx.moveTo(24, 696); ctx.lineTo(24, 576); ctx.quadraticCurveTo(28, 510, 95, 508); ctx.quadraticCurveTo(162, 510, 166, 576); ctx.lineTo(166, 696); ctx.closePath(); });
      ctx.restore();
      CP.hero.pad(ctx, 95, 670 + HOME, 0.56, {});
      stand(ctx, save.hero, 95, 672 + HOME - Math.abs(Math.sin(CP.time * 1.5)) * 5, 0.5, { morph: 0, happy: true });
      mates().forEach((id, i, all) => CP.hero.portrait(ctx, id, 95 + (i - (all.length - 1) / 2) * 50, 486 + HOME, 24, { happy: true }));
      CP.art.icon(ctx, 'hat', MB[0], MB[4], 52);
      CP.art.icon(ctx, 'two', MB[1], MB[4], 52);
      if (two) { ctx.save(); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(MB[1], MB[4], 60, 0, TAU); ctx.stroke(); ctx.restore(); }
      CP.art.icon(ctx, 'album', MB[2], MB[4], 52);
      CP.art.icon(ctx, 'book', MB[3], MB[4], 52);
      CP.art.icon(ctx, 'gear', W - 65, 62, 38);
      if (map.gear) {
        ctx.save(); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.arc(W - 65, 62, 48, -TAU / 4, -TAU / 4 + TAU * map.gear / 1.5); ctx.stroke(); ctx.restore();
      }
      if (map.idle > 5) tapHand(ctx, ISLE[tip][0] + 20, ISLE[tip][1] + 20);
    },
    down(x, y) {
      map.idle = 0;
      if (hit(x, y, W - 65, 62, 55)) { map.gear = 0.01; return; }
      if (hit(x, y, MB[3], MB[4], 64)) return click('book');
      if (hit(x, y, MB[2], MB[4], 64)) return click('toys');
      if (hit(x, y, MB[0], MB[4], 62)) return click('paint');
      if (hit(x, y, MB[1], MB[4], 62)) { two = !two; CP.audio.sfx('good'); talk(two ? T.two : T.one); return; }
      if (x < 184 && y > 462 + HOME) return click('hangar');
      const m = SPOTS.findIndex(([a, b], i) => spotId(i) && hit(x, y, a, b, 78));
      if (m >= 0) { CP.fx.burst(x, y, MISSIONS[spotId(m)].color); return start(spotId(m)); }
      const id = IDS.find(k => hit(x, y, ...ISLE[k], 125));
      if (id) { CP.audio.sfx('pop'); CP.fx.burst(x, y); CP.go('fly', { id }); return; }
      CP.audio.sfx('pop');
      if (map.puffs.length < 8) map.puffs.push({ x, y, t: 0 });
    },
    up() { map.gear = 0; },
  };

  // ---------- 机库：选主角、带伙伴、接任务 ----------
  // 机位：横版一排四个，竖版两排各两个；每个机位里各样东西的高度都相对坪面
  const BAY = i => CP.tall ? 185 + i % 2 * 350 : 175 + i * 310, bayY = i => CP.tall ? 400 + (i >> 1) * 415 : 392, LINK = 130;
  const hg = { idle: 0, show: 9, m: {}, hop: {}, pick: 0, page: 0, jobs: 0 };
  const row = () => pageOf(HEROES, hg.page, 4); // 一页站四位
  // 翻页箭头：上下页共用返回图标的样子，朝右的镜像
  let FLIP, FACE, BFLIP, JOBS;
  function flips(ctx, page, n, list = FLIP) {
    list.forEach(([x, y, d], i) => {
      if (i ? page >= n - 1 : page <= 0) return;
      ctx.save(); ctx.translate(x + Math.sin(CP.time * 4) * 4 * -d, y); ctx.scale(d, 1); CP.art.icon(ctx, 'back', 0, 0, 38); ctx.restore();
    });
  }
  const flipHit = (x, y, page, n, list = FLIP) => {
    const i = list.findIndex(([a, b], k) => (k ? page < n - 1 : page > 0) && (hit(x, y, a, b, 56) || (list === FLIP && hit(x, y, ...FACE[k], 42))));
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

  function drawHangar(ctx) {
    ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
    const g = ctx.createLinearGradient(0, 0, 0, 380); g.addColorStop(0, '#ffe3ae'); g.addColorStop(1, '#fff6e0');
    ctx.fillStyle = g; CP.flood(ctx, 0, 380);
    const top = CP.frame().t, X = x => x / 1280 * W;
    ctx.strokeStyle = '#f3d093'; ctx.lineWidth = 3; // 墙板
    const ex = CP.bleed();
    for (let x = 40 - Math.ceil(ex / 80) * 80; x < W + ex; x += 80) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, 350); ctx.stroke(); }
    // 敞开的大门，外面是天空
    const dl = at(170, 45), dr = W - dl, door = () => { ctx.moveTo(dl, 352); ctx.lineTo(dl, 190); ctx.quadraticCurveTo(dl + 20, 48, W / 2, 42); ctx.quadraticCurveTo(dr - 20, 48, dr, 190); ctx.lineTo(dr, 352); ctx.closePath(); };
    ctx.save(); ctx.beginPath(); door(); ctx.clip();
    const k = ctx.createLinearGradient(0, 40, 0, 350); k.addColorStop(0, '#7fd0f5'); k.addColorStop(1, '#e2f7ff'); ctx.fillStyle = k; ctx.fillRect(dl, 40, dr - dl, 320);
    for (let i = 0; i < 4; i++) CP.art.cloud(ctx, 120 + (i * 290 + CP.time * 9) % 1080, 110 + i % 2 * 70, 0.7 - i % 2 * 0.15, {});
    shape(ctx, '#a9dd8b', 0, () => { ctx.moveTo(dl - 10, 360); ctx.quadraticCurveTo(X(420), 280, X(700), 322); ctx.quadraticCurveTo(X(920), 280, dr + 10, 330); ctx.lineTo(dr + 10, 360); });
    ctx.restore();
    ctx.beginPath(); door(); ctx.strokeStyle = '#e07f3c'; ctx.lineWidth = 24; ctx.stroke(); ctx.strokeStyle = '#ffb469'; ctx.lineWidth = 12; ctx.stroke();
    // 地面与引导线
    const f = ctx.createLinearGradient(0, 345, 0, H); f.addColorStop(0, '#dbe6ee'); f.addColorStop(1, '#b4c6d6'); ctx.fillStyle = f; CP.flood(ctx, 345, H - 345);
    ctx.fillStyle = '#93a9bc'; CP.flood(ctx, 343, 6);
    ctx.strokeStyle = '#ffd35c'; ctx.lineWidth = 9; ctx.setLineDash([42, 30]); for (const y of at([592], [600, 1015])) { ctx.beginPath(); ctx.moveTo(-ex - ex % 72 - 14, y); ctx.lineTo(W + ex, y); ctx.stroke(); } ctx.setLineDash([]);
    // 彩旗
    for (const d of ex ? [-W, 0, W] : [0]) {
    ctx.save(); ctx.translate(d, 0);
    ctx.strokeStyle = '#c98a4a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(W / 2, 74, W, 8); ctx.stroke();
    for (let i = 0, n = at(17, 10); i < n; i++) { const t = (i + 0.5) / n, y = 8 + 66 * 2 * t * (1 - t); shape(ctx, ['#ff7f5c', '#ffcf45', '#4faa86', '#6bb8ff'][i % 4], 0, poly(ctx, [t * W - 17, y], [t * W + 17, y], [t * W, y + 32])); }
    ctx.restore();
    }
    ctx.restore();
  }
  // “我 + 你”开关：左边是主角，右边是伙伴，加号变成对勾
  function linkSwitch(ctx, id, x, y, on) {
    ctx.save(); ctx.translate(x, y); ctx.lineCap = ctx.lineJoin = 'round';
    const pulse = on ? 1 : 1 + Math.sin(CP.time * 3 + x) * 0.02; ctx.scale(pulse, pulse);
    const pill = () => ctx.roundRect ? ctx.roundRect(-104, -52, 208, 104, 52) : ctx.rect(-104, -52, 208, 104);
    ctx.beginPath(); pill(); ctx.fillStyle = on ? '#fff0b3' : '#ffffffd9'; ctx.fill(); ctx.strokeStyle = on ? '#35b57c' : '#8ea3b5'; ctx.lineWidth = 8; ctx.stroke();
    CP.hero.portrait(ctx, save.hero, -60, 0, 33, { happy: on });
    ctx.save(); if (!on) ctx.globalAlpha = 0.6; CP.hero.portrait(ctx, id, 60, 0, 33, { happy: on }); ctx.restore();
    shape(ctx, on ? '#35b57c' : '#5aa9ee', 0, () => ctx.arc(0, 0, 25, 0, TAU));
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.beginPath();
    if (on) { ctx.moveTo(-11, 1); ctx.lineTo(-3, 10); ctx.lineTo(12, -9); } else { ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.moveTo(0, -12); ctx.lineTo(0, 12); }
    ctx.stroke(); ctx.restore();
  }
  // 任务按钮：两个以内用大按钮，更多就一页三个（竖版两个），右边箭头换一批
  function jobRow(d = 0) {
    const all = jobs(), n = pages(all, JOBS), page = ((hg.jobs + d) % n + n) % n;
    if (all.length < JOBS || CP.tall) { const now = pageOf(all, page, JOBS); return now.map((id, i) => ({ id, x: W / 2 + (i - (now.length - 1) / 2) * 340, y: at(650, 1098), k: 1 })); }
    return pageOf(all, page, JOBS).map((id, i) => ({ id, x: 330 + i * 290, y: 650, k: 0.86 }));
  }
  function choose(id) {
    setHero(id);
    hg.show = 0; hg.say = false; hg.jobs = 0;
    CP.audio.sfx('transform');
    const n = ++hg.pick, go = () => { if (hg.pick === n && !hg.say && CP.sceneName === 'hangar') { hg.say = true; talk(T.me, id); } };
    CP.audio.stopSay();
    Promise.resolve(loadVoice(id)).then(go, go); // 配音到了就开口，最多等一小会儿
    setTimeout(go, 900);
  }
  const turnBay = d => { hg.page += d; swTurn('bay', d); };
  const turnJob = d => { hg.jobs += d; swTurn('job', d); };
  const canTurn = () => sw.zone === 'job' ? [jobs().length > JOBS, jobs().length > JOBS] : [hg.page > 0, hg.page < pages(HEROES, 4) - 1];
  scenes.hangar = {
    flip: swReset, cancel() { sw.held = sw.drag = false; },
    enter() {
      swReset();
      Object.assign(hg, { idle: 0, show: 9, hop: {}, pick: hg.pick + 1, page: Math.floor(HEROES.indexOf(save.hero) / 4), jobs: 0 });
      for (const id of HEROES) { hg.m[id] = id === save.hero ? 1 : 0; CP.hero.warm(id); }
      CP.audio.music('title'); talk(T.hangar);
    },
    update(dt) {
      hg.idle += dt; hg.show += dt; swStep(dt);
      for (const id of HEROES) {
        hg.m[id] = U.clamp(hg.m[id] + (id === save.hero ? dt : -dt) / 1.1, 0, 1);
        hg.hop[id] = Math.max(0, (hg.hop[id] || 0) - dt);
      }
    },
    draw(ctx) {
      drawHangar(ctx);
      const t = hg.show, sup = t < 4.4 ? U.clamp((t - 1.15) / 1.2, 0, 1) * (1 - U.clamp((t - 3.7) / 0.6, 0, 1)) : 0;
      const list = row();
      swDraw(ctx, 'bay', dp => {
      const list = pageOf(HEROES, hg.page + dp, 4);
      list.forEach((id, i) => {
        const x = BAY(i), BAY_Y = bayY(i), LINK_Y = BAY_Y + LINK, up = BAY_Y - 392, on = id === save.hero;
        if (on) { // 聚光灯
          ctx.save(); const g = ctx.createLinearGradient(0, up + 60, 0, BAY_Y); g.addColorStop(0, '#fff7c000'); g.addColorStop(1, '#fff3a0c0'); ctx.fillStyle = g;
          ctx.beginPath(); ctx.moveTo(x - 50, up + 60); ctx.lineTo(x + 50, up + 60); ctx.lineTo(x + 146, BAY_Y); ctx.lineTo(x - 146, BAY_Y); ctx.fill(); ctx.restore();
        }
        CP.hero.pad(ctx, x, BAY_Y, 1.02, { wind: save.mates.includes(id) ? 0.4 : 0 });
        text(ctx, INFO[id].name, x, BAY_Y + 48, 34, on ? '#ffe27a' : '#fff', on ? '#b0561c' : '#2f5f86');
        if (on) { ctx.save(); ctx.translate(x, LINK_Y); ctx.rotate(Math.sin(CP.time * 2) * 0.08); CP.art.star(ctx, 0, 2, 46 + Math.sin(CP.time * 4) * 2, { glow: true, face: true }); ctx.restore(); }
        // 头顶一侧的小图案：他最会做什么
        const by = jobsOf(id)[0], ex = x + (up ? 138 : 112), ey = up + (up ? 205 : 128) + Math.sin(CP.time * 2 + i) * 4;
        if (by) {
        ctx.save(); ctx.strokeStyle = on ? '#ffb52e' : MISSIONS[by].color; shape(ctx, '#fffaf0', 0, () => ctx.arc(ex, ey, 34, 0, TAU)); ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
        emblem(ctx, by, ex, ey, 25);
        }
        if (!on) linkSwitch(ctx, id, x, LINK_Y, save.mates.includes(id));
      });
      // 主角最后画，展开飞甲时在最前面
      list.map((id, i) => [id, i]).sort((p, q) => (p[0] === save.hero) - (q[0] === save.hero)).forEach(([id, i]) => {
        const x = BAY(i), on = id === save.hero, mate = save.mates.includes(id), m = hg.m[id];
        const up = Math.sin(Math.min(1, hg.hop[id] / 0.6) * Math.PI) * 45 + (mate ? 16 + Math.sin(CP.time * 3 + i) * 5 : 0) * (1 - m) + (on ? U.ease(sup) * 34 : 0);
        stand(ctx, id, x, bayY(i) + 5 - up, U.lerp(0.9, 1.02, m), { morph: m, sup: on && m === 1 ? sup : 0, power: 0.7, happy: on || mate, paint: save.paint && on ? save.paint : '' });
      });
      });
      swDraw(ctx, 'job', dp => jobRow(dp).forEach(({ id, x, y, k: size }, i) => {
        const k = size * (1 + Math.sin(CP.time * 3 + i * 2) * 0.015 + (i ? 0 : Math.sin(U.clamp(hg.show / 0.7, 0, 1) * Math.PI) * 0.16)); // 换主角时弹一下
        ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-150, -58, 300, 116, 58); else ctx.rect(-150, -58, 300, 116);
        ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.strokeStyle = MISSIONS[id].color; ctx.lineWidth = 9; ctx.stroke();
        missionFace(ctx, id, -80, 0, 0.86); text(ctx, MISSIONS[id].name, 54, 2, MISSIONS[id].name.length > 4 ? 29 : 36, '#fff', MISSIONS[id].color); ctx.restore();
      }));
      CP.art.icon(ctx, 'back', 85, at(648, 1212), 54);
      flips(ctx, hg.page, pages(HEROES, 4));
      [-1, 1].forEach((d, i) => { // 箭头下面露个脸：那边还有伙伴
        const id = HEROES[d < 0 ? hg.page * 4 - 1 : hg.page * 4 + 4 + Math.floor(CP.time / 2.5) % Math.max(1, Math.min(4, HEROES.length - hg.page * 4 - 4))];
        if (id) CP.hero.portrait(ctx, id, ...FACE[i], 34, { happy: true });
      });
      if (jobs().length > JOBS) { ctx.save(); ctx.translate(W - 85, at(648, 1212)); ctx.scale(-1, 1); CP.art.icon(ctx, 'back', 0, 0, 42); ctx.restore(); }
      if (hg.idle > 5 && Math.floor(hg.idle / 4) % 2 === 0 && pages(HEROES, 4) > 1 && !sw.held) swHand(ctx, bayY(0) - 80);
      else if (hg.idle > 5) { const i = (list.indexOf(save.hero) + 1) % list.length; tapHand(ctx, BAY(i) + 30, bayY(i) - 62); }
    },
    down(x, y) { hg.idle = 0; swDown(x, y, Math.abs(y - at(650, 1098)) < 68 ? 'job' : y < at(590, 1030) ? 'bay' : ''); },
    move(x, y) { hg.idle = 0; swMove(x, y, canTurn()); },
    up(x) {
      const d = swUp(x, canTurn());
      if (d === 'tap') this.tap(sw.x, sw.y); else if (d) sw.zone === 'job' ? turnJob(d) : turnBay(d);
    },
    tap(x, y) {
      if (hit(x, y, 85, at(648, 1212), 74)) return click('map');
      if (jobs().length > JOBS && hit(x, y, W - 85, at(648, 1212), 62)) return turnJob(1);
      const j = jobRow().find(q => Math.abs(x - q.x) < 155 * q.k && Math.abs(y - q.y) < 62);
      if (j) return start(j.id);
      const turn = flipHit(x, y, hg.page, pages(HEROES, 4));
      if (turn) return turnBay(turn);
      const i = CP.tall ? (x > W / 2 ? 1 : 0) + (y > 605 ? 2 : 0) : U.clamp(Math.round((x - 175) / 310), 0, 3), id = row()[i], LINK_Y = bayY(i) + LINK;
      if (!id) { CP.audio.sfx('pop'); CP.fx.burst(x, y); return; }
      if (id !== save.hero && Math.abs(x - BAY(i)) < 116 && Math.abs(y - LINK_Y) < 60) {
        const on = !save.mates.includes(id);
        save.mates = on ? [...save.mates.slice(-2), id] : save.mates.filter(k => k !== id);
        CP.persist(); hg.pick++; hg.hop[id] = on ? 0.6 : 0;
        CP.audio.sfx(on ? 'good' : 'drop'); if (on) { loadVoice(id); CP.fx.burst(BAY(i), LINK_Y - 30, INFO[id].color, 18); talk(T.join, id); }
        return;
      }
      if (y > bayY(i) - 302 && y < bayY(i) + 70) { CP.fx.burst(BAY(i), bayY(i) - 132, INFO[id].color, 24); return choose(id); }
      CP.audio.sfx('pop'); CP.fx.burst(x, y);
    },
  };

  // ---------- 飞行 ----------
  const FLY = 23; // 秒
  const TOP = () => INFO[save.hero].speed; // 超级形态的速度
  let f, haul = 0, lastSkip = '';
  // 飞行的上下范围：竖版更高，按比例拉开；mid 是正中
  const fy = y => CP.tall ? 230 + (y - 120) * 1.55 : y;
  const fmid = () => fy(360);
  const SHAPES = [
    i => [i * 120, 0], i => [i * 120, Math.sin(i * 1.3) * 90],
    i => [i * 120, -Math.sin(i / 4 * Math.PI) * 130], i => [180 + Math.cos(i / 5 * TAU) * 110, Math.sin(i / 5 * TAU) * 110],
  ];
  scenes.fly = {
    enter({ id }) {
      readyGame(id); // 飞行时把下一关的台词先下好
      // 三种偶遇里每趟出两种，轮流缺席
      const skip = U.pick(['storm', 'bird', 'balloon'].filter(k => k !== lastSkip));
      lastSkip = skip;
      f = { id, t: 0, x: -150 - CP.view.mx, y: fmid(), tx: at(330, 260), ty: fmid(), vy: 0, items: [], spawn: 1.2, wave: Math.floor(Math.random() * 4), stars: 0, bump: 0, joy: 0,
        touched: false, leaving: false, ev: null, plan: U.shuffle(['storm', 'bird', 'balloon'].filter(k => k !== skip)), pal: 0, gift: 0, bow: 0, trail: [], n: 0, said: false, mates: mates().map((id, i) => ({ id, x: -260 - CP.view.mx - i * 120, y: fmid(), joy: 0 })),
        seed: null, seeds: 0, sup: null, m: 0, k: 0, lean: 0, scroll: 0, pops: [], calm: 0, combo: 0, roll: 0, press: null };
      CP.audio.music(id === 'stars' ? 'night' : 'fly');
      voice('start', T.go);
    },
    update(dt) {
      const speed = this.boost(dt);
      f.scroll += dt * speed;
      if (!f.sup) f.t += dt; // 超级形态是额外的时间，不占路程
      f.roll = Math.max(0, f.roll - dt / 0.7);
      f.bump = Math.max(0, f.bump - dt); f.joy = Math.max(0, f.joy - dt); f.bow = Math.max(0, f.bow - dt);
      const ending = f.t > FLY;
      if (ending) { f.tx = W + 320 + CP.view.mx; f.ty = fy(330); }
      const k = 1 - Math.exp(-dt * (ending ? 1.6 : 5)), oy = f.y;
      f.x = U.lerp(f.x, f.tx, k); f.y = U.lerp(f.y, f.ty, k);
      f.vy = U.lerp(f.vy, (f.y - oy) / Math.max(dt, 0.001), 0.2);
      f.lean = U.lerp(f.lean, f.sup && f.sup.step === 'on' ? 0.42 : 0, 1 - Math.exp(-dt * 5));
      this.follow(dt);
      for (const p of f.trail) p.x -= 300 * speed * dt;
      f.trail.push({ x: f.x - 90, y: f.y, n: f.n += 0.3 });
      if (f.trail.length > 60) f.trail.shift();

      // 偶遇：第 6.5、13.5 秒
      if (!f.ev && !f.seed && !f.sup && f.plan.length && f.t > (f.plan.length === 2 ? 6.5 : 13.5) && (f.plan.length === 2 || !f.mates.length || (f.said && f.calm > 3.5))) {
        const kind = f.plan.shift();
        f.ev = { kind, t: 0, x: W + 200 + CP.view.mx, y: fy(U.rand(230, 420)), p: 0, ok: 0 };
        talk(T[kind]);
      }
      f.calm += dt;
      if (f.ev) this.meet(f.ev, dt);

      f.spawn -= dt;
      if (f.spawn <= 0 && !f.ev && !f.sup && f.t < FLY - 4) {
        f.spawn = 2.7;
        const shape = SHAPES[f.wave++ % 4], y0 = fy(U.rand(260, 470));
        for (let i = 0; i < 5; i++) { const [dx, dy] = shape(i); f.items.push({ kind: 'star', x: W + 80 + CP.view.mx + dx, y: U.clamp(y0 + dy, 130, fy(600)) }); }
        if (f.wave % 2 === 0) f.items.push({ kind: 'cloud', x: W + 330 + CP.view.mx, y: fy(y0 > fmid() ? U.rand(110, 150) : U.rand(580, 610)) });
      }
      for (const o of f.items) {
        o.x -= 270 * speed * dt;
        if (o.kind === 'hoop') {
          if (!o.hit && o.x < f.x + 20) {
            o.hit = 1;
            if (Math.abs(o.y - f.y) < 150) { o.lit = true; CP.audio.note(f.combo++ % 4); this.gain(o.x, o.y, 1); }
          }
          continue;
        }
        if (o.kind === 'star') { // 伙伴把近处的星星接住
          const w = f.mates.find(q => U.dist(q.x, q.y, o.x, o.y) < (o.by === q.id ? 700 : 170));
          if (w) {
            o.by = w.id; const q = 1 - Math.exp(-dt * 8); o.x = U.lerp(o.x, w.x, q); o.y = U.lerp(o.y, w.y, q);
            if (U.dist(o.x, o.y, w.x, w.y) < 62) { o.dead = true; w.joy = 0.7; this.gain(o.x, o.y, 1); continue; }
          }
        }
        const sup = f.sup && f.sup.step === 'on', d = U.dist(o.x, o.y, f.x, f.y);
        if (sup && o.kind === 'star' && d < 360) { const q = 1 - Math.exp(-dt * 9); o.x = U.lerp(o.x, f.x, q); o.y = U.lerp(o.y, f.y, q); } // 吸星星
        if (sup && o.kind === 'cloud' && d < 170) { // 撞开云朵，变成星星
          o.dead = true; CP.audio.sfx('pop'); CP.fx.burst(o.x, o.y, '#ffffff', 18); this.gain(o.x, o.y, INFO[save.hero].bump);
          if (INFO[save.hero].bump > 1) f.pops.push({ x: o.x, y: o.y, t: 0 }); // 大力一撞，蹦出好几颗星星
          continue;
        }
        if (o.kind === 'star' && U.dist(o.x, o.y, f.x, f.y) < 125) { o.dead = true; this.gain(o.x, o.y, 1); }
        else if (o.kind === 'cloud' && !o.hit && U.dist(o.x, o.y, f.x, f.y) < 135) {
          o.hit = 1; f.bump = 0.7; CP.audio.sfx('bump');
          f.ty = U.clamp(f.y + (f.y < o.y ? -130 : 130), 120, fy(600));
        }
        if (o.hit) o.hit += dt;
      }
      f.items = f.items.filter(o => !o.dead && o.x > -250 - CP.view.mx);
      if (f.x > W + 130 + CP.view.mx * 0.8 && !f.leaving) { f.leaving = true; haul = f.stars; CP.go('arrive', { id: f.id, pal: f.pal }); }
    },
    // 伙伴编队：跟在后上、后下和正后方；主角贴着左边时，挪到上下两侧
    follow(dt) {
      const q = 1 - Math.exp(-dt * 3.4);
      const near = U.clamp((330 - f.x) / 200, 0, 1) * (f.t > 1 ? 1 : 0), low = f.y > fmid() ? -1 : 1;
      f.mates.forEach((w, i) => {
        const [dx, dy] = [[-190, -105], [-195, 95], [-335, -8]][i];
        let x = f.x + U.lerp(dx, [-20, 40, 215][i], near), y = f.y + U.lerp(dy, [200, 315, 190][i] * low, near);
        if (!near && y < 95) y = 95;
        w.x = U.lerp(w.x, f.t > 1 && f.t < FLY ? Math.max(80, x) : x, q); w.y = U.lerp(w.y, U.clamp(y, 95, H - 80), q);
        w.joy = Math.max(0, w.joy - dt);
      });
      for (const o of f.pops) o.t += dt;
      f.pops = f.pops.filter(o => o.t < 0.8);
      // 第一场偶遇过后，伙伴说一句
      if (!f.said && f.mates.length && f.plan.length < 2 && !f.ev && !f.sup && (f.calm > 1.8 || (f.calm > 0.4 && !CP.speaking))) { f.said = true; f.calm = 0; talk(T.mate, U.pick(f.mates).id); }
    },
    // 能量核与超级形态；返回世界的速度倍数
    boost(dt) {
      if (!f.sup) {
        if (!f.seed && !f.ev && f.seeds < 2 && f.t > (f.seeds ? 11 : 3.4) && f.t < 14) {
          f.seeds++; f.seed = { x: W + 120 + CP.view.mx, y: fy(U.rand(260, 420)), t: 0 }; talk(T.seed);
        }
        const q = f.seed;
        if (!q) return 1;
        q.t += dt;
        if (q.t < 7) q.x = U.lerp(q.x, at(760, 520), 1 - Math.exp(-dt * 2)); else q.x -= 330 * dt;
        if (q.t > 0.6 && U.dist(q.x, q.y, f.x, f.y) < 165) {
          f.seed = null; f.seeds = 2; f.combo = 0; f.roll = 0;
          f.sup = { step: 'morph', t: 0, mark: 0, wave: 0 };
          CP.audio.sfx('transform'); CP.fx.burst(q.x, q.y, '#ffd84d', 30); talk(T.superGo);
        } else if (q.x < -150 - CP.view.mx) f.seed = null;
        return 1;
      }
      const u = f.sup;
      u.t += dt;
      if (u.step === 'morph') {
        f.m = U.clamp((u.t - 0.2) / 1.15, 0, 1); f.k = U.clamp((u.t - 1.35) / 1.4, 0, 1);
        f.tx = at(470, 330); f.ty = fy(370);
        // 每扣上一块装甲，响一声、亮一下
        const marks = [0.12, 0.34, 0.5, 0.68, 0.86];
        if (u.mark < marks.length && f.k > marks[u.mark]) {
          CP.audio.sfx(['pop', 'pop', 'click', 'star', 'good'][u.mark++]);
          CP.fx.burst(f.x, f.y, U.pick(['#ffd84d', '#6ff2ff', '#ffffff']), 12);
        }
        if (u.t > 3) { u.step = 'on'; u.t = 0; CP.audio.sfx('whoosh'); talk(T.superOn); }
        return 0.2;
      }
      if (u.step === 'on') {
        u.wave -= dt;
        if (u.wave <= 0 && u.t < 7) {
          u.wave = 1.15; u.n = (u.n || 0) + 1;
          const y = fmid() + Math.sin(u.n * 1.25) * at(170, 260);
          f.items.push({ kind: 'hoop', x: W + 140 + CP.view.mx, y });
          for (let i = 0; i < 3; i++) f.items.push({ kind: 'star', x: W + 330 + CP.view.mx + i * 95, y: U.clamp(y + U.rand(-120, 120), 130, fy(600)) });
          if (u.n % 2) f.items.push({ kind: 'cloud', x: W + 470 + CP.view.mx, y: fmid() + Math.sin((u.n + 0.5) * 1.25) * at(170, 260) });
        }
        if (u.t > 9) { u.step = 'off'; u.t = 0; CP.audio.sfx('grow'); CP.fx.burst(f.x, f.y, tint(), 34); talk(T.superOff); }
        return U.lerp(1, TOP(), U.ease(u.t / 0.6));
      }
      f.k = 1 - U.clamp(u.t / 0.6, 0, 1); f.m = 1 - U.clamp((u.t - 0.55) / 0.9, 0, 1);
      if (u.t > 1.5) { f.sup = null; f.m = f.k = 0; f.spawn = 0.6; }
      return U.lerp(TOP(), 1, U.ease(u.t / 1.5));
    },
    gain(x, y, n) {
      f.stars += n; f.joy = 0.6; CP.audio.sfx('star'); CP.fx.burst(x, y, '#ffd84d', 9 + n * 2);
    },
    // 三种偶遇：来到面前等一会儿，没理它就自己飘走
    meet(e, dt) {
      e.t += dt;
      const near = U.dist(e.x, e.y, f.x, f.y);
      if (e.ok) {
        e.ok += dt;
        if (e.kind === 'storm') { e.x += 420 * dt; e.y -= 60 * dt; }
      } else if (e.t < 6.5) {
        e.x = U.lerp(e.x, at(800, 560), 1 - Math.exp(-dt * 2.2));
        const reach = e.kind === 'storm' ? 380 : e.kind === 'bird' ? 260 : 190;
        if (near < reach && e.t > 1) {
          if (!e.p && e.kind === 'storm') CP.audio.sfx('whoosh');
          e.p += dt / (e.kind === 'storm' ? 1.3 : e.kind === 'bird' ? 0.9 : 0.1);
        }
        if (e.p >= 1) {
          e.ok = 0.001; f.joy = 1.5;
          CP.audio.sfx('good');
          talk(T[e.kind + 'Ok']);
          if (e.kind === 'storm') { f.bow = 6; this.gain(e.x, e.y, 3); }
          else if (e.kind === 'bird') { f.pal = 1; f.px = e.x; f.py = e.y; this.gain(e.x, e.y, 3); }
          else { f.gift = 1; this.gain(e.x, e.y, 5); }
        }
      } else e.x -= 320 * dt;
      if (e.ok > 1.6 || e.x < -250 - CP.view.mx) { f.ev = null; f.calm = 0; f.spawn = 0.3; }
    },
    draw(ctx) {
      const morphing = f.sup && f.sup.step === 'morph', fast = f.sup && f.sup.step === 'on';
      CP.art.sky(ctx, f.id, f.scroll * 190);
      // 变身特写：镜头推近，光束从主角身后散开
      const zoom = morphing ? U.ease(f.sup.t / 0.5) * (1 - U.ease((f.sup.t - 2.4) / 0.5)) : 0;
      ctx.save();
      this.gang(ctx, 1 - zoom);
      if (zoom) {
        const z = 1 + zoom * 0.5;
        ctx.translate(U.lerp(f.x, W / 2, zoom), U.lerp(f.y, H / 2 + 10, zoom)); ctx.scale(z, z); ctx.translate(-f.x, -f.y);
        ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = zoom;
        ctx.fillStyle = '#2f7d8699'; ctx.fillRect(-1700, -1700, 3400, 3400);
        ctx.rotate(CP.time * 0.35); ctx.fillStyle = '#ffe58a77';
        for (let i = 0; i < 14; i++) { ctx.rotate(TAU / 14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-110, -1500); ctx.lineTo(110, -1500); ctx.fill(); }
        ctx.restore();
      }
      if (fast) { // 速度线
        ctx.save(); ctx.strokeStyle = '#ffffffb0'; ctx.lineCap = 'round';
        for (let i = 0; i < 16; i++) {
          const x = W + 200 + CP.view.mx - ((f.scroll * 640 + i * 397) % (W + 500 + CP.view.mx * 2)), y = 95 + (i * 173) % (H - 160);
          ctx.lineWidth = 3 + i % 3 * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 110 + i % 4 * 45, y); ctx.stroke();
        }
        ctx.restore();
      }
      if (f.bow) CP.art.rainbow(ctx, W / 2, at(520, 860), at(1.5, 1.15), Math.min(1, f.bow, (6 - f.bow) * 1.5) * 0.8);
      for (const o of f.items) {
        if (o.kind === 'hoop') CP.hero.hoop(ctx, o.x, o.y, 1.15, false, o.lit);
        else if (o.kind === 'star') CP.art.star(ctx, o.x, o.y + Math.sin(CP.time * 4 + o.x / 90) * 5, 36, { glow: true, face: true });
        else CP.art.cloud(ctx, o.x, o.y, 1.15 + (o.hit ? Math.sin(o.hit * 18) * 0.12 * Math.max(0, 1 - o.hit) : 0), { face: true });
      }
      drawTrail(ctx, Math.min(save.trail, trailMax()), f.trail);
      if (f.k > 0.5) this.flair(ctx, (f.k - 0.5) * 2);
      const e = f.ev;
      if (e) {
        const bob = Math.sin(CP.time * 3) * 10;
        if (e.kind === 'storm') {
          CP.art.cloud(ctx, e.x + (e.p && !e.ok ? Math.sin(CP.time * 40) * 5 : 0), e.y + bob, 1.9, { face: true, mood: e.ok ? '' : 'grumpy' });
          if (e.p && !e.ok) { // 桨叶吹出的风
            ctx.save(); ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 7; ctx.lineCap = 'round';
            for (let i = 0; i < 5; i++) {
              const q = (CP.time * 1.8 + i / 5) % 1, x = U.lerp(f.x + 100, e.x - 90, q), y = U.lerp(f.y, e.y, q) + (i - 2) * 28;
              ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 28, y - 16, x + 60, y); ctx.stroke();
            }
            ctx.restore();
          }
        } else if (e.kind === 'bird') {
          if (!e.ok) {
            CP.art.bird(ctx, e.x, e.y + bob, 1.2, { flap: CP.time * 3, happy: e.p > 0 });
            if (e.p) { ctx.save(); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(e.x, e.y + bob, 85, -TAU / 4, -TAU / 4 + TAU * e.p); ctx.stroke(); ctx.restore(); }
          }
        } else if (!e.ok) CP.art.balloon(ctx, e.x, e.y + bob, 1.3, { color: '#ff8f6b', parcel: f.id });
        if (!e.ok && e.t > 3 && e.t < 6.5 && !e.p) CP.art.hand(ctx, U.lerp(f.x, e.x, (CP.time * 0.7) % 1), U.lerp(f.y, e.y, (CP.time * 0.7) % 1), { press: true });
      }
      if (f.pal) {
        const over = f.mates.length > 0; // 有伙伴时，小鸟飞到前面带路
        f.px = U.lerp(f.px, f.x + (over ? 165 : -175), 0.07); f.py = U.lerp(f.py, f.y - (over ? 120 : 45), 0.07);
        CP.art.bird(ctx, f.px, f.py + Math.sin(CP.time * 5) * 8, 0.8, { flap: CP.time * 3, happy: true });
      }
      const tuck = U.ease(f.m) * 34, ph = 1 - f.m * 0.25; // 变身后包裹换到身侧，不挡住身体
      CP.art.parcel(ctx, f.x + (f.gift ? -28 : 4) + tuck * 2.6, f.y + 118 - tuck, 0.5 * ph, f.id);
      if (f.gift) CP.art.parcel(ctx, f.x + 38 + tuck * 2.6, f.y + 122 - tuck * 0.6, 0.42 * ph, 'stars');
      if (f.seed) {
        CP.hero.energy(ctx, f.seed.x, f.seed.y + Math.sin(CP.time * 3) * 12, 1.05);
        if (f.seed.t > 3 && f.seed.t < 7) CP.art.hand(ctx, U.lerp(f.x, f.seed.x, (CP.time * 0.7) % 1), U.lerp(f.y, f.seed.y, (CP.time * 0.7) % 1), { press: true });
      }
      const tilt = U.clamp(f.vy / 1400, -0.25, 0.25) + (f.bump ? Math.sin(f.bump * 26) * 0.2 * f.bump : 0), hy = f.y + Math.sin(CP.time * 3) * 6;
      hero(ctx, f.x, hy - (morphing ? Math.sin(f.m * Math.PI) * 24 : 0), 0.92, { morph: f.m, sup: f.m === 1 ? f.k : 0, power: fast ? 1 : f.k * 0.5, happy: f.sup ? f.k > 0.6 : f.joy > 0 || f.roll > 0,
        tilt: (tilt - U.ease(1 - f.roll) * TAU * (f.roll > 0)) * (1 - f.m * 0.6) + f.lean });
      for (const o of f.items) if (o.kind === 'hoop') CP.hero.hoop(ctx, o.x, o.y, 1.15, true, o.lit);
      for (const o of f.pops) for (let i = 0; i < 3; i++) { ctx.save(); ctx.globalAlpha = 1 - o.t / 0.8; CP.art.star(ctx, o.x + (i - 1) * o.t * 200, o.y - Math.sin(o.t * 3.6) * 110, 30, { glow: true }); ctx.restore(); }
      ctx.restore();
      const [bx, by, bw] = at([390, 50, 500], [80, 150, 480]);
      CP.art.star(ctx, 62, 60, 32, { glow: true });
      text(ctx, String(f.stars), 128, 62, 48);
      const p = U.clamp(f.t / FLY, 0, 1);
      if (fast) { // 能量格一格格用掉，看得出还能飞多久
        const left = Math.ceil((1 - f.sup.t / 9) * 8);
        for (let i = 0; i < 8; i++) { ctx.save(); ctx.translate(235, 62); ctx.rotate(i * TAU / 8 - TAU / 4); ctx.fillStyle = i < left ? '#ffc63d' : '#ffffff66'; ctx.fillRect(17, -6, 16, 12); ctx.restore(); }
        ctx.save(); ctx.fillStyle = INFO[save.hero].color; ctx.beginPath(); ctx.arc(235, 62, 12, 0, TAU); ctx.fill(); ctx.restore();
      }
      ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 16; ctx.strokeStyle = '#ffffff99';
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by); ctx.stroke();
      ctx.strokeStyle = '#ffcf4a'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw * p, by); ctx.stroke(); ctx.restore();
      CP.art.island(ctx, f.id, bx + bw + 40, by + 5, 0.36, {});
      CP.art.icon(ctx, 'home', W - 65, 62, 42);
      if (!f.touched && f.t > 2 && !e && !f.seed && !f.sup) CP.art.hand(ctx, at(400, 330), fmid() + 20 + Math.sin(CP.time * 2.4) * at(110, 170), { press: true });
    },
    // 伙伴们：平时是小直升机，主角变身时一起变
    gang(ctx, alpha) {
      if (!f.mates.length || alpha <= 0) return;
      ctx.save(); ctx.globalAlpha = alpha;
      f.mates.forEach((w, i) => buddy(ctx, w.id, w.x, w.y + Math.sin(CP.time * 2.6 + i * 2) * 7, 0.42, { morph: f.m, sup: f.m === 1 ? f.k : 0, power: 0.8, happy: w.joy > 0 || f.joy > 0.3, tilt: U.clamp((f.y - w.y) / 1500, -0.1, 0.1) + f.lean }));
      ctx.restore();
    },
    // 超级飞行时，每位各有一点自己的味道（只是好看），画法在角色文件里
    flair(ctx, k) {
      const draw = INFO[save.hero].flair;
      if (!draw) return;
      ctx.save(); ctx.globalAlpha = k; draw(ctx, f, k); ctx.restore();
    },
    // 转了屏幕：都挪进新的范围里
    flip() {
      const to = o => { o.x = o.x * W / at(720, 1280); o.y = CP.tall ? fy(o.y) : (o.y - 230) / 1.55 + 120; };
      for (const o of [f, ...f.items, ...f.mates, ...f.trail, ...f.pops, f.seed, f.ev]) if (o) to(o);
      f.tx = U.clamp(f.x, 130, at(950, 590)); f.ty = f.y;
      if (f.t > FLY) f.x = f.tx;
    },
    down(x, y) {
      if (homeHit(x, y)) return click('map');
      f.press = hit(x, y, f.x, f.y, 115) ? { x, y, t: CP.time } : null;
      this.move(x, y);
    },
    // 轻点主角：翻跟头
    up(x, y) {
      const q = f.press; f.press = null;
      if (q && !f.sup && !f.roll && CP.time - q.t < 0.35 && U.dist(x, y, q.x, q.y) < 25) {
        f.roll = 1; CP.audio.sfx('whoosh'); CP.fx.burst(f.x, f.y, tint(), 16);
      }
    },
    move(x, y) {
      if (f.t > FLY || (f.sup && f.sup.step === 'morph')) return;
      f.touched = true;
      f.tx = U.clamp(x, 130, at(950, 590)); f.ty = U.clamp(y, at(120, 230), fy(600));
    },
  };

  // ---------- 降落、变身、和居民打招呼 ----------
  // step：0 手动降落 1 等孩子点变身 2 变身中 3 打招呼
  let a;
  let PX, PY, PAD, AR; // 主角变成机器人后的中心、停机坪坪面；AR：居民、客人、对话框、出发按钮的位置
  const friends = id => IDS.filter(k => k !== id && save.stickers[k]);
  scenes.arrive = {
    enter({ id, pal }) {
      const fr = friends(id);
      a = { id, pal, t: 0, s: 0, step: 0, x: -150 - CP.view.mx, y: PY - 260, tx: PX + 40, ty: PY - 250, idle: 0, held: false, auto: false, host: actor(), guest: actor(),
        who: fr.length && Math.random() < 0.6 ? U.pick(fr) : '', met: false, line: '', gy: PAD - PY - INFO[save.hero].gear * 1.2, mates: mates(), n: 0 };
      CP.audio.music('play');
      talk(T.land);
    },
    next(step) { a.step = step; a.s = 0; },
    update(dt) {
      a.t += dt; a.s += dt;
      stepActor(a.host, dt); stepActor(a.guest, dt);
      if (a.step === 0) {
        if (!a.held) a.idle += dt;
        if (a.idle > 5 || a.t > 16) a.auto = true; // 停手，或一直没对准，就自己慢慢落下去
        if (a.auto) { a.tx = PX; a.ty = PY + a.gy; }
        const k = 1 - Math.exp(-dt * (a.auto ? 2.5 : 5));
        a.x = U.lerp(a.x, a.tx, k); a.y = U.lerp(a.y, a.ty, k);
        if (a.t > 0.8 && U.dist(a.x, a.y, PX, PY + a.gy) < (a.auto ? 12 : 130)) {
          this.next(1); a.held = false;
          CP.audio.sfx('drop'); CP.fx.burst(PX, PAD, tint(), 26); talk(T.landed);
        }
      } else {
        a.x = U.lerp(a.x, PX, 0.2); a.y = U.lerp(a.y, PY + a.gy * (1 - U.ease(a.step === 2 ? a.s / 2 : a.step - 1)), 0.2);
        if (a.step === 1 && a.s > 6) this.morph();
        else if (a.step === 2 && a.s > 2.1) { this.next(3); CP.audio.sfx('good'); this.ask(); }
        else if (a.step === 3 && a.who && !a.met && a.s > 6) { a.met = true; poke(a.guest); talk(ISLANDS[a.who].visit); }
        else if (a.step === 3 && !a.who && a.mates.length && !a.met && a.s > 6) { a.met = true; talk(T.join, a.mates[0]); }
      }
    },
    morph() { this.next(2); CP.audio.sfx('transform'); talk(T.morph); },
    ask() { const q = ISLANDS[a.id].ask; talk(q); a.line = q.list[q.last]; },
    draw(ctx) {
      const m = a.step < 2 ? 0 : a.step === 2 ? U.clamp(a.s / 2, 0, 1) : 1;
      const wind = a.step === 0 ? U.clamp(1 - U.dist(a.x, a.y, PX, PY) / 420, 0, 1) : a.step === 1 ? 0.25 : 0;
      CP.art.ground(ctx, a.id);
      CP.hero.pad(ctx, PX, PAD - 4, 1.25, { wind, glow: a.step === 0 });
      if (a.step === 2) {
        ctx.save(); ctx.translate(PX, PY - 10); ctx.rotate(CP.time * 0.7); ctx.fillStyle = '#fff6b066';
        for (let k = 0; k < 12; k++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-120, -1600); ctx.lineTo(120, -1600); ctx.fill(); }
        ctx.restore();
      }
      if (a.who) CP.art.resident(ctx, a.who, ...AR.guest, 0.9, acted(a.guest, { happy: true, wave: a.step < 3 }));
      CP.art.resident(ctx, a.id, ...AR.host, 1.3, acted(a.host, { wave: a.step < 3, talk: a.step === 3 && a.s < 3.5, happy: a.step < 3 }));
      // 伙伴：第一位落在旁边，其余在空中等着
      a.mates.forEach((id, i) => {
        const k = U.ease((a.t - 0.5 - i * 0.3) / 1.6);
        if (i) buddy(ctx, id, U.lerp(-140 - CP.view.mx, i === 1 ? 110 : at(330, 560), k), (i === 1 ? at(215, 470) : at(120, 560)) + Math.sin(CP.time * 2 + i * 2) * 10, 0.5, { mode: 'heli', happy: true });
        else stand(ctx, id, at(112, 125), U.lerp(at(330, 760), at(640, 1190), U.ease((a.t - 1.4) / 1.4)), 0.62, { morph: m, happy: true });
      });
      if (a.pal) CP.art.bird(ctx, W / 2 + Math.sin(CP.time) * 60, at(330, 520) + Math.sin(CP.time * 3) * 18, 0.8, { flap: CP.time * 3, happy: true });
      hero(ctx, a.x, a.y - (a.step === 2 ? Math.sin(m * Math.PI) * 40 : 0), 1.2, { morph: m, happy: a.step > 0, tilt: a.step ? 0 : U.clamp((a.tx - a.x) / 900, -0.15, 0.15) });
      if (a.step === 0 && a.idle > 1.8 && !a.auto) {
        const k = U.ease((CP.time * 0.7) % 1 * 1.3);
        CP.art.hand(ctx, U.lerp(a.x, PX, k), U.lerp(a.y, PY + a.gy, k), { press: true });
      }
      if (a.step === 1 && a.s > 1.5) tapHand(ctx, PX + 30, PY + 20);
      if (a.step === 3) {
        CP.art.bubble(ctx, a.line, ...AR.bubble, at(460, 560), { size: at(34, 38) });
        CP.art.icon(ctx, 'play', ...AR.play, 62 + Math.sin(CP.time * 4) * 4);
        if (a.s > 7) tapHand(ctx, AR.play[0] + 25, AR.play[1] + 15);
      }
      CP.art.icon(ctx, 'home', W - 65, 62, 42);
    },
    down(x, y) {
      if (homeHit(x, y)) return click('map');
      if (a.step === 0) { a.held = true; this.move(x, y); return; }
      if (a.step === 1) { if (a.s > 0.4 && hit(x, y, PX, PY, 200)) this.morph(); return; }
      if (a.step !== 3) return;
      if (hit(x, y, ...AR.play, 90)) return click('game', { id: a.id });
      if (a.who && hit(x, y, AR.guest[0], AR.guest[1] - 90, 95)) { poke(a.guest); talk(ISLANDS[a.who].poke); }
      else if (hit(x, y, AR.host[0], AR.host[1] - 140, 150)) { poke(a.host); talk(ISLANDS[a.id].poke); }
      else if (hit(x, y, ...AR.bubble, 200)) this.ask();
      else if (hit(x, y, PX, PY, 180)) { CP.audio.sfx('pop'); CP.fx.burst(x, y, tint()); talk(T.tickle); }
      else { CP.audio.sfx('pop'); CP.fx.burst(x, y); }
    },
    move(x, y) {
      if (a.step || a.auto || !a.held) return;
      a.idle = 0; a.tx = U.clamp(x, 130, W - 130); a.ty = U.clamp(y, 120, PY + a.gy);
    },
    flip() { a.tx = PX; a.ty = Math.min(PY + a.gy, PY - 100); if (a.step) { a.x = PX; a.y = a.ty; } },
    up() { a.held = false; },
  };

  // ---------- 任务前的亮相：约 2 秒，点一下就跳过 ----------
  let r = null;
  scenes.ready = {
    enter({ id }) {
      r = { id, t: 0, mark: 0, gone: false, all: MISSIONS[id].crew };
      readyGame(id);
      if (r.all) r.all.forEach(loadVoice); // 都要开口；加载不了就用系统语音
      CP.audio.stopSay(); CP.audio.music(MISSIONS[id].music); CP.audio.sfx('transform');
    },
    update(dt) {
      r.t += dt;
      if (r.t > [0.75, 1.15, 1.6][r.mark]) { r.mark++; CP.audio.sfx(['pop', 'click', 'good'][r.mark - 1]); CP.fx.burst(W / 2, H / 2 + 20, tint(), 14); }
      if (r.t > 2.3) this.go();
    },
    go() { if (!r.gone) { r.gone = true; CP.go('game', { id: r.id }); } },
    draw(ctx) {
      const c = MISSIONS[r.id].color, m = U.clamp(r.t / 0.95, 0, 1), k = U.clamp((r.t - 0.95) / 0.95, 0, 1);
      const g = ctx.createRadialGradient(W / 2, H / 2 + 20, 60, W / 2, H / 2 + 20, 800); g.addColorStop(0, '#fff8d8'); g.addColorStop(1, c); ctx.fillStyle = g; CP.flood(ctx);
      ctx.save(); ctx.translate(W / 2, H / 2 + 20); ctx.rotate(CP.time * 0.3); ctx.fillStyle = '#ffffff55';
      for (let i = 0; i < 14; i++) { ctx.rotate(TAU / 14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-95, -1200); ctx.lineTo(95, -1200); ctx.fill(); }
      ctx.restore();
      const o = { morph: m, sup: m === 1 ? k : 0, power: k, happy: true };
      if (r.all) r.all.slice(0, 4).forEach((id, i, all) => CP.tall ? buddy(ctx, id, all.length < 3 ? 360 : 190 + i % 2 * 340, 500 + (all.length < 3 ? i : i >> 1) * 370 + Math.sin(CP.time * 3 + i) * 10, 0.95, o)
        : buddy(ctx, id, 640 + (i - (all.length - 1) / 2) * 300, 420 + Math.sin(CP.time * 3 + i) * 10 + (i % 3 ? -40 : 30), 0.88, o));
      else hero(ctx, W / 2, at(400, 700), at(1.5, 1.7), o);
      const q = U.ease(r.t * 2.5);
      ctx.save(); ctx.translate(r.all ? W / 2 : at(230, 360), r.all ? at(100, 180) : at(200, 230)); ctx.scale(q, q); shape(ctx, '#fffaf0', 0, () => ctx.arc(0, 0, 82, 0, TAU)); ctx.strokeStyle = c; ctx.lineWidth = 9; ctx.stroke(); emblem(ctx, r.id, 0, 0, 60); ctx.restore();
    },
    down() { if (r.t > 0.4) this.go(); },
  };

  // ---------- 小游戏与任务外壳 ----------
  let g = null;
  // 悄悄调难度：连续两次很顺才升，连续两次不顺就降
  function adapt(id, smooth) {
    const s = U.clamp((save.streak[id] || 0), -2, 2), n = smooth ? Math.max(0, s) + 1 : Math.min(0, s) - 1;
    const lv = save.skill[id] || 0;
    if (Math.abs(n) >= 2) { save.skill[id] = U.clamp(lv + Math.sign(n), 0, 2); save.streak[id] = 0; }
    else save.streak[id] = n;
  }
  scenes.game = {
    enter({ id }) {
      CP.audio.stopSay();
      CP.audio.music(MISSIONS[id] ? MISSIONS[id].music : id === 'stars' ? 'night' : 'play');
      let done = false;
      g = CP.minigames[id].create({
        level: save.skill[id] || 0, times: (MISSIONS[id] ? save.medals : save.stickers)[id] || 0, two,
        say: (t, who = 'hero') => CP.audio.say(t, { who }),
        done(r) {
          if (done || CP.sceneName !== 'game') return;
          done = true;
          if (!two) adapt(id, !!(r && r.smooth));
          CP.go('party', { id });
        },
      });
    },
    update(dt) { if (g.update) g.update(dt); },
    draw(ctx) { g.draw(ctx); CP.art.icon(ctx, 'home', W - 65, 62, 42); },
    down(x, y) { if (homeHit(x, y)) return click('map'); if (g.down) g.down(x, y); },
    move(x, y) { if (g.move) g.move(x, y); },
    up(x, y) { if (g.up) g.up(x, y); },
  };

  // ---------- 庆祝 ----------
  let GIFT, PT; // PT：庆祝页的位置
  const job = id => MISSIONS[id];
  let p, sinceRest = 0; // sinceRest：上次休息后玩了几局，重玩也算
  scenes.party = {
    enter({ id }) {
      const job = MISSIONS[id], before = trailMax(), from = save.stars, fresh = !job && !save.stickers[id];
      const box = job ? save.medals : save.stickers;
      box[id] = (box[id] || 0) + 1;
      if (job) haul = 0; // 任务没有飞行路上的星星
      save.stars += haul;
      const unlock = trailMax() > before;
      if (unlock && !before) save.trail = 1; // 第一次自动用上，以后只展示，不改孩子选的
      CP.persist();
      sinceRest++;
      const fr = job ? [] : friends(id), team = !!(job && job.crew);
      p = { id, job, team, t: 0, next: 0, all: fresh && total() === IDS.length, from, got: haul, fed: 0, unlock, kinds: Array.from({ length: trailMax() - before }, (_, i) => before + 1 + i), rest: save.rest > 0 && sinceRest >= save.rest,
        gift: !!(job && job.toy && box[id] === 1), // 第一次拿到奖章：送出里面的小玩具
        hat: fresh ? id : '', worn: save.hat, // 第一次送完这座岛：当场收到新帽子
        host: actor(), guest: actor(), mates: team ? job.crew.filter(k => k !== save.hero).slice(0, 3) : mates(),
        who: job ? '' : a && a.id === id ? a.who : fr.length ? U.pick(fr) : '' };
      haul = 0;
      CP.audio.music('party'); CP.audio.sfx('win');
      const mine = p, alive = () => CP.sceneName === 'party' && p === mine;
      (async () => {
        await talk((job || ISLANDS[id]).thanks);
        if (alive() && mine.gift) await talk(T.toyNew);
        if (alive() && mine.hat) await talk(T.hatNew);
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
    head() { const n = p.mates.length, s = n ? 1.05 : 1.15; const [hx, hf] = PT.hero(n); return [hx, hf - 135 * s + INFO[save.hero].top * 0.56 * s]; },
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
      if (!p.job) CP.art.jar(ctx, 105, 130, 0.9, { fill: full || Math.floor(sum / TRAIL_STEP) > Math.floor(p.from / TRAIL_STEP) ? 1 : (sum % TRAIL_STEP) / TRAIL_STEP });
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

  // ---------- 休息：天黑了，大家打哈欠；不强制退出 ----------
  // 点一点小灯，伙伴就睡着；不点也会慢慢自己睡着。全睡着以后才出现“醒来”
  let nap = null;
  let NAP, NB;
  function lantern(ctx, x, y, k) { // k：亮度
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = ctx.lineCap = 'round';
    if (k > 0) { const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 120); g.addColorStop(0, `rgba(255,226,140,${0.75 * k})`); g.addColorStop(1, 'rgba(255,226,140,0)'); ctx.fillStyle = g; ctx.fillRect(-120, -120, 240, 240); }
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -30, 13, Math.PI, 0); ctx.stroke();
    shape(ctx, '#7d8db8', 5, () => ctx.ellipse(0, 0, 25, 29, 0, 0, TAU));
    ctx.globalAlpha = k; shape(ctx, '#ffe38a', 5, () => ctx.ellipse(0, 0, 25, 29, 0, 0, TAU)); ctx.globalAlpha = 1;
    for (const q of [-28, 28]) shape(ctx, '#e8a24a', 4, () => ctx.ellipse(0, q, 17, 6, 0, 0, TAU));
    ctx.restore();
  }
  scenes.rest = {
    flip() { nap.list.forEach((o, i) => { [o.x, o.y, o.s] = NAP[i]; }); },
    enter() {
      sinceRest = 0;
      nap = { t: 0, idle: 0, end: 0, asked: false, list: [save.hero, ...mates()].map((id, i) => ({ id, x: NAP[i][0], y: NAP[i][1], s: NAP[i][2], off: 0 })) };
      const mine = nap;
      CP.audio.music('night');
      talk(T.rest).then(() => { if (CP.sceneName === 'rest' && nap === mine && !mine.end && !mine.asked) { mine.asked = true; talk(T.lamps); } });
    },
    lampAt: o => [o.x + 165 * o.s + 12, o.y + 118 * o.s + 14],
    sleep(o, quiet) {
      o.off = 0.01; nap.idle = quiet ? 13 : 0; nap.asked = true;
      CP.audio.sfx('click'); CP.audio.note(Math.max(0, nap.list.filter(q => !q.off).length));
      if (nap.list.every(q => q.off)) { nap.end = 0.01; talk(T.night); }
    },
    update(dt) {
      nap.t += dt; nap.idle += dt;
      for (const o of nap.list) if (o.off) o.off = Math.min(1, o.off + dt * 1.4);
      if (nap.end) nap.end += dt;
      else if (nap.idle > 17) this.sleep(nap.list.slice().reverse().find(o => !o.off), true); // 没人点，就一个接一个自己睡着
    },
    draw(ctx) {
      CP.art.sky(ctx, 'stars', CP.time * 5);
      const dark = nap.list.reduce((n, o) => n + o.off, 0) / nap.list.length;
      CP.art.cloud(ctx, W / 2, NAP[0][1] + 135, at(3.2, 2.9), {});
      for (const o of nap.list.slice().reverse()) {
        const big = o.id === save.hero, y = o.y + Math.sin(CP.time * 1.1 + o.x) * 5;
        if (!big) CP.art.cloud(ctx, o.x, o.y + 62, 1.7, {});
        buddy(ctx, o.id, o.x, y, o.s, { mode: 'heli', sleepy: o.off > 0.3 });
      }
      ctx.fillStyle = `rgba(16,20,58,${0.42 * dark})`; CP.flood(ctx);
      for (const o of nap.list) {
        lantern(ctx, ...this.lampAt(o), 1 - o.off);
        if (o.off >= 1) for (let i = 0; i < 2; i++) {
          const k = (CP.time * 0.3 + i / 2 + o.x * 0.01) % 1, z = 0.5 + o.s * 0.5;
          ctx.save(); ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9; text(ctx, 'Z', o.x + 115 * o.s + k * 70, o.y - 70 * o.s - k * 110 * z, (24 + k * 26) * z, '#fff', '#5a5aa8'); ctx.restore();
        }
      }
      if (nap.end > 4) CP.art.icon(ctx, 'play', ...NB, at(48, 60));
      const o = nap.list.find(q => !q.off);
      if (o && nap.idle > 6) { const [x, y] = this.lampAt(o); tapHand(ctx, x + 10, y + 14); }
    },
    down(x, y) {
      if (nap.end > 4 && hit(x, y, ...NB, 85)) return click('map', { wake: true });
      const o = nap.list.slice().reverse().find(q => hit(x, y, q.x, q.y, 165 * q.s + 25) || hit(x, y, ...this.lampAt(q), 60));
      if (o && !o.off) return this.sleep(o);
      if (o) { CP.audio.note(0); return; } // 睡着了就不吵醒
      if (!nap.end) CP.audio.sfx('star');
      CP.fx.burst(x, y, '#fff3b0', nap.end ? 3 : 8);
    },
  };

  // ---------- 贴纸册 ----------
  // 上面贴纸，下面任务奖章，一页五枚；竖版各分两排：三枚、两枚
  const SX = i => CP.tall ? (i < 3 ? 130 + i * 230 : 245 + (i - 3) * 230) : 160 + i * 240;
  const SY = i => CP.tall ? (i < 3 ? 260 : 490) : 250, MY = i => CP.tall ? (i < 3 ? 745 : 975) : 500;
  let bookPage = 0;
  const count = (ctx, n, x, y) => { if (n > 0) text(ctx, '×' + n, x, y, 36); };
  scenes.book = {
    flip: swReset, cancel() { sw.held = sw.drag = false; },
    update: swStep,
    enter() { bookPage = 0; swReset(); talk(total() || MIDS.some(k => save.medals[k]) ? T.book : T.bookEmpty); },
    draw(ctx) {
      CP.art.sky(ctx, 'map', CP.time * 6);
      text(ctx, save.name ? save.name + '的贴纸册' : '贴纸册', W / 2, at(80, 78), at(64, 54));
      IDS.forEach((id, i) => {
        const n = save.stickers[id] || 0;
        CP.art.sticker(ctx, id, SX(i), SY(i), 98, { locked: !n });
        count(ctx, n, SX(i) + 84, SY(i) + 98);
      });
      flips(ctx, bookPage, pages(MIDS, 5), BFLIP);
      swDraw(ctx, 'medal', dp => pageOf(MIDS, bookPage + dp, 5).forEach((id, i) => {
        medal(ctx, id, SX(i), MY(i), 82, { locked: !save.medals[id] });
        count(ctx, save.medals[id] || 0, SX(i) + 84, MY(i) + 82);
        if (save.medals[id] && MISSIONS[id].toy) { // 这枚奖章带小玩具，点一下拿去乐园
          disc(ctx, SX(i) - 78, MY(i) + 88, 42, '#fffaf0'); ctx.save(); ctx.translate(SX(i) - 78, MY(i) + 88); MISSIONS[id].toy.draw(ctx, still(0.45)); ctx.restore();
        }
      }));
      CP.art.icon(ctx, 'back', 75, 75, 48);
      CP.art.icon(ctx, 'album', W - 70, 75, 48);
    },
    can: () => [bookPage > 0, bookPage < pages(MIDS, 5) - 1],
    turn(d) { bookPage += d; swTurn('medal', d); },
    down(x, y) { swDown(x, y, y > at(375, 610) ? 'medal' : ''); },
    move(x, y) { swMove(x, y, this.can()); },
    up(x) { const d = swUp(x, this.can()); if (d === 'tap') this.tap(sw.x, sw.y); else if (d) this.turn(d); },
    tap(x, y) {
      if (hit(x, y, 75, 75, 72)) return click('map');
      if (hit(x, y, W - 70, 75, 70)) return click('toys');
      const turn = flipHit(x, y, bookPage, pages(MIDS, 5), BFLIP);
      if (turn) return this.turn(turn);
      const gift = pageOf(MIDS, bookPage, 5).find((id, k) => MISSIONS[id].toy && save.medals[id] && hit(x, y, SX(k) - 78, MY(k) + 88, 52));
      if (gift) return click('toys', { add: gift });
      const j = pageOf(MIDS, bookPage, 5).find((id, k) => hit(x, y, SX(k), MY(k) + 20, 112));
      if (j) {
        if (save.medals[j]) { CP.audio.sfx('star'); CP.fx.burst(x, y, MISSIONS[j].color); talk(MISSIONS[j].thanks); }
        else { CP.audio.sfx('pop'); talk(T.medalLocked); }
        return;
      }
      const i = IDS.findIndex((id, k) => hit(x, y, SX(k), SY(k), at(118, 112)));
      if (i < 0) return;
      if (save.stickers[IDS[i]]) { CP.audio.sfx('star'); CP.fx.burst(x, y); talk(ISLANDS[IDS[i]].thanks); }
      else { CP.audio.sfx('pop'); talk(T.locked); }
    },
  };

  // ---------- 打扮主角：桨叶颜色、帽子、拖尾 ----------
  const HATS = ['', ...IDS];
  const hatAt = i => CP.tall ? [140 + (i % 3) * 220, 905 + Math.floor(i / 3) * 130] : [100 + (i % 2) * 135, 215 + Math.floor(i / 2) * 135];
  const trailAt = i => CP.tall ? [120 + i * 160, 1185] : [1165, 175 + i * 120];
  const bladeAt = i => CP.tall ? [140 + (i % 3) * 220, 625 + Math.floor(i / 3) * 135] : [215 + i * 170, 638];
  const MIRROR = () => at([660, 335, 1.45], [360, 330, 1.35]);
  const dress = { t: 9, robot: false };
  scenes.paint = {
    enter() { dress.t = 9; dress.robot = false; talk(T.paint); },
    update(dt) { dress.t += dt; },
    draw(ctx) {
      CP.art.sky(ctx, 'title', CP.time * 20);
      const k = U.clamp(dress.t / 1.8, 0, 1), [hx, hy, hs] = MIRROR(), y = hy + Math.sin(CP.time * 2) * 8;
      if (save.trail) {
        const pts = [];
        for (let i = 0; i < 60; i++) pts.push({ x: hx - at(330, 300) + i * 4, y: y + Math.sin(i / 9 + CP.time * 3) * 18, n: i * 0.3 + CP.time * 2 });
        drawTrail(ctx, Math.min(save.trail, trailMax()), pts);
      }
      hero(ctx, hx, y, hs, { morph: dress.robot ? k : 1 - k, happy: true });
      BLADES.forEach((c, i) => { // 小桨叶慢慢转
        const [x, by] = bladeAt(i), on = c === save.paint;
        disc(ctx, x, by, on ? 60 : 55, on ? '#fff0b3' : '#fffaf0', on);
        ctx.save(); ctx.translate(x, by); ctx.rotate(CP.time * (on ? 1.6 : 0.4) + i); ctx.lineJoin = 'round';
        for (let j = 0; j < 3; j++) { ctx.rotate(TAU / 3); shape(ctx, c || INFO[save.hero].blade, 4, poly(ctx, [6, -7], [43, -12], [43, 9], [6, 5])); if (!c) shape(ctx, INFO[save.hero].tip, 0, poly(ctx, [33, -9], [41, -10], [41, 7], [33, 6.5])); }
        shape(ctx, '#ffffff', 4, () => ctx.arc(0, 0, 9, 0, TAU)); ctx.restore();
      });
      HATS.forEach((id, i) => {
        const [x, hy] = hatAt(i);
        if (id && !save.stickers[id]) return CP.art.sticker(ctx, id, x, hy, 50, { locked: true });
        disc(ctx, x, hy, 56, '#fffaf0', save.hat === id);
        ctx.save(); ctx.beginPath(); ctx.arc(x, hy, 53, 0, TAU); ctx.clip(); // 只露出头顶，帽子看得更清楚
        hero(ctx, x, hy + 74, 0.7, { morph: 1, hat: id }); ctx.restore();
      });
      for (let i = 0; i < 4; i++) {
        const [x, ty] = trailAt(i), open = i < trailMax();
        disc(ctx, x, ty, 50, open ? '#8fd6ee' : '#c9d3d8', open && save.trail === i + 1);
        if (open) {
          const pts = [];
          for (let j = 0; j < 16; j++) pts.push({ x: x - 32 + j * 4.2, y: ty, n: j * 0.5 });
          drawTrail(ctx, i + 1, pts);
        } else CP.art.star(ctx, x, ty, 24, { color: '#eef2f4' });
      }
      CP.art.icon(ctx, 'back', 75, 75, 48);
    },
    down(x, y) {
      if (hit(x, y, 75, 75, 66)) return click('map');
      const wear = (k, v) => { save[k] = v; CP.persist(); CP.audio.sfx('good'); CP.fx.burst(MIRROR()[0], MIRROR()[1] - 135, tint(), 24); talk(T.pretty); };
      const h = HATS.findIndex((id, i) => hit(x, y, ...hatAt(i), 64));
      if (h >= 0) { if (h && !save.stickers[HATS[h]]) { CP.audio.sfx('pop'); talk(T.hatLocked); } else wear('hat', HATS[h]); return; }
      const r = [0, 1, 2, 3].findIndex(i => hit(x, y, ...trailAt(i), 60));
      if (r >= 0) { if (r >= trailMax()) { CP.audio.sfx('pop'); talk(T.trailLocked); } else wear('trail', save.trail === r + 1 ? 0 : r + 1); return; }
      const c = BLADES.findIndex((_, i) => hit(x, y, ...bladeAt(i), at(78, 66)));
      if (c >= 0) return wear('paint', BLADES[c]);
      if (hit(x, y, MIRROR()[0], MIRROR()[1], 210) && dress.t > 1.9) { dress.robot = !dress.robot; dress.t = 0; CP.audio.sfx('transform'); talk(T.morph); }
    },
  };

  // ---------- 贴贴乐园：自由摆放，没有对错 ----------
  const TOYS = MIDS.filter(k => MISSIONS[k].toy); // 奖章里的小玩具，得到奖章就能玩
  const still = s => ({ s, t: CP.time, q: 99, n: 0 });
  const KINDS = [...HEROES, 'boss', ...IDS, ...TOYS, 'bird', 'star', 'cloud', 'balloon'];
  const PAGES = Array.from({ length: pages(KINDS, 10) }, (_, i) => pageOf(KINDS, i, 10)); // 托盘一页十个，最右边是翻页箭头
  // 托盘：横版一排十一格，竖版两排，最后一格都是翻页
  let TRAY = 596;
  const trayX = i => CP.tall ? (i === 10 ? 648 : 72 + i % 5 * 115) : 62 + i * 115.5, trayY = i => CP.tall ? (i === 10 ? 1150 : 1085 + (i > 4) * 125) : 658;
  // 乐园存档按横版坐标存，竖版摆放时换算
  const toStage = o => ({ x: o.x * W / 1280, y: o.y * TRAY / 596 }), toSave = o => ({ x: Math.round(o.x * 1280 / W), y: Math.round(o.y * 596 / TRAY) });
  const isOpen = k => ISLANDS[k] ? !!save.stickers[k] : !MISSIONS[k] || !!save.medals[k];
  const toy = { list: [], lost: [], drag: null, from: null, brush: '', moved: false, idle: 0, page: 0 };
  // cy：角色脚底定位，抓取点取身体中央
  const midY = o => o.y - (ISLANDS[o.kind] || o.kind === 'boss' ? 75 : 0);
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
        else drawToy(ctx, { kind: k, x, y: ty + (ISLANDS[k] || k === 'boss' ? 42 : 2) }, HEROES.includes(k) ? 0.45 : 0.5);
      });
      if (toy.drag) drawToy(ctx, toy.drag, 1.12);
      CP.art.icon(ctx, 'back', 75, 75, 48);
      CP.art.island(ctx, IDS[(IDS.indexOf(save.ground) + 1) % 5], W - 90, 80, 0.55, { pulse: true });
      if (toy.idle > 5 && !toy.list.length) {
        const k = U.ease((CP.time * 0.5) % 1 * 1.3);
        CP.art.hand(ctx, U.lerp(trayX(0), at(500, 360), k), U.lerp(trayY(0), at(400, 640), k), { press: true });
      }
    },
    down(x, y) {
      toy.idle = 0; toy.moved = false; toy.from = { x, y };
      if (hit(x, y, 75, 75, 70)) return click('map');
      if (hit(x, y, W - 90, 80, 80)) { save.ground = IDS[(IDS.indexOf(save.ground) + 1) % 5]; CP.audio.sfx('whoosh'); keepToys(); return; }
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
        else if (HEROES.includes(o.kind)) { CP.audio.sfx('transform'); talk(T.tickle, o.kind); }
        else CP.fx.burst(o.x, o.y);
      }
      keepToys();
    },
  };

  // ---------- 两套排版 ----------
  CP.onStage(() => {
    W = CP.W; H = CP.H;
    WING = at([[215, 330, 0.62], [1085, 300, 0.62], [1010, 545, 0.52]], [[165, 370, 0.6], [560, 400, 0.6], [545, 935, 0.56]]);
    STAR = at([640, 375, 1.35], [355, 680, 1.5]);
    ISLE = at(Object.fromEntries(IDS.map(k => [k, [ISLANDS[k].x, ISLANDS[k].y]])), { rain: [185, 285], stars: [530, 255], hoist: [185, 775], bridge: [530, 710], shells: [440, 960] });
    SPOTS = at([[443, 235], [862, 235]], [[185, 520], [530, 470]]);
    HOME = H - 720; MB = at([245, 370, 1065, 1195, 645], [255, 385, 520, 650, 1205]);
    FLIP = at([[46, 250, 1], [1234, 250, -1]], [[205, 1212, 1], [515, 1212, -1]]); FACE = at([[46, 332], [1234, 332]], [[292, 1212], [428, 1212]]);
    BFLIP = at([[42, 500, 1], [1238, 500, -1]], [[250, 1170, 1], [470, 1170, -1]]); JOBS = at(3, 2);
    [PX, PY] = at([400, 430], [220, 770]); PAD = PY + 162;
    AR = at({ host: [880, 620], guest: [1150, 600], bubble: [830, 190], play: [640, 640] }, { host: [525, 965], guest: [600, 1190], bubble: [360, 300], play: [360, 1170] });
    GIFT = at([425, 135], [130, 400]);
    PT = at({ hero: n => [n ? 310 : 330, 610], host: [1060, 635], guest: [820, 640], team: [[105, 640], [495, 640], [775, 640]], mates: [[108, 640], [505, 640]], hat: [500, 395], play: [600, 630], again: [745, 640] },
      { hero: () => [215, 910], host: [530, 930], guest: [625, 1190], team: [[95, 1190], [625, 1190], [360, 640]], mates: [[90, 1190], [215, 1200]], hat: [360, 560], play: [375, 1165], again: [500, 1180] });
    NAP = at([[640, 385, 1.3], [230, 500, 0.62], [1040, 430, 0.62], [235, 200, 0.62]], [[340, 560, 1.3], [170, 930, 0.62], [540, 960, 0.62], [180, 260, 0.62]]); NB = at([1160, 620], [600, 1190]);
    TRAY = at(596, 1020);
  });

  // ---------- 家长设置（长按齿轮打开） ----------
  const $ = id => document.getElementById(id);
  const HINT = '录下家人的声音，小飞机会替你播放。录音只保存在这台设备上。';
  let recording = null;
  const recRows = [...document.querySelectorAll('[data-slot]')];
  async function refreshRec() {
    for (const row of recRows) {
      const has = await CP.audio.rec.has(row.dataset.slot);
      for (const b of row.querySelectorAll('button')) {
        const isRec = b.dataset.act === 'rec';
        if (isRec) b.textContent = recording === row.dataset.slot ? '停止' : '录音';
        b.disabled = recording ? !(isRec && recording === row.dataset.slot) : !isRec && !has;
      }
    }
  }
  async function stopRec() {
    if (!recording) return;
    const ok = await CP.audio.rec.stop();
    recording = null;
    $('msg').textContent = ok ? '录好啦，可以试听。' : '没有录到声音，请再试一次。';
  }
  function openParent() {
    CP.audio.stopSay();
    $('p-name').value = save.name;
    for (const k in save.volume) $('p-' + k).value = save.volume[k];
    $('p-rest').value = String(save.rest);
    $('msg').textContent = HINT;
    $('parent').classList.add('open');
    refreshRec();
  }
  $('p-name').addEventListener('input', e => { save.name = e.target.value.trim().slice(0, 8); CP.persist(); });
  for (const k of ['music', 'sfx', 'voice']) $('p-' + k).addEventListener('input', e => {
    save.volume[k] = +e.target.value; CP.audio.setVolumes(save.volume); CP.persist();
  });
  $('p-rest').addEventListener('change', e => { save.rest = +e.target.value; CP.persist(); });
  let busy = false;
  for (const row of recRows) row.addEventListener('click', async e => {
    const act = e.target.dataset.act, s = row.dataset.slot;
    if (!act || busy) return;
    busy = true;
    try {
      if (act === 'rec' && recording) await stopRec();
      else if (act === 'rec') {
        $('msg').textContent = '正在打开麦克风……';
        if (await CP.audio.rec.start(s)) { recording = s; $('msg').textContent = '正在录音，说完点“停止”。'; }
        else $('msg').textContent = '无法使用麦克风，请检查浏览器的麦克风权限。';
      } else if (act === 'play') CP.audio.rec.play(s);
      else if (act === 'remove') { await CP.audio.rec.remove(s); $('msg').textContent = '已删除。'; }
      await refreshRec();
    } finally { busy = false; }
  });
  $('p-close').addEventListener('click', async () => {
    await stopRec();
    $('parent').classList.remove('open');
  });
})();
