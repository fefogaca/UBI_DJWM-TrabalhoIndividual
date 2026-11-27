import RAPIER from '@dimforge/rapier2d-compat';

// passo fixo de 60 hz
export const FIXED_TIMESTEP = 1 / 60;

// gravidade em m/s² (1 unidade = 1 m e y pra cima)
export const GRAVITY = { x: 0, y: -25 };

let initPromise = null;

// inicia o wasm do rapier uma vez só antes de criar mundo
export function initPhysics() {
  initPromise ??= RAPIER.init();
  return initPromise;
}

// cria o mundo com o passo fixo do jogo
export function createPhysicsWorld() {
  const world = new RAPIER.World(GRAVITY);
  world.timestep = FIXED_TIMESTEP;
  return world;
}

// transforma o collider num sensor com eventos
// o DEFAULT só pega par com corpo dinâmico e aqui tudo é cinemático
// então o sensor fixo precisa de KINEMATIC_FIXED pra enxergar
export function asSensor(desc) {
  return desc
    .setSensor(true)
    .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS)
    .setActiveCollisionTypes(
      RAPIER.ActiveCollisionTypes.DEFAULT | RAPIER.ActiveCollisionTypes.KINEMATIC_FIXED,
    );
}

// sensor fixo num retângulo
export function createSensor(world, { x, y, halfWidth, halfHeight }) {
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y));
  const collider = world.createCollider(asSensor(RAPIER.ColliderDesc.cuboid(halfWidth, halfHeight)), body);
  return { body, collider };
}

// sobreposição de dois retângulos
export function boxesOverlap(a, b, margin = 0) {
  return Math.abs(a.x - b.x) < a.halfWidth + b.halfWidth + margin
    && Math.abs(a.y - b.y) < a.halfHeight + b.halfHeight + margin;
}

export { RAPIER };
