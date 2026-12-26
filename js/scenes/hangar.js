// 机库：选主角、带伙伴、接任务，左右滑动翻页。依赖 scenes/common
(() => {
  const CP = window.CP, { util: U, scenes, save } = CP;
  const {
    at, TAU, L, each, talk, words, loadVoice, HEROES, MISSIONS, jobsOf, jobs, setHero, pageOf, pages, look, nextForm, stand, portrait, text,
    shape, poly, emblem, missionFace, tapHand, hit, click, start, flips, flipHit, sw, swReset, swDown, swMove, swUp, swTurn, swStep,
    swDraw, swHand,
  } = CP.flow;

  const T = words({
    me: each('me'),
    hangar: L('hero', '欢迎来到机库！点一点，今天谁来当主角呀？', '想带上谁一起飞？点一点小加号吧！'),
  });
  // 机位：横版一排四个，竖版两排各两个；每个机位里各样东西的高度都相对坪面
  // 末页只有一个机位时居中，滑页过程中相邻两页分别按自己的数量排版。
  const BAY = (i, n = row().length) => n === 1 ? CP.W / 2 : CP.tall ? 185 + i % 2 * 350 : 175 + i * 310;
  const bayY = (i, n = row().length) => CP.tall ? (n === 1 ? 605 : 400 + (i >> 1) * 415) : 392, LINK = 130;
  const hg = { idle: 0, show: 9, m: {}, hop: {}, pick: 0, page: 0, jobs: 0 };
  const row = () => pageOf(HEROES, hg.page, 4); // 一页站四位
  let W, H, FLIP, FACE, JOBS; // FLIP：翻页箭头；FACE：箭头旁的头像；JOBS：一次显示几个任务
  CP.onStage(() => {
    W = CP.W; H = CP.H;
    FLIP = at([[46, 250, 1], [1234, 250, -1]], [[205, 1212, 1], [515, 1212, -1]]);
    FACE = at([[46, 332], [1234, 332]], [[292, 1212], [428, 1212]]);
    JOBS = at(3, 2);
  });

  function drawHangar(ctx) {
    ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
    const g = ctx.createLinearGradient(0, 0, 0, 380); g.addColorStop(0, '#ffe3ae'); g.addColorStop(1, '#fff6e0');
    ctx.fillStyle = g; CP.flood(ctx, 0, 380);
    const top = CP.frame().t, X = x => x / 1280 * W;
    ctx.strokeStyle = '#f3d093'; ctx.lineWidth = 3; // 墙板
    const ex = CP.bleed();
    for (let x = 40 - Math.ceil(ex / 80) * 80; x < W + ex; x += 80) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, 350); ctx.stroke(); }
    // 敞开的大门，外面是天空
    const dl = at(170, 45), dr = W - dl, door = () => { ctx.moveTo(dl, 352); ctx.lineTo(dl, 190); ctx.quadraticCurveTo(dl + 20, 48, W / 2, 42); ctx.quadraticCurveTo(dr - 20, 48, dr, 190); ctx.lineTo(dr, 352); ctx.closePath(); };
    ctx.save(); ctx.beginPath(); door(); ctx.clip();
    const k = ctx.createLinearGradient(0, 40, 0, 350); k.addColorStop(0, '#7fd0f5'); k.addColorStop(1, '#e2f7ff'); ctx.fillStyle = k; ctx.fillRect(dl, 40, dr - dl, 320);
    for (let i = 0; i < 4; i++) CP.art.cloud(ctx, 120 + (i * 290 + CP.time * 9) % 1080, 110 + i % 2 * 70, 0.7 - i % 2 * 0.15, {});
    shape(ctx, '#a9dd8b', 0, () => { ctx.moveTo(dl - 10, 360); ctx.quadraticCurveTo(X(420), 280, X(700), 322); ctx.quadraticCurveTo(X(920), 280, dr + 10, 330); ctx.lineTo(dr + 10, 360); });
    ctx.restore();
    ctx.beginPath(); door(); ctx.strokeStyle = '#e07f3c'; ctx.lineWidth = 24; ctx.stroke(); ctx.strokeStyle = '#ffb469'; ctx.lineWidth = 12; ctx.stroke();
    // 地面与引导线
    const f = ctx.createLinearGradient(0, 345, 0, H); f.addColorStop(0, '#dbe6ee'); f.addColorStop(1, '#b4c6d6'); ctx.fillStyle = f; CP.flood(ctx, 345, H - 345);
    ctx.fillStyle = '#93a9bc'; CP.flood(ctx, 343, 6);
    ctx.strokeStyle = '#ffd35c'; ctx.lineWidth = 9; ctx.setLineDash([42, 30]); for (const y of at([592], [600, 1015])) { ctx.beginPath(); ctx.moveTo(-ex - ex % 72 - 14, y); ctx.lineTo(W + ex, y); ctx.stroke(); } ctx.setLineDash([]);
    // 彩旗
    for (const d of ex ? [-W, 0, W] : [0]) {
    ctx.save(); ctx.translate(d, 0);
    ctx.strokeStyle = '#c98a4a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(W / 2, 74, W, 8); ctx.stroke();
    for (let i = 0, n = at(17, 10); i < n; i++) { const t = (i + 0.5) / n, y = 8 + 66 * 2 * t * (1 - t); shape(ctx, ['#ff7f5c', '#ffcf45', '#4faa86', '#6bb8ff'][i % 4], 0, poly(ctx, [t * W - 17, y], [t * W + 17, y], [t * W, y + 32])); }
    ctx.restore();
    }
    ctx.restore();
  }
  // “我 + 你”开关：左边是主角，右边是伙伴，加号变成对勾
  function linkSwitch(ctx, id, x, y, on) {
    ctx.save(); ctx.translate(x, y); ctx.lineCap = ctx.lineJoin = 'round';
    const pulse = on ? 1 : 1 + Math.sin(CP.time * 3 + x) * 0.02; ctx.scale(pulse, pulse);
    const pill = () => ctx.roundRect ? ctx.roundRect(-104, -52, 208, 104, 52) : ctx.rect(-104, -52, 208, 104);
    ctx.beginPath(); pill(); ctx.fillStyle = on ? '#fff0b3' : '#ffffffd9'; ctx.fill(); ctx.strokeStyle = on ? '#35b57c' : '#8ea3b5'; ctx.lineWidth = 8; ctx.stroke();
    portrait(ctx, save.hero, -60, 0, 33, { happy: on });
    ctx.save(); if (!on) ctx.globalAlpha = 0.6; portrait(ctx, id, 60, 0, 33, { happy: on }); ctx.restore();
    shape(ctx, on ? '#35b57c' : '#5aa9ee', 0, () => ctx.arc(0, 0, 25, 0, TAU));
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.beginPath();
    if (on) { ctx.moveTo(-11, 1); ctx.lineTo(-3, 10); ctx.lineTo(12, -9); } else { ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.moveTo(0, -12); ctx.lineTo(0, 12); }
    ctx.stroke(); ctx.restore();
  }
  // 换形态按钮：露出下一种样子的脸，外面两道转圈的箭头。只有一种样子的角色没有它
  function formButton(ctx, id, x, y) {
    const all = CP.hero.forms(id), next = all[(all.indexOf(save.form[id] || 'base') + 1) % all.length];
    ctx.save(); ctx.translate(x, y); ctx.lineCap = ctx.lineJoin = 'round';
    CP.hero.portrait(ctx, id, 0, 0, 40, { happy: true, form: next });
    ctx.rotate(CP.time * 0.9);
    for (const w of [14, 8]) for (const a of [0, Math.PI]) {
      ctx.strokeStyle = w > 8 ? '#fff' : '#ff8a3d'; ctx.lineWidth = w;
      ctx.beginPath(); ctx.arc(0, 0, 53, a, a + 2.2); ctx.stroke();
      ctx.save(); ctx.rotate(a + 2.35); ctx.translate(53, 0); ctx.beginPath(); ctx.moveTo(-10, -9); ctx.lineTo(0, 4); ctx.lineTo(10, -9); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }
  // 任务按钮：两个以内用大按钮，更多就一页三个（竖版两个），右边箭头换一批
  function jobRow(d = 0) {
    const all = jobs(), n = pages(all, JOBS), page = ((hg.jobs + d) % n + n) % n;
    if (all.length < JOBS || CP.tall) { const now = pageOf(all, page, JOBS); return now.map((id, i) => ({ id, x: W / 2 + (i - (now.length - 1) / 2) * 340, y: at(650, 1098), k: 1 })); }
    return pageOf(all, page, JOBS).map((id, i) => ({ id, x: 330 + i * 290, y: 650, k: 0.86 }));
  }
  function choose(id) {
    setHero(id);
    hg.show = 0; hg.say = false; hg.jobs = 0;
    CP.audio.sfx('transform');
    const n = ++hg.pick, go = () => { if (hg.pick === n && !hg.say && CP.sceneName === 'hangar') { hg.say = true; talk(T.me, id); } };
    CP.audio.stopSay();
    Promise.resolve(loadVoice(id)).then(go, go); // 配音到了就开口，最多等一小会儿
    setTimeout(go, 900);
  }
  const turnBay = d => { hg.page += d; swTurn('bay', d); };
  const turnJob = d => { hg.jobs += d; swTurn('job', d); };
  const canTurn = () => sw.zone === 'job' ? [jobs().length > JOBS, jobs().length > JOBS] : [hg.page > 0, hg.page < pages(HEROES, 4) - 1];
  scenes.hangar = {
    flip: swReset, cancel() { sw.held = sw.drag = false; },
    enter() {
      swReset();
      Object.assign(hg, { idle: 0, show: 9, hop: {}, pick: hg.pick + 1, page: Math.floor(HEROES.indexOf(save.hero) / 4), jobs: 0 });
      for (const id of HEROES) { hg.m[id] = id === save.hero ? 1 : 0; CP.hero.warm(id); }
      CP.audio.music('title'); talk(T.hangar);
    },
    update(dt) {
      hg.idle += dt; hg.show += dt; swStep(dt);
      for (const id of HEROES) {
        hg.m[id] = U.clamp(hg.m[id] + (id === save.hero ? dt : -dt) / 1.1, 0, 1);
        hg.hop[id] = Math.max(0, (hg.hop[id] || 0) - dt);
      }
    },
    draw(ctx) {
      drawHangar(ctx);
      const t = hg.show, sup = t < 4.4 ? U.clamp((t - 1.15) / 1.2, 0, 1) * (1 - U.clamp((t - 3.7) / 0.6, 0, 1)) : 0;
      const list = row();
      swDraw(ctx, 'bay', dp => {
      const list = pageOf(HEROES, hg.page + dp, 4);
      list.forEach((id, i) => {
        const x = BAY(i, list.length), BAY_Y = bayY(i, list.length), LINK_Y = BAY_Y + LINK, up = BAY_Y - 392, on = id === save.hero;
        if (on) { // 聚光灯
          ctx.save(); const g = ctx.createLinearGradient(0, up + 60, 0, BAY_Y); g.addColorStop(0, '#fff7c000'); g.addColorStop(1, '#fff3a0c0'); ctx.fillStyle = g;
          ctx.beginPath(); ctx.moveTo(x - 50, up + 60); ctx.lineTo(x + 50, up + 60); ctx.lineTo(x + 146, BAY_Y); ctx.lineTo(x - 146, BAY_Y); ctx.fill(); ctx.restore();
        }
        CP.hero.pad(ctx, x, BAY_Y, 1.02, { wind: save.mates.includes(id) ? 0.4 : 0 });
        text(ctx, look(id).name, x, BAY_Y + 48, 34, on ? '#ffe27a' : '#fff', on ? '#b0561c' : '#2f5f86');
        if (on && CP.hero.forms(id).length > 1) formButton(ctx, id, x, LINK_Y);
        else if (on) { ctx.save(); ctx.translate(x, LINK_Y); ctx.rotate(Math.sin(CP.time * 2) * 0.08); CP.art.star(ctx, 0, 2, 46 + Math.sin(CP.time * 4) * 2, { glow: true, face: true }); ctx.restore(); }
        // 头顶一侧的小图案：他最会做什么
        const by = jobsOf(id)[0], ex = x + (up ? 138 : 112), ey = up + (up ? 205 : 128) + Math.sin(CP.time * 2 + i) * 4;
        if (by) {
        ctx.save(); ctx.strokeStyle = on ? '#ffb52e' : MISSIONS[by].color; shape(ctx, '#fffaf0', 0, () => ctx.arc(ex, ey, 34, 0, TAU)); ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
        emblem(ctx, by, ex, ey, 25);
        }
        if (!on) linkSwitch(ctx, id, x, LINK_Y, save.mates.includes(id));
      });
      // 主角最后画，展开飞甲时在最前面
      list.map((id, i) => [id, i]).sort((p, q) => (p[0] === save.hero) - (q[0] === save.hero)).forEach(([id, i]) => {
        const x = BAY(i, list.length), on = id === save.hero, mate = save.mates.includes(id), m = hg.m[id];
        const up = Math.sin(Math.min(1, hg.hop[id] / 0.6) * Math.PI) * 45 + (mate ? 16 + Math.sin(CP.time * 3 + i) * 5 : 0) * (1 - m) + (on ? U.ease(sup) * 34 : 0);
        stand(ctx, id, x, bayY(i, list.length) + 5 - up, U.lerp(0.9, 1.02, m), { morph: m, sup: on && m === 1 ? sup : 0, power: 0.7, happy: on || mate, paint: save.paint && on ? save.paint : '' });
      });
      });
      swDraw(ctx, 'job', dp => jobRow(dp).forEach(({ id, x, y, k: size }, i) => {
        const k = size * (1 + Math.sin(CP.time * 3 + i * 2) * 0.015 + (i ? 0 : Math.sin(U.clamp(hg.show / 0.7, 0, 1) * Math.PI) * 0.16)); // 换主角时弹一下
        ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-150, -58, 300, 116, 58); else ctx.rect(-150, -58, 300, 116);
        ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.strokeStyle = MISSIONS[id].color; ctx.lineWidth = 9; ctx.stroke();
        missionFace(ctx, id, -80, 0, 0.86); text(ctx, MISSIONS[id].name, 54, 2, MISSIONS[id].name.length > 4 ? 29 : 36, '#fff', MISSIONS[id].color); ctx.restore();
      }));
      CP.art.icon(ctx, 'back', 85, at(648, 1212), 54);
      flips(ctx, hg.page, pages(HEROES, 4), FLIP);
      [-1, 1].forEach((d, i) => { // 箭头下面露个脸：那边还有伙伴
        const id = HEROES[d < 0 ? hg.page * 4 - 1 : hg.page * 4 + 4 + Math.floor(CP.time / 2.5) % Math.max(1, Math.min(4, HEROES.length - hg.page * 4 - 4))];
        if (id) portrait(ctx, id, ...FACE[i], 34, { happy: true });
      });
      if (jobs().length > JOBS) { ctx.save(); ctx.translate(W - 85, at(648, 1212)); ctx.scale(-1, 1); CP.art.icon(ctx, 'back', 0, 0, 42); ctx.restore(); }
      if (hg.idle > 5 && Math.floor(hg.idle / 4) % 2 === 0 && pages(HEROES, 4) > 1 && !sw.held) swHand(ctx, bayY(0) - 80);
      else if (hg.idle > 5) { const i = (list.indexOf(save.hero) + 1) % list.length; tapHand(ctx, BAY(i) + 30, bayY(i) - 62); }
    },
    down(x, y) { hg.idle = 0; swDown(x, y, Math.abs(y - at(650, 1098)) < 68 ? 'job' : y < at(590, 1030) ? 'bay' : ''); },
    move(x, y) { hg.idle = 0; swMove(x, y, canTurn()); },
    up(x) {
      const d = swUp(x, canTurn());
      if (d === 'tap') this.tap(sw.x, sw.y); else if (d) sw.zone === 'job' ? turnJob(d) : turnBay(d);
    },
    tap(x, y) {
      if (hit(x, y, 85, at(648, 1212), 74)) return click('map');
      if (jobs().length > JOBS && hit(x, y, W - 85, at(648, 1212), 62)) return turnJob(1);
      const j = jobRow().find(q => Math.abs(x - q.x) < 155 * q.k && Math.abs(y - q.y) < 62);
      if (j) return start(j.id);
      const turn = flipHit(x, y, hg.page, pages(HEROES, 4), FLIP, FACE);
      if (turn) return turnBay(turn);
      const i = row().length === 1 ? 0 : CP.tall ? (x > W / 2 ? 1 : 0) + (y > 605 ? 2 : 0) : U.clamp(Math.round((x - 175) / 310), 0, 3), id = row()[i], LINK_Y = bayY(i) + LINK;
      if (!id || (row().length === 1 && Math.abs(x - W / 2) > 160)) { CP.audio.sfx('pop'); CP.fx.burst(x, y); return; }
      if (id === save.hero && CP.hero.forms(id).length > 1 && hit(x, y, BAY(i), LINK_Y, 66)) {
        nextForm(id); hg.show = 0; hg.pick++;
        CP.audio.sfx('transform'); CP.fx.burst(BAY(i), bayY(i) - 132, look(id).color, 24); talk(T.superGo, id);
        return;
      }
      if (id !== save.hero && Math.abs(x - BAY(i)) < 116 && Math.abs(y - LINK_Y) < 60) {
        const on = !save.mates.includes(id);
        save.mates = on ? [...save.mates.slice(-2), id] : save.mates.filter(k => k !== id);
        CP.persist(); hg.pick++; hg.hop[id] = on ? 0.6 : 0;
        CP.audio.sfx(on ? 'good' : 'drop'); if (on) { loadVoice(id); CP.fx.burst(BAY(i), LINK_Y - 30, look(id).color, 18); talk(T.join, id); }
        return;
      }
      if (y > bayY(i) - 302 && y < bayY(i) + 70) { CP.fx.burst(BAY(i), bayY(i) - 132, look(id).color, 24); return choose(id); }
      CP.audio.sfx('pop'); CP.fx.burst(x, y);
    },
  };
})();
