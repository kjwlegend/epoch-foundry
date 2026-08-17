import type { DomainEvent, ItemId } from "./simulation-model";
import type { CivilizationEvent } from "./civilization-model";
import type { TechnologyEvent } from "./technology-model";

export type AchievementId = `achievement.${string}`;
export type AchievementCategoryId = `achievement-category.${string}`;

export type AchievementConditionKind =
  | "event-first"
  | "state-transition"
  | "peak-threshold"
  | "counter-threshold"
  | "set-completion"
  | "qualified-window"
  | "compound";

export type AchievementBackfillPolicy = "current-state-only" | "no-backfill";

export interface AchievementLocalizedText {
  readonly zhCN: string;
  readonly en: string | null;
}

export interface AchievementConditionDefinition {
  readonly conditionKind: AchievementConditionKind;
  readonly metricId: string;
  readonly source: string;
  readonly filter: Readonly<Record<string, unknown>>;
  readonly threshold: number;
  readonly unit: string;
  readonly durationTicks?: number;
  readonly resetOn?: readonly string[];
}

export interface AchievementDefinition {
  readonly achievementId: AchievementId;
  readonly deterministicOrder: number;
  readonly labels: AchievementLocalizedText;
  readonly localizationKey: string;
  readonly chronicleEntryKey: string;
  readonly chronicleText: AchievementLocalizedText;
  readonly categoryId: AchievementCategoryId;
  readonly eraId: string;
  readonly scope: "world";
  readonly visibility: "revealed";
  readonly authorityTier: "CURRENT-EXECUTABLE";
  readonly condition: AchievementConditionDefinition;
  readonly backfillPolicy: AchievementBackfillPolicy;
}

export interface AchievementCategoryDefinition {
  readonly categoryId: AchievementCategoryId;
  readonly localizationKey: string;
  readonly deterministicOrder: number;
  readonly definitionCount: number;
}

export interface AchievementCatalog {
  readonly version: "achievement.current-executable.v1";
  readonly definitions: readonly AchievementDefinition[];
  readonly categories: readonly AchievementCategoryDefinition[];
}

export interface SimulationAchievementOptions {
  readonly catalog: AchievementCatalog;
}

export type AchievementCompletionProvenance =
  | "live-event"
  | "live-state-transition"
  | "live-threshold"
  | "backfill-current-state";

export interface AchievementCompletionRecord {
  readonly achievementId: AchievementId;
  readonly completedTick: number;
  readonly sequenceInTick: number;
  readonly metricId: string;
  readonly provenance: AchievementCompletionProvenance;
}

export type AchievementUnavailableReason =
  | "history-not-recorded-before-achievements-v1"
  | "source-query-unavailable"
  | "revision-mismatch"
  | "definition-version-mismatch"
  | "malformed-achievement-state"
  | "unknown-content-id"
  | "metric-not-applicable";

export interface AchievementMigrationReport {
  readonly migratedFromSchemaVersion: 9 | null;
  readonly backfilledAchievementIds: readonly AchievementId[];
  readonly unverifiableAchievementIds: readonly AchievementId[];
}

export interface AchievementNoBlockWindowState {
  readonly startTick: number | null;
  readonly qualifiedTicks: number;
  readonly witnessedOutput: boolean;
  readonly lastEvaluatedTick: number;
}

export interface AchievementResearchSwitchWitness {
  readonly sourceTechnologyId: string | null;
  readonly contributionFingerprint: string | null;
  readonly targetTechnologyId: string | null;
}

export interface AchievementState {
  readonly stateVersion: 1;
  readonly origin: "new-world-v10" | "migrated-v9";
  readonly activationTick: number;
  readonly nextEventId: number;
  readonly lastCompletionTick: number | null;
  readonly nextSequenceInTick: number;
  readonly completed: readonly AchievementCompletionRecord[];
  readonly beltPeakByBuildingId: Readonly<Record<string, number>>;
  readonly extractedByItem: Readonly<Record<string, number>>;
  readonly armedOutputBlockedBuildingKeys: readonly string[];
  readonly noBlockWindow: AchievementNoBlockWindowState;
  readonly researchSwitchWitness: AchievementResearchSwitchWitness;
  readonly migrationReport: AchievementMigrationReport;
}

export interface AchievementRuntimeFacts {
  readonly tick: number;
  readonly delivered: number;
  readonly deliveredByItem: Readonly<Record<string, number>>;
  readonly buildingCounts: Readonly<Partial<Record<string, number>>>;
  readonly buildingRuntimeKindById: Readonly<Record<string, string>>;
  readonly distinctBuildingDefinitionIds: readonly string[];
  readonly completedTechnologyIds: readonly string[];
  readonly selectedTechnologyId: string | null;
  readonly technologyContributionFingerprint: string;
  readonly unlockedContentIds: readonly string[];
  readonly initiallyUnlockedContentIds: readonly string[];
  readonly headquartersAwakened: boolean;
  readonly constructionStarted: boolean;
  readonly outpostEstablished: boolean;
  readonly supplyQualified: boolean;
  readonly eraQualified: boolean;
  readonly activeEraId: string | null;
  readonly hasOutputInTick: boolean;
  readonly hasBlockedOutput: boolean;
}

export type AchievementSourceEvent =
  | { readonly source: "domain"; readonly event: DomainEvent }
  | { readonly source: "technology"; readonly event: TechnologyEvent }
  | { readonly source: "civilization"; readonly event: CivilizationEvent };

export interface AchievementCompletedEvent {
  readonly type: "achievement.completed";
  readonly achievementId: AchievementId;
  readonly scope: "world";
  readonly metricId: string;
  readonly provenance: AchievementCompletionProvenance;
}

export interface AchievementEventEnvelope {
  readonly eventId: number;
  readonly tick: number;
  readonly sequenceInTick: number;
  readonly event: AchievementCompletedEvent;
}

export interface AchievementProgressSnapshot {
  readonly current: number;
  readonly target: number;
  readonly unit: string;
  readonly sourceLabel: "authoritative-current-state" | "since-achievements-v1-activation";
}

export interface AchievementRowSnapshot {
  readonly achievementId: AchievementId;
  readonly deterministicOrder: number;
  readonly localizationKey: string;
  readonly chronicleEntryKey: string;
  readonly label: AchievementLocalizedText;
  readonly chronicleText: AchievementLocalizedText;
  readonly categoryId: AchievementCategoryId;
  readonly eraId: string;
  readonly status: "completed" | "in-progress" | "unavailable";
  readonly progress: AchievementProgressSnapshot | null;
  readonly completed: AchievementCompletionRecord | null;
  readonly unavailableReason: AchievementUnavailableReason | null;
}

export interface AchievementSnapshot {
  readonly revision: {
    readonly tick: number;
    readonly catalogVersion: AchievementCatalog["version"];
    readonly stateVersion: AchievementState["stateVersion"];
  };
  readonly summary: {
    readonly completedTotal: number;
    readonly revealedTotal: number;
    readonly disclosedTotal: number;
    readonly hiddenDenominatorDisclosed: false;
  };
  readonly categories: readonly AchievementCategoryDefinition[];
  readonly rows: readonly AchievementRowSnapshot[];
}

export interface AchievementEvaluationInput {
  readonly facts: AchievementRuntimeFacts;
  readonly events: readonly AchievementSourceEvent[];
}

export interface AchievementEvaluationResult {
  readonly state: AchievementState;
  readonly events: readonly AchievementEventEnvelope[];
}

export const FIRESEED_ACHIEVEMENT_ITEM_IDS = Object.freeze([
  "item.wood",
  "item.fireseed.fiber-grass",
  "item.fireseed.river-clay",
  "item.fireseed.flint",
  "item.fireseed.moss-gel",
  "item.fireseed.salt-crystal"
] as const satisfies readonly ItemId[]);
