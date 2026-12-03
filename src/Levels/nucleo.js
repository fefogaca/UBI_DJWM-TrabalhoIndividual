import { MapBuilder } from '../Scripts/LevelLoader.js';

/**
 * Fase 5 · Núcleo.
 * A prova final: uma fechadura de três placas (duas com peso, uma vazia) e o
 * guardião outra vez, agora desligado com o Eco a servir de isco enquanto
 * Íris segura a segunda placa da bobina, longe da vista dele.
 */
const map = new MapBuilder(120, 16).frame();

// A · fechadura de três placas: A e B com peso, C vazia.
map.put(2, 1, 'P');
map.put(5, 1, 'T');
map.put(9, 1, 'a');
map.put(12, 1, 'c'); // começa com uma caixa em cima (ver `crates`)
map.put(15, 1, 'b');
map.sign(16, 1, 'Fechadura: as placas das pontas precisam de peso e a do meio tem de ficar vazia.');
map.put(17, 1, 'U');
map.fill(18, 5, 5, 10);
map.put(20, 1, '0');

// B · o Eco como isco: o guardião investe contra o que vê primeiro.
map.put(21, 1, 'K');
map.fill(23, 1, 1, 2);
map.fill(24, 1, 2, 4);
map.put(25, 5, 'T');
map.sign(24, 5, 'O guardião investe contra o primeiro que vê. Um Eco na placa do chão serve de isco.');
map.fill(27, 5, 4, 1);
map.put(29, 6, 'g');
map.put(32, 1, 'f');
map.put(34, 1, '2');
map.put(36, 1, '1');
map.put(38, 1, '3');
map.put(55, 1, 'G');

// C · subida final e saída do núcleo.
map.fill(87, 1, 2, 2);
map.fill(90, 1, 3, 4);
map.put(91, 5, 'K');
map.fill(93, 0, 14, 1, '^');
map.put(93, 4, '4');
map.fill(107, 1, 12, 4);
map.put(113, 5, 'X');

export const nucleo = {
  id: 'nucleo',
  number: 5,
  name: 'Núcleo',
  intro: 'O coração da fábrica. Tudo o que aprendeste vai ser preciso, de preferência pela ordem certa.',
  map: map.rows(),
  signs: map.signs,
  crates: [[12, 1]],
  guardian: { minX: 42, maxX: 64 },
  devices: {
    0: { type: 'door', height: 4, requires: ['a', 'b', '!c'] },
    1: { type: 'coil', requires: ['f', 'g'] },
    2: { type: 'relay', requires: ['f'] },
    3: { type: 'relay', requires: ['g'] },
    4: { type: 'lift', mode: 'cycle', width: 3, dx: 9, dy: 0, speed: 2, pause: 1 },
  },
  wires: [
    { points: [[9, 1], [9, 3.4], [20, 3.4]], requires: ['a'] },
    { points: [[15, 1], [15, 3], [20, 3]], requires: ['b'] },
    { points: [[12, 1], [12, 3.8], [20, 3.8]], requires: ['!c'] },
    { points: [[32, 1], [32, 2.5], [34, 2.5]], requires: ['f'] },
    { points: [[30, 6], [38, 6], [38, 3]], requires: ['g'] },
    { points: [[36, 3], [36, 14], [113, 14], [113, 8]], requires: ['guardian'] },
  ],
  exit: { requires: ['guardian'] },
  objectives: [
    { text: 'Abre a fechadura: peso nas pontas, a placa do meio vazia', done: (s) => s.player.position.x > 21 },
    { text: 'Usa um Eco como isco e segura a placa do poleiro', done: (s) => s.coils[0].powered },
    { text: 'Espera que o guardião morda o isco', done: (s) => s.guardian.state === 'off' },
    { text: 'Atravessa o núcleo e sai da fábrica', done: () => false },
  ],
};
