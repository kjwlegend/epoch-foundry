import type { SaveSlotSummary } from "../../src/application/session/browser-save-repository";
import type { SaveRepository } from "../../src/application/session/save-repository";

export interface MutableRecord {
  id: string;
  name: string;
  createdAtIso: string;
  updatedAtIso: string;
  canonical: string | null;
  backup: string | null;
}

export type SnapshotRecord = Readonly<MutableRecord>;

export interface WriteBarrier {
  readonly promise: Promise<void>;
  readonly release: () => void;
  waiting: boolean;
}

export type OperationName =
  | "write"
  | "create"
  | "read-back"
  | "activate"
  | "delete";

export interface OperationEvidence {
  readonly operation: OperationName;
  readonly slotId: string;
  readonly attempted: boolean;
  committed: boolean;
}

/** Minimal structural repository used by the Web-owned session candidate tests. */
export class TrackingSaveRepository implements SaveRepository {
  readonly backend = "local-storage" as const;
  readonly writes: Array<{
    readonly slotId: string;
    readonly serialized: string;
  }> = [];
  readonly creates: Array<{
    readonly slotId: string;
    readonly name: string;
    readonly serialized: string;
  }> = [];
  readonly activeSwitches: string[] = [];
  readonly operations: Array<{
    readonly operation: OperationName;
    readonly slotId: string;
  }> = [];
  readonly operationEvidence: OperationEvidence[] = [];
  failNextWrite = false;
  failNextCreate = false;
  failNextRestore = false;
  failNextRead = false;
  failNextActivation = false;
  failNextDelete = false;
  tamperNextCreateReadBack = false;

  private readonly records = new Map<string, MutableRecord>();
  private nextSlot = 1;
  private activeSlotIdValue = "slot.default";
  private writeBarrier: WriteBarrier | null = null;

  constructor(
    canonical: string | null,
    options: {
      readonly name?: string;
      readonly backup?: string | null;
    } = {}
  ) {
    this.records.set("slot.default", {
      id: "slot.default",
      name: options.name ?? "Workshop 1",
      createdAtIso: "2026-08-05T00:00:00.000Z",
      updatedAtIso: "2026-08-05T00:00:00.000Z",
      canonical,
      backup: options.backup ?? null
    });
  }

  get activeSlotId(): string {
    return this.activeSlotIdValue;
  }

  listSlots(): readonly SaveSlotSummary[] {
    return [...this.records.values()].map(toSummary);
  }

  readActive(): Promise<string | null> {
    return this.readSlot(this.activeSlotIdValue);
  }

  readSlot(slotId: string): Promise<string | null> {
    const evidence = this.recordOperation("read-back", slotId);
    if (this.failNextRead) {
      this.failNextRead = false;
      return Promise.reject(new Error("injected read-back failure"));
    }
    const serialized = this.required(slotId).canonical;
    evidence.committed = true;
    return Promise.resolve(serialized);
  }

  readBackup(slotId: string): Promise<string | null> {
    return Promise.resolve(this.required(slotId).backup);
  }

  writeActive(serialized: string): Promise<void> {
    return this.writeSlot(this.activeSlotIdValue, serialized);
  }

  async writeSlot(slotId: string, serialized: string): Promise<void> {
    const evidence = this.recordOperation("write", slotId);
    const barrier = this.writeBarrier;
    if (barrier) {
      barrier.waiting = true;
      await barrier.promise;
    }
    if (this.failNextWrite) {
      this.failNextWrite = false;
      throw new Error("injected write failure");
    }
    const record = this.required(slotId);
    record.backup = record.canonical;
    record.canonical = serialized;
    record.updatedAtIso = "2026-08-05T00:00:01.000Z";
    evidence.committed = true;
    this.writes.push({ slotId, serialized });
  }

  createSlot(name: string, serialized: string): Promise<SaveSlotSummary> {
    if (this.failNextCreate) {
      this.failNextCreate = false;
      return Promise.reject(new Error("injected create failure"));
    }
    const slotId = `slot.candidate-${this.nextSlot++}`;
    const record: MutableRecord = {
      id: slotId,
      name: normalizeTestName(name),
      createdAtIso: "2026-08-05T00:00:02.000Z",
      updatedAtIso: "2026-08-05T00:00:02.000Z",
      canonical: this.tamperNextCreateReadBack
        ? "{\"schemaVersion\":8}"
        : serialized,
      backup: null
    };
    this.tamperNextCreateReadBack = false;
    this.records.set(slotId, record);
    this.recordOperation("create", slotId).committed = true;
    this.creates.push({ slotId, name: record.name, serialized });
    this.activeSlotIdValue = slotId;
    return Promise.resolve(toSummary(record));
  }

  async createSlotValidated(
    name: string,
    serialized: string,
    validateReadBack: (serialized: string) => void
  ): Promise<SaveSlotSummary> {
    if (this.failNextCreate) {
      this.failNextCreate = false;
      throw new Error("injected create failure");
    }
    const previousActiveSlotId = this.activeSlotIdValue;
    const slotId = `slot.candidate-${this.nextSlot++}`;
    const record: MutableRecord = {
      id: slotId,
      name: normalizeTestName(name),
      createdAtIso: "2026-08-05T00:00:02.000Z",
      updatedAtIso: "2026-08-05T00:00:02.000Z",
      canonical: this.tamperNextCreateReadBack
        ? "{\"schemaVersion\":8}"
        : serialized,
      backup: null
    };
    this.tamperNextCreateReadBack = false;
    this.records.set(slotId, record);
    this.recordOperation("create", slotId).committed = true;
    this.creates.push({ slotId, name: record.name, serialized });

    try {
      const readBack = await this.readSlot(slotId);
      if (readBack === null) {
        throw new Error("Validated save candidate read-back was empty");
      }
      validateReadBack(readBack);
      await this.setActiveSlot(slotId);
      return toSummary(record);
    } catch (error) {
      try {
        await this.deleteSlot(slotId, previousActiveSlotId);
      } catch {
        this.records.delete(slotId);
      }
      this.activeSlotIdValue = previousActiveSlotId;
      throw error;
    }
  }

  setActiveSlot(slotId: string): Promise<void> {
    const evidence = this.recordOperation("activate", slotId);
    if (this.failNextActivation) {
      this.failNextActivation = false;
      return Promise.reject(new Error("injected activation failure"));
    }
    this.required(slotId);
    this.activeSlotIdValue = slotId;
    this.activeSwitches.push(slotId);
    evidence.committed = true;
    return Promise.resolve();
  }

  renameSlot(slotId: string, name: string): Promise<void> {
    const record = this.required(slotId);
    record.name = normalizeTestName(name);
    return Promise.resolve();
  }

  deleteSlot(slotId: string, replacementSlotId?: string): Promise<void> {
    const evidence = this.recordOperation("delete", slotId);
    if (this.failNextDelete) {
      this.failNextDelete = false;
      return Promise.reject(new Error("injected delete failure"));
    }
    this.required(slotId);
    if (slotId === this.activeSlotIdValue) {
      if (!replacementSlotId) throw new Error("replacement required");
      this.required(replacementSlotId);
      this.activeSlotIdValue = replacementSlotId;
    }
    this.records.delete(slotId);
    evidence.committed = true;
    return Promise.resolve();
  }

  restoreBackup(slotId: string): Promise<boolean> {
    if (this.failNextRestore) {
      this.failNextRestore = false;
      return Promise.reject(new Error("injected restore failure"));
    }
    const record = this.required(slotId);
    if (record.backup === null) return Promise.resolve(false);
    const previousCanonical = record.canonical;
    record.canonical = record.backup;
    record.backup = previousCanonical;
    record.updatedAtIso = "2026-08-05T00:00:03.000Z";
    return Promise.resolve(true);
  }

  close(): void {}

  holdNextWrite(): void {
    if (this.writeBarrier) throw new Error("write already held");
    let release: () => void = () => undefined;
    const promise = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.writeBarrier = { promise, release, waiting: false };
  }

  async waitForWrite(): Promise<void> {
    while (!this.writeBarrier?.waiting) await Promise.resolve();
  }

  releaseWrite(): void {
    const barrier = this.writeBarrier;
    if (!barrier) throw new Error("no held write");
    this.writeBarrier = null;
    barrier.release();
  }

  seedSlot(
    name: string,
    canonical: string,
    backup: string | null = null
  ): string {
    const slotId = `slot.seed-${this.nextSlot++}`;
    this.records.set(slotId, {
      id: slotId,
      name,
      createdAtIso: "2026-08-05T00:00:04.000Z",
      updatedAtIso: "2026-08-05T00:00:04.000Z",
      canonical,
      backup
    });
    return slotId;
  }

  snapshot(): readonly SnapshotRecord[] {
    return [...this.records.values()]
      .sort((first, second) => first.id.localeCompare(second.id))
      .map((record) => ({ ...record }));
  }

  private required(slotId: string): MutableRecord {
    const record = this.records.get(slotId);
    if (!record) throw new Error(`unknown slot ${slotId}`);
    return record;
  }

  private recordOperation(
    operation: OperationName,
    slotId: string
  ): OperationEvidence {
    this.operations.push({ operation, slotId });
    const evidence = {
      operation,
      slotId,
      attempted: true,
      committed: false
    } satisfies OperationEvidence;
    this.operationEvidence.push(evidence);
    return evidence;
  }
}

function toSummary(record: MutableRecord): SaveSlotSummary {
  return {
    id: record.id,
    name: record.name,
    createdAtIso: record.createdAtIso,
    updatedAtIso: record.updatedAtIso,
    hasData: record.canonical !== null,
    hasBackup: record.backup !== null
  };
}

function normalizeTestName(name: string): string {
  const normalized = name.trim();
  if (normalized.length < 1 || normalized.length > 40) {
    throw new Error("Save slot names must contain 1 to 40 characters");
  }
  return normalized;
}
