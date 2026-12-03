import { setDevice } from './Glyphs.js';

/**
 * Comandos de Xbox, PlayStation e outros com o mapeamento "standard" do
 * browser (Gamepad API). O browser não avisa quando um botão desce, por isso
 * lemos o estado a cada frame e comparamos com o anterior.
 *
 * Em jogo: analógico esquerdo ou cruzeta para andar, A/✕ para saltar,
 * X/□ para interagir e Start/Options para a pausa.
 * Nos menus: cima/baixo escolhem, A/✕ confirma e B/○ volta atrás.
 */
const BUTTON = {
  south: 0, // A no Xbox, cruz na PlayStation
  east: 1, // B / círculo
  west: 2, // X / quadrado
  north: 3, // Y / triângulo
  back: 8, // View / Share
  start: 9, // Menu / Options
  up: 12,
  down: 13,
  left: 14,
  right: 15,
};
const DEAD_ZONE = 0.35;
// Menus: repetir a navegação enquanto o analógico fica inclinado.
const REPEAT_FIRST = 0.4;
const REPEAT_NEXT = 0.14;

/** Xbox, PlayStation ou genérico (tratado como Xbox), pelo nome que o browser dá. */
export function padFamily(id = '') {
  const name = id.toLowerCase();
  // O comando da Xbox também se chama "Wireless Controller": testa-o primeiro.
  if (/xbox|045e|xinput/.test(name)) return 'xbox';
  if (/054c|playstation|dualshock|dualsense|wireless controller/.test(name)) return 'playstation';
  return 'xbox';
}

export class GamepadInput {
  /**
   * @param {object} hooks ligações ao jogo
   * @param {import('./Input.js').Input} hooks.input
   * @param {() => boolean} hooks.inGame verdadeiro enquanto se joga (não há menus abertos)
   * @param {(step: number) => void} hooks.navigate mexe o foco nos menus
   * @param {(step: number) => void} hooks.adjust muda o valor de um controlo deslizante
   * @param {() => void} hooks.activate carrega no item com foco
   * @param {() => void} hooks.pause Start: pausa ou retoma
   * @param {() => void} hooks.back B: volta atrás
   */
  constructor(hooks) {
    this.hooks = hooks;
    this.previous = [];
    this.repeatTimer = 0;
    this.lastAxis = 0;
    this.active = null;
  }

  /** O comando ligado mais recente (o browser pode listar vários). */
  pad() {
    const pads = globalThis.navigator?.getGamepads?.() ?? [];
    return [...pads].reverse().find((pad) => pad?.connected && pad.mapping === 'standard')
      ?? [...pads].find((pad) => pad?.connected) ?? null;
  }

  /** Chamar uma vez por frame. */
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

    // Qualquer botão ou inclinação passa os glifos para este comando.
    if (down.some(Boolean) || moveX || moveY) setDevice(padFamily(pad.id));

    const { input } = this.hooks;
    if (pressed(BUTTON.start)) this.hooks.pause();

    if (this.hooks.inGame()) {
      input.setPadMove(moveX, -moveY); // no comando, para cima é negativo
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
    const axis = moveY || moveX * 10; // horizontal mexe nos controlos deslizantes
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

  /** Vibração curta (quando o comando a suporta). */
  rumble(strength = 0.6, duration = 180) {
    this.active?.vibrationActuator?.playEffect?.('dual-rumble', {
      duration,
      strongMagnitude: strength,
      weakMagnitude: strength * 0.6,
    }).catch?.(() => {});
  }
}
