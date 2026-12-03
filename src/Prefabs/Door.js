import * as THREE from 'three';
import { RAPIER, boxesOverlap } from '../Scripts/Physics.js';
import { SpriteView } from '../Animation/SpriteView.js';

const DOOR_SPEED = 5; // m/s

/**
 * Prefab de porta de correr (corpo cinemático). Abre para cima quando as placas
 * de que depende estão premidas e fecha quando deixam de estar, exceto se houver
 * alguém por baixo (nunca esmaga nem prende a personagem).
 * A luz por cima indica o estado: vermelha fechada, verde aberta.
 */
export class Door {
  constructor(world, { x, y, height = 3, requires = [] }) {
    this.requires = requires;
    this.height = height;
    this.closedY = y + height / 2;
    this.openY = this.closedY + height - 0.2;
    this.x = x + 0.5;
    this.currentY = this.closedY;
    this.body = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(this.x, this.closedY),
    );
    this.collider = world.createCollider(RAPIER.ColliderDesc.cuboid(0.45, height / 2), this.body);
    this.open = false;
    this.wantsOpen = false;
  }

  get box() {
    return { x: this.x, y: this.currentY, halfWidth: 0.45, halfHeight: this.height / 2 };
  }

  /** @param {boolean} powered @param {Array<{box: object}>} blockers corpos que impedem o fecho */
  update(dt, powered, blockers) {
    this.wantsOpen = powered;
    let target = powered ? this.openY : this.closedY;
    if (!powered && this.currentY > this.closedY) {
      const closedBox = { x: this.x, y: this.closedY, halfWidth: 0.45, halfHeight: this.height / 2 };
      if (blockers.some((b) => boxesOverlap(closedBox, b.box, -0.02))) target = this.currentY;
    }
    const step = DOOR_SPEED * dt;
    const delta = Math.max(-step, Math.min(step, target - this.currentY));
    this.currentY += delta;
    this.body.setNextKinematicTranslation({ x: this.x, y: this.currentY });
    const wasOpen = this.open;
    this.open = this.currentY > this.closedY + this.height * 0.85;
    return wasOpen !== this.open ? (this.open ? 'door:open' : 'door:close') : null;
  }

  createView(textures) {
    this.group = new THREE.Group();
    this.segments = [];
    for (let i = 0; i < this.height; i += 1) {
      const segment = new SpriteView(textures, 'props', { frame: 'door', z: -0.3 });
      segment.setPosition(0, i - this.height / 2 + 0.5);
      this.segments.push(segment);
      this.group.add(segment.mesh);
    }
    // Luz fixa na moldura, por cima da porta fechada.
    this.light = new SpriteView(textures, 'props', { frame: 'light_off', z: 0.1 });
    this.light.setPosition(this.x, this.closedY + this.height / 2 + 0.5);
    const root = new THREE.Group();
    root.add(this.group, this.light.mesh);
    return root;
  }

  syncView() {
    this.group.position.set(this.x, this.currentY, 0);
    this.light.setFrame(this.wantsOpen ? 'light_on' : 'light_off');
  }

  dispose() {
    this.segments?.forEach((s) => s.dispose());
    this.light?.dispose();
  }
}
