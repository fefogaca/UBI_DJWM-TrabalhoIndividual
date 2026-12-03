import { SpriteAnimator } from './SpriteAnimator.js';
import { SpriteView } from './SpriteView.js';

/**
 * Liga o estado de uma personagem (idle, run, jump...) aos clips e ao sprite:
 * a cada frame de render escolhe o clip do estado, avança-o e mostra o frame.
 */
export class CharacterAnimator {
  constructor(textures, sheetName, clips, initialState, spriteOptions = {}) {
    this.sprite = new SpriteView(textures, sheetName, spriteOptions);
    this.animator = new SpriteAnimator(clips, initialState);
  }

  get mesh() {
    return this.sprite.mesh;
  }

  update(dt, state, facing) {
    this.animator.play(state);
    this.animator.update(dt);
    this.sprite.setFrame(this.animator.frame);
    this.sprite.setFacing(facing);
  }

  dispose() {
    this.sprite.dispose();
  }
}
