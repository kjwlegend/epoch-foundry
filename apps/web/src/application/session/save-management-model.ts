import type { SaveSlotSummary } from "./browser-save-repository";
import type { SaveFacts } from "./save-slot-facts";

export {
  saveFactsFromSnapshots,
  type SaveFacts
} from "./save-slot-facts";

export type SaveOperationErrorCode =
  | "storage-unavailable"
  | "invalid-name"
  | "unknown-slot"
  | "last-slot"
  | "missing-backup"
  | "import-too-large"
  | "import-format"
  | "unsupported-older"
  | "unsupported-newer"
  | "unreadable"
  | "write-failed";

export type SessionSaveStatus =
  | "saved"
  | "protected"
  | "storage-unavailable"
  | "failed";

export interface SaveManagementState {
  readonly available: boolean;
  readonly operationPending: boolean;
  readonly backend:
    | "indexed-db"
    | "local-storage"
    | null;
  readonly activeSlotId: string;
  readonly slots: readonly SaveSlotSummary[];
  readonly protectedRecovery: ProtectedSaveRecovery | null;
  readonly activeFacts?: SaveFacts | null;
  /** Per-slot restore or stable catalog projection; null means unsafe bytes. */
  readonly slotFacts?: Readonly<Record<string, SaveFacts | null>>;
  /** Full Runtime restore result, kept separate from catalog-only save facts. */
  readonly slotLoadable?: Readonly<Record<string, boolean>>;
}

export interface SaveExportFile {
  readonly filename: string;
  readonly serialized: string;
}

export type ProtectedSaveReason =
  | "unsupported-older"
  | "unsupported-newer"
  | "unreadable";

export interface ProtectedSaveRecovery {
  readonly slotId: string;
  readonly slotName: string;
  readonly reason: ProtectedSaveReason;
  readonly byteLength: number;
}

export class SaveOperationError extends Error {
  constructor(readonly code: SaveOperationErrorCode) {
    super(code);
  }
}

export function decodeSaveOperationError(
  error: unknown
): SaveOperationError {
  if (error instanceof SaveOperationError) return error;
  if (
    isNamedError(error, "UnsupportedOlderSaveError") ||
    isNamedError(error, "ProtectedV7SaveError")
  ) {
    return new SaveOperationError("unsupported-older");
  }
  return new SaveOperationError(
    isNamedError(error, "UnsupportedNewerSaveError") ||
      isNamedError(error, "UnsupportedNewerSaveGameV8Error") ||
      isNamedError(error, "UnsupportedNewerSaveGameV9Error") ||
      isNamedError(error, "UnsupportedNewerSaveGameV10Error") ||
      isNamedError(error, "UnsupportedNewerSaveGameV11Error") ||
      isNamedError(error, "UnsupportedNewerSaveGameV12Error")
      ? "unsupported-newer"
      : "unreadable"
  );
}

export function normalizeSaveOperationError(
  error: unknown,
  fallback: SaveOperationErrorCode
): SaveOperationError {
  if (error instanceof SaveOperationError) return error;
  if (
    error instanceof Error &&
    error.message.includes("1 to 40")
  ) {
    return new SaveOperationError("invalid-name");
  }
  return new SaveOperationError(fallback);
}

function isNamedError(
  error: unknown,
  name: string
): error is Error {
  return error instanceof Error && error.name === name;
}
