import type {
  MvpSaveEvidenceV2,
  MvpV2BackendEvidence,
  MvpV2BytePreservationEvidence,
  MvpV2FailureStageEvidence,
  MvpV2InvalidImportEvidence,
  MvpV2PreSaveFailureEvidence,
  MvpV2PostCommitCleanupEvidence,
  MvpV2RepositoryCallCounts,
  MvpV2SaveWriteObservation,
  MvpV2StageError,
  MvpV2StorageSnapshot,
  MvpV2TransactionEvidence,
  MvpV2ValidImportEvidence,
  MvpV2V7ProtectionEvidence,
  MvpV2VersionEvidence
} from "./mvp-save-evidence-contract";
import { MVP_V2_POST_COMMIT_CLEANUP_FAILURE_CASE_ID } from "./mvp-save-evidence-contract";

export interface MvpSaveEvidenceShapeCheck {
  readonly evidence: MvpSaveEvidenceV2 | null;
  readonly missing: readonly string[];
}

const PHASES = ["pre-save", "create", "read", "validate", "commit", "cleanup"] as const;
const FAILURE_PHASES = ["pre-save", "create", "read", "validate", "commit"] as const;
const OPERATIONS = ["write", "create", "read", "validate", "commit", "delete"] as const;

export function validateMvpSaveEvidenceShape(input: unknown): MvpSaveEvidenceShapeCheck {
  const missing: string[] = [];
  if (!isRecord(input)) return { evidence: null, missing: ["evidenceVersion=2 save evidence"] };
  if (Object.prototype.hasOwnProperty.call(input, "healthyActiveV8Before")) {
    missing.push("top-level healthyActiveV8Before is not accepted; health belongs to each backend");
  }
  if (input.evidenceVersion !== 2) missing.push("evidenceVersion=2");
  if (input.coverage !== "measured" && input.coverage !== "missing") missing.push("save evidence coverage");
  if (input.validationBoundary !== "sim-validator" && input.validationBoundary !== "missing") {
    missing.push("save validation boundary");
  }
  if (!isVersions(input.versions)) missing.push("V8 save version evidence shape");
  if (input.localStorage === undefined) missing.push("localStorage backend evidence");
  else if (input.localStorage !== null && !isBackendEvidence(input.localStorage)) missing.push("localStorage backend evidence shape");
  if (input.indexedDb === undefined) missing.push("IndexedDB backend evidence");
  else if (input.indexedDb !== null && !isBackendEvidence(input.indexedDb)) missing.push("IndexedDB backend evidence shape");
  if (input.coverage === "measured") validateMeasuredEvidence(input, missing);
  return {
    evidence: missing.length === 0 ? (input as unknown as MvpSaveEvidenceV2) : null,
    missing
  };
}

function isBackendEvidence(value: unknown): value is MvpV2BackendEvidence {
  if (!isRecord(value) || !["browser-local-storage", "browser-indexeddb"].includes(String(value.backend))) return false;
  return ["measured", "insufficient-evidence", "structural-only"].includes(String(value.evidenceStatus)) &&
    isBooleanOrNull(value.healthyActiveV8Before) && isTransaction(value.transaction) &&
    (value.validImport === null || isValidImport(value.validImport)) &&
    Array.isArray(value.invalidImports) && value.invalidImports.every(isInvalidImport) &&
    (value.preSaveFailure === null || isFailureStage(value.preSaveFailure)) &&
    Array.isArray(value.stageFailures) && value.stageFailures.every(isFailureStage) &&
    (value.postCommitCleanup === null || isPostCommitCleanup(value.postCommitCleanup));
}

function isValidImport(value: unknown): value is MvpV2ValidImportEvidence {
  if (!isRecord(value)) return false;
  return typeof value.accepted === "boolean" &&
    typeof value.fullValidationCompletedBeforeWrite === "boolean" &&
    isSnapshotOrNull(value.before) && isSnapshotOrNull(value.after) &&
    isStringOrNull(value.createdSlotId) && isStringOrNull(value.requestedExistingSlotId) &&
    typeof value.readBackValidated === "boolean" && isBooleanOrNull(value.exactReadBackPayloadMatch) &&
    isTransaction(value.transaction) && isObservations(value.writeObservations);
}

function isInvalidImport(value: unknown): value is MvpV2InvalidImportEvidence {
  if (!isRecord(value)) return false;
  return typeof value.caseId === "string" && typeof value.reason === "string" && value.reason.length > 0 &&
    typeof value.rejected === "boolean" && typeof value.validationCompletedBeforeWrite === "boolean" &&
    isSnapshotOrNull(value.before) && isSnapshotOrNull(value.after) &&
    (value.v7Protection === null || isV7Protection(value.v7Protection)) &&
    isTransaction(value.transaction) && isObservations(value.writeObservations);
}

function isV7Protection(value: unknown): value is MvpV2V7ProtectionEvidence {
  if (!isRecord(value)) return false;
  return isBytePreservation(value.rawBytes) && isBytePreservation(value.canonicalSlot) &&
    isBytePreservation(value.backup) && isBytePreservation(value.nameMetadata) &&
    isBytePreservation(value.export);
}

function isBytePreservation(value: unknown): value is MvpV2BytePreservationEvidence {
  if (!isRecord(value)) return false;
  return isStringOrNull(value.beforeSha256) && isStringOrNull(value.afterSha256) &&
    isBooleanOrNull(value.exactByteMatch) && isBooleanOrNull(value.recoverable);
}

function isFailureStage(value: unknown): value is MvpV2FailureStageEvidence {
  if (!isRecord(value)) return false;
  return isFailurePhase(value.stage) && typeof value.attempted === "boolean" &&
    typeof value.committed === "boolean" && isBooleanOrNull(value.rollbackFailed) && isStageError(value.stageError) &&
    isSnapshotOrNull(value.before) && isSnapshotOrNull(value.after) &&
    typeof value.sessionUnchanged === "boolean" && typeof value.storageUnchanged === "boolean" &&
    isStringOrNull(value.transientSlotId) && isBooleanOrNull(value.transientSlotRemoved) &&
    isBooleanOrNull(value.transientSlotUnindexed) && isBooleanOrNull(value.transientSlotReturned) &&
    typeof value.publicSlotExposed === "boolean" && typeof value.partialSlotActive === "boolean" &&
    isTransaction(value.transaction) && isObservations(value.writeObservations);
}

function isPostCommitCleanup(value: unknown): value is MvpV2PostCommitCleanupEvidence {
  if (!isRecord(value)) return false;
  return value.caseId === MVP_V2_POST_COMMIT_CLEANUP_FAILURE_CASE_ID &&
    typeof value.operationSucceeded === "boolean" &&
    typeof value.rollbackAttempted === "boolean" &&
    typeof value.transactionFailed === "boolean" &&
    typeof value.attempted === "boolean" && typeof value.committed === "boolean" &&
    typeof value.cleanupFailed === "boolean" && isStageError(value.stageError) &&
    isSnapshotOrNull(value.before) && isSnapshotOrNull(value.after) &&
    isStringOrNull(value.pendingSlotId) && isBooleanOrNull(value.pendingSlotRemoved) &&
    isBooleanOrNull(value.pendingSlotUnindexed) && isBooleanOrNull(value.pendingSlotReturned) &&
    typeof value.publicSlotExposed === "boolean" && typeof value.partialSlotActive === "boolean" &&
    isTransaction(value.transaction) && isObservations(value.writeObservations);
}

function isSnapshotOrNull(value: unknown): value is MvpV2StorageSnapshot | null {
  if (value === null) return true;
  if (!isRecord(value) || !isStringOrNull(value.activeSlotId) ||
      !isStringOrNull(value.visibleIndexHash) || !isStringOrNull(value.storageHash) ||
      !Array.isArray(value.visibleSlotIds) || !Array.isArray(value.slots)) return false;
  if (!value.visibleSlotIds.every((id) => typeof id === "string")) return false;
  if (new Set(value.visibleSlotIds).size !== value.visibleSlotIds.length) return false;
  const slotIds = new Set<string>();
  for (const slot of value.slots) {
    if (!isRecord(slot) || typeof slot.slotId !== "string" || slotIds.has(slot.slotId)) return false;
    if (!isSafeIntegerOrNull(slot.schemaVersion) || typeof slot.canonicalSha256 !== "string" ||
        !isStringOrNull(slot.backupSha256)) return false;
    slotIds.add(slot.slotId);
  }
  return value.visibleSlotIds.every((id) => slotIds.has(id)) &&
    (value.activeSlotId === null || value.visibleSlotIds.includes(value.activeSlotId));
}

function isObservations(value: unknown): value is readonly MvpV2SaveWriteObservation[] {
  if (!Array.isArray(value)) return false;
  return value.every((observation) => {
    if (!isRecord(observation)) return false;
    if (!isPhase(observation.phase) || !isSafeInteger(observation.order) ||
        !isStringOrNull(observation.targetSlotId) || !isOperation(observation.operation) ||
        typeof observation.attempted !== "boolean" || typeof observation.committed !== "boolean" ||
        !isSafeIntegerOrNull(observation.schemaVersion) || !isStringOrNull(observation.activeSlotId) ||
        !Array.isArray(observation.visibleSlotIds) || !isStringOrNull(observation.visibleIndexHash)) return false;
    return observation.visibleSlotIds.every((id) => typeof id === "string") &&
      new Set(observation.visibleSlotIds).size === observation.visibleSlotIds.length &&
      (observation.activeSlotId === null || observation.visibleSlotIds.includes(observation.activeSlotId));
  });
}

function isTransaction(value: unknown): value is MvpV2TransactionEvidence {
  if (!isRecord(value) || !["browser-local-storage", "browser-indexeddb", "structural-fixture"].includes(String(value.repositoryKind))) {
    return false;
  }
  return ["single-transaction", "explicit-rollback", "structural-only", "missing"].includes(String(value.atomicity)) &&
    ["index-key-atomic", "single-transaction", "structural-only", "missing"].includes(String(value.publicationCommit)) &&
    (value.repositoryCallCounts === null || isCallCounts(value.repositoryCallCounts)) &&
    isBooleanOrNull(value.writeDisabledAfterFailure) && isBooleanOrNull(value.subsequentWritesRejected);
}

function isCallCounts(value: unknown): value is MvpV2RepositoryCallCounts {
  if (!isRecord(value)) return false;
  return ["write", "create", "read", "validate", "commit", "delete"].every(
    (key) => isSafeInteger(value[key]) && (value[key] as number) >= 0
  );
}

function isStageError(value: unknown): value is MvpV2StageError | null {
  if (value === null) return true;
  if (!isRecord(value)) return false;
  const expected: Record<string, readonly [string, string]> = {
    "pre-save": ["write", "pre-save-write-failed"],
    create: ["create", "create-failed"],
    read: ["read", "read-back-failed"],
    validate: ["validate", "sim-validation-failed"],
    commit: ["commit", "atomic-commit-failed"],
    cleanup: ["delete", "cleanup-delete-failed"]
  };
  const match = expected[String(value.stage)];
  return Boolean(match && value.operation === match[0] && value.code === match[1]);
}

function validateMeasuredEvidence(input: Record<string, unknown>, missing: string[]): void {
  for (const backend of [input.localStorage, input.indexedDb]) {
    if (!isRecord(backend)) continue;
    if (backend.evidenceStatus !== "measured") continue;
    const snapshots: unknown[] = [];
    const observations: unknown[] = [];
    const collect = (value: unknown): void => {
      if (Array.isArray(value)) {
        for (const entry of value) collect(entry);
      } else if (isRecord(value)) {
        snapshots.push(value.before, value.after);
        if (Array.isArray(value.writeObservations)) observations.push(...value.writeObservations);
      }
    };
    collect(backend.validImport);
    collect(backend.invalidImports);
    collect(backend.preSaveFailure);
    collect(backend.stageFailures);
    collect(backend.postCommitCleanup);
    for (const snapshot of snapshots) {
      if (isRecord(snapshot) && (typeof snapshot.visibleIndexHash !== "string" || snapshot.visibleIndexHash.length === 0)) {
        missing.push("measured visible slot index hash");
      }
      if (isRecord(snapshot) && (typeof snapshot.storageHash !== "string" || snapshot.storageHash.length === 0)) {
        missing.push("measured storage snapshot hash");
      }
      if (isRecord(snapshot) && Array.isArray(snapshot.slots)) {
        for (const slot of snapshot.slots) {
          if (!isRecord(slot) || !isNonEmptyString(slot.canonicalSha256) ||
              (slot.backupSha256 !== null && !isNonEmptyString(slot.backupSha256))) {
            missing.push("measured slot canonical/backup SHA-256 digest");
          }
        }
      }
    }
    for (const observation of observations) {
      if (isRecord(observation) && (typeof observation.visibleIndexHash !== "string" || observation.visibleIndexHash.length === 0)) {
        missing.push("measured observation visible slot index hash");
      }
    }
    const visitPreservation = (value: unknown): void => {
      if (Array.isArray(value)) {
        for (const entry of value) visitPreservation(entry);
      } else if (isRecord(value)) {
        if ((Object.prototype.hasOwnProperty.call(value, "beforeSha256") ||
          Object.prototype.hasOwnProperty.call(value, "afterSha256")) &&
          (!isNonEmptyString(value.beforeSha256) || !isNonEmptyString(value.afterSha256))) {
          missing.push("measured byte-preservation SHA-256 digest");
        }
        for (const nested of Object.values(value)) visitPreservation(nested);
      }
    };
    visitPreservation([input.localStorage, input.indexedDb]);
  }
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function isPhase(value: unknown): value is MvpV2FailureStageEvidence["stage"] {
  return PHASES.includes(value as (typeof PHASES)[number]);
}

function isFailurePhase(value: unknown): value is MvpV2FailureStageEvidence["stage"] {
  return FAILURE_PHASES.includes(value as (typeof FAILURE_PHASES)[number]);
}

function isOperation(value: unknown): boolean {
  return OPERATIONS.includes(value as (typeof OPERATIONS)[number]);
}

function isSafeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}

function isSafeIntegerOrNull(value: unknown): value is number | null {
  return value === null || isSafeInteger(value);
}

function isBooleanOrNull(value: unknown): value is boolean | null {
  return typeof value === "boolean" || value === null;
}

function isStringOrNull(value: unknown): value is string | null {
  return typeof value === "string" || value === null;
}

function isVersions(value: unknown): value is MvpV2VersionEvidence {
  if (!isRecord(value)) return false;
  return isSafeIntegerOrNull(value.schemaVersion) && isStringOrNull(value.contentVersion) &&
    isStringOrNull(value.rulesetVersion) && isSafeIntegerOrNull(value.worldGenerationVersion) &&
    isSafeIntegerOrNull(value.scenarioVersion);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
