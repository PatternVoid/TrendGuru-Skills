import { test } from 'node:test';
import assert from 'node:assert/strict';
import { visemes } from '../skills/remake-trend-video/scripts/visemes.mjs';
const line = {
  speaker: 'fox',
  kind: 'dialogue',
  start: 1,
  end: 2,
  phones: [
    { phone: 'W', start: 1.08, end: 1.25 },
    { phone: 'AY1', start: 1.25, end: 1.59 },
    { phone: 'M', start: 1.59, end: 1.6 },
  ],
};
const run = (...lines) => visemes({ fps: 30, frames: 70, lines });
test('mouth follows speaker and audio, closes for a short M and rests through pauses', () => {
  const { cues, warnings } = run({ speaker: 'voice', kind: 'narration', start: 0, end: 2 }, line);
  assert.equal(cues.length, 30);
  assert.equal(cues[0].frame, 30);
  assert.ok(cues.every((c) => c.speaker === 'fox' && c.frame < 60));
  assert.ok(cues.some((c) => c.round === 1));
  assert.ok(cues.some((c) => c.shape === 'open' && c.jaw > 0.9));
  assert.ok(cues.some((c) => c.shape === 'wide' && c.width > 0.93));
  assert.equal(cues.find((c) => c.frame === 47).jaw, 0);
  assert.equal(cues.at(-1).shape, 'rest');
  assert.deepEqual(warnings, [{ line: 1, cue: 2, frame: 47, reason: 'short target' }]);
});
test('distinct overlapping speakers and explicit non-English targets', () => {
  const other = { ...line, speaker: 'owl', phones: [{ shapes: ['bite'], start: 1.1, end: 1.23 }] };
  const { cues } = run(line, other);
  assert.equal(cues.filter((c) => c.frame === 34).length, 2);
  assert.equal(cues.find((c) => c.frame === 34 && c.speaker === 'owl').shape, 'bite');
  assert.equal(run({ ...other, kind: 'offscreen', phones: [] }).cues.length, 0);
});
test('rejects wrong actor timing, unknown labels and simultaneous conflicting contacts', () => {
  for (const edit of [
    { start: 1.1 },
    { kind: 'narration' },
    { end: 1.4 },
    { end: 2.5 },
    { phones: [] },
    { phones: [{ phone: '?', start: 1, end: 1.2 }] },
    {
      phones: [
        { phone: 'B', start: 1, end: 1.01 },
        { phone: 'V', start: 1.01, end: 1.02 },
      ],
    },
    { phones: [...line.phones].reverse() },
  ])
    assert.throws(() => run({ ...line, ...edit }));
  assert.throws(() => run(line, line));
  assert.throws(() => run(line, { ...line, speaker: 'fox ' }));
  assert.throws(() => run({ ...line, kind: 'offscreen', phones: {} }));
});
