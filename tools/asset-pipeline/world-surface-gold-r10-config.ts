export const GOLD_R10 = {
  candidateId: "world.surface.gold-gravel.r10-corner-family",
  materialId: "world.surface.gold-gravel",
  materialSeed: 0x47523130,
  microtileWeight: 0.54,
  evidenceSeeds: [0x474f4c44, 0x52494654] as const,
  correlationLimitExclusive: 0.24
} as const;

export const GOLD_R10_INPUTS = [
  {
    id: "rounded-gravel",
    relative: "authoring-inputs/world.surface.gold-gravel.r10.input.rounded-gravel.png",
    sha256: "25520c87281695e219084b8dd1d7f2b41dea8b47f1f0bea80fc921e4674c361c"
  },
  {
    id: "sparkle-trough",
    relative: "authoring-inputs/world.surface.gold-gravel.r10.input.sparkle-trough.png",
    sha256: "423db753d93d650d4425ef9890907aa04d120864ecf40bbfb02c22d5bb6901af"
  },
  {
    id: "alluvial-striation",
    relative: "authoring-inputs/world.surface.gold-gravel.r10.input.alluvial-striation.png",
    sha256: "2e33f214926c2bdc9659db209c1b7ecf6d2371ef17bb0f5e613615343babb0b0"
  }
] as const;

