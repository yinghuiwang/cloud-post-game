# 架构

原生 JavaScript + Canvas 2D，没有运行时依赖，双击 `index.html` 就能玩。每个文件是一个普通 `<script>`，包在自己的函数里，通过 `window.CP` 互相使用。

## 一个原则

**加内容只加文件，不改老文件。** 角色、形态、岛民、任务、玩法、内容都是“登记”进来的，场景只读登记表，不写死任何 id。

## 分层与加载顺序

| 顺序 | 文件 | 负责什么 |
|---|---|---|
| 1 | `js/core.js` | 舞台、输入、存档、场景切换、粒子 |
| 2 | `js/audio.js` `js/voices*.js` | 音乐、音效、配音 |
| 3 | `js/art.js` | 岛民、小岛、天空、图标等绘制 |
| 4 | `js/heroes.js` | 直升机引擎：零件、贴图、变身、形态 |
| 5 | `js/heroes/` | **内容**：一位角色一个文件 |
| 6 | `js/forms/` | **内容**：角色的其他形态 |
| 7 | `js/residents/` | **内容**：新岛民 |
| 8 | `js/kit.js` | 任务外壳和公共工具 `CP.kit` |
| 9 | `js/islands/` | **内容**：五座岛的小游戏 |
| 10 | `js/missions/` | **内容**：专长任务和合作任务 |
| 11 | `js/plays/` | **内容**：给已有的岛或任务加玩法 |
| 12 | `js/packs/` | **内容**：给内容表加新项 |
| 13 | `js/flights/` | **内容**：飞行路上的随机事件、背景风景 |
| 14 | `js/places/` | **内容**：任务小岛的位置和地标 |
| 15 | `js/scenes/` | 流程：标题、地图、云海探索、机库、飞行、降落、庆祝等 |

7、12 目前还没有文件，第一次用 `npm run new` 时会自动建目录。顺序由 `npm run check` 检查。

## 登记表

| 登记 | 读取 | 谁在用 |
|---|---|---|
| `CP.hero.add(id, def)` | `CP.heroIds`、`CP.hero.info` | 标题、机库、乐园 |
| `CP.hero.form(角色, 形态, def)` | `CP.hero.forms`、`look`、`now` | 所有画角色的地方 |
| `CP.art.addResident(id, def)` | `CP.residents`、`CP.art.residentIds()` | 任务的 `host`、乐园 |
| `CP.kit.mission(id, meta, setup)` | `CP.missions` | 机库、地图、贴纸册、乐园 |
| `CP.kit.play(任务, 玩法, opts, setup)` | `CP.minigames[id].plays` | 任务外壳按次数轮换 |
| `CP.kit.pack(表, 内容)` | `CP.kit.pack(表)` | 各任务开局时读 |
| `CP.kit.lines({…})` | `CP.lines`、`CP.linesOf(id)` | 配音工具、提前下载 |
| `CP.kit.event(id, …)` `CP.kit.sight(id, …)` | `CP.flights` | 飞行 |
| `CP.kit.place(id, …)` | `CP.places` | 地图、云海、亮相 |
| `CP.islands.<id>` | `CP.islands` | 地图、飞行、贴纸册 |

## 一局的流程

标题 → 地图（或机库）→ 飞行 → 降落变身 → 小游戏 → 庆祝得贴纸 → 地图。去做别人的专长任务时会临时换主角，回地图换回来（`CP.flow.borrow`、`giveBack`）。任务从地图上的任务小岛、机库或叮当工厂进，都先在地图上飞到那座小岛（`CP.flow.start` → `map.js` 的 `trip`），再亮相 → 小游戏 → 庆祝得奖章，回到地图时从那座小岛出来。

场景是 `CP.scenes.<名字> = { enter, exit, update(dt), draw(ctx), down, move, up, flip, cancel }`，用 `CP.go(名字, 参数)` 切换。共用的东西在 `CP.flow`（`js/scenes/common.js`）；几个场景都要改的数据在 `CP.flow.state`，要写 `state.xxx`，不能解构。

## 云海

- `js/scenes/lands.js`：`CP.lands` 是远岛的种类；`CP.world` 是无限地图，`at(格子x, 格子y)` 由坐标算出这一格有没有岛、是哪种、缺什么，每次都一样；`CP.homeland` 画天心岛。
- `js/scenes/explore.js`：自由飞行、吹开云、接送好天气、回家的气泡和望远镜。五座近岛的位置由地图上的位置放大得来，点一下就自己飞过去，到了跟前进原来的流程；半路改了方向就不降落。
- `js/scenes/map.js`：同一张无限地图的缩小版，手指拖动查看（`map.px/py`），远岛的位置由 `CP.world` 的坐标除以 `SX/SY` 得来。没拖动才算点中，按钮固定在屏幕上。
- 任务小岛（`js/places/kit.js` 的 `SPOTS`）和远岛在同一片云海里，挑的都是没有远岛的地方；换位置后用 `npm run check -- places` 查有没有挨得太近，再打开截图看有没有压住别的岛。
- `js/scenes/book.js`：贴纸册下面一排翻过任务奖章，就是云海里的小岛，`CP.lands` 里每种一格，加了新种类自动多一格。
- 改 `at()` 里的算法，会让孩子还没找到的岛换位置，找到过的会对不上，**不要改格子大小和 `hash` 的参数**。

## 形态怎么选

画角色时：任务指定的 `form` → 孩子在机库里选的 `CP.save.form[角色]` → 本体。前一个没有就用下一个，所以加形态不用改任务。

## 存档

`localStorage` 的 `cloud-post-v1`，读写在 `js/core.js`。

| 字段 | 内容 |
|---|---|
| `v` | 存档版本 |
| `hero` `mates` `form` | 主角、伙伴、每位角色选的形态 |
| `stickers` `medals` `stars` | 每座岛送过几次、每个任务做过几次、星星总数 |
| `lands` | 云海里找到过的岛：`{ '格子x,格子y': [种类, 1 找到了 \| 2 送到了] }` |
| `skill` `streak` | 每个小游戏的难度和连续顺利次数 |
| `hat` `paint` `trail` | 当前主角的帽子、副色、拖尾 |
| `looks` | 每位主角各一套打扮：`{ 主角: { hat, paint, trail, pat 花纹, decal 贴花, parts: { 位置: 这位主角自己的零件 }, horn 喇叭声 } }`，见[叮当工厂](extend/workshop.md) |
| `kept` | 旧版共用零件里已经得到过的（从第 2 版升级时记下），对应的专属零件直接算得到了 |
| `toys` `ground` | 乐园里摆的东西（按横版坐标）和场景 |
| `rest` `volume` `name` | 家长设置 |

另有两个单独的键，坏了或满了都不影响存档：`cloud-post-draw`（孩子自己画的贴花）、`cloud-post-album`（叮当工厂的相册）。

只加字段时给个默认值就行。改了已有字段的含义，要把 `VERSION` 加一，并在 `UPGRADE` 里写怎么转换。**孩子的贴纸和奖章不能丢**，所以已经上线的角色、任务、岛的 id 不要改名。

## 已知的边界

- 地图按五座岛排版，加第六座要重新设计地图，还要在 `js/art.js` 里画小岛、天空、地面和帽子。
- 「一起出动」的四道难题固定由最初四位解决。
- 任务名最多 5 个字，太长按钮放不下。
