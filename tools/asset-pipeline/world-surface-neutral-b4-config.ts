import path from "node:path";

const MATERIAL_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials"
);

export const neutralB4Config = {
  candidateId: "world.surface.neutral-loam.tile-b.b4",
  candidateRoot: path.join(
    MATERIAL_ROOT,
    "qa-source/b4-candidates/neutral-loam"
  ),
  familyPaletteReferencePath: path.join(
    MATERIAL_ROOT,
    "qa-source/b2-candidates/neutral-loam/masters/world.surface.neutral-loam.tile-b.b2.chroma-matched.master.png"
  ),
  familyPaletteReferenceSha256:
    "39a5f439a9ddbebeee55d401b8253d64d41934b357f8254d73d3ce87f46f31f1",
  width: 896,
  height: 896,
  logicalSize: 224,
  authoringVersion: "neutral-b4-stationary-v1",
  bands: {
    meso: { seed: 730201, modeCount: 224, minimumFrequency: 18, maximumFrequency: 52 },
    grain: { seed: 730211, modeCount: 192, minimumFrequency: 53, maximumFrequency: 96 },
    warmChroma: { seed: 730223, modeCount: 128, minimumFrequency: 24, maximumFrequency: 76 },
    mossChroma: { seed: 730237, modeCount: 128, minimumFrequency: 28, maximumFrequency: 72 }
  },
  luminanceWeights: {
    meso: 3.25,
    grain: 1.35,
    sourceMicro: 1.1
  },
  chromaWeights: {
    warmRed: 1.25,
    warmGreen: 0.52,
    warmBlue: 0.08,
    mossRed: 0.18,
    mossGreen: 0.72,
    mossBlue: -0.24
  },
  edgeContract: {
    lockedOuterPixels: 1,
    oppositeEdges: "exact-byte-match"
  }
} as const;

export const neutralB4Paths = {
  sourceParameters: path.join(
    neutralB4Config.candidateRoot,
    "source/world.surface.neutral-loam.tile-b.b4.authoring-parameters.json"
  ),
  authoredMaster: path.join(
    neutralB4Config.candidateRoot,
    "masters/world.surface.neutral-loam.tile-b.b4.stationary-isotropic.master.png"
  ),
  finalMaster: path.join(
    neutralB4Config.candidateRoot,
    "masters/world.surface.neutral-loam.tile-b.b4.exact-opposite-edges.master.png"
  ),
  qaRoot: path.join(neutralB4Config.candidateRoot, "qa"),
  toolHome: path.resolve(".tmp/world-surface-neutral-b4-tool-home")
} as const;
