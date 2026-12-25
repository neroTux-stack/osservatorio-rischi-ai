import { test } from 'node:test';
import assert from 'node:assert/strict';
import { it as italian, en as english } from '../site/i18n.js';
import { KINDS, THEMES, SOURCE_TYPES, SUBTHEMES, DATE_BASES } from '../site/schema.js';

const paths = (o, p = '') => Object.entries(o).flatMap(([k, v]) =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? paths(v, `${p}${k}.`) : [`${p}${k}`]).sort();

test('both languages have the same keys', () => {
  assert.deepEqual(paths(italian), paths(english));
});

test('no text is empty and paragraph lists have the same length', () => {
  for (const path of paths(italian)) {
    const get = (d) => path.split('.').reduce((o, k) => o[k], d);
    const [a, b] = [get(italian), get(english)];
    assert.equal(typeof a, typeof b, path);
    if (Array.isArray(a)) assert.equal(a.length, b.length, path);
    else if (typeof a === 'string') assert.ok(a.trim() && b.trim(), path);
  }
});

test('every code in the schema has a label', () => {
  for (const d of [italian, english]) {
    assert.deepEqual(Object.keys(d.kinds).sort(), [...KINDS].sort());
    assert.deepEqual(Object.keys(d.themes).sort(), [...THEMES].sort());
    assert.deepEqual(Object.keys(d.sources).sort(), [...SOURCE_TYPES].sort());
    assert.deepEqual(Object.keys(d.subthemes).sort(), [...SUBTHEMES].sort());
    assert.deepEqual(Object.keys(d.bases).sort(), [...DATE_BASES].sort());
  }
});
