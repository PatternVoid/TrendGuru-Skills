---
name: copy-a-trend
description: "Adapt a TikTok or YouTube Shorts trend to a new topic or language via hosted TrendGuru Studio. Use for automatic format adaptation with a budget. For the same story and cut times, local animation or an external generator such as Higgsfield, use remake-trend-video."
license: MIT
---

# Adapt a trend in Studio

Find the requested video ID via `list_trends`. For discovery use `autoCopy: true`. For a specific selection verify the URL before spending. Inspect `get_trend_breakdown` for `autoCopy.fit`, blockers and the planned generator. If analysis is unavailable quote its separate cost before buying. Be clear that hosted copying can change scenes, voice and story. If the user requests a specific external provider or the original script and cuts, route to remake-trend-video and skip the hosted estimate unless the user wants a comparison. Do not invent an available replacement for a blocked pick.

Call `get_usage` and `list_provider_status`. On Free choose `"own"` with the necessary workspace provider keys. Balance-funded AI requires a paid plan. For recurring characters inspect `get_format` and pass its saved workspace format ID as `castFormatId` unchanged in both copy calls. An unmodified `recipe:…` ID lacks user references. For generated footage verify a reference-capable video model. A saved 2D cartoon can instead pin a specific breakdown with matching source language, complete timing and compatible captions. For this case inspect the estimate even if the only blocker was length. If `series_alignment_required` occurs, report the gap. Check the final script and cuts against the reference before claiming fidelity. Choose authorized funding explicitly, `payFrom: "balance"` or `"own"`. Own keys still incur provider charges and platform costs. Set the requested topic and language. A recorded chat uses a narrower language set. For an inset meme review permission to reuse footage and audio. Set `meme: false` when omitting it and confirm the estimate still supports this choice.

Call `estimate_trend_copy` with `videoId` and those options. Show the source URL, resulting format, duration, inclusions, `credits.from` and `credits.to`. This operation's `maxCredits` includes montage or rendering and must cover the upper quote. A lower user limit means stop or re-estimate a revised request. Do not add a second markup.

After authorization, call `copy_trend` with the identical choices and approved `maxCredits`. It runs automatically. A confirmed copy action in an interactive card can already have started the job. Check for an ID first. If per-stage approval is required use a step-mode Studio generation instead. Keep the returned ID. Repeated requests within ten minutes can reuse an existing nonfailed job. On timeout inspect `list_generations` and `get_generation` before attempting anything else. Never assume failed jobs are deduplicated.

Use `wait_generation` with the ID, up to 50 seconds per call. After several unchanged waits report the ID, status and dashboard link. For failure inspect the reason, current cost and remaining budget. Only use `retry_generation` on the same failed ID when authorized. Show the finished media, caption and spend. Never publish without separate intent, exact accounts and timing.
