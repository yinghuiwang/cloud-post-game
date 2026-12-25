# 加新岛民

岛民可以当任务的主持人（`host`），也会出现在乐园里。一位一个文件 `js/residents/<id>.js`，在 `index.html` 里放在 `js/heroes/*.js` 之后、`js/kit.js` 之前。用 `npm run new -- resident <id> <名字>` 会生成文件并登记好。

```js
CP.art.addResident('lulu', {
  name: '某某',
  colors: ['#8fc8a0', '#ffcf5a'],            // 主色、辅色，用在贴纸和包裹上
  voice: { pitch: 1.2, rate: 1, cue: [72, 76], by: 'xylo' },   // 没配音时的系统语音和提示音
  poke: ['嘿嘿，你找到我啦！'],                // 在乐园里被点到时说
  draw(c, o, { ell, curve, limb, dotEye, blush, mouth }) {
    // 脚底是原点，头顶约 y=-200。o 有 happy、talk、wave、blink，表情工具会自己处理
    ell(c, 0, -60, 46, 56, '#8fc8a0', '#4c7a5a', 5);
    ell(c, 0, -140, 42, 40, '#a5d8b4', '#4c7a5a', 5);
    dotEye(c, -15, -145, 7, o, 1); dotEye(c, 15, -145, 7, o, 1);
    blush(c, -26, -130, 6); blush(c, 26, -130, 6); mouth(c, 0, -130, 8, o);
  }
  // 可选：mark(c) 小图案；bush [浅, 深] 躲猫猫的草丛；fit 在贴纸里的大小，默认 1.5
});
```

- 眨眼、转圈、跳、躲猫猫由 `CP.art.resident` 统一处理，`draw` 只管画身体。
- 画法参考 `js/art.js` 里的 `folk`。
- 加完在[角色圣经](../brand/characters.md)里补一行，配音步骤见[台词与配音](../voice.md)。
- 新岛民没有自己的小岛。地图按五座岛排版，加第六座岛要重新设计地图，见[架构](../architecture.md#已知的边界)。
