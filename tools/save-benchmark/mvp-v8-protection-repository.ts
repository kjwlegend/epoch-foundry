import { createHash } from "node:crypto";
import type {
  MvpV2RepositoryCallCounts,
  MvpV2SaveOperation,
  MvpV2SaveTransactionPhase,
  MvpV2SaveWriteObservation,
  MvpV2StorageSnapshot,
  MvpV2SlotSnapshot,
  MvpV2StageError
} from "../playtest/mvp-save-evidence-contract";

export interface MvpV8SlotRecord {
  readonly slotId: string;
  readonly serialized: string;
  readonly backup: string | null;
}

export interface MvpV2ValidatedCreateResult {
  readonly slotId: string | null;
  readonly exactReadBackPayloadMatch: boolean;
  readonly stageError: MvpV2StageError | null;
}

/** Structural fixture only: it models the public repository evidence port, never Web storage. */
export class MvpV8ProtectionRepositoryFixture {
  private readonly slots = new Map<string, MvpV8SlotRecord>();
  private readonly visible = new Set<string>();
  private activeSlotId: string | null = null;
  private observationOrder = 0;
  private readonly counts: Record<keyof MvpV2RepositoryCallCounts, number> = {
    write: 0,
    create: 0,
    read: 0,
    validate: 0,
    commit: 0,
    delete: 0
  };
  readonly writes: MvpV2SaveWriteObservation[] = [];

  seedSlot(record: MvpV8SlotRecord, active = false, visible = true): void {
    this.slots.set(record.slotId, { ...record });
    if (visible) this.visible.add(record.slotId);
    if (active) {
      this.activeSlotId = record.slotId;
      this.visible.add(record.slotId);
    }
  }

  createSlot(slotId: string, serialized: string, backup: string | null = null): string {
    this.counts.create += 1;
    this.slots.set(slotId, { slotId, serialized, backup });
    this.recordOperation("create", "create", slotId, true, true);
    return slotId;
  }

  createSlotValidated(
    slotId: string,
    serialized: string,
    validator: (serialized: string) => boolean,
    backup: string | null = null
  ): MvpV2ValidatedCreateResult {
    this.createSlot(slotId, serialized, backup);
    const readBack = this.readSlot(slotId);
    const exactReadBackPayloadMatch = readBack === serialized;
    this.counts.validate += 1;
    const valid = validator(readBack ?? "") && exactReadBackPayloadMatch;
    this.recordOperation("validate", "validate", slotId, true, valid);
    return {
      slotId: valid ? slotId : null,
      exactReadBackPayloadMatch,
      stageError: valid
        ? null
        : {
            stage: "validate",
            operation: "validate",
            code: "sim-validation-failed"
          }
    };
  }

  readSlot(slotId: string): string | null {
    this.counts.read += 1;
    this.recordOperation("read", "read", slotId, true, this.slots.has(slotId));
    return this.slots.get(slotId)?.serialized ?? null;
  }

  readBackup(slotId: string): string | null {
    this.counts.read += 1;
    this.recordOperation("read", "read", slotId, true, this.slots.has(slotId));
    return this.slots.get(slotId)?.backup ?? null;
  }

  commitSlot(slotId: string, attempted = true, committed = true): void {
    this.counts.commit += 1;
    this.recordOperation("commit", "commit", slotId, attempted, committed);
    if (attempted && committed && this.slots.has(slotId)) {
      this.visible.add(slotId);
      this.activeSlotId = slotId;
    }
  }

  deleteSlot(slotId: string, attempted = true, committed = true): void {
    this.counts.delete += 1;
    this.recordOperation("cleanup", "delete", slotId, attempted, committed);
    if (!attempted || !committed) return;
    this.slots.delete(slotId);
    this.visible.delete(slotId);
    if (this.activeSlotId === slotId) this.activeSlotId = null;
  }

  recordWrite(
    targetSlotId: string,
    kind: "current" | "existing" | "new" | "unknown",
    operation: "write" | "create",
    serialized: string,
    options: {
      readonly phase?: "pre-save" | "create";
      readonly attempted?: boolean;
      readonly committed?: boolean;
    } = {}
  ): void {
    void kind;
    const phase = options.phase ?? (operation === "create" ? "create" : "pre-save");
    const attempted = options.attempted ?? true;
    const committed = options.committed ?? true;
    this.counts[operation] += 1;
    this.recordOperation(phase, operation, targetSlotId, attempted, committed, schemaVersion(serialized));
    if (!attempted || !committed) return;
    const previous = this.slots.get(targetSlotId);
    this.slots.set(targetSlotId, {
      slotId: targetSlotId,
      serialized,
      backup: previous?.serialized ?? null
    });
  }

  recordObservation(observation: MvpV2SaveWriteObservation): void {
    this.writes.push({ ...observation });
    this.observationOrder = Math.max(this.observationOrder, observation.order);
  }

  activeSlot(): string | null {
    return this.activeSlotId;
  }

  visibleSlotIds(): readonly string[] {
    return [...this.visible].sort();
  }

  repositoryCallCounts(): MvpV2RepositoryCallCounts {
    return { ...this.counts };
  }

  snapshot(sha256: (value: string) => string = sha256Text): MvpV2StorageSnapshot {
    const visibleSlotIds = this.visibleSlotIds();
    const slots = visibleSlotIds
      .map((slotId): MvpV2SlotSnapshot | null => {
        const record = this.slots.get(slotId);
        return record
          ? {
              slotId,
              schemaVersion: schemaVersion(record.serialized),
              canonicalSha256: sha256(record.serialized),
              backupSha256: record.backup === null ? null : sha256(record.backup)
            }
          : null;
      })
      .filter((slot): slot is MvpV2SlotSnapshot => slot !== null);
    const visibleIndexHash = sha256(JSON.stringify(visibleSlotIds));
    return {
      activeSlotId: this.activeSlotId,
      visibleSlotIds,
      visibleIndexHash,
      slots,
      storageHash: sha256(JSON.stringify({ activeSlotId: this.activeSlotId, visibleSlotIds, slots }))
    };
  }

  private recordOperation(
    phase: MvpV2SaveTransactionPhase,
    operation: MvpV2SaveOperation,
    targetSlotId: string | null,
    attempted: boolean,
    committed: boolean,
    schemaVersionValue: number | null = schemaVersion(this.slots.get(targetSlotId ?? "")?.serialized ?? "")
  ): void {
    this.recordObservation({
      phase,
      order: ++this.observationOrder,
      targetSlotId,
      operation,
      attempted,
      committed,
      schemaVersion: schemaVersionValue,
      activeSlotId: this.activeSlotId,
      visibleSlotIds: this.visibleSlotIds(),
      visibleIndexHash: sha256Text(JSON.stringify(this.visibleSlotIds()))
    });
  }
}

function schemaVersion(serialized: string): number | null {
  try {
    const parsed = JSON.parse(serialized) as { schemaVersion?: unknown };
    return typeof parsed.schemaVersion === "number" && Number.isSafeInteger(parsed.schemaVersion)
      ? parsed.schemaVersion
      : null;
  } catch {
    return null;
  }
}

function sha256Text(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}
