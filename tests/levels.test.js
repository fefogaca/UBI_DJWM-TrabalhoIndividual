/*
 * As fases têm solução e duram o pretendido: cada percurso de referência é
 * jogado do início ao fim pelo Bot (só com input) e o tempo é medido em ticks.
 */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { initPhysics } from '../src/Scripts/Physics.js';
import { LEVELS } from '../src/Levels/index.js';
import { Bot } from './helpers/bot.js';
import { ROUTES } from './helpers/routes.js';

before(async () => {
  await initPhysics();
});

for (const level of LEVELS) {
  test(`fase ${level.number} (${level.name}): o percurso de referência chega à saída em pelo menos 60 s`, () => {
    const route = ROUTES[level.id];
    assert.ok(route, `falta o percurso da fase ${level.id}`);
    const bot = new Bot(level);
    try {
      route(bot);
      assert.equal(bot.sim.completed, true);
      assert.ok(bot.sim.seconds >= 60, `só ${bot.sim.seconds.toFixed(1)} s`);
      assert.ok(bot.sim.seconds <= 150, `${bot.sim.seconds.toFixed(1)} s é demasiado`);
      assert.equal(bot.sim.energy, 5, 'o percurso normal não perde energia');
      console.log(`  fase ${level.number}: ${bot.sim.seconds.toFixed(1)} s`);
    } finally {
      bot.dispose();
    }
  });
}

test('todas as fases têm saída, início e objetivos', () => {
  for (const level of LEVELS) {
    const markers = level.map.join('');
    assert.equal((markers.match(/P/g) ?? []).length, 1, `${level.id}: um único início`);
    assert.equal((markers.match(/X/g) ?? []).length, 1, `${level.id}: uma única saída`);
    assert.ok(level.objectives.length >= 2);
  }
});
