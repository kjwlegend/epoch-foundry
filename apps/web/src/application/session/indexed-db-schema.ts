import type { SaveSlotSummary } from "./browser-save-repository";
import {
  isSlotId,
  type SaveSlotMetadata
} from "./save-index";
import { CURRENT_SAVE_STORAGE_NAMESPACE } from "./save-storage-generation";

export const DATABASE_NAME = CURRENT_SAVE_STORAGE_NAMESPACE.databaseName;
export const DATABASE_VERSION = 1;
export const SLOT_STORE = "save-slots";
export const METADATA_STORE = "save-metadata";
export const ACTIVE_SLOT_KEY = "active-slot-id";

export interface IndexedSaveSlotRecord
  extends SaveSlotMetadata {
  readonly canonical: string | null;
  readonly backup: string | null;
}

export interface MetadataRecord {
  readonly key: typeof ACTIVE_SLOT_KEY;
  readonly value: string;
}

export interface IndexedRepositorySnapshot {
  readonly records: readonly IndexedSaveSlotRecord[];
  readonly activeSlotId: string;
}

export function parseIndexedSaveSlotRecord(
  value: unknown
): IndexedSaveSlotRecord {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid IndexedDB save slot record");
  }
  const record = value as Partial<IndexedSaveSlotRecord>;
  const nameLength =
    typeof record.name === "string"
      ? [...record.name].length
      : 0;
  if (
    typeof record.id !== "string" ||
    !isSlotId(record.id) ||
    typeof record.name !== "string" ||
    record.name.trim() !== record.name ||
    nameLength < 1 ||
    nameLength > 40 ||
    typeof record.createdAtIso !== "string" ||
    !isIsoDate(record.createdAtIso) ||
    typeof record.updatedAtIso !== "string" ||
    !isIsoDate(record.updatedAtIso) ||
    !isOptionalString(record.canonical) ||
    !isOptionalString(record.backup)
  ) {
    throw new Error("Invalid IndexedDB save slot fields");
  }
  return {
    id: record.id,
    name: record.name,
    createdAtIso: record.createdAtIso,
    updatedAtIso: record.updatedAtIso,
    canonical: record.canonical,
    backup: record.backup
  };
}

export function parseMetadataRecord(
  value: unknown
): MetadataRecord | null {
  if (value === undefined) return null;
  if (!value || typeof value !== "object") {
    throw new Error("Invalid IndexedDB metadata record");
  }
  const record = value as Partial<MetadataRecord>;
  if (
    record.key !== ACTIVE_SLOT_KEY ||
    typeof record.value !== "string" ||
    !isSlotId(record.value)
  ) {
    throw new Error("Invalid IndexedDB active slot metadata");
  }
  return {
    key: ACTIVE_SLOT_KEY,
    value: record.value
  };
}

export function toSaveSlotSummary(
  record: IndexedSaveSlotRecord
): SaveSlotSummary {
  return {
    id: record.id,
    name: record.name,
    createdAtIso: record.createdAtIso,
    updatedAtIso: record.updatedAtIso,
    hasData: record.canonical !== null,
    hasBackup: record.backup !== null
  };
}

export function openDatabase(
  factory: IDBFactory
): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const request = factory.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(SLOT_STORE)) {
        database.createObjectStore(SLOT_STORE, {
          keyPath: "id"
        });
      }
      if (!database.objectStoreNames.contains(METADATA_STORE)) {
        database.createObjectStore(METADATA_STORE, {
          keyPath: "key"
        });
      }
    };
    request.onsuccess = () => {
      if (settled) {
        request.result.close();
        return;
      }
      settled = true;
      resolve(request.result);
    };
    request.onerror = () => {
      if (settled) return;
      settled = true;
      reject(
        request.error ?? new Error("IndexedDB open failed")
      );
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      reject(new Error("IndexedDB open blocked"));
    };
  });
}

export function requestResult<T>(
  request: IDBRequest
): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as T);
    request.onerror = () =>
      reject(
        request.error ?? new Error("IndexedDB request failed")
      );
  });
}

export function transactionComplete(
  transaction: IDBTransaction
): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(
        transaction.error ??
          new Error("IndexedDB transaction failed")
      );
    transaction.onabort = () =>
      reject(
        transaction.error ??
          new Error("IndexedDB transaction aborted")
      );
  });
}

function isIsoDate(value: string): boolean {
  return Number.isFinite(Date.parse(value));
}

function isOptionalString(
  value: unknown
): value is string | null {
  return value === null || typeof value === "string";
}
