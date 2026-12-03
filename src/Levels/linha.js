import { MapBuilder } from '../Scripts/LevelLoader.js';

/**
 * Fase 2 · Linha de Montagem.
 * Introduz o terminal de eco: gravar um percurso, deixar o Eco a segurar uma
 * placa, gravar esperas para acertar tempos e combinar Eco e caixa.
 */
const map = new MapBuilder(150, 16).frame();

// A · primeiro terminal: o Eco segura a placa da porta.
map.put(3, 1, 'P');
map.sign(5, 1, 'Terminal de eco: [interact] para gravar e outra vez para parar. O Eco repete o que fizeres.');
map.put(8, 1, 'T');
map.put(12, 1, 'a');
map.fill(18, 5, 5, 10);
map.put(20, 1, '0');

// B · o Eco também repete as esperas: o elevador só pode subir depois de Íris entrar.
map.sign(23, 1, 'O Eco repete também as pausas. Grava uma espera antes de pisares a placa.');
map.put(25, 1, 'T');
map.put(29, 1, 'b');
map.clear(34, 0, 3, 1);
map.put(34, 1, '1');
map.fill(37, 1, 36, 6);

// C · caixa numa placa, Eco na outra.
map.fill(45, 6, 3, 1, '^');
map.put(51, 7, 'C');
map.put(42, 7, 'U');
map.put(54, 7, 'T');
map.sign(56, 7, 'A porta precisa das duas placas. Leva a caixa à mais distante.');
map.put(58, 7, 'd');
map.put(62, 7, 'c');
map.fill(65, 11, 5, 4);
map.put(67, 7, '2');
map.put(70, 7, 'K');

// D · linha de montagem: duas plataformas desencontradas sobre o fosso.
map.fill(73, 0, 20, 1, '^');
map.put(73, 6, '3');
map.put(83, 6, '4');
map.fill(93, 1, 56, 6);

// E · caixa na placa da porta, Eco na placa do elevador da saída.
map.put(95, 7, 'U');
map.put(97, 7, 'C');
map.sign(100, 7, 'Lembra-te: a porta só fica aberta com peso na placa.');
map.put(103, 7, 'e');
map.fill(106, 11, 5, 4);
map.put(108, 7, '5');
map.put(112, 7, 'T');
map.put(116, 7, 'f');
map.clear(121, 6, 3, 1);
map.put(121, 7, '6');
map.fill(124, 7, 25, 4);
map.put(126, 11, 'K');

// F · o Eco também repete saltos: a última placa está num pedestal.
map.put(129, 11, 'T');
map.sign(131, 11, 'O Eco salta onde tu saltaste.');
map.fill(133, 10, 2, 1, '^');
map.fill(137, 11, 2, 2);
map.put(137, 13, 'g');
map.fill(141, 14, 3, 1);
map.put(142, 11, '7');
map.put(145, 11, 'X');

export const linha = {
  id: 'linha',
  number: 2,
  name: 'Linha de Montagem',
  intro: 'Aqui as máquinas só trabalham com alguém nas placas. Grava ecos para não teres de estar em dois sítios ao mesmo tempo.',
  map: map.rows(),
  signs: map.signs,
  devices: {
    0: { type: 'door', height: 4, requires: ['a'] },
    1: { type: 'lift', mode: 'signal', width: 3, dx: 0, dy: 6.1, speed: 2, offsetY: -0.55, requires: ['b'] },
    2: { type: 'door', height: 4, requires: ['c', 'd'] },
    3: { type: 'lift', mode: 'cycle', width: 3, dx: 6, dy: 0, speed: 2, pause: 0.8 },
    4: { type: 'lift', mode: 'cycle', width: 3, dx: 6, dy: 0, speed: 2, pause: 0.8, startAt: 1 },
    5: { type: 'door', height: 4, requires: ['e'] },
    6: { type: 'lift', mode: 'signal', width: 3, dx: 0, dy: 4.1, speed: 1.6, offsetY: -0.55, requires: ['f'] },
    7: { type: 'door', height: 3, requires: ['g'] },
  },
  wires: [
    { points: [[12, 1], [12, 4], [20, 4]], requires: ['a'] },
    { points: [[29, 1], [29, 2], [33, 2]], requires: ['b'] },
    { points: [[58, 7], [58, 10], [67, 10]], requires: ['d'] },
    { points: [[62, 7], [62, 9], [67, 9]], requires: ['c'] },
    { points: [[103, 7], [103, 10], [108, 10]], requires: ['e'] },
    { points: [[116, 7], [116, 8], [120, 8]], requires: ['f'] },
    { points: [[138, 13], [139, 13], [139, 13.6], [142, 13.6]], requires: ['g'] },
  ],
  exit: { requires: [] },
  objectives: [
    { text: 'Grava um Eco que fique na placa e passa a porta', done: (s) => s.player.position.x > 21 },
    { text: 'Faz o Eco pisar a placa só depois de entrares no elevador', done: (s) => s.player.position.y > 7.5 },
    { text: 'Uma caixa e um Eco: segura as duas placas da porta', done: (s) => s.player.position.x > 68 },
    { text: 'Atravessa a linha de montagem nas plataformas', done: (s) => s.player.position.x > 93 && s.player.grounded },
    { text: 'Segura a porta com a caixa e usa o Eco para subir', done: (s) => s.player.position.y > 11.4 },
    { text: 'Grava um Eco que salte para a placa do pedestal', done: (s) => s.player.position.x > 143 },
    { text: 'Chega à saída', done: () => false },
  ],
};
