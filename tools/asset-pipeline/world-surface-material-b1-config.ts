import path from "node:path";

export type MaterialB1Id = "neutral-loam" | "copper-clay" | "coal-silt";

export interface MaterialB1Config {
  readonly materialId: MaterialB1Id;
  readonly candidateId: string;
  readonly candidateRoot: string;
  readonly tileAPath: string;
  readonly rawImagegenPath: string;
  readonly sourcePeriodPixels: number;
  readonly finalContrastSlope: number;
  readonly identityCenterDeltaMinimum: number;
  readonly blendFrequencyCompensation: number;
  readonly broadFlattenRadius: number;
  readonly broadFlattenStrength: number;
  readonly blindOrder: readonly ["tile-a" | "tile-b", "tile-a" | "tile-b"];
  readonly visualIntent: readonly string[];
}

const MATERIAL_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials"
);
const CANDIDATE_ROOT = path.join(MATERIAL_ROOT, "qa-source/b1-candidates");

export function materialB1Config(materialId: MaterialB1Id): MaterialB1Config {
  const common = {
    materialId,
    candidateId: `world.surface.${materialId}.tile-b.b1`,
    candidateRoot: path.join(CANDIDATE_ROOT, materialId),
    tileAPath: path.join(
      MATERIAL_ROOT,
      `world.surface.${materialId}.tile-a.master.png`
    ),
    rawImagegenPath: path.join(
      CANDIDATE_ROOT,
      materialId,
      `source/world.surface.${materialId}.tile-b.b1.imagegen-original.png`
    ),
    sourcePeriodPixels: 672
  } as const;
  if (materialId === "neutral-loam") {
    return {
      ...common,
      tileAPath: path.join(
        MATERIAL_ROOT,
        "qa-source/revision-3-candidates/neutral-loam/masters/world.surface.neutral-loam.tile-a.revision-3.master.png"
      ),
      sourcePeriodPixels: 896,
      finalContrastSlope: 1,
      identityCenterDeltaMinimum: 6.5,
      blendFrequencyCompensation: 0.35,
      broadFlattenRadius: 128,
      broadFlattenStrength: 1,
      blindOrder: ["tile-b", "tile-a"],
      visualIntent: [
        "Tile-B remains the same quiet compressed neutral loam as accepted Tile-A R3, with no A/B checkerboard at logical 1x.",
        "Only stochastic micro-grain placement changes; meso-scale density, roughness, contrast, and orientation remain matched.",
        "No landmark, directional band, mound, moss island, resource point, road, grid, or rectangular low-detail blend frame is permitted."
      ]
    };
  }
  if (materialId === "copper-clay") {
    return {
      ...common,
      finalContrastSlope: 1.08,
      identityCenterDeltaMinimum: 8,
      blendFrequencyCompensation: 0,
      broadFlattenRadius: 64,
      broadFlattenStrength: 0,
      blindOrder: ["tile-b", "tile-a"],
      visualIntent: [
        "Short interrupted curved oxidation traces remain isolated rather than forming a network or circuit.",
        "Rounded blunt aggregates use a different layout from Tile-A's connected polygonal fracture field.",
        "No glow, directional light, hero boulder, road, or tiled paving read is permitted."
      ]
    };
  }
  return {
    ...common,
    finalContrastSlope: 1.09,
    identityCenterDeltaMinimum: 8,
    blendFrequencyCompensation: 0,
    broadFlattenRadius: 64,
    broadFlattenStrength: 0,
    blindOrder: ["tile-a", "tile-b"],
    visualIntent: [
      "Short pressure-lamination packets and matte powder pockets break Tile-A's broad diagonal bands.",
      "The field must not read as a conveyor bed, parallel slats, track, smoke, or pure-black void.",
      "Locally changing packet orientation preserves coal-silt identity without a global grain direction."
    ]
  };
}

export function materialB1Paths(config: MaterialB1Config): {
  readonly normalizedSource: string;
  readonly periodicSource: string;
  readonly authoredMaster: string;
  readonly paletteMatchedMaster: string;
  readonly scaleBalancedMaster: string;
  readonly broadFlattenedMaster: string;
  readonly frequencyBalancedMaster: string;
  readonly finalMaster: string;
} {
  const prefix = `world.surface.${config.materialId}.tile-b.b1`;
  return {
    normalizedSource: path.join(config.candidateRoot, `source/${prefix}.imagegen-source.1024.png`),
    periodicSource: path.join(config.candidateRoot, `source/${prefix}.periodic.1024.png`),
    authoredMaster: path.join(config.candidateRoot, `masters/${prefix}.authored-periodic.master.png`),
    paletteMatchedMaster: path.join(config.candidateRoot, `masters/${prefix}.palette-matched.master.png`),
    scaleBalancedMaster: path.join(config.candidateRoot, `masters/${prefix}.scale-balanced.master.png`),
    broadFlattenedMaster: path.join(config.candidateRoot, `masters/${prefix}.broad-flattened.master.png`),
    frequencyBalancedMaster: path.join(config.candidateRoot, `masters/${prefix}.frequency-balanced.master.png`),
    finalMaster: path.join(config.candidateRoot, `masters/${prefix}.edge-compatible.master.png`)
  };
}
