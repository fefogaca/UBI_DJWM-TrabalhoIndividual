import { SpriteAnimator } from './SpriteAnimator.js';
import { SpriteView } from './SpriteView.js';

// liga o estado do personagem (idle run jump) ao clip certo e mostra o frame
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
