# Sprite Authoring V1

This directory owns the deterministic compiler from an approved sprite source
set to a reviewable generated atlas bundle. Its public contract is defined by
the implementation here and the stable files under `assets/manifests/`.
Internal production notes are intentionally not distributed with the public
repository.

The compiler is intentionally style-neutral. It must not import rejected visual
pixels, infer absent states, rotate directional art, or promote a candidate into
Runtime. Source sets remain under `assets/source/sprites/`; generated candidate
bundles remain under `assets/generated/atlases/` until a separate promotion
gate updates `assets/manifests/`.

V1 is delivered in independently verifiable layers:

1. manifest model, strict validation and source-path isolation;
2. deterministic `@4x → @1x/@2x` rasterization and alpha cleanup, with strict
   sRGB PNG decoding and isolated Chromium SVG rendering;
3. no-rotation atlas packing with clamp/wrap extrusion;
4. packed-atlas contact sheets and state/direction coverage reports;
5. rollback-safe staging, verification and installation.

Every layer fails closed. A successful build is evidence of deterministic
production only; it is not visual, Runtime or commercial approval.
