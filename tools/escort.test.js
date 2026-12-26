// node --test tools/escort.test.js。直接运行任务外壳，检查手势、轮流、提示和结算。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

function game({ tall = false, level = 0, two = false } = {}) {
  const said = [], results = [];
  let target, hits = 0;
  const CP = {
    tall, save: { hero: 'xunxun' },
    util: { clamp: (v, a, b) => Math.min(b, Math.max(a, v)), dist: (x, y, a, b) => Math.hypot(x - a, y - b) },
    art: { hand(c, x, y) { target = [x, y]; } },
    audio: { sfx() {} }, fx: { burst() { hits++; }, confetti() {} }
  };
  const context = vm.createContext({ window: { CP } });
  for (const file of ['kit.js', 'missions/escort.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', file), 'utf8'), context, { filename: file });
  }
  assert.equal(CP.missions.escort.by, CP.save.hero);
  assert.equal(CP.missions.escort.airborne, true);
  const g = CP.minigames.escort.create({
    level, two, times: level,
    say(text, who) { said.push({ text, who }); },
    done(result) { results.push(result); }
  });
  return {
    g, said, results, hits: () => hits,
    target() { target = null; g.guide(null, .3); return target; },
    async step(seconds) {
      for (let i = 0; i < seconds * 30; i++) { g.update(1 / 30); await Promise.resolve(); }
    }
  };
}

for (const tall of [false, true]) for (const level of [0, 1, 2]) {
  test(`${tall ? '竖屏' : '横屏'} 难度 ${level}，轮流点按和拖动，正确拖动不计点偏`, async () => {
    const { g, said, results, hits, target, step } = game({ tall, level, two: true });
    const total = 7 + level;
    let previous;
    for (let i = 0; i < total; i++) {
      await step(1);
      const [x, y] = target();
      assert.notEqual(x, previous);
      assert.ok(x > 55 && x < (tall ? 720 : 1280) - 55);
      if (i % 2) { g.down(previous, y); g.move(x, y); }
      else g.down(x, y);
      g.up(x, y);
      assert.equal(target(), null);
      await step(3.3);
      assert.equal(hits(), i + 1);
      previous = x;
    }
    await step(5);
    assert.equal(results.length, 1);
    assert.equal(results[0].smooth, true);
    assert.equal(said.filter(q => q.who === 'hero').length, total);
  });
}

test('不碰屏幕时只提示，提示后点偏也能接住水珠', async () => {
  const { g, step, said, hits, results } = game();
  await step(30);
  assert.ok(said.length >= 3);
  assert.equal(hits(), 0);
  assert.equal(results.length, 0);
  g.down(10, 250); g.up(10, 250);
  await step(1);
  assert.equal(hits(), 1);
});

test('连续点偏三次会帮忙，新一轮仍等孩子动手', async () => {
  const { g, step, hits, target } = game();
  await step(.5);
  for (let i = 0; i < 3; i++) { assert.ok(target()); g.down(10, 250); g.up(10, 250); }
  assert.equal(target(), null);
  await step(15);
  assert.equal(hits(), 1);
  assert.ok(target());
});
