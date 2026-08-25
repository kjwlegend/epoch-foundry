import { initializeIndexedRepository } from "./indexed-db-repository-bootstrap";
import {
  ACTIVE_SLOT_KEY,
  METADATA_STORE,
  openDatabase,
  parseIndexedSaveSlotRecord,
  requestResult,
  SLOT_STORE,
  toSaveSlotSummary,
  transactionComplete,
  type IndexedSaveSlotRecord,
  type MetadataRecord
} from "./indexed-db-schema";
import {
  latestSavedFirst,
  normalizeSlotName
} from "./save-index";
import type { SaveSlotSummary } from "./browser-save-repository";
import {
  SaveSlotValidatedError,
  type SaveRepository,
  type ValidatedSlotFailureStage
} from "./save-repository";

interface RepositoryServices {
  readonly now: () => Date;
  readonly createId: () => string;
}

export class IndexedDbSaveRepository implements SaveRepository {
  readonly backend = "indexed-db" as const;
  private activeSlotIdValue = "";
  private slots: readonly SaveSlotSummary[] = [];

  private constructor(
    private readonly database: IDBDatabase,
    private readonly services: RepositoryServices
  ) {}

  static async create(
    factory: IDBFactory,
    legacy: SaveRepository | null,
    services: Partial<RepositoryServices> = {}
  ): Promise<IndexedDbSaveRepository> {
    const database = await openDatabase(factory);
    const repository = new IndexedDbSaveRepository(database, {
      now: services.now ?? (() => new Date()),
      createId:
        services.createId ??
        (() => `slot.${crypto.randomUUID().toLowerCase()}`)
    });
    try {
      const snapshot = await initializeIndexedRepository(
        database,
        legacy,
        repository.services.now().toISOString()
      );
      repository.slots = snapshot.records.map(
        toSaveSlotSummary
      );
      repository.activeSlotIdValue = snapshot.activeSlotId;
      return repository;
    } catch (error) {
      database.close();
      throw error;
    }
  }

  get activeSlotId(): string {
    return this.activeSlotIdValue;
  }

  listSlots(): readonly SaveSlotSummary[] {
    return latestSavedFirst(this.slots);
  }

  readActive(): Promise<string | null> {
    return this.readSlot(this.activeSlotId);
  }

  async readSlot(slotId: string): Promise<string | null> {
    return (await this.requiredRecord(slotId)).canonical;
  }

  async readBackup(slotId: string): Promise<string | null> {
    return (await this.requiredRecord(slotId)).backup;
  }

  writeActive(serialized: string): Promise<void> {
    return this.writeSlot(this.activeSlotId, serialized);
  }

  async writeSlot(
    slotId: string,
    serialized: string
  ): Promise<void> {
    const transaction = this.database.transaction(
      SLOT_STORE,
      "readwrite"
    );
    const store = transaction.objectStore(SLOT_STORE);
    const rawCurrent = await requestResult<unknown>(
      store.get(slotId)
    );
    if (rawCurrent === undefined) {
      transaction.abort();
      throw new Error(`Unknown save slot ${slotId}`);
    }
    const current = parseIndexedSaveSlotRecord(rawCurrent);
    const next: IndexedSaveSlotRecord = {
      ...current,
      updatedAtIso: this.services.now().toISOString(),
      canonical: serialized,
      backup: current.canonical
    };
    store.put(next);
    await transactionComplete(transaction);
    this.replaceSummary(next);
  }

  async createSlot(
    name: string,
    serialized: string
  ): Promise<SaveSlotSummary> {
    const normalizedName = normalizeSlotName(name);
    const id = this.uniqueSlotId();
    const timestamp = this.services.now().toISOString();
    const record: IndexedSaveSlotRecord = {
      id,
      name: normalizedName,
      createdAtIso: timestamp,
      updatedAtIso: timestamp,
      canonical: serialized,
      backup: null
    };
    const transaction = this.database.transaction(
      [SLOT_STORE, METADATA_STORE],
      "readwrite"
    );
    transaction.objectStore(SLOT_STORE).add(record);
    transaction.objectStore(METADATA_STORE).put({
      key: ACTIVE_SLOT_KEY,
      value: id
    } satisfies MetadataRecord);
    await transactionComplete(transaction);
    const summary = toSaveSlotSummary(record);
    this.slots = [...this.slots, summary];
    this.activeSlotIdValue = id;
    return summary;
  }

  async createSlotValidated(
    name: string,
    serialized: string,
    validateReadBack: (serialized: string) => void
  ): Promise<SaveSlotSummary> {
    const normalizedName = normalizeSlotName(name);
    const id = this.uniqueSlotId();
    const timestamp = this.services.now().toISOString();
    const record: IndexedSaveSlotRecord = {
      id,
      name: normalizedName,
      createdAtIso: timestamp,
      updatedAtIso: timestamp,
      canonical: serialized,
      backup: null
    };
    const transaction = this.database.transaction(
      [SLOT_STORE, METADATA_STORE],
      "readwrite"
    );
    const completed = transactionComplete(transaction);
    let stage: ValidatedSlotFailureStage = "write";

    try {
      const store = transaction.objectStore(SLOT_STORE);
      await requestResult(store.add(record));
      stage = "read-back";
      const rawReadBack = await requestResult<unknown>(
        store.get(id)
      );
      if (rawReadBack === undefined) {
        throw new Error("Validated save candidate read-back was empty");
      }
      const readBack = parseIndexedSaveSlotRecord(rawReadBack);
      if (readBack.canonical === null) {
        throw new Error("Validated save candidate has no canonical bytes");
      }
      if (readBack.canonical !== serialized) {
        throw new Error("Validated save candidate bytes changed on read-back");
      }
      stage = "validate";
      const result: unknown = validateReadBack(readBack.canonical);
      if (isThenable(result)) {
        throw new TypeError("Validated save validator must be synchronous");
      }
      stage = "publish";
      transaction.objectStore(METADATA_STORE).put({
        key: ACTIVE_SLOT_KEY,
        value: id
      } satisfies MetadataRecord);
      await completed;
    } catch (error) {
      let abortError: unknown = null;
      try {
        transaction.abort();
      } catch (abortFailure) {
        abortError = abortFailure;
      }
      try {
        await completed;
      } catch {
        // Preserve the validation or request failure as the operation error.
      }
      throw new SaveSlotValidatedError(
        stage,
        error,
        abortError !== null &&
          !isAlreadyFinishedTransactionError(abortError)
          ? "rollback-failed"
          : null,
        false
      );
    }

    const summary = toSaveSlotSummary(record);
    this.slots = [...this.slots, summary];
    this.activeSlotIdValue = id;
    return summary;
  }

  async setActiveSlot(slotId: string): Promise<void> {
    this.requireSummary(slotId);
    if (slotId === this.activeSlotId) return;
    const transaction = this.database.transaction(
      METADATA_STORE,
      "readwrite"
    );
    transaction.objectStore(METADATA_STORE).put({
      key: ACTIVE_SLOT_KEY,
      value: slotId
    } satisfies MetadataRecord);
    await transactionComplete(transaction);
    this.activeSlotIdValue = slotId;
  }

  async renameSlot(slotId: string, name: string): Promise<void> {
    const normalizedName = normalizeSlotName(name);
    const transaction = this.database.transaction(
      SLOT_STORE,
      "readwrite"
    );
    const store = transaction.objectStore(SLOT_STORE);
    const rawCurrent = await requestResult<unknown>(
      store.get(slotId)
    );
    if (rawCurrent === undefined) {
      transaction.abort();
      throw new Error(`Unknown save slot ${slotId}`);
    }
    const current = parseIndexedSaveSlotRecord(rawCurrent);
    const next = { ...current, name: normalizedName };
    store.put(next);
    await transactionComplete(transaction);
    this.replaceSummary(next);
  }

  async deleteSlot(
    slotId: string,
    replacementSlotId?: string
  ): Promise<void> {
    this.requireSummary(slotId);
    if (this.slots.length <= 1) {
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
      this.requireSummary(replacementSlotId);
      nextActiveSlotId = replacementSlotId;
    }
    const transaction = this.database.transaction(
      deletingActive
        ? [SLOT_STORE, METADATA_STORE]
        : SLOT_STORE,
      "readwrite"
    );
    transaction.objectStore(SLOT_STORE).delete(slotId);
    if (deletingActive) {
      transaction.objectStore(METADATA_STORE).put({
        key: ACTIVE_SLOT_KEY,
        value: nextActiveSlotId
      } satisfies MetadataRecord);
    }
    await transactionComplete(transaction);
    this.slots = this.slots.filter((slot) => slot.id !== slotId);
    if (deletingActive) {
      this.activeSlotIdValue = nextActiveSlotId;
    }
  }

  async restoreBackup(slotId: string): Promise<boolean> {
    const transaction = this.database.transaction(
      SLOT_STORE,
      "readwrite"
    );
    const store = transaction.objectStore(SLOT_STORE);
    const rawCurrent = await requestResult<unknown>(
      store.get(slotId)
    );
    if (rawCurrent === undefined) {
      transaction.abort();
      throw new Error(`Unknown save slot ${slotId}`);
    }
    const current = parseIndexedSaveSlotRecord(rawCurrent);
    if (current.backup === null) {
      transaction.abort();
      return false;
    }
    const next: IndexedSaveSlotRecord = {
      ...current,
      updatedAtIso: this.services.now().toISOString(),
      canonical: current.backup,
      backup: current.canonical
    };
    store.put(next);
    await transactionComplete(transaction);
    this.replaceSummary(next);
    return true;
  }

  close(): void {
    this.database.close();
  }

  private async requiredRecord(
    slotId: string
  ): Promise<IndexedSaveSlotRecord> {
    this.requireSummary(slotId);
    const transaction = this.database.transaction(
      SLOT_STORE,
      "readonly"
    );
    const rawRecord = await requestResult<unknown>(
      transaction.objectStore(SLOT_STORE).get(slotId)
    );
    await transactionComplete(transaction);
    if (rawRecord === undefined) {
      throw new Error(`Unknown save slot ${slotId}`);
    }
    return parseIndexedSaveSlotRecord(rawRecord);
  }

  private requireSummary(slotId: string): SaveSlotSummary {
    const summary = this.slots.find((slot) => slot.id === slotId);
    if (!summary) throw new Error(`Unknown save slot ${slotId}`);
    return summary;
  }

  private replaceSummary(record: IndexedSaveSlotRecord): void {
    this.slots = this.slots.map((slot) =>
      slot.id === record.id
        ? toSaveSlotSummary(record)
        : slot
    );
  }

  private uniqueSlotId(): string {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const id = this.services.createId();
      if (!this.slots.some((slot) => slot.id === id)) return id;
    }
    throw new Error("Unable to allocate a unique save slot");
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

function isAlreadyFinishedTransactionError(
  error: unknown
): boolean {
  return (
    (typeof DOMException !== "undefined" &&
      error instanceof DOMException &&
      error.name === "InvalidStateError") ||
    (error instanceof Error &&
      (error.name === "InvalidStateError" ||
        error.message.includes("no longer active")))
  );
}
