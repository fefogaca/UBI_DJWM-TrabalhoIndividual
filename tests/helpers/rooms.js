import { MapBuilder } from '../../src/Scripts/LevelLoader.js';
import { LevelSimulation } from '../../src/Scenes/LevelSimulation.js';
import { FIXED_TIMESTEP } from '../../src/Scripts/Physics.js';

export const IDLE = { moveX: 0, jump: false, interact: false };

// roda ticks passos com o input dado
export function run(sim, ticks, input = IDLE) {
  for (let i = 0; i < ticks; i += 1) {
    const value = typeof input === 'function' ? input(i) : input;
    sim.fixedUpdate(FIXED_TIMESTEP, { ...IDLE, ...value });
  }
}

// cria a simulação roda o teste e sempre libera o wasm
export function withLevel(level, fn) {
  const sim = new LevelSimulation(level);
  try {
    return fn(sim);
  } finally {
    sim.dispose();
  }
}

// sala de teste > chão bloco plataforma e saída
export function physicsRoom() {
  const map = new MapBuilder(32, 12).frame();
  map.put(3, 1, 'P');
  map.fill(10, 1, 2, 1); // bloco de 1 m
  map.fill(15, 4, 4, 1); // plataforma suspensa (topo 5 m base 4 m)
  map.put(27, 1, 'X');
  return { id: 'teste', number: 0, name: 'Sala de testes', map: map.rows(), devices: {} };
}
