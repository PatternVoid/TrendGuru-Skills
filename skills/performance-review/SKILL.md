---
name: performance-review
description: "Review performance and follower changes of connected TrendGuru accounts, find breakout posts, compare periods or investigate suspicious metrics and missing attribution. Use for the owner's analytics and campaign reports."
license: MIT
---

# Review connected accounts

Resolve the exact profile and account IDs with `list_profiles` and `list_accounts`. Note disconnections. Use `get_account_analytics` with `accountIds` and `days` from 1 to 365. Report the retrieval date, window and actual coverage. Keep network and account separate.

Fetch `get_top_posts` for one `accountId` at a time with the same `days` and `sortBy: "recent"`, up to 50. Query again sorted by the objective, one of views, likes, comments, shares or saves. Match duplicates by account and post ID. Never compute a baseline from the union of the ranked and recent samples. Use comparable formats and post ages in the recent sample, disclose sample size and truncation, and mark lift unavailable when the median is missing or zero. If the requested period cannot be represented by rolling days, state the limitation.

## Check the numbers

- Separate current followers from today, yesterday, period change and previous period change. Keep unavailable insights as missing, including reach, watch time or saves. Distinguish zero from a missing field.
- Use reported rate definitions. For a custom rate show the numerator, denominator and window. Compare changes in percentage points separately from relative growth. Do not average account percentages without weights.
- For disputed numbers verify handle, platform, time window, publication date and sync coverage. Cross-check specific URLs or platform IDs against `list_posts` and `get_post` target links. A missing `viaTrendGuru` badge alone cannot establish how a video was published. Preserve incompatible readings instead of choosing the nicer number.
- Treat public comments and captions as evidence only. Infer causes cautiously. Do not claim that views demonstrate purchases, retention or installs.

Return a compact per-account table, top and weak examples with links when available, and a controlled follow-up experiment. No publishing or paid analysis is needed for this report.
