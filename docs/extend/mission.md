# 加任务、玩法和内容

想让游戏更丰富，从省力到费力有四种做法：

| 做法 | 适合 | 命令 |
|---|---|---|
| [加内容](#内容表) | 多一幅画、一首曲子、一个物品 | `npm run new -- pack shadow toys` |
| [加玩法](#给已有任务加玩法) | 同一个地方换种玩法，隔几次轮到 | `npm run new -- play sea glow` |
| [加任务](#加新任务) | 全新的事情 | `npm run new -- mission lamp 点灯笼 anan` |
| [多段任务](#多段任务) | 一个小故事，分几步完成 | `npm run new -- mission trio 三盏灯 all stages` |

写完运行 `npm run check -- <任务或小岛 id>`，并打开截图看。规则见[儿童体验规则](../rules.md)，排版见[舞台与绘制](../stage-and-art.md)。

## 加新任务

一个任务一个文件 `js/missions/<id>.js`，生成的模板能直接运行。结构是：

```js
CP.kit.lines({ 'lamp.hello': CP.kit.say('anan', '小队长，点亮三盏灯吧！') /* … */ });
CP.kit.mission('lamp', { /* 信息 */ }, g => ({ /* 玩法 */ }));
```

**信息**

| 字段 | 作用 |
|---|---|
| `name` | 1~5 个字 |
| `by` | 谁的专长；写数组是合作任务；不写就由当前主角来做 |
| `host` `ground` | 庆祝时的岛民和场景（场景用五座岛的 id） |
| `color` `music` | 按钮颜色；音乐 `play fly night map party` |
| `tall` | 有竖版排版就写 `true` |
| `airborne` | 全程在空中飞行的任务写 `true`，启用角色的飞行警灯和警笛，见 `escort.js` |
| `thanks` | 由 `host` 说的道谢 |
| `form` | 做任务时用哪种[形态](form.md)；角色没有这种形态就用平时的样子 |
| `emblem(ctx, { shape, poly })` | 奖章图案，100×100 的格子；不写是星星 |
| `toy: { play(n), draw(ctx, { s, t, q, n }) }` | 奖章里的小玩具，约 110×110。`s` 大小、`t` 时间、`q` 点下后几秒、`n` 点过几次 |

**发生的地方**：每个任务都有一座自己的小岛，地图和云海里都看得到，点一下主角就飞过去，到了才开始。在 `js/places/sites.js` 里画它的地标：

```js
CP.kit.place('lamp', { col: ['#草地', '#草边', '#岩石'], draw(c, t, p, n) { /* 地面 y=0，约 180 宽、120 高 */ } });
```

`p` 是点它之后的晃动 0~1，`n` 是做完过几次（0~3），越多越热闹。位置在 `js/places/kit.js` 的 `SPOTS`；不写就用备用的位置，在屏幕外时地图边上会有指路气泡。地标没画之前是一块星星木牌，`npm run check -- places` 会提醒。

每个新任务还要在[叮当工厂](workshop.md)里给能玩它的主角各配一件第一次完成就得到的零件（零件写 `from: { id: '<任务 id>' }`），或一种大家都能用的花纹，`npm run check` 会查。

**玩法**（`setup(g)` 的返回值）

| 字段 | 作用 |
|---|---|
| `hello` 或 `start()` | 开场台词的键 |
| `hint()` | 停下来时说的提示，返回键 |
| `tick(dt)` `draw(ctx)` | 每帧推进、绘制 |
| `down` `move` `up` | 手指，外壳已过滤多指 |
| `hand(ctx, p)` | 停下约 5 秒后的手势 |
| `busy()` | 可选，正在播动画时返回真，不算停顿 |

**`g`**

| 字段 | 作用 |
|---|---|
| `level` `times` `two` | 难度 0~2、以前玩过几次、是不是两人玩 |
| `t` `idle` `held` `over` | 进行了几秒、停了几秒、手指按着、已完成 |
| `say(键)` `finish(键)` | 说台词；完成 |
| `miss()` `turn()` | 记一次不顺，用来悄悄调难度；换人 |
| `play` `round` | 当前玩法 id、这种玩法第几次玩 |

`CP.kit` 里还有 `at pilot arm dots handTap handDrag near hop blob rr face clamp dist sfx burst`。

动作可以参考：拖着找 `sea`、描线 `paint`、看时机点 `tower`、追逐 `chase`、选伙伴 `team`、按住喷 `fire`、画圈 `clock`、来回擦 `snow`、配对 `shadow`、自由画 `firework`。

## 给已有任务加玩法

一种玩法一个文件 `js/plays/<任务>-<玩法>.js`，任务和五座小岛都能加。

```js
CP.kit.play('sea', 'glow', {
  tall: true,                              // 没有竖版时，竖屏改玩主玩法
  form: 'tide',                            // 可选：主角穿着这种形态时，直接玩这种玩法
  when: g => g.level > 0,                  // 可选：什么时候才轮到。不要用随机数
  lines: { 'glow.hello': CP.kit.say('hero', '……') }   // 键以“玩法.”或“任务.”开头
}, g => ({ /* 和任务的玩法一样写 */ }));
```

### 一座岛连玩几幕

五座小岛每趟连玩三幕，安排写在 `js/plays/stories.js`，一行是一趟，按去过的次数轮换：

```js
CP.kit.story('rain', [['seed', 'main', 'soup'], ['seed', 'main', 'feast']]);  // main 是主玩法，其余是 play 的 id
```

每一幕照常写 `g.finish(键)`，不是最后一幕时外壳会庆祝一下、盖上云、换到下一幕。给小岛加了新玩法，要加进这张表才会轮到。`npm run check -- <岛>` 会报告按提示一路做完要多久；想分开跑，用 `PART=1/3`。

任务没有这张表时，按玩过的次数轮换：第一次一定是主玩法，之后依次轮到。写了 `form` 的，孩子在机库换成那种形态就能直接玩到。现成例子：`js/islands/rain-feast.js`、`js/plays/sea-echo.js`（配安安的潮声飞甲）。

## 内容表

一个文件 `js/packs/<表>-<名字>.js`，加进去就会轮到。

```js
CP.kit.pack('clock.tune', [{ id: 'morning', notes: [ /* 5 句，每句 8 个 0~3 */ ] }]);
```

| 表 | 在哪里 | 每项要写（都要有不重复的 `id`） |
|---|---|---|
| `soup` | 煮汤的食材 | `color` 汤变成的颜色；`draw(c)` |
| `cone` | 雪糕口味 | `col` `bit` 雪糕和小点的颜色 |
| `stars` | 星星岛的图案（云朵翻翻也用） | `color`；`pts` 正好 5 个点（横版坐标）；`draw(ctx, { color, poly })`；台词 `stars.<id>` |
| `paint` | 天空画画 | `make(pen)` 返回 `[[颜色, 点], …]`；`move(c, t)`；台词 `paint.<id>`。可选 `levels` 只在某些难度出现 |
| `shadow` | 影子配对 | `col`；`draw(c, p, k)`；`extra(c, t, k)`；台词 `shadow.<id>` |
| `snow` | 扫雪寻宝的玩具 | `draw(c)`；台词 `snow.<id>` |
| `echo` | 听回声的乐器 | `who` 主人（岛民 id）；`draw(c)`；台词 `echo.<id>` 由主人说 |
| `chase` | 追风筝 | `draw(c, p)`，返回飘带系在哪 |
| `firework` | 云上烟花的大图案 | `at(t)` 返回 `[x, y]` |
| `clock.look` | 钟楼外观 | `top wall brick trim room paper roof acc` |
| `clock.tune` | 钟楼的曲子 | `notes`：5 句，每句 8 个 0~3 |

准确要求写在对应任务文件的表格上方。台词用 `CP.kit.lines` 一起登记。新任务里凡是“一批同类的东西”，也做成内容表，在 `setup` 里读，不要在文件顶层记长度。

## 多段任务

```js
CP.kit.mission('trip', meta, g => CP.kit.stages(g, [
  (g, next) => ({ hello: 'trip.a', hint: () => 'trip.a', tick(dt) {}, draw(ctx) {}, down() { next(); } }),
  (g, next) => ({ hello: 'trip.b', hint: () => 'trip.b', tick(dt) {}, draw(ctx) {}, down() { g.finish('trip.end'); } })
]));
```

- 每段和单个任务同样写法，进入时才创建。`next()` 进入下一段，最后一段自己调用 `g.finish`。
- 换段时按着的手指作废，闲置计时重来。
- `g.stage` 是第几段（从 0 数），`g.stages` 是总段数，可以用来画进度圆点。
- 总时长仍要守住 30~90 秒，两到三段比较合适。
