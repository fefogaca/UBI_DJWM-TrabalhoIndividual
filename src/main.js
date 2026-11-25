import * as THREE from 'three';
import { initPhysics, FIXED_TIMESTEP } from './Scripts/Physics.js';
import { FixedStepLoop } from './Scripts/FixedStepLoop.js';
import { Input } from './Scripts/Input.js';
import { Hud } from './Scripts/Hud.js';
import { SceneManager } from './Scripts/SceneManager.js';
import { TestRoomScene } from './Scenes/TestRoomScene.js';

// começo > carrega o wasm do rapier cria o renderer e abre a sala de teste
// o loop separa a física do render
async function boot() {
  const loading = document.getElementById('loading');
  await initPhysics();

  const container = document.getElementById('game');
  const renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  const hud = new Hud();
  const loop = new FixedStepLoop({ step: FIXED_TIMESTEP, maxFrameDelta: 0.25, maxStepsPerFrame: 5 });
  let paused = false;
  let lastTime = performance.now();

  const setPaused = (value) => {
    paused = value;
    hud.setPaused(paused);
    input.clear();
    // voltando da pausa o tempo parado não conta
    loop.reset();
    lastTime = performance.now();
  };

  const input = new Input({
    onPause: () => setPaused(!paused),
    onRestart: () => {
      if (paused) return;
      scenes.restart();
      loop.reset();
    },
  });

  const scenes = new SceneManager({ renderer, input, hud });
  scenes.change((context) => new TestRoomScene(context));

  // só no npm run dev > acesso ao estado pelo console
  if (import.meta.env.DEV) window.__fabrica = { scenes, loop };

  window.addEventListener('resize', () => {
    renderer.setSize(container.clientWidth, container.clientHeight);
    scenes.resize(container.clientWidth, container.clientHeight);
  });

  // voltou pra aba então joga fora o tempo que ficou escondido
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      loop.reset();
      lastTime = performance.now();
    }
  });

  hud.show();
  loading.hidden = true;

  renderer.setAnimationLoop((now) => {
    const frameDelta = (now - lastTime) / 1000;
    lastTime = now;
    if (!paused) loop.advance(frameDelta, (dt) => scenes.fixedUpdate(dt));
    scenes.render(loop.alpha);
  });
}

boot().catch((error) => {
  document.getElementById('loading-text').textContent = 'Não foi possível iniciar o jogo.';
  console.error(error);
});
