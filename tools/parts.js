// 零件出图：node tools/parts.js <主角…> [--out 目录]
// 每位主角一张图：原装、每件零件单独装、三套全装，加上工厂格子里的小图；有形态的，每种形态再画一张。顺便查贴图有没有画出取景框
const path = require('path'), fs = require('fs'), root = path.join(__dirname, '..'), { chromium } = require('playwright-core');
const argv = process.argv.slice(2), oi = argv.indexOf('--out'), out = oi < 0 ? path.join(root, 'shots') : path.resolve(argv.splice(oi, 2)[1]);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] }), p = await (await b.newContext({ viewport: { width: 1024, height: 576 } })).newPage(); let bad = 0;
  const say = m => { bad++; console.log('✗ ' + m); };
  p.on('pageerror', e => say('报错 ' + e.message));
  await p.goto('file://' + root + '/index.html', { waitUntil: 'commit' }); await p.waitForFunction(() => window.CP && CP.sceneName === 'title', null, { timeout: 60000 });
  for (const id of argv.length ? argv : await p.evaluate(() => CP.heroIds)) for (const form of await p.evaluate(id => CP.hero.forms(id), id)) {
    const shot = () => p.evaluate(([id, form]) => {
      const H = CP.hero, own = H.partsOf(id), sets = [{}], names = ['原装'];
      for (const d of own) { sets.push({ [d.slot]: d.id }); names.push(d.slot + ' ' + d.id); }
      for (let i = 0; i < 3; i++) { sets.push(Object.fromEntries(H.slots.map(s => [s, (H.partsOf(id, s)[i] || {}).id]))); names.push('全装 ' + (i + 1)); }
      const W = 460, HH = 400, cols = 4, rows = Math.ceil(sets.length / cols), c = document.createElement('canvas'); c.width = W * cols; c.height = HH * rows + 130; const x = c.getContext('2d'); x.fillStyle = '#cfeaff'; x.fillRect(0, 0, c.width, c.height); x.font = '18px sans-serif';
      CP.save.form[id] = form === 'base' ? '' : form; CP.time = 3.1;
      sets.forEach((parts, i) => { const X = W * (i % cols), Y = HH * Math.floor(i / cols); H.draw(x, id, X + W / 2, Y + HH * .56, 1.25, { hat: '', paint: '', pat: '', decal: '', parts, form, happy: true }); x.fillStyle = '#124'; x.fillText(names[i], X + 10, Y + 22); });
      own.forEach((d, i) => { const X = 75 + i * 140, Y = HH * rows + 65; x.beginPath(); x.arc(X, Y, 58, 0, 7); x.fillStyle = '#fffaf0'; x.fill(); H.icon(x, d, X, Y, {}); });
      return c.toDataURL('image/jpeg', .9);
    }, [id, form]);
    await shot(); await p.waitForTimeout(2500); fs.writeFileSync(path.join(out, `parts-${id}${form === 'base' ? '' : '-' + form}.jpg`), Buffer.from((await shot()).split(',')[1], 'base64'));
    for (const m of await p.evaluate(([id, form]) => CP.hero.cut(id, form), [id, form])) say(`${id} ${form}：${m}`);
    console.log(`→ ${path.join(out, `parts-${id}${form === 'base' ? '' : '-' + form}.jpg`)}`);
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
