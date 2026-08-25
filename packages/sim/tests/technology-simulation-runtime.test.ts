import { describe, expect, it } from "vitest";
import {
  Simulation,
  type AchievementCatalog,
  type SimulationTechnologyOptions,
  type TechnologyCommand,
  type TechnologyResearchCatalog
} from "../src";
import {
  BRIDGE_SIMULATION_CONTENT,
  createBridgeOptions
} from "./fixtures/civilization-bridge-definition";
import {
  advanceUntil,
  placeBridgeWoodAndConverterRoutes
} from "./fixtures/civilization-bridge-route";

const BASIC = "technology.fireseed.basic-construction" as const;
const SECOND = "technology.fireseed.construction.test-second" as const;
type Equal<First, Second> =
  (<Value>() => Value extends First ? 1 : 2) extends
  (<Value>() => Value extends Second ? 1 : 2)
    ? true
    : false;
const TECHNOLOGY_COMMAND_SURFACE_IS_EXACT: Equal<
  TechnologyCommand["type"],
  | "technology.select"
  | "technology.pause"
  | "technology.queue"
  | "technology.cancel"
> = true;

const CATALOG: TechnologyResearchCatalog = {
  version: "technology-simulation-runtime-test.v1",
  initialSelectedTechnologyId: BASIC,
  definitions: [
    definition(BASIC, 0, []),
    definition(SECOND, 1, [])
  ]
};

const TECHNOLOGY_OPTIONS: SimulationTechnologyOptions = { catalog: CATALOG };
const ACHIEVEMENTS: AchievementCatalog = {
  version: "achievement.current-executable.v1",
  categories: [],
  definitions: []
};

describe("Simulation technology runtime authority", () => {
  it("owns query and select commands using the civilization era gate", () => {
    const simulation = new Simulation(
      42,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      TECHNOLOGY_OPTIONS
    );

    expect(simulation.technologyResearchSnapshot()).toMatchObject({
      catalogVersion: CATALOG.version,
      activeTechnologyId: null,
      completedTechnologyIds: []
    });
    expect(TECHNOLOGY_COMMAND_SURFACE_IS_EXACT).toBe(true);
    expect(Object.keys(simulation.technologyResearchSnapshot()!)).toEqual([
      "catalogVersion",
      "activeTechnologyId",
      "queueTechnologyIds",
      "completedTechnologyIds",
      "nodes"
    ]);
    expect("selectedTechnologyId" in simulation.technologyResearchSnapshot()!)
      .toBe(false);
    const selected = simulation.executeTechnologyCommand({
      type: "technology.select",
      technologyId: SECOND
    });
    expect(selected).toMatchObject({
      ok: true,
      events: [
        {
          tick: 0,
          event: {
            type: "technology.selection-changed",
            previousTechnologyId: null,
            technologyId: SECOND
          }
        }
      ],
      snapshot: { activeTechnologyId: SECOND }
    });
    expect(simulation.technologyResearchSnapshot()?.activeTechnologyId).toBe(
      SECOND
    );
  });

  it("round trips selected state through the Simulation V9 API and migrates V8", () => {
    const simulation = new Simulation(
      73,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      TECHNOLOGY_OPTIONS
    );
    expect(simulation.executeTechnologyCommand({
      type: "technology.select",
      technologyId: SECOND
    })?.ok).toBe(true);

    const rawV9 = simulation.serializeSaveGameV9();
    expect(rawV9).toBeTruthy();
    const restoredV9 = Simulation.fromSaveGameV9(
      rawV9!,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      TECHNOLOGY_OPTIONS
    );
    expect(restoredV9.technologyResearchSnapshot()?.activeTechnologyId).toBe(
      SECOND
    );
    expect(restoredV9.serializeSaveGameV9()).toBe(rawV9);
    expect(restoredV9.protectedImportedSaveRaw()).toBe(rawV9);

    const inconsistent = JSON.parse(rawV9!);
    inconsistent.technologyResearch.contributions = [{
      technologyId: BASIC,
      items: [{ itemId: "item.wood", amount: 1 }]
    }];
    const restoredLegacyContribution = Simulation.fromSaveGameV9(
      JSON.stringify(inconsistent),
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      TECHNOLOGY_OPTIONS
    );
    expect(restoredLegacyContribution.technologyResearchSnapshot()?.nodes.find(
      ({ technologyId }) => technologyId === BASIC
    )?.contributions).toEqual([{ itemId: "item.wood", amount: 1 }]);
    expect(restoredLegacyContribution.headquartersStockpileSnapshot().items.find(
      ({ itemId }) => itemId === "item.wood"
    )).toMatchObject({ onHand: 0, available: 0, reserved: 0 });

    const rawV8 = simulation.serializeSaveGameV8();
    expect(rawV8).toBeTruthy();
    const migratedV8 = Simulation.fromSaveGameV9(
      rawV8!,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      TECHNOLOGY_OPTIONS
    );
    expect(migratedV8.technologyResearchSnapshot()?.activeTechnologyId).toBe(
      null
    );
    expect(migratedV8.protectedImportedSaveRaw()).toBe(rawV8);
    expect(JSON.parse(migratedV8.serializeSaveGameV9()!).schemaVersion).toBe(9);
  });

  it("keeps the wood objective as a funding milestone without instant grants", () => {
    const simulation = new Simulation(
      91,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      TECHNOLOGY_OPTIONS
    );
    expect(simulation.executeTechnologyCommand({
      type: "technology.select",
      technologyId: BASIC
    })?.ok).toBe(true);
    placeBridgeWoodAndConverterRoutes(simulation);
    advanceUntil(
      simulation,
      () => (simulation.deliveredByItem["item.wood"] ?? 0) >= 2,
      "two real wood deliveries"
    );
    expect(
      simulation.technologyResearchSnapshot()?.nodes.find(
        ({ technologyId }) => technologyId === BASIC
      )
    ).toMatchObject({
      status: "active",
      contributions: [{ itemId: "item.wood", amount: 2 }],
      remainingCosts: [{ itemId: "item.wood", amount: 4 }]
    });

    advanceUntil(
      simulation,
      () => simulation.technologyResearchSnapshot()?.nodes.find(
        ({ technologyId }) => technologyId === BASIC
      )?.researchState === "researching",
      "authoritative timed research start"
    );
    expect(simulation.civilizationRequirements()?.technologyCompleted)
      .toBe(false);
    expect(simulation.technologyResearchSnapshot()).toMatchObject({
      activeTechnologyId: BASIC,
      completedTechnologyIds: []
    });
    expect(simulation.technologyResearchSnapshot()?.nodes.find(
      ({ technologyId }) => technologyId === BASIC
    )).toMatchObject({ researchState: "researching", elapsedTicks: 0 });
    simulation.tickSteps(1200);
    expect(simulation.isTechnologyCompleted(BASIC)).toBe(true);
    expect(simulation.civilizationRequirements()?.technologyCompleted)
      .toBe(true);
    expect(simulation.drainCivilizationEvents().filter(
      ({ event }) => event.type === "technology.completed"
    )).toHaveLength(1);
  });

  it("requires every executable Fireseed technology before headquarters awakening can be authorized", () => {
    const simulation = new Simulation(
      92,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      TECHNOLOGY_OPTIONS
    );
    expect(simulation.executeTechnologyCommand({
      type: "technology.select",
      technologyId: BASIC
    })?.ok).toBe(true);
    placeBridgeWoodAndConverterRoutes(simulation);
    advanceUntil(
      simulation,
      () => simulation.isTechnologyCompleted(BASIC),
      "basic construction completion"
    );
    expect(simulation.authorizeCivilizationConstruction(
      "construction-project.headquarters.fireseed-awakening"
    )).toMatchObject({ ok: false, reason: "technology-required" });

    expect(simulation.executeTechnologyCommand({
      type: "technology.select",
      technologyId: SECOND
    })?.ok).toBe(true);
    advanceUntil(
      simulation,
      () => simulation.isTechnologyCompleted(SECOND),
      "second Fireseed technology completion"
    );
    expect(simulation.authorizeCivilizationConstruction(
      "construction-project.headquarters.fireseed-awakening"
    )).toMatchObject({ ok: true });
  });

  it("books physical HQ deliveries before consuming a selected research reservation", () => {
    const simulation = new Simulation(
      119,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      TECHNOLOGY_OPTIONS,
      { catalog: ACHIEVEMENTS }
    );
    expect(simulation.executeTechnologyCommand({
      type: "technology.select",
      technologyId: SECOND
    })?.ok).toBe(true);
    placeBridgeWoodAndConverterRoutes(simulation);

    advanceUntil(
      simulation,
      () => simulation.isTechnologyCompleted(SECOND),
      "selected research funded by a physical HQ delivery"
    );

    expect(simulation.technologyResearchSnapshot()).toMatchObject({
      activeTechnologyId: null,
      completedTechnologyIds: [SECOND]
    });
    expect(simulation.deliveredByItem["item.wood-plank"]).toBeGreaterThanOrEqual(1);
    const plankStock = simulation.headquartersStockpileSnapshot().items.find(
      ({ itemId }) => itemId === "item.wood-plank"
    )!;
    expect(plankStock).toMatchObject({
      reserved: 0,
      consumed: 1
    });
    expect(plankStock.onHand).toBe(plankStock.cumulativeDelivered - 1);
    expect(simulation.isContentUnlocked("building.extractor.forestry"))
      .toBe(true);
    expect(simulation.summarySnapshot().progression.unlockedContentIds)
      .toContain("building.extractor.forestry");
    expect(simulation.snapshot().progression.unlockedContentIds)
      .toContain("building.extractor.forestry");

    const raw = simulation.serializeSaveGameV12();
    expect(raw).toBeTruthy();
    const restored = Simulation.fromSaveGameV12(
      raw!,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      TECHNOLOGY_OPTIONS,
      { catalog: ACHIEVEMENTS }
    );
    expect(restored.isTechnologyCompleted(SECOND)).toBe(true);
    expect(restored.deliveredByItem["item.wood-plank"]).toBe(
      simulation.deliveredByItem["item.wood-plank"]
    );
    expect(restored.serializeSaveGameV12()).toBe(raw);
  });

  it("fails closed when no Content technology catalog was injected", () => {
    const simulation = new Simulation(
      42,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions()
    );
    expect(simulation.technologyResearchSnapshot()).toBeNull();
    expect(simulation.executeTechnologyCommand({
      type: "technology.select",
      technologyId: BASIC
    })).toBeNull();
    expect(simulation.serializeSaveGameV9()).toBeNull();
  });
});

function definition(
  id: typeof BASIC | typeof SECOND,
  deterministicOrder: number,
  prerequisiteIds: readonly (typeof BASIC | typeof SECOND)[]
): TechnologyResearchCatalog["definitions"][number] {
  return {
    id,
    deterministicOrder,
    eraId: "era.fireseed",
    branchId: "construction",
    tier: deterministicOrder + 1,
    prerequisiteIds,
    materialCosts: id === BASIC
      ? [{ itemId: "item.wood", amount: 6 }]
      : [{ itemId: "item.wood-plank", amount: 1 }],
    durationTicks: 1200,
    grants: {
      buildingIds: id === SECOND
        ? ["building.extractor.forestry"]
        : [],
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
