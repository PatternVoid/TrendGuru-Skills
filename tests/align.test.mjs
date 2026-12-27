import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { alignDialogue, phonesFor } from '../skills/remake-trend-video/scripts/align.mjs';

const phone = (text, startTime, endTime) => ({ type: 'phone', text, startTime, endTime });
const words = (...timeline) => [{ type: 'word', timeline: [{ type: 'syllable', timeline }] }];
const fox = { speaker: 'fox', kind: 'dialogue', start: 0.5, end: 1.5, text: 'my moon' };
const owl = { ...fox, speaker: 'owl', text: 'five' };
const reel = {
  fps: 20,
  frames: 40,
  language: 'en-US',
  lines: [fox],
  stems: { fox: 'fox.wav', owl: 'owl.wav' },
};

test('normalizes nested IPA and keeps collapsed phone boundaries within the cut', () => {
  const list = phonesFor(words(phone('ˈaɪː', 0, 1), phone('m', 1, 1)), 2, 3, 'en');
  assert.deepEqual(
    list.map((p) => [p.ipa, p.shapes]),
    [
      ['aɪ', ['open', 'wide']],
      ['m', ['seal']],
    ],
  );
  assert.equal(list[0].start, 2);
  assert.ok(list[0].start < list[0].end && list[0].end <= list[1].start);
  assert.ok(list[1].start < list[1].end && list[1].end <= 3);
  list[1].shapes[0] = 'open';
  assert.deepEqual(phonesFor(words(phone('m', 0, 1)), 0, 1, 'en')[0].shapes, ['seal']);
  assert.throws(() => phonesFor(words(phone('m', 0, 1)), 1, 0, 'en'), /Invalid alignment window/);
  assert.throws(() => phonesFor([], 0, 1, 'en'), /No phones/);
  assert.throws(() => phonesFor(words(phone('?', 0, 1)), 0, 1, 'en'), /Unsupported phone/);
  assert.throws(() => phonesFor(words(phone('m', 1, 0)), 0, 1, 'en'), /Invalid phone timing/);
});

test('handles centering diphthongs and dental articulation in British English', () => {
  const result = phonesFor(
    words(phone('ˈiə', 0, 0.2), phone('t̪', 0.2, 0.3), phone('eə', 0.3, 0.5), phone('oə', 0.5, 0.7)),
    0,
    0.7,
    'en-GB',
  );
  assert.deepEqual(
    result.map((p) => p.shapes),
    [['smile', 'neutral'], ['tip'], ['wide', 'neutral'], ['round', 'neutral']],
  );
});

test('rejects bad manifests before loading audio or an engine', async () => {
  for (const [change, reason] of [
    [{ language: 'fr' }, /Unsupported language/],
    [{ stems: {} }, /Missing dry stem/],
    [{ lines: [fox, fox] }, /Overlapping/],
    [{ lines: [{ ...fox, phones: [] }] }, /transcript/],
    [{ lines: [{ ...fox, end: 3 }] }, /window/],
    [{ stems: { fox: 'fox.mp3' } }, /relative WAV/],
  ])
    await assert.rejects(alignDialogue({ ...reel, ...change }, tmpdir(), {}), reason);
});

const audio = { skip: spawnSync('ffmpeg', ['-version']).status === 0 ? false : 'requires ffmpeg' };
function fixtures(t) {
  const dir = mkdtempSync(join(tmpdir(), 'dialogue-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  function stem(name, ...spans) {
    const samples = Buffer.alloc(2 * 16000 * 2);
    for (const [a, b] of spans) samples.fill(16, a * 32000, b * 32000);
    execFileSync(
      'ffmpeg',
      ['-v', 'error', '-f', 's16le', '-ar', '16000', '-ac', '1', '-i', 'pipe:0', join(dir, name)],
      { input: samples },
    );
  }
  stem('fox.wav', [0.6, 0.8], [1.2, 1.4]);
  stem('owl.wav', [0, 2]);
  return dir;
}

test(
  'trims each voice, restores absolute timing and silences only the paused speaker',
  audio,
  async (t) => {
    const lines = [fox, owl, { ...fox, speaker: 'guest', kind: 'offscreen' }];
    const calls = [];
    const engine = {
      align({ audioChannels, sampleRate }, text, options) {
        calls.push([text, options.language, sampleRate, audioChannels[0].length]);
        return {
          wordTimeline:
            text === fox.text
              ? words(
                  phone('m', 0, 0.1),
                  phone('aɪ', 0.1, 0.3),
                  phone('m', 0.3, 0.5),
                  phone('u', 0.5, 0.75),
                  phone('n', 0.75, 0.84),
                )
              : words(phone('f', 0, 0.1), phone('aɪ', 0.1, 0.8), phone('v', 0.8, 1)),
        };
      },
    };
    const { alignedLines, warnings, cues } = await alignDialogue(
      { ...reel, lines },
      fixtures(t),
      engine,
    );
    assert.deepEqual(calls, [
      ['my moon', 'en-US', 16000, 13440],
      ['five', 'en-US', 16000, 16000],
    ]);
    assert.equal(alignedLines[0].phones[0].start, 0.58);
    assert.equal(alignedLines[2].phones, undefined);
    assert.equal(cues.length, 40);
    const at = (speaker, frame) => cues.find((c) => c.speaker === speaker && c.frame === frame);
    assert.equal(at('fox', 12).shape, 'seal');
    assert.equal(at('owl', 11).shape, 'bite');
    assert.equal(at('fox', 19).shape, 'rest');
    assert.equal(at('fox', 19).jaw, 0);
    assert.ok(at('owl', 19).jaw > 0);
    assert.ok(
      warnings.some((w) => w.frame === 19 && w.speaker === 'fox' && w.reason === 'contact in pause'),
    );
  },
);

test('passes Russian text to the aligner and maps palatalized consonants', audio, async (t) => {
  const lines = [{ ...owl, text: 'мир' }];
  const engine = {
    align(_, text, options) {
      assert.deepEqual([text, options.language], ['мир', 'ru']);
      return { wordTimeline: words(phone('mʲ', 0, 0.1), phone('i', 0.1, 0.8), phone('r', 0.8, 1)) };
    },
  };
  const result = await alignDialogue({ ...reel, language: 'ru-RU', lines }, fixtures(t), engine);
  assert.deepEqual(
    result.alignedLines[0].phones.map((p) => p.shapes),
    [['seal'], ['smile'], ['tip']],
  );
});

test('reports silent windows, reused stems and failed phone extraction', audio, async (t) => {
  const root = fixtures(t);
  const engine = { align: () => ({ wordTimeline: words(phone('i', 0, 0.2)) }) };
  const silent = { ...fox, start: 0, end: 0.4 };
  await assert.rejects(
    alignDialogue({ ...reel, lines: [silent] }, root, engine),
    /Line 0 .*fox.*Silent/,
  );
  const same = { ...reel, lines: [fox, owl], stems: { fox: 'fox.wav', owl: './fox.wav' } };
  await assert.rejects(alignDialogue(same, root, engine), /separate dry stem/);
  const empty = { align: () => ({ wordTimeline: [] }) };
  await assert.rejects(alignDialogue(reel, root, empty), /Line 0 .*fox.*No phones/);
});
