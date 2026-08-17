# MVP Visual A/B v1 provenance and license

Status: internal `[V5提案]` candidate; not Runtime-approved or promoted.

The six fixed-direction source body/contact-shadow pairs in
`assets/source/sprites/buildings/mvp-visual-ab-v1/masters/` are deterministic
downsamples of the frozen project-original Blender identity slice:

`assets/source/machines/v5-fullscreen-identity-slice-v1/blends/v5-fullscreen-identity-slice-v1-master.blend`

The Blender geometry, materials, lighting and A/B reinforcement are
project-original. The upstream visual-reference input is AI-generated and is
recorded as non-authoritative `[V5 proposal]` provenance in the source family;
its pixels are not embedded in these runtime masters. No external geometry,
texture, HDRI, font, linked library or network service was used to author the
Blender identity assets. The deterministic reports record the frozen Blender
SHA-256, frozen pass paths, source PNG hashes, generated atlas hashes,
dimensions, anchor, pivot and build provenance.

The assets may be used, modified, packed, and distributed within Epoch Foundry
and its internal development artifacts. Do not treat `visualVariant` as a
domain-era authority: A is the fail-closed base presentation and B is a
candidate Frontier presentation that requires a later authoritative era query.
Forestry extractor and `settlement.mvp.outpost-01` are baseline-only.
