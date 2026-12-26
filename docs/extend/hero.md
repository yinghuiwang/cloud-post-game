# 加新角色

一位一个文件 `js/heroes/<id>.js`，会自动出现在标题、机库、地图和乐园里，数量多了自动翻页。

```bash
npm run new -- hero xiaohong 小红 dali '#e0523f'   # id、名字、借用机身、代表色
npm run check -- xiaohong
```

最简单的写法是借用已有机身再换颜色：

```js
CP.hero.add('xiaohong', {
  like: 'dali',                        // 借用谁的机身（不会带上他的其他形态）
  name: '小红',
  color: '#e0523f', bg: '#ffe3c9',     // 代表色、头像底色，统一写 6 位小写
  sup: '红岩飞甲',                      // 超级形态的名字
  swap: { '#4faa86': '#e0523f' },      // 原色: 新色
  voice: { pitch: 1.1, rate: 1, cue: [72, 76], by: 'pluck' },
  lines: { me: ['小队长好，我是小红！'] }
});
```

想要全新造型，用 `part` 写自己的零件，画法参考 `js/heroes/anan.js`，工具在 `CP.hero.svg`。和 `like` 一起用时只写要改的零件。

| 字段 | 作用 | 不写时 |
|---|---|---|
| `lines` | `hello me join mate tickle go superGo morph praise rest unlock`，每项是一组句子 | 用通用句 |
| `voice` | 系统语音的音高、语速和开口前的提示音 | 用默认声线 |
| `speed` | 装上加速装备后的速度 | 2.6 |
| `bump` | 撞开一朵云得到几颗星星 | 1 |
| `flair(ctx, f, k)` | 加速飞行的特效 | 没有特效 |
| `trim` | 叮当工厂里能换的副色（机身上的这种颜色连桨叶一起换），不能是代表色 | 桨叶的颜色；和代表色一样时用 `tip` |
| `decal` | 贴花贴在哪 `[x, y, 半径]`，不要挡住脸和标志 | 必须写 |
| `part.legs` | 原装起落架单独一层（SVG），装上会换掉起落架的零件时收起来；做叮当工厂的零件前必须写；写了它，`part.heli` 里就不要再画轮子 | 起落架画在机身里，换不掉 |
| `boost` | 加速装备挂在哪 `[x, y]`，零件坐标；不要挡住脸和标志 | `[-108, 72]` |
| `soft` | 超级形态保持温和的圆眼睛 | 神气的斜眼 |
| `airframe(ctx, o, drawFan)` | 跟随机身倾转的实时部件，在表情和帽子之前绘制 | 无 |
| `siren` | 主角或伙伴在送货、探索、降落前鸣笛，音量跟随音效 | 关闭 |
| `salute` | 落地后敬礼 | 关闭 |
| `gear` | 机身中心到起落架底的距离，落地悬空或陷进去就调它 | 100，或跟随 `like` |
| `heli` `head` | 飞行器、机器人的表情位置 `[x, y, 眼距, 大小]` | 跟随 `like` |
| `rotor` | 桨叶 `[[x, y, 叶数, 长, 宽, 转向]]` | 跟随 `like` |
| `hat` `top` | 飞行器戴帽子的位置 `[x, y, 角度, 大小]`、机器人头顶高度 | 跟随 `like` |
| `part.fine` | `{ heli, chest }`：面板缝 `seam`、铆钉 `rivets`、格栅 `vent` | 没有细节 |
| `forms` | 其他形态，见[形态文档](form.md) | 只有本体 |

- 固定翼机型的 `rotor` 填 `[]`。巡巡的 `wingLights.enabled` 单独控制翼灯，左右翼分别设置 `color`，以及飞机和飞甲的 `plane`、`armor` 坐标 `[x, y, 角度]`。
- 新主角还没有自己的零件时，工厂里不出现改装台。零件是专属的，借用机身也不会借到零件，要另写 `js/parts/<主角>.js`，见[叮当工厂](workshop.md#零件)。
- 没有专长任务也能玩，能送包裹、参加合作任务。
- 「一起出动」的四道难题固定由最初四位解决。
- 加完在[角色圣经](../brand/characters.md)里补一行，配音步骤见[台词与配音](../voice.md)。
