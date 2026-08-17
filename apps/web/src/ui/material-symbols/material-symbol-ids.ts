import type { ItemId } from "@fluxloom/sim";

export const MATERIAL_SYMBOL_ITEM_IDS = [
  "item.wood",
  "item.iron-ore",
  "item.copper-ore",
  "item.coal",
  "item.gold-ore",
  "item.iron-plate",
  "item.copper-coil",
  "item.wood-plank",
  "item.carbon-fuel",
  "item.gold-contact"
] as const satisfies readonly ItemId[];

const itemIdSet = new Set<string>(MATERIAL_SYMBOL_ITEM_IDS);

export function materialItemIconAssetId(
  itemId: ItemId
): `asset.${ItemId}.icon` | null {
  return itemIdSet.has(itemId)
    ? `asset.${itemId}.icon`
    : null;
}

const CATEGORY_SYMBOL_IDS = {
  "build-category.gathering": "asset.ui.category.gathering",
  "build-category.logistics": "asset.ui.category.logistics",
  "build-category.production": "asset.ui.category.production",
  "build-category.facilities": "asset.ui.category.facilities"
} as const;

const GROUP_SYMBOL_IDS = {
  "build-group.gathering.general": "asset.ui.group.gathering.general",
  "build-group.gathering.forestry": "asset.ui.group.gathering.forestry",
  "build-group.gathering.surface-mining": "asset.ui.group.gathering.surface-mining",
  "build-group.logistics.transport": "asset.ui.group.logistics.transport",
  "build-group.logistics.distribution": "asset.ui.group.logistics.distribution",
  "build-group.logistics.storage": "asset.ui.group.logistics.storage",
  "build-group.production.conversion": "asset.ui.group.production.conversion",
  "build-group.production.assembly": "asset.ui.group.production.assembly",
  "build-group.facilities.region": "asset.ui.group.facilities.region",
  "build-group.facilities.recycling": "asset.ui.group.facilities.recycling"
} as const;

const TOOL_ACTION_SYMBOL_IDS = {
  place: "asset.ui.action.place",
  rotate: "asset.ui.action.rotate",
  reclaim: "asset.ui.action.reclaim",
  zoom: "asset.ui.action.zoom",
  "return-to-core": "asset.ui.action.return-to-core"
} as const;

export type MaterialToolAction = keyof typeof TOOL_ACTION_SYMBOL_IDS;

export function materialCategorySymbolAssetId(
  categoryId: string
): string | null {
  return CATEGORY_SYMBOL_IDS[
    categoryId as keyof typeof CATEGORY_SYMBOL_IDS
  ] ?? null;
}

export function materialGroupSymbolAssetId(
  groupId: string
): string | null {
  return GROUP_SYMBOL_IDS[
    groupId as keyof typeof GROUP_SYMBOL_IDS
  ] ?? null;
}

export function materialToolActionAssetId(
  action: MaterialToolAction
): string {
  return TOOL_ACTION_SYMBOL_IDS[action];
}
