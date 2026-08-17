import path from "node:path";
import type { NeutralB2FrequencyGains } from "./world-surface-neutral-b2-frequency";

const MATERIAL_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials"
);

export const neutralB2Config = {
  candidateId: "world.surface.neutral-loam.tile-b.b2",
  candidateRoot: path.join(
    MATERIAL_ROOT,
    "qa-source/b2-candidates/neutral-loam"
  ),
  tileAPath: path.join(
    MATERIAL_ROOT,
    "qa-source/revision-3-candidates/neutral-loam/masters/world.surface.neutral-loam.tile-a.revision-3.master.png"
  ),
  rawImagegenPath: path.join(
    MATERIAL_ROOT,
    "qa-source/b2-candidates/neutral-loam/source/world.surface.neutral-loam.tile-b.b2.imagegen-original.1254.png"
  ),
  seed: 42871,
  synthesis: {
    scales: 0,
    patchSize: 19,
    blendingSize: 11,
    precision: 1
  },
  frequencyGains: {
    micro: 0.9,
    meso: 0.75,
    macro: 2,
    broad: 4
  } satisfies NeutralB2FrequencyGains,
  edgeContract: {
    lockedOuterPixels: 1,
    oppositeEdges: "exact-byte-match"
  },
  blindOrder: ["tile-b", "tile-a"] as const,
  authorDecision: "pass" as const
};

export const neutralB2Paths = {
  normalizedSource: path.join(
    neutralB2Config.candidateRoot,
    "source/world.surface.neutral-loam.tile-b.b2.imagegen-source.1024.png"
  ),
  synthesizedSource: path.join(
    neutralB2Config.candidateRoot,
    "source/world.surface.neutral-loam.tile-b.b2.synthesized.1024.png"
  ),
  authoredMaster: path.join(
    neutralB2Config.candidateRoot,
    "masters/world.surface.neutral-loam.tile-b.b2.authored-synthesized.master.png"
  ),
  frequencyBalancedMaster: path.join(
    neutralB2Config.candidateRoot,
    "masters/world.surface.neutral-loam.tile-b.b2.frequency-balanced.master.png"
  ),
  paletteMatchedMaster: path.join(
    neutralB2Config.candidateRoot,
    "masters/world.surface.neutral-loam.tile-b.b2.palette-matched.master.png"
  ),
  chromaMatchedMaster: path.join(
    neutralB2Config.candidateRoot,
    "masters/world.surface.neutral-loam.tile-b.b2.chroma-matched.master.png"
  ),
  finalMaster: path.join(
    neutralB2Config.candidateRoot,
    "masters/world.surface.neutral-loam.tile-b.b2.exact-opposite-edges.master.png"
  ),
  qaRoot: path.join(neutralB2Config.candidateRoot, "qa"),
  toolHome: path.resolve(".tmp/world-surface-neutral-b2-tool-home")
};
