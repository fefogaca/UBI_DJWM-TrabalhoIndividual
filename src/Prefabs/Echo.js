import { RAPIER } from '../Scripts/Physics.js';
import { EchoPlayback } from '../Scripts/EchoRecorder.js';
import { CharacterAnimator } from '../Animation/CharacterAnimator.js';
import { CHARACTER_CLIPS } from '../Animation/clips.js';
import { PLAYER } from './Player.js';

// eco > repete tick a tick o que a íris gravou
// não colide com nada mas aperta placa e o guardião enxerga
// se acabar numa placa faz o gesto de segurar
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
    // o rapier adormece corpo parado e o collider para de seguir
    // então acorda sempre por garantia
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

  // tira o eco do mundo
  dispose() {
    this.world.removeRigidBody(this.body);
    this.view?.dispose();
    this.view?.mesh.removeFromParent();
  }
}
