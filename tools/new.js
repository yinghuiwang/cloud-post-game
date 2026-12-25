// 新建内容：生成能直接运行的文件，并登记到 index.html
//   node tools/new.js hero <id> <名字> [借用谁的机身] [代表色 #rrggbb]
//   node tools/new.js form <角色 id> <形态 id> <形态名> [主色 #rrggbb]
//   node tools/new.js mission <id> <名字> [主角 id | id,id 合作 | all 谁都能玩] [stages 分几段]
//   node tools/new.js play <任务或小岛 id> <玩法 id>
//   node tools/new.js pack <内容表名> <文件名>
//   node tools/new.js resident <id> <名字>
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), at = f => path.join(root, f);
const [kind, id, name, a3, a4] = process.argv.slice(2);
const die = m => { console.error(m); process.exit(1); };
// 每一类放哪个目录；加载顺序和 tools/check.js 的 ORDER 一致
const DIRS = { hero: 'js/heroes', form: 'js/forms', resident: 'js/residents', island: 'js/islands', mission: 'js/missions', play: 'js/plays', pack: 'js/packs' }, KINDS = Object.keys(DIRS);
if (!DIRS[kind] || kind === 'island' || !id || !name) die(fs.readFileSync(__filename, 'utf8').split('\n').slice(0, 7).join('\n'));
const ID = /^[a-z][a-z0-9]*$/, list = d => fs.existsSync(at(d)) ? fs.readdirSync(at(d)).map(f => f.replace(/\.js$/, '')) : [];
if (!ID.test(id) && !(kind === 'pack' && /^[a-z.]+$/.test(id))) die('id 只能用小写字母和数字，并以字母开头');
if (/['"\\<>\n]/.test(name + (kind === 'form' ? a3 || '' : ''))) die('名字里不要有引号、尖括号或反斜杠');
const heroes = list('js/heroes'), missions = list('js/missions'), islands = list('js/islands').filter(k => !k.includes('-'));
const two = ['form', 'play', 'pack'].includes(kind); // 这几类的第二个参数也是 id
if (two && ['base', 'main'].includes(name)) die(`「${name}」是保留的名字，换一个`);
if (two && !ID.test(name)) die(`「${name}」只能用小写字母和数字，并以字母开头`);
const dir = DIRS[kind], file = `${dir}/${two ? id.replace(/\./g, '-') + '-' + name : id}.js`;
if (fs.existsSync(at(file))) die(`${file} 已经有了`);
// 角色、任务、小岛、岛民共用 id，不能重名
if (!two && [...heroes, ...missions, ...islands, ...list('js/residents'), 'boss', 'bird', 'star', 'cloud', 'balloon', 'hero', 'base', 'main'].includes(id)) die(`id「${id}」已经用过了`);
if (kind === 'form' && !heroes.includes(id)) die(`没有主角「${id}」，现有：${heroes.join(' ')}`);
if (kind === 'form' && !a3) die('还要写形态的名字，例如：form anan tide 潮汐飞甲');
if (kind === 'play' && ![...missions, ...islands].includes(id)) die(`没有「${id}」，可以给这些加玩法：${[...islands, ...missions].join(' ')}`);
const mainColor = k => /\bcolor: '(#[0-9a-f]{6})'/.exec(fs.readFileSync(at(`js/heroes/${k}.js`), 'utf8'))[1];

let code;
// 分三段的任务：每段一个小玩法，调用 next() 进入下一段
const staged = key => `g => CP.kit.stages(g, [
    (g, next) => {
${lamp(key, 'next()')}    },
    (g, next) => { // TODO 第二段
      return { hello: '${key}.next', hint: () => '${key}.next', tick(dt) {}, draw(ctx) { CP.art.sky(ctx, 'map', 0); pilot(ctx, CP.W / 2, CP.H / 2, 1.3, { morph: 1, happy: true }); dots(ctx, g.stage, g.stages, '#ffcf45'); }, down() { sfx('star'); next(); }, hand(ctx, p) { handTap(ctx, CP.W / 2, CP.H / 2, p); } };
    },
    (g, next) => { // TODO 第三段，最后要 g.finish
${lamp(key)}    }
  ])`;
// 能跑通的最小玩法：把灯都点亮。key 是台词键的开头
const lamp = (key, done = `g.finish('${key}.end')`) => `    // TODO 换成真正的玩法；下面是能跑通的最小例子
    const n = 4 + g.level * 2, R = 62; // at(横, 竖)：横屏 1280×720、竖屏 720×1280 各给一个位置
    const lamps = Array.from({ length: n }, (_, i) => ({ x: at(640 + (i - (n - 1) / 2) * 145, 220 + i % 2 * 280), y: at(480 + i % 2 * 70, 620 + (i >> 1) * 160), on: false }));
    const left = () => lamps.filter(q => !q.on);
    return {
      hello: '${key}.hello',
      hint: () => '${key}.hint',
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
        if (!left().length) ${done}; else g.turn();
      },
      hand(ctx, p) { const q = left()[0]; if (q) handTap(ctx, q.x, q.y, p); }
    };
`;

if (kind === 'hero') {
  const like = a3 || 'dali', color = (a4 || '#e0523f').toLowerCase();
  if (!heroes.includes(like)) die(`没有「${like}」，可以借用：${heroes.join(' ')}`);
  if (!/^#[0-9a-f]{6}$/.test(color)) die('颜色写成 #rrggbb');
  const base = mainColor(like);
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
} else if (kind === 'form') {
  const color = (a4 || '#2f8fd0').toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(color)) die('颜色写成 #rrggbb');
  code = `// ${a3}：TODO 这种形态能帮上什么新忙。字段见 docs/extend/form.md
CP.hero.form('${id}', '${name}', {
  name: '${a3}',
  swap: { '${mainColor(id)}': '${color}' }, // 原色: 新色
  // part: { wings: t => '…' },  只写要改的零件，画法参考 js/heroes/${id}.js
  // speed: 3, flair(ctx, f, k) {}, under(ctx, f) {}, over(ctx, f) {},
  lines: { superGo: ['${a3}，展开！'] }
});
`;
} else if (kind === 'play') {
  code = `// 「${id}」的另一种玩法。TODO 一句话说明；按玩过的次数和主玩法轮换
(function () {
  'use strict';
  const CP = window.CP;
  const { at, play, say, pilot, blob, dots, handTap, dist, sfx, burst, TAU } = CP.kit;

  play('${id}', '${name}', {
    tall: true, // 有竖版
    lines: {
      '${name}.hello': say('hero', '小队长，点一点，把灯都点亮吧！'),
      '${name}.hint': say('hero', '点一点没亮的灯！'),
      '${name}.end': say('hero', '全都亮啦！小队长，谢谢你！')
    }
  }, g => {
${lamp(name)}  });
})();
`;
} else if (kind === 'pack') {
  code = `// 给内容表「${id}」加内容。每项要写什么，见 docs/extend/mission.md 的“内容表”
CP.kit.pack('${id}', [
  // { id: '…', … }
]);
`;
} else if (kind === 'resident') {
  code = `// 岛民 ${name}：TODO 是谁、什么性格。写法见 docs/extend/resident.md
CP.art.addResident('${id}', {
  name: '${name}',
  colors: ['#8fc8a0', '#ffcf5a'], // 主色、辅色
  voice: { pitch: 1.2, rate: 1, cue: [72, 76], by: 'xylo' },
  poke: ['嘿嘿，你找到我啦！'],
  draw(c, o, { ell, dotEye, blush, mouth }) { // 脚底是原点，头顶约 y=-200
    ell(c, -20, -8, 18, 9, '#6fae84', '#4c7a5a', 5); ell(c, 20, -8, 18, 9, '#6fae84', '#4c7a5a', 5);
    ell(c, 0, -60, 46, 54, '#8fc8a0', '#4c7a5a', 5);
    ell(c, 0, -140, 44, 42, '#a5d8b4', '#4c7a5a', 5);
    dotEye(c, -15, -145, 7, o, 1); dotEye(c, 15, -145, 7, o, 1);
    blush(c, -27, -130, 6); blush(c, 27, -130, 6); mouth(c, 0, -130, 8, o);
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
    ${a4 === 'stages' ? `'${id}.next': say('${who}', '真亮呀！点点我，去看看下一处！'),\n    ` : ''}'${id}.end': say('${who}', '全都亮啦！小队长，谢谢你！')
  });

  mission('${id}', {
    name: '${name}',${owner} tall: true, host: 'rain', ground: 'rain', color: '#3f8fc4', music: 'play',
    thanks: ['好亮呀，谢谢你们！'],
    emblem(ctx, { shape }) { // 奖章图案，画在 100×100 的格子里
      shape(ctx, '#ffd84d', 5, () => ctx.arc(0, 0, 32, 0, TAU));
    }
  }, ${a4 === 'stages' ? staged(id) : 'g => {\n' + lamp(id) + '  }'});
})();
`;
}
let html = fs.readFileSync(at('index.html'), 'utf8');
// 插在同类最后一个后面；这一类还没有文件时，插在前一类后面（任务外壳 kit.js 排在岛民之后）
const before = [...KINDS.slice(0, KINDS.indexOf(kind) + 1).reverse().map(k => DIRS[k] + '/')];
let last;
for (const d of before) { const tags = [...html.matchAll(new RegExp(`<script src="${d}[^"]+"></script>`, 'g'))]; if ((last = tags[tags.length - 1])) break; }
if (!last) die('index.html 里没有找到可以插入的位置');
const end = last.index + last[0].length;
html = html.slice(0, end) + `\n<script src="${file}"></script>` + html.slice(end);
fs.mkdirSync(at(dir), { recursive: true });
fs.writeFileSync(at(file), code, { flag: 'wx' });
fs.writeFileSync(at('index.html'), html);
console.log(`已新建 ${file}，并登记到 index.html\n检查：npm run check -- ${id}`);
