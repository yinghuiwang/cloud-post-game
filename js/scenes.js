// 场景流程：标题 → 地图 → 飞行 → 变身抵达 → 小游戏 → 庆祝
(() => {
  const CP = window.CP = window.CP || {};
  const { W, H, util: U, scenes, save } = CP;
  const TAU = Math.PI * 2;

  const ISLANDS = CP.islands = {
    rain:   { name: '萝卜岛', who: '兔子跳跳', x: 225, y: 285, gift: '小雨云', ask: '我的萝卜渴得弯了腰，快帮帮它们吧！', thanks: '萝卜喝饱啦，胖得都抱不动咯！' },
    hoist:  { name: '雪糕山', who: '企鹅圆圆', x: 500, y: 480, gift: '大吊篮', ask: '小企鹅滑到山下面，爬不上来啦！', thanks: '宝宝们都回家了，抱一抱！' },
    stars:  { name: '星星岛', who: '猫头鹰眨眨', x: 660, y: 225, gift: '点灯棒', ask: '星星打瞌睡，忘记亮起来了！', thanks: '哇，天空像撒了糖一样亮！' },
    shells: { name: '贝壳湾', who: '螃蟹夹夹', x: 850, y: 490, gift: '小铃铛', ask: '贝壳想唱歌，谁来和它们一起唱？', thanks: '真好听，我的钳子都跳起舞啦！' },
    bridge: { name: '积木岛', who: '大象噜噜', x: 1065, y: 275, gift: '积木箱', ask: '小桥缺了几块，我过不去呀！', thanks: '桥修好了，我可以去找朋友啦！' },
  };
  const IDS = Object.keys(ISLANDS);
  const PETALS = ['#ffb13b', '#ff7f5c', '#ffe04f', '#6bb8ff', '#a9dd5b', '#ffffff'];

  const say = (t, who = 'tuantuan') => CP.audio.say(t, { who });
  const kid = () => save.name ? save.name + '小队长' : '小队长';
  const hit = (x, y, bx, by, r) => U.dist(x, y, bx, by) < r;
  const total = () => IDS.reduce((n, id) => n + (save.stickers[id] ? 1 : 0), 0);
  const hero = (ctx, x, y, s, o) => CP.art.tuantuan(ctx, x, y, s, { petal: save.petal, blink: CP.time % 3.7 < 0.13, ...o });
  // 有家人录音就播录音，没有就用语音合成
  const voice = async (slot, text) => { if (!await CP.audio.rec.play(slot)) await say(text); };

  function text(ctx, s, x, y, size, color = '#fff', stroke = '#2f7d86') {
    ctx.save();
    ctx.font = `900 ${size}px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.2; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y);
    ctx.fillStyle = color; ctx.fillText(s, x, y);
    ctx.restore();
  }

  // ---------- 标题 ----------
  let titleT = 0;
  scenes.title = {
    enter() { titleT = 0; CP.audio.music('title'); },
    update(dt) { titleT += dt; },
    draw(ctx) {
      CP.art.sky(ctx, 'title', CP.time * 40);
      hero(ctx, 640 + Math.sin(CP.time * 0.8) * 40, 370 + Math.sin(CP.time * 2) * 14, 1.45, { mode: 'heli', happy: true, tilt: Math.sin(CP.time * 0.8) * 0.06 });
      text(ctx, '云朵快递队', 640, 110, 104);
      CP.art.icon(ctx, 'play', 640, 605, 76 + Math.sin(CP.time * 4) * 5);
      if (titleT > 5) CP.art.hand(ctx, 670, 630, { press: CP.time % 1 < 0.5 });
    },
    down() {
      CP.audio.sfx('click');
      CP.go('map', { hello: true });
    },
  };

  // ---------- 地图 ----------
  const map = { idle: 0, gear: 0, hello: false };
  const suggest = () => IDS.find(id => !save.stickers[id]) || IDS[Math.floor(CP.time / 5) % IDS.length];
  scenes.map = {
    enter(p) {
      map.idle = 0; map.gear = 0;
      CP.audio.music('map');
      say(p.hello ? `${kid()}，你好！我是团团。点一座小岛，我们去送包裹吧！` : '下一个包裹送给谁呢？点一座小岛吧！');
    },
    update(dt) {
      map.idle += dt;
      if (map.gear) {
        map.gear += dt;
        if (map.gear > 1.5) { map.gear = 0; openParent(); }
      }
    },
    draw(ctx) {
      CP.art.sky(ctx, 'map', CP.time * 12);
      const tip = suggest();
      for (const id of IDS) {
        const i = ISLANDS[id], y = i.y + Math.sin(CP.time * 1.3 + i.x) * 7;
        CP.art.island(ctx, id, i.x, y, 1, { done: !!save.stickers[id], pulse: id === tip });
        text(ctx, i.name, i.x, y + 112, 30);
      }
      hero(ctx, 95, 610 + Math.sin(CP.time * 2) * 8, 0.62, { mode: 'heli', happy: true });
      CP.art.icon(ctx, 'paint', 230, 645, 55);
      CP.art.icon(ctx, 'book', 1195, 645, 55);
      CP.art.icon(ctx, 'gear', 1215, 62, 38);
      if (map.gear) {
        ctx.save(); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.arc(1215, 62, 48, -TAU / 4, -TAU / 4 + TAU * map.gear / 1.5); ctx.stroke(); ctx.restore();
      }
      if (map.idle > 5) CP.art.hand(ctx, ISLANDS[tip].x + 20, ISLANDS[tip].y + 20, { press: CP.time % 1 < 0.5 });
    },
    down(x, y) {
      map.idle = 0;
      if (hit(x, y, 1215, 62, 55)) { map.gear = 0.01; return; }
      if (hit(x, y, 1195, 645, 72)) { CP.audio.sfx('click'); return CP.go('book'); }
      if (hit(x, y, 230, 645, 65) || hit(x, y, 95, 610, 85)) { CP.audio.sfx('click'); return CP.go('paint'); }
      const id = IDS.find(k => hit(x, y, ISLANDS[k].x, ISLANDS[k].y, 125));
      if (id) { CP.audio.sfx('pop'); CP.fx.burst(x, y); CP.go('fly', { id }); }
    },
    up() { map.gear = 0; },
  };

  // ---------- 飞行 ----------
  const FLY = 32; // 秒
  let f;
  scenes.fly = {
    enter({ id }) {
      f = { id, t: 0, x: -150, y: 360, tx: 330, ty: 360, vy: 0, items: [], spawn: 1.5, wave: 0, stars: 0, bump: 0, joy: 0, touched: false, leaving: false };
      CP.audio.music(id === 'stars' ? 'night' : 'fly');
      voice('start', `${ISLANDS[id].gift}装好啦！${kid()}，用手指带我飞，一起接星星！`);
    },
    update(dt) {
      f.t += dt; f.bump = Math.max(0, f.bump - dt); f.joy = Math.max(0, f.joy - dt);
      const ending = f.t > FLY;
      if (ending) { f.tx = 1600; f.ty = 330; }
      const k = 1 - Math.exp(-dt * (ending ? 1.6 : 5)), oy = f.y;
      f.x = U.lerp(f.x, f.tx, k); f.y = U.lerp(f.y, f.ty, k);
      f.vy = U.lerp(f.vy, (f.y - oy) / Math.max(dt, 0.001), 0.2);

      f.spawn -= dt;
      if (f.spawn <= 0 && f.t < FLY - 5) {
        f.spawn = 2.5; f.wave++;
        const y0 = U.rand(200, 520), dir = U.pick([-1, 0, 1]);
        for (let i = 0; i < 4; i++) f.items.push({ kind: 'star', x: W + 80 + i * 125, y: U.clamp(y0 + dir * i * 45, 130, 600) });
        if (f.wave % 2 === 0) f.items.push({ kind: 'cloud', x: W + 330, y: y0 > 360 ? U.rand(120, 210) : U.rand(500, 590) });
      }
      for (const o of f.items) {
        o.x -= 270 * dt;
        if (o.kind === 'star' && U.dist(o.x, o.y, f.x, f.y) < 125) {
          o.dead = true; f.stars++; f.joy = 0.6;
          CP.audio.sfx('star'); CP.fx.burst(o.x, o.y, '#ffd84d', 9);
        } else if (o.kind === 'cloud' && !o.hit && U.dist(o.x, o.y, f.x, f.y) < 135) {
          o.hit = 1; f.bump = 0.7; CP.audio.sfx('bump');
          f.ty = U.clamp(f.y + (f.y < o.y ? -130 : 130), 120, 600);
        }
        if (o.hit) o.hit += dt;
      }
      f.items = f.items.filter(o => !o.dead && o.x > -250);
      if (f.x > W + 130 && !f.leaving) { f.leaving = true; CP.go('arrive', { id: f.id }); }
    },
    draw(ctx) {
      CP.art.sky(ctx, f.id, f.t * 190);
      for (const o of f.items) {
        if (o.kind === 'star') CP.art.star(ctx, o.x, o.y + Math.sin(CP.time * 4 + o.x / 90) * 5, 36, { glow: true, face: true });
        else CP.art.cloud(ctx, o.x, o.y, 1.15 + (o.hit ? Math.sin(o.hit * 18) * 0.12 * Math.max(0, 1 - o.hit) : 0), { face: true });
      }
      CP.art.parcel(ctx, f.x + 4, f.y + 118, 0.5, f.id);
      hero(ctx, f.x, f.y + Math.sin(CP.time * 3) * 6, 0.92, {
        mode: 'heli', happy: f.joy > 0, tilt: U.clamp(f.vy / 1400, -0.25, 0.25) + (f.bump ? Math.sin(f.bump * 26) * 0.2 * f.bump : 0) });
      CP.art.star(ctx, 62, 60, 32, { glow: true });
      text(ctx, String(f.stars), 128, 62, 48);
      // 进度：小花瓣飞向目的地
      const p = U.clamp(f.t / FLY, 0, 1);
      ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 16; ctx.strokeStyle = '#ffffff99';
      ctx.beginPath(); ctx.moveTo(390, 50); ctx.lineTo(890, 50); ctx.stroke();
      ctx.strokeStyle = '#ffcf4a'; ctx.beginPath(); ctx.moveTo(390, 50); ctx.lineTo(390 + 500 * p, 50); ctx.stroke(); ctx.restore();
      CP.art.island(ctx, f.id, 930, 55, 0.36, {});
      CP.art.icon(ctx, 'home', 1215, 62, 42);
      if (!f.touched && f.t > 2.5) CP.art.hand(ctx, 400, 380 + Math.sin(CP.time * 2.4) * 110, { press: true });
    },
    down(x, y) {
      if (hit(x, y, 1215, 62, 60)) { CP.audio.sfx('click'); return CP.go('map'); }
      this.move(x, y);
    },
    move(x, y) {
      if (f.t > FLY) return;
      f.touched = true;
      f.tx = U.clamp(x, 130, 950); f.ty = U.clamp(y, 120, 600);
    },
  };

  // ---------- 抵达与变身 ----------
  let a;
  scenes.arrive = {
    enter({ id }) { a = { id, t: 0, step: 0 }; CP.audio.music('play'); },
    update(dt) {
      a.t += dt;
      if (a.step === 0 && a.t > 1.7) {
        a.step = 1; CP.audio.sfx('transform'); say('花瓣转转，团团变变变！');
      } else if (a.step === 1 && a.t > 3.5) {
        a.step = 2; CP.fx.burst(420, 380, save.petal, 30); CP.audio.sfx('good');
      } else if (a.step === 2 && a.t > 4.6) {
        a.step = 3; say(ISLANDS[a.id].ask, a.id);
      }
    },
    draw(ctx) {
      const i = ISLANDS[a.id], land = U.ease(a.t / 1.6), m = U.clamp((a.t - 1.8) / 1.7, 0, 1);
      CP.art.ground(ctx, a.id);
      if (m > 0 && m < 1) {
        ctx.save(); ctx.translate(420, 390); ctx.rotate(CP.time * 0.7); ctx.fillStyle = '#fff6b066';
        for (let k = 0; k < 12; k++) {
          ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-45, -600); ctx.lineTo(45, -600); ctx.fill();
        }
        ctx.restore();
      }
      CP.art.resident(ctx, a.id, 900, 610, 1.35, { wave: a.step < 3, talk: a.step === 3 && a.t < 8.5, happy: a.step < 3 });
      hero(ctx, U.lerp(-160, 420, land), U.lerp(150, 400, land) - Math.sin(m * Math.PI) * 60, 1.3, { morph: m, happy: a.step > 0, tilt: (1 - land) * 0.15 });
      if (a.step === 3) {
        CP.art.bubble(ctx, i.ask, 850, 190, 460, {});
        CP.art.icon(ctx, 'play', 640, 625, 66 + Math.sin(CP.time * 4) * 4);
        if (a.t > 10) CP.art.hand(ctx, 665, 645, { press: CP.time % 1 < 0.5 });
      }
      CP.art.icon(ctx, 'home', 1215, 62, 42);
    },
    down(x, y) {
      if (hit(x, y, 1215, 62, 60)) { CP.audio.sfx('click'); return CP.go('map'); }
      if (a.step === 3) { CP.audio.sfx('click'); CP.go('game', { id: a.id }); }
    },
  };

  // ---------- 小游戏外壳 ----------
  let g = null, gid = '';
  scenes.game = {
    enter({ id }) {
      gid = id;
      CP.audio.stopSay();
      CP.audio.music(id === 'stars' ? 'night' : 'play');
      let done = false;
      g = CP.minigames[id].create({
        say,
        done() {
          if (done || CP.sceneName !== 'game') return;
          done = true;
          CP.go('party', { id });
        },
      });
    },
    update(dt) { if (g.update) g.update(dt); },
    draw(ctx) { g.draw(ctx); CP.art.icon(ctx, 'home', 1215, 62, 42); },
    down(x, y) {
      if (hit(x, y, 1215, 62, 60)) { CP.audio.sfx('click'); return CP.go('map'); }
      if (g.down) g.down(x, y);
    },
    move(x, y) { if (g.move) g.move(x, y); },
    up(x, y) { if (g.up) g.up(x, y); },
  };

  // ---------- 庆祝 ----------
  let p, deliveries = 0;
  scenes.party = {
    enter({ id }) {
      const fresh = !save.stickers[id];
      save.stickers[id] = (save.stickers[id] || 0) + 1;
      CP.persist();
      deliveries++;
      p = { id, t: 0, next: 0, all: fresh && total() === IDS.length, rest: deliveries % 5 === 0 };
      CP.audio.music('party'); CP.audio.sfx('win');
      const mine = p;
      const alive = () => CP.sceneName === 'party' && p === mine;
      (async () => {
        await say(ISLANDS[id].thanks, id);
        if (alive()) await voice('cheer', `${kid()}真棒！送你一张亮晶晶的贴纸！`);
        if (alive() && p.all) await say('五座小岛都有好天气啦！咕咚局长给你敬个礼！', 'boss');
        if (alive() && p.rest) await say('我们飞了好久，喝口水，看看远处，歇一歇再玩吧！');
      })();
    },
    update(dt) {
      p.t += dt; p.next -= dt;
      if (p.next <= 0) { p.next = 2.4; CP.fx.confetti(); }
    },
    draw(ctx) {
      CP.art.ground(ctx, p.id);
      const hop = o => -Math.abs(Math.sin(CP.time * 4 + o)) * 34;
      CP.art.resident(ctx, p.id, 1010, 625 + hop(1), 1.35, { happy: true, wave: true });
      if (p.all) CP.art.resident(ctx, 'boss', 810, 660 + hop(2), 0.9, { happy: true, wave: true });
      hero(ctx, 270, 420 + hop(0), 1.3, { mode: 'robot', morph: 1, happy: true });
      const s = U.clamp((p.t - 0.5) * 2, 0, 1), r = 125 * U.ease(s) * (1 + Math.sin(s * Math.PI) * 0.35);
      if (r > 1) CP.art.sticker(ctx, p.id, 640, 250, r, {});
      if (p.t > 2.5) CP.art.icon(ctx, 'play', 640, 610, 68 + Math.sin(CP.time * 4) * 4);
      if (p.t > 10) CP.art.hand(ctx, 665, 630, { press: CP.time % 1 < 0.5 });
    },
    down(x, y) {
      if (p.t > 2.5 && hit(x, y, 640, 610, 110)) { CP.audio.sfx('click'); CP.go('map'); }
      else { CP.audio.sfx('pop'); CP.fx.burst(x, y); }
    },
  };

  // ---------- 贴纸册 ----------
  const slot = i => ({ x: 250 + (i % 3) * 390 + (i > 2 ? 195 : 0), y: i > 2 ? 530 : 270 });
  scenes.book = {
    enter() { const n = total(); say(n ? `你有${n}张贴纸啦！点一点，听听是谁送的。` : '送完包裹，就能得到亮晶晶的贴纸哦！'); },
    draw(ctx) {
      CP.art.sky(ctx, 'map', CP.time * 6);
      text(ctx, '贴纸册', 640, 80, 64);
      IDS.forEach((id, i) => {
        const s = slot(i), n = save.stickers[id] || 0;
        CP.art.sticker(ctx, id, s.x, s.y, 105, { locked: !n });
        if (n > 1) text(ctx, '×' + n, s.x + 95, s.y + 85, 38);
      });
      CP.art.icon(ctx, 'back', 75, 75, 48);
    },
    down(x, y) {
      if (hit(x, y, 75, 75, 72)) { CP.audio.sfx('click'); return CP.go('map'); }
      const i = IDS.findIndex((id, k) => hit(x, y, slot(k).x, slot(k).y, 120));
      if (i < 0) return;
      const isle = ISLANDS[IDS[i]];
      if (save.stickers[IDS[i]]) { CP.audio.sfx('star'); CP.fx.burst(x, y); say(`这是${isle.who}送的！${isle.thanks}`); }
      else { CP.audio.sfx('pop'); say(`去${isle.name}送包裹，就能得到这张！`); }
    },
  };

  // ---------- 换花瓣颜色 ----------
  let paintT = 0;
  scenes.paint = {
    enter() { paintT = 9; say('给我的花瓣选个颜色吧！点我，我还会变身哦！'); this.robot = false; },
    update(dt) { paintT += dt; },
    draw(ctx) {
      CP.art.sky(ctx, 'title', CP.time * 20);
      const k = U.clamp(paintT / 1.2, 0, 1);
      hero(ctx, 640, 320 + Math.sin(CP.time * 2) * 8, 1.6, { morph: this.robot ? k : 1 - k, happy: true });
      PETALS.forEach((c, i) => {
        const x = 215 + i * 170, on = c === save.petal;
        ctx.save(); ctx.fillStyle = c; ctx.strokeStyle = on ? '#2f7d86' : '#ffffffcc'; ctx.lineWidth = on ? 12 : 7;
        ctx.beginPath(); ctx.arc(x, 625, on ? 64 : 56, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
      });
      CP.art.icon(ctx, 'back', 75, 75, 48);
    },
    down(x, y) {
      if (hit(x, y, 75, 75, 72)) { CP.audio.sfx('click'); return CP.go('map'); }
      const i = PETALS.findIndex((c, k) => hit(x, y, 215 + k * 170, 625, 80));
      if (i >= 0) {
        save.petal = PETALS[i]; CP.persist(); CP.audio.sfx('good'); CP.fx.burst(640, 180, PETALS[i], 24);
      } else if (hit(x, y, 640, 320, 220) && paintT > 1.2) {
        this.robot = !this.robot; paintT = 0; CP.audio.sfx('transform');
      }
    },
  };

  // ---------- 家长设置（长按齿轮打开） ----------
  const $ = id => document.getElementById(id);
  const HINT = '录下家人的声音，团团会替你播放。录音只保存在这台设备上。';
  let recording = null;
  const recRows = [...document.querySelectorAll('[data-slot]')];
  async function refreshRec() {
    for (const row of recRows) {
      const has = await CP.audio.rec.has(row.dataset.slot);
      for (const b of row.querySelectorAll('button')) {
        const isRec = b.dataset.act === 'rec';
        if (isRec) b.textContent = recording === row.dataset.slot ? '停止' : '录音';
        b.disabled = recording ? !(isRec && recording === row.dataset.slot) : !isRec && !has;
      }
    }
  }
  async function stopRec() {
    if (!recording) return;
    const ok = await CP.audio.rec.stop();
    recording = null;
    $('msg').textContent = ok ? '录好啦，可以试听。' : '没有录到声音，请再试一次。';
  }
  function openParent() {
    CP.audio.stopSay();
    $('p-name').value = save.name;
    for (const k in save.volume) $('p-' + k).value = save.volume[k];
    $('msg').textContent = HINT;
    $('parent').classList.add('open');
    refreshRec();
  }
  $('p-name').addEventListener('input', e => { save.name = e.target.value.trim().slice(0, 8); CP.persist(); });
  for (const k of ['music', 'sfx', 'voice']) $('p-' + k).addEventListener('input', e => {
    save.volume[k] = +e.target.value; CP.audio.setVolumes(save.volume); CP.persist();
  });
  let busy = false;
  for (const row of recRows) row.addEventListener('click', async e => {
    const act = e.target.dataset.act, s = row.dataset.slot;
    if (!act || busy) return;
    busy = true;
    try {
      if (act === 'rec' && recording) await stopRec();
      else if (act === 'rec') {
        $('msg').textContent = '正在打开麦克风……';
        if (await CP.audio.rec.start(s)) { recording = s; $('msg').textContent = '正在录音，说完点“停止”。'; }
        else $('msg').textContent = '无法使用麦克风，请检查浏览器的麦克风权限。';
      } else if (act === 'play') CP.audio.rec.play(s);
      else if (act === 'remove') { await CP.audio.rec.remove(s); $('msg').textContent = '已删除。'; }
      await refreshRec();
    } finally { busy = false; }
  });
  $('p-close').addEventListener('click', async () => {
    await stopRec();
    $('parent').classList.remove('open');
  });
})();
