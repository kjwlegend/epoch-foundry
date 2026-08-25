import { BrowserSaveAdapter } from "./browser-save-adapter";
import {
  DEFAULT_SLOT_ID,
  createDefaultIndex,
  isSlotId,
  latestSavedFirst,
  normalizeSlotName,
  validateIndex,
  type SaveIndexV1,
  type SaveSlotMetadata
} from "./save-index";
import {
  SaveSlotValidatedError,
  type SaveRepository
} from "./save-repository";
import {
  CURRENT_SAVE_STORAGE_NAMESPACE,
  type SaveStorageNamespace
} from "./save-storage-generation";

export { DEFAULT_SLOT_ID, normalizeSlotName } from "./save-index";

export interface SaveSlotSummary {
  readonly id: string;
  readonly name: string;
  readonly createdAtIso: string;
  readonly updatedAtIso: string;
  readonly hasData: boolean;
  readonly hasBackup: boolean;
}

interface RepositoryServices {
  readonly now: () => Date;
  readonly createId: () => string;
}

export class BrowserSaveRepository implements SaveRepository {
  readonly backend = "local-storage" as const;
  private index: SaveIndexV1;
  private writeDisabled = false;

  private constructor(
    private readonly storage: Storage,
    private readonly services: RepositoryServices,
    private readonly namespace: SaveStorageNamespace
  ) {
    this.index = this.readIndex();
  }

  static create(
    namespace: SaveStorageNamespace = CURRENT_SAVE_STORAGE_NAMESPACE
  ): BrowserSaveRepository | null {
    try {
      return BrowserSaveRepository.fromStorage(window.localStorage, {}, namespace);
    } catch {
      return null;
    }
  }

  static fromStorage(
    storage: Storage,
    services: Partial<RepositoryServices> = {},
    namespace: SaveStorageNamespace = CURRENT_SAVE_STORAGE_NAMESPACE
  ): BrowserSaveRepository {
    return new BrowserSaveRepository(storage, {
      now: services.now ?? (() => new Date()),
      createId:
        services.createId ??
        (() => `slot.${crypto.randomUUID().toLowerCase()}`)
    }, namespace);
  }

  get activeSlotId(): string {
    return this.index.activeSlotId;
  }

  listSlots(): readonly SaveSlotSummary[] {
    return latestSavedFirst(this.index.slots).map((slot) => {
      const adapter = this.adapterFor(slot.id);
      return {
        ...slot,
        hasData: adapter.read() !== null,
        hasBackup: adapter.hasBackup()
      };
    });
  }

  readActive(): Promise<string | null> {
    return this.readSlot(this.activeSlotId);
  }

  async readSlot(slotId: string): Promise<string | null> {
    this.requireSlot(slotId);
    return this.adapterFor(slotId).read();
  }

  async readBackup(slotId: string): Promise<string | null> {
    this.requireSlot(slotId);
    return this.adapterFor(slotId).readBackup();
  }

  async writeActive(serialized: string): Promise<void> {
    await this.writeSlot(this.activeSlotId, serialized);
  }

  async writeSlot(
    slotId: string,
    serialized: string
  ): Promise<void> {
    this.assertWritable();
    this.requireSlot(slotId);
    this.adapterFor(slotId).write(serialized);
    this.touch(slotId);
  }

  async createSlot(
    name: string,
    serialized: string
  ): Promise<SaveSlotSummary> {
    this.assertWritable();
    const normalizedName = normalizeSlotName(name);
    const id = this.uniqueSlotId();
    const timestamp = this.services.now().toISOString();
    const metadata: SaveSlotMetadata = {
      id,
      name: normalizedName,
      createdAtIso: timestamp,
      updatedAtIso: timestamp
    };
    const adapter = this.adapterFor(id);
    adapter.write(serialized);
    try {
      this.replaceIndex({
        version: 1,
        activeSlotId: id,
        slots: [...this.index.slots, metadata]
      });
    } catch (error) {
      try {
        adapter.remove();
      } catch {
        // Preserve the original create/index error for legacy callers.
      }
      throw error;
    }
    return {
      ...metadata,
      hasData: true,
      hasBackup: false
    };
  }

  async createSlotValidated(
    name: string,
    serialized: string,
    validateReadBack: (serialized: string) => void
  ): Promise<SaveSlotSummary> {
    const normalizedName = normalizeSlotName(name);
    this.assertWritable();
    const id = this.uniqueSlotId();
    const timestamp = this.services.now().toISOString();
    const metadata: SaveSlotMetadata = {
      id,
      name: normalizedName,
      createdAtIso: timestamp,
      updatedAtIso: timestamp
    };
    const previousIndex = this.index;
    const previousStorage = this.captureIndexStorage();
    const adapter = this.adapterFor(id);

    try {
      adapter.write(serialized);
    } catch (error) {
      let cleanupFailed = false;
      try {
        adapter.remove();
      } catch {
        cleanupFailed = true;
      }
      throw new SaveSlotValidatedError(
        "write",
        error,
        cleanupFailed ? "cleanup" : null,
        cleanupFailed
      );
    }

    let readBack: string | null;
    try {
      readBack = adapter.readCanonical();
      if (readBack === null) {
        throw new Error("Validated save candidate read-back was empty");
      }
      if (readBack !== serialized) {
        throw new Error("Validated save candidate bytes changed on read-back");
      }
    } catch (error) {
      let cleanupFailed = false;
      try {
        adapter.remove();
      } catch {
        cleanupFailed = true;
      }
      throw new SaveSlotValidatedError(
        "read-back",
        error,
        cleanupFailed ? "cleanup" : null,
        cleanupFailed
      );
    }

    try {
      const result: unknown = validateReadBack(readBack);
      if (isThenable(result)) {
        throw new TypeError("Validated save validator must be synchronous");
      }
    } catch (error) {
      let cleanupFailed = false;
      try {
        adapter.remove();
      } catch {
        cleanupFailed = true;
      }
      throw new SaveSlotValidatedError(
        "validate",
        error,
        cleanupFailed ? "cleanup" : null,
        cleanupFailed
      );
    }

    try {
      this.replaceIndex({
        version: 1,
        activeSlotId: id,
        slots: [...previousIndex.slots, metadata]
      });
      return {
        ...metadata,
        hasData: true,
        hasBackup: false
      };
    } catch (error) {
      let rollbackFailed = false;
      try {
        this.restoreIndexStorage(previousStorage);
      } catch {
        rollbackFailed = true;
      }
      this.index = previousIndex;
      let cleanupFailed = false;
      try {
        adapter.remove();
      } catch {
        cleanupFailed = true;
      }
      if (rollbackFailed) {
        this.writeDisabled = true;
      }
      throw new SaveSlotValidatedError(
        "publish",
        error,
        rollbackFailed
          ? "rollback-failed"
          : cleanupFailed
            ? "cleanup"
            : null,
        !rollbackFailed && cleanupFailed
      );
    }
  }

  async setActiveSlot(slotId: string): Promise<void> {
    this.assertWritable();
    this.requireSlot(slotId);
    if (slotId === this.activeSlotId) return;
    this.replaceIndex({
      ...this.index,
      activeSlotId: slotId
    });
  }

  async renameSlot(
    slotId: string,
    name: string
  ): Promise<void> {
    this.assertWritable();
    this.requireSlot(slotId);
    const normalizedName = normalizeSlotName(name);
    this.replaceIndex({
      ...this.index,
      slots: this.index.slots.map((slot) =>
        slot.id === slotId
          ? { ...slot, name: normalizedName }
          : slot
      )
    });
  }

  async deleteSlot(
    slotId: string,
    replacementSlotId?: string
  ): Promise<void> {
    this.assertWritable();
    this.requireSlot(slotId);
    if (this.index.slots.length <= 1) {
      throw new Error("At least one save slot is required");
    }
    const deletingActive = slotId === this.activeSlotId;
    let nextActiveSlotId = this.activeSlotId;
    if (deletingActive) {
      if (
        !replacementSlotId ||
        replacementSlotId === slotId
      ) {
        throw new Error(
          "A replacement is required when deleting the active slot"
        );
      }
      this.requireSlot(replacementSlotId);
      nextActiveSlotId = replacementSlotId;
    }
    const previous = this.index;
    this.replaceIndex({
      ...previous,
      activeSlotId: nextActiveSlotId,
      slots: previous.slots.filter((slot) => slot.id !== slotId)
    });
    try {
      this.adapterFor(slotId).remove();
    } catch {
      // Metadata is authoritative; stale orphan bytes are safe to retry later.
    }
  }

  async restoreBackup(slotId: string): Promise<boolean> {
    this.assertWritable();
    this.requireSlot(slotId);
    const restored = this.adapterFor(slotId).restoreBackup();
    if (restored) this.touch(slotId);
    return restored;
  }

  close(): void {}

  private touch(slotId: string): void {
    const timestamp = this.services.now().toISOString();
    this.replaceIndex({
      ...this.index,
      slots: this.index.slots.map((slot) =>
        slot.id === slotId
          ? { ...slot, updatedAtIso: timestamp }
          : slot
      )
    });
  }

  private assertWritable(): void {
    if (this.writeDisabled) {
      throw new Error(
        "Save repository is write-disabled after index rollback failure"
      );
    }
  }

  private readIndex(): SaveIndexV1 {
    const raw = this.storage.getItem(this.indexKey);
    if (raw !== null) {
      try {
        const index = validateIndex(JSON.parse(raw) as unknown);
        // INDEX_KEY is authoritative once its write has succeeded. Pending
        // bytes are deliberately ignored here and may be cleaned later.
        try {
          const pending = this.storage.getItem(this.indexPendingKey);
          if (pending !== null) {
            validateIndex(JSON.parse(pending) as unknown);
          }
        } catch {
          // A malformed or unreadable journal is never promoted over a valid
          // index, and remains available for later recovery tooling.
        }
        return index;
      } catch {
        // Fall through to the verified backup; a pending journal is never
        // promoted because it may describe an unpublished candidate.
      }
    }
    const backup = this.storage.getItem(this.indexBackupKey);
    if (backup !== null) {
      try {
        return validateIndex(JSON.parse(backup) as unknown);
      } catch {
        // Preserve all raw records and expose the default slot safely.
      }
    }
    const pending = this.storage.getItem(this.indexPendingKey);
    if (pending !== null) {
      try {
        validateIndex(JSON.parse(pending) as unknown);
      } catch {
        // A pending record is journal evidence only, never authority.
      }
    }
    const timestamp = this.services.now().toISOString();
    return createDefaultIndex(timestamp);
  }

  private replaceIndex(next: SaveIndexV1): void {
    const validated = validateIndex(next);
    const serialized = JSON.stringify(validated);
    this.storage.setItem(this.indexPendingKey, serialized);
    if (this.storage.getItem(this.indexPendingKey) !== serialized) {
      throw new Error("Save index read-back verification failed");
    }
    const current = this.storage.getItem(this.indexKey);
    if (current !== null) {
      this.storage.setItem(this.indexBackupKey, current);
    }
    this.storage.setItem(this.indexKey, serialized);
    // A successful INDEX_KEY write is the sole publication/activation commit
    // point. Cleanup after it is recoverable residue, never a rollback.
    try {
      this.storage.removeItem(this.indexPendingKey);
    } catch {
      // The valid index remains authoritative on the next repository open.
    }
    this.index = validated;
  }

  private captureIndexStorage(): IndexStorageSnapshot {
    return {
      index: this.storage.getItem(this.indexKey),
      pending: this.storage.getItem(this.indexPendingKey),
      backup: this.storage.getItem(this.indexBackupKey)
    };
  }

  private restoreIndexStorage(
    snapshot: IndexStorageSnapshot
  ): void {
    restoreStorageValue(this.storage, this.indexKey, snapshot.index);
    restoreStorageValue(
      this.storage,
      this.indexPendingKey,
      snapshot.pending
    );
    restoreStorageValue(
      this.storage,
      this.indexBackupKey,
      snapshot.backup
    );
  }

  private adapterFor(slotId: string): BrowserSaveAdapter {
    return slotId === DEFAULT_SLOT_ID
      ? BrowserSaveAdapter.fromStorage(this.storage, this.namespace)
      : BrowserSaveAdapter.forSlot(this.storage, slotId, this.namespace);
  }

  private requireSlot(slotId: string): SaveSlotMetadata {
    const slot = this.index.slots.find(
      (candidate) => candidate.id === slotId
    );
    if (!slot) throw new Error(`Unknown save slot ${slotId}`);
    return slot;
  }

  private uniqueSlotId(): string {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const id = this.services.createId();
      if (
        isSlotId(id) &&
        !this.index.slots.some((slot) => slot.id === id) &&
        !this.hasPersistedCandidateBytes(id)
      ) {
        return id;
      }
    }
    throw new Error("Unable to allocate a unique save slot");
  }

  private hasPersistedCandidateBytes(slotId: string): boolean {
    try {
      const base = `${this.namespace.localStorageSlotRoot}.${slotId}`;
      return (
        this.storage.getItem(base) !== null ||
        this.storage.getItem(`${base}.backup`) !== null ||
        this.storage.getItem(`${base}.pending`) !== null
      );
    } catch {
      return true;
    }
  }

  private get indexKey(): string {
    return `${this.namespace.localStorageRoot}.index`;
  }

  private get indexPendingKey(): string {
    return `${this.indexKey}.pending`;
  }

  private get indexBackupKey(): string {
    return `${this.indexKey}.backup`;
  }
}

interface IndexStorageSnapshot {
  readonly index: string | null;
  readonly pending: string | null;
  readonly backup: string | null;
}

function restoreStorageValue(
  storage: Storage,
  key: string,
  value: string | null
): void {
  if (value === null) {
    storage.removeItem(key);
  } else {
    storage.setItem(key, value);
  }
}

function isThenable(value: unknown): boolean {
  if (
    (typeof value !== "object" || value === null) &&
    typeof value !== "function"
  ) {
    return false;
  }
  return typeof (value as { then?: unknown }).then === "function";
}
