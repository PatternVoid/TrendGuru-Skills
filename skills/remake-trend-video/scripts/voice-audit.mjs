import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const tidy = s => s.trim().replace(/\s+/gu, ' ');
const round = n => Math.round(n * 1000) / 1000;

export function audit(plan, take) {
  if (plan.alignment !== 'text-match' || !plan.speech?.trim() ||
      !Number.isFinite(plan.seconds) || plan.seconds <= 0 ||
      plan.cuts.some(c => typeof c.line !== 'string') ||
      tidy(plan.cuts.map(c => c.line).join(' ')) !== tidy(plan.speech)) {
    throw Error('Check transcript and cut assignments first');
  }
  const { characters: chars, character_start_times_seconds: starts,
    character_end_times_seconds: ends } = take.alignment ?? take;
  if (![chars, starts, ends].every(a => Array.isArray(a) && a.length === chars.length) ||
      chars.some((c,i) => typeof c !== 'string' || !c.length || !Number.isFinite(starts[i]) ||
        !Number.isFinite(ends[i]) || starts[i] < (ends[i-1] ?? 0) || ends[i] < starts[i]) ||
      tidy(chars.join('')) !== tidy(plan.speech)) throw Error('Invalid timing or transcript mismatch');

  // Map Unicode code points to provider tokens without counting whitespace.
  const tokens = chars.flatMap((c,i) => [...c.replace(/\s/gu,'')].map(() => i));
  let n = 0;
  const lines = [];
  for (const { index, start, end, line } of plan.cuts) {
    if (!line.trim()) continue;
    const first = tokens[n];
    n += [...line.replace(/\s/gu,'')].length;
    const last = tokens[n-1];
    const seconds = ends[last] - starts[first];
    const window = end - start;
    if (!(seconds > 0 && Number.isFinite(window) && window > 0) || last === tokens[n]) {
      throw Error('Cannot align shot ' + index);
    }
    lines.push({ index, takeSeconds: round(seconds), window: round(window),
      isolatedTempo: round(seconds / window), review: seconds / window > 1.35 });
  }
  const span = ends[tokens.at(-1)] - starts[tokens[0]];
  return { takeSpan: round(span), target: plan.seconds, overallTempo: round(span / plan.seconds),
    reviewShots: lines.filter(l => l.review).map(l => l.index), lines };
}

// Use actual on/off times from the renderer, after voice retiming.
export function captions(plan, cues) {
  if (!Array.isArray(cues) || !cues.length || typeof plan.speech !== 'string' ||
      !Number.isFinite(plan.seconds) || cues.some(c=>typeof c?.text !== 'string' || !c.text.trim()) ||
      tidy(cues.map(c=>c.text).join(' ')) !== tidy(plan.speech)) {
    throw Error('Caption text differs from the transcript');
  }
  const fast = [];
  for (const [i,c] of cues.entries()) {
    if (!Number.isFinite(c.start) || !Number.isFinite(c.end) || c.start < (cues[i-1]?.end ?? 0) ||
        c.end <= c.start || c.end > plan.seconds + 1e-6) throw Error('Invalid caption window at ' + i);
    if (c.end - c.start < 0.45 - 1e-6) fast.push(i);
  }
  return { count: cues.length, fast };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const [plan, take, cues] = process.argv.slice(2);
    if (!plan || !take) throw Error('Use voice-audit.mjs plan.json take.json');
    const json = path => JSON.parse(readFileSync(path, 'utf8'));
    const source = json(plan);
    const result = audit(source, json(take));
    if (cues) result.captions = captions(source, json(cues));
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error(err instanceof SyntaxError ? 'Malformed input JSON' : err.message);
    process.exitCode = 1;
  }
}
