export const UI_SHELL_AB_DETERMINISM_POLICY = {
  schemaVersion: 1,
  rawPngsUnmodified: true,
  defaultComparison: "raw-sha256-exact",
  candidateAtlasAndWorldComparison: "raw-sha256-exact",
  exceptions: [
    {
      mode: "baseline",
      filename: "1920x1080--catalog--desktop-zoom-100.png",
      comparison: "bounded-raster-equivalence",
      maxDiffPixels: 16,
      maxChannelDelta: 2,
      observedDiagnosticDiffPixels: 7,
      observedDiagnosticMaxChannelDelta: 2,
      allowedBounds: {
        minX: 634,
        maxX: 635,
        minY: 990,
        maxY: 1049
      },
      reason:
        "A preflight repeat exposed a seven-pixel, two-LSB Chromium/Skia variation on the shared CSS tool-dock boundary. This exception does not cover the candidate atlas surface or the map."
    }
  ]
} as const;

export type UiShellAbDeterminismException =
  (typeof UI_SHELL_AB_DETERMINISM_POLICY.exceptions)[number];
