import * as THREE from 'three';

const OFF = new THREE.Color(0x3a4256);
const ON = new THREE.Color(0x5df28a);

/**
 * Prefab de cabo: liga visualmente uma placa ao que ela alimenta. Acende quando
 * o sinal está ativo, para que a relação causa-efeito fique à vista.
 */
export class Wire {
  constructor({ points, requires = [] }) {
    this.points = points.map(([x, y]) => ({ x: x + 0.5, y: y + 0.5 }));
    this.requires = requires;
    this.powered = false;
  }

  createView() {
    this.material = new THREE.MeshBasicMaterial({ color: OFF.clone() });
    this.group = new THREE.Group();
    this.geometries = [];
    for (let i = 0; i < this.points.length - 1; i += 1) {
      const a = this.points[i];
      const b = this.points[i + 1];
      const length = Math.hypot(b.x - a.x, b.y - a.y) + 0.12;
      const geometry = new THREE.PlaneGeometry(length, 0.12);
      const mesh = new THREE.Mesh(geometry, this.material);
      mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, -0.7);
      mesh.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      this.group.add(mesh);
      this.geometries.push(geometry);
    }
    return this.group;
  }

  syncView() {
    this.material.color.copy(this.powered ? ON : OFF);
  }

  dispose() {
    this.geometries?.forEach((g) => g.dispose());
    this.material?.dispose();
  }
}
