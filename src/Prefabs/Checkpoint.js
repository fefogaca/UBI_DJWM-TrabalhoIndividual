import { createSensor } from '../Scripts/Physics.js';
import { SpriteView } from '../Animation/SpriteView.js';

/** Prefab de ponto seguro: ao passar, Íris passa a reaparecer aqui. */
export class Checkpoint {
  constructor(world, { x, y }) {
    this.x = x + 0.5;
    this.y = y;
    this.respawn = { x: this.x, y: y + 0.61 };
    this.sensor = createSensor(world, { x: this.x, y: y + 1, halfWidth: 0.5, halfHeight: 1 });
    this.active = false;
  }

  get collider() { return this.sensor.collider; }

  createView(textures) {
    this.view = new SpriteView(textures, 'props', { frame: 'checkpoint_off', anchor: 'bottom', z: -0.2 });
    this.view.setPosition(this.x, this.y);
    return this.view.mesh;
  }

  syncView() {
    this.view.setFrame(this.active ? 'checkpoint_on' : 'checkpoint_off');
  }

  dispose() { this.view?.dispose(); }
}
