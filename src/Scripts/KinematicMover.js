import { RAPIER } from './Physics.js';

const CONTROLLER_OFFSET = 0.01; // folga do character controller contra superfícies
const HOVER = 0.003;
const SKIN = 0.004; // recuo extra quando o movimento horizontal fica bloqueado

/**
 * Corpo cinemático movido pelo KinematicCharacterController do Rapier.
 * Usado por Íris, pelas caixas e pelo guardião.
 *
 * O movimento é resolvido um eixo de cada vez: primeiro na vertical e depois na
 * horizontal, a partir da posição já deslocada. Com os dois eixos juntos, o
 * controlador cortava a subida ao saltar encostado a uma parede (tratava-a como
 * rampa demasiado íngreme) e perdia passos de corrida no chão plano. A afinação
 * (sem snap-to-ground, nudge 0,01) foi medida nos testes de física.
 */
export class KinematicMover {
  /**
   * @param {RAPIER.World} world
   * @param {{x: number, y: number, halfWidth: number, halfHeight: number}} shape centro e meias-medidas
   */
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
    /** Deslocamento total aplicado no último passo (usado para transportar quem está por cima). */
    this.lastDelta = { x: 0, y: 0 };
  }

  get handle() {
    return this.collider.handle;
  }

  /** Posição atual (centro). */
  get position() {
    return this.body.translation();
  }

  /** Retângulo atual (centro e meias-medidas). */
  get box() {
    const { x, y } = this.body.translation();
    return { x, y, halfWidth: this.halfWidth, halfHeight: this.halfHeight };
  }

  get bottom() {
    return this.body.translation().y - this.halfHeight;
  }

  /**
   * Move o corpo neste passo.
   * @param {number} desiredX deslocamento horizontal pretendido (m)
   * @param {number} desiredY deslocamento vertical pretendido (m)
   * @param {{predicate?: (c: RAPIER.Collider) => boolean, carry?: {x:number,y:number}}} [options]
   *   predicate: colliders que contam como obstáculo; carry: transporte por plataforma;
   *   skin: recuar a folga quando bloqueado (desligado ao acompanhar uma caixa empurrada).
   * @returns {{dx: number, dy: number}}
   */
  move(desiredX, desiredY, { predicate, carry, skin = true } = {}) {
    const position = this.body.translation();

    this.collider.setTranslation(position);
    const dy = this.axis(0, desiredY, predicate);
    this.grounded = desiredY <= 0 && this.controller.computedGrounded();

    // O passo horizontal é calculado 3 mm acima: assente exatamente no offset de
    // um corpo cinemático (elevador), o controlador ficava preso ao deslizar.
    this.collider.setTranslation({ x: position.x, y: position.y + dy + HOVER });
    let dx = desiredX !== 0 ? this.axis(desiredX, 0, predicate) : 0;
    // Bloqueado na horizontal: fica a uma folga um pouco maior do que o offset do
    // controlador. Encostado exatamente ao offset, o passo vertical seguinte via
    // a parede como contacto e cortava a subida (ou empurrava para cima).
    if (skin && desiredX !== 0 && Math.abs(dx) < Math.abs(desiredX) - 1e-6) dx -= Math.sign(desiredX) * SKIN;
    // Repõe o collider: até ao world.step() todos os outros veem a posição antiga.
    this.collider.setTranslation(position);

    const carryX = carry?.x ?? 0;
    const carryY = carry?.y ?? 0;
    this.body.setNextKinematicTranslation({ x: position.x + dx + carryX, y: position.y + dy + carryY });
    this.lastDelta = { x: dx + carryX, y: dy + carryY };
    return { dx, dy };
  }

  /** Quanto do deslocamento num só eixo é possível a partir da posição atual do collider. */
  axis(dx, dy, predicate) {
    this.controller.computeColliderMovement(
      this.collider,
      { x: dx, y: dy },
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, // sensores não bloqueiam o movimento
      undefined,
      predicate,
    );
    const movement = this.controller.computedMovement();
    return dx !== 0 ? movement.x : movement.y;
  }

  /** Reposiciona instantaneamente (respawn, reposição de caixas). */
  teleport(x, y) {
    this.body.setTranslation({ x, y }, true);
    this.body.setNextKinematicTranslation({ x, y });
    this.collider.setTranslation({ x, y });
    this.velocity.x = 0;
    this.velocity.y = 0;
    this.lastDelta = { x: 0, y: 0 };
  }

  /** O body e o collider são libertados com o mundo; o controlador não. */
  dispose() {
    this.world.removeCharacterController(this.controller);
  }
}
