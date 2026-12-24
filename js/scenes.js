// 场景流程：标题 → 地图 → 飞行 → 降落变身 → 小游戏 → 庆祝；另有打扮、贴纸册、乐园、休息
(() => {
  const CP = window.CP = window.CP || {};
  const { W, H, util: U, scenes, save } = CP;
  const TAU = Math.PI * 2;

  // ---------- 台词：全部固定文本，登记后由配音工具统一生成 ----------
  const book = CP.lines = CP.lines || [];
  const L = (who, ...list) => {
    for (const text of list) book.push({ who, text });
    return { who, list, last: -1 };
  };
  // 同一组里不连续说同一句
  const talk = set => {
    let i = Math.floor(Math.random() * set.list.length);
    if (i === set.last) i = (i + 1) % set.list.length;
    set.last = i;
    return CP.audio.say(set.list[i], { who: set.who });
  };
  // 有家人录音就播录音，没有就用角色配音
  const voice = async (slot, set) => { if (!await CP.audio.rec.play(slot)) await talk(set); };

  const T = {
    hello: L('tuantuan', '小队长，你来啦！我是团团，我们去送包裹吧！', '嘿，小队长！花瓣都转好啦，今天去哪儿呀？'),
    pick: L('tuantuan', '下一个包裹，送给谁呢？', '还有小岛在等我们哦，点一点吧！', '嗯……这次飞去哪儿好呢？'),
    tickle: L('tuantuan', '阿——嚏！咦，我的花瓣呢？', '哈哈哈，好痒呀！', '看我转圈圈，哎呀，头晕啦！', '嘿嘿，你找到我啦！'),
    go: L('tuantuan', '包裹装好啦！用手指带我飞吧！', '坐稳咯，我们起飞啦！', '呼噜噜，花瓣转起来！出发！'),
    storm: L('tuantuan', '咦，乌云在生闷气，我们靠近点，吹吹它！'),
    stormOk: L('tuantuan', '呼——！哇，彩虹出来啦！'),
    bird: L('tuantuan', '有只小鸟！停在它旁边，陪陪它吧。'),
    birdOk: L('tuantuan', '小鸟跟我们一起飞啦！'),
    balloon: L('tuantuan', '气球上挂着礼物，快去接住它！'),
    balloonOk: L('tuantuan', '接到啦！里面全是亮晶晶的星星！'),
    seed: L('tuantuan', '哇，是太阳种子！快接住它！'),
    superGo: L('tuantuan', '太阳花，开！超级团团，准备好啦！'),
    superOn: L('tuantuan', '呼——！飞得好快呀！冲过花环！', '抓稳咯，我们加速啦！'),
    superOff: L('tuantuan', '嘿嘿，变回来啦！刚才真痛快！'),
    land: L('tuantuan', '看到大花了吗？带我轻轻落下去。', '到啦到啦！把我放到大花上吧！'),
    landed: L('tuantuan', '稳稳落地！点点我，我要变身啦！'),
    morph: L('tuantuan', '花瓣转转，团团变变变！', '花瓣抖一抖，长出小短手！', '一、二、三，开花啦！'),
    cheer: L('tuantuan', '小队长，你真棒！这张贴纸送给你！', '哇，我们做到啦！来，抱一个！', '有你帮忙，真是太好啦！'),
    unlock: L('tuantuan', '星星罐装满啦！我的花瓣会画画咯！'),
    all: L('boss', '嗬嗬嗬，五座小岛都有好天气啦！小队长，我给你敬个礼！'),
    rest: L('tuantuan', '哈——啊，我的花瓣有点累了。我们喝口水，看看远远的地方吧。', '飞了好久呀，我想眯一会儿。你也去伸个大懒腰吧！'),
    wake: L('tuantuan', '睡饱啦！小队长，我又有力气咯！'),
    book: L('tuantuan', '这是我们的贴纸，点一点，听听是谁送的！'),
    bookEmpty: L('tuantuan', '送完包裹，就能得到亮晶晶的贴纸哦！'),
    locked: L('tuantuan', '这张还在小岛上等我们呢！'),
    paint: L('tuantuan', '帮我打扮打扮吧！点我，我还会变身哦！'),
    pretty: L('tuantuan', '哇，我好喜欢这个！', '嘿嘿，我是不是很神气？', '换上新的，我觉得能飞得更高！'),
    hatLocked: L('tuantuan', '送完这座岛的包裹，就能戴这顶帽子啦！'),
    trailLocked: L('tuantuan', '再接一些星星，就能用这个啦！'),
    toys: L('tuantuan', '你来当导演！想让谁站在这里呀？'),
    two: L('tuantuan', '两个人一起玩，更好玩！大人和宝贝轮流来！'),
    one: L('tuantuan', '好呀，小队长自己来！'),
  };

  const ISLANDS = CP.islands = {
    rain: { name: '萝卜岛', x: 225, y: 285,
      ask: L('rain', '我的萝卜渴得弯了腰，快帮帮它们吧！', '太阳太晒啦，萝卜们想喝水！', '团团，你带小雨云来了吗？太好啦！'),
      thanks: L('rain', '萝卜喝饱啦，胖得都抱不动咯！', '嘻嘻，晚上我们喝萝卜汤！', '谢谢小队长！我高兴得想蹦高高！'),
      poke: L('rain', '别挠啦，我的耳朵会打结！', '嘿嘿，看我蹦！'),
      visit: L('rain', '我也来玩啦！我给大家带了萝卜！') },
    hoist: { name: '雪糕山', x: 500, y: 480,
      ask: L('hoist', '小企鹅滑到山下面，爬不上来啦！', '宝宝们玩滑梯，滑得太远啦！', '快来快来，小家伙们等你去接呢！'),
      thanks: L('hoist', '宝宝们都回家了，抱一抱！', '团团的吊篮真厉害，谢谢你们！', '太好了，一个都没少！'),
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
  const PETALS = ['#ffb13b', '#ff7f5c', '#ffe04f', '#6bb8ff', '#a9dd5b', '#ffffff'];
  const TRAIL_STEP = 30; // 每攒这么多星星，多一种拖尾
  const trailMax = () => Math.min(4, Math.floor(save.stars / TRAIL_STEP));

  const hit = (x, y, bx, by, r) => U.dist(x, y, bx, by) < r;
  const total = () => IDS.reduce((n, id) => n + (save.stickers[id] ? 1 : 0), 0);
  const level = id => Math.min(3, save.stickers[id] || 0);
  const hero = (ctx, x, y, s, o) => CP.art.tuantuan(ctx, x, y, s, { petal: save.petal, hat: save.hat, ...o });
  const tapHand = (ctx, x, y) => CP.art.hand(ctx, x, y, { press: CP.time % 1 < 0.5 });
  const click = (scene, params) => { CP.audio.sfx('click'); CP.go(scene, params); };
  const homeHit = (x, y) => hit(x, y, 1215, 62, 60);

  function text(ctx, s, x, y, size, color = '#fff', stroke = '#2f7d86') {
    ctx.save();
    ctx.font = `900 ${size}px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.2; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y);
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

  // 桨叶拖尾：1 花瓣 2 泡泡 3 小星星 4 彩带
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
        if (kind === 1) { ctx.fillStyle = save.petal; ctx.ellipse(p.x, y, 15 * k, 8 * k, p.n, 0, TAU); ctx.fill(); }
        else { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.fillStyle = '#ffffff55'; ctx.arc(p.x, y, 5 + 11 * k, 0, TAU); ctx.fill(); ctx.stroke(); }
      }
    });
    ctx.restore();
  }

  // ---------- 标题 ----------
  let titleT = 0;
  scenes.title = {
    enter() { titleT = 0; CP.audio.music('title'); },
    update(dt) { titleT += dt; },
    draw(ctx) {
      CP.art.sky(ctx, 'title', CP.time * 40);
      hero(ctx, 640 + Math.sin(CP.time * 0.8) * 40, 370 + Math.sin(CP.time * 2) * 14, 1.45, { mode: 'heli', happy: true, tilt: Math.sin(CP.time * 0.8) * 0.06 });
      text(ctx, '云朵快递队', 640, 110, 104);
      CP.art.icon(ctx, 'play', 640, 605, 76 + Math.sin(CP.time * 4) * 5);
      if (titleT > 5) tapHand(ctx, 670, 630);
    },
    down() { click('map', { hello: true }); },
  };

  // ---------- 地图 ----------
  let two = false; // 两人轮流
  const map = { idle: 0, gear: 0, said: 0, fun: 0, kind: 0, n: 0, puffs: [] };
  const suggest = () => IDS.find(id => !save.stickers[id]) || IDS[Math.floor(CP.time / 5) % IDS.length];
  scenes.map = {
    enter(p) {
      Object.assign(map, { idle: 0, gear: 0, said: 0, fun: 0, puffs: [] });
      CP.audio.music('map');
      talk(p.hello ? T.hello : p.wake ? T.wake : T.pick);
    },
    update(dt) {
      map.idle += dt; map.fun = Math.max(0, map.fun - dt);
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
        const i = ISLANDS[id], y = i.y + Math.sin(CP.time * 1.3 + i.x) * 7;
        CP.art.island(ctx, id, i.x, y, 1, { done: !!save.stickers[id], level: level(id), pulse: id === tip });
        text(ctx, i.name, i.x, y + 112, 30);
      }
      ctx.save(); ctx.translate(95, 600 + Math.sin(CP.time * 2) * 8);
      if (map.fun) {
        const k = 1 - map.fun / 1.1;
        if (map.kind === 0) ctx.rotate(U.ease(k) * TAU);
        else if (map.kind === 1) ctx.translate(0, -Math.sin(k * Math.PI) * 150);
        else ctx.scale(1 + Math.sin(k * 25) * 0.12 * (1 - k), 1 - Math.sin(k * 25) * 0.12 * (1 - k));
      }
      hero(ctx, 0, 0, 0.62, { mode: 'heli', happy: true }); ctx.restore();
      CP.art.icon(ctx, 'hat', 230, 645, 52);
      CP.art.icon(ctx, 'two', 360, 645, 52);
      if (two) { ctx.save(); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(360, 645, 60, 0, TAU); ctx.stroke(); ctx.restore(); }
      CP.art.icon(ctx, 'album', 1065, 645, 52);
      CP.art.icon(ctx, 'book', 1195, 645, 52);
      CP.art.icon(ctx, 'gear', 1215, 62, 38);
      if (map.gear) {
        ctx.save(); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.arc(1215, 62, 48, -TAU / 4, -TAU / 4 + TAU * map.gear / 1.5); ctx.stroke(); ctx.restore();
      }
      if (map.idle > 5) tapHand(ctx, ISLANDS[tip].x + 20, ISLANDS[tip].y + 20);
    },
    down(x, y) {
      map.idle = 0;
      if (hit(x, y, 1215, 62, 55)) { map.gear = 0.01; return; }
      if (hit(x, y, 1195, 645, 64)) return click('book');
      if (hit(x, y, 1065, 645, 64)) return click('toys');
      if (hit(x, y, 230, 645, 62)) return click('paint');
      if (hit(x, y, 360, 645, 62)) { two = !two; CP.audio.sfx('good'); talk(two ? T.two : T.one); return; }
      if (hit(x, y, 95, 600, 90)) {
        if (!map.fun) { map.fun = 1.1; map.kind = map.n++ % 3; CP.audio.sfx('pop'); CP.fx.burst(95, 540, save.petal, 16); talk(T.tickle); }
        return;
      }
      const id = IDS.find(k => hit(x, y, ISLANDS[k].x, ISLANDS[k].y, 125));
      if (id) { CP.audio.sfx('pop'); CP.fx.burst(x, y); CP.go('fly', { id }); return; }
      CP.audio.sfx('pop');
      if (map.puffs.length < 8) map.puffs.push({ x, y, t: 0 });
    },
    up() { map.gear = 0; },
  };

  // ---------- 飞行 ----------
  const FLY = 23; // 秒
  let f, haul = 0, lastSkip = '';
  const SHAPES = [
    i => [i * 120, 0], i => [i * 120, Math.sin(i * 1.3) * 90],
    i => [i * 120, -Math.sin(i / 4 * Math.PI) * 130], i => [180 + Math.cos(i / 5 * TAU) * 110, Math.sin(i / 5 * TAU) * 110],
  ];
  scenes.fly = {
    enter({ id }) {
      // 三种偶遇里每趟出两种，轮流缺席
      const skip = U.pick(['storm', 'bird', 'balloon'].filter(k => k !== lastSkip));
      lastSkip = skip;
      f = { id, t: 0, x: -150, y: 360, tx: 330, ty: 360, vy: 0, items: [], spawn: 1.2, wave: Math.floor(Math.random() * 4), stars: 0, bump: 0, joy: 0,
        touched: false, leaving: false, ev: null, plan: U.shuffle(['storm', 'bird', 'balloon'].filter(k => k !== skip)), pal: 0, gift: 0, bow: 0, trail: [], n: 0,
        seed: null, seeds: 0, sup: null, k: 0, scroll: 0, combo: 0, roll: 0, press: null };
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
      if (ending) { f.tx = 1600; f.ty = 330; }
      const k = 1 - Math.exp(-dt * (ending ? 1.6 : 5)), oy = f.y;
      f.x = U.lerp(f.x, f.tx, k); f.y = U.lerp(f.y, f.ty, k);
      f.vy = U.lerp(f.vy, (f.y - oy) / Math.max(dt, 0.001), 0.2);
      for (const p of f.trail) p.x -= 300 * speed * dt;
      f.trail.push({ x: f.x - 90, y: f.y, n: f.n += 0.3 });
      if (f.trail.length > 60) f.trail.shift();

      // 偶遇：第 6.5、13.5 秒
      if (!f.ev && !f.seed && !f.sup && f.plan.length && f.t > (f.plan.length === 2 ? 6.5 : 13.5)) {
        const kind = f.plan.shift();
        f.ev = { kind, t: 0, x: W + 200, y: U.rand(230, 420), p: 0, ok: 0 };
        talk(T[kind]);
      }
      if (f.ev) this.meet(f.ev, dt);

      f.spawn -= dt;
      if (f.spawn <= 0 && !f.ev && !f.sup && f.t < FLY - 4) {
        f.spawn = 2.7;
        const shape = SHAPES[f.wave++ % 4], y0 = U.rand(260, 470);
        for (let i = 0; i < 5; i++) { const [dx, dy] = shape(i); f.items.push({ kind: 'star', x: W + 80 + dx, y: U.clamp(y0 + dy, 130, 600) }); }
        if (f.wave % 2 === 0) f.items.push({ kind: 'cloud', x: W + 330, y: y0 > 360 ? U.rand(110, 150) : U.rand(580, 610) });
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
        const sup = f.sup && f.sup.step === 'on', d = U.dist(o.x, o.y, f.x, f.y);
        if (sup && o.kind === 'star' && d < 360) { const q = 1 - Math.exp(-dt * 9); o.x = U.lerp(o.x, f.x, q); o.y = U.lerp(o.y, f.y, q); } // 吸星星
        if (sup && o.kind === 'cloud' && d < 170) { // 撞开云朵，变成星星
          o.dead = true; CP.audio.sfx('pop'); CP.fx.burst(o.x, o.y, '#ffffff', 18); this.gain(o.x, o.y, 1);
          continue;
        }
        if (o.kind === 'star' && U.dist(o.x, o.y, f.x, f.y) < 125) { o.dead = true; this.gain(o.x, o.y, 1); }
        else if (o.kind === 'cloud' && !o.hit && U.dist(o.x, o.y, f.x, f.y) < 135) {
          o.hit = 1; f.bump = 0.7; CP.audio.sfx('bump');
          f.ty = U.clamp(f.y + (f.y < o.y ? -130 : 130), 120, 600);
        }
        if (o.hit) o.hit += dt;
      }
      f.items = f.items.filter(o => !o.dead && o.x > -250);
      if (f.x > W + 130 && !f.leaving) { f.leaving = true; haul = f.stars; CP.go('arrive', { id: f.id, pal: f.pal }); }
    },
    // 太阳种子与超级形态；返回世界的速度倍数
    boost(dt) {
      if (!f.sup) {
        if (!f.seed && !f.ev && f.seeds < 2 && f.t > (f.seeds ? 11 : 3.4) && f.t < 14) {
          f.seeds++; f.seed = { x: W + 120, y: U.rand(260, 420), t: 0 }; talk(T.seed);
        }
        const q = f.seed;
        if (!q) return 1;
        q.t += dt;
        if (q.t < 7) q.x = U.lerp(q.x, 760, 1 - Math.exp(-dt * 2)); else q.x -= 330 * dt;
        if (q.t > 0.6 && U.dist(q.x, q.y, f.x, f.y) < 165) {
          f.seed = null; f.seeds = 2; f.combo = 0; f.roll = 0;
          f.sup = { step: 'morph', t: 0, mark: 0, wave: 0 };
          CP.audio.sfx('transform'); CP.fx.burst(q.x, q.y, '#ffd84d', 30); talk(T.superGo);
        } else if (q.x < -150) f.seed = null;
        return 1;
      }
      const u = f.sup;
      u.t += dt;
      if (u.step === 'morph') {
        f.k = U.clamp((u.t - 0.25) / 2.35, 0, 1);
        f.tx = 470; f.ty = 370;
        // 每扣上一块装甲，响一声、亮一下
        const marks = [0.14, 0.38, 0.6, 0.74, 0.92];
        if (u.mark < marks.length && f.k > marks[u.mark]) {
          CP.audio.sfx(['pop', 'pop', 'click', 'star', 'good'][u.mark++]);
          CP.fx.burst(f.x, f.y, U.pick(['#ffd84d', '#a9dd5b', '#ffffff']), 12);
        }
        if (u.t > 2.9) { u.step = 'on'; u.t = 0; CP.audio.sfx('whoosh'); talk(T.superOn); }
        return 0.2;
      }
      if (u.step === 'on') {
        u.wave -= dt;
        if (u.wave <= 0 && u.t < 7) {
          u.wave = 1.15; u.n = (u.n || 0) + 1;
          const y = 360 + Math.sin(u.n * 1.25) * 170;
          f.items.push({ kind: 'hoop', x: W + 140, y });
          for (let i = 0; i < 3; i++) f.items.push({ kind: 'star', x: W + 330 + i * 95, y: U.clamp(y + U.rand(-120, 120), 130, 600) });
          if (u.n % 2) f.items.push({ kind: 'cloud', x: W + 470, y: 360 + Math.sin((u.n + 0.5) * 1.25) * 170 });
        }
        if (u.t > 9) { u.step = 'off'; u.t = 0; CP.audio.sfx('grow'); CP.fx.burst(f.x, f.y, save.petal, 34); talk(T.superOff); }
        return U.lerp(1, 2.6, U.ease(u.t / 0.6));
      }
      f.k = 1 - U.clamp(u.t / 1.1, 0, 1);
      if (u.t > 1.1) { f.sup = null; f.k = 0; f.spawn = 0.6; }
      return U.lerp(2.6, 1, U.ease(u.t / 1.1));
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
        e.x = U.lerp(e.x, 800, 1 - Math.exp(-dt * 2.2));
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
      if (e.ok > 1.6 || e.x < -250) { f.ev = null; f.spawn = 0.3; }
    },
    draw(ctx) {
      const SA = CP.superArt, morphing = f.sup && f.sup.step === 'morph', fast = f.sup && f.sup.step === 'on';
      CP.art.sky(ctx, f.id, f.scroll * 190);
      // 变身特写：镜头推近，光束从团团身后散开
      const zoom = morphing ? U.ease(f.sup.t / 0.5) * (1 - U.ease((f.sup.t - 2.4) / 0.5)) : 0;
      ctx.save();
      if (zoom) {
        const z = 1 + zoom * 0.5;
        ctx.translate(U.lerp(f.x, 640, zoom), U.lerp(f.y, 370, zoom)); ctx.scale(z, z); ctx.translate(-f.x, -f.y);
        ctx.save(); ctx.translate(f.x, f.y); ctx.globalAlpha = zoom;
        ctx.fillStyle = '#2f7d8699'; ctx.fillRect(-1300, -900, 2600, 1800);
        ctx.rotate(CP.time * 0.35); ctx.fillStyle = '#ffe58a77';
        for (let i = 0; i < 14; i++) { ctx.rotate(TAU / 14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-70, -950); ctx.lineTo(70, -950); ctx.fill(); }
        ctx.restore();
      }
      if (fast) { // 速度线
        ctx.save(); ctx.strokeStyle = '#ffffffb0'; ctx.lineCap = 'round';
        for (let i = 0; i < 16; i++) {
          const x = W + 200 - ((f.scroll * 640 + i * 397) % (W + 500)), y = 95 + (i * 173) % 560;
          ctx.lineWidth = 3 + i % 3 * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 110 + i % 4 * 45, y); ctx.stroke();
        }
        ctx.restore();
      }
      if (f.bow) CP.art.rainbow(ctx, 640, 520, 1.5, Math.min(1, f.bow, (6 - f.bow) * 1.5) * 0.8);
      for (const o of f.items) {
        if (o.kind === 'hoop') SA.hoop(ctx, o.x, o.y, 1.15, false, o.lit);
        else if (o.kind === 'star') CP.art.star(ctx, o.x, o.y + Math.sin(CP.time * 4 + o.x / 90) * 5, 36, { glow: true, face: true });
        else CP.art.cloud(ctx, o.x, o.y, 1.15 + (o.hit ? Math.sin(o.hit * 18) * 0.12 * Math.max(0, 1 - o.hit) : 0), { face: true });
      }
      drawTrail(ctx, Math.min(save.trail, trailMax()), f.trail);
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
        f.px = U.lerp(f.px, f.x - 175, 0.07); f.py = U.lerp(f.py, f.y - 45, 0.07);
        CP.art.bird(ctx, f.px, f.py + Math.sin(CP.time * 5) * 8, 0.8, { flap: CP.time * 3, happy: true });
      }
      CP.art.parcel(ctx, f.x + (f.gift ? -28 : 4), f.y + 118, 0.5, f.id);
      if (f.gift) CP.art.parcel(ctx, f.x + 38, f.y + 122, 0.42, 'stars');
      if (f.seed) {
        SA.sunSeed(ctx, f.seed.x, f.seed.y + Math.sin(CP.time * 3) * 12, 1.05);
        if (f.seed.t > 3 && f.seed.t < 7) CP.art.hand(ctx, U.lerp(f.x, f.seed.x, (CP.time * 0.7) % 1), U.lerp(f.y, f.seed.y, (CP.time * 0.7) % 1), { press: true });
      }
      const tilt = U.clamp(f.vy / 1400, -0.25, 0.25) + (f.bump ? Math.sin(f.bump * 26) * 0.2 * f.bump : 0), hy = f.y + Math.sin(CP.time * 3) * 6;
      if (f.sup) {
        // 装甲扣合到最后，得意地翻一个跟头
        const flip = morphing ? U.ease((f.sup.t - 1.75) / 0.75) * TAU : 0;
        SA.superTuantuan(ctx, f.x, hy, 0.92, { k: f.k, power: fast ? 1 : f.k * 0.5, petal: save.petal, hat: save.hat, happy: morphing ? f.k > 0.6 : true, tilt: tilt - flip + (fast ? 0.08 : 0) });
      } else hero(ctx, f.x, hy, 0.92, { mode: 'heli', happy: f.joy > 0 || f.roll > 0, tilt: tilt - U.ease(1 - f.roll) * TAU * (f.roll > 0) });
      for (const o of f.items) if (o.kind === 'hoop') SA.hoop(ctx, o.x, o.y, 1.15, true, o.lit);
      ctx.restore();
      CP.art.star(ctx, 62, 60, 32, { glow: true });
      text(ctx, String(f.stars), 128, 62, 48);
      const p = U.clamp(f.t / FLY, 0, 1);
      if (fast) { // 花瓣一片片收起，看得出还能飞多久
        const left = Math.ceil((1 - f.sup.t / 9) * 8);
        for (let i = 0; i < 8; i++) { ctx.save(); ctx.translate(235, 62); ctx.rotate(i * TAU / 8 - TAU / 4); ctx.fillStyle = i < left ? '#ffc63d' : '#ffffff66'; ctx.beginPath(); ctx.ellipse(24, 0, 13, 8, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        ctx.save(); ctx.fillStyle = '#ff8a4a'; ctx.beginPath(); ctx.arc(235, 62, 12, 0, TAU); ctx.fill(); ctx.restore();
      }
      ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 16; ctx.strokeStyle = '#ffffff99';
      ctx.beginPath(); ctx.moveTo(390, 50); ctx.lineTo(890, 50); ctx.stroke();
      ctx.strokeStyle = '#ffcf4a'; ctx.beginPath(); ctx.moveTo(390, 50); ctx.lineTo(390 + 500 * p, 50); ctx.stroke(); ctx.restore();
      CP.art.island(ctx, f.id, 930, 55, 0.36, {});
      CP.art.icon(ctx, 'home', 1215, 62, 42);
      if (!f.touched && f.t > 2 && !e && !f.seed && !f.sup) CP.art.hand(ctx, 400, 380 + Math.sin(CP.time * 2.4) * 110, { press: true });
    },
    down(x, y) {
      if (homeHit(x, y)) return click('map');
      f.press = hit(x, y, f.x, f.y, 115) ? { x, y, t: CP.time } : null;
      this.move(x, y);
    },
    // 轻点团团：翻跟头
    up(x, y) {
      const q = f.press; f.press = null;
      if (q && !f.sup && !f.roll && CP.time - q.t < 0.35 && U.dist(x, y, q.x, q.y) < 25) {
        f.roll = 1; CP.audio.sfx('whoosh'); CP.fx.burst(f.x, f.y, save.petal, 16);
      }
    },
    move(x, y) {
      if (f.t > FLY || (f.sup && f.sup.step === 'morph')) return;
      f.touched = true;
      f.tx = U.clamp(x, 130, 950); f.ty = U.clamp(y, 120, 600);
    },
  };

  // ---------- 降落、变身、和居民打招呼 ----------
  // step：0 手动降落 1 等孩子点变身 2 变身中 3 打招呼
  let a;
  const PX = 400, PY = 430; // 团团落地后的中心
  const friends = id => IDS.filter(k => k !== id && save.stickers[k]);
  scenes.arrive = {
    enter({ id, pal }) {
      const fr = friends(id);
      a = { id, pal, t: 0, s: 0, step: 0, x: -150, y: 170, tx: PX + 40, ty: 180, idle: 0, held: false, auto: false, host: actor(), guest: actor(),
        who: fr.length && Math.random() < 0.6 ? U.pick(fr) : '', met: false, line: '' };
      CP.audio.music('play');
      talk(T.land);
    },
    next(step) { a.step = step; a.s = 0; },
    update(dt) {
      a.t += dt; a.s += dt;
      stepActor(a.host, dt); stepActor(a.guest, dt);
      if (a.step === 0) {
        if (!a.held) a.idle += dt;
        if (a.idle > 5) a.auto = true;
        if (a.auto) { a.tx = PX; a.ty = PY; }
        const k = 1 - Math.exp(-dt * (a.auto ? 2.5 : 5));
        a.x = U.lerp(a.x, a.tx, k); a.y = U.lerp(a.y, a.ty, k);
        if (a.t > 0.8 && U.dist(a.x, a.y, PX, PY) < (a.auto ? 12 : 130)) {
          this.next(1); a.held = false;
          CP.audio.sfx('drop'); CP.fx.burst(PX, PY + 130, save.petal, 26); talk(T.landed);
        }
      } else {
        a.x = U.lerp(a.x, PX, 0.2); a.y = U.lerp(a.y, PY, 0.2);
        if (a.step === 1 && a.s > 6) this.morph();
        else if (a.step === 2 && a.s > 2.1) { this.next(3); CP.audio.sfx('good'); this.ask(); }
        else if (a.step === 3 && a.who && !a.met && a.s > 6) { a.met = true; poke(a.guest); talk(ISLANDS[a.who].visit); }
      }
    },
    morph() { this.next(2); CP.audio.sfx('transform'); talk(T.morph); },
    ask() { const q = ISLANDS[a.id].ask; talk(q); a.line = q.list[q.last]; },
    draw(ctx) {
      const m = a.step < 2 ? 0 : a.step === 2 ? U.clamp(a.s / 2, 0, 1) : 1;
      const wind = a.step === 0 ? U.clamp(1 - U.dist(a.x, a.y, PX, PY) / 420, 0, 1) : a.step === 1 ? 0.25 : 0;
      CP.art.ground(ctx, a.id);
      CP.art.pad(ctx, PX, PY + 165, 1.25, { wind, glow: a.step === 0 });
      if (a.step === 2) {
        ctx.save(); ctx.translate(PX, PY - 10); ctx.rotate(CP.time * 0.7); ctx.fillStyle = '#fff6b066';
        for (let k = 0; k < 12; k++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-45, -600); ctx.lineTo(45, -600); ctx.fill(); }
        ctx.restore();
      }
      if (a.who) CP.art.resident(ctx, a.who, 1150, 600, 0.9, acted(a.guest, { happy: true, wave: a.step < 3 }));
      CP.art.resident(ctx, a.id, 880, 620, 1.3, acted(a.host, { wave: a.step < 3, talk: a.step === 3 && a.s < 3.5, happy: a.step < 3 }));
      if (a.pal) CP.art.bird(ctx, 640 + Math.sin(CP.time) * 60, 330 + Math.sin(CP.time * 3) * 18, 0.8, { flap: CP.time * 3, happy: true });
      hero(ctx, a.x, a.y - Math.sin(m * Math.PI) * 60, 1.2, { morph: m, happy: a.step > 0, tilt: a.step ? 0 : U.clamp((a.tx - a.x) / 900, -0.15, 0.15) });
      if (a.step === 0 && a.idle > 1.8 && !a.auto) {
        const k = U.ease((CP.time * 0.7) % 1 * 1.3);
        CP.art.hand(ctx, U.lerp(a.x, PX, k), U.lerp(a.y, PY, k), { press: true });
      }
      if (a.step === 1 && a.s > 1.5) tapHand(ctx, PX + 30, PY + 20);
      if (a.step === 3) {
        CP.art.bubble(ctx, a.line, 830, 190, 460, {});
        CP.art.icon(ctx, 'play', 640, 640, 62 + Math.sin(CP.time * 4) * 4);
        if (a.s > 7) tapHand(ctx, 665, 655);
      }
      CP.art.icon(ctx, 'home', 1215, 62, 42);
    },
    down(x, y) {
      if (homeHit(x, y)) return click('map');
      if (a.step === 0) { a.held = true; this.move(x, y); return; }
      if (a.step === 1) { if (a.s > 0.4 && hit(x, y, PX, PY, 200)) this.morph(); return; }
      if (a.step !== 3) return;
      if (hit(x, y, 640, 640, 90)) return click('game', { id: a.id });
      if (a.who && hit(x, y, 1150, 510, 95)) { poke(a.guest); talk(ISLANDS[a.who].poke); }
      else if (hit(x, y, 880, 480, 150)) { poke(a.host); talk(ISLANDS[a.id].poke); }
      else if (hit(x, y, 830, 190, 200)) this.ask();
      else if (hit(x, y, PX, PY, 180)) { CP.audio.sfx('pop'); CP.fx.burst(x, y, save.petal); talk(T.tickle); }
      else { CP.audio.sfx('pop'); CP.fx.burst(x, y); }
    },
    move(x, y) {
      if (a.step || a.auto || !a.held) return;
      a.idle = 0; a.tx = U.clamp(x, 130, 1150); a.ty = U.clamp(y, 120, PY + 20);
    },
    up() { a.held = false; },
  };

  // ---------- 小游戏外壳 ----------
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
      CP.audio.music(id === 'stars' ? 'night' : 'play');
      let done = false;
      g = CP.minigames[id].create({
        level: save.skill[id] || 0, times: save.stickers[id] || 0, two,
        say: (t, who = 'tuantuan') => CP.audio.say(t, { who }),
        done(r) {
          if (done || CP.sceneName !== 'game') return;
          done = true;
          if (!two) adapt(id, !!(r && r.smooth));
          CP.go('party', { id });
        },
      });
    },
    update(dt) { if (g.update) g.update(dt); },
    draw(ctx) { g.draw(ctx); CP.art.icon(ctx, 'home', 1215, 62, 42); },
    down(x, y) { if (homeHit(x, y)) return click('map'); if (g.down) g.down(x, y); },
    move(x, y) { if (g.move) g.move(x, y); },
    up(x, y) { if (g.up) g.up(x, y); },
  };

  // ---------- 庆祝 ----------
  let p, deliveries = 0;
  scenes.party = {
    enter({ id }) {
      const fresh = !save.stickers[id], before = trailMax(), from = save.stars;
      save.stickers[id] = (save.stickers[id] || 0) + 1;
      save.stars += haul;
      const unlock = trailMax() > before;
      if (unlock) save.trail = trailMax();
      CP.persist();
      deliveries++;
      const fr = friends(id);
      p = { id, t: 0, next: 0, all: fresh && total() === IDS.length, from, got: haul, fed: 0, unlock, rest: save.rest > 0 && deliveries % save.rest === 0,
        host: actor(), guest: actor(), who: a && a.id === id ? a.who : fr.length ? U.pick(fr) : '' };
      haul = 0;
      CP.audio.music('party'); CP.audio.sfx('win');
      const mine = p, alive = () => CP.sceneName === 'party' && p === mine;
      (async () => {
        await talk(ISLANDS[id].thanks);
        if (alive()) await voice('cheer', T.cheer);
        if (alive() && mine.unlock) await talk(T.unlock);
        if (alive() && mine.all) await talk(T.all);
      })();
    },
    update(dt) {
      p.t += dt; p.next -= dt;
      stepActor(p.host, dt); stepActor(p.guest, dt);
      if (p.next <= 0) { p.next = 2.4; CP.fx.confetti(); }
      const n = Math.min(p.got, Math.floor(Math.max(0, p.t - 1.6) * 9));
      if (n > p.fed) { p.fed = n; if (n % 2) CP.audio.sfx('star'); }
    },
    draw(ctx) {
      CP.art.ground(ctx, p.id);
      const hop = o => -Math.abs(Math.sin(CP.time * 4 + o)) * 34;
      const buddy = p.all ? 'boss' : p.who;
      if (buddy) CP.art.resident(ctx, buddy, 820, 640 + hop(2), 0.85, acted(p.guest, { happy: true, wave: true }));
      CP.art.resident(ctx, p.id, 1040, 635 + hop(1), 1.25, acted(p.host, { happy: true, wave: true }));
      hero(ctx, 330, 450 + hop(0), 1.15, { morph: 1, happy: true });
      const s = U.clamp((p.t - 0.5) * 2, 0, 1), r = 120 * U.ease(s) * (1 + Math.sin(s * Math.PI) * 0.35);
      if (r > 1) CP.art.sticker(ctx, p.id, 640, 235, r, {});
      // 星星一颗颗飞进罐子
      const sum = p.from + p.fed, full = sum >= TRAIL_STEP * 4;
      CP.art.jar(ctx, 105, 130, 0.9, { fill: full ? 1 : (sum % TRAIL_STEP) / TRAIL_STEP });
      for (let i = 0; i < p.got; i++) {
        const k = (p.t - 1 - i / 9) / 0.6;
        if (k > 0 && k < 1) CP.art.star(ctx, U.lerp(330, 105, k), U.lerp(380, 80, k) - Math.sin(k * Math.PI) * 90, 24, { glow: true });
      }
      if (p.t > 2.5) CP.art.icon(ctx, 'play', 600, 630, 64 + Math.sin(CP.time * 4) * 4);
      if (p.t > 10) tapHand(ctx, 625, 650);
    },
    down(x, y) {
      if (p.t > 2.5 && hit(x, y, 600, 630, 95)) return click(p.rest ? 'rest' : 'map');
      if (hit(x, y, 1040, 500, 140)) { poke(p.host); return; }
      if ((p.who || p.all) && hit(x, y, 820, 560, 90)) { poke(p.guest); return; }
      CP.audio.sfx('pop'); CP.fx.burst(x, y);
    },
  };

  // ---------- 休息：天黑了，团团打哈欠；不强制退出 ----------
  let restT = 0;
  scenes.rest = {
    enter() { restT = 0; CP.audio.music('night'); talk(T.rest); },
    update(dt) { restT += dt; },
    draw(ctx) {
      CP.art.sky(ctx, 'stars', CP.time * 5);
      CP.art.cloud(ctx, 640, 520, 3.2, {});
      hero(ctx, 640, 385 + Math.sin(CP.time * 1.2) * 6, 1.3, { mode: 'heli', sleepy: true });
      for (let i = 0; i < 3; i++) {
        const k = (CP.time * 0.35 + i / 3) % 1;
        ctx.save(); ctx.globalAlpha = Math.sin(k * Math.PI); text(ctx, 'Z', 790 + k * 90 + Math.sin(k * 9) * 12, 290 - k * 170, 30 + k * 34, '#fff', '#5a5aa8'); ctx.restore();
      }
      if (restT > 8) CP.art.icon(ctx, 'play', 1160, 620, 52);
    },
    down(x, y) {
      if (restT > 8 && hit(x, y, 1160, 620, 85)) return click('map', { wake: true });
      CP.audio.sfx('star'); CP.fx.burst(x, y, '#fff3b0', 8);
    },
  };

  // ---------- 贴纸册 ----------
  const slot = i => ({ x: 250 + (i % 3) * 390 + (i > 2 ? 195 : 0), y: i > 2 ? 530 : 270 });
  scenes.book = {
    enter() { talk(total() ? T.book : T.bookEmpty); },
    draw(ctx) {
      CP.art.sky(ctx, 'map', CP.time * 6);
      text(ctx, save.name ? save.name + '的贴纸册' : '贴纸册', 640, 80, 64);
      IDS.forEach((id, i) => {
        const s = slot(i), n = save.stickers[id] || 0;
        CP.art.sticker(ctx, id, s.x, s.y, 105, { locked: !n });
        if (n > 1) text(ctx, '×' + n, s.x + 95, s.y + 85, 38);
      });
      CP.art.icon(ctx, 'back', 75, 75, 48);
      CP.art.icon(ctx, 'album', 1195, 640, 55);
    },
    down(x, y) {
      if (hit(x, y, 75, 75, 72)) return click('map');
      if (hit(x, y, 1195, 640, 70)) return click('toys');
      const i = IDS.findIndex((id, k) => hit(x, y, slot(k).x, slot(k).y, 120));
      if (i < 0) return;
      if (save.stickers[IDS[i]]) { CP.audio.sfx('star'); CP.fx.burst(x, y); talk(ISLANDS[IDS[i]].thanks); }
      else { CP.audio.sfx('pop'); talk(T.locked); }
    },
  };

  // ---------- 打扮团团：花瓣颜色、帽子、拖尾 ----------
  const HATS = ['', ...IDS];
  const hatAt = i => [100 + (i % 2) * 135, 215 + Math.floor(i / 2) * 135];
  const trailAt = i => [1165, 175 + i * 120];
  const dress = { t: 9, robot: false };
  scenes.paint = {
    enter() { dress.t = 9; dress.robot = false; talk(T.paint); },
    update(dt) { dress.t += dt; },
    draw(ctx) {
      CP.art.sky(ctx, 'title', CP.time * 20);
      const k = U.clamp(dress.t / 1.8, 0, 1), y = 335 + Math.sin(CP.time * 2) * 8;
      if (save.trail) {
        const pts = [];
        for (let i = 0; i < 60; i++) pts.push({ x: 330 + i * 4, y: y + Math.sin(i / 9 + CP.time * 3) * 18, n: i * 0.3 + CP.time * 2 });
        drawTrail(ctx, Math.min(save.trail, trailMax()), pts);
      }
      hero(ctx, 660, y, 1.45, { morph: dress.robot ? k : 1 - k, happy: true });
      PETALS.forEach((c, i) => disc(ctx, 215 + i * 170, 638, c === save.petal ? 58 : 50, c, c === save.petal));
      HATS.forEach((id, i) => {
        const [x, hy] = hatAt(i);
        if (id && !save.stickers[id]) return CP.art.sticker(ctx, id, x, hy, 50, { locked: true });
        disc(ctx, x, hy, 56, '#fffaf0', save.hat === id);
        ctx.save(); ctx.beginPath(); ctx.arc(x, hy, 53, 0, TAU); ctx.clip(); // 只露出头顶，帽子看得更清楚
        CP.art.tuantuan(ctx, x, hy + 34, 0.52, { morph: 1, petal: save.petal, hat: id }); ctx.restore();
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
      const wear = (k, v) => { save[k] = v; CP.persist(); CP.audio.sfx('good'); CP.fx.burst(660, 200, save.petal, 24); talk(T.pretty); };
      const h = HATS.findIndex((id, i) => hit(x, y, ...hatAt(i), 64));
      if (h >= 0) { if (h && !save.stickers[HATS[h]]) { CP.audio.sfx('pop'); talk(T.hatLocked); } else wear('hat', HATS[h]); return; }
      const r = [0, 1, 2, 3].findIndex(i => hit(x, y, ...trailAt(i), 60));
      if (r >= 0) { if (r >= trailMax()) { CP.audio.sfx('pop'); talk(T.trailLocked); } else wear('trail', save.trail === r + 1 ? 0 : r + 1); return; }
      const c = PETALS.findIndex((_, i) => hit(x, y, 215 + i * 170, 638, 78));
      if (c >= 0) return wear('petal', PETALS[c]);
      if (hit(x, y, 660, 335, 210) && dress.t > 1.9) { dress.robot = !dress.robot; dress.t = 0; CP.audio.sfx('transform'); talk(T.morph); }
    },
  };

  // ---------- 贴贴乐园：自由摆放，没有对错 ----------
  const KINDS = ['tuantuan', ...IDS, 'boss', 'bird', 'star', 'cloud', 'balloon'];
  const TRAY = 596, trayX = i => 62 + i * 115.5;
  const isOpen = k => !ISLANDS[k] || !!save.stickers[k];
  const toy = { list: [], drag: null, from: null, brush: '', moved: false, idle: 0 };
  // cy：角色脚底定位，抓取点取身体中央
  const midY = o => o.y - (ISLANDS[o.kind] || o.kind === 'boss' ? 75 : 0);
  function drawToy(ctx, o, s) {
    const act = o.act || actor(), k = act.trick ? Math.sin(act.t * Math.PI) : 0, t = CP.time * 2 + o.x;
    if (o.kind === 'tuantuan') hero(ctx, o.x, o.y - k * 50, 0.75 * s, { morph: act.n % 2, happy: true });
    else if (o.kind === 'bird') CP.art.bird(ctx, o.x, o.y - k * 50, s, { flap: CP.time * 2, happy: true });
    else if (o.kind === 'star') CP.art.star(ctx, o.x, o.y, (44 + k * 22) * s, { glow: true, face: true });
    else if (o.kind === 'cloud') CP.art.cloud(ctx, o.x + Math.sin(t / 2) * 6 * s, o.y, s, { face: true, rain: act.n % 2 === 1 });
    else if (o.kind === 'balloon') CP.art.balloon(ctx, o.x, o.y - k * 70, s, { color: '#ffcf4a' });
    else CP.art.resident(ctx, o.kind, o.x, o.y, 0.85 * s, acted(act, { happy: true }));
  }
  const keepToys = () => { save.toys = toy.list.map(o => ({ kind: o.kind, x: Math.round(o.x), y: Math.round(o.y) })); CP.persist(); };
  function addToy(kind, x, y) {
    if (toy.list.length >= 24) toy.list.shift();
    const o = { kind, x, y, act: actor() };
    toy.list.push(o);
    return o;
  }
  scenes.toys = {
    enter() {
      toy.list = save.toys.filter(o => KINDS.includes(o.kind)).map(o => ({ ...o, act: actor() }));
      if (!ISLANDS[save.ground]) save.ground = 'rain';
      Object.assign(toy, { drag: null, brush: '', idle: 0 });
      CP.audio.music('title'); talk(T.toys);
    },
    exit: keepToys,
    update(dt) { toy.idle += dt; for (const o of toy.list) stepActor(o.act, dt); },
    draw(ctx) {
      CP.art.ground(ctx, save.ground);
      for (const o of toy.list.slice().sort((m, n) => m.y - n.y)) if (o !== toy.drag) drawToy(ctx, o, 1);
      ctx.fillStyle = '#fffaf0ee'; ctx.fillRect(0, TRAY, W, H - TRAY);
      KINDS.forEach((k, i) => {
        const x = trayX(i);
        if (toy.brush === k) disc(ctx, x, 658, 50, '#ffe9a8', true);
        if (!isOpen(k)) CP.art.sticker(ctx, k, x, 658, 42, { locked: true });
        else drawToy(ctx, { kind: k, x, y: ISLANDS[k] || k === 'boss' ? 700 : 660 }, 0.5);
      });
      if (toy.drag) drawToy(ctx, toy.drag, 1.12);
      CP.art.icon(ctx, 'back', 75, 75, 48);
      CP.art.island(ctx, IDS[(IDS.indexOf(save.ground) + 1) % 5], 1190, 80, 0.55, { pulse: true });
      if (toy.idle > 5 && !toy.list.length) {
        const k = U.ease((CP.time * 0.5) % 1 * 1.3);
        CP.art.hand(ctx, U.lerp(62, 500, k), U.lerp(660, 400, k), { press: true });
      }
    },
    down(x, y) {
      toy.idle = 0; toy.moved = false; toy.from = { x, y };
      if (hit(x, y, 75, 75, 70)) return click('map');
      if (hit(x, y, 1190, 80, 80)) { save.ground = IDS[(IDS.indexOf(save.ground) + 1) % 5]; CP.audio.sfx('whoosh'); keepToys(); return; }
      if (y > TRAY) {
        const k = KINDS[U.clamp(Math.round((x - 62) / 115.5), 0, KINDS.length - 1)];
        if (!isOpen(k)) { CP.audio.sfx('pop'); talk(T.locked); return; }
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
        poke(o.act);
        if (ISLANDS[o.kind]) talk(ISLANDS[o.kind].poke);
        else if (o.kind === 'boss') talk(BOSS);
        else if (o.kind === 'tuantuan') talk(T.tickle);
        else CP.fx.burst(o.x, o.y);
      }
      keepToys();
    },
  };

  // ---------- 家长设置（长按齿轮打开） ----------
  const $ = id => document.getElementById(id);
  const HINT = '录下家人的声音，团团会替你播放。录音只保存在这台设备上。';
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
