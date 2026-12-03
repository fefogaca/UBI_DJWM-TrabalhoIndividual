import * as THREE from 'three';
import { RAPIER } from '../Scripts/Physics.js';

/** Dimensões do collider de Íris (meias-medidas, em metros). */
export const PLAYER_HALF_WIDTH = 0.35;
export const PLAYER_HALF_HEIGHT = 0.6;

const MOVE_SPEED = 6; // m/s
const JUMP_SPEED = 11; // m/s → altura de salto ≈ 11² / (2·25) ≈ 2,4 m
const MAX_FALL_SPEED = 20; // m/s
const CONTROLLER_OFFSET = 0.01; // folga do character controller contra superfícies

/**
 * Prefab da personagem jogável (Íris, ainda com arte provisória).
 *
 * Corpo cinemático movido pelo KinematicCharacterController do Rapier: o controlador
 * resolve colisões com o cenário e deteta o apoio no chão; a velocidade vertical
 * usa a gravidade do mundo Rapier, integrada aqui a cada passo fixo.
 */
export class Player {
  /**
   * @param {RAPIER.World} world
   * @param {{x: number, y: number}} spawn centro do collider
   */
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
    // Afinação medida nos testes (corrida em chão plano): com snap-to-ground ativo
    // ou com o nudge por omissão (1e-4), o controlador perdia ocasionalmente um
    // passo inteiro de movimento horizontal. A gravidade já mantém Íris no chão.
    this.controller.disableSnapToGround();
    this.controller.setNormalNudgeFactor(0.01);
    this.controller.setApplyImpulsesToDynamicBodies(true); // empurra caixas

    this.velocity = { x: 0, y: 0 };
    this.grounded = false;
    this.facing = 1;
    /** Estado de animação: 'idle' | 'run' | 'jump' | 'fall'. */
    this.state = 'fall';

    // Contentor visual; a cena acrescenta-lhe o sprite (Animation/PlayerSprite).
    this.object3D = new THREE.Group();
    this.syncView();
  }

  /**
   * Avança um passo fixo. Deve ser chamado antes de `world.step()`.
   * @param {number} dt
   * @param {{moveX: number, jump: boolean}} input
   */
  fixedUpdate(dt, input) {
    this.velocity.x = input.moveX * MOVE_SPEED;
    if (input.moveX !== 0) this.facing = Math.sign(input.moveX);

    // Regra: só se salta com apoio (chão, plataforma ou caixa) no passo anterior.
    if (input.jump && this.grounded) {
      this.velocity.y = JUMP_SPEED;
    }

    this.velocity.y = Math.max(this.velocity.y + this.world.gravity.y * dt, -MAX_FALL_SPEED);

    const desired = { x: this.velocity.x * dt, y: this.velocity.y * dt };
    const position = this.body.translation();

    // Movimento resolvido um eixo de cada vez, primeiro na vertical e depois na
    // horizontal, a partir da posição já deslocada. Com os dois eixos juntos, o
    // controlador do Rapier (a) cortava a subida ao saltar encostada a uma parede,
    // porque a tratava como rampa demasiado íngreme, e (b) perdia passos de corrida
    // no chão plano. Os testes de física cobrem os dois casos e a ausência de
    // penetração nas esquinas.
    this.collider.setTranslation(position);
    const dy = this.moveAxis(0, desired.y);
    // A subir não há apoio, mesmo a raspar a esquina de um bloco (evita um
    // "salto duplo" na esquina e a oscilação jump/idle da animação).
    this.grounded = desired.y <= 0 && this.controller.computedGrounded();

    this.collider.setTranslation({ x: position.x, y: position.y + dy });
    const dx = desired.x !== 0 ? this.moveAxis(desired.x, 0) : 0;

    // Apoiado: anula a velocidade de queda acumulada.
    if (this.grounded && this.velocity.y < 0) this.velocity.y = 0;
    // A subir mas bloqueado (teto ou plataforma por cima): começa a cair.
    if (this.velocity.y > 0 && dy < desired.y - 1e-4) this.velocity.y = 0;

    // O collider volta a seguir o corpo no próximo world.step().
    this.body.setNextKinematicTranslation({ x: position.x + dx, y: position.y + dy });

    this.state = this.computeState(dx, desired.x);
  }

  /**
   * Pede ao character controller quanto do deslocamento é possível a partir da
   * posição atual do collider; devolve a componente pedida (x ou y).
   */
  moveAxis(dx, dy) {
    this.controller.computeColliderMovement(
      this.collider,
      { x: dx, y: dy },
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, // sensores não bloqueiam o movimento
    );
    const movement = this.controller.computedMovement();
    return dx !== 0 ? movement.x : movement.y;
  }

  /** Estado de animação; encostada a uma parede com a tecla premida conta como parada. */
  computeState(dx, desiredX) {
    if (!this.grounded) return this.velocity.y > 0 ? 'jump' : 'fall';
    const moving = desiredX !== 0 && Math.abs(dx) > Math.abs(desiredX) * 0.5;
    return moving ? 'run' : 'idle';
  }

  /** Posição atual do centro do collider. */
  get position() {
    return this.body.translation();
  }

  /** Reposiciona instantaneamente (respawn, testes). */
  teleport(x, y) {
    this.body.setTranslation({ x, y }, true);
    this.velocity.x = 0;
    this.velocity.y = 0;
  }

  syncView() {
    const { x, y } = this.body.translation();
    this.object3D.position.set(x, y, 0);
  }

  /** O body e o collider são libertados com o mundo; o controlador não. */
  dispose() {
    this.world.removeCharacterController(this.controller);
  }
}
