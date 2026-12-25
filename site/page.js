import { dictionaries } from './i18n.js';
import { LANGS } from './lib.js';

const STORAGE_KEY = 'lang';

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key in node && key !== 'list') node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

export function initialLang(fromAddress) {
  if (fromAddress) return fromAddress;
  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* storage may be blocked */ }
  if (LANGS.includes(saved)) return saved;
  return (navigator.languages?.[0] ?? navigator.language ?? '').toLowerCase().startsWith('it') ? 'it' : 'en';
}

export function rememberLang(lang) {
  try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* storage may be blocked */ }
}

export function translatePage(lang) {
  const lookup = (path) => path.split('.').reduce((o, k) => o[k], dictionaries[lang]);
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll('[data-t]')) node.textContent = lookup(node.dataset.t);
  for (const node of document.querySelectorAll('[data-t-placeholder]')) node.placeholder = lookup(node.dataset.tPlaceholder);
  for (const node of document.querySelectorAll('[data-t-label]')) node.setAttribute('aria-label', lookup(node.dataset.tLabel));
  for (const button of document.querySelectorAll('[data-lang]')) {
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
  }
}
