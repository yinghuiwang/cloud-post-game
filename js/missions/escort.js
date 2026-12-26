// 云海护航：点按或横拖，把巡巡的光盾送到雨滴下面，护送小兔的邮艇。
(function () {
  'use strict';
  const CP = window.CP;
  const { at, mission, lines, say, pilot, blob, rr, face, dots, handTap, clamp, sfx, burst, TAU } = CP.kit;
  lines({
    'escort.hello': say('xunxun', '小兔出发啦！点点雨滴下面的小盾牌，帮它挡雨吧！'),
    'escort.hint': say('xunxun', '点一下闪闪发光的盾牌！', '跟着小手，把雨滴弹开吧！'),
    'escort.end': say('xunxun', '平安到啦！小队长，敬礼！')
  });

  function oval(c, x, y, w, h, color, lw = 0) {
    c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); blob(c, color, lw);
  }
  function shield(c, x, y, s, on) {
    c.save(); c.translate(x, y); c.scale(s, s);
    for (const rim of [true, false]) {
      if (!rim) c.scale(.78, .78);
      c.beginPath(); c.moveTo(0, -43); c.lineTo(40, -29);
      c.quadraticCurveTo(42, 23, 0, 45); c.quadraticCurveTo(-42, 23, -40, -29); c.closePath();
      if (rim) blob(c, on ? '#ffd258' : '#effaff', 5);
      else blob(c, on ? '#1571cf' : '#8abcd6', 0);
    }
    CP.art.star(c, 0, -3, 27, { color: on ? '#ffdf57' : '#fff' });
    c.restore();
  }
  function drop(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.beginPath(); c.moveTo(0, -47); c.bezierCurveTo(105, 66, -105, 66, 0, -47);
    blob(c, '#37bdff', 5);
    oval(c, -13, -5, 6, 10, '#fff'); oval(c, -6, -19, 3, 4, '#fff');
    face(c, 2, 7, .65, false); c.restore();
  }
  // 三个舷窗正对三面盾牌。小兔坐在邮包中间，尾桨随风转动。
  function airship(c, x, y, s, t, happy) {
    c.save(); c.translate(x, y); c.scale(s, s);
    for (const d of [-1, 1]) {
      oval(c, -335, d * 57, 19, 60, '#ff9358', 5);
      oval(c, -335, d * 57 * Math.sin(16 * t), 17, 45 * Math.abs(Math.sin(16 * t)) + 1, '#ffdc73', 4);
    }
    oval(c, -320, 0, 46, 25, '#5472a6', 5);
    rr(c, -167, 35, 334, 88, 42); blob(c, '#fb9555');
    for (const i of [-1, 0, 1]) {
      rr(c, 86 * i - 29, 88, 58, 20, 10); blob(c, '#644d4a', 0);
      rr(c, 86 * i - 26, 89, 51, 11, 6); blob(c, '#b7f2ff', 0);
    }
    const hull = c.createLinearGradient(0, -90, 0, 90);
    hull.addColorStop(0, '#fff4b6'); hull.addColorStop(.5, '#ffce58'); hull.addColorStop(1, '#f39836');
    rr(c, -312, -86, 650, 170, 85); blob(c, hull, 6);
    rr(c, -294, -22, 610, 49, 24); blob(c, '#fff7e3', 0);
    rr(c, -215, -74, 403, 8, 4); blob(c, '#fffde6', 0);
    for (const i of [-1, 0, 1]) {
      const dx = 215 * i;
      oval(c, dx, 0, 65, 65, '#fff7dc', 5);
      oval(c, dx, 0, 54, 54, '#89dbf4', 4);
      if (!i) {
        CP.art.resident(c, 'rain', dx, 48, .52, { wave: true, noShadow: true, happy });
      } else {
        c.save(); c.translate(dx, 0); c.rotate(i * .13);
        rr(c, -35, -24, 70, 48, 7); blob(c, '#fffcef', 4);
        c.beginPath(); c.moveTo(-32, -20); c.lineTo(0, 6); c.lineTo(32, -20);
        c.strokeStyle = '#ca634d'; c.lineWidth = 4; c.stroke();
        CP.art.star(c, 0, 6, 13, { color: '#ff885f' }); c.restore();
      }
    }
    c.restore();
  }

  mission('escort', {
    name: '云海护航', by: 'xunxun', tall: true, airborne: true,
    host: 'rain', ground: 'rain', color: '#2568bb', music: 'fly',
    thanks: ['谢谢小队长！我高兴得想蹦高高！'],
    emblem(c) { shield(c, 0, 0, 1, true); },
    toy: {
      play(n) { sfx('pop'); CP.audio.note(n % 5); },
      draw(c, { s, q }) {
        c.save(); c.scale(s, s);
        const p = clamp(q / 1.2, 0, 1);
        if (p < 1) drop(c, 0, -68 - 114 * Math.sin(Math.PI * p), .55 * (1 - p * p));
        shield(c, 0, 0, 1.1 + .15 * Math.sin(p * Math.PI), true);
        c.restore();
      }
    }
  }, g => {
    const total = 7 + g.level, center = at(798, 360), gap = at(254, 195);
    const cloudY = at(110, 489), shieldY = at(373, 830);
    const laneX = i => center + (i - 1) * gap;
    let finishTime = 0, lane = g.times % 3, x = center, caught = 0, age = 0, pause = 0, misses = 0, locked = false;
    const onTarget = px => Math.abs(px - laneX(lane)) <= gap * .55;
    function select(px) {
      if (locked || pause) return;
      const hit = onTarget(px);
      // 连续点偏三次，或者等过语音提示后再碰一下，就吸到正确的舷窗。
      locked = hit || misses >= 3 || age >= 10;
      if (locked) sfx('whoosh');
      else x = clamp(px, laneX(0), laneX(2));
    }
    return {
      hello: 'escort.hello', hint: () => 'escort.hint',
      busy: () => locked || pause > 0,
      tick(dt) {
        if (g.over) { finishTime += dt; return; }
        if (pause) {
          pause = Math.max(0, pause - dt);
          if (!pause) {
            lane = (lane + 1 + Math.floor(Math.random() * 2)) % 3;
            age = misses = 0; locked = false; g.release(); g.turn();
          }
          return;
        }
        age += dt;
        if (!locked) return; // 没接到时雨滴悬停，永远等孩子
        x += (laneX(lane) - x) * (1 - Math.exp(-14 * dt));
        if (age < 3.35 || Math.abs(laneX(lane) - x) > 3) return;
        x = laneX(lane); caught++; pause = .86;
        burst(x, shieldY - 60, '#ffe875', 16); sfx('star');
        if (caught === total) g.finish('escort.end');
      },
      down: select, move: select,
      up(px) {
        if (locked || pause) return;
        // 从别的舷窗开始拖动也算一次正确操作，只在松手时判断点偏。
        if (!onTarget(px)) {
          misses++; g.miss(); sfx('pop');
        }
        select(px);
      },
      hand(c, p) { handTap(c, laneX(lane), shieldY, p); },
      draw(c) {
        const t = g.t, tx = laneX(lane), bob = Math.sin(t * 2.5);
        CP.art.sky(c, 'map', t * 38);
        const morph = clamp(finishTime / .65, 0, 1);
        pilot(c, at(220, 360), at(315, 267) + bob * 8, at(1.12, 1.26) - .1 * morph,
          { airborne: true, happy: !!pause, morph, sup: clamp((finishTime - .5) / .4, 0, 1) });
        airship(c, center, at(555, 1065) + bob * 6, gap / 215, t, !!pause);
        if (!g.over) CP.art.cloud(c, tx, cloudY + bob * 5, 1.18, { face: true, happy: !!pause });
        if (!pause) {
          c.save(); c.setLineDash([4, 20]); c.lineCap = 'round'; c.lineWidth = 8;
          c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(tx, cloudY + 64); c.lineTo(tx, shieldY - 66); c.stroke(); c.restore();
          const z = clamp(age / 3.35, 0, 1);
          const end = shieldY - (locked ? 87 : 117);
          drop(c, tx, cloudY + 68 + (end - cloudY - 68) * z * z + 4 * bob, .85 + .15 * z);
        }
        // 虚线圈和呼吸光环标出要点的盾牌，成功后水珠向两边弹开。
        for (const i of [0, 1, 2]) {
          const lit = i === lane;
          c.save(); c.translate(laneX(i), shieldY);
          if (lit) {
            oval(c, 0, 0, 74 + 5 * bob, 74 + 5 * bob, '#fff6b0');
            c.setLineDash([8, 15]); c.lineDashOffset = -t * 40;
            c.lineWidth = 5; c.strokeStyle = '#ff962f'; c.stroke();
          }
          c.restore(); shield(c, laneX(i), shieldY, lit ? 1.28 : 1, lit);
        }
        c.save(); c.translate(x, shieldY);
        c.beginPath(); c.moveTo(-99, 0); c.quadraticCurveTo(0, -125, 99, 0);
        c.quadraticCurveTo(0, -76, -99, 0);
        blob(c, locked ? '#58f6ff' : '#fff', 4); c.restore();
        if (pause) {
          const p = g.over ? clamp(finishTime / .86, 0, 1) : 1 - pause / .86;
          if (p < 1) for (const d of [-1, 1]) drop(c, tx + d * 118 * p, shieldY - 85 - 107 * Math.sin(Math.PI * p), .6 * (1 - p));
          CP.art.star(c, tx, shieldY - 105 - p * 90, 43, { glow: true });
        }
        dots(c, caught, total, '#ffcf45');
      }
    };
  });
})();
