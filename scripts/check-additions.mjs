import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ENTRY_PATH = /^data\/entries\/\d{4}\/\d{2}\/\d{4}-\d{2}-\d{2}-[a-z0-9]+(-[a-z0-9]+)*\.json$/;
const MAX_ENTRIES = 60;

/** Reads `git diff --raw --no-renames` and accepts only new entry files. */
export function checkAdditions(raw, exists) {
  const paths = [];
  const errors = [];
  for (const line of raw.split('\n').filter(Boolean)) {
    const [meta, path = ''] = line.split('\t');
    const [from, to, , , status] = meta.split(' ');
    if (from !== ':000000' || to !== '100644' || status !== 'A') errors.push(`${path}: only new plain files are accepted`);
    else if (!ENTRY_PATH.test(path)) errors.push(`${path}: not an entry file`);
    else if (exists(path)) errors.push(`${path}: already published`);
    else paths.push(path);
  }
  if (paths.length === 0 && errors.length === 0) errors.push('no new entries');
  if (paths.length > MAX_ENTRIES) errors.push(`${paths.length} entries: the limit is ${MAX_ENTRIES}`);
  return { paths, errors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [input, output] = process.argv.slice(2);
  const { paths, errors } = checkAdditions(readFileSync(input, 'utf8'), existsSync);
  for (const error of errors) console.error(error);
  if (errors.length) process.exitCode = 1;
  else writeFileSync(output, `${paths.join('\n')}\n`);
  console.log(`${paths.length} new entries, ${errors.length} errors`);
}
