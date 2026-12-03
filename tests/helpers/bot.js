import { LevelSimulation } from '../../src/Scenes/LevelSimulation.js';

const DT = 1 / 60;
const IDLE = { moveX: 0, jump: false, interact: false };

/**
 * Piloto automático para verificar fases: executa um percurso com as mesmas
 * entradas que um jogador (esquerda/direita, salto, E) e falha com uma mensagem
 * clara se ficar preso. Mede o tempo de jogo em ticks de 1/60 s.
 */
export class Bot {
  constructor(level) {
    this.sim = new LevelSimulation(level);
    this.log = [];
  }

  get p() { return this.sim.player.position; }

  tick(input = {}) {
    if (this.sim.completed) return;
    this.sim.fixedUpdate(DT, { ...IDLE, ...input });
    if (this.sim.defeated) throw new Error(`Derrota inesperada em ${this.where()}`);
  }

  where() {
    const { x, y } = this.p;
    return `(${x.toFixed(2)}, ${y.toFixed(2)}) t=${this.sim.seconds.toFixed(1)}s`;
  }

  wait(ticks) {
    for (let i = 0; i < ticks; i += 1) this.tick();
    return this;
  }

  waitUntil(predicate, maxTicks = 1200, label = 'condição') {
    for (let i = 0; i < maxTicks; i += 1) {
      if (predicate(this.sim)) return this;
      this.tick();
    }
    throw new Error(`Esperou demasiado por ${label} em ${this.where()}`);
  }

  /** Anda até x (no chão ou no ar), com tolerância. */
  walkTo(x, { tol = 0.12, maxTicks = 900, jump = false } = {}) {
    let stuck = 0;
    let last = this.p.x;
    for (let i = 0; i < maxTicks; i += 1) {
      const dx = x - this.p.x;
      if (Math.abs(dx) <= tol) {
        this.tick();
        return this;
      }
      this.tick({ moveX: Math.sign(dx), jump });
      stuck = Math.abs(this.p.x - last) < 0.02 ? stuck + 1 : 0;
      last = this.p.x;
      if (stuck > 30) throw new Error(`Preso a caminho de x=${x} em ${this.where()}`);
    }
    throw new Error(`Não chegou a x=${x} em ${this.where()}`);
  }

  /** Salta (a partir do chão) na direção de x e continua até aterrar. */
  jumpTo(x, { tol = 0.15 } = {}) {
    this.waitUntil((s) => s.player.grounded, 120, 'apoio antes do salto');
    const dir = Math.sign(x - this.p.x);
    this.tick({ moveX: dir, jump: true });
    if (this.sim.player.grounded) throw new Error(`Salto não saiu do chão em ${this.where()}`);
    for (let i = 0; i < 240 && !this.sim.player.grounded; i += 1) {
      const dx = x - this.p.x;
      this.tick({ moveX: Math.abs(dx) > tol ? Math.sign(dx) : 0 });
    }
    return this.walkTo(x, { tol });
  }

  /** Salta no sítio, ou sai para um dos lados depois de x ticks no ar. */
  jumpUp({ moveX = 0, delay = 0 } = {}) {
    this.waitUntil((s) => s.player.grounded, 120, 'apoio antes do salto');
    this.tick({ jump: true });
    for (let i = 0; i < 240 && !this.sim.player.grounded; i += 1) this.tick({ moveX: i >= delay ? moveX : 0 });
    return this;
  }

  press() {
    this.tick({ interact: true });
    return this;
  }

  /** Anda até ficar encostada à caixa `index` (pelo lado em que está). */
  approachCrate(index, { maxTicks = 600 } = {}) {
    const crate = this.sim.crates[index];
    for (let i = 0; i < maxTicks; i += 1) {
      if (this.sim.player.grounded && this.sim.grabbableCrate() === crate) return this;
      this.tick({ moveX: Math.sign(crate.position.x - this.p.x) });
    }
    throw new Error(`Não chegou à caixa ${index} em ${this.where()}`);
  }

  grab() {
    const prompt = this.sim.prompt();
    if (!prompt?.includes('agarrar')) throw new Error(`Sem caixa para agarrar em ${this.where()} (prompt: ${prompt})`);
    this.press();
    if (!this.sim.player.grab) throw new Error(`Não agarrou em ${this.where()}`);
    return this;
  }

  /** Grava um Eco: E no terminal, executa `moves` e E outra vez. */
  record(moves) {
    const prompt = this.sim.prompt();
    if (!prompt?.includes('gravar')) throw new Error(`Sem terminal em ${this.where()} (prompt: ${prompt})`);
    this.press();
    if (!this.sim.recorder.recording) throw new Error(`Gravação não começou em ${this.where()}`);
    moves(this);
    this.press();
    if (!this.sim.echo) throw new Error(`Eco não foi criado em ${this.where()}`);
    return this;
  }

  release() {
    if (this.sim.player.grab) this.press();
    return this;
  }

  /** Com a caixa agarrada, move até a caixa ficar em x (ou parar). */
  moveCrateTo(x, { tol = 0.1, maxTicks = 900 } = {}) {
    const crate = this.sim.player.grab?.crate;
    if (!crate) throw new Error(`Sem caixa agarrada em ${this.where()}`);
    let stuck = 0;
    let last = crate.position.x;
    for (let i = 0; i < maxTicks; i += 1) {
      const dx = x - crate.position.x;
      if (Math.abs(dx) <= tol || !this.sim.player.grab) return this;
      this.tick({ moveX: Math.sign(dx) });
      stuck = Math.abs(crate.position.x - last) < 0.02 ? stuck + 1 : 0;
      last = crate.position.x;
      if (stuck > 20) return this; // encostou a uma parede
    }
    throw new Error(`Caixa não chegou a x=${x} em ${this.where()}`);
  }

  /** Anda para a direita até concluir a fase. */
  finish(maxTicks = 600) {
    for (let i = 0; i < maxTicks && !this.sim.completed; i += 1) this.tick({ moveX: 1 });
    if (!this.sim.completed) throw new Error(`Não concluiu a fase em ${this.where()}`);
    return this;
  }

  dispose() {
    this.sim.dispose();
  }
}
