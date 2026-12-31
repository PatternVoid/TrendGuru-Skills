---
name: media-production
description: "Quote or run one TrendGuru model call, generate a standalone text, image or video clip, transcribe footage, render a motion template or inspect existing uploads and jobs. Use Studio for a multi-stage episode."
license: MIT
---

# Produce one standalone asset

1. Check `get_workspace` and `get_usage`. Inspect `list_provider_status` by `query.kind` or `query.model`. Keep keys private. Free AI uses the workspace's own provider keys. Balance-funded AI requires a paid plan and a supported model. A subscription to an AI chat client does not fund these calls.
2. Check `list_media` and `get_media` for an existing authorized upload, MIME type, ownership and status. For an approved local file use `create_media_upload` and PUT the exact bytes to the signed upload URL with the required headers. Verify upload success, keep that URL private and supply only the resulting media reference for processing. Never upload unused alternatives.
3. Inspect `describe_tool` with each dashboard tool's name. Management writes need the exact `workspaceId`, a new UUID `requestId` per action and `confirm: true` after authorization. For direct model jobs set `data.paymentSource` explicitly to `own` or `balance` and reuse the same job key for an identical retry. If `data.paymentRequestKey` is omitted the server uses the operation’s `requestId` for provider billing. Use a fresh UUID per new job. Keep identifiers stable for the same operation. `duplicate_request` means reconcile state before doing anything else.
4. For a model call, use `quote_model` with the selected model, funding and applicable quote fields. Price the intended workload including seconds, reference media, variants and any later work. Own-key quotes can show zero TrendGuru AI credits while the provider still charges. A missing upper bound cannot satisfy a hard cap. A quote does not launch a job or authorize spending.

## Choose one production path

- `generate_text` takes `data.model` and `data.brief`. Keep supported language, tone and number of variants explicit. Count variants in the budget.
- `generate_image` takes a model and prompt. Use `data.reference` for an authorized image only when supported. Check crop, unintended text, factual claims and resemblance.
- `generate_video` takes a model and prompt. Verify allowed seconds, aspect and support for `data.image` before sending a starting frame. For recurring characters pass the same ordered `data.references` to `quote_model` and `generate_video` without `data.image`, name them `@Image1`, `@Image2` in the prompt and respect `maxReferenceImages` from `get_studio_catalog`. Check playback and sound before delivery.
- `transcribe_media` uses `data.url`. Select the transcriber and language. Verify names and written identifiers against the audio. Confirm cost before sending private recordings to a provider.
- For template animation read `list_render_templates` and call `quote_render` with the chosen `data.template`, its values inside `data.data` and supported `data.seconds`. Start `render_template` only for the approved payload and price. Template rendering can incur service credits independently of AI.

## Check the result

Follow `list_generation_jobs` for provider calls and `list_render_jobs` for template jobs. Match exact IDs, paginate as needed, inspect errors and reconcile charges. Resolve returned media IDs through `get_media`. An interrupted response is insufficient reason to launch a second paid job.

Use `delete_media` only on an explicit request to remove a specific workspace file. Check references in scheduled posts, formats, cast sheets and active rules first. Report uncertain dependencies. Producing an asset does not authorize a draft, a scheduled post or a deletion.
