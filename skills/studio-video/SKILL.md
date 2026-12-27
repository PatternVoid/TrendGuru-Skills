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

## Quote and run

Call `get_usage` and `create_generation` with `dryRun: true`. Read `estimate.credits` including its parts. Confirm payer and budget. `payFrom: "own"` uses configured provider keys and may still consume service credits. With balance, `maxCredits` controls AI spend including redos. Check assembly, render and later posting costs separately against the total budget. Do not interpret missing prices as zero or auto-switch to paid balance on a key error.

Start with the same input after authorization, remove `dryRun`, set the agreed AI cap and keep `reviewMode: "step"` unless automatic production was requested. Retain the ID. `another: true` intentionally creates a second job. Do not use it for recovery. If the source or likeness is refused, respect the refusal and explain compatible alternatives without bypass flags.

## Review

Use `wait_generation` with `id` and `timeoutSeconds` up to 50. Inspect `awaiting` even when status is ready. After several unchanged waits give the dashboard link and pending ID. Present the actual material and script, frame or clip previews and the cost so far. For each explicit approval use `review_stage` with `id`, displayed run `revision`, exact `taskId`, its `taskRevision` and `action: "accept"`. Batch approval requires `taskRevisions` covering every waiting task in the stage. Re-read before presenting changed content. Never approve unseen work on the user's behalf.

For changes inspect `get_generation` again. Use the exact task and `redo` with feedback or `edit` with the complete material or script output. Editing a media prompt can regenerate a paid asset. For failure use `retry_generation` only on the failed ID and within authorized spend. Verify final audio, caption sync, identifiers and all media. Use `approve_generation` with the viewed `revision` only after explicit final approval. This can release an Autopilot episode for its scheduled slot. For an authorized standalone publication `publish_generation` requires the current approved `revision` and defaults to immediate posting. Keep the result in Studio until requested.
