export const NEUTRAL_R9_FROZEN_PNG_SHA256 = {
  "logical/world.surface.neutral-loam.bed.r9@1x.png":
    "858c57479878677bfb7237159f758a9b86015dcf5e0370d4a6d6b7717e0c9621",
  "logical/world.surface.neutral-loam.microtiles.r9.sheet@1x.png":
    "0c39ed729c574e03b71c00e33caad430b9616538d55137ba1f89f4f762dcb7aa",
  "masters/world.surface.neutral-loam.bed.r9.master@4x.png":
    "d0f9f45313385566ea99c3b95b7884479e9e606b013468b78b63eacc461450ea",
  "masters/world.surface.neutral-loam.microtiles.r9.master-sheet@4x.png":
    "12029ad61319cef7c1064bee20e03039ef2e6461be1d92c051e417882aa458b2",
  "qa/mosaics/seed-4c4f414d--far-x-100000-y100000--64x64-composite@1x.png":
    "9929243c0e66cb940bba5905f7ab6f1b78f680ebfa58f7a2970449c4e35235af",
  "qa/mosaics/seed-4c4f414d--negative-x-211-y-307--64x64-composite@1x.png":
    "6c555ea44d7858ec7cb29e52a3be63759b64c46d68277fb6aa53c8d97d884974",
  "qa/mosaics/seed-4c4f414d--origin-x0-y0--64x64-composite@1x.png":
    "3d114549b04bbceb260b6a168b53c60669ad4561da2e6fa8e093e19e08e23ca9",
  "qa/mosaics/seed-534f494c--far-x-100000-y100000--64x64-composite@1x.png":
    "7969735dfa21e2e3eee19f39408786e616a53c8a7edb431e858ecc68ae86d444",
  "qa/mosaics/seed-534f494c--negative-x-211-y-307--64x64-composite@1x.png":
    "82af0516ac60700bc4b97028fff3080d40b986a384f34090c64971ed52cb8a59",
  "qa/mosaics/seed-534f494c--origin-x0-y0--64x64-composite@1x.png":
    "7cd585e986f2c4832046d513cfc26ec2b0624649d929bb6c96d97c72476bccb3",
  "qa/overlap/seed-4c4f414d--negative-adjacent-overlap-a-b-diff@1x.png":
    "f6483e06e8f4eb49c4a13ff7ca973bf2d3fab6b3b90134b53e8122dc41161198",
  "qa/overlap/seed-534f494c--negative-adjacent-overlap-a-b-diff@1x.png":
    "6561362fa4b22a5e11b16f8eb8c61c42042acdcf310a49d99ef2ee65c1b9d95f",
  "qa/processing/world.surface.neutral-loam.r9.source-frequency-signatures.png":
    "ab053f1476c22a976b1508b9d24cca5513fd9b7871a513454498e7fc965e085a",
  "qa/world.surface.neutral-loam.bed.r9.3x3@1x.png":
    "9f5e5d1a504051b8407ddb6a4bd85f2e44bdfdc0fae55bf67f751b80bfc4b22e",
  "qa/world.surface.neutral-loam.case-frequency.two-seed-three-window@4px-per-cell.png":
    "823a45a8ccc5492be78329703019268cfdc13dd5331769d9d13d91b1641f4c3a",
  "qa/world.surface.neutral-loam.composite.seed-4c4f414d.origin.edge.16x16@1x.png":
    "d0c5eefdcdbeac588a525e1636bcc154d1691e566071889820686c51a5b21f49",
  "qa/world.surface.neutral-loam.composite.seed-4c4f414d.origin.grayscale.64x64@1x.png":
    "c4de0d0c5f7ae2c27ca418063df3b245d3a6b33f90d59647890884947cfde82d",
  "qa/world.surface.neutral-loam.material-identity@1x.png":
    "9a4a39ea527a1fd59b854abab2a474accccface35e6c7a32bea7b0d1fba42a4d",
  "qa/world.surface.neutral-loam.microtile-only.seed-4c4f414d.16x16@1x.png":
    "f9a1e8bf9e1aacaf0f9c19361288727edb7fcf2d7966bca576e5c4af59e85271"
} as const;

export const NEUTRAL_R9_FROZEN_CASE_MAP_SHA256 = [
  { id: "seed-4c4f414d--origin-x0-y0", sha256: "4765fc1cddab779a4f837a6b0c97f0ab89e0d95b473b27a4658578207ba7578b" },
  { id: "seed-4c4f414d--negative-x-211-y-307", sha256: "a345e93cb714bc0f2786b67a798c37e0987cf216c0a53e7981361aa39874faa5" },
  { id: "seed-4c4f414d--far-x-100000-y100000", sha256: "d0f1556aa87a1ab6d50c551b9098ea6e69a24c02a25347948a0d17ed811c9ce2" },
  { id: "seed-534f494c--origin-x0-y0", sha256: "356c23c191e73d657d4b32d801a048bc954099e05757ef3933cbaf509a757c99" },
  { id: "seed-534f494c--negative-x-211-y-307", sha256: "78e946946f7ef7017f6486c54b5ee6e7676dca194ab3777fb78e2271c98b60ff" },
  { id: "seed-534f494c--far-x-100000-y100000", sha256: "3607a82f72f34bd46e21364c003621b048ee78b245a00c5ee782ae3fe51b2050" }
] as const;

export function assertNeutralR9FrozenImageHashes(
  actual: Readonly<Record<string, string>>
): void {
  if (Object.keys(NEUTRAL_R9_FROZEN_PNG_SHA256).length !== 19) {
    throw new Error("Neutral R9 PNG oracle must freeze all nineteen images");
  }
  for (const [relative, expected] of Object.entries(NEUTRAL_R9_FROZEN_PNG_SHA256)) {
    if (actual[relative] !== expected) {
      throw new Error(
        `Neutral R9 PNG oracle drift for ${relative}: expected ${expected}, received ${actual[relative] ?? "missing"}`
      );
    }
  }
}

export function assertNeutralR9FrozenCaseMaps(
  actual: readonly { readonly id?: string; readonly caseMapSha256: string }[]
): void {
  for (const expected of NEUTRAL_R9_FROZEN_CASE_MAP_SHA256) {
    const matching = actual.find((entry) => entry.id === expected.id);
    if (matching?.caseMapSha256 !== expected.sha256) {
      throw new Error(
        `Neutral R9 case-map oracle drift for ${expected.id}: expected ${expected.sha256}, received ${matching?.caseMapSha256 ?? "missing"}`
      );
    }
  }
}
