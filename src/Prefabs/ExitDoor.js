import { createSensor } from '../Scripts/Physics.js';
import { SpriteView } from '../Animation/SpriteView.js';

/**
 * Prefab da saída da fase (2×3 tiles). Fica trancada (luz vermelha) até as
 * condições da fase estarem cumpridas; aberta (verde), entrar nela conclui a fase.
 */
export class ExitDoor {
  constructor(world, { x, y, requires = [] }) {
    this.x = x + 1;
    this.y = y;
    this.requires = requires;
    this.sensor = createSensor(world, { x: this.x, y: y + 1.4, halfWidth: 0.55, halfHeight: 1.3 });
    this.open = requires.length === 0;
  }

  get collider() { return this.sensor.collider; }

  createView(textures) {
    this.view = new SpriteView(textures, 'exit', { frame: 'closed', anchor: 'bottom', z: -0.4 });
    this.view.setPosition(this.x, this.y);
    return this.view.mesh;
  }

  syncView() {
    this.view.setFrame(this.open ? 'open' : 'closed');
  }

  dispose() { this.view?.dispose(); }
}
