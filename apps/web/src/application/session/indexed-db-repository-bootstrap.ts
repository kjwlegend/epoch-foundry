import {
  collectLegacyRecords,
  createEmptyDefaultRecord,
  repositoryMatches
} from "./indexed-db-legacy-adoption";
import {
  ACTIVE_SLOT_KEY,
  METADATA_STORE,
  parseIndexedSaveSlotRecord,
  parseMetadataRecord,
  requestResult,
  SLOT_STORE,
  transactionComplete,
  type IndexedRepositorySnapshot,
  type MetadataRecord
} from "./indexed-db-schema";
import type { SaveRepository } from "./save-repository";

export async function initializeIndexedRepository(
  database: IDBDatabase,
  legacy: SaveRepository | null,
  timestamp: string
): Promise<IndexedRepositorySnapshot> {
  let snapshot = await readRepository(database);
  if (snapshot.records.length === 0) {
    await adoptOrCreate(database, legacy, timestamp);
    snapshot = await readRepository(database);
  }
  if (snapshot.records.length === 0) {
    throw new Error("IndexedDB repository initialization failed");
  }
  if (
    !snapshot.records.some(
      (record) => record.id === snapshot.activeSlotId
    )
  ) {
    const activeSlotId = snapshot.records[0]?.id ?? "";
    await writeActiveMetadata(database, activeSlotId);
    snapshot = { ...snapshot, activeSlotId };
  }
  return snapshot;
}

async function adoptOrCreate(
  database: IDBDatabase,
  legacy: SaveRepository | null,
  timestamp: string
): Promise<void> {
  const records = legacy
    ? await collectLegacyRecords(legacy)
    : [createEmptyDefaultRecord(timestamp)];
  const activeSlotId =
    legacy?.activeSlotId ?? records[0]?.id ?? "";
  const transaction = database.transaction(
    [SLOT_STORE, METADATA_STORE],
    "readwrite"
  );
  const slots = transaction.objectStore(SLOT_STORE);
  for (const record of records) slots.add(record);
  transaction.objectStore(METADATA_STORE).put({
    key: ACTIVE_SLOT_KEY,
    value: activeSlotId
  } satisfies MetadataRecord);
  await transactionComplete(transaction);

  const committed = await readRepository(database);
  if (
    repositoryMatches(records, activeSlotId, committed)
  ) {
    return;
  }
  await clearRepository(database);
  throw new Error("IndexedDB legacy adoption verification failed");
}

async function readRepository(
  database: IDBDatabase
): Promise<IndexedRepositorySnapshot> {
  const transaction = database.transaction(
    [SLOT_STORE, METADATA_STORE],
    "readonly"
  );
  const rawRecords = await requestResult<unknown[]>(
    transaction.objectStore(SLOT_STORE).getAll()
  );
  const rawMetadata = await requestResult<unknown>(
    transaction
      .objectStore(METADATA_STORE)
      .get(ACTIVE_SLOT_KEY)
  );
  await transactionComplete(transaction);
  const records = rawRecords.map(parseIndexedSaveSlotRecord);
  if (new Set(records.map((record) => record.id)).size !== records.length) {
    throw new Error("Duplicate IndexedDB save slot ID");
  }
  const metadata = parseMetadataRecord(rawMetadata);
  return {
    records: records.sort((a, b) =>
      a.createdAtIso.localeCompare(b.createdAtIso)
    ),
    activeSlotId: metadata?.value ?? ""
  };
}

async function writeActiveMetadata(
  database: IDBDatabase,
  slotId: string
): Promise<void> {
  const transaction = database.transaction(
    METADATA_STORE,
    "readwrite"
  );
  transaction.objectStore(METADATA_STORE).put({
    key: ACTIVE_SLOT_KEY,
    value: slotId
  } satisfies MetadataRecord);
  await transactionComplete(transaction);
}

async function clearRepository(
  database: IDBDatabase
): Promise<void> {
  const transaction = database.transaction(
    [SLOT_STORE, METADATA_STORE],
    "readwrite"
  );
  transaction.objectStore(SLOT_STORE).clear();
  transaction.objectStore(METADATA_STORE).clear();
  await transactionComplete(transaction);
}
