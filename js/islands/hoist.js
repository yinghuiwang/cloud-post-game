// 雪糕山：吊篮救小企鹅
(function () {
  'use strict';
  const CP = window.CP, { define, lines, say, at, pilot, blob, rr, dots, handTap, handDrag, hop, clamp, sfx, burst, INK, TAU } = CP.kit;
  const R = say, T = (...a) => say('hero', ...a);

  lines({
    'hoist.hello': [...T('小企鹅上不来啦！飞过去，松开手，放篮子！'), ...R('hoist', '小队长，快接宝宝们回家呀！')],
    'hoist.hint': T('飞到小企鹅头顶，松开手！', '小企鹅在招手呢，飞过去吧！'),
    'hoist.carryHint': T('飞到小旗子那边，松开手！', '雪台在小旗子那儿，出发！'),
    'hoist.ride': T('坐好啦，起飞！', '抱紧小篮子哦！', '呼——升上来啦！'),
    'hoist.ride2': T('哈哈，两只一起坐！', '靠紧一点，好暖和呀！', '两个小宝贝，抓稳咯！'),
    'hoist.miss': T('哎呀，差一点点！', '小企鹅在旁边呢！', '没关系，再来一次！'),
    'hoist.far': T('坐稳啦，去小旗子那边！', '还没到呢，再飞一飞！', '雪台在那边哦！'),
    'hoist.good': [...T('平安到家！', '送到啦，真稳！', '小队长，飞得真棒！'), ...R('hoist', '宝宝回来啦，抱抱！', '哇，太好啦！')],
    'hoist.last': [...T('加油，还有最后一只！'), ...R('hoist', '就差一个宝宝啦！')],
    'hoist.end': R('hoist', '全都回家啦！谢谢小队长！', '一个都不少，太开心啦！')
  });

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
})();
