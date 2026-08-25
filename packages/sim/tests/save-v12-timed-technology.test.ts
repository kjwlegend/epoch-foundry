import { describe, expect, it } from "vitest";
import {
  InvalidSaveGameV12Error,
  Simulation,
  TIMED_RESEARCH_SAVE_SCHEMA_VERSION,
  decodeOrMigrateSaveGameV10,
  decodeOrMigrateSaveGameV11,
  decodeOrMigrateSaveGameV12,
  decodeSaveGameV12,
  encodeSaveGameV10,
  encodeSaveGameV11,
  encodeSaveGameV12,
  type AchievementCatalog,
  type TechnologyResearchCatalog
} from "../src";
import {
  BRIDGE_SIMULATION_CONTENT,
  CIVILIZATION_BRIDGE_DEFINITION,
  createBridgeOptions
} from "./fixtures/civilization-bridge-definition";
import {
  advanceUntil,
  placeBridgeWoodAndConverterRoutes
} from "./fixtures/civilization-bridge-route";

const BASIC = "technology.fireseed.basic-construction" as const;
const SECOND = "technology.fireseed.construction.test-second" as const;
const CATALOG: TechnologyResearchCatalog = {
  version: "timed-technology-test.v1",
  initialSelectedTechnologyId: BASIC,
  definitions: [
    definition(BASIC, 0, 3, 6),
    definition(SECOND, 1, 4, 1)
  ]
};
const ACHIEVEMENTS: AchievementCatalog = {
  version: "achievement.current-executable.v1",
  categories: [],
  definitions: []
};

describe("SaveGame V12 timed technology authority", () => {
  it("starts after funding without a free tick and grants only on the last tick", () => {
    const simulation = createSimulation(17);
    placeBridgeWoodAndConverterRoutes(simulation);
    selectBasicConstruction(simulation);
    advanceUntil(
      simulation,
      () => node(simulation, BASIC).researchState === "researching",
      "funded timed research"
    );
    expect(node(simulation, BASIC)).toMatchObject({
      durationTicks: 3,
      elapsedTicks: 0,
      remainingTicks: 3,
      progressPermille: 0,
      researchState: "researching",
      missingCosts: []
    });
    expect(simulation.drainTechnologyEvents().map(({ event }) => event.type))
      .toContain("technology.started");
    expect(simulation.isTechnologyCompleted(BASIC)).toBe(false);

    simulation.tickSteps(2);
    expect(node(simulation, BASIC)).toMatchObject({
      elapsedTicks: 2,
      remainingTicks: 1,
      progressPermille: 666
    });
    expect(simulation.isContentUnlocked(
      "construction-project.headquarters.fireseed-awakening"
    )).toBe(false);

    simulation.tickSteps(1);
    expect(simulation.isTechnologyCompleted(BASIC)).toBe(true);
    expect(simulation.drainTechnologyEvents().map(({ event }) => event.type))
      .toEqual(["technology.completed", "content.unlocked"]);
    expect(node(simulation, BASIC)).toMatchObject({
      elapsedTicks: 3,
      remainingTicks: 0,
      progressPermille: 1000,
      researchState: "completed"
    });
    expect(simulation.isContentUnlocked(
      "construction-project.headquarters.fireseed-awakening"
    )).toBe(true);
    expect(simulation.headquartersStockpileSnapshot().items.find(
      ({ itemId }) => itemId === "item.wood"
    )?.consumed).toBeGreaterThanOrEqual(6);
  });

  it("queues without reserving, switches without loss, and cancel releases reserve", () => {
    const simulation = createSimulation(23);
    placeBridgeWoodAndConverterRoutes(simulation);
    selectBasicConstruction(simulation);
    expect(simulation.executeTechnologyCommand({
      type: "technology.queue",
      technologyId: SECOND
    })?.ok).toBe(true);
    expect(simulation.technologyResearchSnapshot()?.queueTechnologyIds).toEqual([
      SECOND
    ]);
    expect(simulation.headquartersReservationSnapshots().filter(
      ({ purpose }) =>
        purpose.kind === "technology" && purpose.technologyId === SECOND
    )).toEqual([]);

    advanceUntil(
      simulation,
      () => node(simulation, BASIC).researchState === "researching",
      "basic research start"
    );
    simulation.tickSteps(1);
    const reservedBeforeSwitch = node(simulation, BASIC).reservedCosts;
    expect(simulation.executeTechnologyCommand({
      type: "technology.select",
      technologyId: SECOND
    })?.ok).toBe(true);
    expect(node(simulation, BASIC)).toMatchObject({
      researchState: "paused",
      elapsedTicks: 1,
      reservedCosts: reservedBeforeSwitch
    });

    const beforeCancel = simulation.headquartersStockpileSnapshot().items.find(
      ({ itemId }) => itemId === "item.wood"
    )!;
    expect(simulation.executeTechnologyCommand({
      type: "technology.cancel",
      technologyId: BASIC
    })?.ok).toBe(true);
    const afterCancel = simulation.headquartersStockpileSnapshot().items.find(
      ({ itemId }) => itemId === "item.wood"
    )!;
    expect(afterCancel.reserved).toBeLessThan(beforeCancel.reserved);
    expect(afterCancel.available).toBeGreaterThan(beforeCancel.available);
    expect(node(simulation, BASIC)).toMatchObject({
      researchState: "available",
      elapsedTicks: 0,
      reservationId: null
    });
  });

  it("activates the queue head after completion without advancing it", () => {
    const simulation = createSimulation(29);
    placeBridgeWoodAndConverterRoutes(simulation);
    selectBasicConstruction(simulation);
    expect(simulation.executeTechnologyCommand({
      type: "technology.queue",
      technologyId: SECOND
    })?.ok).toBe(true);
    advanceUntil(
      simulation,
      () => node(simulation, BASIC).researchState === "researching",
      "basic research start"
    );
    simulation.tickSteps(3);
    expect(simulation.technologyResearchSnapshot()?.activeTechnologyId).toBe(
      SECOND
    );
    expect(node(simulation, SECOND).elapsedTicks).toBe(0);
    advanceUntil(
      simulation,
      () => node(simulation, SECOND).researchState === "researching",
      "queued research funding"
    );
    expect(node(simulation, SECOND).elapsedTicks).toBe(0);
    simulation.tickSteps(1);
    expect(node(simulation, SECOND).elapsedTicks).toBe(1);
  });

  it("round trips V12 and deterministically continues without restore events", () => {
    const simulation = createSimulation(31);
    placeBridgeWoodAndConverterRoutes(simulation);
    selectBasicConstruction(simulation);
    advanceUntil(
      simulation,
      () => node(simulation, BASIC).researchState === "researching",
      "research start"
    );
    simulation.tickSteps(1);
    const raw = simulation.serializeSaveGameV12()!;
    expect(JSON.parse(raw).schemaVersion).toBe(
      TIMED_RESEARCH_SAVE_SCHEMA_VERSION
    );
    const decoded = decodeSaveGameV12(
      raw,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      CATALOG,
      ACHIEVEMENTS
    );
    expect(encodeSaveGameV12(
      decoded,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      CATALOG,
      ACHIEVEMENTS
    )).toBe(raw);
    const restored = Simulation.fromSaveGameV12(
      raw,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      { catalog: CATALOG },
      { catalog: ACHIEVEMENTS }
    );
    expect(restored.drainHeadquartersStockpileEvents()).toEqual([]);
    expect(restored.protectedImportedSaveRaw()).toBe(raw);
    simulation.tickSteps(1);
    restored.tickSteps(1);
    expect(restored.serializeSaveGameV12()).toBe(
      simulation.serializeSaveGameV12()
    );
  });

  it("migrates V11 at elapsed zero without minting or replaying events", () => {
    const simulation = createSimulation(47);
    selectBasicConstruction(simulation);
    const rawV11 = simulation.serializeSaveGameV11()!;
    const migrated = decodeOrMigrateSaveGameV12(
      rawV11,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      CATALOG,
      ACHIEVEMENTS
    );
    expect(migrated.migratedFromSchemaVersion).toBe(11);
    expect(migrated.protectedRawBytes).toBe(rawV11);
    expect(migrated.save.technologyResearchTiming.runs[0]).toMatchObject({
      technologyId: BASIC,
      elapsedTicks: 0,
      runState: "selected"
    });
    expect(Object.values(
      migrated.save.headquartersStockpile.onHandByItem
    ).every((amount) => amount === 0)).toBe(true);

    const restored = Simulation.fromSaveGameV12(
      rawV11,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      { catalog: CATALOG },
      { catalog: ACHIEVEMENTS }
    );
    expect(restored.protectedImportedSaveRaw()).toBe(rawV11);
    expect(restored.drainHeadquartersStockpileEvents()).toEqual([]);
  });

  it("chains persisted V9/V10/V11 selection into the V12 active timer", () => {
    const simulation = createSimulation(49);
    selectBasicConstruction(simulation);
    const rawV9 = simulation.serializeSaveGameV9()!;
    expect(JSON.parse(rawV9).technologyResearch.selectedTechnologyId).toBe(BASIC);
    const migratedV10 = decodeOrMigrateSaveGameV10(
      rawV9,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      CATALOG,
      ACHIEVEMENTS
    );
    expect(migratedV10.save.technologyResearch.selectedTechnologyId).toBe(BASIC);
    const rawV10 = encodeSaveGameV10(
      migratedV10.save,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      CATALOG,
      ACHIEVEMENTS
    );
    const migratedV11 = decodeOrMigrateSaveGameV11(
      rawV10,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      CATALOG,
      ACHIEVEMENTS
    );
    expect(migratedV11.save.technologyResearch.selectedTechnologyId).toBe(BASIC);
    const rawV11 = encodeSaveGameV11(
      migratedV11.save,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      CATALOG,
      ACHIEVEMENTS
    );
    const migratedV12 = decodeOrMigrateSaveGameV12(
      rawV11,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      CATALOG,
      ACHIEVEMENTS
    );
    expect(migratedV12.save.technologyResearchTiming).toMatchObject({
      activeTechnologyId: BASIC,
      queueTechnologyIds: [],
      runs: [{
        technologyId: BASIC,
        elapsedTicks: 0,
        runState: "selected",
        reservationId: expect.stringMatching(/^reservation\.v1\./)
      }]
    });
    expect(Object.values(migratedV12.save.headquartersStockpile.onHandByItem)
      .every((amount) => amount === 0)).toBe(true);
  });

  it("rejects duration drift and retains exact raw bytes", () => {
    const simulation = createSimulation(53);
    selectBasicConstruction(simulation);
    const corrupted = JSON.parse(simulation.serializeSaveGameV12()!);
    corrupted.technologyResearchTiming.runs[0].durationTicksAtStart += 1;
    const raw = JSON.stringify(corrupted);
    try {
      decodeSaveGameV12(
        raw,
        CIVILIZATION_BRIDGE_DEFINITION,
        BRIDGE_SIMULATION_CONTENT,
        CATALOG,
        ACHIEVEMENTS
      );
      throw new Error("expected V12 duration drift rejection");
    } catch (error) {
      expect(error).toBeInstanceOf(InvalidSaveGameV12Error);
      expect((error as InvalidSaveGameV12Error).rawBytes).toBe(raw);
    }
  });
});

function createSimulation(seed: number): Simulation {
  return new Simulation(
    seed,
    BRIDGE_SIMULATION_CONTENT,
    createBridgeOptions(),
    { catalog: CATALOG },
    { catalog: ACHIEVEMENTS }
  );
}

function node(simulation: Simulation, technologyId: typeof BASIC | typeof SECOND) {
  return simulation.technologyResearchSnapshot()!.nodes.find(
    (candidate) => candidate.technologyId === technologyId
  )!;
}

function selectBasicConstruction(simulation: Simulation): void {
  expect(simulation.executeTechnologyCommand({
    type: "technology.select",
    technologyId: BASIC
  })).toMatchObject({ ok: true });
}

function definition(
  id: typeof BASIC | typeof SECOND,
  deterministicOrder: number,
  durationTicks: number,
  woodAmount: number
): TechnologyResearchCatalog["definitions"][number] {
  return {
    id,
    deterministicOrder,
    eraId: "era.fireseed",
    branchId: "construction",
    tier: deterministicOrder + 1,
    prerequisiteIds: [],
    materialCosts: [{ itemId: "item.wood", amount: woodAmount }],
    durationTicks,
    grants: {
      buildingIds: id === SECOND ? ["building.extractor.forestry"] : [],
      recipeIds: [], itemIds: [], capabilityIds: [],
      projectIds: id === BASIC
        ? ["construction-project.headquarters.fireseed-awakening"]
        : [],
      objectiveIds: [], settlementIds: []
    },
    authorityTier: "CURRENT-EXECUTABLE",
    runtimePublicationAllowed: true
  };
}
