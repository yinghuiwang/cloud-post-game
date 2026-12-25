# 给角色加新形态

一个形态一个文件：`js/forms/<角色>-<形态>.js`。只写和本体不同的地方，直升机、机器人、超级三个阶段都会用上。角色有两种以上形态时，机库里会自动出现切换按钮。

```bash
npm run new -- form anan tide 潮汐飞甲 '#2f8fd0'    # 角色、形态 id、名字、主色
npm run check -- anan
```

```js
(function () {
  const { M, S, R } = CP.hero.svg;
  CP.hero.form('anan', 'tide', {
    name: '潮汐飞甲',
    swap: { '#ff6b3d': '#2f8fd0' },          // 原色: 新色
    speed: 3,
    part: { wings: () => M(S(R([[40, -90], [250, -150], [250, 20], [50, 0]], 20), '#ff6b3d')) },  // 新零件也会跟着换色
    under(ctx, f) {                           // 直升机的浮筒，变身时淡出
      ctx.globalAlpha *= Math.max(0, 1 - f.m * 3); ctx.fillStyle = '#ffd84d';
      for (const x of [-54, 138]) { ctx.beginPath(); ctx.ellipse(x, 198, 60, 18, 0, 0, Math.PI * 2); ctx.fill(); }
    },
    lines: { superGo: ['潮汐飞甲，展开！'] }
  });
})();
```

设计前先看[角色圣经](../brand/characters.md)：代表色、脸、标志零件至少保留两样，还要想好它能帮上什么新忙。

## 能改什么

| 字段 | 说明 |
|---|---|
| `name` | 形态名，也是超级形态的名字。角色自己的名字不变 |
| `swap` | 换色，叠加在本体的换色上。桨叶、尾桨等跟着换；`fire`（火焰）、`led`（脸的灯光）、`bg` 不跟着换，要单独写 |
| `part` | 零件函数 `heli back wings chest head shoulder fore fist shin`；数值和颜色 `sx sy lx sec light fire` |
| `part.fine` | 铆钉等细节。换了 `heli` 或 `chest` 后不想要原来的细节，写 `fine: { heli: null }` |
| 直接覆盖 | `rotor tail side fans fan late soft speed bump flair blade blade2 tip heli head hat top gear color sup ink led bg` |
| `lines` | 按项合并，只写要换的那一项 |
| `under(ctx, f)` `over(ctx, f)` | 在机身后面、前面实时画东西。`f = { m: 变形进度, k: 装甲进度, t: 时间, power }`，坐标和零件一样，原点是机身中心 |

写 `null` 可以去掉本体的 `tail blade2 fans side flair under over`。`voice` 和 `main` 不能改。

## 接口

- `CP.hero.forms(角色)` → `['base', …]`
- `CP.hero.look(角色, 形态)` → 合成好的角色信息；没有这个形态就返回本体
- `CP.hero.draw(ctx, id, x, y, s, { mode, morph: 0~1, sup: 0~1, form, power, tilt, happy, sleepy, talk, hat, paint, noArm })`
- `portrait` 的 `o.form`、`reach` 的最后一个参数、`warm(id, 形态)` 也认形态
- 孩子选的形态存在 `CP.save.form[角色]`

## 容易踩的坑

- **整体换色用 `swap`**，只写 `part.main` 不会变色。
- `under` / `over` 不会跟着直升机缩小抬头，只属于直升机的东西要按 `f.m` 淡出。
- `under` / `over` 里的 `save` 和 `restore` 必须成对。
- 零件函数里不要用 `this` 读颜色。
- 没改到的零件和本体共用贴图。以后在 `js/heroes.js` 的 `LAYERS` 里读新字段，要同时登记到 `DEPS`。
- 改了 `heli` 就要核对 `rotor`、`heli`（表情位置）、`hat`、`gear`。
