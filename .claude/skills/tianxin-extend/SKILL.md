---
name: tianxin-extend
description: 给《天空有多大》（天心队）快速加内容：新角色（主角）、角色的新形态、新关卡（任务）、已有任务的新玩法和新内容、新岛民、云海里的新小岛，从设计、生成文件、写玩法和台词，到自动检查、配音、提交。用户说“加一个新角色/新形态/新装甲”“加一个新任务/新关卡/新玩法”“任务内容丰富一点”，或要修改已有角色、任务时使用。
---

# 天空有多大：加角色、加关卡

加内容只加文件，**不要为新内容去改 `js/scenes/`、`js/heroes.js` 或 `js/kit.js`**（云海小岛的表 `js/scenes/lands.js` 除外）。动手前先读对应的一篇：

| 要做的事 | 先读 | 生成 |
|---|---|---|
| 新角色 | `docs/extend/hero.md` | `npm run new -- hero <id> <名字> [借用谁的机身] ['#代表色']` |
| 已有角色的新形态 | `docs/extend/form.md` | `npm run new -- form <角色> <形态 id> <形态名> ['#主色']` |
| 新关卡 | `docs/extend/mission.md` | `npm run new -- mission <id> <名字> [主角id \| id,id \| all] [stages]` |
| 已有关卡或小岛的新玩法 | `docs/extend/mission.md` | `npm run new -- play <关卡或小岛> <玩法 id>` |
| 已有关卡的新图案、物品、曲子 | `docs/extend/mission.md` 的内容表 | `npm run new -- pack <表名> <文件名>` |
| 叮当工厂的零件、花纹、贴花（新任务也要配一件奖励） | `docs/extend/workshop.md` | 在 `js/parts/`、`js/patterns/`、`js/decals/` 里登记 |
| 送包裹路上的随机事件、背景风景 | `docs/extend/flight.md` | 在 `js/flights/` 里登记 |
| 任务发生的小岛（新任务都要画一座） | `docs/extend/mission.md` | 在 `js/places/sites.js` 里登记 |
| 新岛民 | `docs/extend/resident.md` | `npm run new -- resident <id> <名字>` |
| 云海里的新小岛 | `docs/extend/land.md` | 在 `js/scenes/lands.js` 的 `CP.lands` 加一项 |

角色设定见 `docs/brand/characters.md`，玩法底线见 `docs/rules.md`。用户只说“丰富一点”时，优先加内容和玩法，比新关卡省力，孩子重玩时就能遇到。

## 底线

- 全部原创：名字、造型、台词、声线、玩法画面都自己设计。用户点名要某部动画、游戏的角色或音乐时，说明不能照做，再给一个同样好玩的原创方案；换个名字、改点颜色也不算原创。
- 主角是机械飞行器，不带动植物元素，不用粉色或粉紫色。现在的引擎只会画直升机；用户要热气球、飞机等新机型时，先说明要扩展 `js/heroes.js`，再动手。
- 玩家 3~6 岁、不识字：靠语音、手势和画面引导。没有失败、倒计时、扣分、抽奖，点错只给温和回应。
- 横屏、竖屏都要能玩：关卡写 `tall: true`，在 setup 里用 `at(横, 竖)` 给两套位置；背景用 `CP.backdrop` / `CP.flood` 画满整块屏幕。规则见 `docs/stage-and-art.md`。
- 台词口语、有情绪，一句不超过 30 字；称呼孩子“小队长”。

## 流程

1. **定方案**。用户说得很笼统时，直接给出一个具体方案并做下去，用一两句话说明：
   - 角色：机型、性格、颜色、超级形态名字、擅长什么。和已有角色在轮廓、颜色、说话方式上都要能区分。
   - 关卡：一句话玩法、孩子的手要做什么（点、拖、按住）、怎样算完成、重玩时换什么、属于谁。先看已有关卡，避免动作重复。
2. **生成文件**：用上表的命令，会自动登记到 `index.html`。关卡写 `all` 是谁都能玩，`id,id` 是合作关卡，加 `stages` 分几段。
3. **改成真正的内容**，处理掉所有 `TODO`。
4. **检查**：`npm run check -- <id>`，约半分钟，改到没有 `✗`。`!` 是提醒，逐条判断。然后**打开它列出的截图亲眼看**：零件有没有错位、遮挡、裁切，画面清不清楚。
5. **整体回归**：不带参数的 `npm run check`，再 `npm run build`。
6. **提交**：用户说过“该提交就提交”。推送 `main` 会更新线上版本，先确认打包版能打开。README 的主角表、关卡说明和 `docs/brand/characters.md` 一起更新。改了公共代码的，改之前 `npm run snap -- save`，改完 `npm run snap -- diff`。

## 做角色

- 最快：借用机身加 `swap` 换色。`swap` 只换写明的颜色，`blade`、`tip` 等会跟着换。
- 想明显不同：用 `part` 换掉几个零件（例如 `head`、`wings`、`chest`），参考 `js/heroes/anan.js` 的写法，工具在 `CP.hero.svg`。机身细节写在 `fine: { heli, chest }`（面板缝 `seam`、铆钉 `rivets`、格栅 `vent`），看图确认没有画到机身外。改了 `heli` 要同时核对 `rotor`、`heli`（表情）、`hat`、`gear`。检查脚本会算出起落架的实际高度。
- 没有专长关卡也能玩，但最好一起做一个，机库里才会显示专长图案。
- 「一起出动」的四道难题固定由最初四位解决，新角色不会出现在解题的伙伴里。想让新角色合作，就新建合作关卡，别硬改 `team.js`。

## 做形态

- 先说清这种形态能帮上什么新忙，再设计样子；不画武器。代表色、脸、标志零件至少保留两样。
- 整体换色用 `swap`，想明显不同就用 `part` 换零件。`npm run check -- <角色>` 会画出每种形态，要看图。
- 想让某个关卡固定用它，在关卡信息里写 `form: '<形态 id>'`。

## 做关卡

先挑一个动作最接近的来参考：

| 动作 | 参考 |
|---|---|
| 拖着找东西 | `sea.js` |
| 沿线描画 | `paint.js` |
| 看准时机点一下 | `tower.js` |
| 拖着追逐 | `chase.js` |
| 选伙伴、多阶段 | `team.js` |
| 按住持续喷洒 | `fire.js` |
| 用手指画圈 | `clock.js` |
| 来回擦开 | `snow.js` |
| 拖到相同形状上 | `shadow.js` |
| 自由画线、没有对错 | `firework.js` |

- 会玩的孩子约 30~90 秒完成。不会玩、乱点也要在 120 秒内完成：长时间没进展就放宽判定，或让目标自己靠过来。
- `g.level` 0/1/2 只影响数量和宽松度，不改变规则。`g.times` 用来在重玩时换图案或顺序。
- 归某位主角的关卡，台词写他的 id；`all` 或合作关卡的通用台词写 `hero`，每位主角都会配音。
- 做完一步调用 `g.turn()`，两人模式才会轮流；`g.finish(key)` 只在完成时调用。
- 音效用 `sfx('star' | 'pop' | 'good' | 'drop' | 'whoosh' | 'oops' | 'win')`，配乐用现有的 `play`、`fly`、`night`、`map`、`party`。

## 配音

没有配音也能玩，会用系统语音。工具只在装了 `~/.cache/cloudpost-tts` 的电脑上能用；没有就跳过，并告诉用户。

```bash
export WHISPER_PY=/path/to/带有-mlx-whisper-的/python3
PY=~/.cache/cloudpost-tts/venv/bin/python
```

- **新关卡、改台词**：`$PY tools/voices/build.py build <说话的角色id...>`，只补缺的句子。
- **新角色**：在 `tools/voices/voices.json` 的 `roles` 写声线描述（年龄感、音高、音色、语速、性格，不提任何真人或现有角色），在 `samples` 加两句试听，然后运行 `refs <id>`、`samples <id>`。**先让用户听过 `~/.cache/cloudpost-tts/samples-heroes/` 里的试听并同意，再运行 `build <id>`**：新角色大约 150 句，要十几分钟。
- 放后台跑，同一时间只开一个 `build`。

## 汇报

告诉用户新内容怎么玩、在哪里能看到、检查结果，以及还没做的事（例如没配音、没在平板上试过）。
