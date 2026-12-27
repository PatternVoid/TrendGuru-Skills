import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveCast } from '../skills/remake-trend-video/scripts/cast.mjs';

const script = fileURLToPath(new URL('../skills/remake-trend-video/scripts/cast.mjs', import.meta.url));
function registry(t) {
  const dir = mkdtempSync(join(tmpdir(), 'series-cast-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, 'series-cast.json');
}
const settings = { speed: 1.1, stability: 0.6, similarity_boost: 0.8, pitchSemitones: -2 };
const [a, b, c] = ['a', 'b', 'c'].map((voiceId) => ({
  provider: 'external',
  model: 'm1',
  voiceId,
  settings,
}));
const owl = { id: 'Owl' },
  fox = { id: 'Fox' },
  newRole = { id: 'Narrator' };
const episode = { locale: 'en-US', speakers: [owl, { ...fox, preferred: 'a' }], voices: [a, b, c] };
const read = (path) => readFileSync(path, 'utf8');

test('explicit choices take priority, returning and absent roles keep their voices', (t) => {
  const path = registry(t);
  const first = resolveCast(path, episode, true);
  assert.deepEqual(first, {
    locale: 'en-US',
    speakers: [
      { ...owl, ...b },
      { ...fox, ...a },
    ],
  });
  if (process.platform !== 'win32') assert.equal(statSync(path).mode & 0o077, 0);
  const saved = read(path);
  const next = resolveCast(path, { locale: 'en-us', speakers: [fox, owl], voices: [c, b, a] });
  assert.deepEqual(next.speakers, first.speakers.slice().reverse());
  const catalog = [a, b, c].map(({ settings, ...identity }) => identity);
  assert.deepEqual(resolveCast(path, { ...episode, voices: catalog }), first);
  assert.equal(read(path), saved);
  const cameo = resolveCast(path, { ...episode, speakers: [newRole], voices: [a, c] });
  assert.deepEqual(cameo.speakers, [{ ...newRole, ...c }]);
  assert.deepEqual(resolveCast(path, episode), first);
});

test('locales have independent casts and accept an external model with default settings', (t) => {
  const path = registry(t);
  const first = resolveCast(path, episode, true);
  const voice = { provider: 'local', model: 'voices/v3', voiceId: 'a' };
  const dub = { locale: 'ru-RU', speakers: [owl], voices: [voice] };
  const second = resolveCast(path, dub);
  assert.deepEqual(second.speakers, [{ ...owl, ...voice, settings: {} }]);
  assert.deepEqual(resolveCast(path, episode), first);
  assert.deepEqual(resolveCast(path, dub), second);
});

test('fails the whole episode on a missing voice, recast, configuration drift or shortage', (t) => {
  const path = registry(t);
  resolveCast(path, episode, true);
  const saved = read(path);
  for (const change of [
    { voices: [a, c] },
    { locale: 'en' },
    { speakers: [{ id: 'owl' }] },
    { speakers: [newRole, { ...owl, preferred: 'c' }] },
    { speakers: [{ ...newRole, preferred: 'a' }] },
    { speakers: [{ ...newRole, preferred: 'unknown' }] },
    { speakers: [newRole, { id: 'Guest' }] },
    ...[{ provider: 'other' }, { model: 'm2' }, { settings: { ...settings, pitchSemitones: 1 } }].map(
      (update) => ({ voices: [c, a, { ...b, ...update }] }),
    ),
  ]) {
    assert.throws(() => resolveCast(path, { ...episode, ...change }));
    assert.equal(read(path), saved);
    assert.ok(!existsSync(path + '.lock'));
  }
});

test('rejects duplicate identities, invalid settings and unsolicited fields without leaving a cast', (t) => {
  const path = registry(t);
  for (const change of [
    { locale: 'en_US' },
    { speakers: [] },
    { speakers: [owl, owl] },
    { voices: [a, a] },
    {
      speakers: [
        { ...owl, preferred: 'b' },
        { ...fox, preferred: 'b' },
      ],
    },
    { voices: [a, { ...b, model: '' }] },
    { voices: [a, { ...b, apiKey: 'private' }] },
    ...[
      { token: 'private' },
      { speed: 0 },
      { pitchSemitones: Infinity },
      { stability: 1.2 },
      { similarity_boost: '0.4' },
      { use_speaker_boost: 1 },
    ].map((settings) => ({ voices: [a, { ...b, settings }] })),
  ]) {
    assert.throws(() => resolveCast(path, { ...episode, ...change }, true));
    assert.ok(!existsSync(path));
  }
});

test('never reinitializes, overwrites corrupt state or breaks another writer’s lock', (t) => {
  const path = registry(t);
  assert.throws(() => resolveCast(path, episode), /Missing/);
  resolveCast(path, episode, true);
  const saved = read(path);
  assert.throws(() => resolveCast(path, episode, true), /exists/);
  assert.equal(read(path), saved);
  for (const invalid of [
    '{',
    '{}',
    saved.replace('"version": 1', '"version": 2'),
    saved.replace('"voiceId": "b"', '"voiceId": "a"'),
  ]) {
    writeFileSync(path, invalid);
    assert.throws(() => resolveCast(path, episode));
    assert.equal(read(path), invalid);
  }
  writeFileSync(path, saved);
  mkdirSync(path + '.lock');
  assert.throws(() => resolveCast(path, { ...episode, locale: 'fr-FR' }), /locked/);
  assert.ok(existsSync(path + '.lock'));
  assert.equal(read(path), saved);
});

test('CLI emits requested roles as JSON and keeps bad input out of logs', (t) => {
  const path = registry(t);
  const request = path + '.request';
  const run = (...flags) =>
    spawnSync(process.execPath, [script, ...flags, path, request], { encoding: 'utf8' });
  writeFileSync(request, JSON.stringify(episode));
  const first = run('--init');
  assert.equal(first.status, 0, first.stderr);
  assert.deepEqual(JSON.parse(first.stdout).speakers, [
    { ...owl, ...b },
    { ...fox, ...a },
  ]);
  assert.equal(run().stdout, first.stdout);
  writeFileSync(request, '{"token": private}');
  const error = run();
  assert.equal(error.status, 1);
  assert.equal(error.stdout, '');
  assert.doesNotMatch(error.stderr, /private/);
});
