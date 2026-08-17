export const GOLD_R10_FROZEN_PNG_SHA256 = {
  "logical/world.surface.gold-gravel.bed.r10@1x.png":
    "722acfd8c826126f8a91f59bff368472d40d7985b1104c3be023a72ad3c0c5fd",
  "logical/world.surface.gold-gravel.microtiles.r10.sheet@1x.png":
    "bc2c3586d3ebe767af05ab2c7d3391e4d800352d5927eb9de6b23f95d738284a",
  "masters/world.surface.gold-gravel.bed.r10.master@4x.png":
    "c59f37d4fa5fd8839d9082f22241738599cea9433773e9701ea2b164b12a660c",
  "masters/world.surface.gold-gravel.microtiles.r10.master-sheet@4x.png":
    "b7b59037ac88bcf3ecd4f0fcd1804029fede9bf30d4c7b2c54c804f81b249119",
  "qa/mosaics/seed-474f4c44--far-x-100000-y100000--64x64-composite@1x.png":
    "c5e7a90c880d71c6abdc8ae0b28e2dcc46a6eddba71d8cae80c1de4431385757",
  "qa/mosaics/seed-474f4c44--negative-x-211-y-307--64x64-composite@1x.png":
    "0bef669432896f59accc6a45d5cae327b549ba928107288027ab616230e41347",
  "qa/mosaics/seed-474f4c44--origin-x0-y0--64x64-composite@1x.png":
    "9aa159d6dffed000bb3f429cf644ed02f7e34916c443f2d0cedcd59595b2fcde",
  "qa/mosaics/seed-52494654--far-x-100000-y100000--64x64-composite@1x.png":
    "0d346e8bbfe175d88618248e75b4d33be033dbd0cea8fe20bc7ecb33e5dc5b39",
  "qa/mosaics/seed-52494654--negative-x-211-y-307--64x64-composite@1x.png":
    "92f48392714bbaaf257ba5e4f8065453155955ea52ae9f070ca7fbf174a799c1",
  "qa/mosaics/seed-52494654--origin-x0-y0--64x64-composite@1x.png":
    "d05ee14087c284cde087d4fb458dec070374db3f0997286046717ee76fcba4b4",
  "qa/overlap/seed-474f4c44--negative-adjacent-overlap-a-b-diff@1x.png":
    "e3cb9700f1908b2f139984156d36fb25f030298322487f4eb408e7fdbd0b5c8a",
  "qa/overlap/seed-52494654--negative-adjacent-overlap-a-b-diff@1x.png":
    "9b97913d099d2c1026a784fe0e3c81e78641f1d9a34ee14a94505fa4400a5cdb",
  "qa/processing/world.surface.gold-gravel.r10.source-frequency-signatures.png":
    "39999bf8a01484350d42c8daa6f4aa1951518c2a5bb80423194b001c4db76a85",
  "qa/world.surface.gold-gravel.bed.r10.3x3@1x.png":
    "75b08625ef356ae022990cf844d9ae59c67c3fa2d5d16e8663b4ebd7cfdb11d7",
  "qa/world.surface.gold-gravel.case-frequency.two-seed-three-window@4px-per-cell.png":
    "d9405539217c1db78b950aacd7e13590c4b32e266fdb30fbbb95d2a7e95cb92e",
  "qa/world.surface.gold-gravel.composite.seed-474f4c44.origin.edge.16x16@1x.png":
    "8b9b9531bdaaa883a603333a91be11cd7f9c3be2039ed733f64892455e8acc52",
  "qa/world.surface.gold-gravel.composite.seed-474f4c44.origin.grayscale.64x64@1x.png":
    "c2af871bee28f809b0c76ebdcd3e04f4a95efcf01220b8d639684fe0cb768398",
  "qa/world.surface.gold-gravel.material-identity@1x.png":
    "417fe7be72df8495ecf53396fc505009cc457923406b92393ad4c113f5995832",
  "qa/world.surface.gold-gravel.microtile-only.seed-474f4c44.16x16@1x.png":
    "8eecd0ccb62ed2366170abb85a9f98ba6e41110f3fbcfcd84ad556a2afc55084",
  "qa/world.surface.gold-gravel.six-window.color-grayscale-contact@1x.png":
    "b3e8cdf02a387a57525869afb10082805178a8508ebe9b556af05a8264eca8e9"
} as const;

export const GOLD_R10_FROZEN_CASE_MAP_SHA256 = [
  { id: "seed-474f4c44--origin-x0-y0", sha256: "430d430f4536b26d942bae5e1dbe9e9379acc5e75757c00bae1bb1a95be6b7b9" },
  { id: "seed-474f4c44--negative-x-211-y-307", sha256: "7e009679694e91a78ce2c8d57ed00f93d2883b14c85e157521993f0ddbb48b00" },
  { id: "seed-474f4c44--far-x-100000-y100000", sha256: "4e0ccd72f7a43bb3791d3f1e8594f859f20e8a1999f3b7ea8c63df6af853d7ee" },
  { id: "seed-52494654--origin-x0-y0", sha256: "1ea69d3e91f1a98a1835e2c27b84e1cb0ed3682b1725e9334844094e88ee1890" },
  { id: "seed-52494654--negative-x-211-y-307", sha256: "4687c34344bcf27fb11b4fca2295209185000a8150ef2e8b2d33d021201655fb" },
  { id: "seed-52494654--far-x-100000-y100000", sha256: "1683d0d3407e1134064761fb077615fc826cb2c1b5802e80cccc8424bbda101b" }
] as const;

export function assertGoldR10FrozenImageHashes(
  actual: Readonly<Record<string, string>>
): void {
  if (Object.keys(GOLD_R10_FROZEN_PNG_SHA256).length !== 20) {
    throw new Error("Gold R10 PNG oracle must freeze all twenty images");
  }
  for (const [relative, expected] of Object.entries(GOLD_R10_FROZEN_PNG_SHA256)) {
    if (actual[relative] !== expected) {
      throw new Error(
        `Gold R10 PNG oracle drift for ${relative}: expected ${expected}, received ${actual[relative] ?? "missing"}`
      );
    }
  }
}

export function assertGoldR10FrozenCaseMaps(
  actual: readonly { readonly id?: string; readonly caseMapSha256: string }[]
): void {
  for (const expected of GOLD_R10_FROZEN_CASE_MAP_SHA256) {
    const matching = actual.find((entry) => entry.id === expected.id);
    if (matching?.caseMapSha256 !== expected.sha256) {
      throw new Error(
        `Gold R10 case-map oracle drift for ${expected.id}: expected ${expected.sha256}, received ${matching?.caseMapSha256 ?? "missing"}`
      );
    }
  }
}
