// 五个小游戏：rain / hoist / stars / shells / bridge
// 约定：没有失败；所有推进都由 update(dt) 计时，不依赖语音是否播完。
(function () {
  'use strict';
  const CP = window.CP = window.CP || {};
  CP.minigames = CP.minigames || {};

  const TAU = Math.PI * 2;
  const INK = '#5b4a42';
  const NUM = ['零', '一', '二', '三', '四', '五'];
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

  function tuantuan(ctx, x, y, s, o) {
    const petal = CP.save && CP.save.petal;
    CP.art.tuantuan(ctx, x, y, s, petal ? Object.assign({ petal }, o) : o);
  }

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

  // ---------- 公共外壳：语音、单指过滤、闲置提示、完成一次 ----------
  // setup(g) 返回 { hello 或 start(), hint(), busy?(), tick(dt), draw(ctx), down, move, up, hand(ctx,p) }
  function define(id, setup) {
    CP.minigames[id] = {
      create(api) {
        let held = false, lx = 640, ly = 360, ax = 0, ay = 0;
        let idle = 0, nextTalk = 9, over = false, overT = 0, sent = false, started = false;
        const wake = () => { idle = 0; nextTalk = 9; };
        const g = {
          t: 0,
          get over() { return over; },
          get held() { return held; },
          wake,
          // 返回的 Promise 只作参考，永远不会 reject
          say(text) {
            try { return Promise.resolve(api.say(text)).catch(() => {}); }
            catch (e) { return Promise.resolve(); }
          },
          finish(text) {
            if (over) return;
            over = true; overT = 0;
            sfx('win'); CP.fx.confetti(); g.say(text);
          }
        };
        const game = setup(g);
        const fix = (x, y) => {
          if (Number.isFinite(x) && Number.isFinite(y)) { lx = x; ly = y; }
        };
        return {
          update(dt) {
            dt = clamp(dt || 0, 0, 0.05);
            if (!started) { started = true; if (game.start) game.start(); else g.say(game.hello); }
            g.t += dt;
            game.tick(dt);
            if (over) {
              overT += dt;
              if (overT >= 1.6 && !sent) { sent = true; api.done(); }
              return;
            }
            if (game.busy && game.busy()) { wake(); return; }
            idle += dt;
            if (idle >= nextTalk) { nextTalk += 11; g.say(game.hint()); }
          },
          draw(ctx) {
            ctx.save();
            game.draw(ctx);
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

  // ==================== 1. 萝卜岛：小雨云浇水 ====================
  define('rain', g => {
    const NEED = 4; // 每棵要淋几秒
    const carrots = [0, 1, 2, 3, 4].map(i => ({ x: 125 + i * 205, y: 575, w: 0, step: 0, pop: 0 }));
    const cloud = { x: 1085, y: 200, tx: 1085, ty: 200 }; // 开局停在萝卜旁边
    const drops = [];
    const cheers = ['咕嘟咕嘟，长大啦！', '哇，胖胖的萝卜！', '好甜的萝卜呀！', '还差一棵哦！'];
    let dropT = 0, splashT = 0, count = 0, raining = false; // 第一次触摸后才下雨

    const aim = (x, y) => { raining = true; cloud.tx = clamp(x, 90, 1180); cloud.ty = clamp(y, 170, 340); };
    const target = () => {
      let best = null, bd = 118;
      for (const c of carrots) {
        const d = Math.abs(c.x - cloud.x);
        if (c.w < NEED && d < bd) { bd = d; best = c; }
      }
      return best;
    };
    const nextDry = () => carrots.filter(c => c.w < NEED)
      .sort((a, b) => Math.abs(a.x - cloud.x) - Math.abs(b.x - cloud.x))[0];

    function drawCarrot(ctx, c) {
      const k = c.w / NEED, s = 0.62 + 0.5 * k + Math.sin(c.pop * 14) * c.pop * 0.18;
      const up = 12 + 48 * k, droop = 1 - k;
      const y = c.y - (g.over ? hop(g.t + c.x) : 0);
      ctx.save(); ctx.translate(c.x, y);
      // 叶子：蔫的时候往两边垂
      ctx.save(); ctx.translate(0, -up * s - 28 * s); ctx.scale(s, s);
      for (const a of [-1, 0, 1]) {
        ctx.save();
        ctx.rotate(a * (0.45 + droop * 1.15) + (a ? 0 : droop * 0.9) + Math.sin(g.t * 2 + c.x) * 0.05);
        ctx.beginPath(); ctx.moveTo(0, 4);
        ctx.bezierCurveTo(-24, -26, -18, -66, 0, -78);
        ctx.bezierCurveTo(18, -66, 24, -26, 0, 4);
        blob(ctx, droop > 0.5 ? '#b9bf6a' : '#6cc26a');
        ctx.restore();
      }
      ctx.restore();
      // 身体：下半截埋在土里
      ctx.save();
      ctx.beginPath(); ctx.rect(-130, -300, 260, 312); ctx.clip();
      ctx.translate(0, -up * s); ctx.scale(s * (1 + 0.15 * k), s);
      ctx.beginPath(); ctx.moveTo(-50, 0);
      ctx.bezierCurveTo(-52, -44, 52, -44, 50, 0);
      ctx.bezierCurveTo(46, 60, 14, 110, 0, 120);
      ctx.bezierCurveTo(-14, 110, -46, 60, -50, 0); ctx.closePath();
      blob(ctx, droop > 0.5 ? '#eab07a' : '#ff9a45');
      face(ctx, 0, 2, 0.95, k >= 1);
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(0, 14, 74, 17, 0, 0, TAU); blob(ctx, '#a9744f', 5);
      ctx.restore();
    }

    return {
      hello: '萝卜口渴啦！拖着小雨云，给它们喝水吧。',
      hint: () => '把小雨云拖到蔫蔫的萝卜上面，下雨啦！',
      down: aim, move: aim,
      tick(dt) {
        const f = 1 - Math.exp(-dt * 9);
        cloud.x += (cloud.tx - cloud.x) * f;
        cloud.y += (cloud.ty - cloud.y) * f;
        for (const c of carrots) c.pop = Math.max(0, c.pop - dt * 1.6);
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
          if (d.y > 580) drops.splice(i, 1);
        }
        const c = raining && !g.over ? target() : null;
        splashT -= dt;
        if (!c) return;
        g.wake(); // 正在浇水就不催
        if (splashT <= 0) { splashT = 0.8; sfx('splash'); }
        c.w = Math.min(NEED, c.w + dt);
        const step = Math.floor(c.w / NEED * 3 + 1e-6);
        if (step > c.step) {
          c.step = step; c.pop = 1; sfx('grow');
          if (step >= 3) {
            c.w = NEED; count++;
            sfx('good'); burst(c.x, c.y - 90, '#ffb13b', 18);
            if (count === 5) g.finish('萝卜全都喝饱啦！谢谢你！');
            else g.say(cheers[count - 1]);
          }
        }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'rain');
        CP.art.resident(ctx, 'rain', 1160, 660 - (g.over ? hop(g.t) : 0), 0.95, { happy: count > 0, wave: g.over });
        carrots.forEach(c => drawCarrot(ctx, c));
        ctx.save(); ctx.strokeStyle = '#6fbfee'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath();
        for (const d of drops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y + 15); }
        ctx.stroke(); ctx.restore();
        CP.art.cloud(ctx, cloud.x, cloud.y + Math.sin(g.t * 2) * 5, 1.25, { face: true });
        dots(ctx, count, 5, '#ff9a45');
      },
      hand(ctx, p) {
        const c = nextDry();
        if (c) handDrag(ctx, { x: cloud.x, y: cloud.y + 20 }, { x: c.x, y: 290 }, p);
      }
    };
  });

  // ==================== 2. 雪糕山：吊篮救小企鹅 ====================
  define('hoist', g => {
    const FLY_Y = 185, PIVOT = 62, REST = 62;     // 飞行高度、绳子挂点、收起时绳长
    const ICE_Y = 610, DECK_Y = 440, DECK_X = 240; // 冰面企鹅中心、平台面、投放点
    const heli = { x: 640, vx: 0, tx: 640 };
    const rope = { len: REST, a: 0.12, va: 0 };
    const chicks = [500, 670, 840, 1010].map((x, i) => ({
      x: x + CP.util.rand(-14, 14), y: ICE_Y, st: 'ice', slot: i, seed: i * 1.7
    }));
    // free 空篮飞 / lower 放下 / hopin 跳进 / raise 收绳 / carry 载着飞 / deliver 放到平台 / hopout 跳出
    let st = 'free', want = false, tm = 0, rider = null, home = 0, misses = 0, talkCd = 0, from = null;
    const counts = ['一只回家啦！', '两只回家啦！', '三只啦，还有一只！'];

    const loaded = () => !!rider;
    const flying = () => st === 'free' || st === 'carry';
    const tip = () => {
      const py = FLY_Y + PIVOT;
      return { x: heli.x + Math.sin(rope.a) * rope.len, y: py + Math.cos(rope.a) * rope.len };
    };
    const nearestChick = x => chicks.filter(c => c.st === 'ice')
      .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    const aim = x => { heli.tx = clamp(x, 130, 1050); };
    const softSay = t => { if (talkCd <= 0) { talkCd = 3.5; g.say(t); } };

    // 松手：决定放到哪里；离目标够近就自动对准
    function release(x) {
      if (!flying()) return;
      aim(x);
      if (loaded()) {
        if (heli.tx < 430) { heli.tx = DECK_X; want = true; }
        else { rope.va += 1.2; sfx('oops'); softSay('坐稳啦！飞到有小旗子的雪台吧。'); }
        return;
      }
      const c = nearestChick(x);
      if (c && Math.abs(c.x - heli.tx) < 125 + misses * 60) heli.tx = c.x; // 多试几次就更容易对准
      want = true;
    }

    function step(dt) {
      const depth = y => y - (FLY_Y + PIVOT);
      tm += dt;
      if (flying()) {
        if (want && Math.abs(heli.x - heli.tx) < 6 && Math.abs(heli.vx) < 60) {
          want = false; tm = 0; sfx('hoist');
          st = loaded() ? 'deliver' : 'lower';
        }
      } else if (st === 'lower') {
        rope.len = Math.min(depth(ICE_Y - 22), rope.len + 400 * dt);
        if (rope.len >= depth(ICE_Y - 22) && tm > 0.3) {
          const c = nearestChick(heli.x);
          tm = 0;
          if (c && Math.abs(c.x - heli.x) < 70) {
            rider = c; c.st = 'hop'; from = { x: c.x, y: c.y }; st = 'hopin'; misses = 0; sfx('pop');
          } else {
            misses++; st = 'raise'; sfx('oops'); softSay('差一点点！找找小企鹅在哪里？');
          }
        }
      } else if (st === 'hopin') {
        const k = clamp(tm / 0.5, 0, 1), b = tip();
        rider.x = from.x + (b.x - from.x) * k;
        rider.y = from.y + (b.y + 6 - from.y) * k - Math.sin(k * Math.PI) * 70;
        if (k >= 1) {
          rider.st = 'ride'; st = 'raise'; tm = 0; rope.va += 0.5;
          sfx('hoist'); burst(b.x, b.y, '#fff', 10);
          softSay('坐好啦！送它去雪台。');
        }
      } else if (st === 'raise') {
        rope.len = Math.max(REST, rope.len - (loaded() ? 320 : 460) * dt);
        if (rope.len <= REST) st = loaded() ? 'carry' : 'free';
      } else if (st === 'deliver') {
        rope.len = Math.min(depth(DECK_Y - 56), rope.len + 260 * dt);
        if (rope.len >= depth(DECK_Y - 56) && tm > 0.4) {
          st = 'hopout'; tm = 0; from = { x: rider.x, y: rider.y }; rider.st = 'hop'; sfx('drop');
        }
      } else if (st === 'hopout') {
        const k = clamp(tm / 0.55, 0, 1), sx = 145 + home * 62;
        rider.x = from.x + (sx - from.x) * k;
        rider.y = from.y + (DECK_Y - 38 - from.y) * k - Math.sin(k * Math.PI) * 60;
        if (k >= 1) {
          rider.st = 'home'; rider = null; home++; st = 'raise'; tm = 0;
          sfx('good'); burst(sx, DECK_Y - 40, '#ffd86b', 18);
          if (home === 4) g.finish('小企鹅全都回家啦！团团谢谢你！');
          else { talkCd = 2; g.say(counts[home - 1]); }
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
      ctx.save();
      ctx.beginPath(); ctx.moveTo(-10, DECK_Y); ctx.lineTo(372, DECK_Y);
      ctx.quadraticCurveTo(404, DECK_Y + 16, 372, DECK_Y + 52);
      ctx.quadraticCurveTo(340, 600, 362, 730); ctx.lineTo(-10, 730); ctx.closePath();
      blob(ctx, '#bfe3f5', 6);
      ctx.beginPath(); ctx.moveTo(-10, DECK_Y - 6); ctx.lineTo(374, DECK_Y - 6);
      ctx.quadraticCurveTo(410, DECK_Y + 30, 350, DECK_Y + 32);
      ctx.quadraticCurveTo(310, DECK_Y + 62, 262, DECK_Y + 32);
      ctx.quadraticCurveTo(200, DECK_Y + 68, 150, DECK_Y + 32);
      ctx.quadraticCurveTo(80, DECK_Y + 60, -10, DECK_Y + 34); ctx.closePath();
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

    return {
      hello: '小企鹅滑下来啦！带着团团飞过去，松开手，放下小篮子。',
      hint: () => loaded() ? '飞到小旗子那边，松开手！' : '飞到小企鹅头顶，松开手！',
      busy: () => !flying() || want,
      down(x) { if (flying()) { want = false; aim(x); } },
      move(x) { if (flying()) { want = false; aim(x); } },
      up: release,
      tick(dt) {
        talkCd -= dt;
        // 直升机平滑跟手
        const v0 = heli.vx;
        const goal = flying() ? clamp((heli.tx - heli.x) * 6, -760, 760) : 0;
        heli.vx += (goal - heli.vx) * (1 - Math.exp(-dt * 12));
        heli.x += heli.vx * dt;
        // 单摆：机身加速度带动吊篮轻轻摆
        const acc = clamp((heli.vx - v0) / Math.max(dt, 1e-3), -2200, 2200);
        const busy = !flying();
        rope.va += (-26 * Math.sin(rope.a) - acc * 0.0042 - rope.va * (busy ? 5 : 2.2)) * dt;
        rope.va += Math.sin(g.t * 1.9) * 0.25 * dt;
        rope.a = clamp(rope.a + rope.va * dt, -0.42, 0.42);
        step(dt);
        if (rider && rider.st === 'ride') { const b = tip(); rider.x = b.x; rider.y = b.y + 6; }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'hoist');
        platform(ctx);
        CP.art.resident(ctx, 'hoist', 66, DECK_Y + 6 - (g.over ? hop(g.t) : 0), 0.8, { happy: home > 0, wave: loaded() || g.over });
        // 目标提示圈
        const c0 = !loaded() && st === 'free' ? nearestChick(heli.x) : null;
        for (const c of chicks) {
          if (c.st === 'ride' || c.st === 'hop') continue;
          if (c.st === 'ice') {
            ctx.save(); ctx.beginPath(); ctx.ellipse(c.x, c.y + 40, 66, 17, 0, 0, TAU);
            blob(ctx, c === c0 && Math.abs(c.x - heli.x) < 125 ? '#fff0a8' : '#dff4ff', 4); ctx.restore();
          }
          const j = c.st === 'home' ? (g.over ? hop(g.t + c.seed) : 0) : Math.max(0, Math.sin(g.t * 3 + c.seed)) * 10;
          CP.art.chick(ctx, c.x, c.y - j, c.st === 'home' ? 0.85 : 1, { happy: c.st === 'home', wave: c.st === 'ice' });
        }
        const b = tip();
        ctx.save(); ctx.strokeStyle = '#8a6a4f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(heli.x, FLY_Y + PIVOT - 14);
        ctx.quadraticCurveTo(heli.x, (FLY_Y + PIVOT + b.y) / 2, b.x, b.y - 32); ctx.stroke(); ctx.restore();
        basket(ctx, b, false);
        if (rider) CP.art.chick(ctx, rider.x, rider.y, 0.95, { happy: true });
        basket(ctx, b, true);
        tuantuan(ctx, heli.x, FLY_Y + Math.sin(g.t * 2.4) * 4, 0.9, {
          mode: 'heli', tilt: clamp(heli.vx / 760, -1, 1) * 0.2,
          happy: loaded() || g.over, look: { x: 0, y: flying() ? 0.3 : 1 }
        });
        dots(ctx, home, 4, '#ffb13b');
      },
      hand(ctx, p) {
        const c = nearestChick(heli.x);
        const x = loaded() ? DECK_X : c ? c.x : 640;
        if (Math.abs(x - heli.x) > 60 && !g.held) handDrag(ctx, { x: heli.x, y: 260 }, { x, y: 330 }, p);
        else handTap(ctx, x, 330, p);
      }
    };
  });

  // ==================== 3. 星星岛：按数字点亮星星 ====================
  define('stars', g => {
    const PATTERNS = {
      house: { name: '小房子', color: '#ff9f6b', pts: [[440, 540], [440, 310], [640, 150], [840, 310], [840, 540]] },
      boat: { name: '小帆船', color: '#6cc5ea', pts: [[640, 140], [860, 390], [770, 555], [510, 555], [420, 390]] },
      cone: { name: '冰淇淋', color: '#ffc069', pts: [[640, 570], [455, 360], [525, 165], [755, 165], [825, 360]] }
    };
    const rounds = CP.util.shuffle(Object.keys(PATTERNS)).slice(0, 2); // 连两幅不同的图
    let r = 0, pat, stars, lit, show = 0, line = 1, wrongs = 0;

    function load() {
      pat = PATTERNS[rounds[r]]; lit = 0; show = 0; line = 1; wrongs = 0;
      stars = pat.pts.map((p, i) => ({ x: p[0], y: p[1], n: i + 1, wob: 0, pop: 0 }));
    }
    load();

    function light(s) {
      lit++; line = 0; s.pop = 1; wrongs = 0;
      sfx('star'); burst(s.x, s.y, '#ffe27a', 16);
      if (lit < 5) { g.say(NUM[lit] + '！'); return; }
      show = 0.001; sfx('good');
      g.say('五！哇，是' + pat.name + '！');
    }
    const hit = (x, y) => near(stars, x, y, 100);

    // 连完后的图画
    function picture(ctx, k) {
      const P = pat.pts;
      ctx.save(); ctx.globalAlpha = k;
      ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
      const id = rounds[r];
      if (id === 'house') {
        blob(ctx, '#ffe9c2', 6);
        ctx.beginPath(); ctx.moveTo(440, 310); ctx.lineTo(640, 150); ctx.lineTo(840, 310); ctx.closePath(); blob(ctx, pat.color, 6);
        rr(ctx, 590, 430, 100, 110, 30); blob(ctx, '#7cc9a5', 6);
        for (const x of [480, 730]) { rr(ctx, x, 370, 70, 70, 14); blob(ctx, '#bfe8ff', 6); }
      } else if (id === 'boat') {
        ctx.beginPath(); ctx.moveTo(640, 140); ctx.lineTo(640, 390); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(654, 170); ctx.lineTo(830, 370); ctx.lineTo(654, 370); ctx.closePath(); blob(ctx, '#fff3d6', 6);
        ctx.beginPath(); ctx.moveTo(626, 190); ctx.lineTo(470, 370); ctx.lineTo(626, 370); ctx.closePath(); blob(ctx, '#ffd37a', 6);
        ctx.beginPath(); ctx.moveTo(420, 390); ctx.lineTo(860, 390); ctx.lineTo(770, 555); ctx.lineTo(510, 555); ctx.closePath(); blob(ctx, pat.color, 6);
      } else {
        ctx.beginPath(); ctx.moveTo(455, 360); ctx.lineTo(825, 360); ctx.lineTo(640, 570); ctx.closePath(); blob(ctx, pat.color, 6);
        ctx.beginPath(); ctx.moveTo(455, 360); ctx.bezierCurveTo(430, 220, 500, 160, 640, 160);
        ctx.bezierCurveTo(780, 160, 850, 220, 825, 360);
        for (let i = 0; i < 4; i++) ctx.arc(779 - i * 92.5, 360, 46, 0, Math.PI);
        ctx.closePath(); blob(ctx, '#fff6ea', 6);
      }
      if (id !== 'house') face(ctx, 640, id === 'boat' ? 455 : 275, 1.9, true);
      ctx.restore();
    }

    return {
      hello: '星星睡着啦。从一开始，一颗一颗叫醒它们吧！',
      hint: () => '点一点，数字' + NUM[lit + 1] + '在这里！',
      busy: () => lit >= 5,
      down(x, y) {
        if (lit >= 5) return;
        const s = hit(x, y);
        if (!s || s.n <= lit) { sfx('tap'); return; }
        if (s.n === lit + 1) { light(s); return; }
        s.wob = 1; wrongs++; sfx('oops');
        g.say('找找数字' + NUM[lit + 1] + '，它在闪闪发光哦。');
      },
      move(x, y) { // 滑着连也可以
        if (lit < 1 || lit >= 5) return;
        const s = hit(x, y);
        if (s && s.n === lit + 1 && dist(s.x, s.y, x, y) < 75) light(s);
      },
      tick(dt) {
        line = Math.min(1, line + dt * 3);
        for (const s of stars) { s.wob = Math.max(0, s.wob - dt * 1.6); s.pop = Math.max(0, s.pop - dt * 2); }
        if (!show || g.over) return;
        show += dt;
        if (r === rounds.length - 1) { if (show > 1.8) g.finish('星星全都亮啦！真漂亮！'); }
        else if (show > 4) { r++; load(); sfx('whoosh'); g.say('还有一幅星星画！从一开始点吧。'); }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'stars');
        CP.art.resident(ctx, 'stars', 1120, 665 - (show ? hop(g.t) : 0), 0.95, { happy: lit > 0, wave: !!show });
        tuantuan(ctx, 160, 520 - (show ? hop(g.t) : 0), 0.85, { mode: 'robot', happy: lit > 0 });
        if (show) picture(ctx, clamp(show * 1.5, 0, 1));
        // 连线
        ctx.save(); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
        for (let i = 1; i < lit + (lit === 5 ? 1 : 0); i++) {
          const a = stars[i - 1], b = stars[i % 5], k = i >= lit - 1 ? line : 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k); ctx.stroke();
        }
        ctx.restore();
        for (const s of stars) {
          const on = s.n <= lit, next = s.n === lit + 1;
          const R = 58 + s.pop * 16 + (next ? Math.sin(g.t * 4) * (wrongs ? 9 : 5) : 0);
          ctx.save(); ctx.translate(s.x + Math.sin(s.wob * 22) * s.wob * 10, s.y);
          if (next) { ctx.fillStyle = 'rgba(255,240,160,.35)'; ctx.beginPath(); ctx.arc(0, 0, R + 20, 0, TAU); ctx.fill(); }
          CP.art.star(ctx, 0, 0, R, { glow: on, color: on ? '#ffd84d' : next ? '#fff0b8' : '#c9d3ea' });
          ctx.font = '900 46px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.strokeText(s.n, 0, 5);
          ctx.fillStyle = INK; ctx.fillText(s.n, 0, 5);
          ctx.restore();
        }
        dots(ctx, r + (show ? 1 : 0), rounds.length, '#ffd84d');
      },
      hand(ctx, p) { const s = stars[lit]; if (s) handTap(ctx, s.x, s.y + 12, p); }
    };
  });

  // ==================== 4. 贝壳湾：跟着贝壳唱歌 ====================
  define('shells', g => {
    const COL = ['#ff8f7a', '#ffcf5a', '#7fd6a4', '#7fb8f2'];
    const shells = COL.map((color, i) => ({ i, color, x: 150 + i * 245, y: 550, on: 0, wob: 0 }));
    const LENS = [2, 3, 4];
    let round = 0, seq = [], pos = 0, wrongs = 0, notes = [];
    let st = 'wait', tm = 0, limit = 8, ready = false, ticket = 0;

    // 等一句话说完再继续；ready 由语音触发，limit 秒兜底
    function talkThen(text, max) {
      const id = ++ticket;
      st = 'wait'; tm = 0; limit = max; ready = false;
      g.say(text).then(() => { if (id === ticket) ready = true; });
    }
    function newSeq() {
      seq = [];
      while (seq.length < LENS[round]) {
        const n = Math.floor(Math.random() * 4);
        if (n !== seq[seq.length - 1]) seq.push(n);
      }
      pos = 0; wrongs = 0;
    }
    function sing(s) {
      s.on = 1; CP.audio.note(s.i);
      notes.push({ x: s.x, y: s.y - 80, c: s.color, t: 0 });
    }
    const again = text => { pos = 0; talkThen(text, 4.5); };
    newSeq();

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
      hint: () => '轮到你啦！点一点发光的贝壳。',
      busy: () => st !== 'input',
      down(x, y) {
        const s = near(shells, x, y, 122);
        if (st !== 'input') { if (s) { s.wob = 0.5; } return; } // 贝壳唱歌时点了也没关系
        if (!s) {
          if (x > 1020 && y > 400) again('好呀，再听一遍。'); // 点螃蟹可以重听
          return;
        }
        if (s.i !== seq[pos]) {
          s.wob = 1; wrongs++; sfx('oops');
          again('没关系，我们再听一遍。');
          return;
        }
        sing(s); pos++;
        if (pos < seq.length) return;
        st = 'win'; tm = 0;
      },
      tick(dt) {
        tm += dt;
        for (const s of shells) { s.on = Math.max(0, s.on - dt * 1.9); s.wob = Math.max(0, s.wob - dt * 1.6); }
        for (const n of notes) n.t += dt;
        notes = notes.filter(n => n.t < 1.4);
        if (g.over) return;
        if (st === 'wait') {
          if ((ready && tm > 0.7) || tm > limit) { st = 'demo'; tm = 0; pos = 0; }
        } else if (st === 'demo') {
          if (pos < seq.length) { if (tm > 0.3 + pos * 0.85) sing(shells[seq[pos++]]); }
          else if (tm > 0.3 + seq.length * 0.85) {
            pos = 0; st = 'input'; g.say('轮到你啦！');
          }
        } else if (st === 'win' && tm > 0.6) {
          sfx('good'); shells.forEach(s => burst(s.x, s.y - 40, s.color, 8));
          round++;
          if (round === LENS.length) { g.finish('叮叮咚咚，真好听！'); return; }
          newSeq();
          talkThen(round === 1 ? '真好听！再来一首长一点的。' : '你的耳朵真灵！最后一首啦。', 5.5);
        }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'shells');
        CP.art.resident(ctx, 'shells', 1135, 640 - (g.over ? hop(g.t) : 0), 0.95, { happy: st !== 'wait', wave: st === 'input' || g.over, talk: st === 'wait' });
        const total = seq.length, shown = g.over ? total : st === 'win' ? total : pos;
        // 本轮的小珍珠：唱到第几个
        for (let i = 0; i < total; i++) {
          ctx.save(); ctx.beginPath(); ctx.arc(517 + (i - (total - 1) / 2) * 74, 330, 24, 0, TAU);
          blob(ctx, i < shown ? COL[seq[i]] : '#fffaf0', 5); ctx.restore();
        }
        // 出错过就让正确的贝壳发光带路
        if (st === 'input' && wrongs && !g.over) {
          const s = shells[seq[pos]];
          ctx.save(); ctx.fillStyle = '#fff3a0'; ctx.globalAlpha = 0.55 + Math.sin(g.t * 5) * 0.25;
          ctx.beginPath(); ctx.arc(s.x, s.y, 124, 0, TAU); ctx.fill(); ctx.restore();
        }
        shells.forEach(s => drawShell(ctx, s));
        for (const n of notes) {
          ctx.save(); ctx.globalAlpha = clamp(1.4 - n.t, 0, 1);
          ctx.translate(n.x + Math.sin(n.t * 5) * 14, n.y - n.t * 90);
          ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(13, -46); ctx.quadraticCurveTo(34, -38, 32, -18);
          ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
          ctx.beginPath(); ctx.ellipse(0, 0, 16, 12, -0.4, 0, TAU); blob(ctx, n.c, 5);
          ctx.restore();
        }
        dots(ctx, round, LENS.length, '#ff8f7a');
      },
      hand(ctx, p) { const s = shells[seq[pos]]; handTap(ctx, s.x, s.y + 20, p); },
      start() { talkThen('贝壳会唱歌！先听一听，再跟着点一点。', 8); }
    };
  });

  // ==================== 5. 积木岛：补好小桥 ====================
  define('bridge', g => {
    const TOP = 390, HY = 457;
    const KINDS = CP.util.shuffle([
      { k: 'circle', color: '#ff8b7b', name: '圆圆的' },
      { k: 'square', color: '#6db7ee', name: '方方的' },
      { k: 'triangle', color: '#ffc94f', name: '尖尖的三角' },
      { k: 'star', color: '#7fce8c', name: '星星' }
    ]);
    const holes = KINDS.map((d, i) => ({ d, x: 355 + i * 190, y: HY, full: false, glow: 0 }));
    let order = CP.util.shuffle([0, 1, 2, 3]);
    if (order.every((v, i) => v === i)) order = [1, 0, 3, 2]; // 避免正好上下对齐
    const pieces = order.map((n, i) => {
      const x = 340 + i * 200;
      return { d: KINDS[n], hole: holes[n], x, y: 630, hx: x, hy: 630, done: false, wob: 0, pop: 0 };
    });
    let drag = null, ox = 0, oy = 0, placed = 0, walk = 0, stepT = 0;
    const cheers = ['咔嗒，刚刚好！', '哇，又补好一块！', '还差最后一块！'];

    function shape(ctx, k, R) {
      ctx.beginPath();
      if (k === 'circle') ctx.arc(0, 0, R, 0, TAU);
      else if (k === 'square') { rr(ctx, -R * 0.9, -R * 0.9, R * 1.8, R * 1.8, 12); }
      else if (k === 'triangle') { ctx.moveTo(0, -R); ctx.lineTo(R * 1.08, R * 0.85); ctx.lineTo(-R * 1.08, R * 0.85); ctx.closePath(); }
      else {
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
      if (p === drag) { ctx.shadowColor = 'rgba(60,40,30,.35)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 12; }
      shape(ctx, p.d.k, 56); ctx.fillStyle = p.d.color; ctx.fill(); ctx.shadowColor = 'transparent';
      blob(ctx, p.d.color, 6);
      face(ctx, 0, p.d.k === 'triangle' ? 14 : 0, 1, p.done || p === drag);
      ctx.restore();
    }
    const left = () => pieces.filter(p => !p.done);

    return {
      hello: '小桥破了洞，噜噜过不去。把积木拖到一样的洞洞里吧！',
      hint: () => '看看积木的样子，找一样的洞洞。',
      busy: () => placed >= 4,
      down(x, y) {
        drag = near(left(), x, y, 105);
        if (!drag) return;
        ox = drag.x - x; oy = drag.y - y; drag.hole.glow = 1; sfx('pop');
      },
      move(x, y) { if (drag) { drag.x = clamp(x + ox, 60, 1220); drag.y = clamp(y + oy, 60, 670); } },
      up() {
        const p = drag; drag = null;
        if (!p) return;
        const d = dist(p.x, p.y, p.hole.x, p.hole.y);
        const other = near(holes.filter(h => !h.full && h !== p.hole), p.x, p.y, 130);
        // 以自己的洞为准，吸附范围大；明显放到别的洞上才提醒
        if (d < 135 && !(other && dist(p.x, p.y, other.x, other.y) < d)) {
          p.done = true; p.pop = 1; p.hole.full = true; placed++;
          sfx('drop'); sfx('good'); burst(p.hole.x, p.hole.y, p.d.color, 16);
          g.say(placed === 4 ? '小桥修好啦！噜噜，快来！' : cheers[placed - 1]);
        } else if (other) {
          p.wob = 1; sfx('oops'); g.say('这是' + p.d.name + '，找找一样的洞洞。');
        } else sfx('whoosh');
      },
      tick(dt) {
        const f = 1 - Math.exp(-dt * 10);
        for (const p of pieces) {
          p.wob = Math.max(0, p.wob - dt * 1.6); p.pop = Math.max(0, p.pop - dt * 1.6);
          if (p === drag) continue;
          const tx = p.done ? p.hole.x : p.hx, ty = p.done ? p.hole.y : p.hy;
          p.x += (tx - p.x) * f; p.y += (ty - p.y) * f;
        }
        for (const h of holes) h.glow = drag && drag.hole === h ? 1 : Math.max(0, h.glow - dt * 1.5);
        if (placed < 4 || g.over) return;
        // 大象过桥
        walk = Math.min(1, walk + dt / 4);
        stepT -= dt;
        if (stepT <= 0) { stepT = 0.5; sfx('bump'); }
        if (walk >= 1) g.finish('噜噜过桥啦！你真会修桥！');
      },
      draw(ctx) {
        CP.art.ground(ctx, 'bridge');
        ctx.save();
        // 小河
        ctx.fillStyle = '#8fd6ee'; ctx.fillRect(0, 540, 1280, 180);
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (let i = 0; i < 9; i++) {
          const x = (i * 170 + g.t * 26) % 1400 - 60, y = 566 + (i % 3) * 58;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 22, y - 10, x + 44, y); ctx.stroke();
        }
        // 两岸
        for (const m of [0, 1]) {
          ctx.save(); if (m) { ctx.translate(1280, 0); ctx.scale(-1, 1); }
          rr(ctx, -40, TOP, 290, 400, 34); blob(ctx, '#d9a878', 6);
          rr(ctx, -40, TOP, 290, 48, 24); blob(ctx, '#8ed07c', 6);
          ctx.restore();
        }
        // 桥面
        rr(ctx, 236, TOP, 808, 132, 22); blob(ctx, '#e9bd84', 6);
        for (const h of holes) {
          ctx.save(); ctx.translate(h.x, h.y); shape(ctx, h.d.k, 59 + h.glow * Math.sin(g.t * 6) * 3);
          blob(ctx, h.glow > 0 ? '#fff3a8' : '#8a6248', 6); ctx.restore();
        }
        // 积木托盘
        if (placed < 4) { rr(ctx, 246, 556, 788, 150, 40); ctx.globalAlpha = 0.85; ctx.fillStyle = '#fff6e2'; ctx.fill(); ctx.globalAlpha = 1; }
        ctx.restore();
        pieces.forEach(p => { if (p !== drag) drawPiece(ctx, p); });
        const ex = 118 + 1040 * walk, moving = walk > 0 && walk < 1;
        CP.art.resident(ctx, 'bridge', ex, TOP + 10 - (moving ? Math.abs(Math.sin(g.t * 6.3)) * 12 : g.over ? hop(g.t) : 0), 0.95, { happy: placed > 0, wave: g.over || (!placed && g.t < 4) });
        tuantuan(ctx, 640 + Math.sin(g.t * 0.8) * 40, 165 + Math.sin(g.t * 2) * 8, 0.7, { mode: 'heli', happy: placed > 0, look: { x: 0, y: 0.6 } });
        if (drag) drawPiece(ctx, drag);
        dots(ctx, placed, 4, '#6db7ee');
      },
      hand(ctx, p) {
        const q = drag || left()[0];
        if (q) handDrag(ctx, { x: q.x, y: q.y }, { x: q.hole.x, y: q.hole.y }, p);
      }
    };
  });
})();
