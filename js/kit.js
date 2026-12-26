// 小游戏的公共部分：台词登记、小工具、外壳、任务登记、多种玩法、内容表、多段任务
// 五座岛在 js/islands/，任务在 js/missions/，都通过 CP.kit 使用这里的东西，写法见 docs/extend/mission.md
// 约定：没有失败；所有推进都由 update(dt) 计时，不依赖语音是否播完。
(function () {
  'use strict';
  const CP = window.CP = window.CP || {};
  CP.minigames = CP.minigames || {};

  // ---------- 台词（固定文本，加载时登记给配音工具） ----------
  const say = (who, ...a) => a.map(t => [who, t]);
  const LINES = {};
  CP.lines = CP.lines || [];
  // 登记一批台词：{ 键: [[who, text], ...] }；who 为 hero 时四架直升机都会配音
  function lines(table) {
    for (const k in table) { LINES[k] = table[k]; for (const [who, text] of table[k]) CP.lines.push({ who, text }); }
  }
  lines({ 'turn.kid': say('hero', '轮到宝贝啦！'), 'turn.adult': say('hero', '轮到大人啦！') });
  // 某个小游戏或任务会用到的台词（含附加玩法的），给提前下载用。台词键以「<任务id>.」或「<玩法id>.」开头
  CP.linesOf = id => {
    const own = [id, ...playsOf(id).map(p => p.id)];
    return Object.keys(LINES).filter(k => own.some(q => k.startsWith(q + '.'))).flatMap(k => LINES[k]);
  };
  const lastLine = {}; // 同一类台词不连续重复
  function pickLine(key) {
    const list = LINES[key];
    if (!list) throw new Error(`台词「${key}」没有登记`);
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
  let progress = { n: 0, total: 0, t: -1 }; // 最近一次画的进度点，外壳拿它看“又做完了一步”
  function dots(ctx, n, total, color) {
    progress = { n: Math.min(n, total), total, t: CP.time };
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
  // 当前主角。任务写了 form（角色形态）时自动带上；没写就不传
  let form; // 正在画的这一局用什么形态，由外壳在 draw 前后设好
  function pilot(ctx, x, y, s, o) {
    CP.hero.draw(ctx, CP.save.hero, x, y, s, Object.assign({ hat: CP.save.hat, paint: CP.save.paint }, form && { form }, o));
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

  // ---------- 内容表：一批画、一批物品、一批曲子 ----------
  // pack('stars', [{ id, … }])  往叫 stars 的表里加内容，返回这张表；可以多次、从不同文件加，新的排在后面
  // pack('stars')               只读取。返回的是活数组：任务要在开局时读，不要在加载时记下长度或内容，新文件可能更晚加载
  // 每项至少有 id，同一张表里不能重复；其他字段见各任务文件里表格上方的说明
  const packs = Object.create(null);
  function pack(name, items) {
    const list = packs[name] = packs[name] || [];
    if (!items) return list;
    const ids = new Set(list.map(q => q.id));
    items.forEach((q, i) => { // 先全部查一遍再加，不会只加进去一半
      if (!q || !q.id) throw new Error(`内容表「${name}」新加的第 ${i + 1} 项没有写 id`);
      if (ids.has(q.id)) throw new Error(`内容表「${name}」里已经有「${q.id}」了，请换一个 id`);
      ids.add(q.id);
    });
    list.push(...items);
    return list;
  }

  // ---------- 多种玩法：给已有的岛或任务再加一种玩法 ----------
  // play(id, playId, { lines, tall, when }, setup)   写在主玩法之前、之后或别的文件里都行
  //   lines：这种玩法的台词，键以「<playId>.」或「<id>.」开头；tall：有没有竖版，没有的话竖屏时改玩主玩法
  //   when(g)：返回假就跳过这种玩法，改玩主玩法。只看 g.level、g.times、g.two、CP.tall，不要用随机数，会被多次调用
  //   form：这种玩法配哪种形态。孩子在机库里选了这种形态，去这个任务就直接玩它；选别的样子时照常轮换
  // 第 times 局用第 times % (1 + 玩法数) 种，第 0 种是主玩法，其余按登记顺序
  // setup 和主玩法的一样，里面可用 g.play（玩法 id，主玩法是 'main'）和 g.round（这种玩法第几次玩，从 0 数，适合用来轮换内容）
  const plays = Object.create(null); // 任务 id → 附加玩法
  const playsOf = id => plays[id] || [];
  function play(id, playId, opts, setup) {
    if (playId === 'main' || playsOf(id).some(p => p.id === playId)) throw new Error(`「${id}」已经有叫「${playId}」的玩法了，请换一个名字`);
    const { lines: words = {}, tall, when, form } = opts || {};
    const stray = Object.keys(words).find(k => !k.startsWith(playId + '.') && !k.startsWith(id + '.'));
    if (stray) throw new Error(`玩法「${playId}」的台词「${stray}」要以「${playId}.」或「${id}.」开头`);
    lines(words);
    (plays[id] = plays[id] || []).push({ id: playId, tall: !!tall, when, form, setup });
  }
  // 这一局用哪种附加玩法；返回 undefined 就是主玩法
  function choose(id, g, force) {
    const list = playsOf(id);
    if (force === 'main') return;
    const who = (CP.missions[id] || {}).by || CP.save.hero, worn = (CP.save.form || {})[who]; // 这一局的主角穿着什么形态
    const p = force ? list.find(q => q.id === force) : worn && list.find(q => q.form === worn) || list[g.times % (1 + list.length) - 1];
    if (force && !p) throw new Error(`「${id}」没有叫「${force}」的玩法`);
    if (p && (p.tall || !CP.tall) && (force || !p.when || p.when(g))) return p;
  }
  // 按现在的难度和横竖屏，前面几局里有几局是这种玩法
  function roundOf(id, g, way) {
    let n = 0;
    for (let t = 0; t < g.times; t++) if (choose(id, Object.create(g, { times: { value: t } })) === way) n++;
    return n;
  }

  // ---------- 几幕小故事：把一座岛的几种玩法接起来玩 ----------
  // story(id, [[玩法 id, …], …])   每行是一趟的安排，按玩过的次数轮换；'main' 是主玩法，其余是用 play 登记的
  // 每一幕就是一个普通玩法，照常写 g.finish(键)：不是最后一幕时，先庆祝一下，再飞到下一幕
  const stories = Object.create(null);
  const story = (id, plans) => { stories[id] = plans; };
  const GAP = [2.8, 3.7, 4.6]; // 一幕结束后：几秒开始盖上云、换幕、云散开
  function chain(g, setups) {
    let i = -1, cur, ended = false, endT = 0;
    const last = () => i === setups.length - 1;
    function open(n) {
      i = n; ended = false;
      const c = Object.create(g, {
        over: { get: () => ended || g.over },
        finish: { value: key => {
          if (ended || g.over) return;
          if (last()) return g.finish(key);
          ended = true; endT = 0; sfx('good'); CP.fx.confetti(); g.say(key);
        } }
      });
      cur = setups[n](c);
    }
    const greet = () => { if (cur.start) cur.start(); else { g.say(cur.hello); g.turn(true); } };
    let cover = 0; // 云盖住多少，0~1
    open(0);
    return {
      start: greet,
      hint: () => cur.hint(),
      busy: () => ended || cover > 0 || !!(cur.busy && cur.busy()),
      tick(dt) {
        cur.tick(dt);
        if (ended) {
          endT += dt;
          cover = clamp((endT - GAP[0]) / 0.5, 0, 1);
          if (endT > GAP[1]) { g.release(); g.wake(); open(i + 1); cover = 1; endT = GAP[1]; sfx('whoosh'); }
        } else if (cover > 0) {
          endT += dt; cover = 1 - clamp((endT - GAP[1] - 0.45) / 0.45, 0, 1);
          if (!cover) greet();
        }
      },
      draw(ctx) { cur.draw(ctx); if (cover > 0) curtain(ctx, cover, i + (ended ? 1 : 0), setups.length, ended ? 0 : clamp((endT - GAP[1]) / 0.5, 0, 1)); },
      down(x, y) { if (!ended && !cover) cur.down(x, y); },
      move(x, y) { if (!ended && !cover && cur.move) cur.move(x, y); },
      up(x, y) { if (!ended && !cover && cur.up) cur.up(x, y); },
      hand(ctx, p) { if (!ended && !cover && cur.hand) cur.hand(ctx, p); }
    };
  }
  // 换幕：云从两边合上，小飞机从一朵星星云飞到下一朵，看得出还有几幕。n 已经玩完几幕，k 飞到下一朵的进度
  function curtain(ctx, cover, n, total, k) {
    const W = CP.W, H = CP.H, f = CP.frame(), e = CP.util.ease(cover), gap = at(250, 210), y = H / 2 + 30, X = j => W / 2 + (j - (total - 1) / 2) * gap;
    ctx.save();
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(W / 2 + s * (1 - e) * (f.w / 2 + 160), 0); ctx.fillStyle = '#d9f1fb';
      if (s < 0) ctx.fillRect(f.l - W, f.t, W * 1.5 - f.l + 2 - W / 2, f.h); else ctx.fillRect(-2, f.t, f.w, f.h);
      ctx.fillStyle = '#ffffff'; for (let j = 0; j < 9; j++) { ctx.beginPath(); ctx.arc(-s * 8 * (1 - e), f.t + f.h * j / 8, 60 * (1 - e) + (j % 2) * 24 * (1 - e), 0, TAU); ctx.fill(); }
      ctx.restore();
    }
    ctx.globalAlpha = clamp(cover * 2 - 1, 0, 1); ctx.lineCap = 'round';
    ctx.strokeStyle = '#8fcbe4'; ctx.lineWidth = 9; ctx.setLineDash([2, 24]); ctx.beginPath(); ctx.moveTo(X(0), y); ctx.lineTo(X(total - 1), y); ctx.stroke(); ctx.setLineDash([]);
    for (let j = 0; j < total; j++) { CP.art.cloud(ctx, X(j), y + 14, 0.72); CP.art.star(ctx, X(j), y + 4, 38, { glow: j < n, color: j < n ? '#ffd84d' : '#c9d3ea', face: j < n }); }
    const a = Math.max(0, n - 1), q = CP.util.ease(k); pilot(ctx, X(a) + (X(Math.min(total - 1, n)) - X(a)) * (n ? q : 0), y - 120 - Math.sin(q * Math.PI) * 40, 0.62, { mode: 'heli', happy: true });
    ctx.restore();
  }

  // ---------- 公共外壳：台词、轮流、单指过滤、闲置提示、完成一次 ----------
  // setup(g) 返回 { hello|start(), hint(), busy?(), tick(dt), draw(ctx), down, move, up, hand(ctx,p) }
  // tall：这个小游戏有没有竖版排版；setup 每局重跑一次，进行中方向不变，里面直接看 CP.tall
  // look：角色形态 id，pilot 会自动用它
  // create(api) 里写 api.play 可以指定玩法（'main' 或附加玩法的 id），检查工具用；plays 是全部玩法的 id
  function define(id, setup, tall, look) {
    CP.minigames[id] = {
      tall: !!tall,
      get plays() { return ['main', ...playsOf(id).map(p => p.id)]; },
      get stories() { return stories[id] || []; },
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
          form: look, // 任务写的角色形态，没写就是 undefined；直接用 CP.hero.draw 的任务自己传
          wake,
          // 按着的手指作废：抬起再按才算数（换段时用）
          release() { held = false; },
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
        const plan = !api.play && stories[id] && stories[id][g.times % stories[id].length]; // 这一趟玩哪几幕
        const acts = plan ? plan.length : 1; // 幕多，允许的小失误也多
        const way = plan ? undefined : choose(id, g, api.play);
        g.play = plan ? 'story' : way ? way.id : 'main'; g.round = plan ? g.times : roundOf(id, g, way);
        const game = plan ? chain(g, plan.map(k => k === 'main' ? setup : playsOf(id).find(p => p.id === k).setup)) : (way ? way.setup : setup)(g);
        const fix = (x, y) => {
          if (Number.isFinite(x) && Number.isFinite(y)) { lx = x; ly = y; }
        };
        return {
          play: g.play, // 这一局实际用的玩法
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
                api.done({ smooth: errs < acts * 2 && stalls < acts });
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
            form = look; game.draw(ctx);
            if (g.two) turnBadge(ctx, kid);
            if (!over && idle > 5) game.hand(ctx, idle - 5);
            form = undefined;
            ctx.restore();
          },
          guide(ctx, p) { if (!over && !(game.busy && game.busy())) game.hand(ctx, p); }, // 检查工具用：现在该点哪里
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

  // ---------- 任务登记：js/missions/<id>.js 调用，加新任务见 docs/extend/mission.md ----------
  // by：擅长它的主角 id；写成数组就是合作任务，不写就由当前主角来做，这两种谁当主角都能去。thanks 由 host 来说
  // form：做这个任务时主角用哪种形态（形态 id）。pilot 自动带上，g.form 也能取到；不写就是平时的样子
  // emblem(ctx, { shape, poly })：画在以原点为中心、100×100 的格子里，不写就用星星
  const missions = CP.missions = {};
  function mission(id, meta, setup) {
    const crew = Array.isArray(meta.by) ? meta.by : null;
    missions[id] = { color: '#4c86ee', music: 'play', ground: 'rain', host: 'rain', ...meta, crew, by: crew ? '' : meta.by || '' };
    define(id, setup, meta.tall, meta.form);
  }

  // ---------- 多段任务：把几个小段串成一个任务 ----------
  // mission(id, meta, g => stages(g, [(g, next) => 段, (g, next) => 段, …]))
  //   每段和 setup 的返回值同样写法：hello 或 start()、hint、tick、draw 要有，busy、down、move、up、hand 可以不写
  //   调用 next() 进入下一段并说它的 hello；这一段从此不再收到任何调用。最后一段调用 next() 没有作用，要自己 g.finish(键)
  //   每段进入时才创建。按着的手指在换段时作废，闲置计时重来
  //   g.stage 是第几段（从 0 数），g.stages 是一共几段，画进度可以写 dots(ctx, g.stage + (g.over ? 1 : 0), g.stages, 颜色)
  function stages(g, list) {
    let cur, want = false;
    function open(i) {
      g.stage = i; want = false;
      cur = list[i](g, () => { if (g.stage === i && i < list.length - 1 && !g.over) want = true; });
    }
    const greet = () => { if (cur.start) cur.start(); else if (cur.hello) g.say(cur.hello); };
    // 等这一段手上的事做完再换，next() 写在哪里都安全
    function turnPage() {
      if (!want || g.over) return;
      g.release(); g.wake(); open(g.stage + 1); greet();
    }
    const pass = name => (...a) => { if (cur[name]) cur[name](...a); turnPage(); };
    g.stages = list.length;
    open(0);
    return {
      start() { greet(); if (!cur.start) g.turn(true); turnPage(); },
      hint: () => cur.hint(),
      busy: () => !!(cur.busy && cur.busy()),
      tick(dt) { turnPage(); cur.tick(dt); turnPage(); },
      draw: ctx => cur.draw(ctx),
      hand(ctx, p) { if (cur.hand) cur.hand(ctx, p); },
      down: pass('down'), move: pass('move'), up: pass('up')
    };
  }

  // 横版、竖版各写一个值，取当前要用的
  const at = (wide, tall) => CP.tall ? tall : wide;

  // 给 js/islands/*.js 和 js/missions/*.js 共用
  CP.kit = { progress: () => progress, at, mission, define, play, story, pack, stages, lines, say, pilot, arm, blob, rr, face, dots, handTap, handDrag, hop, near, clamp, dist, sfx, burst, INK, FONT, TAU };
})();
