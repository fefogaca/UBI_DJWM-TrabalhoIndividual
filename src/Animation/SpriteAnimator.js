// troca os clips de animação por frame sem depender do three
export class SpriteAnimator {
  constructor(clips, initialClip) {
    this.clips = clips;
    this.play(initialClip);
  }

  // trocar pro mesmo clip não reinicia
  play(name) {
    if (name === this.clipName) return;
    if (!this.clips[name]) throw new Error(`Clip de animação desconhecido: ${name}`);
    this.clipName = name;
    this.time = 0;
  }

  update(dt) {
    this.time += dt;
  }

  get frame() {
    const clip = this.clips[this.clipName];
    const index = Math.floor(this.time * clip.fps);
    const position = clip.loop ? index % clip.frames.length : Math.min(index, clip.frames.length - 1);
    return clip.frames[position];
  }
}
