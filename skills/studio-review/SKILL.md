---
name: studio-review
description: "Resume or troubleshoot a TrendGuru Studio run, approve a reviewed stage, replace a frame or clip, change a prompt, restore a take, retry a failure or inspect a final render. For a client reviewing scheduled posts use client-approval."
license: MIT
---

# Review one Studio run

Find the ID via `list_generations` with up to 20 results. Omit `active` for completed or failed work. Check `get_generation` for the selected ID, generator, status, revision, credits, `awaiting`, media and `postId`. Confirm the intended run by title, source and dashboard URL. Re-read after another person edits it. A generation ID is distinct from a post, task or media ID.

- Waiting for compute? Use `wait_generation` with the same ID, up to 50 seconds per call. Show progress after a few unchanged waits. Never start a second generation to poll.
- Step review? Show the actual pending content. Ask for a decision only when one is missing. For `video`, call `review_stage` with `id` and the precise `taskId` or exact stage key. Broad `stage: "image"` or `"clip"` with `accept` approves all pending items of that kind. Use only for a clearly approved batch.
- Text correction? Send `action: "edit"` and full `output` for material or script. Preserve unaffected fields and stable scene IDs. Keep subject and angle for a material edit. For a new premise use `redo` with feedback. Warn when downstream assets may change.
- A single bad shot? Use `redo` with `feedback`, optionally `prompt` or a supported `model` from the response. A media prompt edit also triggers work. For an earlier take select its `historyRevision` and `restore`. For the user's own media, obtain permission to upload, call `create_media_upload`, PUT the exact bytes and use `replace` with `mediaId` or an owned `/media/…` URL. Inspect the resulting preview and pending items again.
- Other generators take the returned `stage` key and only `accept` or `redo`, with feedback for a redo. Do not send a video task ID.
- Failure? Distinguish provider, invalid inputs, budget, entitlement and transient failures. Verify the remaining allowance, including own-key charges. After authorization and a concrete fix, call `retry_generation` with the failed ID once. Only supply a higher `maxCredits` if approved. Re-read state on timeouts, 502s or conflicts. Stop repeated failures.

For `awaiting: "final"` show all finished media. Use `approve_generation` only for a final explicit approval. Verify `approved`. Never turn approval into publication, including on a rerun. If already posted, report the existing post ID.
