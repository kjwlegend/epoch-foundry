import type { Page } from "@playwright/test";

export interface StoredRuntimeSave {
  readonly canonical: string;
  readonly backup: string | null;
}

export async function installRuntimeFixture(
  page: Page,
  serialized: string
): Promise<void> {
  await page.evaluate(async (canonical) => {
    const open = indexedDB.open("fluxloom", 1);
    open.onupgradeneeded = () => {
      if (!open.result.objectStoreNames.contains("save-slots")) {
        open.result.createObjectStore("save-slots", {
          keyPath: "id"
        });
      }
      if (!open.result.objectStoreNames.contains("save-metadata")) {
        open.result.createObjectStore("save-metadata", {
          keyPath: "key"
        });
      }
    };
    const database = await new Promise<IDBDatabase>(
      (resolve, reject) => {
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      }
    );
    try {
      const transaction = database.transaction(
        ["save-slots", "save-metadata"],
        "readwrite"
      );
      const timestamp = "2026-07-25T00:00:00.000Z";
      transaction.objectStore("save-slots").put({
        id: "slot.default",
        name: "Runtime benchmark",
        createdAtIso: timestamp,
        updatedAtIso: timestamp,
        canonical,
        backup: null
      });
      transaction.objectStore("save-metadata").put({
        key: "active-slot-id",
        value: "slot.default"
      });
      await new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  }, serialized);
}

export async function readRuntimeSave(
  page: Page
): Promise<StoredRuntimeSave> {
  return page.evaluate(async () => {
    const open = indexedDB.open("fluxloom", 1);
    const database = await new Promise<IDBDatabase>(
      (resolve, reject) => {
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      }
    );
    try {
      const transaction = database.transaction(
        "save-slots",
        "readonly"
      );
      const request = transaction
        .objectStore("save-slots")
        .get("slot.default");
      return await new Promise<StoredRuntimeSave>(
        (resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        }
      );
    } finally {
      database.close();
    }
  });
}
