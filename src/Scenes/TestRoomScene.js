import * as THREE from 'three';
import { TestRoomSimulation } from './TestRoomSimulation.js';
import { PlayerSprite } from '../Animation/PlayerSprite.js';

/** Altura visível da câmara ortográfica, em metros. */
const VIEW_HEIGHT = 11;

/**
 * Cena da sala de teste: liga a simulação ao Three.js (câmara ortográfica que
 * segue a personagem), ao input e ao HUD.
 */
export class TestRoomScene {
  /** @param {{renderer: THREE.WebGLRenderer, input: import('../Scripts/Input.js').Input, hud: import('../Scripts/Hud.js').Hud}} context */
  constructor(context) {
    this.renderer = context.renderer;
    this.input = context.input;
    this.hud = context.hud;
  }

  enter() {
    this.simulation = new TestRoomSimulation();
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1b1f29);

    this.simulation.entities.forEach((entity) => this.scene.add(entity.object3D));
    this.playerSprite = new PlayerSprite();
    this.simulation.player.object3D.add(this.playerSprite.mesh);

    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    this.camera.position.z = 10;
    const size = this.renderer.getSize(new THREE.Vector2());
    this.resize(size.x, size.y);

    this.hud.setExitReached(false);
    this.simulation.onExitReached = () => this.hud.setExitReached(true);
  }

  fixedUpdate(dt) {
    const { player } = this.simulation;
    this.simulation.fixedUpdate(dt, this.input.sample());
    this.playerSprite.update(dt, player.state, player.facing);
    this.hud.setPlayerState(player.state);
  }

  render() {
    this.simulation.syncViews();
    this.followPlayer();
    this.renderer.render(this.scene, this.camera);
  }

  /** Centra a câmara na personagem sem mostrar fora dos limites da sala. */
  followPlayer() {
    const { bounds } = this.simulation.layout;
    const { x, y } = this.simulation.player.position;
    const halfW = (this.camera.right - this.camera.left) / 2;
    const halfH = (this.camera.top - this.camera.bottom) / 2;
    const clamp = (value, min, max) => (min > max ? (min + max) / 2 : Math.min(Math.max(value, min), max));
    this.camera.position.x = clamp(x, bounds.minX + halfW, bounds.maxX - halfW);
    this.camera.position.y = clamp(y + 1.5, bounds.minY + halfH, bounds.maxY - halfH);
  }

  resize(width, height) {
    const aspect = width / Math.max(height, 1);
    this.camera.left = (-VIEW_HEIGHT * aspect) / 2;
    this.camera.right = (VIEW_HEIGHT * aspect) / 2;
    this.camera.top = VIEW_HEIGHT / 2;
    this.camera.bottom = -VIEW_HEIGHT / 2;
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.playerSprite.dispose();
    this.simulation.dispose();
    this.scene.clear();
  }
}
