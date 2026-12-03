import { KinematicMover } from '../Scripts/KinematicMover.js';
import { SpriteView } from '../Animation/SpriteView.js';

export const CRATE_HALF = 0.45;

/**
 * Prefab de caixa de carga. Cai com a gravidade, aguenta-se em cima de outras
 * caixas e do chão eletrificado, prime placas e serve de degrau. Só se move
 * quando Íris a agarra (empurrar ou puxar).
 */
export class Crate {
  constructor(world, spawn) {
    this.spawn = { ...spawn };
    this.mover = new KinematicMover(world, { x: spawn.x, y: spawn.y, halfWidth: CRATE_HALF, halfHeight: CRATE_HALF });
  }

  get position() { return this.mover.position; }
  get box() { return this.mover.box; }
  get handle() { return this.mover.handle; }
  get collider() { return this.mover.collider; }
  get grounded() { return this.mover.grounded; }
  get bottom() { return this.mover.bottom; }
  get top() { return this.mover.position.y + CRATE_HALF; }

  /**
   * @param {number} dt
   * @param {{gravity: number, dx?: number, predicate?: Function, carry?: {x:number,y:number}}} context
   */
  fixedUpdate(dt, { gravity, dx = 0, predicate, carry }) {
    const velocity = this.mover.velocity;
    velocity.y = Math.max(velocity.y + gravity * dt, -20);
    const result = this.mover.move(dx, velocity.y * dt, { predicate, carry });
    if (this.mover.grounded && velocity.y < 0) velocity.y = 0;
    return result;
  }

  respawn() {
    this.mover.teleport(this.spawn.x, this.spawn.y);
  }

  createView(textures) {
    this.view = new SpriteView(textures, 'props', { frame: 'crate', z: 0.3 });
    return this.view.mesh;
  }

  syncView() {
    const { x, y } = this.position;
    this.view.setPosition(x, y + 0.03);
  }

  /** Liberta a vista; o controlador é libertado com a simulação. */
  dispose() {
    this.view?.dispose();
  }
}
