# Material symbols completion V1

This directory is generated. Do not edit it by hand.

It contains 45 cleaned, self-contained, font-free SVG files and 55 independent stable-ID manifest entries: 20 item world/icon mappings, 10 port/status symbols, and 25 catalog/action/technology symbols. Item world and icon IDs intentionally share one SVG byte stream per content item while retaining separate manifest records.

Build and verify from the repository root:

```bash
node tools/asset-pipeline/completion-sprint/material-symbols-completion-v1/build-material-symbols-completion-v1.mjs
```

The builder validates source hashes, strips authoring-only metadata, rejects scripts, external references, fonts, literal colors and unsupported markup, assembles a self-contained contact sheet, runs an in-memory deterministic double build, writes through a staging directory, and verifies the installed hash ledger. `hashes.sha256` covers every generated file except the ledger itself.

Status remains `runtimeApproved: false`; application integration and real-runtime visual QA are separate coordinator gates.
