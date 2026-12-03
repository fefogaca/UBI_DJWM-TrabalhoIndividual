import RAPIER from '@dimforge/rapier2d-compat';

/** Passo físico fixo (60 Hz), partilhado pelo ciclo de jogo e pelo mundo Rapier. */
export const FIXED_TIMESTEP = 1 / 60;

/** Gravidade do mundo em m/s² (1 unidade = 1 metro; Y aponta para cima). */
export const GRAVITY = { x: 0, y: -25 };

let initPromise = null;

/** Inicializa o WASM do Rapier uma única vez. Tem de terminar antes de criar mundos. */
export function initPhysics() {
  initPromise ??= RAPIER.init();
  return initPromise;
}

/** Cria um mundo de física configurado com o passo fixo do jogo. */
export function createPhysicsWorld() {
  const world = new RAPIER.World(GRAVITY);
  world.timestep = FIXED_TIMESTEP;
  return world;
}

/**
 * Converte a descrição de um collider num sensor que gera eventos.
 *
 * Importante: com `ActiveCollisionTypes.DEFAULT` o Rapier só deteta pares em que
 * pelo menos um corpo é dinâmico. A personagem (e, mais tarde, o Eco) é um corpo
 * cinemático, por isso um sensor preso a um corpo fixo precisa de KINEMATIC_FIXED
 * para a "ver". O teste de integração cobre os dois casos.
 *
 * @param {RAPIER.ColliderDesc} desc
 * @returns {RAPIER.ColliderDesc}
 */
export function asSensor(desc) {
  return desc
    .setSensor(true)
    .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS)
    .setActiveCollisionTypes(
      RAPIER.ActiveCollisionTypes.DEFAULT | RAPIER.ActiveCollisionTypes.KINEMATIC_FIXED,
    );
}

export { RAPIER };
