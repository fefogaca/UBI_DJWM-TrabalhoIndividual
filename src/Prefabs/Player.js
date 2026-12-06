import { KinematicMover } from '../Scripts/KinematicMover.js';
import { CharacterAnimator } from '../Animation/CharacterAnimator.js';
import { CHARACTER_CLIPS } from '../Animation/clips.js';

// medidas e ajustes da íris (m e m/s)
export const PLAYER = {
  halfWidth: 0.35,
  halfHeight: 0.6,
  speed: 6,
  pushSpeed: 3, // agarrando caixa anda mais devagar e não pula
  jumpSpeed: 11, // pulo de uns dois metros e meio (11² / 2·25)
  maxFallSpeed: 20,
};

// íris
// o movimento fica no KinematicMover e aqui ficam as regras de andar pular e agarrar
export class Player {
  constructor(world, spawn) {
    this.mover = new KinematicMover(world, { x: spawn.x, y: spawn.y, ...PLAYER });
    this.facing = 1;
    this.state = 'idle';
    // caixa agarrada > { crate side } com side -1 esquerda e 1 direita
    this.grab = null;
    this.hurtTicks = 0;
    this.invulnerableTicks = 0;
    this.justJumped = false;
    this.justLanded = false;
  }

  get position() { return this.mover.position; }
  get box() { return this.mover.box; }
  get handle() { return this.mover.handle; }
  get collider() { return this.mover.collider; }
  get grounded() { return this.mover.grounded; }
  get bottom() { return this.mover.bottom; }

  // um passo fixo e roda antes do world.step()
  fixedUpdate(dt, input, context) {
    const velocity = this.mover.velocity;
    const wasGrounded = this.mover.grounded;
    const frozen = this.hurtTicks > 0;
    const moveX = frozen ? 0 : input.moveX;
    const grabbing = Boolean(this.grab);

    velocity.x = moveX * (grabbing ? PLAYER.pushSpeed : PLAYER.speed);
    if (moveX !== 0 && !grabbing) this.facing = Math.sign(moveX);

    // só pula se tava no chão no passo anterior e nunca agarrando caixa
    this.justJumped = false;
    if (!frozen && input.jump && wasGrounded && !grabbing) {
      velocity.y = PLAYER.jumpSpeed;
      this.justJumped = true;
    }
    velocity.y = Math.max(velocity.y + context.gravity * dt, -PLAYER.maxFallSpeed);

    const desiredX = context.forcedDx ?? velocity.x * dt;
    const desiredY = velocity.y * dt;
    const { dx, dy } = this.mover.move(desiredX, desiredY, { ...context, skin: context.forcedDx === undefined });

    if (this.mover.grounded && velocity.y < 0) velocity.y = 0;
    // subindo mas bateu no teto então começa a cair
    if (velocity.y > 0 && dy < desiredY - 1e-4) velocity.y = 0;

    this.justLanded = !wasGrounded && this.mover.grounded;
    this.state = this.computeState(dx, desiredX);
    this.tickTimers();
    return { dx, dy };
  }

  // conta o tempo do dano e da piscada (voando também senão sumia)
  tickTimers() {
    if (this.hurtTicks > 0) this.hurtTicks -= 1;
    if (this.invulnerableTicks > 0) this.invulnerableTicks -= 1;
  }

  computeState(dx, desiredX) {
    if (this.hurtTicks > 0) return 'hurt';
    if (this.grab) return Math.abs(dx) > 1e-3 ? 'push' : 'grab';
    if (!this.mover.grounded) return this.mover.velocity.y > 0 ? 'jump' : 'fall';
    const moving = desiredX !== 0 && Math.abs(dx) > Math.abs(desiredX) * 0.5;
    return moving ? 'run' : 'idle';
  }

  teleport(x, y) {
    this.mover.teleport(x, y);
    this.grab = null;
  }

  createView(textures) {
    this.view = new CharacterAnimator(textures, 'iris', CHARACTER_CLIPS, 'idle', { z: 0.5 });
    return this.view.mesh;
  }

  // render > posição clip e piscada na invencibilidade
  syncView(dt) {
    const { x, y } = this.position;
    // o frame é maior que o collider então alinha pelos pés
    this.view.sprite.setPosition(x, y + 0.15);
    this.view.update(dt, this.state, this.grab ? this.grab.side : this.facing);
    this.view.mesh.visible = this.invulnerableTicks === 0 || Math.floor(this.invulnerableTicks / 4) % 2 === 0;
  }

  dispose() {
    this.view?.dispose();
  }
}
