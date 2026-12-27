import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

function check(ok, why) {
  if (!ok) throw new Error(why);
}
function sameText(s) {
  return s.trim().replace(/\s+/gu, ' ');
}

// Only accept an exact in-order match. A partial match can misassign a title
// card to the narrator. Keep every caption and return null for uncertain lines.
function dialogue(scenes, speech) {
  if (typeof speech !== 'string') return null;
  if (!speech.trim()) return scenes.map(() => '');
  const source = sameText(speech);
  let offset = 0;
  const lines = scenes.map(({ onScreenText }) => {
    const line = sameText(onScreenText);
    const prefix = offset ? ' ' + line : line;
    if (!line || !source.startsWith(prefix, offset)) return '';
    offset += prefix.length;
    return onScreenText;
  });
  return offset === source.length ? lines : null;
}

// Speech windows and picture cuts are independent. A turn can cross a cut,
// and speakers can change while the camera stays on one character.
function speechTiming(data, seconds) {
  const seriesTiming = data.seriesTiming ?? null;
  const speechTurns = data.speechTurns ?? [];
  check(Array.isArray(speechTurns), 'Malformed speech turns');
  const speakers = new Set();
  let resolved = true;
  let lastStart = 0;
  let lastEnd = 0;
  for (const [i, turn] of speechTurns.entries()) {
    const { speaker, text, start, end } = turn ?? {};
    check(typeof text === 'string' && text.trim() && typeof speaker === 'string' &&
      (speaker === 'unknown' || /^S[1-9]\d*$/.test(speaker)), 'Invalid speaker or text at turn ' + i);
    check(Number.isFinite(start) && Number.isFinite(end) && start >= lastStart &&
      start < end && end <= seconds + 1e-6, 'Invalid timing at turn ' + i);
    lastStart = start;
    // Keep genuine overlapping lines and uncertain assignments available for
    // manual editing, but never use them to auto-cast a conversation.
    if (start < lastEnd || speaker === 'unknown') resolved = false;
    lastEnd = end;
    if (!speakers.has(speaker)) {
      if (speaker !== 'S' + (speakers.size + 1)) resolved = false;
      speakers.add(speaker);
    }
  }
  const confirmedDialogue = seriesTiming?.dialogue === true &&
    ['audio','scene'].includes(seriesTiming.timingSource) && resolved &&
    speakers.size >= 2 && speakers.size <= 4 && seriesTiming.speakers === speakers.size &&
    typeof data.speech === 'string' && sameText(speechTurns.map(turn => turn.text).join(' ')) === sameText(data.speech);
  return { speechTurns, seriesTiming, confirmedDialogue };
}

export function timeline(data, fps = 30) {
  check(Number.isInteger(fps) && fps > 0 && fps <= 240, 'Choose an integer fps from 1 to 240');
  const { status, videoId, url, format, scenes, speech } = data;
  check(status === 'ready' && typeof videoId === 'string' && videoId.trim(), 'Need a ready get_trend_breakdown result with videoId');
  check(Array.isArray(scenes) && scenes.length, 'No scenes');
  check(speech == null || typeof speech === 'string', 'Malformed speech');
  const cuts = scenes.map(({ start, end, action, shot, onScreenText = '' }, index) => {
    const previous = index === 0 ? 0 : scenes[index - 1].end;
    check(Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end > start, 'Invalid time at shot ' + index);
    check(Math.abs(previous - start) < 1e-6, 'Gap or overlap before shot ' + index);
    const frame = Math.round(start * fps);
    const endFrame = Math.round(end * fps);
    check(Number.isSafeInteger(endFrame) && endFrame > frame, 'Shot ' + index + ' needs another frame rate');
    check(typeof action === 'string' && action.trim() && typeof onScreenText === 'string', 'Missing action or invalid caption at shot ' + index);
    return { index, start, end, frame, endFrame, action, shot, onScreenText };
  });
  const seconds = cuts.at(-1).end;
  if (format?.durationSec != null) {
    check(Number.isFinite(format.durationSec) && Math.abs(format.durationSec - seconds) < 1e-6, 'Duration differs from last cut. Inspect source before rendering');
  }
  const lines = dialogue(cuts, speech);
  for (const cut of cuts) cut.line = lines ? lines[cut.index] : null;
  return { videoId, url, format, fps, frames: cuts.at(-1).endFrame, seconds, speech: speech ?? null,
    ...speechTiming(data, seconds), alignment: lines ? 'text-match' : 'review', cuts };
}

export function verify(plan, actual, info) {
  check(Array.isArray(actual) && actual.length === plan.cuts.length, 'Different shot count');
  for (const { index, frame } of plan.cuts) {
    check(actual[index]?.index === index && actual[index]?.frame === frame, 'Shot ' + index + ' expected at frame ' + frame);
  }
  const v = info.streams.find(s => s.codec_type === 'video' && !s.disposition?.attached_pic);
  check(v && Number(v.nb_read_frames) === plan.frames, 'Decoded frame count differs');
  const [num, den] = v.avg_frame_rate.split('/').map(Number);
  check(num / den === plan.fps, 'Unexpected frame rate');
  const times = info.frames.filter(f => f.media_type === 'video');
  check(times.length === plan.frames && times.every((f, i) =>
    Math.abs(Number(f.best_effort_timestamp_time) - i / plan.fps) < 0.001), 'Irregular or offset frame timestamps');
  if (plan.speech?.trim() || plan.speechTurns?.length) {
    const a = info.streams.find(s => s.codec_type === 'audio');
    check(a && Math.abs(Number(a.duration) - plan.frames / plan.fps) < 0.1, 'Missing or truncated audio track');
  }
  return { shots: actual.length, frames: plan.frames, fps: plan.fps, seconds: plan.seconds, alignment: plan.alignment };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const [mode, file, log, video, rate] = process.argv.slice(2);
    const json = path => JSON.parse(readFileSync(path, 'utf8'));
    let result;
    if (mode === 'plan' && file && !video) {
      result = timeline(json(file), Number(log ?? 30));
    } else if (mode === 'verify' && file && log && video) {
      const plan = timeline(json(file), Number(rate ?? 30));
      const info = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries',
        'stream=codec_type,avg_frame_rate,nb_read_frames,duration:stream_disposition=attached_pic:frame=media_type,best_effort_timestamp_time',
        '-protocol_whitelist', 'file', '-f', 'mov', '-of', 'json', resolve(video)], { maxBuffer: 32 * 1024 * 1024 }));
      result = verify(plan, json(log), info);
    } else {
      throw new Error('Use plan breakdown.json [fps] or verify breakdown.json cuts.json output.mp4 [fps]');
    }
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
