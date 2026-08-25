import { expect, test, type Page } from "@playwright/test";

interface StoredSlot {
  readonly id: string;
  readonly name: string;
  readonly updatedAtIso: string;
  readonly canonical: string | null;
}

async function readStoredSlots(page: Page): Promise<{
  readonly activeSlotId: string;
  readonly slots: readonly StoredSlot[];
}> {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("epoch-foundry-save-g2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const transaction = database.transaction(
        ["save-slots", "save-metadata"],
        "readonly"
      );
      const slots = await new Promise<StoredSlot[]>((resolve, reject) => {
        const request = transaction.objectStore("save-slots").getAll();
        request.onsuccess = () => resolve(request.result as StoredSlot[]);
        request.onerror = () => reject(request.error);
      });
      const metadata = await new Promise<{ value: string }>((resolve, reject) => {
        const request = transaction
          .objectStore("save-metadata")
          .get("active-slot-id");
        request.onsuccess = () => resolve(request.result as { value: string });
        request.onerror = () => reject(request.error);
      });
      return { activeSlotId: metadata.value, slots };
    } finally {
      database.close();
    }
  });
}

async function waitForNextTimestamp(page: Page): Promise<void> {
  await page.evaluate(
    () => new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    })
  );
}

test("试玩继续最新有效存档，且目录将最近保存项置顶", async ({ page }) => {
  await page.goto("/play?intent=new");
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );
  await page.goto("/play?intent=new");
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );

  const populated = (await readStoredSlots(page)).slots.filter(
    (slot) => slot.canonical !== null
  );
  expect(populated.length).toBeGreaterThanOrEqual(2);
  const [newest, older] = populated;
  if (!older || !newest) throw new Error("Expected two populated save slots");

  await page.evaluate(
    async ({ olderId, newestId, archivedIds }) => {
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("epoch-foundry-save-g2");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        const transaction = database.transaction(
          ["save-slots", "save-metadata"],
          "readwrite"
        );
        const store = transaction.objectStore("save-slots");
        const update = async (id: string, name: string, updatedAtIso: string) => {
          const record = await new Promise<Record<string, unknown>>(
            (resolve, reject) => {
              const request = store.get(id);
              request.onsuccess = () => resolve(request.result as Record<string, unknown>);
              request.onerror = () => reject(request.error);
            }
          );
          store.put({ ...record, name, updatedAtIso });
        };
        for (const [index, id] of archivedIds.entries()) {
          await update(
            id,
            `Archived ${index + 1}`,
            `2026-08-18T${String(index).padStart(2, "0")}:00:00.000Z`
          );
        }
        await update(olderId, "Older Active", "2026-08-19T00:00:00.000Z");
        await update(newestId, "Newest Save", "2026-08-19T01:00:00.000Z");
        transaction.objectStore("save-metadata").put({
          key: "active-slot-id",
          value: olderId
        });
        await new Promise<void>((resolve, reject) => {
          transaction.oncomplete = () => resolve();
          transaction.onerror = () => reject(transaction.error);
          transaction.onabort = () => reject(transaction.error);
        });
      } finally {
        database.close();
      }
    },
    {
      olderId: older.id,
      newestId: newest.id,
      archivedIds: populated
        .map((slot) => slot.id)
        .filter((id) => id !== older.id && id !== newest.id)
    }
  );

  await page.goto("/");
  await page.getByRole("link", { name: "试玩 Demo" }).click();
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );
  await page.getByRole("button", { name: "设置", exact: true }).click();
  await page.getByRole("tab", { name: "存档" }).click();

  const dialog = page.getByRole("dialog", { name: "设置与本地工坊" });
  const options = dialog.getByRole("option");
  await expect(options.first()).toContainText("Newest Save");
  await expect(options.filter({ hasText: "Newest Save" })).toHaveAttribute(
    "aria-selected",
    "true"
  );
});

test("暂停与打开设置都通过同一队列保存当前工坊", async ({ page }) => {
  await page.goto("/play?intent=new");
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );
  const initial = await readStoredSlots(page);
  const initialUpdatedAt = initial.slots.find(
    (slot) => slot.id === initial.activeSlotId
  )?.updatedAtIso;
  expect(initialUpdatedAt).toBeDefined();

  await waitForNextTimestamp(page);
  await page.getByRole("button", { name: "暂停" }).click();
  await expect(page.getByTestId("pause-menu")).toBeVisible();
  await expect.poll(async () => {
    const stored = await readStoredSlots(page);
    return stored.slots.find((slot) => slot.id === stored.activeSlotId)?.updatedAtIso;
  }).not.toBe(initialUpdatedAt);

  const afterPause = await readStoredSlots(page);
  const pauseUpdatedAt = afterPause.slots.find(
    (slot) => slot.id === afterPause.activeSlotId
  )?.updatedAtIso;
  await page.getByRole("button", { name: "继续运行" }).click();
  await waitForNextTimestamp(page);
  await page.getByRole("button", { name: "设置", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "设置与本地工坊" })).toBeVisible();
  await expect.poll(async () => {
    const stored = await readStoredSlots(page);
    return stored.slots.find((slot) => slot.id === stored.activeSlotId)?.updatedAtIso;
  }).not.toBe(pauseUpdatedAt);
});

test("导入工坊会等待写入完成并切换到新工坊", async ({ page }) => {
  await page.goto("/play?intent=new");
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );

  await page.getByRole("button", { name: "设置", exact: true }).click();
  await page.getByRole("tab", { name: "存档" }).click();
  const dialog = page.getByRole("dialog", { name: "设置与本地工坊" });
  const options = dialog.getByRole("option");
  const originalCount = await options.count();

  const downloadPromise = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "导出", exact: true }).click();
  const download = await downloadPromise;
  const exportedPath = await download.path();
  if (!exportedPath) throw new Error("Expected exported workshop file path");

  await dialog.locator('input[type="file"]').setInputFiles(exportedPath);
  await expect(dialog.getByText("导入成功：已创建并切换到新工坊。", {
    exact: true
  })).toBeVisible();
  await expect(options).toHaveCount(originalCount + 1);
  await expect(
    dialog.locator('.save-load-v3__slot[aria-current="true"][aria-selected="true"]')
  ).toHaveCount(1);
});
