import type { TechnologyResearchDefinition } from "@fluxloom/sim";

export const PLANETARY_CURRENT_EXECUTABLE_SHA256 =
  "196feee3d360663f57ce085823d2797f159e6ffbe39647e95aed8a3e13524148";
export const PLANETARY_INITIAL_SELECTED_TECHNOLOGY_ID =
  "technology.planetary.gather.01-remote-survey" as const;

export const PLANETARY_HELD_TECHNOLOGY_IDS = Object.freeze([
  "technology.planetary.build.01-interregional-logistics",
  "technology.planetary.build.05-planetary-relays",
  "technology.planetary.build.06-orbital-yard",
  "technology.planetary.battle.01-ecological-alerting",
  "technology.planetary.battle.02-radiation-shielding",
  "technology.planetary.battle.03-environmental-isolation",
  "technology.planetary.battle.04-city-redundancy",
  "technology.planetary.battle.05-interregional-rescue",
  "technology.planetary.battle.06-network-restoration",
  "technology.planetary.battle.07-planetary-resilience-protocols"
] as const);

export const PLANETARY_TECHNOLOGY_DEFINITIONS: readonly TechnologyResearchDefinition[] = Object.freeze([
  technology(140, "technology.planetary.gather.01-remote-survey", "gathering", 1, ["technology.automation.gather.07-automation-resource-model", "technology.automation.build.07-unattended-region-engineering", "technology.automation.research.07-control-science-integration"], [["item.automation.control-circuit", 8], ["item.automation.data-trunk", 6]], 6000, grants(["building.planetary.biosampler"], [], ["item.planetary.algae-biomass", "item.planetary.basalt-fiber"])),
  technology(141, "technology.planetary.gather.02-biological-extraction", "gathering", 2, ["technology.planetary.gather.01-remote-survey"], [["item.planetary.algae-biomass", 6], ["item.planetary.basalt-fiber", 8]], 7200, grants(["building.planetary.extractor-titanium-sand"], [], ["item.planetary.titanium-sand"])),
  technology(142, "technology.planetary.gather.03-atmospheric-harvesting", "gathering", 3, ["technology.planetary.gather.02-biological-extraction", "technology.planetary.research.01-bio-resins", "technology.planetary.research.02-composite-engineering"], [["item.planetary.bio-resin", 8], ["item.planetary.ammonia", 10]], 8400, grants(["building.planetary.extractor-atmospheric-nitrogen"], [], ["item.planetary.atmospheric-nitrogen"])),
  technology(143, "technology.planetary.gather.04-titanium-mining", "gathering", 4, ["technology.planetary.gather.03-atmospheric-harvesting", "technology.planetary.build.03-orbital-trusses", "technology.planetary.research.03-water-cycles"], [["item.planetary.life-support-membrane", 10], ["item.planetary.basalt-fiber", 12]], 9600, grants(["building.planetary.extractor-saline-water"], [], ["item.planetary.saline-water"])),
  technology(144, "technology.planetary.gather.05-saline-pumping", "gathering", 5, ["technology.planetary.gather.04-titanium-mining", "technology.planetary.research.04-nutrient-cultivation"], [["item.planetary.nutrient-gel", 12], ["item.planetary.ecological-substrate", 14], ["item.planetary.water-recycler-core", 16]], 12000, grants(["building.planetary.extractor-microbial-culture"], [], ["item.planetary.microbial-culture"])),
  technology(145, "technology.planetary.gather.06-microbial-conservation", "gathering", 6, ["technology.planetary.gather.05-saline-pumping", "technology.planetary.research.05-life-support-science"], [["item.planetary.ammonia", 14], ["item.planetary.ecological-substrate", 16], ["item.planetary.climate-regulator", 18]], 14400, grants([], ["recipe.planetary.alternate-bio-resin"], [])),
  technology(146, "technology.planetary.gather.07-planetary-resource-coordination", "gathering", 7, ["technology.planetary.gather.06-microbial-conservation", "technology.planetary.research.06-orbital-materials"], [["item.planetary.purified-water", 16], ["item.planetary.carbon-scrubber", 18], ["item.planetary.biosphere-seed-bank", 2]], 18000, grants([], ["recipe.planetary.alternate-ecological-substrate"], [])),
  technology(148, "technology.planetary.build.02-habitat-sealing", "construction", 2, ["technology.planetary.gather.02-biological-extraction", "technology.planetary.research.01-bio-resins"], [["item.planetary.composite-fiber", 6], ["item.planetary.algae-biomass", 8]], 7200, grants(["building.planetary.composite-press"], ["recipe.planetary.composite-panel", "recipe.planetary.habitat-seal"], ["item.planetary.composite-panel", "item.planetary.habitat-seal"])),
  technology(149, "technology.planetary.build.03-orbital-trusses", "construction", 3, ["technology.planetary.build.02-habitat-sealing", "technology.planetary.research.02-composite-engineering"], [["item.planetary.ammonia", 8], ["item.planetary.algae-biomass", 10]], 8400, grants(["building.planetary.life-support-assembler"], ["recipe.planetary.life-support-membrane", "recipe.planetary.orbital-ceramic"], ["item.planetary.life-support-membrane", "item.planetary.orbital-ceramic"])),
  technology(150, "technology.planetary.build.04-cargo-capsule-routing", "construction", 4, ["technology.planetary.gather.03-atmospheric-harvesting", "technology.planetary.build.03-orbital-trusses", "technology.planetary.research.03-water-cycles"], [["item.planetary.life-support-medium", 10], ["item.planetary.bio-resin", 12]], 9600, grants(["building.planetary.orbital-fabricator"], ["recipe.planetary.alternate-composite-panel", "recipe.planetary.cryogenic-pipe", "recipe.planetary.radiation-laminate"], ["item.planetary.cryogenic-pipe", "item.planetary.radiation-laminate"])),
  technology(153, "technology.planetary.build.07-planetary-network-engineering", "construction", 7, ["technology.planetary.gather.07-planetary-resource-coordination", "technology.planetary.build.04-cargo-capsule-routing", "technology.planetary.research.07-ecological-systems-integration"], [["item.planetary.habitat-seal", 16], ["item.planetary.orbital-component", 18], ["item.planetary.composite-panel", 20]], 18000, grants(["building.planetary.orbital-yard"], ["recipe.planetary.continuity-charter"], ["item.planetary.continuity-charter"])),
  technology(154, "technology.planetary.research.01-bio-resins", "research", 1, ["technology.automation.research.07-control-science-integration", "technology.planetary.gather.01-remote-survey"], [["item.planetary.basalt-fiber", 4], ["item.planetary.algae-biomass", 6]], 6000, grants(["building.planetary.bioreactor", "building.planetary.titanium-smelter"], ["recipe.planetary.bio-resin", "recipe.planetary.composite-fiber"], ["item.planetary.bio-resin", "item.planetary.composite-fiber"])),
  technology(155, "technology.planetary.research.02-composite-engineering", "research", 2, ["technology.planetary.gather.02-biological-extraction", "technology.planetary.research.01-bio-resins"], [["item.planetary.bio-resin", 6], ["item.planetary.composite-fiber", 8]], 7200, grants(["building.planetary.water-purifier"], ["recipe.planetary.ammonia", "recipe.planetary.titanium-plate"], ["item.planetary.ammonia", "item.planetary.titanium-plate"])),
  technology(156, "technology.planetary.research.03-water-cycles", "research", 3, ["technology.planetary.gather.03-atmospheric-harvesting", "technology.planetary.build.02-habitat-sealing", "technology.planetary.research.02-composite-engineering"], [["item.planetary.algae-biomass", 8], ["item.planetary.bio-resin", 10]], 8400, grants(["building.planetary.nutrient-cultivator"], ["recipe.planetary.ecological-substrate", "recipe.planetary.life-support-medium", "recipe.planetary.purified-water"], ["item.planetary.ecological-substrate", "item.planetary.life-support-medium", "item.planetary.purified-water"])),
  technology(157, "technology.planetary.research.04-nutrient-cultivation", "research", 4, ["technology.planetary.gather.04-titanium-mining", "technology.planetary.build.03-orbital-trusses", "technology.planetary.research.03-water-cycles"], [["item.planetary.titanium-sand", 10], ["item.planetary.ammonia", 12]], 9600, grants([], ["recipe.planetary.carbon-scrubber", "recipe.planetary.nutrient-gel", "recipe.planetary.water-recycler-core"], ["item.planetary.carbon-scrubber", "item.planetary.nutrient-gel", "item.planetary.water-recycler-core"])),
  technology(158, "technology.planetary.research.05-life-support-science", "research", 5, ["technology.planetary.gather.05-saline-pumping", "technology.planetary.build.04-cargo-capsule-routing", "technology.planetary.research.04-nutrient-cultivation"], [["item.planetary.cryogenic-pipe", 12], ["item.planetary.titanium-sand", 14], ["item.planetary.bio-resin", 16]], 12000, grants(["building.planetary.ecological-institute"], ["recipe.planetary.climate-regulator", "recipe.planetary.orbital-component"], ["item.planetary.climate-regulator", "item.planetary.orbital-component"])),
  technology(159, "technology.planetary.research.06-orbital-materials", "research", 6, ["technology.planetary.gather.06-microbial-conservation", "technology.planetary.build.04-cargo-capsule-routing", "technology.planetary.research.05-life-support-science"], [["item.planetary.orbital-ceramic", 14], ["item.planetary.orbital-component", 16], ["item.planetary.basalt-fiber", 18]], 14400, grants([], ["recipe.planetary.biosphere-seed-bank"], ["item.planetary.biosphere-seed-bank"])),
  technology(160, "technology.planetary.research.07-ecological-systems-integration", "research", 7, ["technology.planetary.gather.07-planetary-resource-coordination", "technology.planetary.research.06-orbital-materials"], [["item.planetary.radiation-laminate", 16], ["item.planetary.biosphere-seed-bank", 2], ["item.planetary.orbital-component", 20]], 18000, grants([], ["recipe.planetary.planetary-census-core"], ["item.planetary.planetary-census-core"]))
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
    eraId: "era.planetary",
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
