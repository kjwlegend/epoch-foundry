import type { Page } from "@playwright/test";

export async function installVisualFixture(
  page: Page,
  serialized: string,
  sceneId: string
): Promise<void> {
  await page.evaluate(
    async ({ canonical, name }) => {
      const open = indexedDB.open("fluxloom", 1);
      open.onupgradeneeded = () => {
        if (!open.result.objectStoreNames.contains("save-slots")) {
          open.result.createObjectStore("save-slots", {
            keyPath: "id"
          });
        }
        if (
          !open.result.objectStoreNames.contains("save-metadata")
        ) {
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
      const timestamp = "2026-07-30T00:00:00.000Z";
      const slotName = [
        ...`Visual QA · ${name}`
      ].slice(0, 40).join("");
      transaction.objectStore("save-slots").put({
        id: "slot.default",
        name: slotName,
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
          transaction.onerror = () =>
            reject(transaction.error);
          transaction.onabort = () =>
            reject(transaction.error);
        });
      } finally {
        database.close();
      }
    },
    {
      canonical: serialized,
      name: sceneId
    }
  );
}

export async function readInstalledVisualFixture(
  page: Page
): Promise<string | null> {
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
      return await new Promise<string | null>((resolve, reject) => {
        request.onsuccess = () => {
          const record = request.result as
            | { readonly canonical?: unknown }
            | undefined;
          resolve(
            typeof record?.canonical === "string"
              ? record.canonical
              : null
          );
        };
        request.onerror = () => reject(request.error);
      });
    } finally {
      database.close();
    }
  });
}
