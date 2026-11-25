import { createPhysicsWorld, RAPIER } from '../Scripts/Physics.js';
import { Player } from '../Prefabs/Player.js';
import { Platform } from '../Prefabs/Platform.js';
import { Crate } from '../Prefabs/Crate.js';
import { ExitZone } from '../Prefabs/ExitZone.js';
import { TEST_ROOM_LAYOUT } from './testRoomLayout.js';

// física e regras da sala de teste sem render
// os testes usam direto
export class TestRoomSimulation {
  constructor(layout = TEST_ROOM_LAYOUT) {
    this.layout = layout;
    this.world = createPhysicsWorld();
    this.eventQueue = new RAPIER.EventQueue(true);

    this.platforms = layout.platforms.map((data) => new Platform(this.world, data));
    this.crates = layout.crates.map((data) => new Crate(this.world, data));
    this.exitZone = new ExitZone(this.world, layout.exit);
    this.player = new Player(this.world, layout.spawn);

    // roda uma vez quando a íris entra na saída
    this.onExitReached = null;
    this.ticks = 0;
  }

  // todos os prefabs que aparecem na tela
  get entities() {
    return [...this.platforms, ...this.crates, this.exitZone, this.player];
  }

  // um passo fixo > íris > rapier > sensores
  fixedUpdate(dt, input) {
    this.player.fixedUpdate(dt, input);
    this.world.step(this.eventQueue);
    this.ticks += 1;

    const exitHandle = this.exitZone.collider.handle;
    const playerHandle = this.player.collider.handle;
    this.eventQueue.drainCollisionEvents((handle1, handle2, started) => {
      const touchesExit = handle1 === exitHandle || handle2 === exitHandle;
      const touchesPlayer = handle1 === playerHandle || handle2 === playerHandle;
      if (started && touchesExit && touchesPlayer && this.exitZone.markReached()) {
        this.onExitReached?.();
      }
    });
  }

  syncViews() {
    this.entities.forEach((entity) => entity.syncView());
  }

  // libera a memória do wasm e da gpu
  dispose() {
    if (!this.world) return;
    this.entities.forEach((entity) => entity.dispose());
    this.eventQueue.free();
    this.world.free();
    this.world = null;
    this.eventQueue = null;
  }
}
