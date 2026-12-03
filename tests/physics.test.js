/*
 * Testes de integração da física: o código das fases (Rapier 2D em WASM) a
 * correr em Node, com passo fixo de 1/60 s, numa sala de testes pequena.
 */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { initPhysics, createPhysicsWorld, asSensor, RAPIER } from '../src/Scripts/Physics.js';
import { PLAYER } from '../src/Prefabs/Player.js';
import { LevelSimulation } from '../src/Scenes/LevelSimulation.js';
import { physicsRoom, run, withLevel } from './helpers/rooms.js';

before(async () => {
  await initPhysics();
});

const room = physicsRoom();
const withRoom = (fn) => withLevel(room, fn);

test('gravidade: Íris cai e fica apoiada no chão', () => {
  withRoom((sim) => {
    sim.player.teleport(3.5, 4);
    run(sim, 60);
    assert.equal(sim.player.grounded, true);
    assert.ok(Math.abs(sim.player.position.y - (1 + PLAYER.halfHeight)) < 0.05, `y=${sim.player.position.y}`);
    assert.equal(sim.player.state, 'idle');
  });
});

test('corrida em chão plano não perde passos, qualquer que seja o tempo parado antes', () => {
  // O estado inicial do controlador depende de quanto tempo Íris esteve parada;
  // por isso a corrida é verificada depois de vários tempos de espera.
  for (let warmup = 30; warmup <= 110; warmup += 4) {
    withRoom((sim) => {
      run(sim, warmup);
      const startX = sim.player.position.x;
      for (let i = 0; i < 50; i += 1) {
        const before = sim.player.position.x;
        run(sim, 1, { moveX: 1 });
        assert.ok(sim.player.position.x - before > 1e-3, `paragem em x=${before.toFixed(2)} (espera ${warmup})`);
        assert.equal(sim.player.state, 'run');
      }
      assert.ok(Math.abs(sim.player.position.x - startX - 5) < 0.02); // 50 × 0,1 m
    });
  }
});

test('salto só com apoio: pedido no ar é ignorado, no chão sobe ~2,4 m', () => {
  withRoom((sim) => {
    run(sim, 30);
    const ground = sim.player.position.y;
    run(sim, 1, { jump: true });
    let apex = ground;
    for (let i = 0; i < 60; i += 1) {
      run(sim, 1, { jump: i === 10 }); // segundo pedido a meio do salto
      apex = Math.max(apex, sim.player.position.y);
    }
    assert.ok(apex - ground > 2.2 && apex - ground < 2.6, `altura ${apex - ground}`);
    assert.equal(sim.player.grounded, true);
  });
});

test('colisão: a caminhar para a direita, o bloco de 1 m trava Íris', () => {
  withRoom((sim) => {
    run(sim, 30);
    run(sim, 120, { moveX: 1 });
    assert.ok(Math.abs(sim.player.position.x - (10 - PLAYER.halfWidth)) < 0.03, `x=${sim.player.position.x}`);
    assert.equal(sim.player.state, 'idle');
  });
});

test('encostada a uma parede, Íris continua a poder saltar para cima do bloco', () => {
  withRoom((sim) => {
    run(sim, 30);
    run(sim, 120, { moveX: 1 });
    run(sim, 1, { moveX: 1, jump: true });
    run(sim, 60, { moveX: 1 });
    assert.ok(sim.player.position.x > 10.3, `x=${sim.player.position.x}`);
  });
});

test('teto: saltar por baixo da plataforma trava a subida (também a correr)', () => {
  withRoom((sim) => {
    sim.player.teleport(16.5, 1.61);
    run(sim, 10);
    run(sim, 1, { jump: true, moveX: 1 });
    let top = 0;
    for (let i = 0; i < 40; i += 1) {
      run(sim, 1, { moveX: i < 10 ? 1 : 0 });
      top = Math.max(top, sim.player.position.y + PLAYER.halfHeight);
    }
    assert.ok(top <= 4.001, `cabeça a ${top}`);
    assert.equal(sim.player.grounded, true);
  });
});

test('a subir junto à esquina do bloco não há apoio (sem salto duplo)', () => {
  withRoom((sim) => {
    run(sim, 30);
    run(sim, 120, { moveX: 1 });
    run(sim, 1, { jump: true });
    for (let i = 0; i < 20; i += 1) {
      run(sim, 1, { moveX: 1 });
      if (sim.player.mover.velocity.y > 0) assert.equal(sim.player.grounded, false, `apoio falso no tick ${i}`);
    }
  });
});

test('plataforma: Íris pousa por cima da plataforma suspensa', () => {
  withRoom((sim) => {
    sim.player.teleport(16.5, 7);
    run(sim, 60);
    assert.equal(sim.player.grounded, true);
    assert.ok(Math.abs(sim.player.position.y - (5 + PLAYER.halfHeight)) < 0.05);
  });
});

test('percurso jogável: do início à saída só com input (o bloco salta-se)', () => {
  withRoom((sim) => {
    run(sim, 30);
    for (let i = 0; i < 600 && !sim.completed; i += 1) {
      const x = sim.player.position.x;
      run(sim, 1, { moveX: 1, jump: x > 8.8 && x < 9.6 });
    }
    assert.equal(sim.completed, true);
    assert.ok(sim.events.includes('exit'));
  });
});

/** Profundidade máxima de sobreposição entre Íris e as células sólidas. */
function penetration(sim) {
  const { x, y } = sim.player.position;
  const { solid } = sim.parsed;
  let deepest = 0;
  for (let cy = Math.floor(y - 1); cy <= Math.ceil(y + 1); cy += 1) {
    for (let cx = Math.floor(x - 1); cx <= Math.ceil(x + 1); cx += 1) {
      if (!solid[cy]?.[cx]) continue;
      const overlapX = Math.min(x + PLAYER.halfWidth, cx + 1) - Math.max(x - PLAYER.halfWidth, cx);
      const overlapY = Math.min(y + PLAYER.halfHeight, cy + 1) - Math.max(y - PLAYER.halfHeight, cy);
      if (overlapX > 0 && overlapY > 0) deepest = Math.max(deepest, Math.min(overlapX, overlapY));
    }
  }
  return deepest;
}

test('inputs aleatórios (semente fixa) nunca deixam Íris entrar nos blocos', () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    withRoom((sim) => {
      sim.player.teleport(1.5 + random() * 28, 1.7 + random() * 8);
      if (penetration(sim) > 0) return; // ponto inicial inválido
      let moveX = 0;
      let hold = 0;
      for (let i = 0; i < 240; i += 1) {
        if (hold-- <= 0) {
          moveX = [-1, 0, 1][Math.floor(random() * 3)];
          hold = 10 + random() * 40;
        }
        run(sim, 1, { moveX, jump: random() < 0.05 });
        const depth = penetration(sim);
        assert.ok(depth < 0.005, `penetração ${depth.toFixed(3)} m na tentativa ${attempt}, tick ${i}`);
      }
    });
  }
});

test('contraprova: com ActiveCollisionTypes.DEFAULT o sensor fixo ignora o corpo cinemático', () => {
  const world = createPhysicsWorld();
  const queue = new RAPIER.EventQueue(true);
  try {
    const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const defaultSensor = world.createCollider(
      RAPIER.ColliderDesc.cuboid(1, 1).setSensor(true).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),
      fixed,
    );
    const configuredSensor = world.createCollider(asSensor(RAPIER.ColliderDesc.cuboid(1, 1)), fixed);
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(5, 0));
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.3, 0.5), body);

    const started = new Set();
    for (let i = 0; i < 3; i += 1) world.step(queue);
    body.setNextKinematicTranslation({ x: 0, y: 0 });
    for (let i = 0; i < 3; i += 1) {
      world.step(queue);
      queue.drainCollisionEvents((h1, h2, isStart) => {
        if (isStart) [h1, h2].forEach((h) => started.add(h));
      });
    }
    assert.equal(started.has(defaultSensor.handle), false);
    assert.equal(started.has(configuredSensor.handle), true);
  } finally {
    queue.free();
    world.free();
  }
});

test('reiniciar repetidamente liberta os recursos sem erros', () => {
  for (let i = 0; i < 50; i += 1) {
    const sim = new LevelSimulation(room);
    run(sim, 5);
    sim.dispose();
    sim.dispose(); // idempotente
    assert.equal(sim.world, null);
  }
});
