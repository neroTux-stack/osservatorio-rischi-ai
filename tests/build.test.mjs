import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from '../scripts/build.mjs';

const valid = (day) => ({
  id: `2026-12-${day}-x`, kind: 'paper', themes: ['ethics'], title: 'X <b>&"', published: `2026-12-${day}`,
  published_basis: 'source', added: '2026-12-20', summary: { it: 'a', en: 'b' }, source_type: 'research',
  url: `https://example.org/${day}`,
});

async function project(t, list) {
  const root = await mkdtemp(join(tmpdir(), 'osservatorio-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const month = join(root, 'entries/2026/12');
  await mkdir(month, { recursive: true });
  await mkdir(join(root, 'site'));
  await writeFile(join(root, 'site/index.html'), '<p>home</p>');
  for (const e of list) await writeFile(join(month, `${e.id}.json`), JSON.stringify(e));
  return { entriesDir: join(root, 'entries'), siteDir: join(root, 'site'), outDir: join(root, 'dist') };
}

test('build writes the site and all entries', async (t) => {
  const dirs = await project(t, [valid('10'), valid('11')]);
  assert.equal(await build(dirs), 2);
  const out = JSON.parse(await readFile(join(dirs.outDir, 'entries.json'), 'utf8'));
  assert.deepEqual(out.map((e) => e.id).sort(), ['2026-12-10-x', '2026-12-11-x']);
  assert.equal(out[0].title, 'X <b>&"');
  assert.equal(await readFile(join(dirs.outDir, 'index.html'), 'utf8'), '<p>home</p>');
});

test('build stops and writes nothing when an entry is invalid', async (t) => {
  const bad = valid('10');
  delete bad.summary.en;
  const dirs = await project(t, [bad]);
  await assert.rejects(build(dirs), /summary\.en: missing/);
  await assert.rejects(access(dirs.outDir));
});

test('build clears files left by an earlier build', async (t) => {
  const dirs = await project(t, [valid('10')]);
  await mkdir(dirs.outDir);
  await writeFile(join(dirs.outDir, 'old.html'), 'old');
  await build(dirs);
  await assert.rejects(access(join(dirs.outDir, 'old.html')));
});
