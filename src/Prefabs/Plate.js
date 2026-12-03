import { createSensor } from '../Scripts/Physics.js';
import { SpriteView } from '../Animation/SpriteView.js';

/**
 * Prefab de placa de pressão: sensor no chão, premido por Íris, pelo Eco ou por
 * uma caixa. O identificador (letra no mapa) liga a placa às portas, elevadores
 * e relés que alimenta.
 */
export class Plate {
  constructor(world, { id, x, y }) {
    this.id = id;
    this.x = x + 0.5;
    this.y = y;
    this.sensor = createSensor(world, { x: this.x, y: y + 0.25, halfWidth: 0.4, halfHeight: 0.25 });
    this.pressed = false;
  }

  get collider() { return this.sensor.collider; }

  createView(textures) {
    this.view = new SpriteView(textures, 'props', { frame: 'plate_off', anchor: 'bottom', z: 0.2 });
    this.view.setPosition(this.x, this.y);
    return this.view.mesh;
  }

  syncView() {
    this.view.setFrame(this.pressed ? 'plate_on' : 'plate_off');
  }

  dispose() { this.view?.dispose(); }
}
