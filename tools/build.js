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

const NOTICE = '/*! 天空有多大 © 2026 yinghuiwang | 代码 MIT，见 LICENSE | 角色、美术、配音、音乐、台词保留所有权利，见 LICENSE-ART.md */\n';
const js = NOTICE + app.map(f => esbuild.transformSync(read(f), opts).code.trim()).join('\n');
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
const clips = Object.entries(box.CP.voiceData || {}), names = {};
// 目录和文件名都不变，重录、加台词只换有变化的那几句：还在用旧版页面的人照样听得到，装到主屏幕的也不用整套重下。
// 每句的内容指纹记在 list.json 里，离线脚本换版本时对比，把变了的旧缓存删掉（见 sw.js）
const voiceDir = 'voice/';
let clipBytes = 0;
if (clips.length) fs.mkdirSync(path.join(out, voiceDir));
else console.warn('提示：没有 js/voices*.js，将使用系统语音');
for (const [key, data] of clips) {
  const n = clipName(key);
  if (n in names) throw new Error('配音文件名重复：' + key);
  const code = `CP.voiceData[${JSON.stringify(key)}]="${data}"`;
  names[n] = crypto.createHash('sha256').update(code).digest('hex').slice(0, 6);
  clipBytes += Buffer.byteLength(code);
  fs.writeFileSync(path.join(out, voiceDir, n + '.js'), code);
}
const gameFile = emit('game', js);
// 给家长看的版本：提交日期 + 脚本指纹前四位
let day = ''; try { day = require('child_process').execSync('git log -1 --format=%cs', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().replace(/-/g, '.') + ' · '; } catch { /* 不在 git 里 */ }
const version = day + gameFile.split('.')[1].slice(0, 4);
const tags = [clips.length ? `<script>window.CP={voiceData:{},voiceDir:"${voiceDir}"}</script>` : '', `<script>${esbuild.transformSync(read('tools/loader.js').replace('__FILE__', gameFile).replace('__SIZE__', Buffer.byteLength(js)).replace('__VERSION__', version), opts).code.trim()}</script>`];

// ───────── 装到主屏幕、离线玩 ─────────
fs.cpSync(path.join(root, 'icons'), path.join(out, 'icons'), { recursive: true });
put('manifest.webmanifest', JSON.stringify({
  id: './', name: '天空有多大', short_name: '天空有多大', description: '和天心队一起送好天气、探索云海。给 3~6 岁孩子的原创小游戏', lang: 'zh-CN',
  start_url: './', scope: './', display: 'fullscreen', display_override: ['fullscreen', 'standalone'], orientation: 'any',
  background_color: '#8fd6ee', theme_color: '#8fd6ee', categories: ['games', 'kids', 'education'],
  icons: [['icon-192', 192, 'any'], ['icon-512', 512, 'any'], ['icon-mask-512', 512, 'maskable']].map(([f, n, purpose]) => ({ src: `icons/${f}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose }))
}));
if (clips.length) fs.writeFileSync(path.join(out, voiceDir, 'list.json'), JSON.stringify(names));
html = html.replace('<title>', '<link rel="manifest" href="manifest.webmanifest">\n<title>');

html = html.replace(/<style>([\s\S]*?)<\/style>/, (_, css) => `<style>${esbuild.transformSync(css, { ...opts, loader: 'css' }).code.trim()}</style>`)
  .replace(/\s*<script src="[^"]+"><\/script>/g, '')
  .replace('</body>', () => tags.join('') + '</body>')
  .replace(/\n\s*/g, '\n').replace(/>\n</g, '><');
put('index.html', html);
put('.nojekyll', '');
// 离线脚本：外壳有变化就换新版本号
const shell = ['./', 'manifest.webmanifest', ...sizes.map(q => q[0]).filter(f => /^game\./.test(f)), 'icons/icon-192.png', 'icons/icon-180.png', ...(clips.length ? [voiceDir + 'list.json'] : [])];
const stampAll = crypto.createHash('sha256').update(html + JSON.stringify(shell) + JSON.stringify(names)).digest('hex').slice(0, 8); // 配音有变化也算新版本
put('sw.js', read('tools/sw.js').replace('__SHELL__', JSON.stringify(shell)).replace('__VERSION__', stampAll).replace('__VOICE__', clips.length ? voiceDir : ''));
for (const f of ['LICENSE', 'LICENSE-ART.md']) fs.copyFileSync(path.join(root, f), path.join(out, f));

const kb = n => (n / 1024).toFixed(1) + ' KB';
for (const [f, n, z] of sizes) if (n) console.log(f.padEnd(24), kb(n).padStart(11), ' gzip', kb(z).padStart(11));
console.log(`配音 ${clips.length} 句，共 ${(clipBytes / 1048576).toFixed(1)} MB，平均每句 ${kb(clipBytes / Math.max(1, clips.length))}`);
