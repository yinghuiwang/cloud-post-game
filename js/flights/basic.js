// 三件最早就有的偶遇：生闷气的乌云、想要伙伴的小鸟、挂着礼物的气球。也是写新事件的样板
(() => {
  const CP = window.CP, { event, TAU } = CP.kit, U = CP.util;
  // 飘到面前等着的位置
  const come = (o, g, dt) => { o.x = U.lerp(o.x, g.at(800, 560), 1 - Math.exp(-dt * 2.2)); };

  event('storm', { lines: { hello: ['hero', '咦，乌云在生闷气，我们靠近点，吹吹它！'], ok: ['hero', '呼——！哇，彩虹出来啦！'] } }, g => {
    const o = { x: g.R + 200, y: g.fy(U.rand(230, 420)) }; let p = 0;
    return {
      things: () => [o], hand: () => ({ x: o.x - 150, y: o.y }),
      tick(dt) {
        if (g.over) { o.x += 420 * dt; o.y -= 60 * dt; return; }
        come(o, g, dt);
        if (g.t > 1 && g.near(o.x, o.y, 380)) { if (!p) CP.audio.sfx('whoosh'); p += dt / 1.3; }
        if (p >= 1) { g.bow(); g.star(o.x, o.y, 3); g.done(); }
      },
      draw(ctx) {
        CP.art.cloud(ctx, o.x + (p && !g.over ? Math.sin(CP.time * 40) * 5 : 0), o.y + Math.sin(CP.time * 3) * 10, 1.9, { face: true, mood: g.over ? '' : 'grumpy' });
        if (!p || g.over) return;
        ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 7; ctx.lineCap = 'round'; // 桨叶吹出的风
        for (let i = 0; i < 5; i++) {
          const q = (CP.time * 1.8 + i / 5) % 1, x = U.lerp(g.x + 100, o.x - 90, q), y = U.lerp(g.y, o.y, q) + (i - 2) * 28;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 28, y - 16, x + 60, y); ctx.stroke();
        }
      },
    };
  });

  event('bird', { lines: { hello: ['hero', '有只小鸟！停在它旁边，陪陪它吧。'], ok: ['hero', '小鸟跟我们一起飞啦！'] } }, g => {
    const o = { x: g.R + 200, y: g.fy(U.rand(230, 420)) }; let p = 0;
    return {
      things: () => [o], hand: () => ({ x: o.x - 150, y: o.y }),
      tick(dt) {
        if (g.over) return;
        come(o, g, dt);
        if (g.t > 1 && g.near(o.x, o.y, 260)) p += dt / 0.9;
        if (p >= 1) { g.pal(o.x, o.y); g.star(o.x, o.y, 3); g.done(); }
      },
      draw(ctx) {
        if (g.over) return;
        const y = o.y + Math.sin(CP.time * 3) * 10;
        CP.art.bird(ctx, o.x, y, 1.2, { flap: CP.time * 3, happy: p > 0 });
        if (p) { ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(o.x, y, 85, -TAU / 4, -TAU / 4 + TAU * p); ctx.stroke(); }
      },
    };
  });

  event('balloon', { lines: { hello: ['hero', '气球上挂着礼物，快去接住它！'], ok: ['hero', '接到啦！里面全是亮晶晶的星星！'] } }, g => {
    const o = { x: g.R + 200, y: g.fy(U.rand(230, 420)) };
    return {
      things: () => [o], hand: () => ({ x: o.x - 150, y: o.y }),
      tick(dt) {
        if (g.over) return;
        come(o, g, dt);
        if (g.t > 1 && g.near(o.x, o.y, 190)) { g.gift(); g.star(o.x, o.y, 5); g.done(); }
      },
      draw(ctx) { if (!g.over) CP.art.balloon(ctx, o.x, o.y + Math.sin(CP.time * 3) * 10, 1.3, { color: '#ff8f6b', parcel: g.land }); },
    };
  });

  // 背景里的风景样板：一小队鸟排成人字飞过
  CP.kit.sight('geese', { r: 120 }, g => {
    const o = { x: g.R + 160, y: g.fy(U.rand(150, 300)), wave: 0 };
    return {
      things: () => [o], spot: () => o,
      tick(dt) { o.x -= 95 * g.speed * dt; o.wave = Math.max(0, o.wave - dt); return o.x > g.L - 160; },
      tap() { o.wave = 1.2; },
      draw(ctx) { for (let i = 0; i < 5; i++) { const k = i - 2; CP.art.bird(ctx, o.x + Math.abs(k) * 44, o.y + k * 32 - Math.sin(o.wave * 9 + i) * o.wave * 22, 0.4, { flap: CP.time * 3 + i, happy: true }); } },
    };
  });
})();
