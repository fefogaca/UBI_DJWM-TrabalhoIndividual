import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FixedStepLoop } from '../src/Scripts/FixedStepLoop.js';

const STEP = 1 / 60;

test('executa um passo por cada 1/60 s acumulado', () => {
  const loop = new FixedStepLoop({ step: STEP });
  let steps = 0;
  for (let i = 0; i < 60; i += 1) loop.advance(STEP, () => (steps += 1));
  assert.equal(steps, 60);
});

test('frames rápidos acumulam até completar um passo', () => {
  const loop = new FixedStepLoop({ step: STEP });
  let steps = 0;
  loop.advance(STEP / 2, () => (steps += 1));
  assert.equal(steps, 0);
  loop.advance(STEP / 2 + 1e-9, () => (steps += 1));
  assert.equal(steps, 1);
});

test('limita o delta e o número de passos por frame, descartando o atraso', () => {
  const loop = new FixedStepLoop({ step: STEP, maxFrameDelta: 0.25, maxStepsPerFrame: 5 });
  let steps = 0;
  const done = loop.advance(10, () => (steps += 1)); // separador esteve escondido 10 s
  assert.equal(done, 5);
  assert.equal(steps, 5);
  assert.equal(loop.accumulator, 0);
});

test('reset esquece o tempo acumulado (retoma da pausa)', () => {
  const loop = new FixedStepLoop({ step: STEP });
  loop.advance(STEP * 0.9, () => {});
  loop.reset();
  let steps = 0;
  loop.advance(STEP * 0.5, () => (steps += 1));
  assert.equal(steps, 0);
});

test('delta negativo é ignorado', () => {
  const loop = new FixedStepLoop({ step: STEP });
  assert.equal(loop.advance(-1, () => {}), 0);
  assert.equal(loop.accumulator, 0);
});
