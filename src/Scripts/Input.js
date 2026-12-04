import { setDevice } from './Glyphs.js';

// teclado controle e toque viram intenção de jogo
// pulo e interação viram pedido quando aperta e o próximo passo consome
// se não der pra usar se perde
// esquerda + direita juntas se anulam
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
  constructor(actions = {}, target = globalThis.window) {
    this.actions = actions;
    this.target = target;
    this.pressed = new Set();
    this.jumpRequested = false;
    this.interactRequested = false;
    // teclas virtuais (toque ou piloto automático)
    this.virtual = new Set();
    // direção do controle que o GamepadInput escreve
    this.padMoveX = 0;
    this.padMoveY = 0;
    // false quando tem menu aberto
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
    event.preventDefault(); // evita a página rolar com espaço e setas
    if (event.repeat) return;
    this.pressed.add(event.code);
    if (BINDINGS.jump.includes(event.code)) this.jumpRequested = true;
    if (BINDINGS.interact.includes(event.code)) this.interactRequested = true;
    if (BINDINGS.restart.includes(event.code)) this.actions.onRestart?.();
  }

  isDown(action) {
    return this.virtual.has(action) || BINDINGS[action].some((code) => this.pressed.has(code));
  }

  // direção horizontal -1 0 ou 1
  get moveX() {
    const keys = (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0);
    return keys || this.padMoveX;
  }

  // vertical só pro voo de debug
  get moveY() {
    const keys = (this.isDown('jump') ? 1 : 0) - (this.isDown('down') ? 1 : 0);
    return keys || this.padMoveY;
  }

  setPadMove(directionX, directionY = 0) {
    this.padMoveX = this.enabled ? directionX : 0;
    this.padMoveY = this.enabled ? directionY : 0;
  }

  // pedido de pulo ou interação vindo do controle
  request(action) {
    if (!this.enabled) return;
    if (action === 'jump') this.jumpRequested = true;
    if (action === 'interact') this.interactRequested = true;
  }

  // aperto virtual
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

  // estado do momento pro passo (consome os pedidos)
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
