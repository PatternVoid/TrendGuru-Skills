---
name: studio-video
description: "Make an original hosted TrendGuru video from a brief, supplied material or saved format, choose images, AI clips or motion graphics and guide step-by-step or automatic production. For shot-matched remakes using local animation or a separate provider MCP use remake-trend-video."
license: MIT
---

# Produce a Studio video

## Choose a workflow

Check `get_studio_catalog` with `query.generator: "video"` and `query.models: true` plus `list_provider_status` for actual capabilities. Inspect `list_formats` for an existing format, variables and source. Use the matching `formatId` without a conflicting generator. Read `get_format` before reuse. A saved format can carry costly defaults. Otherwise choose `generator: "video"`. Preserve the brief, target language, aspect, duration, narrative facts and approved cast. For user-supplied material put the actual text in `topic` with `values.sourceMode` set to `provided` where supported. For fresh news select `values.sourceMode: "sources"` and comma-separated `values.sourceIds` from `list_sources`. For a fact from model knowledge choose `"knowledge"` and verify claims. An article URL alone does not establish that the model read it.

For a workspace with its own provider keys, including Free, use `payFrom: "own"`. Balance-funded AI requires a paid plan. This example requests an estimate only.

```json
{"generator":"video","topic":"Why the same train sounds different as it passes. Open on the pitch change.","language":"English","values":{"seconds":30,"sceneCount":5,"format":"9:16","visualMode":"image","zoom":true,"speech":"voiceover","voiceId":"auto","subtitles":true},"payFrom":"balance","reviewMode":"step","dryRun":true}
```

Use `visualMode` of `image` for moving stills, `video` for clips, `motion` for procedural graphics or `auto` for a mix when supported. Use `speech: "none"` for silence and `oncamera` only for compatible video with audio. For music or narration set `clipAudio: false` when source sound is unnecessary. Verify that the selected model actually supports silent generation before claiming savings. Check `list_voices` for native-language voices. For `visualMode: "cartoon"` with a cast and dialogue use studio-series. For recurring characters use an existing compatible format, or use a remake workflow with authorized reference sheets and the chosen local or external tools. Do not invent model IDs or assume unreleased settings are deployed.

## Earn the first three seconds

Design frame one before writing the setup. Name the visible event that will stop a scroll and the question it opens. Show a striking result, a contradiction, or an action already in progress. A brief flash-forward can work when the reveal still pays off later. By three seconds the viewer should know why to stay, even on mute. Skip logos, introductions, slow establishing shots and empty camera moves. Keep any added copy static and within three words per fast shot.

Watch the actual export at phone size, first muted through 0–3 seconds, then all the way with sound. Note the first dead beat, unclear cause and effect, unreadable text, awkward cuts, flicker and audio issues with timestamps. Try tightening in/out points or moving the strongest beat first. Protect words, reactions and the payoff. Respect locked source timing. Replace only the failing shot within the approved budget. Watch the exported revision again before recommending publication. If you cannot see or hear it, say so.

When the user chooses automatic production, agree on the AI credit cap per video before starting. For balance runs set maxCredits explicitly. The automatic editor can make up to three corrections across trims and eligible reshoots combined. It must check each changed export. Stop at the first pass, the credit ceiling or three corrections. Check the returned status for a manual hold. Never imply a pass just because a file exists. Manual production skips the automatic editor. When the server offers trim, use review_stage with action trim and trim {"start":0.4,"end":2.8} in source seconds, or null to clear. Fetch the changed revision before accepting. Keep locked dialogue timing intact.

## Quote and run

Call `get_usage` and `create_generation` with `dryRun: true`. Read `estimate.credits` including its parts. Confirm payer and budget. `payFrom: "own"` uses configured provider keys and may still consume service credits. With balance, `maxCredits` controls AI spend including redos. Check assembly, render and later posting costs separately against the total budget. Do not interpret missing prices as zero or auto-switch to paid balance on a key error.

Start with the same input after authorization, remove `dryRun`, set the agreed AI cap and keep `reviewMode: "step"` unless automatic production was requested. Retain the ID. `another: true` intentionally creates a second job. Do not use it for recovery. On `likeness_unsupported` offer recognisable look-alikes or the user's own pictures at the frames step. Repeat the call with `lookalikes: true` only after the user agrees. On `request_unsupported` or `song_unsupported` change the topic. Use `anyway: true` only when the check misread a harmless topic and the user agrees.

## Review

Use `wait_generation` with `id` and `timeoutSeconds` up to 50. Inspect `awaiting` even when status is ready. After several unchanged waits give the dashboard link and pending ID. Present the actual material and script, frame or clip previews and the cost so far. For each explicit approval use `review_stage` with `id`, displayed run `revision`, exact `taskId`, its `taskRevision` and `action: "accept"`. Batch approval requires `taskRevisions` covering every waiting task in the stage. Re-read before presenting changed content. Never approve unseen work on the user's behalf.

For changes inspect `get_generation` again. Use the exact task and `redo` with feedback or `edit` with the complete material or script output. Editing a media prompt can regenerate a paid asset. For failure use `retry_generation` only on the failed ID and within authorized spend. Verify final audio, caption sync, identifiers and all media. Use `approve_generation` with the viewed `revision` only after explicit final approval. This can release an Autopilot episode for its scheduled slot. For an authorized standalone publication `publish_generation` requires the current approved `revision` and defaults to immediate posting. Keep the result in Studio until requested.
