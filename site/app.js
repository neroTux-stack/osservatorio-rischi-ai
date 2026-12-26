import { dictionaries, fill } from './i18n.js';
import { filterEntries, parseState, formatState } from './lib.js';
import { KINDS, THEMES, SOURCE_TYPES } from './schema.js';
import { el, initialLang, rememberLang, translatePage } from './page.js';

const PAGE_SIZE = 60;
const STRIP_DAYS = 35;
const DAY_MS = 86400000;

const $ = (id) => document.getElementById(id);
const form = $('filters');
const open = new Set();
let entries = null;
let failed = false;
let shown = PAGE_SIZE;
let state = parseState(location.hash);
state.lang = initialLang(state.lang);

const dict = () => dictionaries[state.lang];
const local = (value) => (typeof value === 'string' ? value : value[state.lang]);
const formatDate = (day, options) => new Intl.DateTimeFormat(state.lang === 'it' ? 'it-IT' : 'en-GB', { timeZone: 'UTC', ...options })
  .format(new Date(`${day}T00:00:00Z`));
const longDate = (day) => formatDate(day, { day: 'numeric', month: 'long', year: 'numeric' });
const isFiltered = () => Boolean(state.q.trim() || state.theme || state.kind || state.source || state.period);

function periodLabel(period) {
  return period.length === 10 ? longDate(period) : formatDate(`${period}-01`, { month: 'long', year: 'numeric' });
}

function fillSelect(name, all, options) {
  const select = form.elements[name];
  select.replaceChildren(el('option', { value: '', textContent: all }),
    ...options.map(([value, text]) => el('option', { value, textContent: text })));
  select.value = state[name];
}

function renderFilters() {
  const d = dict();
  fillSelect('theme', d.filters.allThemes, THEMES.map((v) => [v, d.themes[v]]));
  fillSelect('kind', d.filters.allKinds, KINDS.map((v) => [v, d.kinds[v]]));
  fillSelect('source', d.filters.allSources, SOURCE_TYPES.map((v) => [v, d.sources[v]]));
  const periods = [...new Set((entries ?? []).map((e) => e.published.slice(0, 7)))].sort().reverse();
  if (state.period && !periods.includes(state.period)) periods.unshift(state.period);
  fillSelect('period', d.filters.allPeriods, periods.map((v) => [v, periodLabel(v)]));
  if (form.elements.q.value !== state.q) form.elements.q.value = state.q;
}

function renderStrip(matching) {
  const strip = $('strip');
  if (!entries?.length) return;
  const d = dict();
  const focused = strip.contains(document.activeElement) ? document.activeElement.dataset.day : null;
  const byDay = new Map();
  for (const e of entries) byDay.set(e.published, [...(byDay.get(e.published) ?? []), e]);
  const last = Date.parse([...byDay.keys()].sort().at(-1));
  const start = last - (STRIP_DAYS - 1) * DAY_MS;
  const nodes = [];
  for (let t = start; t <= last; t += DAY_MS) {
    const day = new Date(t).toISOString().slice(0, 10);
    const list = [...(byDay.get(day) ?? [])].sort((a, b) => (a.kind === 'incident') - (b.kind === 'incident'));
    const marks = el('span', { className: 'marks' }, ...list.map((e) => el('span', {
      className: `mark${e.kind === 'incident' ? ' mark-incident' : ''}${matching.has(e.id) ? '' : ' mark-off'}`,
    })));
    const label = el('span', { className: 'day-number', textContent: String(Number(day.slice(8))) });
    const month = el('span', { className: 'month', textContent: t === start || day.endsWith('-01') ? formatDate(day, { month: 'short' }) : '' });
    if (list.length === 0) {
      nodes.push(el('span', { className: 'day', 'aria-hidden': 'true' }, marks, label, month));
      continue;
    }
    nodes.push(el('button', {
      type: 'button', className: 'day', 'data-day': day, 'aria-pressed': String(state.period === day),
      'aria-label': fill(list.length === 1 ? d.strip.dayOne : d.strip.day, { date: longDate(day), n: list.length }),
      title: longDate(day),
    }, marks, label, month));
  }
  const atStart = strip.childElementCount === 0;
  strip.replaceChildren(...nodes);
  if (atStart) strip.scrollLeft = strip.scrollWidth;
  if (focused) strip.querySelector(`[data-day="${focused}"]`)?.focus();
}

function definition(term, value) {
  return el('div', {}, el('dt', { textContent: term }), el('dd', { textContent: value }));
}

function renderBody(entry) {
  const d = dict();
  const body = el('div', { className: 'body' }, el('p', { className: 'summary', textContent: local(entry.summary) }));
  if (entry.limits) {
    body.append(el('p', { className: 'limits' }, el('strong', { textContent: `${d.entry.limits}: ` }), local(entry.limits)));
  }
  if (entry.updates) {
    body.append(el('section', { className: 'updates' }, el('h3', { textContent: d.entry.updates }),
      ...entry.updates.map((update) => el('p', {}, el('time', { dateTime: update.date, textContent: longDate(update.date) }),
        el('span', { textContent: local(update.text) }), ' ',
        el('a', { href: update.url, target: '_blank', rel: 'noopener noreferrer' }, d.entry.updateSource,
          el('span', { className: 'sr', textContent: ` ${d.entry.newTab}` }))))));
  }
  const facts = el('dl', { className: 'facts' });
  if (entry.event_date) facts.append(definition(d.entry.event, local(entry.event_date)));
  facts.append(definition(d.entry.published, `${longDate(entry.published)} (${d.bases[entry.published_basis]})`));
  if (entry.authors) facts.append(definition(d.entry.authors, entry.authors));
  const themes = [...entry.themes.map((t) => d.themes[t]), ...(entry.subthemes ?? []).map((t) => d.subthemes[t])];
  facts.append(definition(d.entry.themes, themes.join(', ')));
  if (entry.score !== undefined) facts.append(definition(d.entry.score, fill(d.entry.scoreValue, { n: entry.score })));
  facts.append(definition(d.entry.added, longDate(entry.added)));
  body.append(facts, el('a', { className: 'source', href: entry.url, target: '_blank', rel: 'noopener noreferrer' },
    d.entry.open, el('span', { className: 'sr', textContent: ` ${d.entry.newTab}` })));
  return body;
}

function renderEntry(entry) {
  const d = dict();
  const title = el('span', { className: 'entry-title', textContent: local(entry.title) });
  if (typeof entry.title === 'string') title.lang = 'en';
  const details = el('details', { className: `entry${entry.kind === 'incident' ? ' entry-incident' : ''}`, id: entry.id },
    el('summary', {}, title, el('span', { className: 'entry-kind' },
      el('span', { className: 'kind', textContent: d.kinds[entry.kind] }),
      el('span', { textContent: d.sources[entry.source_type] }),
      ...(entry.updates ? [el('span', { className: 'updated', textContent: fill(d.entry.updatedOn, { date: longDate(entry.updates.at(-1).date) }) })] : []))));
  if (open.has(entry.id)) {
    details.append(renderBody(entry));
    details.open = true;
  }
  details.addEventListener('toggle', () => {
    if (details.open) {
      open.add(entry.id);
      if (!details.querySelector('.body')) details.append(renderBody(entry));
    } else open.delete(entry.id);
  });
  return details;
}

function renderList(found) {
  const groups = [];
  for (const entry of found.slice(0, shown)) {
    if (groups.at(-1)?.day !== entry.published) groups.push({ day: entry.published, items: [] });
    groups.at(-1).items.push(entry);
  }
  $('list').replaceChildren(...groups.map(({ day, items }) => el('section', { className: 'group' },
    el('h2', {}, el('time', { dateTime: day, textContent: longDate(day) })),
    el('div', { className: 'group-items' }, ...items.map(renderEntry)))));
  if (found.length === 0) $('list').replaceChildren(el('p', { className: 'empty', textContent: dict().empty }));
}

function render() {
  const d = dict();
  translatePage(state.lang);
  document.title = d.title;
  $('method-link').href = `method.html${formatState(state)}`;
  renderFilters();
  $('reset').hidden = !isFiltered();
  if (!entries) {
    $('count').textContent = failed ? d.loadError : d.loading;
    return;
  }
  const found = filterEntries(entries, state);
  renderStrip(new Set(found.map((e) => e.id)));
  $('count').textContent = fill(isFiltered() ? d.count : d.countAll, { n: found.length, total: entries.length });
  renderList(found);
  const left = found.length - shown;
  $('more').hidden = left <= 0;
  $('more').textContent = fill(d.more, { n: Math.min(left, PAGE_SIZE) });
}

function change(next) {
  state = { ...state, ...next };
  shown = PAGE_SIZE;
  history.replaceState(null, '', formatState(state) || location.pathname);
  render();
}

form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('input', (event) => change({ [event.target.name]: event.target.value }));
$('reset').addEventListener('click', () => {
  change({ q: '', theme: '', kind: '', source: '', period: '' });
  form.elements.q.focus();
});
$('more').addEventListener('click', () => {
  const firstNew = shown;
  shown += PAGE_SIZE;
  render();
  document.querySelectorAll('.entry > summary')[firstNew]?.focus();
});
$('strip').addEventListener('click', (event) => {
  const day = event.target.closest('[data-day]')?.dataset.day;
  if (day) change({ period: state.period === day ? '' : day });
});
$('skip').addEventListener('click', (event) => {
  event.preventDefault();
  $('list').focus();
  $('list').scrollIntoView();
});
for (const button of document.querySelectorAll('[data-lang]')) {
  button.addEventListener('click', () => {
    rememberLang(button.dataset.lang);
    const keep = shown;
    change({ lang: button.dataset.lang });
    if (keep !== shown) { shown = keep; render(); }
  });
}
addEventListener('hashchange', () => {
  const next = parseState(location.hash);
  change({ ...next, lang: next.lang ?? state.lang });
});

change({});
try {
  const response = await fetch('entries.json');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  entries = await response.json();
} catch (error) {
  failed = true;
  console.error(error);
}
render();
