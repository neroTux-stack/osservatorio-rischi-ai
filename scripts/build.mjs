import { cp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadEntries, validateAll } from './validate.mjs';

export async function build({ entriesDir, siteDir, outDir }) {
  const entries = await loadEntries(entriesDir);
  const errors = validateAll(entries);
  if (errors.length) throw new Error(`Invalid entries:\n${errors.join('\n')}`);
  await rm(outDir, { recursive: true, force: true });
  await cp(siteDir, outDir, { recursive: true });
  await writeFile(join(outDir, 'entries.json'), JSON.stringify(entries));
  return entries.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const count = await build({ entriesDir: 'data/entries', siteDir: 'site', outDir: 'dist' });
  console.log(`${count} entries written to dist/`);
}
