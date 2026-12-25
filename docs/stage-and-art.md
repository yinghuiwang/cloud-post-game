# 舞台与绘制

## 两种舞台

横版 `CP.W×CP.H` = 1280×720，竖版 = 720×1280，`CP.tall` 为真是竖版。场景里只用舞台坐标，屏幕换算由 `js/core.js` 负责。

- 普通场景跟着屏幕换版，用 `CP.onStage(fn)` 更新排版（登记时会先调用一次）。
- **小游戏进行中不换舞台**：转了屏幕，画面反向旋转，相对手机不动。没有竖版的小游戏竖着拿时横着显示。
- 位置用 `at(横, 竖)` 各给一个。小游戏的 `setup` 每局重跑，在里面取就行；依赖方向的数值不能写在文件顶层。

竖版不是把横版缩小：东西和横版一样大或更大，占满 720×1280。左上角圆点、右上角回家按钮（655,62，半径 60）要让开，常用的东西放在 y 700~1200，拇指够得着。

## 背景要画满整块屏幕

屏幕比例和舞台不同，舞台外还会露出 `CP.view.mx`（左右各）和 `CP.view.my`（上下各，iPad 横屏约 120，手机竖屏约 140）。

| 用什么 | 什么时候 |
|---|---|
| `CP.art.sky` / `CP.art.ground` | 现成的天空和岛上地面，已经画满。竖版地平线约 y=860，横版约 y=520 |
| `CP.backdrop(ctx, 键, (c, f) => {…})` | 自己画的静态背景：按屏幕像素只画一次。`f` 是 `CP.frame()`。内容变了就换键，最多留三张，不要每帧换键 |
| `CP.flood(ctx, y, h)` | 整宽铺色，碰到舞台顶或底会铺到屏幕边；不写 y、h 就是整块屏幕 |
| `CP.frame()` | 露出来的整块范围 `{l,t,r,b,w,h}` |

从屏幕外进出的位置要加上 `CP.view.mx` / `my`。`CP.debugEdge = true` 会把没画到的地方标成洋红色。

## 清晰度与流畅

- 画布按屏幕真实像素画，最多约 800 万像素。连续低于 26 帧才降一档，最多降两次。
- 角色零件是 SVG，第一次用时画成贴图（1.5 倍），放大时另做一份高清贴图（2.6 倍），高清贴图总量不超过 1400 万像素。
- 主画布不要开 `imageSmoothingQuality = 'high'`，高分屏会从 60 帧掉到 10 帧。
- 每帧不要新建渐变很多的大图形，静态的放进 `CP.backdrop` 或离屏画布。

## 常用绘制接口

`CP.art`（`js/art.js`）：`sky ground island cloud star parcel sticker hand icon bubble bird balloon jar rainbow chick resident hat`。

- `resident(ctx, id, x, y, s, o)`：岛民，脚底中心，s=1 约 200 高；`o = { happy, talk, wave, trick: 'spin'|'jump'|'hide', tt: 0~1 }`
- `hand(ctx, x, y, { press })`：指尖在 x,y
- `icon(ctx, name, x, y, r)`：圆按钮

`CP.hero`（`js/heroes.js`）：

- `draw(ctx, id, x, y, s, o)`：中心点，s=1 时直升机约 300×220，机器人约 280 高。机头朝右。`o` 的字段见[形态文档](extend/form.md)
- `portrait` 头像、`reach` 机械臂、`booster` 路上的加速装备、`hoop` 灯环、`pad` 停机坪、`warm(id)` 预热贴图

`CP.fx.burst(x, y, 颜色, 数量)`、`CP.fx.confetti()`：粒子，自动更新。
