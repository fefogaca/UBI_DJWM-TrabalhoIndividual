import * as THREE from 'three';
import { SHEETS, PIXELS_PER_METER, frameIndex } from './sheets.js';

// sprite num plano do three usando os frames da folha
// 16 px = 1 m então a arte nunca deforma
export class SpriteView {
  constructor(textures, sheetName, { frame, anchor = 'center', z = 0, opacity = 1 } = {}) {
    this.layout = SHEETS[sheetName];
    this.sheetName = sheetName;
    const width = this.layout.frameWidth / PIXELS_PER_METER;
    const height = this.layout.frameHeight / PIXELS_PER_METER;
    const geometry = new THREE.PlaneGeometry(width, height);
    if (anchor === 'bottom') geometry.translate(0, height / 2, 0);
    this.material = new THREE.MeshBasicMaterial({
      map: textures[sheetName],
      transparent: true,
      opacity,
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.position.z = z;
    this.width = width;
    this.height = height;
    this.currentFrame = -1;
    this.setFrame(frame ?? this.layout.frames[0]);
  }

  setFrame(name) {
    const index = frameIndex(this.sheetName, name);
    if (index === this.currentFrame) return;
    this.currentFrame = index;
    const count = this.layout.frames.length;
    const u0 = index / count;
    const u1 = (index + 1) / count;
    const uv = this.mesh.geometry.attributes.uv;
    // ordem dos vértices do PlaneGeometry > sup-esq sup-dir inf-esq inf-dir
    uv.setXY(0, u0, 1);
    uv.setXY(1, u1, 1);
    uv.setXY(2, u0, 0);
    uv.setXY(3, u1, 0);
    uv.needsUpdate = true;
  }

  // 1 olhando pra direita e -1 espelhado
  setFacing(facing) {
    this.mesh.scale.x = facing < 0 ? -1 : 1;
  }

  setPosition(x, y) {
    this.mesh.position.x = x;
    this.mesh.position.y = y;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
