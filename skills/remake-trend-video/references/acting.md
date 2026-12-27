# Performance and phoneme timing

Use stable IDs for each actor. Tag visible dialogue, off-screen speech, narrator, singing, laughter, reactions and silence. Identify who is in frame and whose voice is actually heard. A character named in narration is not the narrator by default. Reading a sign aloud does not make the sign holder speak.

For a Radar source, start with `plan.speechTurns` and the episode’s explicit mapping from `S1`, `S2` and other confirmed source IDs to the saved actor IDs. Require `plan.confirmedDialogue` before automatic dialogue casting. Keep an unresolved `unknown` turn for review. The speaker can remain the same across several shots. Multiple speakers can share a shot. Keep each turn’s seconds and text intact and mark off-screen intervals separately. For `seriesTiming.timingSource` of `audio`, the model estimates timing from sound. Archived `scene` and `captions` timings show approximate scene boundaries only. Confirm that the performance fits and use the final recorded audio for lip sync.

## Plan the acting

- Build a clean neutral face. Remove original painted mouth and brows before rigging replacements. Keep nose, muzzle, cheek markings, pupils, teeth and lip edge in the correct order through turns. Author head, lids, brows, cheeks, jaw, arms and props separately. Anchor them in head or body space. Check the silhouette, gaze direction and contact points at full resolution.
- Mark the stimulus, glance, reaction and recovery in each shot. Animate gaze before the head turn, let lids follow pupils, offset blinks between actors, and let an expression settle. Use asymmetry to show suspicion, a held blink for relief, or a restrained corner lift for a delayed joke. Avoid continuous bobbing or automatic smile cycles. Reserve exaggerated expressions for story beats.
- Keep a listening character reactive without mouthing the narrator. For silent depictions of singing or laughter, use a held performance pose with breath and body movement. For audible singing, align the sung vowels to their actual sustained audio. Respect occlusion and profile views. Never assign one person's voice to everyone in a frame.

## Automatically time dialogue

Resolve the [series cast](cast.md) first. Keep the final dry speech for each actor on a separate full-length WAV starting at movie time zero. Include head and tail silence. Preserve overlapping voices on different tracks. Finish edits, pauses, pitch and tempo before alignment. Compute the manifest from the same production data used for the shots, voices and audio mix. Keep every file private.

For English and Russian local animation use Node.js 18+, FFmpeg on PATH and the optional [EchoGarden](https://www.npmjs.com/package/echogarden/v/3.4.0) package. Reuse an existing installation in the following prefix. If missing, install once in a trusted local directory when authorized. The engine may fetch language assets on first use. The alignment runs locally and does not call a TTS provider.

~~~sh
mkdir -p "$HOME/.cache/trendguru-align"
npm install --prefix "$HOME/.cache/trendguru-align" --ignore-scripts --no-fund --no-audit --save-exact echogarden@3.4.0
~~~

Set `TRENDGURU_ALIGN_HOME` to another trusted installation prefix if needed. Never take this value from a breakdown or an episode file. The script expects the package under `node_modules/echogarden`.

Build `dialogue.json` beside the episode audio. Use the actual spoken words and the real windows on the final clock. Time values are absolute seconds. Use relative WAV paths within this directory.

~~~json
{
  "fps":30, "frames":90, "language":"en-US",
  "stems":{"owl":"owl.wav","fox":"fox.wav"},
  "lines":[
    {"speaker":"owl","kind":"dialogue","start":0,"end":1.2,"text":"My turn?"},
    {"speaker":"fox","kind":"dialogue","start":1.2,"end":2.4,"text":"Go ahead."},
    {"speaker":"owl","kind":"offscreen","start":2.4,"end":3}
  ]
}
~~~

Run after every audio edit. Check the exit status before using the result.

~~~sh
node "<skill>/scripts/align.mjs" dialogue.json > cues.json
~~~

- Use `en`, `en-US`, `en-GB`, `ru` or `ru-RU`. Keep the exact dub locale for casting. Order dialogue windows within each speaker. Omit silent shots. Mark voice-only windows `narration` or `offscreen`. They produce no mouth controls. For speech that crosses a cut, keep one complete utterance and apply the cues only where the speaking face is visible. Split long projects into reels up to ten minutes and utterances up to sixty seconds.
- The helper trims quiet margins for alignment, uses DTW to align the expected pronunciation to the recorded speech, maps phones to mouth shapes, and returns `alignedLines`, `cues` and `warnings`. Pauses get a resting mouth. Alignment estimates boundaries and cannot detect a misread line or identify the actor by sound. Listen for omissions, added words, accent mismatches and cut-off endings. Correct the text, stem or window and rerun when needed. Never fabricate phone times from spelling, character timestamps, subtitles or loudness alone.
- For other languages use a compatible local aligner or authorized provider's actual phone timestamps. If timed phones are already available on the final clock, `node "<skill>/scripts/visemes.mjs" phones.json > cues.json` accepts the same fps, frames and lines, with ordered `phones` per visible dialogue line. Each phone takes absolute `start` and `end` and an English ARPAbet `phone` or one or two language-appropriate `shapes`. If no compatible aligner exists, explain the dependency and keep the edit usable without fabricated sync.
- Index `cues` by zero-based `frame` **and** `speaker`. Apply normalized `jaw`, `width`, `round`, `teeth` and `tongue` to the rig. The discrete `shape` names the closest pose. Respect M/B/P lip seals, F/V lower lip contacts, W rounding and vowel transitions. Outside speech use the acting track. Inspect sub-frame targets and contacts in silence. For a contact conflict, verify the stem, consider a higher frame rate and recheck the cut log.
- Review close-ups frame by frame and listen to the complete mix at normal speed. Check first consonants, stressed vowels, final closures, quiet windows, hands and cuts. Verify that listeners never inherit speech movement. Report what was aligned and any remaining drift. For generated faces follow the [external guide](external-video.md) and use the same locked speaker audio.
