import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, resolve, relative, isAbsolute, sep, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { visemes } from './visemes.mjs';

const rate = 16000;
const shapes = new Map();
for (const [keys, symbols] of Object.entries({
  seal: 'm b p',
  bite: 'f v ʋ',
  dental: 'θ ð',
  teeth: 's z ts dz',
  hush: 'ʃ ʒ tʃ dʒ ɕ ʑ tɕ dʑ ʂ ʐ',
  tip: 'n t d ɾ ɲ r ʔ',
  tongue: 'l ɭ ɫ',
  back: 'k ɡ g ŋ x ɣ',
  curl: 'ɹ ɚ ɜ',
  neutral: 'h ə ɐ ᵻ ɘ',
  wide: 'j ɪ ɨ y ɛ e',
  smile: 'i',
  mid: 'ʌ',
  open: 'a ɑ æ ɒ',
  round: 'o ɔ ɵ',
  purse: 'w u ʊ',
  'open wide': 'aɪ aɪə aɪɚ',
  'open purse': 'aʊ aʊɚ',
  'round purse': 'oʊ əʊ',
  'round wide': 'ɔɪ',
  'mid smile': 'eɪ',
  'neutral tongue': 'əl',
  'neutral tip': 'ən',
  'neutral seal': 'əm',
  'wide neutral': 'eə ɛə ɪə',
  'smile neutral': 'iə',
  'purse neutral': 'ʊə uə',
  'round neutral': 'oə ɔə',
  'wide curl': 'ɛɹ ɪɹ iɹ',
  'open curl': 'ɑɹ',
  'round curl': 'ɔɹ oɹ',
  'purse curl': 'ʊɹ',
  'wide open': 'ja jɑ jæ',
  'wide purse': 'ju',
  'wide round': 'jo jɵ jɔ',
}).map(([k, v]) => [k.split(' '), v.split(' ')]))
  for (const s of symbols) shapes.set(s, keys);

function check(ok, why) {
  if (!ok) throw Error(why);
}
function collect(items) {
  return items.flatMap((x) => (x.type === 'phone' ? [x] : collect(x.timeline ?? [])));
}

// DTW may collapse adjacent boundaries. Give each real phone a small interval
// without moving a cut or allowing one voice to extend into the next line.
export function phonesFor(timeline, start, end, language) {
  check(
    Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end > start,
    'Invalid alignment window',
  );
  const list = [];
  for (const p of collect(timeline)) {
    const symbol = p.text.normalize('NFC').replace(/[ˈˌːʲ̪"']/gu, '');
    if (!symbol) continue;
    const keys = shapes.get(symbol);
    check(keys, 'Unsupported phone ' + symbol + ' for ' + language);
    check(
      Number.isFinite(p.startTime) &&
        Number.isFinite(p.endTime) &&
        p.startTime >= 0 &&
        p.endTime >= p.startTime,
      'Invalid phone timing',
    );
    list.push({ ipa: symbol, shapes: [...keys], start: start + p.startTime, end: start + p.endTime });
  }
  check(list.length, 'No phones found. Check the transcript and language.');
  check(
    list.every((p, i) => p.end <= end + 0.05 && (!i || p.start >= list[i - 1].start)),
    'Phone timing exceeds the take or runs backwards',
  );
  let cursor = start;
  const step = Math.min(0.008, (end - start) / (list.length * 2));
  for (const [i, p] of list.entries()) {
    const limit = end - (list.length - i - 1) * step;
    p.start = Math.max(cursor, Math.min(p.start, limit - step));
    cursor = p.end = Math.min(limit, Math.max(p.start + step, p.end));
  }
  return list;
}

function readStem(root, name, seconds) {
  check(
    typeof name === 'string' && /\.wav$/i.test(name) && !isAbsolute(name),
    'Use a local relative WAV path',
  );
  const file = realpathSync(resolve(root, name)),
    rel = relative(root, file);
  check(
    !isAbsolute(rel) && rel.split(sep)[0] !== '..' && statSync(file).isFile(),
    'Stem must be in the episode directory',
  );
  const raw = execFileSync(
    'ffmpeg',
    [
      '-nostdin',
      '-v',
      'error',
      '-protocol_whitelist',
      'file',
      '-f',
      'wav',
      '-i',
      file,
      '-t',
      String(seconds),
      '-ar',
      String(rate),
      '-ac',
      '1',
      '-f',
      'f32le',
      'pipe:1',
    ],
    { maxBuffer: Math.ceil(seconds * rate * 4) + 4096, timeout: 60000 },
  );
  return new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
}
function voiceSpan(x) {
  const levels = [];
  for (let i = 0; i < x.length; i += 160) {
    let power = 0;
    for (let j = i; j < Math.min(x.length, i + 160); j++) power += x[j] ** 2;
    levels.push(Math.sqrt(power / 160));
  }
  const threshold = Math.max(0.001, Math.max(...levels) * 0.014);
  const first = levels.findIndex((v) => v > threshold);
  check(first !== -1, 'Silent dialogue window. Check the assigned stem and timestamps.');
  let last = levels.length - 1;
  while (levels[last] <= threshold) last--;
  const from = Math.max(0, (first - 2) * 160),
    to = Math.min(x.length, (last + 3) * 160);
  check(to - from >= rate * 0.06, 'Insufficient speech for alignment');
  const pauses = [];
  for (let j = first; j <= last; j++) {
    if (levels[j] > threshold) continue;
    const a = j;
    while (j < last && levels[j] <= threshold) j++;
    if (j - a >= 14) pauses.push([(a + 4) / 100, (j - 4) / 100]);
  }
  return { from, to, pauses };
}

async function loadEngine() {
  const home = process.env.TRENDGURU_ALIGN_HOME || join(homedir(), '.cache', 'trendguru-align');
  const dir = resolve(home, 'node_modules', 'echogarden');
  let pkg;
  try {
    pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  } catch {}
  check(
    pkg?.name === 'echogarden' && pkg.version === '3.4.0',
    'Install echogarden@3.4.0 as described in references/acting.md',
  );
  return import(pathToFileURL(join(dir, pkg.main)).href);
}

export async function alignDialogue({ fps, frames, language, lines, stems }, root, engine) {
  check(
    Number.isInteger(fps) &&
      fps >= 1 &&
      fps <= 240 &&
      Number.isInteger(frames) &&
      frames > 0 &&
      frames / fps <= 600,
    'Invalid timeline. Use reels up to 10 minutes.',
  );
  check(
    ['en', 'en-US', 'en-GB', 'ru', 'ru-RU'].includes(language),
    'Unsupported language. Use English or Russian.',
  );
  check(Array.isArray(lines) && lines.length && lines.length <= 5000, 'Missing or excessive lines');
  const lang = language === 'ru-RU' ? 'ru' : language;
  const aligned = [],
    windows = new Map(),
    usedFiles = new Set(),
    quiet = new Set();
  for (const [index, line] of lines.entries()) {
    const { speaker, kind, start, end, text } = line ?? {};
    check(
      typeof speaker === 'string' &&
        speaker.trim() &&
        speaker.trim() === speaker &&
        ['dialogue', 'offscreen', 'narration'].includes(kind) &&
        Number.isFinite(start) &&
        Number.isFinite(end) &&
        start >= 0 &&
        end > start &&
        end <= frames / fps + 1e-7,
      'Invalid speaker, kind or window at line ' + index,
    );
    check(line.phones === undefined, 'Use the final audio and transcript only');
    const row = { speaker, kind, start, end };
    aligned.push(row);
    if (kind !== 'dialogue') continue;
    check(
      typeof text === 'string' && !!text.trim() && text.length <= 2000 && end - start <= 60,
      'Missing text or overly long dialogue at line ' + index,
    );
    check(stems && Object.hasOwn(stems, speaker), 'Missing dry stem for ' + speaker);
    const track = windows.get(speaker) ?? [];
    check(
      !track.length || track.at(-1).row.end <= start,
      'Overlapping or unordered windows for ' + speaker,
    );
    track.push({ row, text, index });
    windows.set(speaker, track);
  }
  root = realpathSync(root);
  for (const [speaker, track] of windows) {
    const samples = readStem(root, stems[speaker], frames / fps);
    const file = realpathSync(resolve(root, stems[speaker]));
    check(!usedFiles.has(file), 'Use a separate dry stem for each speaker');
    usedFiles.add(file);
    for (const { row, text, index } of track) {
      const { start, end } = row;
      try {
        const left = Math.round(start * rate),
          right = Math.round(end * rate);
        check(samples.length >= right - 1, 'Dry stem ends before its last window');
        const window = samples.subarray(left, right);
        const { from, to, pauses } = voiceSpan(window);
        engine ??= await loadEngine();
        const { wordTimeline } = await engine.align(
          { audioChannels: [window.slice(from, to)], sampleRate: rate },
          text,
          { language: lang, engine: 'dtw', crop: false, dtw: { granularity: 'x-high' } },
          { logLevel: 'error' },
        );
        row.phones = phonesFor(
          wordTimeline,
          start + from / rate,
          Math.min(end, start + to / rate),
          lang,
        );
        for (const [a, b] of pauses)
          for (let f = Math.ceil((start + a) * fps - 0.5); f < Math.ceil((start + b) * fps - 0.5); f++)
            quiet.add(speaker + ':' + f);
      } catch (error) {
        throw Error('Line ' + index + ' (' + speaker + '). ' + error.message);
      }
    }
  }
  const result = visemes({ fps, frames, lines: aligned });
  for (const cue of result.cues)
    if (quiet.has(cue.speaker + ':' + cue.frame)) {
      if (cue.shape === 'seal' || cue.shape === 'bite')
        result.warnings.push({ frame: cue.frame, speaker: cue.speaker, reason: 'contact in pause' });
      Object.assign(cue, { shape: 'rest', jaw: 0, width: 0.6, round: 0, teeth: 0, tongue: 0 });
    }
  return { ...result, language, alignedLines: aligned };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const file = realpathSync(process.argv[2]);
    console.log(
      JSON.stringify(await alignDialogue(JSON.parse(readFileSync(file, 'utf8')), dirname(file))),
    );
  } catch (e) {
    console.error(e instanceof SyntaxError ? 'Invalid dialogue manifest' : e.message);
    process.exitCode = 1;
  }
}
