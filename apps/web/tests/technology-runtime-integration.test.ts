import { describe, expect, it } from "vitest";
import {
  CONTENT_CATALOG,
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG,
  MVP_SCENARIO,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT
} from "@fluxloom/content";
import { Simulation, TECHNOLOGY_SAVE_SCHEMA_VERSION } from "@fluxloom/sim";
import { projectBuildCatalog } from
  "../src/application/controllers/build-catalog-projection";
import {
  MVP_V9_SIMULATION_PROFILE,
  MVP_V12_SIMULATION_PROFILE
} from
  "../src/application/session/save-exchange";

const HABITAT_READING =
  "technology.fireseed.gather.01-habitat-reading";
const HAND_SAMPLING =
  "technology.fireseed.gather.02-hand-sampling";
const RIVER_CLAY_EXTRACTOR =
  "building.fireseed.extractor-river-clay";

describe("Web technology Runtime profile", () => {
  it("injects Content technology options for new, V9 restore, and V8 migration paths", () => {
    const fresh = MVP_V9_SIMULATION_PROFILE.createSimulation();
    expect(fresh.technologyResearchSnapshot()?.nodes).toHaveLength(
      TECHNOLOGY_RESEARCH_CATALOG.definitions.length
    );
    expect(fresh.technologyResearchSnapshot()?.catalogVersion)
      .toBe(TECHNOLOGY_RESEARCH_CATALOG.version);

    const serialized = MVP_V9_SIMULATION_PROFILE.serializeSimulation(fresh);
    expect(JSON.parse(serialized)).toMatchObject({
      schemaVersion: TECHNOLOGY_SAVE_SCHEMA_VERSION,
      technologyResearch: expect.any(Object)
    });
    expect(MVP_V9_SIMULATION_PROFILE.simulationFromSerialized(serialized)
      .technologyResearchSnapshot()?.nodes).toHaveLength(
        TECHNOLOGY_RESEARCH_CATALOG.definitions.length
      );

    const v8 = new Simulation(
      42,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    ).serializeSaveGameV8();
    expect(v8).not.toBeNull();
    const migrated = MVP_V9_SIMULATION_PROFILE.simulationFromSerialized(v8!);
    expect(migrated.technologyResearchSnapshot()?.nodes).toHaveLength(
      TECHNOLOGY_RESEARCH_CATALOG.definitions.length
    );
    expect(migrated.protectedImportedSaveRaw()).toBe(v8);
    const migratedV9 = MVP_V9_SIMULATION_PROFILE.serializeSimulation(migrated);
    expect(JSON.parse(migratedV9)).toMatchObject({ schemaVersion: 9 });
    expect(JSON.parse(MVP_V9_SIMULATION_PROFILE.createExport(
      "V9 Workshop",
      migratedV9
    ).serialized)).toMatchObject({
      format: "fluxloom-save-export",
      exportVersion: 1,
      slotName: "V9 Workshop",
      save: { schemaVersion: 9 }
    });
  });

  it("executes selection through the public Simulation command", () => {
    const simulation = MVP_V12_SIMULATION_PROFILE.createSimulation();
    const result = simulation.executeTechnologyCommand({
      type: "technology.select",
      technologyId: "technology.fireseed.basic-construction"
    });
    expect(result).toMatchObject({ ok: true });
    expect(result?.snapshot.activeTechnologyId)
      .toBe("technology.fireseed.basic-construction");
  });

  it("keeps ROADMAP selection fail-closed in Sim", () => {
    const simulation = MVP_V12_SIMULATION_PROFILE.createSimulation();
    expect(simulation.executeTechnologyCommand({
      type: "technology.select",
      technologyId: "technology.fireseed.gather.06-steady-extraction"
    })).toMatchObject({
      ok: false,
      reason: "technology-not-executable"
    });
  });

  it("projects a completed technology grant into the build catalog, placement, and restore path", () => {
    const simulation = MVP_V12_SIMULATION_PROFILE.createSimulation();
    connectBootstrapResourcesToHeadquarters(simulation);
    completeTechnologyFromWorld(simulation, HABITAT_READING);
    completeTechnologyFromWorld(simulation, HAND_SAMPLING);

    const unlockedContentIds =
      simulation.summarySnapshot().progression.unlockedContentIds;
    expect(unlockedContentIds).toContain(RIVER_CLAY_EXTRACTOR);
    expect(
      simulation.snapshot().progression.unlockedContentIds
    ).toContain(RIVER_CLAY_EXTRACTOR);

    const catalog = projectBuildCatalog({
      catalog: CONTENT_CATALOG,
      activeEraId: "era.fireseed",
      eraOrder: TECHNOLOGY_PATH_CATALOG.deterministicOrder.era,
      technologyDefinitions: TECHNOLOGY_RESEARCH_CATALOG.definitions,
      unlockedContentIds
    });
    const entry = catalog.categories
      .flatMap(({ groups }) => groups)
      .flatMap(({ entries }) => entries)
      .find(({ buildingId }) => buildingId === RIVER_CLAY_EXTRACTOR);
    expect(entry).toMatchObject({
      availability: "available",
      domainUnlocked: true,
      selectable: true
    });

    for (let tick = 0; tick < 2_000; tick += 1) {
      if (simulation.buildingAffordabilitySnapshot(
        RIVER_CLAY_EXTRACTOR
      )?.affordable) break;
      simulation.tickSteps(1);
    }

    const riverClay = simulation.worldSnapshot(
      MVP_SCENARIO.playableBounds
    ).resourceNodes.find(
      ({ resourceNodeId }) =>
        resourceNodeId === "resource-node.fireseed.river-clay"
    );
    expect(riverClay).toBeDefined();
    expect(simulation.placeBuilding(
      RIVER_CLAY_EXTRACTOR,
      riverClay!.position,
      0
    )).toMatchObject({ ok: true });

    const restored = MVP_V12_SIMULATION_PROFILE.simulationFromSerialized(
      MVP_V12_SIMULATION_PROFILE.serializeSimulation(simulation)
    );
    expect(
      restored.summarySnapshot().progression.unlockedContentIds
    ).toContain(RIVER_CLAY_EXTRACTOR);
    expect(restored.getBuilding(riverClay!.position)?.buildingId)
      .toBe(RIVER_CLAY_EXTRACTOR);
  }, 120_000);
});

function connectBootstrapResourcesToHeadquarters(
  simulation: Simulation
): void {
  expect(simulation.placeBuilding(
    "building.extractor",
    MVP_SCENARIO.requiredWoodSource.position,
    1
  )).toMatchObject({ ok: true });
  for (let x = -5; x <= -2; x += 1) {
    expect(simulation.placeBuilding(
      "building.belt",
      { x, y: 0 },
      1
    )).toMatchObject({ ok: true });
  }
  for (let tick = 0; tick < 2_000; tick += 1) {
    if (simulation.buildingAffordabilitySnapshot(
      "building.extractor"
    )?.affordable) break;
    simulation.tickSteps(1);
  }
  expect(simulation.buildingAffordabilitySnapshot(
    "building.extractor"
  )?.affordable).toBe(true);
  expect(simulation.placeBuilding(
    "building.extractor",
    { x: 0, y: -7 },
    2
  )).toMatchObject({ ok: true });
  for (let y = -6; y <= -2; y += 1) {
    for (let tick = 0; tick < 2_000; tick += 1) {
      if (simulation.buildingAffordabilitySnapshot(
        "building.belt"
      )?.affordable) break;
      simulation.tickSteps(1);
    }
    expect(simulation.placeBuilding(
      "building.belt",
      { x: 0, y },
      2
    )).toMatchObject({ ok: true });
  }
}

function completeTechnologyFromWorld(
  simulation: Simulation,
  technologyId: `technology.${string}`
): void {
  expect(simulation.executeTechnologyCommand({
    type: "technology.select",
    technologyId
  })).toMatchObject({ ok: true });
  for (let tick = 0; tick < 40_000; tick += 20) {
    if (simulation.isTechnologyCompleted(technologyId)) break;
    simulation.tickSteps(20);
  }
  expect(simulation.isTechnologyCompleted(technologyId)).toBe(true);
}
