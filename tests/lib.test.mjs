import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, filterEntries, parseState, formatState } from '../site/lib.js';

const empty = { lang: null, q: '', theme: '', kind: '', source: '', period: '' };
const entry = (over) => ({
  id: 'x', kind: 'paper', themes: ['mitigation'], title: 'A title', published: '2026-12-10',
  summary: { it: 'Testo', en: 'Text' }, source_type: 'research', ...over,
});
const entries = [
  entry({ id: 'a', published: '2026-11-30', title: 'Older work' }),
  entry({ id: 'b', kind: 'incident', themes: ['ethics', 'incident'], source_type: 'vendor',
    published: '2026-12-20', title: { it: 'Caso nella società', en: 'Case in society' } }),
  entry({ id: 'c', authors: 'Rossi, Bianchi', limits: { it: 'Solo abstract', en: 'Abstract only' } }),
];
const ids = (state) => filterEntries(entries, { ...empty, ...state }).map((e) => e.id);

test('normalize ignores accents and case', () => {
  assert.equal(normalize('Società'), normalize('SOCIETA'));
});

test('without filters all entries come back, newest first', () => {
  assert.deepEqual(ids({}), ['b', 'c', 'a']);
});

test('filters by theme, kind, source and period', () => {
  assert.deepEqual(ids({ theme: 'ethics' }), ['b']);
  assert.deepEqual(ids({ kind: 'paper' }), ['c', 'a']);
  assert.deepEqual(ids({ source: 'vendor' }), ['b']);
  assert.deepEqual(ids({ period: '2026-12' }), ['b', 'c']);
  assert.deepEqual(ids({ period: '2026-12-10' }), ['c']);
  assert.deepEqual(ids({ kind: 'paper', period: '2026-11' }), ['a']);
});

test('search covers both languages, authors and limits', () => {
  assert.deepEqual(ids({ q: 'SOCIETA' }), ['b']);
  assert.deepEqual(ids({ q: 'society' }), ['b']);
  assert.deepEqual(ids({ q: 'bianchi' }), ['c']);
  assert.deepEqual(ids({ q: 'abstract' }), ['c']);
});

test('search needs every word, in any order', () => {
  assert.deepEqual(ids({ q: '  work older ' }), ['a']);
  assert.deepEqual(ids({ q: 'work society' }), []);
});

test('filtering leaves the original list alone', () => {
  const before = entries.map((e) => e.id);
  ids({});
  assert.deepEqual(entries.map((e) => e.id), before);
});

test('an address with unknown values falls back to no filter', () => {
  assert.deepEqual(parseState('#lang=xx&theme=foo&kind=__proto__&source=1&period=2026-13&zzz=1'), empty);
  assert.deepEqual(parseState(''), empty);
  assert.deepEqual(parseState('#%E0%A4%A'), empty);
});

test('state survives the round trip through the address', () => {
  const s = { lang: 'en', q: 'a & b=c #è', theme: 'ethics', kind: 'incident', source: 'vendor', period: '2026-12-20' };
  assert.deepEqual(parseState(formatState(s)), s);
  assert.deepEqual(parseState(formatState(empty)), empty);
});

test('search covers developments', () => {
  const list = [entry({ id: 'u', updates: [{ date: '2026-12-20', url: 'https://x.example', text: { it: 'Ricorso respinto', en: 'Appeal rejected' } }] })];
  assert.equal(filterEntries(list, { ...empty, q: 'respinto' }).length, 1);
  assert.equal(filterEntries(list, { ...empty, q: 'appeal' }).length, 1);
});
