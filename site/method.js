import { dictionaries } from './i18n.js';
import { parseState, formatState } from './lib.js';
import { el, initialLang, rememberLang, translatePage } from './page.js';

const ISSUES = 'https://github.com/neroTux-stack/osservatorio-rischi-ai/issues/new?template=correction.yml';
const state = parseState(location.hash);
state.lang = initialLang(state.lang);

function render() {
  const d = dictionaries[state.lang];
  const m = d.method;
  translatePage(state.lang);
  document.title = `${m.title}, ${d.title}`;
  document.querySelector('#home-link').href = `./${formatState(state)}`;
  history.replaceState(null, '', formatState(state));
  const paragraphs = (list) => list.map((text) => el('p', { textContent: text }));
  document.querySelector('#method').replaceChildren(
    el('h2', { textContent: m.criterionTitle }),
    el('ul', {}, ...m.criterion.map((text) => el('li', { textContent: text }))),
    el('h2', { textContent: m.meaningTitle }), ...paragraphs(m.meaning),
    el('h2', { textContent: m.aiTitle }), ...paragraphs(m.ai),
    el('h2', { textContent: m.datesTitle }), ...paragraphs(m.dates),
    el('h2', { textContent: m.updatesTitle }), ...paragraphs(m.updates),
    el('h2', { textContent: m.errorsTitle }), ...paragraphs(m.errors),
    el('p', {}, el('a', { href: ISSUES, textContent: m.errorsLink })),
    el('p', { className: 'licence', textContent: m.licence }),
  );
}

for (const button of document.querySelectorAll('[data-lang]')) {
  button.addEventListener('click', () => {
    state.lang = button.dataset.lang;
    rememberLang(state.lang);
    render();
  });
}
render();
