# Epoch Foundry tools

This directory owns executable development and validation tooling with real
repository consumers. Tools may depend on the public simulation/content APIs
and browser application adapters; runtime packages must never depend on tools.

Current ownership:

- `save-benchmark/`: fixed large-save construction, encode/decode timing, and
  real Chromium storage-capacity measurement.
- `runtime-benchmark/`: production-build Chromium frame, input, long-task,
  memory, autosave, and large-world integrity measurement.
- `visual-qa/`: deterministic visual scenarios, production-build capture,
  anonymized A/B pairing, score templates, and blind-test reports.
- `asset-pipeline/`: deterministic candidate export, normalization, manifests,
  and contact sheets for approved source masters.
- `playtest/`: public-API-only task-fixture generation, canonical save
  manifests, behavior probes, and checked-in hash validation. It must not own
  participant data, consent, recordings, uploads, or gameplay rules.

Do not place gameplay rules, runtime assets, release secrets, or unowned helper
scripts here.

Future reviewed Blender authoring scripts may live under `tools/blender/` only
after the V5 asset-production plan is approved. They must be deterministic,
parameterized, scoped to repository-owned output paths and visually validated;
the installed full Blender MCP is not a sandbox and must not be treated as a
security boundary.

Historical one-off visual scripts do not remain in active `tools/` merely for
traceability. After a recovery manifest exists, preserve the final reusable
logic or archive the decision-bearing source outside active TypeScript
workspaces; delete reproducible revisions only in an approved migration batch.
