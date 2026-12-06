import { DICTIONARIES } from './translations.js';

// idiomas > pt-pt (original) inglês e espanhol
// o texto em português é a chave então html e fases ficam em pt
export const LANGUAGES = { pt: 'pt-PT', en: 'en-GB', es: 'es-ES' };

let language = 'pt';
const listeners = new Set();

export function currentLanguage() {
  return language;
}

// traduz e troca os {nomes} pelos valores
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

// nós de texto do html com o original guardados no começo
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

// traduz o texto fixo do html
// o que o jogo escreve depois já passa pelo t()
export function translateDom(root) {
  if (!staticText) capture(root);
  for (const { node, source, key } of staticText) {
    if (node.isConnected) node.nodeValue = source.replace(key, t(key));
  }
  for (const { el, name, key } of staticAttrs) el.setAttribute(name, t(key));
}
