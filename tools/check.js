// 检查角色和任务：npm run check（全部）或 npm run check -- <id> [<id>...]
// 用无头 Chrome 快进模拟，不用等真实时间；截图在系统临时目录 cloudpost-check/
const fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..'), out = path.join(os.tmpdir(), 'cloudpost-check');
const want = process.argv.slice(2);
let bad = 0;
const fail = m => { bad++; console.log('  ✗ ' + m); }, warn = m => console.log('  ! ' + m), pass = m => console.log('  ✓ ' + m);

(async () => {
  fs.mkdirSync(out, { recursive: true });
  console.log('登记');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const refs = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  const DIRS = ['heroes', 'forms', 'residents', 'islands', 'missions', 'plays', 'packs', 'flights', 'places', 'scenes'].filter(d => fs.existsSync(path.join(root, 'js', d)));
  for (const d of DIRS) for (const f of fs.readdirSync(path.join(root, 'js', d))) if (!refs.includes(`js/${d}/${f}`)) fail(`index.html 没有引用 js/${d}/${f}`);
  for (const f of refs) if (!fs.existsSync(path.join(root, f))) fail(`index.html 引用的 ${f} 不存在`);
  // 加载顺序：每一类都要排在前一类后面
  const ORDER = ['js/core.js', 'js/audio.js', 'js/art.js', 'js/heroes.js', 'js/heroes/', 'js/forms/', 'js/residents/', 'js/kit.js', 'js/islands/', 'js/missions/', 'js/plays/', 'js/packs/', 'js/flights/', 'js/places/', 'js/scenes/'];
  let top = -1;
  for (const f of refs) { const k = ORDER.findIndex(q => q.endsWith('/') ? f.startsWith(q) : f === q); if (k < 0) continue; if (k < top) fail(`${f} 的位置不对，要放在 ${ORDER[k + 1] || '最后'} 之前`); top = Math.max(top, k); }

  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, channel: process.env.CHROME ? undefined : 'chrome', args: ['--mute-audio'] });
  const url = pathToFileURL(path.join(root, 'index.html')).href;
  async function open(tall) {
    const page = await browser.newPage({ viewport: tall ? { width: 720, height: 1280 } : { width: 1280, height: 720 } });
    page.errs = new Set();
    page.on('pageerror', e => page.errs.add(e.message));
    await page.goto(url);
    await page.waitForFunction(() => window.CP && CP.sceneName === 'title', null, { timeout: 15000 }).catch(() => {});
    return page;
  }
  const page = await open();
  if (page.errs.size) { fail('页面加载报错：' + [...page.errs].join('；')); await browser.close(); process.exit(1); }
  const all = await page.evaluate(() => ({ lands: CP.lands.length, heroes: CP.heroIds, missions: Object.keys(CP.missions), forms: Object.fromEntries(CP.heroIds.map(k => [k, CP.hero.forms(k)])), plays: Object.fromEntries(Object.keys(CP.minigames).map(k => [k, CP.minigames[k].plays])), games: Object.keys(CP.minigames).filter(k => !CP.missions[k]), stories: Object.fromEntries(Object.keys(CP.minigames).map(k => [k, CP.minigames[k].stories.length])), tall: Object.keys(CP.minigames).filter(k => CP.minigames[k].tall) }));
  const unknown = want.filter(k => k !== 'explore' && k !== 'workshop' && k !== 'flight' && k !== 'places' && !all.heroes.includes(k) && !all.missions.includes(k) && !all.games.includes(k));
  if (unknown.length) fail('没有登记：' + unknown.join('、'));
  const pick = list => want.length ? list.filter(k => want.includes(k)) : list;
  if (!bad) pass(`${all.heroes.length} 位角色、${all.missions.length} 个任务都已登记`);

  // ───────── 台词 ─────────
  const text = await page.evaluate(ids => {
    const data = CP.voiceData || {}, r = {};
    for (const l of CP.lines) for (const who of l.who === 'hero' || !l.who ? CP.heroIds : [l.who]) (r[who] = r[who] || []).push(l.text);
    return { by: r, main: ids.filter(k => CP.hero.info[k].main), voiced: Object.keys(data) };
  }, all.heroes);

  // ───────── 角色 ─────────
  for (const id of pick(all.heroes)) {
    console.log('角色 ' + id);
    const r = await page.evaluate(async id => {
      const h = CP.hero.info[id], issues = [], hex = /^#[0-9a-f]{6}$/;
      for (const k of ['color', 'bg', 'ink', 'led']) if (!hex.test(h[k] || '')) issues.push(`${k} 要写成 6 位小写颜色`);
      for (const k of ['name', 'part', 'heli', 'head', 'rotor', 'hat', 'blade', 'tip']) if (!h[k]) issues.push(`缺 ${k}`);
      if (CP.heroIds.some(k => k !== id && CP.hero.info[k].name === h.name)) issues.push('名字和别的角色重复');
      if (issues.length) return { issues };
      CP.hero.warm(id); await new Promise(ok => setTimeout(ok, 1200));
      CP.paused = true;
      // 只看机身和起落架，量出最低点
      const c = document.createElement('canvas'); c.width = 900; c.height = 700;
      const x = c.getContext('2d', { willReadFrequently: true });
      CP.hero.draw(x, id, 450, 350, 1, { mode: 'heli' });
      const d = x.getImageData(0, 350, 900, 350).data; let low = 0;
      for (let y = 349; y > 0 && !low; y--) { let n = 0; for (let i = 0; i < 900; i++) if (d[(y * 900 + i) * 4 + 3] > 200) n++; if (n > 6) low = y; }
      // 用两帧像素检查机顶和翼尖是否同色同步，停在坪面时不应闪烁。
      if (id === 'xunxun' && h.wingLights.enabled) {
        const time = CP.time;
        const sample = (t, airborne) => {
          CP.time = t; x.clearRect(0, 0, c.width, c.height);
          CP.hero.draw(x, id, 450, 350, 1 / .56, { mode: 'heli', airborne });
          return [h.wingLights.left.plane, h.wingLights.right.plane, [32, -107], [100, -103]].map(([a, b]) => {
            const pixel = x.getImageData(450 + a, 350 + b, 1, 1).data;
            return Math.min(pixel[0], pixel[1], pixel[2]) > 200;
          });
        };
        try {
          const red = sample(.25, true), blue = sample(.75, true);
          if (red.some((on, i) => on !== (i % 2 === 1) || blue[i] === on)) issues.push('机顶和翼尖警灯没有同步交替');
          if (sample(.25, false).some(Boolean) || sample(.75, false).some(Boolean)) issues.push('降落后警灯还在闪');
        } finally { CP.time = time; }
      }
      // 形态总览
      const s = document.createElement('canvas'); s.width = 1500; s.height = 1000; const g = s.getContext('2d');
      g.fillStyle = '#cfeaf7'; g.fillRect(0, 0, 1500, 1000);
      const cell = (i, t, o, k = 1.1) => { const cx = 250 + i % 3 * 500, cy = 250 + Math.floor(i / 3) * 500; CP.hero.draw(g, id, cx, cy, k, o); g.fillStyle = '#22304d'; g.font = '700 26px sans-serif'; g.textAlign = 'center'; g.fillText(t, cx, cy + 235); };
      CP.hero.pad(g, 250, 250 + h.gear * 1.1, 1.1, {});
      cell(0, '飞行器（脚应贴着坪面）', { mode: 'heli' }); cell(1, '变身中', { morph: 0.6 }); cell(2, '机器人', { morph: 1, happy: true });
      cell(3, '超级形态', { morph: 1, sup: 1, power: 1 }); cell(4, '帽子和换色涂装', { mode: 'heli', hat: 'rain', paint: '#ff7f5c', happy: true });
      CP.hero.portrait(g, id, 1250, 700, 120, { happy: true }); CP.hero.reach(g, id, 1080, 900, 1400, 900, false);
      CP.paused = false;
      const [R, G, B] = [1, 3, 5].map(i => parseInt(h.color.slice(i, i + 2), 16)), mx = Math.max(R, G, B), mn = Math.min(R, G, B);
      const hue = mx === mn ? 0 : (mx === R ? (G - B) / (mx - mn) * 60 + 360 : mx === G ? 120 + (B - R) / (mx - mn) * 60 : 240 + (R - G) / (mx - mn) * 60) % 360;
      return { issues, low, gear: h.gear, pink: mx - mn > 50 && hue > 285 && hue < 350, png: s.toDataURL('image/png') };
    }, id);
    r.issues.forEach(fail);
    if (!r.png) continue;
    const f = path.join(out, `hero-${id}.png`);
    fs.writeFileSync(f, Buffer.from(r.png.split(',')[1], 'base64'));
    if (!r.low) fail('机身没有画出来');
    else if (Math.abs(r.low - r.gear) > 8) fail(`起落架高度 gear 是 ${r.gear}，实际约 ${r.low}，落地会${r.low < r.gear ? '悬空' : '陷进去'}`);
    else pass('机身已画出，起落架高度合适');
    for (const k of all.forms[id].slice(1)) { // 其他形态：三个阶段和头像
      const q = await page.evaluate(async ([id, k]) => {
        const h = CP.hero.look(id, k), issues = []; CP.hero.warm(id, k); await new Promise(ok => setTimeout(ok, 1200));
        if (!h.label || h.label === k) issues.push('没有写 name');
        if (!/^#[0-9a-f]{6}$/.test(h.color)) issues.push('color 要写成 6 位小写颜色');
        CP.paused = true;
        const s = document.createElement('canvas'); s.width = 1500; s.height = 1000; const g = s.getContext('2d', { willReadFrequently: true });
        CP.hero.draw(g, id, 450, 350, 1, { mode: 'heli', form: k });
        const d = g.getImageData(0, 350, 900, 350).data; let low = 0;
        for (let y = 349; y > 0 && !low; y--) { let n = 0; for (let i = 0; i < 900; i++) if (d[(y * 900 + i) * 4 + 3] > 200) n++; if (n > 6) low = y; }
        g.fillStyle = '#cfeaf7'; g.fillRect(0, 0, 1500, 1000);
        [[{ mode: 'heli' }, '直升机'], [{ morph: 0.6 }, '变身中'], [{ morph: 1, happy: true }, '机器人'], [{ morph: 1, sup: 1, power: 1 }, '超级形态'], [{ mode: 'heli', hat: 'rain', happy: true }, '戴帽子']].forEach(([o, t], i) => {
          const x = 250 + i % 3 * 500, y = 250 + Math.floor(i / 3) * 500; CP.hero.draw(g, id, x, y, 1.1, { ...o, form: k }); g.fillStyle = '#22304d'; g.font = '700 26px sans-serif'; g.textAlign = 'center'; g.fillText(t, x, y + 235); });
        CP.hero.portrait(g, id, 1250, 720, 120, { happy: true, form: k }); CP.paused = false;
        return { issues, low, gear: h.gear, name: h.label, png: s.toDataURL('image/png') };
      }, [id, k]);
      q.issues.forEach(m => fail(`形态 ${k}：${m}`));
      if (Math.abs(q.low - q.gear) > 8) warn(`形态 ${k}：最低点约 ${q.low}，起落架 gear 是 ${q.gear}；如果是浮筒之类的东西垫在下面，把 gear 改成 ${q.low}`);
      const f = path.join(out, `hero-${id}-${k}.png`); fs.writeFileSync(f, Buffer.from(q.png.split(',')[1], 'base64'));
      if (!q.issues.length) pass(`形态 ${k}（${q.name}）已画出`); console.log('  → 看图 ' + f);
    }
    if (r.pink) warn('代表色偏粉紫，本项目不用粉紫色直升机');
    console.log('  → 看图 ' + f);
  }

  // ───────── 任务 ─────────
  async function trial(id, level, two, tall, play = 'main', row = -1) { // row ≥ 0：几幕连着玩的第几种安排
    const p = await open(tall);
    try {
      const r = await p.evaluate(async ([id, level, two, play, row]) => {
        const story = row >= 0, acts = story ? CP.minigames[id].stories[row].length : 1, skilled = play === '会玩'; if (story) play = undefined;
        CP.paused = true; CP.audio.stopSay();
        const m = CP.missions[id] || { host: 'rain', ground: 'rain', name: '小岛' }, RES = CP.art.residentIds(), LAND = Object.keys(CP.islands), issues = [], warn = [];
        for (const k of [m.by, ...(m.crew || [])]) if (k && !CP.heroIds.includes(k)) issues.push(`by 里没有这个角色：${k}`);
        if (!RES.includes(m.host)) issues.push(`host 要用现有居民：${RES.join(' ')}`);
        if (!LAND.includes(m.ground)) issues.push(`ground 要用现有场景：${LAND.join(' ')}`);
        for (const k of [m.by, ...(m.crew || [])]) if (k && m.form && !CP.hero.forms(k).includes(m.form)) warn.push(`${k} 没有形态 ${m.form}，会用平时的样子`);
        if (!m.name || m.name.length > 5) issues.push('name 要 1~5 个字，太长按钮放不下');
        if (issues.length) return { issues };
        if (m.by) CP.save.hero = m.by;
        const c = document.createElement('canvas'); c.width = CP.W; c.height = CP.H; const ctx = c.getContext('2d');
        let seed = 7 + level * 13 + (two ? 5 : 0), done = 0, t = 0, shot = '', said = 0, path = null, wait = 0.5;
        const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a);
        const g = CP.minigames[id].create({ level, times: story ? row : play === 'main' ? 0 : 1, play, two, say: () => { said++; return Promise.resolve(); }, done: () => done++ });
        CP.hero.warm(CP.save.hero);
        const dt = 1 / 30;
        // 会玩的孩子：想一秒，再照着小手的位置点或拖
        let H = null, p0 = 0, press = false, tick = 0, px = [0, 0]; if (skilled) CP.art.hand = (c2, x, y) => { H = [x, y]; };
        const where = p => { H = null; g.guide(ctx, p); return H; };
        const kid = () => {
          if (press) { p0 += dt; const h = where(p0), still = h && Math.hypot(h[0] - press[0], h[1] - press[1]) < 24; if (h && !still) g.move(...(px = h)); if (!h || (!still && p0 > 2.1) || (still && p0 > (tick % 3 ? 0.6 : 3.5))) { g.up(...px); press = false; wait = 1; } }
          else if ((wait -= dt) < 0) { const h = where(0.3); if (h) { press = px = h; p0 = 0.3; tick++; g.down(...h); } else wait = 0.2; }
        };
        // 随机乱点乱划，模拟还不会玩的孩子
        for (let i = 0; t < 180 * acts && !done; i++) {
          t += dt; CP.time += dt;
          if (skilled) kid(); else if (path) { path.k = Math.min(1, path.k + dt / path.d); const [x, y] = [0, 1].map(j => path.a[j] + (path.b[j] - path.a[j]) * path.k); if (g.move) g.move(x, y); if (path.k === 1) { if (g.up) g.up(x, y); path = null; wait = R(0.1, 0.4); } }
          else if ((wait -= dt) < 0) {
            const a = [R(60, CP.W - 60), R(130, CP.H - 30)];
            g.down(...a);
            if (rnd() < 0.5) { if (g.up) g.up(...a); wait = R(0.1, 0.4); } else path = { a, b: [R(60, CP.W - 60), R(130, CP.H - 30)], k: 0, d: R(0.25, 0.9) };
          }
          g.update(dt);
          if (i % 5 === 0) g.draw(ctx);
          if (i % 30 === 0) await new Promise(ok => setTimeout(ok)); // 让台词回调和贴图加载有机会执行
          if (!shot && t > (story ? 60 : 14)) { g.draw(ctx); shot = c.toDataURL('image/png'); }
        }
        if (!shot) { g.draw(ctx); shot = c.toDataURL('image/png'); }
        const sec = Math.round(t);
        if (done) for (let i = 0; i < 60; i++) g.update(dt); // 完成后不能再报一次
        // 停手不动：要有提示语，不能报错
        const h0 = said; const idle = CP.minigames[id].create({ level, times: story ? row : 1, play, two, say: () => { said++; return Promise.resolve(); }, done() {} });
        for (let i = 0; i < 30 * 30; i++) { CP.time += dt; idle.update(dt); if (i % 10 === 0) idle.draw(ctx); if (i % 60 === 0) await new Promise(ok => setTimeout(ok)); }
        return { issues, warn, done, sec, hints: said - h0, shot };
      }, [id, level, two, play, row]);
      return { ...r, errs: [...p.errs] };
    } catch (e) { return { issues: ['运行报错：' + e.message.split('\n').slice(0, 3).join(' ')], errs: [...p.errs] }; }
    finally { await p.close(); }
  }
  // 走一遍正式流程：亮相 → 任务 → 庆祝 → 奖章
  async function flow(id) {
    const p = await open();
    try {
      await p.evaluate(id => { const m = CP.missions[id]; if (m.by) CP.save.hero = m.by; CP.go('ready', { id }); }, id);
      await p.waitForFunction(() => CP.sceneName === 'game', null, { timeout: 15000 });
      await p.evaluate(id => { CP.go('party', { id }); }, id);
      await p.waitForFunction(() => CP.sceneName === 'party', null, { timeout: 8000 });
      await p.waitForTimeout(1500);
      await p.screenshot({ path: path.join(out, `mission-${id}-party.png`) });
      const n = await p.evaluate(id => CP.save.medals[id], id);
      await p.evaluate(() => CP.go('book')); await p.waitForTimeout(900);
      return n === 1 && !p.errs.size ? '' : `奖章 ${n}，报错 ${[...p.errs].join('；') || '无'}`;
    } catch (e) { return e.message.split('\n')[0]; } finally { await p.close(); }
  }
  // ───────── 云海探索：从天心岛出发，照提示点，找到一座岛并送到好天气 ─────────
  if (!want.length || want.includes('explore')) {
    console.log('云海 explore');
    await Promise.all([false, true].map(async tall => {
      const p = await open(tall), name = tall ? '竖屏' : '横屏';
      const r = await p.evaluate(async () => {
        CP.save.lands = {}; CP.go('explore', {});
        for (let i = 0; i < 200 && CP.sceneName !== 'explore'; i++) await new Promise(ok => setTimeout(ok, 20));
        CP.paused = true;
        const s = CP.scenes.explore, ids = CP.lands.map(l => l.id), issues = [], ctx = document.createElement('canvas').getContext('2d');
        if (new Set(ids).size !== ids.length) issues.push('小岛 id 重复');
        for (const l of CP.lands) if (!l.name || !l.say || l.say.length > 30 || l.col.length !== 3) issues.push(`${l.id} 缺名字、台词（30 字以内）或三种颜色`);
        for (let i = -40; i < 40; i++) for (let j = -40; j < 40; j++) { const a = CP.world.at(i, j); if (a) for (const [x, y] of [[i + 1, j], [i, j + 1]]) { const b = CP.world.at(x, y); if (b && b.land === a.land) issues.push(`挨着的两座都是${a.land.name}`); } }
        let sec = 0; const top = () => Math.max(0, ...Object.values(CP.save.lands).map(v => v[1]));
        while (sec < 90 && top() < 2) { const g = s.guide(); if (g) { s.down(...g); s.update(1 / 60); s.up(...g); } for (let k = 0; k < 60; k++) { CP.time += 1 / 60; sec += 1 / 60; s.update(1 / 60); } s.draw(ctx); await 0; }
        CP.persist(); const kept = JSON.stringify(CP.save.lands);
        return { issues: [...new Set(issues)], top: top(), sec, kept };
      });
      if (r.issues.length || r.top < 2) fail(`${name}：${[...r.issues, r.top < 2 ? '90 秒内没有送到好天气' : ''].filter(Boolean).join('；')}`); else pass(`${name}：约 ${Math.round(r.sec)} 秒认识了第一座岛 ${r.kept}`);
      await p.evaluate(() => { CP.paused = false; }); await p.waitForTimeout(600); await p.screenshot({ path: path.join(out, `explore${tall ? '-竖' : ''}.png`) });
      if (!tall) {
        await p.evaluate(() => { CP.paused = true; const n = Math.ceil(CP.lands.length / 4), c = document.createElement('canvas'); c.width = 1280; c.height = n * 260; c.style = 'position:fixed;left:0;top:0;z-index:99;background:#8fd6ee'; document.body.append(c); const x = c.getContext('2d'); CP.lands.forEach((l, i) => CP.world.drawLand(x, l, 160 + i % 4 * 320, 170 + Math.floor(i / 4) * 260, 1.1, 2)); });
        await p.setViewportSize({ width: 1280, height: Math.ceil(all.lands / 4) * 260 }); await p.screenshot({ path: path.join(out, 'explore-小岛.png') });
      }
      // 地图：拖着看，不能误进小岛；看得到远处的岛；点气泡回到中间
      const m = await open(tall), scene = () => m.evaluate(() => CP.sceneName);
      await m.evaluate(() => CP.go('map', {})); await m.waitForFunction(() => CP.sceneName === 'map'); await m.waitForTimeout(700);
      const [hx, hy] = tall ? [360, 640] : [640, 405], drag = async (dx, dy) => { await m.mouse.move(hx, hy); await m.mouse.down(); for (let i = 1; i <= 10; i++) { await m.mouse.move(hx + dx * i / 10, hy + dy * i / 10); await m.waitForTimeout(16); } await m.mouse.up(); await m.waitForTimeout(900); };
      await drag(-300, 0); await drag(-300, -200); await drag(-300, 0);
      const seen = await m.evaluate(() => [CP.scenes.map.far().length, CP.scenes.map.back()]); await m.screenshot({ path: path.join(out, `map-拖动${tall ? '-竖' : ''}.png`) });
      if (await scene() !== 'map') fail(`${name}：拖动地图误进了 ${await scene()}`); else if (!seen[0] || !seen[1]) fail(`${name}：拖动后没有看到远处的岛或回家气泡`);
      else { await m.mouse.click(seen[1].x, seen[1].y); await m.waitForTimeout(1500); if (await m.evaluate(() => CP.scenes.map.back())) fail(`${name}：点气泡没有回到天心岛`); else { await m.mouse.click(hx, hy); await m.waitForTimeout(1000); if (await scene() !== 'hangar') fail(`${name}：点天心岛没有进机库`); else pass(`${name}：地图能拖、能回家、不误点`); } }
      if (m.errs.size) fail(`${name}地图报错：` + [...m.errs].join('；')); await m.close();
      if (p.errs.size) fail(`${name}报错：` + [...p.errs].join('；')); await p.close();
    }));
  }

  // ───────── 飞行事件：会玩的跟着小手做，不理会的自己过去；横竖各跑一遍，做到一半还转一次屏幕 ─────────
  // npm run check -- flight 全部；EVENTS=storm,bird 只跑这几件；截图 flight-<id>.jpg、flight-<id>-竖.jpg 各两格：做到一半、完成
  if (!want.length || want.includes('flight')) {
    console.log('飞行事件');
    const ps = await Promise.all([open(), open(true)]), p = ps[0], only = (process.env.EVENTS || '').split(',').filter(Boolean);
    const defs = await p.evaluate(() => Object.values(CP.flights.events).map(o => [o.id, o.at ? o.at[0] : 'rain', o.who ? o.who[0] : 'anan', 0]).concat(Object.values(CP.flights.sights).map(o => [o.id, o.at ? o.at[0] : 'rain', o.who ? o.who[0] : 'anan', 1])));
    let good = 0;
    for (const [id, land, who, isSight] of defs.filter(d => !only.length || only.includes(d[0]))) {
      const rs = await Promise.all(ps.map((page, k) => page.evaluate(async ([id, land, who, isSight, tall]) => {
        const s = CP.scenes.fly, F = 1 / 60, notes = [], sheet = document.createElement('canvas'); sheet.width = tall ? 810 : 1280; sheet.height = tall ? 720 : 360; const sc = sheet.getContext('2d'); let ms = 0, times = 0, cell = 0;
        CP.paused = true; CP.save.hero = who; CP.hero.warm(who); await new Promise(ok => setTimeout(ok, 250));
        const size = tall => { CP.tall = tall; CP.W = tall ? 720 : 1280; CP.H = tall ? 1280 : 720; };
        const turn = tall => { if (CP.tall !== tall) { size(tall); for (const f of CP.stages || []) f(); } };
        const shot = () => { const c = document.createElement('canvas'); c.width = CP.W; c.height = CP.H; const x = c.getContext('2d'), t = performance.now(); s.draw(x); ms += performance.now() - t; times++; if (CP.tall) sc.drawImage(c, cell % 2 * 405, 0, 405, 720); else sc.drawImage(c, cell % 2 * 640, 0, 640, 360); cell++; };
        const run = (tall, mode) => { // mode：play 照着小手做；lazy 不动
          turn(tall); s.enter({ id: land }); for (let i = 0; i < 90; i++) { CP.time += F; s.update(F); } s.force(id); let t = 0, half = false, last = null, near = 1e9;
          for (; t < 30; t += F) {
            CP.time += F; const q = s.probe(); if (isSight ? !q.sight || q.sight.id !== id : !q.ev) break;
            if (mode === 'play') {
              if (isSight) { if (t > 3 && !half && q.sight.x > 60 && q.sight.x < CP.W - 60) { half = true; shot(); s.poke(q.sight.x, q.sight.y); for (let i = 0; i < 20; i++) { CP.time += F; s.update(F); } shot(); } }
              else if (!q.ev.over) { const h = q.ev.hand; if (!h) { if (!half) last = '一直没有小手'; } else if (h.tap) { if (Math.floor(t * 2) !== Math.floor((t - F) * 2)) { s.down(h.x, h.y); s.up(h.x, h.y); } } else { s.down(q.x + 300, q.y); s.move(h.x, h.y); s.up(h.x, h.y); } if (!half && q.ev.t > 2.6) { half = true; shot(); } }
              else if (q.ev.over > 0.7 && cell % 2 === (half ? 1 : 0)) { if (!half) { shot(); half = true; } shot(); last = 'ok'; }
            }
            if (mode === 'flip' && t > 2 && t < 2 + F) { size(!tall); for (const f of CP.stages || []) f(); s.flip(); }
            s.update(F); if (mode !== 'play' && Math.floor(t * 6) !== Math.floor((t - F) * 6)) { const c = document.createElement('canvas'); c.width = CP.W; c.height = CP.H; s.draw(c.getContext('2d')); }
          }
          return [t, last, half];
        };
        // 等了好一会儿才动手，也要在眼前做完，不能做到一半飘走
        const late = (tall, wait) => {
          s.enter({ id: land }); for (let i = 0; i < 90; i++) { CP.time += F; s.update(F); } s.force(id); let n = 0;
          for (let t = 0; t < 40; t += F) {
            CP.time += F; const q = s.probe(); if (!q.ev) return '没做完就飘走了'; if (q.ev.over) return q.ev.off < -5 ? '在画面外才完成' : '';
            const h = q.ev.t > wait && q.ev.hand; if (h) { if (h.tap) { if (n++ % 60 === 0) { s.down(h.x, h.y); s.up(h.x, h.y); } } else { s.down(q.x + 300, q.y); s.move(h.x, h.y); s.up(h.x, h.y); } }
            s.update(F);
          } return '40 秒还没完';
        };
        if (isSight) { const [t, , half] = run(tall, 'play'); if (!half) notes.push('没有飘到能点的地方'); if (t >= 30) notes.push('30 秒还没飘走'); }
        else {
          const [t, last] = run(tall, 'play'); if (last !== 'ok') notes.push(`${tall ? '竖' : '横'}版照着小手做没有完成（${last || t.toFixed(1) + ' 秒'}）`); else if (t > 13) notes.push(`${tall ? '竖' : '横'}版要 ${t.toFixed(0)} 秒，偏久`);
          for (const wait of [6.5, 7.5, 8.5]) { const w = late(tall, wait); if (w) notes.push(`${tall ? '竖' : '横'}版第 ${wait} 秒才动手：${w}`); }
          const [z] = run(tall, 'lazy'); if (z > 15) notes.push(`不理会时 ${z.toFixed(0)} 秒才过去`); run(tall, 'flip');
        }
        turn(tall); return { notes, ms: ms / Math.max(1, times), img: sheet.toDataURL('image/jpeg', 0.85) };
      }, [id, land, who, isSight, !!k]).catch(e => ({ notes: ['报错：' + e.message.split('\n')[0]] }))));
      rs.forEach((r, k) => { if (r.img) fs.writeFileSync(path.join(out, `flight-${id}${k ? '-竖' : ''}.jpg`), Buffer.from(r.img.split(',')[1], 'base64')); });
      const notes = rs.flatMap(r => r.notes); if (notes.length) fail(`${id}：` + notes.join('；')); else good++;
    }
    for (const q of ps) { if (q.errs.size) fail('飞行事件报错：' + [...q.errs].join('；')); await q.close(); } pass(`${good} 件通过，截图 flight-*.jpg`);
  }
  // ───────── 任务小岛：每个任务都有地标，地图上点得到、飞得到；机库按钮带路 ─────────
  if (!want.length || want.includes('places')) {
    console.log('任务小岛');
    await Promise.all([false, true].map(async tall => {
      const p = await open(tall), name = tall ? '竖版' : '横版', bad = [];
      const go = async args => { await p.evaluate(a => CP.go('map', a), args); await p.waitForFunction(() => CP.sceneName === 'map'); await p.waitForTimeout(1100); };
      await go({}); bad.push(...await p.evaluate(() => Object.values(CP.places).filter(q => q.draw.name === 'plain').map(q => q.id + ' 还没有画地标')));
      const sites = await p.evaluate(() => CP.scenes.map.sites()), inside = Object.keys(sites).filter(k => sites[k][2]);
      for (const a of Object.keys(sites)) for (const b of Object.keys(sites)) if (a < b && Math.hypot(sites[a][0] - sites[b][0], sites[a][1] - sites[b][1]) < 110) bad.push(`${a} 和 ${b} 挨得太近`);
      await p.screenshot({ path: path.join(out, `places-地图${tall ? '-竖' : ''}.png`) });
      for (const id of inside) { await go({}); const q = await p.evaluate(id => CP.scenes.map.sites()[id], id); await p.mouse.click(q[0], q[1]); await p.waitForTimeout(120); const to = await p.evaluate(() => CP.scenes.map.trip()); if (to !== id) bad.push(`点 ${id} 却去了 ${to || '别处'}`); }
      for (const id of Object.keys(sites).filter(k => !sites[k][2])) { // 在屏幕外的：换成擅长的主角，点边上的指路气泡
        await p.evaluate(id => { const m = CP.missions[id]; CP.save.medals = {}; for (const k in CP.missions) if (k !== id) CP.save.medals[k] = 5; if (m.by) CP.save.hero = m.by; }, id); await go({}); const pin = await p.evaluate(id => CP.scenes.map.pins().find(q => q.id === id), id);
        if (!pin) { bad.push(`${id} 在屏幕外，又没有指路气泡`); continue; } await p.screenshot({ path: path.join(out, `places-${id}${tall ? '-竖' : ''}.png`) }); await p.mouse.click(pin.x, pin.y); await p.waitForTimeout(120); const to = await p.evaluate(() => CP.scenes.map.trip()); if (to !== id) bad.push(`点气泡去 ${id} 却去了 ${to || '别处'}`);
      }
      await p.waitForFunction(() => CP.sceneName === 'ready' || CP.sceneName === 'game', null, { timeout: 8000 }).catch(() => bad.push('飞到了却没有开始任务'));
      await p.evaluate(() => { CP.save.medals = {}; CP.flow.start('sea'); }); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, `places-飞过去${tall ? '-竖' : ''}.png`) });
      await p.waitForFunction(() => CP.sceneName === 'ready', null, { timeout: 8000 }).catch(() => bad.push('从机库出发没有到')); await p.waitForTimeout(1700); await p.screenshot({ path: path.join(out, `places-亮相${tall ? '-竖' : ''}.png`) });
      if (p.errs.size) bad.push('报错：' + [...p.errs].join('；')); if (bad.length) fail(`${name}：` + bad.join('；')); else pass(`${name}：${inside.length} 座在眼前，其余有指路气泡，都飞得到`); await p.close();
    }));
  }

  for (const id of pick([...all.games, ...all.missions])) {
    const job = all.missions.includes(id), tall = all.tall.includes(id);
    console.log((job ? '任务 ' : '小岛 ') + id);
    if (!tall) warn('还没有竖版排版，竖着拿时会横着显示');
    // 几页并行；第四个数是不是竖版
    const runs = [[0, false], [1, false], [2, false], [0, true], ...(tall ? [[1, false, true], [0, true, true]] : [])];
    for (const w of all.plays[id].slice(1)) runs.push([0, false, false, w], [1, false, tall, w]); // 附加玩法
    for (let k = 0; k < all.stories[id]; k++) runs.push([k % 3, false, tall && k % 2 === 0, '会玩', k]); // 几幕连着玩：量一量会玩的孩子要多久
    if (all.stories[id]) runs.push([0, true, tall, '乱点', 0]);
    const [no, of] = (process.env.PART || '1/1').split('/').map(Number); // PART=2/3：只跑这个关卡的第 2 份，方便分几个窗口同时跑
    for (let i = runs.length; i--;) if (i % of !== no - 1) runs.splice(i, 1);
    const rs = [], f = job && no === 1 ? await flow(id) : ''; let next = 0;
    await Promise.all(Array.from({ length: 5 }, async () => { while (next < runs.length) { const i = next++; rs[i] = await trial(id, ...runs[i]); } })); // 最多同时 5 页
    rs.forEach((r, i) => {
      const tag = `${runs[i][2] ? '竖版' : ''}难度 ${runs[i][0]}${runs[i][1] ? '（两人）' : ''}${runs[i][3] ? `（${runs[i][4] >= 0 ? `连玩 ${runs[i][4] + 1}，` : '玩法 '}${runs[i][3]}）` : ''}`;
      const probs = [...new Set([...r.issues, ...r.errs])]; for (const m of r.warn || []) warn(m);
      if (probs.length) return fail(tag + '：' + probs.join('；'));
      if (r.shot) fs.writeFileSync(path.join(out, `mission-${id}-${(i * of) + no - 1}.png`), Buffer.from(r.shot.split(',')[1], 'base64'));
      if (!r.done) fail(`${tag}：${runs[i][4] >= 0 ? '9 分钟' : '乱点 180 秒'}还没完成，要加兜底`);
      else if (r.done > 1) fail(`${tag}：完成了 ${r.done} 次`);
      else if (!r.hints) fail(`${tag}：停手不动时没有提示语`);
      else if (runs[i][4] >= 0) { pass(`${tag}：约 ${r.sec} 秒完成`); if (runs[i][3] === '会玩' && (r.sec < 60 || r.sec > 270)) warn('几幕连着玩，会玩的孩子按提示一路做完宜在 1~4 分钟'); }
      else { pass(`${tag}：乱点约 ${r.sec} 秒完成`); if (r.sec > 120) warn('偏久，建议放宽判定'); if (r.sec < 10) warn('偏短，孩子可能觉得没玩够'); }
    });
    if (f) fail('正式流程：' + f); else if (job) pass('亮相 → 任务 → 庆祝 → 奖章');
    console.log(`  → 看图 ${path.join(out, `mission-${id}-*.png`)}`);
  }

  // ───────── 叮当工厂：每位主角、每个区、每张小签都点一遍；奖励表齐不齐 ─────────
  if (!want.length || want.includes('workshop')) {
    console.log('工厂 workshop');
    const reg = await page.evaluate(() => {
      const H = CP.hero, issues = [], src = id => CP.islands[id] || CP.missions[id];
      for (const [kind, box] of [['零件', H.parts], ['花纹', H.patterns], ['贴花', H.decals]]) for (const d of Object.values(box)) if (d.from && !src(d.from.id)) issues.push(`${kind} ${d.id} 的来源 ${d.from.id} 没有登记`);
      for (const d of Object.values(H.parts)) { if (!d.icon && !d.rotor) issues.push(`零件 ${d.id} 缺 icon`); if (!d.rotor && !d.over && !d.under && !d.live && !d.liveUnder) issues.push(`零件 ${d.id} 什么都没画`); }
      for (const [id, m] of Object.entries(CP.missions)) for (const who of (m.by ? [m.by] : m.crew || CP.heroIds).filter(k => H.partsOf(k).length)) if (!H.prizes(id, 1, who).length) issues.push(`${who} 第一次完成任务 ${id} 没有零件或花纹奖励`);
      for (const id of Object.keys(CP.islands)) if (!H.prizes(id, 1).length && !H.prizes(id, 2).length) issues.push(`小岛 ${id} 没有零件或花纹奖励`);
      for (const who of CP.heroIds.filter(k => H.partsOf(k).length)) { // 零件是专属的：每位主角每个位置都要有自己的一套，第一件一开始就有
        for (const slot of H.slots) { const own = H.partsOf(who, slot); if (own.length < 3) issues.push(`${who} 的 ${slot} 只有 ${own.length} 件零件，要 3 件`); if (own.length && !own.some(d => !d.from)) issues.push(`${who} 的 ${slot} 没有一开始就有的零件`); }
        for (const f of H.forms(who)) if (H.partsOf(who, 'land').some(d => d.swap) && !H.look(who, f).part.legs) issues.push(`${who} 的样子 ${f} 没有把原装起落架单独写成 legs，换起落架时会叠在一起`);
      }
      if (!Object.values(H.patterns).some(d => !d.from)) issues.push('没有一开始就有的花纹');
      for (const id of CP.heroIds) { const h = H.info[id]; if (!h.decal) issues.push(`${id} 没写贴花位置 decal`); }
      return { issues, none: CP.heroIds.filter(k => !H.partsOf(k).length), n: [H.parts, H.patterns, H.decals].map(b => Object.keys(b).length) };
    });
    reg.issues.forEach(fail); if (reg.none.length) warn(`${reg.none.join('、')} 还没有自己的零件，工厂里不会出现改装台`);
    { // 零件贴图有没有画出取景框
      const cut = await page.evaluate(async () => { const H = CP.hero, all = []; for (const id of CP.heroIds) for (const f of H.forms(id)) { const own = H.partsOf(id), go = () => { const c = document.createElement('canvas').getContext('2d'); for (const d of own) H.draw(c, id, 0, 0, 1, { form: f, paint: '', pat: '', parts: { [d.slot]: d.id } }); }; go(); await new Promise(r => setTimeout(r, 900)); all.push(...H.cut(id, f)); } return all; });
      cut.forEach(fail);
    } if (!reg.issues.length) pass(`${reg.n[0]} 件零件、${reg.n[1]} 种花纹、${reg.n[2]} 张贴花，来源都对得上`);
    await Promise.all([false, true].map(async tall => {
      const p = await open(tall), name = tall ? '竖屏' : '横屏', probs = new Set();
      try {
        await p.evaluate(() => CP.go('workshop', {})); await p.waitForFunction(() => CP.sceneName === 'workshop'); await p.evaluate(() => { CP.paused = true; }); // 停下页面自己的绘制，只画检查要看的
        for (const full of [false, true]) { // 先是什么都没得到的新存档，再是全都得到了
          if (full) await p.evaluate(() => { for (const id in CP.islands) CP.save.stickers[id] = 3; for (const id in CP.missions) CP.save.medals[id] = 3; CP.save.stars = 999; });
          for (const id of pick(all.heroes).length ? pick(all.heroes) : all.heroes) {
            await p.evaluate(id => CP.flow.setHero(id), id);
            const zones = await p.evaluate(() => CP.scenes.workshop.zones());
            if (zones.length > 4) probs.add('分区超过 4 个');
            for (const zone of zones) {
              const tabs = await p.evaluate(z => CP.scenes.workshop.tabs(z), zone);
              if (tabs.length > 4) probs.add(`${zone} 的小签超过 4 张`);
              for (const tab of tabs.length ? tabs : ['']) {
                for (let page = 0; page < 4; page++) {
                  const r = await p.evaluate(async ([zone, tab, page, full]) => {
                    const ws = CP.scenes.workshop, at = ws.show(zone, tab, page), q = ws.probe(), all = [...q.zones, ...q.tabs, ...q.cells], out = at === zone + '/' + tab ? [] : ['没有翻到这一页，停在 ' + at], cv = window.checkCanvas || (window.checkCanvas = Object.assign(document.createElement('canvas'), { width: CP.W, height: CP.H })), g = cv.getContext('2d'); // 只用一张画布，免得内存越堆越多
                    for (let i = 0; i < all.length; i++) {
                      const [x, y] = all[i]; if (x < 55 || y < 55 || x > CP.W - 55 || y > CP.H - 55) out.push('有格子出了屏幕');
                      for (let j = 0; j < i; j++) if (Math.hypot(x - all[j][0], y - all[j][1]) < 110) out.push('两个能点的东西挨得太近（不到 110）');
                    }
                    if (full && q.cells.some(c => c[2])) out.push('全都得到了，还有锁着的格子');
                    for (const c of q.cells) if (!c[3]) { ws.down(c[0], c[1]); ws.update(0.05); ws.draw(g); const a = ws.asking(); if (c[2] && a !== 'ok') out.push('点了锁着的格子，没有说明怎么得到'); }
                    return { out, more: q.cells.some(c => c[3]) };
                  }, [zone, tab, page, full]);
                  r.out.forEach(m => probs.add(`${id} ${zone}/${tab || '-'}：${m}`));
                  if (!r.more) break;
                }
              }
            }
          }
        }
        await p.evaluate(() => { CP.paused = false; }); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, `workshop-${tall ? 'tall' : 'wide'}.png`) });
        const kept = await p.evaluate(() => { CP.persist(); return JSON.parse(localStorage.getItem('cloud-post-v1')).looks; });
        if (!kept || !Object.keys(kept).length) probs.add('打扮没有存下来');
        for (const e of p.errs) probs.add(e);
      } catch (e) { probs.add(e.message.split('\n')[0]); } finally { await p.close(); }
      if (probs.size) fail(`${name}：${[...probs].slice(0, 6).join('；')}`); else pass(`${name}：每位主角的每个区、每张小签都点过，格子不挤、不出屏幕`);
    }));
    console.log(`  → 看图 ${path.join(out, 'workshop-*.png')}`);
  }

  // ───────── 文字与配音 ─────────
  console.log('台词');
  const NO = /失败|输了|扣分|倒计时|来不及|笨|太慢|快点/;
  const seen = new Set(), voiced = new Set(text.voiced);
  for (const who in text.by) for (const t of text.by[who]) {
    if (seen.has(t)) continue; seen.add(t);
    if (NO.test(t)) warn(`不适合孩子的说法（${who}）：${t}`);
    if (t.length > 32) warn(`有点长（${who}，${t.length} 字）：${t}`);
  }
  for (const who in text.by) {
    const f = path.join(root, `js/voices-${who}.js`), extra = all.heroes.includes(who) && !text.main.includes(who);
    const src = extra ? (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '') : '';
    const lack = [...new Set(text.by[who])].filter(t => extra ? !src.includes(JSON.stringify(who + '|' + t)) : !voiced.has(who + '|' + t));
    if (lack.length) warn(`${who} 还有 ${lack.length} 句没有配音，会用系统语音`);
  }
  await browser.close();
  console.log(bad ? `\n有 ${bad} 处要修` : '\n全部通过');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
