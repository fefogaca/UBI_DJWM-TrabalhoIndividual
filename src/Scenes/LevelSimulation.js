import { createPhysicsWorld, RAPIER, boxesOverlap } from '../Scripts/Physics.js';
import { parseLevelMap } from '../Scripts/LevelLoader.js';
import { EchoRecorder } from '../Scripts/EchoRecorder.js';
import { TileMap } from '../Prefabs/TileMap.js';
import { Player, PLAYER } from '../Prefabs/Player.js';
import { Crate, CRATE_HALF } from '../Prefabs/Crate.js';
import { Plate } from '../Prefabs/Plate.js';
import { Door } from '../Prefabs/Door.js';
import { Lift } from '../Prefabs/Lift.js';
import { Terminal } from '../Prefabs/Terminal.js';
import { Dispenser } from '../Prefabs/Dispenser.js';
import { Checkpoint } from '../Prefabs/Checkpoint.js';
import { ExitDoor } from '../Prefabs/ExitDoor.js';
import { Echo } from '../Prefabs/Echo.js';
import { Guardian } from '../Prefabs/Guardian.js';
import { Coil } from '../Prefabs/Coil.js';
import { Relay } from '../Prefabs/Relay.js';
import { Sign } from '../Prefabs/Sign.js';
import { Wire } from '../Prefabs/Wire.js';

export const MAX_ENERGY = 5;
const FLY_SPEED = 9; // m/s do voo de debug
const RESPAWN_DELAY_TICKS = 36; // animação de dano antes de renascer
const INVULNERABLE_TICKS = 90;
const MIN_ECHO_TICKS = 12; // gravação curta demais é ignorada

// física e regras da fase sem render nem dom
// a cena desenha e os testes usam direto
// cada fixedUpdate é um passo de 1/60 s
// 1 dispositivos leem os sinais
// 2 interação com e (eco caixa repositor)
// 3 movimento > elevadores caixas e íris
// 4 eco e guardião
// 5 world.step() do rapier
// 6 sensores dano e respawn
// os eventos do passo ficam em events pra cena tocar som
export class LevelSimulation {
  constructor(level) {
    this.level = level;
    this.parsed = parseLevelMap(level.map);
    this.world = createPhysicsWorld();
    this.eventQueue = new RAPIER.EventQueue(true);
    this.gravity = this.world.gravity.y;
    this.tileMap = new TileMap(this.world, this.parsed);

    this.plates = new Map();
    this.crates = [];
    this.doors = [];
    this.lifts = [];
    this.coils = [];
    this.relays = [];
    this.terminals = [];
    this.dispensers = [];
    this.checkpoints = [];
    this.signs = [];
    this.wires = (level.wires ?? []).map((wire) => new Wire(wire));
    this.guardian = null;
    this.exit = null;
    let spawn = { x: 1.5, y: 1.61 };

    for (const marker of this.parsed.markers) {
      const { ch, x, y } = marker;
      if (ch === 'P') spawn = { x: x + 0.5, y: y + PLAYER.halfHeight + 0.01 };
      else if (ch === 'C') this.crates.push(new Crate(this.world, { x: x + 0.5, y: y + CRATE_HALF + 0.01 }));
      else if (ch === 'T') this.terminals.push(new Terminal(this.world, { x, y }));
      else if (ch === 'U') this.dispensers.push(new Dispenser(this.world, { x, y }));
      else if (ch === 'K') this.checkpoints.push(new Checkpoint(this.world, { x, y }));
      else if (ch === 'X') this.exit = new ExitDoor(this.world, { x, y, requires: level.exit?.requires ?? [] });
      else if (ch === 'S') this.signs.push(new Sign({ x, y, text: level.signs?.[`${x},${y}`] ?? '' }));
      else if (ch === 'G') {
        const config = level.guardian ?? {};
        this.guardian = new Guardian(this.world, {
          x: x + 0.5, y: y + 0.81, minX: config.minX ?? x - 4, maxX: config.maxX ?? x + 4,
        });
      } else if (/[a-z]/.test(ch)) this.plates.set(ch, new Plate(this.world, { id: ch, x, y }));
      else if (/[0-9]/.test(ch)) this.addDevice(level.devices?.[ch], x, y);
    }

    // caixas extras tipo as que já começam em cima de placa
    for (const [x, y] of level.crates ?? []) {
      this.crates.push(new Crate(this.world, { x: x + 0.5, y: y + CRATE_HALF + 0.01 }));
    }

    // ordem fixa da esquerda pra direita pro hud e pros testes
    this.crates.sort((a, b) => a.spawn.x - b.spawn.x);
    for (const list of [this.doors, this.lifts, this.coils, this.relays, this.terminals, this.checkpoints]) {
      list.sort((a, b) => (a.x ?? a.start.x) - (b.x ?? b.start.x));
    }

    // cada repositor fica com a caixa mais perto
    this.dispensers.forEach((dispenser) => {
      dispenser.crate = this.crates.reduce((best, crate) => (
        !best || Math.abs(crate.spawn.x - dispenser.x) < Math.abs(best.spawn.x - dispenser.x) ? crate : best
      ), null);
    });

    this.spawn = spawn;
    this.respawnPoint = { ...spawn };
    this.player = new Player(this.world, spawn);
    this.echo = null;
    this.recorder = new EchoRecorder();
    this.recordOrigin = null;
    this.activeTerminal = null;
    this.energy = level.energy ?? MAX_ENERGY;
    // opções do debug > voar e não perder energia
    // used vira true se usar alguma e a fase não vale recorde
    this.debug = { fly: false, god: false, used: false };
    this.pendingRespawn = 0;
    this.objectiveIndex = 0;
    this.ticks = 0;
    this.completed = false;
    this.defeated = false;
    this.events = [];
    this.ghosts = new Set(); // colliders que não bloqueiam ninguém (eco e guardião)
    if (this.guardian) this.ghosts.add(this.guardian.handle);
    this.updateDevices(0);
  }

  addDevice(config, x, y) {
    if (!config) throw new Error(`Dispositivo sem configuração em (${x}, ${y})`);
    if (config.type === 'door') this.doors.push(new Door(this.world, { x, y, ...config }));
    else if (config.type === 'lift') this.lifts.push(new Lift(this.world, { x, y, ...config }));
    else if (config.type === 'coil') this.coils.push(new Coil({ x, y, ...config }));
    else if (config.type === 'relay') this.relays.push(new Relay({ x, y, ...config }));
    else throw new Error(`Dispositivo desconhecido: ${config.type}`);
  }

  // ---- sinais ----

  // sinal é uma placa (letra) ou guardian ou !x que é o contrário de x
  signal(id) {
    if (id.startsWith('!')) return !this.signal(id.slice(1)); // invertido > placa vazia
    if (id === 'guardian') return this.guardian?.state === 'off';
    return this.plates.get(id)?.pressed ?? false;
  }

  met(requires) {
    return requires.every((id) => this.signal(id));
  }

  // ---- passo fixo ----

  fixedUpdate(dt, input) {
    if (this.completed || this.defeated) return;
    this.events = [];
    this.ticks += 1;
    if (this.debug.fly || this.debug.god) this.debug.used = true;

    this.updateDevices(dt);
    if (this.pendingRespawn === 0 && input.interact) this.interact();
    this.moveActors(dt, this.pendingRespawn > 0 ? { moveX: 0, jump: false } : input);
    this.updateEcho();
    this.updateGuardian(dt);

    this.world.step(this.eventQueue);
    this.eventQueue.drainCollisionEvents(() => {}); // os sensores a gente consulta direto

    this.updateSensors();
    this.updateRecording();
    this.updateRespawn();
  }

  updateDevices(dt) {
    const blockers = [this.player, ...this.crates];
    for (const door of this.doors) {
      const event = door.update(dt, this.met(door.requires), blockers);
      if (event) this.events.push(event);
    }
    for (const lift of this.lifts) lift.update(dt, this.met(lift.requires), blockers);
    for (const coil of this.coils) {
      const powered = this.met(coil.requires);
      if (powered && !coil.powered) this.events.push('coil:on');
      coil.powered = powered;
    }
    for (const relay of this.relays) relay.powered = this.met(relay.requires);
    for (const wire of this.wires) wire.powered = this.met(wire.requires);
    if (this.exit) {
      const open = this.met(this.exit.requires);
      if (open && !this.exit.open && dt > 0) this.events.push('exit:open');
      this.exit.open = open;
    }
  }

  // filtro dos character controllers que ignora eco guardião e exclude
  solidFilter(...exclude) {
    const skip = new Set([...this.ghosts, ...exclude.filter((h) => h !== undefined)]);
    return this.filterSkipping(skip);
  }

  // pras caixas o guardião é sólido (elas seguram a investida)
  crateFilter(...exclude) {
    return this.filterSkipping(new Set(exclude.filter((h) => h !== undefined)));
  }

  filterSkipping(skip) {
    if (this.echo) skip.add(this.echo.handle);
    return (collider) => !skip.has(collider.handle);
  }

  // carrega quem tá em cima de elevador ou caixa que mexeu
  carryFor(actor, platforms) {
    if (!actor.grounded) return null;
    const box = actor.box;
    const bottom = box.y - box.halfHeight;
    for (const platform of platforms) {
      if (platform === actor) continue;
      const pBox = platform.box;
      const top = pBox.y + pBox.halfHeight;
      const overlapX = Math.abs(box.x - pBox.x) < box.halfWidth + pBox.halfWidth - 0.05;
      if (overlapX && Math.abs(bottom - top) < 0.08) {
        const delta = platform.delta ?? platform.mover?.lastDelta;
        if (delta && (delta.x !== 0 || delta.y !== 0)) return { ...delta };
      }
    }
    return null;
  }

  moveActors(dt, input) {
    const { player } = this;
    if (this.debug.fly) {
      // voo de debug atravessando parede
      this.release();
      const { x, y } = player.position;
      player.teleport(x + input.moveX * FLY_SPEED * dt, y + (input.moveY ?? 0) * FLY_SPEED * dt);
      player.tickTimers();
      return;
    }
    const grab = player.grab;
    const gravity = this.gravity;

    // caixas soltas de baixo pra cima pra quem tá em cima herdar o movimento
    const loose = this.crates.filter((c) => !grab || c !== grab.crate).sort((a, b) => a.bottom - b.bottom);
    for (const crate of loose) {
      crate.fixedUpdate(dt, {
        gravity,
        predicate: this.crateFilter(crate.handle),
        carry: this.carryFor(crate, [...this.lifts, ...this.crates]),
      });
    }

    const carry = this.carryFor(player, [...this.lifts, ...this.crates]);
    const playerFilter = this.solidFilter(player.handle, grab?.crate.handle);

    if (!grab) {
      player.fixedUpdate(dt, input, { gravity, predicate: playerFilter, carry });
    } else {
      // empurrando > a caixa vai na frente e a íris acompanha
      // puxando > a íris vai na frente e a caixa segue
      const desired = input.moveX * PLAYER.pushSpeed * dt;
      const crateFilter = this.crateFilter(grab.crate.handle, player.handle);
      if (input.moveX !== 0 && Math.sign(input.moveX) === grab.side) {
        grab.crate.fixedUpdate(dt, { gravity, dx: desired, predicate: crateFilter });
        // a íris mantém a distância de quando agarrou
        const followDx = grab.crate.mover.body.nextTranslation().x - grab.offset - player.position.x;
        player.fixedUpdate(dt, input, { gravity, predicate: playerFilter, forcedDx: followDx });
      } else {
        const { dx } = player.fixedUpdate(dt, input, { gravity, predicate: playerFilter, carry });
        grab.crate.fixedUpdate(dt, { gravity, dx, predicate: crateFilter });
      }
      // tolera uns passos inválidos (degrauzinho na passagem do elevador)
      grab.invalidTicks = this.grabStillValid(grab) ? 0 : (grab.invalidTicks ?? 0) + 1;
      if (grab.invalidTicks > 6) this.release();
    }

    if (player.justJumped) this.events.push('jump');
    if (player.justLanded) this.events.push('land');
  }

  // ---- interação (tecla e) ----

  interact() {
    if (this.recorder.recording) {
      this.stopRecording();
      return;
    }
    if (this.player.grab) {
      this.release();
      return;
    }
    const terminal = this.nearTerminal();
    if (terminal && this.player.grounded) {
      this.startRecording(terminal);
      return;
    }
    const crate = this.grabbableCrate();
    if (crate) {
      this.player.grab = {
        crate,
        side: Math.sign(crate.position.x - this.player.position.x) || 1,
        offset: crate.position.x - this.player.position.x,
      };
      this.player.facing = this.player.grab.side;
      this.events.push('grab');
      return;
    }
    const dispenser = this.nearDispenser();
    if (dispenser) this.resetCrate(dispenser.crate);
  }

  nearTerminal() {
    return this.terminals.find((t) => this.world.intersectionPair(t.collider, this.player.collider)) ?? null;
  }

  nearDispenser() {
    return this.dispensers.find((d) => d.crate && this.world.intersectionPair(d.collider, this.player.collider)) ?? null;
  }

  // caixa encostada na íris no mesmo chão que dá pra agarrar
  grabbableCrate() {
    const { player } = this;
    if (!player.grounded) return null;
    const p = player.box;
    let best = null;
    for (const crate of this.crates) {
      if (!crate.grounded) continue;
      const c = crate.box;
      const gap = Math.abs(c.x - p.x) - (c.halfWidth + p.halfWidth);
      const sameFloor = Math.abs((c.y - c.halfHeight) - (p.y - p.halfHeight)) < 0.3;
      if (gap < 0.35 && gap > -0.2 && sameFloor && (!best || gap < best.gap)) best = { crate, gap };
    }
    return best?.crate ?? null;
  }

  // solta se a caixa cair ou ficar longe mas degrau pequeno não conta
  grabStillValid(grab) {
    const { player } = this;
    const gap = Math.abs(grab.crate.position.x - player.position.x) - (CRATE_HALF + PLAYER.halfWidth);
    const drop = Math.abs(grab.crate.bottom - player.bottom);
    return drop < 0.3 && gap < 0.6 && (player.grounded || grab.crate.grounded);
  }

  release() {
    if (!this.player.grab) return;
    this.player.grab = null;
    this.events.push('release');
  }

  resetCrate(crate) {
    if (!crate) return;
    if (this.player.grab?.crate === crate) this.release();
    // não repõe se a íris tiver em cima do ponto de origem
    const spawnBox = { x: crate.spawn.x, y: crate.spawn.y, halfWidth: CRATE_HALF, halfHeight: CRATE_HALF };
    if (boxesOverlap(spawnBox, this.player.box)) return;
    crate.respawn();
    this.events.push('crate:reset');
  }

  // ---- eco ----

  startRecording(terminal) {
    this.removeEcho();
    this.recorder.start();
    const { x, y } = this.player.position;
    this.recordOrigin = { x, y };
    this.activeTerminal = terminal;
    terminal.recording = true;
    this.events.push('record:start');
  }

  stopRecording() {
    const frames = this.recorder.stop();
    if (this.activeTerminal) this.activeTerminal.recording = false;
    this.release();
    if (frames.length < MIN_ECHO_TICKS) {
      this.events.push('record:cancel');
      return;
    }
    this.echo = new Echo(this.world, frames);
    this.events.push('record:stop', 'echo:spawn');
    // íris volta pro terminal e o eco repete desde o começo
    this.player.teleport(this.recordOrigin.x, this.recordOrigin.y);
  }

  cancelRecording() {
    if (!this.recorder.recording) return;
    this.recorder.cancel();
    if (this.activeTerminal) this.activeTerminal.recording = false;
    this.events.push('record:cancel');
  }

  removeEcho() {
    if (!this.echo) return;
    this.echo.dispose();
    this.echo = null;
    this.pendingEchoViewRemoval = true;
  }

  updateEcho() {
    this.echo?.update();
  }

  updateRecording() {
    if (!this.recorder.recording) return;
    const { x, y } = this.player.position;
    const keepGoing = this.recorder.push({ x, y, state: this.player.state, facing: this.player.facing });
    if (!keepGoing) this.stopRecording();
  }

  // ---- guardião ----

  updateGuardian(dt) {
    const { guardian } = this;
    if (!guardian || guardian.state === 'off') return;
    const targets = [{ name: 'player', handle: this.player.handle }];
    if (this.echo) targets.push({ name: 'echo', handle: this.echo.handle });
    const event = guardian.update(dt, {
      gravity: this.gravity,
      predicate: this.solidFilter(guardian.handle, this.player.handle),
      targets,
    });
    if (event) this.events.push(event);

    // investiu por uma bobina ligada então sobrecarga
    for (const coil of this.coils) {
      if (coil.powered && guardian.state === 'charge' && boxesOverlap(guardian.box, coil.zone)) {
        guardian.shutdown();
        this.events.push('guardian:off');
        return;
      }
    }
    if (!guardian.dangerous) return;
    if (this.echo && boxesOverlap(guardian.box, this.echo.box, -0.1)) {
      this.removeEcho();
      this.events.push('echo:lost');
    }
    if (boxesOverlap(guardian.box, this.player.box, -0.15)) this.hurt('guardian');
  }

  // ---- sensores dano e respawn ----

  updateSensors() {
    const { world, player } = this;
    const pressers = [player.collider, ...this.crates.map((c) => c.collider)];
    if (this.echo) pressers.push(this.echo.collider);

    for (const plate of this.plates.values()) {
      const pressed = pressers.some((collider) => world.intersectionPair(plate.collider, collider));
      if (pressed !== plate.pressed) this.events.push(pressed ? 'plate:on' : 'plate:off');
      plate.pressed = pressed;
    }
    if (this.echo) {
      this.echo.onPlate = [...this.plates.values()].some((p) => world.intersectionPair(p.collider, this.echo.collider));
    }

    for (const checkpoint of this.checkpoints) {
      if (!checkpoint.active && world.intersectionPair(checkpoint.collider, player.collider)) {
        this.checkpoints.forEach((c) => { c.active = false; });
        checkpoint.active = true;
        this.respawnPoint = { ...checkpoint.respawn };
        this.events.push('checkpoint');
      }
    }

    if (this.tileMap.hazardSensors.some((sensor) => world.intersectionPair(sensor, player.collider))) {
      this.hurt('hazard');
    }
    if (player.position.y < -2) this.hurt('fall');

    // caixa que cai fora do mapa volta pro lugar
    for (const crate of this.crates) {
      if (crate.position.y < -3) {
        if (player.grab?.crate === crate) this.release();
        crate.respawn();
        this.events.push('crate:reset');
      }
    }

    if (this.exit?.open && world.intersectionPair(this.exit.collider, player.collider) && this.pendingRespawn === 0) {
      this.completed = true;
      this.events.push('exit');
    }
  }

  // perde uma energia e renasce no último checkpoint
  hurt(reason) {
    const { player } = this;
    if (player.invulnerableTicks > 0 || this.pendingRespawn > 0 || this.defeated) return;
    if (this.debug.god) {
      // invencível não perde energia mas cair do mapa ainda volta pro checkpoint
      if (reason === 'fall') player.teleport(this.respawnPoint.x, this.respawnPoint.y);
      return;
    }
    this.energy -= 1;
    this.cancelRecording();
    this.release();
    this.events.push('hurt', `hurt:${reason}`);
    if (this.energy <= 0) {
      this.defeated = true;
      this.events.push('defeat');
      return;
    }
    player.hurtTicks = RESPAWN_DELAY_TICKS;
    player.invulnerableTicks = RESPAWN_DELAY_TICKS + INVULNERABLE_TICKS;
    this.pendingRespawn = reason === 'fall' ? 1 : RESPAWN_DELAY_TICKS;
  }

  updateRespawn() {
    if (this.pendingRespawn === 0) return;
    this.pendingRespawn -= 1;
    if (this.pendingRespawn === 0) {
      this.player.teleport(this.respawnPoint.x, this.respawnPoint.y);
      this.player.hurtTicks = 0;
      this.events.push('respawn');
    }
  }

  // ---- info pro hud ----

  // texto da ação disponível com e (ou null)
  prompt() {
    if (this.pendingRespawn > 0) return null;
    if (this.recorder.recording) return '[interact] terminar a gravação';
    if (this.player.grab) return '[interact] largar a caixa';
    if (this.nearTerminal()) return this.echo ? '[interact] gravar um novo Eco' : '[interact] gravar Eco';
    if (this.grabbableCrate()) return '[interact] agarrar a caixa';
    if (this.nearDispenser()) return '[interact] repor a caixa';
    return null;
  }

  // estado do eco pro hud
  echoStatus() {
    if (this.recorder.recording) return { mode: 'recording', seconds: this.recorder.remainingSeconds };
    if (!this.echo) return { mode: this.terminals.length ? 'none' : 'unavailable' };
    return { mode: this.echo.playback.finished ? (this.echo.onPlate ? 'holding' : 'waiting') : 'replaying' };
  }

  // objetivo atual é o primeiro que ainda não foi feito
  objective() {
    const list = this.level.objectives ?? [];
    // objetivo só avança e nunca volta
    while (this.objectiveIndex < list.length - 1 && list[this.objectiveIndex].done?.(this)) {
      this.objectiveIndex += 1;
    }
    return list[this.objectiveIndex]?.text ?? 'Chega à saída';
  }

  get seconds() {
    return this.ticks / 60;
  }

  // todos os prefabs que aparecem na tela
  get entities() {
    return [
      this.tileMap, ...this.wires, ...this.signs, ...this.relays, ...this.terminals, ...this.dispensers,
      ...this.checkpoints, ...this.plates.values(), ...this.doors, ...this.lifts, ...this.coils,
      ...(this.exit ? [this.exit] : []), ...this.crates, ...(this.guardian ? [this.guardian] : []), this.player,
    ];
  }

  // libera a memória do wasm
  dispose() {
    if (!this.world) return;
    // controllers dos personagens (as vistas a cena libera)
    this.player.mover.dispose();
    this.crates.forEach((c) => c.mover.dispose());
    this.guardian?.mover.dispose();
    this.eventQueue.free();
    this.world.free();
    this.world = null;
    this.eventQueue = null;
  }
}
