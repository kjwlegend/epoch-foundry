import type {
  AchievementCatalog,
  AchievementProgressSnapshot,
  AchievementRuntimeFacts,
  AchievementSnapshot,
  AchievementState
} from "../domain/achievement-model";
import { validateAchievementState } from "./achievement-state";

export function achievementSnapshot(
  stateValue: AchievementState,
  catalog: AchievementCatalog,
  facts: AchievementRuntimeFacts
): AchievementSnapshot {
  const state = validateAchievementState(stateValue, catalog);
  const completed = new Map(state.completed.map((entry) => [entry.achievementId, entry]));
  const unverifiable = new Set(state.migrationReport.unverifiableAchievementIds);
  const rows = catalog.definitions.map((definition) => {
    const completion = completed.get(definition.achievementId) ?? null;
    const historyUnavailable = completion === null &&
      state.origin === "migrated-v9" &&
      unverifiable.has(definition.achievementId) &&
      !hasPostActivationEvidence(definition.condition.metricId, definition.condition.filter, state);
    const progress = completion || historyUnavailable ? null : progressFor(definition.condition.metricId, definition.condition.filter, definition.condition.threshold, definition.condition.unit, state, facts);
    const unavailable = historyUnavailable && progress === null;
    return Object.freeze({
      achievementId: definition.achievementId,
      deterministicOrder: definition.deterministicOrder,
      localizationKey: definition.localizationKey,
      chronicleEntryKey: definition.chronicleEntryKey,
      label: definition.labels,
      chronicleText: definition.chronicleText,
      categoryId: definition.categoryId,
      eraId: definition.eraId,
      status: completion ? "completed" as const : unavailable ? "unavailable" as const : "in-progress" as const,
      progress,
      completed: completion,
      unavailableReason: unavailable ? "history-not-recorded-before-achievements-v1" as const : null
    });
  });
  return Object.freeze({
    revision: Object.freeze({ tick: facts.tick, catalogVersion: catalog.version, stateVersion: state.stateVersion }),
    summary: Object.freeze({
      completedTotal: state.completed.length,
      revealedTotal: catalog.definitions.length,
      disclosedTotal: catalog.definitions.length,
      hiddenDenominatorDisclosed: false as const
    }),
    categories: catalog.categories,
    rows: Object.freeze(rows)
  });
}

function hasPostActivationEvidence(
  metricId: string,
  filter: Readonly<Record<string, unknown>>,
  state: AchievementState
): boolean {
  if (metricId === "stats.item-extracted-by-item") {
    return (state.extractedByItem[String(filter.itemId)] ?? 0) > 0;
  }
  if (metricId === "stats.item-extracted-set-min") {
    return Object.values(state.extractedByItem).some((value) => value > 0);
  }
  if (metricId === "window.no-output-blocked") return state.noBlockWindow.qualifiedTicks > 0;
  return false;
}

function progressFor(
  metricId: string,
  filter: Readonly<Record<string, unknown>>,
  target: number,
  unit: string,
  state: AchievementState,
  facts: AchievementRuntimeFacts
): AchievementProgressSnapshot | null {
  let current: number | null = null;
  let sourceLabel: AchievementProgressSnapshot["sourceLabel"] = "authoritative-current-state";
  if (metricId === "stats.peak-valid-building-count-by-id") current = state.beltPeakByBuildingId[String(filter.buildingId)] ?? 0;
  else if (metricId === "stats.delivered-total") current = facts.delivered;
  else if (metricId === "stats.distinct-delivered-item-ids") current = Object.values(facts.deliveredByItem).filter((value) => value > 0).length;
  else if (metricId === "state.distinct-valid-building-definition-ids") current = facts.distinctBuildingDefinitionIds.length;
  else if (metricId === "stats.item-extracted-by-item") {
    current = state.extractedByItem[String(filter.itemId)] ?? 0;
    sourceLabel = "since-achievements-v1-activation";
  } else if (metricId === "stats.item-extracted-set-min") {
    const ids = (filter.itemIds as readonly string[] | undefined) ?? [];
    current = ids.length ? Math.min(...ids.map((id) => state.extractedByItem[id] ?? 0)) : 0;
    sourceLabel = "since-achievements-v1-activation";
  } else if (metricId === "window.no-output-blocked") {
    current = state.noBlockWindow.qualifiedTicks;
    target = 400;
    sourceLabel = "since-achievements-v1-activation";
  }
  return current === null ? null : Object.freeze({ current: Math.min(current, target), target, unit, sourceLabel });
}
