# Keep voices consistent across episodes

Use one private `series-cast.json` per series. Give each character and narrator a stable ID that matches the script, audio stems and face rig. Reuse the exact ID across episodes and languages. Check the established locale tag for each dub. Use explicit regional tags such as `en-US` and `en-GB` for separate dubs. The helper rejects switching between a bare language like `en` and its regional tags to prevent an accidental recast.

Audition distinct, authorized voices in the target language. Compare similar lines for clarity, pronunciation and character fit. Confirm current availability with the selected local or external provider. Only include usable voices in `request.json`, best first. The helper runs offline and trusts this list. Keep credentials, URLs, audio and dialogue out of these files.

~~~json
{
  "locale": "en-US",
  "speakers": [{"id":"owl"}, {"id":"fox","preferred":"voice-a"}],
  "voices": [
    {"provider":"external","model":"speech-v1","voiceId":"voice-a","settings":{"speed":1}},
    {"provider":"external","model":"speech-v1","voiceId":"voice-b","settings":{"pitchSemitones":-1}}
  ]
}
~~~

Replace the sample identifiers with real ones. Use a unique `voiceId` for each voice in this locale. Changing pitch or model on a single voice does not make a second actor. IDs, provider and model names accept letters, digits, dots, dashes, underscores and slashes, starting with a letter or digit. Set `preferred` to require a specific voice ID. In this example fox gets voice-a and owl gets voice-b.

Run with Node.js 18+ from the episode directory. Use `--init` **once** for a new series.

~~~sh
node "<skill>/scripts/cast.mjs" --init ../series-cast.json request.json > resolved.json
~~~

For every later episode, including the first episode of another locale, reuse the same registry. Use a separate output file for each episode and locale. Shell redirection truncates the destination before the command runs.

~~~sh
node "<skill>/scripts/cast.mjs" ../series-cast.json request.json > resolved.json
~~~

- On success, `resolved.json` contains the canonical `locale` and a `speakers` array in request order. Each row contains `id`, `provider`, `model`, `voiceId` and `settings`. The registry retains absent characters and reserves their voices. New roles with preferences take priority, then unassigned roles take the first free voice in list order.
- Omit `settings` on return to inherit the saved configuration. Explicit settings must match. New voices default to `{}`. Supported controls are `speed` (0.5–2), `stability`, `similarity_boost` and `style` (0–1), `use_speaker_boost` (boolean) and `pitchSemitones` (−12 to 12). Respect tighter provider limits. Use a fixed model version when available.
- Synthesize each speaker's lines with the resolved configuration. Apply `pitchSemitones` once in post while preserving duration. Omit it from the synthesis request. Save separate stems, verify the provider actually used the chosen voice, and compare against an approved prior take before [timing the dialogue](acting.md). IDs alone cannot guarantee identical performance.
- On any error stop before synthesis. Restore a missing registry from the series backup. If a voice is unavailable or changed, report the affected role and seek approval for an explicit recast. Preserve the prior registry. Never substitute a default voice or reuse a different actor's voice. Concurrent writers fail on a sibling `.lock` directory. Retry after the active writer finishes. Inspect a leftover lock after a crash and confirm no writer remains before removing it.
