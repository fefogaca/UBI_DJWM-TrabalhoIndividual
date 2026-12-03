import * as THREE from 'three';
import { SHEETS, PIXELS_PER_METER, frameIndex } from './sheets.js';

/**
 * Sprite desenhado num plano do Three.js, com frames de uma folha de sprites.
 *
 * Cada sprite tem a sua geometria (as UV mudam com o frame), mas partilha a
 * textura e o material da folha. O tamanho em metros vem do tamanho do frame
 * em pixels (16 px = 1 m), por isso a arte nunca fica deformada.
 */
export class SpriteView {
  /**
   * @param {Record<string, THREE.Texture>} textures texturas por nome de folha
   * @param {string} sheetName
   * @param {{frame?: string, anchor?: 'center'|'bottom', z?: number, opacity?: number}} [options]
   */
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

  /** Mostra um frame (pelo nome). */
  setFrame(name) {
    const index = frameIndex(this.sheetName, name);
    if (index === this.currentFrame) return;
    this.currentFrame = index;
    const count = this.layout.frames.length;
    const u0 = index / count;
    const u1 = (index + 1) / count;
    const uv = this.mesh.geometry.attributes.uv;
    // PlaneGeometry: vértices (0) sup-esq, (1) sup-dir, (2) inf-esq, (3) inf-dir.
    uv.setXY(0, u0, 1);
    uv.setXY(1, u1, 1);
    uv.setXY(2, u0, 0);
    uv.setXY(3, u1, 0);
    uv.needsUpdate = true;
  }

  /** 1 = virado para a direita (orientação da arte), -1 = espelhado. */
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
