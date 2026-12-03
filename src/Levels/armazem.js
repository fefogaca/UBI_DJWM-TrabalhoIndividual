import { MapBuilder } from '../Scripts/LevelLoader.js';

/**
 * Fase 3 · Armazém de Peças.
 * Junta caixas e ecos em puzzles que obrigam a pensar: uma torre de duas
 * caixas, uma porta que o próprio Eco bloqueia e uma caixa que tem de subir
 * no elevador com Íris enquanto o Eco carrega na placa no momento certo.
 */
const map = new MapBuilder(134, 16).frame();

// A · Eco na placa abre a primeira porta (e fica lá… por agora).
map.put(3, 1, 'P');
map.put(6, 1, 'T');
map.put(10, 1, 'a');
map.fill(14, 5, 5, 10);
map.put(16, 1, '0');

// B · torre de caixas: uma caixa só não chega para a parede de 4 m.
map.put(19, 1, 'U');
map.sign(20, 1, 'Uma caixa não chega para subir. Empurra as duas para o fosso, uma por cima da outra.');
map.fill(22, 1, 7, 1);
map.put(23, 2, 'C');
map.put(26, 2, 'C');
map.fill(30, 1, 20, 4);

// C · a porta que quer a placa lá de trás VAZIA. O teu Eco está em cima dela.
map.put(33, 5, 'K');
map.put(38, 5, 'T');
map.sign(40, 5, 'Esta porta só abre com a placa da entrada vazia. O teu primeiro Eco ainda lá está.');
map.fill(42, 9, 5, 6);
map.put(44, 5, '1');

// D · a caixa tem de subir no elevador com Íris; o Eco carrega na placa a tempo.
map.put(51, 1, 'T');
map.put(53, 1, 'd');
map.put(55, 1, 'C');
map.put(50, 1, 'U');
map.sign(56, 1, 'Sobe no elevador com a caixa. Antes, grava um Eco que espere e só depois pise a placa.');
map.clear(58, 0, 3, 1);
map.put(58, 1, '2');
map.fill(61, 1, 72, 6);
map.fill(70, 7, 2, 3);

// E · plataforma sobre o fosso e saída.
map.fill(72, 7, 6, 3);
map.put(74, 10, 'K');
map.fill(78, 6, 10, 1, '^');
map.put(78, 9, '3');
map.fill(88, 7, 6, 2);

// F · eclusa: a primeira porta quer a placa premida, a segunda quer-na vazia.
map.put(95, 7, 'T');
map.sign(96, 7, 'Eclusa: a primeira porta abre com a placa premida, a segunda só com ela vazia.');
map.put(98, 7, 'e');
map.fill(100, 11, 9, 4);
map.put(102, 7, '4');
map.put(106, 7, '5');
map.fill(110, 6, 3, 1, '^');

// G · elevador de serviço e saltos até à saída.
map.put(113, 7, 'K');
map.clear(115, 6, 2, 1);
map.put(115, 7, '6');
map.fill(117, 7, 4, 5);
map.fill(121, 6, 9, 1, '^');
map.fill(123, 9, 2, 1);
map.fill(127, 10, 1, 1);
map.put(130, 7, 'X');

export const armazem = {
  id: 'armazem',
  number: 3,
  name: 'Armazém de Peças',
  intro: 'No armazém, as soluções simples já não chegam. Pensa na ordem em que fazes as coisas.',
  map: map.rows(),
  signs: map.signs,
  devices: {
    0: { type: 'door', height: 4, requires: ['a'] },
    1: { type: 'door', height: 4, requires: ['!a'] },
    2: { type: 'lift', mode: 'signal', width: 3, dx: 0, dy: 6.1, speed: 1.4, offsetY: -0.55, requires: ['d'] },
    3: { type: 'lift', mode: 'cycle', width: 3, dx: 6, dy: 0, speed: 2, pause: 1 },
    4: { type: 'door', height: 4, requires: ['e'] },
    5: { type: 'door', height: 4, requires: ['!e'] },
    6: { type: 'lift', mode: 'cycle', width: 2, dx: 0, dy: 5.1, speed: 1.3, pause: 1.5, offsetY: -0.55 },
  },
  wires: [
    { points: [[10, 1], [10, 4], [16, 4]], requires: ['a'] },
    { points: [[10, 4], [10, 13], [44, 13], [44, 9]], requires: ['!a'] },
    { points: [[53, 1], [53, 2.5], [57, 2.5]], requires: ['d'] },
    { points: [[98, 7], [98, 10], [102, 10]], requires: ['e'] },
    { points: [[98, 10], [98, 10.5], [106, 10.5], [106, 10]], requires: ['!e'] },
  ],
  exit: { requires: [] },
  objectives: [
    { text: 'Grava um Eco que segure a placa da porta', done: (s) => s.player.position.x > 17 },
    { text: 'Faz uma torre de duas caixas e sobe a parede', done: (s) => s.player.position.y > 5.4 },
    { text: 'Liberta a primeira placa para abrir a porta teimosa', done: (s) => s.player.position.x > 45 },
    { text: 'Sobe no elevador com a caixa e usa-a na parede', done: (s) => s.player.position.x > 72 && s.player.position.y > 9.5 },
    { text: 'Atravessa o fosso na plataforma', done: (s) => s.player.position.x > 88 },
    { text: 'Passa a eclusa: o Eco tem de pisar a placa e depois sair dela', done: (s) => s.player.position.x > 107 },
    { text: 'Chega à saída', done: () => false },
  ],
};
