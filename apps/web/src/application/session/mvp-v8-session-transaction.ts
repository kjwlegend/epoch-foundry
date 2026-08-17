import {
  ProtectedV7SaveError,
  UnsupportedNewerSaveGameV8Error
} from "@fluxloom/sim";
import {
  canonicalizeMvpV8Save,
  createMvpV8SaveExport,
  parseMvpV8SaveImport,
  type MvpV8SaveContext
} from "./save-exchange";
import {
  decodeSaveOperationError,
  normalizeSaveOperationError,
  SaveOperationError,
  type ProtectedSaveReason,
  type SaveExportFile,
  type SessionSaveStatus
} from "./save-management-model";
import { GameSlotService } from "./game-slot-service";
import { normalizeSlotName } from "./save-index";
import type { SaveRepository } from "./save-repository";

export type MvpV8SessionLoadStatus =
  | "new"
  | "restored"
  | "unsupported-older"
  | "unsupported-newer"
  | "unreadable";

export interface MvpV8ProtectedSaveSource {
  readonly slotId: string;
  readonly slotName: string;
  readonly reason: ProtectedSaveReason;
  readonly serialized: string;
}

export interface MvpV8SessionLoad {
  readonly session: MvpV8SessionTransaction;
  readonly loadStatus: MvpV8SessionLoadStatus;
}

/**
 * Session-only V8 save boundary. The Sim decoder/validator owns all domain
 * validity; this class only extracts the external envelope and commits bytes.
 */
export class MvpV8SessionTransaction {
  private readonly slots: GameSlotService;
  private serializedValue: string | null;
  private activeV8Value: boolean;
  private protectedSaveValue: MvpV8ProtectedSaveSource | null;

  private constructor(
    readonly repository: SaveRepository,
    readonly context: MvpV8SaveContext,
    serialized: string | null,
    activeV8: boolean,
    protectedSave: MvpV8ProtectedSaveSource | null
  ) {
    this.slots = GameSlotService.forSerialized(repository);
    this.serializedValue = serialized;
    this.activeV8Value = activeV8;
    this.protectedSaveValue = protectedSave;
  }

  static fromSerialized(
    repository: SaveRepository,
    context: MvpV8SaveContext,
    serialized: string
  ): MvpV8SessionTransaction {
    return new MvpV8SessionTransaction(
      repository,
      context,
      canonicalize(serialized, context),
      true,
      null
    );
  }

  static async loadFromRepository(
    repository: SaveRepository,
    context: MvpV8SaveContext
  ): Promise<MvpV8SessionLoad> {
    let serialized: string | null;
    try {
      serialized = await repository.readActive();
    } catch {
      throw new SaveOperationError("storage-unavailable");
    }
    if (serialized === null) {
      return {
        session: new MvpV8SessionTransaction(
          repository,
          context,
          null,
          false,
          null
        ),
        loadStatus: "new"
      };
    }

    try {
      return {
        session: new MvpV8SessionTransaction(
          repository,
          context,
          canonicalizeForLoad(serialized, context),
          true,
          null
        ),
        loadStatus: "restored"
      };
    } catch (error) {
      const reason = protectedReason(error);
      const slot = repository
        .listSlots()
        .find((candidate) => candidate.id === repository.activeSlotId);
      return {
        session: new MvpV8SessionTransaction(
          repository,
          context,
          null,
          false,
          {
            slotId: repository.activeSlotId,
            slotName: slot?.name ?? "Workshop",
            reason,
            serialized
          }
        ),
        loadStatus: reason
      };
    }
  }

  get serialized(): string | null {
    return this.serializedValue;
  }

  get activeSlotId(): string {
    return this.repository.activeSlotId;
  }

  get protectedRecovery(): MvpV8ProtectedSaveSource | null {
    return this.protectedSaveValue;
  }

  save(): Promise<SessionSaveStatus> {
    return this.slots.runSerialized(async () => {
      if (this.protectedSaveValue) {
        return "protected";
      }
      if (!this.activeV8Value || this.serializedValue === null) {
        return "failed";
      }
      let canonical: string;
      try {
        canonical = canonicalize(
          this.serializedValue,
          this.context
        );
      } catch {
        return "failed";
      }
      try {
        await this.repository.writeActive(canonical);
      } catch {
        return "failed";
      }
      this.serializedValue = canonical;
      return "saved";
    });
  }

  async createSlot(
    name: string,
    serialized: string
  ): Promise<void> {
    const normalizedName = normalizeName(name);
    await this.slots.runSerialized(async () => {
      const canonical = canonicalize(serialized, this.context);
      await this.createAndActivateSlot(normalizedName, canonical);
    });
  }

  async importSlot(serialized: string): Promise<void> {
    let request: ReturnType<typeof readMvp8Import>;
    try {
      request = readMvp8Import(serialized);
    } catch (error) {
      throw decodeSaveOperationError(error);
    }
    await this.slots.runSerialized(async () => {
      const imported = {
        slotName: request.slotName,
        serialized: canonicalize(request.serializedSave, this.context)
      };
      await this.createAndActivateSlot(
        imported.slotName,
        imported.serialized
      );
    });
  }

  async switchTo(slotId: string): Promise<void> {
    await this.slots.runSerialized(async () => {
      await this.persistCurrentIfWritable();
      let serialized: string | null;
      try {
        serialized = await this.repository.readSlot(slotId);
      } catch {
        throw new SaveOperationError("unknown-slot");
      }
      if (serialized === null) {
        throw new SaveOperationError("unreadable");
      }
      const canonical = canonicalize(serialized, this.context);
      try {
        await this.repository.setActiveSlot(slotId);
      } catch (error) {
        throw normalizeSaveOperationError(error, "write-failed");
      }
      this.serializedValue = canonical;
      this.activeV8Value = true;
      this.protectedSaveValue = null;
    });
  }

  async restoreBackup(slotId: string): Promise<void> {
    await this.slots.runSerialized(async () => {
      let backup: string | null;
      try {
        backup = await this.repository.readBackup(slotId);
      } catch {
        throw new SaveOperationError("unknown-slot");
      }
      if (backup === null) {
        throw new SaveOperationError("missing-backup");
      }
      const canonical = canonicalize(backup, this.context);
      const active = slotId === this.repository.activeSlotId;
      try {
        if (!(await this.repository.restoreBackup(slotId))) {
          throw new SaveOperationError("missing-backup");
        }
      } catch (error) {
        throw normalizeSaveOperationError(error, "write-failed");
      }
      if (active) {
        this.serializedValue = canonical;
        this.activeV8Value = true;
        this.protectedSaveValue = null;
      }
    });
  }

  exportCurrent(): SaveExportFile {
    if (this.protectedSaveValue) {
      throw new SaveOperationError("unreadable");
    }
    if (!this.activeV8Value || this.serializedValue === null) {
      throw new SaveOperationError("unreadable");
    }
    return createMvpV8SaveExport(
      this.activeSlotName(),
      this.serializedValue,
      this.context
    );
  }

  exportProtected(): SaveExportFile {
    if (!this.protectedSaveValue) {
      throw new SaveOperationError("unreadable");
    }
    return {
      filename:
        `${this.protectedSaveValue.slotName}.protected-${this.protectedSaveValue.reason}.json`,
      serialized: this.protectedSaveValue.serialized
    };
  }

  close(): Promise<void> {
    return this.slots.close();
  }

  private activeSlotName(): string {
    return (
      this.repository
        .listSlots()
        .find((slot) => slot.id === this.repository.activeSlotId)?.name ??
      "Workshop"
    );
  }

  private async persistCurrentIfWritable(): Promise<void> {
    if (!this.activeV8Value || this.serializedValue === null) return;
    const canonical = canonicalize(this.serializedValue, this.context);
    try {
      await this.repository.writeActive(canonical);
    } catch {
      throw new SaveOperationError("write-failed");
    }
    this.serializedValue = canonical;
  }

  private async createAndActivateSlot(
    name: string,
    canonical: string
  ): Promise<void> {
    await this.persistCurrentIfWritable();
    let verified: string | null = null;
    try {
      await this.repository.createSlotValidated(
        name,
        canonical,
        (readBack) => {
          verified = canonicalize(readBack, this.context);
        }
      );
      this.serializedValue = verified ?? canonical;
      this.activeV8Value = true;
      this.protectedSaveValue = null;
    } catch (error) {
      throw normalizeSaveOperationError(error, "write-failed");
    }
  }
}

function readMvp8Import(serialized: string) {
  const parsed = parseMvpV8SaveImport(serialized);
  return {
    slotName: normalizeName(parsed.slotName),
    serializedSave: parsed.serializedSave
  };
}

function normalizeName(name: string): string {
  try {
    return normalizeSlotName(name);
  } catch (error) {
    throw normalizeSaveOperationError(error, "invalid-name");
  }
}

function canonicalizeForLoad(
  serialized: string,
  context: MvpV8SaveContext
): string {
  return canonicalizeMvpV8Save(serialized, context);
}

function canonicalize(
  serialized: string,
  context: MvpV8SaveContext
): string {
  try {
    return canonicalizeMvpV8Save(serialized, context);
  } catch (error) {
    throw decodeSaveOperationError(error);
  }
}

function protectedReason(error: unknown): ProtectedSaveReason {
  if (error instanceof ProtectedV7SaveError) {
    return "unsupported-older";
  }
  if (error instanceof UnsupportedNewerSaveGameV8Error) {
    return "unsupported-newer";
  }
  return "unreadable";
}
