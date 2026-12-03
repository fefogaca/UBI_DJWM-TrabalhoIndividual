/**
 * Clips de animação (estado → frames). Os estados vêm das personagens:
 * o SpriteAnimator troca de clip quando o estado muda e avança os frames.
 */
export const CHARACTER_CLIPS = {
  idle: { frames: ['idle0', 'idle1'], fps: 2.5, loop: true },
  run: { frames: ['run0', 'run1', 'run2', 'run3', 'run4', 'run5'], fps: 12, loop: true },
  jump: { frames: ['jump'], fps: 1, loop: false },
  fall: { frames: ['fall'], fps: 1, loop: false },
  push: { frames: ['push0', 'push1'], fps: 5, loop: true },
  grab: { frames: ['push0'], fps: 1, loop: false },
  hurt: { frames: ['hurt'], fps: 1, loop: false },
  hold: { frames: ['hold0', 'hold1'], fps: 3, loop: true }, // gesto do Eco a manter uma placa
  interact: { frames: ['interact'], fps: 1, loop: false },
};

export const GUARDIAN_CLIPS = {
  patrol: { frames: ['walk0', 'walk1', 'walk2', 'walk3'], fps: 8, loop: true },
  alert: { frames: ['alert0', 'alert1'], fps: 10, loop: true },
  charge: { frames: ['charge0', 'charge1'], fps: 14, loop: true },
  stunned: { frames: ['stun0', 'stun1'], fps: 6, loop: true },
  recover: { frames: ['walk0'], fps: 1, loop: false },
  off: { frames: ['off'], fps: 1, loop: false },
};

export const PROP_CLIPS = {
  hazard: { frames: ['hazard0', 'hazard1', 'hazard2'], fps: 9, loop: true },
  terminal: { frames: ['terminal0', 'terminal1'], fps: 2, loop: true },
  recording: { frames: ['terminal_rec', 'terminal0'], fps: 3, loop: true },
  coil: { frames: ['coil_on0', 'coil_on1'], fps: 12, loop: true },
};
