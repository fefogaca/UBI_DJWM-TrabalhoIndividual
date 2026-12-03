import { SpriteView } from '../Animation/SpriteView.js';

/** Prefab de relé (1×2 tiles): mostra se as placas de que depende estão premidas. */
export class Relay {
  constructor({ x, y, requires = [] }) {
    this.x = x + 0.5;
    this.y = y;
    this.requires = requires;
    this.powered = false;
  }

  createView(textures) {
    this.view = new SpriteView(textures, 'tall', { frame: 'relay_off', anchor: 'bottom', z: -0.35 });
    this.view.setPosition(this.x, this.y);
    return this.view.mesh;
  }

  syncView() {
    this.view.setFrame(this.powered ? 'relay_on' : 'relay_off');
  }

  dispose() { this.view?.dispose(); }
}
