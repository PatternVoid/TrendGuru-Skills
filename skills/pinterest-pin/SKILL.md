---
name: pinterest-pin
description: "Choose a Pinterest board and prepare, approve, schedule or troubleshoot one finished Pin through TrendGuru. Use for per-Pin consent, destination links, account selection and duplicate-safe retries."
license: MIT
---

# Prepare a specific Pin

1. Verify workspace and handle via `get_workspace`, `list_profiles` and `list_accounts`. Check `get_usage`, account status and `list_pinterest_boards` with the selected `accountId`. Use a current public board chosen by the user. Stop on missing access or unavailable boards. Pinterest posting and Radar search access are independent.
2. Inspect one JPEG, PNG or supported video (MP4, MOV or M4V, 4–900 seconds). Keep title within 100 characters and description within 800. Use `optionsPerAccount` keyed by the Pinterest account ID with `boardId` and applicable `title`, `link` and `aiGenerated`. Verify destination, disclosure and timing. Check `list_posts` for duplicates. Upload only the selected asset with permission.
3. Show the actual finished media, description, account, board, title, destination link, disclosure and exact time with timezone. Obtain explicit approval for **each Pin**. A batch instruction, Autopilot, generated preview or earlier edit is insufficient. Reconfirm after changes. To save a requested draft omit publishing time, review and confirmation.
4. Call `validate_post` with the exact payload. Inspect target errors and `accountIssues`. Include only approved Pinterest IDs in `pinterestConfirmedAccountIds`. For an existing draft use `update_post` with its ID. For an approved Studio output use `publish_generation` with the viewed `revision` and explicit time. Otherwise use `create_post`. Call only one path. A missing time on the Studio publish path sends immediately.
5. Read `get_post` and report each actual status and URL. On failure or timeout have the user check each board for an existing Pin. A retry covers **all failed destinations**. Only after each missing Pin and the entire retry set are approved, call `retry_post` with `pinterestConfirmed: true` and `version` equal to the checked `updatedAt`. If it changed, read and review again. Never retry an uncertain delivery.
