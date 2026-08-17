import type {
  AchievementCatalog,
  AchievementCompletionProvenance,
  AchievementEvaluationInput,
  AchievementEvaluationResult,
  AchievementEventEnvelope,
  AchievementRuntimeFacts,
  AchievementSourceEvent,
  AchievementState
} from "../domain/achievement-model";
import { positionKey } from "../world/world-query";
import { createAchievementState, validateAchievementState } from "./achievement-state";

export class AchievementAuthority {
  private stateValue: AchievementState;

  constructor(
    private readonly catalog: AchievementCatalog,
    state: AchievementState = createAchievementState()
  ) {
    this.stateValue = validateAchievementState(state, catalog);
  }

  state(): AchievementState {
    return this.stateValue;
  }

  evaluate(input: AchievementEvaluationInput): AchievementEvaluationResult {
    const completed = new Map(this.stateValue.completed.map((entry) => [entry.achievementId, entry]));
    const beltPeakByBuildingId = { ...this.stateValue.beltPeakByBuildingId };
    beltPeakByBuildingId["building.belt"] = Math.max(
      beltPeakByBuildingId["building.belt"] ?? 0,
      input.facts.buildingCounts["building.belt"] ?? 0
    );
    const extractedByItem = { ...this.stateValue.extractedByItem };
    const armed = new Set(this.stateValue.armedOutputBlockedBuildingKeys);
    let switchWitness = { ...this.stateValue.researchSwitchWitness };
    const candidates: Array<{ readonly metricId: string; readonly provenance: AchievementCompletionProvenance }> = [];

    for (const sourceEvent of input.events) {
      if (sourceEvent.source === "domain" && sourceEvent.event.type === "item.extracted") {
        extractedByItem[sourceEvent.event.itemId] = (extractedByItem[sourceEvent.event.itemId] ?? 0) + 1;
      }
      if (sourceEvent.source === "domain" && sourceEvent.event.type === "building.output-blocked") {
        armed.add(positionKey(sourceEvent.event.position));
      }
      if (sourceEvent.source === "domain" && sourceEvent.event.type === "building.output-unblocked") {
        const key = positionKey(sourceEvent.event.position);
        if (armed.has(key)) {
          candidates.push({ metricId: "transition.output-blocked-to-unblocked", provenance: "live-state-transition" });
          armed.delete(key);
        }
      }
      if (sourceEvent.source === "technology" && sourceEvent.event.type === "technology.contribution-accepted") {
        switchWitness = {
          sourceTechnologyId: sourceEvent.event.technologyId,
          contributionFingerprint: input.facts.technologyContributionFingerprint,
          targetTechnologyId: null
        };
      }
      if (sourceEvent.source === "technology" && sourceEvent.event.type === "technology.selection-changed") {
        if (
          switchWitness.sourceTechnologyId &&
          switchWitness.contributionFingerprint &&
          sourceEvent.event.technologyId !== switchWitness.sourceTechnologyId
        ) {
          switchWitness.targetTechnologyId = sourceEvent.event.technologyId;
          candidates.push({ metricId: "sequence.research-switch-progress-retained", provenance: "live-state-transition" });
        }
      }
      const metricId = metricForEvent(sourceEvent);
      if (metricId) candidates.push({ metricId, provenance: "live-event" });
    }

    const blockedThisTick = input.events.some(
      ({ source, event }) => source === "domain" && event.type === "building.output-blocked"
    ) || input.facts.hasBlockedOutput;
    const noBlockWindow = blockedThisTick
      ? {
          startTick: input.facts.tick + 1,
          qualifiedTicks: 0,
          witnessedOutput: false,
          lastEvaluatedTick: input.facts.tick
        }
      : {
          startTick: this.stateValue.noBlockWindow.startTick ?? input.facts.tick,
          qualifiedTicks: this.stateValue.noBlockWindow.qualifiedTicks +
            Math.max(0, input.facts.tick - this.stateValue.noBlockWindow.lastEvaluatedTick),
          witnessedOutput: this.stateValue.noBlockWindow.witnessedOutput || input.facts.hasOutputInTick,
          lastEvaluatedTick: input.facts.tick
        };

    const thresholdMetrics = metricValues(input.facts, beltPeakByBuildingId, extractedByItem, noBlockWindow);
    for (const definition of this.catalog.definitions) {
      if (completed.has(definition.achievementId)) continue;
      const eventMatch = candidates.some(({ metricId }) => metricId === definition.condition.metricId);
      const thresholdValue = thresholdMetrics.get(definition.condition.metricId);
      const meetsThreshold = definition.condition.metricId === "stats.item-extracted-by-item"
        ? (extractedByItem[String(definition.condition.filter.itemId)] ?? 0) >= definition.condition.threshold
        : definition.condition.metricId === "stats.item-extracted-set-min"
          ? ((definition.condition.filter.itemIds as readonly string[] | undefined) ?? []).every(
              (itemId) => (extractedByItem[itemId] ?? 0) >= definition.condition.threshold
            )
          : definition.condition.metricId === "window.no-output-blocked"
            ? noBlockWindow.qualifiedTicks >= (definition.condition.durationTicks ?? 0) && noBlockWindow.witnessedOutput
            : thresholdValue !== undefined && thresholdValue >= definition.condition.threshold;
      if ((eventMatch && eventMatchesDefinition(definition.condition.filter, input.events, definition.condition.metricId, input.facts)) || meetsThreshold) {
        const provenance = candidates.find(({ metricId }) => metricId === definition.condition.metricId)?.provenance ?? "live-threshold";
        completed.set(definition.achievementId, {
          achievementId: definition.achievementId,
          completedTick: input.facts.tick,
          sequenceInTick: 0,
          metricId: definition.condition.metricId,
          provenance
        });
      }
    }

    const orderedCompleted = this.catalog.definitions
      .map((definition) => completed.get(definition.achievementId))
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      .map((entry, index, all) => ({
        ...entry,
        sequenceInTick: all.slice(0, index).filter((candidate) => candidate.completedTick === entry.completedTick).length
      }));
    const priorIds = new Set(this.stateValue.completed.map(({ achievementId }) => achievementId));
    let nextEventId = this.stateValue.nextEventId;
    const emitted: AchievementEventEnvelope[] = orderedCompleted
      .filter(({ achievementId }) => !priorIds.has(achievementId))
      .map((entry) => ({
        eventId: nextEventId++,
        tick: entry.completedTick,
        sequenceInTick: entry.sequenceInTick,
        event: {
          type: "achievement.completed",
          achievementId: entry.achievementId,
          scope: "world",
          metricId: entry.metricId,
          provenance: entry.provenance
        }
      }));
    const nextState = validateAchievementState({
      ...this.stateValue,
      nextEventId,
      lastCompletionTick: emitted.length > 0 ? input.facts.tick : this.stateValue.lastCompletionTick,
      nextSequenceInTick: emitted.filter((event) => event.tick === input.facts.tick).length,
      completed: orderedCompleted,
      beltPeakByBuildingId,
      extractedByItem,
      armedOutputBlockedBuildingKeys: [...armed].sort(compareAscii),
      noBlockWindow,
      researchSwitchWitness: switchWitness
    }, this.catalog);
    this.stateValue = nextState;
    return { state: nextState, events: Object.freeze(emitted) };
  }
}

function metricForEvent(source: AchievementSourceEvent): string | null {
  const type = source.event.type;
  if (source.source === "technology") {
    if (type === "technology.selection-changed") return "event.technology-selection-changed";
    if (type === "technology.contribution-accepted") return "event.technology-contribution-accepted";
    if (type === "technology.completed") return "event.technology-completed";
    if (type === "content.unlocked") return "event.content-unlocked";
  }
  if (source.source === "civilization") {
    if (type === "headquarters.level-completed") return "event.headquarters-level-completed";
    if (type === "construction.started") return "event.construction-started";
    if (type === "settlement.stage-completed") return "event.settlement-stage-completed";
    if (type === "settlement.supply-qualified") return "event.settlement-supply-qualified";
    if (type === "era.qualified") return "event.era-qualified";
    if (type === "era.transition-authorized") return "event.era-transition-authorized";
    if (type === "era.activated") return "event.era-activated";
    if (type === "technology.completed") return "event.technology-completed";
    if (type === "content.unlocked") return "event.content-unlocked";
    if (type === "item.delivered") return "event.item-delivered";
  }
  if (source.source === "domain") return `event.${type.replaceAll(".", "-")}`;
  return null;
}

function metricValues(
  facts: AchievementRuntimeFacts,
  beltPeak: Readonly<Record<string, number>>,
  extracted: Readonly<Record<string, number>>,
  noBlockWindow: { readonly qualifiedTicks: number }
): ReadonlyMap<string, number> {
  return new Map([
    ["stats.peak-valid-building-count-by-id", beltPeak["building.belt"] ?? 0],
    ["stats.delivered-total", facts.delivered],
    ["stats.distinct-delivered-item-ids", Object.values(facts.deliveredByItem).filter((value) => value > 0).length],
    ["state.distinct-valid-building-definition-ids", facts.distinctBuildingDefinitionIds.length],
    ["window.no-output-blocked", noBlockWindow.qualifiedTicks],
    ["stats.item-extracted-by-item", Object.values(extracted).reduce((sum, value) => sum + value, 0)]
  ]);
}

function eventMatchesDefinition(
  filter: Readonly<Record<string, unknown>>,
  events: readonly AchievementSourceEvent[],
  metricId: string,
  facts: AchievementRuntimeFacts
): boolean {
  if (Object.keys(filter).length === 0) return true;
  return events.some((source) => {
    if (metricForEvent(source) !== metricId) return false;
    const event = source.event as unknown as Record<string, unknown>;
    for (const [key, expected] of Object.entries(filter)) {
      if (key === "runtimeKind" && source.source === "domain" && source.event.type === "building.placed") {
        const buildingId = source.event.buildingId;
        const matches = facts.buildingRuntimeKindById[buildingId] === expected;
        if (!matches) return false;
      } else if (key === "excludeInitiallyUnlocked") {
        const granted = source.event.type === "content.unlocked"
          ? "grants" in source.event
            ? Object.values(source.event.grants).flat()
            : "grantedContentIds" in source.event
              ? source.event.grantedContentIds
              : []
          : [];
        if (!granted.some((id) => !facts.initiallyUnlockedContentIds.includes(id))) return false;
      } else if (event[key] !== expected) return false;
    }
    return true;
  });
}

function compareAscii(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}
