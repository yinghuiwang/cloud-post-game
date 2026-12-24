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
    const e = U.ease(wipe) * (W / 2 + 130);
    ctx.fillStyle = '#ffffff';
    for (const s of [0, 1]) {
      const edge = s ? W - e + 110 : e - 110;
      s ? ctx.fillRect(edge, 0, W, H) : ctx.fillRect(0, 0, Math.max(0, edge), H);
      for (let i = 0; i < 7; i++) {
        ctx.beginPath(); ctx.arc(edge, i * 120, 85 + (i % 3) * 14, 0, 7); ctx.fill();
      }
    }
  }

  // 画布与输入
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  let ratio = 1;
  function resize() {
    const k = Math.min(innerWidth / W, innerHeight / H);
    ratio = Math.min(k * (window.devicePixelRatio || 1), 2);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    canvas.style.width = W * k + 'px'; canvas.style.height = H * k + 'px';
  }
  addEventListener('resize', resize);
  resize();

  let pointer = null; // 只跟踪一根手指，避免孩子手掌误触
  const pos = e => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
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

  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (CP.paused) return;
    CP.time += dt;
    stepWipe(dt);
    if (cur.update) cur.update(dt);
    stepFx(dt);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, W, H);
    cur.draw(ctx);
    drawFx(ctx);
    drawWipe(ctx);
  }
  addEventListener('load', () => {
    if (started) return;
    started = true;
    CP.audio.setVolumes(save.volume);
    CP.go('title');
    requestAnimationFrame(frame);
  });
})();
