/**
 * Máquina de clips de animação por frames, independente do renderer.
 *
 * clips: { nome: { frames: [índices], fps: number, loop: boolean } }
 * Quem desenha usa `frame` para escolher a textura ou região do atlas.
 */
export class SpriteAnimator {
  constructor(clips, initialClip) {
    this.clips = clips;
    this.play(initialClip);
  }

  /** Muda de clip; repetir o clip atual não reinicia a animação. */
  play(name) {
    if (name === this.clipName) return;
    if (!this.clips[name]) throw new Error(`Clip de animação desconhecido: ${name}`);
    this.clipName = name;
    this.time = 0;
  }

  update(dt) {
    this.time += dt;
  }

  /** Índice do frame atual no atlas. */
  get frame() {
    const clip = this.clips[this.clipName];
    const index = Math.floor(this.time * clip.fps);
    const position = clip.loop ? index % clip.frames.length : Math.min(index, clip.frames.length - 1);
    return clip.frames[position];
  }
}
