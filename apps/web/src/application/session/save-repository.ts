import type { SaveSlotSummary } from "./browser-save-repository";

export type SaveStorageBackend =
  | "local-storage"
  | "indexed-db";

export type ValidatedSlotFailureStage =
  | "write"
  | "read-back"
  | "validate"
  | "publish";

export type ValidatedSlotSecondaryFailure =
  | "cleanup"
  | "rollback-failed";

export class SaveSlotValidatedError extends Error {
  readonly code = "validated-slot-failed" as const;

  constructor(
    readonly primaryStage: ValidatedSlotFailureStage,
    readonly primaryCause: unknown,
    readonly secondary: ValidatedSlotSecondaryFailure | null = null,
    readonly unindexedResidue = false
  ) {
    super(`Validated save slot ${primaryStage} failed`);
    this.name = "SaveSlotValidatedError";
  }
}

export interface SaveRepository {
  readonly backend: SaveStorageBackend;
  readonly activeSlotId: string;
  listSlots(): readonly SaveSlotSummary[];
  readActive(): Promise<string | null>;
  readSlot(slotId: string): Promise<string | null>;
  readBackup(slotId: string): Promise<string | null>;
  writeActive(serialized: string): Promise<void>;
  writeSlot(slotId: string, serialized: string): Promise<void>;
  createSlot(
    name: string,
    serialized: string
  ): Promise<SaveSlotSummary>;
  /**
   * Allocate and publish a fresh slot only after its persisted bytes have
   * been read back and synchronously validated inside the repository's
   * storage transaction.
   */
  createSlotValidated(
    name: string,
    serialized: string,
    validateReadBack: (serialized: string) => void
  ): Promise<SaveSlotSummary>;
  setActiveSlot(slotId: string): Promise<void>;
  renameSlot(slotId: string, name: string): Promise<void>;
  deleteSlot(
    slotId: string,
    replacementSlotId?: string
  ): Promise<void>;
  restoreBackup(slotId: string): Promise<boolean>;
  close(): void;
}
