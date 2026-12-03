import { DICTIONARIES } from './translations.js';

/**
 * Línguas do jogo: português de Portugal (de origem), inglês do Reino Unido e
 * espanhol de Espanha. O texto em português serve de chave, por isso o HTML e
 * as fases ficam escritos em português e só são trocados na altura de mostrar.
 */
export const LANGUAGES = { pt: 'pt-PT', en: 'en-GB', es: 'es-ES' };

let language = 'pt';
const listeners = new Set();

export function currentLanguage() {
  return language;
}

/** Traduz `text` (em português) e troca os {nomes} pelos valores dados. */
export function t(text, values = {}) {
  const translated = DICTIONARIES[language]?.[text] ?? text;
  return translated.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));
}

export function onLanguageChange(listener) {
  listeners.add(listener);
}

export function setLanguage(next, doc = globalThis.document) {
  const code = next in LANGUAGES ? next : 'pt';
  if (code === language) return;
  language = code;
  if (doc) {
    doc.documentElement.lang = LANGUAGES[code];
    translateDom(doc.body);
  }
  for (const listener of listeners) listener(code);
}

// Nós de texto e atributos do HTML, com o português original, registados no arranque.
let staticText = null;
let staticAttrs = null;
const ATTRIBUTES = ['aria-label', 'alt', 'title'];

function capture(root) {
  staticText = [];
  const walker = root.ownerDocument.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const key = node.nodeValue.trim();
    if (key) staticText.push({ node, source: node.nodeValue, key });
  }
  staticAttrs = [...root.querySelectorAll('[aria-label], [alt], [title]')].flatMap((el) => (
    ATTRIBUTES.filter((name) => el.hasAttribute(name)).map((name) => ({ el, name, key: el.getAttribute(name) }))
  ));
}

/**
 * Traduz o texto escrito no HTML. Só mexe no que lá estava no arranque: os
 * textos que o jogo escreve depois (HUD, listas) já passam por t() e são
 * redesenhados quando a língua muda. Um nó que o jogo substituiu fica de fora.
 */
export function translateDom(root) {
  if (!staticText) capture(root);
  for (const { node, source, key } of staticText) {
    if (node.isConnected) node.nodeValue = source.replace(key, t(key));
  }
  for (const { el, name, key } of staticAttrs) el.setAttribute(name, t(key));
}
