import type { GraySourceConfig, MaterialSourceConfig } from "./model";

const MATERIAL_ROOT = "assets/source/sprites/world/world-surface-v1/materials";
const MASK_ROOT = "assets/source/sprites/world/world-surface-v1/masks";

export const OUTPUT_DIRECTORY =
  "assets/generated/atlases/world-surface-completion-v1";

export const MATERIAL_SOURCES: readonly MaterialSourceConfig[] = [
  {
    materialId: "world.surface.neutral-loam",
    lineage: "neutral-r9",
    sourceStatus: "independent-source-only-pass",
    bedMaster: `${MATERIAL_ROOT}/qa-source/r9-candidates/neutral-loam-r9/masters/world.surface.neutral-loam.bed.r9.master@4x.png`,
    microtileMaster: `${MATERIAL_ROOT}/qa-source/r9-candidates/neutral-loam-r9/masters/world.surface.neutral-loam.microtiles.r9.master-sheet@4x.png`,
    ledger: `${MATERIAL_ROOT}/qa-source/r9-candidates/neutral-loam-r9/hashes.json`,
    microtileWeight: 0.52
  },
  {
    materialId: "world.surface.forest-rootmat",
    lineage: "forest-r7",
    sourceStatus: "independent-source-only-pass",
    bedMaster: `${MATERIAL_ROOT}/qa-source/r7-candidates/forest-rootmat/masters/world.surface.forest-rootmat.bed.r7.master@4x.png`,
    microtileMaster: `${MATERIAL_ROOT}/qa-source/r7-candidates/forest-rootmat/masters/world.surface.forest-rootmat.microtiles.r7.master-sheet@4x.png`,
    ledger: `${MATERIAL_ROOT}/qa-source/r7-candidates/forest-rootmat/hashes.json`,
    microtileWeight: 0.46
  },
  {
    materialId: "world.surface.iron-shale",
    lineage: "completion-sprint-iron-v1",
    sourceStatus: "mechanical-completion-candidate",
    bedMaster: `${MATERIAL_ROOT}/completion-sprint/iron-shale/masters/world.surface.iron-shale.bed.master@4x.png`,
    microtileMaster: `${MATERIAL_ROOT}/completion-sprint/iron-shale/masters/world.surface.iron-shale.microtiles.master-sheet@4x.png`,
    ledger: `${MATERIAL_ROOT}/completion-sprint/iron-shale/hashes.sha256`,
    microtileWeight: 0.44
  },
  {
    materialId: "world.surface.copper-clay",
    lineage: "completion-sprint-copper-v1",
    sourceStatus: "mechanical-completion-candidate",
    bedMaster: `${MATERIAL_ROOT}/completion-sprint/copper-clay/masters/world.surface.copper-clay.bed.master.png`,
    microtileMaster: `${MATERIAL_ROOT}/completion-sprint/copper-clay/masters/world.surface.copper-clay.microtiles.master.png`,
    ledger: `${MATERIAL_ROOT}/completion-sprint/copper-clay/reports/hashes.sha256`,
    microtileWeight: 0.44
  },
  {
    materialId: "world.surface.coal-silt",
    lineage: "completion-sprint-coal-v1",
    sourceStatus: "mechanical-completion-candidate",
    bedMaster: `${MATERIAL_ROOT}/completion-sprint/coal-silt/masters/world.surface.coal-silt.bed.completion-v1.master@4x.png`,
    microtileMaster: `${MATERIAL_ROOT}/completion-sprint/coal-silt/masters/world.surface.coal-silt.microtiles.completion-v1.master-sheet@4x.png`,
    ledger: `${MATERIAL_ROOT}/completion-sprint/coal-silt/hashes.sha256`,
    microtileWeight: 0.46
  },
  {
    materialId: "world.surface.gold-gravel",
    lineage: "gold-r12",
    sourceStatus: "independent-source-only-pass",
    bedMaster: `${MATERIAL_ROOT}/qa-source/r12-candidates/gold-gravel-r12/masters/world.surface.gold-gravel.bed.r12.master@4x.png`,
    microtileMaster: `${MATERIAL_ROOT}/qa-source/r12-candidates/gold-gravel-r12/masters/world.surface.gold-gravel.microtiles.r12.master-sheet@4x.png`,
    ledger: `${MATERIAL_ROOT}/qa-source/r12-candidates/gold-gravel-r12/hashes.json`,
    microtileWeight: 0.38,
    goldScatterRequiredForFullIdentity: true
  }
];

const MASK_LEDGER = `${MASK_ROOT}/hashes.sha256`;
const variants = ["a", "b", "c", "d"] as const;

export const MASK_SOURCES: readonly GraySourceConfig[] = Array.from(
  { length: 16 },
  (_, caseId) =>
    variants.map((variant) => ({
      assetId: `world.surface.transition-mask.case-${String(caseId).padStart(2, "0")}.variant-${variant}`,
      kind: "transition-mask" as const,
      master: `${MASK_ROOT}/master-frames/world.surface.transition-mask.case-${String(caseId).padStart(2, "0")}.variant-${variant}@4x.png`,
      ledger: MASK_LEDGER,
      masterSize: [224, 224] as const,
      logicalSize: [56, 56] as const,
      extrusionMode: "clamp" as const
    }))
).flat();

export const WARP_SOURCES: readonly GraySourceConfig[] = ["a", "b"].map(
  (field) => ({
    assetId: `world.surface.edge-warp.field-${field}`,
    kind: "edge-warp" as const,
    master: `${MASK_ROOT}/edge-warp/world.surface.edge-warp.field-${field}.master@4x.png`,
    ledger: `${MASK_ROOT}/edge-warp/hashes.sha256`,
    masterSize: [896, 896] as const,
    logicalSize: [224, 224] as const,
    extrusionMode: "wrap" as const
  })
);

export const ALL_GRAY_SOURCES: readonly GraySourceConfig[] = [
  ...MASK_SOURCES,
  ...WARP_SOURCES
];

export const BUILD_CONSTANTS = {
  schemaVersion: 1,
  candidateId: "asset-set.world-surface-completion-v1",
  packerVersion: "world-surface-completion-fixed-grid-v1",
  sourceScale: 4,
  materialFrameCount: 102,
  maskFrameCount: 64,
  warpFrameCount: 2,
  maxAtlasEdge: 2048,
  extrusionAt1x: 4,
  paddingAt1x: 4,
  caseBitOrder: ["NW", "NE", "SE", "SW"] as const
} as const;
