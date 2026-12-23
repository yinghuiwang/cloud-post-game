// 用桩环境加载游戏脚本，输出去重后的 CP.lines（JSON）
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '../..');
// 万能桩：任意取值、调用、构造都返回自己
const stub = new Proxy(function () {}, {
  get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'then' ? undefined : stub,
  set: () => true, apply: () => stub, construct: () => stub
});
const win = { CP: {}, console: { log() {}, warn() {}, error() {} }, document: stub, navigator: stub, location: stub,
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, performance: { now: () => 0 },
  addEventListener() {}, removeEventListener() {}, requestAnimationFrame() {}, setTimeout() {}, setInterval() {},
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  clearTimeout() {}, clearInterval() {}, matchMedia: () => stub, Image: stub, Audio: stub, Path2D: stub };
win.window = win.self = win.globalThis = win;
vm.createContext(win);

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const [, src] of html.matchAll(/<script src="([^"]+)"/g)) {
  if (src.endsWith('voices.js')) continue;
  try { vm.runInContext(fs.readFileSync(path.join(root, src), 'utf8'), win, { filename: src }); }
  catch (e) { process.stderr.write(`加载失败 ${src}: ${e.stack}\n`); process.exitCode = 1; }
}
const seen = new Map();
for (const l of win.CP.lines || []) {
  const text = String(l.text || '').trim(), who = l.who || 'tuantuan';
  if (text) seen.set(`${who}|${text}`, { who, text, emo: l.emo });
}
process.stdout.write(JSON.stringify([...seen.values()]));
