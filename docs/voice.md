# 台词与配音

怎么写台词、声线怎么设计，见[声音规范](brand/voice.md)。这里只讲技术。

## 台词

- 固定文本，加载时登记进 `CP.lines`，配音工具据此批量生成。改一个字，那一句的配音就失效，会先用系统语音。
- `who`：`hero` 表示当前主角（每位主角都会各录一份），也可以写具体的主角或岛民 id。
- 在小游戏里用 `lines({ 键: say(who, ...文本) })` 登记，用 `g.say(键)` 说。同一个键有几句时不连续重复。

## 播放

`CP.audio.say(文本, { who })` 先找配音，没有才用系统语音。返回的 Promise 一定会完成，但**不能拿它推进玩法**，推进都靠 `tick(dt)` 计时。

- `js/voices.js`：安安和岛民；`js/voices-<主角>.js`：其他主角。都是工具生成的，不要手改。
- 打包后一句一个小文件（约 16 KB），用到才下载；`CP.audio.preload` 提前下载下一步要用的。
- 从主屏幕打开时才在后台存下全部配音（约 27 MB）。

## 生成

工具只在装了 `~/.cache/cloudpost-tts` 的电脑上能用，同一时间只开一个 `build`。

```bash
export WHISPER_PY=/path/to/带有-mlx-whisper-的/python3
PY=~/.cache/cloudpost-tts/venv/bin/python
$PY tools/voices/build.py build <角色id...>     # 只补缺的句子
```

新角色还没定声线时，在角色配置里写 `voice.systemOnly: true`，先用系统语音；试听确认并生成完整配音后去掉它，再重新打包。

新角色：

1. 在 `tools/voices/voices.json` 的 `roles` 写声线描述，在 `samples` 加两句试听。
2. 依次运行 `refs <id>`、`samples <id>`，听 `~/.cache/cloudpost-tts/samples-heroes/` 里的试听。
3. **听过并同意后**再运行 `build <id>`，一位主角大约 170 句，要十几分钟。

多音字读错时，在 `voices.json` 的 `say` 里换成读音唯一的同音字，例如 `"队长": "队掌"`，只影响声音。自动校对查不出多音字读错，要亲自听。
