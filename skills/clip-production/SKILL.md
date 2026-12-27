---
name: clip-production
description: "Produce a chat conversation video, animated statistic or motion card, or add subtitles to existing footage in TrendGuru Studio. For multi-scene narrative video use studio-video."
license: MIT
---

# Make a short clip

Select the smallest matching generator. Read `list_formats`, `get_studio_catalog` and `get_usage`. Free AI requires own provider keys. Preview the exact `create_generation` request with `dryRun: true` before committing. Examples below are estimates only.

## Chat replay

Use fictional or authorized dialogue without sensitive information. Label a reenactment. Use `dialogueSource: "own"` for an exact exchange (1–60 messages, up to 2000 characters each, one speaker marker per message, continuation lines allowed). Use `"ai"` and a topic for a new exchange. Match a supported skin, pace and theme. Check the full reading time.

```json
{"generator":"chat-video","values":{"dialogueSource":"own","dialogue":"> Did you feed the cat?\n< He sent you that message.","skin":"telegram","theme":"dark","pace":"normal"},"reviewMode":"step","payFrom":"own","dryRun":true}
```

## Motion card

Use a supplied headline and newline-separated `beats` for `tracking-9x16` or `poster-9x16`. Check up to four beats at phone size. For a statistic use `stat-card-9x16` with `metric`. For a list use `bullets-9x16` with `bullets`. Verify dates, units and source. Use the template-specific render estimate. Do not promise general object tracking.

```json
{"generator":"motion-card","values":{"template":"tracking-9x16","headline":"The three takes","beats":"Wide shot\nClose-up\nReaction"},"reviewMode":"auto","payFrom":"own","dryRun":true}
```

## Subtitle an existing clip

Use `generator: "subtitle-clip"` with authorized workspace media in `values.source`, transcription language in `values.language` (or `"auto"`) and optional authorized `values.music`. For a local file with permission call `create_media_upload` and PUT its raw bytes with the matching Content-Type before using the returned media URL. Never supply a local path or the signed PUT URL. Check the estimate for montage and transcription. Unknown duration can produce a range. Confirm the actual length and budget before committing. Check duration, speech presence, written identifiers, script, timing, clipping and safe areas on the result.

## Finish

Show the estimate, provider and service costs. A null estimate is unknown. Ask before spending or using automatic processing. Use `reviewMode: "auto"` for motion cards and subtitle clips. They lack intermediate review stops. After authorization repeat without `dryRun`, apply the agreed balance AI cap and track the same ID with `wait_generation`. For a pending chat stage use `review_stage` with the viewed `revision`, returned stage key and approved `accept` or `redo`. Verify `get_generation` on failure or timeout before retrying. Return playable media and actual status. Final approval and posting require separate intent.
