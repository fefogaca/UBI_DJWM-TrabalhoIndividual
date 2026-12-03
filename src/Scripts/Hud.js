const ECHO_TEXT = {
  unavailable: 'Sem terminal',
  none: 'Eco: nenhum',
  recording: (s) => `A gravar · ${s.seconds.toFixed(1)} s`,
  replaying: 'Eco: a repetir',
  waiting: 'Eco: parado',
  holding: 'Eco: a segurar placa',
};

/** Atualiza o HUD (DOM) a partir do estado da simulação. Só mexe no DOM quando algo muda. */
export class Hud {
  constructor(doc = document) {
    this.root = doc.getElementById('hud');
    this.energy = doc.getElementById('hud-energy');
    this.levelNumber = doc.getElementById('hud-level-number');
    this.levelName = doc.getElementById('hud-level-name');
    this.objective = doc.getElementById('hud-objective');
    this.echo = doc.getElementById('hud-echo');
    this.echoText = doc.getElementById('hud-echo-text');
    this.sign = doc.getElementById('hud-sign');
    this.prompt = doc.getElementById('hud-prompt');
    this.doc = doc;
    this.cache = {};
  }

  set(key, value, apply) {
    if (this.cache[key] === value) return;
    this.cache[key] = value;
    apply(value);
  }

  showLevel(level, sim) {
    this.cache = {};
    this.levelNumber.textContent = `Fase ${level.number} de ${level.total ?? 5}`;
    this.levelName.textContent = level.name;
    this.energy.replaceChildren(...Array.from({ length: sim.energy }, () => this.doc.createElement('span')));
    this.root.hidden = false;
    this.update(sim);
  }

  hide() {
    this.root.hidden = true;
  }

  update(sim) {
    this.set('energy', sim.energy, (energy) => {
      [...this.energy.children].forEach((cell, i) => cell.classList.toggle('empty', i >= energy));
      this.energy.classList.remove('hit');
      void this.energy.offsetWidth; // reinicia a animação
      this.energy.classList.add('hit');
      this.energy.setAttribute('aria-label', `Energia ${energy}`);
    });
    this.set('objective', sim.objective(), (text) => { this.objective.textContent = text; });

    const status = sim.echoStatus();
    const label = typeof ECHO_TEXT[status.mode] === 'function' ? ECHO_TEXT[status.mode](status) : ECHO_TEXT[status.mode];
    this.set('echoMode', status.mode, (mode) => { this.echo.dataset.mode = mode; });
    this.set('echoText', label, (text) => { this.echoText.textContent = text; });

    const prompt = sim.prompt();
    this.set('prompt', prompt, (text) => {
      this.prompt.hidden = !text;
      if (text) this.prompt.textContent = text;
    });
    const sign = sim.signs.find((s) => s.isNear(sim.player.position));
    this.set('sign', sign?.text ?? null, (text) => {
      this.sign.hidden = !text;
      if (text) this.sign.textContent = text;
    });
  }
}
