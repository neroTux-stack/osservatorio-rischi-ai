import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const ENTRY_PATH = /^data\/entries\/\d{4}\/\d{2}\/\d{4}-\d{2}-\d{2}-[a-z0-9]+(-[a-z0-9]+)*\.json$/;
const MAX_ENTRIES = 60;

/** True when the only change is one or more developments added after the existing ones. */
function onlyAddsUpdates({ before, after }) {
  try {
    const { updates: old = [], ...oldRest } = JSON.parse(before);
    const { updates: now = [], ...newRest } = JSON.parse(after);
    return now.length > old.length
      && isDeepStrictEqual(oldRest, newRest)
      && isDeepStrictEqual(old, now.slice(0, old.length));
  } catch {
    return false;
  }
}

/** Reads `git diff --raw --no-renames`; accepts new entries and developments added to published ones. */
export function checkAdditions(raw, exists, read) {
  const paths = [];
  const errors = [];
  for (const line of raw.split('\n').filter(Boolean)) {
    const [meta, path = ''] = line.split('\t');
    const [from, to, , , status] = meta.split(' ');
    const isNew = from === ':000000' && status === 'A';
    const isChange = from === ':100644' && status === 'M';
    if (to !== '100644' || !(isNew || isChange)) errors.push(`${path}: only new or updated plain files are accepted`);
    else if (!ENTRY_PATH.test(path)) errors.push(`${path}: not an entry file`);
    else if (isNew && exists(path)) errors.push(`${path}: already published`);
    else if (isChange && !(exists(path) && onlyAddsUpdates(read(path)))) errors.push(`${path}: a published entry may only gain developments`);
    else paths.push(path);
  }
  if (paths.length === 0 && errors.length === 0) errors.push('nothing to publish');
  if (paths.length > MAX_ENTRIES) errors.push(`${paths.length} entries: the limit is ${MAX_ENTRIES}`);
  return { paths, errors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [input, output, commit] = process.argv.slice(2);
  const read = (path) => ({
    before: readFileSync(path, 'utf8'),
    after: execFileSync('git', ['show', `${commit}:${path}`], { encoding: 'utf8' }),
  });
  const { paths, errors } = checkAdditions(readFileSync(input, 'utf8'), existsSync, read);
  for (const error of errors) console.error(error);
  if (errors.length) process.exitCode = 1;
  else writeFileSync(output, `${paths.join('\n')}\n`);
  console.log(`${paths.length} accepted files, ${errors.length} errors`);
}
