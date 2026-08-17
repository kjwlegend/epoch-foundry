import { describe, expect, it } from "vitest";
import {
  AchievementAuthority,
  achievementSnapshot,
  createAchievementState,
  migrateAchievementStateFromV9,
  type AchievementCatalog,
  type AchievementRuntimeFacts
} from "../src";

const CATALOG: AchievementCatalog = {
  version: "achievement.current-executable.v1",
  categories: [{
    categoryId: "achievement-category.test",
    localizationKey: "achievement.category.test",
    deterministicOrder: 1,
    definitionCount: 3
  }],
  definitions: [
    definition("achievement.test.first-extraction", 1, "event-first", "event.item-extracted", "no-backfill"),
    definition("achievement.test.belt-ten", 2, "peak-threshold", "stats.peak-valid-building-count-by-id", "current-state-only", 10, { buildingId: "building.belt" }),
    definition("achievement.test.wood", 3, "counter-threshold", "stats.item-extracted-by-item", "no-backfill", 1, { itemId: "item.wood" })
  ]
};

describe("achievement authority", () => {
  it("publishes stable completion order only after committed inputs", () => {
    const authority = new AchievementAuthority(CATALOG, createAchievementState());
    const result = authority.evaluate({
      facts: facts({ "building.belt": 10 }),
      events: [{
        source: "domain",
        event: { type: "item.extracted", buildingId: "building.extractor", itemId: "item.wood", position: { x: 1, y: 2 } }
      }]
    });
    expect(result.events.map(({ event }) => event.achievementId)).toEqual([
      "achievement.test.first-extraction",
      "achievement.test.belt-ten",
      "achievement.test.wood"
    ]);
    expect(result.events.map(({ eventId }) => eventId)).toEqual([1, 2, 3]);
    expect(authority.evaluate({ facts: facts({ "building.belt": 10 }), events: [] }).events).toEqual([]);
  });

  it("migrates only positive current facts and marks missing history unavailable", () => {
    const migrated = migrateAchievementStateFromV9(CATALOG, facts({ "building.belt": 10 }));
    expect(migrated.completed.map(({ achievementId }) => achievementId)).toEqual([
      "achievement.test.belt-ten"
    ]);
    expect(migrated.migrationReport.unverifiableAchievementIds).toEqual([
      "achievement.test.first-extraction",
      "achievement.test.wood"
    ]);
    const snapshot = achievementSnapshot(migrated, CATALOG, facts({ "building.belt": 10 }));
    expect(snapshot.rows.find(({ achievementId }) => achievementId === "achievement.test.wood")).toMatchObject({
      status: "unavailable",
      progress: null,
      unavailableReason: "history-not-recorded-before-achievements-v1"
    });
  });
});

function definition(
  achievementId: `achievement.${string}`,
  deterministicOrder: number,
  conditionKind: AchievementCatalog["definitions"][number]["condition"]["conditionKind"],
  metricId: string,
  backfillPolicy: "current-state-only" | "no-backfill",
  threshold = 1,
  filter: Readonly<Record<string, unknown>> = {}
): AchievementCatalog["definitions"][number] {
  return {
    achievementId,
    deterministicOrder,
    labels: { zhCN: achievementId, en: achievementId },
    localizationKey: `${achievementId}.name`,
    chronicleEntryKey: `${achievementId}.chronicle`,
    chronicleText: { zhCN: achievementId, en: null },
    categoryId: "achievement-category.test",
    eraId: "era.fireseed",
    scope: "world",
    visibility: "revealed",
    authorityTier: "CURRENT-EXECUTABLE",
    condition: { conditionKind, metricId, source: metricId, filter, threshold, unit: "count" },
    backfillPolicy
  };
}

function facts(buildingCounts: Readonly<Record<string, number>>): AchievementRuntimeFacts {
  return {
    tick: 12,
    delivered: 0,
    deliveredByItem: {},
    buildingCounts,
    buildingRuntimeKindById: {},
    distinctBuildingDefinitionIds: Object.keys(buildingCounts),
    completedTechnologyIds: [],
    selectedTechnologyId: null,
    technologyContributionFingerprint: "",
    unlockedContentIds: [],
    initiallyUnlockedContentIds: [],
    headquartersAwakened: false,
    constructionStarted: false,
    outpostEstablished: false,
    supplyQualified: false,
    eraQualified: false,
    activeEraId: "era.fireseed",
    hasOutputInTick: false,
    hasBlockedOutput: false
  };
}
