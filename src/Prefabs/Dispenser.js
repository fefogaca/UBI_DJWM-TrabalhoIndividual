import { createSensor } from '../Scripts/Physics.js';
import { SpriteView } from '../Animation/SpriteView.js';

/**
 * Prefab do repositor de caixas: com E, devolve a caixa associada ao seu ponto
 * de partida. Evita bloqueios quando uma caixa fica num sítio inacessível.
 */
export class Dispenser {
  constructor(world, { x, y }) {
    this.x = x + 0.5;
    this.y = y;
    this.sensor = createSensor(world, { x: this.x, y: y + 0.75, halfWidth: 0.9, halfHeight: 0.75 });
    this.crate = null;
  }

  get collider() { return this.sensor.collider; }

  createView(textures) {
    this.view = new SpriteView(textures, 'props', { frame: 'dispenser', anchor: 'bottom', z: -0.2 });
    this.view.setPosition(this.x, this.y);
    return this.view.mesh;
  }

  syncView() {}

  dispose() { this.view?.dispose(); }
}
