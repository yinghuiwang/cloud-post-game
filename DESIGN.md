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

## 屏幕与安装

- 舞台居中并避开安全区，横竖各一套排版（见“两种舞台”）。小游戏进行中不换方向：转了屏幕，画面相对手机不动；没有竖版的小游戏竖着拿时横着显示。换算都在 `CP.view`，场景里只用舞台坐标。
- 打包时生成 `manifest.webmanifest` 和 `sw.js`（模板 `tools/sw.js`）。页面先联网、没网用存好的；脚本和配音带指纹，存过就直接用。从主屏幕打开时才在后台存全部配音。

## 奖励约定

- 庆祝页：第一次送完某座岛，新帽子从贴纸里蹦出来。空着头就自动戴上；已经戴着别的，要孩子点一下才换。
- 新拖尾只在第一次解锁时自动换上，以后不覆盖孩子自己选的。
- “再玩一次”直接进小游戏，同样计入休息次数；到了该休息的时候只留月亮按钮。
- 带 `toy` 的任务，第一次拿到奖章时送出小玩具，点一下就放进乐园；贴纸册里也能拿。
- 萝卜岛去过以后，隔一次换成“客人来吃饭”：一位客人一根萝卜。难度 0 直接送进盘子；难度 1、2 自己数够再摇铃，少了提示再拔，多了归小兔子。
- 休息页每位伙伴一盏小灯，点一下就睡；不点也会自己睡着，睡着后点不醒，最后才出现离开按钮。
- 合作任务每题第一次选错不计失误，也不垮脸。

## 台词与配音
- 所有台词必须是**固定文本**（不拼接名字、数量），孩子统一称“小队长”。
- 台词登记：`CP.lines = CP.lines || []`，每个文件在加载时 `CP.lines.push({ who, text })`；配音工具据此批量生成。
- `js/voices.js`（生成物）：`CP.voiceData = { 'who|text': 'base64 音频' }`，加载在 audio.js 之后。`say(text,{who})` 先找配音，没有才用系统语音。
- 打包后每句配音是一个小文件（`dist/voice-<指纹>/`，约 16 KB），用到才下载；`CP.audio.preload([[who, text]])` 提前下载，标题页下常用句，飞行和亮相时下这一关的台词（`CP.linesOf(id)`）。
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

---
# v3：四架直升机（与上文冲突时以本节为准）

孩子选谁当主角都可以，默认安安；也能带伙伴一起飞。旧主角团团及花瓣、茶壶元素已移除。四位主角是机械角色，台词和画面不提花瓣、动植物身体部位。全部原创，不模仿任何现有动画、机甲、口号、旋律。

| id | 名字 | 机型 | 性格 | 超级形态 | 专长任务 |
|---|---|---|---|---|---|
| anan | 安安 | 白橙救援机 | 沉稳可靠、温暖，像队长 | 晨光飞甲 | sea 雾海寻人 |
| paopao | 泡泡 | 黄色玻璃泡轻型机 | 活泼好奇、爱笑 | 穹顶飞甲 | paint 天空画画 |
| dali | 大力 | 绿色双旋翼运输机 | 憨厚、力气大、慢悠悠 | 双环飞甲 | tower 盖高楼 |
| jifeng | 疾风 | 蓝色共轴高速机 | 爽快、爱冒险 | 疾风飞甲 | chase 追风筝 |
| lanlan | 澜澜 | 红白消防吊运机 | 热心、嗓门亮、爱鼓劲 | 激流飞甲 | fire 小小消防员（按住喷水） |
| tongtong | 铜铜 | 古铜墨绿敞篷机 | 慢条斯理的老工匠，有点小幽默 | 齿轮飞甲 | clock 修音乐钟（画圈） |
| shuangshuang | 霜霜 | 天青倾转旋翼机 | 豪爽爱笑 | 极光飞甲 | snow 扫雪寻宝（来回擦） |
| momo | 默默 | 炭灰青柠静音机 | 害羞温柔、观察力强 | 星幕飞甲 | shadow 影子配对（拖到影子上） |

另有合作任务 team「一起出动」（最初四位）和 firework「云上烟花」（后四位）。五座岛的小游戏所有主角都能玩。

## 可扩展约定
- 一个角色一个文件 `js/heroes/<id>.js`（造型、台词、声线、飞行特效），一个任务一个文件 `js/missions/<id>.js`（名字、主持居民、颜色、奖章图案、玩法），登记后各场景自动读取。写法见 `docs/EXTEND.md`。
- 场景里不写死角色或任务 id。机库一页 4 位，任务按钮一页 3 个，贴纸册一页 5 枚奖章，多了自动翻页；地图推荐做得最少的任务。
- 缺台词用通用句，缺配音用系统语音；存档里不认识的角色回到第一位。

## 任务玩法
- **sea**：夜晚起雾的海面。手指拖动探照灯，照住小船约 0.8 秒就点亮它（船上是岛民），找到 3/4/5 艘后小船跟着安安回到灯塔。没找到的船会偶尔闪一下灯。
- **paint**：沿虚线拖动泡泡，喷出彩色烟画线；只能顺着往前走，松手不清空。一共三幅：彩虹（三道弧）、爱心等，画完图案活过来。
- **tower**：大力吊着一层楼左右慢慢飞，点一下放下去；歪一点会自动扶正，差太远会弹回来重放。盖 4/5/6 层再加屋顶，每层住进一位岛民。
- **chase**：疾风在天上追被风吹走的风筝，拖动上下左右飞；靠近就抓住，风筝排队跟在后面；穿过灯环会加速。抓 5/6/7 只，没抓到的会再飞回来。
- **team**：依次出现 4 个难题（顺序随机），孩子点底部头像选谁来帮忙：石头挡路→大力，乌云遮天→疾风，天黑找不到小船→安安，天空灰灰的→泡泡。选错时那位试一下、摇摇头，说找别人。选对后孩子连点几下帮忙。最后四架变成超级形态，一起把大星星灯托上天。

## 接口
- `CP.save`：`hero`、`mates`（伙伴 id 数组，不含主角）、`paint`（桨叶颜色，`''` 为原色）、`medals:{任务id:次数}`。
- `CP.heroIds`；`CP.hero.info[id]`：`{name,color,bg,sup,...}`。
- `CP.hero.draw(ctx,id,x,y,s,o)`：中心点，s=1 时直升机约 300 宽、220 高，机器人约 280 高。`o={mode:'heli'|'robot', morph:0..1, sup:0..1（需 morph:1）, power:0..1 喷焰, tilt, happy, sleepy, talk, hat, paint, noArm}`。直升机机头朝右；超级形态正面朝前，向右飞时 tilt 约 0.45。正在说话的角色会自动动嘴（`CP.speaking`）。
- `CP.hero.portrait(ctx,id,x,y,r,{on,happy})` 圆头像；`reach(ctx,id,x1,y1,x2,y2,grab)` 机械臂；`energy(ctx,x,y,s)` 能量核；`hoop(ctx,x,y,s,front,lit)` 灯环；`pad(ctx,x,y,s,{wind,glow})` 停机坪；`warm(id)` 预热贴图。
- 清晰度：画布按屏幕真实像素画（最多约 800 万像素），连续掉帧时自动降一档；角色贴图放大时换用高清版。主画布不要开 `imageSmoothingQuality = 'high'`，高分屏会从 60 帧掉到 10 帧。
- **两种舞台**：横版 `CP.W×CP.H` = 1280×720，竖版 = 720×1280，`CP.tall` 为真时是竖版。屏幕比例和舞台不同，舞台外还会露出 `CP.view.mx`（左右各）和 `CP.view.my`（上下各，iPad 横屏约 120，手机竖屏约 140），`CP.frame()` 给出露出来的整块范围 `{l,t,r,b,w,h}`（舞台坐标）。
- **背景要画满整块屏幕，上下左右都要**：
  - 静态背景用 `CP.backdrop(ctx, 键, (c, f) => {…})`：按屏幕像素只画一次再贴上去，不发糊。`f` 是 `CP.frame()`。内容会变时换一个键（最多留三张，别每帧换键）。
  - 整宽铺色用 `CP.flood(ctx, y, h)`：碰到舞台顶/底时会自动铺到屏幕顶/底；不写 y、h 就是整块屏幕。
  - `CP.wide` 是旧办法（只补左右），新代码不要用。
  - `CP.art.sky / ground` 已经处理好；竖版地面整体下移 340，地平线约 y=860，左右各裁 280。
  - 从屏幕外进出的位置加上 `CP.view.mx` / `my`。`CP.debugEdge = true` 会把没画到的地方标成洋红色。
- **小游戏竖版**：`mission(id, { …, tall: true }, g => …)`。`setup(g)` 每局重跑，进行中方向不会变，所以在 setup 里用 `at(横, 竖)`（`CP.kit.at`）取坐标就行；文件加载时算好的常量不能依赖方向，要挪进 setup。横版的位置和手感保持原样。竖版不是把横版缩小：东西和横版一样大或更大，往高处摆开，占满 720×1280；左上角圆点、右上角回家按钮（655,62，半径 60）要让开；常用的东西放在 y 700~1200，拇指够得着。
- 角色细节：零件表里加 `fine: { heli, chest }`，用 `CP.hero.svg` 的 `seam`（面板缝）、`rivets(x1,y1,x2,y2,n)`、`vent(x,y,w,h,n)`。
- `CP.kit`（minigames.js）：`mission(id, 信息, g => ({hello, hint(), busy?(), tick(dt), draw(ctx), down, move, up, hand(ctx,p)}))`、`lines({键:[...]})`、`say(who, ...文本)`（生成 lines 的值）、`pilot, dots, handTap, handDrag, hop, near, blob, rr, clamp, dist, sfx, burst…`。define 已负责单指过滤、闲置提示、两人轮流、`g.finish(键)` 和难度 `g.level`，请参照 minigames.js 里现有五个游戏的写法。
- 任务文件：`js/missions/<id>.js`，每个一个 IIFE，各自登记台词，只用 `CP.kit`、`CP.art`、`CP.hero`、`CP.fx`、`CP.util`。
- 台词 who：`hero` 表示当前主角（四架都会配音）；也可写具体 id。`CP.audio.say(text,{who})`。`js/voices.js` 含安安和居民，`js/voices-<id>.js` 按需加载：`CP.audio.loadVoice(id)`。

## 文件分工（并行开发时只改自己的文件）
heroes/core/minigames/index.html/DESIGN：主程；scenes：流程；missions/sea+paint、missions/tower+chase、missions/team：任务；audio+tools：声音与打包。
