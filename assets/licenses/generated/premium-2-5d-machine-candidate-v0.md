# Premium 2.5D machine candidate v0 provenance

- Created: 2026-07-30
- Tool path: Codex built-in `image_gen`
- Authoring role: AI-generated original Fluxloom concept under user direction
- Source reference:
  `docs/art/export/UI-01 — Natural Industrial Workshop.png`
- Reference role: mood, palette and material direction only
- External game assets used: none
- Runtime status: unapproved candidate; loaded only by the dedicated visual-QA
  and runtime-benchmark modes, never by the ordinary game entry
- Permitted use: Fluxloom concept development and derivative production assets
- Modification: flat `#ff00ff` chroma key removed locally with the installed
  image-generation helper; no manual repaint

## Prompt

```text
Use case: stylized-concept
Asset type: original 2.5D browser factory-game machine sprite master sheet
Input images: Image 1 is a mood and material reference only; do not copy its exact machine silhouettes, UI, layout, or scene.
Primary request: create four original Fluxloom machine assets in a clean 2x2 atlas: a single-cell transport rail tile pointing right, a compact universal resource extractor, a compact material converter with a clearly recessed input on the left and a clearly projected output on the right, and a larger research core with five distinct material intake slots.
Style/medium: polished pre-rendered 3D game sprites for a high-end 2.5D automation game; natural industrial design; dark blued steel shells, aged brass fasteners, restrained ceramic insulators, small material-memory channels; crisp functional silhouettes; physically believable layered metal without photoreal noise.
Composition/framing: consistent orthographic three-quarter top-down camera, same light direction and scale; exactly one isolated machine centered in each quadrant with generous even padding; no overlap; no connecting environment.
Lighting/mood: controlled warm workshop key light from upper left, cool fill, strong readable contact-side modeling on the object itself, no cast shadow outside the object.
Scene/backdrop: perfectly flat solid #ff00ff chroma-key background for local background removal; one uniform color with no gradient, texture, reflection, floor plane, vignette, or lighting variation.
Constraints: original clean-room designs; ports and direction readable at small size; transport rail and converter orient left-to-right; no text, labels, numbers, logos, trademarks, watermark, UI panels, terrain, grid, loose props, smoke, people, robots, spaceships, or planetary imagery; do not use #ff00ff anywhere in the machines; crisp edges suitable for chroma removal.
```
