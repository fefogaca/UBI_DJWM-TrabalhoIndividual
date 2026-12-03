import * as THREE from 'three';
import { RAPIER, createSensor } from '../Scripts/Physics.js';
import { mergeSolidRects, horizontalRuns } from '../Scripts/LevelLoader.js';
import { SHEETS } from '../Animation/sheets.js';
import { SpriteAnimator } from '../Animation/SpriteAnimator.js';
import { PROP_CLIPS } from '../Animation/clips.js';

/**
 * Prefab do cenário estático de uma fase: colliders dos blocos (retângulos
 * fundidos), sensores do chão eletrificado e a malha de tiles para o render
 * (uma única geometria para todos os blocos).
 */
export class TileMap {
  constructor(world, parsed) {
    this.parsed = parsed;
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this.rects = mergeSolidRects(parsed.solid);
    this.rects.forEach(({ x, y, w, h }) => {
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(w / 2, h / 2).setTranslation(x + w / 2, y + h / 2),
        this.body,
      );
    });
    // Sensor fino por cima de cada faixa eletrificada: só quem a pisa é atingido.
    this.hazardRuns = horizontalRuns(parsed.hazard);
    this.hazardSensors = this.hazardRuns.map(({ x, y, w }) => createSensor(world, {
      x: x + w / 2, y: y + 1.08, halfWidth: w / 2 - 0.08, halfHeight: 0.12,
    }).collider);
  }

  isSolid(x, y) {
    return y >= 0 && y < this.parsed.height && x >= 0 && x < this.parsed.width && this.parsed.solid[y][x];
  }

  /** Escolhe o tile pelo que tem por cima e por baixo (topo, interior, base). */
  tileFor(x, y) {
    const above = this.isSolid(x, y + 1);
    const below = this.isSolid(x, y - 1) || y === 0;
    if (!above && !below) return 'single';
    if (!above) return 'top';
    if (!below) return 'bottom';
    return (x * 7 + y * 13) % 6 === 0 ? 'innerAlt' : 'inner';
  }

  createView(textures) {
    const { width, height, solid, hazard } = this.parsed;
    const layout = SHEETS.tiles;
    const positions = [];
    const uvs = [];
    const indices = [];
    let quad = 0;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (!solid[y][x] || hazard[y][x]) continue;
        const frame = layout.frames.indexOf(this.tileFor(x, y));
        const u0 = frame / layout.frames.length;
        const u1 = (frame + 1) / layout.frames.length;
        positions.push(x, y, 0, x + 1, y, 0, x + 1, y + 1, 0, x, y + 1, 0);
        uvs.push(u0, 0, u1, 0, u1, 1, u0, 1);
        const i = quad * 4;
        indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
        quad += 1;
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    this.tileMesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: textures.tiles, transparent: true }));

    // Chão eletrificado: tiles animados (todos com o mesmo frame).
    this.hazardGroup = new THREE.Group();
    this.hazardMaterial = new THREE.MeshBasicMaterial({ map: textures.props, transparent: true });
    this.hazardGeometry = new THREE.PlaneGeometry(1, 1);
    this.hazardAnimator = new SpriteAnimator(PROP_CLIPS, 'hazard');
    this.hazardUv = this.hazardGeometry.attributes.uv;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (!hazard[y][x]) continue;
        const tile = new THREE.Mesh(this.hazardGeometry, this.hazardMaterial);
        tile.position.set(x + 0.5, y + 0.5, 0.05);
        this.hazardGroup.add(tile);
      }
    }
    const root = new THREE.Group();
    root.add(this.tileMesh, this.hazardGroup);
    this.syncView(0);
    return root;
  }

  syncView(dt) {
    this.hazardAnimator.update(dt);
    const layout = SHEETS.props;
    const index = layout.frames.indexOf(this.hazardAnimator.frame);
    const u0 = index / layout.frames.length;
    const u1 = (index + 1) / layout.frames.length;
    this.hazardUv.setXY(0, u0, 1);
    this.hazardUv.setXY(1, u1, 1);
    this.hazardUv.setXY(2, u0, 0);
    this.hazardUv.setXY(3, u1, 0);
    this.hazardUv.needsUpdate = true;
  }

  dispose() {
    this.tileMesh?.geometry.dispose();
    this.tileMesh?.material.dispose();
    this.hazardGeometry?.dispose();
    this.hazardMaterial?.dispose();
  }
}
