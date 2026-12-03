import { MapBuilder } from '../Scripts/LevelLoader.js';

/**
 * Fase 1 · Oficina de Carga.
 * Ensina a andar, saltar, evitar o chão eletrificado, agarrar caixas (empurrar
 * e puxar) e usar uma caixa numa placa. Termina numa plataforma móvel.
 */
const map = new MapBuilder(176, 16).frame();

// A · arranque: degraus para aprender o salto.
map.put(3, 1, 'P');
map.sign(6, 1, '[A] [D] ou [←] [→] para andar, [Espaço] para saltar');
map.fill(12, 1, 3, 1);
map.fill(15, 1, 3, 2);

// B · primeiro chão eletrificado.
map.sign(19, 1, 'Chão eletrificado: salta por cima. Cada choque gasta energia.');
map.fill(22, 0, 4, 1, '^');

// C · caixa e parede alta (mais alta do que o salto).
map.put(30, 1, 'U');
map.sign(32, 1, '[E] ao lado da caixa: agarrar. Empurra-a até à parede e sobe por ela.');
map.put(35, 1, 'C');
map.fill(40, 1, 2, 3);

// D · placa e porta: a porta só fica aberta com peso na placa.
map.put(42, 1, 'U');
map.fill(44, 1, 3, 2);
map.put(45, 3, 'C');
map.put(47, 1, 'a');
map.sign(51, 1, 'A placa abre a porta enquanto tiver peso. Empurra a caixa da prateleira para cima dela.');
map.fill(53, 5, 7, 10);
map.put(56, 1, '0');

// E · ponto seguro e caixa encostada ao canto: é preciso puxá-la.
map.fill(60, 1, 5, 2);
map.put(61, 3, 'K');
map.put(65, 1, 'C');
map.sign(68, 1, 'Para puxar: agarra e anda para trás. Depois empurra até à parede.');
map.put(70, 1, 'U');
map.fill(75, 1, 13, 3);

// F · plataforma móvel por cima de um fosso eletrificado até à saída.
map.sign(84, 4, 'A plataforma vai e vem. Espera por ela na beira.');
map.fill(88, 0, 20, 1, '^');
map.put(88, 3, '1');

// G · elevador de carga: a caixa tem de subir com Íris para a parede de cima.
map.fill(108, 1, 21, 2);
map.put(111, 3, 'U');
map.sign(113, 3, 'O elevador leva o que estiver em cima. Leva a caixa contigo.');
map.put(116, 3, 'C');
map.clear(125, 2, 3, 1);
map.put(125, 3, '2');
map.fill(128, 1, 47, 7);
map.sign(132, 8, 'Mais uma parede alta. Já sabes o que fazer.');
map.fill(139, 8, 2, 3);
map.fill(144, 7, 3, 1, '^');

// H · últimos saltos sobre chão eletrificado até à saída.
map.put(149, 8, 'K');
map.fill(152, 7, 13, 1, '^');
map.fill(154, 9, 2, 1);
map.fill(158, 10, 2, 1);
map.fill(162, 9, 2, 1);
map.put(169, 8, 'X');

export const oficina = {
  id: 'oficina',
  number: 1,
  name: 'Oficina de Carga',
  intro: 'Os circuitos da oficina estão em baixo. Usa as caixas para chegar onde o salto não chega.',
  map: map.rows(),
  signs: map.signs,
  devices: {
    0: { type: 'door', height: 4, requires: ['a'] },
    1: { type: 'lift', mode: 'cycle', width: 3, dx: 16, dy: 0, speed: 2, pause: 1 },
    // Ligeiramente abaixo do chão em baixo e acima da prateleira em cima: só se desce degraus.
    2: { type: 'lift', mode: 'cycle', width: 3, dx: 0, dy: 5.1, speed: 2, pause: 2.5, offsetY: -0.55 },
  },
  wires: [
    { points: [[47, 1], [47, 4], [56, 4]], requires: ['a'] },
  ],
  exit: { requires: [] },
  objectives: [
    { text: 'Atravessa a oficina até à zona das caixas', done: (s) => s.player.position.x > 29 },
    { text: 'Empurra a caixa até à parede alta e sobe por ela', done: (s) => s.player.position.x > 42 },
    { text: 'Põe uma caixa na placa para segurar a porta', done: (s) => s.player.position.x > 57 },
    { text: 'Puxa a caixa do canto e usa-a para subir', done: (s) => s.player.position.x > 75 && s.player.position.y > 4 },
    { text: 'Apanha a plataforma móvel para atravessar o fosso', done: (s) => s.player.position.x > 108 && s.player.grounded },
    { text: 'Leva a caixa no elevador e sobe a última parede', done: (s) => s.player.position.x > 141 },
    { text: 'Salta pelas plataformas sobre o chão eletrificado', done: (s) => s.player.position.x > 165 },
    { text: 'Chega à saída', done: () => false },
  ],
};
