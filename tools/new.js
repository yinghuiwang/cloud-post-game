// 新建角色或任务：生成能直接运行的文件，并登记到 index.html
//   node tools/new.js hero <id> <名字> [借用谁的机身] [代表色 #rrggbb]
//   node tools/new.js mission <id> <名字> [主角 id | id,id 合作 | all 谁都能玩]
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), at = f => path.join(root, f);
const [kind, id, name, a3, a4] = process.argv.slice(2);
const die = m => { console.error(m); process.exit(1); };
if (!['hero', 'mission'].includes(kind) || !id || !name) die(fs.readFileSync(__filename, 'utf8').split('\n').slice(0, 3).join('\n'));
if (!/^[a-z][a-z0-9]*$/.test(id)) die('id 只能用小写字母和数字，并以字母开头');
if (/['"\\<>\n]/.test(name)) die('名字里不要有引号、尖括号或反斜杠');
const dir = kind === 'hero' ? 'js/heroes' : 'js/missions', file = `${dir}/${id}.js`;
const heroes = fs.readdirSync(at('js/heroes')).map(f => f.replace(/\.js$/, ''));
// 五座岛的小游戏、居民和角色共用 id，不能重名
const used = [...heroes, ...fs.readdirSync(at('js/missions')).map(f => f.replace(/\.js$/, '')), 'rain', 'hoist', 'stars', 'shells', 'bridge', 'boss', 'bird', 'star', 'cloud', 'balloon', 'hero'];
if (used.includes(id)) die(`id「${id}」已经用过了`);

let code;
if (kind === 'hero') {
  const like = a3 || 'dali', color = (a4 || '#e0523f').toLowerCase();
  if (!heroes.includes(like)) die(`没有「${like}」，可以借用：${heroes.join(' ')}`);
  if (!/^#[0-9a-f]{6}$/.test(color)) die('颜色写成 #rrggbb');
  const base = /\bcolor: '(#[0-9a-f]{6})'/.exec(fs.readFileSync(at(`js/heroes/${like}.js`), 'utf8'))[1];
  code = `// ${name}：TODO 机型、性格、擅长什么
CP.hero.add('${id}', {
  like: '${like}', // 借用机身；想要自己的造型就加 part，画法参考 js/heroes/anan.js
  name: '${name}',
  color: '${color}',
  bg: '#e8f1fa',
  sup: '${name}飞甲',
  swap: { '${base}': '${color}' }, // 原色: 新色
  voice: { pitch: 1.2, rate: 1, cue: [74, 81], by: 'pluck' },
  // speed: 2.6, bump: 1, flair(ctx, f, k) {},
  lines: { // TODO 按性格改写，每项 1~3 句
    hello: ['小队长，你来啦！我是${name}，我们出发吧！'],
    me: ['小队长好，我是${name}！'],
    join: ['好呀，带上我一起飞！'],
    mate: ['大家一起飞，真开心！'],
    tickle: ['哈哈哈，好痒呀！'],
    go: ['准备好啦，用手指带我飞吧！'],
    superGo: ['${name}飞甲，展开！'],
    morph: ['看我变身！'],
    praise: ['小队长，你真棒！']
  }
});
`;
} else {
  const by = !a3 || a3 === 'all' ? [] : a3.split(','), bad = by.find(k => !heroes.includes(k));
  if (bad) die(`没有主角「${bad}」，现有：${heroes.join(' ')}`);
  const who = by.length === 1 ? by[0] : 'hero';
  const owner = !by.length ? '' : by.length === 1 ? ` by: '${by[0]}',` : ` by: [${by.map(k => `'${k}'`).join(', ')}],`;
  code = `// 任务：${name}。TODO 一句话说明玩法
(function () {
  'use strict';
  const CP = window.CP;
  const { at, mission, lines, say, pilot, blob, dots, handTap, dist, sfx, burst, TAU } = CP.kit;

  lines({
    '${id}.hello': say('${who}', '小队长，点一点，把灯都点亮吧！'),
    '${id}.hint': say('${who}', '点一点没亮的灯！'),
    '${id}.end': say('${who}', '全都亮啦！小队长，谢谢你！')
  });

  mission('${id}', {
    name: '${name}',${owner} tall: true, host: 'rain', ground: 'rain', color: '#3f8fc4', music: 'play',
    thanks: ['好亮呀，谢谢你们！'],
    emblem(ctx, { shape }) { // 奖章图案，画在 100×100 的格子里
      shape(ctx, '#ffd84d', 5, () => ctx.arc(0, 0, 32, 0, TAU));
    }
  }, g => {
    // TODO 换成真正的玩法；下面是能跑通的最小例子
    const n = 4 + g.level * 2, R = 62; // at(横, 竖)：横屏 1280×720、竖屏 720×1280 各给一个位置
    const lamps = Array.from({ length: n }, (_, i) => ({ x: at(640 + (i - (n - 1) / 2) * 145, 220 + i % 2 * 280), y: at(480 + i % 2 * 70, 620 + (i >> 1) * 160), on: false }));
    const left = () => lamps.filter(q => !q.on);
    return {
      hello: '${id}.hello',
      hint: () => '${id}.hint',
      tick(dt) {},
      draw(ctx) {
        CP.art.sky(ctx, 'map', CP.time * 8);
        pilot(ctx, CP.W / 2, at(230, 330) + Math.sin(CP.time * 2) * 10, 0.9, { mode: 'heli', happy: g.over });
        for (const q of lamps) { ctx.beginPath(); ctx.arc(q.x, q.y, R, 0, TAU); blob(ctx, q.on ? '#ffe04f' : '#8ea3b5', 6); }
        dots(ctx, n - left().length, n, '#ffcf45');
      },
      down(x, y) {
        const q = left().find(k => dist(x, y, k.x, k.y) < R + 25);
        if (!q) return sfx('pop'); // 点空了也有回应，不算错
        q.on = true; sfx('star'); burst(q.x, q.y);
        if (!left().length) g.finish('${id}.end'); else g.turn();
      },
      hand(ctx, p) { const q = left()[0]; if (q) handTap(ctx, q.x, q.y, p); }
    };
  });
})();
`;
}
let html = fs.readFileSync(at('index.html'), 'utf8');
const tags = [...html.matchAll(new RegExp(`<script src="${dir}/[^"]+"></script>`, 'g'))], last = tags[tags.length - 1];
if (!last) die(`index.html 里没有找到 ${dir} 的引用`);
const end = last.index + last[0].length;
html = html.slice(0, end) + `\n<script src="${file}"></script>` + html.slice(end);
fs.writeFileSync(at(file), code, { flag: 'wx' });
fs.writeFileSync(at('index.html'), html);
console.log(`已新建 ${file}，并登记到 index.html\n检查：npm run check -- ${id}`);
