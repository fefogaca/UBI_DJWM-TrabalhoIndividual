/**
 * Gravação do Eco: guarda, por passo físico, a posição e o estado de animação de
 * Íris. A reprodução devolve os mesmos frames pela mesma ordem e, no fim, mantém
 * o último (o Eco fica parado onde a gravação terminou).
 */
export const ECHO_MAX_TICKS = 8 * 60; // 8 s a 60 Hz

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

  /** Acrescenta um frame; devolve false quando o limite foi atingido. */
  push(frame) {
    if (!this.recording) return false;
    this.frames.push({ ...frame });
    return this.frames.length < this.maxTicks;
  }

  /** Termina a gravação e devolve os frames (cópia). */
  stop() {
    this.recording = false;
    return this.frames.slice();
  }

  cancel() {
    this.recording = false;
    this.frames = [];
  }

  /** Segundos que ainda faltam até ao limite. */
  get remainingSeconds() {
    return Math.max(0, (this.maxTicks - this.frames.length) / 60);
  }
}

/** Reprodução de uma gravação, um frame por passo físico. */
export class EchoPlayback {
  constructor(frames) {
    if (!frames.length) throw new Error('Gravação vazia');
    this.frames = frames;
    this.tick = 0;
  }

  get finished() {
    return this.tick >= this.frames.length - 1;
  }

  /** Frame atual; depois do último, mantém o último. */
  get current() {
    return this.frames[Math.min(this.tick, this.frames.length - 1)];
  }

  advance() {
    if (!this.finished) this.tick += 1;
    return this.current;
  }
}
