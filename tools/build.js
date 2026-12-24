// 打包：合并并压缩脚本、压缩页面，输出到 dist/（仍可双击 index.html 打开）
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), vm = require('vm');
const esbuild = require('esbuild');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'dist');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const opts = { minify: true, charset: 'utf8', target: 'es2020', legalComments: 'none' };

let html = read('index.html');
const all = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
const app = all.filter(f => !/^js\/voices(-\w+)?\.js$/.test(f));
if (app.length < 5) throw new Error('index.html 里的脚本数量不对');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
const sizes = [];
// 文件名带内容指纹，更新后不会读到旧缓存
function emit(name, code) {
  const hash = crypto.createHash('sha256').update(code).digest('hex').slice(0, 8);
  const file = `${name}.${hash}.js`;
  put(file, code);
  return file;
}
function put(file, text) {
  fs.writeFileSync(path.join(out, file), text);
  sizes.push([file, Buffer.byteLength(text), zlib.gzipSync(text).length]);
}

const js = app.map(f => esbuild.transformSync(read(f), opts).code.trim()).join('\n');
// 配音一句一个小文件，用到才下载；文件名算法和 js/audio.js 的 clipName 一致
function clipName(key) {
  let a = 0x811c9dc5, b = 0x1b873593;
  for (let i = 0; i < key.length; i++) { const c = key.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b); b ^= b >>> 13; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
const box = { window: {} };
box.CP = box.window.CP = {};
vm.createContext(box);
for (const f of fs.readdirSync(path.join(root, 'js')).sort()) if (/^voices(-\w+)?\.js$/.test(f)) vm.runInContext(read('js/' + f), box, { filename: f });
const clips = Object.entries(box.CP.voiceData || {}), names = new Set();
const stamp = crypto.createHash('sha256').update(JSON.stringify(clips)).digest('hex').slice(0, 8); // 目录带指纹，重录后不会读到旧缓存
const voiceDir = `voice-${stamp}/`;
let clipBytes = 0;
if (clips.length) fs.mkdirSync(path.join(out, voiceDir));
else console.warn('提示：没有 js/voices*.js，将使用系统语音');
for (const [key, data] of clips) {
  const n = clipName(key);
  if (names.has(n)) throw new Error('配音文件名重复：' + key);
  names.add(n);
  const code = `CP.voiceData[${JSON.stringify(key)}]="${data}"`;
  clipBytes += Buffer.byteLength(code);
  fs.writeFileSync(path.join(out, voiceDir, n + '.js'), code);
}
const tags = [clips.length ? `<script>window.CP={voiceData:{},voiceDir:"${voiceDir}"}</script>` : '', `<script src="${emit('game', js)}"></script>`];

html = html.replace(/<style>([\s\S]*?)<\/style>/, (_, css) => `<style>${esbuild.transformSync(css, { ...opts, loader: 'css' }).code.trim()}</style>`)
  .replace(/\s*<script src="[^"]+"><\/script>/g, '')
  .replace('</body>', () => tags.join('') + '</body>')
  .replace(/\n\s*/g, '\n').replace(/>\n</g, '><');
put('index.html', html);
put('.nojekyll', '');
fs.copyFileSync(path.join(root, 'LICENSE'), path.join(out, 'LICENSE'));

const kb = n => (n / 1024).toFixed(1) + ' KB';
for (const [f, n, z] of sizes) if (n) console.log(f.padEnd(24), kb(n).padStart(11), ' gzip', kb(z).padStart(11));
console.log(`配音 ${clips.length} 句，共 ${(clipBytes / 1048576).toFixed(1)} MB，平均每句 ${kb(clipBytes / Math.max(1, clips.length))}`);
