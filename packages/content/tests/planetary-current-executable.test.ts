import { describe, expect, it } from "vitest";
import {
  InvalidSaveGameV12Error,
  Simulation,
  advancedEraTransitionSnapshot,
  decodeSaveGameV12
} from "@fluxloom/sim";
import {
  CONTENT_CATALOG,
  MATERIAL_RESOURCE_DISTRIBUTION,
  MVP_CIVILIZATION_DEFINITION,
  MVP_SIMULATION_ACHIEVEMENT_OPTIONS,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS,
  PLANETARY_BUILD_CATALOG_GROUPS,
  PLANETARY_BUILDINGS,
  PLANETARY_CURRENT_EXECUTABLE_SHA256,
  PLANETARY_ITEMS,
  PLANETARY_RECIPES,
  PLANETARY_RESOURCE_NODES,
  PLANETARY_TECHNOLOGY_DEFINITIONS,
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG,
  validateContentCatalog,
  validateTechnologyPathCatalog
} from "../src";

const HELD_IDS = [
  "item.planetary.regional-cargo-capsule",
  "building.planetary.regional-dispatch-tower",
  "recipe.planetary.regional-cargo-capsule",
  "technology.planetary.build.01-interregional-logistics",
  "technology.planetary.battle.01-ecological-alerting"
] as const;

describe("Planetary current executable integration", () => {
  it("publishes the exact tuple and CURRENT-only declarative slice", () => {
    expect(PLANETARY_CURRENT_EXECUTABLE_SHA256).toBe(
      "196feee3d360663f57ce085823d2797f159e6ffbe39647e95aed8a3e13524148"
    );
    expect(CONTENT_CATALOG.contentVersion).toBe(
      "materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening"
    );
    expect(MVP_CIVILIZATION_DEFINITION).toMatchObject({
      scenarioId:
        "scenario.mvp.fireseed-frontier-steam-electric-automation-planetary-starseed-100x100",
      scenarioVersion: 9,
      worldGenerationVersion: 11
    });
    expect(TECHNOLOGY_RESEARCH_CATALOG.version).toBe(
      "technology-path.current-executable.seven-era-taxonomy-v3-fireseed-cost-progression-speed-effects-outpost-early-v2"
    );
    expect(PLANETARY_ITEMS).toHaveLength(27);
    expect(PLANETARY_RESOURCE_NODES).toHaveLength(6);
    expect(PLANETARY_BUILDINGS).toHaveLength(14);
    expect(PLANETARY_RECIPES).toHaveLength(24);
    expect(PLANETARY_TECHNOLOGY_DEFINITIONS).toHaveLength(18);
    expect(() => validateContentCatalog(CONTENT_CATALOG)).not.toThrow();
    expect(() => validateTechnologyPathCatalog(TECHNOLOGY_PATH_CATALOG))
      .not.toThrow();

    const planetaryNodes = TECHNOLOGY_PATH_CATALOG.nodes.filter(
      ({ eraId }) => eraId === "era.planetary"
    );
    expect(planetaryNodes.filter(
      ({ authorityTier }) => authorityTier === "CURRENT-EXECUTABLE"
    )).toHaveLength(18);
    expect(planetaryNodes.filter(
      ({ authorityTier }) => authorityTier === "HOLD"
    )).toHaveLength(10);
    expect(planetaryNodes.filter(
      ({ authorityTier }) => authorityTier === "ROADMAP-VISIBLE"
    )).toHaveLength(0);

    const publicAuthority = JSON.stringify(CONTENT_CATALOG) +
      JSON.stringify(TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
        ({ runtimePublicationAllowed }) => runtimePublicationAllowed
      ));
    for (const heldId of HELD_IDS) {
      expect(publicAuthority).not.toContain(heldId);
    }
  });

  it("preserves the exact Planetary guarantees in v11 and generic processing closure", () => {
    expect(MATERIAL_RESOURCE_DISTRIBUTION.version).toBe(11);
    const guarantees = MATERIAL_RESOURCE_DISTRIBUTION.fixedPlacements.filter(
      ({ resourceNodeId }) => resourceNodeId.startsWith("resource-node.planetary.")
    );
    expect(guarantees).toHaveLength(13);
    expect(new Set(guarantees.map(({ position }) =>
      `${position.x},${position.y}`
    )).size).toBe(13);
    expect(guarantees.every(({ position }) =>
      position.x >= -38 && position.x <= -18 &&
      position.y >= -24 && position.y <= 3
    )).toBe(true);
    expect(PLANETARY_RECIPES.find(
      ({ id }) => id === "recipe.planetary.continuity-charter"
    )).toMatchObject({
      input: [
        { itemId: "item.planetary.biosphere-seed-bank", amount: 1 },
        { itemId: "item.planetary.planetary-census-core", amount: 1 },
        { itemId: "item.planetary.orbital-component", amount: 1 }
      ],
      processorBuildingIds: ["building.planetary.orbital-yard"]
    });
  });

  it("binds every CURRENT visual to the frozen public manifest IDs", () => {
    expect(PLANETARY_RESOURCE_NODES.map((definition) => [
      definition.id,
      definition.assetSetId,
      definition.contactShadowAssetId,
      definition.compactIconAssetId
    ])).toEqual([
      ["resource-node.planetary.algae-biomass", "asset.world.resource-node.planetary.algae-biomass", "asset.world.resource-node.planetary.algae-biomass.contact-shadow", "asset.world.resource-node.planetary.algae-biomass.compact-icon"],
      ["resource-node.planetary.basalt-fiber", "asset.world.resource-node.planetary.basalt-fiber", "asset.world.resource-node.planetary.basalt-fiber.contact-shadow", "asset.world.resource-node.planetary.basalt-fiber.compact-icon"],
      ["resource-node.planetary.titanium-sand", "asset.world.resource-node.planetary.titanium-sand", "asset.world.resource-node.planetary.titanium-sand.contact-shadow", "asset.world.resource-node.planetary.titanium-sand.compact-icon"],
      ["resource-node.planetary.atmospheric-nitrogen", "asset.world.resource-node.planetary.atmospheric-nitrogen", "asset.world.resource-node.planetary.atmospheric-nitrogen.contact-shadow", "asset.world.resource-node.planetary.atmospheric-nitrogen.compact-icon"],
      ["resource-node.planetary.saline-water", "asset.world.resource-node.planetary.saline-water", "asset.world.resource-node.planetary.saline-water.contact-shadow", "asset.world.resource-node.planetary.saline-water.compact-icon"],
      ["resource-node.planetary.microbial-culture", "asset.world.resource-node.planetary.microbial-culture", "asset.world.resource-node.planetary.microbial-culture.contact-shadow", "asset.world.resource-node.planetary.microbial-culture.compact-icon"]
    ]);

    expect(PLANETARY_ITEMS.map((definition) => [
      definition.id,
      definition.worldAssetId,
      definition.iconAssetId
    ])).toEqual([
      ["item.planetary.algae-biomass", "asset.item.planetary.algae-biomass.world", "asset.item.planetary.algae-biomass.icon"],
      ["item.planetary.basalt-fiber", "asset.item.planetary.basalt-fiber.world", "asset.item.planetary.basalt-fiber.icon"],
      ["item.planetary.titanium-sand", "asset.item.planetary.titanium-sand.world", "asset.item.planetary.titanium-sand.icon"],
      ["item.planetary.atmospheric-nitrogen", "asset.item.planetary.atmospheric-nitrogen.world", "asset.item.planetary.atmospheric-nitrogen.icon"],
      ["item.planetary.saline-water", "asset.item.planetary.saline-water.world", "asset.item.planetary.saline-water.icon"],
      ["item.planetary.microbial-culture", "asset.item.planetary.microbial-culture.world", "asset.item.planetary.microbial-culture.icon"],
      ["item.planetary.bio-resin", "asset.item.planetary.bio-resin.world", "asset.item.planetary.bio-resin.icon"],
      ["item.planetary.composite-fiber", "asset.item.planetary.composite-fiber.world", "asset.item.planetary.composite-fiber.icon"],
      ["item.planetary.titanium-plate", "asset.item.planetary.titanium-plate.world", "asset.item.planetary.titanium-plate.icon"],
      ["item.planetary.ammonia", "asset.item.planetary.ammonia.world", "asset.item.planetary.ammonia.icon"],
      ["item.planetary.purified-water", "asset.item.planetary.purified-water.world", "asset.item.planetary.purified-water.icon"],
      ["item.planetary.nutrient-gel", "asset.item.planetary.nutrient-gel.world", "asset.item.planetary.nutrient-gel.icon"],
      ["item.planetary.composite-panel", "asset.item.planetary.composite-panel.world", "asset.item.planetary.composite-panel.icon"],
      ["item.planetary.habitat-seal", "asset.item.planetary.habitat-seal.world", "asset.item.planetary.habitat-seal.icon"],
      ["item.planetary.life-support-membrane", "asset.item.planetary.life-support-membrane.world", "asset.item.planetary.life-support-membrane.icon"],
      ["item.planetary.orbital-ceramic", "asset.item.planetary.orbital-ceramic.world", "asset.item.planetary.orbital-ceramic.icon"],
      ["item.planetary.radiation-laminate", "asset.item.planetary.radiation-laminate.world", "asset.item.planetary.radiation-laminate.icon"],
      ["item.planetary.cryogenic-pipe", "asset.item.planetary.cryogenic-pipe.world", "asset.item.planetary.cryogenic-pipe.icon"],
      ["item.planetary.ecological-substrate", "asset.item.planetary.ecological-substrate.world", "asset.item.planetary.ecological-substrate.icon"],
      ["item.planetary.life-support-medium", "asset.item.planetary.life-support-medium.world", "asset.item.planetary.life-support-medium.icon"],
      ["item.planetary.carbon-scrubber", "asset.item.planetary.carbon-scrubber.world", "asset.item.planetary.carbon-scrubber.icon"],
      ["item.planetary.water-recycler-core", "asset.item.planetary.water-recycler-core.world", "asset.item.planetary.water-recycler-core.icon"],
      ["item.planetary.climate-regulator", "asset.item.planetary.climate-regulator.world", "asset.item.planetary.climate-regulator.icon"],
      ["item.planetary.orbital-component", "asset.item.planetary.orbital-component.world", "asset.item.planetary.orbital-component.icon"],
      ["item.planetary.biosphere-seed-bank", "asset.item.planetary.biosphere-seed-bank.world", "asset.item.planetary.biosphere-seed-bank.icon"],
      ["item.planetary.planetary-census-core", "asset.item.planetary.planetary-census-core.world", "asset.item.planetary.planetary-census-core.icon"],
      ["item.planetary.continuity-charter", "asset.item.planetary.continuity-charter.world", "asset.item.planetary.continuity-charter.icon"]
    ]);

    expect(PLANETARY_BUILDINGS.map(({ id, assetSetId }) => [id, assetSetId]))
      .toEqual([
        ["building.planetary.biosampler", "asset.building.planetary.biosampler"],
        ["building.planetary.bioreactor", "asset.building.planetary.bioreactor"],
        ["building.planetary.titanium-smelter", "asset.building.planetary.titanium-smelter"],
        ["building.planetary.water-purifier", "asset.building.planetary.water-purifier"],
        ["building.planetary.nutrient-cultivator", "asset.building.planetary.nutrient-cultivator"],
        ["building.planetary.composite-press", "asset.building.planetary.composite-press"],
        ["building.planetary.life-support-assembler", "asset.building.planetary.life-support-assembler"],
        ["building.planetary.orbital-fabricator", "asset.building.planetary.orbital-fabricator"],
        ["building.planetary.ecological-institute", "asset.building.planetary.ecological-institute"],
        ["building.planetary.orbital-yard", "asset.building.planetary.orbital-yard"],
        ["building.planetary.extractor-titanium-sand", "asset.building.planetary.extractor-titanium-sand"],
        ["building.planetary.extractor-atmospheric-nitrogen", "asset.building.planetary.extractor-atmospheric-nitrogen"],
        ["building.planetary.extractor-saline-water", "asset.building.planetary.extractor-saline-water"],
        ["building.planetary.extractor-microbial-culture", "asset.building.planetary.extractor-microbial-culture"]
      ]);
    expect(PLANETARY_BUILD_CATALOG_GROUPS.map(({ iconAssetId }) => iconAssetId))
      .toEqual([
        "asset.building.planetary.biosampler.catalog-thumbnail",
        "asset.building.planetary.bioreactor.catalog-thumbnail",
        "asset.building.planetary.composite-press.catalog-thumbnail",
        "asset.building.planetary.ecological-institute.catalog-thumbnail"
      ]);
  });

  it("projects Automation to Planetary qualification from public facts", () => {
    const transition = MVP_CIVILIZATION_DEFINITION.advancedTransitions?.find(
      ({ transitionId }) =>
        transitionId === "era-transition.automation-to-planetary-v1"
    );
    expect(transition?.transitionId).toBe(
      "era-transition.automation-to-planetary-v1"
    );
    const incomplete = advancedEraTransitionSnapshot(transition!, {
      activeEraId: "era.automation",
      completedTechnologyIds: [],
      buildingCounts: {},
      headquartersDeliveredByItem: {}
    });
    expect(incomplete.ready).toBe(false);

    const complete = advancedEraTransitionSnapshot(transition!, {
      activeEraId: "era.automation",
      completedTechnologyIds: [
        "technology.automation.gather.07-automation-resource-model",
        "technology.automation.build.07-unattended-region-engineering",
        "technology.automation.research.07-control-science-integration"
      ],
      buildingCounts: { "building.automation.autonomy-command": 1 },
      headquartersDeliveredByItem: {
        "item.automation.unattended-zone-license": 1
      }
    });
    expect(complete.ready).toBe(true);
    expect(complete.commitGrants).toMatchObject({
      revealedResourceNodeIds: [
        "resource-node.planetary.algae-biomass",
        "resource-node.planetary.basalt-fiber"
      ],
      initialSelectedTechnologyId:
        "technology.planetary.gather.01-remote-survey"
    });

    const starseed = MVP_CIVILIZATION_DEFINITION.advancedTransitions?.find(
      ({ transitionId }) =>
        transitionId === "era-transition.planetary-to-starseed-v1"
    );
    expect(starseed?.transitionId).toBe(
      "era-transition.planetary-to-starseed-v1"
    );
    const exitQualification = advancedEraTransitionSnapshot(starseed!, {
      activeEraId: "era.planetary",
      completedTechnologyIds: [
        "technology.planetary.gather.07-planetary-resource-coordination",
        "technology.planetary.build.07-planetary-network-engineering",
        "technology.planetary.research.07-ecological-systems-integration"
      ],
      buildingCounts: { "building.planetary.orbital-yard": 1 },
      headquartersDeliveredByItem: {
        "item.planetary.continuity-charter": 1
      }
    });
    expect(exitQualification).toMatchObject({
      ready: true
    });
  });

  it("round trips the exact V12 tuple and preserves drifted raw bytes", () => {
    const simulation = new Simulation(
      23,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    );
    const raw = simulation.serializeSaveGameV12();
    expect(raw).not.toBeNull();
    const restored = Simulation.fromSaveGameV12(
      raw!,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    );
    expect(restored.serializeSaveGameV12()).toBe(raw);
    expect(restored.isResourceNodeVisible(
      "resource-node.planetary.algae-biomass"
    )).toBe(false);

    const drifted = JSON.parse(raw!);
    drifted.worldGenerationVersion = 9;
    const driftedRaw = JSON.stringify(drifted);
    let error: unknown;
    try {
      decodeSaveGameV12(
        driftedRaw,
        MVP_CIVILIZATION_DEFINITION,
        MVP_SIMULATION_CONTENT,
        MVP_SIMULATION_TECHNOLOGY_OPTIONS.catalog,
        MVP_SIMULATION_ACHIEVEMENT_OPTIONS.catalog
      );
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(InvalidSaveGameV12Error);
    expect((error as InvalidSaveGameV12Error).rawBytes).toBe(driftedRaw);
  });
});
