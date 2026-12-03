/**
 * Percursos de referência de cada fase, jogados pelo Bot com as mesmas entradas
 * que um jogador. Servem para provar que cada fase tem solução e para medir o
 * tempo de um percurso normal (sem pausas nem esperas deliberadas).
 */
export function routeOficina(bot) {
  bot.wait(10);
  // A · degraus e primeiro chão eletrificado
  bot.walkTo(11.3).jumpTo(13.2).jumpTo(16.5).walkTo(21.4).jumpTo(27.5);
  // C · empurrar a caixa até à parede alta e subir
  bot.approachCrate(0).grab().moveCrateTo(39.5).release();
  bot.jumpTo(39.4).jumpTo(40.8).walkTo(43.3);
  // D · empurrar a caixa da prateleira para a placa e passar a porta
  bot.jumpTo(44.4).approachCrate(1).grab().moveCrateTo(48.5).release();
  bot.wait(30).jumpTo(50).waitUntil((s) => s.doors[0].open, 200, 'porta aberta').walkTo(59.2);
  // E · puxar a caixa do canto, contorná-la e empurrá-la contra a parede
  bot.jumpTo(61.5).walkTo(67.5).approachCrate(2).grab().moveCrateTo(74.5).release();
  bot.jumpTo(71.5).approachCrate(2).grab().moveCrateTo(74.6).release();
  bot.jumpTo(74.4).jumpTo(76.5).walkTo(86.7);
  // F · plataforma móvel horizontal
  bot.waitUntil((s) => s.lifts[0].progress === 0 && s.lifts[0].wait > 0, 900, 'plataforma na beira');
  bot.walkTo(89.5).waitUntil((s) => s.lifts[0].progress === 1, 900, 'fim da plataforma');
  // G · elevador de carga com a caixa
  bot.walkTo(113).approachCrate(3).grab().moveCrateTo(124.3);
  bot.waitUntil((s) => s.lifts[1].progress === 0 && s.lifts[1].wait > 0, 900, 'elevador em baixo');
  bot.moveCrateTo(126.6).release().walkTo(125.6);
  bot.waitUntil((s) => s.lifts[1].progress === 1, 900, 'elevador em cima');
  bot.approachCrate(3).grab().moveCrateTo(131).release();
  bot.approachCrate(3).grab().moveCrateTo(138.5).release();
  bot.jumpTo(138.3).jumpTo(140);
  // H · saltos finais
  bot.walkTo(143).jumpTo(148).walkTo(151.5);
  bot.jumpTo(154.8).jumpTo(158.8).jumpTo(162.8).jumpTo(166.5);
  bot.finish();
}

export function routeLinha(bot) {
  bot.wait(10).walkTo(8.5);
  // A · o Eco fica na placa e segura a porta
  bot.record((b) => b.walkTo(12.5));
  bot.waitUntil((s) => s.doors[0].open, 300, 'porta A').walkTo(25.5);
  // B · gravar uma espera para o Eco só pisar a placa com Íris no elevador
  bot.record((b) => b.wait(150).walkTo(29.5));
  bot.walkTo(35.5).waitUntil((s) => s.lifts[0].progress === 1, 600, 'elevador B');
  // C · caixa na placa mais distante, Eco na mais próxima
  bot.walkTo(43.5).jumpTo(49).approachCrate(0).grab().moveCrateTo(62.5).release();
  bot.walkTo(54.5).record((b) => b.walkTo(58.5));
  bot.waitUntil((s) => s.doors[1].open, 300, 'porta C').walkTo(61.3).jumpTo(64).walkTo(72.5);
  // D · plataformas desencontradas sobre o fosso
  bot.waitUntil((s) => s.lifts[1].progress === 0 && s.lifts[1].wait > 0, 900, 'plataforma 1').walkTo(74.5);
  bot.waitUntil((s) => s.lifts[1].progress === 1, 900, 'fim da plataforma 1');
  bot.waitUntil((s) => s.lifts[2].progress === 0, 900, 'plataforma 2').jumpTo(84.5);
  bot.waitUntil((s) => s.lifts[2].progress === 1, 900, 'fim da plataforma 2').jumpTo(94.5);
  // E · caixa segura a porta, Eco (com espera) leva o elevador
  bot.approachCrate(1).grab().moveCrateTo(103.5).release();
  bot.waitUntil((s) => s.doors[2].open, 300, 'porta E').jumpTo(105).walkTo(112.5);
  bot.record((b) => b.wait(150).walkTo(116.5));
  bot.walkTo(122.5).waitUntil((s) => s.lifts[3].progress === 1, 600, 'elevador E');
  // F · Eco que salta para o pedestal
  bot.walkTo(129.5).record((b) => b.walkTo(132.4).jumpTo(135.6).jumpTo(137.9));
  bot.waitUntil((s) => s.doors[3].open, 400, 'porta F');
  bot.walkTo(132.4).jumpTo(135.6).walkTo(136.3).jumpTo(140).finish();
}

export function routeTorre(bot) {
  bot.wait(10).walkTo(8.3).jumpTo(10.5).jumpTo(14.5).jumpTo(18.5);
  bot.walkTo(21.4).jumpTo(26.5);
  // Porta teimosa: puxar a caixa para fora da placa e saltar a placa
  bot.approachCrate(0).grab().moveCrateTo(29.2).release();
  bot.jumpTo(32.3).waitUntil((s) => s.doors[0].open, 200, 'porta teimosa');
  bot.walkTo(35.5).jumpTo(37).jumpTo(41.5);
  // Eco no poleiro, caixa na placa do chão
  bot.walkTo(43.5).record((b) => b.walkTo(44.6).jumpTo(47.5));
  bot.walkTo(44.6).walkTo(50.5).approachCrate(1).grab().moveCrateTo(58.5).release();
  // Ler a patrulha: esperar que venha da direita e atraí-lo através da bobina
  bot.waitUntil((s) => s.guardian.facing < 0 && s.guardian.position.x > 80, 1800, 'guardião à direita');
  bot.jumpTo(61.5).waitUntil((s) => s.guardian.state === 'off', 1800, 'guardião desligado');
  // Subida final
  bot.walkTo(93.3).jumpTo(94.8).jumpTo(98.5).walkTo(100.5);
  bot.waitUntil((s) => s.lifts[0].progress === 0 && s.lifts[0].wait > 0, 900, 'plataforma');
  bot.walkTo(102.5).waitUntil((s) => s.lifts[0].progress === 1, 900, 'fim da plataforma').jumpTo(111.8);
  bot.waitUntil((s) => s.lifts[1].progress === 0 && s.lifts[1].wait > 0, 900, 'elevador');
  bot.walkTo(115).waitUntil((s) => s.lifts[1].progress === 1, 900, 'topo').jumpTo(118.5).finish();
}

export function routeArmazem(bot) {
  // A · Eco na placa da primeira porta
  bot.wait(10).walkTo(6.5).record((b) => b.walkTo(10.5));
  bot.waitUntil((s) => s.doors[0].open, 300, 'porta A').walkTo(21.3);
  // B · torre de caixas: a da direita cai no fosso, a da esquerda cai em cima
  bot.jumpTo(24.9).approachCrate(1).grab().moveCrateTo(29.6).release().wait(30);
  bot.jumpTo(22.4).approachCrate(0).grab().moveCrateTo(29.6).release().wait(30);
  bot.jumpTo(29.5).jumpTo(31.5);
  // C · o Eco antigo bloqueia a porta: gravar um novo liberta a placa
  bot.walkTo(38.5).record((b) => b.wait(15));
  bot.waitUntil((s) => s.doors[1].open, 300, 'porta C').walkTo(49.5);
  // D · Eco com espera, caixa e Íris no elevador
  bot.walkTo(51.5).waitUntil((s) => s.player.grounded, 60);
  bot.record((b) => b.wait(210).walkTo(53.5));
  bot.approachCrate(2).grab().moveCrateTo(59.7).release();
  bot.walkTo(58.7).waitUntil((s) => s.lifts[0].progress === 1, 600, 'elevador D');
  bot.approachCrate(2).grab().moveCrateTo(69.6).release();
  bot.jumpTo(69.3).jumpTo(71.5).walkTo(77.3);
  // E · plataforma sobre o fosso
  bot.waitUntil((s) => s.lifts[1].progress === 0 && s.lifts[1].wait > 0, 900, 'plataforma');
  bot.walkTo(79.5).waitUntil((s) => s.lifts[1].progress === 1, 900, 'fim da plataforma').walkTo(89.5);
  // F · eclusa: o Eco pisa a placa e sai dela
  bot.walkTo(95.5).waitUntil((s) => s.player.grounded, 60).walkTo(95.5);
  bot.record((b) => b.walkTo(98.5).wait(150).walkTo(95.5));
  bot.waitUntil((s) => s.doors[2].open, 200, 'porta 4').walkTo(104);
  bot.waitUntil((s) => s.doors[3].open, 400, 'porta 5').walkTo(108.6).jumpTo(113.6);
  // G · elevador de serviço e saltos
  bot.waitUntil((s) => s.lifts[2].progress === 0 && s.lifts[2].wait > 0, 900, 'elevador G');
  bot.walkTo(115.9).waitUntil((s) => s.lifts[2].progress === 1, 900, 'topo').walkTo(119.5);
  bot.walkTo(120.5).jumpTo(123.8).jumpTo(127.4).jumpTo(130.3).finish();
}

export function routeNucleo(bot) {
  // A · fechadura: a caixa sai de C para A, o Eco segura B e Íris passa
  bot.wait(10).approachCrate(0).grab().moveCrateTo(9.5).release();
  bot.walkTo(5.5).record((b) => b.walkTo(7.7).jumpTo(11.0).jumpTo(13.9).walkTo(15.5));
  bot.walkTo(7.7).jumpTo(11.0).jumpTo(13.9).waitUntil((s) => s.doors[0].open, 300, 'fechadura');
  bot.walkTo(22.3).jumpTo(23.5).jumpTo(25.5);
  // B · o Eco desce para a placa F e serve de isco; Íris segura G no poleiro
  bot.record((b) => b.wait(150).jumpTo(28).walkTo(32.5).waitUntil((s) => s.player.grounded, 90).walkTo(32.5));
  bot.jumpTo(29.5).waitUntil((s) => s.guardian.state === 'off', 4000, 'guardião desligado');
  // C · travessia final
  bot.walkTo(31).walkTo(86).jumpTo(88).jumpTo(91.5).walkTo(92.5);
  bot.waitUntil((s) => s.lifts[0].progress === 0 && s.lifts[0].wait > 0, 900, 'plataforma');
  bot.walkTo(95).waitUntil((s) => s.lifts[0].progress === 1, 900, 'fim da plataforma').jumpTo(108).finish();
}

export const ROUTES = { oficina: routeOficina, linha: routeLinha, armazem: routeArmazem, torre: routeTorre, nucleo: routeNucleo };
