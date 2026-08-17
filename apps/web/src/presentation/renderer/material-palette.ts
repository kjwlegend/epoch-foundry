import type { ItemId, ResourceNodeId } from "@fluxloom/sim";
import {
  WORLD_COLORS,
  prefersMoreContrast
} from "./world-palette";

export interface MaterialPalette {
  readonly base: number;
  readonly light: number;
  readonly dark: number;
  readonly ground: number;
}

const DEFAULT_MATERIAL_PALETTES = {
  wood: {
    base: 0x87b96b,
    light: 0xc4d99e,
    dark: 0x3f6240,
    ground: 0x355437
  },
  iron: {
    base: 0xaeb9c3,
    light: 0xe7ece8,
    dark: 0x414c53,
    ground: 0x59656a
  },
  copper: {
    base: 0xdc8156,
    light: 0xf0a06b,
    dark: 0x713d31,
    ground: 0x663b32
  },
  coal: {
    base: 0x555b69,
    light: 0x9aa2a7,
    dark: 0x171c20,
    ground: 0x30383b
  },
  gold: {
    base: 0xe8bd4f,
    light: 0xffe08a,
    dark: 0x785b27,
    ground: 0x6a5428
  },
  plank: {
    base: 0xc99b5b,
    light: 0xf0c886,
    dark: 0x74502e,
    ground: 0x60472f
  },
  neutral: {
    base: WORLD_COLORS.track,
    light: WORLD_COLORS.highlight,
    dark: WORLD_COLORS.shadow,
    ground: WORLD_COLORS.terrainHigh
  }
} as const satisfies Record<string, MaterialPalette>;

const HIGH_CONTRAST_MATERIAL_PALETTES = {
  wood: {
    base: 0x9bd47d,
    light: 0xe5f4bf,
    dark: 0x263e29,
    ground: 0x27482e
  },
  iron: {
    base: 0xcad5df,
    light: 0xffffff,
    dark: 0x263138,
    ground: 0x485a61
  },
  copper: {
    base: 0xff9065,
    light: 0xffc09a,
    dark: 0x54261c,
    ground: 0x582c24
  },
  coal: {
    base: 0x6e7a8c,
    light: 0xd4dce0,
    dark: 0x090d10,
    ground: 0x242c31
  },
  gold: {
    base: 0xffd45c,
    light: 0xffffb0,
    dark: 0x58400e,
    ground: 0x5a4514
  },
  plank: {
    base: 0xe2ae66,
    light: 0xffdc9b,
    dark: 0x553715,
    ground: 0x503919
  },
  neutral: {
    base: WORLD_COLORS.track,
    light: WORLD_COLORS.highlight,
    dark: WORLD_COLORS.shadow,
    ground: WORLD_COLORS.terrainHigh
  }
} as const satisfies Record<string, MaterialPalette>;

const MATERIAL_PALETTES = prefersMoreContrast()
  ? HIGH_CONTRAST_MATERIAL_PALETTES
  : DEFAULT_MATERIAL_PALETTES;

export function materialPaletteForItem(
  itemId: ItemId
): MaterialPalette {
  if (itemId === "item.wood") return MATERIAL_PALETTES.wood;
  if (itemId === "item.iron-ore") return MATERIAL_PALETTES.iron;
  if (itemId === "item.copper-ore") return MATERIAL_PALETTES.copper;
  if (itemId === "item.coal") return MATERIAL_PALETTES.coal;
  if (itemId === "item.gold-ore") return MATERIAL_PALETTES.gold;
  if (itemId === "item.wood-plank") return MATERIAL_PALETTES.plank;
  return MATERIAL_PALETTES.neutral;
}

export function materialPaletteForResource(
  resourceNodeId: ResourceNodeId
): MaterialPalette {
  if (resourceNodeId === "resource-node.forest") {
    return MATERIAL_PALETTES.wood;
  }
  if (resourceNodeId === "resource-node.iron-surface") {
    return MATERIAL_PALETTES.iron;
  }
  if (resourceNodeId === "resource-node.copper-vein") {
    return MATERIAL_PALETTES.copper;
  }
  if (resourceNodeId === "resource-node.coal-layer") {
    return MATERIAL_PALETTES.coal;
  }
  if (resourceNodeId === "resource-node.gold-surface") {
    return MATERIAL_PALETTES.gold;
  }
  return MATERIAL_PALETTES.neutral;
}
