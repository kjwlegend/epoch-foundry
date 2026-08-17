export const NEUTRAL_R8_FROZEN_PNG_SHA256 = {
  "logical/world.surface.neutral-loam.bed.r8@1x.png":
    "0509d311836f39921d26d497f357ec2fe6786ce2f26dfe7891db6d58edf53122",
  "logical/world.surface.neutral-loam.microtiles.r8.sheet@1x.png":
    "e1adf11d443b0bd8b85af6788247dd561b06866209c232e6efd944b559b169d1",
  "masters/world.surface.neutral-loam.bed.r8.master@4x.png":
    "b951836aeee7217d69153ad7ef38d98ceb2accb484de4b6ca3560c1cf2e75e96",
  "masters/world.surface.neutral-loam.microtiles.r8.master-sheet@4x.png":
    "5a701ccde76f708ab0fb52346d01344def735153aeda79d2304be55870688da3",
  "qa/mosaics/seed-4c4f414d--far-x-100000-y100000--64x64-composite@1x.png":
    "27bdb12a21520612450ab8c6df81e088de48701a76981f2cdbb16e910421fe72",
  "qa/mosaics/seed-4c4f414d--negative-x-211-y-307--64x64-composite@1x.png":
    "fa0b6c393557d86e429f56cc53b0d70eb4232262b14c4c78dc68044ec0f6f600",
  "qa/mosaics/seed-4c4f414d--origin-x0-y0--64x64-composite@1x.png":
    "dd060784aef2e2284cb5458bae0d0e93240a7b09c175b42abd722e85df74087a",
  "qa/mosaics/seed-534f494c--far-x-100000-y100000--64x64-composite@1x.png":
    "1066c06c0d28aef61bde378903b61f9738ae6037d605e3dcaaf771b344100272",
  "qa/mosaics/seed-534f494c--negative-x-211-y-307--64x64-composite@1x.png":
    "69c154d93a6c197454c296653216caea38ecbee7ab38fa89fcb83d5870273cea",
  "qa/mosaics/seed-534f494c--origin-x0-y0--64x64-composite@1x.png":
    "01f71cbc03581a2fbaf84d22fe8f4892caf9014fe744dea673d1b966a7657153",
  "qa/overlap/seed-4c4f414d--negative-adjacent-overlap-a-b-diff@1x.png":
    "5581e3d155d4bdce56aebd731aded827fcab24cf0c5711772ca8b1e1b89be964",
  "qa/overlap/seed-534f494c--negative-adjacent-overlap-a-b-diff@1x.png":
    "295eeed56c998c65ccb384d863630966b923b8475066aa8c8c13ced81aa4a26b",
  "qa/world.surface.neutral-loam.bed.r8.3x3@1x.png":
    "9f84ffc94304784d20ba207b02ba1a48b66c66c87ae28ee1a5a07f49e683c2c3",
  "qa/world.surface.neutral-loam.case-frequency.two-seed-three-window@4px-per-cell.png":
    "823a45a8ccc5492be78329703019268cfdc13dd5331769d9d13d91b1641f4c3a",
  "qa/world.surface.neutral-loam.composite.seed-4c4f414d.origin.edge.16x16@1x.png":
    "552a582e38baea476bba72fb5389e5b34e557a96fe4ef6f36a123e0eafec9c70",
  "qa/world.surface.neutral-loam.composite.seed-4c4f414d.origin.grayscale.64x64@1x.png":
    "85a6b7078f438779baadb06f18493411f6d0e59d86836cba475b6606618b65b3",
  "qa/world.surface.neutral-loam.material-identity@1x.png":
    "64029790ed16a03bf5ecf7210f5607830ca53173a7d8cf6240bf66611edd1d63",
  "qa/world.surface.neutral-loam.microtile-only.seed-4c4f414d.16x16@1x.png":
    "00c6f2158369906ecbc456b357ea8314f50cb8f760c1691768337ccf50809854"
} as const;

export const NEUTRAL_R8_FROZEN_CASE_MAP_SHA256 = [
  {
    id: "seed-4c4f414d--origin-x0-y0",
    sha256: "4765fc1cddab779a4f837a6b0c97f0ab89e0d95b473b27a4658578207ba7578b"
  },
  {
    id: "seed-4c4f414d--negative-x-211-y-307",
    sha256: "a345e93cb714bc0f2786b67a798c37e0987cf216c0a53e7981361aa39874faa5"
  },
  {
    id: "seed-4c4f414d--far-x-100000-y100000",
    sha256: "d0f1556aa87a1ab6d50c551b9098ea6e69a24c02a25347948a0d17ed811c9ce2"
  },
  {
    id: "seed-534f494c--origin-x0-y0",
    sha256: "356c23c191e73d657d4b32d801a048bc954099e05757ef3933cbaf509a757c99"
  },
  {
    id: "seed-534f494c--negative-x-211-y-307",
    sha256: "78e946946f7ef7017f6486c54b5ee6e7676dca194ab3777fb78e2271c98b60ff"
  },
  {
    id: "seed-534f494c--far-x-100000-y100000",
    sha256: "3607a82f72f34bd46e21364c003621b048ee78b245a00c5ee782ae3fe51b2050"
  }
] as const;

export function assertNeutralR8FrozenImageHashes(
  actual: Readonly<Record<string, string>>
): void {
  for (const [relative, expected] of Object.entries(NEUTRAL_R8_FROZEN_PNG_SHA256)) {
    if (actual[relative] !== expected) {
      throw new Error(
        `Neutral R8 PNG oracle drift for ${relative}: expected ${expected}, received ${actual[relative] ?? "missing"}`
      );
    }
  }
}

export function assertNeutralR8FrozenCaseMaps(
  actual: readonly { readonly id?: string; readonly caseMapSha256: string }[]
): void {
  for (const expected of NEUTRAL_R8_FROZEN_CASE_MAP_SHA256) {
    const matching = actual.find((entry) => entry.id === expected.id);
    if (matching?.caseMapSha256 !== expected.sha256) {
      throw new Error(
        `Neutral R8 case-map oracle drift for ${expected.id}: expected ${expected.sha256}, received ${matching?.caseMapSha256 ?? "missing"}`
      );
    }
  }
}
