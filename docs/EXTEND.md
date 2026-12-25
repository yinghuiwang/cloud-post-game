# 怎么加新角色、新任务

加一个文件，再在 `index.html` 里加一行引用，就会自动出现在机库、地图、贴纸册和乐园里，不用改场景代码。数量多了会自动翻页。

用命令生成文件最快，会自动登记，生成的内容能直接运行：

```bash
npm ci                                          # 第一次用时
npm run new -- hero xiaohong 小红 dali '#e0523f'   # 角色：id、名字、借用机身、代表色
npm run new -- mission lamp 点灯笼 anan            # 任务：id、名字、归谁（或 id,id 合作、all 谁都能玩）
npm run check -- xiaohong lamp                  # 自动检查并截图
```

在 Claude Code 里打开本项目，直接说“加一个会灭火的新角色”或“加一个新关卡”，会自动使用 `cloudpost-extend` 这个 skill。

新内容也请保持原创：自己起名字、设计造型、写台词。面向 3~6 岁的孩子，不设失败、倒计时和扣分。

## 加新角色

1. 新建 `js/heroes/<id>.js`（id 用小写字母和数字，例如 `xiaohong`）。
2. 在 `index.html` 里，把它的 `<script>` 加在其他 `js/heroes/*.js` 后面。

最简单的写法是借用已有角色的机身，再换颜色：

```js
CP.hero.add('xiaohong', {
  like: 'dali',                        // 借用谁的机身
  name: '小红',
  color: '#e0523f',                    // 代表色
  bg: '#ffe3c9',                       // 头像底色
  sup: '红岩飞甲',                      // 超级形态的名字
  swap: { '#4faa86': '#e0523f' },      // 原色: 新色，颜色统一写 6 位小写
  voice: { pitch: 1.1, rate: 1, cue: [72, 76], by: 'pluck' },
  lines: { me: ['小队长好，我是小红！'] },
});
```

想要全新造型，就用 `part` 提供自己的零件。画法参考 `js/heroes/anan.js`，绘图工具在 `CP.hero.svg` 里。和 `like` 一起用时，`part` 只写要改的零件。

| 字段 | 作用 | 不写时 |
|---|---|---|
| `lines` | 台词：`hello me join mate tickle go superGo morph praise`，每项是一组句子 | 用通用句 |
| `voice` | 系统语音的音高、语速，以及开口前的提示音 | 用默认声线 |
| `speed` | 超级飞行的速度 | 2.6 |
| `bump` | 撞开一朵云得到几颗星星 | 1 |
| `flair(ctx, f, k)` | 超级飞行的特效 | 没有特效 |
| `soft` | 写 `true`，超级形态保持温和的圆眼睛 | 神气的斜眼 |
| `gear` | 机身中心到起落架底的距离，落地时脚悬空或陷进地面就调它 | 100，或跟随 `like` |
| `heli` `head` | 飞机、机器人的表情位置：`[x, y, 眼距, 大小]` | 跟随 `like` |
| `rotor` | 桨叶：`[[x, y, 叶数, 长, 宽, 转向]]` | 跟随 `like` |

## 加新任务

1. 新建 `js/missions/<id>.js`。
2. 在 `index.html` 里，把它的 `<script>` 加在其他 `js/missions/*.js` 后面，并保持在 `scenes.js` 之前。

```js
(function () {
  const { mission, lines, say, blob, handTap, TAU } = CP.kit;
  lines({
    'lamp.hello': say('anan', '小队长，点亮三盏灯吧！'),
    'lamp.hint': say('anan', '点一点，灯就亮啦！'),
    'lamp.end': say('anan', '全都亮啦！'),
  });
  mission('lamp', {
    name: '点灯笼',
    by: 'anan',                        // 谁的专长；写成 ['anan', 'dali'] 是合作任务，不写就由当前主角来做，这两种谁都能去
    host: 'rain', ground: 'rain',      // 庆祝时的居民和场景
    color: '#ff9f6e', music: 'play',
    tall: true,                        // 有竖版排版；不写的话，竖着拿手机时会横着显示
    thanks: ['好亮呀，谢谢你们！'],      // 由 host 来说
    // emblem(ctx, { shape, poly }) {}  奖章图案，画在 100×100 的格子里；不写就是星星
    // toy: { play(n) {}, draw(ctx, { s, t, q, n }) {} }  可选：奖章里的小玩具，能在乐园里玩，见 clock、sea、firework
    //   以原点为中心，约 110×110；s 大小、t 时间、q 点下后过了几秒、n 点过几次；play 负责声音
  }, g => {
    // at(横, 竖)：横屏舞台 1280×720、竖屏 720×1280，各给一个位置；进行中方向不会变
    const { at } = CP.kit, on = [0, 0, 0], X = i => at(340 + i * 300, 360), Y = i => at(360, 420 + i * 280);
    return {
      hello: 'lamp.hello',
      hint: () => 'lamp.hint',         // 孩子停下来时说的提示
      tick(dt) {},
      draw(c) {
        CP.art.sky(c, 'map', 0);
        on.forEach((v, i) => { c.beginPath(); c.arc(X(i), Y(i), 90, 0, TAU); blob(c, v ? '#ffe04f' : '#8ea3b5', 6); });
      },
      down(x, y) {
        const i = on.findIndex((v, k) => Math.hypot(x - X(k), y - Y(k)) < 100);
        if (i >= 0) on[i] = 1;
        if (on.every(Boolean)) g.finish('lamp.end');   // 完成，自动去庆祝并发奖章
      },
      hand(c, p) { const i = on.indexOf(0); handTap(c, X(i), Y(i), p); },   // 停下约 5 秒后出现的手势
    };
  });
})();
```

常用的 `g`：`g.level` 是难度 0~2，`g.times` 是玩过几次（可用来换内容），`g.say(key)` 说一句台词，`g.miss()` 记一次不顺，用来悄悄调难度。

新角色暂时没有专长任务也可以，照样能送包裹、参加合作任务。「一起出动」的四道难题固定由最初四位解决。

## 配音

不生成配音也能玩，会先用系统语音。要生成的话：

1. 在 `tools/voices/voices.json` 的 `roles` 里写一段声线描述，不要模仿真人或现有角色。
2. 按 `tools/voices/build.py` 开头的说明，依次运行 `refs <id>` 和 `build <id>`。新任务只要运行 `build`，会自动补齐缺的台词。

多音字读错时，在 `voices.json` 的 `say` 里写一条，把词换成读音唯一的同音字，例如 `"队长": "队掌"`。只影响合成的声音，台词文字不变；重新运行 `build` 只会重录受影响的句子。回听校对查不出多音字读错，要亲自听。

## 检查一遍

`npm run check` 会用电脑上的 Chrome 快进模拟：三种难度乱点能否完成、两人模式、奖章流程、起落架高度、缺哪些配音。Chrome 不在默认位置时，用环境变量 `CHROME` 指定。再亲自看看：

- 机库里能选到新角色，刷新后还在。
- 变身、超级形态、戴帽子都正常，落地时脚贴着停机坪。
- 任务用乱点的方式也能完成，然后得到奖章、回到地图。
- `npm run build` 后打开 `dist/index.html` 再试一次。
