# Performance and phoneme timing

Use stable IDs for each actor. Tag visible dialogue, off-screen speech, narrator, singing, laughter, reactions and silence. Identify who is in frame and whose voice is actually heard. A character named in narration is not the narrator by default. Reading a sign aloud does not make the sign holder speak.

## Plan the acting

- Build a clean neutral face. Remove original painted mouth and brows before rigging replacements. Keep nose, muzzle, cheek markings, pupils, teeth and lip edge in the correct order through turns. Author head, lids, brows, cheeks, jaw, arms and props separately. Anchor them in head or body space. Check the silhouette, gaze direction and contact points at full resolution.
- Mark the stimulus, glance, reaction and recovery in each shot. Animate gaze before the head turn, let lids follow pupils, offset blinks between actors, and let an expression settle. Use asymmetry to show suspicion, a held blink for relief, or a restrained corner lift for a delayed joke. Avoid continuous bobbing or automatic smile cycles. Reserve exaggerated expressions for story beats.
- Keep a listening character reactive without mouthing the narrator. For silent depictions of singing or laughter, use a held performance pose with breath and body movement. For audible singing, align the sung vowels to their actual sustained audio. Respect occlusion and profile views. Never assign one person's voice to everyone in a frame.

## Time spoken dialogue

1. Work on the final retimed dry speech stem for each speaker. Use phoneme timestamps from the actual take, a compatible forced aligner with the exact transcript, or a manual acoustic pass for short utterances. Check bursts, vowel changes and closures at reduced speed against the waveform or spectrogram. Character timings, spelling, amplitude and subtitle cues alone cannot establish phonemes. Re-align after tempo changes or cuts.
2. Place the voiced interval within the correct visible face window. If the line starts before the cut, use surrounding pauses, a permitted edit or an intentional off-screen lead. Keep the source clock and avoid clipping first or final sounds. In overlapping dialogue use separate tracks. Mark uncertain alignments and request a better stem only when necessary.
3. For a local rig, run `node "<skill>/scripts/visemes.mjs" phones.json > cues.json`. The helper converts timed phones into per-frame controls. It does not listen to audio. Use the following input structure, with seconds on the final movie clock. Here the performer says “my”.

~~~json
{"fps":30,"frames":60,"lines":[
  {"speaker":"owl","kind":"dialogue","start":0.2,"end":1.1,"phones":[
    {"phone":"M","start":0.28,"end":0.42},
    {"phone":"AY1","start":0.42,"end":0.93}
  ]},
  {"speaker":"fox","kind":"offscreen","start":1.2,"end":2}
]}
~~~

Use positive integer fps and total frame count from the timeline. For each speaker, order the visible dialogue windows without overlaps. Supply ordered phone intervals within each window. Omit phones for `narration` and `offscreen`. The helper takes English ARPAbet labels or explicit `shapes` arrays of one or two targets in place of `phone`. For another language map sounds from that language's alignment. Available targets are `rest seal bite teeth tongue dental tip back open mid neutral wide smile round purse curl hush`. Use two targets for a diphthong. Avoid guessing an English pronunciation for foreign text.

4. Index `cues` by zero-based `frame` and `speaker`. Interpolate the emitted normalized `jaw`, `width`, `round`, `teeth` and `tongue` values into the rig's geometry. Respect lip contact even when smiling. For M/B/P visibly seal the lips, for F/V meet the lower lip with the upper teeth, for W round and narrow, and for a diphthong travel between vowel targets. The discrete `shape` names the closest pose. Do not discard continuous articulation. Outside a cue use the acting track. Inspect sub-frame warnings and adjust alignment if a key contact disappears.
5. Review close-ups frame by frame, then watch the complete mix at normal speed. Check the first consonant, stressed vowel, final closure, silence, hand crossings and cuts. Confirm the speaker remains visible. Verify that no listener inherits another track. Report what was aligned, which timing came from measurements or manual judgment, and any remaining occlusion or drift.
