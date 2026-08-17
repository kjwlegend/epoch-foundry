import {
  CONTENT_CATALOG,
  type AssetId,
  type ResourceNodeDefinition
} from "@fluxloom/content";
import type { ItemId, ResourceNodeId } from "@fluxloom/sim";

/**
 * Functional resource tones are shared by the HUD legend and world marks.
 * They describe the symbol family, not a renderer color or an item sprite.
 */
export type MaterialResourceTone =
  | "wood"
  | "coal"
  | "iron"
  | "copper"
  | "gold"
  | "fiber"
  | "clay"
  | "flint"
  | "moss"
  | "salt"
  | "limestone"
  | "quartz"
  | "sulfur"
  | "hardwood"
  | "mineral-fiber"
  | "tar-sand"
  | "graphite"
  | "sulfur-crystal"
  | "hot-spring-brine"
  | "iron-rich-clay"
  | "electric"
  | "automation";

export type MaterialResourceSymbolId = MaterialResourceTone;

export interface MaterialResourceSymbolModel {
  readonly resourceNodeId: ResourceNodeId;
  readonly assetSetId: AssetId;
  readonly outputItemId: ItemId;
  readonly tone: MaterialResourceTone;
  readonly symbolId: MaterialResourceSymbolId;
  /** The intended world/HUD mark height before camera scaling. */
  readonly heightPx: 22;
}

const TONE_BY_OUTPUT_ITEM_ID: Readonly<Record<string, MaterialResourceTone>> =
  Object.freeze({
    "item.wood": "wood",
    "item.coal": "coal",
    "item.iron-ore": "iron",
    "item.copper-ore": "copper",
    "item.gold-ore": "gold",
    "item.fireseed.fiber-grass": "fiber",
    "item.fireseed.river-clay": "clay",
    "item.fireseed.flint": "flint",
    "item.fireseed.moss-gel": "moss",
    "item.fireseed.salt-crystal": "salt",
    "item.frontier.limestone": "limestone",
    "item.frontier.quartz-sand": "quartz",
    "item.frontier.sulfur-clay": "sulfur",
    "item.frontier.hardwood": "hardwood",
    "item.frontier.mineral-fiber": "mineral-fiber",
    "item.steam.tar-sand": "tar-sand",
    "item.steam.graphite": "graphite",
    "item.steam.sulfur-crystal": "sulfur-crystal",
    "item.steam.hot-spring-brine": "hot-spring-brine",
    "item.steam.iron-rich-clay": "iron-rich-clay",
    "item.electric.zinc-ore": "electric",
    "item.electric.nickel-ore": "electric",
    "item.electric.mica": "electric",
    "item.electric.silver-sand": "electric",
    "item.electric.quartz-crystal": "electric",
    "item.automation.rare-earth-ore": "automation",
    "item.automation.cobalt-ore": "automation",
    "item.automation.lithium-brine": "automation",
    "item.automation.optical-crystal": "automation",
    "item.automation.polymer-feedstock": "automation"
  });

/**
 * Builds the presentation-only resource-node lookup from the public Content
 * definitions. The returned map is intentionally exposed as ReadonlyMap so
 * consumers cannot mutate authoritative content at runtime.
 */
export function createMaterialResourceSymbolMap(
  resourceNodes: readonly ResourceNodeDefinition[] = CONTENT_CATALOG.resourceNodes
): ReadonlyMap<ResourceNodeId, MaterialResourceSymbolModel> {
  const symbols = new Map<ResourceNodeId, MaterialResourceSymbolModel>();
  for (const node of resourceNodes) {
    const tone = TONE_BY_OUTPUT_ITEM_ID[node.outputItemId];
    // Content validation owns the item contract. If a future node is not
    // mapped to a known functional tone, fail closed instead of inventing a
    // default resource symbol.
    if (!tone || !node.assetSetId) continue;
    const symbol = {
      resourceNodeId: node.id,
      assetSetId: node.assetSetId,
      outputItemId: node.outputItemId,
      tone,
      symbolId: tone,
      heightPx: 22
    } satisfies MaterialResourceSymbolModel;
    symbols.set(node.id, Object.freeze(symbol));
  }
  return symbols;
}

/** Read-only semantic mapping shared by HUD and Pixi presentation. */
export const MATERIAL_RESOURCE_SYMBOLS_BY_NODE: ReadonlyMap<
  ResourceNodeId,
  MaterialResourceSymbolModel
> = createMaterialResourceSymbolMap();

/** Alias emphasizing that this is the node-to-visual model used by Runtime. */
export const RESOURCE_NODE_VISUAL_MODELS = MATERIAL_RESOURCE_SYMBOLS_BY_NODE;

export function materialResourceSymbolForNode(
  resourceNodeId: string
): MaterialResourceSymbolModel | null {
  return MATERIAL_RESOURCE_SYMBOLS_BY_NODE.get(
    resourceNodeId as ResourceNodeId
  ) ?? null;
}

/**
 * HUD cards are keyed by output item tone rather than a world node. Resolve
 * that tone through the same node-derived model so both projections use one
 * semantic vocabulary.
 */
export function materialResourceSymbolForTone(
  tone: MaterialResourceTone
): MaterialResourceSymbolModel | null {
  for (const symbol of MATERIAL_RESOURCE_SYMBOLS_BY_NODE.values()) {
    if (symbol.tone === tone) return symbol;
  }
  return null;
}
