// 雪糕山 · 滑雪橇：带着小企鹅滑下山，左右拖动，去接小鱼、穿彩旗门。撞到雪人也只是“噗”地撒一身雪
(function () {
  'use strict';
  const CP = window.CP, { play, say, at, blob, rr, face, pilot, hop, clamp, sfx, burst, INK, TAU } = CP.kit;
  const R = (...a) => say('hoist', ...a);
  play('hoist', 'sled', {
    tall: true,
    lines: {
      'sled.hello': R('坐稳啦，滑雪橇下山咯！左右拖一拖，去接小鱼！', '宝宝们想滑下山！小队长，你来掌舵！'),
      'sled.hint': R('按住雪橇，左右拖一拖！', '小鱼在那边，滑过去！'),
      'sled.gate': R('呼——穿过彩旗门啦！', '哇，飞起来啦！'),
      'sled.snow': R('噗！变成小雪人啦，哈哈！', '哎哟，是软软的雪！'),
      'sled.end': R('到山脚啦！小鱼够大家吃咯！', '滑得真好，再滑一百次都行！')
    }
  }, g => {
    const LEN = 34, Y = at(530, 950), L = at(250, 95), Rr = at(1030, 625), V = [300, 340, 380][g.level], lane = i => L + (Rr - L) * (i + 0.5) / 5;
    const sled = { x: CP.W / 2, tx: CP.W / 2, a: 0, puff: 0, jump: 0 }, items = [], poof = [];
    let run = 0, slow = 0, wait = 0.8, fish = 0, wave = 0, talk = 4, lanes = 2, home = 0, still = 0;
    function spawn() { // 一串小鱼、一道门、几个雪人，轮着来
      const top = CP.frame().t - 100, kind = ['fish', 'fish', 'gate', 'fish', 'snow'][wave++ % 5];
      lanes = clamp(lanes + CP.util.pick([-2, -1, 1, 2]), 0, 4);
      if (still > 5) lanes = clamp(Math.round((sled.x - L) / (Rr - L) * 5 - 0.5), 0, 4); // 一直没动，就把小鱼送到面前
      if (kind === 'gate') { items.push({ k: 'gate', x: clamp(lane(lanes), L + 100, Rr - 100), y: top }); return; }
      for (let i = 0; i < 4; i++) items.push({ k: 'fish', x: clamp(lane(lanes) + Math.sin(i * 0.9 + wave) * 46, L + 30, Rr - 30), y: top - i * 92, col: wave % 3 });
      if (kind === 'snow') for (const d of g.level ? [2, -2] : [3]) items.push({ k: 'snow', x: lane((lanes + d + 5) % 5), y: top - 130 });
    }
    return {
      hello: 'sled.hello', hint: () => 'sled.hint', busy: () => run > LEN - 3,
      down(x) { sled.tx = clamp(x, L, Rr); still = 0; }, move(x) { sled.tx = clamp(x, L, Rr); still = 0; }, up() {},
      tick(dt) {
        const end = run >= LEN, v = end ? 0 : V * (slow > 0 ? 0.35 : 1) * clamp(run * 1.5 + 0.2, 0, 1) * clamp((LEN - run) / 1.5 + 0.15, 0, 1);
        home += v * dt; still += dt; talk -= dt; slow = Math.max(0, slow - dt); sled.puff = Math.max(0, sled.puff - dt); sled.jump = Math.max(0, sled.jump - dt); if (!end) run += dt * (slow > 0 ? 0.5 : 1);
        const x0 = sled.x; sled.x += (sled.tx - sled.x) * (1 - Math.exp(-dt * 6)); sled.a += (clamp((sled.x - x0) / Math.max(dt, 0.001) / 1300, -0.4, 0.4) - sled.a) * Math.min(1, dt * 8);
        if (!end && run < LEN - 5 && (wait -= dt) <= 0) { wait = 1.75; spawn(); }
        for (const o of items) {
          o.y += v * dt; const dx = Math.abs(o.x - sled.x), dy = Math.abs(o.y - Y);
          if (o.k === 'fish' && dx < 88 && dy < 66) { o.dead = true; fish++; CP.audio.note((fish - 1) % 8); burst(o.x, o.y, '#ffd84d', 8); }
          else if (o.k === 'gate' && !o.hit && o.y > Y - 10) { o.hit = 1; if (dx < 105) { o.ok = true; fish += 2; sled.jump = 0.7; sfx('star'); burst(sled.x, Y - 60, '#7fe3dc', 18); if (talk <= 0) { talk = 5; g.say('sled.gate'); } } }
          else if (o.k === 'snow' && !o.hit && !sled.jump && dx < 78 && dy < 54) { o.hit = 1; slow = 0.7; sled.puff = 1.4; sfx('pop'); sfx('bump'); burst(o.x, o.y, '#ffffff', 26); g.miss(); if (talk <= 0) { talk = 5; g.say('sled.snow'); } }
        }
        for (let i = items.length; i--;) if (items[i].dead || items[i].y > CP.frame().b + 160) items.splice(i, 1);
        if (v > 60) poof.push({ x: sled.x + CP.util.rand(-46, 46), y: Y + 52, t: 0 }); for (const q of poof) { q.t += dt; q.y -= 0; } while (poof.length > 26) poof.shift();
        if (end && !g.over) g.finish('sled.end');
      },
      draw(ctx) {
        const f = CP.frame(), t = g.t; ctx.fillStyle = '#eaf6fd'; CP.flood(ctx); ctx.lineCap = 'round';
        ctx.fillStyle = '#d3ebf8'; for (const [a, b] of [[f.l, L - 70], [Rr + 70, f.r]]) ctx.fillRect(a, f.t, b - a, f.h);
        for (let i = -1; i < f.h / 170 + 2; i++) { // 两边的雪坡和小松树
          const y = f.t + i * 170 + home % 340;
          for (const s of [-1, 1]) { const x = s < 0 ? L - 74 : Rr + 74; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, y, 40, 92, 0, 0, TAU); ctx.fill();
            if ((i + (s > 0 ? 1 : 0)) % 2 === 0) { const X = x + s * at(66, 26); rr(ctx, X - 8, y, 16, 34, 5); blob(ctx, '#a9744f', 4); for (const [w, h] of [[44, 0], [34, -30], [22, -58]]) { ctx.beginPath(); ctx.moveTo(X - w, y + 8 + h); ctx.quadraticCurveTo(X, y + 18 + h, X + w, y + 8 + h); ctx.lineTo(X, y - 40 + h); ctx.closePath(); blob(ctx, '#7cc7a4', 5); } } }
        }
        ctx.strokeStyle = '#cfe6f3'; ctx.lineWidth = 7; for (let i = 0; i < 12; i++) { const y = f.t + (i * 131 + home) % f.h, x = L + (i * 337) % (Rr - L); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 24, y + 10, x + 48, y); ctx.stroke(); }
        const goal = LEN - run; if (goal < 3 || g.over) { // 山脚的小冰屋
          const y = at(330, 640) - Math.max(0, goal) * 170; ctx.beginPath(); ctx.arc(CP.W / 2, y, 130, Math.PI, 0); ctx.closePath(); blob(ctx, '#ffffff', 6); ctx.strokeStyle = '#bfe0ef'; ctx.lineWidth = 6; for (const r of [45, 88]) { ctx.beginPath(); ctx.arc(CP.W / 2, y, r + 20, Math.PI, 0); ctx.stroke(); } ctx.beginPath(); ctx.arc(CP.W / 2, y, 46, Math.PI, 0); ctx.closePath(); blob(ctx, '#5b86a8', 5); CP.art.resident(ctx, 'hoist', CP.W / 2 + 190, y + 20 - (g.over ? hop(t) : 0), 0.8, { happy: true, wave: true });
        }
        pilot(ctx, at(118, sled.x), at(210, 230) + Math.sin(t * 2.4) * 8, 0.62, { mode: 'heli', happy: true, tilt: sled.a * 0.5 });
        for (const o of items) {
          if (o.k === 'fish') { ctx.save(); ctx.translate(o.x, o.y + Math.sin(t * 5 + o.y / 60) * 4); ctx.rotate(-0.25); ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-44, -20); ctx.lineTo(-44, 20); ctx.closePath(); const c = ['#ff9f6e', '#6cc5ea', '#ffd25e'][o.col]; blob(ctx, c, 5); ctx.beginPath(); ctx.ellipse(6, 0, 32, 21, 0, 0, TAU); blob(ctx, c, 5); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(19, -5, 4, 0, TAU); ctx.fill(); ctx.restore(); }
          else if (o.k === 'snow' && !o.hit) { ctx.beginPath(); ctx.arc(o.x, o.y + 16, 40, 0, TAU); blob(ctx, '#fff', 5); ctx.beginPath(); ctx.arc(o.x, o.y - 36, 28, 0, TAU); blob(ctx, '#fff', 5); face(ctx, o.x, o.y - 38, 0.62, true); rr(ctx, o.x - 25, o.y - 16, 50, 13, 6); blob(ctx, '#ff8f7a', 4); }
          else if (o.k === 'gate') for (const s of [-1, 1]) { ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(o.x + s * 112, o.y + 30); ctx.lineTo(o.x + s * 112, o.y - 92); ctx.stroke(); ctx.strokeStyle = o.ok ? '#ffd84d' : '#ff8a5c'; ctx.lineWidth = 6; ctx.stroke(); ctx.beginPath(); ctx.moveTo(o.x + s * 112, o.y - 92); ctx.lineTo(o.x + s * 112 - s * 50, o.y - 72 + Math.sin(t * 6) * 5); ctx.lineTo(o.x + s * 112, o.y - 50); ctx.closePath(); blob(ctx, s < 0 ? '#6cc5ea' : '#ffcf5a', 5); }
        }
        for (const q of poof) if (q.t < 0.6) { ctx.globalAlpha = 0.8 * (1 - q.t / 0.6); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y - q.t * 40, 9 + q.t * 22, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
        const J = Math.sin(sled.jump / 0.7 * Math.PI) * 70; ctx.fillStyle = 'rgba(60,110,150,.2)'; ctx.beginPath(); ctx.ellipse(sled.x, Y + 56, 92, 16, 0, 0, TAU); ctx.fill();
        ctx.save(); ctx.translate(sled.x, Y - J); ctx.rotate(sled.a);
        ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(-88, 46); ctx.lineTo(72, 46); ctx.quadraticCurveTo(104, 44, 100, 16); ctx.stroke(); ctx.strokeStyle = '#c98f5f'; ctx.lineWidth = 7; ctx.stroke();
        for (let i = 0; i < 3; i++) CP.art.chick(ctx, -46 + i * 46, 0 - Math.abs(Math.sin(t * 6 + i)) * 7, 0.8, { happy: true, wave: sled.jump > 0 });
        rr(ctx, -84, 8, 168, 32, 14); blob(ctx, '#ff8a5c', 6); ctx.fillStyle = '#ffe9b0'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-58 + i * 29, 24, 5, 0, TAU); ctx.fill(); }
        if (sled.puff > 0) { ctx.globalAlpha = clamp(sled.puff, 0, 1); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-46 + i * 46, -52, 21, 12, 0, 0, TAU); blob(ctx, '#fff', 4); } ctx.globalAlpha = 1; }
        ctx.restore();
        ctx.save(); ctx.translate(58, 60); ctx.scale(0.8, 0.8); ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-36, -17); ctx.lineTo(-36, 17); ctx.closePath(); blob(ctx, '#ff9f6e', 5); ctx.beginPath(); ctx.ellipse(6, 0, 28, 18, 0, 0, TAU); blob(ctx, '#ff9f6e', 5); ctx.restore();
        ctx.font = '900 46px ' + CP.kit.FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.strokeText(fish, 96, 64); ctx.fillStyle = INK; ctx.fillText(fish, 96, 64);
        const bw = at(420, 300), bx = CP.W / 2 - bw / 2 + at(0, 20); ctx.lineCap = 'round'; ctx.lineWidth = 18; ctx.strokeStyle = '#bcdcec'; ctx.beginPath(); ctx.moveTo(bx, 60); ctx.lineTo(bx + bw, 60); ctx.stroke(); ctx.strokeStyle = '#ffb13b'; ctx.beginPath(); ctx.moveTo(bx, 60); ctx.lineTo(bx + bw * clamp(run / LEN, 0, 1), 60); ctx.stroke();
      },
      hand(ctx, p) { CP.art.hand(ctx, sled.x + Math.sin(p * 2.5) * 130, Y + 40, { press: true }); }
    };
  });
})();
