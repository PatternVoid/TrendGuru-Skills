---
name: format-experiment
description: "Test a content or product hypothesis with TrendGuru Studio recipes, recurring characters and comparable published posts. Use for organic experiments, choosing formats, measuring lift or deciding which series to scale."
license: MIT
---

# Test one content hypothesis

## Define the test before making assets

1. Match the intended brand, accounts and platforms with `get_workspace`, `list_profiles` and `list_accounts`. Specify one audience, one change and one measurable goal. For example, “Does showing the failed result in the first second increase 48-hour median views on this account?” For a demand test choose a signal closer to purchase, such as attributable visits, installs or qualified enquiries. Use only outcomes you can measure.
2. Inspect `list_formats`. Use **Content type** (`builtin:…`), **Formats** (`recipe:…`) and **My formats** (workspace-saved entries). Use `get_format` for the selected IDs and inspect generator, variables, template and settings. For a product reveal compare `recipe:before-after` and `recipe:workflow-demo` as whole formats. To test video versus carousel on identical material, use `recipe:before-after` and `recipe:before-after-carousel` with the same `slotValues` for `before`, `change` and `after`. For a recurring protagonist check `recipe:character-pov`. When `requiresCharacters` or `requiresTrendNiche` is true, include `values.characters` or `values.trendNicheId` as required. For a Radar dialogue use `get_trend_breakdown` and check `seriesTiming.dialogue`, two to four confirmed speakers with non-overlapping `speechTurns` covering the full transcript and a stable character voice and mouth position for each. Leave unknown speaker assignments for review. Hold the exact source constant for a controlled test. An automatically picked trend can change between runs and confound attribution. For an existing cast verify character references and voices against the approved saved format. Check `get_studio_catalog` for compatible models. Never overwrite the original cast, recipe or rule to run a test.
3. For a hook test keep cast, subject, duration, caption, CTA and production quality comparable. For a whole-format test vary the format and label the result accordingly. Alternate variants across similar posting windows with repeated pairs. Decide the metric, observation age, sample size, meaningful lift and stop condition **before** seeing results. Keep platform and account comparisons separate.
4. Build a local ledger with variant, format ID, topic, controlled differences, approved assets, account, local and UTC slot, post ID, sample time and metrics. A request for ideas or an experiment plan ends here. Never create drafts, activate Autopilot or schedule posts for a plan.

## Run within scope

Use `get_usage` and `create_generation` with `formatId`, `topic`, any supported `values` overrides, explicit payer and `dryRun: true` for each variant. Free AI uses own provider keys. Count external charges, service costs and every delivery. For a requested reusable variation create a separate workspace copy via `create_format` with `data` containing a distinct name, generator, values, variables and template. Check `describe_tool` first. Save only on request and include the matching `workspaceId`, a unique UUID `requestId` and `confirm: true`. Keep the UUID for retries of the same payload.

Start only the selected variants within approved spend. Inspect the resulting media and keep rejected takes out of TrendGuru posts. Only schedule expressly approved files, accounts and times. Validate each via `validate_post` and reconcile `get_post`. Keep existing posts and rules unchanged. Never assume this test authorizes recurring publication.

## Read the result

- Use `list_content` with `query.days` covering the experiment, `query.source: "trendguru"` and `query.sort: "recent"`. Follow cursors. Match the account and platform URL from `get_post` to the ledger. The analytics row ID can differ from the TrendGuru post ID. Check missing attribution against `get_post` and the broader source filter. Avoid sampling only top posts.
- Use `get_daily_analytics` with `query.days` and `query.accountId` for context. Verify the grouping. Latest totals grouped by publication date cannot measure views received on that day or reconstruct a historical 48-hour result. For each TrendGuru post ID call `get_post_timeline` with `id` and pick the closest snapshot in the chosen age window per destination, using each point’s `at` as `observedAt`. Record one observation per post per account. A `list_content` row’s `updatedAt` only marks a database change. Provider metrics can lag. Capture equal-age observations where possible. Flag sync delays, missing metrics, paid boosts, failed targets and unequal exposure.
- Report sample size, per-variant medians and lift `(variant median / control median − 1) × 100%` with absolute values. For a zero or missing baseline omit relative lift. Compare shares, saves, comments, clicks or conversions against the same defined denominator where available. Views indicate distribution and do not establish product demand.
- Explain outliers and uncertainty. With sparse or contradictory evidence report an inconclusive result and propose the next controlled change. Recommend scaling only after repeatable gains and show the expected budget. No automatic rollout.

## Compare view snapshots locally

With Node.js 18+ use [compare.mjs](scripts/compare.mjs) for a view-count test. Save a private JSON object with `ageHours`, `toleranceHours` and an `observations` array. Set the window before viewing outcomes. For example, 48 and 2 accept observations aged 46–50 hours. Use one row per post on one account, excluding paid boosts and non-comparable formats according to the predeclared design.

A row looks like `{"accountId":"account-1","postId":"post-1","group":"control","views":124,"publishedAt":"2026-10-10T07:00:00Z","observedAt":"2026-10-12T07:00:00Z"}`. For automatic selection replace `observedAt` and `views` with `points` from the matching account’s `get_post_timeline` target. The helper picks the nearest sample, preferring the earlier time in a tie. It ignores any samples preceding publication. Use `control` or `variant`. Supply the actual metric snapshot timestamp for `observedAt`. Use null for missing views or unknown times. Avoid substituting the time of retrieval for an older sync.

Run `node "<skill>/scripts/compare.mjs" observations.json` with this skill's directory in place of `<skill>`. Report exclusions, denominators and sample sizes with the medians. The output is descriptive. It does not test statistical significance, purchase intent or causation.
