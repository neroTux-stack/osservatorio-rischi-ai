import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateEntry, validateAll, loadEntries } from '../scripts/validate.mjs';

const paper = (over = {}) => ({
  id: '2026-12-10-example-paper',
  kind: 'paper',
  themes: ['deception'],
  title: 'An example paper',
  published: '2026-12-10',
  published_basis: 'submitted',
  added: '2026-12-26',
  summary: { it: 'Sintesi di prova.', en: 'Test summary.' },
  source_type: 'research',
  url: 'https://arxiv.org/abs/2612.00001',
  arxiv: '2612.00001',
  ...over,
});

const incident = (over = {}) => {
  const { arxiv, ...base } = paper();
  return {
    ...base,
    id: '2026-12-10-example-incident',
    kind: 'incident',
    themes: ['incident'],
    title: { it: 'Incidente di prova', en: 'Test incident' },
    event_date: { it: 'novembre 2026', en: 'November 2026' },
    source_type: 'vendor',
    url: 'https://example.org/report',
    ...over,
  };
};

const hasError = (errors, text) =>
  assert.ok(errors.some((e) => e.includes(text)), `expected "${text}" in ${JSON.stringify(errors)}`);

test('accepts a complete paper with every optional field', () => {
  assert.deepEqual(validateEntry(paper({
    subthemes: ['reward-hacking'], authors: 'A. Author', score: 15,
    limits: { it: 'Letto solo l’abstract.', en: 'Abstract only.' },
  })), []);
});

test('accepts a complete incident', () => assert.deepEqual(validateEntry(incident()), []));

for (const [name, over, text] of [
  ['missing English summary', { summary: { it: 'x' } }, 'summary.en'],
  ['blank Italian summary', { summary: { it: ' ', en: 'x' } }, 'summary.it'],
  ['limits in one language only', { limits: { it: 'x' } }, 'limits.en'],
  ['http url', { url: 'http://example.org/' }, 'url'],
  ['unparseable url', { url: 'https://' }, 'url'],
  ['unknown theme', { themes: ['foo'] }, 'foo'],
  ['no themes', { themes: [] }, 'themes'],
  ['unknown kind', { kind: 'rumour' }, 'kind'],
  ['unknown source type', { source_type: 'press' }, 'source_type'],
  ['unknown date basis', { published_basis: 'guess' }, 'published_basis'],
  ['unknown subtheme', { subthemes: ['foo'] }, 'subthemes'],
  ['unknown field', { rating: 3 }, 'rating'],
  ['impossible date', { published: '2026-02-30' }, 'published'],
  ['impossible added date', { added: '26/12/2026' }, 'added'],
  ['score above 15', { score: 16 }, 'score'],
  ['malformed arxiv id', { arxiv: '2612.1' }, 'arxiv'],
  ['malformed id', { id: 'Example' }, 'id'],
  ['event date on a paper', { event_date: { it: 'x', en: 'x' } }, 'event_date'],
  ['bilingual title on a paper', { title: { it: 'x', en: 'x' } }, 'title'],
]) {
  test(`rejects ${name}`, () => hasError(validateEntry(paper(over)), text));
}

test('rejects an incident whose title has one language', () =>
  hasError(validateEntry(incident({ title: { it: 'x' } })), 'title.en'));

test('rejects a value that is not an object', () => assert.equal(validateEntry(null).length, 1));

for (const [field, over] of [
  ['arxiv', { url: 'https://example.org/other' }],
  ['url', { arxiv: undefined }],
]) {
  test(`rejects two papers sharing ${field}, naming both ids`, () => {
    const second = paper({ id: '2026-12-10-second-paper', ...over });
    if (second.arxiv === undefined) delete second.arxiv;
    const errors = validateAll([paper(), second]).filter((e) => e.includes(field));
    hasError(errors, '2026-12-10-example-paper');
    hasError(errors, '2026-12-10-second-paper');
  });
}

test('treats urls differing only by trailing slash as the same source', () => {
  const a = paper({ url: 'https://example.org/a' });
  const b = paper({ id: '2026-12-10-second-paper', url: 'https://example.org/a/', arxiv: '2612.00002' });
  hasError(validateAll([a, b]), 'url');
});

test('allows two incidents to share a url', () =>
  assert.deepEqual(validateAll([incident(), incident({ id: '2026-12-10-second-incident' })]), []));

test('rejects a repeated id', () =>
  hasError(validateAll([incident(), incident()]), 'id'));

test('loadEntries reads nested files and names a file that is not JSON', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'entries-'));
  try {
    await mkdir(join(dir, '2026', '12'), { recursive: true });
    await writeFile(join(dir, '2026', '12', `${paper().id}.json`), JSON.stringify(paper()));
    assert.deepEqual(await loadEntries(dir), [paper()]);
    await writeFile(join(dir, '2026', '12', 'broken.json'), '{');
    await assert.rejects(loadEntries(dir), /broken\.json/);
  } finally {
    await rm(dir, { recursive: true });
  }
});

test('loadEntries rejects a file stored away from its date folder or id', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'entries-'));
  try {
    await mkdir(join(dir, '2026', '11'), { recursive: true });
    await writeFile(join(dir, '2026', '11', `${paper().id}.json`), JSON.stringify(paper()));
    await assert.rejects(loadEntries(dir), /2026\/12/);
  } finally {
    await rm(dir, { recursive: true });
  }
});

const development = (over = {}) => ({
  date: '2026-12-20', url: 'https://example.org/later', text: { it: 'Sviluppo.', en: 'Development.' }, ...over,
});

test('accepts developments in date order', () => {
  assert.deepEqual(validateEntry(paper({ updates: [development(), development({ date: '2026-12-21' })] })), []);
});

test('refuses developments that are incomplete, out of order or empty', () => {
  const cases = [
    [[], 'updates'], ['x', 'updates'], [[null], 'updates[0]'],
    [[development({ date: '2026-02-31' })], 'updates[0].date'],
    [[development({ date: '2026-12-01' })], 'updates[0].date'],
    [[development({ url: 'http://example.org' })], 'updates[0].url'],
    [[development({ text: { it: 'x' } })], 'updates[0].text.en'],
    [[development({ note: 'x' })], 'updates[0].note'],
    [[development({ date: '2026-12-22' }), development()], 'updates[1].date'],
  ];
  for (const [updates, expected] of cases) hasError(validateEntry(paper({ updates })), expected);
});
