import * as THREE from 'three';
import { RAPIER } from '../Scripts/Physics.js';

// caixa dinâmica que cai com a gravidade do rapier
// dá pra empurrar e subir em cima
export class Crate {
  constructor(world, { x, y, halfSize = 0.4 }) {
    this.body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y).setLinearDamping(0.5),
    );
    this.collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(halfSize, halfSize).setDensity(2).setFriction(0.9),
      this.body,
    );

    this.object3D = new THREE.Mesh(
      new THREE.PlaneGeometry(halfSize * 2, halfSize * 2),
      new THREE.MeshBasicMaterial({ color: 0xb07a3c }),
    );
    this.syncView();
  }

  syncView() {
    const { x, y } = this.body.translation();
    this.object3D.position.set(x, y, 0.1);
    this.object3D.rotation.z = this.body.rotation();
  }

  dispose() {
    this.object3D.geometry.dispose();
    this.object3D.material.dispose();
  }
}
