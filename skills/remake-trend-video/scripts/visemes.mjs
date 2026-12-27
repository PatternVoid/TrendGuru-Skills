import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Rig-independent targets. Each row is [jaw, width, lip rounding, teeth, tongue].
// These are animation controls, not a phoneme recognizer.
const targets = {
  rest: [0, 0.6, 0, 0, 0],
  seal: [0, 0.75, 0, 0, 0],
  teeth: [0.12, 0.92, 0, 1, 0],
  bite: [0.13, 0.87, 0, 0.95, 0],
  tongue: [0.34, 0.76, 0, 0.53, 1],
  dental: [0.25, 0.87, 0, 0.55, 0.92],
  tip: [0.17, 0.85, 0, 0.68, 0.4],
  back: [0.38, 0.84, 0, 0.4, 0],
  open: [0.98, 0.93, 0.02, 0.18, 0.5],
  mid: [0.59, 0.93, 0.05, 0.28, 0.35],
  neutral: [0.38, 0.74, 0.09, 0.2, 0.25],
  wide: [0.36, 1, 0, 0.58, 0.2],
  smile: [0.23, 1, 0, 0.7, 0.16],
  round: [0.72, 0.55, 0.81, 0.07, 0.22],
  purse: [0.36, 0.38, 1, 0, 0.02],
  curl: [0.33, 0.67, 0.53, 0.31, 0],
  hush: [0.19, 0.66, 0.49, 0.77, 0],
};
const phones = Object.create(null);
for (const [key, symbols] of Object.entries({
  seal: 'M B P',
  bite: 'F V',
  dental: 'TH DH',
  teeth: 'S Z',
  hush: 'SH ZH CH JH',
  tip: 'T D N DX',
  tongue: 'L',
  back: 'K G NG',
  curl: 'R ER',
  neutral: 'AX HH',
  wide: 'IH Y EH',
  smile: 'IY',
  mid: 'AH',
  open: 'AA AE',
  round: 'AO',
  purse: 'UW UH W',
}))
  for (const s of symbols.split(' ')) phones[s] = [key];
Object.assign(phones, {
  AY: ['open', 'wide'],
  AW: ['open', 'purse'],
  EY: ['mid', 'smile'],
  OY: ['round', 'wide'],
  OW: ['round', 'purse'],
  AH0: ['neutral'],
});

function check(ok, message) {
  if (!ok) throw Error(message);
}
function shapes(p) {
  const raw = typeof p.phone === 'string' ? p.phone : '';
  const keys =
    p.shapes ?? (Object.hasOwn(phones, raw) ? phones[raw] : phones[raw.replace(/[012]$/, '')]);
  check(
    Array.isArray(keys) &&
      keys.length > 0 &&
      keys.length <= 2 &&
      keys.every((k) => typeof k === 'string' && Object.hasOwn(targets, k)),
    'Unmapped phone. Supply one or two known shapes.',
  );
  return keys;
}
const mix = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u * u * (3 - 2 * u));
const validId = (s) => typeof s === 'string' && !!s && s === s.trim();
const windowOK = (p, end) =>
  Number.isFinite(p?.start) &&
  Number.isFinite(p.end) &&
  p.start >= 0 &&
  p.end > p.start &&
  p.end <= end + 1e-7;

// Use absolute frame centers. Keep short consonant closures at the closest
// visible frame, and detect impossible sub-frame contacts instead of hiding them.
export function visemes({ fps, frames, lines }) {
  check(
    Number.isInteger(fps) &&
      fps >= 1 &&
      fps <= 240 &&
      Number.isSafeInteger(frames) &&
      frames > 0 &&
      frames <= 1e6 &&
      Array.isArray(lines),
    'Invalid timeline',
  );
  const duration = frames / fps,
    tracks = new Map(),
    output = [],
    warnings = [];
  for (const [index, line] of lines.entries()) {
    check(
      validId(line?.speaker) &&
        windowOK(line, duration) &&
        ['dialogue', 'narration', 'offscreen'].includes(line.kind),
      'Invalid speaker, kind or interval at line ' + index,
    );
    if (line.kind !== 'dialogue') {
      check(
        line.phones === undefined || (Array.isArray(line.phones) && !line.phones.length),
        'Speech cues on a non-visible line ' + index,
      );
      continue;
    }
    check(Array.isArray(line.phones) && line.phones.length, 'Missing aligned phones at line ' + index);
    const previousEnd = tracks.get(line.speaker) ?? 0;
    check(previousEnd <= line.start, 'Overlapping or unordered windows for one speaker');
    tracks.set(line.speaker, line.end);
    const first = Math.ceil(line.start * fps - 0.5),
      stop = Math.ceil(line.end * fps - 0.5);
    check(output.length + stop - first <= 1e6, 'Too many speaker frames. Split into reels.');
    check(first < stop, 'No visible frame at line ' + index);
    let previous = line.start;
    const knots = [],
      locks = new Map();
    for (const [j, p] of line.phones.entries()) {
      check(
        windowOK(p, line.end) && p.start >= previous,
        'Overlapping, unordered or off-camera phone at line ' + index + ' cue ' + j,
      );
      if (p.start - previous > 0.06)
        knots.push({ time: previous + 0.03, key: 'rest' }, { time: p.start - 0.03, key: 'rest' });
      previous = p.end;
      const keys = shapes(p);
      for (const [k, key] of keys.entries()) {
        const left = p.start + ((p.end - p.start) * k) / keys.length;
        const right = p.start + ((p.end - p.start) * (k + 1)) / keys.length;
        const center = (left + right) / 2;
        const nearest = Math.max(first, Math.min(stop - 1, Math.floor(center * fps)));
        if (right - left < 1 / fps)
          warnings.push({ line: index, cue: j, frame: nearest, reason: 'short target' });
        if (key === 'seal' || key === 'bite') {
          check(
            !locks.has(nearest) || locks.get(nearest) === key,
            'Incompatible lip contacts at frame ' + nearest,
          );
          locks.set(nearest, key);
        }
        // Hold long vowels, then anticipate the next sound.
        const pad = Math.min((right - left) / 2, 0.039);
        knots.push({ time: left + pad, key });
        if (right - left > 2 * pad) knots.push({ time: right - pad, key });
      }
    }
    knots.push({ time: previous + 0.045, key: 'rest' });
    let left = { time: Math.max(line.start, line.phones[0].start - 0.05), key: 'rest' },
      k = 0;
    for (let frame = first; frame < stop; frame++) {
      const t = (frame + 0.5) / fps;
      while (k < knots.length && knots[k].time <= t) left = knots[k++];
      const right = knots[k] ?? left;
      const u =
        right.time > left.time
          ? Math.max(0, Math.min(1, (t - left.time) / (right.time - left.time)))
          : 0;
      const lock = locks.get(frame);
      const shape = lock ?? (u < 0.5 ? left.key : right.key);
      const values = lock ? targets[lock] : mix(targets[left.key], targets[right.key], u);
      const [jaw, width, round, teeth, tongue] = values.map((x) => Math.round(x * 1000) / 1000);
      output.push({ frame, speaker: line.speaker, shape, jaw, width, round, teeth, tongue });
    }
  }
  return { fps, frames, warnings, cues: output.sort((a, b) => a.frame - b.frame) };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const result = visemes(JSON.parse(readFileSync(process.argv[2], 'utf8')));
    console.log(JSON.stringify(result));
  } catch (error) {
    console.error(error instanceof SyntaxError ? 'Invalid alignment JSON' : error.message);
    process.exitCode = 1;
  }
}
