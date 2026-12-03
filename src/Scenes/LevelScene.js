import * as THREE from 'three';
import { LevelSimulation } from './LevelSimulation.js';
import { Background } from '../Prefabs/Background.js';

// Metros visíveis na vertical, conforme o zoom escolhido nas definições.
const VIEW_HEIGHT = { perto: 10.5, normal: 13, longe: 16 };
const CAMERA_LERP = 6; // suavização do seguimento
const SHAKE_TIME = 0.3; // duração do tremor quando Íris leva dano (s)
const TOUCH_LIFT = 2.8; // metros de folga por baixo do chão no ecrã tátil

/**
 * Cena de uma fase: desenha a simulação com o Three.js (câmara ortográfica),
 * liga-lhe o teclado e transforma os acontecimentos em som e HUD.
 */
export class LevelScene {
  /**
   * @param {object} context serviços partilhados (renderer, input, hud, audio, textures)
   * @param {object} level dados da fase
   * @param {{onComplete: Function, onDefeat: Function}} callbacks
   */
  constructor(context, level, callbacks) {
    this.context = context;
    this.level = level;
    this.callbacks = callbacks;
    this.sim = new LevelSimulation(level);
    // Voo e invencibilidade continuam ligados quando se muda de fase no painel de depuração.
    const debug = context.debug;
    if (debug?.enabled) Object.assign(this.sim.debug, { fly: debug.fly, god: debug.god });
    this.colliders = null;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d1018);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
    this.camera.position.set(this.sim.player.position.x, this.sim.player.position.y + 2, 10);
    this.finished = false;
    this.lastRender = performance.now();

    const { textures } = context;
    this.background = new Background(this.sim.parsed.width, this.sim.parsed.height);
    this.scene.add(this.background.createView(textures));
    for (const entity of this.sim.entities) {
      const view = entity.createView(textures);
      if (view) this.scene.add(view);
    }
    this.echoRef = null;
    this.shake = 0;
    this.resize(context.renderer.domElement.clientWidth, context.renderer.domElement.clientHeight);
  }

  enter() {
    this.context.hud.showLevel(this.level, this.sim);
  }

  fixedUpdate(dt) {
    if (this.finished) return;
    const input = this.context.input.sample();
    this.sim.fixedUpdate(dt, input);
    for (const event of this.sim.events) {
      this.context.audio.play(event);
      if (event === 'hurt') {
        this.shake = SHAKE_TIME;
        if (this.context.storage?.setting('shake') !== false) this.context.gamepad?.rumble(0.7, 220);
      }
      if (event === 'guardian:off') this.context.gamepad?.rumble(0.4, 400);
    }
    this.syncEcho();

    if (this.sim.completed) {
      this.finished = true;
      this.callbacks.onComplete(this.sim);
    } else if (this.sim.defeated) {
      this.finished = true;
      this.callbacks.onDefeat(this.sim);
    }
  }

  /** O Eco é criado e destruído durante a fase: mantém a vista em dia. */
  syncEcho() {
    const { echo } = this.sim;
    if (echo === this.echoRef) return;
    if (echo) this.scene.add(echo.createView(this.context.textures));
    this.echoRef = echo;
  }

  render() {
    const now = performance.now();
    const dt = Math.min((now - this.lastRender) / 1000, 0.1);
    this.lastRender = now;

    for (const entity of this.sim.entities) entity.syncView?.(dt);
    this.sim.echo?.syncView(dt);
    this.followCamera(dt);
    const offset = this.shakeOffset(dt);
    this.camera.position.x += offset.x;
    this.camera.position.y += offset.y;
    this.background.follow(this.camera);
    this.context.hud.update(this.sim);
    this.drawColliders();
    this.context.renderer.render(this.scene, this.camera);
    // O tremor só mexe na imagem: a câmara volta ao sítio antes do próximo frame.
    this.camera.position.x -= offset.x;
    this.camera.position.y -= offset.y;
  }

  followCamera(dt) {
    const { player } = this.sim;
    // No ecrã tátil os botões ocupam o fundo: a câmara desce e mostra um pouco
    // abaixo do chão, para a Íris ficar sempre por cima da cruzeta e do salto.
    const lift = this.context.renderer.domElement.ownerDocument.documentElement.dataset.device === 'touch' ? TOUCH_LIFT : 0;
    const target = { x: player.position.x + player.facing * 1.5, y: player.position.y + 1.5 - lift };
    const k = 1 - Math.exp(-CAMERA_LERP * dt);
    this.camera.position.x += (target.x - this.camera.position.x) * k;
    this.camera.position.y += (target.y - this.camera.position.y) * k;
    // Não mostra o que está fora do mapa.
    const halfW = (this.camera.right - this.camera.left) / 2;
    const halfH = (this.camera.top - this.camera.bottom) / 2;
    const { width, height } = this.sim.parsed;
    this.camera.position.x = halfW * 2 >= width ? width / 2 : Math.min(Math.max(this.camera.position.x, halfW), width - halfW);
    this.camera.position.y = halfH * 2 >= height ? height / 2 - lift : Math.min(Math.max(this.camera.position.y, halfH - lift), height - halfH);
  }

  shakeOffset(dt) {
    if (this.shake <= 0) return { x: 0, y: 0 };
    this.shake = Math.max(0, this.shake - dt);
    const storage = this.context.storage;
    if (storage && (!storage.setting('shake') || storage.setting('reducedMotion'))) return { x: 0, y: 0 };
    const strength = 0.25 * (this.shake / SHAKE_TIME);
    return { x: (Math.random() - 0.5) * strength, y: (Math.random() - 0.5) * strength };
  }

  /** Depuração: desenha por cima as formas de colisão do Rapier (linhas do debugRender). */
  drawColliders() {
    const show = Boolean(this.context.debug?.enabled && this.context.debug.colliders);
    if (!show) {
      if (this.colliders) this.colliders.visible = false;
      return;
    }
    if (!this.colliders) {
      const material = new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true });
      this.colliders = new THREE.LineSegments(new THREE.BufferGeometry(), material);
      this.colliders.renderOrder = 10;
      this.colliders.frustumCulled = false;
      this.scene.add(this.colliders);
    }
    const { vertices, colors } = this.sim.world.debugRender();
    // O Rapier 2D dá pares (x, y); o Three.js quer (x, y, z).
    const positions = new Float32Array((vertices.length / 2) * 3);
    for (let i = 0, j = 0; i < vertices.length; i += 2, j += 3) {
      positions[j] = vertices[i];
      positions[j + 1] = vertices[i + 1];
      positions[j + 2] = 2;
    }
    const geometry = this.colliders.geometry;
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
    this.colliders.visible = true;
  }

  /** Depuração: dá a fase por concluída sem passar pela saída. */
  finishNow() {
    if (this.finished) return;
    this.sim.completed = true;
    this.sim.debug.used = true;
    this.finished = true;
    this.callbacks.onComplete(this.sim);
  }

  /** Volta a calcular a câmara (chamado também quando o zoom muda na pausa). */
  resize(width, height) {
    const aspect = width / Math.max(height, 1);
    const zoom = this.context.storage?.setting('zoom') ?? 'normal';
    const halfH = (VIEW_HEIGHT[zoom] ?? VIEW_HEIGHT.normal) / 2;
    this.camera.left = -halfH * aspect;
    this.camera.right = halfH * aspect;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    for (const entity of this.sim.entities) entity.dispose?.();
    this.sim.echo?.view?.dispose();
    this.background.dispose();
    this.colliders?.geometry.dispose();
    this.colliders?.material.dispose();
    this.sim.dispose();
    this.scene.clear();
  }
}
