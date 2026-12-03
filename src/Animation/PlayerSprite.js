import * as THREE from 'three';
import { SpriteAnimator } from './SpriteAnimator.js';
import { PLAYER_HALF_WIDTH, PLAYER_HALF_HEIGHT } from '../Prefabs/Player.js';

/*
 * Sprite PROVISÓRIO de Íris, desenhado em canvas no arranque.
 * Será substituído pela folha de sprites final numa etapa posterior; os nomes dos
 * clips (idle, run, jump, fall) mantêm-se.
 */
const FRAME_W = 32;
const FRAME_H = 48;

/** Frames: 0-1 idle, 2-5 run, 6 jump, 7 fall. */
const PLAYER_CLIPS = {
  idle: { frames: [0, 1], fps: 2, loop: true },
  run: { frames: [2, 3, 4, 5], fps: 10, loop: true },
  jump: { frames: [6], fps: 1, loop: false },
  fall: { frames: [7], fps: 1, loop: false },
};

/** Desenha uma silhueta simples: corpo, cabeça, viseira e pernas. */
function drawFrame(ctx, frameIndex) {
  const bob = frameIndex === 1 ? 1 : 0;
  const runPhase = frameIndex >= 2 && frameIndex <= 5 ? frameIndex - 2 : -1;

  ctx.clearRect(0, 0, FRAME_W, FRAME_H);
  ctx.fillStyle = '#f2a541'; // fato de manutenção
  ctx.fillRect(8, 14 + bob, 16, 18);
  ctx.fillStyle = '#e9d6c0'; // cabeça
  ctx.fillRect(10, 2 + bob, 12, 12);
  ctx.fillStyle = '#2b3a55'; // viseira (indica a direção)
  ctx.fillRect(16, 6 + bob, 6, 3);

  ctx.fillStyle = '#2b3a55'; // pernas
  if (frameIndex === 6) {
    ctx.fillRect(9, 32, 6, 10); // jump: pernas recolhidas
    ctx.fillRect(17, 32, 6, 8);
  } else if (frameIndex === 7) {
    ctx.fillRect(8, 32, 6, 16); // fall: pernas abertas
    ctx.fillRect(18, 32, 6, 16);
  } else if (runPhase >= 0) {
    const stride = [4, 0, -4, 0][runPhase];
    ctx.fillRect(11 + stride, 32, 5, 16);
    ctx.fillRect(16 - stride, 32, 5, 16);
  } else {
    ctx.fillRect(10, 32 + bob, 5, 16 - bob);
    ctx.fillRect(17, 32 + bob, 5, 16 - bob);
  }
}

export class PlayerSprite {
  constructor() {
    this.textures = [];
    for (let i = 0; i < 8; i += 1) {
      const canvas = document.createElement('canvas');
      canvas.width = FRAME_W;
      canvas.height = FRAME_H;
      drawFrame(canvas.getContext('2d'), i);
      const texture = new THREE.CanvasTexture(canvas);
      texture.magFilter = THREE.NearestFilter;
      texture.minFilter = THREE.NearestFilter;
      texture.colorSpace = THREE.SRGBColorSpace;
      this.textures.push(texture);
    }

    this.animator = new SpriteAnimator(PLAYER_CLIPS, 'idle');
    // Um pouco maior do que o collider (largura do sprite inclui margem).
    const height = PLAYER_HALF_HEIGHT * 2;
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry((height * FRAME_W) / FRAME_H, height),
      new THREE.MeshBasicMaterial({ map: this.textures[0], transparent: true }),
    );
    this.mesh.position.z = 0.2;
    this.collisionWidth = PLAYER_HALF_WIDTH * 2;
  }

  /** Atualiza clip, frame e orientação a partir do estado da personagem. */
  update(dt, state, facing) {
    this.animator.play(state);
    this.animator.update(dt);
    this.mesh.material.map = this.textures[this.animator.frame];
    this.mesh.scale.x = facing; // espelha para a esquerda
  }

  dispose() {
    this.textures.forEach((texture) => texture.dispose());
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
