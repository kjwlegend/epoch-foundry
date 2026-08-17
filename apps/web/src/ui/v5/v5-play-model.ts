import {
  CONTENT_CATALOG,
  FIVE_RESOURCE_ITEMS,
  FRONTIER_ITEM_IDS
} from "@fluxloom/content";
import type { ItemId } from "@fluxloom/sim";
import type { MessageKey } from "../../localization/messages";
import {
  projectStockpileItem,
  type RuntimeHeadquartersStockpileView,
  type StockpileFact
} from "../../application/stockpile/headquarters-stockpile-view";
import {
  createMvpCivilizationPanelModel,
  type MvpCivilizationPanelInput,
  type MvpCivilizationPanelModel
} from "../hud/mvp-civilization-panel-model";

export interface V5ProductionMaterial {
  readonly id: ItemId;
  readonly iconAssetId: string | null;
  readonly labelKey: MessageKey;
  readonly onHand: StockpileFact<number>;
  readonly available: StockpileFact<number>;
  readonly reserved: StockpileFact<number>;
  readonly tone:
    | "wood" | "fiber" | "clay" | "flint" | "moss" | "salt"
    | "iron" | "limestone" | "quartz" | "sulfur" | "hardwood"
    | "mineral-fiber";
}

export interface V5PlayModel {
  readonly civilization: MvpCivilizationPanelModel;
  readonly production: readonly V5ProductionMaterial[];
}

export const V5_PRODUCTION_MATERIALS: readonly V5ProductionMaterial[] = [
  ...[
    ...FIVE_RESOURCE_ITEMS.slice(0, 6),
    ...FRONTIER_ITEM_IDS.slice(0, 6).map(requiredItem)
  ].map((item) => ({
    id: item.id,
    iconAssetId: item.iconAssetId,
    labelKey: item.nameKey as MessageKey,
    onHand: unavailableStock(),
    available: unavailableStock(),
    reserved: unavailableStock(),
    tone: materialTone(item.id)
  }))
];

export function createV5PlayModel(
  stockpile: RuntimeHeadquartersStockpileView,
  civilization: MvpCivilizationPanelInput
): V5PlayModel {
  const activeMaterials =
    civilization.status === "available" &&
    civilization.civilization.activeEraId === "era.frontier"
      ? V5_PRODUCTION_MATERIALS.slice(6)
      : V5_PRODUCTION_MATERIALS.slice(0, 6);
  return {
    civilization: createMvpCivilizationPanelModel(civilization),
    production: activeMaterials.map((material) => {
      const balance = projectStockpileItem(
        material.id,
        CONTENT_CATALOG,
        stockpile
      );
      return {
        ...material,
        onHand: balance.onHand,
        available: balance.available,
        reserved: balance.reserved
      };
    })
  };
}

function unavailableStock(): StockpileFact<number> {
  return {
    status: "unavailable",
    reason: "stockpile-query-unavailable"
  };
}

function materialTone(
  itemId: string
): V5ProductionMaterial["tone"] {
  switch (itemId) {
    case "item.wood":
      return "wood";
    case "item.fireseed.fiber-grass":
      return "fiber";
    case "item.fireseed.river-clay":
      return "clay";
    case "item.fireseed.flint":
      return "flint";
    case "item.fireseed.moss-gel":
      return "moss";
    case "item.fireseed.salt-crystal":
      return "salt";
    case "item.iron-ore":
      return "iron";
    case "item.frontier.limestone":
      return "limestone";
    case "item.frontier.quartz-sand":
      return "quartz";
    case "item.frontier.sulfur-clay":
      return "sulfur";
    case "item.frontier.hardwood":
      return "hardwood";
    case "item.frontier.mineral-fiber":
      return "mineral-fiber";
    default:
      throw new Error(`Unsupported production material ${itemId}`);
  }
}

function requiredItem(itemId: string) {
  const item = CONTENT_CATALOG.items.find(({ id }) => id === itemId);
  if (!item) throw new Error(`Missing production material ${itemId}`);
  return item;
}
