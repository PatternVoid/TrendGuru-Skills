---
name: trend-niches
description: "Choose a TrendGuru Radar topic from the catalog, stop following a preset or check digest preferences. Use for missing or overly broad results and workspace niche limits."
license: MIT
---

# Configure the Radar

Read `get_usage`, `get_trend_settings`, `list_trend_niches` and `list_trend_presets`. Confirm the workspace and check which collectors are enabled. Free includes one niche. Count existing niches before proposing changes. Never remove or replace an existing niche to free a slot without permission.

- Compare presets by language, platform and seeds. For an authorized choice use `add_trend_preset` with the exact catalog `key`. If no match exists, explain the closest available options and keep the existing subscription unchanged. Only ready-made topics are available.
- Check the displayed language, platform, activity, collector availability and scope before interpreting a sparse feed. A shared topic can pool related niches. A disabled Shorts collector says nothing about YouTube publishing access. TikTok sounds and Pinterest search terms are separate datasets.
- Before writing, verify `get_workspace`. For changes supply the matching `workspaceId`, a unique UUID `requestId` and `confirm: true` only upon authorization. Reuse the same UUID only for an identical request. Check results first after uncertain writes. Inspect `describe_tool` for exact inputs. Show the intended subscription and dependent series before writing. Use `update_trend_settings` only for a requested change to `digest`. A search request does not authorize email changes.
- To stop following a topic check dependent series in `list_autopilots` first and use `remove_trend_preset` with the exact followed niche ID from `list_trend_niches` and required `confirm: true`. Reconcile state after uncertain writes.

Re-read the saved configuration. Sample `list_trends` per enabled platform and report applied filters and any delay before fresh collection. Never buy a breakdown or create a series for this setup task.
