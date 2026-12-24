# 云朵快递队：花瓣直升机团团（原创儿童游戏，3~6 岁）

## 原创底线
角色、名字、造型、配色、音乐、台词、剧情全部原创。不得模仿任何现有动画或游戏的角色、口号、旋律、画面（不要出现粉色/粉紫色直升机主角）。旋律必须新写，不引用已有歌曲。

## 故事
天上漂着五座小岛，云朵邮局的直升机「团团」把“好天气包裹”送给岛上的动物居民。

- **团团**：薄荷绿 #5fd3b5、圆茶壶形机身，奶油色肚皮 #fff3d6，壶嘴形尾巴，头顶五片橙黄色花瓣桨叶 #ffb13b，圆眼睛、腮红。变身：花瓣竖成太阳花头冠，伸出两条弹簧手臂和两只短靴子。性格热心、爱笑。
- **邮局局长 咕咚**：戴邮差帽的蓝灰色胖河马。

| id | 岛 | 居民 | 小游戏 |
|---|---|---|---|
| rain | 萝卜岛 | 兔子 跳跳 | 拖着小雨云给 5 棵蔫萝卜浇水，长大变胖 |
| hoist | 雪糕山 | 企鹅 圆圆 | 团团左右移动，点按放下吊篮，把 4 只小企鹅吊回平台 |
| stars | 星星岛 | 猫头鹰 眨眨 | 依次点亮 1~5 号星星，连成图案（随机 3 种） |
| shells | 贝壳湾 | 螃蟹 夹夹 | 听 4 个彩色贝壳的声音并跟着点（长度 2、3、4） |
| bridge | 积木岛 | 大象 噜噜 | 把 4 种形状积木拖进桥洞对应的缺口 |

流程：标题 → 地图 → 飞行（手指拖动、收集星星、碰云只会弹一下）→ 变身 → 小游戏 → 庆祝得贴纸 → 地图。

## 儿童体验规则
不识字也能玩：关键指引都要语音+动画手势。没有失败、倒计时、扣分。点错只有温和反馈。可点目标 ≥ 110px，拖放吸附范围 ≥ 110px。闲置 5 秒出现手指提示。单个小游戏 40~90 秒。无广告、无联网、无外部资源。

## 技术约定
原生 JS + Canvas 2D，普通 `<script>`（非 module，必须能 file:// 双击打开），每个文件包 IIFE，共用 `window.CP`（`const CP = window.CP = window.CP || {};`）。虚拟画布固定 1280×720。加载顺序 core → audio → art → minigames → scenes；不要在加载时调用其他模块，只在运行时调用。中文注释，简洁。

### core.js（主程）
`CP.W, CP.H`；`CP.time`（秒）；`CP.go(scene, params)`；
`CP.util`: `clamp(v,a,b) lerp(a,b,t) dist(x1,y1,x2,y2) rand(a,b) pick(arr) shuffle(arr) ease(t)`；
`CP.fx`: `burst(x,y,color?,n?)`、`confetti()`（全局绘制，自动更新）；
`CP.save`: `{name, stickers:{id:次数}, volume:{music,sfx,voice}, petal}`，`CP.persist()`。

### audio.js → `CP.audio`
- `unlock()` 首次触摸时调用，可重复调用
- `music(name)`：`title | map | fly | play | night | party`，WebAudio 合成循环原创旋律，切换时淡入淡出；`stopMusic()`
- `sfx(name)`：`tap pop star bump whoosh transform splash grow good oops hoist drop win click`；未知名字静默
- `note(i)`：i=0..3，四个贝壳音
- `say(text, opts?)`：`opts.who` 为 `tuantuan`（默认）、岛 id 或 `boss`，各有原创声线；speechSynthesis zh-CN，新的打断旧的，说话时音乐压低；返回 Promise，**必须总会 resolve**（无语音、出错、被打断、超时都要）。`stopSay()`
- `setVolumes(v)`：0~1 的 `{music,sfx,voice}`
- 家人录音（IndexedDB，失败则安静降级）：`rec.start(slot)`→Promise<boolean>、`rec.stop()`→Promise<boolean>、`rec.play(slot)`→Promise<boolean>（没有录音则 false）、`rec.has(slot)`→Promise<boolean>、`rec.remove(slot)`→Promise；slot：`start | cheer`
- 切到后台时静音，回来恢复

### art.js → `CP.art`（全部矢量绘制，圆润、粗描边、柔和渐变；各函数自行 save/restore）
- `tuantuan(ctx,x,y,s,o)`：中心点 x,y，s=1 时约 220 宽。`o={mode:'heli'|'robot', morph:0..1, tilt, blink, happy, petal:'#色', talk, look:{x,y}}`；morph 在直升机和机器人之间连续过渡（优先于 mode）；桨叶按 CP.time 旋转
- `resident(ctx,id,x,y,s,o)`：id 用岛 id，另有 `boss`（咕咚）；脚底中心 x,y，s=1 时约 200 高；`o={happy,talk,wave}`
- `chick(ctx,x,y,s,o)`：小企鹅，中心点，s=1 约 80 高
- `sky(ctx,theme,scroll)`：满屏视差背景，theme 为 5 个岛 id 或 `title`、`map`
- `ground(ctx,id)`：小游戏的满屏场景背景（含地面，地平线约 y=520）
- `island(ctx,id,x,y,s,o)`：地图浮岛图标，中心点，s=1 约 230 宽，`o={done,pulse}`
- `cloud(ctx,x,y,s,o)`：`o={rain,face}`，s=1 约 160 宽；`star(ctx,x,y,r,o)`：`o={glow,color,face}`
- `parcel(ctx,x,y,s,id)`；`sticker(ctx,id,x,y,r,o)`：`o={locked}`
- `hand(ctx,x,y,o)`：指尖位于 x,y，`o={press}`
- `icon(ctx,name,x,y,r)`：圆形按钮，name：`play home book gear mic stop trash back paint speaker`
- `bubble(ctx,text,x,y,w,o)`：对白气泡，自动换行，中心点

### minigames.js → `CP.minigames[id] = { create(api) }`
返回 `{update(dt), draw(ctx), down(x,y), move(x,y), up(x,y)}`；draw 自绘背景。`api.say(text)`、`api.done()`（完成时先播约 1.5 秒成功动画，再调用且只调用一次）。右上角 110×110 区域留给返回按钮。左上角可放进度。

### scenes.js（主程）
title、map、fly、arrive、game、party、book、paint、parent 场景。

---
# v2 改进约定（在原接口上追加，旧调用保持可用；全部原创）

## 台词与配音
- 所有台词必须是**固定文本**（不拼接名字、数量），孩子统一称“小队长”。
- 台词登记：`CP.lines = CP.lines || []`，每个文件在加载时 `CP.lines.push({ who, text })`；配音工具据此批量生成。
- `js/voices.js`（生成物）：`CP.voiceData = { 'who|text': 'base64 音频' }`，加载在 audio.js 之后。`say(text,{who})` 先找配音，没有才用系统语音。
- 台词短、有情绪、有语气词，一句只讲一个动作。

## 存档追加（core.js）
`stars`（累计星星，只增）、`skill:{id:0|1|2}`、`trail`（0..4，当前拖尾）、`hat`（''|岛 id）、`toys:[{kind,id,x,y,s}]`（乐园，最多 24 个）、`rest`（每次玩几件包裹后休息，默认 3）

## art.js 追加
- `tuantuan` 的 `o.hat`：岛 id，对应萝卜帽、雪糕帽、星星帽、贝壳帽、积木帽（两种形态都要戴得好看）；`o.sleepy`：打哈欠
- `island` 的 `o.level`：0..3，越送越热闹（每岛自己的新增物件，一眼看得出变化）
- `resident` 的 `o.trick`：`''|'spin'|'jump'|'hide'`，配 `o.tt`（0..1 动作进度）
- `cloud` 的 `o.mood`：`grumpy`（深灰乌云，气鼓鼓但不吓人）
- `bird(ctx,x,y,s,o)`：原创圆胖小鸟，`o={flap,happy,color}`；`balloon(ctx,x,y,s,o)`：`o={color,parcel:id}`；`pad(ctx,x,y,s,o)`：花形停机坪，`o={wind:0..1,glow}`；`jar(ctx,x,y,s,o)`：星星罐，`o={fill:0..1}`；`rainbow(ctx,x,y,s,alpha)`；`armTo(ctx,x1,y1,x2,y2,o)`：团团的弹簧长手臂，`o={grab}`
- `icon` 追加：`two`（两人玩）`hat` `moon` `album`

## minigames.js 追加
- `create(api)` 的 api 多出：`level`（0 易、1 中、2 稍难）、`times`（以前完成过几次）、`two`（两人轮流）；`api.say(text, who?)`；`api.done({ smooth })`，smooth=几乎没有出错且没有长时间停顿
- 每次重玩内容有变化；level 0 比 v1 更宽容；level 2 减少提前给出的答案，出错或停 5 秒再提示

## scenes.js 追加
飞行约 20 秒加互动事件（吹乌云、悬停陪小鸟、气球吊运）、亲手降落、星星罐与桨叶拖尾、地图彩蛋、小岛等级、贴贴乐园（toys）、串门、两人模式、睡前式休息。

## 太阳花飞甲（超级形态，原创）
由茶壶、叶片和向日葵演变：接住太阳种子 → 叶片机翼展开 → 种子喷射舱弹出 → 胸甲合拢、太阳核心点亮 → 叶芽头冠 → 双层花瓣桨叶绽放。持续 9 秒，不占路程时间；没接到会再来一次。美术在 `js/super.js`（`CP.superArt`），流程在 `scenes.fly.boost`。
