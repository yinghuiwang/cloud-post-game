"""云朵快递队配音工具：全部在本机生成，声线由 voices.json 的文字描述设计，不用任何真人录音。

用法（VENV=~/.cache/cloudpost-tts/venv）：
  $VENV/bin/python tools/voices/build.py refs      设计各角色、各情绪的参考音
  $VENV/bin/python tools/voices/build.py samples   试听样音 -> ~/.cache/cloudpost-tts/samples（主角在 samples-heroes）
  $VENV/bin/python tools/voices/build.py build     补齐缺失台词并写出 js/voices.js（居民和安安）与 js/voices-<主角>.js
  $VENV/bin/python tools/voices/build.py write     不生成，只把已有台词写出
后面可跟角色 id，只处理这些角色，例如 build paopao dali。中断后重跑会接着做，但不要同时开两个 build。
环境变量 WHISPER_PY 可指定装有 mlx-whisper 的 Python。
"""
import base64, difflib, gc, hashlib, json, os, re, shutil, subprocess, sys, time
from pathlib import Path

WORK = Path.home() / ".cache/cloudpost-tts"
os.environ.setdefault("HF_HOME", str(WORK / "hf"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
import mlx.core as mx
import numpy as np
import soundfile as sf
from pypinyin import lazy_pinyin
from scipy.signal import lfilter

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
CFG = json.loads((HERE / "voices.json").read_text("utf-8"))
REFS, LINES, SAMPLES = WORK / "refs", WORK / "lines", WORK / "samples"
SR, TARGET, PASS, TRIES, CHUNK = 24000, -18.0, 0.86, 5, 40


def digest(*parts):
    return hashlib.sha1("\0".join(map(str, parts)).encode()).hexdigest()[:16]


def load(name):
    from mlx_audio.tts.utils import load_model
    return load_model(name)


# ---------- 音频处理 ----------
def loudness(x):
    """近似 LUFS：K 加权后，只统计比最响处低 20dB 以内的 100ms 小段（短句用标准门限不稳）"""
    def biquad(x, f, q, gain=None):
        w = 2 * np.pi * f / SR
        al, c = np.sin(w) / (2 * q), np.cos(w)
        if gain is None:  # 高通
            b, a = [(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + al, -2 * c, 1 - al]
        else:             # 高架
            A = 10 ** (gain / 40); s = 2 * np.sqrt(A) * al
            b = [A * ((A + 1) + (A - 1) * c + s), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - s)]
            a = [(A + 1) - (A - 1) * c + s, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - s]
        return lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
    y = biquad(biquad(x, 1500, 0.707, 4), 38, 0.5)
    n = SR // 10
    p = np.array([np.mean(y[i:i + n] ** 2) for i in range(0, max(1, len(y) - n + 1), n)])
    return -0.691 + 10 * np.log10(p[p >= p.max() / 100].mean() + 1e-12)


def polish(x):
    """去首尾静音、统一响度、短淡入淡出"""
    n = SR // 100
    e = np.array([np.sqrt(np.mean(x[i:i + n] ** 2)) for i in range(0, len(x), n)])
    on = np.where(e > max(e.max() * 0.012, 1e-4))[0]
    x = x[max(0, on[0] - 3) * n:(on[-1] + 9) * n].astype(np.float64)
    x = x * 10 ** ((TARGET - loudness(x)) / 20)
    over = np.abs(x) > 0.7  # 软限幅，避免个别尖峰压低整句
    x[over] = np.sign(x[over]) * (0.7 + 0.18 * np.tanh((np.abs(x[over]) - 0.7) / 0.18))
    f = SR // 100
    x[:f] *= np.linspace(0, 1, f); x[-4 * f:] *= np.linspace(1, 0, 4 * f)
    return x


def write_mp3(wav, mp3):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-ac", "1", "-ar", str(SR), "-c:a", "libmp3lame",
                    "-b:a", "40k", "-map_metadata", "-1", str(mp3)], check=True)


# ---------- 回听校对 ----------
def hanzi(s):
    s = re.sub(r"\d", lambda m: "零一二三四五六七八九"[int(m[0])], s)
    return re.sub(r"[^\u4e00-\u9fff]", "", s)


def score(want, heard):
    """按无声调拼音比对，同音字不算错；语气词常被转写漏掉，不计"""
    soft = "[啊呀哇哦嘿哈呵嘘咦哎哟喽嘛呢啦吧嗯唔噢诶欸嗨]"
    a, b = (lazy_pinyin(re.sub(soft, "", hanzi(s))) for s in (want, heard))
    if not a:
        return 1.0  # 只有语气词，无法用转写判断
    return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()


def transcribe(paths):
    if not paths:
        return []
    py = os.environ.get("WHISPER_PY")
    if not py:
        exe = shutil.which("mlx_whisper")
        if not exe:
            sys.exit("找不到 mlx_whisper，请设置 WHISPER_PY")
        py = str(Path(exe).resolve().parent / "python3")
    env = {k: v for k, v in os.environ.items() if k != "HF_HOME"}
    env["HF_HUB_OFFLINE"] = "1"
    r = subprocess.run([py, str(HERE / "transcribe.py")], input=json.dumps([str(p) for p in paths]),
                       stdout=subprocess.PIPE, text=True, env=env, check=True)
    return json.loads(r.stdout)


# ---------- 参考音：同一角色的不同情绪，挑音色最接近的一条 ----------
def ref_path(who, emo):
    key = digest(CFG["design_model"], CFG["roles"][who], CFG["emotions"][emo], CFG["refs"][emo])
    return REFS / f"{who}-{emo}-{key}.wav"


def make_refs(clone=None, roles=None):
    todo = [w for w in roles or CFG["roles"] if any(not ref_path(w, e).exists() for e in CFG["emotions"])]
    if not todo:
        return
    REFS.mkdir(parents=True, exist_ok=True)
    cand = {}
    model = load(CFG["design_model"])
    for who in todo:
        for emo, mood in CFG["emotions"].items():
            for i in range(CFG["candidates"]):
                p = REFS / f"cand-{ref_path(who, emo).stem}-{i}.wav"
                cand.setdefault((who, emo), []).append(p)
                if p.exists():
                    continue
                mx.random.seed(int(digest(who, emo, i), 16) % 2**31)
                r = list(model.generate_voice_design(text=CFG["refs"][emo], language="chinese",
                                                     instruct=CFG["roles"][who] + mood, max_tokens=200))
                sf.write(p, polish(np.concatenate([np.array(x.audio) for x in r])), SR)
            print("候选", who, emo, flush=True)
    del model; gc.collect(); mx.clear_cache()

    allp = [p for ps in cand.values() for p in ps]
    heard = dict(zip(allp, transcribe(allp)))
    model = clone or load(CFG["clone_model"])
    vec = {}
    for p in allp:
        v = np.array(model.extract_speaker_embedding(mx.array(sf.read(p, dtype="float32")[0])).astype(mx.float32)).ravel()
        vec[p] = v / np.linalg.norm(v)
    for who in todo:
        good = {e: [p for p in cand[who, e] if score(CFG["refs"][e], heard[p]) >= PASS] or cand[who, e] for e in CFG["emotions"]}
        # 选一条 happy 作主音色，使其他情绪都能找到最像它的候选
        best = max(good["happy"], key=lambda a: sum(max(vec[a] @ vec[p] for p in good[e]) for e in good))
        for e in good:
            p = best if e == "happy" else max(good[e], key=lambda q: vec[best] @ vec[q])
            shutil.copy(p, ref_path(who, e))
            print(f"选定 {who} {e} 音色相似度 {vec[best] @ vec[p]:.3f} 回听：{heard[p]}", flush=True)
    if not clone:
        del model; gc.collect(); mx.clear_cache()


# ---------- 台词 ----------
def mood_of(text):
    """没有指定 emo 时按台词猜情绪"""
    if re.search(r"没关系|别怕|不怕|不着急|慢慢|再试|歇|休息|晚安|困|轻轻|嘘|睡", text):
        return "gentle"
    if re.search(r"咦|吗？|呢？|谁|什么|哪|猜", text):
        return "curious"
    if re.search(r"哇|太棒|真棒|厉害|成功|耶|万岁|漂亮|送到啦|修好啦|好啦！", text):
        return "excited"
    return "happy"


def norm(line):
    who = line["who"]
    emo = line.get("emo") or CFG.get("line_emotions", {}).get(line["text"])
    if emo not in CFG["emotions"]:
        emo = mood_of(line["text"])
    return who, emo, line["text"]


def spoken(text):
    """多音字换成读音唯一的同音字再合成（回听转写会自动纠成原字，查不出读错），只影响声音"""
    for a, b in CFG.get("say", {}).items():
        text = text.replace(a, b)
    return text


def line_path(who, emo, text):
    return LINES / f"{who}-{digest(CFG['clone_model'], ref_path(who, emo).name, spoken(text))}.wav"


def synth_chunk(model, todo):
    """回听不合格就换随机种子重来，保留得分最高的一版"""
    best, made = {}, []
    for n in range(TRIES):
        batch = [it for it in todo if best.get(it, (-1,))[0] < PASS]
        if not batch:
            break
        tmp = []
        for it in batch:
            who, emo, text = it
            chars = max(3, len(hanzi(text)))
            mx.random.seed(int(digest(*it, n), 16) % 2**31)
            r = list(model.generate(text=spoken(text), lang_code="chinese", ref_audio=str(ref_path(who, emo)),
                                    ref_text=CFG["refs"][emo], max_tokens=int(chars * 7 + 40)))
            x = polish(np.concatenate([np.array(y.audio) for y in r]))
            p = line_path(*it).with_suffix(f".{n}.tmp.wav")
            sf.write(p, x, SR)
            made.append(p)
            tmp.append((p, len(x) / SR / chars))
        for it, (p, pace), h in zip(batch, tmp, transcribe([p for p, _ in tmp])):
            s = score(it[2], h)
            if not 0.11 <= pace <= 0.65:  # 每字秒数异常：吞字或拖长
                s = min(s, 0.5)
            if s > best.get(it, (-1,))[0]:
                best[it] = (s, p, h)
        print(f"第 {n + 1} 轮生成 {len(batch)} 句，仍不合格 {sum(best[i][0] < PASS for i in todo)} 句", flush=True)
    for it in todo:
        s, p, h = best[it]
        meta = {"who": it[0], "emo": it[1], "text": it[2], "heard": h, "score": round(s, 3)}
        line_path(*it).with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False), "utf-8")
        shutil.copy(p, line_path(*it))
    for p in made:
        p.unlink()


def synth(items):
    """生成缺失台词，返回每句的回听结果"""
    LINES.mkdir(parents=True, exist_ok=True)
    todo = [it for it in items if not line_path(*it).exists()]
    print(f"共 {len(items)} 句，需生成 {len(todo)} 句", flush=True)
    if todo:
        make_refs(roles=list(dict.fromkeys(it[0] for it in todo)))
        model, t0 = load(CFG["clone_model"]), time.time()
        for i in range(0, len(todo), CHUNK):  # 分批存盘，中断了不用从头来
            synth_chunk(model, todo[i:i + CHUNK])
            n = min(i + CHUNK, len(todo))
            print(f"进度 {n}/{len(todo)}，平均每句 {(time.time() - t0) / n:.1f} 秒", flush=True)
    metas = [json.loads(line_path(*it).with_suffix(".json").read_text("utf-8")) for it in items]
    for m in metas:
        if m["score"] < PASS:
            print("需人工听：", json.dumps(m, ensure_ascii=False), flush=True)
    return metas


def samples(roles):
    items = [tuple(s) for s in CFG["samples"] if not roles or s[0] in roles]
    for i, (it, m) in enumerate(zip(items, synth(items)), 1):
        hero = (ROOT / "js/heroes" / f"{it[0]}.js").exists()
        mp3 = WORK / "samples-heroes" / f"{it[0]}-{it[1]}.mp3" if hero else SAMPLES / f"{i:02d}-{it[0]}-{it[1]}.mp3"
        mp3.parent.mkdir(parents=True, exist_ok=True)
        write_mp3(line_path(*it), mp3)
        x = sf.read(line_path(*it))[0]
        print(f"{mp3.name} {len(x) / SR:.1f}s {len(hanzi(it[2])) * SR / len(x):.1f}字/秒 响度{loudness(x):.1f} 得分{m['score']} 原文：{it[2]} 回听：{m['heard']}")


def collect():
    """登记过的台词：{文件名: {"角色|台词": (角色, 情绪, 台词)}}"""
    r = subprocess.run(["node", str(HERE / "collect.js")], stdout=subprocess.PIPE, text=True)
    if r.returncode:
        sys.exit("台词收集失败")
    files, skip = {"voices.js": {}}, set()
    for l in json.loads(r.stdout):
        if l["who"] not in CFG["roles"]:
            skip.add(l["who"])
            continue
        it = norm(l)
        files.setdefault(f"voices-{it[0]}.js" if l.get("own") else "voices.js", {})[f"{it[0]}|{l['text']}"] = it
    if skip:
        print("voices.json 里还没有这些角色的声线，先用系统语音：" + "、".join(sorted(skip)))
    if not any(files.values()):
        sys.exit("没有登记任何台词（CP.lines 为空）")
    return files


def write(roles, files=None):
    """写出 js/voices*.js；缺的台词跳过（游戏里会用系统语音代替）"""
    for name, items in (files or collect()).items():
        if roles and not any(it[0] in roles for it in items.values()):
            continue
        out = []
        for key, it in sorted(items.items()):
            wav = line_path(*it)
            if not wav.exists():
                continue
            mp3 = wav.with_suffix(".mp3")
            if not mp3.exists():
                write_mp3(wav, mp3)
            out.append(f"{json.dumps(key, ensure_ascii=False)}:\"{base64.b64encode(mp3.read_bytes()).decode()}\"")
        js = ("// 生成物，请勿手改：tools/voices/build.py\nwindow.CP = window.CP || {};\n"
              "CP.voiceData = Object.assign(CP.voiceData || {}, {\n" + ",\n".join(out) + "\n});\n")
        (ROOT / "js" / name).write_text(js, "utf-8")
        lack = len(items) - len(out)
        print(f"js/{name}：{len(out)} 句，{len(js) / 1e6:.2f} MB" + (f"，还缺 {lack} 句" if lack else ""), flush=True)


def build(roles):
    files = collect()
    synth([it for items in files.values() for it in items.values() if not roles or it[0] in roles])
    write(roles, files)


if __name__ == "__main__":
    cmds = {"refs": lambda roles: make_refs(roles=roles), "samples": samples, "build": build, "write": write}
    cmd, roles = (sys.argv[1:2] or [""])[0], sys.argv[2:]
    if cmd not in cmds:
        sys.exit(__doc__)
    if bad := [r for r in roles if r not in CFG["roles"]]:
        sys.exit(f"没有这个角色：{' '.join(bad)}")
    cmds[cmd](roles)
