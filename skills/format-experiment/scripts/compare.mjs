import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// One observation per distinct post, on one account. Use the metric snapshot time,
// which may precede the time the client retrieved it.
function timestamp(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(value)) return NaN;
  return Date.parse(value);
}

function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a,b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Choose by distance to the requested observation age, never by the metric value.
// On equal distances prefer the earlier observation to keep the result stable.
function observation(row, ageHours) {
  if (row.points === undefined) return row;
  if (!Array.isArray(row.points) || row.observedAt !== undefined || row.views !== undefined)
    throw Error('Supply a timeline or one reading, never both');
  if (row.publishedAt == null || !row.points.length) return {observedAt:null};
  const published = timestamp(row.publishedAt);
  const target = published + ageHours * 3600000;
  let chosen = null;
  let distance = Infinity;
  for (const point of row.points) {
    const time = timestamp(point?.at);
    if (!Number.isFinite(time) || !Number.isFinite(published)) throw Error('Use timestamps with explicit time zones');
    if (time < published) continue;
    const gap = Math.abs(time - target);
    if (gap < distance || (gap === distance && time < timestamp(chosen?.at))) {
      chosen = point;
      distance = gap;
    }
  }
  return chosen ? {views:chosen.views, observedAt:chosen.at} : {observedAt:null};
}

export function compare({ageHours, toleranceHours, observations}) {
  if (!Number.isFinite(ageHours) || ageHours <= 0 || !Number.isFinite(toleranceHours)
    || toleranceHours < 0 || toleranceHours >= ageHours || !Array.isArray(observations)
    || !observations.length) throw Error('Specify a positive age, a smaller nonnegative tolerance and at least one observation');
  const ids = new Set();
  const groups = {control: [], variant: []};
  const excluded = {missingViews: 0, missingTime: 0, outsideWindow: 0};
  const account = observations[0]?.accountId;
  if (typeof account !== 'string' || !account.trim()) throw Error('Supply one account ID');
  for (const row of observations) {
    if (row?.accountId !== account) throw Error('Compare one account at a time');
    if (typeof row.postId !== 'string' || !row.postId.trim() || ids.has(row.postId))
      throw Error('Supply one observation per distinct post ID');
    ids.add(row.postId);
    if (typeof row.group !== 'string' || !Object.hasOwn(groups, row.group)) throw Error('Use control or variant');
    const {views, observedAt} = observation(row, ageHours);
    if (row.publishedAt == null || observedAt == null) { excluded.missingTime++; continue; }
    if (views == null) { excluded.missingViews++; continue; }
    if (!Number.isSafeInteger(views) || views < 0) throw Error('Views must be nonnegative integers');
    const age = (timestamp(observedAt) - timestamp(row.publishedAt)) / 3600000;
    if (!Number.isFinite(age) || age < 0) throw Error('Use ordered timestamps with explicit time zones');
    if (Math.abs(age - ageHours) > toleranceHours) { excluded.outsideWindow++; continue; }
    groups[row.group].push(views);
  }
  const control = median(groups.control);
  const variant = median(groups.variant);
  return {
    ageHours, toleranceHours, excluded,
    control: {n: groups.control.length, medianViews: control},
    variant: {n: groups.variant.length, medianViews: variant},
    difference: control === null || variant === null ? null : variant - control,
    liftPercent: control > 0 && variant !== null ? 100 * (variant - control) / control : null,
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    if (!process.argv[2]) throw Error('Supply a local observation file');
    console.log(JSON.stringify(compare(JSON.parse(readFileSync(process.argv[2], 'utf8'))), null, 2));
  } catch (error) {
    console.error(error instanceof SyntaxError ? 'Malformed JSON' : error.message);
    process.exitCode = 1;
  }
}
