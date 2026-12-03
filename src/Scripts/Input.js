import { setDevice } from './Glyphs.js';

/**
 * Teclado, comandos e controlos táteis → intenções de jogo.
 *
 * O salto e a interação são guardados como "pedidos" no momento em que a tecla
 * desce e consumidos pelo passo físico seguinte (`sample`). Se nesse passo não
 * servirem (por exemplo, saltar sem apoio), perdem-se: não ficam guardados.
 * Esquerda + direita ao mesmo tempo anulam-se.
 */
const BINDINGS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  jump: ['Space', 'ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  interact: ['KeyE'],
  pause: ['Escape', 'KeyP'],
  restart: ['KeyR'],
};
const GAME_KEYS = new Set(Object.values(BINDINGS).flat());

export class Input {
  /**
   * @param {{ onPause?: () => void, onRestart?: () => void }} [actions]
   * @param {Window} [target]
   */
  constructor(actions = {}, target = globalThis.window) {
    this.actions = actions;
    this.target = target;
    this.pressed = new Set();
    this.jumpRequested = false;
    this.interactRequested = false;
    /** Teclas virtuais (botões táteis ou piloto automático). */
    this.virtual = new Set();
    /** Direção do comando (analógico ou cruzeta), escrita pelo GamepadInput. */
    this.padMoveX = 0;
    this.padMoveY = 0;
    /** Quando falso, o teclado não chega ao jogo (menus abertos). */
    this.enabled = true;

    if (!target) return;
    this.handleKeyDown = (event) => this.onKeyDown(event);
    this.handleKeyUp = (event) => this.pressed.delete(event.code);
    this.handleBlur = () => this.clear();
    target.addEventListener('keydown', this.handleKeyDown);
    target.addEventListener('keyup', this.handleKeyUp);
    target.addEventListener('blur', this.handleBlur);
  }

  onKeyDown(event) {
    setDevice('keyboard');
    if (!GAME_KEYS.has(event.code)) return;
    if (BINDINGS.pause.includes(event.code)) {
      event.preventDefault();
      if (!event.repeat) this.actions.onPause?.();
      return;
    }
    if (!this.enabled) return;
    event.preventDefault(); // evita scroll da página com espaço e setas
    if (event.repeat) return;
    this.pressed.add(event.code);
    if (BINDINGS.jump.includes(event.code)) this.jumpRequested = true;
    if (BINDINGS.interact.includes(event.code)) this.interactRequested = true;
    if (BINDINGS.restart.includes(event.code)) this.actions.onRestart?.();
  }

  isDown(action) {
    return this.virtual.has(action) || BINDINGS[action].some((code) => this.pressed.has(code));
  }

  /** Direção horizontal pedida: -1, 0 ou 1. */
  get moveX() {
    const keys = (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0);
    return keys || this.padMoveX;
  }

  /** Direção vertical (só conta no voo de depuração): 1 sobe, -1 desce. */
  get moveY() {
    const keys = (this.isDown('jump') ? 1 : 0) - (this.isDown('down') ? 1 : 0);
    return keys || this.padMoveY;
  }

  setPadMove(directionX, directionY = 0) {
    this.padMoveX = this.enabled ? directionX : 0;
    this.padMoveY = this.enabled ? directionY : 0;
  }

  /** Pedido de salto ou interação vindo de um botão de comando. */
  request(action) {
    if (!this.enabled) return;
    if (action === 'jump') this.jumpRequested = true;
    if (action === 'interact') this.interactRequested = true;
  }

  /** Pressão virtual (tátil ou piloto automático). */
  press(action) {
    if (!this.virtual.has(action)) {
      if (action === 'jump') this.jumpRequested = true;
      if (action === 'interact') this.interactRequested = true;
    }
    this.virtual.add(action);
  }

  release(action) {
    this.virtual.delete(action);
  }

  /** Estado instantâneo para um passo físico (consome os pedidos). */
  sample() {
    const state = { moveX: this.moveX, moveY: this.moveY, jump: this.jumpRequested, interact: this.interactRequested };
    this.jumpRequested = false;
    this.interactRequested = false;
    return state;
  }

  clear() {
    this.pressed.clear();
    this.virtual.clear();
    this.padMoveX = 0;
    this.padMoveY = 0;
    this.jumpRequested = false;
    this.interactRequested = false;
  }

  dispose() {
    if (!this.target) return;
    this.target.removeEventListener('keydown', this.handleKeyDown);
    this.target.removeEventListener('keyup', this.handleKeyUp);
    this.target.removeEventListener('blur', this.handleBlur);
  }
}
