// 天空有多大 · 声音模块：原创合成音乐、音效、中文语音、家人录音
(function () {
  'use strict';
  const CP = window.CP = window.CP || {};

  // ───────────── 基础状态 ─────────────
  let ctx = null;            // 首次触摸时才创建
  let master, musicBus, duckBus, sfxBus, voiceBus, reverb, noiseBuf;
  let unlockedAt = -1e9;
  let primed = false;        // iOS 语音是否已在手势中预热
  let volSet = false;
  const vol = { music: 0.6, sfx: 0.8, voice: 1 };
  const MUSIC_LEVEL = 0.65;  // 音乐整体比音效、语音低

  const clamp01 = v => Math.max(0, Math.min(1, v));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const quiet = p => { if (p && p.catch) p.catch(() => {}); };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  function glide(param, v, tau) {
    const t = ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setTargetAtTime(v, t, tau);
  }

  function setSession(type) { // 新版 Safari：避免静音拨键把 WebAudio 一起静掉
    try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) {}
  }

  function buildGraph() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { ctx = null; return false; }
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };

    // 总线末端用压缩器兜底，防止叠音刺耳
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 6;
    comp.attack.value = 0.005; comp.release.value = 0.2;
    comp.connect(ctx.destination);
    master = gain(0.8, comp);
    duckBus = gain(1, master);
    musicBus = gain(vol.music * MUSIC_LEVEL, duckBus);
    sfxBus = gain(vol.sfx, master);
    voiceBus = gain(vol.voice, master);

    const sr = ctx.sampleRate;
    noiseBuf = ctx.createBuffer(1, sr, sr);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    // 很短的合成混响，让音色更柔和
    const len = Math.floor(sr * 1.1), ir = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        lp += 0.35 * ((Math.random() * 2 - 1) - lp);
        d[i] = lp * Math.pow(1 - i / len, 3);
      }
    }
    const conv = ctx.createConvolver();
    conv.buffer = ir;
    conv.connect(musicBus);
    reverb = gain(0.22, conv);
    return true;
  }

  function unlock() {
    if (!volSet && CP.save && CP.save.volume) setVolumes(CP.save.volume);
    if (!ctx) {
      setSession('playback');
      if (!buildGraph()) { primeSpeech(); return; }
      unlockedAt = performance.now();
      try { // 旧版 iOS 需要在手势里播放一个空声音
        const s = ctx.createBufferSource();
        s.buffer = ctx.createBuffer(1, 1, 22050);
        s.connect(ctx.destination); s.start(0);
      } catch (e) {}
    }
    if (ctx.state !== 'running' && !document.hidden) {
      unlockedAt = performance.now();
      try { quiet(ctx.resume()); } catch (e) {}
    }
    primeSpeech();
    if (wanted && !track) startTrack(wanted);
  }

  function setVolumes(v) {
    if (!v) return;
    volSet = true;
    for (const k of ['music', 'sfx', 'voice']) {
      if (typeof v[k] === 'number' && isFinite(v[k])) vol[k] = clamp01(v[k]);
    }
    if (!ctx) return;
    glide(musicBus.gain, vol.music * MUSIC_LEVEL, 0.05);
    glide(sfxBus.gain, vol.sfx, 0.03);
    glide(voiceBus.gain, vol.voice, 0.03);
  }

  // 音乐压低：录音时全静，说话时很低，听贝壳音时略低
  let noteTimer = 0, noteDuck = false;
  function updateDuck() {
    if (!ctx) return;
    const v = recording ? 0 : speech ? 0.28 : noteDuck ? 0.4 : 1;
    glide(duckBus.gain, v, v < 1 ? 0.06 : 0.25);
  }

  // ───────────── 发声单元 ─────────────
  function env(t, dur, v, attack, dest) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.02));
    g.connect(dest);
    return g;
  }

  // 单音：f 起始频率，to 滑到的频率
  function tone(o) {
    const t = o.t, dur = o.dur, osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.slide || dur));
    const g = env(t, dur, o.v, o.a || 0.006, o.dest);
    osc.connect(g);
    osc.start(t); osc.stop(t + dur + 0.05);
    osc.onended = () => { osc.disconnect(); g.disconnect(); };
  }

  // 滤波噪声：风声、水声、沙锤
  function noise(o) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = noiseBuf; s.loop = true;
    f.type = o.type || 'bandpass';
    f.Q.value = o.q || 0.8;
    f.frequency.setValueAtTime(o.f, o.t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, o.t + o.dur);
    const g = env(o.t, o.dur, o.v, o.a || 0.004, o.dest);
    s.connect(f); f.connect(g);
    s.start(o.t, Math.random() * 0.8); s.stop(o.t + o.dur + 0.05);
    s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); };
  }

  // 持续音：长笛、铺底
  function sustain(f, t, dur, v, dest, attack, type, vibrato) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.value = f;
    const a = Math.min(attack, dur * 0.4), hold = Math.max(a, dur * 0.8);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.linearRampToValueAtTime(v * 0.75, t + hold);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.08);
    osc.connect(g); g.connect(dest);
    let lfo, lg;
    if (vibrato && dur > 0.35) {
      lfo = ctx.createOscillator(); lg = ctx.createGain();
      lfo.frequency.value = 5; lg.gain.value = f * 0.005;
      lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(t + 0.15); lfo.stop(t + dur + 0.1);
    }
    osc.start(t); osc.stop(t + dur + 0.1);
    osc.onended = () => { osc.disconnect(); g.disconnect(); if (lfo) { lfo.disconnect(); lg.disconnect(); } };
  }

  // 乐器：(音高, 时间, 时长, 力度, 目标)
  const inst = {
    bell(m, t, d, v, out) {   // 音乐盒
      tone({ f: hz(m), t, dur: Math.max(0.9, d * 1.4), v: v * 0.3, dest: out });
      tone({ f: hz(m) * 3, t, dur: 0.25, v: v * 0.045, dest: out });
    },
    marimba(m, t, d, v, out) {
      tone({ f: hz(m), t, dur: Math.max(0.35, Math.min(0.7, d * 1.2)), v: v * 0.36, dest: out });
      tone({ f: hz(m) * 4, t, dur: 0.08, v: v * 0.06, dest: out });
    },
    flute(m, t, d, v, out) {
      sustain(hz(m), t, d * 0.92, v * 0.24, out, 0.045, 'sine', true);
      sustain(hz(m) * 2, t, d * 0.92, v * 0.035, out, 0.06, 'sine', false);
    },
    horn(m, t, d, v, out) {   // 圆润的小号角
      sustain(hz(m), t, d * 0.85, v * 0.22, out, 0.02, 'triangle', true);
      sustain(hz(m) * 2, t, d * 0.8, v * 0.04, out, 0.02, 'sine', false);
    },
    xylo(m, t, d, v, out) {   // 明亮的木琴
      tone({ f: hz(m), t, dur: Math.max(0.3, Math.min(0.55, d)), v: v * 0.32, a: 0.003, dest: out });
      tone({ f: hz(m) * 3, t, dur: 0.12, v: v * 0.09, a: 0.003, dest: out });
      tone({ f: hz(m) * 6, t, dur: 0.05, v: v * 0.03, a: 0.002, dest: out });
    },
    whistle(m, t, d, v, out) { // 哨笛：起音微微上滑，带一点气声
      tone({ f: hz(m - 2), to: hz(m), slide: 0.05, t, dur: 0.12, v: v * 0.1, dest: out });
      sustain(hz(m), t, d * 0.88, v * 0.24, out, 0.025, 'sine', true);
      sustain(hz(m) * 2, t, d * 0.8, v * 0.05, out, 0.03, 'sine', false);
      noise({ f: hz(m) * 2, q: 3, t, dur: 0.07, a: 0.01, v: v * 0.04, dest: out });
    },
    pizz(m, t, d, v, out) {   // 拨弦低音
      tone({ f: hz(m), t, dur: 0.34, v: v * 0.38, type: 'triangle', dest: out });
      tone({ f: hz(m) * 2, t, dur: 0.14, v: v * 0.1, dest: out });
    },
    clap(m, t, d, v, out) {   // 轻拍手：几下细碎噪声叠在一起
      [0, 0.012, 0.025].forEach((dt, i) =>
        noise({ f: 1300 + i * 200, q: 1.3, t: t + dt, dur: i === 2 ? 0.12 : 0.03, a: 0.002, v: v * 0.14, dest: out }));
    },
    pluck(m, t, d, v, out) {
      tone({ f: hz(m), t, dur: 0.38, v: v * 0.13, type: 'triangle', dest: out });
    },
    pad(m, t, d, v, out) {
      sustain(hz(m), t, d, v * 0.06, out, 0.25, 'triangle', false);
    },
    bass(m, t, d, v, out) {
      tone({ f: hz(m), t, dur: Math.max(0.3, d), v: v * 0.3, type: 'triangle', a: 0.012, dest: out });
    },
    kick(m, t, d, v, out) { tone({ f: 120, to: 48, slide: 0.1, t, dur: 0.18, v: v * 0.4, dest: out }); },
    snap(m, t, d, v, out) { noise({ f: 1700, q: 1.1, t, dur: 0.11, v: v * 0.15, dest: out }); },
    hat(m, t, d, v, out) { noise({ f: 6500, type: 'highpass', t, dur: 0.045, v: v * 0.045, dest: out }); }
  };

  // ───────────── 六首原创曲 ─────────────
  // 旋律：每小节一行，单位八分音符；"C5*3" 为 3 拍位，"." 为休止
  // 低音/和弦/鼓：每小节循环的步进图。r 根音 f 五度；0~3 和弦音，c 整个和弦；k 底鼓 s 响指 h 沙锤
  const SONGS = {
    // 标题：明亮、欢迎出发
    title: {
      bpm: 116, steps: 8, swing: 0.12, leads: ['xylo', 'whistle'],
      bass: 'r..fr.f.', comp: '..1.2.1.', pad: true, drum: ['k...k...', '..s...s.', 'h.hhh.hh'],
      chords: 'F|Dm|Bb|C|F|Am|Bb C|F|Bb|F|Gm|C|Bb|Am Dm|Gm C|F',
      tune: `A4*2 C5 D5 . C5 A4*2 | F5*3 E5 D5*2 A4*2 | D5*2 F5 D5 . Bb4 D5*2 | C5*3 G4 E5*4 |
        A4*2 C5 D5 . C5 F5*2 | E5*3 C5 A4*2 C5*2 | D5 C5 Bb4*2 G4*2 Bb4 C5 | A4*2 F4*4 .*2 |
        F5*2 D5 F5 G5*3 . | F5*2 C5*2 A4*3 . | Bb4*2 D5 G5 . F5 D5*2 | E5*2 G5*2 C5*4 |
        F5*2 D5 F5 A5*3 G5 | E5*2 C5*2 F5*2 D5*2 | G5 F5 D5*2 E5*2 G5*2 | F5*6 .*2`
    },
    // 地图：好奇、蹦跳着探路
    map: {
      bpm: 106, steps: 8, swing: 0.24, leads: ['whistle', 'xylo'],
      bass: 'r...f...', comp: '..c...c.', pad: false, drum: ['k.......', '....s...', 'h..hh..h'],
      chords: 'G|Em|C|D|G|Em|Am D|G|C|G|Am|D|C|Bm Em|Am D|G',
      tune: `D5 . B4 D5 E5*2 .*2 | B4 . G4 B4 A4*2 .*2 | C5 . E5 G5 E5*2 C5*2 | A4*2 F#4 A4 D5*3 . |
        G5 . D5 E5 B4*2 .*2 | E5 . B4 G4 E4*2 G4*2 | C5 B4 A4*2 F#4 A4 C5*2 | B4*2 G4*2 .*4 |
        E5*3 D5 C5*2 G4*2 | D5*3 B4 G4*2 D5*2 | C5 . C5 E5 A5*2 E5*2 | F#5*4 D5*2 .*2 |
        G5*2 E5 C5 . E5 D5*2 | F#5*2 D5*2 B4*2 G4*2 | A4 C5 E5*2 D5 C5 A4*2 | G4*3 B4 G5*2 .*2`
    },
    // 飞行：开阔、冒险感
    fly: {
      bpm: 132, steps: 8, swing: 0, leads: ['whistle', 'horn'],
      bass: 'r.rf..r.', comp: '01213121', pad: true, drum: ['k..k..k.', '..s...s.', 'hhhhhhhh'],
      chords: 'D|A|Bm|G|D|A|G A|D|G|D|Em|A|G|F#m Bm|Em A|D',
      tune: `A4*3 D5*3 E5*2 | C#5*3 E5*3 A5*2 | F#5*6 D5 E5 | D5*4 B4*4 |
        A4*3 D5*3 F#5*2 | E5*3 C#5*3 B4*2 | B4*2 D5*2 C#5*2 E5*2 | D5*6 .*2 |
        B5*4 A5*2 G5*2 | F#5*3 E5*3 D5*2 | G5*4 F#5*2 E5*2 | C#5*3 E5*5 |
        B5*3 G5*3 D5*2 | A5*2 F#5*2 D5*4 | E5*2 G5*2 F#5 E5 C#5*2 | D5*6 .*2`
    },
    // 小游戏：俏皮、留白多，不抢注意力
    play: {
      bpm: 102, steps: 8, swing: 0.18, snapInst: 'snap', leads: ['marimba', 'marimba'],
      bass: 'r...f...', comp: '..c..c..', pad: false, drum: ['k...k...', '......s.', 'h.h.h.h.'],
      chords: 'C|Am|F|G|C|Am|Dm G|C|F|C|F|G|Am|Em|Dm G|C',
      tune: `G4 C5 . G4 E5*2 .*2 | D5 E5 . C5 A4*2 .*2 | A4 C5 . F5 E5 C5 A4*2 | B4*2 D5 . G4*2 .*2 |
        G4 C5 . E5 G5*2 .*2 | E5 D5 C5 . A4 C5 E5*2 | F5 D5 A4*2 B4 D5 F5*2 | E5 . C5 . C5*2 .*2 |
        A5*2 F5 A5 . G5 F5*2 | E5*2 C5 E5 G5*2 .*2 | F5 . E5 . D5 C5 A4*2 | D5*2 B4 D5 G5*2 .*2 |
        C5 E5 . A5 G5 E5 C5*2 | B4 E5 . G5 E5*2 B4*2 | A4 D5 F5*2 D5 B4 G4*2 | C5*2 . G4 C5*2 .*2`
    },
    // 夜晚：安静的三拍摇篮
    night: {
      bpm: 80, steps: 6, swing: 0, bassInst: 'bass', leads: ['bell', 'bell'],
      bass: 'r.....', comp: '.12321', pad: true, drum: ['......', '......', '..h.h.'],
      chords: 'Bb|Gm|Eb|F|Bb|Gm|F|Bb|Eb|Bb|Cm|F|Eb|Dm|F|Bb',
      tune: `F5*3 D5 C5*2 | D5*4 Bb4*2 | G4*2 Bb4*2 Eb5*2 | C5*6 |
        F5*3 D5 Bb4*2 | G5*4 D5*2 | Eb5*2 C5*2 A4*2 | Bb4*5 . |
        G5*3 F5 Eb5*2 | D5*4 F5*2 | Eb5*2 D5*2 C5*2 | A4*4 C5*2 |
        Bb4*2 Eb5*2 G5*2 | F5*4 D5*2 | C5*3 Eb5 A4*2 | Bb4*6`
    },
    // 庆祝：蹦蹦跳跳
    party: {
      bpm: 132, steps: 8, swing: 0.1, leads: ['xylo', 'whistle'],
      bass: 'r.f.r.f.', comp: '.c.c.c.c', pad: false, drum: ['k...k...', '..s...s.', 'h.hhh.hh'],
      chords: 'A|D|A|E|A|F#m|D E|A|D|A|Bm|E|D|C#m F#m|Bm E|A',
      tune: `E5 E5 C#5 E5 . F#5 E5*2 | F#5 . D5 F#5 A5*2 .*2 | E5 E5 C#5 A4 . C#5 E5*2 | B4 C#5 D5 . E5*2 .*2 |
        C#5 E5 A5 . G#5 . E5*2 | F#5 A5 . F#5 C#5*2 .*2 | D5 F#5 . A5 G#5 F#5 E5*2 | A5*2 E5 . A4*2 .*2 |
        A5*2 . F#5 D5 F#5 A5*2 | E5*2 . C#5 A4 C#5 E5*2 | D5 F#5 B5 . A5 F#5 D5*2 | G#5*2 E5 . B4*2 .*2 |
        F#5 F#5 . A5 F#5 D5 A4*2 | G#5*2 E5 . F#5*2 C#5*2 | D5 B4 D5 F#5 E5 D5 B4*2 | A4 . C#5 . A5*2 .*2`
    }
  };

  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function pitchClass(s) { return PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0); }
  function midi(s) { return pitchClass(s) + 12 * (parseInt(s.slice(-1), 10) + 1); }

  // 把谱子编译成「每步要发的音」：[乐器, 音高, 步数, 力度]，乐器 'lead' 由循环次数决定
  const compiled = {};
  function compile(name) {
    if (compiled[name]) return compiled[name];
    const s = SONGS[name], n = s.steps;
    const bars = s.tune.split('|'), chords = s.chords.split('|');
    const ev = Array.from({ length: bars.length * n }, () => []);
    bars.forEach((bar, b) => {
      let p = 0;
      for (const tk of bar.trim().split(/\s+/)) {
        const [nt, l] = tk.split('*'), len = l ? +l : 1;
        if (nt !== '.') ev[b * n + p].push(['lead', midi(nt), len, p === 0 ? 1 : 0.86]);
        p += len;
      }
      if (p !== n) console.warn('[audio] 小节长度不对', name, b + 1, p);

      const cs = chords[b].trim().split(' '), span = n / cs.length;
      for (let i = 0; i < n; i++) {
        const at = ev[b * n + i], c = cs[Math.floor(i / span)];
        const minor = c.slice(-1) === 'm', pc = (pitchClass(c) + 12) % 12;
        const root = 36 + (pc < 4 ? pc + 12 : pc);          // 低音 E2~D#3，小喇叭也听得见
        const mid = 55 + ((pc - 7 + 12) % 12);              // 和弦 G3 起
        const triad = [mid, mid + (minor ? 3 : 4), mid + 7, mid + 12];
        if (s.pad && i % span === 0) for (let k = 0; k < 3; k++) at.push(['pad', triad[k], span, 1]);
        // 换和弦的第一拍总落在根音
        const bs = i % span === 0 ? 'r' : s.bass[i];
        if (bs !== '.') at.push([s.bassInst || 'pizz', bs === 'f' ? root + 7 : root, 1.8, i ? 0.8 : 1]);
        const cp = s.comp[i];
        if (cp === 'c') for (let k = 0; k < 3; k++) at.push(['pluck', triad[k], 1, 0.6]);
        else if (cp !== '.') at.push(['pluck', triad[+cp], 1, 0.75]);
        if (s.drum[0][i] === 'k') at.push(['kick', 0, 1, 0.8]);
        if (s.drum[1][i] === 's') at.push([s.snapInst || 'clap', 0, 1, 0.7]);
        if (s.drum[2][i] === 'h') at.push(['hat', 0, 1, i % 2 ? 0.6 : 1]);
      }
    });
    return (compiled[name] = { ev, stepDur: 30 / s.bpm, swing: s.swing, leads: s.leads });
  }

  // ───────────── 音乐调度（前瞻 0.3 秒，定时器只负责排程） ─────────────
  const AHEAD = 0.3;
  let wanted = null, track = null, timer = 0;

  function startTrack(name) {
    const song = compile(name), t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(1, t + 0.7);
    out.connect(musicBus); out.connect(reverb);
    track = { name, song, out, step: 0, loop: 0, next: t + 0.12 };
    if (!timer) timer = setInterval(schedule, 60);
    schedule();
  }

  function fadeTrack() {
    if (!track) return;
    const out = track.out, t = ctx.currentTime;
    track = null;
    clearInterval(timer); timer = 0;
    out.gain.cancelScheduledValues(t);
    out.gain.setTargetAtTime(0, t, 0.2);
    setTimeout(() => out.disconnect(), 1500);
  }

  function schedule() {
    if (!track || document.hidden) return;
    const now = ctx.currentTime, { song, out } = track;
    if (track.next < now - 0.05) track.next = now + 0.05; // 卡顿后不补发一堆音
    while (track.next < now + AHEAD) {
      const t = track.next + (track.step % 2 ? song.swing * song.stepDur : 0);
      const lead = song.leads[track.loop % song.leads.length];
      for (const [who, m, len, v] of song.ev[track.step]) {
        inst[who === 'lead' ? lead : who](m, t, len * song.stepDur, v, out);
      }
      track.next += song.stepDur;
      if (++track.step >= song.ev.length) { track.step = 0; track.loop++; }
    }
  }

  function music(name) {
    if (!Object.prototype.hasOwnProperty.call(SONGS, name)) return;
    wanted = name;                       // 未解锁时先记住，解锁后开始
    if (!ctx || (track && track.name === name)) return;
    fadeTrack();
    startTrack(name);
  }

  function stopMusic() {
    wanted = null;
    if (ctx) fadeTrack();
  }

  // ───────────── 音效 ─────────────
  let starCombo = 0, starAt = 0;
  const lastSfx = {};
  const seq = (t, gap, notes, fn) => notes.forEach((m, i) => fn(m, t + i * gap, i));

  const SFX = {
    tap(t, d) { tone({ f: 560, to: 820, t, dur: 0.1, v: 0.22, dest: d }); },
    click(t, d) { tone({ f: 1050, to: 780, t, dur: 0.05, v: 0.14, type: 'triangle', dest: d }); },
    pop(t, d) {
      tone({ f: 320, to: 980, slide: 0.07, t, dur: 0.12, v: 0.3, dest: d });
      noise({ f: 1800, t, dur: 0.04, v: 0.07, dest: d });
    },
    star(t, d) { // 连续收集时音高逐级上升
      starCombo = t - starAt < 1.6 ? Math.min(starCombo + 1, 7) : 0;
      starAt = t;
      const m = [76, 79, 81, 84, 86, 88, 91, 93][starCombo];
      tone({ f: hz(m), t, dur: 0.4, v: 0.2, dest: d });
      tone({ f: hz(m + 7), t: t + 0.07, dur: 0.5, v: 0.13, dest: d });
    },
    bump(t, d) { // 软软的弹簧
      seq(t, 0.09, [57, 54, 52], (m, at, i) =>
        tone({ f: hz(m), to: hz(m + 5), t: at, dur: 0.14, v: 0.26 / (i + 1), type: 'triangle', dest: d }));
    },
    whoosh(t, d) { noise({ f: 350, to: 1700, q: 1.2, t, dur: 0.5, a: 0.18, v: 0.24, dest: d }); },
    transform(t, d) {
      noise({ f: 300, to: 2600, q: 1.5, t, dur: 1, a: 0.5, v: 0.14, dest: d });
      seq(t, 0.09, [60, 65, 67, 70, 72, 77, 79, 82], (m, at) =>
        tone({ f: hz(m), t: at, dur: 0.3, v: 0.15, type: 'triangle', dest: d }));
      [65, 72, 77, 81, 84].forEach(m => tone({ f: hz(m), t: t + 0.82, dur: 1.2, v: 0.11, a: 0.02, dest: d }));
    },
    splash(t, d) {
      noise({ f: 1500, to: 450, t, dur: 0.38, a: 0.02, v: 0.22, dest: d });
      seq(t + 0.05, 0.075, [70, 77, 73, 81], (m, at) =>
        tone({ f: hz(m), to: hz(m + 7), t: at, dur: 0.07, v: 0.09, dest: d }));
    },
    grow(t, d) {
      seq(t, 0.11, [55, 60, 64, 69], (m, at) =>
        tone({ f: hz(m), to: hz(m + 5), t: at, dur: 0.18, v: 0.2, type: 'triangle', dest: d }));
      tone({ f: hz(84), t: t + 0.46, dur: 0.45, v: 0.13, dest: d });
    },
    good(t, d) { seq(t, 0.11, [72, 79, 76], (m, at) => inst.bell(m, at, 0.3, 0.75, d)); },
    oops(t, d) { // 温和的「咦？」，不带失败感
      tone({ f: hz(64), t, dur: 0.18, v: 0.18, dest: d });
      tone({ f: hz(62), to: hz(67), t: t + 0.17, dur: 0.26, v: 0.17, dest: d });
    },
    hoist(t, d) {
      for (let i = 0; i < 7; i++) {
        tone({ f: 190 + i * 26, t: t + i * 0.085, dur: 0.075, v: 0.16, type: 'triangle', dest: d });
      }
    },
    drop(t, d) {
      tone({ f: 680, to: 250, t, dur: 0.24, v: 0.17, dest: d });
      tone({ f: 150, to: 65, t: t + 0.22, dur: 0.18, v: 0.34, dest: d });
    },
    win(t, d) {
      seq(t, 0.13, [67, 72, 71, 74, 79], (m, at) => inst.horn(m, at, 0.2, 0.9, d));
      [72, 76, 79, 84].forEach(m => tone({ f: hz(m), t: t + 0.7, dur: 1.3, v: 0.12, a: 0.015, dest: d }));
      seq(t + 0.75, 0.08, [88, 91, 96], (m, at) => tone({ f: hz(m), t: at, dur: 0.5, v: 0.06, dest: d }));
    }
  };

  // 上下文未运行时不排音效，否则恢复瞬间会一起响；刚解锁的那一下放行
  function audible() {
    return ctx && !document.hidden && (ctx.state === 'running' || performance.now() - unlockedAt < 500);
  }

  // 同一编队共用一个警笛，起飞渐入，落地渐出。连续变调避免尖锐的跳音。
  let patrol = null;
  function siren(active) {
    const on = active && vol.sfx > 0 && audible();
    if (!on && !patrol) return;
    const t = ctx.currentTime;
    if (!on) {
      const { tone, sweep, out } = patrol;
      patrol = null;
      glide(out.gain, 0, .025);
      tone.stop(t + .14); sweep.stop(t + .14);
      return;
    }
    const level = CP.speaking ? .025 : .065;
    if (patrol) {
      if (patrol.level !== level) {
        glide(patrol.out.gain, level, .08);
        patrol.level = level;
      }
      return;
    }
    const tone = ctx.createOscillator(), sweep = ctx.createOscillator();
    const depth = ctx.createGain(), out = ctx.createGain();
    tone.frequency.value = 680; sweep.frequency.value = 1;
    depth.gain.value = 185; out.gain.value = 0;
    sweep.connect(depth); depth.connect(tone.frequency);
    tone.connect(out); out.connect(sfxBus);
    tone.onended = () => { tone.disconnect(); out.disconnect(); sweep.disconnect(); depth.disconnect(); };
    sweep.start(t); tone.start(t); glide(out.gain, level, .08);
    patrol = { tone, sweep, out, level };
  }

  function sfx(name) {
    if (!Object.prototype.hasOwnProperty.call(SFX, name) || !audible()) return;
    const now = performance.now();
    if (now - (lastSfx[name] || -1e9) < 45) return; // 同名音效防叠爆
    lastSfx[name] = now;
    SFX[name](ctx.currentTime + 0.005, sfxBus);
  }

  // 叮当工厂的喇叭声：CP.audio.sound(id, { by: 用哪种乐器, notes: [音高…], gap: 每个音隔多久, icon(ctx) 小图标 })
  // honk(声音 id, 主角)：没选声音时用这位主角自己的提示音
  const SOUNDS = {};
  function addSound(id, def) { if (!inst[def.by]) throw new Error('声音 ' + id + ' 的乐器 ' + def.by + ' 没有'); SOUNDS[id] = { id, ...def }; }
  function honk(id, who) {
    if (!audible()) return;
    const s = SOUNDS[id] || VOICES[who] || { by: 'pluck', cue: [76, 83] };
    seq(ctx.currentTime + 0.005, s.gap || 0.13, s.notes || s.cue, (m, at) => inst[s.by](m, at, 0.26, 0.9, sfxBus));
  }
  function note(i) { // 0~3 是四个贝壳（do mi sol 高音 do），4~7 继续往上，随便组合都好听
    const m = [60, 64, 67, 72, 74, 76, 79, 84][i];
    if (m === undefined || !audible()) return;
    const t = ctx.currentTime + 0.005;
    tone({ f: hz(m), t, dur: 0.85, v: 0.34, type: 'triangle', dest: sfxBus });
    tone({ f: hz(m) * 2, t, dur: 0.55, v: 0.1, dest: sfxBus });
    noteDuck = true;
    updateDuck();
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { noteDuck = false; updateDuck(); }, 900);
  }

  // ───────────── 语音 ─────────────
  const synth = window.speechSynthesis || null;
  const Utter = window.SpeechSynthesisUtterance;
  // 系统语音常把“队长”读错，换成同音字再念；和 tools/voices/voices.json 的 say 保持一致
  const sound = s => String(s).replace(/队长/g, '队掌').replace(/长(?=胖|得)/g, '掌');
  let speech = null;   // 当前占用「说话」通道的任务 {finish}，朗读和家人录音共用
  let voiceSeq = 0;
  CP.speaking = '';    // 正在说话的角色 id，画面据此动嘴
  let cancelledAt = -1e9;

  function cancelSynth() {
    cancelledAt = performance.now();
    synth.cancel();
  }

  // 声线：cue 是开口前的提示音 [音高...]，用不同乐器区分；主角的声线由 js/heroes/<id>.js 登记
  const VOICES = {
    rain: { pitch: 1.6, rate: 1.0, cue: [76, 76, 81], by: 'xylo' },
    hoist: { pitch: 1.25, rate: 0.92, cue: [74, 71], by: 'marimba' },
    stars: { pitch: 0.95, rate: 0.82, cue: [67, 64], by: 'flute' },
    shells: { pitch: 1.1, rate: 1.04, cue: [84, 79, 84], by: 'pluck' },
    bridge: { pitch: 0.65, rate: 0.82, cue: [48, 55], by: 'horn' },
    boss: { pitch: 0.78, rate: 0.88, cue: [55, 52], by: 'horn' }
  };
  const own = new Set(); // 配音单独成文件、按需加载的主角
  let first = 'rain'; // 不认识的角色用第一位登记的主角
  function addVoice(id, v, file) {
    if (first === 'rain' && !(CP.residents || {})[id]) first = id;
    VOICES[id] = { pitch: 1.2, rate: 1, cue: [76, 83], by: 'pluck', ...v };
    if (file && !v?.systemOnly) own.add(id);
  }
  let cueWho = '', cueAt = -1e9;

  // 换人说话或隔了一阵才响，免得连着几句都「叮」；返回要等待的秒数
  function playCue(role) {
    const now = performance.now(), same = cueWho === role && now - cueAt < 8000;
    cueAt = now;
    if (same || !audible() || ctx.state !== 'running') return 0;
    cueWho = role;
    const v = VOICES[role], t = ctx.currentTime + 0.01;
    v.cue.forEach((m, i) => inst[v.by](m, t + i * 0.08, 0.1, 0.45, sfxBus));
    return v.cue.length * 0.08 + 0.08;
  }

  function getVoices() {
    try { return synth ? synth.getVoices() || [] : []; } catch (e) { return []; }
  }

  // 只用本机中文音色：在线音色会把台词（可能含孩子名字）发到网上
  function pickVoice(list) {
    const lang = v => (v.lang || '').replace('_', '-').toLowerCase();
    const score = v => (/zh-(cn|hans)|cmn/.test(lang(v)) ? 10 : 0) +
      (/ting|婷|xiaoxiao|晓晓|xiaoyi|晓伊|yue|月/i.test(v.name) ? 5 : 0) +
      (/premium|enhanced|natural|优|高/i.test(v.name) ? 3 : 0) -
      (/eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i.test(v.name) ? 8 : 0);  // 系统自带的机械趣味音
    return list.filter(v => v.localService !== false && /^(zh|cmn)/.test(lang(v)))
      .sort((a, b) => score(b) - score(a))[0] || null;
  }

  // 音色异步加载；Safari 可能不触发 voiceschanged，所以用轮询
  async function waitVoices() {
    for (let i = 0; i < 8 && !getVoices().length; i++) await wait(60);
    return getVoices();
  }

  function primeSpeech() {
    if (primed || !synth || !Utter) return;
    primed = true;
    try {
      getVoices();
      if (speech) return;
      const u = new Utter(' ');
      u.volume = 0; u.lang = 'zh-CN';
      synth.speak(u);
    } catch (e) {}
  }

  // 占用说话通道，返回 {promise, finish, onStop}；新任务会先结束旧任务
  function claimVoice(role) {
    stopSay();
    const id = ++voiceSeq;
    let resolve;
    const job = { id, onStop: null, promise: new Promise(r => { resolve = r; }), done: false };
    job.finish = ok => {
      if (job.done) return;
      job.done = true;
      const stop = job.onStop;
      job.onStop = null;
      if (stop) { try { stop(); } catch (e) {} }
      if (speech === job) { speech = null; CP.speaking = ''; updateDuck(); }
      resolve(ok);
    };
    speech = job;
    CP.speaking = role || '';
    updateDuck();
    return job;
  }

  function stopSay() { if (speech) speech.finish(false); }

  // 完整读完得到 true，被打断或没有语音得到 false；任何情况都会 resolve
  function say(text, opts) {
    const o = opts || {};
    const str = String(text == null ? '' : text).trim();
    if (!str || recording || document.hidden) { stopSay(); return Promise.resolve(false); }
    const role = roleOf(o.who); // 一开口就定下是谁，中途换主角不影响这一句
    const job = claimVoice(role);
    voiceOver(job, str, role).catch(() => false)
      .then(ok => { if (!ok && !job.done) return speak(job, str, o, role); })
      .catch(() => job.finish(false));
    return job.promise;
  }

  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  // 'hero' 是当前主角；不认识的算第一位主角
  const roleOf = who => {
    if (who === 'hero') who = CP.save && CP.save.hero;
    return has(VOICES, who) ? who : first;
  };

  // 没打包时按需加载主角配音，加载好得到 true，失败得到 false；居民和安安在 voices.js 里，不用加载
  const loads = {};
  function loadVoice(id) {
    if (CP.voiceDir) return Promise.resolve(true); // 打包版一句一个文件，见 loadClip
    if (!own.has(id)) return Promise.resolve(has(VOICES, id));
    if (!loads[id]) loads[id] = new Promise(ok => {
      const el = document.createElement('script');
      el.async = true;
      el.onload = () => ok(true);
      el.onerror = () => { // 过一阵才允许重试，免得每句话都去请求
        el.remove(); ok(false);
        setTimeout(() => { delete loads[id]; }, 20000);
      };
      el.src = 'js/voices-' + id + '.js';
      document.head.appendChild(el);
    });
    return loads[id];
  }

  // 打包版：每句配音是一个小文件，用到才下载；文件名由“角色|台词”算出，算法和 tools/build.js 一致
  function clipName(key) {
    let a = 0x811c9dc5, b = 0x1b873593;
    for (let i = 0; i < key.length; i++) { const c = key.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b); b ^= b >>> 13; }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36);
  }
  const clipLoads = {};
  function loadClip(key) {
    if (!CP.voiceDir || has(CP.voiceData, key)) return Promise.resolve(has(CP.voiceData, key));
    if (!clipLoads[key]) clipLoads[key] = new Promise(ok => {
      const el = document.createElement('script');
      el.async = true;
      el.onload = () => { el.remove(); ok(true); };
      el.onerror = () => { el.remove(); ok(false); setTimeout(() => { delete clipLoads[key]; }, 20000); };
      el.src = CP.voiceDir + clipName(key) + '.js';
      document.head.appendChild(el);
    });
    return clipLoads[key];
  }
  // 提前下载马上会用到的台词：[[who, text], ...]，后来的排前面；一次只下两句，不和正要说的那句抢网速
  let ahead = [], fetching = 0;
  function preload(list) {
    if (!CP.voiceDir) return;
    const keys = list.filter(([who]) => !VOICES[roleOf(who)].systemOnly).map(([who, text]) => roleOf(who) + '|' + text).filter(k => !has(CP.voiceData, k) && !clipLoads[k]);
    ahead = [...new Set([...keys, ...ahead])];
    pump();
  }
  function pump() {
    while (fetching < 2 && ahead.length) {
      fetching++;
      loadClip(ahead.shift()).then(() => { fetching--; pump(); });
    }
  }

  // 预生成配音：放出来了返回 true，没有或解码失败返回 false，由系统语音接手
  const clips = new Map();
  async function voiceOver(job, str, role) {
    if (!ctx || vol.voice <= 0 || VOICES[role].systemOnly) return false;
    const key = role + '|' + str;
    // 配音还在路上就稍等一下，太久则先用系统语音
    if (!has(CP.voiceData, key)) await Promise.race([CP.voiceDir ? loadClip(key) : loadVoice(role), wait(CP.voiceDir ? 2500 : 1500)]);
    if (job.done) return true;
    const data = CP.voiceData;
    if (!has(data, key)) return false;
    let buf = clips.get(key);
    if (!buf) {
      const bin = atob(data[key]), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      buf = await decode(bytes.buffer);
    }
    clips.delete(key);
    clips.set(key, buf); // 只留最近 20 句，省内存
    if (clips.size > 20) clips.delete(clips.keys().next().value);
    return job.done || playDecoded(job, buf, 1);
  }

  async function speak(job, str, o, role) {
    // 没有可用语音时停留片刻，让画面上的手势指引有时间展示
    const silent = () => {
      const id = setTimeout(() => job.finish(false), Math.min(2500, 500 + str.length * 120));
      job.onStop = () => clearTimeout(id);
    };
    if (!synth || !Utter || vol.voice <= 0) return silent();
    let voices = getVoices();
    if (!voices.length) voices = await waitVoices();
    if (job.done) return;
    const voice = pickVoice(voices);
    if (voices.length && !voice) return silent();

    // 取消后立刻 speak 在 Chrome/Safari 会丢句，隔一小段再说；连续打断时只有最后一句真正开口
    if (synth.speaking || synth.pending) cancelSynth();
    // 至少等 40ms：同一瞬间的连续调用不会进队列又被取消（那会让 Chrome 的队列卡住）
    await wait(Math.max(40, cancelledAt + 120 - performance.now()));
    if (job.done) return;
    const cue = playCue(role);
    if (cue) await wait(cue * 1000);
    if (job.done) return;
    const u = new Utter(sound(str));
    u.lang = 'zh-CN';
    if (voice) u.voice = voice;
    u.rate = o.rate || VOICES[role].rate;
    u.pitch = o.pitch || VOICES[role].pitch;
    u.volume = vol.voice;
    job.utter = u; // 保留引用，防止被回收后 onend 丢失

    const t0 = performance.now(), limit = 4000 + str.length * 480 / Math.min(1, u.rate);
    let started = false, ended = false, retried = false, idle = 0;
    u.onstart = () => { started = true; };
    u.onend = () => { ended = true; job.finish(true); };
    u.onerror = () => { if (performance.now() - cancelledAt > 140) job.finish(false); }; // 重试前的取消不算出错
    // 看门狗：onend 不触发、卡在队列、完全没启动，都能收尾
    const dog = setInterval(() => {
      const el = performance.now() - t0;
      idle = synth.speaking || synth.pending ? 0 : idle + 1;
      if (!started && !retried && el > 1500) { // 队列卡住：清空后重说一次
        retried = true;
        cancelSynth();
        setTimeout(() => { if (!job.done) { try { synth.speak(u); } catch (e) { job.finish(false); } } }, 150);
        return;
      }
      if (started && idle >= 3) job.finish(true);
      else if (!started && (el > 5000 || (el > 2600 && idle >= 3))) job.finish(false);
      else if (el > limit) job.finish(false);
    }, 200);
    job.onStop = () => {
      clearInterval(dog);
      u.onstart = u.onend = u.onerror = null;
      if (!ended) cancelSynth();
    };
    synth.resume(); // Chrome 从后台回来可能停在暂停状态
    synth.speak(u);
  }

  // ───────────── 家人录音 ─────────────
  const SLOTS = ['start', 'cheer'], MAX_REC = 15000;
  const memory = {};       // IndexedDB 不可用时本次会话内仍能用
  let recording = null;
  let lastSave = Promise.resolve(false);
  let dbPromise = null;

  function openDB() {
    if (!dbPromise) dbPromise = new Promise((ok, no) => {
      const r = indexedDB.open('cloud-post-audio', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('rec');
      r.onsuccess = () => ok(r.result);
      r.onerror = r.onblocked = () => no(r.error);
      setTimeout(() => no(new Error('timeout')), 3000);
    });
    dbPromise.catch(() => { dbPromise = null; });
    return dbPromise;
  }

  async function dbRun(mode, fn) {
    const db = await openDB();
    return new Promise((ok, no) => {
      const tx = db.transaction('rec', mode), rq = fn(tx.objectStore('rec'));
      tx.oncomplete = () => ok(rq.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  }

  async function loadRec(slot) {
    if (memory[slot]) return memory[slot];
    try { return (await dbRun('readonly', s => s.get(slot))) || null; } catch (e) { return null; }
  }

  async function saveRec(slot, data) { // 存 ArrayBuffer，旧版 Safari 存 Blob 有问题
    try {
      await dbRun('readwrite', s => s.put(data, slot));
      delete memory[slot];
    } catch (e) {
      memory[slot] = data;
      console.warn('[audio] 录音无法长期保存，仅本次可用');
    }
  }

  function pickMime() {
    const safari = /^((?!chrome|android|crios).)*safari/i.test(navigator.userAgent);
    const list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
    if (safari) list.unshift(list.pop());
    if (!MediaRecorder.isTypeSupported) return '';
    return list.find(t => MediaRecorder.isTypeSupported(t)) || '';
  }

  function endRecording(job) {
    clearTimeout(job.timer);
    if (job.stream) job.stream.getTracks().forEach(t => t.stop());
    if (recording !== job) return;
    recording = null;
    setSession('playback');
    if (ctx && !document.hidden && ctx.state !== 'running') quiet(ctx.resume());
    updateDuck();
  }

  async function recStart(slot) {
    if (SLOTS.indexOf(slot) < 0 || recording) return false;
    if (!window.MediaRecorder || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
    stopSay();
    const job = recording = { slot, cancelled: false };
    const aborted = new Promise(r => { job.abort = () => { job.cancelled = true; r(null); }; });
    updateDuck();
    setSession('play-and-record');
    try {
      const ask = navigator.mediaDevices.getUserMedia({ audio: true });
      // 等授权时就被取消：迟到的麦克风也要关掉
      ask.then(s => { if (job.cancelled) s.getTracks().forEach(t => t.stop()); }, () => {});
      job.stream = await Promise.race([ask, aborted]);
      if (!job.stream || job.cancelled) { endRecording(job); return false; }
      const mime = pickMime(), chunks = [];
      const mr = job.mr = new MediaRecorder(job.stream, mime ? { mimeType: mime } : undefined);
      mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      const stopped = new Promise(r => { mr.onstop = mr.onerror = r; job.stopped = r; });
      job.saved = stopped.then(async () => {
        endRecording(job);
        if (!chunks.length) return false;
        const type = mr.mimeType || mime || chunks[0].type;
        await saveRec(slot, { type, buf: await new Response(new Blob(chunks, { type })).arrayBuffer() });
        return true;
      }).catch(() => false);
      lastSave = job.saved;
      mr.start();
      job.timer = setTimeout(recStop, MAX_REC); // 最长 15 秒，自动保存
      return true;
    } catch (e) {
      endRecording(job);
      return false;
    }
  }

  function recStop() {
    const job = recording;
    if (!job) { const p = lastSave; lastSave = Promise.resolve(false); return p; } // 已自动停止时返回那次结果
    if (!job.mr) { job.abort(); return Promise.resolve(false); }
    try { if (job.mr.state !== 'inactive') job.mr.stop(); } catch (e) { job.stopped(); }
    setTimeout(job.stopped, 3000); // onstop 不触发时兜底
    return job.saved;
  }

  // 播完才 resolve；有录音为 true（含中途被打断），没有或放不出来为 false
  async function recPlay(slot) {
    if (recording) return false;
    const seqNo = voiceSeq;
    const data = await loadRec(slot);
    if (!data) return false;
    if (seqNo !== voiceSeq || recording || document.hidden) return true; // 读取期间已有新的话要说
    if (vol.voice <= 0) return true;
    unlock();
    const job = claimVoice();
    let ok = false;
    try { ok = await playBuffer(job, data); } catch (e) {}
    if (!ok && !job.done) { try { ok = await playElement(job, data); } catch (e) {} }
    if (!ok && !job.done) { job.finish(false); return false; }
    await job.promise;
    return true;
  }

  function decode(ab) {
    return new Promise((ok, no) => { // 旧版 Safari 只支持回调形式
      const p = ctx.decodeAudioData(ab, ok, no);
      if (p && p.catch) p.catch(no);
      setTimeout(() => no(new Error('timeout')), 4000);
    });
  }

  function playDecoded(job, buf, level) {
    if (!buf.length) return false;
    const g = ctx.createGain(), s = ctx.createBufferSource();
    g.gain.value = level;
    s.buffer = buf; s.connect(g); g.connect(voiceBus);
    const id = setTimeout(() => job.finish(true), buf.duration * 1000 + 1200); // onended 不触发时兜底
    s.onended = () => job.finish(true);
    job.onStop = () => {
      clearTimeout(id); s.onended = null;
      try { s.stop(); } catch (e) {}
      s.disconnect(); g.disconnect();
    };
    s.start();
    return true;
  }

  async function playBuffer(job, data) {
    if (!ctx) return false;
    const buf = await decode(data.buf.slice(0));
    if (job.done) return true;
    // 手机录音常偏小声，适度放大
    const d = buf.getChannelData(0);
    let peak = 0;
    for (let i = 0; i < d.length; i += 4) peak = Math.max(peak, Math.abs(d[i]));
    return playDecoded(job, buf, Math.min(4, 0.8 / Math.max(peak, 0.01)));
  }

  async function playElement(job, data) {
    const url = URL.createObjectURL(new Blob([data.buf], { type: data.type }));
    const a = new Audio(url);
    a.volume = vol.voice;
    const id = setTimeout(() => job.finish(true), MAX_REC + 2000);
    job.onStop = () => { clearTimeout(id); a.onended = a.onerror = null; a.pause(); URL.revokeObjectURL(url); };
    a.onended = () => job.finish(true);
    try { await a.play(); return true; } catch (e) {
      if (!job.done) { const stop = job.onStop; job.onStop = null; stop(); }
      return false;
    }
  }

  const rec = {
    start: recStart,
    stop: recStop,
    play: recPlay,
    has: slot => loadRec(slot).then(d => !!d),
    async remove(slot) {
      delete memory[slot];
      try { await dbRun('readwrite', s => s.delete(slot)); } catch (e) {}
    }
  };

  // ───────────── 前后台切换 ─────────────
  function onHide() {
    siren(false);
    stopSay();
    if (recording) recStop();
    if (ctx) { try { quiet(ctx.suspend()); } catch (e) {} }
  }
  function onShow() {
    if (ctx) { try { quiet(ctx.resume()); } catch (e) {} }
  }
  document.addEventListener('visibilitychange', () => { document.hidden ? onHide() : onShow(); });
  window.addEventListener('pagehide', onHide);
  window.addEventListener('pageshow', onShow);
  // iPad 来电、Siri 打断后，或旧版 iOS 只认抬手手势：任意触摸都尝试恢复
  for (const e of ['pointerup', 'touchend', 'keydown']) {
    window.addEventListener(e, () => { if (!ctx || ctx.state !== 'running') unlock(); }, { passive: true });
  }

  CP.audio = { unlock, music, stopMusic, sfx, siren, note, sound: addSound, sounds: SOUNDS, honk, say, stopSay, addVoice, loadVoice, preload, setVolumes, rec };
})();
