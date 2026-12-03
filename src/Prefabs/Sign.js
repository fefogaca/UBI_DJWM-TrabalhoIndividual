import { SpriteView } from '../Animation/SpriteView.js';

/** Prefab de placa de instruções: mostra o texto quando Íris se aproxima. */
export class Sign {
  constructor({ x, y, text }) {
    this.x = x + 0.5;
    this.y = y;
    this.text = text;
  }

  isNear(position) {
    return Math.abs(position.x - this.x) < 2.6 && Math.abs(position.y - (this.y + 0.6)) < 2.2;
  }

  createView(textures) {
    this.view = new SpriteView(textures, 'props', { frame: 'sign', anchor: 'bottom', z: -0.5 });
    this.view.setPosition(this.x, this.y);
    return this.view.mesh;
  }

  syncView() {}

  dispose() { this.view?.dispose(); }
}
