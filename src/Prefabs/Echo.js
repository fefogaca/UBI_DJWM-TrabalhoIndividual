import { RAPIER } from '../Scripts/Physics.js';
import { EchoPlayback } from '../Scripts/EchoRecorder.js';
import { CharacterAnimator } from '../Animation/CharacterAnimator.js';
import { CHARACTER_CLIPS } from '../Animation/clips.js';
import { PLAYER } from './Player.js';

/**
 * Prefab do Eco: repete, tick a tick, as posições e estados gravados de Íris.
 * No fim fica parado na última posição. Não colide com ninguém (é um eco), mas
 * o seu collider prime placas e pode ser visto e atingido pelo guardião.
 * Quando termina em cima de uma placa faz o seu gesto próprio ("hold").
 */
export class Echo {
  constructor(world, frames) {
    this.world = world;
    this.playback = new EchoPlayback(frames);
    const first = this.playback.current;
    this.body = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(first.x, first.y),
    );
    this.collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(PLAYER.halfWidth, PLAYER.halfHeight),
      this.body,
    );
    this.state = first.state;
    this.facing = first.facing;
    this.onPlate = false;
  }

  get handle() { return this.collider.handle; }
  get position() { return this.body.translation(); }
  get box() {
    const { x, y } = this.body.translation();
    return { x, y, halfWidth: PLAYER.halfWidth, halfHeight: PLAYER.halfHeight };
  }

  update() {
    const frame = this.playback.advance();
    // Se o Eco esteve parado muito tempo, o Rapier adormece o corpo e o
    // collider deixa de o seguir. Acordamo-lo sempre, por precaução.
    this.body.wakeUp();
    this.body.setNextKinematicTranslation({ x: frame.x, y: frame.y });
    this.facing = frame.facing;
    if (this.playback.finished) this.state = this.onPlate ? 'hold' : 'idle';
    else this.state = frame.state === 'hurt' ? 'idle' : frame.state;
  }

  createView(textures) {
    this.view = new CharacterAnimator(textures, 'echo', CHARACTER_CLIPS, 'idle', { z: 0.4, opacity: 0.85 });
    return this.view.mesh;
  }

  syncView(dt) {
    const { x, y } = this.position;
    this.view.sprite.setPosition(x, y + 0.15);
    this.view.update(dt, this.state, this.facing);
  }

  /** Remove o Eco do mundo (nova gravação ou atingido pelo guardião). */
  dispose() {
    this.world.removeRigidBody(this.body);
    this.view?.dispose();
    this.view?.mesh.removeFromParent();
  }
}
