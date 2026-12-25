// 星星岛 · 云朵翻翻：翻开两朵云，找一样的图画
(function () {
  'use strict';
  const CP = window.CP, { play, say, at, pack, blob, rr, pilot, dots, handTap, hop, clamp, sfx, burst, TAU } = CP.kit;
  const R = (...a) => say('stars', ...a);
  play('stars', 'memory', {
    tall: true,
    lines: {
      'memory.hello': R('云朵后面藏着图画！翻开两朵，找一样的！', '嘘……图画在躲猫猫，找出两张一样的吧！'),
      'memory.hint': R('点一朵云，看看后面是什么！', '刚才那张一样的，藏在哪里呀？'),
      'memory.good': R('一模一样，找到啦！', '哇，你记得真清楚！', '又找到一对！'),
      'memory.other': R('不一样呢，记住它们在哪儿哦！', '嗯，再翻翻看！'),
      'memory.end': R('全都找到啦！你的小脑袋真灵！', '图画们都找到好朋友啦！')
    }
  }, g => {
    const pairs = 4 + g.level, cols = at(pairs === 4 ? 4 : pairs === 5 ? 5 : 6, pairs === 4 ? 2 : pairs === 5 ? 2 : 3), rows = pairs * 2 / cols, art = CP.util.shuffle(pack('stars').slice()).slice(0, pairs);
    const cw = at(Math.min(170, 850 / cols), cols === 3 ? 200 : 210), ch = at(200, rows > 4 ? 150 : 184), Y0 = at(300, 640), HOST = at([1190, 670], [610, 1250]), ME = at([95, 560], [100, 1190]);
    const cards = CP.util.shuffle(art.concat(art)).map((q, i) => ({ q, x: at(640, 360) + (i % cols - (cols - 1) / 2) * cw, y: Y0 + ((i / cols | 0) - (rows - 1) / 2) * ch, up: 0, open: false, done: false, pop: 0 }));
    let first = null, second = null, tm = 0, tries = 0, found = 0, intro = 0, help = false; const S = Math.min(cw, ch) - 14;
    const flip = c => { c.open = true; sfx('pop'); };
    return {
      hello: 'memory.hello', hint: () => 'memory.hint', busy: () => !!second || intro < 3.4,
      down(x, y) {
        if (second || g.over) return; const c = cards.find(k => Math.abs(k.x - x) < cw / 2 && Math.abs(k.y - y) < ch / 2);
        if (!c || c.done || c === first || intro < 3.4) { if (c && c.done) { c.pop = 1; sfx('star'); } else sfx('click'); return; }
        flip(c); if (!first) { first = c; return; } second = c; tm = 0; help = c.q !== first.q && ++tries > pairs + 2; // 试了很多次，就帮忙翻出对的那张
      },
      tick(dt) {
        intro += dt; const peek = intro > 1 && intro < 1 + [2.4, 2.1, 1.7][g.level]; // 开头先偷看一眼
        for (const c of cards) { c.up += ((c.open || c.done || peek ? 1 : 0) - c.up) * (1 - Math.exp(-dt * 12)); c.pop = Math.max(0, c.pop - dt * 1.5); }
        if (!second) return; tm += dt;
        if (first.q === second.q) { if (tm < 0.45) return; first.done = second.done = true; for (const c of [first, second]) { c.pop = 1; burst(c.x, c.y, c.q.color, 14); } CP.audio.note(found++); sfx('good'); first = second = null; tries = Math.max(0, tries - 2); if (found === pairs) g.finish('memory.end'); else { g.say('memory.good'); g.turn(); } }
        else if (tm > 1.15) { second.open = false; if (help) { second = cards.find(c => c !== first && c.q === first.q); flip(second); tm = 0; help = false; } else { first.open = false; first = second = null; g.miss(); if (tries % 2) g.say('memory.other'); g.turn(); } }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'stars'); CP.art.resident(ctx, 'stars', HOST[0], HOST[1] - (g.over ? hop(g.t) : 0), 0.75, { happy: found > 0, wave: g.over, talk: CP.speaking === 'stars' }); pilot(ctx, ME[0], ME[1] + Math.sin(g.t * 2) * 6, 0.55, { mode: 'robot', happy: found > 0 });
        for (const c of cards) {
          const w = Math.abs(Math.cos(c.up * Math.PI)), face = c.up > 0.5, z = 1 + Math.sin(c.pop * Math.PI) * 0.12; ctx.save(); ctx.translate(c.x, c.y + Math.sin(g.t * 1.6 + c.x) * 3); ctx.scale(Math.max(0.04, w) * z, z);
          if (!face) { rr(ctx, -S / 2, -S / 2, S, S, 30); blob(ctx, '#8f9fe0', 5); CP.art.cloud(ctx, 0, 4, S / 210, { face: true }); }
          else { rr(ctx, -S / 2, -S / 2, S, S, 30); blob(ctx, c.done ? '#fff3b8' : '#fffaf0', 5); const k = S / 560; ctx.scale(k, k); ctx.translate(-640, -355); const poly = (...p) => { ctx.beginPath(); p.forEach(q => ctx.lineTo(q[0], q[1])); ctx.closePath(); }; c.q.draw(ctx, { color: c.q.color, poly }); if (c.q.face) CP.kit.face(ctx, ...c.q.face, 2.2, true); }
          ctx.restore();
        }
        dots(ctx, found, pairs, '#ffd84d');
      },
      hand(ctx, p) { const c = first ? cards.find(k => k !== first && k.q === first.q) : cards.find(k => !k.done); if (c) handTap(ctx, c.x, c.y, p); }
    };
  });
})();
