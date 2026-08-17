import type {
  AchievementCatalog,
  AchievementId,
  AchievementMigrationReport,
  AchievementRuntimeFacts,
  AchievementState
} from "../domain/achievement-model";

export function createAchievementState(tick = 0): AchievementState {
  return freezeState({
    stateVersion: 1,
    origin: "new-world-v10",
    activationTick: tick,
    nextEventId: 1,
    lastCompletionTick: null,
    nextSequenceInTick: 0,
    completed: [],
    beltPeakByBuildingId: {},
    extractedByItem: {},
    armedOutputBlockedBuildingKeys: [],
    noBlockWindow: {
      startTick: tick,
      qualifiedTicks: 0,
      witnessedOutput: false,
      lastEvaluatedTick: tick
    },
    researchSwitchWitness: {
      sourceTechnologyId: null,
      contributionFingerprint: null,
      targetTechnologyId: null
    },
    migrationReport: {
      migratedFromSchemaVersion: null,
      backfilledAchievementIds: [],
      unverifiableAchievementIds: []
    }
  });
}

export function migrateAchievementStateFromV9(
  catalog: AchievementCatalog,
  facts: AchievementRuntimeFacts
): AchievementState {
  const backfilled: AchievementId[] = [];
  const unverifiable: AchievementId[] = [];
  for (const definition of catalog.definitions) {
    if (definition.backfillPolicy === "no-backfill") {
      unverifiable.push(definition.achievementId);
      continue;
    }
    if (positiveCurrentStateProof(definition.condition.metricId, definition.condition.filter, definition.condition.threshold, facts)) {
      backfilled.push(definition.achievementId);
    } else {
      unverifiable.push(definition.achievementId);
    }
  }
  const migrationReport: AchievementMigrationReport = {
    migratedFromSchemaVersion: 9,
    backfilledAchievementIds: [...backfilled],
    unverifiableAchievementIds: [...unverifiable]
  };
  return freezeState({
    ...createAchievementState(facts.tick),
    origin: "migrated-v9",
    completed: backfilled.map((achievementId, sequenceInTick) => {
      const definition = catalog.definitions.find((candidate) => candidate.achievementId === achievementId)!;
      return {
        achievementId,
        completedTick: facts.tick,
        sequenceInTick,
        metricId: definition.condition.metricId,
        provenance: "backfill-current-state" as const
      };
    }),
    lastCompletionTick: backfilled.length > 0 ? facts.tick : null,
    nextSequenceInTick: backfilled.length,
    beltPeakByBuildingId: { "building.belt": facts.buildingCounts["building.belt"] ?? 0 },
    migrationReport
  });
}

export function validateAchievementState(
  value: AchievementState,
  catalog: AchievementCatalog
): AchievementState {
  if (
    !value ||
    value.stateVersion !== 1 ||
    !["new-world-v10", "migrated-v9"].includes(value.origin) ||
    !Number.isSafeInteger(value.activationTick) || value.activationTick < 0 ||
    !Number.isSafeInteger(value.nextEventId) || value.nextEventId <= 0 ||
    !Array.isArray(value.completed) ||
    !Array.isArray(value.armedOutputBlockedBuildingKeys)
  ) {
    throw new Error("Achievement state is malformed");
  }
  const definitions = new Map(catalog.definitions.map((entry) => [entry.achievementId, entry]));
  const completedIds = new Set<string>();
  let previousOrder = -1;
  for (const record of value.completed) {
    const definition = definitions.get(record.achievementId);
    if (!definition || completedIds.has(record.achievementId)) {
      throw new Error("Achievement completion references an unknown or duplicate definition");
    }
    if (!Number.isSafeInteger(record.completedTick) || record.completedTick < 0 ||
        !Number.isSafeInteger(record.sequenceInTick) || record.sequenceInTick < 0 ||
        record.metricId !== definition.condition.metricId) {
      throw new Error("Achievement completion record is invalid");
    }
    if (definition.deterministicOrder <= previousOrder) {
      throw new Error("Achievement completions must use catalog order");
    }
    completedIds.add(record.achievementId);
    previousOrder = definition.deterministicOrder;
  }
  validateCounterRecord(value.beltPeakByBuildingId, "achievement belt peak");
  validateCounterRecord(value.extractedByItem, "achievement extraction counter");
  return freezeState(value);
}

function positiveCurrentStateProof(
  metricId: string,
  filter: Readonly<Record<string, unknown>>,
  threshold: number,
  facts: AchievementRuntimeFacts
): boolean {
  switch (metricId) {
    case "event.building-placed": {
      const buildingId = typeof filter.buildingId === "string" ? filter.buildingId : null;
      if (buildingId) return (facts.buildingCounts[buildingId] ?? 0) >= threshold;
      const runtimeKind = typeof filter.runtimeKind === "string" ? filter.runtimeKind : null;
      return runtimeKind ? facts.distinctBuildingDefinitionIds.some((id) => facts.buildingRuntimeKindById[id] === runtimeKind) : false;
    }
    case "event.item-delivered":
    case "stats.delivered-total": return facts.delivered >= threshold;
    case "event.technology-selection-changed": return facts.selectedTechnologyId !== null;
    case "event.technology-contribution-accepted": return facts.technologyContributionFingerprint.length > 0;
    case "event.technology-completed": return facts.completedTechnologyIds.length > 0;
    case "event.content-unlocked": return facts.unlockedContentIds.some((id) => !facts.initiallyUnlockedContentIds.includes(id));
    case "event.headquarters-level-completed": return facts.headquartersAwakened;
    case "event.construction-started": return facts.constructionStarted;
    case "event.settlement-stage-completed": return facts.outpostEstablished;
    case "event.settlement-supply-qualified": return facts.supplyQualified;
    case "event.era-qualified": return facts.eraQualified;
    case "event.era-transition-authorized":
    case "event.era-activated": return facts.activeEraId === "era.frontier" || facts.activeEraId === "era.steam";
    case "stats.peak-valid-building-count-by-id": return (facts.buildingCounts[String(filter.buildingId)] ?? 0) >= threshold;
    case "stats.distinct-delivered-item-ids": return Object.values(facts.deliveredByItem).filter((count) => count > 0).length >= threshold;
    case "state.distinct-valid-building-definition-ids": return facts.distinctBuildingDefinitionIds.length >= threshold;
    default: return false;
  }
}

function validateCounterRecord(value: Readonly<Record<string, number>>, label: string): void {
  for (const [id, amount] of Object.entries(value)) {
    if (!id || !Number.isSafeInteger(amount) || amount < 0) throw new Error(`${label} is invalid`);
  }
}

function freezeState(value: AchievementState): AchievementState {
  return Object.freeze({
    ...value,
    completed: Object.freeze(value.completed.map((entry) => Object.freeze({ ...entry }))),
    beltPeakByBuildingId: Object.freeze({ ...value.beltPeakByBuildingId }),
    extractedByItem: Object.freeze({ ...value.extractedByItem }),
    armedOutputBlockedBuildingKeys: Object.freeze([...value.armedOutputBlockedBuildingKeys].sort(compareAscii)),
    noBlockWindow: Object.freeze({ ...value.noBlockWindow }),
    researchSwitchWitness: Object.freeze({ ...value.researchSwitchWitness }),
    migrationReport: Object.freeze({
      ...value.migrationReport,
      backfilledAchievementIds: Object.freeze([...value.migrationReport.backfilledAchievementIds]),
      unverifiableAchievementIds: Object.freeze([...value.migrationReport.unverifiableAchievementIds])
    })
  });
}

function compareAscii(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}
