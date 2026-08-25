import type { ItemDefinition } from "../../content-model";

type ItemTier = "raw" | "processed";
type ItemAssetTuple = readonly [
  ItemDefinition["id"],
  ItemTier,
  NonNullable<ItemDefinition["worldAssetId"]>,
  NonNullable<ItemDefinition["iconAssetId"]>
];

const CURRENT_ITEM_ASSETS = [
  ["item.starseed.regolith-simulant", "raw", "asset.item.starseed.regolith-simulant.world", "asset.item.starseed.regolith-simulant.icon"],
  ["item.starseed.helium-3", "raw", "asset.item.starseed.helium-3.world", "asset.item.starseed.helium-3.icon"],
  ["item.starseed.superconductive-ore", "raw", "asset.item.starseed.superconductive-ore.world", "asset.item.starseed.superconductive-ore.icon"],
  ["item.starseed.stellar-ice", "raw", "asset.item.starseed.stellar-ice.world", "asset.item.starseed.stellar-ice.icon"],
  ["item.starseed.vacuum-ceramic-dust", "raw", "asset.item.starseed.vacuum-ceramic-dust.world", "asset.item.starseed.vacuum-ceramic-dust.icon"],
  ["item.starseed.archive-culture", "raw", "asset.item.starseed.archive-culture.world", "asset.item.starseed.archive-culture.icon"],
  ["item.starseed.superconductor-strand", "processed", "asset.item.starseed.superconductor-strand.world", "asset.item.starseed.superconductor-strand.icon"],
  ["item.starseed.stellar-alloy", "processed", "asset.item.starseed.stellar-alloy.world", "asset.item.starseed.stellar-alloy.icon"],
  ["item.starseed.fusion-fuel-pellet", "processed", "asset.item.starseed.fusion-fuel-pellet.world", "asset.item.starseed.fusion-fuel-pellet.icon"],
  ["item.starseed.cryogenic-gel", "processed", "asset.item.starseed.cryogenic-gel.world", "asset.item.starseed.cryogenic-gel.icon"],
  ["item.starseed.vacuum-ceramic", "processed", "asset.item.starseed.vacuum-ceramic.world", "asset.item.starseed.vacuum-ceramic.icon"],
  ["item.starseed.genomic-substrate", "processed", "asset.item.starseed.genomic-substrate.world", "asset.item.starseed.genomic-substrate.icon"],
  ["item.starseed.hull-lattice", "processed", "asset.item.starseed.hull-lattice.world", "asset.item.starseed.hull-lattice.icon"],
  ["item.starseed.field-coil", "processed", "asset.item.starseed.field-coil.world", "asset.item.starseed.field-coil.icon"],
  ["item.starseed.navigation-crystal", "processed", "asset.item.starseed.navigation-crystal.world", "asset.item.starseed.navigation-crystal.icon"],
  ["item.starseed.life-support-matrix", "processed", "asset.item.starseed.life-support-matrix.world", "asset.item.starseed.life-support-matrix.icon"],
  ["item.starseed.archive-wafer", "processed", "asset.item.starseed.archive-wafer.world", "asset.item.starseed.archive-wafer.icon"],
  ["item.starseed.radiation-shield", "processed", "asset.item.starseed.radiation-shield.world", "asset.item.starseed.radiation-shield.icon"],
  ["item.starseed.ark-hull-section", "processed", "asset.item.starseed.ark-hull-section.world", "asset.item.starseed.ark-hull-section.icon"],
  ["item.starseed.ark-propulsion-core", "processed", "asset.item.starseed.ark-propulsion-core.world", "asset.item.starseed.ark-propulsion-core.icon"],
  ["item.starseed.ark-navigation-core", "processed", "asset.item.starseed.ark-navigation-core.world", "asset.item.starseed.ark-navigation-core.icon"],
  ["item.starseed.ark-biosphere-capsule", "processed", "asset.item.starseed.ark-biosphere-capsule.world", "asset.item.starseed.ark-biosphere-capsule.icon"],
  ["item.starseed.civilization-archive", "processed", "asset.item.starseed.civilization-archive.world", "asset.item.starseed.civilization-archive.icon"],
  ["item.starseed.launch-guidance-unit", "processed", "asset.item.starseed.launch-guidance-unit.world", "asset.item.starseed.launch-guidance-unit.icon"],
  ["item.starseed.ark-keel-module", "processed", "asset.item.starseed.ark-keel-module.world", "asset.item.starseed.ark-keel-module.icon"],
  ["item.starseed.habitat-ring-segment", "processed", "asset.item.starseed.habitat-ring-segment.world", "asset.item.starseed.habitat-ring-segment.icon"],
  ["item.starseed.engine-cluster", "processed", "asset.item.starseed.engine-cluster.world", "asset.item.starseed.engine-cluster.icon"],
  ["item.starseed.starseed-charter", "processed", "asset.item.starseed.starseed-charter.world", "asset.item.starseed.starseed-charter.icon"],
  ["item.starseed.destination-atlas", "processed", "asset.item.starseed.destination-atlas.world", "asset.item.starseed.destination-atlas.icon"]
] as const satisfies readonly ItemAssetTuple[];

export const STARSEED_ITEMS: readonly ItemDefinition[] = Object.freeze(
  CURRENT_ITEM_ASSETS.map(([id, tier, worldAssetId, iconAssetId]): ItemDefinition => ({
    id,
    nameKey: `content.${id}.name` as ItemDefinition["nameKey"],
    descriptionKey:
      `content.${id}.description` as ItemDefinition["descriptionKey"],
    iconAssetId,
    worldAssetId,
    silhouette: tier === "raw" ? "faceted-block" : "single-core",
    tags: [tier, "starseed"]
  }))
);

export const STARSEED_ERA_ITEMS = STARSEED_ITEMS;
