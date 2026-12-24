// 打包：合并并压缩脚本、压缩页面，输出到 dist/（仍可双击 index.html 打开）
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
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
// 主角配音各自成文件，选到谁才加载；这里只告诉游戏带指纹的文件名
const heroVoices = {};
for (const f of fs.readdirSync(path.join(root, 'js')).sort()) {
  const m = /^voices-(\w+)\.js$/.exec(f);
  if (m) heroVoices[m[1]] = emit('voices-' + m[1], esbuild.transformSync(read('js/' + f), opts).code.trim());
}
const tags = [`<script>(window.CP=window.CP||{}).voiceFiles=${JSON.stringify(heroVoices)}</script>`,
  `<script src="${emit('game', js)}"></script>`];
// 配音较大，异步加载，不挡住开始画面
if (fs.existsSync(path.join(root, 'js/voices.js'))) {
  tags.push(`<script async src="${emit('voices', esbuild.transformSync(read('js/voices.js'), opts).code.trim())}"></script>`);
} else console.warn('提示：没有 js/voices.js，将使用系统语音');

html = html.replace(/<style>([\s\S]*?)<\/style>/, (_, css) => `<style>${esbuild.transformSync(css, { ...opts, loader: 'css' }).code.trim()}</style>`)
  .replace(/\s*<script src="[^"]+"><\/script>/g, '')
  .replace('</body>', () => tags.join('') + '</body>')
  .replace(/\n\s*/g, '\n').replace(/>\n</g, '><');
put('index.html', html);
put('.nojekyll', '');
fs.copyFileSync(path.join(root, 'LICENSE'), path.join(out, 'LICENSE'));

const kb = n => (n / 1024).toFixed(1) + ' KB';
for (const [f, n, z] of sizes) if (n) console.log(f.padEnd(24), kb(n).padStart(11), ' gzip', kb(z).padStart(11));
