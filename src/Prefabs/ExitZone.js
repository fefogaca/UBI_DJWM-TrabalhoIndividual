import * as THREE from 'three';
import { RAPIER, asSensor } from '../Scripts/Physics.js';

const COLOR_IDLE = 0x3d7bd9;
const COLOR_REACHED = 0x4fd16a;

/**
 * Prefab da zona de saída: sensor fixo que não bloqueia o movimento, mas gera
 * um evento quando a personagem entra. A resposta visível é a mudança de cor.
 */
export class ExitZone {
  constructor(world, { x, y, halfWidth, halfHeight }) {
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y));
    this.collider = world.createCollider(
      asSensor(RAPIER.ColliderDesc.cuboid(halfWidth, halfHeight)),
      this.body,
    );
    this.reached = false;

    this.object3D = new THREE.Mesh(
      new THREE.PlaneGeometry(halfWidth * 2, halfHeight * 2),
      new THREE.MeshBasicMaterial({ color: COLOR_IDLE, transparent: true, opacity: 0.55 }),
    );
    this.object3D.position.set(x, y, -0.1);
  }

  /** Marca a saída como alcançada; devolve true só na primeira vez. */
  markReached() {
    if (this.reached) return false;
    this.reached = true;
    this.object3D.material.color.setHex(COLOR_REACHED);
    this.object3D.material.opacity = 0.85;
    return true;
  }

  syncView() {}

  dispose() {
    this.object3D.geometry.dispose();
    this.object3D.material.dispose();
  }
}
