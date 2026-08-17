export const FOREST_R7_FROZEN_PNG_SHA256 = {
  "masters/world.surface.forest-rootmat.bed.r7.master@4x.png":
    "479aae3c85c2825f426d8538d6ae9ea2bce5d9a668a4a83d03a915de47d46011",
  "masters/world.surface.forest-rootmat.microtiles.r7.master-sheet@4x.png":
    "af12bd43951b983e835aa083260290ce1335f812b68c9a6a8bedc75655e5bd51",
  "logical/world.surface.forest-rootmat.bed.r7@1x.png":
    "fe0574f5354aba612d5cac0839a6bfef3dd5af2604730c0764c3dfc474aea940",
  "logical/world.surface.forest-rootmat.microtiles.r7.sheet@1x.png":
    "e8dbcdbaf64c0e63afb6884e80b4b6bd60e5200307e7fadc782e115c4c1a3d89",
  "qa/mosaics/seed-4f524553--origin-x0-y0--64x64-composite@1x.png":
    "5cb7b7e553b51288c9d046266ae8d156be54970b15ebc85c277d869f9500a906",
  "qa/mosaics/seed-4f524553--negative-x-173-y-257--64x64-composite@1x.png":
    "5f4a752479c3195a3a42337828ab322f7a0c254faf8d6c40c0928e903a8cd305",
  "qa/mosaics/seed-4f524553--far-x100000-y-100000--64x64-composite@1x.png":
    "09b515f6ad26d27c61356a3967e06dc98a9c7f3c096cc2d26884b6839b63a6dc",
  "qa/mosaics/seed-524f4f54--origin-x0-y0--64x64-composite@1x.png":
    "48f6fa1007a41db03acd706d6fb7df2643663e7a3cdd3b78ca559ea88fb1869d",
  "qa/mosaics/seed-524f4f54--negative-x-173-y-257--64x64-composite@1x.png":
    "eb1299557db96a41a250b6796b7933b41e96c171867d322f4e13d974cdd4d261",
  "qa/mosaics/seed-524f4f54--far-x100000-y-100000--64x64-composite@1x.png":
    "4c459ff626dfc5a29dfb3f4d3c4af1faee695dc32b02c4420043ebcf6691db3e"
} as const;

export const FOREST_R7_FROZEN_CASE_MAP_SHA256 = [
  {
    seed: 0x4f524553,
    originCellX: 0,
    originCellY: 0,
    sha256: "713c411e0e96bb7fa501cd75f26af852b6ba8859de4757a308e4e52d01734924"
  },
  {
    seed: 0x4f524553,
    originCellX: -173,
    originCellY: -257,
    sha256: "0ad718c1fe44cfc9f8e4865211d7b063dc77adf5b9e31b39b0011d6b34508713"
  },
  {
    seed: 0x4f524553,
    originCellX: 100_000,
    originCellY: -100_000,
    sha256: "eee335ea55e998b23f2b7c67b9e10e857cee93429d1dba20545089d429d24160"
  },
  {
    seed: 0x524f4f54,
    originCellX: 0,
    originCellY: 0,
    sha256: "f2db1e9d8e45744f00fb89f61b5c7916da8782b4ff553c7c235dbd7c2169c612"
  },
  {
    seed: 0x524f4f54,
    originCellX: -173,
    originCellY: -257,
    sha256: "61e0c52a0a22d2a5fa04b8fc9099f8dfb5fb38084f2f1dcb361d8dd4b5570e75"
  },
  {
    seed: 0x524f4f54,
    originCellX: 100_000,
    originCellY: -100_000,
    sha256: "236b10034f25ff3b49f0aab68cccb01c8650276c36de07293713b2190f4b87b5"
  }
] as const;

export const NEUTRAL_R7_FROZEN_MASTER_PNG_SHA256 = {
  "masters/world.surface.neutral-loam.bed.r7.master@4x.png":
    "e9dd2dd96bc47b146eef34f23e05b03568fa75e1c7b3f292bf89a7dda94b5ad5",
  "masters/world.surface.neutral-loam.microtiles.r7.master-sheet@4x.png":
    "de96dd844d0621521970c715b24745dd50a8ef02adf390f2433487fa316012fd"
} as const;

export function assertForestR7FrozenImageHashes(actual: Readonly<Record<string, string>>): void {
  assertFrozenHashes("Forest R7 PNG", actual, FOREST_R7_FROZEN_PNG_SHA256);
}

export function assertNeutralR7FrozenMasterHashes(actual: Readonly<Record<string, string>>): void {
  assertFrozenHashes("Neutral R7 master PNG", actual, NEUTRAL_R7_FROZEN_MASTER_PNG_SHA256);
}

export function assertForestR7FrozenCaseMaps(
  actual: readonly {
    readonly seed: number;
    readonly originCellX: number;
    readonly originCellY: number;
    readonly caseMapSha256: string;
  }[]
): void {
  for (const expected of FOREST_R7_FROZEN_CASE_MAP_SHA256) {
    const matching = actual.find(
      (entry) =>
        entry.seed === expected.seed &&
        entry.originCellX === expected.originCellX &&
        entry.originCellY === expected.originCellY
    );
    if (!matching || matching.caseMapSha256 !== expected.sha256) {
      throw new Error(
        `Forest R7 case-map hash drift at seed ${expected.seed}, origin ${expected.originCellX},${expected.originCellY}: expected ${expected.sha256}, received ${matching?.caseMapSha256 ?? "missing"}`
      );
    }
  }
}

function assertFrozenHashes(
  label: string,
  actual: Readonly<Record<string, string>>,
  expected: Readonly<Record<string, string>>
): void {
  for (const [relative, expectedHash] of Object.entries(expected)) {
    const actualHash = actual[relative];
    if (actualHash !== expectedHash) {
      throw new Error(
        `${label} hash drift for ${relative}: expected ${expectedHash}, received ${actualHash ?? "missing"}`
      );
    }
  }
}
