---
name: studio-formats
description: "Save a successful TrendGuru Studio run or Studio-created post as a reusable format, find templates and their variables, or prepare a consistent series of new episodes. Use for repeatable formats rather than one-off creation."
license: MIT
---

# Reuse a Studio recipe

List `list_formats` and compare name, generator, variables, template, builtin flag and source. A template preview can be truncated. Do not infer that unavailable settings are empty. When matching a recurring cast, verify the actual saved format and a first preview. Keep character identities, relative scale, key props, tone and continuity in an episode ledger.

To save a recipe, verify the source with `get_generation` or `get_post`. A post must originate in Studio. Save only when requested. Call `make_format` with exactly one of `runId` or `postId` and an optional descriptive `name`. Check the returned ID in `list_formats`. If a write times out, reconcile by name and source before repeating. Creating a new format does not update existing Autopilots.

To reuse, specify `formatId` and the current episode's `topic` with clear values for named variables. Use `values` for supported overrides only. Omit `generator` when using a format. Verify inherited language, media, voice, music and payer through `create_generation` with `dryRun: true`, and inspect the first result before scaling. Keep the same protagonist and alter only the dimensions the user asked to vary. For a faithful script-and-timing remake use the dedicated local workflow.

Check `get_usage` and aggregate spend across episodes, including rendering and publishing. Do not start a paid run without an agreed budget. Use `reviewMode: "step"` for an approval workflow. A saved format or a prompt to create a series is not a recurring schedule. If no Autopilot management tool is exposed, return the format ID and settings for the dashboard. Do not claim a rule was enabled.
