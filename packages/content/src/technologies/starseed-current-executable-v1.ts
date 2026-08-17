import type { TechnologyResearchDefinition } from "@fluxloom/sim";

export const STARSEED_CURRENT_EXECUTABLE_SHA256 =
  "ee2055f1cbc5203b977ea947bdf20e7d1dd9159da6f541bc318f7db27091a38b";
export const STARSEED_INITIAL_SELECTED_TECHNOLOGY_ID =
  "technology.starseed.gather.01-regolith-harvesting" as const;

export const STARSEED_HELD_TECHNOLOGY_IDS = Object.freeze([
  "technology.starseed.build.07-starseed-ark-engineering",
  "technology.starseed.battle.01-vacuum-leak-detection",
  "technology.starseed.battle.02-radiation-isolation",
  "technology.starseed.battle.03-propulsion-redundancy",
  "technology.starseed.battle.04-navigation-validation",
  "technology.starseed.battle.05-biosphere-backup",
  "technology.starseed.battle.06-launch-recovery",
  "technology.starseed.battle.07-launch-safety-protocols"
] as const);

export const STARSEED_TECHNOLOGY_DEFINITIONS: readonly TechnologyResearchDefinition[] = Object.freeze([
  technology(168, "technology.starseed.gather.01-regolith-harvesting", "gathering", 1, ["technology.planetary.gather.07-planetary-resource-coordination", "technology.planetary.build.02-habitat-sealing"], [["item.planetary.composite-panel", 8], ["item.planetary.habitat-seal", 6]], 7200, grants(["building.starseed.regolith-harvester"], [], ["item.starseed.regolith-simulant", "item.starseed.helium-3"])),
  technology(169, "technology.starseed.gather.02-helium-three-extraction", "gathering", 2, ["technology.starseed.gather.01-regolith-harvesting", "technology.starseed.research.01-superconductive-strands"], [["item.starseed.helium-3", 6], ["item.starseed.superconductor-strand", 8]], 8400, grants(["building.starseed.extractor-superconductive-ore"], [], ["item.starseed.superconductive-ore"])),
  technology(170, "technology.starseed.gather.03-superconductive-sorting", "gathering", 3, ["technology.starseed.gather.02-helium-three-extraction", "technology.starseed.build.02-habitat-ring-assembly", "technology.starseed.research.01-superconductive-strands"], [["item.starseed.stellar-alloy", 8], ["item.starseed.hull-lattice", 10]], 9600, grants(["building.starseed.extractor-stellar-ice"], [], ["item.starseed.stellar-ice"])),
  technology(171, "technology.starseed.gather.04-stellar-ice-drilling", "gathering", 4, ["technology.starseed.gather.02-helium-three-extraction", "technology.starseed.gather.03-superconductive-sorting", "technology.starseed.build.03-engine-clusters", "technology.starseed.research.03-fusion-fuel"], [["item.starseed.life-support-matrix", 10], ["item.starseed.superconductive-ore", 12]], 12000, grants(["building.starseed.extractor-vacuum-ceramic-dust"], [], ["item.starseed.vacuum-ceramic-dust"])),
  technology(172, "technology.starseed.gather.05-vacuum-ceramic-powder", "gathering", 5, ["technology.starseed.gather.01-regolith-harvesting", "technology.starseed.gather.04-stellar-ice-drilling", "technology.starseed.build.02-habitat-ring-assembly", "technology.starseed.research.03-fusion-fuel"], [["item.starseed.hull-lattice", 12], ["item.starseed.ark-propulsion-core", 14], ["item.starseed.regolith-simulant", 16]], 14400, grants(["building.starseed.extractor-archive-culture"], [], ["item.starseed.archive-culture"])),
  technology(173, "technology.starseed.gather.06-archive-culture-conservation", "gathering", 6, ["technology.starseed.gather.05-vacuum-ceramic-powder", "technology.starseed.build.04-command-spire", "technology.starseed.research.03-fusion-fuel", "technology.starseed.research.05-vacuum-ceramics"], [["item.starseed.vacuum-ceramic", 14], ["item.starseed.ark-propulsion-core", 16], ["item.starseed.launch-guidance-unit", 18]], 18000, grants([], [], [])),
  technology(174, "technology.starseed.gather.07-orbital-resource-coordination", "gathering", 7, ["technology.starseed.gather.06-archive-culture-conservation", "technology.starseed.build.06-launch-manifold", "technology.starseed.research.04-cryogenic-gels"], [["item.starseed.genomic-substrate", 16], ["item.starseed.ark-biosphere-capsule", 18], ["item.starseed.engine-cluster", 20]], 21600, grants([], [], [])),
  technology(175, "technology.starseed.build.01-ark-keel", "construction", 1, ["technology.planetary.build.07-planetary-network-engineering", "technology.starseed.gather.01-regolith-harvesting"], [["item.starseed.helium-3", 4], ["item.starseed.regolith-simulant", 6]], 7200, grants([], [], [])),
  technology(176, "technology.starseed.build.02-habitat-ring-assembly", "construction", 2, ["technology.starseed.gather.01-regolith-harvesting", "technology.starseed.build.01-ark-keel"], [["item.starseed.regolith-simulant", 6], ["item.starseed.helium-3", 8]], 8400, grants(["building.starseed.ark-module-dock"], ["recipe.starseed.hull-lattice", "recipe.starseed.field-coil"], ["item.starseed.hull-lattice", "item.starseed.field-coil"])),
  technology(177, "technology.starseed.build.03-engine-clusters", "construction", 3, ["technology.starseed.gather.01-regolith-harvesting", "technology.starseed.build.02-habitat-ring-assembly"], [["item.starseed.hull-lattice", 8], ["item.starseed.helium-3", 10]], 9600, grants(["building.starseed.propulsion-assembly"], ["recipe.starseed.navigation-crystal", "recipe.starseed.life-support-matrix"], ["item.starseed.navigation-crystal", "item.starseed.life-support-matrix"])),
  technology(178, "technology.starseed.build.04-command-spire", "construction", 4, ["technology.starseed.gather.01-regolith-harvesting", "technology.starseed.gather.03-superconductive-sorting", "technology.starseed.build.03-engine-clusters", "technology.starseed.research.01-superconductive-strands"], [["item.starseed.regolith-simulant", 10], ["item.starseed.stellar-alloy", 12]], 12000, grants(["building.starseed.archive-synthesizer"], ["recipe.starseed.archive-wafer", "recipe.starseed.radiation-shield"], ["item.starseed.archive-wafer", "item.starseed.radiation-shield"])),
  technology(179, "technology.starseed.build.05-seed-vault-construction", "construction", 5, ["technology.starseed.gather.01-regolith-harvesting", "technology.starseed.gather.03-superconductive-sorting", "technology.starseed.build.03-engine-clusters", "technology.starseed.build.04-command-spire"], [["item.starseed.life-support-matrix", 12], ["item.starseed.regolith-simulant", 14], ["item.starseed.stellar-ice", 16]], 14400, grants(["building.starseed.launch-manifold"], ["recipe.starseed.ark-keel-module", "recipe.starseed.habitat-ring-segment", "recipe.starseed.alternate-hull-lattice"], ["item.starseed.ark-keel-module", "item.starseed.habitat-ring-segment"])),
  technology(180, "technology.starseed.build.06-launch-manifold", "construction", 6, ["technology.starseed.gather.01-regolith-harvesting", "technology.starseed.build.02-habitat-ring-assembly", "technology.starseed.build.03-engine-clusters", "technology.starseed.build.05-seed-vault-construction", "technology.starseed.research.05-vacuum-ceramics"], [["item.starseed.field-coil", 14], ["item.starseed.civilization-archive", 16], ["item.starseed.navigation-crystal", 18]], 18000, grants([], ["recipe.starseed.engine-cluster"], ["item.starseed.engine-cluster"])),
  technology(182, "technology.starseed.research.01-superconductive-strands", "research", 1, ["technology.planetary.research.07-ecological-systems-integration", "technology.starseed.gather.01-regolith-harvesting"], [["item.starseed.regolith-simulant", 4], ["item.starseed.helium-3", 6]], 7200, grants(["building.starseed.superconductor-foundry"], ["recipe.starseed.superconductor-strand", "recipe.starseed.stellar-alloy"], ["item.starseed.superconductor-strand", "item.starseed.stellar-alloy"])),
  technology(183, "technology.starseed.research.02-starseed-alloys", "research", 2, ["technology.starseed.gather.01-regolith-harvesting", "technology.starseed.research.01-superconductive-strands"], [["item.starseed.stellar-alloy", 6], ["item.starseed.regolith-simulant", 8]], 8400, grants(["building.starseed.fusion-pellet-plant"], ["recipe.starseed.fusion-fuel-pellet", "recipe.starseed.cryogenic-gel"], ["item.starseed.fusion-fuel-pellet", "item.starseed.cryogenic-gel"])),
  technology(184, "technology.starseed.research.03-fusion-fuel", "research", 3, ["technology.starseed.gather.01-regolith-harvesting", "technology.starseed.research.01-superconductive-strands", "technology.starseed.research.02-starseed-alloys"], [["item.starseed.helium-3", 8], ["item.starseed.stellar-alloy", 10]], 9600, grants(["building.starseed.vacuum-ceramic-furnace"], ["recipe.starseed.vacuum-ceramic", "recipe.starseed.ark-hull-section", "recipe.starseed.ark-propulsion-core"], ["item.starseed.vacuum-ceramic", "item.starseed.ark-hull-section", "item.starseed.ark-propulsion-core"])),
  technology(185, "technology.starseed.research.04-cryogenic-gels", "research", 4, ["technology.starseed.gather.01-regolith-harvesting", "technology.starseed.gather.03-superconductive-sorting", "technology.starseed.build.03-engine-clusters", "technology.starseed.research.03-fusion-fuel"], [["item.starseed.stellar-ice", 10], ["item.starseed.vacuum-ceramic", 12]], 12000, grants(["building.starseed.genomic-weaver"], ["recipe.starseed.genomic-substrate", "recipe.starseed.ark-navigation-core", "recipe.starseed.ark-biosphere-capsule"], ["item.starseed.genomic-substrate", "item.starseed.ark-navigation-core", "item.starseed.ark-biosphere-capsule"])),
  technology(186, "technology.starseed.research.05-vacuum-ceramics", "research", 5, ["technology.starseed.gather.01-regolith-harvesting", "technology.starseed.gather.03-superconductive-sorting", "technology.starseed.research.01-superconductive-strands", "technology.starseed.research.03-fusion-fuel", "technology.starseed.research.04-cryogenic-gels"], [["item.starseed.ark-hull-section", 12], ["item.starseed.stellar-ice", 14], ["item.starseed.stellar-alloy", 16]], 14400, grants(["building.starseed.navigation-observatory"], ["recipe.starseed.civilization-archive", "recipe.starseed.launch-guidance-unit", "recipe.starseed.alternate-superconductor-strand"], ["item.starseed.civilization-archive", "item.starseed.launch-guidance-unit"])),
  technology(187, "technology.starseed.research.06-genomic-substrates", "research", 6, ["technology.starseed.gather.01-regolith-harvesting", "technology.starseed.gather.02-helium-three-extraction", "technology.starseed.build.04-command-spire", "technology.starseed.build.05-seed-vault-construction", "technology.starseed.research.05-vacuum-ceramics"], [["item.starseed.archive-wafer", 14], ["item.starseed.habitat-ring-segment", 16], ["item.starseed.superconductive-ore", 18]], 18000, grants([], ["recipe.starseed.starseed-charter", "recipe.starseed.alternate-ark-hull-section"], ["item.starseed.starseed-charter"])),
  technology(188, "technology.starseed.research.07-civilization-archive-science", "research", 7, ["technology.starseed.gather.01-regolith-harvesting", "technology.starseed.gather.06-archive-culture-conservation", "technology.starseed.build.04-command-spire", "technology.starseed.research.05-vacuum-ceramics", "technology.starseed.research.06-genomic-substrates"], [["item.starseed.radiation-shield", 16], ["item.starseed.civilization-archive", 18], ["item.starseed.helium-3", 20]], 21600, grants([], ["recipe.starseed.destination-atlas"], ["item.starseed.destination-atlas"]))
]);

function technology(
  deterministicOrder: number,
  id: TechnologyResearchDefinition["id"],
  branchId: TechnologyResearchDefinition["branchId"],
  tier: number,
  prerequisiteIds: readonly `technology.${string}`[],
  materialCosts: readonly (readonly [`item.${string}`, number])[],
  durationTicks: number,
  grantsValue: TechnologyResearchDefinition["grants"]
): TechnologyResearchDefinition {
  return {
    id,
    deterministicOrder,
    eraId: "era.starseed",
    branchId,
    tier,
    prerequisiteIds,
    materialCosts: materialCosts.map(([itemId, amount]) => ({ itemId, amount })),
    durationTicks,
    grants: grantsValue,
    authorityTier: "CURRENT-EXECUTABLE",
    runtimePublicationAllowed: true
  };
}

function grants(
  buildingIds: readonly `building.${string}`[],
  recipeIds: readonly `recipe.${string}`[],
  itemIds: readonly `item.${string}`[]
): TechnologyResearchDefinition["grants"] {
  return {
    buildingIds,
    recipeIds,
    itemIds,
    capabilityIds: [],
    projectIds: [],
    objectiveIds: [],
    settlementIds: []
  };
}
