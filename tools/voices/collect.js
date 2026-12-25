// 用桩环境加载游戏脚本，输出去重后的 CP.lines（JSON）；who 为 'hero' 的台词展开为每位主角各一句
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '../..');
// 万能桩：任意取值、调用、构造都返回自己
const stub = new Proxy(function () {}, {
  get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'then' ? undefined : stub,
  set: () => true, apply: () => stub, construct: () => stub
});
const win = { CP: {}, console: { log() {}, warn() {}, error() {} }, document: stub, navigator: stub, location: stub, screen: { width: 1280, height: 720 }, getComputedStyle: () => ({}),
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, performance: { now: () => 0 },
  addEventListener() {}, removeEventListener() {}, requestAnimationFrame() {}, setTimeout() {}, setInterval() {},
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  clearTimeout() {}, clearInterval() {}, matchMedia: () => stub, Image: stub, Audio: stub, Path2D: stub };
win.window = win.self = win.globalThis = win;
vm.createContext(win);

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const [, src] of html.matchAll(/<script src="([^"]+)"/g)) {
  if (/voices(-\w+)?\.js$/.test(src)) continue;
  try { vm.runInContext(fs.readFileSync(path.join(root, src), 'utf8'), win, { filename: src }); }
  catch (e) { process.stderr.write(`加载失败 ${src}: ${e.stack}\n`); process.exitCode = 1; }
}
const heroes = win.CP.heroIds;
if (!Array.isArray(heroes) || !heroes.length) { process.stderr.write('没有取到 CP.heroIds\n'); process.exit(1); }
const seen = new Map();
for (const l of win.CP.lines || []) {
  const text = String(l.text || '').trim();
  if (!text) continue;
  for (const who of !l.who || l.who === 'hero' ? heroes : [l.who]) {
    const key = `${who}|${text}`, old = seen.get(key);
    // own：这位主角的配音单独成文件
    seen.set(key, { who, text, emo: l.emo || (old && old.emo), own: heroes.includes(who) && !win.CP.hero.info[who].main });
  }
}
process.stdout.write(JSON.stringify([...seen.values()]));
