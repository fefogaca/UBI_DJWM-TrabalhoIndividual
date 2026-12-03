/**
 * Acumulador de passo fixo.
 *
 * O render corre ao ritmo do browser (requestAnimationFrame), mas a física e as
 * regras avançam sempre em passos de `step` segundos. Assim o salto, a gravidade e,
 * mais tarde, a gravação do Eco não dependem da taxa de frames.
 *
 * Limites:
 *  - `maxFrameDelta` corta deltas enormes (separador em segundo plano, breakpoint);
 *  - `maxStepsPerFrame` evita a "espiral da morte": se o atraso for maior, é descartado.
 */
export class FixedStepLoop {
  constructor({ step = 1 / 60, maxFrameDelta = 0.25, maxStepsPerFrame = 5 } = {}) {
    this.step = step;
    this.maxFrameDelta = maxFrameDelta;
    this.maxStepsPerFrame = maxStepsPerFrame;
    this.accumulator = 0;
  }

  /**
   * Acumula o tempo real do frame e executa os passos fixos devidos.
   * @param {number} frameDelta segundos desde o último frame
   * @param {(step: number) => void} onStep chamado uma vez por passo fixo
   * @returns {number} número de passos executados
   */
  advance(frameDelta, onStep) {
    const delta = Math.min(Math.max(frameDelta, 0), this.maxFrameDelta);
    this.accumulator += delta;

    let steps = 0;
    while (this.accumulator >= this.step && steps < this.maxStepsPerFrame) {
      onStep(this.step);
      this.accumulator -= this.step;
      steps += 1;
    }

    // Atingido o limite: descarta o atraso restante em vez de o arrastar.
    if (steps === this.maxStepsPerFrame && this.accumulator >= this.step) {
      this.accumulator = 0;
    }
    return steps;
  }

  /** Fração (0..1) do próximo passo já acumulada; útil para interpolar o render. */
  get alpha() {
    return this.accumulator / this.step;
  }

  /** Esquece o tempo acumulado (retoma da pausa, regresso ao separador). */
  reset() {
    this.accumulator = 0;
  }
}
