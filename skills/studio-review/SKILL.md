---
name: studio-review
description: "Resume or troubleshoot a TrendGuru Studio run, approve a reviewed stage, replace a frame or clip, change a prompt, restore a take, retry a failure or inspect a final render. For a client reviewing scheduled posts use client-approval."
license: MIT
---

# Review one Studio run

Verify `get_workspace` and use `list_approvals` to prioritize pending stages by `scheduledFor`. This is the scheduled publication time. The attention list is a video summary with at most five entries. Inspect the total and use `search_generations` and `get_generation` for full coverage including non-video work. There is no separate approval deadline in that field. Display the time zone and time remaining, if available. When a rule is linked, verify it in `list_autopilots` before acting on scheduled work. Find the ID via `list_generations` with up to 20 results. Omit `active` for completed or failed work. Use `search_generations` with filters and cursor to trace older runs. Check `get_generation` for the selected ID, generator, status, revision, credits, `awaiting`, media and `postId`. Confirm the intended run by title, source and dashboard URL. Re-read after another person edits it. Send the displayed run `revision` to `review_stage` and `approve_generation`. On conflict, fetch the new version and show what changed before a new decision. A generation ID is distinct from a post, task or media ID.

- Waiting for compute? Use `wait_generation` with the same ID, up to 50 seconds per call. Show progress after a few unchanged waits. Never start a second generation to poll.
- Step review? Show the actual pending content. Ask for a decision only when one is missing. For `video`, call `review_stage` with `id` and the precise `taskId` and `taskRevision` from the task’s own revision, including material and script. Broad `stage: "image"`, `"clip"` or `"voice"` with `accept` approves all pending items of that kind. For batch acceptance supply `taskRevisions` mapping every pending task ID in that stage to its own displayed revision. Use only for a clearly approved batch.
- Text correction? Send `action: "edit"` and full `output` for material or script. Preserve the complete editable payload including speaker, timing, media references, unaffected fields and stable scene IDs. Keep task metadata outside `output`. Keep subject and angle for a material edit. For a new premise use `redo` with feedback. Warn when downstream assets may change.
- A single bad shot? Use `redo` with `feedback`, optionally `prompt` or a supported `model` from the response. A media prompt edit also triggers work. For an earlier take select its `historyRevision` and `restore`. For the user's own media, obtain permission to upload, call `create_media_upload`, PUT the exact bytes and use `replace` with `mediaId` or an owned `/media/…` URL. When the server offers trimming, `trim` with `{"start":0.4,"end":2.8}` in source seconds shortens a clip without a new render, `null` clears it. Inspect the resulting preview and pending items again.
- Other generators take the returned `stage` key and only `accept` or `redo`, with feedback for a redo. Do not send a video task ID.
- Failure? Distinguish provider, invalid inputs, budget, entitlement and transient failures. Verify the remaining allowance, including own-key charges. After authorization and a concrete fix, call `retry_generation` with the failed ID once. Only supply a higher `maxCredits` if approved. Re-read state on timeouts, 502s or conflicts. Stop repeated failures.

For `awaiting: "final"` show all finished media. For Autopilot final approval can authorize publication at the scheduled slot. Confirm targets and publication time beforehand. Use `approve_generation` only for a final explicit approval. Verify `approved`. Never add a manual delivery on top of it. For a standalone generation, publishing requires separate intent. If already posted, report the existing post ID.

## Manage a saved run

For the following dashboard writes inspect `describe_tool` first. Include the exact `workspaceId`, a unique UUID `requestId` and `confirm: true` only with authorization. Keep IDs for an identical retry and reconcile the current state before repeating an uncertain action.

- For `edit_generation` provide `data.revision` and only intended changes. Preserve full nested settings and target lists when replacing them. Confirm any future `scheduledFor` as a publication time.
- For `set_generation_budget` verify charged and reserved credits. Send `data.revision` and the explicitly agreed total `data.maxAiCredits`. Raising the budget can permit further spending.
- For `launch_generation` quote the saved draft first and submit `data.revision` only when its production, cost and delivery settings are authorized. Avoid starting a second generation.
- To pause use `pause_generation` for the selected run. Confirm the resulting state and check any pending paid operations separately. `delete_generation` requires a specific deletion request and a final check of the run ID, dependencies and any linked post. Neither action establishes that an associated scheduled post is canceled.
