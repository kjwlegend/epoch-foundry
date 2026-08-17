import {
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  SIMULATION_CONTENT
} from "@fluxloom/content";
import {
  Simulation,
  encodeSave
} from "@fluxloom/sim";
import type { MvpV8SaveContext } from "../../src/application/session/save-exchange";
import type { BrowserSaveRepository } from "../../src/application/session/browser-save-repository";
import { MvpV8SessionTransaction } from "../../src/application/session/mvp-v8-session-transaction";
import {
  TrackingSaveRepository
} from "./tracking-save-repository";
import {
  createBrowserRepository,
  ProbeStorage,
  snapshotBrowser
} from "./browser-save-probe-repository";

export type Phase = "pre-save" | "create" | "read" | "validate" | "commit" | "cleanup";
export type Operation = "write" | "create" | "read" | "validate" | "commit" | "delete";
export type FailureStage = Exclude<Phase, "cleanup">;

export interface VersionEvidence {
  readonly schemaVersion: number | null;
  readonly contentVersion: string | null;
  readonly rulesetVersion: string | null;
  readonly worldGenerationVersion: number | null;
  readonly scenarioVersion: number | null;
}

export interface SlotSnapshot {
  readonly slotId: string;
  readonly schemaVersion: number | null;
  readonly canonicalSha256: string | null;
  readonly backupSha256: string | null;
}

export interface StorageSnapshot {
  readonly activeSlotId: string | null;
  readonly visibleSlotIds: readonly string[];
  readonly visibleIndexHash: string | null;
  readonly slots: readonly SlotSnapshot[];
  readonly storageHash: string | null;
}

export interface CallCounts {
  readonly write: number;
  readonly create: number;
  readonly read: number;
  readonly validate: number;
  readonly commit: number;
  readonly delete: number;
}

export interface TransactionEvidence {
  readonly repositoryKind: "browser-local-storage" | "browser-indexeddb";
  readonly atomicity: "explicit-rollback" | "single-transaction";
  readonly publicationCommit: "index-key-atomic" | "single-transaction";
  readonly repositoryCallCounts: CallCounts | null;
  readonly writeDisabledAfterFailure: boolean | null;
  readonly subsequentWritesRejected: boolean | null;
}

export interface Observation {
  readonly phase: Phase;
  readonly order: number;
  readonly targetSlotId: string | null;
  readonly operation: Operation;
  readonly attempted: boolean;
  committed: boolean;
  readonly schemaVersion: number | null;
  readonly activeSlotId: string | null;
  readonly visibleSlotIds: readonly string[];
  readonly visibleIndexHash: string | null;
}

export interface BytePreservation {
  readonly beforeSha256: string | null;
  readonly afterSha256: string | null;
  readonly exactByteMatch: boolean | null;
  readonly recoverable: boolean | null;
}

export interface V7Protection {
  readonly rawBytes: BytePreservation;
  readonly canonicalSlot: BytePreservation;
  readonly backup: BytePreservation;
  readonly nameMetadata: BytePreservation;
  readonly export: BytePreservation;
}

export interface ValidImportEvidence {
  readonly accepted: boolean;
  readonly fullValidationCompletedBeforeWrite: boolean;
  readonly before: StorageSnapshot | null;
  readonly after: StorageSnapshot | null;
  readonly createdSlotId: string | null;
  readonly requestedExistingSlotId: string | null;
  readonly readBackValidated: boolean;
  readonly exactReadBackPayloadMatch: boolean | null;
  readonly transaction: TransactionEvidence;
  readonly writeObservations: readonly Observation[];
}

export interface InvalidImportEvidence {
  readonly caseId: string;
  readonly reason: string;
  readonly rejected: boolean;
  readonly validationCompletedBeforeWrite: boolean;
  readonly before: StorageSnapshot | null;
  readonly after: StorageSnapshot | null;
  readonly v7Protection: V7Protection | null;
  readonly transaction: TransactionEvidence;
  readonly writeObservations: readonly Observation[];
}

export interface StageError {
  readonly stage: Phase;
  readonly operation: Operation;
  readonly code: string;
}

export interface FailureEvidence {
  readonly stage: FailureStage;
  readonly attempted: boolean;
  readonly committed: boolean;
  readonly rollbackFailed: boolean | null;
  readonly stageError: StageError | null;
  readonly before: StorageSnapshot | null;
  readonly after: StorageSnapshot | null;
  readonly sessionUnchanged: boolean;
  readonly storageUnchanged: boolean;
  readonly transientSlotId: string | null;
  readonly transientSlotRemoved: boolean | null;
  readonly transientSlotUnindexed: boolean | null;
  readonly transientSlotReturned: boolean | null;
  readonly publicSlotExposed: boolean;
  readonly partialSlotActive: boolean;
  readonly transaction: TransactionEvidence;
  readonly writeObservations: readonly Observation[];
}

export interface BackendEvidence {
  readonly backend: "browser-local-storage" | "browser-indexeddb";
  readonly evidenceStatus: "measured" | "insufficient-evidence" | "structural-only";
  readonly healthyActiveV8Before: boolean | null;
  readonly transaction: TransactionEvidence;
  readonly validImport: ValidImportEvidence | null;
  readonly invalidImports: readonly InvalidImportEvidence[];
  readonly preSaveFailure: FailureEvidence | null;
  readonly stageFailures: readonly FailureEvidence[];
  readonly postCommitCleanup: PostCommitCleanupEvidence | null;
}

export interface SnapshotOptions {
  readonly excludeIndexPending?: boolean;
}

export interface PostCommitCleanupEvidence {
  readonly caseId: "post-commit-cleanup-delete-failed";
  readonly operationSucceeded: boolean;
  readonly rollbackAttempted: boolean;
  readonly transactionFailed: boolean;
  readonly attempted: boolean;
  readonly committed: boolean;
  readonly cleanupFailed: boolean;
  readonly stageError: StageError | null;
  readonly before: StorageSnapshot | null;
  readonly after: StorageSnapshot | null;
  readonly pendingSlotId: string | null;
  readonly pendingSlotRemoved: boolean | null;
  readonly pendingSlotUnindexed: boolean | null;
  readonly pendingSlotReturned: boolean | null;
  readonly publicSlotExposed: boolean;
  readonly partialSlotActive: boolean;
  readonly transaction: TransactionEvidence;
  readonly writeObservations: readonly Observation[];
}

export const MVP_V8_CONTEXT: MvpV8SaveContext = {
  definition:
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS.composition.definition,
  content: MVP_SIMULATION_CONTENT
};

export interface MvpV8SessionCandidate {
  readonly session: MvpV8SessionTransaction;
  readonly repository: TrackingSaveRepository;
  readonly context: MvpV8SaveContext;
  readonly serialized: string;
}

export function createMvpV8SessionCandidate(options: {
  readonly seed?: number;
  readonly serialized?: string;
  readonly name?: string;
  readonly backup?: string | null;
} = {}): MvpV8SessionCandidate {
  const serialized =
    options.serialized ?? createMvpV8Serialized(options.seed ?? 0);
  const repository = new TrackingSaveRepository(serialized, {
    ...(options.name === undefined ? {} : { name: options.name }),
    ...(options.backup === undefined ? {} : { backup: options.backup })
  });
  const session = MvpV8SessionTransaction.fromSerialized(
    repository,
    MVP_V8_CONTEXT,
    serialized
  );
  return {
    session,
    repository,
    context: MVP_V8_CONTEXT,
    serialized
  };
}

export function createMvpV8Serialized(seed = 0): string {
  const simulation = new Simulation(
    seed,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
  );
  const serialized = simulation.serializeSaveGameV8();
  if (serialized === null) {
    throw new Error("MVP V8 simulation did not produce a serialized save");
  }
  Simulation.fromSaveGameV8(
    serialized,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
  );
  return serialized;
}

export function createV7Serialized(): string {
  return encodeSave(
    new Simulation(undefined, SIMULATION_CONTENT).toSave()
  );
}

export function createImportEnvelope(
  slotName: string,
  serializedSave: string
): string {
  return JSON.stringify({
    format: "fluxloom-save-export",
    exportVersion: 1,
    slotName,
    save: JSON.parse(serializedSave) as unknown
  });
}

export interface PreparedScenario {
  readonly storage: ProbeStorage;
  readonly repository: BrowserSaveRepository;
  readonly current: string;
  readonly imported: string;
  readonly existingId: string;
  readonly before: StorageSnapshot;
}

/** Builds the real-browser-repository state used by the structural probe. */
export async function prepareScenario(
  candidateId: string
): Promise<PreparedScenario> {
  const existingId = `${candidateId}-existing`;
  const storage = new ProbeStorage({ unrelated: "keep" });
  const repository = createBrowserRepository(storage, [existingId, candidateId]);
  const current = createMvpV8Serialized(100);
  const imported = createMvpV8Serialized(101);
  await repository.writeActive(current);
  await repository.createSlot("Existing slot", createMvpV8Serialized(102));
  await repository.setActiveSlot("slot.default");
  const before = await snapshotBrowser(repository, storage);
  return { storage, repository, current, imported, existingId, before };
}
