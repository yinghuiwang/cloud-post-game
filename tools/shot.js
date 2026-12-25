// 给小游戏拍照：node tools/shot.js <id> [难度]，横竖四种屏幕各拍开头和玩到一半两张；没画到的地方是洋红色
const path = require('path'), os = require('os'), fs = require('fs'), { chromium } = require('playwright-core');
const [, , id, level = '1'] = process.argv, root = path.resolve(__dirname, '..'), out = path.join(os.tmpdir(), 'cloudpost-shot');
const SCREENS = { 手机竖: [440, 956], 平板竖: [820, 1180], 手机横: [956, 440], 平板横: [1024, 768] };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  await Promise.all(Object.entries(SCREENS).map(async ([name, [width, height]]) => {
    const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true })).newPage();
    p.on('pageerror', e => console.log('报错', name, e.stack.split('\n').slice(0, 3).join(' ')));
    await p.addInitScript(([id, lv]) => localStorage.setItem('cloud-post-v1', JSON.stringify({ skill: { [id]: lv } })), [id, +level]);
    await p.goto('file://' + root + '/index.html', { waitUntil: 'commit' });
    await p.waitForFunction(() => window.CP && CP.sceneName === 'title');
    await p.evaluate(id => { CP.debugEdge = true; const m = CP.missions[id]; if (m && m.by) CP.save.hero = m.by; CP.hero.warm(CP.save.hero); CP.go('game', { id }); }, id);
    await p.waitForFunction(() => CP.sceneName === 'game');
    await p.waitForTimeout(4000); await p.screenshot({ path: path.join(out, `${id}-${name}-1.png`) });
    // 乱点乱划 12 秒
    await p.evaluate(async () => {
      const g = CP.scenes.game, R = (a, b) => a + Math.random() * (b - a), sleep = t => new Promise(ok => setTimeout(ok, t)), t0 = performance.now();
      while (performance.now() - t0 < 12000 && CP.sceneName === 'game') {
        const q = [[0, 0], [0, 0]].map(() => [R(60, CP.W - 60), R(140, CP.H - 40)]);
        g.down(...q[0]); for (let i = 1; i < 9; i++) { await sleep(35); g.move(...q[0].map((v, k) => v + (q[1][k] - v) * i / 8)); } g.up(...q[1]); await sleep(200);
      }
    });
    await p.screenshot({ path: path.join(out, `${id}-${name}-2.png`) });
  }));
  await b.close(); console.log('看图 ' + path.join(out, id + '-*.png'));
})();
