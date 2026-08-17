import type { Page } from "@playwright/test";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import { decodeSave } from "@fluxloom/sim";
import { sha256 } from "./capture-belt-motion-evidence-model";

export interface SavedTickObservation {
  readonly tick: number;
  readonly updatedAtIso: string;
  readonly updatedAtEpochMs: number;
  readonly canonicalSha256: string;
  readonly canonicalBytes: number;
}

export async function readSavedTick(
  page: Page
): Promise<SavedTickObservation> {
  const record = await page.evaluate(async () => {
    const request = indexedDB.open("fluxloom", 1);
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const transaction = database.transaction("save-slots", "readonly");
      const slot = transaction.objectStore("save-slots").get("slot.default");
      return await new Promise<{
        canonical: string;
        updatedAtIso: string;
      }>((resolve, reject) => {
        slot.onsuccess = () => {
          const value = slot.result as {
            canonical?: unknown;
            updatedAtIso?: unknown;
          } | undefined;
          if (
            typeof value?.canonical !== "string" ||
            typeof value.updatedAtIso !== "string"
          ) {
            reject(new Error("Active visual fixture record is invalid"));
            return;
          }
          resolve({
            canonical: value.canonical,
            updatedAtIso: value.updatedAtIso
          });
        };
        slot.onerror = () => reject(slot.error);
      });
    } finally {
      database.close();
    }
  });
  const save = decodeSave(record.canonical, SIMULATION_CONTENT);
  return {
    tick: save.tick,
    updatedAtIso: record.updatedAtIso,
    updatedAtEpochMs: Date.parse(record.updatedAtIso),
    canonicalSha256: sha256(record.canonical),
    canonicalBytes: Buffer.byteLength(record.canonical)
  };
}

export async function waitForSavedTickAfter(
  page: Page,
  minimumEpochMs: number,
  timeoutMs = 8_000
): Promise<SavedTickObservation> {
  const deadline = Date.now() + timeoutMs;
  let last = await readSavedTick(page);
  while (Date.now() < deadline) {
    if (last.updatedAtEpochMs >= minimumEpochMs) return last;
    await page.waitForTimeout(100);
    last = await readSavedTick(page);
  }
  throw new Error(
    `Timed out waiting for autosave after ${new Date(minimumEpochMs).toISOString()}; latest was ${last.updatedAtIso} at tick ${last.tick}`
  );
}
