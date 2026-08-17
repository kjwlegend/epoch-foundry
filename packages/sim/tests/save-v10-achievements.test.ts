import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENT_SAVE_SCHEMA_VERSION,
  Simulation,
  decodeOrMigrateSaveGameV10,
  decodeSaveGameV10,
  encodeSaveGameV10,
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
  version: "achievement-save-test.technology.v1",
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
  categories: [{ categoryId: "achievement-category.test", localizationKey: "test", deterministicOrder: 1, definitionCount: 1 }],
  definitions: [{
    achievementId: "achievement.test.extracted",
    deterministicOrder: 1,
    labels: { zhCN: "采集", en: "Extracted" },
    localizationKey: "achievement.test.extracted.name",
    chronicleEntryKey: "achievement.test.extracted.chronicle",
    chronicleText: { zhCN: "采集完成。", en: null },
    categoryId: "achievement-category.test",
    eraId: "era.fireseed",
    scope: "world",
    visibility: "revealed",
    authorityTier: "CURRENT-EXECUTABLE",
    condition: { conditionKind: "event-first", metricId: "event.item-extracted", source: "DomainEvent", filter: {}, threshold: 1, unit: "count" },
    backfillPolicy: "no-backfill"
  }]
};

describe("SaveGame V10 achievement boundary", () => {
  it("round trips the authoritative achievement state without emitting restore events", () => {
    const simulation = new Simulation(
      42,
      BRIDGE_SIMULATION_CONTENT,
      createBridgeOptions(),
      { catalog: TECHNOLOGY },
      { catalog: ACHIEVEMENTS }
    );
    const raw = simulation.serializeSaveGameV10();
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw!).schemaVersion).toBe(ACHIEVEMENT_SAVE_SCHEMA_VERSION);
    const decoded = decodeSaveGameV10(raw!, CIVILIZATION_BRIDGE_DEFINITION, BRIDGE_SIMULATION_CONTENT, TECHNOLOGY, ACHIEVEMENTS);
    expect(encodeSaveGameV10(decoded, CIVILIZATION_BRIDGE_DEFINITION, BRIDGE_SIMULATION_CONTENT, TECHNOLOGY, ACHIEVEMENTS)).toBe(raw);
    const restored = Simulation.fromSaveGameV10(raw!, BRIDGE_SIMULATION_CONTENT, createBridgeOptions(), { catalog: TECHNOLOGY }, { catalog: ACHIEVEMENTS });
    expect(restored.drainAchievementEvents()).toEqual([]);
    expect(restored.achievementSnapshot()?.summary).toMatchObject({ completedTotal: 0, revealedTotal: 1 });
  });

  it("migrates V9 explicitly, preserves raw recovery, and leaves no-backfill history unavailable", () => {
    const v9Simulation = new Simulation(42, BRIDGE_SIMULATION_CONTENT, createBridgeOptions(), { catalog: TECHNOLOGY });
    const rawV9 = v9Simulation.serializeSaveGameV9();
    expect(rawV9).not.toBeNull();
    const migrated = decodeOrMigrateSaveGameV10(rawV9!, CIVILIZATION_BRIDGE_DEFINITION, BRIDGE_SIMULATION_CONTENT, TECHNOLOGY, ACHIEVEMENTS);
    expect(migrated.migratedFromSchemaVersion).toBe(9);
    expect(migrated.protectedRawBytes).toBe(rawV9);
    expect(migrated.save.achievementState.migrationReport.unverifiableAchievementIds).toEqual(["achievement.test.extracted"]);
    const restored = Simulation.fromSaveGameV10(rawV9!, BRIDGE_SIMULATION_CONTENT, createBridgeOptions(), { catalog: TECHNOLOGY }, { catalog: ACHIEVEMENTS });
    expect(restored.protectedImportedSaveRaw()).toBe(rawV9);
    expect(restored.drainAchievementEvents()).toEqual([]);
    expect(restored.achievementSnapshot()?.rows[0]).toMatchObject({ status: "unavailable", progress: null });
  });
});
