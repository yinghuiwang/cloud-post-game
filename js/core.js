// 引擎：画布缩放、输入、场景切换、存档、粒子
(() => {
  const CP = window.CP = window.CP || {};
  const W = CP.W = 1280, H = CP.H = 720;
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
  const save = CP.save = { name: '', stickers: {}, volume: { music: 0.6, sfx: 0.8, voice: 1 }, hero: 'anan', mates: [], paint: '', medals: {},
    stars: 0, skill: {}, streak: {}, trail: 0, hat: '', toys: [], ground: 'rain', rest: 3 };
  try {
    const d = JSON.parse(localStorage.getItem(KEY)) || {};
    if (typeof d.name === 'string') save.name = d.name.slice(0, 8);
    if (d.stickers && typeof d.stickers === 'object') save.stickers = d.stickers;
    for (const k in save.volume) {
      const v = d.volume && d.volume[k];
      if (typeof v === 'number') save.volume[k] = U.clamp(v, 0, 1);
    }
    if (typeof d.hero === 'string') save.hero = d.hero; // 角色还没登记，scenes.js 里再核对
    if (Array.isArray(d.mates)) save.mates = d.mates.filter(k => typeof k === 'string');
    if (/^#[0-9a-f]{6}$/i.test(d.paint)) save.paint = d.paint;
    for (const k of ['stars', 'trail', 'rest']) if (Number.isFinite(d[k])) save[k] = d[k];
    for (const k of ['hat', 'ground']) if (typeof d[k] === 'string') save[k] = d[k];
    for (const k of ['skill', 'streak', 'medals']) if (d[k] && typeof d[k] === 'object') save[k] = d[k];
    if (Array.isArray(d.toys)) save.toys = d.toys.filter(o => o && Number.isFinite(o.x) && Number.isFinite(o.y)).slice(0, 24);
  } catch { /* 存档损坏就用默认值 */ }
  CP.persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 无痕模式 */ } };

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
        add({ x: U.rand(0, W), y: U.rand(-300, -10), vx: U.rand(-40, 40), vy: U.rand(150, 280), g: 30, r: U.rand(7, 14), life: l, max: l, c: U.pick(COLORS), a: U.rand(0, 7), paper: true });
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
  let cur = null, next = null, wipe = 0, started = false;
  function enter(name, params) {
    if (cur && cur.exit) cur.exit();
    pointer = null;
    parts = [];
    cur = CP.scenes[name];
    CP.sceneName = name;
    edgeT = 9;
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

  // 画布铺满整个屏幕，1280×720 的舞台居中，避开刘海和底部横条；竖着拿时把画面横过来
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d', { alpha: false });
  const probe = document.createElement('div'); // 量真实可用区域，innerHeight 在 iPad 主屏应用里偶尔不准
  probe.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.appendChild(probe);
  const touch = window.matchMedia ? matchMedia('(pointer: coarse)') : { matches: false };
  let ratio = 1, quality = 1, full = 1;
  // k：舞台放大倍数；ox/oy：舞台左上角（画布内，CSS 像素）；mx/my：舞台外最多还有多宽（舞台单位）
  const view = CP.view = { k: 1, ox: 0, oy: 0, mx: 0, my: 0, turned: false, w: W };
  function resize() {
    const box = probe.getBoundingClientRect(), w = box.width || innerWidth, h = box.height || innerHeight;
    const cs = getComputedStyle(probe), [t, r, b, l] = ['Top', 'Right', 'Bottom', 'Left'].map(q => parseFloat(cs['padding' + q]) || 0);
    const turned = h > w && touch.matches;
    const [SW, SH, L, R, T, B] = turned ? [h, w, t, b, r, l] : [w, h, l, r, t, b];
    const k = Math.max(0.05, Math.min((SW - L - R) / W, (SH - T - B) / H));
    // 按屏幕真实像素画，最多约 800 万像素；掉帧时 quality 会自动降一档
    const dpr = window.devicePixelRatio || 1;
    full = Math.min(dpr, 3 / k, Math.sqrt(8e6 / (SW * SH))); // 每个 CSS 像素最多画几个点
    ratio = k * Math.max(full * quality, Math.min(full, 2)); // 手机上再慢也不低于 2 倍
    const px = ratio / k; // 每个 CSS 像素画几个点
    const snap = v => Math.round(v * px) / px;
    Object.assign(view, { k, turned, w, ox: snap(L + (SW - L - R - W * k) / 2), oy: snap(T + (SH - T - B - H * k) / 2) });
    view.mx = Math.max(view.ox, SW - view.ox - W * k) / k; view.my = Math.max(view.oy, SH - view.oy - H * k) / k;
    canvas.width = Math.ceil(SW * px); canvas.height = Math.ceil(SH * px);
    canvas.style.width = SW + 'px'; canvas.style.height = SH + 'px';
    canvas.style.transform = turned ? `translate(${w}px,0) rotate(90deg)` : '';
    edgeT = 9;
  }

  // 屏幕比舞台宽时，背景要画到屏幕边上。bleed：两侧各多画多少；flood：用当前填充色铺满整宽；
  // wide：画一张静态背景，两侧把靠边 fold 宽的一条来回折叠接上，不会多出一个月亮。sides：1 左 2 右 3 都要
  CP.bleed = () => U.clamp(Math.ceil(view.mx / 20) * 20, 0, 480);
  CP.flood = (c, y = 0, h = H) => c.fillRect(-view.mx - 2, y, W + view.mx * 2 + 4, h);
  CP.wide = (c, img, y = 0, h = H, sides = 3, fold = 110) => {
    const a = c.getTransform().a || 1, snap = v => Math.round(v * a) / a, R = snap(W), F = snap(Math.max(20, fold)), k = img.width / W; // 接缝对齐屏幕像素
    c.drawImage(img, 0, y, R, h);
    if (view.mx > 0.5) for (const s of [1, 2]) if (sides & s) for (let at = 0, flip = true; at < view.mx + 2; at += F, flip = !flip) {
      c.save(); c.translate(s === 1 ? -at : R + at, 0); if (flip) c.scale(-1, 1);
      c.drawImage(img, (s === 1 ? 0 : W - fold) * k, 0, fold * k, img.height, (s === 2) === flip ? -F : 0, y, F, h); c.restore();
    }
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
    const [x, y] = view.turned ? [e.clientY, view.w - e.clientX] : [e.clientX, e.clientY];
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
    if (cur.up) cur.up(...pos(e));
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  // 连续两秒平均低于 45 帧就降一档清晰度，最多降两次；切换场景、刚打开时不算。
  // 降了也没变快，说明不是画得太多（比如低电量模式固定 30 帧），退回上一档，不再试
  let slowT = 0, slowN = 0, calm = 0, before = 0, fixed = false;
  function watch(gap) {
    if (wipe || gap > 0.25 || gap <= 0) { slowT = slowN = calm = 0; return; }
    if ((calm += gap) < 1.5) return;
    slowT += gap; slowN++;
    if (slowT < 2) return;
    const avg = slowT / slowN;
    if (before && avg > before * 0.85) { quality /= 0.8; fixed = true; before = 0; resize(); calm = 0; }
    else if (!fixed && avg > 1 / 45 && quality > 0.6 && full * quality > 2) { before = avg; quality *= 0.8; resize(); calm = 0; }
    else before = 0;
    slowT = slowN = 0;
  }
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const gap = (now - last) / 1000 || 0, dt = Math.min(0.05, gap);
    last = now;
    if (CP.paused) return;
    watch(gap);
    CP.time += dt;
    stepWipe(dt);
    if (cur.update) cur.update(dt);
    stepFx(dt);
    ctx.setTransform(ratio, 0, 0, ratio, Math.round(view.ox * ratio / view.k), Math.round(view.oy * ratio / view.k));
    ctx.fillStyle = '#8fd6ee'; ctx.fillRect(0, 0, W, H);
    if (CP.debugEdge) { ctx.fillStyle = '#f0f'; ctx.fillRect(-view.mx - 2, -view.my - 2, W + view.mx * 2 + 4, H + view.my * 2 + 4); } else drawEdges();
    cur.draw(ctx);
    if ((edgeT += dt) >= 1 && (view.mx >= 0.5 || view.my >= 0.5)) sampleEdges(); // 场景画完再取色，下一帧垫在它下面
    drawFx(ctx);
    drawWipe(ctx);
  }
  // 从主屏幕打开时，请离线脚本把全部配音存下来（约 24 MB），开着省流量模式就不存
  const installed = navigator.standalone || (window.matchMedia && ['fullscreen', 'standalone'].some(m => matchMedia(`(display-mode: ${m})`).matches));
  if (installed && 'serviceWorker' in navigator && !(navigator.connection && navigator.connection.saveData)) {
    let n = 0;
    const id = setInterval(() => { const w = navigator.serviceWorker.controller; if (++n > 40) clearInterval(id); if (w && !document.hidden) w.postMessage('save-voices'); }, 15000);
  }

  addEventListener('load', () => {
    if (started) return;
    started = true;
    CP.audio.setVolumes(save.volume);
    CP.go('title');
    requestAnimationFrame(frame);
  });
})();
