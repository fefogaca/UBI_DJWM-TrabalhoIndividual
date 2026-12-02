import { MapBuilder } from '../Scripts/LevelLoader.js';

// fase 4 torre de comando
// pra desligar o guardião liga a bobina e faz ele investir através dela
const map = new MapBuilder(130, 18).frame();

// a > subida até a sala de comando
map.put(3, 1, 'P');
map.sign(5, 1, 'Torre de Comando. Lá em cima, um guardião protege a sala dos relés.');
map.fill(9, 1, 3, 2);
map.fill(13, 1, 3, 4);
map.fill(17, 1, 112, 6);
map.fill(22, 6, 3, 1, '^');
map.put(27, 7, 'K');
map.put(29, 7, 'U');
// porta chata que só abre com a placa vazia
// tira a caixa e pula por cima da placa
map.put(31, 7, 'a'); // a caixa dessa placa tá em crates
map.sign(25, 7, 'Porta teimosa: esta só abre quando a placa está vazia.');
map.fill(33, 11, 2, 6);
map.put(33, 7, '1');
map.fill(36, 7, 2, 2);

// b > entrada da sala com checkpoint terminal e o poleiro com a placa do eco
map.fill(40, 7, 5, 3);
map.put(41, 10, 'K');
map.put(43, 10, 'T');
map.sign(42, 10, 'O guardião vê em linha reta. Quando a luz fica vermelha, vai investir. Caixas e paredes tapam-lhe a vista.');
map.fill(46, 11, 3, 1);
map.put(47, 12, 'f');

// c > sala de comando com caixa relés bobina e guardião
map.put(51, 7, 'U');
map.put(53, 7, 'C');
map.put(58, 7, 'e');
map.fill(60, 7, 1, 1); // ressalto que o guardião não passa mas a íris pula
map.sign(62, 7, 'Bobina: com os dois relés ligados, o guardião desliga-se se a atravessar a investir.');
map.put(66, 7, '3');
map.put(70, 7, '2');
map.put(74, 7, '4');
map.put(80, 7, 'G');

// d > saída no topo que abre quando o guardião desliga
map.fill(94, 7, 2, 1);
map.fill(97, 7, 4, 3);
map.put(98, 10, 'K');
map.sign(99, 10, 'Última subida. Sem pressa: as plataformas voltam sempre.');
map.fill(101, 6, 16, 1, '^');
map.put(101, 9, '5');
map.fill(111, 7, 2, 4);
map.put(114, 10, '6');
map.fill(117, 7, 12, 6);
map.put(124, 13, 'X');

export const torre = {
  id: 'torre',
  number: 4,
  name: 'Torre de Comando',
  intro: 'O guardião da torre ainda obedece às ordens antigas. Desliga-o com a bobina da sala e sobe até à saída.',
  map: map.rows(),
  signs: map.signs,
  guardian: { minX: 62.5, maxX: 90 },
  crates: [[31, 7]], // caixas que já começam em cima de placa
  devices: {
    1: { type: 'door', height: 4, requires: ['!a'] },
    2: { type: 'coil', requires: ['e', 'f'] },
    3: { type: 'relay', requires: ['e'] },
    4: { type: 'relay', requires: ['f'] },
    5: { type: 'lift', mode: 'cycle', width: 3, dx: 6, dy: 0, speed: 2, pause: 1 },
    6: { type: 'lift', mode: 'cycle', width: 2, dx: 0, dy: 3.1, speed: 1.6, pause: 1.2, offsetY: -0.05 },
  },
  wires: [
    { points: [[31, 7], [31, 10], [33, 10]], requires: ['!a'] },
    { points: [[47, 12], [47, 15], [74, 15], [74, 9]], requires: ['f'] },
    { points: [[58, 7], [58, 9.5], [66, 9.5], [66, 9]], requires: ['e'] },
    { points: [[66, 8.6], [70, 8.6]], requires: ['e'] },
    { points: [[74, 8.6], [70, 8.6]], requires: ['f'] },
    { points: [[70, 9], [70, 16], [125, 16], [125, 15.5]], requires: ['guardian'] },
  ],
  exit: { requires: ['guardian'] },
  objectives: [
    { text: 'Sobe até à sala de comando', done: (s) => s.player.position.x > 39 },
    { text: 'Grava um Eco que fique na placa do poleiro', done: (s) => s.plates.get('f').pressed && s.echo },
    { text: 'Empurra a caixa para a placa do chão sem seres visto', done: (s) => s.coils[0].powered },
    { text: 'Atrai a investida do guardião através da bobina', done: (s) => s.guardian.state === 'off' },
    { text: 'Sobe ao topo da torre e sai', done: () => false },
  ],
};
