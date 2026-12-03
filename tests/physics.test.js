/*
 * Testes de integração da física: o mesmo código da sala de teste (Rapier 2D
 * em WASM) a correr em Node, com passo fixo de 1/60 s.
 */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { initPhysics, createPhysicsWorld, asSensor, RAPIER, FIXED_TIMESTEP } from '../src/Scripts/Physics.js';
import { TestRoomSimulation } from '../src/Scenes/TestRoomSimulation.js';
import { PLAYER_HALF_HEIGHT, PLAYER_HALF_WIDTH } from '../src/Prefabs/Player.js';
import { TEST_ROOM_LAYOUT } from '../src/Scenes/testRoomLayout.js';

const IDLE = { moveX: 0, jump: false };

before(async () => {
  await initPhysics();
});

/** Corre `ticks` passos fixos com o input dado (função ou objeto). */
function run(simulation, ticks, input = IDLE) {
  for (let i = 0; i < ticks; i += 1) {
    simulation.fixedUpdate(FIXED_TIMESTEP, typeof input === 'function' ? input(i) : input);
  }
}

function withRoom(fn) {
  const simulation = new TestRoomSimulation();
  try {
    fn(simulation);
  } finally {
    simulation.dispose();
  }
}

test('gravidade: Íris cai e fica apoiada no chão', () => {
  withRoom((sim) => {
    assert.equal(sim.player.grounded, false);
    run(sim, 60);
    assert.equal(sim.player.grounded, true);
    assert.ok(Math.abs(sim.player.position.y - PLAYER_HALF_HEIGHT) < 0.05, `y=${sim.player.position.y}`);
    assert.equal(sim.player.state, 'idle');
  });
});

test('corrida em chão plano não perde passos, qualquer que seja o tempo parado antes', () => {
  // O estado inicial do controlador depende de quanto tempo Íris esteve parada;
  // por isso a corrida é verificada depois de vários tempos de espera.
  for (let warmup = 30; warmup <= 150; warmup += 4) {
    withRoom((sim) => {
      run(sim, warmup);
      const startX = sim.player.position.x;
      for (let i = 0; i < 160; i += 1) {
        const before = sim.player.position.x;
        run(sim, 1, { moveX: 1, jump: false });
        assert.ok(sim.player.position.x - before > 1e-3, `paragem em x=${before.toFixed(2)} (espera ${warmup})`);
        assert.equal(sim.player.state, 'run');
      }
      assert.ok(Math.abs(sim.player.position.x - startX - 16) < 0.02); // 160 × 0,1 m
    });
  }
});

test('salto só com apoio: pedido no ar é ignorado, no chão sobe ~2,4 m', () => {
  withRoom((sim) => {
    // Primeiro tick: ainda no ar (spawn acima do chão) → não pode saltar.
    run(sim, 1);
    const yBefore = sim.player.position.y;
    run(sim, 1, { moveX: 0, jump: true });
    assert.ok(sim.player.velocity.y <= 0, 'não ganhou velocidade para cima no ar');
    assert.ok(sim.player.position.y <= yBefore);

    run(sim, 60); // aterra
    const groundY = sim.player.position.y;
    run(sim, 1, { moveX: 0, jump: true });
    let peak = groundY;
    for (let i = 0; i < 60; i += 1) {
      run(sim, 1);
      peak = Math.max(peak, sim.player.position.y);
      if (i === 5) assert.equal(sim.player.state, 'jump');
    }
    const height = peak - groundY;
    assert.ok(height > 2.2 && height < 2.6, `altura do salto ${height.toFixed(2)} m`);
    assert.equal(sim.player.grounded, true, 'voltou a aterrar');
  });
});

test('colisão: a caminhar para a direita, o bloco trava Íris', () => {
  withRoom((sim) => {
    run(sim, 60);
    run(sim, 240, { moveX: 1, jump: false }); // 4 s a 6 m/s chegaria a x≈26
    const blockLeftFace = 20; // bloco centrado em x=21 com meia-largura 1
    const x = sim.player.position.x;
    assert.ok(x <= blockLeftFace - PLAYER_HALF_WIDTH + 0.05, `x=${x}`);
    assert.ok(x > blockLeftFace - 1, `chegou ao bloco (x=${x})`);
    assert.equal(sim.player.state, 'idle', 'encostada ao bloco não está a correr');
  });
});

test('encostada a uma parede, Íris continua a poder saltar para cima do bloco', () => {
  withRoom((sim) => {
    run(sim, 60);
    run(sim, 240, { moveX: 1, jump: false }); // encostada ao bloco
    assert.equal(sim.player.grounded, true, 'encostada à parede continua apoiada no chão');
    run(sim, 1, { moveX: 1, jump: true });
    let landedOnBlock = false;
    for (let i = 0; i < 60 && !landedOnBlock; i += 1) {
      run(sim, 1, { moveX: 1, jump: false });
      landedOnBlock = sim.player.grounded && sim.player.position.y > 2;
    }
    assert.ok(landedOnBlock, `aterrou no bloco (x=${sim.player.position.x}, y=${sim.player.position.y})`);
  });
});

test('teto: saltar por baixo de uma plataforma trava a subida (também a correr)', () => {
  for (const moveX of [0, 1]) {
    withRoom((sim) => {
      sim.player.teleport(9.5, PLAYER_HALF_HEIGHT + 0.05); // por baixo da plataforma alta (base y=3,1)
      run(sim, 30);
      run(sim, 1, { moveX, jump: true });
      let peak = 0;
      for (let i = 0; i < 20; i += 1) {
        run(sim, 1, { moveX, jump: false });
        peak = Math.max(peak, sim.player.position.y + PLAYER_HALF_HEIGHT);
      }
      assert.ok(peak <= 3.1 + 0.02, `a cabeça não atravessa a plataforma (topo=${peak.toFixed(3)}, moveX=${moveX})`);
    });
  }
});

test('a subir junto à esquina do bloco não há apoio (sem salto duplo)', () => {
  withRoom((sim) => {
    run(sim, 60);
    run(sim, 240, { moveX: 1, jump: false }); // encostada ao bloco
    run(sim, 1, { moveX: 1, jump: true });
    for (let i = 0; i < 25; i += 1) {
      run(sim, 1, { moveX: 1, jump: true }); // tenta saltar outra vez em cada tick
      if (sim.player.velocity.y > 0) assert.equal(sim.player.grounded, false, `tick ${i}`);
    }
    assert.ok(sim.player.velocity.y < 11 * 0.9, 'não recebeu um segundo impulso');
  });
});

test('plataforma: Íris pousa por cima de uma plataforma', () => {
  withRoom((sim) => {
    sim.player.teleport(6, 4); // por cima da plataforma baixa (topo y=2)
    run(sim, 60);
    assert.equal(sim.player.grounded, true);
    assert.ok(Math.abs(sim.player.position.y - (2 + PLAYER_HALF_HEIGHT)) < 0.05);
  });
});

test('caixa dinâmica cai pela gravidade do Rapier e assenta na plataforma', () => {
  withRoom((sim) => {
    const [crate] = sim.crates;
    const startY = crate.body.translation().y;
    run(sim, 180);
    const y = crate.body.translation().y;
    assert.ok(y < startY);
    assert.ok(Math.abs(y - (3.6 + 0.4)) < 0.05, `caixa em y=${y}`); // assente na plataforma alta
  });
});

test('sensor de saída deteta a personagem cinemática e dispara uma vez', () => {
  withRoom((sim) => {
    let calls = 0;
    sim.onExitReached = () => (calls += 1);
    sim.player.teleport(26, 3 + PLAYER_HALF_HEIGHT + 0.05); // na varanda
    run(sim, 30);
    assert.equal(sim.exitZone.reached, false);
    run(sim, 90, { moveX: 1, jump: false }); // entra e permanece na saída
    assert.equal(sim.exitZone.reached, true);
    assert.equal(calls, 1);
  });
});

test('percurso jogável: do spawn à saída só com input (degrau → varanda)', () => {
  withRoom((sim) => {
    let reached = false;
    sim.onExitReached = () => (reached = true);
    run(sim, 60); // aterra
    // "Jogador" simples: corre para a direita e salta (só quando apoiada) junto
    // ao bloco e à beira do bloco, para chegar à varanda da saída.
    const policy = () => {
      const { x, y } = sim.player.position;
      const nearBlock = x > 18.2 && y < 1;
      const blockEdge = x > 21.4 && y > 2 && y < 3;
      return { moveX: 1, jump: sim.player.grounded && (nearBlock || blockEdge) };
    };
    for (let i = 0; i < 600 && !reached; i += 1) run(sim, 1, policy);
    assert.equal(reached, true, `posição final x=${sim.player.position.x}, y=${sim.player.position.y}`);
  });
});

/** Profundidade máxima de sobreposição entre Íris e os blocos estáticos da sala. */
function penetration({ x, y }) {
  let deepest = 0;
  for (const box of TEST_ROOM_LAYOUT.platforms) {
    const overlapX = Math.min(x + PLAYER_HALF_WIDTH, box.x + box.halfWidth) - Math.max(x - PLAYER_HALF_WIDTH, box.x - box.halfWidth);
    const overlapY = Math.min(y + PLAYER_HALF_HEIGHT, box.y + box.halfHeight) - Math.max(y - PLAYER_HALF_HEIGHT, box.y - box.halfHeight);
    if (overlapX > 0 && overlapY > 0) deepest = Math.max(deepest, Math.min(overlapX, overlapY));
  }
  return deepest;
}

test('inputs aleatórios (semente fixa) nunca deixam Íris entrar nos blocos', () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    withRoom((sim) => {
      sim.player.teleport(1 + random() * 29, 1 + random() * 8);
      if (penetration(sim.player.position) > 0) return; // ponto inicial inválido
      let moveX = 0;
      let hold = 0;
      for (let i = 0; i < 240; i += 1) {
        if (hold-- <= 0) {
          moveX = [-1, 0, 1][Math.floor(random() * 3)];
          hold = 10 + random() * 40;
        }
        run(sim, 1, { moveX, jump: random() < 0.05 });
        const depth = penetration(sim.player.position);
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
    const sim = new TestRoomSimulation();
    run(sim, 5);
    sim.dispose();
    sim.dispose(); // idempotente
    assert.equal(sim.world, null);
  }
});
