/**
 * Som do jogo, sintetizado em tempo real com a Web Audio API (sem ficheiros):
 * efeitos curtos para cada acontecimento e um ciclo de ambiente da fábrica.
 * O contexto de áudio só é criado depois de um gesto do jogador (regra dos browsers).
 */
const NOTES = { C3: 130.81, D3: 146.83, E3: 164.81, G3: 196, A3: 220, C4: 261.63, D4: 293.66, E4: 329.63, G4: 392, A4: 440, C5: 523.25 };

/** Receitas dos efeitos: lista de tons (onda, frequência inicial/final, duração, atraso, volume). */
const SOUNDS = {
  jump: [{ wave: 'square', from: 320, to: 620, time: 0.12, gain: 0.18 }],
  land: [{ wave: 'triangle', from: 140, to: 70, time: 0.07, gain: 0.25 }],
  grab: [{ wave: 'square', from: 180, to: 240, time: 0.06, gain: 0.15 }],
  release: [{ wave: 'square', from: 240, to: 160, time: 0.06, gain: 0.12 }],
  'plate:on': [{ wave: 'triangle', from: 520, to: 520, time: 0.06, gain: 0.2 }, { wave: 'triangle', from: 780, to: 780, time: 0.08, delay: 0.06, gain: 0.2 }],
  'plate:off': [{ wave: 'triangle', from: 520, to: 360, time: 0.1, gain: 0.15 }],
  'door:open': [{ wave: 'sawtooth', from: 90, to: 160, time: 0.35, gain: 0.1 }],
  'door:close': [{ wave: 'sawtooth', from: 160, to: 80, time: 0.3, gain: 0.1 }],
  'record:start': [{ wave: 'sine', from: 660, to: 660, time: 0.08, gain: 0.2 }, { wave: 'sine', from: 990, to: 990, time: 0.12, delay: 0.09, gain: 0.2 }],
  'record:stop': [{ wave: 'sine', from: 990, to: 990, time: 0.08, gain: 0.2 }, { wave: 'sine', from: 660, to: 660, time: 0.12, delay: 0.09, gain: 0.2 }],
  'record:cancel': [{ wave: 'square', from: 200, to: 120, time: 0.2, gain: 0.12 }],
  'echo:spawn': [{ wave: 'sine', from: 400, to: 1200, time: 0.35, gain: 0.15 }],
  'echo:lost': [{ wave: 'sine', from: 1000, to: 200, time: 0.4, gain: 0.15 }],
  'crate:reset': [{ wave: 'triangle', from: 300, to: 600, time: 0.15, gain: 0.18 }],
  checkpoint: [{ wave: 'triangle', from: NOTES.C5, to: NOTES.C5, time: 0.1, gain: 0.18 }, { wave: 'triangle', from: NOTES.G4 * 2, to: NOTES.G4 * 2, time: 0.16, delay: 0.1, gain: 0.18 }],
  hurt: [{ wave: 'sawtooth', from: 400, to: 60, time: 0.35, gain: 0.22 }, { wave: 'square', from: 90, to: 50, time: 0.25, gain: 0.15 }],
  'guardian:alert': [{ wave: 'square', from: 880, to: 880, time: 0.08, gain: 0.14 }, { wave: 'square', from: 880, to: 880, time: 0.08, delay: 0.16, gain: 0.14 }],
  'guardian:charge': [{ wave: 'sawtooth', from: 70, to: 140, time: 0.5, gain: 0.18 }],
  'guardian:stun': [{ wave: 'square', from: 300, to: 40, time: 0.4, gain: 0.2 }],
  'guardian:off': [{ wave: 'sawtooth', from: 600, to: 30, time: 1.2, gain: 0.22 }],
  'coil:on': [{ wave: 'sawtooth', from: 50, to: 120, time: 0.4, gain: 0.12 }],
  'exit:open': [{ wave: 'triangle', from: NOTES.C4, to: NOTES.C4, time: 0.12, gain: 0.2 }, { wave: 'triangle', from: NOTES.E4, to: NOTES.E4, time: 0.12, delay: 0.12, gain: 0.2 }, { wave: 'triangle', from: NOTES.G4, to: NOTES.G4, time: 0.2, delay: 0.24, gain: 0.2 }],
  exit: [{ wave: 'square', from: NOTES.C4, to: NOTES.C4, time: 0.1, gain: 0.14 }, { wave: 'square', from: NOTES.G4, to: NOTES.G4, time: 0.1, delay: 0.1, gain: 0.14 }, { wave: 'square', from: NOTES.C5, to: NOTES.C5, time: 0.3, delay: 0.2, gain: 0.14 }],
  defeat: [{ wave: 'triangle', from: NOTES.G3, to: NOTES.G3, time: 0.2, gain: 0.2 }, { wave: 'triangle', from: NOTES.E3, to: NOTES.E3, time: 0.2, delay: 0.22, gain: 0.2 }, { wave: 'triangle', from: NOTES.C3, to: NOTES.C3, time: 0.5, delay: 0.44, gain: 0.2 }],
  ui: [{ wave: 'square', from: 600, to: 600, time: 0.04, gain: 0.08 }],
  'ui:ok': [{ wave: 'square', from: 700, to: 1000, time: 0.07, gain: 0.1 }],
};

// Ciclo de ambiente: baixo em colcheias e um arpejo discreto (Lá menor, 96 bpm).
const BASS = ['A3', 'A3', 'E3', 'E3', 'G3', 'G3', 'D3', 'E3'];
const ARP = ['A4', 'C5', 'E4', 'A4', 'G4', 'D4', 'E4', 'C4'];

export class AudioFx {
  constructor(storage) {
    this.storage = storage;
    this.context = null;
    this.master = null;
    this.musicGain = null;
    this.musicTimer = null;
    this.nextBeat = 0;
    this.beat = 0;
  }

  /** Cria o contexto (chamar dentro de um gesto do utilizador). */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Context) return;
    this.context = new Context();
    this.master = this.context.createGain();
    this.master.connect(this.context.destination);
    this.musicGain = this.context.createGain();
    this.musicGain.connect(this.master);
    this.sfxGain = this.context.createGain();
    this.sfxGain.connect(this.master);
    this.applyVolume();
  }

  applyVolume() {
    if (!this.master) return;
    this.master.gain.value = this.storage.muted ? 0 : this.storage.volume * 0.6;
    // A música já é mais baixa de origem; o 0.35 mantém-na por baixo dos efeitos.
    this.musicGain.gain.value = this.storage.setting('music') * 0.35;
    this.sfxGain.gain.value = this.storage.setting('sfx');
  }

  setVolume(value) {
    this.storage.volume = value;
    this.applyVolume();
  }

  toggleMute() {
    this.storage.muted = !this.storage.muted;
    this.applyVolume();
    return this.storage.muted;
  }

  play(name) {
    const recipe = SOUNDS[name];
    if (!recipe || !this.context || this.storage.muted) return;
    const now = this.context.currentTime;
    for (const tone of recipe) this.tone(tone, now + (tone.delay ?? 0), this.sfxGain);
  }

  tone({ wave, from, to, time, gain }, start, destination) {
    const osc = this.context.createOscillator();
    const amp = this.context.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + time);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + time);
    osc.connect(amp).connect(destination);
    osc.start(start);
    osc.stop(start + time + 0.02);
  }

  /** Inicia o ciclo de ambiente (agendamento com antecedência, sem ficheiros). */
  startMusic() {
    if (!this.context || this.musicTimer) return;
    const beatLength = 60 / 96 / 2;
    this.nextBeat = this.context.currentTime + 0.1;
    this.musicTimer = setInterval(() => {
      while (this.nextBeat < this.context.currentTime + 0.3) {
        const i = this.beat % BASS.length;
        this.tone({ wave: 'triangle', from: NOTES[BASS[i]] / 2, to: NOTES[BASS[i]] / 2, time: beatLength * 0.9, gain: 0.5 }, this.nextBeat, this.musicGain);
        if (this.beat % 2 === 0) {
          const note = NOTES[ARP[(this.beat / 2) % ARP.length]];
          this.tone({ wave: 'square', from: note, to: note, time: beatLength * 0.6, gain: 0.06 }, this.nextBeat, this.musicGain);
        }
        this.nextBeat += beatLength;
        this.beat += 1;
      }
    }, 100);
  }

  stopMusic() {
    clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}
