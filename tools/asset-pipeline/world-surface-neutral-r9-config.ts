export const NEUTRAL_R9 = {
  candidateId: "world.surface.neutral-loam.r9-corner-family",
  materialId: "world.surface.neutral-loam",
  materialSeed: 0x4e523931,
  microtileWeight: 0.52,
  evidenceSeeds: [0x4c4f414d, 0x534f494c] as const,
  correlationLimitExclusive: 0.24
} as const;

export const NEUTRAL_R9_INPUTS = [
  {
    id: "aggregate",
    relative: "authoring-inputs/world.surface.neutral-loam.r9.input.aggregate.png",
    sha256: "c41c35bb49c8d7a48f860d12937d24a38633d0c45ef4b54a8f42f475bb04f195"
  },
  {
    id: "compacted-facet",
    relative: "authoring-inputs/world.surface.neutral-loam.r9.input.compacted-facet.png",
    sha256: "e6549205c3af0acaced2928f7d43ba21a829fb3aa08435fea86ad4cbc03b94bd"
  },
  {
    id: "fine-particle",
    relative: "authoring-inputs/world.surface.neutral-loam.r9.input.fine-particle.png",
    sha256: "eeaad5c8ac7c5774dd37b3a0a1e0e62d9560076d7fa80bbdc5d36af475345b86"
  }
] as const;
