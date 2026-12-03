import * as THREE from 'three';
// Chakra Petch (OFL-1.1), servida com o jogo: só o alfabeto latino e os pesos usados.
import '@fontsource/chakra-petch/latin-400.css';
import '@fontsource/chakra-petch/latin-500.css';
import '@fontsource/chakra-petch/latin-700.css';
import { initPhysics, FIXED_TIMESTEP } from './Scripts/Physics.js';
import { FixedStepLoop } from './Scripts/FixedStepLoop.js';
import { Input } from './Scripts/Input.js';
import { Hud } from './Scripts/Hud.js';
import { SceneManager } from './Scripts/SceneManager.js';
import { Storage } from './Scripts/Storage.js';
import { AudioFx } from './Scripts/AudioFx.js';
import { loadTextures } from './Scripts/Assets.js';
import { GamepadInput } from './Scripts/Gamepad.js';
import { DebugPanel } from './Scripts/DebugPanel.js';
import { t, translateDom } from './Scripts/I18n.js';
import { LEVELS } from './Levels/index.js';
import { Game, MenuBackdrop } from './Scenes/Game.js';

/**
 * Arranque: inicializa o WASM do Rapier e carrega as texturas, cria o renderer
 * e abre o menu principal. O ciclo principal separa a física (passo fixo de
 * 1/60 s) do render (cada frame do browser).
 */
async function boot() {
  const [, textures] = await Promise.all([initPhysics(), loadTextures()]);

  const container = document.getElementById('game');
  const renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const storage = new Storage();
  const audio = new AudioFx(storage);
  const hud = new Hud();
  const loop = new FixedStepLoop({ step: FIXED_TIMESTEP, maxFrameDelta: 0.25, maxStepsPerFrame: 5 });
  let game = null;

  const input = new Input({
    onPause: () => game?.onPauseKey(),
    onRestart: () => game?.onRestartKey(),
  });

  const gamepad = new GamepadInput({
    input,
    inGame: () => game.state === 'playing',
    navigate: (step) => game.moveFocus(step),
    adjust: (step) => game.adjust(step),
    activate: () => game.activate(),
    pause: () => game.onPauseKey(),
    back: () => game.onBackButton(),
  });
  const scenes = new SceneManager({ renderer, input, hud, audio, textures, storage, gamepad });
  const debug = new DebugPanel({
    actions: {
      previous: () => game.startLevel(Math.max(0, game.levelIndex - 1)),
      next: () => game.startLevel(Math.min(LEVELS.length - 1, game.levelIndex + 1)),
      finish: () => scenes.current?.finishNow?.(),
      unlockAll: () => { storage.unlockAll(LEVELS.length); game.renderLevelList(); game.renderMenu(); },
    },
  });
  scenes.context.debug = debug.state;
  translateDom(document.body); // regista os textos do HTML antes de o jogo os mudar
  game = new Game({ scenes, input, hud, audio, storage, loop, debug });
  scenes.change((context) => new MenuBackdrop(context));
  game.show('menu');

  // Só em `npm run dev`: acesso ao estado para testes no browser (não entra na build).
  if (import.meta.env.DEV) window.__fabrica = { game, scenes, loop, input };

  window.addEventListener('resize', () => {
    renderer.setSize(container.clientWidth, container.clientHeight);
    scenes.resize(container.clientWidth, container.clientHeight);
  });

  // Separador escondido: pausa o jogo e descarta o tempo em que esteve fora.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) game.pause();
    loop.reset();
    lastTime = performance.now();
  });

  document.getElementById('loading').hidden = true;

  let lastTime = performance.now();
  renderer.setAnimationLoop((now) => {
    const frameDelta = (now - lastTime) / 1000;
    lastTime = now;
    gamepad.poll(Math.min(frameDelta, 0.1));
    // A velocidade do tempo do painel de depuração estica ou encolhe o tempo simulado.
    const scaled = game.state === 'playing' ? frameDelta * debug.state.timeScale : frameDelta;
    if (game.state === 'playing' || game.state === 'menu') loop.advance(scaled, (dt) => scenes.fixedUpdate(dt));
    else loop.reset();
    scenes.render(loop.alpha);
    debug.update(scenes.current, frameDelta);
  });
}

boot().catch((error) => {
  document.getElementById('loading-text').textContent = t('Não foi possível iniciar o jogo. Experimenta recarregar a página.');
  console.error(error);
});
