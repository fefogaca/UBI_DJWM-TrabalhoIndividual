// percursos de cada fase que o bot joga
// prova que tem solução e mede o tempo
export function routeOficina(bot) {
  bot.wait(10);
  // a > degraus e primeiro chão elétrico
  bot.walkTo(11.3).jumpTo(13.2).jumpTo(16.5).walkTo(21.4).jumpTo(27.5);
  // c > empurra a caixa até a parede alta e sobe
  bot.approachCrate(0).grab().moveCrateTo(39.5).release();
  bot.jumpTo(39.4).jumpTo(40.8).walkTo(43.3);
  // d > empurra a caixa da prateleira pra placa e passa a porta
  bot.jumpTo(44.4).approachCrate(1).grab().moveCrateTo(48.5).release();
  bot.wait(30).jumpTo(50).waitUntil((s) => s.doors[0].open, 200, 'porta aberta').walkTo(59.2);
  // e > puxa a caixa do canto contorna e empurra na parede
  bot.jumpTo(61.5).walkTo(67.5).approachCrate(2).grab().moveCrateTo(74.5).release();
  bot.jumpTo(71.5).approachCrate(2).grab().moveCrateTo(74.6).release();
  bot.jumpTo(74.4).jumpTo(76.5).walkTo(86.7);
  // f > plataforma móvel
  bot.waitUntil((s) => s.lifts[0].progress === 0 && s.lifts[0].wait > 0, 900, 'plataforma na beira');
  bot.walkTo(89.5).waitUntil((s) => s.lifts[0].progress === 1, 900, 'fim da plataforma');
  // g > elevador com a caixa
  bot.walkTo(113).approachCrate(3).grab().moveCrateTo(124.3);
  bot.waitUntil((s) => s.lifts[1].progress === 0 && s.lifts[1].wait > 0, 900, 'elevador em baixo');
  bot.moveCrateTo(126.6).release().walkTo(125.6);
  bot.waitUntil((s) => s.lifts[1].progress === 1, 900, 'elevador em cima');
  bot.approachCrate(3).grab().moveCrateTo(131).release();
  bot.approachCrate(3).grab().moveCrateTo(138.5).release();
  bot.jumpTo(138.3).jumpTo(140);
  // h > pulos finais
  bot.walkTo(143).jumpTo(148).walkTo(151.5);
  bot.jumpTo(154.8).jumpTo(158.8).jumpTo(162.8).jumpTo(166.5);
  bot.finish();
}

export const ROUTES = { oficina: routeOficina };
