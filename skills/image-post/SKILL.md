---
name: image-post
description: "Write a text-only post or generate a single illustrated post in TrendGuru Studio, including captions for a supplied photo. Use carousel-post for multiple slides or post-everywhere to schedule finished media."
license: MIT
---

# Make one post

If the user only wants copy in chat, draft it locally. For finished copy and a photo use the publishing workflow directly. Check `get_studio_catalog` and `list_provider_status`. For a hosted Studio result call `get_usage`, then estimate with `create_generation`. Free AI uses `payFrom: "own"`. The balance example requires a paid plan. Supply intended language, source facts and the target platform in the brief.

```json
{"generator":"image-post","topic":"Announce our Saturday ceramics workshop. Registration closes Friday. Do not invent a venue.","language":"English","values":{"picture":"generate","format":"4:5","tone":"Warm and specific","hashtags":0,"maxLength":500},"reviewMode":"step","payFrom":"balance","dryRun":true}
```

Use `picture: "none"` for text only. Use `"upload"` with the user's authorized media URL in `image` for an existing photo. With `"generate"` use `reference` only for an authorized reference. If upload is required, `create_media_upload` consumes storage and the file becomes accessible by URL. Ask before exposing private files. Supported ratios include 1:1, 4:5, 9:16 and 16:9. Keep `maxLength` within 80–3000 and validate actual platform limits separately.

Read the quote and disclose provider, service and post costs separately. Resolve missing pricing. Only start after approval with the same parameters minus `dryRun` and the authorized AI `maxCredits` for balance. Never switch key source silently. Follow the ID via `wait_generation` and `get_generation`. Show pending content, use the displayed `revision` and exact `stage` with `review_stage` to `accept` or `redo` with feedback only as requested. Check for extra lettering, wrong logos, accidental claims, language and crop. Return the media and caption. For explicit final approval use `approve_generation` with the viewed `revision`. Check for an Autopilot slot first as approval can release the result for publication.
