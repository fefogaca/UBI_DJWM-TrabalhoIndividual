/**
 * Único ponto de transição entre cenas.
 *
 * As cenas nunca se instanciam umas às outras: pedem a mudança ao gestor, que
 * liberta a cena anterior (`dispose`) antes de entrar na seguinte. Isto garante
 * que a memória WASM do Rapier e os recursos GPU do Three.js são devolvidos.
 */
export class SceneManager {
  /** @param {object} context serviços partilhados (renderer, hud, ...) */
  constructor(context) {
    this.context = context;
    this.current = null;
    this.currentFactory = null;
  }

  /** @param {(context: object, manager: SceneManager) => object} factory */
  change(factory) {
    this.current?.dispose();
    this.current = null;
    this.currentFactory = factory;
    this.current = factory(this.context, this);
    this.current.enter?.();
  }

  /** Reinicia a cena atual do zero (novo mundo físico, nova cena Three.js). */
  restart() {
    if (this.currentFactory) this.change(this.currentFactory);
  }

  fixedUpdate(dt) {
    this.current?.fixedUpdate?.(dt);
  }

  render(alpha) {
    this.current?.render?.(alpha);
  }

  resize(width, height) {
    this.current?.resize?.(width, height);
  }
}
