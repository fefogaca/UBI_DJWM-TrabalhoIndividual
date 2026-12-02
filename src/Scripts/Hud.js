const ECHO_TEXT = {
  unavailable: 'Sem terminal',
  none: 'Eco: nenhum',
  recording: (s) => `A gravar · ${s.seconds.toFixed(1)} s`,
  replaying: 'Eco: a repetir',
  waiting: 'Eco: parado',
  holding: 'Eco: a segurar placa',
};

// escreve as teclas entre colchetes como <kbd> sem innerHTML
function renderKeys(target, text, doc) {
  const parts = text.split(/\[([^\]]+)\]/);
  target.replaceChildren(...parts.map((part, i) => {
    if (i % 2 === 0) return doc.createTextNode(part);
    const key = doc.createElement('kbd');
    key.textContent = part;
    return key;
  }));
}

// atualiza o hud a partir da simulação e só mexe no dom quando muda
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
    this.signText = doc.getElementById('hud-sign-text');
    this.hintsHeldUntil = 0;
    this.prompt = doc.getElementById('hud-prompt');
    this.timer = doc.getElementById('hud-timer');
    this.doc = doc;
    // opções > cronômetro e placas de dica
    this.options = { timer: false, hints: true };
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

  // segura as dicas enquanto o título tá na tela
  holdHints(milliseconds) {
    this.hintsHeldUntil = performance.now() + milliseconds;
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
    this.set('objective', sim.objective(), (text) => {
      this.objective.textContent = text;
      // um destaque rápido no lugar de notificação
      const box = this.objective.parentElement;
      box.classList.remove('changed');
      void box.offsetWidth;
      box.classList.add('changed');
    });

    const status = sim.echoStatus();
    const label = typeof ECHO_TEXT[status.mode] === 'function' ? ECHO_TEXT[status.mode](status) : ECHO_TEXT[status.mode];
    this.set('echoMode', status.mode, (mode) => {
      this.echo.dataset.mode = mode;
      // sem terminal na fase não tem o que falar do eco
      this.echo.hidden = mode === 'unavailable';
    });
    this.set('echoText', label, (text) => { this.echoText.textContent = text; });

    const held = performance.now() < this.hintsHeldUntil;
    const prompt = held ? null : sim.prompt();
    this.set('prompt', prompt, (text) => {
      this.prompt.classList.toggle('show', Boolean(text));
      // tecla desenhada seguida da ação
      if (text) renderKeys(this.prompt, text.replace(/^(\S+) · /, '[$1] '), this.doc);
    });
    this.timer.hidden = !this.options.timer;
    if (this.options.timer) {
      const seconds = Math.floor(sim.seconds);
      this.set('timer', seconds, (t) => { this.timer.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; });
    }
    const sign = this.options.hints && !held ? sim.signs.find((s) => s.isNear(sim.player.position)) : null;
    this.set('sign', sign?.text ?? null, (text) => {
      this.sign.classList.toggle('show', Boolean(text));
      if (text) renderKeys(this.signText, text, this.doc);
    });
  }
}
