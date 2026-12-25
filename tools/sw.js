// 离线脚本（打包时填入版本和文件清单，见 build.js）
// 页面、带指纹的脚本和配音：存过就直接用，打开和刷新都不用等网络。
// 浏览器每次打开会自己检查这个文件有没有新版；新版整套存好后先等着，由页面挑时候换上（见 loader.js）
const SHELL = __SHELL__, VOICE = '__VOICE__';
const APP = 'cloudpost-app-__VERSION__', CLIPS = 'cloudpost-clips-' + VOICE.replace(/\W/g, '');
const at = f => new URL(f, self.registration.scope).href;

self.addEventListener('install', e => e.waitUntil(
  caches.open(APP).then(c => c.addAll(SHELL.map(f => new Request(at(f), { cache: /^game\./.test(f) ? 'default' : 'reload' }))))));

self.addEventListener('activate', e => e.waitUntil((async () => {
  // 只清理本游戏的旧版本；同一个域名下可能还有别的网页
  for (const k of await caches.keys()) if (k.startsWith('cloudpost-') && k !== APP && k !== CLIPS) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const q = e.request, url = new URL(q.url);
  if (q.method !== 'GET' || !q.url.startsWith(self.registration.scope)) return;
  if (q.mode === 'navigate') { // 只管游戏页面，别的网址（如许可文件）照常打开
    if (url.pathname === new URL(at('./')).pathname || url.pathname === new URL(at('index.html')).pathname) e.respondWith(page(q));
    return;
  }
  e.respondWith(stored(q, VOICE && url.href.startsWith(at(VOICE)) ? CLIPS : APP));
});
async function page(q) {
  return (await (await caches.open(APP)).match(at('./'))) || fetch(q);
}
async function stored(q, name) {
  const c = await caches.open(name), hit = await c.match(q.url);
  if (hit) return hit;
  const r = await fetch(q);
  if (r.ok && r.type === 'basic') c.put(q.url, r.clone()).catch(() => {}); // 存不下就算了，不影响玩
  return r;
}

// 装到主屏幕后，把全部配音慢慢存下来，没网也能听；已经存过的跳过
let saving = false;
self.addEventListener('message', e => { if (e.data === 'use-new') self.skipWaiting(); });
self.addEventListener('message', e => { if (e.data === 'save-voices' && VOICE && !saving) { saving = true; e.waitUntil(saveVoices().catch(() => {}).then(() => { saving = false; })); } });
async function saveVoices() {
  const c = await caches.open(CLIPS), have = new Set((await c.keys()).map(q => q.url));
  const todo = (await (await stored(new Request(at(VOICE + 'list.json')), CLIPS)).json()).map(n => at(VOICE + n + '.js')).filter(u => !have.has(u));
  const end = Date.now() + 25000; // 浏览器不让一次跑太久，页面会接着叫
  while (todo.length && Date.now() < end) await Promise.all(todo.splice(0, 3).map(u => stored(new Request(u), CLIPS)));
}
