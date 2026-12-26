// 喇叭声：在叮当工厂的“声音”里选，试飞时点一下主角就响。第一格是这位主角自己的声音
// 加一种：CP.audio.sound(id, { by: 乐器（bell marimba flute horn xylo whistle pluck）, notes: [音高…], gap: 每个音隔几秒, icon(ctx) })
(function () {
  'use strict';
  const CP = window.CP, TAU = Math.PI * 2, INK = '#22304d';
  const fill = (c, f, w = 4) => { c.fillStyle = f; c.fill(); if (w) { c.strokeStyle = INK; c.lineWidth = w; c.stroke(); } };
  CP.audio.sound('toot', { by: 'horn', notes: [60, 60, 64], gap: 0.16, icon(c) { // 小喇叭
    c.beginPath(); c.moveTo(-26, -9); c.lineTo(-4, -9); c.lineTo(24, -26); c.lineTo(24, 26); c.lineTo(-4, 9); c.lineTo(-26, 9); c.closePath(); fill(c, '#ffc63d');
    c.beginPath(); c.arc(30, 0, 12, -1, 1); c.strokeStyle = '#ff9447'; c.lineWidth = 5; c.stroke();
  } });
  CP.audio.sound('ding', { by: 'bell', notes: [84, 88, 91], gap: 0.1, icon(c) { // 小铃
    c.beginPath(); c.moveTo(-7, -22); c.quadraticCurveTo(-26, -16, -26, 16); c.lineTo(26, 16); c.quadraticCurveTo(26, -16, 7, -22); c.closePath(); fill(c, '#8fd6ff');
    c.beginPath(); c.arc(0, 22, 7, 0, TAU); fill(c, '#ffffff', 3.5);
  } });
  CP.audio.sound('bird', { by: 'whistle', notes: [79, 83, 79, 86], gap: 0.11, icon(c) { // 哨子
    c.beginPath(); c.arc(-6, 6, 20, 0, TAU); fill(c, '#a9dd5b'); c.beginPath(); c.rect(4, -18, 28, 15); fill(c, '#a9dd5b'); c.beginPath(); c.arc(-6, 6, 7, 0, TAU); fill(c, '#ffffff', 3);
  } });
  CP.audio.sound('plink', { by: 'xylo', notes: [72, 76, 79, 84], gap: 0.09, icon(c) { // 木琴
    ['#ff7f5c', '#ffd84d', '#8fdc6a', '#6bb8ff'].forEach((col, i) => { c.beginPath(); c.rect(-30 + i * 16, -24 + i * 4, 12, 48 - i * 8); fill(c, col, 3.5); });
  } });
})();
