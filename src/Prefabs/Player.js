import * as THREE from 'three';
import { RAPIER } from '../Scripts/Physics.js';

// tamanho do collider da íris (metade em metros)
export const PLAYER_HALF_WIDTH = 0.35;
export const PLAYER_HALF_HEIGHT = 0.6;

const MOVE_SPEED = 6; // m/s
const JUMP_SPEED = 11; // pulo de uns dois metros e meio
const MAX_FALL_SPEED = 20; // m/s
const CONTROLLER_OFFSET = 0.01; // folga do character controller

// íris (ainda com arte provisória)
// corpo cinemático com o character controller do rapier
export class Player {
  constructor(world, spawn) {
    this.world = world;
    this.body = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn.x, spawn.y),
    );
    this.collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(PLAYER_HALF_WIDTH, PLAYER_HALF_HEIGHT),
      this.body,
    );

    this.controller = world.createCharacterController(CONTROLLER_OFFSET);
    // afinação testada na corrida
    // sem snap-to-ground porque às vezes perdia passo
    this.controller.disableSnapToGround();
    this.controller.setNormalNudgeFactor(0.01);
    this.controller.setApplyImpulsesToDynamicBodies(true); // empurra caixa

    this.velocity = { x: 0, y: 0 };
    this.grounded = false;
    this.facing = 1;
    // estados > idle run jump fall
    this.state = 'fall';

    // só o contêiner e a cena põe o sprite dentro
    this.object3D = new THREE.Group();
    this.syncView();
  }

  // um passo fixo e roda antes do world.step()
  fixedUpdate(dt, input) {
    this.velocity.x = input.moveX * MOVE_SPEED;
    if (input.moveX !== 0) this.facing = Math.sign(input.moveX);

    // só pula se tava no chão no passo anterior
    if (input.jump && this.grounded) {
      this.velocity.y = JUMP_SPEED;
    }

    this.velocity.y = Math.max(this.velocity.y + this.world.gravity.y * dt, -MAX_FALL_SPEED);

    const desired = { x: this.velocity.x * dt, y: this.velocity.y * dt };
    const position = this.body.translation();

    // resolve um eixo por vez (vertical depois horizontal)
    // com os dois juntos o pulo encostado na parede travava
    this.collider.setTranslation(position);
    const dy = this.moveAxis(0, desired.y);
    // subindo não conta como chão mesmo raspando na quina
    // senão dava pulo duplo
    this.grounded = desired.y <= 0 && this.controller.computedGrounded();

    this.collider.setTranslation({ x: position.x, y: position.y + dy });
    const dx = desired.x !== 0 ? this.moveAxis(desired.x, 0) : 0;

    // no chão zera a queda
    if (this.grounded && this.velocity.y < 0) this.velocity.y = 0;
    // subindo mas bateu no teto então começa a cair
    if (this.velocity.y > 0 && dy < desired.y - 1e-4) this.velocity.y = 0;

    // o collider volta a seguir o corpo no próximo world.step()
    this.body.setNextKinematicTranslation({ x: position.x + dx, y: position.y + dy });

    this.state = this.computeState(dx, desired.x);
  }

  // quanto dá pra andar num eixo só
  moveAxis(dx, dy) {
    this.controller.computeColliderMovement(
      this.collider,
      { x: dx, y: dy },
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, // sensor não bloqueia
    );
    const movement = this.controller.computedMovement();
    return dx !== 0 ? movement.x : movement.y;
  }

  // estado da animação e encostada na parede conta como parada
  computeState(dx, desiredX) {
    if (!this.grounded) return this.velocity.y > 0 ? 'jump' : 'fall';
    const moving = desiredX !== 0 && Math.abs(dx) > Math.abs(desiredX) * 0.5;
    return moving ? 'run' : 'idle';
  }

  // posição do centro
  get position() {
    return this.body.translation();
  }

  // teleporta na hora (respawn e testes)
  teleport(x, y) {
    this.body.setTranslation({ x, y }, true);
    this.velocity.x = 0;
    this.velocity.y = 0;
  }

  syncView() {
    const { x, y } = this.body.translation();
    this.object3D.position.set(x, y, 0);
  }

  // body e collider saem junto com o mundo mas o controller não
  dispose() {
    this.world.removeCharacterController(this.controller);
  }
}
