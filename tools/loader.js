// 打包后的开场加载：边下载游戏脚本边推进进度，下完再运行。打包时压缩后写进页面，见 build.js
(() => {
  const FILE = '__FILE__', SIZE = __SIZE__; // SIZE 是解压后的字节数，进度按它算
  const box = document.getElementById('boot');
  const show = p => { box.style.setProperty('--p', p); box.setAttribute('aria-valuenow', Math.round(p * 100)); };
  function run(set) { // 运行游戏，再登记离线脚本，免得和游戏本身抢网速
    const s = document.createElement('script'); set(s); document.body.appendChild(s);
  }
  function ready() {
    if (!window.CP || !CP.boot) return fail();
    if (/^http/.test(location.protocol)) CP.updates = updates;
    CP.boot();
    if (sw) offline();
  }
  function fail() { box.classList.add('fail'); }
  async function load(tries) {
    box.classList.remove('fail'); show(0.03);
    const stop = new AbortController(); let timer;
    const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), 15000); }; // 15 秒一点数据都没有，才算断了
    let code;
    try {
      alive();
      const r = await fetch(FILE, { signal: stop.signal });
      if (!r.ok) throw 0;
      if (r.body && r.body.getReader) {
        const reader = r.body.getReader(), parts = []; let n = 0;
        for (let q; !(q = await reader.read()).done;) { alive(); parts.push(q.value); n += q.value.length; show(0.03 + 0.92 * Math.min(1, n / SIZE)); }
        code = await new Blob(parts).text();
      } else code = await r.text();
    } catch { code = ''; }
    clearTimeout(timer);
    if (!code) return tries > 1 ? setTimeout(load, 800, tries - 1) : fail();
    show(1);
    setTimeout(() => { run(s => { s.text = code; }); ready(); }, 30); // 让进度条先画满
  }
  // ───────── 更新 ─────────
  const sw = /^http/.test(location.protocol) && navigator.serviceWorker;
  let asked = false, touched = false;
  addEventListener('pointerdown', () => { touched = true; }, true);
  const settled = w => new Promise(ok => { // 等新版整套下载好；下载失败会变成 redundant
    const see = () => { if (w.state !== 'installing') ok(); };
    w.addEventListener('statechange', see); see(); setTimeout(ok, 60000);
  });
  function use(w) { asked = true; w.postMessage('use-new'); }
  // 家长设置里用，见 js/scenes/parent.js
  const updates = {
    version: '__VERSION__',
    async waiting() { try { const reg = await sw.getRegistration(); return !!(reg && reg.waiting && sw.controller); } catch { return false; } },
    async check() { // 'new' 有新版 | 'latest' 已是最新 | 'offline' 连不上
      try {
        const reg = sw && await sw.getRegistration();
        if (!reg) { // 浏览器不支持离线脚本（如无痕窗口）：看看网页里的脚本名变了没有
          const r = await fetch('./', { cache: 'no-store' }); if (!r.ok) throw 0;
          return (await r.text()).includes(FILE) ? 'latest' : 'new';
        }
        await reg.update();
        if (reg.installing) { const w = reg.installing; await settled(w); if (w.state === 'installing' || w.state === 'redundant') return 'offline'; }
        return reg.waiting ? 'new' : 'latest';
      } catch { return 'offline'; }
    },
    async apply() {
      touched = false;
      setTimeout(() => location.reload(), 4000); // 万一没等到切换的通知
      const reg = sw && await sw.getRegistration().catch(() => null);
      if (reg && reg.waiting) use(reg.waiting); else location.reload();
    }
  };
  // 新版在后台下载好以后：还停在标题页、没人碰过，就悄悄换上；正在玩就不打扰，下次打开再换
  async function offline() {
    const change = w => {
      if (asked || touched || CP.sceneName !== 'title') return;
      try { if (sessionStorage.cpNew) return; sessionStorage.cpNew = 1; } catch { return; } // 一次打开最多自动换一回
      use(w);
    };
    sw.addEventListener('controllerchange', () => { if (asked && !touched) location.reload(); });
    try {
      const reg = await sw.register('sw.js');
      if (reg.waiting && sw.controller) return change(reg.waiting);
      reg.addEventListener('updatefound', async () => { const w = reg.installing; await settled(w); if (w.state === 'installed' && sw.controller) change(w); });
    } catch { /* 存不了离线版也能玩 */ }
  }
  document.getElementById('again').onclick = () => load(2);
  if (/^http/.test(location.protocol)) load(3);
  else run(s => { s.src = FILE; s.onload = ready; s.onerror = fail; }); // 双击打开时不能 fetch
})();
