// 五个小游戏：rain / hoist / stars / shells / bridge
// 约定：没有失败；所有推进都由 update(dt) 计时，不依赖语音是否播完。
(function () {
  'use strict';
  const CP = window.CP = window.CP || {};
  CP.minigames = CP.minigames || {};

  // ---------- 台词（固定文本，加载时登记给配音工具） ----------
  const T = (...a) => a.map(t => ['hero', t]);
  const R = (id, ...a) => a.map(t => [id, t]);
  const LINES = {
    'turn.kid': T('轮到宝贝啦！'),
    'turn.adult': T('轮到大人啦！'),

    'rain.hello': [...T('呀，萝卜口渴啦！拖着小雨云去浇水吧！'), ...R('rain', '小队长，快让小雨云来帮帮忙呀！')],
    'rain.hint': T('把小雨云，拖到蔫蔫的萝卜上！', '这边这边，萝卜还渴着呢！'),
    'rain.ripe': [...T('喝饱啦！点一点，把它拔出来！', '哇，长胖啦！快拔呀！'), ...R('rain', '熟啦熟啦！快拔萝卜！')],
    'rain.pullHint': T('点一点胖萝卜，往上拽！', '萝卜等着你来拔呢！'),
    'rain.heave': T('嘿——哟！', '使劲拔呀！', '用力，嘿！'),
    'rain.big': [...T('哇！一个超级大萝卜！'), ...R('rain', '天哪，它比我还胖！')],
    'rain.good': [...T('啵！拔出来啦！', '哈哈，好胖呀！', '小队长，力气真大！'), ...R('rain', '哇，好香的萝卜！', '嘻嘻，今晚喝萝卜汤！')],
    'feast.hello': R('rain', '客人来吃饭啦！一位客人，一根萝卜！'),
    'feast.hint': R('rain', '看看哪位客人的盘子，还是空空的？', '一位客人，一根萝卜。点一点，拔出来！'),
    'feast.bell': R('rain', '够了吗？摇一摇铃铛，开饭啦！'),
    'feast.more': R('rain', '咦，还有盘子是空的。再拔一根吧！'),
    'feast.right': R('rain', '一人一根，刚刚好！'),
    'feast.spare': R('rain', '多出来的归我啦！嘎吱嘎吱，真脆！'),
    'feast.end': R('rain', '大家都吃得饱饱的！谢谢你，小队长！'),
    ...Object.fromEntries(['一根', '两根', '三根', '四根', '五根', '六根', '七根'].map((t, i) => ['feast.n' + (i + 1), R('rain', t + '萝卜！')])),
    'rain.end': R('rain', '满满一筐！谢谢你，小队长！', '好多萝卜呀！我要蹦起来啦！'),

    'hoist.hello': [...T('小企鹅下不来啦！飞过去，松开手，放篮子！'), ...R('hoist', '小队长，快接宝宝们回家呀！')],
    'hoist.hint': T('飞到小企鹅头顶，松开手！', '小企鹅在招手呢，飞过去吧！'),
    'hoist.carryHint': T('飞到小旗子那边，松开手！', '雪台在小旗子那儿，出发！'),
    'hoist.ride': T('坐好啦，起飞！', '抱紧小篮子哦！', '呼——升上来啦！'),
    'hoist.ride2': T('哈哈，两只一起坐！', '靠紧一点，好暖和呀！', '两个小宝贝，抓稳咯！'),
    'hoist.miss': T('哎呀，差一点点！', '小企鹅在旁边呢！', '没关系，再来一次！'),
    'hoist.far': T('坐稳啦，去小旗子那边！', '还没到呢，再飞一飞！', '雪台在那边哦！'),
    'hoist.good': [...T('平安到家！', '送到啦，真稳！', '小队长，飞得真棒！'), ...R('hoist', '宝宝回来啦，抱抱！', '哇，太好啦！')],
    'hoist.last': [...T('加油，还有最后一只！'), ...R('hoist', '就差一个宝宝啦！')],
    'hoist.end': R('hoist', '全都回家啦！谢谢小队长！', '一个都不少，太开心啦！'),

    'stars.hello': [...T('嘘，星星睡着啦。从一开始，叫醒它们！'), ...R('stars', '小队长，帮我点亮星星吧！')],
    'stars.n1': T('一，第一颗！'), 'stars.n2': T('二，第二颗！'), 'stars.n3': T('三，第三颗！'), 'stars.n4': T('四，第四颗！'),
    'stars.f1': T('一在哪里呀？'), 'stars.f2': T('找一找，二在哪里？'), 'stars.f3': T('三躲到哪儿啦？'),
    'stars.f4': T('四在哪里呢？'), 'stars.f5': T('还差五！它在哪儿？'),
    'stars.house': T('五！哇，是小房子！'), 'stars.boat': T('五！哇，是小帆船！'),
    'stars.cone': T('五！哇，是冰淇淋！'), 'stars.fish': T('五！哇，是一条小鱼！'),
    'stars.mushroom': T('五！哇，是大蘑菇！'), 'stars.cat': T('五！喵，是小猫咪！'),
    'stars.crown': T('五！哇，是小皇冠！'), 'stars.tree': T('五！哇，是一棵大树！'),
    'stars.next': [...T('还有一幅哦，再来！'), ...R('stars', '咦，那边还有星星在睡觉！', '再点一幅，好不好呀？')],
    'stars.end': R('stars', '哇，满天都亮啦！', '真漂亮！我都舍不得眨眼啦！'),

    'shells.hello': [...T('嘘，贝壳要唱歌啦！听一听，跟着点！'), ...R('shells', '小队长，来和贝壳一起唱歌吧！')],
    'shells.compose': T('大人来出题！点几个贝壳吧。'),
    'shells.go': [...T('到你啦，唱一唱！', '该你唱咯！'), ...R('shells', '小队长，到你啦！')],
    'shells.hint': T('点一点，发光的贝壳！', '贝壳在等你呢！'),
    'shells.hear': T('听，是这一个！', '差一点点，再听听！', '嗯？听听这个！'),
    'shells.again': R('shells', '好呀，再唱一遍！', '竖起耳朵，听好咯！'),
    'shells.next': [...T('真好听！再来一首！', '哇，你的耳朵真灵！'), ...R('shells', '好听好听，再唱一首嘛！', '我的钳子都打起拍子啦！')],
    'shells.end': R('shells', '叮叮咚咚，太好听啦！', '哇，你是小小歌唱家！'),

    'bridge.hello': [...T('小桥破了洞！把积木吊过去，补好它！'), ...R('bridge', '小队长，帮我补补小桥吧！')],
    'bridge.hint': T('拖一块积木，找一样的洞洞！', '看看积木，它的家在哪里？'),
    'bridge.good': [...T('咔嗒！刚刚好！', '哇，补上啦！', '小队长，好眼力！'), ...R('bridge', '哇，真结实！', '太好啦，又补一块！')],
    'bridge.last': [...T('只剩最后一块啦！'), ...R('bridge', '还差一块，我就能过桥啦！')],
    'bridge.fixed': R('bridge', '小桥好啦！我来咯！', '咚咚咚，我要过桥啦！'),
    'bridge.end': R('bridge', '过来啦！谢谢小队长！', '哈哈，你真会修桥！'),
    'bridge.circle': T('圆滚滚的，找圆圆的洞洞！', '咕噜噜，圆圆的家在哪儿？'), 'bridge.square': T('方方的，找方方的洞洞！', '咦，方方的家在哪儿？'),
    'bridge.triangle': T('尖尖的，找尖尖的洞洞！', '小尖尖，你的家在哪儿？'), 'bridge.star': T('小星星，快快回家吧！', '星星积木想回家啦！'),
    'bridge.heart': T('爱心，找爱心洞洞！', '爱心积木想回家啦！'), 'bridge.plus': T('小十字，找十字洞洞！', '十字积木想回家啦！')
  };
  CP.lines = CP.lines || [];
  // 登记一批台词：{ 键: [[who, text], ...] }；who 为 hero 时四架直升机都会配音
  function lines(table) {
    for (const k in table) { LINES[k] = table[k]; for (const [who, text] of table[k]) CP.lines.push({ who, text }); }
  }
  lines(LINES);
  // 某个小游戏或任务会用到的台词，给提前下载用
  CP.linesOf = id => Object.keys(LINES).filter(k => k.startsWith(id + '.') || id === 'rain' && k.startsWith('feast.')).flatMap(k => LINES[k]);
  const lastLine = {}; // 同一类台词不连续重复
  function pickLine(key) {
    const list = LINES[key];
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === lastLine[key]) i = (i + 1) % list.length;
    lastLine[key] = i;
    return list[i];
  }

  const TAU = Math.PI * 2;
  const INK = '#5b4a42';
  const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';

  // ---------- 公共小工具 ----------
  const clamp = (v, a, b) => CP.util.clamp(v, a, b);
  const dist = (a, b, c, d) => CP.util.dist(a, b, c, d);
  const sfx = n => CP.audio.sfx(n);
  const burst = (x, y, c, n) => CP.fx.burst(x, y, c, n);
  const near = (list, x, y, r) => {
    let best = null, bd = r;
    for (const p of list) {
      const d = dist(p.x, p.y, x, y);
      if (d <= bd) { bd = d; best = p; }
    }
    return best;
  };
  const hop = t => Math.abs(Math.sin(t * 6)) * 18;

  function blob(ctx, fill, lw) {
    ctx.fillStyle = fill; ctx.fill();
    if (lw !== 0) {
      ctx.strokeStyle = INK; ctx.lineWidth = lw || 5;
      ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function face(ctx, x, y, s, happy) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const k of [-1, 1]) {
      ctx.beginPath();
      if (happy) { ctx.arc(k * 14, 0, 6, Math.PI, 0); ctx.stroke(); }
      else { ctx.arc(k * 14, 0, 4.5, 0, TAU); ctx.fill(); }
    }
    ctx.beginPath(); ctx.arc(0, 7, 7, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,110,.45)';
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(k * 25, 9, 6, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // 左上角进度圆点
  function dots(ctx, n, total, color) {
    ctx.save();
    for (let i = 0; i < total; i++) {
      ctx.beginPath(); ctx.arc(52 + i * 50, 50, 18, 0, TAU);
      blob(ctx, i < n ? color : 'rgba(255,255,255,.75)', 4);
    }
    ctx.restore();
  }
  // 手指提示：点按 / 拖动
  function handTap(ctx, x, y, p) {
    const k = (p % 1.2) / 1.2, press = k > 0.4 && k < 0.7;
    if (press) {
      ctx.save(); ctx.globalAlpha = 0.6; ctx.strokeStyle = '#fff'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(x, y, 30 + (k - 0.4) * 130, 0, TAU); ctx.stroke(); ctx.restore();
    }
    CP.art.hand(ctx, x, y + (press ? 0 : 16), { press });
  }
  function handDrag(ctx, a, b, p) {
    const k = clamp(((p % 2.2) - 0.4) / 1.3, 0, 1), e = CP.util.ease(k);
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 9;
    ctx.lineCap = 'round'; ctx.setLineDash([2, 24]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore();
    CP.art.hand(ctx, a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, { press: k < 1 });
  }
  // 当前主角
  function pilot(ctx, x, y, s, o) {
    CP.hero.draw(ctx, CP.save.hero, x, y, s, Object.assign({ hat: CP.save.hat, paint: CP.save.paint }, o));
  }
  const arm = (ctx, x1, y1, x2, y2, grab) => CP.hero.reach(ctx, CP.save.hero, x1, y1, x2, y2, grab);
  // 两人模式：现在轮到谁
  function turnBadge(ctx, kid) {
    ctx.save(); ctx.translate(34, 88);
    rr(ctx, 0, 0, 142, 64, 32); blob(ctx, kid ? '#ffe9a8' : '#cdeee3', 4);
    const r = kid ? 19 : 26;
    ctx.beginPath(); ctx.arc(36, 32, r, 0, TAU); blob(ctx, '#fff3d6', 4);
    face(ctx, 36, 29, r / 34, true);
    ctx.font = '800 28px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = INK; ctx.fillText(kid ? '宝贝' : '大人', 70, 34);
    ctx.restore();
  }

  // ---------- 公共外壳：台词、轮流、单指过滤、闲置提示、完成一次 ----------
  // setup(g) 返回 { hello|start(), hint(), busy?(), tick(dt), draw(ctx), down, move, up, hand(ctx,p) }
  // tall：这个小游戏有没有竖版排版；setup 每局重跑一次，进行中方向不变，里面直接看 CP.tall
  function define(id, setup, tall) {
    CP.minigames[id] = {
      tall: !!tall,
      create(api) {
        let held = false, lx = CP.W / 2, ly = CP.H / 2, ax = 0, ay = 0;
        let idle = 0, nextTalk = 9, over = false, overT = 0, sent = false, started = false;
        let errs = 0, stalls = 0, kid = true;
        let queued = null, sayId = 0, sayT = 0, sayEnd = true; // queued：等前一句说完再说
        const wake = () => { idle = 0; nextTalk = 9; };
        const g = {
          t: 0,
          level: clamp(Math.floor(Number(api.level) || 0), 0, 2),
          times: Math.max(0, Math.floor(Number(api.times) || 0)),
          two: !!api.two,
          get idle() { return idle; },
          get over() { return over; },
          get held() { return held; },
          get kid() { return kid; },
          wake,
          // 返回的 Promise 只作参考，永远不会 reject
          say(key) {
            const [who, text] = pickLine(key), n = ++sayId;
            sayT = 0; sayEnd = false;
            let p;
            try { p = Promise.resolve(api.say(text, who)).catch(() => {}); }
            catch (e) { p = Promise.resolve(); }
            return p.then(() => { if (n === sayId) sayEnd = true; });
          },
          miss() { errs++; },
          setTurn(k) { if (g.two) kid = k; },
          // 换人，并在当前这句后面提醒
          turn(k) {
            if (!g.two) return;
            kid = k === undefined ? !kid : k;
            queued = kid ? 'turn.kid' : 'turn.adult';
          },
          finish(key) {
            if (over) return;
            over = true; overT = 0; queued = null;
            sfx('win'); CP.fx.confetti(); g.say(key);
          }
        };
        const game = setup(g);
        const fix = (x, y) => {
          if (Number.isFinite(x) && Number.isFinite(y)) { lx = x; ly = y; }
        };
        return {
          update(dt) {
            dt = clamp(dt || 0, 0, 0.05);
            if (!started) {
              started = true;
              if (game.start) game.start(); else { g.say(game.hello); g.turn(true); }
            }
            g.t += dt; sayT += dt;
            if (queued && ((sayEnd && sayT > 0.6) || sayT > 5)) { const q = queued; queued = null; g.say(q); }
            game.tick(dt);
            if (over) {
              overT += dt;
              if (overT >= 1.6 && !sent) {
                sent = true;
                api.done({ smooth: errs <= 1 && stalls === 0 });
              }
              return;
            }
            if (game.busy && game.busy()) { wake(); return; }
            if (idle < 14 && idle + dt >= 14) stalls++;
            idle += dt;
            if (idle >= nextTalk) { nextTalk += 11; g.say(game.hint()); }
          },
          draw(ctx) {
            ctx.save();
            game.draw(ctx);
            if (g.two) turnBadge(ctx, kid);
            if (!over && idle > 5) game.hand(ctx, idle - 5);
            ctx.restore();
          },
          down(x, y) {
            if (held || over) return; // 第二根手指不管
            fix(x, y); held = true; ax = lx; ay = ly; wake();
            game.down(lx, ly);
          },
          move(x, y) {
            if (!held || over) return;
            fix(x, y);
            if (dist(lx, ly, ax, ay) > 14) { ax = lx; ay = ly; wake(); }
            if (game.move) game.move(lx, ly);
          },
          up(x, y) {
            if (!held) return;
            held = false;
            if (over) return;
            fix(x, y); wake();
            if (game.up) game.up(lx, ly);
          }
        };
      }
    };
  }

  // ---------- 任务登记：js/missions/<id>.js 调用，加新任务见 docs/EXTEND.md ----------
  // by：擅长它的主角 id；写成数组就是合作任务，不写就由当前主角来做，这两种谁当主角都能去。thanks 由 host 来说
  // emblem(ctx, { shape, poly })：画在以原点为中心、100×100 的格子里，不写就用星星
  const missions = CP.missions = {};
  function mission(id, meta, setup) {
    const crew = Array.isArray(meta.by) ? meta.by : null;
    missions[id] = { color: '#4c86ee', music: 'play', ground: 'rain', host: 'rain', ...meta, crew, by: crew ? '' : meta.by || '' };
    define(id, setup, meta.tall);
  }
  // 横版、竖版各写一个值，取当前要用的
  const at = (wide, tall) => CP.tall ? tall : wide;

  // 给 js/missions/*.js 共用
  CP.kit = { at, mission, define, lines, say: (who, ...a) => a.map(t => [who, t]), pilot, arm, blob, rr, face, dots, handTap, handDrag, hop, near, clamp, dist, sfx, burst, INK, FONT, TAU };

  // ==================== 1. 萝卜岛：浇水、拔萝卜；去过以后，隔一次换成客人来吃饭 ====================
  function carrot(ctx, t, k, s, big) {
    const droop = 1 - k;
    ctx.save(); ctx.scale(s, s);
    ctx.save(); ctx.translate(0, -28);
    for (const a of [-1, 0, 1]) {
      ctx.save();
      ctx.rotate(a * (0.45 + droop * 1.15) + (a ? 0 : droop * 0.9) + Math.sin(t * 2 + a) * 0.05);
      ctx.beginPath(); ctx.moveTo(0, 4);
      ctx.bezierCurveTo(-24, -26, -18, -66, 0, -78);
      ctx.bezierCurveTo(18, -66, 24, -26, 0, 4);
      blob(ctx, droop > 0.5 ? '#b9bf6a' : '#6cc26a'); ctx.restore();
    }
    ctx.restore();
    ctx.scale(1 + 0.15 * k, 1);
    ctx.beginPath(); ctx.moveTo(-50, 0);
    ctx.bezierCurveTo(-52, -44, 52, -44, 50, 0);
    ctx.bezierCurveTo(46, 60, 14, 110, 0, 120);
    ctx.bezierCurveTo(-14, 110, -46, 60, -50, 0); ctx.closePath();
    blob(ctx, droop > 0.5 ? '#eab07a' : big ? '#ff8a3d' : '#ff9a45');
    face(ctx, 0, 2, big ? 1.15 : 0.95, big || k >= 1);
    ctx.restore();
  }

  // 客人来吃饭：来了几位客人，就拔几根萝卜。一开始萝卜直接飞进盘子；难一点时先放进筐里，自己数够了再摇铃
  function feast(g) {
    const m = [3, 3, 4][g.level] + (Math.random() < 0.5 ? 1 : 0), own = g.level > 0, n = m + 2;
    const SP = at(150, 132), HOST = at([1165, 665], [630, 1235]); // 座位间距、小兔子的位置
    const guests = CP.util.shuffle(['shells', 'hoist', 'stars', 'bridge', 'boss']).slice(0, m).map((id, i) => ({ id, x: CP.W / 2 + (i - (m - 1) / 2) * SP, full: 0 }));
    const gap = 760 / n, top = Math.ceil(n / 2), BX = at(135, 112), BY = at(645, 1215), TX = at(135, 150), TY = at(455, 480), BELL = at([1165, 345], [590, 470]), DISH = at(398, 800);
    const veg = Array.from({ length: n }, (_, i) => ({ ...(CP.tall ? i < top ? { x: 360 + (i - (top - 1) / 2) * 160, y: 985 } : { x: 370 + (i - top - (n - top - 1) / 2) * 140, y: 1125 } : { x: 270 + gap * (i + 0.5), y: i % 2 ? 612 : 588 }), size: 0.85, st: 'ripe', tm: 0, lift: 0 }));
    let up = null, picked = 0, asked = false, serving = false, ring = 9, spare = 0, wait = 0, endT = 0, morph = 0;
    const direct = () => !own || asked; // 直接送进盘子
    const crown = c => ({ x: c.x, y: c.y - (60 + c.lift * 70) * c.size });
    const seat = i => ({ x: guests[i].x, y: DISH - 14 });
    const inBasket = () => veg.filter(c => c.st === 'basket');
    const nextSeat = () => guests.findIndex(q => !q.on);
    function fly(c, to, st) { Object.assign(c, { st: 'fly', tm: 0, fx: c.px, fy: c.py, to, then: st }); }
    function toDish(c) { const i = nextSeat(); guests[i].on = true; c.seat = i; fly(c, seat(i), 'dish'); }
    function pluck(c) {
      const p = crown(c); c.px = p.x; c.py = p.y; up = null; picked++;
      sfx('pop'); burst(c.x, c.y - 30, '#a9744f', 12);
      if (direct()) toDish(c); else fly(c, { x: BX - 50 + inBasket().length * 20, y: BY - 40 }, 'basket');
      g.say('feast.n' + (asked ? guests.filter(q => q.on).length : picked));
      if (picked < m) g.turn();
    }
    function bell() {
      ring = 0; sfx('star'); CP.audio.note(4);
      if (serving || asked || up || veg.some(c => c.st === 'fly')) return;
      const got = inBasket();
      if (!got.length) { g.say('feast.hint'); return; }
      serving = true; wait = 0;
      if (got.length !== m) { g.miss(); g.miss(); } // 数得不准就先不加难
    }
    return {
      hello: 'feast.hello',
      hint: () => own && !asked && picked >= m ? 'feast.bell' : 'feast.hint',
      busy: () => !!up || serving || endT > 0,
      down(x, y) {
        if (dist(x, y, ...BELL) < 85 && own) return bell();
        if (up || serving || endT || nextSeat() < 0) { sfx('tap'); return; }
        const c = near(veg.filter(c => c.st === 'ripe').map(c => ({ x: c.x, y: c.y - 55, c })), x, y, 95);
        const q = guests.find(q => dist(x, y, q.x, DISH - 60) < 70);
        if (c) { up = c.c; c.c.st = 'up'; c.c.tm = 0; sfx('hoist'); }
        else if (q) { q.hopT = 0.6; sfx('pop'); }
        else { sfx('tap'); burst(x, y, '#ffffff', 5); }
      },
      tick(dt) {
        ring += dt;
        const busy = g.over || up || veg.some(c => c.st === 'fly');
        if (busy && morph === 0) sfx('transform');
        morph = clamp(morph + (busy ? dt : -dt) * 2.4, 0, 1);
        for (const q of guests) q.hopT = Math.max(0, (q.hopT || 0) - dt);
        if (up) { up.tm += dt; up.lift = clamp((up.tm - 0.25) / 0.45, 0, 1); if (up.lift >= 1) pluck(up); }
        for (const c of veg) if (c.st === 'fly' && (c.tm += dt) > 0.7) {
          c.st = c.then; c.px = c.to.x; c.py = c.to.y;
          if (c.st === 'dish') { guests[c.seat].full = 1; guests[c.seat].hopT = 0.6; sfx('good'); burst(c.px, c.py, '#ffd84d', 8); }
          else if (c.st === 'spare') { spare++; sfx('pop'); burst(c.px, c.py, '#ffb13b', 8); }
          else sfx('drop');
        }
        // 上菜：一根一根送到盘子里，多出来的归小兔子
        if (serving && (wait -= dt) <= 0) {
          const c = inBasket()[0]; wait = 0.45;
          if (c && nextSeat() >= 0) toDish(c);
          else if (c) fly(c, { x: HOST[0], y: HOST[1] - 105 }, 'spare');
          else if (!veg.some(q => q.st === 'fly')) { serving = false; if (nextSeat() >= 0) { asked = true; sfx('pop'); g.say('feast.more'); } }
        }
        // 全都拔完了还没摇铃，铃铛自己响
        if (own && !asked && !serving && !up && picked === n && inBasket().length === n && ring > 4) bell();
        if (!serving && guests.every(q => q.full) && !g.over) {
          if (!endT) g.say(spare ? 'feast.spare' : 'feast.right');
          endT += dt; if (endT > 2.6) g.finish('feast.end');
        }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'rain');
        for (const [i, q] of guests.entries()) CP.art.resident(ctx, q.id, q.x, DISH - 6 - (g.over ? hop(g.t + i) : Math.sin(q.hopT / 0.6 * Math.PI) * 26), 0.6, { happy: !!q.full, wave: !q.full && Math.sin(g.t * 1.3 + i * 2) > 0.4, talk: CP.speaking === q.id });
        // 长桌和盘子：空盘子一眼就能看见
        const w = m * SP + 30, mid = CP.W / 2, ty = DISH - 398;
        for (const k of [-1, 1]) { rr(ctx, mid + k * (w / 2 - 34) - 10, 410 + ty, 20, 66, 6); blob(ctx, '#a9744f', 5); }
        rr(ctx, mid - w / 2, 388 + ty, w, 40, 16); blob(ctx, '#fff3d6', 5);
        ctx.fillStyle = '#8fd0b5'; for (let x = mid - w / 2 + 18; x < mid + w / 2 - 22; x += 34) { ctx.beginPath(); ctx.arc(x + 8, 417 + ty, 6, 0, TAU); ctx.fill(); }
        for (const q of guests) {
          ctx.beginPath(); ctx.ellipse(q.x, DISH, 46, 12, 0, 0, TAU); blob(ctx, '#ffffff', 4);
          if (!q.full && !g.over) { ctx.save(); ctx.setLineDash([8, 8]); ctx.strokeStyle = '#ff9a45'; ctx.lineWidth = 4; ctx.globalAlpha = 0.6 + Math.sin(g.t * 4) * 0.3; ctx.beginPath(); ctx.ellipse(q.x, DISH - 1, 32, 7, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
        }
        const lying = (c, x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.rotate(-1.35); ctx.translate(0, -18 * s); carrot(ctx, g.t, 1, s, false); ctx.restore(); };
        for (const c of veg) if (c.st === 'dish') lying(c, c.px - 8, c.py + 2, 0.4);
        CP.art.resident(ctx, 'rain', HOST[0], HOST[1] - (g.over ? hop(g.t) : 0), 0.95, { happy: spare > 0 || g.over, wave: g.over, talk: CP.speaking === 'rain' });
        if (own) { // 开饭铃
          const [x, y] = BELL, glow = !asked && !serving && picked >= 1, a = ring < 1.4 ? Math.sin(ring * 22) * 0.35 * (1 - ring / 1.4) : 0;
          if (glow) { ctx.fillStyle = `rgba(255,226,120,${0.45 + Math.sin(g.t * 4) * 0.2})`; ctx.beginPath(); ctx.arc(x, y, 74, 0, TAU); ctx.fill(); }
          ctx.save(); ctx.translate(x, y - 44); ctx.rotate(a);
          ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); blob(ctx, '#fff3d6', 5); ctx.beginPath(); ctx.arc(0, 84, 11, 0, TAU); blob(ctx, '#c98a3c', 5);
          ctx.beginPath(); ctx.moveTo(-46, 76); ctx.quadraticCurveTo(-30, 62, -30, 40); ctx.bezierCurveTo(-30, 0, 30, 0, 30, 40); ctx.quadraticCurveTo(30, 62, 46, 76); ctx.closePath(); blob(ctx, '#ffcf45', 6); face(ctx, 0, 44, 0.8, ring < 1.4);
          ctx.restore();
        }
        pilot(ctx, TX, TY + Math.sin(g.t * 2.4) * 5 * (1 - morph) - (g.over ? hop(g.t) : 0), 0.78, { morph, happy: picked > 0, noArm: !!up });
        for (const c of veg) {
          if (c.st === 'ripe' || c.st === 'up') {
            ctx.save(); ctx.beginPath(); ctx.rect(c.x - 130, 0, 260, c.y + 12); ctx.clip(); const p = crown(c);
            ctx.translate(p.x, p.y); ctx.rotate(Math.sin(g.t * (c === up ? 26 : 3) + c.x) * 0.05); carrot(ctx, g.t, 1, c.size, false); ctx.restore();
          }
          ctx.beginPath(); ctx.ellipse(c.x, c.y + 14, 56, 14, 0, 0, TAU); blob(ctx, c.st === 'ripe' || c.st === 'up' ? '#a9744f' : '#7d5238', 5);
        }
        ctx.beginPath(); ctx.ellipse(BX, BY - 22, 88, 20, 0, 0, TAU); blob(ctx, '#b57d45');
        inBasket().forEach((c, i) => { ctx.save(); ctx.translate(BX - 58 + i * 20, BY - 40); ctx.rotate((i % 2 ? 1 : -1) * 0.12); carrot(ctx, g.t, 1, 0.42, false); ctx.restore(); });
        ctx.beginPath(); ctx.moveTo(BX - 90, BY - 22); ctx.quadraticCurveTo(BX, BY + 4, BX + 90, BY - 22); ctx.lineTo(BX + 72, BY + 46); ctx.quadraticCurveTo(BX, BY + 62, BX - 72, BY + 46); ctx.closePath(); blob(ctx, '#e6b06a');
        if (up) { const p = crown(up), k = CP.util.ease(up.tm / 0.25), sx = TX + 50, sy = TY + 14; arm(ctx, sx, sy, sx + (p.x - sx) * k, sy + (p.y - 40 - sy) * k, k >= 1); }
        for (const c of veg) if (c.st === 'fly') { const k = CP.util.ease(c.tm / 0.7), x = c.fx + (c.to.x - c.fx) * k, y = c.fy + (c.to.y - c.fy) * k - Math.sin(k * Math.PI) * 90; ctx.save(); ctx.translate(x, y); ctx.rotate(-1.35 * k); carrot(ctx, g.t, 1, 0.85 - 0.45 * k, false); ctx.restore(); }
      },
      hand(ctx, p) {
        if (own && !asked && picked >= m) return handTap(ctx, ...BELL, p);
        const c = veg.find(c => c.st === 'ripe'); if (c && nextSeat() >= 0) handTap(ctx, c.x, c.y - 55, p);
      }
    };
  }

  define('rain', g => {
    if (g.times % 2 === 1) return feast(g);
    const need = [2.4, 3, 3.4][g.level], reach = [135, 122, 115][g.level];
    const giant = Math.random() < 0.35 || g.times % 3 === 2;
    const n = Math.min(giant ? 4 : 5, 3 + g.level + (Math.random() < 0.4 ? 1 : 0));
    const big = giant ? Math.floor(Math.random() * n) : -1;
    const gap = at(760, 560) / n, HOST = at([1165, 660], [600, 880]);
    const carrots = Array.from({ length: n }, (_, i) => ({
      x: at(270, 90) + gap * (i + 0.5) + CP.util.rand(-1, 1) * Math.max(0, gap - 145) * 0.3,
      y: CP.tall ? (i % 2 ? 1130 : 985) + CP.util.rand(-10, 10) : CP.util.rand(565, 612), // 竖版前后错开两排 size: i === big ? 1.45 : CP.util.rand(0.84, 1.08),
      big: i === big, need: need * (i === big ? 1.4 : 1),
      w: 0, step: 0, pop: 0, lift: 0, st: 'dry', tm: 0 // dry → ripe → fly → home
    }));
    const TX = at(135, 140), TY = at(455, 745), BX = at(135, 112), BY = at(645, 1215); // 主角、菜筐
    const [CX, CY] = at([1085, 200], [500, 330]), SKY = at([90, 1180, 170, 330], [90, 630, 230, 560]);
    const cloud = { x: CX, y: CY, tx: CX, ty: CY };
    const drops = [];
    let dropT = 0, splashT = 0, count = 0, raining = false, morph = 0, press = '', pull = null, py = 0;

    const aim = (x, y) => { raining = true; cloud.tx = clamp(x, SKY[0], SKY[1]); cloud.ty = clamp(y, SKY[2], SKY[3]); };
    const byX = (st, x) => carrots.filter(c => c.st === st).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    const scaleOf = c => c.size * (0.62 + 0.5 * c.w / c.need) + Math.sin(c.pop * 14) * c.pop * 0.12;
    const crown = c => { // 萝卜头顶（叶子根部）
      const s = scaleOf(c);
      return { x: c.x, y: c.y - (12 + 48 * c.w / c.need + c.lift * 70) * s };
    };

    const carrotArt = (ctx, k, s, big) => carrot(ctx, g.t, k, s, big);
    function planted(ctx, c) {
      const s = scaleOf(c), k = c.w / c.need, w = 74 * c.size;
      ctx.save(); ctx.translate(c.x, c.y);
      if (c.st !== 'fly' && c.st !== 'home') {
        if (c.st === 'ripe' && !pull) {
          ctx.fillStyle = 'rgba(255,240,150,' + (0.35 + Math.sin(g.t * 5) * 0.15) + ')';
          ctx.beginPath(); ctx.arc(0, -55 * s, 105 * c.size, 0, TAU); ctx.fill();
        }
        ctx.save();
        ctx.beginPath(); ctx.rect(-220, -460, 440, 472); ctx.clip();
        ctx.translate(0, -(12 + 48 * k + c.lift * 70) * s);
        ctx.rotate(c.st === 'ripe' ? Math.sin(g.t * (pull && pull.c === c ? 26 : 4)) * 0.05 : 0);
        carrotArt(ctx, k, s, c.big);
        ctx.restore();
      }
      ctx.beginPath(); ctx.ellipse(0, 14, w, 17, 0, 0, TAU);
      blob(ctx, c.st === 'fly' || c.st === 'home' ? '#7d5238' : '#a9744f', 5);
      ctx.restore();
    }
    const flyPos = c => {
      const k = CP.util.ease(clamp(c.tm / 0.7, 0, 1));
      return { k, x: c.fx + (BX - c.fx) * k, y: c.fy + (BY - 40 - c.fy) * k - Math.sin(k * Math.PI) * 150 };
    };

    function startPull(c, y) {
      pull = { c, reach: 0, auto: false, t: 0 }; py = y;
      sfx('hoist'); g.say('rain.heave');
    }
    function pluck(c) {
      const p = crown(c);
      c.st = 'fly'; c.tm = 0; c.fx = p.x; c.fy = p.y; pull = null; count++;
      sfx('pop'); sfx('good'); burst(c.x, c.y - 30, '#a9744f', 14); burst(c.x, c.y - 90, '#ffb13b', 14);
      if (count < n) { g.say(c.big ? 'rain.big' : 'rain.good'); g.turn(); }
    }

    return {
      hello: 'rain.hello',
      hint: () => byX('ripe', 0) ? 'rain.pullHint' : 'rain.hint',
      busy: () => !!pull || count >= n,
      down(x, y) {
        if (pull) { press = ''; return; }
        const ripe = carrots.filter(c => c.st === 'ripe');
        let c = near(ripe.map(c => ({ x: c.x, y: c.y - 60 * c.size, c })), x, y, 125);
        c = c ? c.c : dist(x, y, TX, TY) < 130 ? byX('ripe', TX) : null;
        if (c) { press = 'pull'; startPull(c, y); }
        else { press = 'cloud'; aim(x, y); }
      },
      move(x, y) {
        if (press === 'cloud') aim(x, y);
        else if (press === 'pull' && pull) pull.c.lift = Math.max(pull.c.lift, clamp((py - y) / 110, 0, 1));
      },
      up() { if (press === 'pull' && pull) pull.auto = true; press = ''; }, // 只点一下也会自己拔出来
      tick(dt) {
        const f = 1 - Math.exp(-dt * 9);
        cloud.x += (cloud.tx - cloud.x) * f;
        cloud.y += (cloud.ty - cloud.y) * f;
        const robot = g.over || pull || carrots.some(c => c.st === 'ripe' || c.st === 'fly');
        if (robot && morph === 0) sfx('transform');
        morph = clamp(morph + (robot ? dt : -dt) * 2.4, 0, 1);
        for (const c of carrots) {
          c.pop = Math.max(0, c.pop - dt * 1.6);
          if (c.st !== 'fly') continue;
          c.tm += dt;
          if (c.tm < 0.75) continue;
          c.st = 'home'; sfx('drop');
          if (count === n && carrots.every(q => q.st === 'home')) g.finish('rain.end');
        }
        if (pull) {
          const p = pull;
          p.t += dt; p.reach = Math.min(1, p.reach + dt * 4);
          if (p.t > 1.5) p.auto = true;
          if (p.auto && p.reach >= 1) p.c.lift = Math.min(1, p.c.lift + dt * (p.c.big ? 1 : 1.8));
          if (p.reach >= 1 && p.c.lift >= 1) pluck(p.c);
        }
        // 雨滴
        if (raining && !g.over) {
          dropT -= dt;
          while (dropT <= 0) {
            dropT += 0.035;
            drops.push({ x: cloud.x + CP.util.rand(-62, 62), y: cloud.y + 40, v: 420 });
          }
        }
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.v += 700 * dt; d.y += d.v * dt;
          if (d.y > at(590, 1050)) drops.splice(i, 1);
        }
        splashT -= dt;
        const c = raining && !g.over ? byX('dry', cloud.x) : null;
        if (!c || Math.abs(c.x - cloud.x) > reach) return;
        g.wake(); // 正在浇水就不催
        if (splashT <= 0) { splashT = 0.8; sfx('splash'); }
        c.w = Math.min(c.need, c.w + dt);
        const step = Math.floor(c.w / c.need * 3 + 1e-6);
        if (step > c.step) {
          c.step = step; c.pop = 1; sfx('grow');
          if (step >= 3) { c.w = c.need; c.st = 'ripe'; burst(c.x, c.y - 90, '#8fdc7f', 14); g.say('rain.ripe'); }
        }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'rain');
        CP.art.resident(ctx, 'rain', HOST[0], HOST[1] - (g.over ? hop(g.t) : 0), 0.95, { happy: count > 0, wave: g.over });
        carrots.forEach(c => planted(ctx, c));
        ctx.save(); ctx.strokeStyle = '#6fbfee'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath();
        for (const d of drops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y + 15); }
        ctx.stroke(); ctx.restore();
        CP.art.cloud(ctx, cloud.x, cloud.y + Math.sin(g.t * 2) * 5, 1.25, { face: true });
        pilot(ctx, TX, TY + Math.sin(g.t * 2.4) * 5 * (1 - morph) - (g.over ? hop(g.t) : 0), 0.78, { morph, happy: count > 0 || !!pull,
          noArm: !!pull || carrots.some(c => c.st === 'fly' && flyPos(c).k < 0.95) });
        // 菜筐
        ctx.save(); ctx.beginPath(); ctx.ellipse(BX, BY - 22, 88, 20, 0, 0, TAU); blob(ctx, '#b57d45');
        carrots.filter(c => c.st === 'home').forEach((c, i) => {
          ctx.save(); ctx.translate(BX - 46 + i * (92 / Math.max(1, n - 1)), BY - 44); ctx.rotate((i % 2 ? 1 : -1) * 0.14);
          carrotArt(ctx, 1, 0.5 * Math.min(1.3, c.size), c.big); ctx.restore();
        });
        ctx.beginPath(); ctx.moveTo(BX - 90, BY - 22); ctx.quadraticCurveTo(BX, BY + 4, BX + 90, BY - 22);
        ctx.lineTo(BX + 72, BY + 46); ctx.quadraticCurveTo(BX, BY + 62, BX - 72, BY + 46); ctx.closePath(); blob(ctx, '#e6b06a');
        ctx.restore();
        const sx = TX + 50, sy = TY + 14;
        if (pull) {
          const p = crown(pull.c), k = CP.util.ease(pull.reach), yy = p.y - 48 * pull.c.size;
          arm(ctx, sx, sy, sx + (p.x - sx) * k, sy + (yy - sy) * k, pull.reach >= 1);
        }
        for (const c of carrots) if (c.st === 'fly') {
          const p = flyPos(c), s = scaleOf(c) * (1 - p.k) + 0.5 * p.k;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.k * Math.PI) * -0.5); carrotArt(ctx, 1, s, c.big); ctx.restore();
          if (p.k < 0.95) arm(ctx, sx, sy, p.x, p.y - 48 * s, true);
        }
        dots(ctx, count, n, '#ff9a45');
      },
      hand(ctx, p) {
        const r = byX('ripe', cloud.x), c = byX('dry', cloud.x);
        if (r) handDrag(ctx, { x: r.x, y: r.y - 60 * r.size }, { x: r.x, y: r.y - 60 * r.size - 130 }, p);
        else if (c) handDrag(ctx, { x: cloud.x, y: cloud.y + 20 }, { x: c.x, y: at(290, 480) }, p);
      }
    };
  }, true);

  // ==================== 2. 雪糕山：吊篮救小企鹅 ====================
  define('hoist', g => {
    const FLY_Y = at(185, 290), PIVOT = 62, REST = 62;     // 飞行高度、绳子挂点、收起时绳长
    const DECK_Y = at(440, 690), DECK_X = at(240, 110), EDGE = at(430, 215), DOWN = at(610, 1130); // EDGE：往左过了这条线就是雪台；DOWN：最低的冰台
    const MID = CP.W / 2;             // 平台面、投放点
    const SNAP = [170, 135, 112][g.level];
    const heli = { x: MID, vx: 0, tx: MID };
    const rope = { len: REST, a: 0.12, va: 0 };
    // 冰台：高低不同，偶尔两只挤在一起；总共四只小企鹅
    const pair = g.times % 2 === 1 || Math.random() < 0.4;
    const sizes = CP.util.shuffle(pair ? [2, 1, 1] : [1, 1, 1, 1]);
    const step0 = at(510, 335) / (sizes.length - 1);
    const heights = CP.tall ? (Math.random() < 0.5 ? [1130, 960, 1090, 920] : [960, 1130, 920, 1080]) : CP.util.shuffle(g.level === 0 ? [610, 580, 545, 610] : [610, 570, 525, 480]);
    const floes = sizes.map((num, i) => ({
      x: at(500, 292) + i * step0 + at(CP.util.rand(-14, 14), 0), y: heights[i], num, empty: false,
      chicks: Array.from({ length: num }, (_, j) => ({ x: 0, y: 0, off: num > 1 ? (j ? 1 : -1) : 0, st: 'ice', seed: i * 1.7 + j }))
    }));
    for (const f of floes) for (const c of f.chicks) { c.x = f.x + c.off * 34; c.y = f.y; }
    const all = floes.flatMap(f => f.chicks);
    // free 空篮飞 / lower 放下 / hopin 跳进 / raise 收绳 / carry 载着飞 / deliver 放到平台 / hopout 跳出
    let st = 'free', want = false, tm = 0, riders = [], home = 0, misses = 0, far = 0, cuts = 0, talkCd = 0, goalY = DOWN;

    const loaded = () => riders.length > 0;
    const flying = () => st === 'free' || st === 'carry';
    const tip = () => ({ x: heli.x + Math.sin(rope.a) * rope.len, y: FLY_Y + PIVOT + Math.cos(rope.a) * rope.len });
    const seat = (c, b) => ({ x: b.x + c.off * 23, y: b.y + 6 });
    const nearestFloe = x => floes.filter(f => !f.empty).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    const aim = x => { heli.tx = clamp(x, at(130, 100), at(1050, 645)); };
    const softSay = k => { if (talkCd <= 0) { talkCd = 3.5; g.say(k); } };
    const startHop = () => riders.forEach(c => { c.fx = c.x; c.fy = c.y; c.st = 'hop'; });

    // 松手：决定放到哪里；离目标够近就自动对准
    function release(x) {
      if (!flying()) return;
      aim(x);
      if (loaded()) {
        if (heli.tx < EDGE || ++far >= 3) { heli.tx = DECK_X; want = true; far = 0; } // 三次还没到，就自己飞过去
        else { rope.va += 1.2; sfx('oops'); softSay('hoist.far'); }
        return;
      }
      const f = nearestFloe(x);
      goalY = DOWN;
      if (f && Math.abs(f.x - heli.tx) < SNAP + misses * 60) { heli.tx = f.x; goalY = f.y; } // 多试几次就更容易对准
      want = true;
    }

    function step(dt) {
      const depth = y => y - (FLY_Y + PIVOT);
      tm += dt;
      if (flying()) {
        if (want && Math.abs(heli.x - heli.tx) < 6 && Math.abs(heli.vx) < 60) {
          want = false; cuts = 0; tm = 0; sfx('hoist');
          st = loaded() ? 'deliver' : 'lower';
        }
      } else if (st === 'lower') {
        const end = depth(goalY - 22);
        rope.len = Math.min(end, rope.len + 400 * dt);
        if (rope.len >= end && tm > 0.3) {
          const f = nearestFloe(heli.x);
          tm = 0;
          if (f && Math.abs(f.x - heli.x) < 70 && goalY === f.y) {
            riders = f.chicks; f.empty = true; startHop(); st = 'hopin'; misses = 0; sfx('pop');
          } else { misses++; g.miss(); st = 'raise'; sfx('oops'); softSay('hoist.miss'); }
        }
      } else if (st === 'hopin') {
        const k = clamp(tm / 0.5, 0, 1), b = tip();
        for (const c of riders) {
          const p = seat(c, b);
          c.x = c.fx + (p.x - c.fx) * k;
          c.y = c.fy + (p.y - c.fy) * k - Math.sin(k * Math.PI) * 70;
        }
        if (k >= 1) {
          riders.forEach(c => { c.st = 'ride'; }); st = 'raise'; tm = 0; rope.va += 0.5;
          sfx('hoist'); burst(b.x, b.y, '#fff', 10);
          softSay(riders.length > 1 ? 'hoist.ride2' : 'hoist.ride');
        }
      } else if (st === 'raise') {
        rope.len = Math.max(REST, rope.len - (loaded() ? 320 : 460) * dt);
        if (rope.len <= REST) st = loaded() ? 'carry' : 'free';
      } else if (st === 'deliver') {
        const end = depth(DECK_Y - 56);
        rope.len = Math.min(end, rope.len + 260 * dt);
        if (rope.len >= end && tm > 0.4) { st = 'hopout'; tm = 0; startHop(); sfx('drop'); }
      } else if (st === 'hopout') {
        const k = clamp(tm / 0.55, 0, 1);
        riders.forEach((c, i) => {
          const sx = at(145, 40) + (home + i) * at(62, 46);
          c.x = c.fx + (sx - c.fx) * k;
          c.y = c.fy + (DECK_Y - 38 - c.fy) * k - Math.sin(k * Math.PI) * 60;
        });
        if (k >= 1) {
          for (const c of riders) { c.st = 'home'; burst(c.x, DECK_Y - 40, '#ffd86b', 14); }
          home += riders.length; riders = []; st = 'raise'; tm = 0; sfx('good');
          if (home === all.length) g.finish('hoist.end');
          else { talkCd = 2; g.say(home === 3 ? 'hoist.last' : 'hoist.good'); g.turn(); }
        }
      }
    }

    function basket(ctx, b, front) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(-rope.a * 0.6);
      if (!front) {
        ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-50, 14); ctx.lineTo(0, -34); ctx.lineTo(50, 14); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, 14, 54, 13, 0, 0, TAU); blob(ctx, '#b57d45');
      } else {
        ctx.beginPath(); ctx.moveTo(-54, 14); ctx.quadraticCurveTo(0, 36, 54, 14);
        ctx.lineTo(42, 52); ctx.quadraticCurveTo(0, 66, -42, 52); ctx.closePath();
        blob(ctx, '#e6b06a');
        ctx.fillStyle = '#ffb13b';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath(); ctx.arc(Math.cos(i * TAU / 5) * 9, 42 + Math.sin(i * TAU / 5) * 9, 6, 0, TAU); ctx.fill();
        }
        ctx.beginPath(); ctx.arc(0, 42, 6, 0, TAU); ctx.fillStyle = '#fff3d6'; ctx.fill();
      }
      ctx.restore();
    }
    function platform(ctx) {
      const low = CP.frame().b + 20;
      ctx.save(); ctx.translate(at(0, -177), 0);
      ctx.beginPath(); ctx.moveTo(-500, DECK_Y); ctx.lineTo(372, DECK_Y);
      ctx.quadraticCurveTo(404, DECK_Y + 16, 372, DECK_Y + 52);
      ctx.quadraticCurveTo(340, DECK_Y + 160, 362, DECK_Y + 290); ctx.lineTo(362, low); ctx.lineTo(-500, low); ctx.closePath();
      blob(ctx, '#bfe3f5', 6);
      ctx.beginPath(); ctx.moveTo(-500, DECK_Y - 6); ctx.lineTo(374, DECK_Y - 6);
      ctx.quadraticCurveTo(410, DECK_Y + 30, 350, DECK_Y + 32);
      ctx.quadraticCurveTo(310, DECK_Y + 62, 262, DECK_Y + 32);
      ctx.quadraticCurveTo(200, DECK_Y + 68, 150, DECK_Y + 32);
      ctx.quadraticCurveTo(80, DECK_Y + 60, 20, DECK_Y + 34); for (let x = 20; x > -500; x -= 104) ctx.quadraticCurveTo(x - 52, DECK_Y + 66, x - 104, DECK_Y + 34); ctx.lineTo(-500, DECK_Y + 34); ctx.closePath();
      blob(ctx, '#ffffff', 6);
      // 小旗子
      ctx.beginPath(); ctx.moveTo(376, DECK_Y); ctx.lineTo(376, DECK_Y - 120);
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
      const w = Math.sin(g.t * 4) * 6;
      ctx.beginPath(); ctx.moveTo(376, DECK_Y - 120);
      ctx.quadraticCurveTo(410, DECK_Y - 128 + w, 444, DECK_Y - 96 + w);
      ctx.lineTo(376, DECK_Y - 70); ctx.closePath(); blob(ctx, '#ffb13b');
      ctx.restore();
    }
    function floe(ctx, f) {
      const w = f.num > 1 ? at(92, 78) : at(68, 55), top = f.y + 34, h = at(694, 1245) - top;
      ctx.save();
      rr(ctx, f.x - w, top, w * 2, h, 22); blob(ctx, '#bfe3f5', 5);
      rr(ctx, f.x - w - 5, top - 6, w * 2 + 10, 28, 14);
      blob(ctx, !f.empty && st === 'free' && Math.abs(f.x - heli.x) < SNAP && f === nearestFloe(heli.x) ? '#fff0a8' : '#ffffff', 5);
      ctx.restore();
    }

    return {
      hello: 'hoist.hello',
      hint: () => loaded() ? 'hoist.carryHint' : 'hoist.hint',
      busy: () => !flying() || want,
      down(x) { if (flying() && !(want && ++cuts > 3)) { want = false; aim(x); } }, // 连着点会改主意，但改三次以后就先放下去
      move(x) { if (flying() && !want) aim(x); },
      up(x) { if (!want) release(x); },
      tick(dt) {
        talkCd -= dt;
        // 直升机平滑跟手
        const v0 = heli.vx;
        const goal = flying() ? clamp((heli.tx - heli.x) * 6, -760, 760) : 0;
        heli.vx += (goal - heli.vx) * (1 - Math.exp(-dt * 12));
        heli.x += heli.vx * dt;
        // 单摆：机身加速度带动吊篮轻轻摆
        const acc = clamp((heli.vx - v0) / Math.max(dt, 1e-3), -2200, 2200);
        rope.va += (-26 * Math.sin(rope.a) - acc * 0.0042 - rope.va * (flying() ? 2.2 : 5)) * dt;
        rope.va += Math.sin(g.t * 1.9) * 0.25 * dt;
        rope.a = clamp(rope.a + rope.va * dt, -0.42, 0.42);
        step(dt);
        const b = tip();
        for (const c of riders) if (c.st === 'ride') Object.assign(c, seat(c, b));
      },
      draw(ctx) {
        CP.art.ground(ctx, 'hoist');
        platform(ctx);
        CP.art.resident(ctx, 'hoist', at(66, 95), at(DECK_Y + 6, 1240) - (g.over ? hop(g.t) : 0), at(0.8, 0.95), { happy: home > 0, wave: loaded() || g.over });
        floes.forEach(f => floe(ctx, f));
        for (const c of all) {
          if (c.st === 'ride' || c.st === 'hop') continue;
          const j = c.st === 'home' ? (g.over ? hop(g.t + c.seed) : 0) : Math.max(0, Math.sin(g.t * 3 + c.seed)) * 10;
          CP.art.chick(ctx, c.x, c.y - j, c.st === 'home' ? 0.85 : c.off ? 0.9 : 1, { happy: c.st === 'home', wave: c.st === 'ice' });
        }
        const b = tip();
        ctx.save(); ctx.strokeStyle = '#8a6a4f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(heli.x, FLY_Y + PIVOT - 14);
        ctx.quadraticCurveTo(heli.x, (FLY_Y + PIVOT + b.y) / 2, b.x, b.y - 32); ctx.stroke(); ctx.restore();
        basket(ctx, b, false);
        for (const c of riders) CP.art.chick(ctx, c.x, c.y, c.off ? 0.78 : 0.95, { happy: true });
        basket(ctx, b, true);
        pilot(ctx, heli.x, FLY_Y + Math.sin(g.t * 2.4) * 4, 0.9, {
          mode: 'heli', tilt: clamp(heli.vx / 760, -1, 1) * 0.2,
          happy: loaded() || g.over
        });
        dots(ctx, home, all.length, '#ffb13b');
      },
      hand(ctx, p) {
        const f = nearestFloe(heli.x);
        const x = loaded() ? DECK_X : f ? f.x : MID, y = at(330, 460);
        if (Math.abs(x - heli.x) > 60 && !g.held) handDrag(ctx, { x: heli.x, y: y - 70 }, { x, y }, p);
        else handTap(ctx, x, y, p);
      }
    };
  }, true);

  // ==================== 3. 星星岛：按数字点亮星星 ====================
  // 八种原创图形，每种五颗星；按完成次数轮换，四次玩遍
  const PATTERNS = [
    { id: 'house', color: '#ff9f6b', pts: [[440, 540], [440, 310], [640, 150], [840, 310], [840, 540]] },
    { id: 'fish', color: '#ff9d7a', pts: [[860, 360], [650, 180], [430, 220], [430, 500], [650, 540]] },
    { id: 'cone', color: '#ffc069', pts: [[640, 570], [455, 360], [525, 165], [755, 165], [825, 360]] },
    { id: 'cat', color: '#ffc58a', pts: [[470, 160], [810, 160], [860, 400], [640, 560], [420, 400]] },
    { id: 'boat', color: '#6cc5ea', pts: [[640, 140], [860, 390], [770, 555], [510, 555], [420, 390]] },
    { id: 'crown', color: '#ffd25e', pts: [[430, 220], [640, 150], [850, 220], [790, 540], [490, 540]] },
    { id: 'mushroom', color: '#ff8b7b', pts: [[640, 150], [855, 340], [740, 560], [540, 560], [425, 340]] },
    { id: 'tree', color: '#7ccf86', pts: [[640, 140], [850, 390], [735, 560], [545, 560], [430, 390]] }
  ];
  define('stars', g => {
    const ROUNDS = 2, TX = at(160, 170), TY = at(510, 1010), HOST = at([1120, 665], [545, 1150]);
    // 图案按横版坐标写，竖版放大 1.3 倍挪到上半屏
    const Z = at(1, 1.3), OX = at(0, 360 - 640 * Z), OY = at(0, 530 - 350 * Z);
    let r = 0, pat, stars, lit, show = 0, line = 1, wrong = false, reachTo = null;

    function load() {
      pat = PATTERNS[(g.times * ROUNDS + r) % PATTERNS.length];
      lit = 0; show = 0; line = 1; wrong = false;
      const k = Math.floor(Math.random() * 5); // 从哪颗开始数，每次不同
      stars = pat.pts.map((_, i) => {
        const p = pat.pts[(i + k) % 5];
        return { x: p[0] * Z + OX, y: p[1] * Z + OY, n: i + 1, wob: 0, pop: 0 };
      });
    }
    load();
    // level 2 不提前告诉答案，点错或停 5 秒才亮
    const reveal = () => g.level < 2 || wrong || g.idle > 5;
    const hit = (x, y) => near(stars, x, y, g.level ? 100 : 112);

    function light(s) {
      lit++; line = 0; s.pop = 1; wrong = false; reachTo = { x: s.x, y: s.y, t: 0 };
      sfx('star'); burst(s.x, s.y, '#ffe27a', 16);
      if (lit < 5) { g.say('stars.n' + lit); g.turn(); return; }
      show = 0.001; sfx('good'); g.say('stars.' + pat.id);
    }

    // 连完后的图画
    function picture(ctx, k) {
      const poly = (...p) => { ctx.beginPath(); p.forEach(q => ctx.lineTo(q[0], q[1])); ctx.closePath(); };
      let fx = 640, fy = 0;
      ctx.save(); ctx.globalAlpha = k; ctx.translate(OX, OY); ctx.scale(Z, Z);
      switch (pat.id) {
        case 'house':
          poly([440, 540], [440, 310], [840, 310], [840, 540]); blob(ctx, '#ffe9c2', 6);
          poly([440, 310], [640, 150], [840, 310]); blob(ctx, pat.color, 6);
          rr(ctx, 590, 430, 100, 110, 30); blob(ctx, '#7cc9a5', 6);
          for (const x of [480, 730]) { rr(ctx, x, 370, 70, 70, 14); blob(ctx, '#bfe8ff', 6); }
          break;
        case 'boat':
          ctx.beginPath(); ctx.moveTo(640, 140); ctx.lineTo(640, 390); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke();
          poly([654, 170], [830, 370], [654, 370]); blob(ctx, '#fff3d6', 6);
          poly([626, 190], [470, 370], [626, 370]); blob(ctx, '#ffd37a', 6);
          poly([420, 390], [860, 390], [770, 555], [510, 555]); blob(ctx, pat.color, 6); fy = 455;
          break;
        case 'cone':
          poly([455, 360], [825, 360], [640, 570]); blob(ctx, pat.color, 6);
          ctx.beginPath(); ctx.moveTo(455, 360); ctx.bezierCurveTo(430, 220, 500, 160, 640, 160);
          ctx.bezierCurveTo(780, 160, 850, 220, 825, 360);
          for (let i = 0; i < 4; i++) ctx.arc(779 - i * 92.5, 360, 46, 0, Math.PI);
          ctx.closePath(); blob(ctx, '#fff6ea', 6); fy = 275;
          break;
        case 'fish':
          ctx.beginPath(); ctx.moveTo(560, 360); ctx.lineTo(430, 220); ctx.quadraticCurveTo(480, 360, 430, 500); ctx.closePath(); blob(ctx, '#ffd37a', 6);
          ctx.beginPath(); ctx.moveTo(860, 360); ctx.quadraticCurveTo(770, 190, 650, 190);
          ctx.quadraticCurveTo(520, 220, 500, 360); ctx.quadraticCurveTo(520, 510, 650, 530);
          ctx.quadraticCurveTo(770, 530, 860, 360); ctx.closePath(); blob(ctx, pat.color, 6);
          ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
          for (const x of [565, 610]) { ctx.beginPath(); ctx.arc(x - 30, 360, 44, -0.8, 0.8); ctx.stroke(); }
          fx = 735; fy = 345;
          break;
        case 'cat':
          ctx.beginPath(); ctx.moveTo(470, 160); ctx.lineTo(570, 235); ctx.quadraticCurveTo(640, 220, 710, 235); ctx.lineTo(810, 160);
          ctx.quadraticCurveTo(850, 280, 855, 400); ctx.quadraticCurveTo(800, 555, 640, 560);
          ctx.quadraticCurveTo(480, 555, 425, 400); ctx.quadraticCurveTo(430, 280, 470, 160); ctx.closePath(); blob(ctx, pat.color, 6);
          ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath();
          for (const m of [-1, 1]) for (const y of [-12, 18]) { ctx.moveTo(640 + m * 95, 415 + y / 2); ctx.lineTo(640 + m * 165, 405 + y * 1.4); }
          ctx.stroke(); fy = 390;
          break;
        case 'crown':
          poly([430, 220], [545, 350], [640, 150], [735, 350], [850, 220], [790, 540], [490, 540]); blob(ctx, pat.color, 6);
          [['#ff8b7b', 540], ['#6cc5ea', 640], ['#7ccf86', 740]].forEach(q => { ctx.beginPath(); ctx.arc(q[1], 500, 18, 0, TAU); blob(ctx, q[0], 5); });
          fy = 405;
          break;
        case 'mushroom':
          ctx.beginPath(); ctx.moveTo(560, 340); ctx.quadraticCurveTo(575, 450, 540, 560); ctx.lineTo(740, 560);
          ctx.quadraticCurveTo(705, 450, 720, 340); ctx.closePath(); blob(ctx, '#fff3d6', 6);
          ctx.beginPath(); ctx.moveTo(425, 345); ctx.bezierCurveTo(440, 85, 840, 85, 855, 345);
          ctx.quadraticCurveTo(640, 410, 425, 345); ctx.closePath(); blob(ctx, pat.color, 6);
          ctx.fillStyle = '#fff6ea';
          for (const q of [[530, 270, 28], [650, 225, 34], [760, 290, 26]]) { ctx.beginPath(); ctx.arc(q[0], q[1], q[2], 0, TAU); ctx.fill(); }
          fy = 455;
          break;
        default: // tree
          ctx.beginPath(); ctx.moveTo(600, 400); ctx.lineTo(545, 560); ctx.lineTo(735, 560); ctx.lineTo(680, 400); ctx.closePath(); blob(ctx, '#c08a5a', 6);
          ctx.beginPath(); ctx.moveTo(640, 140); ctx.bezierCurveTo(760, 140, 780, 230, 760, 255);
          ctx.bezierCurveTo(870, 280, 880, 430, 760, 430); ctx.lineTo(520, 430);
          ctx.bezierCurveTo(400, 430, 410, 280, 520, 255); ctx.bezierCurveTo(500, 230, 520, 140, 640, 140); ctx.closePath(); blob(ctx, pat.color, 6);
          ctx.fillStyle = '#ff8b7b';
          for (const q of [[540, 330], [740, 340], [650, 205]]) { ctx.beginPath(); ctx.arc(q[0], q[1], 15, 0, TAU); ctx.fill(); }
          fy = 330;
      }
      if (fy) face(ctx, fx, fy, 1.8, true);
      ctx.restore();
    }

    return {
      hello: 'stars.hello',
      hint: () => 'stars.f' + (lit + 1),
      busy: () => lit >= 5,
      down(x, y) {
        if (lit >= 5) return;
        const s = hit(x, y);
        if (!s) { sfx('tap'); return; }
        if (s.n <= lit) { s.pop = 0.6; sfx('tap'); return; } // 点亮过的也会高兴地跳一下
        if (s.n === lit + 1) { light(s); return; }
        s.wob = 1; wrong = true; g.miss(); sfx('oops');
        g.say('stars.f' + (lit + 1));
      },
      move(x, y) { // 滑着连也可以
        if (lit < 1 || lit >= 5) return;
        const s = hit(x, y);
        if (s && s.n === lit + 1 && dist(s.x, s.y, x, y) < 75) light(s);
      },
      tick(dt) {
        line = Math.min(1, line + dt * 3);
        if (reachTo && (reachTo.t += dt) > 0.6) reachTo = null;
        for (const s of stars) { s.wob = Math.max(0, s.wob - dt * 1.6); s.pop = Math.max(0, s.pop - dt * 2); }
        if (!show || g.over) return;
        show += dt;
        if (r === ROUNDS - 1) { if (show > 2.2) g.finish('stars.end'); }
        else if (show > 4) { r++; load(); sfx('whoosh'); g.say('stars.next'); g.turn(); }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'stars');
        CP.art.resident(ctx, 'stars', HOST[0], HOST[1] - (show ? hop(g.t) : 0), 0.95, { happy: lit > 0, wave: !!show });
        pilot(ctx, TX, TY - (show ? hop(g.t) : 0), 0.85, { mode: 'robot', happy: lit > 0, noArm: !!reachTo });
        if (show) picture(ctx, clamp(show * 1.5, 0, 1));
        // 连线
        ctx.save(); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
        ctx.globalAlpha = show ? clamp(1.6 - show, 0.25, 1) : 1; // 图画出现后线条变淡
        for (let i = 1; i < lit + (lit === 5 ? 1 : 0); i++) {
          const a = stars[i - 1], b = stars[i % 5], k = i >= lit - 1 ? line : 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k); ctx.stroke();
        }
        ctx.restore();
        for (const s of stars) {
          const on = s.n <= lit, next = s.n === lit + 1 && reveal();
          const R = (show ? 58 - 20 * clamp(show, 0, 1) : 58) + s.pop * 16 + (next ? Math.sin(g.t * 4) * (wrong ? 9 : 5) : 0);
          ctx.save(); ctx.translate(s.x + Math.sin(s.wob * 22) * s.wob * 10, s.y);
          if (next) { ctx.fillStyle = 'rgba(255,240,160,.35)'; ctx.beginPath(); ctx.arc(0, 0, R + 20, 0, TAU); ctx.fill(); }
          CP.art.star(ctx, 0, 0, R, { glow: on, color: on ? '#ffd84d' : next ? '#fff0b8' : '#c9d3ea' });
          ctx.font = '900 ' + Math.round(R * 0.8) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.strokeText(s.n, 0, 5);
          ctx.fillStyle = INK; ctx.fillText(s.n, 0, 5);
          ctx.restore();
        }
        if (reachTo) { // 主角伸长手臂点灯
          const k = Math.min(1, Math.sin(clamp(reachTo.t / 0.6, 0, 1) * Math.PI) * 1.35), sx = TX + 52, sy = TY + 10;
          arm(ctx, sx, sy, sx + (reachTo.x - 34 - sx) * k, sy + (reachTo.y + 26 - sy) * k, false);
        }
        dots(ctx, r + (show ? 1 : 0), ROUNDS, '#ffd84d');
      },
      hand(ctx, p) { const s = stars[lit]; if (s) handTap(ctx, s.x, s.y + 12, p); }
    };
  }, true);

  // ==================== 4. 贝壳湾：跟着贝壳唱歌 ====================
  define('shells', g => {
    const COL = ['#ff8f7a', '#ffcf5a', '#7fd6a4', '#7fb8f2'];
    const shells = COL.map((color, i) => ({ i, color, x: at(150 + i * 245, 190 + i % 2 * 340), y: at(550, 985 + (i >> 1) * 205), on: 0, wob: 0 }));
    const HOST = at([1135, 640], [360, 850]), PEARL = at([517, 330, 74, 24], [360, 450, 100, 34]); // 螃蟹；小珍珠：中心、间距、大小
    const LENS = [[1, 2, 3], [2, 3, 4], [3, 4, 5]][g.level];
    // compose 大人出题 / wait 等一句话 / demo 贝壳唱 / input 孩子唱 / win
    let st = 'wait', round = 0, seq = [], pos = 0, di = 0, wrong = false, replay = 0, notes = [];
    let tm = 0, limit = 8, ready = false, ticket = 0, stuck = 0;

    // 等一句话说完再唱；ready 由语音触发，limit 秒兜底
    function talkThen(key, max) {
      const id = ++ticket;
      st = 'wait'; tm = 0; limit = max; ready = false; replay = 0;
      g.say(key).then(() => { if (id === ticket) ready = true; });
    }
    function newRound(key) {
      seq = []; pos = 0; di = 0; wrong = false; replay = 0;
      if (g.two) { st = 'compose'; tm = 0; g.say(key || 'shells.compose'); g.turn(false); return; }
      while (seq.length < LENS[round]) {
        const k = Math.floor(Math.random() * 4);
        if (k !== seq[seq.length - 1]) seq.push(k);
      }
      talkThen(key, 6);
    }
    function sing(s) {
      s.on = 1; CP.audio.note(s.i);
      notes.push({ x: s.x, y: s.y - 80, c: s.color, t: 0 });
      if (notes.length > 24) notes.shift();
    }

    function drawShell(ctx, s) {
      const k = 1 + s.on * 0.14 + Math.sin(g.t * 2 + s.i) * 0.012;
      ctx.save();
      ctx.translate(s.x + Math.sin(s.wob * 24) * s.wob * 10, s.y - s.on * 16);
      ctx.scale(k, k);
      if (s.on > 0) {
        ctx.save(); ctx.globalAlpha = s.on * 0.6; ctx.fillStyle = '#fff7c4';
        ctx.beginPath(); ctx.arc(0, 0, 122, 0, TAU); ctx.fill(); ctx.restore();
      }
      rr(ctx, -34, 56, 68, 30, 13); blob(ctx, s.color, 6);
      ctx.beginPath(); ctx.moveTo(0, 74);
      ctx.bezierCurveTo(-70, 60, -106, 10, -94, -26);
      for (let i = 0; i < 5; i++) {
        const a = Math.PI + (i + 1) * Math.PI / 5, m = a - Math.PI / 10;
        ctx.quadraticCurveTo(Math.cos(m) * 118, -26 + Math.sin(m) * 86, Math.cos(a) * 94, -26 + Math.sin(a) * 62);
      }
      ctx.bezierCurveTo(106, 10, 70, 60, 0, 74); ctx.closePath(); blob(ctx, s.color, 6);
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (const a of [-0.75, -0.38, 0, 0.38, 0.75]) {
        ctx.beginPath(); ctx.moveTo(Math.sin(a) * 28, 44); ctx.lineTo(Math.sin(a) * 88, -14 - Math.cos(a) * 46); ctx.stroke();
      }
      face(ctx, 0, 12, 1.5, s.on > 0.1);
      ctx.restore();
    }
    return {
      start() { newRound(g.two ? 'shells.compose' : 'shells.hello'); },
      hint: () => st === 'compose' ? 'shells.compose' : 'shells.hint',
      busy: () => st !== 'input' && st !== 'compose',
      down(x, y) {
        const s = near(shells, x, y, 122);
        if (!s) {
          if (st === 'input' && at(x > 1020 && y > 400, dist(x, y, HOST[0], HOST[1] - 80) < 150)) { di = 0; talkThen('shells.again', 4.5); } // 点螃蟹可以重听，进度保留
          return;
        }
        sing(s); // 什么时候点都会唱
        if (st === 'compose') {
          seq.push(s.i);
          if (seq.length >= LENS[round]) { st = 'wait'; tm = 0; limit = 1.1; ready = false; ticket++; di = 0; }
          return;
        }
        if (st !== 'input') return;
        if (s.i !== seq[pos]) { // 只重播当前这个音，前面唱对的都算数
          s.wob = 1; wrong = true; stuck++; g.miss(); replay = replay || 1; g.say('shells.hear');
          return;
        }
        pos++; stuck = 0; wrong = false; replay = 0;
        if (pos >= seq.length) { st = 'win'; tm = 0; }
      },
      tick(dt) {
        tm += dt;
        for (const s of shells) { s.on = Math.max(0, s.on - dt * 1.9); s.wob = Math.max(0, s.wob - dt * 1.6); }
        for (const q of notes) q.t += dt;
        notes = notes.filter(q => q.t < 1.4);
        if (g.over) return;
        if (st === 'wait') {
          if ((ready && tm > 0.7) || tm > limit) { st = 'demo'; tm = 0; di = 0; }
        } else if (st === 'demo') {
          if (di < seq.length) { if (tm > 0.3 + di * 0.85) sing(shells[seq[di++]]); }
          else if (tm > 0.3 + seq.length * 0.85) {
            st = 'input';
            if (g.two) { g.setTurn(true); g.say('turn.kid'); } else g.say('shells.go');
          }
        } else if (st === 'input') {
          if (replay > 0 && (replay -= dt) <= 0) {
            sing(shells[seq[pos]]);
            if (stuck >= 3) { stuck = 0; wrong = false; if (++pos >= seq.length) { st = 'win'; tm = 0; } } // 同一个音错三次，贝壳自己唱过去
          }
        } else if (st === 'win' && tm > 0.6) {
          sfx('good'); shells.forEach(s => burst(s.x, s.y - 40, s.color, 8));
          round++;
          if (round === LENS.length) { st = 'end'; g.finish('shells.end'); }
          else newRound('shells.next');
        }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'shells');
        CP.art.resident(ctx, 'shells', HOST[0], HOST[1] - (g.over ? hop(g.t) : 0), at(0.95, 1.15), { happy: st !== 'wait', wave: st === 'input' || g.over, talk: st === 'wait' });
        const total = LENS[Math.min(round, 2)];
        const shown = st === 'compose' ? seq.length : st === 'demo' ? di : pos;
        // 本轮的小珍珠：唱到第几个
        for (let i = 0; i < total; i++) {
          ctx.save(); ctx.beginPath(); ctx.arc(PEARL[0] + (i - (total - 1) / 2) * PEARL[2], PEARL[1], st === 'input' && i === pos ? PEARL[3] + 4 + Math.sin(g.t * 5) * 2 : PEARL[3], 0, TAU);
          blob(ctx, i < shown || g.over ? COL[seq[i]] : '#fffaf0', 5); ctx.restore();
        }
        // 需要时让正确的贝壳发光带路
        if (st === 'input' && !g.over && (g.idle > [2.5, 5, 5][g.level] || (wrong && (g.level < 2 || shells[seq[pos]].on > 0)))) {
          const s = shells[seq[pos]];
          ctx.save(); ctx.fillStyle = '#fff3a0'; ctx.globalAlpha = 0.65 + Math.sin(g.t * 5) * 0.25;
          ctx.beginPath(); ctx.arc(s.x, s.y, 128, 0, TAU); ctx.fill(); ctx.restore();
        }
        shells.forEach(s => drawShell(ctx, s));
        for (const q of notes) {
          ctx.save(); ctx.globalAlpha = clamp(1.4 - q.t, 0, 1);
          ctx.translate(q.x + Math.sin(q.t * 5) * 14, q.y - q.t * 90);
          ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(13, -46); ctx.quadraticCurveTo(34, -38, 32, -18);
          ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
          ctx.beginPath(); ctx.ellipse(0, 0, 16, 12, -0.4, 0, TAU); blob(ctx, q.c, 5);
          ctx.restore();
        }
        dots(ctx, round, LENS.length, '#ff8f7a');
      },
      hand(ctx, p) {
        const s = shells[st === 'compose' ? seq.length % 4 : seq[pos]];
        if (s) handTap(ctx, s.x, s.y + 20, p);
      }
    };
  }, true);

  // ==================== 5. 积木岛：吊着积木补小桥 ====================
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
