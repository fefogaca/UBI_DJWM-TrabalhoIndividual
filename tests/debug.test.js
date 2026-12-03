/*
 * Opções do painel de depuração na simulação: voar atravessa paredes,
 * invencível não perde energia, e usar qualquer uma tira o recorde da fase.
 */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { initPhysics } from '../src/Scripts/Physics.js';
import { LevelSimulation } from '../src/Scenes/LevelSimulation.js';
import { LEVELS } from '../src/Levels/index.js';
import { Storage } from '../src/Scripts/Storage.js';
import { describe } from '../src/Scripts/DebugPanel.js';

const DT = 1 / 60;
const idle = { moveX: 0, moveY: 0, jump: false, interact: false };

before(async () => {
  await initPhysics();
});

test('a voar, a Íris sobe e atravessa o mapa sem gravidade', () => {
  const sim = new LevelSimulation(LEVELS[0]);
  try {
    sim.debug.fly = true;
    const start = { ...sim.player.position };
    for (let i = 0; i < 60; i += 1) sim.fixedUpdate(DT, { ...idle, moveX: 1, moveY: 1 });
    assert.ok(sim.player.position.y - start.y > 8, 'subiu menos do que devia');
    assert.ok(sim.player.position.x - start.x > 8, 'foi travada por uma parede');
    for (let i = 0; i < 30; i += 1) sim.fixedUpdate(DT, idle);
    assert.ok(Math.abs(sim.player.position.y - (start.y + 9)) < 0.5, 'caiu enquanto voava');
    assert.equal(sim.debug.used, true);
  } finally {
    sim.dispose();
  }
});

test('levar dano a voar não deixa a Íris invisível para sempre', () => {
  const sim = new LevelSimulation(LEVELS[0]);
  try {
    sim.debug.fly = true;
    sim.hurt('hazard');
    assert.equal(sim.energy, 4);
    for (let i = 0; i < 300; i += 1) sim.fixedUpdate(DT, idle);
    assert.equal(sim.player.invulnerableTicks, 0);
    assert.equal(sim.player.hurtTicks, 0);
    assert.equal(sim.pendingRespawn, 0);
  } finally {
    sim.dispose();
  }
});

test('invencível: o dano não tira energia, mas a queda volta ao ponto seguro', () => {
  const sim = new LevelSimulation(LEVELS[0]);
  try {
    sim.debug.god = true;
    sim.hurt('hazard');
    assert.equal(sim.energy, 5);
    sim.player.teleport(3, -5);
    sim.hurt('fall');
    assert.equal(sim.energy, 5);
    assert.ok(sim.player.position.y > 0);
    sim.debug.god = false;
    sim.hurt('hazard');
    assert.equal(sim.energy, 4);
  } finally {
    sim.dispose();
  }
});

test('uma fase concluída com depuração abre a seguinte sem gravar recorde', () => {
  const storage = new Storage(null);
  storage.complete(1, null, LEVELS.length);
  assert.equal(storage.unlocked, 2);
  assert.equal(storage.best(1), null);
  storage.unlockAll(LEVELS.length);
  assert.equal(storage.unlocked, LEVELS.length);
});

test('o inspetor descreve a fase em português', () => {
  const sim = new LevelSimulation(LEVELS[1]);
  try {
    const rows = Object.fromEntries(describe(sim));
    assert.equal(rows.energia, '5/5');
    assert.match(rows.estado, /parada|a cair/);
    assert.match(rows.placas, /^a (vazia|premida)/);
  } finally {
    sim.dispose();
  }
});
