import { CURRENT_MVP_SAVE_SCHEMA_VERSION } from "@fluxloom/sim";
import {
  BrowserSaveRepository,
  type SaveSlotSummary
} from "../../src/application/session/browser-save-repository";
import type { SaveRepository } from "../../src/application/session/save-repository";
import type {
  CallCounts,
  FailureStage,
  Observation,
  Operation,
  Phase,
  SnapshotOptions,
  SlotSnapshot,
  StorageSnapshot,
  TransactionEvidence
} from "./mvp-v8-session-fixtures";

export const INDEX_KEY = "epoch-foundry.save.g2.index";
export const INDEX_PENDING_KEY = "epoch-foundry.save.g2.index.pending";
export const DEFAULT_PENDING_KEY = "epoch-foundry.save.g2.pending";

export type MutableCounts = {
  -readonly [Key in keyof CallCounts]: number;
};

/** Storage spy used by the measured localStorage evidence path. */
export class ProbeStorage implements Storage {
  private readonly values = new Map<string, string>();
  private readonly nextSetFailures = new Map<string, number>();
  private readonly nextGetFailures = new Map<string, number>();
  private readonly nextRemoveFailures = new Map<string, number>();
  private readonly getFailuresAt = new Map<string, Set<number>>();
  private readonly setCounts = new Map<string, number>();
  private readonly getCounts = new Map<string, number>();
  private readonly removeCounts = new Map<string, number>();
  private readonly removeFailureCounts = new Map<string, number>();

  constructor(initial: Readonly<Record<string, string>> = {}) {
    for (const [key, value] of Object.entries(initial)) this.values.set(key, value);
  }

  get length(): number {
    return this.values.size;
  }

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    const call = (this.getCounts.get(key) ?? 0) + 1;
    this.getCounts.set(key, call);
    const failures = this.getFailuresAt.get(key);
    if (failures?.delete(call)) {
      throw new Error(`Injected getItem failure for ${key}`);
    }
    const nextFailure = this.nextGetFailures.get(key) ?? 0;
    if (nextFailure > 0) {
      if (nextFailure === 1) this.nextGetFailures.delete(key);
      else this.nextGetFailures.set(key, nextFailure - 1);
      throw new Error(`Injected getItem failure for ${key}`);
    }
    return this.values.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.values.keys()].sort()[index] ?? null;
  }

  removeItem(key: string): void {
    this.removeCounts.set(key, (this.removeCounts.get(key) ?? 0) + 1);
    const remaining = this.nextRemoveFailures.get(key) ?? 0;
    if (remaining > 0) {
      this.removeFailureCounts.set(
        key,
        (this.removeFailureCounts.get(key) ?? 0) + 1
      );
      if (remaining === 1) this.nextRemoveFailures.delete(key);
      else this.nextRemoveFailures.set(key, remaining - 1);
      throw new Error(`Injected removeItem failure for ${key}`);
    }
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    const call = (this.setCounts.get(key) ?? 0) + 1;
    this.setCounts.set(key, call);
    const remaining = this.nextSetFailures.get(key) ?? 0;
    if (remaining > 0) {
      if (remaining === 1) this.nextSetFailures.delete(key);
      else this.nextSetFailures.set(key, remaining - 1);
      throw new Error(`Injected setItem failure for ${key}`);
    }
    this.values.set(key, value);
  }

  failNextSet(key: string): void {
    this.nextSetFailures.set(key, (this.nextSetFailures.get(key) ?? 0) + 1);
  }

  failNextGet(key: string): void {
    this.nextGetFailures.set(key, (this.nextGetFailures.get(key) ?? 0) + 1);
  }

  failNextRemove(key: string): void {
    this.nextRemoveFailures.set(key, (this.nextRemoveFailures.get(key) ?? 0) + 1);
  }

  failOnGetCalls(key: string, calls: readonly number[]): void {
    this.getFailuresAt.set(key, new Set(calls));
  }

  hasKey(key: string): boolean {
    return this.values.has(key);
  }

  snapshot(): Readonly<Record<string, string>> {
    return Object.fromEntries(
      [...this.values.entries()].sort(([first], [second]) =>
        first.localeCompare(second)
      )
    );
  }

  removeEvidence(key: string): {
    readonly attempted: number;
    readonly failed: number;
  } {
    return {
      attempted: this.removeCounts.get(key) ?? 0,
      failed: this.removeFailureCounts.get(key) ?? 0
    };
  }
}

/** Real BrowserSaveRepository wrapper that records the atomic transaction phases. */
export class BrowserProbeRepository implements SaveRepository {
  readonly backend = "local-storage" as const;
  readonly observations: Observation[] = [];
  readonly counts: MutableCounts = zeroCounts();
  readonly readBackValidated = true;
  exactReadBackPayloadMatch: boolean | null = null;
  failureStage: FailureStage | null = null;
  primaryStage: string | null = null;
  secondary: string | null = null;
  preSaveSnapshot: StorageSnapshot | null = null;
  private createdSlotIdValue: string | null = null;

  constructor(
    private readonly raw: BrowserSaveRepository,
    private readonly storage: ProbeStorage,
    private readonly candidateId: string,
    private readonly fault: FailureStage | "none" | "post-commit-cleanup"
  ) {}

  get activeSlotId(): string {
    return this.raw.activeSlotId;
  }

  listSlots(): readonly SaveSlotSummary[] {
    return this.raw.listSlots();
  }

  readActive(): Promise<string | null> {
    return this.raw.readActive();
  }

  readSlot(slotId: string): Promise<string | null> {
    return this.raw.readSlot(slotId);
  }

  readBackup(slotId: string): Promise<string | null> {
    return this.raw.readBackup(slotId);
  }

  async writeActive(serialized: string): Promise<void> {
    this.counts.write += 1;
    const observation = this.addObservation(
      "pre-save",
      "write",
      this.raw.activeSlotId,
      true,
      false
    );
    try {
      await this.raw.writeActive(serialized);
      observation.committed = true;
      this.preSaveSnapshot = await snapshotBrowser(this.raw, this.storage);
      if (this.fault === "create") {
        this.storage.failNextSet(`${candidateKey(this.candidateId)}.pending`);
      } else if (this.fault === "read") {
        this.storage.failOnGetCalls(candidateKey(this.candidateId), [4]);
      } else if (this.fault === "commit") {
        this.storage.failNextSet(INDEX_PENDING_KEY);
        this.storage.failNextSet(INDEX_KEY);
      } else if (this.fault === "post-commit-cleanup") {
        this.storage.failNextRemove(INDEX_PENDING_KEY);
      }
    } catch {
      this.failureStage = "pre-save";
      throw new Error("injected pre-save write failure");
    }
  }

  writeSlot(slotId: string, serialized: string): Promise<void> {
    return this.raw.writeSlot(slotId, serialized);
  }

  createSlot(name: string, serialized: string): Promise<SaveSlotSummary> {
    return this.raw.createSlot(name, serialized);
  }

  async createSlotValidated(
    name: string,
    serialized: string,
    validateReadBack: (serialized: string) => void
  ): Promise<SaveSlotSummary> {
    this.counts.create += 1;
    const create = this.addObservation(
      "create",
      "create",
      this.candidateId,
      true,
      false
    );
    try {
      const summary = await this.raw.createSlotValidated(
        name,
        serialized,
        (readBack) => {
          const successfulPrefix = this.fault === "read" ||
            this.fault === "validate" ||
            this.fault === "commit";
          create.committed = successfulPrefix;
          this.counts.read += 1;
          const read = this.addObservation(
            "read",
            "read",
            this.candidateId,
            true,
            false
          );
          this.exactReadBackPayloadMatch = readBack === serialized;
          if (!this.exactReadBackPayloadMatch) {
            this.failureStage = "read";
            throw new Error("exact read-back payload mismatch");
          }
          read.committed = successfulPrefix && this.fault !== "read";
          this.counts.validate += 1;
          const validate = this.addObservation(
            "validate",
            "validate",
            this.candidateId,
            true,
            false
          );
          try {
            validateReadBack(readBack);
            if (this.fault === "validate") {
              throw new Error("Injected Sim validation failure");
            }
          } catch (error) {
            this.failureStage = "validate";
            throw error;
          }
          validate.committed = successfulPrefix && this.fault === "commit";
        }
      );
      this.createdSlotIdValue = summary.id;
      this.counts.commit += 1;
      this.addObservation("commit", "commit", summary.id, true, true);
      return summary;
    } catch (error) {
      this.primaryStage = primaryStageOf(error);
      this.secondary = secondaryOf(error);
      if (this.primaryStage === "read-back") {
        create.committed = true;
        this.counts.read += 1;
        this.addObservation("read", "read", this.candidateId, true, false);
        this.failureStage = "read";
      } else if (this.primaryStage === "validate") {
        this.failureStage = "validate";
      } else if (this.primaryStage === "publish") {
        create.committed = true;
        this.counts.commit += 1;
        this.addObservation("commit", "commit", this.candidateId, true, false);
        this.failureStage = "commit";
      } else if (this.primaryStage === "write") {
        this.failureStage = "create";
      } else {
        this.failureStage = this.failureStage ?? "create";
      }
      throw error;
    }
  }

  setActiveSlot(slotId: string): Promise<void> {
    return this.raw.setActiveSlot(slotId);
  }

  renameSlot(slotId: string, name: string): Promise<void> {
    return this.raw.renameSlot(slotId, name);
  }

  deleteSlot(slotId: string, replacementSlotId?: string): Promise<void> {
    this.counts.delete += 1;
    return this.raw.deleteSlot(slotId, replacementSlotId);
  }

  restoreBackup(slotId: string): Promise<boolean> {
    return this.raw.restoreBackup(slotId);
  }

  close(): void {
    this.raw.close();
  }

  get createdSlotId(): string | null {
    return this.createdSlotIdValue;
  }

  transactionEvidence(): TransactionEvidence {
    return {
      repositoryKind: "browser-local-storage",
      atomicity: "explicit-rollback",
      publicationCommit: "index-key-atomic",
      repositoryCallCounts: { ...this.counts },
      writeDisabledAfterFailure: false,
      subsequentWritesRejected: false
    };
  }

  private addObservation(
    phase: Phase,
    operation: Operation,
    targetSlotId: string | null,
    attempted: boolean,
    committed: boolean
  ): Observation {
    const state = visibleState(this.raw, this.storage);
    const observation: Observation = {
      phase,
      order: this.observations.length + 1,
      targetSlotId,
      operation,
      attempted,
      committed,
      schemaVersion: CURRENT_MVP_SAVE_SCHEMA_VERSION,
      ...state
    };
    this.observations.push(observation);
    return observation;
  }
}

export function structuralTransaction(): TransactionEvidence {
  return {
    repositoryKind: "browser-indexeddb",
    atomicity: "single-transaction",
    publicationCommit: "single-transaction",
    repositoryCallCounts: null,
    writeDisabledAfterFailure: false,
    subsequentWritesRejected: false
  };
}

export function zeroTransaction(): TransactionEvidence {
  return {
    repositoryKind: "browser-local-storage",
    atomicity: "explicit-rollback",
    publicationCommit: "index-key-atomic",
    repositoryCallCounts: zeroCounts(),
    writeDisabledAfterFailure: false,
    subsequentWritesRejected: false
  };
}

export function zeroCounts(): MutableCounts {
  return { write: 0, create: 0, read: 0, validate: 0, commit: 0, delete: 0 };
}

export function createBrowserRepository(
  storage: ProbeStorage,
  ids: readonly string[]
): BrowserSaveRepository {
  const queue = [...ids];
  return BrowserSaveRepository.fromStorage(storage, {
    ...fixedServices(),
    createId: () => queue.shift() ?? ids[ids.length - 1]!
  });
}

export function fixedServices() {
  return {
    now: () => new Date("2026-08-06T00:00:00.000Z")
  };
}

export function candidateKey(slotId: string): string {
  return `epoch-foundry.save.g2.slot.${slotId}`;
}

export function visibleState(
  repository: BrowserSaveRepository,
  storage: ProbeStorage
): Pick<Observation, "activeSlotId" | "visibleSlotIds" | "visibleIndexHash"> {
  const visibleSlotIds = repository.listSlots().map(({ id }) => id).sort();
  const rawIndex = storage.getItem(INDEX_KEY);
  return {
    activeSlotId: repository.activeSlotId,
    visibleSlotIds,
    visibleIndexHash: rawIndex === null ? null : hashText(rawIndex)
  };
}

export async function snapshotBrowser(
  repository: BrowserSaveRepository,
  storage: ProbeStorage,
  options: SnapshotOptions = {}
): Promise<StorageSnapshot> {
  const slots: SlotSnapshot[] = [];
  for (const slot of repository.listSlots()) {
    const canonical = await repository.readSlot(slot.id);
    const backup = await repository.readBackup(slot.id);
    slots.push({
      slotId: slot.id,
      schemaVersion: schemaVersionOf(canonical),
      canonicalSha256: canonical === null ? null : await sha256(canonical),
      backupSha256: backup === null ? null : await sha256(backup)
    });
  }
  slots.sort((first, second) => first.slotId.localeCompare(second.slotId));
  const visibleSlotIds = slots.map(({ slotId }) => slotId);
  const rawIndex = storage.getItem(INDEX_KEY);
  const visibleIndexHash = rawIndex === null ? null : hashText(rawIndex);
  const rawEntries = Object.entries(storage.snapshot())
    .filter(([key]) => !options.excludeIndexPending || key !== INDEX_PENDING_KEY)
    .sort(([first], [second]) => first.localeCompare(second));
  return {
    activeSlotId: repository.activeSlotId,
    visibleSlotIds,
    visibleIndexHash,
    slots,
    storageHash: await sha256(JSON.stringify(rawEntries))
  };
}

export function sameSnapshot(
  first: StorageSnapshot | null,
  second: StorageSnapshot | null
): boolean {
  if (!first || !second) return false;
  return first.activeSlotId === second.activeSlotId &&
    JSON.stringify(first.visibleSlotIds) === JSON.stringify(second.visibleSlotIds) &&
    first.visibleIndexHash === second.visibleIndexHash &&
    first.storageHash === second.storageHash &&
    JSON.stringify(first.slots) === JSON.stringify(second.slots);
}

export function hasCandidateBytes(storage: ProbeStorage, slotId: string): boolean {
  const base = candidateKey(slotId);
  return storage.getItem(base) !== null ||
    storage.getItem(`${base}.pending`) !== null ||
    storage.getItem(`${base}.backup`) !== null;
}

export async function preserve(
  before: string | null,
  after: string | null,
  recoverable: boolean
): Promise<{
  readonly beforeSha256: string | null;
  readonly afterSha256: string | null;
  readonly exactByteMatch: boolean | null;
  readonly recoverable: boolean | null;
}> {
  return {
    beforeSha256: before === null ? null : await sha256(before),
    afterSha256: after === null ? null : await sha256(after),
    exactByteMatch: before !== null && before === after,
    recoverable
  };
}

export async function sha256(value: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function hashText(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

function schemaVersionOf(serialized: string | null): number | null {
  if (serialized === null) return null;
  try {
    const value = JSON.parse(serialized) as { schemaVersion?: unknown };
    return typeof value.schemaVersion === "number" && Number.isSafeInteger(value.schemaVersion)
      ? value.schemaVersion
      : null;
  } catch {
    return null;
  }
}

function primaryStageOf(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const value = error as { primaryStage?: unknown };
  return typeof value.primaryStage === "string" ? value.primaryStage : null;
}

function secondaryOf(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const value = error as { secondary?: unknown };
  return typeof value.secondary === "string" ? value.secondary : null;
}
