// loop de passo fixo
// o render vai no ritmo do browser mas a física anda sempre em passos de step
// assim pulo gravidade e eco não mudam com o fps
// maxFrameDelta corta delta gigante (aba em segundo plano)
// maxStepsPerFrame evita a espiral da morte
export class FixedStepLoop {
  constructor({ step = 1 / 60, maxFrameDelta = 0.25, maxStepsPerFrame = 5 } = {}) {
    this.step = step;
    this.maxFrameDelta = maxFrameDelta;
    this.maxStepsPerFrame = maxStepsPerFrame;
    this.accumulator = 0;
  }

  // junta o tempo do frame e roda os passos que faltam
  advance(frameDelta, onStep) {
    const delta = Math.min(Math.max(frameDelta, 0), this.maxFrameDelta);
    this.accumulator += delta;

    let steps = 0;
    while (this.accumulator >= this.step && steps < this.maxStepsPerFrame) {
      onStep(this.step);
      this.accumulator -= this.step;
      steps += 1;
    }

    // bateu o limite então joga fora o atraso
    if (steps === this.maxStepsPerFrame && this.accumulator >= this.step) {
      this.accumulator = 0;
    }
    return steps;
  }

  // quanto do próximo passo já acumulou (0 a 1)
  get alpha() {
    return this.accumulator / this.step;
  }

  // zera o acumulado (volta da pausa ou da aba)
  reset() {
    this.accumulator = 0;
  }
}
