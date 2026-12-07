// painel de debug (definições > jogo)
// voar atravessando parede ficar invencível ver colisões
// desacelerar o tempo e pular de fase
// nomes dos estados em português pro painel
const SAY = {
  idle: 'parada', run: 'a correr', jump: 'a subir', fall: 'a cair', push: 'a empurrar', grab: 'agarrada',
  hurt: 'ferida', patrol: 'patrulha', alert: 'alerta', charge: 'investida', recover: 'a recuperar',
  stunned: 'atordoado', off: 'desligado', unavailable: 'sem terminal', none: 'nenhum', recording: 'a gravar',
  replaying: 'a repetir', waiting: 'parado', holding: 'a segurar placa',
};
const say = (state) => t(SAY[state] ?? state);

import { t } from './I18n.js';

export class DebugPanel {
  constructor({ doc = document, actions }) {
    this.doc = doc;
    this.actions = actions;
    this.state = { enabled: false, fly: false, god: false, colliders: false, timeScale: 1 };
    this.root = doc.getElementById('debug');
    this.readout = doc.getElementById('debug-readout');
    this.fps = 60;
    this.lastText = '';
    this.scene = null;
    this.bind();
    // no touch começa fechado pra não tapar o jogo
    if (globalThis.matchMedia?.('(pointer: coarse)').matches) this.toggleCollapsed(true);
  }

  toggleCollapsed(collapsed = !this.root.classList.contains('collapsed')) {
    this.root.classList.toggle('collapsed', collapsed);
    this.doc.getElementById('debug-collapse').setAttribute('aria-expanded', String(!collapsed));
  }

  bind() {
    this.root.querySelectorAll('[data-debug-toggle]').forEach((button) => {
      button.addEventListener('click', () => {
        const key = button.dataset.debugToggle;
        this.state[key] = !this.state[key];
        this.sync();
      });
    });
    this.root.querySelectorAll('[data-debug-speed]').forEach((button) => {
      button.addEventListener('click', () => {
        this.state.timeScale = Number(button.dataset.debugSpeed);
        this.sync();
      });
    });
    const run = {
      heal: () => { if (this.sim) this.sim.energy = 5; },
      exit: () => this.goToExit(),
      finish: () => this.actions.finish(),
      previous: () => this.actions.previous(),
      next: () => this.actions.next(),
      unlock: () => this.actions.unlockAll(),
    };
    this.root.querySelectorAll('[data-debug-action]').forEach((button) => {
      button.addEventListener('click', () => run[button.dataset.debugAction]());
    });
    this.doc.getElementById('debug-collapse').addEventListener('click', () => this.toggleCollapsed());
    this.bindDrag();
    // tira o foco do botão senão o espaço do pulo clicava de novo
    this.root.addEventListener('click', (event) => event.target.closest('button')?.blur());
  }

  // arrasta o painel pelo título sem sair da tela
  bindDrag() {
    const head = this.root.querySelector('.debug-head');
    let grab = null;
    head.addEventListener('pointerdown', (event) => {
      if (event.target.closest('button')) return;
      const box = this.root.getBoundingClientRect();
      grab = { dx: event.clientX - box.left, dy: event.clientY - box.top };
      try { head.setPointerCapture(event.pointerId); } catch { /* ponteiro já acabou */ }
      this.root.classList.add('dragging');
    });
    head.addEventListener('pointermove', (event) => {
      if (!grab) return;
      const { innerWidth, innerHeight } = this.doc.defaultView;
      const box = this.root.getBoundingClientRect();
      const left = Math.min(Math.max(event.clientX - grab.dx, 0), innerWidth - box.width);
      const top = Math.min(Math.max(event.clientY - grab.dy, 0), innerHeight - 48);
      Object.assign(this.root.style, { left: `${left}px`, top: `${top}px`, right: 'auto' });
    });
    const drop = () => {
      grab = null;
      this.root.classList.remove('dragging');
    };
    head.addEventListener('pointerup', drop);
    head.addEventListener('pointercancel', drop);
  }

  get sim() {
    return this.scene?.sim ?? null;
  }

  setEnabled(enabled) {
    this.state.enabled = enabled;
    if (!enabled) Object.assign(this.state, { fly: false, god: false, colliders: false, timeScale: 1 });
    this.sync();
  }

  // passa o estado pra fase e pros botões
  sync() {
    if (this.sim) Object.assign(this.sim.debug, { fly: this.state.fly, god: this.state.god });
    this.root.hidden = !this.state.enabled;
    this.root.querySelectorAll('[data-debug-toggle]').forEach((b) => {
      b.setAttribute('aria-checked', String(this.state[b.dataset.debugToggle]));
    });
    this.root.querySelectorAll('[data-debug-speed]').forEach((b) => {
      b.setAttribute('aria-checked', String(Number(b.dataset.debugSpeed) === this.state.timeScale));
    });
  }

  // trocou idioma então reescreve o inspetor
  relabel() {
    this.lastText = '';
  }

  // leva a íris pra frente da saída
  goToExit() {
    const exit = this.sim?.exit;
    if (!exit) return;
    this.sim.player.teleport(exit.x - 1.2, exit.y + 0.6);
  }

  // roda todo frame com a cena atual
  update(scene, frameDelta) {
    if (scene !== this.scene) {
      this.scene = scene;
      this.sync();
    }
    if (!this.state.enabled || !this.sim) return;
    if (frameDelta > 0) this.fps += (1 / frameDelta - this.fps) * 0.1;
    const rows = describe(this.sim, this.fps);
    const text = rows.join('|');
    if (text === this.lastText) return;
    this.lastText = text;
    this.readout.replaceChildren(...rows.flatMap(([label, value]) => {
      const dt = this.doc.createElement('dt');
      const dd = this.doc.createElement('dd');
      dt.textContent = label;
      dd.textContent = value;
      return [dt, dd];
    }));
  }
}

// resumo da fase em pares [rótulo valor]
export function describe(sim, fps = 60) {
  const { player } = sim;
  const { x, y } = player.position;
  const v = player.mover.velocity;
  const plates = [...sim.plates.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([id, plate]) => `${id} ${t(plate.pressed ? 'premida' : 'vazia')}`).join(', ') || t('nenhuma');
  return [
    [t('posição'), `${x.toFixed(2)}, ${y.toFixed(2)}`],
    [t('velocidade'), `${v.x.toFixed(1)}, ${v.y.toFixed(1)}`],
    [t('estado'), `${say(player.state)}${player.grounded ? `, ${t('no chão')}` : ''}`],
    [t('energia'), `${sim.energy}/5`],
    [t('eco'), say(sim.echoStatus().mode)],
    [t('placas'), plates],
    [t('guardião'), sim.guardian ? say(sim.guardian.state) : t('nenhum')],
    [t('saída'), t(sim.exit?.open ? 'aberta' : 'fechada')],
    ['tick', `${sim.ticks}, ${Math.round(fps)} fps`],
  ];
}
