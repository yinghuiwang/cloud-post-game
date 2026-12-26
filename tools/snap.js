// 改架构时用：确认画面和玩法一点没变
//   npm run snap -- save [筛选词]   改之前，存一份基准
//   npm run snap -- diff [筛选词]   改之后，逐点对比；不一样的会并排存成图
// 时间、随机数都固定，声音不出，所以同样的代码每次画出来完全相同。图在系统临时目录 cloudpost-snap/，可用环境变量 SNAP_DIR 改
const fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..'), dir = process.env.SNAP_DIR || path.join(os.tmpdir(), 'cloudpost-snap');
const [mode, word = ''] = process.argv.slice(2);
if (!['save', 'diff'].includes(mode)) { console.error('用法：npm run snap -- save|diff [筛选词]'); process.exit(1); }

// 在页面脚本之前运行：接管时钟和随机数
function freeze(save) {
  let seed = 1, now = 1000, cb = null;
  Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  window.requestAnimationFrame = f => { cb = f; return 1; };
  performance.now = () => now;
  Object.defineProperty(document, 'hidden', { get: () => false });
  localStorage.setItem('cloud-post-v1', JSON.stringify(save));
  const nap = ms => new Promise(ok => setTimeout(ok, ms));
  const step = ms => { const f = cb; now += ms; f && f(now); };
  window.SNAP = {
    seed: n => { seed = n; },
    async mute() { CP.audio.say = () => new Promise(() => {}); for (const k of ['preload', 'sfx', 'music', 'note', 'stopSay']) CP.audio[k] = () => {}; CP.audio.loadVoice = () => Promise.resolve(); CP.speaking = ''; },
    // 往前走 s 秒；act(i) 每帧先执行
    async run(s, act) { for (let i = 0; i < s * 30; i++) { if (act) act(i); step(1000 / 30); if (i % 15 === 0) await nap(0); } },
    // 等贴图到齐：原地重画，连续三次一样才算数（电脑忙时高清贴图会晚到）
    async shot() {
      const c = document.getElementById('game'); let last = '', same = 0;
      for (let i = 0; i < 40 && same < 3; i++) { await nap(80); step(0); const d = c.toDataURL('image/png'); same = d === last ? same + 1 : 0; last = d; }
      return last;
    }
  };
}
// 每个用例返回 [[名字, 图], …]
const CASES = {
  async hero(id) {
    CP.hero.warm(id); await new Promise(ok => setTimeout(ok, 900));
    const c = document.createElement('canvas'); c.width = 2000; c.height = 1600; const g = c.getContext('2d'); g.fillStyle = '#cfeaf7'; g.fillRect(0, 0, 2000, 1600);
    const list = [{ mode: 'heli' }, { morph: 0.2 }, { morph: 0.45 }, { morph: 0.6 }, { morph: 0.8 }, { mode: 'robot', happy: true }, { morph: 1, sup: 0.3 }, { morph: 1, sup: 0.55 }, { morph: 1, sup: 0.7, power: 0.5 }, { morph: 1, sup: 0.85, power: 1 },
      { morph: 1, sup: 1, power: 1, happy: true }, { mode: 'heli', hat: 'stars', paint: '#ff7f5c', happy: true }, { morph: 1, hat: 'rain', sleepy: true }, { mode: 'heli', talk: true, tilt: 0.2 }, { morph: 1, noArm: true, talk: true }];
    list.forEach((o, i) => CP.hero.draw(g, id, 200 + i % 5 * 400, 230 + Math.floor(i / 5) * 400, 0.95, o));
    CP.hero.portrait(g, id, 200, 1400, 110, { happy: true }); CP.hero.reach(g, id, 450, 1400, 800, 1350, true);
    return [['形态', c.toDataURL('image/png')]];
  },
  async scene(name, params, marks, taps) {
    const out = []; SNAP.seed(77);
    CP.go(name, params); let t = 0;
    for (const m of marks) {
      await SNAP.run(m - t, i => { const q = taps && taps.find(q => Math.abs(q[0] - (t + i / 30)) < 1 / 60); if (q && CP.scenes[CP.sceneName].down) { const s = CP.scenes[CP.sceneName], x = q[1] * CP.W, y = q[2] * CP.H; s.down(x, y); if (s.up) s.up(x, y); } });
      t = m; out.push([`${m}秒-${CP.sceneName}`, await SNAP.shot()]);
    }
    return out;
  },
  // 乱点乱划，和孩子的玩法一样；固定种子，每次相同
  async game(id, times) {
    const m = CP.missions[id]; if (m && m.by) CP.save.hero = m.by;
    CP.save[m ? 'medals' : 'stickers'][id] = times; CP.save.skill[id] = 1;
    CP.heroIds.forEach(CP.hero.warm); await new Promise(ok => setTimeout(ok, 1500));
    SNAP.seed(99); CP.go('game', { id });
    const out = []; let s = 5, p = null, wait = 45, t = 0;
    const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a), at = () => [R(60, CP.W - 60), R(130, CP.H - 30)];
    for (const m of [2, 12, 30, 60]) {
      await SNAP.run(m - t, () => {
        if (CP.sceneName !== 'game') return;
        const g = CP.scenes.game;
        if (p) { p.k = Math.min(1, p.k + 1 / p.d); const q = [0, 1].map(j => p.a[j] + (p.b[j] - p.a[j]) * p.k); g.move(...q); if (p.k === 1) { g.up(...q); p = null; wait = R(3, 12); } }
        else if (--wait < 0) { p = { a: at(), b: at(), k: 0, d: R(4, 26) }; if (rnd() < 0.5) p.b = p.a; g.down(...p.a); }
      });
      t = m; out.push([`${m}秒`, await SNAP.shot()]);
      if (CP.sceneName !== 'game') break;
    }
    return out;
  }
};
const SAVE = { hero: 'anan', mates: ['paopao', 'dali'], stickers: { rain: 2, hoist: 1, stars: 1, shells: 3 }, medals: { sea: 1, clock: 2, team: 1 }, stars: 95, trail: 3, hat: 'rain', skill: {}, toys: [{ kind: 'rain', x: 300, y: 500, s: 1 }, { kind: 'anan', x: 700, y: 400, s: 1 }, { kind: 'clock', x: 950, y: 500, s: 1 }], rest: 3 };

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, channel: process.env.CHROME ? undefined : 'chrome', args: ['--mute-audio'] });
  const url = pathToFileURL(path.join(root, 'index.html')).href;
  async function open(tall) {
    const p = await browser.newPage({ viewport: tall ? { width: 440, height: 956 } : { width: 1100, height: 700 } });
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.route(/voices(-\w+)?\.js$/, r => r.abort());
    await p.addInitScript(freeze, SAVE);
    await p.goto(url); await p.waitForFunction(() => window.CP && CP.sceneName === 'title', null, { timeout: 15000 });
    await p.evaluate(() => SNAP.mute());
    return p;
  }
  const p0 = await open(), ids = await p0.evaluate(() => ({ heroes: CP.heroIds.slice(), games: Object.keys(CP.minigames) })); await p0.close();
  const jobs = ids.heroes.map(h => [`角色-${h}`, false, 'hero', h]);
  for (const tall of [false, true]) {
    const w = tall ? '竖' : '横', S = (n, name, params, marks, taps) => jobs.push([`场景-${n}-${w}`, tall, 'scene', name, params, marks, taps]);
    S('标题', 'title', {}, [1.5, 6]); S('标题换主角', 'title', {}, [2, 5], [[1.8, tall ? .22 : .17, tall ? .29 : .46]]); S('地图', 'map', { hello: true }, [2, 9]); S('云海', 'explore', {}, [2, 7], [[3, tall ? .5 : .85, tall ? .2 : .5]]);
    S('机库', 'hangar', {}, [1, 6], [[2, tall ? .74 : .38, tall ? .3 : .5]]); S('飞行', 'fly', { id: 'rain' }, [3, 9, 12, 18, 26], Array.from({ length: 24 }, (_, i) => [2 + i, .4 + i % 3 * .1, .3 + i % 5 * .1]));
    S('降落', 'arrive', { id: 'hoist' }, [2, 9, 13]); S('亮相', 'ready', { id: 'team' }, [1.5, 3]); S('庆祝岛', 'party', { id: 'bridge' }, [1.5, 5]); S('庆祝任务', 'party', { id: 'sea' }, [1.5, 5]);
    S('休息', 'rest', {}, [2, 12]); S('贴纸', 'book', {}, [1.5]); S('工坊', 'workshop', {}, [1.5, 4], [[2, tall ? .5 : .33, tall ? .26 : .5]]); S('工坊形态', 'workshop', { zone: 'form' }, [1.5]); S('工坊花纹', 'workshop', { zone: 'paint', tab: 'pattern' }, [1.5]); S('工坊改装', 'workshop', { zone: 'parts', tab: 'back' }, [1.5]); S('工坊拆开', 'workshop', { zone: 'form', tab: 'inside' }, [3]); S('工坊飞行', 'workshop', { zone: 'fly' }, [1.5]); S('试飞', 'trial', {}, [2, 6], [[3, .6, .4]]); S('乐园', 'toys', {}, [1.5, 3], [[2, .3, .5]]);
    for (const g of ids.games) for (const n of [0, 1]) jobs.push([`玩法-${g}-${w}-第${n + 1}次`, tall, 'game', g, n]);
  }
  const list = jobs.filter(j => j[0].includes(word)), base = path.join(dir, 'base'), now = path.join(dir, 'now'), to = mode === 'save' ? base : now;
  if (!word) fs.rmSync(to, { recursive: true, force: true });
  fs.mkdirSync(to, { recursive: true }); fs.mkdirSync(now, { recursive: true });
  let bad = 0, n = 0; const t0 = Date.now();
  const tool = await browser.newPage();
  const compare = (a, b) => tool.evaluate(async ([a, b]) => { // 差别点数，和并排对比图
    const load = s => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + s; });
    const [p, q] = await Promise.all([load(a), load(b)]), w = p.width, h = p.height, c = document.createElement('canvas'); c.width = w * 3; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(p, 0, 0); g.drawImage(q, w, 0);
    const A = g.getImageData(0, 0, w, h).data, B = g.getImageData(w, 0, w, h).data, D = g.createImageData(w, h); let n = p.width === q.width && p.height === q.height ? 0 : 1e9;
    for (let i = 0; i < A.length; i += 4) { const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); D.data[i + 3] = 255; if (d > 12) { n++; D.data[i] = 255; } }
    g.putImageData(D, w * 2, 0); return { n, png: n > 30 ? c.toDataURL('image/png').split(',')[1] : '' };
  }, [a, b]);
  async function work() {
    for (let j; (j = list.shift());) {
      const [name, tall, kind, ...args] = j, p = await open(tall);
      try {
        const shots = await p.evaluate(`(${CASES[kind].toString().replace(/^async \w+/, 'async function')})(...${JSON.stringify(args)})`);
        for (const e of new Set(p.errs)) { bad++; console.log(`  ✗ ${name} 报错：${e}`); }
        for (const [tag, png] of shots) {
          n++; const f = `${name}-${tag}.png`, data = png.split(',')[1];
          if (mode === 'save') { fs.writeFileSync(path.join(base, f), data, 'base64'); continue; }
          if (!fs.existsSync(path.join(base, f))) { bad++; console.log(`  ✗ ${f} 没有基准（流程走到了别的地方，或是新内容）`); fs.writeFileSync(path.join(now, f), data, 'base64'); continue; }
          const old = fs.readFileSync(path.join(base, f), 'base64'); if (old === data) continue;
          const r = await compare(old, data); if (r.n > 30) { bad++; console.log(`  ✗ ${f} 有 ${r.n} 个点不同`); fs.writeFileSync(path.join(now, f), r.png, 'base64'); }
        }
      } catch (e) { bad++; console.log(`  ✗ ${name}：${e.message.split('\n')[0]}`); } finally { await p.close(); }
    }
  }
  await Promise.all(Array.from({ length: +process.env.JOBS || 4 }, work));
  await browser.close();
  console.log(`${mode === 'save' ? '已存' : '比对'} ${n} 张，用了 ${Math.round((Date.now() - t0) / 1000)} 秒` + (mode === 'diff' ? bad ? `，${bad} 处不同，看 ${now}` : '，完全一样' : ` → ${base}`));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
