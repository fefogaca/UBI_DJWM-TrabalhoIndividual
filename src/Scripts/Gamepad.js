import { setDevice } from './Glyphs.js';

// controles de xbox e playstation com o mapeamento standard
// o browser não avisa quando aperta então compara com o frame anterior
// no jogo > analógico ou cruzeta anda a/✕ pula x/□ interage start pausa
// no menu > cima e baixo escolhem a confirma b volta
const BUTTON = {
  south: 0, // a no xbox e cruz no ps
  east: 1, // b / círculo
  west: 2, // x / quadrado
  north: 3, // y / triângulo
  back: 8, // view / share
  start: 9, // menu / options
  up: 12,
  down: 13,
  left: 14,
  right: 15,
};
const DEAD_ZONE = 0.35;
// no menu repete enquanto o analógico tá inclinado
const REPEAT_FIRST = 0.4;
const REPEAT_NEXT = 0.14;

// xbox ps ou genérico (vira xbox) pelo nome
export function padFamily(id = '') {
  const name = id.toLowerCase();
  // o da xbox também se chama wireless controller então testa ele primeiro
  if (/xbox|045e|xinput/.test(name)) return 'xbox';
  if (/054c|playstation|dualshock|dualsense|wireless controller/.test(name)) return 'playstation';
  return 'xbox';
}

export class GamepadInput {
  constructor(hooks) {
    this.hooks = hooks;
    this.previous = [];
    this.repeatTimer = 0;
    this.lastAxis = 0;
    this.active = null;
  }

  // o controle mais recente (pode ter vários)
  pad() {
    const pads = globalThis.navigator?.getGamepads?.() ?? [];
    return [...pads].reverse().find((pad) => pad?.connected && pad.mapping === 'standard')
      ?? [...pads].find((pad) => pad?.connected) ?? null;
  }

  // chamar uma vez por frame
  poll(dt) {
    const pad = this.pad();
    if (!pad) {
      if (this.active) this.hooks.input.setPadMove(0);
      this.active = null;
      return;
    }
    this.active = pad;
    const down = pad.buttons.map((button) => button.pressed || button.value > 0.5);
    const pressed = (index) => down[index] && !this.previous[index];
    const stickX = Math.abs(pad.axes[0] ?? 0) > DEAD_ZONE ? Math.sign(pad.axes[0]) : 0;
    const stickY = Math.abs(pad.axes[1] ?? 0) > DEAD_ZONE ? Math.sign(pad.axes[1]) : 0;
    const moveX = (down[BUTTON.right] ? 1 : 0) - (down[BUTTON.left] ? 1 : 0) || stickX;
    const moveY = (down[BUTTON.down] ? 1 : 0) - (down[BUTTON.up] ? 1 : 0) || stickY;

    // qualquer botão troca os ícones pra esse controle
    if (down.some(Boolean) || moveX || moveY) setDevice(padFamily(pad.id));

    const { input } = this.hooks;
    if (pressed(BUTTON.start)) this.hooks.pause();

    if (this.hooks.inGame()) {
      input.setPadMove(moveX, -moveY); // no controle pra cima é negativo
      if (pressed(BUTTON.south)) input.request('jump');
      if (pressed(BUTTON.west)) input.request('interact');
    } else {
      input.setPadMove(0);
      this.menu(dt, moveX, moveY, pressed);
    }
    this.previous = down;
  }

  menu(dt, moveX, moveY, pressed) {
    if (pressed(BUTTON.south)) this.hooks.activate();
    if (pressed(BUTTON.east)) this.hooks.back();
    const axis = moveY || moveX * 10; // horizontal mexe nos sliders
    if (!axis) {
      this.lastAxis = 0;
      return;
    }
    if (axis !== this.lastAxis) {
      this.repeatTimer = REPEAT_FIRST;
    } else {
      this.repeatTimer -= dt;
      if (this.repeatTimer > 0) return;
      this.repeatTimer = REPEAT_NEXT;
    }
    this.lastAxis = axis;
    if (moveY) this.hooks.navigate(moveY);
    else this.hooks.adjust(moveX);
  }

  // vibração curta se o controle tiver
  rumble(strength = 0.6, duration = 180) {
    this.active?.vibrationActuator?.playEffect?.('dual-rumble', {
      duration,
      strongMagnitude: strength,
      weakMagnitude: strength * 0.6,
    }).catch?.(() => {});
  }
}
