import { RAPIER } from './Physics.js';

const CONTROLLER_OFFSET = 0.01; // folga do character controller
const HOVER = 0.003;
const SKIN = 0.004; // recuo extra quando trava na horizontal

// corpo cinemático movido pelo character controller do rapier
// serve pra íris caixas e guardião
// resolve um eixo por vez (primeiro vertical depois horizontal)
// com os dois juntos o pulo encostado na parede travava
export class KinematicMover {
  constructor(world, { x, y, halfWidth, halfHeight }) {
    this.world = world;
    this.halfWidth = halfWidth;
    this.halfHeight = halfHeight;
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y));
    this.collider = world.createCollider(RAPIER.ColliderDesc.cuboid(halfWidth, halfHeight), this.body);
    this.controller = world.createCharacterController(CONTROLLER_OFFSET);
    this.controller.disableSnapToGround();
    this.controller.setNormalNudgeFactor(0.01);
    this.velocity = { x: 0, y: 0 };
    this.grounded = false;
    // quanto mexeu no último passo (pra carregar quem tá em cima)
    this.lastDelta = { x: 0, y: 0 };
  }

  get handle() {
    return this.collider.handle;
  }

  // posição do centro
  get position() {
    return this.body.translation();
  }

  // retângulo atual
  get box() {
    const { x, y } = this.body.translation();
    return { x, y, halfWidth: this.halfWidth, halfHeight: this.halfHeight };
  }

  get bottom() {
    return this.body.translation().y - this.halfHeight;
  }

  // move o corpo nesse passo
  // predicate diz o que é obstáculo e carry é o empurrão da plataforma
  move(desiredX, desiredY, { predicate, carry, skin = true } = {}) {
    const position = this.body.translation();

    this.collider.setTranslation(position);
    const dy = this.axis(0, desiredY, predicate);
    this.grounded = desiredY <= 0 && this.controller.computedGrounded();

    // o horizontal é calculado 3 mm acima senão travava deslizando em cima do elevador
    this.collider.setTranslation({ x: position.x, y: position.y + dy + HOVER });
    let dx = desiredX !== 0 ? this.axis(desiredX, 0, predicate) : 0;
    // travou na horizontal então fica com uma folga maior
    // senão o próximo passo vertical via a parede e cortava o pulo
    if (skin && desiredX !== 0 && Math.abs(dx) < Math.abs(desiredX) - 1e-6) dx -= Math.sign(desiredX) * SKIN;
    // atualiza o collider porque até o world.step() os outros veem a posição velha
    this.collider.setTranslation(position);

    const carryX = carry?.x ?? 0;
    const carryY = carry?.y ?? 0;
    this.body.setNextKinematicTranslation({ x: position.x + dx + carryX, y: position.y + dy + carryY });
    this.lastDelta = { x: dx + carryX, y: dy + carryY };
    return { dx, dy };
  }

  // quanto dá pra andar num eixo só
  axis(dx, dy, predicate) {
    this.controller.computeColliderMovement(
      this.collider,
      { x: dx, y: dy },
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, // sensor não bloqueia
      undefined,
      predicate,
    );
    const movement = this.controller.computedMovement();
    return dx !== 0 ? movement.x : movement.y;
  }

  // teleporta na hora (respawn e repor caixa)
  teleport(x, y) {
    this.body.setTranslation({ x, y }, true);
    this.body.setNextKinematicTranslation({ x, y });
    this.collider.setTranslation({ x, y });
    this.velocity.x = 0;
    this.velocity.y = 0;
    this.lastDelta = { x: 0, y: 0 };
  }

  // body e collider saem junto com o mundo mas o controller não
  dispose() {
    this.world.removeCharacterController(this.controller);
  }
}
