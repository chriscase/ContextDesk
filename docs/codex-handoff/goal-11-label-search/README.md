# Goal 11 Codex handoff

Phased, copy-paste Codex prompts for Goal 11 (cross-investigation label search,
epic #1210) and reconciliation slice D, grouped into dependency-ordered waves.

| File | Purpose |
| --- | --- |
| `prompts.mjs` | Source of truth: house rules, shared-file owners, lanes, waves and gates, stories, statuses, defaults |
| `build.mjs` | Builds `index.html` from `prompts.mjs`. Plain Node 22, no dependencies |
| `index.html` | Generated page: transit map, one Copy button per story (house rules + prompt), status badges |

## Regenerate

```bash
node docs/codex-handoff/goal-11-label-search/build.mjs          # write index.html
node docs/codex-handoff/goal-11-label-search/build.mjs --check  # exit 1 if index.html is stale
node docs/codex-handoff/goal-11-label-search/build.mjs --print W1A  # one story's full prompt
```

## As waves land

1. Set each story's `status` (`gated`, `ready`, `sent`, `pr`, `merged`, `mapped`).
2. When a wave merges, write the next wave's prompts against what actually
   merged: give the mapped stories `goal`, `readFirst`, `owns`, `spec`,
   `acceptance`, `done` and `prTitle`, and update the ownership table.
3. Update `meta.ask` with the next step, rebuild, commit `index.html`, and
   republish the page.

The build fails on unknown lanes, waves, statuses or dependency ids.
