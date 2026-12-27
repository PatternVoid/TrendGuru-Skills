---
name: post-everywhere
description: "Publish, schedule or save selected content to one or more TrendGuru accounts. Upload a local video or photos, adapt captions, first comments and covers, or send a finished Studio run. For edits to existing posts use post-management."
license: MIT
---

# Deliver exactly the approved posts

## Resolve the selection

Match the requested workspace and handles with `list_profiles` and `list_accounts`. Check platform, connection and profile. Never infer “all” across unrelated brands. Write a row per approved item with its file or generation ID, destinations, local time with zone, UTC instant, caption and options. Resolve ambiguous dates, daylight-saving gaps and duplicate slots. Do not upload rejected takes, save extras as drafts or turn a request for a plan into scheduling.

Check `list_posts` and `get_post` for duplicates, especially on reruns. Check `get_usage` for per-target charges, including X links. For a local file inspect playback, audio, aspect, language, safe areas and file type. Get upload permission before sending anything private.

## Attach and validate

- For each selected local asset call `create_media_upload` with basename, actual MIME `contentType` and exact byte `size`. PUT the binary once to the returned `upload.url` with the same Content-Type within one hour. No multipart, redirect following, credentials or URL logging. Check the HTTP result. The media URL is public. Never use the signed PUT URL in a post. If binary transfer is unavailable, stop before creating a post.
- Use `mediaIds` in display order or stable authorized public `mediaUrls`. IDs come before URLs when mixed. External video import can fail. Use the returned public URL for `coverUrl` on supported accounts. TikTok adds the cover as a first frame.
- Construct `validate_post` with `text`, exact `accountIds` (1–25), media, YouTube `title` if needed, `textPerAccount` and `optionsPerAccount` keyed by account ID. For Instagram, YouTube, Facebook and LinkedIn use `firstComment` when requested. TikTok lacks this option. Do not silently move a URL between placements. Check TikTok `privacy` and YouTube `visibility`.
- Use `publishAt` with an ISO offset for scheduling, `"now"` only for immediate publication. Omit it for a draft with review off. A review request can publish upon approval. Include the intended time in validation. Resolve every target issue, including `daily_limit_reached` and its `nextAvailableAt`. Revalidate changed payloads.

## Commit once

For authorized posts send the validated payload to `create_post` once per row. For an approved Studio generation check `get_generation` and existing `postId`. When no custom options, review or draft are needed, validate the equivalent final media and use `publish_generation` with `id` and `accountIds` instead. Omitting its time publishes immediately. Never invoke both delivery paths.

Read `get_post` and report post ID, time, each target's actual state and available links. Track partial failures individually. A timeout or 502 can follow a successful write. Reconcile by ID or `list_posts`, time, asset, account and text before any retry. If still ambiguous, stop. Never repeat an entire batch.
