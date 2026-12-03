/**
 * Teclado → intenções de jogo.
 *
 * O salto é guardado como "pedido" no keydown e consumido pelo passo físico
 * seguinte (`consumeJump`). Se nesse passo a personagem não estiver apoiada, o
 * pedido perde-se: não fica guardado para saltar mais tarde.
 */
const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
const GAME_KEYS = new Set([...LEFT_KEYS, ...RIGHT_KEYS, ...JUMP_KEYS, 'Escape', 'KeyR']);

export class Input {
  /**
   * @param {{ onPause?: () => void, onRestart?: () => void }} [actions]
   * @param {Window} [target]
   */
  constructor(actions = {}, target = window) {
    this.actions = actions;
    this.target = target;
    this.pressed = new Set();
    this.jumpRequested = false;

    this.handleKeyDown = (event) => this.onKeyDown(event);
    this.handleKeyUp = (event) => this.pressed.delete(event.code);
    this.handleBlur = () => this.clear();

    target.addEventListener('keydown', this.handleKeyDown);
    target.addEventListener('keyup', this.handleKeyUp);
    target.addEventListener('blur', this.handleBlur);
  }

  onKeyDown(event) {
    if (GAME_KEYS.has(event.code)) event.preventDefault(); // evita scroll da página
    if (event.repeat) return;

    this.pressed.add(event.code);
    if (JUMP_KEYS.includes(event.code)) this.jumpRequested = true;
    if (event.code === 'Escape') this.actions.onPause?.();
    if (event.code === 'KeyR') this.actions.onRestart?.();
  }

  /** Direção horizontal pedida: -1, 0 ou 1. */
  get moveX() {
    const left = LEFT_KEYS.some((code) => this.pressed.has(code));
    const right = RIGHT_KEYS.some((code) => this.pressed.has(code));
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  /** Lê e limpa o pedido de salto (uma vez por passo físico). */
  consumeJump() {
    const requested = this.jumpRequested;
    this.jumpRequested = false;
    return requested;
  }

  /** Estado instantâneo para o passo físico. */
  sample() {
    return { moveX: this.moveX, jump: this.consumeJump() };
  }

  clear() {
    this.pressed.clear();
    this.jumpRequested = false;
  }

  dispose() {
    this.target.removeEventListener('keydown', this.handleKeyDown);
    this.target.removeEventListener('keyup', this.handleKeyUp);
    this.target.removeEventListener('blur', this.handleBlur);
  }
}
