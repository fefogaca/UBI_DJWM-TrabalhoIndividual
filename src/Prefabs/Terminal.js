import { createSensor } from '../Scripts/Physics.js';
import { SpriteView } from '../Animation/SpriteView.js';
import { SpriteAnimator } from '../Animation/SpriteAnimator.js';
import { PROP_CLIPS } from '../Animation/clips.js';

/**
 * Prefab do terminal de eco. Junto dele, E começa a gravar os movimentos de
 * Íris; no fim, ela volta aqui e o Eco repete o percurso gravado.
 */
export class Terminal {
  constructor(world, { x, y }) {
    this.x = x + 0.5;
    this.y = y;
    this.sensor = createSensor(world, { x: this.x, y: y + 0.75, halfWidth: 0.9, halfHeight: 0.75 });
    this.recording = false;
  }

  get collider() { return this.sensor.collider; }

  createView(textures) {
    this.view = new SpriteView(textures, 'props', { frame: 'terminal0', anchor: 'bottom', z: -0.2 });
    this.view.setPosition(this.x, this.y);
    this.animator = new SpriteAnimator(PROP_CLIPS, 'terminal');
    return this.view.mesh;
  }

  syncView(dt) {
    this.animator.play(this.recording ? 'recording' : 'terminal');
    this.animator.update(dt);
    this.view.setFrame(this.animator.frame);
  }

  dispose() { this.view?.dispose(); }
}
