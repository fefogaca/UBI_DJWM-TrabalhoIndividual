import { LevelScene } from './LevelScene.js';
import { LEVELS } from '../Levels/index.js';
import { imageUrl } from '../Scripts/Assets.js';

const FOCUSABLE = 'button:not([disabled]), input';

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
  constructor({ scenes, input, hud, audio, storage, loop, doc = document }) {
    this.scenes = scenes;
    this.input = input;
    this.hud = hud;
    this.audio = audio;
    this.storage = storage;
    this.loop = loop;
    this.doc = doc;
    this.state = 'menu';
    this.levelIndex = 0;
    this.runTime = 0;
    this.screenStack = [];
    this.screens = Object.fromEntries(
      ['menu', 'levels', 'howto', 'credits', 'pause', 'complete', 'victory', 'defeat']
        .map((id) => [id, doc.getElementById(id)]),
    );
    this.intro = doc.getElementById('intro');
    doc.getElementById('menu-logo').src = imageUrl('logo');
    this.bindButtons();
    this.bindKeyboard();
    this.bindTouch();
    this.syncSound();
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
    play.textContent = unlocked > 1 ? `Continuar · Fase ${unlocked}` : 'Jogar';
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
      name.textContent = `${level.number}. ${level.name}`;
      const meta = this.doc.createElement('span');
      meta.className = 'level-meta';
      meta.textContent = locked ? 'bloqueada' : best ? `melhor ${formatTime(best)}` : 'por jogar';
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
    this.state = 'playing';
    this.input.enabled = true;
    this.input.clear();
    this.loop.reset();
    this.showIntro(level);
    this.audio.startMusic();
    this.doc.activeElement?.blur?.();
  }

  showIntro(level) {
    this.doc.getElementById('intro-number').textContent = `Fase ${level.number}`;
    this.doc.getElementById('intro-name').textContent = level.name;
    this.doc.getElementById('intro-text').textContent = level.intro;
    this.intro.hidden = true;
    void this.intro.offsetWidth;
    this.intro.hidden = false;
    clearTimeout(this.introTimer);
    this.introTimer = setTimeout(() => { this.intro.hidden = true; }, 3300);
  }

  restartLevel() {
    this.startLevel(this.levelIndex);
  }

  completeLevel(sim) {
    const level = LEVELS[this.levelIndex];
    this.runTime += sim.seconds;
    this.storage.complete(level.number, sim.seconds, LEVELS.length);
    this.state = 'complete';
    this.audio.play('exit');
    if (this.levelIndex === LEVELS.length - 1) {
      this.doc.getElementById('victory-time').textContent = formatTime(this.runTime);
      this.show('victory');
      return;
    }
    this.doc.getElementById('complete-name').textContent = level.name;
    this.doc.getElementById('complete-time').textContent = formatTime(sim.seconds);
    this.doc.getElementById('complete-energy').textContent = `${sim.energy}/5`;
    const best = this.storage.best(level.number);
    this.doc.getElementById('complete-best').textContent = best ? formatTime(best) : '—';
    this.show('complete');
  }

  defeat() {
    this.state = 'defeat';
    this.audio.play('defeat');
    this.show('defeat');
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.show('pause');
  }

  resume() {
    if (this.state !== 'paused') return;
    this.hideScreens();
    this.state = 'playing';
    this.input.enabled = true;
    this.input.clear();
    this.loop.reset();
    this.doc.activeElement?.blur?.();
  }

  goToMenu() {
    this.state = 'menu';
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

  onRestartKey() {
    if (this.state === 'playing') this.restartLevel();
  }

  /* ---------------- ligações ---------------- */

  bindButtons() {
    const actions = {
      play: () => { this.runTime = 0; this.startLevel(Math.min(this.storage.unlocked, LEVELS.length) - 1); },
      levels: () => this.show('levels', { push: true }),
      howto: () => this.show('howto', { push: true }),
      credits: () => this.show('credits', { push: this.state !== 'complete' }),
      back: () => this.back(),
      resume: () => this.resume(),
      restart: () => this.restartLevel(),
      menu: () => this.goToMenu(),
      next: () => this.startLevel(this.levelIndex + 1),
      mute: () => { this.audio.toggleMute(); this.syncSound(); },
    };
    this.doc.querySelectorAll('.screen [data-action]').forEach((button) => {
      button.addEventListener('click', () => {
        this.audio.unlock();
        const action = button.dataset.action;
        if (action !== 'mute') this.audio.play('ui:ok');
        actions[action]?.();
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
      b.textContent = muted ? 'Som: desligado' : 'Som: ligado';
      b.setAttribute('aria-pressed', String(muted));
    });
    this.doc.querySelectorAll('[data-role="volume"]').forEach((s) => {
      s.value = String(Math.round(this.storage.volume * 100));
    });
  }

  /** Setas para cima/baixo percorrem os botões do ecrã ativo. */
  bindKeyboard() {
    this.doc.addEventListener('keydown', (event) => {
      this.audio.unlock();
      const id = this.screenStack.at(-1);
      if (!id || !['ArrowUp', 'ArrowDown'].includes(event.code)) return;
      const items = [...this.screens[id].querySelectorAll(FOCUSABLE)];
      if (!items.length) return;
      event.preventDefault();
      const index = items.indexOf(this.doc.activeElement);
      const step = event.code === 'ArrowDown' ? 1 : -1;
      items[(index + step + items.length) % items.length].focus();
      this.audio.play('ui');
    });
  }

  bindTouch() {
    const touch = this.doc.getElementById('touch');
    if (!globalThis.matchMedia?.('(pointer: coarse)').matches) return;
    touch.hidden = false;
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

/** Fundo animado do menu: a primeira fase vista de longe, sem jogador a mexer. */
export class MenuBackdrop {
  constructor(context) {
    this.scene = new LevelScene(context, LEVELS[0], { onComplete() {}, onDefeat() {} });
    this.time = 0;
  }

  render() {
    this.time += 1 / 60;
    const { camera } = this.scene;
    camera.position.x = 30 + Math.sin(this.time * 0.05) * 20;
    camera.position.y = 7;
    for (const entity of this.scene.sim.entities) entity.syncView?.(1 / 60);
    this.scene.background.follow(camera);
    this.scene.context.renderer.render(this.scene.scene, camera);
  }

  fixedUpdate(dt) {
    // Só os dispositivos se mexem (elevadores, portas); Íris fica parada.
    this.scene.sim.updateDevices(dt);
  }

  resize(width, height) {
    this.scene.resize(width, height);
  }

  dispose() {
    this.scene.dispose();
  }
}
