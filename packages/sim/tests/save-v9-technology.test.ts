import { describe, expect, it } from "vitest";
import {
  InvalidSaveGameV9Error,
  ProtectedV7SaveError,
  SaveGameV8MigrationRequiredError,
  Simulation,
  createTechnologyResearchState,
  decodeOrMigrateSaveGameV9,
  decodeSaveGameV9,
  encodeSaveGameV8,
  encodeSaveGameV9,
  type TechnologyResearchCatalog
} from "../src";
import {
  BRIDGE_SIMULATION_CONTENT,
  CIVILIZATION_BRIDGE_DEFINITION,
  createBridgeOptions
} from "./fixtures/civilization-bridge-definition";

const BASIC = "technology.fireseed.basic-construction" as const;
const CATALOG: TechnologyResearchCatalog = {
  version: "technology-save-test.v1",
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

describe("SaveGame V9 technology boundary", () => {
  it("migrates V8 explicitly, preserves raw bytes, and round trips V9", () => {
    const v8 = createV8();
    const rawV8 = encodeSaveGameV8(
      v8,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT
    );
    expect(() =>
      decodeSaveGameV9(
        rawV8,
        CIVILIZATION_BRIDGE_DEFINITION,
        BRIDGE_SIMULATION_CONTENT,
        CATALOG
      )
    ).toThrow(SaveGameV8MigrationRequiredError);
    const migrated = decodeOrMigrateSaveGameV9(
      rawV8,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      CATALOG
    );
    expect(migrated.migratedFromSchemaVersion).toBe(8);
    expect(migrated.protectedRawBytes).toBe(rawV8);
    expect(migrated.save.technologyCatalogVersion).toBe(CATALOG.version);
    expect(migrated.save.technologyResearch).toMatchObject({
      selectedTechnologyId: BASIC,
      completedTechnologyIds: [],
      contributions: []
    });
    const encoded = encodeSaveGameV9(
      migrated.save,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      CATALOG
    );
    const decoded = decodeSaveGameV9(
      encoded,
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      CATALOG
    );
    expect(
      encodeSaveGameV9(
        decoded,
        CIVILIZATION_BRIDGE_DEFINITION,
        BRIDGE_SIMULATION_CONTENT,
        CATALOG
      )
    ).toBe(encoded);
  });

  it("keeps V7 protected from the V9 path", () => {
    const rawV7 = JSON.stringify({ schemaVersion: 7 });
    expect(() =>
      decodeSaveGameV9(
        rawV7,
        CIVILIZATION_BRIDGE_DEFINITION,
        BRIDGE_SIMULATION_CONTENT,
        CATALOG
      )
    ).toThrow(ProtectedV7SaveError);
  });

  it("rejects a missing or mismatched catalog version with exact raw recovery", () => {
    const migrated = decodeOrMigrateSaveGameV9(
      encodeSaveGameV8(
        createV8(),
        CIVILIZATION_BRIDGE_DEFINITION,
        BRIDGE_SIMULATION_CONTENT
      ),
      CIVILIZATION_BRIDGE_DEFINITION,
      BRIDGE_SIMULATION_CONTENT,
      CATALOG
    ).save;
    for (const value of [
      { ...migrated, technologyCatalogVersion: "technology-save-test.old" },
      Object.fromEntries(Object.entries(migrated).filter(
        ([key]) => key !== "technologyCatalogVersion"
      ))
    ]) {
      const raw = JSON.stringify(value);
      let rejected: unknown;
      try {
        decodeSaveGameV9(
          raw,
          CIVILIZATION_BRIDGE_DEFINITION,
          BRIDGE_SIMULATION_CONTENT,
          CATALOG
        );
      } catch (error) {
        rejected = error;
      }
      expect(rejected).toBeInstanceOf(InvalidSaveGameV9Error);
      expect((rejected as InvalidSaveGameV9Error).rawBytes).toBe(raw);
    }
  });
});

function createV8() {
  const simulation = new Simulation(
    42,
    BRIDGE_SIMULATION_CONTENT,
    createBridgeOptions()
  );
  expect(createTechnologyResearchState(CATALOG).selectedTechnologyId).toBe(BASIC);
  const save = simulation.toSaveGameV8();
  if (!save) throw new Error("V8 bridge save is unavailable");
  return save;
}
