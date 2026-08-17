import type {
  MvpEvidenceCoverage,
  MvpRequirementResult
} from "./mvp-era-transition-contract";

export const MVP_V2_INVALID_CASE_IDS = [
  "malformed",
  "protected-v7",
  "future-version",
  "content-version-mismatch",
  "ruleset-version-mismatch",
  "reference-missing",
  "civilization-half-state",
  "world-bounds-mismatch",
  "authority-anchor-mismatch"
] as const;

export type MvpV2InvalidCaseId = (typeof MVP_V2_INVALID_CASE_IDS)[number];

export const MVP_V2_POST_COMMIT_CLEANUP_FAILURE_CASE_ID =
  "post-commit-cleanup-delete-failed" as const;

export type MvpV2BackendKind = "browser-local-storage" | "browser-indexeddb";

export type MvpV2RepositoryKind = MvpV2BackendKind | "structural-fixture";

export type MvpV2TransactionAtomicity =
  | "single-transaction"
  | "explicit-rollback"
  | "structural-only"
  | "missing";

export type MvpV2PublicationCommit =
  | "index-key-atomic"
  | "single-transaction"
  | "structural-only"
  | "missing";

export type MvpV2SaveTransactionPhase =
  | "pre-save"
  | "create"
  | "read"
  | "validate"
  | "commit"
  | "cleanup";

export type MvpV2FailureStage = Exclude<MvpV2SaveTransactionPhase, "cleanup">;

export type MvpV2SaveOperation =
  | "write"
  | "create"
  | "read"
  | "validate"
  | "commit"
  | "delete";

export type MvpV2VersionEvidence = {
  readonly schemaVersion: number | null;
  readonly contentVersion: string | null;
  readonly rulesetVersion: string | null;
  readonly worldGenerationVersion: number | null;
  readonly scenarioVersion: number | null;
};

export interface MvpV2SlotSnapshot {
  readonly slotId: string;
  readonly schemaVersion: number | null;
  readonly canonicalSha256: string | null;
  readonly backupSha256: string | null;
}

export interface MvpV2StorageSnapshot {
  readonly activeSlotId: string | null;
  readonly visibleSlotIds: readonly string[];
  readonly visibleIndexHash: string | null;
  readonly slots: readonly MvpV2SlotSnapshot[];
  readonly storageHash: string | null;
}

export interface MvpV2RepositoryCallCounts {
  readonly write: number;
  readonly create: number;
  readonly read: number;
  readonly validate: number;
  readonly commit: number;
  readonly delete: number;
}

export type MvpV2StageError =
  | { readonly stage: "pre-save"; readonly operation: "write"; readonly code: "pre-save-write-failed" }
  | { readonly stage: "create"; readonly operation: "create"; readonly code: "create-failed" }
  | { readonly stage: "read"; readonly operation: "read"; readonly code: "read-back-failed" }
  | { readonly stage: "validate"; readonly operation: "validate"; readonly code: "sim-validation-failed" }
  | { readonly stage: "commit"; readonly operation: "commit"; readonly code: "atomic-commit-failed" }
  | { readonly stage: "cleanup"; readonly operation: "delete"; readonly code: "cleanup-delete-failed" };

export interface MvpV2TransactionEvidence {
  readonly repositoryKind: MvpV2RepositoryKind;
  readonly atomicity: MvpV2TransactionAtomicity;
  readonly publicationCommit: MvpV2PublicationCommit;
  readonly repositoryCallCounts: MvpV2RepositoryCallCounts | null;
  readonly writeDisabledAfterFailure: boolean | null;
  readonly subsequentWritesRejected: boolean | null;
}

export interface MvpV2SaveWriteObservation {
  readonly phase: MvpV2SaveTransactionPhase;
  readonly order: number;
  readonly targetSlotId: string | null;
  readonly operation: MvpV2SaveOperation;
  readonly attempted: boolean;
  readonly committed: boolean;
  readonly schemaVersion: number | null;
  readonly activeSlotId: string | null;
  readonly visibleSlotIds: readonly string[];
  readonly visibleIndexHash: string | null;
}

export interface MvpV2BytePreservationEvidence {
  readonly beforeSha256: string | null;
  readonly afterSha256: string | null;
  readonly exactByteMatch: boolean | null;
  readonly recoverable: boolean | null;
}

export interface MvpV2V7ProtectionEvidence {
  readonly rawBytes: MvpV2BytePreservationEvidence;
  readonly canonicalSlot: MvpV2BytePreservationEvidence;
  readonly backup: MvpV2BytePreservationEvidence;
  readonly nameMetadata: MvpV2BytePreservationEvidence;
  readonly export: MvpV2BytePreservationEvidence;
}

export interface MvpV2ValidImportEvidence {
  readonly accepted: boolean;
  readonly fullValidationCompletedBeforeWrite: boolean;
  readonly before: MvpV2StorageSnapshot | null;
  readonly after: MvpV2StorageSnapshot | null;
  readonly createdSlotId: string | null;
  readonly requestedExistingSlotId: string | null;
  readonly readBackValidated: boolean;
  readonly exactReadBackPayloadMatch: boolean | null;
  readonly transaction: MvpV2TransactionEvidence;
  readonly writeObservations: readonly MvpV2SaveWriteObservation[];
}

export interface MvpV2InvalidImportEvidence {
  readonly caseId: MvpV2InvalidCaseId;
  readonly reason: string;
  readonly rejected: boolean;
  readonly validationCompletedBeforeWrite: boolean;
  readonly before: MvpV2StorageSnapshot | null;
  readonly after: MvpV2StorageSnapshot | null;
  readonly v7Protection: MvpV2V7ProtectionEvidence | null;
  readonly transaction: MvpV2TransactionEvidence;
  readonly writeObservations: readonly MvpV2SaveWriteObservation[];
}

export interface MvpV2FailureStageEvidence {
  readonly stage: MvpV2FailureStage;
  readonly attempted: boolean;
  readonly committed: boolean;
  readonly rollbackFailed: boolean | null;
  readonly stageError: MvpV2StageError | null;
  readonly before: MvpV2StorageSnapshot | null;
  readonly after: MvpV2StorageSnapshot | null;
  readonly sessionUnchanged: boolean;
  readonly storageUnchanged: boolean;
  readonly transientSlotId: string | null;
  readonly transientSlotRemoved: boolean | null;
  readonly transientSlotUnindexed: boolean | null;
  readonly transientSlotReturned: boolean | null;
  readonly publicSlotExposed: boolean;
  readonly partialSlotActive: boolean;
  readonly transaction: MvpV2TransactionEvidence;
  readonly writeObservations: readonly MvpV2SaveWriteObservation[];
}

export type MvpV2PreSaveFailureEvidence = MvpV2FailureStageEvidence;

export interface MvpV2PostCommitCleanupEvidence {
  readonly caseId: typeof MVP_V2_POST_COMMIT_CLEANUP_FAILURE_CASE_ID;
  readonly operationSucceeded: boolean;
  readonly rollbackAttempted: boolean;
  readonly transactionFailed: boolean;
  readonly attempted: boolean;
  readonly committed: boolean;
  readonly cleanupFailed: boolean;
  readonly stageError: MvpV2StageError | null;
  readonly before: MvpV2StorageSnapshot | null;
  readonly after: MvpV2StorageSnapshot | null;
  readonly pendingSlotId: string | null;
  readonly pendingSlotRemoved: boolean | null;
  readonly pendingSlotUnindexed: boolean | null;
  readonly pendingSlotReturned: boolean | null;
  readonly publicSlotExposed: boolean;
  readonly partialSlotActive: boolean;
  readonly transaction: MvpV2TransactionEvidence;
  readonly writeObservations: readonly MvpV2SaveWriteObservation[];
}

export interface MvpV2BackendEvidence {
  readonly backend: MvpV2BackendKind;
  readonly evidenceStatus: "measured" | "insufficient-evidence" | "structural-only";
  readonly healthyActiveV8Before: boolean | null;
  readonly transaction: MvpV2TransactionEvidence;
  readonly validImport: MvpV2ValidImportEvidence | null;
  readonly invalidImports: readonly MvpV2InvalidImportEvidence[];
  readonly preSaveFailure: MvpV2PreSaveFailureEvidence | null;
  readonly stageFailures: readonly MvpV2FailureStageEvidence[];
  readonly postCommitCleanup: MvpV2PostCommitCleanupEvidence | null;
}

export interface MvpSaveEvidenceV2 {
  readonly evidenceVersion: 2;
  readonly coverage: MvpEvidenceCoverage;
  readonly validationBoundary: "sim-validator" | "missing";
  readonly versions: MvpV2VersionEvidence;
  readonly localStorage: MvpV2BackendEvidence | null;
  readonly indexedDb: MvpV2BackendEvidence | null;
}

export function createMissingSaveEvidenceV2(): MvpSaveEvidenceV2 {
  return {
    evidenceVersion: 2,
    coverage: "missing",
    validationBoundary: "missing",
    versions: {
      schemaVersion: null,
      contentVersion: null,
      rulesetVersion: null,
      worldGenerationVersion: null,
      scenarioVersion: null
    },
    localStorage: null,
    indexedDb: null
  };
}

export function createInsufficientSaveV2Result(
  details: readonly string[],
  evidenceSource: MvpRequirementResult["evidenceSource"] = "candidate-adapter"
): MvpRequirementResult {
  return {
    id: "REQ-V5-MVP-005",
    status: "INSUFFICIENT-EVIDENCE",
    summary: "Save/Session v2 evidence is required; legacy Save v1 is not executable",
    evidenceSource,
    details
  };
}
