import * as THREE from 'three';

// fundo da fábrica em duas camadas com paralaxe
// cores escuras de propósito pra não confundir com plataforma
// background top xuxa
export class Background {
  constructor(width, height) {
    this.width = width;
    this.height = height;
  }

  createView(textures) {
    const far = textures.backFar.clone();
    far.wrapS = THREE.RepeatWrapping;
    far.needsUpdate = true;
    const wall = textures.backWall.clone();
    wall.wrapS = THREE.RepeatWrapping;
    wall.wrapT = THREE.RepeatWrapping;
    wall.needsUpdate = true;
    this.textures = [far, wall];

    // camada de longe segue a câmera devagar
    this.farMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(48, 24),
      new THREE.MeshBasicMaterial({ map: far, color: 0x8c95a8 }),
    );
    far.repeat.set(48 / 16, 1);
    this.farMesh.position.z = -5;

    // parede de painéis cobrindo a fase toda
    const margin = 12;
    this.wallMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(this.width + margin * 2, this.height + margin * 2),
      new THREE.MeshBasicMaterial({ map: wall, color: 0x9aa3b8, transparent: true, opacity: 0.55 }),
    );
    wall.repeat.set((this.width + margin * 2) / 4, (this.height + margin * 2) / 4);
    this.wallMesh.position.set(this.width / 2, this.height / 2, -4);

    const root = new THREE.Group();
    root.add(this.farMesh, this.wallMesh);
    return root;
  }

  // a camada de longe anda a 15% da câmera
  follow(camera) {
    this.farMesh.position.x = camera.position.x;
    this.farMesh.position.y = camera.position.y;
    this.farMesh.material.map.offset.x = (camera.position.x * 0.15) / 16;
  }

  dispose() {
    this.textures?.forEach((t) => t.dispose());
    this.farMesh?.geometry.dispose();
    this.farMesh?.material.dispose();
    this.wallMesh?.geometry.dispose();
    this.wallMesh?.material.dispose();
  }
}
