# Material symbols completion V1 builder

This directory exclusively owns deterministic installation of the approved
material item, port/status, and catalog/action/technology SVG source families
into `assets/generated/symbols/material-symbols-completion-v1/`.

Run from the repository root:

```bash
node tools/asset-pipeline/completion-sprint/material-symbols-completion-v1/build-material-symbols-completion-v1.mjs
```

The builder does not modify package files, shared manifests, atlases, or
application code. The target stays `runtimeApproved: false` until coordinator
integration and real-runtime visual QA are complete.
