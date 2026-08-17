# Internal license record — world-surface transition masks v1

- License ID: `license.internal-world-surface-transition-masks-v1`
- Owner: Fluxloom project owner
- Authoring operator: OpenAI Codex under project-owner direction
- Created: 2026-08-01
- Permitted use: Fluxloom source, builds, tests, marketing, modification, and
  distribution under the project's chosen release terms
- Third-party asset obligations: none
- Runtime approval: false

These grayscale masks, the companion `world.surface.edge-warp.field-a/b`
sources, and their generators are original project work. No
shapez source, sprite, terrain atlas, screenshot, UI, level text, branding, or
other expressive asset was copied, traced, embedded, or redistributed.
Marching squares is used only as a generic algorithmic topology convention.
The edge-warp sources use only locally selected integer-frequency analytic
Fourier modes and include no external texture input.

The source-of-truth formula and export path are recorded in
`assets/source/sprites/world/world-surface-v1/masks/provenance.md`. Generated
previews remain internal QA evidence until the runtime, material-composite,
accessibility, blind-test, and performance gates explicitly set
`runtimeApproved` to true in a later reviewed manifest.

This record does not imply that the current 64 transition masks passed visual
review. Their fixed midpoint silhouette remains rejected; both mask and
edge-warp families remain `runtimeApproved: false`.
