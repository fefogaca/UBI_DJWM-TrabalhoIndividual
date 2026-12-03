import { LevelScene } from './LevelScene.js';
import { LEVELS } from '../Levels/index.js';
import { renderGlyphs, onDeviceChange, setDevice } from '../Scripts/Glyphs.js';
import { t, setLanguage, onLanguageChange } from '../Scripts/I18n.js';

const ECHO_LABEL = {
  unavailable: 'sem terminal',
  none: 'nenhum',
  recording: 'a gravar',
  replaying: 'a repetir',
  waiting: 'parado',
  holding: 'a segurar uma placa',
};

const FOCUSABLE = 'button:not([disabled]), input, a[href]';
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Fluxo do jogo: menu principal, escolha de fase, como jogar, créditos, pausa,
 * fase concluída, vitória e derrota. Os ecrãs são DOM (acessíveis por teclado);
 * as fases são cenas Three.js geridas pelo SceneManager.
 */
export class Game {
  constructor({ scenes, input, hud, audio, storage, loop, debug = null, doc = document }) {
    this.scenes = scenes;
    this.input = input;
    this.hud = hud;
    this.audio = audio;
    this.storage = storage;
    this.loop = loop;
    this.debug = debug;
    this.doc = doc;
    this.levelIndex = 0;
    this.runTime = 0;
    this.screenStack = [];
    this.screens = Object.fromEntries(
      ['menu', 'levels', 'howto', 'credits', 'settings', 'pause', 'complete', 'victory', 'defeat']
        .map((id) => [id, doc.getElementById(id)]),
    );
    this.intro = doc.getElementById('intro');
    this.bindButtons();
    this.bindKeyboard();
    this.bindTouch();
    this.bindSettings();
    this.syncSound();
    this.applySettings();
    this.renderHints();
    onDeviceChange(() => this.renderHints());
    onLanguageChange(() => this.relabel());
    this.setState('menu');
  }

  /** Estado visível no <body>: o overlay tátil só aparece durante o jogo. */
  setState(state) {
    this.state = state;
    this.doc.body.dataset.state = state;
  }

  /** Dicas fixas dos menus, desenhadas para o aparelho em uso. */
  renderHints() {
    this.doc.querySelectorAll('[data-hint]').forEach((el) => renderGlyphs(el, t(el.dataset.hint), this.doc));
  }

  /** Língua nova: volta a escrever os textos que o jogo gera (o HTML fixo já foi traduzido). */
  relabel() {
    this.renderMenu();
    this.renderHints();
    this.syncSound();
    if (this.screenStack.includes('levels')) this.renderLevelList();
    if (this.state === 'paused') this.fillPauseCard();
    this.hud.relabel();
    this.debug?.relabel();
  }

  get paused() {
    return this.state !== 'playing';
  }

  /* ---------------- ecrãs ---------------- */

  show(id, { push = false } = {}) {
    const current = this.screenStack.at(-1);
    if (current && !push) this.screens[current].hidden = true;
    if (!push) this.screenStack = [];
    if (push && current) this.screens[current].hidden = true;
    this.screenStack.push(id);
    this.screens[id].hidden = false;
    this.input.enabled = false;
    this.input.clear();
    if (id === 'levels') this.renderLevelList();
    if (id === 'menu') this.renderMenu();
    this.focusFirst(id);
  }

  back() {
    if (this.screenStack.length < 2) return false;
    const top = this.screenStack.pop();
    this.screens[top].hidden = true;
    const previous = this.screenStack.at(-1);
    this.screens[previous].hidden = false;
    this.focusFirst(previous);
    this.audio.play('ui');
    return true;
  }

  hideScreens() {
    for (const id of this.screenStack) this.screens[id].hidden = true;
    this.screenStack = [];
  }

  focusFirst(id) {
    const target = this.screens[id].querySelector('.primary:not([disabled])') ?? this.screens[id].querySelector(FOCUSABLE);
    target?.focus({ preventScroll: true });
  }

  renderMenu() {
    const play = this.screens.menu.querySelector('[data-action="play"]');
    const unlocked = this.storage.unlocked;
    play.querySelector('.nav-label').textContent = unlocked > 1 ? t('Continuar · Fase {n}', { n: unlocked }) : t('Jogar');
  }

  renderLevelList() {
    const list = this.doc.getElementById('level-list');
    list.replaceChildren(...LEVELS.map((level, i) => {
      const button = this.doc.createElement('button');
      button.type = 'button';
      const locked = level.number > this.storage.unlocked;
      button.disabled = locked;
      const best = this.storage.best(level.number);
      const name = this.doc.createElement('span');
      const number = this.doc.createElement('span');
      number.className = 'level-number';
      number.textContent = String(level.number).padStart(2, '0');
      name.append(number, t(level.name));
      const meta = this.doc.createElement('span');
      meta.className = 'level-meta';
      meta.textContent = locked ? t('bloqueada') : best ? t('melhor {time}', { time: formatTime(best) }) : t('por jogar');
      button.append(name, meta);
      button.addEventListener('click', () => {
        this.audio.play('ui:ok');
        this.runTime = 0;
        this.startLevel(i);
      });
      return button;
    }));
  }

  /* ---------------- fases ---------------- */

  startLevel(index) {
    this.levelIndex = index;
    const level = LEVELS[index];
    this.hideScreens();
    this.scenes.change((context) => new LevelScene(context, level, {
      onComplete: (sim) => this.completeLevel(sim),
      onDefeat: () => this.defeat(),
    }));
    this.setState('playing');
    this.input.enabled = true;
    this.input.clear();
    this.loop.reset();
    this.showIntro(level);
    this.audio.startMusic();
    this.doc.activeElement?.blur?.();
  }

  showIntro(level) {
    this.doc.getElementById('intro-number').textContent = t('Fase {n}', { n: level.number });
    this.doc.getElementById('intro-name').textContent = t(level.name);
    this.doc.getElementById('intro-text').textContent = t(level.intro);
    this.intro.hidden = true;
    void this.intro.offsetWidth;
    this.intro.hidden = false;
    // As dicas esperam que o título saia, para não ficarem por cima dele.
    this.hud.holdHints(3400);
    clearTimeout(this.introTimer);
    this.introTimer = setTimeout(() => { this.intro.hidden = true; }, 3300);
  }

  restartLevel() {
    this.startLevel(this.levelIndex);
  }

  completeLevel(sim) {
    const level = LEVELS[this.levelIndex];
    this.runTime += sim.seconds;
    // Com a depuração usada, a fase abre a seguinte mas não conta como recorde.
    this.storage.complete(level.number, sim.debug.used ? null : sim.seconds, LEVELS.length);
    this.setState('complete');
    this.audio.play('exit');
    if (this.levelIndex === LEVELS.length - 1) {
      this.doc.getElementById('victory-time').textContent = formatTime(this.runTime);
      this.show('victory');
      return;
    }
    this.doc.getElementById('complete-name').textContent = t(level.name);
    this.doc.getElementById('complete-time').textContent = formatTime(sim.seconds);
    this.doc.getElementById('complete-energy').textContent = `${sim.energy}/5`;
    const best = this.storage.best(level.number);
    this.doc.getElementById('complete-best').textContent = best ? formatTime(best) : '-';
    this.show('complete');
  }

  defeat() {
    this.setState('defeat');
    this.audio.play('defeat');
    this.show('defeat');
  }

  pause() {
    if (this.state !== 'playing') return;
    this.setState('paused');
    this.fillPauseCard();
    this.show('pause');
  }

  /** Cartão da pausa: onde estou, quanto tempo levo e o que falta fazer. */
  fillPauseCard() {
    const sim = this.scenes.current?.sim;
    const level = LEVELS[this.levelIndex];
    if (!sim) return;
    const set = (id, text) => { this.doc.getElementById(id).textContent = text; };
    set('pause-level-number', `${level.number}/${LEVELS.length}`);
    set('pause-level-name', t(level.name));
    set('pause-time', formatTime(sim.seconds));
    // As mesmas células de energia do HUD, para se ler de relance.
    const energy = this.doc.getElementById('pause-energy');
    energy.replaceChildren(...Array.from({ length: 5 }, (_, i) => {
      const cell = this.doc.createElement('span');
      if (i >= sim.energy) cell.className = 'empty';
      return cell;
    }));
    energy.setAttribute('aria-label', t('Energia {n} de 5', { n: sim.energy }));
    set('pause-echo', t(ECHO_LABEL[sim.echoStatus().mode] ?? '-'));
    set('pause-objective', t(sim.objective()));
  }

  resume() {
    if (this.state !== 'paused') return;
    this.hideScreens();
    this.setState('playing');
    this.input.enabled = true;
    this.input.clear();
    this.loop.reset();
    this.doc.activeElement?.blur?.();
  }

  goToMenu() {
    this.setState('menu');
    this.hud.hide();
    this.intro.hidden = true;
    this.audio.stopMusic();
    this.scenes.change((context) => new MenuBackdrop(context));
    this.show('menu');
  }

  /** Esc / P: pausa, retoma ou volta atrás nos submenus. */
  onPauseKey() {
    if (this.state === 'playing') {
      this.pause();
      return;
    }
    if (this.back()) return;
    if (this.state === 'paused') this.resume();
  }

  /** Botão B / círculo: volta atrás nos submenus ou sai da pausa. Na raiz do menu não faz nada. */
  onBackButton() {
    if (this.back()) return;
    if (this.state === 'paused') this.resume();
  }

  onRestartKey() {
    if (this.state === 'playing') this.restartLevel();
  }

  /* ---------------- ligações ---------------- */

  bindButtons() {
    const actions = {
      play: () => { this.runTime = 0; this.startLevel(Math.min(this.storage.unlocked, LEVELS.length) - 1); },
      levels: () => this.show('levels', { push: true }),
      howto: () => this.show('howto', { push: true }),
      // Também se abre na vitória final: empilha sempre, para o Voltar regressar a esse ecrã.
      credits: () => this.show('credits', { push: true }),
      back: () => this.back(),
      resume: () => this.resume(),
      restart: () => this.restartLevel(),
      menu: () => this.goToMenu(),
      next: () => this.startLevel(this.levelIndex + 1),
      mute: () => { this.audio.toggleMute(); this.syncSound(); },
      settings: () => this.show('settings', { push: true }),
      fullscreen: () => this.toggleFullscreen(),
      'reset-progress': (button) => this.resetProgress(button),
    };
    this.doc.querySelectorAll('.screen [data-action]').forEach((button) => {
      button.addEventListener('click', () => {
        this.audio.unlock();
        const action = button.dataset.action;
        if (action !== 'mute') this.audio.play('ui:ok');
        actions[action]?.(button);
      });
    });
    this.doc.querySelectorAll('[data-role="volume"]').forEach((slider) => {
      slider.addEventListener('input', () => {
        this.audio.unlock();
        this.audio.setVolume(Number(slider.value) / 100);
        this.syncSound();
        this.audio.play('ui');
      });
    });
  }

  syncSound() {
    const muted = this.storage.muted;
    this.doc.querySelectorAll('[data-action="mute"]').forEach((b) => {
      if (b.classList.contains('switch')) b.setAttribute('aria-checked', String(!muted));
      else b.setAttribute('aria-pressed', String(muted));
      b.setAttribute('aria-label', t(muted ? 'Som desligado' : 'Som ligado'));
    });
    this.doc.querySelectorAll('[data-role="volume"]').forEach((s) => {
      s.value = String(Math.round(this.storage.volume * 100));
    });
  }

  /* ---------------- definições ---------------- */

  bindSettings() {
    // Interruptores (cronómetro, dicas, tremor, movimento reduzido).
    this.doc.querySelectorAll('.switch[data-setting]').forEach((button) => {
      button.addEventListener('click', () => {
        const key = button.dataset.setting;
        this.storage.setSetting(key, !this.storage.setting(key));
        this.audio.play('ui');
        this.applySettings();
      });
    });
    // Escolha do zoom.
    this.doc.querySelectorAll('.segmented [data-setting]').forEach((button) => {
      button.addEventListener('click', () => {
        this.storage.setSetting(button.dataset.setting, button.dataset.value);
        this.audio.play('ui');
        this.applySettings();
      });
    });
    // Volumes da música e dos efeitos.
    this.doc.querySelectorAll('input[data-setting]').forEach((slider) => {
      slider.addEventListener('input', () => {
        this.audio.unlock();
        this.storage.setSetting(slider.dataset.setting, Number(slider.value) / 100);
        this.audio.applyVolume();
        if (slider.dataset.setting === 'sfx') this.audio.play('ui');
      });
    });
    this.doc.addEventListener('fullscreenchange', () => this.applySettings());
  }

  /** Passa as definições guardadas para o som, o HUD, a câmara e a página. */
  applySettings() {
    const { storage } = this;
    this.audio.applyVolume();
    this.hud.options = { timer: storage.setting('timer'), hints: storage.setting('hints') };
    this.doc.body.classList.toggle('reduced-motion', Boolean(storage.setting('reducedMotion')));
    this.debug?.setEnabled(Boolean(storage.setting('debug')));
    setLanguage(storage.setting('language'), this.doc);
    this.doc.querySelectorAll('.switch[data-setting]').forEach((b) => {
      b.setAttribute('aria-checked', String(Boolean(storage.setting(b.dataset.setting))));
    });
    this.doc.querySelectorAll('.segmented [data-setting]').forEach((b) => {
      b.setAttribute('aria-checked', String(storage.setting(b.dataset.setting) === b.dataset.value));
    });
    this.doc.querySelectorAll('input[data-setting]').forEach((s) => {
      s.value = String(Math.round(storage.setting(s.dataset.setting) * 100));
    });
    const full = Boolean(this.doc.fullscreenElement);
    this.doc.querySelectorAll('.switch[data-action="fullscreen"]').forEach((b) => b.setAttribute('aria-checked', String(full)));
    // O zoom muda a câmara da cena aberta (fase ou fundo do menu).
    const canvas = this.scenes.context.renderer.domElement;
    this.scenes.resize(canvas.clientWidth, canvas.clientHeight);
  }

  enterMobileFullscreen() {
    if (this.doc.fullscreenElement || !this.doc.documentElement.requestFullscreen) return;
    this.doc.documentElement.requestFullscreen({ navigationUI: 'hide' })
      .then(() => globalThis.screen?.orientation?.lock?.('landscape'))
      .catch(() => {});
  }

  toggleFullscreen() {
    if (this.doc.fullscreenElement) this.doc.exitFullscreen?.();
    else this.doc.documentElement.requestFullscreen?.().catch(() => {});
  }

  /** Apagar o progresso pede um segundo clique, para não acontecer sem querer. */
  resetProgress(button) {
    if (!button.classList.contains('confirm')) {
      button.classList.add('confirm');
      button.textContent = t('Carrega outra vez');
      clearTimeout(this.resetTimer);
      this.resetTimer = setTimeout(() => {
        button.classList.remove('confirm');
        button.textContent = t('Apagar progresso');
      }, 3000);
      return;
    }
    clearTimeout(this.resetTimer);
    this.storage.data.unlocked = 1;
    this.storage.data.best = {};
    this.storage.save();
    button.classList.remove('confirm');
    button.textContent = t('Progresso apagado');
  }

  /* ---------------- navegação (teclado e comando) ---------------- */

  /** Itens que se podem escolher no ecrã de cima. */
  focusables() {
    const id = this.screenStack.at(-1);
    return id ? [...this.screens[id].querySelectorAll(FOCUSABLE)] : [];
  }

  /** Mexe o foco para cima (-1) ou para baixo (1), dando a volta no fim. */
  moveFocus(step) {
    const items = this.focusables();
    if (!items.length) return;
    const index = items.indexOf(this.doc.activeElement);
    const next = index < 0 ? (step > 0 ? 0 : items.length - 1) : (index + step + items.length) % items.length;
    items[next].focus();
    this.audio.play('ui');
  }

  /** Esquerda/direita: mexe no controlo deslizante ou na escolha de zoom com foco. */
  adjust(step) {
    const el = this.doc.activeElement;
    if (el?.type === 'range') {
      el.value = String(Number(el.value) + step * Number(el.step || 5));
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const group = el?.closest?.('.segmented');
    if (group) {
      const options = [...group.querySelectorAll('button')];
      const next = options[options.indexOf(el) + step];
      if (next) { next.focus(); next.click(); }
    }
  }

  /** Botão A / cruz: carrega no item com foco (ou no principal, se nenhum tiver). */
  activate() {
    const el = this.doc.activeElement;
    const items = this.focusables();
    const target = items.includes(el) ? el : items[0];
    if (target && target.type !== 'range') target.click();
  }

  bindKeyboard() {
    let typed = [];
    this.doc.addEventListener('keydown', (event) => {
      this.audio.unlock();
      // Segredo: o código Konami no menu principal abre todas as fases.
      if (this.state === 'menu') {
        typed = [...typed, event.code].slice(-KONAMI.length);
        if (typed.join() === KONAMI.join()) {
          typed = [];
          this.storage.unlockAll(LEVELS.length);
          this.renderLevelList();
          this.renderMenu();
          this.audio.play('exit:open');
          this.toast(t('Código de fábrica aceite. As cinco fases estão abertas.'));
        }
      }
      if (!this.screenStack.length) return;
      if (event.code === 'ArrowDown' || event.code === 'ArrowUp') {
        event.preventDefault();
        this.moveFocus(event.code === 'ArrowDown' ? 1 : -1);
      }
    });
  }

  /** Aviso curto no fundo do ecrã (segredos e batotas). */
  toast(text) {
    const el = this.doc.getElementById('toast');
    el.textContent = text;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  /* ---------------- toque ---------------- */

  bindTouch() {
    const touch = this.doc.getElementById('touch');
    const show = () => {
      touch.hidden = false;
      setDevice('touch');
    };
    if (globalThis.matchMedia?.('(pointer: coarse)').matches) show();
    // Um toque no ecrã também liga o overlay (tablets com teclado, por exemplo).
    this.doc.addEventListener('touchstart', show, { passive: true });
    // No primeiro toque pede ecrã inteiro e tenta prender a horizontal. O browser
    // só deixa fazê-lo a partir de um gesto; no iPhone só funciona pelo ecrã inicial.
    this.doc.addEventListener('touchend', () => this.enterMobileFullscreen(), { once: true, passive: true });
    // Rodar para a vertical a meio de uma fase faz pausa (o aviso tapa o jogo).
    const portrait = globalThis.matchMedia?.('(pointer: coarse) and (orientation: portrait)');
    portrait?.addEventListener('change', (event) => { if (event.matches) this.pause(); });

    // Cruzeta: um só elemento, para se poder deslizar o dedo entre os lados.
    const dpad = touch.querySelector('[data-role="dpad"]');
    const steer = (event) => {
      event.preventDefault();
      const box = dpad.getBoundingClientRect();
      const right = event.clientX > box.left + box.width / 2;
      this.input.release(right ? 'left' : 'right');
      this.input.press(right ? 'right' : 'left');
      dpad.dataset.dir = right ? 'right' : 'left';
    };
    const stopSteer = () => {
      this.input.release('left');
      this.input.release('right');
      delete dpad.dataset.dir;
    };
    dpad.addEventListener('pointerdown', (event) => {
      this.audio.unlock();
      // A captura deixa o dedo deslizar para fora da cruzeta; se falhar, a cruzeta funciona na mesma.
      try { dpad.setPointerCapture(event.pointerId); } catch { /* ponteiro já terminou */ }
      if (this.state === 'playing') steer(event);
    });
    dpad.addEventListener('pointermove', (event) => {
      if (dpad.hasPointerCapture(event.pointerId) && this.state === 'playing') steer(event);
    });
    dpad.addEventListener('pointerup', stopSteer);
    dpad.addEventListener('pointercancel', stopSteer);

    touch.querySelectorAll('button').forEach((button) => {
      const action = button.dataset.action;
      const down = (event) => {
        event.preventDefault();
        this.audio.unlock();
        if (action === 'pause') {
          this.onPauseKey();
          return;
        }
        if (this.state !== 'playing') return;
        button.classList.add('active');
        this.input.press(action);
      };
      const up = () => {
        button.classList.remove('active');
        this.input.release(action);
      };
      button.addEventListener('pointerdown', down);
      button.addEventListener('pointerup', up);
      button.addEventListener('pointercancel', up);
      button.addEventListener('pointerleave', up);
    });
  }
}

/**
 * Fundo animado do menu: a sala do guardião da Torre de Comando, vista de
 * longe. A câmara desliza devagar, os elevadores e o guardião continuam a
 * trabalhar, e Íris fica de fora do enquadramento.
 */
export class MenuBackdrop {
  constructor(context) {
    const torre = LEVELS.find((level) => level.id === 'torre') ?? LEVELS[0];
    this.scene = new LevelScene(context, torre, { onComplete() {}, onDefeat() {} });
    this.time = 0;
  }

  render() {
    this.time += 1 / 60;
    const { camera } = this.scene;
    // Vai e vem entre a sala dos relés e a subida final.
    camera.position.x = 80 + Math.sin(this.time * 0.05) * 9;
    camera.position.y = 11.5;
    for (const entity of this.scene.sim.entities) entity.syncView?.(1 / 60);
    this.scene.background.follow(camera);
    this.scene.context.renderer.render(this.scene.scene, camera);
  }

  fixedUpdate(dt) {
    const { sim } = this.scene;
    sim.updateDevices(dt);
    // O guardião patrulha como na fase. Íris está longe, fora da vista dele.
    sim.guardian?.update(dt, { gravity: sim.gravity, predicate: sim.solidFilter(sim.guardian.handle, sim.player.handle), targets: [] });
    sim.world.step(sim.eventQueue);
    sim.eventQueue.drainCollisionEvents(() => {});
  }

  resize(width, height) {
    this.scene.resize(width, height);
  }

  dispose() {
    this.scene.dispose();
  }
}
