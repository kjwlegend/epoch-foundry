# Living workshop style-frame tool

This folder owns the deterministic, vector-only R1 style-frame generator for
Fluxloom's proposed “living material workshop” visual system.

It may write only ignored visual-QA evidence. It does not publish Runtime
assets, mutate gameplay, consume upstream images, or grant production approval.

Run from the repository root:

```bash
npx tsx tools/asset-pipeline/living-workshop-style-frame/build.ts
```

The fixed output is
`artifacts/visual-qa/r-living-workshop-style-frame-20260803/`.
