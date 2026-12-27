---
name: credit-budget
description: "Estimate TrendGuru credits and approximate USD before a generation, trend copy, render, batch or posting campaign. Compare own provider keys and workspace balance, detect budget overruns and explain bills."
license: MIT
---

# Price a workflow before running it

1. Read `get_usage`. Report plan, available credits, plan renewal, pack balance, `creditUsd` and applicable unit costs. Free includes Studio with own provider keys for AI and one Radar niche. Balance-funded AI and X require a paid plan. Check `list_provider_status` and `get_studio_catalog` for the exact models and payer. Do not assume all available credits are eligible for hosted AI. Verify with the actual quote. Keep provider keys private.
2. Split the request into source analysis, one generation per creative, assembly, rendering, revisions and account deliveries. Count destinations per post, even when reusing media. Use live `costs.post` for ordinary deliveries, `costs.xPost` or `costs.xLinkPost` for each applicable X post. Include repeated slots and Autopilot buffer fill. Respect rounding, minimums and any costs already included in a quote.
3. For a hosted trend adaptation run `estimate_trend_copy` with the exact options. Its `credits.to` includes assembly or rendering. The `copy_trend` cap must cover that upper bound. For other Studio jobs call `create_generation` with `dryRun: true` and the intended payer. Its `maxCredits` applies to AI. Budget separately for services outside that cap. Never equate a null estimate with free work. Do not open a paid breakdown to estimate it.
4. With `payFrom: "own"` show provider spend as a separate line, potentially unknown. With `"balance"` use the quoted user price without multiplying it again. A client subscription alone does not fund Studio API calls. Compare options without switching funding. A local workflow can still cost money for hosted analysis, uploads, provider calls and posting.
5. Show a range per item and total in credits with approximate USD (credits × current `creditUsd`, e.g. `≈ $0.30`). Retain precision until display. State what is excluded and what remains after pending posts. If any unbounded charge could exceed a hard limit, stop before spending. Suggest fewer variants, existing assets or local production.
6. After work reconcile `get_generation`, `get_post` and usage against the agreed budget. Do not attribute the entire balance delta to one job in a shared workspace. A recurring rule can spend beyond one generation’s cap. Avoid enabling one against a fixed total that cannot be enforced. A retry or redo needs room in the remaining budget. This skill alone authorizes no purchases or posts.
