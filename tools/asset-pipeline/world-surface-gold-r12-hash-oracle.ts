export const GOLD_R12_FROZEN_PNG_SHA256: Readonly<Record<string, string>> = {
  "logical/world.surface.gold-gravel.bed.r12@1x.png": "295b0417cd0cc21d45c1209de84c97f2a2ac74daf2266eabb9065fe4115702f2",
  "logical/world.surface.gold-gravel.microtiles.r12.sheet@1x.png": "58b475dc795ad417effb08109411f5e12e3a1d4e71075f01a84fa819cf04df6a",
  "masters/world.surface.gold-gravel.bed.r12.master@4x.png": "38cafbb798530b2dc1aa12c7704a57a54c4e329871d8d6df8ae3ba130fc97d1e",
  "masters/world.surface.gold-gravel.microtiles.r12.master-sheet@4x.png": "343cf1a464b0725075b96edc2d0fdbc2f2ab1e684347970225bf08469058e3b1",
  "masters/world.surface.gold-gravel.scatter-stamps.r12.sheet@1x.png": "afee2cc9aaad749e98b389c137097a63fe2aaf961f6ec801f7cbc406db9242c6",
  "qa/mosaics/seed-474f4c44--far-x-100000-y100000--64x64-composite@1x.png": "f703eb35b7aa97536155c4d38d0ac5703291a01cadc68fa67f97d22fb607b826",
  "qa/mosaics/seed-474f4c44--negative-x-211-y-307--64x64-composite@1x.png": "f729e15871065bb37c3b2acef379d04f74d2d5a04d89e547aa3e5e8b0454b209",
  "qa/mosaics/seed-474f4c44--origin-x0-y0--64x64-composite@1x.png": "3b0c46d5ca313d40a06a2b64e67140518edcbff6d87dd4e2cda684bc49603a0d",
  "qa/mosaics/seed-52494654--far-x-100000-y100000--64x64-composite@1x.png": "856308a449d694555fa85ac5be2a1e219ab626c1e0e3eba676177c8a7c5dc332",
  "qa/mosaics/seed-52494654--negative-x-211-y-307--64x64-composite@1x.png": "0a8e0e118d1af28a152d284b7d18a9eb2e05057969f335208d8730942a5f91a7",
  "qa/mosaics/seed-52494654--origin-x0-y0--64x64-composite@1x.png": "aca2f0002c1a7ce15698aaee2838285581fe2df33cac8ae44041fb3151067dce",
  "qa/overlap/seed-474f4c44--negative-adjacent-overlap-a-b-diff@1x.png": "3061964784e0afaf309f30064e361fcef3eeabf5d396c9db70fe5377bbf94c92",
  "qa/overlap/seed-52494654--negative-adjacent-overlap-a-b-diff@1x.png": "afc2ea399c01c423c151ebf9736ffeb2f446d8e0a96d7d5de9cd1dd668c3e0d9",
  "qa/world.surface.gold-gravel.bed.r12.3x3@1x.png": "2ba50908807e0fb753807a28d9d1f46487f6d89a9f096e9926df3791db4aa4af",
  "qa/world.surface.gold-gravel.case-frequency.two-seed-three-window@4px-per-cell.png": "d9405539217c1db78b950aacd7e13590c4b32e266fdb30fbbb95d2a7e95cb92e",
  "qa/world.surface.gold-gravel.composite.seed-474f4c44.origin.edge.16x16@1x.png": "28d1319149c36e866d87e00a3756d11f8a7154221f84a4e67791b96b83acc367",
  "qa/world.surface.gold-gravel.composite.seed-474f4c44.origin.grayscale.64x64@1x.png": "0f3d15cbf241e8c41615d624081e4d5c44248b4c5c63bfde7df982af787ae747",
  "qa/world.surface.gold-gravel.material-identity@1x.png": "39027df47070fe96c57b64f31e59fc810b959a17c6735666dfc1bef7c1bdcf99",
  "qa/world.surface.gold-gravel.microtile-only.seed-474f4c44.16x16@1x.png": "7ec9167d424507fa671310b83bc0f821857458a373f005babb01853484d14bc8",
  "qa/world.surface.gold-gravel.scatter-only.seed-474f4c44.16x16@1x.png": "bcebf01bcb81302b07ecf2b7bdf6660161c3aa39a34a5e6c2a169d4e938b7839",
  "qa/world.surface.gold-gravel.six-window.color-grayscale-contact@1x.png": "826980a14d97617903a0038b9419c60300644f4c98c148bb24fa1443a1dce9d9"
};

export const GOLD_R12_FROZEN_CASE_MAP_SHA256 = [
  "430d430f4536b26d942bae5e1dbe9e9379acc5e75757c00bae1bb1a95be6b7b9",
  "7e009679694e91a78ce2c8d57ed00f93d2883b14c85e157521993f0ddbb48b00",
  "4e0ccd72f7a43bb3791d3f1e8594f859f20e8a1999f3b7ea8c63df6af853d7ee",
  "1ea69d3e91f1a98a1835e2c27b84e1cb0ed3682b1725e9334844094e88ee1890",
  "4687c34344bcf27fb11b4fca2295209185000a8150ef2e8b2d33d021201655fb",
  "1683d0d3407e1134064761fb077615fc826cb2c1b5802e80cccc8424bbda101b"
] as const;

export function assertGoldR12FrozenImageHashes(actual: Readonly<Record<string, string>>): void {
  assertExactMap("Gold R12 PNG oracle", GOLD_R12_FROZEN_PNG_SHA256, actual);
}

export function assertGoldR12FrozenCaseMaps(
  frequency: readonly { readonly caseMapSha256: string }[]
): void {
  const actual = Object.fromEntries(frequency.map((entry, index) => [String(index), entry.caseMapSha256]));
  const expected = Object.fromEntries(
    GOLD_R12_FROZEN_CASE_MAP_SHA256.map((digest, index) => [String(index), digest])
  );
  assertExactMap("Gold R12 case-map oracle", expected, actual);
}

function assertExactMap(
  label: string,
  expected: Readonly<Record<string, string>>,
  actual: Readonly<Record<string, string>>
): void {
  const expectedKeys = Object.keys(expected).sort();
  const actualKeys = Object.keys(actual).sort();
  if (JSON.stringify(expectedKeys) !== JSON.stringify(actualKeys)) {
    throw new Error(`${label} drift: expected ${expectedKeys.length} keys, received ${actualKeys.length}`);
  }
  for (const key of expectedKeys) {
    if (expected[key] !== actual[key]) throw new Error(`${label} drift at ${key}`);
  }
}
