// 引擎：画布缩放、输入、场景切换、存档、粒子
(() => {
  const CP = window.CP = window.CP || {};
  // 舞台有两种：横版 1280×720，竖版 720×1280。W、H 会随屏幕方向变，别的文件用 CP.onStage 跟着更新
  let W = CP.W = 1280, H = CP.H = 720;
  CP.tall = false;
  const stageFns = [];
  CP.onStage = fn => { stageFns.push(fn); fn(); }; CP.stages = stageFns;
  CP.time = 0;
  CP.scenes = {};

  const U = CP.util = {
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    lerp: (a, b, t) => a + (b - a) * t,
    dist: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),
    rand: (a, b) => a + Math.random() * (b - a),
    pick: arr => arr[Math.floor(Math.random() * arr.length)],
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    ease: t => (t = U.clamp(t, 0, 1), t * t * (3 - 2 * t)),
  };

  // 存档
  const KEY = 'cloud-post-v1';
  const VERSION = 3; // 存档结构变了就加一，并在 UPGRADE 里写怎么从上一版改过来；只增不改时不用动
  const UPGRADE = {  // 键是旧版本号：把那一版的存档改成下一版。早先的存档没有 v，当作 1
    1: d => d,
    // 零件改成每位主角专属：早先得到过的共用零件记在 kept 里，对应的专属零件直接算得到了（零件的 was）
    2: d => { const got = (id, n) => (((d.stickers || {})[id] || 0) + ((d.medals || {})[id] || 0)) >= n;
      d.kept = Object.entries({ searchlight: ['shadow', 1], fairy: ['firework', 1], beacon: ['escort', 1], bell: ['clock', 1], flag: ['paint', 1], netpack: ['thief', 1], antenna: ['tower', 1], windsock: ['chase', 1], pennant: ['team', 1], wide: ['hoist', 3], gold: ['stars', 3], tips: ['rain', 3], float: ['sea', 1], skis: ['snow', 1], bucket: ['fire', 1] }).filter(([, a]) => got(...a)).map(([k]) => k); }
  };
  const save = CP.save = { v: VERSION, name: '', stickers: {}, volume: { music: 0.6, sfx: 0.8, voice: 1 }, hero: 'anan', mates: [], paint: '', medals: {},
    stars: 0, skill: {}, streak: {}, trail: 1, hat: '', toys: [], ground: 'rain', rest: 3, form: {}, lands: {}, looks: {}, kept: [] }; // form：每位主角选了哪种形态 { 角色: 形态 }，没写就是本体。lands：云海里找到过的岛，见 scenes/explore.js
  try {
    const d = JSON.parse(localStorage.getItem(KEY)) || {};
    for (let v = d.v || 1; v < VERSION; v++) UPGRADE[v](d);
    if (typeof d.name === 'string') save.name = d.name.slice(0, 8);
    if (d.stickers && typeof d.stickers === 'object') save.stickers = d.stickers;
    for (const k in save.volume) {
      const v = d.volume && d.volume[k];
      if (typeof v === 'number') save.volume[k] = U.clamp(v, 0, 1);
    }
    if (typeof d.hero === 'string') save.hero = d.hero; // 角色还没登记，scenes/common.js 里再核对
    if (Array.isArray(d.mates)) save.mates = d.mates.filter(k => typeof k === 'string');
    if (/^#[0-9a-f]{6}$/i.test(d.paint)) save.paint = d.paint;
    for (const k of ['stars', 'trail', 'rest']) if (Number.isFinite(d[k])) save[k] = d[k];
    for (const k of ['hat', 'ground']) if (typeof d[k] === 'string') save[k] = d[k];
    for (const k of ['skill', 'streak', 'medals', 'form', 'lands', 'looks']) if (d[k] && typeof d[k] === 'object') save[k] = d[k];
    if (Array.isArray(d.kept)) save.kept = d.kept.filter(k => typeof k === 'string');
    if (Array.isArray(d.toys)) save.toys = d.toys.filter(o => o && Number.isFinite(o.x) && Number.isFinite(o.y)).slice(0, 24);
  } catch { /* 存档损坏就用默认值 */ }
  // hat、paint、trail 是当前主角身上的；每位主角各有一套，记在 looks 里，换主角时换上（scenes/common.js 的 setHero）
  CP.persist = () => { save.looks[save.hero] = { ...save.looks[save.hero], hat: save.hat, paint: save.paint, trail: save.trail }; /* 合并，不整个换掉：looks 里以后还有配色、零件 */ try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 无痕模式 */ } };

  // 粒子
  const COLORS = ['#ffcf4a', '#ff8f6b', '#5fd3b5', '#6bb8ff', '#b7e36a', '#ffffff'];
  let parts = [];
  const add = p => { if (parts.length < 260) parts.push(p); };
  CP.fx = {
    burst(x, y, color, n = 14) {
      for (let i = 0; i < n; i++) {
        const a = U.rand(0, 7), v = U.rand(90, 330);
        add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 420, r: U.rand(5, 12), life: 0.8, max: 0.8, c: color || U.pick(COLORS), a });
      }
    },
    confetti() {
      for (let i = 0; i < 90; i++) {
        const l = U.rand(2.2, 4);
        add({ x: U.rand(-view.mx, W + view.mx), y: U.rand(-300, -10) - view.my, vx: U.rand(-40, 40), vy: U.rand(150, 280), g: 30, r: U.rand(7, 14), life: l, max: l, c: U.pick(COLORS), a: U.rand(0, 7), paper: true });
      }
    },
  };
  function stepFx(dt) {
    for (const p of parts) {
      p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += dt * 4;
    }
    parts = parts.filter(p => p.life > 0);
  }
  function drawFx(ctx) {
    for (const p of parts) {
      ctx.save();
      ctx.globalAlpha = U.clamp(p.life / p.max * 2, 0, 1);
      ctx.fillStyle = p.c;
      ctx.translate(p.x, p.y);
      if (p.paper) {
        ctx.rotate(p.a);
        ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * Math.abs(Math.cos(p.a)) + 2);
      } else {
        ctx.beginPath(); ctx.arc(0, 0, p.r * p.life / p.max, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
  }

  // 场景切换：云朵从两侧合拢，再打开
  let cur = null, param = {}, next = null, entering = false, wipe = 0, started = false;
  function enter(name, params) {
    if (cur && cur.exit) cur.exit();
    pointer = null;
    parts = [];
    cur = CP.scenes[name];
    CP.sceneName = name;
    param = params || {};
    edgeT = 9;
    entering = true; resize(); entering = false; // 新场景自己会按当前舞台摆放，不用再通知它
    if (cur.enter) cur.enter(params || {});
  }
  CP.go = (name, params) => {
    if (next) return;
    if (!cur) return enter(name, params);
    next = { name, params };
    pointer = null;
    if (CP.audio) CP.audio.sfx('whoosh');
  };
  function stepWipe(dt) {
    if (next) {
      wipe = Math.min(1, wipe + dt * 2.6);
      if (wipe === 1) { const n = next; next = null; enter(n.name, n.params); }
    } else wipe = Math.max(0, wipe - dt * 2.2);
  }
  function drawWipe(ctx) {
    if (!wipe) return;
    const { mx, my } = view, e = U.ease(wipe) * (W / 2 + 130 + mx) - mx;
    ctx.fillStyle = '#ffffff';
    for (const s of [0, 1]) {
      const edge = s ? W - e + 110 : e - 110;
      s ? ctx.fillRect(edge, -my, Math.max(0, W + mx - edge), H + my * 2) : ctx.fillRect(-mx, -my, Math.max(0, edge + mx), H + my * 2);
      for (let i = -Math.ceil(my / 120); i < 7 + my / 120; i++) {
        ctx.beginPath(); ctx.arc(edge, i * 120, 85 + ((i + 30) % 3) * 14, 0, 7); ctx.fill();
      }
    }
  }

  // 画布铺满整个屏幕，舞台居中，避开刘海和底部横条。横竖各有一套排版；玩到一半转了屏幕，
  // 或这个小游戏还没有竖版时，保持原来的方向，把画面转过去
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d', { alpha: false });
  const probe = document.createElement('div'); // 量真实可用区域，innerHeight 在 iPad 主屏应用里偶尔不准
  probe.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.appendChild(probe);
  const touch = window.matchMedia ? matchMedia('(pointer: coarse)') : { matches: false };
  const installed = navigator.standalone || (window.matchMedia && ['fullscreen', 'standalone'].some(m => matchMedia(`(display-mode: ${m})`).matches));
  let ratio = 1, quality = 1, full = 1;
  // k：舞台放大倍数；ox/oy：舞台左上角（画布内，CSS 像素）；mx/my：舞台外最多还有多宽（舞台单位）
  const view = CP.view = { k: 1, ox: 0, oy: 0, mx: 0, my: 0, turned: 0, w: W, h: H };
  // 这个场景要用哪种舞台：小游戏看有没有竖版，进行中不换；其他画面都跟着屏幕走
  let game = null;
  const drops = new Map();
  function wantTall(upright) {
    if (CP.sceneName !== 'game') { game = null; return upright; }
    if (!game || game.p !== param) game = { p: param, from: angle(), tall: upright && !!(CP.minigames[param.id] || {}).tall };
    return game.tall;
  }
  const angle = () => (screen.orientation && screen.orientation.angle !== undefined ? screen.orientation.angle : window.orientation || 0);
  // 从主屏幕打开时，iPad 有时把页面高度少报一截状态栏，底下会露出一条；差得不多就按整块屏幕算
  function realSize() {
    const box = probe.getBoundingClientRect(), w = Math.round(box.width || innerWidth);
    let h = Math.max(box.height || 0, 0) || innerHeight;
    if (installed) {
      const a = Math.max(screen.width, screen.height), b = Math.min(screen.width, screen.height), full = w > h ? b : a;
      if (Math.abs(w - (w > h ? a : b)) < 2 && full > h && full - h < 70) h = full;
    }
    return [w, Math.round(h)];
  }
  function resize() {
    const [w, h] = realSize();
    const cs = getComputedStyle(probe), [t, r, b, l] = ['Top', 'Right', 'Bottom', 'Left'].map(q => parseFloat(cs['padding' + q]) || 0);
    const upright = h > w, tall = wantTall(upright);
    if (tall !== CP.tall) {
      CP.tall = tall; W = CP.W = tall ? 720 : 1280; H = CP.H = tall ? 1280 : 720;
      stageFns.forEach(fn => fn());
      if (cur && cur.flip && !entering) cur.flip();
      parts = [];
    }
    // turned：1 顺时针转 90°，-1 逆时针。玩到一半转了手机，就朝相反方向转画面，相对手机不动
    const spin = game ? (angle() - game.from + 360) % 360 : 0;
    const turned = tall === upright || !touch.matches ? 0 : spin === 90 ? -1 : spin === 270 ? 1 : tall ? -1 : 1;
    const [SW, SH, L, R, T, B] = turned > 0 ? [h, w, t, b, r, l] : turned < 0 ? [h, w, b, t, l, r] : [w, h, l, r, t, b];
    const k = Math.max(0.05, Math.min((SW - L - R) / W, (SH - T - B) / H));
    // 按屏幕真实像素画，最多约 800 万像素；实在太慢时 quality 会自动降一档
    const dpr = window.devicePixelRatio || 1;
    full = Math.min(dpr, 3 / k, Math.sqrt(8e6 / (SW * SH))); // 每个 CSS 像素最多画几个点
    ratio = k * Math.max(full * quality, Math.min(full, 2)); // 手机上再慢也不低于 2 倍
    const px = ratio / k; // 每个 CSS 像素画几个点
    const snap = v => Math.round(v * px) / px;
    Object.assign(view, { k, turned, w, h, ox: snap(L + (SW - L - R - W * k) / 2), oy: snap(T + (SH - T - B - H * k) / 2) });
    view.mx = Math.max(view.ox, SW - view.ox - W * k) / k; view.my = Math.max(view.oy, SH - view.oy - H * k) / k;
    const cw = Math.ceil(SW * px - 0.01), ch = Math.ceil(SH * px - 0.01), id = cw + 'x' + ch + '|' + view.ox + '|' + view.oy + '|' + ratio + '|' + tall;
    if (id !== view.id) { view.id = id; canvas.width = cw; canvas.height = ch; drops.clear(); }
    // 画布的显示尺寸由像素数反推，一个点对一个点，不再缩放
    canvas.style.width = cw / px + 'px'; canvas.style.height = ch / px + 'px';
    canvas.style.transform = turned > 0 ? `translate(${w}px,0) rotate(90deg)` : turned < 0 ? `translate(0,${h}px) rotate(-90deg)` : '';
    edgeT = 9;
  }

  // 屏幕露出来的整块范围（舞台坐标，往外取整到像素）。背景都要画满它
  CP.frame = () => {
    const l = -view.mx - 2, t = -view.my - 2, r = W + view.mx + 2, b = H + view.my + 2;
    return { l, t, r, b, w: r - l, h: b - t };
  };
  // 静态背景：draw(c, frame) 只画一次，存成和屏幕一样大的图，之后一个点对一个点贴上去，不发糊。最多留三张
  CP.backdrop = (c, key, draw) => {
    let v = drops.get(key);
    if (!v) {
      v = document.createElement('canvas'); v.width = canvas.width; v.height = canvas.height;
      const g = v.getContext('2d');
      g.setTransform(ratio, 0, 0, ratio, Math.round(view.ox * ratio / view.k), Math.round(view.oy * ratio / view.k));
      g.lineJoin = g.lineCap = 'round';
      draw(g, CP.frame());
    } else drops.delete(key);
    drops.set(key, v);
    if (drops.size > 3) drops.delete(drops.keys().next().value);
    const px = ratio / view.k;
    c.drawImage(v, -Math.round(view.ox * px) / ratio, -Math.round(view.oy * px) / ratio, v.width / ratio, v.height / ratio);
  };

  // 屏幕比舞台宽时，背景要画到屏幕边上。bleed：两侧各多画多少；flood：用当前填充色铺满整宽
  CP.bleed = () => U.clamp(Math.ceil(view.mx / 20) * 20, 0, 480);
  // 从舞台顶开始的会一直铺到屏幕顶，到舞台底的会铺到屏幕底
  CP.flood = (c, y = 0, h = H - y) => {
    const a = y <= 0 ? y - view.my - 2 : y, b = y + h >= H ? y + h + view.my + 2 : y + h;
    c.fillRect(-view.mx - 2, a, W + view.mx * 2 + 4, b - a);
  };

  // 舞台外的边：取舞台边缘的颜色，抹匀后延伸出去。每秒取一次色，慢慢过渡，不费电
  const strip = (w, h) => Array.from({ length: 2 }, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); });
  const EDGES = [['y', 0], ['y', 1], ['x', 0], ['x', 1]].map(([dir, far]) => [dir, far, dir === 'y' ? strip(24, 1) : strip(1, 24), { skip: 0 }]);
  let edgeT = 9; // 离上次取色多久；9 表示马上重取，不过渡
  function sampleEdges() {
    const fresh = edgeT >= 9, px = ratio / view.k, x = view.ox * px, y = view.oy * px, w = W * ratio, h = H * ratio, d = 6 * ratio;
    for (const [dir, far, s, st] of EDGES) {
      if ((dir === 'y' ? view.my : view.mx) < 0.5) continue;
      const take = c => { c.imageSmoothingQuality = 'high'; dir === 'y' ? c.drawImage(canvas, x, far ? y + h - d : y, w, d, 0, 0, 24, 1) : c.drawImage(canvas, far ? x + w - d : x, y, d, h, 0, 0, 1, 24); };
      s.reverse(); // s[0] 是正在显示的颜色，s[1] 是接下来要过渡到的
      take(s[1]);
      if (fresh) { take(s[0]); st.skip = 0; continue; }
      // 只有一小段变了，是有东西正好经过边缘，不跟着变，免得拖出一道印子
      const p = s[0].getImageData(0, 0, ...(dir === 'y' ? [24, 1] : [1, 24])).data, q = s[1].getImageData(0, 0, ...(dir === 'y' ? [24, 1] : [1, 24])).data;
      let n = 0;
      for (let i = 0; i < 96; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 45) n++;
      if (n && n < 10 && st.skip++ < 6) s[1].drawImage(s[0].canvas, 0, 0); else st.skip = 0;
    }
    edgeT = 0;
    // 万一系统在画布外还露出一条，也和画面底边同色
    if (view.my >= 0.5 && !view.turned) { const [r, g, b] = EDGES[1][2][1].getImageData(12, 0, 1, 1).data; document.documentElement.style.background = document.body.style.background = `rgb(${r},${g},${b})`; }
  }
  function drawEdges() {
    const { mx, my } = view;
    if (mx < 0.5 && my < 0.5) return;
    const k = Math.min(1, edgeT / 0.8);
    ctx.imageSmoothingEnabled = true;
    for (const [dir, far, s] of EDGES) {
      if ((dir === 'y' ? my : mx) < 0.5) continue;
      // 上下两条只盖住舞台那么宽，左右两条从头到脚，四角交给左右
      const at = dir === 'y' ? [0, far ? H - 0.5 : -my - 1, W, my + 1.5] : [far ? W - 0.5 : -mx - 1, -my - 1, mx + 1.5, H + my * 2 + 2];
      ctx.drawImage(s[0].canvas, ...at);
      if (k > 0) { ctx.globalAlpha = k; ctx.drawImage(s[1].canvas, ...at); ctx.globalAlpha = 1; }
    }
  }
  addEventListener('resize', resize);
  // 旋转屏幕、从后台回来时，系统报的尺寸会晚一点才准
  const later = () => { resize(); for (const t of [120, 400, 900]) setTimeout(resize, t); };
  addEventListener('orientationchange', later); addEventListener('pageshow', later);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(probe);
  resize();

  let pointer = null; // 只跟踪一根手指，避免孩子手掌误触
  const pos = e => {
    const [x, y] = view.turned > 0 ? [e.clientY, view.w - e.clientX] : view.turned < 0 ? [view.h - e.clientY, e.clientX] : [e.clientX, e.clientY];
    return [U.clamp((x - view.ox) / view.k, 0, W), U.clamp((y - view.oy) / view.k, 0, H)];
  };
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    CP.audio.unlock();
    if (pointer !== null || next || !cur) return;
    pointer = e.pointerId;
    try { canvas.setPointerCapture(pointer); } catch { /* 忽略 */ }
    if (cur.down) cur.down(...pos(e));
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId === pointer && cur.move) cur.move(...pos(e));
  });
  const up = e => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    if (e.type === 'pointercancel' && cur.cancel) return cur.cancel(); // 被系统打断（来电、手势），不能当成点击
    if (cur.up) cur.up(...pos(e));
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  // 连续两秒平均低于 26 帧才降一档清晰度（低电量模式固定 30 帧，不算慢），最多降两次；切换场景、刚打开时不算。
  // 降了也没变快，说明不是画得太多，退回上一档，不再试
  let slowT = 0, slowN = 0, calm = 0, before = 0, fixed = false;
  function watch(gap) {
    if (wipe || gap > 0.25 || gap <= 0) { slowT = slowN = calm = 0; return; }
    if ((calm += gap) < 1.5) return;
    slowT += gap; slowN++;
    if (slowT < 2) return;
    const avg = slowT / slowN;
    if (before && avg > before * 0.85) { quality /= 0.8; fixed = true; before = 0; resize(); calm = 0; }
    else if (!fixed && avg > 1 / 26 && quality > 0.6 && full * quality > 2) { before = avg; quality *= 0.8; resize(); calm = 0; }
    else before = 0;
    slowT = slowN = 0;
  }
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const gap = (now - last) / 1000 || 0, dt = Math.min(0.05, gap);
    last = now;
    if (CP.paused) { CP.audio.siren(false); return; }
    watch(gap);
    CP.time += dt;
    stepWipe(dt);
    if (cur.update) cur.update(dt);
    CP.audio.siren(cur.airborne && (CP.hero.now(save.hero).siren || save.mates.some(id => CP.hero.now(id).siren)));
    stepFx(dt);
    ctx.setTransform(ratio, 0, 0, ratio, Math.round(view.ox * ratio / view.k), Math.round(view.oy * ratio / view.k));
    ctx.fillStyle = '#8fd6ee'; ctx.fillRect(-view.mx - 2, -view.my - 2, W + view.mx * 2 + 4, H + view.my * 2 + 4);
    if (CP.debugEdge) { ctx.fillStyle = '#f0f'; ctx.fillRect(-view.mx - 2, -view.my - 2, W + view.mx * 2 + 4, H + view.my * 2 + 4); } else drawEdges();
    cur.draw(ctx);
    if ((edgeT += dt) >= 1 && (view.mx >= 0.5 || view.my >= 0.5)) sampleEdges(); // 场景画完再取色，下一帧垫在它下面
    drawFx(ctx);
    drawWipe(ctx);
  }
  // 从主屏幕打开时，请离线脚本把全部配音存下来（约 27 MB），开着省流量模式就不存
  if (installed && 'serviceWorker' in navigator && !(navigator.connection && navigator.connection.saveData)) {
    let n = 0;
    const id = setInterval(() => { const w = navigator.serviceWorker.controller; if (++n > 40) clearInterval(id); if (w && !document.hidden) w.postMessage('save-voices'); }, 15000);
  }

  // 开始游戏。平时等页面加载完；打包版的脚本来得更晚，由 tools/loader.js 直接叫
  CP.boot = () => {
    if (started) return;
    started = true;
    CP.audio.setVolumes(save.volume);
    CP.go('title');
    requestAnimationFrame(frame);
    // 主角画好了再收起开场画面，免得先看到一片空天空；最多等 2 秒
    const box = document.getElementById('boot'), end = Date.now() + 2000;
    if (!box) return;
    (function wait() {
      if (!CP.hero.ready(save.hero) && Date.now() < end) return setTimeout(wait, 40);
      box.classList.add('done'); setTimeout(() => box.remove(), 500);
    })();
  };
  addEventListener('load', CP.boot);
})();
