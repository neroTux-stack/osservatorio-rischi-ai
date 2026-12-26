import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { KINDS, THEMES, SOURCE_TYPES, DATE_BASES, SUBTHEMES } from '../site/schema.js';

export { KINDS, THEMES, SOURCE_TYPES, DATE_BASES, SUBTHEMES };

const REQUIRED = ['id', 'kind', 'themes', 'title', 'published', 'published_basis', 'added',
  'summary', 'source_type', 'url'];
const OPTIONAL = ['subthemes', 'authors', 'event_date', 'limits', 'arxiv', 'score', 'updates'];
const KNOWN = new Set([...REQUIRED, ...OPTIONAL]);

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function isDate(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
}

function isHttps(v) {
  try {
    return typeof v === 'string' && new URL(v).protocol === 'https:';
  } catch {
    return false;
  }
}

function bilingualErrors(value, field) {
  if (!isObject(value)) return [`${field}: expected {it, en}`];
  const errors = ['it', 'en'].filter((l) => !isText(value[l])).map((l) => `${field}.${l}: missing`);
  for (const key of Object.keys(value)) {
    if (key !== 'it' && key !== 'en') errors.push(`${field}.${key}: unknown field`);
  }
  return errors;
}

function listErrors(value, field, allowed) {
  if (!Array.isArray(value) || value.length === 0) return [`${field}: expected a non-empty list`];
  const errors = value.filter((v) => !allowed.includes(v)).map((v) => `${field}: unknown value "${v}"`);
  if (new Set(value).size !== value.length) errors.push(`${field}: repeated value`);
  return errors;
}

function updateErrors(updates, published) {
  if (!Array.isArray(updates) || updates.length === 0) return ['updates: expected a non-empty list'];
  let previous = published;
  return updates.flatMap((update, i) => {
    const field = `updates[${i}]`;
    if (!isObject(update)) return [`${field}: expected {date, url, text}`];
    const errors = Object.keys(update).filter((k) => !['date', 'url', 'text'].includes(k))
      .map((k) => `${field}.${k}: unknown field`);
    if (!isDate(update.date)) errors.push(`${field}.date: expected a real date, YYYY-MM-DD`);
    else {
      if (update.date < previous) errors.push(`${field}.date: earlier than what precedes it`);
      previous = update.date;
    }
    if (!isHttps(update.url)) errors.push(`${field}.url: expected an https address`);
    return [...errors, ...bilingualErrors(update.text, `${field}.text`)];
  });
}

export function validateEntry(entry) {
  if (!isObject(entry)) return ['entry: expected an object'];
  const errors = [];
  const oneOf = (field, allowed) => {
    if (!allowed.includes(entry[field])) errors.push(`${field}: expected one of ${allowed.join(', ')}`);
  };

  for (const key of Object.keys(entry)) if (!KNOWN.has(key)) errors.push(`${key}: unknown field`);

  if (!isText(entry.id) || !/^\d{4}-\d{2}-\d{2}-[a-z0-9]+(-[a-z0-9]+)*$/.test(entry.id)) {
    errors.push('id: expected YYYY-MM-DD-slug');
  }
  oneOf('kind', KINDS);
  oneOf('source_type', SOURCE_TYPES);
  oneOf('published_basis', DATE_BASES);
  errors.push(...listErrors(entry.themes, 'themes', THEMES));
  if ('subthemes' in entry) errors.push(...listErrors(entry.subthemes, 'subthemes', SUBTHEMES));
  for (const field of ['published', 'added']) {
    if (!isDate(entry[field])) errors.push(`${field}: expected a real date, YYYY-MM-DD`);
  }
  if (!isHttps(entry.url)) errors.push('url: expected an https address');

  errors.push(...bilingualErrors(entry.summary, 'summary'));
  if ('limits' in entry) errors.push(...bilingualErrors(entry.limits, 'limits'));

  if (entry.kind === 'incident') {
    errors.push(...bilingualErrors(entry.title, 'title'));
    errors.push(...bilingualErrors(entry.event_date, 'event_date'));
  } else {
    if (!isText(entry.title)) errors.push('title: expected the original title as text');
    if ('event_date' in entry) errors.push('event_date: only for incidents');
  }

  if ('updates' in entry) errors.push(...updateErrors(entry.updates, entry.published));
  if ('authors' in entry && !isText(entry.authors)) errors.push('authors: expected text');
  if ('arxiv' in entry && !/^\d{4}\.\d{5}$/.test(entry.arxiv)) errors.push('arxiv: expected YYMM.NNNNN');
  if ('score' in entry && !(Number.isInteger(entry.score) && entry.score >= 0 && entry.score <= 15)) {
    errors.push('score: expected a whole number from 0 to 15');
  }
  return errors;
}

export function validateAll(entries) {
  const errors = entries.flatMap((e) => validateEntry(e).map((msg) => `${e?.id ?? '(no id)'}: ${msg}`));
  const findDuplicates = (list, field, keyOf) => {
    const seen = new Map();
    for (const entry of list) {
      const key = keyOf(entry);
      if (!key) continue;
      if (seen.has(key)) errors.push(`duplicate ${field}: ${seen.get(key)} and ${entry.id}`);
      else seen.set(key, entry.id);
    }
  };
  const objects = entries.filter(isObject);
  const works = objects.filter((e) => e.kind !== 'incident');
  findDuplicates(objects, 'id', (e) => e.id);
  findDuplicates(works, 'arxiv', (e) => e.arxiv);
  findDuplicates(works, 'url', (e) => (isText(e.url) ? e.url.replace(/\/+$/, '') : null));
  return errors;
}

export async function loadEntries(dir) {
  const files = (await readdir(dir, { recursive: true })).filter((f) => f.endsWith('.json')).sort();
  return Promise.all(files.map(async (file) => {
    const path = join(dir, file);
    let entry;
    try {
      entry = JSON.parse(await readFile(path, 'utf8'));
    } catch (cause) {
      throw new Error(`${path}: ${cause.message}`, { cause });
    }
    const id = String(entry?.id);
    const expected = `${id.slice(0, 4)}/${id.slice(5, 7)}/${id}.json`;
    const actual = relative(dir, path).split(sep).join('/');
    if (actual !== expected) throw new Error(`${path}: expected location ${expected}`);
    return entry;
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const entries = await loadEntries('data/entries');
  const errors = validateAll(entries);
  for (const error of errors) console.error(error);
  console.log(`${entries.length} entries, ${errors.length} errors`);
  process.exitCode = errors.length ? 1 : 0;
}
