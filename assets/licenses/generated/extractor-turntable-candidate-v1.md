# Extractor turntable candidate v1 provenance

- Created: 2026-07-30
- Tool path: Codex built-in `image_gen`
- Authoring role: AI-generated original Fluxloom source revision
- Identity reference:
  `assets/source/machines/extractor-turntable-v0/extractor-turntable-chroma.png`
- Reference role: revise an original Fluxloom candidate after independent QA
- External game assets used: none
- Source SHA-256:
  `dee068bec592aa6314aeea67dc59c0647491de0211fd2afed1c073db50d908e1`
- Runtime status: unapproved source candidate; not loaded by the game
- Permitted use: Fluxloom concept development and derivative production assets
- Modification: source pixels copied from the generated-image output without
  repainting; deterministic export later calibrated scale, anchors, and
  chroma-edge color reconstruction without changing the source image

## Prompt

```text
Revise this Fluxloom extractor turntable into a cleaner production-source v1 while preserving the same core machine identity: twin structural uprights, central extraction drum, dark blued-steel body, restrained aged brass, limited copper tubing, heavy natural-industrial base. Output exactly four isolated views in a clean 2x2 grid and make the FUNCTIONAL OUTPUT THROAT unmistakable and correctly oriented: top-left NORTH view has one large conveyor throat projecting upward; top-right EAST view projects right; bottom-left SOUTH view projects downward and remains fully visible; bottom-right WEST view projects left. Remove or redesign any opposite-facing protrusion that competes with the output. Reduce decorative pipes, rivets, gold edge lines, small panels and high-frequency detail by about 35 percent, using larger calmer material zones so the functional silhouette survives at 36 logical pixels. Keep all four bodies within the same compact single-cell footprint, identical scale, identical ground contact, identical center/pivot, generous padding, no crop. Use one consistent orthographic three-quarter top-down camera. Keep WORLD lighting fixed from upper-left with cool fill while the machine rotates: do not mirror or rotate highlights with the machine; contact-side shading must demonstrate the fixed light. Perfectly flat exact solid #ff00ff background with hard uniform RGB and no gradient, glow, reflected magenta, floor, cast shadow beyond the object, labels, letters, arrows, numbers, logos, UI, terrain, grid, props, smoke, people, watermark or extra objects. Do not use #ff00ff in the machine. Crisp clean non-magenta edges designed for deterministic chroma removal, with no pink fringe.
```
