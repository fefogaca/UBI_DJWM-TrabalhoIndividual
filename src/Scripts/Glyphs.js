/**
 * Glifos das ações (teclas, botões de comando e ícones táteis).
 *
 * Os textos do jogo marcam as ações entre parênteses retos: "[interact]
 * agarrar a caixa" ou "[move] para andar". Aqui cada marca passa a desenho,
 * conforme o aparelho que a pessoa usou por último: o teclado mostra a tecla,
 * um comando de Xbox mostra o A verde, um de PlayStation mostra a cruz, e no
 * telemóvel aparece o ícone do botão que está no ecrã.
 * Marcas que não são ações ("[A]", "[Esc]") ficam como tecla.
 */

import { t } from './I18n.js';

const SVG = 'http://www.w3.org/2000/svg';

/** Desenhos dos botões (24×24, traço). */
const PATHS = {
  cross: 'M7 7l10 10M17 7L7 17',
  square: 'M7 7h10v10H7z',
  circle: 'M12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12z',
  menu: 'M6 8h12M6 12h12M6 16h12',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  up: 'M5 15l7-7 7 7',
  hand: 'M8 13V7.5a1.5 1.5 0 0 1 3 0V12m0-5.5a1.5 1.5 0 0 1 3 0V12m0-4a1.5 1.5 0 0 1 3 0v6a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-2.5-3.5a1.5 1.5 0 0 1 2.4-1.8L8 14',
  pause: 'M9 6v12M15 6v12',
  restart: 'M5 12a7 7 0 1 0 2.1-5M5 4v4h4',
};

/** O que desenhar para cada ação, por aparelho. */
const ACTIONS = {
  keyboard: {
    move: [['key', 'A'], ['key', 'D']],
    jump: [['key', 'Espaço']],
    interact: [['key', 'E']],
    pause: [['key', 'Esc']],
    restart: [['key', 'R']],
  },
  xbox: {
    move: [['stick', 'L']],
    jump: [['button', 'A', 'xbox-a']],
    interact: [['button', 'X', 'xbox-x']],
    pause: [['icon', 'menu', 'pad-system']],
    back: [['button', 'B', 'xbox-b']],
    restart: [['icon', 'menu', 'pad-system']],
  },
  playstation: {
    move: [['stick', 'L']],
    jump: [['icon', 'cross', 'ps-cross']],
    interact: [['icon', 'square', 'ps-square']],
    pause: [['icon', 'menu', 'pad-system']],
    back: [['icon', 'circle', 'ps-circle']],
    restart: [['icon', 'menu', 'pad-system']],
  },
  touch: {
    move: [['icon', 'left', 'touch-glyph'], ['icon', 'right', 'touch-glyph']],
    jump: [['icon', 'up', 'touch-glyph']],
    interact: [['icon', 'hand', 'touch-glyph']],
    pause: [['icon', 'pause', 'touch-glyph']],
    restart: [['icon', 'restart', 'touch-glyph']],
  },
};

/** Aparelho usado por último: 'keyboard', 'xbox', 'playstation' ou 'touch'. */
let device = globalThis.matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'keyboard';
const listeners = new Set();
globalThis.document?.documentElement.setAttribute('data-device', device);

export function currentDevice() {
  return device;
}

/** Muda o aparelho ativo e avisa quem desenha glifos (HUD, pausa). */
export function setDevice(next) {
  if (next === device) return;
  device = next;
  globalThis.document?.documentElement.setAttribute('data-device', next);
  for (const listener of listeners) listener(next);
}

export function onDeviceChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function icon(doc, name) {
  const svg = doc.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = doc.createElementNS(SVG, 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}

function glyph(doc, [kind, value, variant]) {
  if (kind === 'key') {
    const key = doc.createElement('kbd');
    key.textContent = t(value);
    return key;
  }
  const el = doc.createElement('span');
  el.className = `glyph glyph-${kind}${variant ? ` ${variant}` : ''}`;
  if (kind === 'icon') el.append(icon(doc, value));
  else el.textContent = value;
  return el;
}

/** Nomes lidos pelos leitores de ecrã, para não dependerem só do desenho. */
const SPOKEN = { move: 'mover', jump: 'saltar', interact: 'interagir', pause: 'pausa', back: 'voltar', restart: 'recomeçar' };

/** Escreve `text` em `target`, trocando as marcas [ação] pelos glifos certos. */
export function renderGlyphs(target, text, doc = document) {
  const table = ACTIONS[device] ?? ACTIONS.keyboard;
  const parts = text.split(/\[([^\]]+)\]/);
  target.replaceChildren(...parts.flatMap((part, i) => {
    if (i % 2 === 0) return part ? [doc.createTextNode(part)] : [];
    const recipe = table[part] ?? ACTIONS.keyboard[part];
    if (!recipe) return [glyph(doc, ['key', part])];
    const group = doc.createElement('span');
    group.className = 'glyphs';
    group.setAttribute('role', 'img');
    group.setAttribute('aria-label', t(SPOKEN[part] ?? part));
    group.append(...recipe.map((item) => glyph(doc, item)));
    return [group];
  }));
}
