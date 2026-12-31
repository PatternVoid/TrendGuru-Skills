---
name: trendguru-setup
description: "Connect or diagnose TrendGuru MCP in Codex or Claude Code, verify workspace, profile and account access, and identify missing permissions, providers or plan features. Use for onboarding or connection errors."
license: MIT
---

# Connect and check TrendGuru

## Connect once

Inspect the current client's MCP tools first. A server alias such as `trend_guru` or a plugin prefix is normal. Reuse a working connection. If several connections exist, identify the intended workspace before operating. For local setup requested by the user, use the official HTTPS endpoint in the requested client.

- Codex CLI uses `codex mcp add trendguru --url https://trend.guru/api/mcp` and `codex mcp login trendguru`. Use the existing server's actual alias for login.
- The Claude Code plugin includes MCP. For standalone Claude Code use `claude mcp add --transport http trendguru https://trend.guru/api/mcp` and authenticate in `/mcp`.
- The user completes sign-in and workspace selection. Never request a token in chat or put one in commands, git, examples or screenshots. Do not disconnect working sessions or install a second server as a troubleshooting shortcut.

## Check without writing

Check `get_workspace` first. Match its ID against the intended workspace, especially when an agent has multiple connections. Call `list_profiles` and `list_accounts`, mapping each account's `profileId`, platform, handle and status. A profile groups accounts. A post targets account IDs. Call `get_usage` for plan and available credits. Verify a recognizable account or profile in the intended workspace. If information is restricted, say what the current connection can see. Empty results alone cannot confirm a workspace.

The server also hands out these workflows. If a skill is not installed in the client, load it with `get_skill` and its name, or omit the name for the list. Use the MCP client’s `tools/list` for built-in operations. For dashboard operations inspect `describe_tool` with `tool` for supported fields, filters and permissions. Inspect `get_studio_catalog` with `query.generator` and optional `query.models: true`. Use `list_provider_status` with optional `query.kind` and `list_voices` with supported `query` filters. Never retrieve provider secrets. For management tools follow the live schema and send `workspaceId`, a unique UUID `requestId` and `confirm: true` only for an authorized mutation. Keep the same request ID on retries of an identical payload. Free includes one Radar niche and Studio with own provider keys for AI. Balance-funded AI and X publishing require a paid plan. A credit balance alone cannot establish entitlement. Publishing grants may include `media:write` and allow spending. Choose the smallest scope for the intended task.

Use a minimal read for the failing domain. Account and profile lists need `accounts:read`. Usage, posts and generation reads use `posts:read`. Analytics and radar use `analytics:read` and `trends:read` respectively. Generation estimates can require `media:write` even when no charge is made. Uploads and generation actions need media access, publication and approval require `posts:write`. Paid radar actions can require `trends:write`. Team permissions and plan checks still apply.

Report the exact failing tool, safe error code and smallest next fix. Distinguish missing scope, read-only key, disconnected social account, plan restriction and `provider_key_missing`. A Claude or ChatGPT subscription does not provide API keys for hosted Studio. Keep payment choices unchanged. Recheck with a read after the user fixes access.

## Manage profiles and connections upon request

1. Use `get_overview` for workspace context. Check `get_profile`, `get_account` and `get_account_health` to distinguish account connection failures from a profile or role mismatch. For YouTube playlists or LinkedIn organizations use `list_account_destinations` with the account `id` and `query.resource` set to `playlists` or `organizations`.
2. Only after authorization use `create_profile` or `update_profile` with the intended settings. Check the profile limit first. Changing the default can affect future work. For movement or publishing defaults use `update_account` after checking affected posts and Autopilots. Preserve unrelated settings. Read back the result.
3. For an existing connection use `refresh_account` when authorized. A revoked grant can require reconnecting in the dashboard. A refresh is separate from analytics synchronization. Never ask for credentials in chat.
4. Adding or disconnecting a social account happens in the dashboard. A profile groups existing accounts. Use `delete_profile` only for the explicitly requested removal of that grouping. Check account membership, scheduled deliveries and active rules before any destructive action. Never use removal as routine troubleshooting. Confirm the exact affected ID and verify the result.
