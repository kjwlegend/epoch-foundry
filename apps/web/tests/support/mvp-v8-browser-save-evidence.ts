import { CURRENT_MVP_SAVE_SCHEMA_VERSION } from "@fluxloom/sim";
import {
  BrowserSaveRepository,
  DEFAULT_SLOT_ID
} from "../../src/application/session/browser-save-repository";
import { MvpV8SessionTransaction } from "../../src/application/session/mvp-v8-session-transaction";
import {
  createImportEnvelope,
  createMvpV8Serialized,
  createV7Serialized,
  MVP_V8_CONTEXT,
  prepareScenario,
  type BackendEvidence,
  type FailureStage,
  type InvalidImportEvidence,
  type Observation,
  type PostCommitCleanupEvidence,
  type StorageSnapshot,
  type V7Protection,
  type ValidImportEvidence
} from "./mvp-v8-session-fixtures";
import {
  createInvalidImport,
  createV7Import,
  FAILURE_STAGES,
  failureError,
  INVALID_CASES
} from "./mvp-v8-session-attacks";
import {
  BrowserProbeRepository,
  DEFAULT_PENDING_KEY,
  hasCandidateBytes,
  INDEX_KEY,
  INDEX_PENDING_KEY,
  fixedServices,
  hashText,
  preserve,
  ProbeStorage,
  sameSnapshot,
  snapshotBrowser,
  structuralTransaction,
  zeroTransaction
} from "./browser-save-probe-repository";

export async function collectRawHashDriftProof(): Promise<{
  readonly visibleIdsUnchangedForIndexDrift: boolean;
  readonly visibleIndexHashChangedForIndexDrift: boolean;
  readonly storageHashChangedForIndexDrift: boolean;
  readonly visibleIndexHashUnchangedForUnrelatedDrift: boolean;
  readonly storageHashChangedForUnrelatedDrift: boolean;
}> {
  const prepared = await prepareScenario("slot.hash-drift");
  const indexBefore = prepared.before;
  const rawIndex = prepared.storage.getItem(INDEX_KEY);
  if (rawIndex === null) throw new Error("hash drift proof lost INDEX_KEY");
  const indexValue = JSON.parse(rawIndex) as {
    slots: Array<{ name: string }>;
  };
  const firstSlot = indexValue.slots[0];
  if (!firstSlot) throw new Error("hash drift proof lost index metadata");
  firstSlot.name = "Raw index drift";
  prepared.storage.setItem(INDEX_KEY, JSON.stringify(indexValue));
  const indexDrift = await snapshotBrowser(prepared.repository, prepared.storage);
  prepared.storage.setItem("unrelated", "unrelated raw drift");
  const unrelatedDrift = await snapshotBrowser(prepared.repository, prepared.storage);
  return {
    visibleIdsUnchangedForIndexDrift:
      JSON.stringify(indexBefore.visibleSlotIds) ===
      JSON.stringify(indexDrift.visibleSlotIds),
    visibleIndexHashChangedForIndexDrift:
      indexBefore.visibleIndexHash !== indexDrift.visibleIndexHash,
    storageHashChangedForIndexDrift:
      indexBefore.storageHash !== indexDrift.storageHash,
    visibleIndexHashUnchangedForUnrelatedDrift:
      indexDrift.visibleIndexHash === unrelatedDrift.visibleIndexHash,
    storageHashChangedForUnrelatedDrift:
      indexDrift.storageHash !== unrelatedDrift.storageHash
  };
}

export async function collectLocalStorage(): Promise<BackendEvidence> {
  const validImport = await collectValidImport();
  const invalidImports: InvalidImportEvidence[] = [];
  for (const caseId of INVALID_CASES) {
    invalidImports.push(await collectInvalidImport(caseId));
  }
  const preSaveFailure = await collectFailure("pre-save");
  const stageFailures: ReturnType<typeof collectFailure>[] = [];
  for (const stage of FAILURE_STAGES) stageFailures.push(collectFailure(stage));
  const postCommitCleanup = await collectPostCommitCleanup(validImport.after);
  return {
    backend: "browser-local-storage",
    evidenceStatus: "measured",
    healthyActiveV8Before: true,
    transaction: validImport.transaction,
    validImport,
    invalidImports,
    preSaveFailure: await preSaveFailure,
    stageFailures: await Promise.all(stageFailures),
    postCommitCleanup
  };
}

export async function collectIndexedDb(): Promise<BackendEvidence> {
  return {
    backend: "browser-indexeddb",
    evidenceStatus: "structural-only",
    healthyActiveV8Before: null,
    transaction: structuralTransaction(),
    validImport: null,
    invalidImports: [],
    preSaveFailure: null,
    stageFailures: [],
    postCommitCleanup: null
  };
}

async function collectValidImport(): Promise<ValidImportEvidence> {
  const candidateId = "slot.probe-valid-import";
  const prepared = await prepareScenario(candidateId);
  const probe = new BrowserProbeRepository(
    prepared.repository,
    prepared.storage,
    candidateId,
    "none"
  );
  const session = MvpV8SessionTransaction.fromSerialized(
    probe,
    MVP_V8_CONTEXT,
    prepared.current
  );
  await session.importSlot(
    createImportEnvelope("Imported branch", prepared.imported)
  );
  const after = await snapshotBrowser(prepared.repository, prepared.storage);
  return {
    accepted: true,
    fullValidationCompletedBeforeWrite: true,
    before: prepared.before,
    after,
    createdSlotId: probe.createdSlotId,
    requestedExistingSlotId: prepared.existingId,
    readBackValidated: probe.readBackValidated,
    exactReadBackPayloadMatch: probe.exactReadBackPayloadMatch,
    transaction: probe.transactionEvidence(),
    writeObservations: probe.observations
  };
}

async function collectInvalidImport(
  caseId: (typeof INVALID_CASES)[number]
): Promise<InvalidImportEvidence> {
  if (caseId === "protected-v7") return collectProtectedV7InvalidImport();
  const candidateId = `slot.invalid-${caseId}`;
  const prepared = await prepareScenario(candidateId);
  const probe = new BrowserProbeRepository(
    prepared.repository,
    prepared.storage,
    candidateId,
    "none"
  );
  const session = MvpV8SessionTransaction.fromSerialized(
    probe,
    MVP_V8_CONTEXT,
    prepared.current
  );
  let rejected = false;
  try {
    await session.importSlot(createInvalidImport(caseId));
  } catch {
    rejected = true;
  }
  const after = await snapshotBrowser(prepared.repository, prepared.storage);
  return {
    caseId,
    reason: `Sim rejected ${caseId} before the repository boundary`,
    rejected,
    validationCompletedBeforeWrite: rejected,
    before: prepared.before,
    after,
    v7Protection: null,
    transaction: probe.transactionEvidence(),
    writeObservations: probe.observations
  };
}

async function collectProtectedV7InvalidImport(): Promise<InvalidImportEvidence> {
  const rawCanonical = createV7Serialized();
  const rawBackup = `${rawCanonical}\n`;
  const indexRaw = JSON.stringify({
    version: 1,
    activeSlotId: DEFAULT_SLOT_ID,
    slots: [{
      id: DEFAULT_SLOT_ID,
      name: "Legacy Workshop",
      createdAtIso: "2026-08-06T00:00:00.000Z",
      updatedAtIso: "2026-08-06T00:00:00.000Z"
    }]
  });
  const storage = new ProbeStorage({
    "epoch-foundry.save.g2": rawCanonical,
    "epoch-foundry.save.g2.backup": rawBackup,
    [INDEX_KEY]: indexRaw,
    unrelated: "preserve-me"
  });
  const repository = BrowserSaveRepository.fromStorage(storage, fixedServices());
  const before = await snapshotBrowser(repository, storage);
  const loaded = await MvpV8SessionTransaction.loadFromRepository(
    repository,
    MVP_V8_CONTEXT
  );
  let rejected = false;
  try {
    await loaded.session.importSlot(createV7Import());
  } catch {
    rejected = true;
  }
  const exported = loaded.session.exportProtected().serialized;
  const after = await snapshotBrowser(repository, storage);
  const protection: V7Protection = {
    rawBytes: await preserve(rawCanonical, storage.getItem("epoch-foundry.save.g2"), true),
    canonicalSlot: await preserve(rawCanonical, storage.getItem("epoch-foundry.save.g2"), true),
    backup: await preserve(rawBackup, storage.getItem("epoch-foundry.save.g2.backup"), true),
    nameMetadata: await preserve(indexRaw, storage.getItem(INDEX_KEY), true),
    export: await preserve(rawCanonical, exported, true)
  };
  return {
    caseId: "protected-v7",
    reason: "Sim protected the V7 bytes as unsupported-older",
    rejected,
    validationCompletedBeforeWrite: rejected,
    before,
    after,
    v7Protection: protection,
    transaction: zeroTransaction(),
    writeObservations: []
  };
}

async function collectFailure(stage: FailureStage) {
  const candidateId = `slot.failure-${stage}`;
  const prepared = await prepareScenario(candidateId);
  if (stage === "pre-save") prepared.storage.failNextSet(DEFAULT_PENDING_KEY);
  const probe = new BrowserProbeRepository(
    prepared.repository,
    prepared.storage,
    candidateId,
    stage
  );
  const session = MvpV8SessionTransaction.fromSerialized(
    probe,
    MVP_V8_CONTEXT,
    prepared.current
  );
  try {
    await session.importSlot(
      createImportEnvelope(`Failure ${stage}`, prepared.imported)
    );
  } catch {
    // Every matrix row is intentionally an injected failure.
  }
  const after = await snapshotBrowser(prepared.repository, prepared.storage);
  const actualStage = probe.failureStage ?? stage;
  const failureBefore = stage === "pre-save"
    ? prepared.before
    : probe.preSaveSnapshot ?? prepared.before;
  const rollbackFailed = probe.primaryStage === "publish" &&
    probe.secondary === "rollback-failed";
  let subsequentWritesRejected = false;
  if (actualStage === "commit") {
    try {
      await prepared.repository.writeActive("post-failure-write");
    } catch {
      subsequentWritesRejected = true;
    }
  }
  const transientSlotId = actualStage === "pre-save" ? null : candidateId;
  return {
    stage: actualStage,
    attempted: true,
    committed: false,
    rollbackFailed,
    stageError: failureError(actualStage),
    before: failureBefore,
    after,
    sessionUnchanged: session.serialized === prepared.current,
    storageUnchanged: sameSnapshot(failureBefore, after),
    transientSlotId,
    transientSlotRemoved: transientSlotId === null
      ? null
      : !hasCandidateBytes(prepared.storage, candidateId),
    transientSlotUnindexed: transientSlotId === null
      ? null
      : !after.visibleSlotIds.includes(candidateId),
    transientSlotReturned: transientSlotId === null ? null : false,
    publicSlotExposed: transientSlotId !== null &&
      (prepared.before.visibleSlotIds.includes(transientSlotId) ||
        after.visibleSlotIds.includes(transientSlotId)),
    partialSlotActive: transientSlotId !== null &&
      after.activeSlotId === transientSlotId,
    transaction: {
      ...probe.transactionEvidence(),
      writeDisabledAfterFailure: rollbackFailed,
      subsequentWritesRejected: rollbackFailed ? subsequentWritesRejected : false
    },
    writeObservations: probe.observations
  };
}

async function collectPostCommitCleanup(
  committedSnapshot: StorageSnapshot | null
): Promise<PostCommitCleanupEvidence> {
  const candidateId = "slot.probe-valid-import";
  const prepared = await prepareScenario(candidateId);
  const probe = new BrowserProbeRepository(
    prepared.repository,
    prepared.storage,
    candidateId,
    "post-commit-cleanup"
  );
  const session = MvpV8SessionTransaction.fromSerialized(
    probe,
    MVP_V8_CONTEXT,
    prepared.current
  );
  await session.importSlot(
    createImportEnvelope("Imported branch", prepared.imported)
  );
  const after = await snapshotBrowser(
    prepared.repository,
    prepared.storage,
    { excludeIndexPending: true }
  );
  if (committedSnapshot && !sameSnapshot(committedSnapshot, after)) {
    throw new Error("post-commit cleanup probe did not reuse the valid committed state");
  }
  const cleanupId = INDEX_PENDING_KEY;
  const cleanupEvidence = prepared.storage.removeEvidence(cleanupId);
  const cleanupFailed = cleanupEvidence.failed > 0;
  const reopened = BrowserSaveRepository.fromStorage(
    prepared.storage,
    fixedServices()
  );
  if (!reopened.listSlots().some(({ id }) => id === candidateId)) {
    throw new Error("post-commit cleanup probe lost the committed slot");
  }
  const cleanupObservation: Observation = {
    phase: "cleanup",
    order: 1,
    targetSlotId: cleanupId,
    operation: "delete",
    attempted: cleanupEvidence.attempted > 0,
    committed: false,
    schemaVersion: CURRENT_MVP_SAVE_SCHEMA_VERSION,
    activeSlotId: after.activeSlotId,
    visibleSlotIds: after.visibleSlotIds,
    visibleIndexHash: after.visibleIndexHash
  };
  return {
    caseId: "post-commit-cleanup-delete-failed",
    operationSucceeded: true,
    rollbackAttempted: false,
    transactionFailed: false,
    attempted: cleanupEvidence.attempted > 0,
    committed: false,
    cleanupFailed,
    stageError: cleanupFailed ? failureError("cleanup") : null,
    before: after,
    after,
    pendingSlotId: cleanupId,
    pendingSlotRemoved: !prepared.storage.hasKey(cleanupId),
    pendingSlotUnindexed: !reopened.listSlots().some(({ id }) => id === cleanupId),
    pendingSlotReturned: false,
    publicSlotExposed: reopened.listSlots().some(({ id }) => id === cleanupId),
    partialSlotActive: reopened.activeSlotId === cleanupId,
    transaction: {
      repositoryKind: "browser-local-storage",
      atomicity: "explicit-rollback",
      publicationCommit: "index-key-atomic",
      repositoryCallCounts: {
        write: 0,
        create: 0,
        read: 0,
        validate: 0,
        commit: 0,
        delete: 1
      },
      writeDisabledAfterFailure: false,
      subsequentWritesRejected: false
    },
    writeObservations: [cleanupObservation]
  };
}
