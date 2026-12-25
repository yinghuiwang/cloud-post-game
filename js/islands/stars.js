// 星星岛：按数字点亮星星
(function () {
  'use strict';
  const CP = window.CP, { define, lines, say, at, pack, pilot, arm, blob, rr, face, dots, handTap, hop, near, clamp, dist, sfx, burst, INK, FONT, TAU } = CP.kit;
  const R = say, T = (...a) => say('hero', ...a);

  lines({
    'stars.hello': [...T('嘘，星星睡着啦。从一开始，叫醒它们！'), ...R('stars', '小队长，帮我点亮星星吧！')],
    'stars.n1': T('一，第一颗！'), 'stars.n2': T('二，第二颗！'), 'stars.n3': T('三，第三颗！'), 'stars.n4': T('四，第四颗！'),
    'stars.f1': T('一在哪里呀？'), 'stars.f2': T('找一找，二在哪里？'), 'stars.f3': T('三躲到哪儿啦？'),
    'stars.f4': T('四在哪里呢？'), 'stars.f5': T('还差五！它在哪儿？'),
    'stars.house': T('五！哇，是小房子！'), 'stars.boat': T('五！哇，是小帆船！'),
    'stars.cone': T('五！哇，是冰淇淋！'), 'stars.fish': T('五！哇，是一条小鱼！'),
    'stars.mushroom': T('五！哇，是大蘑菇！'), 'stars.cat': T('五！喵，是小猫咪！'),
    'stars.crown': T('五！哇，是小皇冠！'), 'stars.tree': T('五！哇，是一棵大树！'),
    'stars.next': [...T('还有一幅哦，再来！'), ...R('stars', '咦，那边还有星星在睡觉！', '再点一幅，好不好呀？')],
    'stars.end': R('stars', '哇，满天都亮啦！', '真漂亮！我都舍不得眨眼啦！')
  });

  // 内容表 stars：八种原创图形，每次去点两幅，按完成次数轮换。再加一幅，在新文件里 pack('stars', [{ … }]) 就行
  //   id      同时要登记台词「stars.<id>」，点亮第五颗时说，例如 T('五！哇，是小房子！')
  //   color   主色
  //   pts     正好五颗星，按连线顺序写；横版坐标，放在 x 420~860、y 140~570 里，相邻两颗至少隔 170
  //   draw(ctx, { color, poly })   连完后出现的图画，和星星同一套坐标；poly(...点) 画闭合折线
  //   face    [x, y]，图画上表情的位置，不写就没有表情
  pack('stars', [
    {
      id: 'house', color: '#ff9f6b', pts: [[440, 540], [440, 310], [640, 150], [840, 310], [840, 540]],
      draw(ctx, { color, poly }) {
        poly([440, 540], [440, 310], [840, 310], [840, 540]); blob(ctx, '#ffe9c2', 6);
        poly([440, 310], [640, 150], [840, 310]); blob(ctx, color, 6);
        rr(ctx, 590, 430, 100, 110, 30); blob(ctx, '#7cc9a5', 6);
        for (const x of [480, 730]) { rr(ctx, x, 370, 70, 70, 14); blob(ctx, '#bfe8ff', 6); }
      }
    },
    {
      id: 'fish', color: '#ff9d7a', pts: [[860, 360], [650, 180], [430, 220], [430, 500], [650, 540]], face: [735, 345],
      draw(ctx, { color }) {
        ctx.beginPath(); ctx.moveTo(560, 360); ctx.lineTo(430, 220); ctx.quadraticCurveTo(480, 360, 430, 500); ctx.closePath(); blob(ctx, '#ffd37a', 6);
        ctx.beginPath(); ctx.moveTo(860, 360); ctx.quadraticCurveTo(770, 190, 650, 190);
        ctx.quadraticCurveTo(520, 220, 500, 360); ctx.quadraticCurveTo(520, 510, 650, 530);
        ctx.quadraticCurveTo(770, 530, 860, 360); ctx.closePath(); blob(ctx, color, 6);
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
        for (const x of [565, 610]) { ctx.beginPath(); ctx.arc(x - 30, 360, 44, -0.8, 0.8); ctx.stroke(); }
      }
    },
    {
      id: 'cone', color: '#ffc069', pts: [[640, 570], [455, 360], [525, 165], [755, 165], [825, 360]], face: [640, 275],
      draw(ctx, { color, poly }) {
        poly([455, 360], [825, 360], [640, 570]); blob(ctx, color, 6);
        ctx.beginPath(); ctx.moveTo(455, 360); ctx.bezierCurveTo(430, 220, 500, 160, 640, 160);
        ctx.bezierCurveTo(780, 160, 850, 220, 825, 360);
        for (let i = 0; i < 4; i++) ctx.arc(779 - i * 92.5, 360, 46, 0, Math.PI);
        ctx.closePath(); blob(ctx, '#fff6ea', 6);
      }
    },
    {
      id: 'cat', color: '#ffc58a', pts: [[470, 160], [810, 160], [860, 400], [640, 560], [420, 400]], face: [640, 390],
      draw(ctx, { color }) {
        ctx.beginPath(); ctx.moveTo(470, 160); ctx.lineTo(570, 235); ctx.quadraticCurveTo(640, 220, 710, 235); ctx.lineTo(810, 160);
        ctx.quadraticCurveTo(850, 280, 855, 400); ctx.quadraticCurveTo(800, 555, 640, 560);
        ctx.quadraticCurveTo(480, 555, 425, 400); ctx.quadraticCurveTo(430, 280, 470, 160); ctx.closePath(); blob(ctx, color, 6);
        ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath();
        for (const m of [-1, 1]) for (const y of [-12, 18]) { ctx.moveTo(640 + m * 95, 415 + y / 2); ctx.lineTo(640 + m * 165, 405 + y * 1.4); }
        ctx.stroke();
      }
    },
    {
      id: 'boat', color: '#6cc5ea', pts: [[640, 140], [860, 390], [770, 555], [510, 555], [420, 390]], face: [640, 455],
      draw(ctx, { color, poly }) {
        ctx.beginPath(); ctx.moveTo(640, 140); ctx.lineTo(640, 390); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke();
        poly([654, 170], [830, 370], [654, 370]); blob(ctx, '#fff3d6', 6);
        poly([626, 190], [470, 370], [626, 370]); blob(ctx, '#ffd37a', 6);
        poly([420, 390], [860, 390], [770, 555], [510, 555]); blob(ctx, color, 6);
      }
    },
    {
      id: 'crown', color: '#ffd25e', pts: [[430, 220], [640, 150], [850, 220], [790, 540], [490, 540]], face: [640, 405],
      draw(ctx, { color, poly }) {
        poly([430, 220], [545, 350], [640, 150], [735, 350], [850, 220], [790, 540], [490, 540]); blob(ctx, color, 6);
        [['#ff8b7b', 540], ['#6cc5ea', 640], ['#7ccf86', 740]].forEach(q => { ctx.beginPath(); ctx.arc(q[1], 500, 18, 0, TAU); blob(ctx, q[0], 5); });
      }
    },
    {
      id: 'mushroom', color: '#ff8b7b', pts: [[640, 150], [855, 340], [740, 560], [540, 560], [425, 340]], face: [640, 455],
      draw(ctx, { color }) {
        ctx.beginPath(); ctx.moveTo(560, 340); ctx.quadraticCurveTo(575, 450, 540, 560); ctx.lineTo(740, 560);
        ctx.quadraticCurveTo(705, 450, 720, 340); ctx.closePath(); blob(ctx, '#fff3d6', 6);
        ctx.beginPath(); ctx.moveTo(425, 345); ctx.bezierCurveTo(440, 85, 840, 85, 855, 345);
        ctx.quadraticCurveTo(640, 410, 425, 345); ctx.closePath(); blob(ctx, color, 6);
        ctx.fillStyle = '#fff6ea';
        for (const q of [[530, 270, 28], [650, 225, 34], [760, 290, 26]]) { ctx.beginPath(); ctx.arc(q[0], q[1], q[2], 0, TAU); ctx.fill(); }
      }
    },
    {
      id: 'tree', color: '#7ccf86', pts: [[640, 140], [850, 390], [735, 560], [545, 560], [430, 390]], face: [640, 330],
      draw(ctx, { color }) {
        ctx.beginPath(); ctx.moveTo(600, 400); ctx.lineTo(545, 560); ctx.lineTo(735, 560); ctx.lineTo(680, 400); ctx.closePath(); blob(ctx, '#c08a5a', 6);
        ctx.beginPath(); ctx.moveTo(640, 140); ctx.bezierCurveTo(760, 140, 780, 230, 760, 255);
        ctx.bezierCurveTo(870, 280, 880, 430, 760, 430); ctx.lineTo(520, 430);
        ctx.bezierCurveTo(400, 430, 410, 280, 520, 255); ctx.bezierCurveTo(500, 230, 520, 140, 640, 140); ctx.closePath(); blob(ctx, color, 6);
        ctx.fillStyle = '#ff8b7b';
        for (const q of [[540, 330], [740, 340], [650, 205]]) { ctx.beginPath(); ctx.arc(q[0], q[1], 15, 0, TAU); ctx.fill(); }
      }
    }
  ]);
  define('stars', g => {
    const ROUNDS = 3, TX = at(160, 170), TY = at(510, 1010), HOST = at([1120, 665], [545, 1150]);
    // 图案按横版坐标写，竖版放大 1.3 倍挪到上半屏
    const Z = at(1, 1.3), OX = at(0, 360 - 640 * Z), OY = at(0, 530 - 350 * Z);
    let r = 0, pat, stars, lit, show = 0, line = 1, wrong = false, reachTo = null, dry = 0; // dry：多久没点亮下一颗

    function load() {
      const list = pack('stars');
      pat = list[(g.times * ROUNDS + r) % list.length];
      lit = 0; show = 0; line = 1; wrong = false; dry = 0; // 上一幅展示的时间不算在这一幅头上
      const k = Math.floor(Math.random() * 5); // 从哪颗开始数，每次不同
      stars = pat.pts.map((_, i) => {
        const p = pat.pts[(i + k) % 5];
        return { x: p[0] * Z + OX, y: p[1] * Z + OY, n: i + 1, wob: 0, pop: 0 };
      });
    }
    load();
    // level 2 不提前告诉答案，点错或停 5 秒才亮
    const reveal = () => g.level < 2 || wrong || g.idle > 5;
    const hit = (x, y) => near(stars, x, y, g.level ? 100 : 112);

    function light(s) {
      lit++; dry = 0; line = 0; s.pop = 1; wrong = false; reachTo = { x: s.x, y: s.y, t: 0 };
      sfx('star'); burst(s.x, s.y, '#ffe27a', 16);
      if (lit < 5) { g.say('stars.n' + lit); g.turn(); return; }
      show = 0.001; sfx('good'); g.say('stars.' + pat.id);
    }

    // 连完后的图画
    function picture(ctx, k) {
      const poly = (...p) => { ctx.beginPath(); p.forEach(q => ctx.lineTo(q[0], q[1])); ctx.closePath(); };
      ctx.save(); ctx.globalAlpha = k; ctx.translate(OX, OY); ctx.scale(Z, Z);
      pat.draw(ctx, { color: pat.color, poly });
      if (pat.face) face(ctx, ...pat.face, 1.8, true);
      ctx.restore();
    }

    return {
      hello: 'stars.hello',
      hint: () => 'stars.f' + (lit + 1),
      busy: () => lit >= 5,
      down(x, y) {
        if (lit >= 5) return;
        const s = hit(x, y);
        if (dry > 8 && !(s && s.n === lit + 1)) { light(stars[lit]); return; } // 好一会儿没找到，点哪儿都帮忙点亮
        if (!s) { sfx('tap'); return; }
        if (s.n <= lit) { s.pop = 0.6; sfx('tap'); return; } // 点亮过的也会高兴地跳一下
        if (s.n === lit + 1) { light(s); return; }
        s.wob = 1; wrong = true; g.miss(); sfx('oops');
        g.say('stars.f' + (lit + 1));
      },
      move(x, y) { // 滑着连也可以
        if (lit < 1 || lit >= 5) return;
        const s = hit(x, y);
        if (s && s.n === lit + 1 && dist(s.x, s.y, x, y) < 75) light(s);
      },
      tick(dt) {
        line = Math.min(1, line + dt * 3); dry += dt;
        if (reachTo && (reachTo.t += dt) > 0.6) reachTo = null;
        for (const s of stars) { s.wob = Math.max(0, s.wob - dt * 1.6); s.pop = Math.max(0, s.pop - dt * 2); }
        if (!show || g.over) return;
        show += dt;
        if (r === ROUNDS - 1) { if (show > 2.2) g.finish('stars.end'); }
        else if (show > 4) { r++; load(); sfx('whoosh'); g.say('stars.next'); g.turn(); }
      },
      draw(ctx) {
        CP.art.ground(ctx, 'stars');
        CP.art.resident(ctx, 'stars', HOST[0], HOST[1] - (show ? hop(g.t) : 0), 0.95, { happy: lit > 0, wave: !!show });
        pilot(ctx, TX, TY - (show ? hop(g.t) : 0), 0.85, { mode: 'robot', happy: lit > 0, noArm: !!reachTo });
        if (show) picture(ctx, clamp(show * 1.5, 0, 1));
        // 连线
        ctx.save(); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
        ctx.globalAlpha = show ? clamp(1.6 - show, 0.25, 1) : 1; // 图画出现后线条变淡
        for (let i = 1; i < lit + (lit === 5 ? 1 : 0); i++) {
          const a = stars[i - 1], b = stars[i % 5], k = i >= lit - 1 ? line : 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k); ctx.stroke();
        }
        ctx.restore();
        for (const s of stars) {
          const on = s.n <= lit, next = s.n === lit + 1 && reveal();
          const R = (show ? 58 - 20 * clamp(show, 0, 1) : 58) + s.pop * 16 + (next ? Math.sin(g.t * 4) * (wrong ? 9 : 5) : 0);
          ctx.save(); ctx.translate(s.x + Math.sin(s.wob * 22) * s.wob * 10, s.y);
          if (next) { ctx.fillStyle = 'rgba(255,240,160,.35)'; ctx.beginPath(); ctx.arc(0, 0, R + 20, 0, TAU); ctx.fill(); }
          CP.art.star(ctx, 0, 0, R, { glow: on, color: on ? '#ffd84d' : next ? '#fff0b8' : '#c9d3ea' });
          ctx.font = '900 ' + Math.round(R * 0.8) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.strokeText(s.n, 0, 5);
          ctx.fillStyle = INK; ctx.fillText(s.n, 0, 5);
          ctx.restore();
        }
        if (reachTo) { // 主角伸长手臂点灯
          const k = Math.min(1, Math.sin(clamp(reachTo.t / 0.6, 0, 1) * Math.PI) * 1.35), sx = TX + 52, sy = TY + 10;
          arm(ctx, sx, sy, sx + (reachTo.x - 34 - sx) * k, sy + (reachTo.y + 26 - sy) * k, false);
        }
        dots(ctx, r + (show ? 1 : 0), ROUNDS, '#ffd84d');
      },
      hand(ctx, p) { const s = stars[lit]; if (s) handTap(ctx, s.x, s.y + 12, p); }
    };
  }, true);
})();
