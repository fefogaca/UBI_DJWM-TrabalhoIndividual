// gravação do eco
// salva posição e animação da íris a cada passo
// no replay devolve igualzinho e no fim fica parado no último
export const ECHO_MAX_TICKS = 8 * 60; // 8 s a 60 hz

export class EchoRecorder {
  constructor(maxTicks = ECHO_MAX_TICKS) {
    this.maxTicks = maxTicks;
    this.frames = [];
    this.recording = false;
  }

  start() {
    this.frames = [];
    this.recording = true;
  }

  // adiciona um frame e retorna false se bateu o limite
  push(frame) {
    if (!this.recording) return false;
    this.frames.push({ ...frame });
    return this.frames.length < this.maxTicks;
  }

  // para de gravar e devolve uma cópia dos frames
  stop() {
    this.recording = false;
    return this.frames.slice();
  }

  cancel() {
    this.recording = false;
    this.frames = [];
  }

  // segundos que faltam
  get remainingSeconds() {
    return Math.max(0, (this.maxTicks - this.frames.length) / 60);
  }
}

// replay da gravação um frame por passo
export class EchoPlayback {
  constructor(frames) {
    if (!frames.length) throw new Error('Gravação vazia');
    this.frames = frames;
    this.tick = 0;
  }

  get finished() {
    return this.tick >= this.frames.length - 1;
  }

  // frame atual e depois do último fica no último
  get current() {
    return this.frames[Math.min(this.tick, this.frames.length - 1)];
  }

  advance() {
    if (!this.finished) this.tick += 1;
    return this.current;
  }
}
