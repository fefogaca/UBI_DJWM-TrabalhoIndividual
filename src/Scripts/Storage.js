// progresso e definições no localStorage
// localStorage porque é o único que faz sentido
// sem storage (aba anônima) roda só em memória
const KEY = 'fabrica-dos-ecos.v1';
const DEFAULTS = {
  unlocked: 1,
  best: {},
  volume: 0.7,
  muted: false,
  // definições
  music: 0.8,
  sfx: 1,
  timer: false,
  hints: true,
  zoom: 'normal',
  shake: true,
  reducedMotion: false,
  debug: false,
  language: 'pt',
};

export class Storage {
  constructor(backend = globalThis.localStorage) {
    this.backend = backend;
    this.data = { ...DEFAULTS };
    try {
      const saved = JSON.parse(backend?.getItem(KEY) ?? 'null');
      if (saved && typeof saved === 'object') this.data = { ...DEFAULTS, ...saved, best: { ...saved.best } };
    } catch {
      this.data = { ...DEFAULTS };
    }
  }

  save() {
    try {
      this.backend?.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // sem storage ignora
    }
  }

  get unlocked() { return this.data.unlocked; }

  // marca a fase como feita libera a próxima e salva o melhor tempo
  complete(levelNumber, seconds, total) {
    this.data.unlocked = Math.min(total, Math.max(this.data.unlocked, levelNumber + 1));
    const best = this.data.best[levelNumber];
    if (seconds !== null && (!best || seconds < best)) this.data.best[levelNumber] = Math.round(seconds * 10) / 10;
    this.save();
  }

  // cheat do debug e do código secreto que abre todas as fases
  unlockAll(total) {
    this.data.unlocked = total;
    this.save();
  }

  best(levelNumber) {
    return this.data.best[levelNumber] ?? null;
  }

  get volume() { return this.data.volume; }
  set volume(value) { this.data.volume = Math.min(1, Math.max(0, value)); this.save(); }
  get muted() { return this.data.muted; }
  set muted(value) { this.data.muted = Boolean(value); this.save(); }

  // lê uma definição
  setting(key) {
    return this.data[key];
  }

  // muda uma definição e salva na hora
  setSetting(key, value) {
    this.data[key] = value;
    this.save();
  }
}
