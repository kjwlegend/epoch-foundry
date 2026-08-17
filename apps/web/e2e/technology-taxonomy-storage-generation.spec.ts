import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 1920, height: 1080 } });

test("taxonomy v3 and save generation 2 reject retired worlds without touching unrelated storage", async ({
  page
}, testInfo) => {
  await seedRetiredStorage(page);
  await page.goto("/play?intent=new");

  const canvas = page.locator('canvas[data-world-ready="true"]');
  await expect(canvas).toBeVisible();
  await expect.poll(() => page.evaluate(() => ({
    marker: localStorage.getItem("epoch-foundry.save.storage-generation"),
    retired: localStorage.getItem("fluxloom.save"),
    unrelated: localStorage.getItem("another-product.session")
  }))).toEqual({ marker: "2", retired: null, unrelated: "keep-me" });
  await expect.poll(() => page.evaluate(async () =>
    (await indexedDB.databases()).map(({ name }) => name)
  )).not.toContain("fluxloom");

  await canvas.focus();
  await page.keyboard.press("KeyT");
  const dialog = page.getByRole("dialog", { name: /科技树|Technology Tree/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-node-id^="technology."]')).toHaveCount(189);
  await expect(dialog.locator('[data-node-id^="technology.fireseed.battle."]'))
    .toHaveCount(0);
  await expect(dialog.locator('.technology-branch-label[data-era-id="era.fireseed"]'))
    .toHaveCount(5);
  await dialog.locator('[data-era-id="era.frontier"]').click();
  await expect(dialog.locator('.technology-branch-label[data-era-id="era.frontier"]'))
    .toHaveCount(6);
  await expect(dialog.locator(
    '.technology-branch-label[data-era-id="era.frontier"][data-branch-id="combat"]'
  )).toHaveCount(1);
  await page.screenshot({
    path: testInfo.outputPath("technology-taxonomy-v3-1920x1080.png"),
    animations: "disabled"
  });
  await page.keyboard.press("Escape");

  const beforeReload = await waitForCurrentSave(page);
  await page.reload();
  await expect(page.locator('canvas[data-world-ready="true"]')).toBeVisible();
  const afterReload = await waitForCurrentSave(page);
  expect(JSON.parse(afterReload)).toMatchObject({
    seed: JSON.parse(beforeReload).seed
  });
  await expect.poll(() => page.evaluate(() =>
    localStorage.getItem("epoch-foundry.save.storage-generation")
  )).toBe("2");
});

async function seedRetiredStorage(page: Page): Promise<void> {
  await page.goto("/@vite/client");
  await page.evaluate(async () => {
    localStorage.setItem("fluxloom.save", "retired-invalid-save");
    localStorage.setItem("fluxloom.save.backup", "retired-invalid-backup");
    localStorage.setItem("another-product.session", "keep-me");
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open("fluxloom", 1);
      open.onupgradeneeded = () => {
        open.result.createObjectStore("save-slots", { keyPath: "id" });
        open.result.createObjectStore("save-metadata", { keyPath: "key" });
      };
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const database = open.result;
        const transaction = database.transaction(
          ["save-slots", "save-metadata"],
          "readwrite"
        );
        transaction.objectStore("save-slots").put({
          id: "slot.default",
          name: "Retired Workshop",
          createdAtIso: "2026-08-01T00:00:00.000Z",
          updatedAtIso: "2026-08-01T00:00:00.000Z",
          canonical: "retired-invalid-save",
          backup: "retired-invalid-backup"
        });
        transaction.objectStore("save-metadata").put({
          key: "active-slot-id",
          value: "slot.default"
        });
        transaction.oncomplete = () => {
          database.close();
          resolve();
        };
        transaction.onerror = () => reject(transaction.error);
      };
    });
  });
}

async function waitForCurrentSave(page: Page): Promise<string> {
  let serialized = "";
  await expect.poll(async () => {
    serialized = await page.evaluate(async () => {
      const open = indexedDB.open("epoch-foundry-save-g2", 1);
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      try {
        const transaction = database.transaction(
          ["save-slots", "save-metadata"],
          "readonly"
        );
        const metadataRequest = transaction.objectStore("save-metadata")
          .get("active-slot-id");
        const metadata = await new Promise<{ readonly value: string }>(
          (resolve, reject) => {
            metadataRequest.onsuccess = () => resolve(metadataRequest.result);
            metadataRequest.onerror = () => reject(metadataRequest.error);
          }
        );
        const slotRequest = transaction.objectStore("save-slots")
          .get(metadata.value);
        const slot = await new Promise<{ readonly canonical: string | null }>(
          (resolve, reject) => {
            slotRequest.onsuccess = () => resolve(slotRequest.result);
            slotRequest.onerror = () => reject(slotRequest.error);
          }
        );
        return slot?.canonical ?? "";
      } finally {
        database.close();
      }
    });
    return serialized.length > 0;
  }).toBe(true);
  return serialized;
}
