/**
 * Progresso e definições guardados no localStorage do browser.
 * Se o armazenamento não estiver disponível (modo privado), o jogo continua
 * a funcionar só em memória.
 */
const KEY = 'fabrica-dos-ecos.v1';
const DEFAULTS = {
  unlocked: 1,
  best: {},
  volume: 0.7,
  muted: false,
  // Definições do menu de pausa.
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
      // sem armazenamento: ignora
    }
  }

  get unlocked() { return this.data.unlocked; }

  /** Regista a conclusão de uma fase (desbloqueia a seguinte e guarda o melhor tempo, se houver). */
  complete(levelNumber, seconds, total) {
    this.data.unlocked = Math.min(total, Math.max(this.data.unlocked, levelNumber + 1));
    const best = this.data.best[levelNumber];
    if (seconds !== null && (!best || seconds < best)) this.data.best[levelNumber] = Math.round(seconds * 10) / 10;
    this.save();
  }

  /** Batota do modo de depuração e do código secreto: abre todas as fases. */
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

  /** Lê uma definição (música, cronómetro, zoom...). */
  setting(key) {
    return this.data[key];
  }

  /** Muda uma definição e grava logo. */
  setSetting(key, value) {
    this.data[key] = value;
    this.save();
  }
}
