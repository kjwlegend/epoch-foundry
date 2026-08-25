import { describe, expect, it } from "vitest";
import {
  InvalidSaveGameV12Error,
  Simulation,
  advancedEraTransitionSnapshot,
  decodeSaveGameV12
} from "@fluxloom/sim";
import {
  AUTOMATION_BUILDINGS,
  AUTOMATION_CURRENT_EXECUTABLE_SHA256,
  AUTOMATION_ITEMS,
  AUTOMATION_RECIPES,
  AUTOMATION_RESOURCE_NODES,
  AUTOMATION_TECHNOLOGY_DEFINITIONS,
  CONTENT_CATALOG,
  ELECTRIC_TECHNOLOGY_DEFINITIONS,
  MATERIAL_RESOURCE_DISTRIBUTION,
  MVP_CIVILIZATION_DEFINITION,
  MVP_SIMULATION_ACHIEVEMENT_OPTIONS,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS,
  STEAM_CURRENT_EXECUTABLE_REPAIR_SHA256,
  STEAM_RECIPES,
  STEAM_TECHNOLOGY_DEFINITIONS,
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG,
  validateContentCatalog,
  validateTechnologyPathCatalog
} from "../src";

const HELD_IDS = [
  "item.automation.programmable-sorter-core",
  "building.automation.programmable-sorter",
  "recipe.automation.programmable-sorter-core",
  "technology.automation.build.05-programmable-sorting",
  "building.electric.substation",
  "building.steam.pressure-lamp"
] as const;

describe("Steam through Automation current executable integration", () => {
  it("publishes the exact final tuple and CURRENT-only authority", () => {
    expect(AUTOMATION_CURRENT_EXECUTABLE_SHA256).toBe(
      "ef9846b559e81372b84db548e960e80e7f1e3c0754c4b245684b9c2821c2f971"
    );
    expect(STEAM_CURRENT_EXECUTABLE_REPAIR_SHA256).toBe(
      "b3f1a7055fec8cb8a07d3b99e1c69c75359aca0ed3e87c45703bb6ce36759345"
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
    expect(() => validateContentCatalog(CONTENT_CATALOG)).not.toThrow();
    expect(() =>
      validateTechnologyPathCatalog(TECHNOLOGY_PATH_CATALOG)
    ).not.toThrow();
    expect(AUTOMATION_ITEMS).toHaveLength(25);
    expect(AUTOMATION_RESOURCE_NODES).toHaveLength(6);
    expect(AUTOMATION_BUILDINGS).toHaveLength(15);
    expect(AUTOMATION_RECIPES).toHaveLength(23);
    expect(AUTOMATION_TECHNOLOGY_DEFINITIONS).toHaveLength(18);
    expect(STEAM_TECHNOLOGY_DEFINITIONS).toHaveLength(20);
    expect(ELECTRIC_TECHNOLOGY_DEFINITIONS).toHaveLength(19);
    const publicIds = JSON.stringify(CONTENT_CATALOG) +
      JSON.stringify(TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
        ({ runtimePublicationAllowed }) => runtimePublicationAllowed
      ));
    for (const heldId of HELD_IDS) expect(publicIds).not.toContain(heldId);
  });

  it("applies the Steam repair and deterministic Automation guarantees", () => {
    expect(STEAM_RECIPES.find(({ id }) =>
      id === "recipe.steam.enzyme-catalyst"
    )).toMatchObject({
      input: [
        { itemId: "item.wood", amount: 2 },
        { itemId: "item.steam.hot-spring-brine", amount: 1 }
      ],
      output: [{ itemId: "item.steam.enzyme-catalyst", amount: 2 }],
      durationTicks: 120,
      processorBuildingIds: ["building.steam.catalytic-carbonizer"]
    });
    expect(MATERIAL_RESOURCE_DISTRIBUTION.version).toBe(11);
    const automationGuarantees = MATERIAL_RESOURCE_DISTRIBUTION.fixedPlacements
      .filter(({ resourceNodeId }) =>
        resourceNodeId === "resource-node.gold-surface" ||
        resourceNodeId.startsWith("resource-node.automation.")
      );
    expect(automationGuarantees).toHaveLength(15);
    expect(new Set(automationGuarantees.map(({ position }) =>
      `${position.x},${position.y}`
    )).size).toBe(15);
  });

  it("round trips the exact V12 tuple and preserves mismatched raw bytes", () => {
    const simulation = new Simulation(
      17,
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
    expect(restored.isResourceNodeVisible("resource-node.gold-surface"))
      .toBe(false);

    const drifted = JSON.parse(raw!);
    drifted.worldGenerationVersion = 8;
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

  it("evaluates manual era qualification from deterministic public facts", () => {
    const transition = MVP_CIVILIZATION_DEFINITION.advancedTransitions?.find(
      ({ transitionId }) => transitionId === "era-transition.electric-to-automation-v1"
    );
    expect(transition?.transitionId).toBe(
      "era-transition.electric-to-automation-v1"
    );
    const incomplete = advancedEraTransitionSnapshot(transition!, {
      activeEraId: "era.electric",
      completedTechnologyIds: [],
      buildingCounts: {},
      headquartersDeliveredByItem: {}
    });
    expect(incomplete.ready).toBe(false);
    expect(incomplete.requirements.every(({ satisfied }) => !satisfied))
      .toBe(true);

    const complete = advancedEraTransitionSnapshot(transition!, {
      activeEraId: "era.electric",
      completedTechnologyIds: [
        "technology.electric.gather.07-electrical-resource-atlas",
        "technology.electric.build.07-regional-electrification",
        "technology.electric.research.07-electrical-science-integration"
      ],
      buildingCounts: { "building.electric.electrification-hall": 1 },
      headquartersDeliveredByItem: {
        "item.electric.electrification-charter": 1
      }
    });
    expect(complete.ready).toBe(true);
    expect(complete.requirements.every(({ satisfied }) => satisfied)).toBe(true);
  });
});
