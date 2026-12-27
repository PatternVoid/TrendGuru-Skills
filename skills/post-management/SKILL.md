---
name: post-management
description: "Audit the TrendGuru calendar, reschedule, edit, unschedule or delete an existing post, investigate missing publications and recover failed destinations without duplicates."
license: MIT
---

# Manage an existing post

1. Find candidates with `list_posts`. Use a comma-separated subset of `draft,review,scheduled,publishing,published,partial,failed` and a limit up to 50. This is a bounded list. For an exact ID use `get_post`. Verify media, account IDs via `list_accounts`, time zone and delivery states. Read again before writing. Resolve ambiguous matches.
2. For a pending post change only requested fields with `update_post` and `id`. Check the complete proposed post with `validate_post` first. `accountIds` replaces the full list. Preserve unrelated targets. Verify per-account text and options after edits. Setting an option to null removes that override and an account default can reappear. For cover changes use the uploaded public URL under `optionsPerAccount`.
3. To move a scheduled post to drafts use `draft: true` without `publishAt`. For a new time send an offset timestamp, check rolling limits and recheck pending review. Do not treat a draft as a canceled remote publication. If already publishing, reconcile first.
4. There is no media swap via `update_post`. Explain the change of post ID, links and review history. With authorization, unschedule the old item, validate the replacement and retain the old draft unless deletion was requested. Never delete first for convenience.
5. For failures show each failed account, safe error code and next fix. Inspect `get_usage` for budget issues. After a fix and authorization, `retry_post` resends to **all failed destinations**. If only a subset was approved, do not retry the whole failed set. Reconcile remote IDs on uncertain delivery before retrying. Avoid resending successful targets.
6. `delete_post` removes the TrendGuru record only. Explain what remains on each network. For a request to remove live copies, keep the record and links until remote handling is resolved. Delete only precisely authorized records. Never claim remote deletion from this call.

After changes read `get_post` again, or verify absence after deletion. Check times, target states and overrides. On conflicts, timeouts or partial batch results stop and reconcile each ID.
