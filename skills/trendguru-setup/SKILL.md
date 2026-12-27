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

Call `list_profiles` and `list_accounts`, mapping each account's `profileId`, platform, handle and status. A profile groups accounts. A post targets account IDs. Call `get_usage` for plan and available credits. Verify a recognizable account or profile in the intended workspace. If information is restricted, say what the current connection can see. Empty results alone cannot confirm a workspace.

Use a minimal read for the failing domain. Account and profile lists need `accounts:read`. Usage, posts and generation reads use `posts:read`. Analytics and radar use `analytics:read` and `trends:read` respectively. Generation estimates can require `media:write` even when no charge is made. Uploads and generation actions need media access, publication and approval require `posts:write`. Paid radar actions can require `trends:write`. Team permissions and plan checks still apply.

Report the exact failing tool, safe error code and smallest next fix. Distinguish missing scope, read-only key, disconnected social account, plan restriction and `provider_key_missing`. A Claude or ChatGPT subscription does not provide API keys for hosted Studio. Keep payment choices unchanged. Recheck with a read after the user fixes access.
