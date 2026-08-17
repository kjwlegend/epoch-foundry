import type { GridBounds, GridPosition } from "@fluxloom/sim";
import type {
  MvpCheckpointId,
  MvpEvidenceCoverage,
  MvpEventPath,
  MvpHashSource,
  MvpRequirementId,
  MvpWebVariant
} from "./mvp-era-transition-contract";
import type { MvpPerformanceEvidence } from "./mvp-performance-evidence-model";
import type { MvpSaveEvidenceV2 } from "./mvp-save-evidence-contract";

export interface MvpEventEvidence {
  readonly type: string;
  readonly eventId: string | null;
  readonly tick: number | null;
  readonly sequenceInTick: number | null;
}
export interface MvpEventPathEvidence {
  readonly path: MvpEventPath;
  readonly events: readonly MvpEventEvidence[];
}
export interface MvpCheckpointEvidence {
  readonly checkpointId: MvpCheckpointId;
  readonly tick: number | null;
  readonly expectedStateHash: string | null;
  readonly actualStateHash: string | null;
  readonly hashSource: MvpHashSource;
  readonly hashAlgorithm: "sha256" | null;
  readonly hashInput: string | null;
}
export interface MvpScenarioEvidence {
  readonly scenarioId: string | null;
  readonly scenarioVersion: number | null;
  readonly bounds: GridBounds | null;
  readonly cellCount: number | null;
  readonly hubPosition: GridPosition | null;
  readonly outpostPosition: GridPosition | null;
  readonly seed: number | null;
  readonly seedFrozen: boolean;
  readonly validatorPassed: boolean;
  readonly outOfBoundsRejectedAtomically: boolean;
}
export type MvpFrontierContinuityCheckpointId =
  | "frontier-activated"
  | "outage-grace-1-80"
  | "outage-tick-81"
  | "v8-restore"
  | "supply-recovered";
export interface MvpFrontierContinuityCheckpointEvidence {
  readonly checkpointId: MvpFrontierContinuityCheckpointId;
  readonly tickStart: number | null;
  readonly tickEnd: number | null;
  readonly activeEraId: string | null;
  readonly capabilityIds: readonly string[] | null;
  readonly objectiveIds: readonly string[] | null;
  readonly readiness: "null" | "ready" | "not-ready" | null;
  readonly pausedOrLost: boolean | null;
  readonly events: readonly MvpEventEvidence[] | null;
}
export interface MvpCivilizationEvidence {
  readonly technologyCompleted: string | null;
  readonly headquartersBuildingId: string | null;
  readonly headquartersPosition: GridPosition | null;
  readonly headquartersLevelId: string | null;
  readonly headquartersCostPlanks: number | null;
  readonly headquartersCompletionTicks: number | null;
  readonly headquartersAwakened: boolean;
  readonly settlementId: string | null;
  readonly settlementPosition: GridPosition | null;
  readonly settlementStageId: string | null;
  readonly settlementCostPlanks: number | null;
  readonly settlementCompletionTicks: number | null;
  readonly supplyRatePerMinute: number | null;
  readonly supplyWindowTicks: number | null;
  readonly supplyQualificationTicks: number | null;
  readonly supplyGraceTicks: number | null;
  readonly deterministicInterruptionRecovery: boolean;
  readonly sixPlankBuildNotSustained: boolean | null;
  readonly restoredBeforeQualificationRejected: boolean | null;
  readonly activeEraBeforeConfirm: string | null;
  readonly activeEraAfterConfirm: string | null;
  readonly transitionAuthorizationTick: number | null;
  readonly activationTick: number | null;
  readonly confirmationRequired: boolean;
  readonly capabilityIds: readonly string[];
  readonly objectiveIds: readonly string[];
  readonly events: readonly MvpEventEvidence[];
  readonly frontierContinuityCheckpoints: readonly MvpFrontierContinuityCheckpointEvidence[];
  readonly frontierActiveEraAfterOutage: string | null;
  readonly frontierOutageNoEraRollback: boolean | null;
  readonly frontierOutageTicks: number | null;
  readonly frontierOutagePausedOrLost: boolean | null;
  readonly frontierV8RestoreActiveEra: string | null;
  readonly frontierV8RestoreCapabilityIds: readonly string[] | null;
  readonly frontierV8RestoreObjectiveIds: readonly string[] | null;
  readonly frontierV8RestoreReadiness: "null" | "ready" | "not-ready" | null;
  readonly frontierV8RestoreEvents: readonly MvpEventEvidence[] | null;
}

/** Compatibility snapshot type retained for non-gate assertions; it is not Save v1 gate evidence. */
export interface MvpStorageSnapshot {
  readonly activeSlotId: string | null;
  readonly slotIds: readonly string[];
  readonly slotPayloadSha256: readonly string[];
  readonly v7CanonicalBytes: string | null;
  readonly v7BackupBytes: string | null;
  readonly v7RawExportBytes: string | null;
  readonly v8SlotIds: readonly string[];
  readonly storageKeys: readonly string[];
}

export interface MvpReplayEvidence {
  readonly sameSeedReplay: boolean;
  readonly sameCommandReplay: boolean;
  readonly stateHash: string | null;
  readonly hashSource: MvpHashSource;
  readonly hashAlgorithm: "sha256" | null;
  readonly hashInput: string | null;
  readonly eventSequence: readonly MvpEventEvidence[];
  readonly eventPaths: readonly MvpEventPathEvidence[];
  readonly checkpoints: readonly MvpCheckpointEvidence[];
}
export interface MvpWebEnvironmentEvidence {
  readonly browser: string | null;
  readonly browserVersion: string | null;
  readonly headed: boolean;
  readonly gpu: string | null;
  readonly angle: string | null;
  readonly webgl: string | null;
  readonly compositing: string | null;
  readonly viewport: { readonly width: number; readonly height: number } | null;
  readonly deviceScaleFactor: number | null;
  readonly refreshRateHz: number | null;
  readonly buildCommit: string | null;
}
export interface MvpWebVariantEvidence {
  readonly variant: MvpWebVariant;
  readonly available: boolean;
  readonly domainStateHash: string | null;
  readonly eventSequence: readonly MvpEventEvidence[];
  readonly capabilityIds: readonly string[];
  readonly objectiveIds: readonly string[];
  readonly transitionDurationMs: number | null;
  readonly transitionIncludedInSave: boolean | null;
  readonly zoomScales: readonly number[];
  readonly colorVisionModes: readonly string[];
  readonly keyboardVerified: boolean;
  readonly narrowScreenVerified: boolean;
  readonly reducedMotionVerified: boolean;
  readonly inputFeedbackP95Ms: number | null;
  readonly inputFeedbackMaxMs: number | null;
  readonly stableStateAnchor: string | null;
  readonly notReadyCannotContinue: boolean;
  readonly completionShowsAllConditions: boolean;
  readonly insideLowSalience: boolean;
  readonly outsideAlertHasRecoveryAction: boolean;
  readonly unknownIdRedacted: boolean;
}
export interface MvpAudioEvidence {
  readonly coverage: MvpEvidenceCoverage;
  readonly factoryNoThrow: boolean | null;
  readonly handleEventsNoThrow: boolean | null;
  readonly contextNoThrow: boolean | null;
  readonly nodeNoThrow: boolean | null;
  readonly connectNoThrow: boolean | null;
  readonly startNoThrow: boolean | null;
  readonly resumeNoThrow: boolean | null;
  readonly closeNoThrow: boolean | null;
  readonly mutePreferenceStableOnDeviceFailure: boolean | null;
  readonly frontierDrainPreservesProjection: boolean | null;
  readonly frontierDrainPreservesTerminalState: boolean | null;
  readonly nextFrameContinues: boolean | null;
}
export interface MvpWebEvidence {
  readonly coverage: MvpEvidenceCoverage;
  readonly browserAvailable: boolean;
  readonly environment: MvpWebEnvironmentEvidence | null;
  readonly blankCalibrationSamples: number | null;
  readonly pausedCalibrationSamples: number | null;
  readonly variants: readonly MvpWebVariantEvidence[];
  readonly audio: MvpAudioEvidence;
}
export interface MvpScopeEvidence {
  readonly candidateManifestPresent: boolean;
  readonly excludedFeatureViolations: readonly string[];
  readonly formalAssetsIncluded: boolean;
  readonly formalAudioIncluded: boolean;
  readonly homepageIncluded: boolean;
}
export interface MvpGateEvidence {
  readonly source: "baseline-runtime" | "candidate-adapter";
  readonly adapterError: string | null;
  readonly provenance: import("./mvp-era-transition-contract").MvpEvidenceProvenance;
  readonly scenario: MvpScenarioEvidence;
  readonly civilization: MvpCivilizationEvidence;
  readonly save: MvpSaveEvidenceV2;
  readonly replay: MvpReplayEvidence;
  readonly web: MvpWebEvidence;
  readonly scope: MvpScopeEvidence;
  readonly performance: MvpPerformanceEvidence;
}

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
  MvpV2RepositoryCallCounts,
  MvpV2RepositoryKind,
  MvpV2SaveOperation,
  MvpV2SaveTransactionPhase,
  MvpV2SaveWriteObservation,
  MvpV2SlotSnapshot,
  MvpV2StageError,
  MvpV2StorageSnapshot,
  MvpV2TransactionAtomicity,
  MvpV2TransactionEvidence,
  MvpV2ValidImportEvidence,
  MvpV2V7ProtectionEvidence,
  MvpV2VersionEvidence
} from "./mvp-save-evidence-contract";
export {
  MVP_V2_POST_COMMIT_CLEANUP_FAILURE_CASE_ID,
  MVP_V2_INVALID_CASE_IDS,
  createInsufficientSaveV2Result,
  createMissingSaveEvidenceV2
} from "./mvp-save-evidence-contract";
