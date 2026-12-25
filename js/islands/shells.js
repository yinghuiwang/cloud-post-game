// 贝壳湾：跟着贝壳唱歌
(function () {
  'use strict';
  const CP = window.CP, { define, lines, say, at, blob, rr, face, dots, handTap, hop, near, clamp, dist, sfx, burst, INK, TAU } = CP.kit;
  const R = say, T = (...a) => say('hero', ...a);

  lines({
    'shells.hello': [...T('嘘，贝壳要唱歌啦！听一听，跟着点！'), ...R('shells', '小队长，来和贝壳一起唱歌吧！')],
    'shells.compose': T('大人来出题！点几个贝壳吧。'),
    'shells.go': [...T('到你啦，唱一唱！', '该你唱咯！'), ...R('shells', '小队长，到你啦！')],
    'shells.hint': T('点一点，发光的贝壳！', '贝壳在等你呢！'),
    'shells.hear': T('听，是这一个！', '差一点点，再听听！', '嗯？听听这个！'),
    'shells.again': R('shells', '好呀，再唱一遍！', '竖起耳朵，听好咯！'),
    'shells.next': [...T('真好听！再来一首！', '哇，你的耳朵真灵！'), ...R('shells', '好听好听，再唱一首嘛！', '我的钳子都打起拍子啦！')],
    'shells.end': R('shells', '叮叮咚咚，太好听啦！', '哇，你是小小歌唱家！')
  });

  define('shells', g => {
    const COL = ['#ff8f7a', '#ffcf5a', '#7fd6a4', '#7fb8f2'];
    const shells = COL.map((color, i) => ({ i, color, x: at(150 + i * 245, 190 + i % 2 * 340), y: at(550, 985 + (i >> 1) * 205), on: 0, wob: 0 }));
    const HOST = at([1135, 640], [360, 850]), PEARL = at([517, 330, 74, 24], [360, 450, 100, 34]); // 螃蟹；小珍珠：中心、间距、大小
    const LENS = [[1, 2, 3], [2, 3, 4], [3, 4, 5]][g.level];
    // compose 大人出题 / wait 等一句话 / demo 贝壳唱 / input 孩子唱 / win
    let st = 'wait', round = 0, seq = [], pos = 0, di = 0, wrong = false, replay = 0, notes = [];
    let tm = 0, limit = 8, ready = false, ticket = 0, stuck = 0, tries = 0; // stuck：同一个音错了几次；tries：这一局一共错了几次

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
          s.wob = 1; wrong = true; stuck++; tries++; g.miss(); replay = replay || 1; g.say('shells.hear');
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
            if (stuck >= (tries > 6 ? 1 : 3)) { stuck = 0; wrong = false; if (++pos >= seq.length) { st = 'win'; tm = 0; } } // 同一个音错三次，贝壳自己唱过去；一局错多了，错一次就帮忙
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
})();
