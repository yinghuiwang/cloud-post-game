// 家长设置（不是场景）：小名、音量、休息提醒、家人录音。长按地图上的齿轮打开。依赖 index.html 里的 #parent、scenes/common
(() => {
  const CP = window.CP, { save } = CP;

  const $ = id => document.getElementById(id);
  const HINT = '录下家人的声音，小飞机会替你播放。录音只保存在这台设备上。';
  let recording = null;
  const recRows = [...document.querySelectorAll('[data-slot]')];
  async function refreshRec() {
    for (const row of recRows) {
      const has = await CP.audio.rec.has(row.dataset.slot);
      for (const b of row.querySelectorAll('button')) {
        const isRec = b.dataset.act === 'rec';
        if (isRec) b.textContent = recording === row.dataset.slot ? '停止' : '录音';
        b.disabled = recording ? !(isRec && recording === row.dataset.slot) : !isRec && !has;
      }
    }
  }
  async function stopRec() {
    if (!recording) return;
    const ok = await CP.audio.rec.stop();
    recording = null;
    $('msg').textContent = ok ? '录好啦，可以试听。' : '没有录到声音，请再试一次。';
  }
  CP.flow.openParent = () => {
    CP.audio.stopSay();
    $('p-name').value = save.name;
    for (const k in save.volume) $('p-' + k).value = save.volume[k];
    $('p-rest').value = String(save.rest);
    $('msg').textContent = HINT;
    $('parent').classList.add('open');
    refreshRec();
  };
  $('p-name').addEventListener('input', e => { save.name = e.target.value.trim().slice(0, 8); CP.persist(); });
  for (const k of ['music', 'sfx', 'voice']) $('p-' + k).addEventListener('input', e => {
    save.volume[k] = +e.target.value; CP.audio.setVolumes(save.volume); CP.persist();
  });
  $('p-rest').addEventListener('change', e => { save.rest = +e.target.value; CP.persist(); });
  let busy = false;
  for (const row of recRows) row.addEventListener('click', async e => {
    const act = e.target.dataset.act, s = row.dataset.slot;
    if (!act || busy) return;
    busy = true;
    try {
      if (act === 'rec' && recording) await stopRec();
      else if (act === 'rec') {
        $('msg').textContent = '正在打开麦克风……';
        if (await CP.audio.rec.start(s)) { recording = s; $('msg').textContent = '正在录音，说完点“停止”。'; }
        else $('msg').textContent = '无法使用麦克风，请检查浏览器的麦克风权限。';
      } else if (act === 'play') CP.audio.rec.play(s);
      else if (act === 'remove') { await CP.audio.rec.remove(s); $('msg').textContent = '已删除。'; }
      await refreshRec();
    } finally { busy = false; }
  });
  $('p-close').addEventListener('click', async () => {
    await stopRec();
    $('parent').classList.remove('open');
  });
})();
