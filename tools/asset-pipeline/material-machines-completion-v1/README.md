# Material machines completion V1 atlas tool

This package-local tool reads exactly 25 approved source-completion frames from the Basic/Research, Specialist Extractor, and Converter/Splitter source families. It produces one loadable but inactive staging atlas at `assets/generated/atlases/material-machines-completion-v1/`.

It performs these mandatory normalizations before packing:

- rewrites every atlas texture as explicit-sRGB straight-alpha PNG;
- retains each source frame ID while providing a canonical `building.*` frame key;
- trims only for packing and preserves the 56×56 source size and center anchor;
- forbids rotation and emits 2px/4px extrusion at 1x/2x;
- records all non-idle states as programmatic overlays;
- records legacy candidate conflicts without activating replacement.

Run from the repository root:

```bash
npx tsx tools/asset-pipeline/material-machines-completion-v1/build.ts
```

The output is staging-only and remains `runtimeApproved: false`.
