import {
  linkSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

function check(ok, message) {
  if (!ok) throw Error(message);
}
function fields(value, names) {
  check(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).every((k) => names.includes(k)),
    'Invalid or unexpected cast fields',
  );
}
function distinct(rows, key) {
  check(
    Array.isArray(rows) && rows.length && new Set(rows.map((row) => row?.[key])).size === rows.length,
    'Missing or duplicate ' + key,
  );
}
function localeOf(value) {
  check(typeof value === 'string' && value, 'Missing locale');
  try {
    return Intl.getCanonicalLocales(value)[0];
  } catch {
    throw Error('Invalid locale');
  }
}

const token = (s) =>
  typeof s === 'string' && /^[\p{L}\p{N}][\p{L}\p{N}._/-]{0,127}$/u.test(s) && !/^sk[-_].{16,}/i.test(s);
const voiceFields = ['provider', 'model', 'voiceId', 'settings'];

function validateVoice(voice, saved = false) {
  fields(voice, saved ? ['id', ...voiceFields] : voiceFields);
  check(token(voice.provider) && token(voice.model) && token(voice.voiceId), 'Invalid voice identity');
  if (saved) check(token(voice.id), 'Invalid saved speaker');
  if (!saved && voice.settings === undefined) return;
  const settings = voice.settings;
  fields(settings, [
    'speed',
    'pitchSemitones',
    'stability',
    'similarity_boost',
    'style',
    'use_speaker_boost',
  ]);
  for (const [key, value] of Object.entries(settings)) {
    if (key === 'use_speaker_boost') check(typeof value === 'boolean', 'Invalid speaker boost');
    else {
      const [min, max] = key === 'pitchSemitones' ? [-12, 12] : key === 'speed' ? [0.5, 2] : [0, 1];
      check(Number.isFinite(value) && value >= min && value <= max, 'Invalid ' + key);
    }
  }
}

function validateRegistry(registry) {
  fields(registry, ['version', 'locales']);
  check(registry.version === 1, 'Unknown cast version');
  distinct(registry.locales, 'locale');
  for (const entry of registry.locales) {
    fields(entry, ['locale', 'speakers']);
    check(localeOf(entry.locale) === entry.locale, 'Invalid saved locale');
    distinct(entry.speakers, 'id');
    distinct(entry.speakers, 'voiceId');
    for (const speaker of entry.speakers) validateVoice(speaker, true);
  }
}

function assign(registry, request) {
  fields(request, ['locale', 'speakers', 'voices']);
  const locale = localeOf(request.locale);
  const { speakers, voices } = request;
  distinct(speakers, 'id');
  distinct(voices, 'voiceId');
  const available = new Map();
  const explicitSettings = new Set();
  for (const v of voices) {
    validateVoice(v);
    if (v.settings !== undefined) explicitSettings.add(v.voiceId);
    available.set(v.voiceId, { ...v, settings: v.settings ?? {} });
  }

  const existing = registry.locales.find((e) => e.locale === locale);
  if (!existing) {
    const language = locale.split('-')[0];
    const related = registry.locales.filter((e) => e.locale.split('-')[0] === language);
    check(
      !related.some((e) => e.locale === language || locale === language),
      'Ambiguous dub locale. Use the saved locale tag ' + related.map((e) => e.locale).join(' or '),
    );
  }
  const entry = existing ?? { locale, speakers: [] };
  const cast = new Map(entry.speakers.map((s) => [s.id, s]));
  const reserved = new Set(entry.speakers.map((s) => s.voiceId));
  const spellings = new Map();
  for (const { speakers } of registry.locales) {
    for (const { id } of speakers) spellings.set(id.toLowerCase(), id);
  }
  // Honor returning speakers and explicit choices before allocating by list order.
  for (const speaker of speakers) {
    fields(speaker, ['id', 'preferred']);
    const { id, preferred } = speaker;
    check(token(id) && (preferred === undefined || token(preferred)), 'Invalid speaker or preference');
    const key = id.toLowerCase();
    check(!spellings.has(key) || spellings.get(key) === id, 'Inconsistent spelling of speaker ' + id);
    spellings.set(key, id);
    const saved = cast.get(id);
    if (saved) {
      check(!preferred || preferred === saved.voiceId, 'Conflicting preference for ' + id);
      const voice = available.get(saved.voiceId);
      check(voice, 'Saved voice unavailable for ' + id);
      const settings = explicitSettings.has(voice.voiceId) ? voice.settings : saved.settings;
      check(
        isDeepStrictEqual(saved, { id, ...voice, settings }),
        'Saved voice configuration changed for ' + id,
      );
    } else if (preferred) {
      check(
        available.has(preferred) && !reserved.has(preferred),
        'Preferred voice unavailable for ' + id,
      );
      reserved.add(preferred);
    }
  }
  const free = [...available.values()].filter((v) => !reserved.has(v.voiceId)).values();
  const resolved = speakers.map(({ id, preferred }) => {
    if (cast.has(id)) return cast.get(id);
    const voice = preferred ? available.get(preferred) : free.next().value;
    check(voice, 'No distinct voice available for ' + id);
    return { id, ...voice };
  });
  const additions = resolved.filter((s) => !cast.has(s.id));
  if (!entry.speakers.length) registry.locales.push(entry);
  entry.speakers.push(...additions);
  return { changed: additions.length > 0, result: { locale, speakers: resolved } };
}

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));

export function resolveCast(path, request, init = false) {
  const lock = path + '.lock';
  const pending = lock + '/pending';
  try {
    mkdirSync(lock, { mode: 0o700 });
  } catch (err) {
    if (err.code === 'EEXIST') throw Error('Cast locked. Check the active writer before retrying.');
    throw err;
  }
  try {
    const file = lstatSync(path, { throwIfNoEntry: false });
    check(init ? !file : file?.isFile(), init ? 'Cast already exists' : 'Missing or invalid cast file');
    const registry = init ? { version: 1, locales: [] } : read(path);
    if (!init) validateRegistry(registry);
    const { changed, result } = assign(registry, request);
    if (changed) {
      writeFileSync(pending, JSON.stringify(registry, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
      if (init) linkSync(pending, path);
      else renameSync(pending, path);
    }
    return result;
  } finally {
    if (lstatSync(pending, { throwIfNoEntry: false })) unlinkSync(pending);
    rmdirSync(lock);
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const args = process.argv.slice(2);
    const init = args[0] === '--init';
    if (init) args.shift();
    check(args.length === 2, 'Use cast.mjs [--init] series-cast.json request.json');
    console.log(JSON.stringify(resolveCast(args[0], read(args[1]), init), null, 2));
  } catch (err) {
    console.error(err instanceof SyntaxError ? 'Malformed cast or request JSON' : err.message);
    process.exitCode = 1;
  }
}
