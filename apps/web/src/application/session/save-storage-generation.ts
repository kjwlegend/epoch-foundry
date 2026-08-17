export const SAVE_STORAGE_GENERATION = 2;
export const SAVE_STORAGE_GENERATION_MARKER =
  "epoch-foundry.save.storage-generation";

export const CURRENT_SAVE_STORAGE_NAMESPACE = Object.freeze({
  databaseName: "epoch-foundry-save-g2",
  localStorageRoot: "epoch-foundry.save.g2",
  localStorageSlotRoot: "epoch-foundry.save.g2.slot"
});

export const LEGACY_SAVE_DATABASE_NAMES = Object.freeze([
  "fluxloom"
]);

const LEGACY_STATIC_LOCAL_STORAGE_KEYS = new Set([
  "fluxloom.save",
  "fluxloom.save.pending",
  "fluxloom.save.backup",
  "fluxloom.save.index",
  "fluxloom.save.index.pending",
  "fluxloom.save.index.backup"
]);

const LEGACY_SLOT_KEY =
  /^fluxloom\.save\.slot\.slot\.[a-z0-9-]{1,64}(?:\.(?:pending|backup))?$/;

export interface SaveStorageNamespace {
  readonly databaseName: string;
  readonly localStorageRoot: string;
  readonly localStorageSlotRoot: string;
}

/**
 * Permanently removes only the retired Epoch Foundry save generation.
 * Preferences, unrelated local storage, and unrelated IndexedDB databases are
 * outside this reset contract and are never enumerated or cleared.
 */
export async function resetLegacySaveStorage(
  storage: Storage,
  factory: IDBFactory
): Promise<void> {
  const currentMarker = storage.getItem(SAVE_STORAGE_GENERATION_MARKER);
  if (currentMarker === String(SAVE_STORAGE_GENERATION)) return;
  if (currentMarker !== null && currentMarker !== "1") {
    throw new Error("Save storage generation is newer than this Runtime");
  }
  const legacyKeys: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key !== null && isLegacySaveStorageKey(key)) legacyKeys.push(key);
  }
  for (const key of legacyKeys) storage.removeItem(key);
  for (const databaseName of LEGACY_SAVE_DATABASE_NAMES) {
    await deleteDatabase(factory, databaseName);
  }
  const marker = String(SAVE_STORAGE_GENERATION);
  storage.setItem(SAVE_STORAGE_GENERATION_MARKER, marker);
  if (storage.getItem(SAVE_STORAGE_GENERATION_MARKER) !== marker) {
    throw new Error("Save storage generation marker verification failed");
  }
}

export function isLegacySaveStorageKey(key: string): boolean {
  return LEGACY_STATIC_LOCAL_STORAGE_KEYS.has(key) ||
    LEGACY_SLOT_KEY.test(key);
}

function deleteDatabase(
  factory: IDBFactory,
  databaseName: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = factory.deleteDatabase(databaseName);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(
      request.error ?? new Error(`Legacy save database deletion failed: ${databaseName}`)
    );
    request.onblocked = () => reject(
      new Error(`Legacy save database deletion was blocked: ${databaseName}`)
    );
  });
}
