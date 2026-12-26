import { KINDS, THEMES, SOURCE_TYPES } from './schema.js';

export const LANGS = ['it', 'en'];

export function normalize(s) {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

const texts = (v) => (v && typeof v === 'object' ? Object.values(v) : [v ?? '']);

function searchable(e) {
  return normalize([
    ...texts(e.title), ...texts(e.summary), ...texts(e.limits), e.authors ?? '', e.arxiv ?? '',
    ...(e.updates ?? []).flatMap((u) => texts(u.text)),
  ].join('\n'));
}

export function filterEntries(entries, state) {
  const words = normalize(state.q).split(/\s+/).filter(Boolean);
  return entries
    .filter((e) => (!state.theme || e.themes.includes(state.theme))
      && (!state.kind || e.kind === state.kind)
      && (!state.source || e.source_type === state.source)
      && (!state.period || e.published.startsWith(state.period)))
    .filter((e) => {
      if (words.length === 0) return true;
      const text = searchable(e);
      return words.every((w) => text.includes(w));
    })
    .sort((a, b) => b.published.localeCompare(a.published) || a.id.localeCompare(b.id));
}

export function parseState(hash) {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const pick = (key, allowed) => (allowed.includes(params.get(key)) ? params.get(key) : '');
  const period = params.get('period') ?? '';
  return {
    lang: pick('lang', LANGS) || null,
    q: params.get('q') ?? '',
    theme: pick('theme', THEMES),
    kind: pick('kind', KINDS),
    source: pick('source', SOURCE_TYPES),
    period: /^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/.test(period) ? period : '',
  };
}

export function formatState(state) {
  const params = new URLSearchParams();
  for (const key of ['lang', 'q', 'theme', 'kind', 'source', 'period']) {
    if (state[key]) params.set(key, state[key]);
  }
  const text = params.toString();
  return text ? `#${text}` : '';
}
