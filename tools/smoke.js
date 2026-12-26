// 打包版冒烟检查：把 dist/ 当网站打开，确认能进标题页、没有报错、离线脚本装得上、配音取得到。先 npm run build。
// 上线前由 .github/workflows/pages.yml 自动跑，不过就不上线；本机也能跑：npm run smoke
const path = require('path'), fs = require('fs'), http = require('http'), { chromium } = require('playwright-core');
const dist = path.resolve(__dirname, '..', 'dist');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const fails = [], ok = (pass, what) => { console.log((pass ? '  ✓ ' : '  ✗ ') + what); if (!pass) fails.push(what); };
(async () => {
  if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error('没有 dist/，先运行 npm run build'); process.exit(1); }
  const srv = http.createServer((q, r) => {
    let f = path.join(dist, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
    if (!f.startsWith(dist)) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'text/plain', 'Cache-Control': 'no-cache' }); r.end(d); });
  });
  await new Promise(done => srv.listen(0, '127.0.0.1', done));
  const url = `http://localhost:${srv.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, channel: process.env.CHROME ? undefined : 'chrome', args: ['--mute-audio'] });
  try {
    const p = await browser.newPage(), errors = [], missing = [];
    p.on('pageerror', e => errors.push(e.message));
    p.on('response', r => { if (r.status() >= 400) missing.push(r.url().replace(url, '')); });
    const title = () => p.waitForFunction(() => window.CP && CP.sceneName === 'title', null, { timeout: 20000 }).then(() => true, () => false);
    await p.goto(url);
    ok(await title(), '打包版能打开，进到标题页');
    const sw = await p.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(() => r(false), 15000))]));
    ok(sw, '离线脚本装上了');
    await p.reload();
    ok(await title() && await p.evaluate(() => !!navigator.serviceWorker.controller), '再打开一次：由离线脚本给出页面，仍能进标题页');
    const voice = fs.existsSync(path.join(dist, 'voice', 'list.json'));
    if (voice) {
      const r = await p.evaluate(async () => {
        const list = await (await fetch('voice/list.json')).json(), names = Object.keys(list), before = Object.keys(CP.voiceData).length;
        await new Promise((done, bad) => { const s = document.createElement('script'); s.src = CP.voiceDir + names[0] + '.js'; s.onload = done; s.onerror = bad; document.head.appendChild(s); }).catch(() => {});
        const kept = (await (await caches.open('cloudpost-clips')).keys()).some(q => q.url.endsWith(names[0] + '.js'));
        return { n: names.length, loaded: Object.keys(CP.voiceData).length > before || before > 0, kept };
      });
      ok(r.n > 0 && r.loaded, `配音清单有 ${r.n} 句，取得到`); ok(r.kept, '取过的配音存进了离线缓存');
    } else console.log('  - 没有配音，跳过');
    const m = await p.evaluate(async () => { try { const m = await (await fetch('manifest.webmanifest')).json(); return m.icons.length && m.start_url ? m.orientation : ''; } catch { return ''; } });
    ok(m === 'any', '安装清单读得到，不锁屏幕方向');
    ok(!errors.length, '页面没有报错' + (errors.length ? '：' + errors.slice(0, 3).join('；') : ''));
    ok(!missing.length, '没有取不到的文件' + (missing.length ? '：' + missing.slice(0, 5).join('、') : ''));
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? `\n有 ${fails.length} 项没通过` : '\n全部通过'); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
