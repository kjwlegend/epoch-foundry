import {
  MVP_V2_POST_COMMIT_CLEANUP_FAILURE_CASE_ID,
  MVP_V2_INVALID_CASE_IDS,
  type MvpV2BackendEvidence,
  type MvpV2FailureStage,
  type MvpV2FailureStageEvidence,
  type MvpV2InvalidImportEvidence,
  type MvpV2PostCommitCleanupEvidence,
  type MvpV2PreSaveFailureEvidence,
  type MvpV2SaveOperation,
  type MvpV2SaveTransactionPhase,
  type MvpV2StorageSnapshot,
  type MvpV2SaveWriteObservation
} from "./mvp-save-evidence-contract";

interface MvpSaveFailureIssues {
  readonly missing: readonly string[];
  readonly violations: readonly string[];
}

const FAILURE_STAGES = ["pre-save", "create", "read", "validate", "commit"] as const;

export function evaluateMvpSaveFailures(
  backend: MvpV2BackendEvidence | null
): MvpSaveFailureIssues {
  const missing: string[] = [];
  const violations: string[] = [];
  if (!backend) {
    missing.push("backend Save v2 failure evidence");
    return { missing, violations };
  }
  evaluateInvalidImports(backend.invalidImports, missing, violations);
  evaluateFailureStageMatrix(backend, missing, violations);
  if (backend.backend === "browser-local-storage") {
    evaluatePostCommitCleanup(backend, backend.validImport?.after ?? null, missing, violations);
  } else if (backend.postCommitCleanup !== null) {
    violations.push("IndexedDB evidence must not add an independent post-commit cleanup transaction");
  }
  return { missing, violations };
}

function evaluateInvalidImports(
  invalidImports: readonly MvpV2InvalidImportEvidence[],
  missing: string[],
  violations: string[]
): void {
  const byCase = new Map<string, MvpV2InvalidImportEvidence>();
  for (const invalid of invalidImports) {
    if (byCase.has(invalid.caseId)) violations.push(`duplicate invalid caseId=${invalid.caseId}`);
    if (!MVP_V2_INVALID_CASE_IDS.some((knownCaseId) => knownCaseId === invalid.caseId)) {
      violations.push(`unknown invalid caseId=${invalid.caseId}`);
    }
    byCase.set(invalid.caseId, invalid);
  }
  for (const caseId of MVP_V2_INVALID_CASE_IDS) {
    const invalid = byCase.get(caseId);
    const label = `invalid case=${caseId}`;
    if (!invalid) {
      missing.push(label);
      continue;
    }
    if (!invalid.reason.trim()) missing.push(`${label} reason`);
    if (!invalid.rejected) violations.push(`${label} was accepted`);
    if (!invalid.validationCompletedBeforeWrite) violations.push(`${label} did not validate before repository boundary`);
    compareCallCounts(invalid.transaction.repositoryCallCounts, invalid.writeObservations, label, missing, violations);
    if (!invalid.before || !invalid.after) {
      missing.push(`${label} named slot snapshots before/after`);
      continue;
    }
    if (!sameStorageSnapshot(invalid.before, invalid.after)) violations.push(`${label} changed active ID, visible index, or bytes`);
    if (invalid.writeObservations.some((observation) => observation.attempted || observation.committed)) {
      violations.push(`${label} made a repository observation`);
    }
    if (caseId === "protected-v7") evaluateV7Protection(invalid, missing, violations);
  }
}

function evaluateV7Protection(
  invalid: MvpV2InvalidImportEvidence,
  missing: string[],
  violations: string[]
): void {
  const protection = invalid.v7Protection;
  if (!protection) {
    missing.push("invalid case=protected-v7 raw/canonical/backup/name/export preservation");
    return;
  }
  for (const [label, value] of [
    ["raw bytes", protection.rawBytes],
    ["canonical slot", protection.canonicalSlot],
    ["backup", protection.backup],
    ["name/metadata", protection.nameMetadata],
    ["export", protection.export]
  ] as const) {
    if (value.beforeSha256 === null || value.afterSha256 === null || value.exactByteMatch === null || value.recoverable === null) {
      missing.push(`protected-v7 ${label} preservation evidence`);
    } else if (!value.exactByteMatch || !value.recoverable || value.beforeSha256 !== value.afterSha256) {
      violations.push(`protected-v7 ${label} bytes were not preserved exactly and recoverably`);
    }
  }
}

function evaluateFailureStageMatrix(
  backend: MvpV2BackendEvidence,
  missing: string[],
  violations: string[]
): void {
  if (!backend.preSaveFailure) missing.push(`${backend.backend} pre-save failure abort evidence`);
  if (backend.stageFailures.length !== FAILURE_STAGES.length) {
    missing.push(`${backend.backend} complete pre-commit failure stage matrix`);
    return;
  }
  if (new Set(backend.stageFailures.map((failure) => failure.stage)).size !== backend.stageFailures.length) {
    violations.push(`${backend.backend} failure stage matrix contains duplicate stages`);
  }
  const byStage = new Map(backend.stageFailures.map((failure) => [failure.stage, failure]));
  for (const stage of FAILURE_STAGES) {
    const failure = byStage.get(stage);
    if (!failure) {
      missing.push(`${backend.backend} failure stage=${stage}`);
      continue;
    }
    evaluateFailureStage(failure, stage, backend.backend, missing, violations);
  }
  if (backend.preSaveFailure) {
    if (backend.preSaveFailure.stage !== "pre-save") violations.push(`${backend.backend} pre-save failure is not pre-save`);
    evaluateFailureStage(backend.preSaveFailure, "pre-save", backend.backend, missing, violations);
  }
}

function evaluateFailureStage(
  failure: MvpV2FailureStageEvidence,
  stage: MvpV2FailureStage,
  backend: string,
  missing: string[],
  violations: string[]
): void {
  const label = `${backend} failure stage=${stage}`;
  if (!failure.attempted) missing.push(`${label} attempted observation`);
  if (failure.committed) violations.push(`${label} failure self-report was committed`);
  if (failure.rollbackFailed === null) missing.push(`${label} rollback result`);
  if (!failure.stageError) missing.push(`${label} typed stage error`);
  else if (failure.stageError.stage !== stage || failure.stageError.operation !== operationForStage(stage)) {
    violations.push(`${label} typed stage error does not identify the failed stage`);
  }
  if (!failure.before || !failure.after) {
    missing.push(`${label} before/after snapshot`);
    return;
  }
  if (!failure.sessionUnchanged || !failure.storageUnchanged) violations.push(`${label} changed session or storage`);
  if (!sameStorageSnapshot(failure.before, failure.after)) violations.push(`${label} changed active ID, visible index, or bytes`);
  if (failure.publicSlotExposed) violations.push(`${label} exposed a partial slot publicly`);
  if (failure.partialSlotActive) violations.push(`${label} activated a partial slot`);
  if (failure.transientSlotId !== null && failure.transientSlotRemoved !== true) {
    violations.push(`${label} left a transient slot before the atomic commit completed`);
  }
  if (failure.transientSlotId !== null && (
    failure.before.visibleSlotIds.includes(failure.transientSlotId) ||
    failure.after.visibleSlotIds.includes(failure.transientSlotId) ||
    failure.after.activeSlotId === failure.transientSlotId
  )) {
    violations.push(`${label} transient slot was visible or active`);
  }

  if (backend === "browser-indexeddb") {
    if (failure.transaction.atomicity !== "single-transaction" || failure.transaction.publicationCommit !== "single-transaction") {
      violations.push(`${label} IndexedDB failure was not one atomic transaction`);
    }
    if (failure.transaction.writeDisabledAfterFailure !== false || failure.transaction.subsequentWritesRejected !== false) {
      violations.push(`${label} IndexedDB abort disabled subsequent writes`);
    }
  }
  if (backend === "browser-local-storage" && stage === "commit") {
    if (failure.rollbackFailed === true) {
      if (failure.transaction.writeDisabledAfterFailure !== true) violations.push(`${label} rollback did not disable writes`);
      if (failure.transaction.subsequentWritesRejected !== true) violations.push(`${label} accepted a write after rollback disable`);
    } else if (failure.transaction.writeDisabledAfterFailure !== false || failure.transaction.subsequentWritesRejected !== false) {
      violations.push(`${label} successful rollback did not preserve write availability`);
    }
  }

  const failedIndex = FAILURE_STAGES.indexOf(stage);
  if (failure.writeObservations.length !== failedIndex + 1) {
    violations.push(`${label} lacks the complete attempted prefix through the failed stage`);
  }
  for (let index = 0; index < failure.writeObservations.length; index += 1) {
    const observation = failure.writeObservations[index]!;
    const expectedStage = FAILURE_STAGES[index];
    if (observation.phase !== expectedStage || observation.operation !== operationForStage(expectedStage) || !observation.attempted) {
      violations.push(`${label} observation prefix is not ordered through ${expectedStage}`);
    }
    if (index > 0 && observation.order <= failure.writeObservations[index - 1]!.order) {
      violations.push(`${label} observation order is not strictly increasing`);
    }
    if (index < failedIndex && !observation.committed) {
      violations.push(`${label} successful prefix stage=${expectedStage} was not committed`);
    }
    if (index === failedIndex && observation.committed) {
      violations.push(`${label} exact failed-stage observation was committed`);
    }
    if (failure.before && (
      observation.activeSlotId !== failure.before.activeSlotId ||
      !sameIds(observation.visibleSlotIds, failure.before.visibleSlotIds) ||
      observation.visibleIndexHash !== failure.before.visibleIndexHash
    )) {
      violations.push(`${label} observation crossed the unchanged storage boundary`);
    }
  }
  const laterObservations = failure.writeObservations.slice(failedIndex + 1);
  if (laterObservations.some((observation) => observation.attempted || observation.committed)) {
    violations.push(`${label} continued after the injected failure`);
  }
  compareCallCounts(failure.transaction.repositoryCallCounts, failure.writeObservations, label, missing, violations);
}

function evaluatePostCommitCleanup(
  backend: MvpV2BackendEvidence,
  expectedCommittedSnapshot: MvpV2StorageSnapshot | null,
  missing: string[],
  violations: string[]
): void {
  const cleanup = backend.postCommitCleanup;
  if (!cleanup) {
    missing.push("browser-local-storage post-commit cleanup evidence");
    return;
  }
  const label = "browser-local-storage post-commit cleanup";
  if (cleanup.caseId !== MVP_V2_POST_COMMIT_CLEANUP_FAILURE_CASE_ID) {
    violations.push(`${label} is not the named cleanup-delete-failed case`);
  }
  if (!cleanup.operationSucceeded) violations.push(`${label} public import operation did not return success`);
  if (cleanup.rollbackAttempted) violations.push(`${label} attempted rollback after atomic publication`);
  if (cleanup.transactionFailed) violations.push(`${label} reported a transaction failure after atomic publication`);
  if (cleanup.transaction.writeDisabledAfterFailure !== false || cleanup.transaction.subsequentWritesRejected !== false) {
    violations.push(`${label} disabled or rejected subsequent writes because of cleanup failure`);
  }
  if (!cleanup.attempted) missing.push(`${label} attempted observation`);
  if (!cleanup.before || !cleanup.after) {
    missing.push(`${label} committed before/after snapshot`);
    return;
  }
  if (!expectedCommittedSnapshot) {
    missing.push(`${label} committed valid-import snapshot`);
  } else if (!sameStorageSnapshot(cleanup.before, expectedCommittedSnapshot) || !sameStorageSnapshot(cleanup.after, expectedCommittedSnapshot)) {
    violations.push(`${label} did not observe the already committed active/index state`);
  }
  if (!sameStorageSnapshot(cleanup.before, cleanup.after)) violations.push(`${label} rolled back or changed the committed state`);
  if (!cleanup.cleanupFailed) {
    violations.push(`${label} required injected cleanup-delete-failed case was replaced by success evidence`);
    if (!cleanup.committed) violations.push(`${label} successful cleanup was not committed`);
    if (cleanup.stageError !== null) violations.push(`${label} successful cleanup reported an error`);
    if (cleanup.pendingSlotId !== null || cleanup.pendingSlotRemoved !== true ||
        cleanup.pendingSlotUnindexed !== false || cleanup.pendingSlotReturned !== false) {
      violations.push(`${label} successful cleanup retained pending residue`);
    }
  } else {
    if (cleanup.committed) violations.push(`${label} failure was reported committed`);
    if (!cleanup.stageError || cleanup.stageError.stage !== "cleanup") violations.push(`${label} lacks typed cleanup failure`);
    if (cleanup.pendingSlotId === null || cleanup.pendingSlotId.trim().length === 0) {
      violations.push(`${label} cleanup-delete-failed case lacks a stable retained pending slot ID`);
    } else if (
      cleanup.pendingSlotRemoved !== false ||
      cleanup.pendingSlotUnindexed !== true ||
      cleanup.pendingSlotReturned !== false ||
      cleanup.publicSlotExposed ||
      cleanup.partialSlotActive
    ) {
      violations.push(`${label} left an exposed or returned pending residue`);
    }
  }
  if (cleanup.pendingSlotId !== null && (
    cleanup.before.visibleSlotIds.includes(cleanup.pendingSlotId) ||
    cleanup.after.visibleSlotIds.includes(cleanup.pendingSlotId) ||
    cleanup.before.activeSlotId === cleanup.pendingSlotId ||
    cleanup.after.activeSlotId === cleanup.pendingSlotId ||
    cleanup.before.slots.some(({ slotId }) => slotId === cleanup.pendingSlotId) ||
    cleanup.after.slots.some(({ slotId }) => slotId === cleanup.pendingSlotId)
  )) violations.push(`${label} pending residue became visible or active`);
  if (cleanup.publicSlotExposed || cleanup.partialSlotActive) violations.push(`${label} exposed or activated pending residue`);
  if (cleanup.writeObservations.length !== 1 || cleanup.writeObservations[0]!.phase !== "cleanup" || cleanup.writeObservations[0]!.operation !== "delete" || !cleanup.writeObservations[0]!.attempted || cleanup.writeObservations[0]!.committed !== cleanup.committed || cleanup.writeObservations[0]!.targetSlotId !== cleanup.pendingSlotId) {
    violations.push(`${label} lacks its exact cleanup observation`);
  }
  const cleanupObservation = cleanup.writeObservations[0];
  if (cleanupObservation && (
    cleanupObservation.activeSlotId !== cleanup.before.activeSlotId ||
    !sameIds(cleanupObservation.visibleSlotIds, cleanup.before.visibleSlotIds) ||
    cleanupObservation.visibleIndexHash !== cleanup.before.visibleIndexHash
  )) {
    violations.push(`${label} cleanup observation crossed the committed storage boundary`);
  }
  compareCallCounts(cleanup.transaction.repositoryCallCounts, cleanup.writeObservations, label, missing, violations);
}

function compareCallCounts(
  counts: MvpV2InvalidImportEvidence["transaction"]["repositoryCallCounts"],
  observations: readonly MvpV2SaveWriteObservation[],
  label: string,
  missing: string[],
  violations: string[]
): void {
  if (!counts) {
    missing.push(`${label} exact repository call counts`);
    return;
  }
  const expected = { write: 0, create: 0, read: 0, validate: 0, commit: 0, delete: 0 };
  for (const observation of observations) if (observation.attempted) expected[observation.operation] += 1;
  for (const key of Object.keys(expected) as (keyof typeof expected)[]) {
    if (counts[key] !== expected[key]) violations.push(`${label} call count ${key} does not match ordered observations`);
  }
}

function operationForStage(stage: MvpV2SaveTransactionPhase): MvpV2SaveOperation {
  return stage === "pre-save" ? "write" : stage === "cleanup" ? "delete" : stage;
}

function sameStorageSnapshot(first: MvpV2StorageSnapshot, second: MvpV2StorageSnapshot): boolean {
  if (first.activeSlotId !== second.activeSlotId || !sameIds(first.visibleSlotIds, second.visibleSlotIds) || first.visibleIndexHash !== second.visibleIndexHash) return false;
  if (first.storageHash !== null && second.storageHash !== null && first.storageHash !== second.storageHash) return false;
  const normalize = (snapshot: MvpV2StorageSnapshot): string => JSON.stringify(snapshot.slots.map(({ slotId, schemaVersion, canonicalSha256, backupSha256 }) => ({ slotId, schemaVersion, canonicalSha256, backupSha256 })).sort((left, right) => left.slotId.localeCompare(right.slotId)));
  return normalize(first) === normalize(second);
}

function sameIds(first: readonly string[], second: readonly string[]): boolean {
  const sortedFirst = [...first].sort();
  const sortedSecond = [...second].sort();
  return sortedFirst.length === sortedSecond.length && sortedFirst.every((id, index) => id === sortedSecond[index]);
}
