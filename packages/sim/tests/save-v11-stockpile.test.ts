import { describe, expect, it } from "vitest";
import {
  STOCKPILE_SAVE_SCHEMA_VERSION,
  InvalidSaveGameV11Error,
  Simulation,
  decodeOrMigrateSaveGameV11,
  decodeSaveGameV11,
  encodeSaveGameV11,
  type AchievementCatalog,
  type TechnologyResearchCatalog
} from "../src";
import {
  BRIDGE_SIMULATION_CONTENT,
  CIVILIZATION_BRIDGE_DEFINITION,
  createBridgeOptions
} from "./fixtures/civilization-bridge-definition";

const BASIC = "technology.fireseed.basic-construction" as const;
const TECHNOLOGY: TechnologyResearchCatalog = {
  version: "stockpile-save-test.technology.v1",
  initialSelectedTechnologyId: BASIC,
  definitions: [{
    id: BASIC,
    deterministicOrder: 0,
    eraId: "era.fireseed",
    branchId: "construction",
    tier: 1,
    prerequisiteIds: [],
    materialCosts: [{ itemId: "item.wood", amount: 6 }],
    durationTicks: 1200,
    grants: {
      buildingIds: [], recipeIds: [], itemIds: [], capabilityIds: [],
      projectIds: ["construction-project.headquarters.fireseed-awakening"],
      objectiveIds: [], settlementIds: []
    },
    authorityTier: "CURRENT-EXECUTABLE",
    runtimePublicationAllowed: true
  }]
};
const ACHIEVEMENTS: AchievementCatalog = {
  version: "achievement.current-executable.v1",
  categories: [],
  definitions: []
};

describe("SaveGame V11 stockpile boundary", () => {
  it("round trips stockpile and reservation authority without restore events", () => {
    const simulation = new Simulation(
      42,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      { catalog: TECHNOLOGY },
      { catalog: ACHIEVEMENTS }
    );
    const raw = simulation.serializeSaveGameV11();
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw!).schemaVersion).toBe(STOCKPILE_SAVE_SCHEMA_VERSION);
    const decoded = decodeSaveGameV11(
      raw!,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      TECHNOLOGY,
      ACHIEVEMENTS
    );
    expect(encodeSaveGameV11(
      decoded,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      TECHNOLOGY,
      ACHIEVEMENTS
    )).toBe(raw);
    const restored = Simulation.fromSaveGameV11(
      raw!,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      { catalog: TECHNOLOGY },
      { catalog: ACHIEVEMENTS }
    );
    expect(restored.serializeSaveGameV11()).toBe(raw);
    expect(restored.drainHeadquartersStockpileEvents()).toEqual([]);
    expect(restored.headquartersReservationSnapshots()).toHaveLength(1);
  });

  it("migrates V10 with cumulative history but mints zero stock and preserves raw bytes", () => {
    const simulation = new Simulation(
      73,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      { catalog: TECHNOLOGY },
      { catalog: ACHIEVEMENTS }
    );
    const rawV10 = simulation.serializeSaveGameV10()!;
    const migrated = decodeOrMigrateSaveGameV11(
      rawV10,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      TECHNOLOGY,
      ACHIEVEMENTS
    );
    expect(migrated.migratedFromSchemaVersion).toBe(10);
    expect(migrated.protectedRawBytes).toBe(rawV10);
    expect(Object.values(
      migrated.save.headquartersStockpile.onHandByItem
    ).every((amount) => amount === 0)).toBe(true);
    expect(migrated.save.headquartersStockpile.bootstrapTokens.every(
      ({ available }) => available === 0
    )).toBe(true);

    const restored = Simulation.fromSaveGameV11(
      rawV10,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      { catalog: TECHNOLOGY },
      { catalog: ACHIEVEMENTS }
    );
    expect(restored.protectedImportedSaveRaw()).toBe(rawV10);
    expect(restored.headquartersStockpileSnapshot().items.every(
      ({ onHand }) => onHand === 0
    )).toBe(true);
    expect(restored.drainHeadquartersStockpileEvents()).toEqual([]);
  });

  it("fails closed on invalid V11 accounting and retains exact raw recovery bytes", () => {
    const simulation = new Simulation(
      91,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      { catalog: TECHNOLOGY },
      { catalog: ACHIEVEMENTS }
    );
    const corrupted = JSON.parse(simulation.serializeSaveGameV11()!);
    corrupted.headquartersStockpile.onHandByItem["item.wood"] = 1;
    const raw = JSON.stringify(corrupted);
    try {
      decodeSaveGameV11(
        raw,
        CIVILIZATION_BRIDGE_DEFINITION,
        BRIDGE_SIMULATION_CONTENT,
        TECHNOLOGY,
        ACHIEVEMENTS
      );
      throw new Error("expected invalid V11 rejection");
    } catch (error) {
      expect(error).toBeInstanceOf(InvalidSaveGameV11Error);
      expect((error as InvalidSaveGameV11Error).rawBytes).toBe(raw);
    }
  });
});
