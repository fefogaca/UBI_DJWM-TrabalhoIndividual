// único lugar que troca de cena
// libera a cena antiga (dispose) antes de entrar na nova
// assim a memória do rapier e da gpu volta
export class SceneManager {
  constructor(context) {
    this.context = context;
    this.current = null;
    this.currentFactory = null;
  }

  change(factory) {
    this.current?.dispose();
    this.current = null;
    this.currentFactory = factory;
    this.current = factory(this.context, this);
    this.current.enter?.();
  }

  // reinicia a cena atual do zero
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
