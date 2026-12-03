import { SpriteView } from '../Animation/SpriteView.js';
import { SpriteAnimator } from '../Animation/SpriteAnimator.js';
import { PROP_CLIPS } from '../Animation/clips.js';

/**
 * Prefab da bobina de sobrecarga (1×2 tiles). Ligada pelos relés, desliga o
 * guardião se ele investir através dela.
 */
export class Coil {
  constructor({ x, y, requires = [] }) {
    this.x = x + 0.5;
    this.y = y;
    this.requires = requires;
    this.powered = false;
    this.zone = { x: this.x, y: y + 1, halfWidth: 0.5, halfHeight: 1 };
  }

  createView(textures) {
    this.view = new SpriteView(textures, 'tall', { frame: 'coil_off', anchor: 'bottom', z: 0.45 });
    this.view.setPosition(this.x, this.y);
    this.animator = new SpriteAnimator(PROP_CLIPS, 'coil');
    return this.view.mesh;
  }

  syncView(dt) {
    if (!this.powered) {
      this.view.setFrame('coil_off');
      return;
    }
    this.animator.update(dt);
    this.view.setFrame(this.animator.frame);
  }

  dispose() { this.view?.dispose(); }
}
