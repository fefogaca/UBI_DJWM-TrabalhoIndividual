import { renderGlyphs, onDeviceChange } from './Glyphs.js';
import { t } from './I18n.js';

import { ECHO_MAX_TICKS } from './EchoRecorder.js';

const ECHO_TEXT = {
  unavailable: '',
  none: 'Sem Eco gravado',
  recording: (s) => t('A gravar o Eco · {s} s', { s: s.seconds.toFixed(1) }),
  replaying: 'O Eco repete os teus passos',
  waiting: 'O Eco parou onde acabaste',
  holding: 'O Eco segura uma placa',
};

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
    this.echoBar = doc.getElementById('hud-echo-bar');
    this.sign = doc.getElementById('hud-sign');
    this.signText = doc.getElementById('hud-sign-text');
    this.hintsHeldUntil = 0;
    this.prompt = doc.getElementById('hud-prompt');
    this.timer = doc.getElementById('hud-timer');
    this.doc = doc;
    // opções > cronômetro e placas de dica
    this.options = { timer: false, hints: true };
    // trocou de teclado pra controle ou toque então redesenha as dicas
    onDeviceChange(() => { delete this.cache.prompt; delete this.cache.sign; });
    this.cache = {};
  }

  set(key, value, apply) {
    if (this.cache[key] === value) return;
    this.cache[key] = value;
    apply(value);
  }

  showLevel(level, sim) {
    this.level = level;
    this.relabel();
    this.energy.replaceChildren(...Array.from({ length: sim.energy }, () => this.doc.createElement('span')));
    this.root.hidden = false;
    this.update(sim);
  }

  // título da fase no idioma atual e limpa o cache pra reescrever
  relabel() {
    this.cache = {};
    if (!this.level) return;
    this.levelNumber.textContent = t('Fase {n} de {total}', { n: this.level.number, total: this.level.total ?? 5 });
    this.levelName.textContent = t(this.level.name);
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
      this.energy.setAttribute('aria-label', t('Energia {n}', { n: energy }));
    });
    this.set('objective', t(sim.objective()), (text) => {
      this.objective.textContent = text;
      // um destaque rápido no lugar de notificação
      const box = this.objective.parentElement;
      box.classList.remove('changed');
      void box.offsetWidth;
      box.classList.add('changed');
    });

    const status = sim.echoStatus();
    const label = typeof ECHO_TEXT[status.mode] === 'function' ? ECHO_TEXT[status.mode](status) : t(ECHO_TEXT[status.mode]);
    this.set('echoMode', status.mode, (mode) => {
      this.echo.dataset.mode = mode;
      // sem terminal na fase não tem o que falar do eco
      this.echo.hidden = mode === 'unavailable';
    });
    this.set('echoText', label, (text) => { this.echoText.textContent = text; });
    // gravando > a barra diminui com o tempo
    if (status.mode === 'recording') this.echoBar.style.width = `${(status.seconds / (ECHO_MAX_TICKS / 60)) * 100}%`;

    const held = performance.now() < this.hintsHeldUntil;
    const prompt = held ? null : sim.prompt() && t(sim.prompt());
    this.set('prompt', prompt, (text) => {
      this.prompt.classList.toggle('show', Boolean(text));
      // [interact] agarrar a caixa > ícone certo e a ação
      if (text) renderGlyphs(this.prompt, text, this.doc);
    });
    this.timer.hidden = !this.options.timer;
    if (this.options.timer) {
      const seconds = Math.floor(sim.seconds);
      this.set('timer', seconds, (t) => { this.timer.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; });
    }
    const sign = this.options.hints && !held ? sim.signs.find((s) => s.isNear(sim.player.position)) : null;
    this.set('sign', sign ? t(sign.text) : null, (text) => {
      this.sign.classList.toggle('show', Boolean(text));
      if (text) renderGlyphs(this.signText, text, this.doc);
    });
  }
}
