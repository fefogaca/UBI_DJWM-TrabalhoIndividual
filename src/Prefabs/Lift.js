import * as THREE from 'three';
import { RAPIER, boxesOverlap } from '../Scripts/Physics.js';
import { SpriteView } from '../Animation/SpriteView.js';

/**
 * Prefab de elevador/plataforma móvel (corpo cinemático).
 * - modo "signal": vai para o fim do percurso enquanto as placas estão premidas
 *   e volta ao início quando deixam de estar;
 * - modo "cycle": vai e vem sozinho, com uma pausa em cada ponta.
 * Quem está por cima é transportado (ver LevelSimulation.carryFor).
 */
export class Lift {
  constructor(world, { x, y, width = 3, dx = 0, dy = 4, speed = 2.5, mode = 'signal', requires = [], pause = 1, offsetY = 0, startAt = 0 }) {
    this.width = width;
    this.halfWidth = width / 2;
    this.halfHeight = 0.25;
    // offsetY = -0,5 deixa o topo rente ao chão (elevador embutido num fosso).
    this.start = { x: x + width / 2, y: y + 0.25 + offsetY };
    this.end = { x: this.start.x + dx, y: this.start.y + dy };
    this.length = Math.hypot(dx, dy);
    this.speed = speed;
    this.mode = mode;
    this.requires = requires;
    this.pause = pause;
    // startAt = 1 começa no fim do percurso (para desencontrar plataformas).
    this.progress = startAt; // 0 = início, 1 = fim
    this.direction = startAt >= 1 ? -1 : 1;
    this.wait = 0;
    this.delta = { x: 0, y: 0 };
    this.position = {
      x: this.start.x + (this.end.x - this.start.x) * this.progress,
      y: this.start.y + (this.end.y - this.start.y) * this.progress,
    };
    this.body = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(this.position.x, this.position.y),
    );
    this.collider = world.createCollider(RAPIER.ColliderDesc.cuboid(this.halfWidth, this.halfHeight), this.body);
  }

  get top() { return this.position.y + this.halfHeight; }

  get box() {
    return { x: this.position.x, y: this.position.y, halfWidth: this.halfWidth, halfHeight: this.halfHeight };
  }

  /**
   * Calcula a nova posição; `delta` guarda o deslocamento deste passo.
   * Se o novo lugar esmagar alguém que está por baixo ou ao lado (não em cima),
   * o elevador fica parado neste passo.
   */
  update(dt, powered, blockers = []) {
    const stepProgress = this.length > 0 ? (this.speed * dt) / this.length : 1;
    let target;
    if (this.mode === 'cycle') {
      if (this.wait > 0) {
        this.wait -= dt;
        target = this.progress;
      } else {
        target = this.progress + this.direction * stepProgress;
        if (target >= 1 || target <= 0) {
          target = Math.min(1, Math.max(0, target));
          this.direction *= -1;
          this.wait = this.pause;
        }
      }
    } else {
      const goal = powered ? 1 : 0;
      target = this.progress + Math.max(-stepProgress, Math.min(stepProgress, goal - this.progress));
    }
    const previous = { ...this.position };
    const next = {
      x: this.start.x + (this.end.x - this.start.x) * target,
      y: this.start.y + (this.end.y - this.start.y) * target,
    };
    const nextBox = { ...next, halfWidth: this.halfWidth, halfHeight: this.halfHeight };
    const crushes = blockers.some((b) => {
      const box = b.box;
      const standingOnTop = box.y - box.halfHeight >= previous.y + this.halfHeight - 0.1;
      return !standingOnTop && boxesOverlap(nextBox, box, -0.02);
    });
    if (crushes) {
      if (this.mode === 'cycle' && this.wait > 0) this.wait += dt; // não conta a pausa
      this.delta = { x: 0, y: 0 };
      this.body.setNextKinematicTranslation(this.position);
      return;
    }
    this.progress = target;
    this.position = next;
    this.delta = { x: this.position.x - previous.x, y: this.position.y - previous.y };
    this.body.setNextKinematicTranslation(this.position);
  }

  createView(textures) {
    this.group = new THREE.Group();
    this.segments = [];
    for (let i = 0; i < this.width; i += 1) {
      const segment = new SpriteView(textures, 'props', { frame: 'lift', z: 0.1 });
      // A arte ocupa as 8 linhas de cima do tile: alinha o topo com o collider.
      segment.setPosition(i - this.halfWidth + 0.5, this.halfHeight - 0.5);
      this.segments.push(segment);
      this.group.add(segment.mesh);
    }
    // Calha do percurso, desenhada atrás.
    const railLength = this.length + 0.5;
    const rail = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, railLength),
      new THREE.MeshBasicMaterial({ color: 0x2c3446 }),
    );
    const angle = Math.atan2(this.end.y - this.start.y, this.end.x - this.start.x) - Math.PI / 2;
    rail.rotation.z = angle;
    rail.position.set((this.start.x + this.end.x) / 2, (this.start.y + this.end.y) / 2, -0.6);
    this.rail = rail;
    const root = new THREE.Group();
    root.add(rail, this.group);
    return root;
  }

  syncView() {
    this.group.position.set(this.position.x, this.position.y, 0);
  }

  dispose() {
    this.segments?.forEach((s) => s.dispose());
    if (this.rail) {
      this.rail.geometry.dispose();
      this.rail.material.dispose();
    }
  }
}
