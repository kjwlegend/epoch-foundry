import {
  GOLD_R10_FROZEN_CASE_MAP_SHA256,
  assertGoldR10FrozenCaseMaps
} from "./world-surface-gold-r10-hash-oracle";

export const GOLD_R11_FROZEN_PNG_SHA256 = {
  "logical/world.surface.gold-gravel.bed.r11@1x.png":
    "457f2f6409e7603a80f30112677a51107b219caa3a98efa3c93e3851adc202b4",
  "logical/world.surface.gold-gravel.microtiles.r11.sheet@1x.png":
    "5568ae75423d84d6a600dd83b4144a22825adc9d7f844f6de344fa8dfc1ce34b",
  "masters/world.surface.gold-gravel.bed.r11.master@4x.png":
    "27a31a084afd84f3e4e0708a47768c0adcb996f120d97cdd98d6fe36dea6f87c",
  "masters/world.surface.gold-gravel.microtiles.r11.master-sheet@4x.png":
    "4e740ec76df6e282afe99c158c774c0b4de5ab32a89e7ea010910813db27fe5a",
  "qa/mosaics/seed-474f4c44--far-x-100000-y100000--64x64-composite@1x.png":
    "47c92ef374cc01c641cf0b0c54a762501c3e479770c7753524ebcabda0c4eb18",
  "qa/mosaics/seed-474f4c44--negative-x-211-y-307--64x64-composite@1x.png":
    "b2cac4d58e19705de91a061de9871dc62646b24f6ef14827b46a652bb740e485",
  "qa/mosaics/seed-474f4c44--origin-x0-y0--64x64-composite@1x.png":
    "53d85a422ca64f298019ebac6194d2d91fb686fac56ced000e5933ec50495e27",
  "qa/mosaics/seed-52494654--far-x-100000-y100000--64x64-composite@1x.png":
    "a8a6b866b6842e039ed0cd8c2d2ca0a6a70720dc4ae5d280e366e3a6236d45aa",
  "qa/mosaics/seed-52494654--negative-x-211-y-307--64x64-composite@1x.png":
    "1fe6e7132c06ed7661dc69a55359f269ec9de356011eaf5e2934c3a98f937f17",
  "qa/mosaics/seed-52494654--origin-x0-y0--64x64-composite@1x.png":
    "067b1b188662650f2311066f551459e2cc9fbda18c381219e9db33d7db496ace",
  "qa/overlap/seed-474f4c44--negative-adjacent-overlap-a-b-diff@1x.png":
    "529b78dba6da8aab73eeaf1ae37b30a89bacc7730e261272d1c594c7afc6c5ff",
  "qa/overlap/seed-52494654--negative-adjacent-overlap-a-b-diff@1x.png":
    "9dba2f761b9266e1a286c4e6a5edb09cb3294d984bd89a1cdb769e82647ec79a",
  "qa/processing/world.surface.gold-gravel.r11.source-frequency-signatures.png":
    "39999bf8a01484350d42c8daa6f4aa1951518c2a5bb80423194b001c4db76a85",
  "qa/world.surface.gold-gravel.bed.r11.3x3@1x.png":
    "a607d6b27454471d148423cc0f6e6eff913bbed6263ad12d6ecd13614d2e2e16",
  "qa/world.surface.gold-gravel.case-frequency.two-seed-three-window@4px-per-cell.png":
    "d9405539217c1db78b950aacd7e13590c4b32e266fdb30fbbb95d2a7e95cb92e",
  "qa/world.surface.gold-gravel.composite.seed-474f4c44.origin.edge.16x16@1x.png":
    "51854c8d9671ff94150cb7f2e8194f7440082a8431903a6a1b249bcd8b957fc8",
  "qa/world.surface.gold-gravel.composite.seed-474f4c44.origin.grayscale.64x64@1x.png":
    "2f79f39089722a0eafdd8a66a3085e7cd232fba2d0dff1b8d98a53be2f9b6fc1",
  "qa/world.surface.gold-gravel.material-identity@1x.png":
    "4b18be20d10de58aae52ccd668024660ef67a494c70b1b01356617fc11aee144",
  "qa/world.surface.gold-gravel.microtile-only.seed-474f4c44.16x16@1x.png":
    "1d0975a0864f8aa57e735dc28a7e4f79800291f49d09cd0e9fe5f2d49d6e14e2",
  "qa/world.surface.gold-gravel.six-window.color-grayscale-contact@1x.png":
    "62cfb74e51a0f1ba21993453bfa55dd7fbfecbe7a884fe37cde59a31c0f19340"
} as const;

export const GOLD_R11_FROZEN_CASE_MAP_SHA256 = GOLD_R10_FROZEN_CASE_MAP_SHA256;

export function assertGoldR11FrozenImageHashes(
  actual: Readonly<Record<string, string>>
): void {
  if (Object.keys(GOLD_R11_FROZEN_PNG_SHA256).length !== 20) {
    throw new Error("Gold R11 PNG oracle must freeze all twenty images");
  }
  for (const [relative, expected] of Object.entries(GOLD_R11_FROZEN_PNG_SHA256)) {
    if (actual[relative] !== expected) {
      throw new Error(
        `Gold R11 PNG oracle drift for ${relative}: expected ${expected}, received ${actual[relative] ?? "missing"}`
      );
    }
  }
}

export function assertGoldR11FrozenCaseMaps(
  actual: readonly { readonly id?: string; readonly caseMapSha256: string }[]
): void {
  assertGoldR10FrozenCaseMaps(actual);
}

