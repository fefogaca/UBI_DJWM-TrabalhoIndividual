import { KinematicMover } from '../Scripts/KinematicMover.js';
import { RAPIER } from '../Scripts/Physics.js';
import { CharacterAnimator } from '../Animation/CharacterAnimator.js';
import { GUARDIAN_CLIPS } from '../Animation/clips.js';
import { SpriteView } from '../Animation/SpriteView.js';

export const GUARDIAN = {
  halfWidth: 0.7,
  halfHeight: 0.8,
  patrolSpeed: 1.5,
  chargeSpeed: 9,
  vision: 12, // alcance da visão (m)
  alertTicks: 45, // aviso antes de investir
  stunTicks: 150, // tempo atordoado depois de bater
  recoverTicks: 40,
  maxCharge: 16, // distância máxima da investida (m)
};

// guardião (inimigo)
// patrulha > alerta > investida > atordoado > patrulha
// vê a íris ou o eco com um raycast pra frente
// caixa e parede seguram a investida
// se passar por uma bobina ligada ele desliga
export class Guardian {
  constructor(world, { x, y, minX, maxX }) {
    this.world = world;
    this.mover = new KinematicMover(world, { x, y, halfWidth: GUARDIAN.halfWidth, halfHeight: GUARDIAN.halfHeight });
    this.minX = minX;
    this.maxX = maxX;
    this.state = 'patrol';
    this.facing = -1;
    this.timer = 0;
    this.chargeStart = 0;
    this.ray = new RAPIER.Ray({ x: 0, y: 0 }, { x: 1, y: 0 });
  }

  get position() { return this.mover.position; }
  get box() { return this.mover.box; }
  get handle() { return this.mover.handle; }

  // patrulhando alertando ou investindo encostar nele tira energia
  get dangerous() {
    return this.state === 'patrol' || this.state === 'alert' || this.state === 'charge';
  }

  // raycast horizontal pra achar alvo na frente
  look(targets) {
    const { x, y } = this.position;
    // na altura da caixa pra caixa tapar a visão
    this.ray.origin = { x: x + this.facing * (GUARDIAN.halfWidth + 0.05), y: y - 0.25 };
    this.ray.dir = { x: this.facing, y: 0 };
    const hit = this.world.castRay(
      this.ray, GUARDIAN.vision, true,
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.mover.collider,
    );
    if (!hit) return null;
    const found = targets.find((t) => t.handle === hit.collider.handle);
    return found ? found.name : null;
  }

  update(dt, { gravity, predicate, targets }) {
    let event = null;
    let speed = 0;
    const { x } = this.position;

    switch (this.state) {
      case 'patrol': {
        if (x <= this.minX) this.facing = 1;
        if (x >= this.maxX) this.facing = -1;
        speed = GUARDIAN.patrolSpeed;
        if (this.look(targets)) {
          this.state = 'alert';
          this.timer = GUARDIAN.alertTicks;
          event = 'guardian:alert';
        }
        break;
      }
      case 'alert':
        this.timer -= 1;
        if (this.timer <= 0) {
          this.state = 'charge';
          this.chargeStart = x;
          event = 'guardian:charge';
        }
        break;
      case 'charge':
        speed = GUARDIAN.chargeSpeed;
        if (Math.abs(x - this.chargeStart) > GUARDIAN.maxCharge) {
          this.state = 'recover';
          this.timer = GUARDIAN.recoverTicks;
        }
        break;
      case 'stunned':
      case 'recover':
        this.timer -= 1;
        if (this.timer <= 0) this.state = 'patrol';
        break;
      default:
        break;
    }

    const velocity = this.mover.velocity;
    velocity.y = Math.max(velocity.y + gravity * dt, -20);
    const desired = this.facing * speed * dt;
    const { dx } = this.mover.move(desired, velocity.y * dt, { predicate });
    if (this.mover.grounded && velocity.y < 0) velocity.y = 0;

    if (this.state === 'charge' && Math.abs(dx) < Math.abs(desired) * 0.5) {
      this.state = 'stunned';
      this.timer = GUARDIAN.stunTicks;
      event = 'guardian:stun';
    } else if (this.state === 'patrol' && desired !== 0 && Math.abs(dx) < Math.abs(desired) * 0.5) {
      this.facing *= -1; // bateu na parede patrulhando então vira
    }
    return event;
  }

  // sobrecarga na bobina e desliga de vez
  shutdown() {
    this.state = 'off';
  }

  createView(textures) {
    this.view = new CharacterAnimator(textures, 'guardian', GUARDIAN_CLIPS, 'patrol', { z: 0.35 });
    this.alertMark = new SpriteView(textures, 'props', { frame: 'light_off', z: 0.6 });
    this.view.mesh.add(this.alertMark.mesh);
    this.alertMark.setPosition(0, 1.4);
    return this.view.mesh;
  }

  syncView(dt) {
    const { x, y } = this.position;
    this.view.sprite.setPosition(x, y + 0.2);
    this.view.update(dt, this.state, this.facing);
    this.alertMark.mesh.visible = this.state === 'alert';
  }

  dispose() {
    this.view?.dispose();
    this.alertMark?.dispose();
  }
}
