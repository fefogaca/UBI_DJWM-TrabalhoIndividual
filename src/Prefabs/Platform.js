import * as THREE from 'three';
import { RAPIER } from '../Scripts/Physics.js';

/**
 * Prefab de bloco estático (chão, parede, plataforma).
 * Posição = centro; halfWidth/halfHeight = meias-medidas em metros.
 */
export class Platform {
  constructor(world, { x, y, halfWidth, halfHeight, color = 0x5b6477 }) {
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y));
    this.collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(halfWidth, halfHeight).setFriction(0.8),
      this.body,
    );

    this.object3D = new THREE.Mesh(
      new THREE.PlaneGeometry(halfWidth * 2, halfHeight * 2),
      new THREE.MeshBasicMaterial({ color }),
    );
    this.object3D.position.set(x, y, 0);
  }

  syncView() {} // estático

  dispose() {
    this.object3D.geometry.dispose();
    this.object3D.material.dispose();
  }
}
