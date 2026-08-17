export const DEFAULT_WORLD_COLORS = {
  field: 0x17241e,
  terrainLow: 0x1b2a23,
  terrain: 0x213229,
  terrainHigh: 0x293b31,
  groundSoilDark: 0x302f2a,
  groundSoil: 0x4a483f,
  groundDust: 0x777064,
  surfaceZoneSettled: 0x3d413a,
  surfaceZoneWorked: 0x74604d,
  surfaceZoneHardpan: 0x697372,
  surfaceWearLow: 0x373a36,
  surfaceWearHigh: 0x8b8579,
  surfaceYardRing: 0x242b27,
  surfaceStrata: 0x9a7657,
  surfaceShelf: 0x9aa3a0,
  surfaceFault: 0x202622,
  grid: 0x53675c,
  shadow: 0x09100d,
  steelSide: 0x171e22,
  steelDark: 0x263038,
  steel: 0x59656a,
  steelLight: 0x9ba7a7,
  beltFoundation: 0x343832,
  beltSurface: 0x232925,
  beltRail: 0x777e78,
  beltWear: 0x9a7548,
  brassDark: 0x76532d,
  brassLight: 0xc6a066,
  forestryDeckAccent: 0x79a57f,
  surfaceMineDeckAccent: 0xaeb7ba,
  deepMineDeckAccent: 0x91aac2,
  resource: 0xe7b856,
  track: 0x70b7c8,
  tuner: 0xd18755,
  success: 0x7fca8f,
  danger: 0xef705c,
  route: 0x89d5dc,
  highlight: 0xf3eddd
} as const;

export const HIGH_CONTRAST_WORLD_COLORS = {
  field: 0x09110d,
  terrainLow: 0x0d1812,
  terrain: 0x13231a,
  terrainHigh: 0x20392a,
  groundSoilDark: 0x242720,
  groundSoil: 0x56574a,
  groundDust: 0xa19a88,
  surfaceZoneSettled: 0x484d43,
  surfaceZoneWorked: 0x806c59,
  surfaceZoneHardpan: 0x7f8987,
  surfaceWearLow: 0x30352f,
  surfaceWearHigh: 0xbdb5a5,
  surfaceYardRing: 0x222b25,
  surfaceStrata: 0xc19870,
  surfaceShelf: 0xc2cdca,
  surfaceFault: 0x111713,
  grid: 0x789084,
  shadow: 0x010403,
  steelSide: 0x182329,
  steelDark: 0x34454d,
  steel: 0x7a8b91,
  steelLight: 0xd9e3df,
  beltFoundation: 0x39433d,
  beltSurface: 0x111b16,
  beltRail: 0xc7d2cb,
  beltWear: 0xf1c477,
  brassDark: 0x71461e,
  brassLight: 0xf1c477,
  forestryDeckAccent: 0xa0dca9,
  surfaceMineDeckAccent: 0xd9e3df,
  deepMineDeckAccent: 0xb7d2ec,
  resource: 0xffd263,
  track: 0x8ee7f4,
  tuner: 0xf5a06a,
  success: 0xa0efa9,
  danger: 0xff7d68,
  route: 0xaaf5ff,
  highlight: 0xfffbed
} as const satisfies Record<
  keyof typeof DEFAULT_WORLD_COLORS,
  number
>;

export type WorldColors = Readonly<
  Record<keyof typeof DEFAULT_WORLD_COLORS, number>
>;

export function worldColorsForContrast(
  moreContrast: boolean
): WorldColors {
  return moreContrast
    ? HIGH_CONTRAST_WORLD_COLORS
    : DEFAULT_WORLD_COLORS;
}

export function prefersMoreContrast(): boolean {
  return (
    typeof window !== "undefined" &&
    (window.matchMedia?.("(prefers-contrast: more)").matches ??
      false)
  );
}

export const WORLD_COLORS = worldColorsForContrast(
  prefersMoreContrast()
);
