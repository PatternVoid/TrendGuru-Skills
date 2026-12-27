---
name: weekly-content-plan
description: "Plan a finite campaign, posting calendar or multiregion experiment using TrendGuru data. Estimate costs, prepare only selected assets and schedule an approved batch. Use for a week, month or launch, including recurring requests where the user needs to know MCP limits."
license: MIT
---

# Plan and schedule a campaign

Establish the objective, selected accounts, languages, assets, frequency, dates and IANA timezone. Resolve accounts through `list_profiles` and `list_accounts`. Preserve the user's explicit allowlist of asset IDs, including exclusions. A brainstorm or plan is a local deliverable. No drafts, uploads or paid renders are implied.

1. Check `list_posts` with status `scheduled,review,publishing` and up to 50 rows. Inspect collisions with `get_post`. A capped recent list does not guarantee an empty calendar. Check `get_account_analytics` and `get_top_posts` for relevant historical results. For fresh ideas use `list_trend_niches`, `list_trends` and included `get_trend_breakdown` results.
2. Give each slot a concrete opening, payoff, account, source, language, asset ID or planned format, CTA, local date, local time and UTC instant. For multiple regions show the conversion on each date. Check daylight-saving gaps, repeated hours and day changes. Vary one main factor per experiment. Avoid claiming a universal best time.
3. Price hosted work through `create_generation` with `dryRun: true` or `estimate_trend_copy`. Include post costs by target from `get_usage`, montage, renders and external charges separately. Track unknowns and cumulative commitments. Avoid charging twice for a shared asset. Obtain spend authorization before starting paid work.
4. For an authorized batch, keep a local ledger keyed by asset, account set and UTC instant. Track generation ID, accepted take, upload ID, validation result, post ID and per-target state. Re-read the ledger and server state on resume. No rejected variations as drafts.
5. Validate every approved payload with `validate_post`. Respect network restrictions and the rolling daily window, including `nextAvailableAt`. Do not silently change dates. Call `create_post` with explicit times for approved slots, or `publish_generation` for a ready approved Studio output, once per slot. Check `get_post`. Stop affected slots after errors or ambiguous writes, report the completed subset and reconcile before retrying.

A finite schedule is distinct from an ongoing Autopilot. Inspect available tools. If recurring rule management is absent, provide the exact dashboard settings and a proposed first batch. Do not promise background monitoring, create a persistent rule or schedule extra weeks without authorization.
