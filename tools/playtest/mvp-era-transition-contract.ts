import { MVP_CIVILIZATION_DEFINITION } from "@fluxloom/content";
import { CURRENT_MVP_SAVE_SCHEMA_VERSION, type GridBounds, type GridPosition } from "@fluxloom/sim";

export const MVP_GATE_ID = "perf.mvp-100x100-era-transition.v1" as const;
export const MVP_SCENARIO_ID = MVP_CIVILIZATION_DEFINITION.scenarioId;
export const MVP_SCENARIO_VERSION = MVP_CIVILIZATION_DEFINITION.scenarioVersion;
export const MVP_CONTENT_VERSION = MVP_CIVILIZATION_DEFINITION.contentVersion;
export const MVP_RULESET_VERSION = MVP_CIVILIZATION_DEFINITION.rulesetVersion;
export const MVP_SAVE_SCHEMA_VERSION = CURRENT_MVP_SAVE_SCHEMA_VERSION;
export const MVP_WORLD_GENERATION_VERSION = MVP_CIVILIZATION_DEFINITION.worldGenerationVersion;
export const MVP_EVIDENCE_VERSION = 2 as const;
export const MVP_SAVE_BOUNDARY_ADAPTER_ENV =
  "FLUXLOOM_MVP_SAVE_BOUNDARY_ADAPTER" as const;

export const MVP_PLAYABLE_BOUNDS: GridBounds = Object.freeze({
  minX: -50,
  maxX: 49,
  minY: -50,
  maxY: 49
});
export const MVP_HUB_POSITION: GridPosition = Object.freeze({ x: 0, y: 0 });
export const MVP_OUTPOST_POSITION: GridPosition = Object.freeze({ x: 12, y: 8 });
export const MVP_EVENT_SEQUENCE = [
  "era.transition-authorized",
  "era.activated",
  "content.unlocked"
] as const;
export const MVP_REQUIRED_CHECKPOINTS = [
  "before-construction",
  "supply-interrupted",
  "supply-recovered-qualified",
  "before-era-confirm",
  "frontier-active-same-tick",
  "v8-round-trip",
  "continued-2000-ticks"
] as const;
export const MVP_WEB_VARIANTS = [
  "normal",
  "skip",
  "mute",
  "reduced-motion",
  "missing-placeholder"
] as const;
export const MVP_EXCLUDED_FEATURES = [
  "item.iron-ore",
  "building.upgrade.generic",
  "building.logistics.precision-splitter",
  "resident.authoritative-individual",
  "frontier.complete-content",
  "asset.formal-mvp-production",
  "audio.formal-mvp-production",
  "site.homepage"
] as const;

export type MvpWebVariant = (typeof MVP_WEB_VARIANTS)[number];
export type MvpEventType = (typeof MVP_EVENT_SEQUENCE)[number];
export type MvpEventPath =
  | "canonical-replay"
  | "v8-round-trip"
  | "continued-2000-ticks";
export type MvpCheckpointId = (typeof MVP_REQUIRED_CHECKPOINTS)[number];
export type MvpRequirementId = `REQ-V5-MVP-00${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`;
export type MvpVerdictStatus =
  | "PASS"
  | "FAIL"
  | "PLANNED"
  | "INSUFFICIENT-EVIDENCE";
export type MvpHashSource =
  | "public-domain-state-hash"
  | "canonical-v8-encode-bytes"
  | "unavailable";
export type MvpEvidenceCoverage = "measured" | "missing";
export type MvpStoragePrefixAssessment =
  | "existing-compatibility"
  | "approved-migration"
  | "unapproved-new-prefix"
  | "missing";
export type MvpLongTaskCausalLayer =
  | "sim"
  | "domain"
  | "authoritative-update"
  | "web"
  | "render"
  | "audio"
  | "unknown";

export interface MvpRequirementResult {
  readonly id: MvpRequirementId;
  readonly status: MvpVerdictStatus;
  readonly summary: string;
  readonly evidenceSource: "baseline-runtime" | "candidate-adapter";
  readonly details: readonly string[];
}

export interface MvpEvidenceProvenance {
  readonly verification:
    | "baseline-observation"
    | "candidate-self-report"
    | "qa-independent-probe";
  readonly probeId: string | null;
  readonly measuredAtIso: string | null;
  readonly measuredRequirements: readonly MvpRequirementId[];
}

export interface MvpPreflightVerdict {
  readonly gateId: typeof MVP_GATE_ID;
  readonly aggregateStatus: Exclude<MvpVerdictStatus, "PLANNED">;
  readonly exitCode: 0 | 1;
  readonly evidence: import("./mvp-era-transition-evidence-model").MvpGateEvidence;
  readonly provenance: MvpEvidenceProvenance;
  readonly results: readonly MvpRequirementResult[];
  readonly formattedLines: readonly string[];
}

export interface MvpPreflightOptions {
  readonly adapterPath?: string;
  /** Only a reviewed QA runner may inject this; dynamic adapters cannot set it. */
  readonly independentEvidence?: import("./mvp-era-transition-evidence-model").MvpGateEvidence;
}

export const MVP_REQUIREMENT_IDS: readonly MvpRequirementId[] = [
  "REQ-V5-MVP-001",
  "REQ-V5-MVP-002",
  "REQ-V5-MVP-003",
  "REQ-V5-MVP-004",
  "REQ-V5-MVP-005",
  "REQ-V5-MVP-006",
  "REQ-V5-MVP-007",
  "REQ-V5-MVP-008"
];
export const MVP_GATE_ADAPTER_ENV = "FLUXLOOM_MVP_GATE_ADAPTER" as const;

export interface MvpCandidateEvidenceProvider {
  readonly evidenceVersion: 1;
  collectMvpGateEvidence(): Promise<
    import("./mvp-era-transition-evidence-model").MvpGateEvidence
  >;
}

export type {
  MvpAudioEvidence,
  MvpCheckpointEvidence,
  MvpCivilizationEvidence,
  MvpFrontierContinuityCheckpointEvidence,
  MvpFrontierContinuityCheckpointId,
  MvpEventEvidence,
  MvpEventPathEvidence,
  MvpGateEvidence,
  MvpReplayEvidence,
  MvpScenarioEvidence,
  MvpScopeEvidence,
  MvpStorageSnapshot,
  MvpWebEnvironmentEvidence,
  MvpWebEvidence,
  MvpWebVariantEvidence
} from "./mvp-era-transition-evidence-model";
export type {
  MvpV2BackendEvidence,
  MvpV2BackendKind,
  MvpV2BytePreservationEvidence,
  MvpSaveEvidenceV2,
  MvpV2FailureStage,
  MvpV2FailureStageEvidence,
  MvpV2InvalidCaseId,
  MvpV2InvalidImportEvidence,
  MvpV2PublicationCommit,
  MvpV2PreSaveFailureEvidence,
  MvpV2PostCommitCleanupEvidence,
  MvpV2SaveOperation,
  MvpV2SaveTransactionPhase,
  MvpV2SaveWriteObservation,
  MvpV2SlotSnapshot,
  MvpV2StorageSnapshot,
  MvpV2ValidImportEvidence,
  MvpV2V7ProtectionEvidence,
  MvpV2VersionEvidence,
  MvpV2RepositoryCallCounts,
  MvpV2RepositoryKind,
  MvpV2StageError,
  MvpV2TransactionAtomicity,
  MvpV2TransactionEvidence
} from "./mvp-era-transition-evidence-model";
export {
  MVP_V2_POST_COMMIT_CLEANUP_FAILURE_CASE_ID,
  MVP_V2_INVALID_CASE_IDS,
  createInsufficientSaveV2Result,
  createMissingSaveEvidenceV2
} from "./mvp-era-transition-evidence-model";
export type {
  MvpMemoryPerformanceEvidence,
  MvpPerformanceEvidence,
  MvpInstrumentationParityEvidence,
  MvpInstrumentationInputScope,
  MvpPixiPerformanceEvidence,
  MvpSavePerformanceEvidence,
  MvpSimPerformanceEvidence,
  MvpWebPerformanceEvidence
} from "./mvp-performance-evidence-model";
