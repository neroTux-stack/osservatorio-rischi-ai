import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkAdditions } from '../scripts/check-additions.mjs';

const PATH = 'data/entries/2026/12/2026-12-10-example.json';
const line = (over = {}) => {
  const c = { from: '000000', to: '100644', status: 'A', path: PATH, ...over };
  return `:${c.from} ${c.to} 0000000 1234567 ${c.status}\t${c.path}`;
};
const none = () => false;

test('accepts new entry files and returns their paths', () => {
  assert.deepEqual(checkAdditions(`${line()}\n`, none), { paths: [PATH], errors: [] });
});

test('refuses a changed or deleted entry', () => {
  for (const over of [{ from: '100644', status: 'M' }, { from: '100644', to: '000000', status: 'D' }]) {
    assert.equal(checkAdditions(line(over), none).errors.length, 1);
  }
});

test('refuses a new file outside the entries', () => {
  for (const path of ['site/app.js', '.github/workflows/x.yml', 'data/entries/2026/12/x.html',
    'data/entries/../../site/app.json', '"data/entries/2026/12/\\303\\250.json"']) {
    assert.equal(checkAdditions(line({ path }), none).errors.length, 1, path);
  }
});

test('refuses links and executable files', () => {
  for (const to of ['120000', '100755', '160000']) {
    assert.equal(checkAdditions(line({ to }), none).errors.length, 1, to);
  }
});

test('refuses an entry that already exists', () => {
  assert.equal(checkAdditions(line(), (p) => p === PATH).errors.length, 1);
});

test('refuses an empty change and more than 60 entries', () => {
  assert.equal(checkAdditions('', none).errors.length, 1);
  const many = Array.from({ length: 61 }, (_, i) =>
    line({ path: `data/entries/2026/12/2026-12-10-e${i}.json` })).join('\n');
  assert.equal(checkAdditions(many, none).errors.length, 1);
});
