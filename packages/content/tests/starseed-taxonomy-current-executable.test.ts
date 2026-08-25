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
  STARSEED_BUILDINGS,
  STARSEED_CURRENT_EXECUTABLE_SHA256,
  STARSEED_ITEMS,
  STARSEED_RECIPES,
  STARSEED_RESOURCE_NODES,
  STARSEED_TECHNOLOGY_DEFINITIONS,
  TECHNOLOGY_BRANCH_TAXONOMY_V3_SHA256,
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG,
  validateContentCatalog,
  validateTechnologyPathCatalog
} from "../src";

const FINAL_VERSION =
  "materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening";

describe("Starseed current executable with technology taxonomy v3", () => {
  it("publishes only the exact CURRENT Starseed slice on the bumped tuple", () => {
    expect(STARSEED_CURRENT_EXECUTABLE_SHA256).toBe(
      "ee2055f1cbc5203b977ea947bdf20e7d1dd9159da6f541bc318f7db27091a38b"
    );
    expect(TECHNOLOGY_BRANCH_TAXONOMY_V3_SHA256).toBe(
      "2e5cd36437a75f471e72351a9e10179b3879a9965aaf7befe688556053c1871e"
    );
    expect(CONTENT_CATALOG.contentVersion).toBe(FINAL_VERSION);
    expect(MVP_CIVILIZATION_DEFINITION).toMatchObject({
      contentVersion: FINAL_VERSION,
      rulesetVersion: FINAL_VERSION,
      scenarioId:
        "scenario.mvp.fireseed-frontier-steam-electric-automation-planetary-starseed-100x100",
      scenarioVersion: 9,
      worldGenerationVersion: 11
    });
    expect(TECHNOLOGY_RESEARCH_CATALOG.version).toBe(
      "technology-path.current-executable.seven-era-taxonomy-v3-fireseed-cost-progression-speed-effects-outpost-early-v2"
    );
    expect(STARSEED_RESOURCE_NODES).toHaveLength(6);
    expect(STARSEED_ITEMS).toHaveLength(29);
    expect(STARSEED_BUILDINGS).toHaveLength(14);
    expect(STARSEED_RECIPES).toHaveLength(26);
    expect(STARSEED_TECHNOLOGY_DEFINITIONS).toHaveLength(20);
    expect(() => validateContentCatalog(CONTENT_CATALOG)).not.toThrow();
    expect(() => validateTechnologyPathCatalog(TECHNOLOGY_PATH_CATALOG))
      .not.toThrow();

    const publicRuntime = JSON.stringify(CONTENT_CATALOG) +
      JSON.stringify(TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
        ({ runtimePublicationAllowed }) => runtimePublicationAllowed
      ));
    for (const heldId of [
      "building.starseed.seed-vault-complex",
      "building.starseed.starseed-gantry",
      "building.starseed.stellar-ice-drill",
      "technology.starseed.build.07-starseed-ark-engineering",
      "technology.starseed.battle.01-vacuum-leak-detection"
    ]) {
      expect(publicRuntime).not.toContain(heldId);
    }
  });

  it("uses v11 deterministic fixed guarantees inside the 100 by 100 world", () => {
    expect(MATERIAL_RESOURCE_DISTRIBUTION.version).toBe(11);
    const guarantees = MATERIAL_RESOURCE_DISTRIBUTION.fixedPlacements.filter(
      ({ resourceNodeId }) => resourceNodeId.startsWith("resource-node.starseed.")
    );
    expect(guarantees).toHaveLength(13);
    expect(guarantees.map(({ resourceNodeId, position }) => [
      resourceNodeId,
      position.x,
      position.y
    ])).toEqual([
      ["resource-node.starseed.regolith-simulant", -14, -28],
      ["resource-node.starseed.regolith-simulant", -13, -28],
      ["resource-node.starseed.helium-3", -6, -28],
      ["resource-node.starseed.helium-3", -5, -28],
      ["resource-node.starseed.superconductive-ore", 0, -28],
      ["resource-node.starseed.stellar-ice", -14, -18],
      ["resource-node.starseed.stellar-ice", -14, -17],
      ["resource-node.starseed.vacuum-ceramic-dust", -6, -18],
      ["resource-node.starseed.vacuum-ceramic-dust", -6, -17],
      ["resource-node.starseed.archive-culture", -1, -18],
      ["resource-node.starseed.archive-culture", 0, -18],
      ["resource-node.starseed.archive-culture", -1, -17],
      ["resource-node.starseed.archive-culture", 0, -17]
    ]);
    expect(new Set(guarantees.map(({ position }) =>
      `${position.x},${position.y}`)).size).toBe(13);
  });

  it("keeps all twenty Starseed technologies reachable by deterministic material closure", () => {
    const nodes = TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
      ({ eraId }) => eraId === "era.starseed"
    );
    expect(nodes).toHaveLength(28);
    expect(Object.fromEntries([
      "gathering",
      "construction",
      "materials",
      "logistics",
      "research",
      "combat"
    ].map((branchId) => [branchId, nodes.filter((node) =>
      node.branchId === branchId).length]))).toEqual({
        gathering: 7,
        construction: 5,
        materials: 4,
        logistics: 2,
        research: 3,
        combat: 7
      });

    const obtainableItems = new Set(
      CONTENT_CATALOG.items.filter(({ id }) =>
        !id.startsWith("item.starseed.")).map(({ id }) => id)
    );
    const completed = new Set<string>();
    const pending = new Map(
      nodes.filter(({ runtimePublicationAllowed }) =>
        runtimePublicationAllowed).map((definition) =>
          [definition.id, definition])
    );
    while (pending.size > 0) {
      const ready = [...pending.values()].filter((definition) =>
        definition.prerequisiteIds.every((id) =>
          !id.startsWith("technology.starseed.") || completed.has(id)) &&
        definition.materialCosts.every(({ itemId }) =>
          obtainableItems.has(itemId))
      );
      if (ready.length === 0) break;
      for (const definition of ready) {
        pending.delete(definition.id);
        completed.add(definition.id);
        definition.grants.itemIds.forEach((itemId) =>
          obtainableItems.add(itemId as `item.${string}`));
      }
    }
    expect([...pending.keys()]).toEqual([]);
    expect(completed.size).toBe(20);
    for (const building of STARSEED_BUILDINGS) {
      expect(building.buildCost?.every(({ itemId }) =>
        obtainableItems.has(itemId))).toBe(true);
    }
  });

  it("activates Planetary to Starseed only after exact public facts", () => {
    const transition = MVP_CIVILIZATION_DEFINITION.advancedTransitions?.at(-1);
    expect(transition?.transitionId).toBe(
      "era-transition.planetary-to-starseed-v1"
    );
    const snapshot = advancedEraTransitionSnapshot(transition!, {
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
    expect(snapshot).toMatchObject({
      ready: true,
      commitGrants: {
        revealedResourceNodeIds: [
          "resource-node.starseed.regolith-simulant",
          "resource-node.starseed.helium-3"
        ],
        initialSelectedTechnologyId:
          "technology.starseed.gather.01-regolith-harvesting"
      }
    });
  });

  it("round trips V12 and protects raw bytes when an old tuple is supplied", () => {
    const simulation = new Simulation(
      47,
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

    const drifted = JSON.parse(raw!);
    drifted.technologyResearchTiming.catalogVersion =
      "technology-path.current-executable.fireseed-frontier-steam-electric-automation-planetary-starseed-v1";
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
