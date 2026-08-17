import { createDefaultIndex } from "./save-index";
import type { SaveRepository } from "./save-repository";
import type {
  IndexedRepositorySnapshot,
  IndexedSaveSlotRecord
} from "./indexed-db-schema";

export async function collectLegacyRecords(
  repository: SaveRepository
): Promise<readonly IndexedSaveSlotRecord[]> {
  return Promise.all(
    repository.listSlots().map(async (slot) => ({
      id: slot.id,
      name: slot.name,
      createdAtIso: slot.createdAtIso,
      updatedAtIso: slot.updatedAtIso,
      canonical: await repository.readSlot(slot.id),
      backup: await repository.readBackup(slot.id)
    }))
  );
}

export function createEmptyDefaultRecord(
  timestamp: string
): IndexedSaveSlotRecord {
  const index = createDefaultIndex(timestamp);
  const slot = index.slots[0];
  if (!slot) throw new Error("Default save slot is missing");
  return { ...slot, canonical: null, backup: null };
}

export function repositoryMatches(
  expectedRecords: readonly IndexedSaveSlotRecord[],
  expectedActiveSlotId: string,
  actual: IndexedRepositorySnapshot
): boolean {
  if (
    expectedActiveSlotId !== actual.activeSlotId ||
    expectedRecords.length !== actual.records.length
  ) {
    return false;
  }
  const actualById = new Map(
    actual.records.map((record) => [record.id, record])
  );
  return expectedRecords.every(
    (record) =>
      JSON.stringify(actualById.get(record.id)) ===
      JSON.stringify(record)
  );
}
