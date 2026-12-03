/** Ligação entre o estado do jogo e os elementos DOM do HUD e da pausa. */
export class Hud {
  constructor(doc = document) {
    this.root = doc.getElementById('hud');
    this.exit = doc.getElementById('hud-exit');
    this.state = doc.getElementById('hud-state');
    this.pause = doc.getElementById('pause');
  }

  show() {
    this.root.hidden = false;
  }

  setExitReached(reached) {
    this.exit.dataset.reached = String(reached);
    this.exit.textContent = reached ? 'Saída: alcançada!' : 'Saída: por alcançar';
  }

  setPlayerState(state) {
    this.state.textContent = `Estado: ${state}`;
  }

  setPaused(paused) {
    this.pause.hidden = !paused;
  }
}
