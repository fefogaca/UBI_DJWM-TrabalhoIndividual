/**
 * Painel de depuração. Liga-se em Definições > Jogo > Modo de depuração e
 * aparece à direita durante as fases. Serve para testar puzzles sem ter de os
 * jogar de início: voar através das paredes, não perder energia, ver as
 * caixas de colisão do Rapier, abrandar o tempo e saltar entre fases.
 *
 * O estado partilhado (`state`) é lido pelo ciclo principal (velocidade do
 * tempo) e pela LevelScene (voo, invencível e colisões).
 */
// Nomes internos dos estados, em português para o painel.
const SAY = {
  idle: 'parada', run: 'a correr', jump: 'a subir', fall: 'a cair', push: 'a empurrar', grab: 'agarrada',
  hurt: 'ferida', patrol: 'patrulha', alert: 'alerta', charge: 'investida', recover: 'a recuperar',
  stunned: 'atordoado', off: 'desligado', unavailable: 'sem terminal', none: 'nenhum', recording: 'a gravar',
  replaying: 'a repetir', waiting: 'parado', holding: 'a segurar placa',
};
const say = (state) => t(SAY[state] ?? state);

import { t } from './I18n.js';

export class DebugPanel {
  /**
   * @param {object} options
   * @param {Document} options.doc
   * @param {object} options.actions funções do jogo: previous, next, finish, unlockAll
   */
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
    // Em ecrãs táteis o painel começa encolhido, para não tapar o jogo.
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
    // Um clique no painel não pode deixar o foco num botão: o Espaço do salto carregava nele outra vez.
    this.root.addEventListener('click', (event) => event.target.closest('button')?.blur());
  }

  /** Arrastar o painel pelo título (rato ou dedo), sem o deixar sair do ecrã. */
  bindDrag() {
    const head = this.root.querySelector('.debug-head');
    let grab = null;
    head.addEventListener('pointerdown', (event) => {
      if (event.target.closest('button')) return;
      const box = this.root.getBoundingClientRect();
      grab = { dx: event.clientX - box.left, dy: event.clientY - box.top };
      try { head.setPointerCapture(event.pointerId); } catch { /* ponteiro já terminou */ }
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

  /** Passa o estado para a fase aberta e para os botões. */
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

  /** Língua nova: obriga o inspetor a reescrever-se. */
  relabel() {
    this.lastText = '';
  }

  /** Leva a Íris para a frente da porta de saída (aberta ou não). */
  goToExit() {
    const exit = this.sim?.exit;
    if (!exit) return;
    this.sim.player.teleport(exit.x - 1.2, exit.y + 0.6);
  }

  /**
   * Chamado a cada frame com a cena atual (uma fase ou o fundo do menu).
   * @param {object} scene
   * @param {number} frameDelta segundos desde o frame anterior
   */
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

/** Resumo do estado da fase em pares [rótulo, valor]. */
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
