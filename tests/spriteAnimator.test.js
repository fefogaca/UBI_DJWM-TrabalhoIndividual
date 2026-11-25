import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SpriteAnimator } from '../src/Animation/SpriteAnimator.js';

const CLIPS = {
  idle: { frames: [0, 1], fps: 2, loop: true },
  jump: { frames: [6, 7], fps: 10, loop: false },
};

test('clip em loop volta ao primeiro frame', () => {
  const animator = new SpriteAnimator(CLIPS, 'idle');
  assert.equal(animator.frame, 0);
  animator.update(0.5);
  assert.equal(animator.frame, 1);
  animator.update(0.5);
  assert.equal(animator.frame, 0);
});

test('clip sem loop fica no último frame', () => {
  const animator = new SpriteAnimator(CLIPS, 'jump');
  animator.update(5);
  assert.equal(animator.frame, 7);
});

test('repetir o clip atual não reinicia; mudar reinicia', () => {
  const animator = new SpriteAnimator(CLIPS, 'idle');
  animator.update(0.5);
  animator.play('idle');
  assert.equal(animator.frame, 1);
  animator.play('jump');
  assert.equal(animator.frame, 6);
});

test('clip desconhecido falha de forma explícita', () => {
  assert.throws(() => new SpriteAnimator(CLIPS, 'voar'), /desconhecido/);
});
