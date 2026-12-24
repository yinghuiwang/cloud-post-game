// 太阳花飞甲：团团的超级形态（原创设计，由茶壶、叶片和向日葵演变而来）
(() => {
  const CP = window.CP = window.CP || {};
  const TAU = Math.PI * 2;
  const LINE = '#1f6f5e', GOLD = '#ffc63d', GOLD_L = '#a8691a', LEAF = '#8fd14f', LEAF_D = '#4f9a3c', LEAF_L = '#2f6b34', CREAM = '#fff6dc';
  const clamp = v => Math.max(0, Math.min(1, v));
  const seg = (k, a, b) => clamp((k - a) / (b - a));
  // 弹出时略微过头再回位，有机械卡扣的感觉
  const snap = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.3 * Math.pow(t - 1, 3) + 1.3 * Math.pow(t - 1, 2);
  const X = 16, Y = 16, RX = 72, RY = 64; // 与 art.js 里直升机壶身一致

  function fill(c, f, l, w) {
    if (f) { c.fillStyle = f; c.fill(); }
    if (l) { c.strokeStyle = l; c.lineWidth = w || 5; c.stroke(); }
  }
  function grad(c, x1, y1, x2, y2, a, b) {
    const g = c.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, a); g.addColorStop(1, b);
    return g;
  }
  const leafPath = (c, len, w) => {
    c.beginPath(); c.moveTo(0, 0);
    c.bezierCurveTo(len * 0.25, -w, len * 0.75, -w * 0.9, len, 0);
    c.bezierCurveTo(len * 0.7, w * 0.55, len * 0.25, w * 0.6, 0, 0); c.closePath();
  };

  // 叶片机翼：三片装甲叶从壶身后侧依次扇形展开
  function wing(c, k, x, y, rot, size, far) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(size, size);
    [[-0.42, 84, 23], [-0.08, 112, 27], [0.27, 138, 30]].forEach(([a, len, w], i) => {
      const e = snap(seg(k, i * 0.2, 0.6 + i * 0.2));
      if (e <= 0) return;
      c.save(); c.rotate(Math.PI + a * e + Math.sin(CP.time * 7 + i) * 0.025); c.scale(e, e);
      leafPath(c, len, w);
      fill(c, grad(c, 0, -w, len, w, far ? '#74b845' : '#b9ea6c', far ? '#3f8436' : LEAF_D), LEAF_L, 5);
      c.beginPath(); c.moveTo(16, -1); c.lineTo(len * 0.8, -2); fill(c, null, '#eaffc4', 3.5);
      c.beginPath(); c.moveTo(len * 0.4, -w * 0.72); c.lineTo(len * 0.52, -1); c.lineTo(len * 0.44, w * 0.38); fill(c, null, LEAF_L, 3); // 装甲接缝
      c.beginPath(); c.moveTo(len * 0.8, -w * 0.52); c.quadraticCurveTo(len * 0.95, -w * 0.25, len, 0); c.quadraticCurveTo(len * 0.9, w * 0.2, len * 0.8, w * 0.26); c.closePath();
      fill(c, GOLD, GOLD_L, 3.5);
      c.restore();
    });
    const j = snap(seg(k, 0, 0.35));
    c.beginPath(); c.arc(0, 0, 15 * j, 0, TAU); fill(c, GOLD, GOLD_L, 4.5);
    c.beginPath(); c.arc(0, 0, 6 * j, 0, TAU); fill(c, CREAM);
    c.restore();
  }

  // 种子形喷射舱，喷出花瓣状的光焰
  function jet(c, k, x, y, power) {
    const e = snap(k);
    if (e <= 0) return;
    c.save(); c.translate(x, y); c.scale(e, e);
    if (power > 0) for (const [len, w, col] of [[105, 21, '#ff9f4acc'], [76, 15, '#ffd95ae6'], [44, 9, '#fffbe0']]) {
      const l = len * power * (1 + Math.sin(CP.time * 31 + len) * 0.09);
      c.beginPath(); c.moveTo(-26, -w); c.quadraticCurveTo(-26 - l * 0.55, -w * 1.15, -26 - l, 0); c.quadraticCurveTo(-26 - l * 0.55, w * 1.15, -26, w); c.closePath(); fill(c, col);
    }
    c.beginPath(); c.moveTo(-28, -15); c.bezierCurveTo(0, -27, 34, -18, 42, 0); c.bezierCurveTo(34, 18, 0, 27, -28, 15); c.closePath();
    fill(c, grad(c, 0, -20, 0, 20, '#fffaf0', '#f3d9a0'), LINE, 5);
    c.beginPath(); c.moveTo(-28, -15); c.lineTo(-14, -20); c.lineTo(-14, 20); c.lineTo(-28, 15); c.closePath(); fill(c, GOLD, GOLD_L, 4);
    c.beginPath(); c.moveTo(4, -19); c.quadraticCurveTo(12, 0, 4, 19); fill(c, null, LINE, 3);
    c.restore();
  }

  // 胸甲合拢，中央亮起太阳核心
  function chest(c, k) {
    const e = snap(k);
    if (e <= 0) return;
    c.save(); c.beginPath(); c.ellipse(X, Y, RX - 1, RY - 1, 0, 0, TAU); c.clip();
    for (const d of [-1, 1]) {
      c.save(); c.translate(d * (1 - e) * 80, (1 - e) * 30);
      c.beginPath(); c.moveTo(X + 8, Y + 36); c.lineTo(X + 8 + d * 34, Y + 31); c.lineTo(X + 8 + d * 90, Y + 6); c.lineTo(X + 8 + d * 90, Y + 80); c.lineTo(X + 8, Y + 80); c.closePath();
      fill(c, grad(c, 0, Y + 14, 0, Y + 66, '#ffdf7a', '#f2a32c'), GOLD_L, 5);
      c.beginPath(); c.moveTo(X + 8 + d * 34, Y + 31); c.lineTo(X + 8 + d * 27, Y + 70); fill(c, null, GOLD_L, 3);
      c.beginPath(); c.moveTo(X + 8 + d * 42, Y + 34); c.lineTo(X + 8 + d * 66, Y + 24); fill(c, null, '#fff3c0', 4);
      c.restore();
    }
    c.restore();
    const on = snap(seg(k, 0.55, 1));
    if (on <= 0) return;
    c.save(); c.translate(X + 12, Y + 53); c.scale(on * 0.86, on * 0.86);
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 44), p = 0.55 + Math.sin(CP.time * 5) * 0.12;
    g.addColorStop(0, `rgba(255,250,190,${p})`); g.addColorStop(1, 'rgba(255,240,150,0)');
    c.beginPath(); c.arc(0, 0, 44, 0, TAU); fill(c, g);
    c.rotate(CP.time * 0.8); c.beginPath();
    for (let i = 0; i < 16; i++) { const r = i % 2 ? 12 : 19, a = i * TAU / 16; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); fill(c, '#ff8a4a', '#a94f2a', 3.5);
    c.beginPath(); c.arc(0, 0, 8.5, 0, TAU); fill(c, '#fffbd6');
    c.restore();
  }

  // 额前的叶芽头冠
  function crest(c, k) {
    const e = snap(k);
    if (e <= 0) return;
    c.save(); c.translate(X + 8, Y - 34); c.scale(e, e);
    for (const [a, len] of [[-2.35, 36], [-0.8, 36], [-Math.PI / 2, 27]]) {
      c.save(); c.rotate(a); leafPath(c, len, 11); fill(c, LEAF, LEAF_L, 4); c.restore();
    }
    c.beginPath(); c.moveTo(-32, -3); c.quadraticCurveTo(0, -13, 32, -3); c.lineTo(25, 7); c.quadraticCurveTo(0, 0, -25, 7); c.closePath(); fill(c, GOLD, GOLD_L, 4);
    c.beginPath(); c.arc(0, -3, 6.5, 0, TAU); fill(c, '#ff8a4a', '#a94f2a', 3);
    c.restore();
  }

  // 第二层向日葵大桨叶，与原桨叶反向旋转
  function rotor(c, k, front, hat) {
    const e = snap(k);
    if (e <= 0) return;
    c.save(); c.translate(X, Y - RY - 15 - (hat ? 20 : 0) - 3 * e);
    if (!front) {
      c.beginPath(); c.ellipse(0, 0, 146 * e, 40 * e, 0, 0, TAU); fill(c, 'rgba(255,236,150,.3)');
    }
    for (let i = 0; i < 8; i++) {
      const a = -CP.time * 10 + i * TAU / 8;
      if ((Math.sin(a) > 0) !== front) continue;
      c.save(); c.transform(Math.cos(a), Math.sin(a) * 0.27, -Math.sin(a), Math.cos(a) * 0.27, 0, 0); c.scale(e, e);
      c.beginPath(); c.moveTo(30, -7); c.quadraticCurveTo(92, -31, 142, 0); c.quadraticCurveTo(92, 31, 30, 7); c.closePath();
      fill(c, grad(c, 30, 0, 142, 0, '#ff9f3a', '#ffe15a'), GOLD_L, 5);
      c.restore();
    }
    if (front) { c.beginPath(); c.arc(0, -4, 14 * e, 0, TAU); fill(c, '#8a5a2c', '#5a3716', 4); c.beginPath(); c.arc(-3, -7, 4 * e, 0, TAU); fill(c, '#d99a4a'); }
    c.restore();
  }

  // k：0 普通直升机 → 1 完整飞甲；power：喷射强度
  function superTuantuan(ctx, x, y, s, o) {
    const k = clamp(o.k), power = o.power || 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.tilt || 0);
    ctx.lineJoin = ctx.lineCap = 'round';
    if (k > 0) {
      const g = ctx.createRadialGradient(X, Y, 30, X, Y, 190);
      g.addColorStop(0, `rgba(255,244,170,${0.6 * k})`); g.addColorStop(1, 'rgba(255,244,170,0)');
      ctx.beginPath(); ctx.arc(X, Y, 190, 0, TAU); fill(ctx, g);
    }
    rotor(ctx, seg(k, 0.7, 1), false, o.hat);
    wing(ctx, seg(k, 0.12, 0.5), X - 18, Y - 26, 0.62, 1.22, true);
    jet(ctx, seg(k, 0.34, 0.56), X - 66, Y + 46, power * 0.85);
    CP.art.tuantuan(ctx, 0, 0, 1, { mode: 'heli', petal: o.petal, hat: o.hat, happy: o.happy, look: o.look });
    chest(ctx, seg(k, 0.46, 0.76));
    wing(ctx, seg(k, 0.2, 0.58), X - 56, Y + 14, 0.2, 1.22, false);
    jet(ctx, seg(k, 0.4, 0.62), X - 46, Y + 72, power);
    crest(ctx, seg(k, 0.62, 0.84));
    rotor(ctx, seg(k, 0.7, 1), true, o.hat);
    ctx.restore();
  }

  // 道具：太阳种子
  function sunSeed(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = ctx.lineCap = 'round';
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 105);
    g.addColorStop(0, 'rgba(255,246,160,.95)'); g.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.beginPath(); ctx.arc(0, 0, 105, 0, TAU); fill(ctx, g);
    for (let i = 0; i < 10; i++) {
      ctx.save(); ctx.rotate(CP.time * 0.9 + i * TAU / 10); ctx.translate(38, 0);
      leafPath(ctx, 30 + Math.sin(CP.time * 4 + i) * 3, 11); fill(ctx, i % 2 ? '#ffd84d' : '#ffab3d', GOLD_L, 3.5); ctx.restore();
    }
    ctx.rotate(Math.sin(CP.time * 3) * 0.12);
    ctx.beginPath(); ctx.moveTo(0, -46); ctx.bezierCurveTo(44, -14, 36, 40, 0, 42); ctx.bezierCurveTo(-36, 40, -44, -14, 0, -46); ctx.closePath();
    fill(ctx, grad(ctx, 0, -46, 0, 42, '#fff2b0', '#ff9f3a'), GOLD_L, 5);
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.arc(d * 11, 4, 4.5, 0, TAU); fill(ctx, '#5a3716');
      ctx.beginPath(); ctx.arc(d * 19, 14, 5, 0, TAU); fill(ctx, '#ff7f5c88');
    }
    ctx.beginPath(); ctx.arc(0, 12, 6, 0.2, Math.PI - 0.2); fill(ctx, null, '#5a3716', 3.5);
    ctx.restore();
  }

  // 花环：分前后两半画，团团从中间穿过
  function hoop(ctx, x, y, s, front, lit) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round';
    const a0 = front ? -Math.PI / 2 : Math.PI / 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 42, 118, 0, a0, a0 + Math.PI); fill(ctx, null, LEAF_L, 19);
    ctx.beginPath(); ctx.ellipse(0, 0, 42, 118, 0, a0, a0 + Math.PI); fill(ctx, null, lit ? '#fff1a0' : LEAF, 10);
    for (let i = 0; i < 5; i++) {
      const a = a0 + (i + 0.5) * Math.PI / 5;
      ctx.save(); ctx.translate(Math.cos(a) * 42, Math.sin(a) * 118); ctx.rotate(CP.time * 2 + i);
      for (let j = 0; j < 5; j++) { ctx.rotate(TAU / 5); ctx.beginPath(); ctx.ellipse(9, 0, 8, 5.5, 0, 0, TAU); fill(ctx, lit ? '#fff' : ['#ffcf4a', '#ff9f7a', '#fff6dc'][i % 3], GOLD_L, 2); }
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); fill(ctx, '#ff8a4a'); ctx.restore();
    }
    ctx.restore();
  }

  CP.superArt = { superTuantuan, sunSeed, hoop };
})();
