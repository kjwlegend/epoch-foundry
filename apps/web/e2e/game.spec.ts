import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  Simulation
} from "@fluxloom/sim";
import {
  chooseBuildingFromCatalog,
  closeBuildCatalog,
  openBuildingCatalogEntry
} from "./build-catalog-actions";
import { worldCellCenter } from "./world-canvas-actions";

test("真实木材线路完成 R-01 并解锁木材厂", async ({
  page
}) => {
  test.slow();
  const pageErrors = capturePageErrors(page);
  await page.goto("/play");
  const extractor = await worldCellCenter(page, { x: -6, y: 0 });

  await chooseBuildingFromCatalog(page, "基础采集器");
  await page.mouse.click(extractor.x, extractor.y);
  await chooseBuildingFromCatalog(page, "运输轨");
  const beltStart = await worldCellCenter(page, { x: -5, y: 0 });
  await page.mouse.move(beltStart.x, beltStart.y);
  await page.mouse.down();
  for (let x = -4; x <= -1; x += 1) {
    const beltCell = await worldCellCenter(page, { x, y: 0 });
    await page.mouse.move(beltCell.x, beltCell.y, {
      steps: 3
    });
  }
  await page.mouse.up();

  await page.keyboard.press("KeyF");
  await page.keyboard.press("KeyF");

  await expect(
    page.getByRole("heading", { name: "机械基础" })
  ).toBeVisible({ timeout: 20_000 });
  await expect(
    await openBuildingCatalogEntry(page, "木材厂")
  ).toHaveAttribute("aria-disabled", "false");
  await closeBuildCatalog(page);

  const save = await readActiveSave(page);
  expect(save).toMatchObject({
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    contentVersion: "materials.1.3.0",
    rulesetVersion: "materials.1.3.0"
  });
  expect(save.buildings).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        buildingId: "building.extractor"
      }),
      expect.objectContaining({
        buildingId: "building.belt"
      })
    ])
  );
  await expect
    .poll(async () => {
      const persisted = await readActiveSave(page);
      const progression = persisted.progression as
        | {
            readonly completedObjectiveIds?: readonly string[];
          }
        | undefined;
      return (
        progression?.completedObjectiveIds?.includes(
          "objective.research.wood"
        ) ?? false
      );
    })
    .toBe(true);

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "机械基础" })
  ).toBeVisible();
  const restoredSave = await readActiveSave(page);
  expect(restoredSave.buildings).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        buildingId: "building.extractor"
      }),
      expect.objectContaining({
        buildingId: "building.belt"
      })
    ])
  );
  const restoredExtractor = await worldCellCenter(page, { x: -6, y: 0 });
  await page.getByRole("button", { name: "检查" }).click();
  await page.mouse.click(restoredExtractor.x, restoredExtractor.y);
  await expect(
    page.getByRole("complementary", {
      name: "建筑检查面板"
    })
  ).toContainText("基础采集器");
  expect(pageErrors).toEqual([]);
});

test("不支持的旧开发数据跨自动保存与重开仍逐字受保护", async ({
  page
}) => {
  test.slow();
  const original =
    '{"schemaVersion":5,"retiredMarker":"e2e-byte-exact","nested":{"order":[3,1,2]}}';
  await page.addInitScript((serialized) => {
    window.localStorage.setItem("fluxloom.save", serialized);
  }, original);
  const pageErrors = capturePageErrors(page);

  await page.goto("/play");
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );
  await expect(
    page.getByRole("region", { name: "操作提示" })
  ).toContainText("旧开发存档");
  await expect(readActiveSerialized(page)).resolves.toBe(original);

  const extractor = await worldCellCenter(page, { x: -6, y: 0 });
  await chooseBuildingFromCatalog(page, "基础采集器");
  await page.mouse.click(extractor.x, extractor.y);
  await page.keyboard.press("KeyR");
  await page.waitForTimeout(5_300);
  await expect(readActiveSerialized(page)).resolves.toBe(original);

  await page.getByRole("button", { name: "暂停" }).click();
  await page
    .getByTestId("pause-menu")
    .getByRole("button", { name: "清空并重开" })
    .click();
  await expect(
    page.getByRole("dialog", { name: "重开当前工坊" })
  ).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "操作提示" })
  ).toContainText("未改动受保护的原始存档");
  await page.waitForTimeout(5_300);
  await expect(readActiveSerialized(page)).resolves.toBe(original);

  await page
    .getByRole("button", { name: "设置", exact: true })
    .click();
  const downloadStarted = page.waitForEvent("download");
  await page
    .getByRole("button", {
      name: "下载受保护原始存档"
    })
    .click();
  const download = await downloadStarted;
  const downloadPath = await download.path();
  expect(downloadPath).not.toBeNull();
  if (!downloadPath) throw new Error("Protected download is missing");
  await expect(readFile(downloadPath, "utf8")).resolves.toBe(
    original
  );
  expect(pageErrors).toEqual([]);
});

test("空原始存档不会回退到合法备份或被自动保存覆盖", async ({
  page
}) => {
  const validBackup = new Simulation(
    undefined,
    SIMULATION_CONTENT
  ).serializeSave();
  await page.addInitScript((backup) => {
    window.localStorage.setItem("fluxloom.save", "");
    window.localStorage.setItem(
      "fluxloom.save.backup",
      backup
    );
    Object.assign(globalThis, {
      __fluxloomBenchmark: {
        phaseDurations: {
          advance: [],
          render: [],
          emit: [],
          save: []
        },
        phaseSpikes: []
      }
    });
  }, validBackup);
  const pageErrors = capturePageErrors(page);

  await page.goto("/play");
  await expect(
    page.getByRole("region", { name: "操作提示" })
  ).toContainText("本地存档无法安全读取");
  await expect(
    page.getByRole("button", { name: "设置", exact: true })
  ).toBeVisible();

  await expect
    .poll(() => readAutosaveSampleCount(page), {
      timeout: 10_000
    })
    .toBeGreaterThan(0);
  await expect(readActiveSlotBytes(page)).resolves.toEqual({
    canonical: "",
    backup: validBackup
  });

  await page
    .getByRole("button", { name: "设置", exact: true })
    .click();
  await expect(
    page.getByRole("complementary", {
      name: "受保护存档恢复"
    })
  ).toContainText("无法通过完整校验");
  const downloadStarted = page.waitForEvent("download");
  await page
    .getByRole("button", {
      name: "下载受保护原始存档"
    })
    .click();
  const download = await downloadStarted;
  const downloadPath = await download.path();
  expect(downloadPath).not.toBeNull();
  if (!downloadPath) throw new Error("Protected download is missing");
  await expect(readFile(downloadPath, "utf8")).resolves.toBe("");
  expect(pageErrors).toEqual([]);
});

test("命名空存档切换被原子拒绝且后续保存不改坏槽", async ({
  page
}) => {
  const valid = new Simulation(
    undefined,
    SIMULATION_CONTENT
  ).serializeSave();
  const targetSlotId = "slot.named-empty";
  const timestamp = "2026-07-31T06:00:00.000Z";
  await page.addInitScript(
    ({ targetSlotId, timestamp, valid }) => {
      window.localStorage.setItem("fluxloom.save", valid);
      window.localStorage.setItem(
        `fluxloom.save.slot.${targetSlotId}`,
        ""
      );
      window.localStorage.setItem(
        `fluxloom.save.slot.${targetSlotId}.backup`,
        valid
      );
      window.localStorage.setItem(
        "fluxloom.save.index",
        JSON.stringify({
          version: 1,
          activeSlotId: "slot.default",
          slots: [
            {
              id: "slot.default",
              name: "Workshop 1",
              createdAtIso: timestamp,
              updatedAtIso: timestamp
            },
            {
              id: targetSlotId,
              name: "Empty target",
              createdAtIso: timestamp,
              updatedAtIso: timestamp
            }
          ]
        })
      );
      Object.assign(globalThis, {
        __fluxloomBenchmark: {
          phaseDurations: {
            advance: [],
            render: [],
            emit: [],
            save: []
          },
          phaseSpikes: []
        }
      });
    },
    { targetSlotId, timestamp, valid }
  );
  const pageErrors = capturePageErrors(page);

  await page.goto("/play");
  await page
    .getByRole("button", { name: "设置", exact: true })
    .click();
  const target = page.getByRole("article", {
    name: "Empty target"
  });
  const healthy = page.getByRole("article", {
    name: "Workshop 1"
  });
  const targetBefore = await readSlotBytes(page, targetSlotId);
  const autosavesBefore = await readAutosaveSampleCount(page);

  await target.getByRole("button", { name: "载入" }).click();

  await expect(
    page.getByRole("status", { name: "存档操作状态" })
  ).toContainText("存档无法通过迁移和完整校验");
  await expect(healthy).toHaveAttribute("aria-current", "true");
  await expect(target).not.toHaveAttribute("aria-current", "true");
  await expect
    .poll(() => readAutosaveSampleCount(page), {
      timeout: 10_000
    })
    .toBeGreaterThan(autosavesBefore);
  await expect(readSlotBytes(page, targetSlotId)).resolves.toEqual(
    targetBefore
  );
  await expect(readActiveSlotBytes(page)).resolves.toMatchObject({
    canonical: expect.not.stringMatching(/^$/)
  });
  expect(pageErrors).toEqual([]);
});

test("放置与回收在点击前显示同源原因和动作", async ({
  page
}) => {
  const pageErrors = capturePageErrors(page);
  await page.goto("/play");
  const [hub, extractor, emptyCell] = await Promise.all([
    worldCellCenter(page, { x: 0, y: 0 }),
    worldCellCenter(page, { x: -6, y: 0 }),
    worldCellCenter(page, { x: -5, y: 0 })
  ]);
  const preview = page.getByRole("region", {
    name: "当前格位操作预览"
  });

  await chooseBuildingFromCatalog(page, "基础采集器");
  await page.mouse.move(extractor.x, extractor.y);
  await expect(preview).toHaveAttribute(
    "data-preview-allowed",
    "true"
  );
  await expect(preview).toContainText(
    "可以放置基础采集器"
  );

  await page.mouse.move(emptyCell.x, emptyCell.y);
  await expect(preview).toHaveAttribute(
    "data-preview-reason",
    "extractor-needs-resource"
  );
  await expect(preview).toContainText(
    "占地范围尚未覆盖足够的资源点"
  );

  await page.mouse.move(hub.x, hub.y);
  await expect(preview).toHaveAttribute(
    "data-preview-reason",
    "hub"
  );
  await expect(preview).toContainText("研究核心不能被覆盖");

  await page.mouse.click(extractor.x, extractor.y);
  await expect(preview).toHaveAttribute(
    "data-preview-reason",
    "occupied"
  );
  await expect(preview).toContainText("先回收");

  await page.getByRole("button", { name: "回收" }).click();
  await page.mouse.move(extractor.x, extractor.y);
  await expect(preview).toHaveAttribute(
    "data-preview-mode",
    "demolish"
  );
  await expect(preview).toContainText("将回收：基础采集器");

  await page.mouse.move(emptyCell.x, emptyCell.y);
  await expect(preview).toHaveAttribute(
    "data-preview-reason",
    "nothing-to-demolish"
  );
  await expect(preview).toContainText("没有可回收组件");
  await page.mouse.click(emptyCell.x, emptyCell.y);
  await expect(
    page.getByRole("region", { name: "操作提示" })
  ).toContainText("没有可回收组件");

  const demolishTool = page.getByRole("button", {
    name: "回收",
    exact: true
  });
  await expect(demolishTool).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  const locked = await openBuildingCatalogEntry(
    page,
    "木材厂"
  );
  await expect(locked).toHaveAttribute("data-locked", "true");
  await expect(locked).toHaveAttribute("aria-disabled", "true");
  await expect(locked).toBeDisabled();
  await expect(locked).toContainText("需要：");
  await expect(demolishTool).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(locked).toHaveAttribute("aria-pressed", "false");
  await locked.evaluate((element) =>
    (element as HTMLElement).blur()
  );
  await closeBuildCatalog(page);
  await page.keyboard.press("Digit3");
  await expect(
    page.getByRole("region", { name: "操作提示" })
  ).toContainText("林场尚未解锁；请先完成对应科技");
  expect(pageErrors).toEqual([]);
});

test("中英界面切换后仍显示材料版本", async ({ page }) => {
  const pageErrors = capturePageErrors(page);
  await page.goto("/play");

  await page
    .getByRole("button", { name: "设置", exact: true })
    .click();
  const settings = page.getByRole("dialog", {
    name: "设置与本地工坊"
  });
  await settings.getByRole("tab", { name: "画面" }).click();
  await settings.getByRole("button", { name: "English" }).click();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("heading", { name: "Construction basics" })
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Build catalog",
      exact: true
    })
  ).toBeVisible();
  await expect(
    await openBuildingCatalogEntry(page, "Basic extractor")
  ).toHaveAttribute("aria-disabled", "false");
  await closeBuildCatalog(page);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Construction basics" })
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect(pageErrors).toEqual([]);
});

function capturePageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

async function readActiveSave(
  page: Page
): Promise<Record<string, unknown>> {
  return JSON.parse(
    await readActiveSerialized(page)
  ) as Record<string, unknown>;
}

async function readActiveSerialized(
  page: Page
): Promise<string> {
  const slot = await readActiveSlotBytes(page);
  if (slot.canonical === null) {
    throw new Error("Active save is missing");
  }
  return slot.canonical;
}

async function readActiveSlotBytes(
  page: Page
): Promise<{
  readonly canonical: string | null;
  readonly backup: string | null;
}> {
  return readSlotBytes(page, null);
}

async function readSlotBytes(
  page: Page,
  requestedSlotId: string | null
): Promise<{
  readonly canonical: string | null;
  readonly backup: string | null;
}> {
  return page.evaluate(async (requestedSlotId) => {
    const open = indexedDB.open("fluxloom", 1);
    const database = await new Promise<IDBDatabase>(
      (resolve, reject) => {
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      }
    );
    try {
      const transaction = database.transaction(
        ["save-slots", "save-metadata"],
        "readonly"
      );
      let slotId = requestedSlotId;
      if (slotId === null) {
        const metadataRequest = transaction
          .objectStore("save-metadata")
          .get("active-slot-id");
        const metadata = await new Promise<{
          readonly value: string;
        }>((resolve, reject) => {
          metadataRequest.onsuccess = () =>
            resolve(metadataRequest.result);
          metadataRequest.onerror = () =>
            reject(metadataRequest.error);
        });
        slotId = metadata.value;
      }
      const slotRequest = transaction
        .objectStore("save-slots")
        .get(slotId);
      const slot = await new Promise<{
        readonly canonical: string | null;
        readonly backup: string | null;
      }>((resolve, reject) => {
        slotRequest.onsuccess = () => resolve(slotRequest.result);
        slotRequest.onerror = () => reject(slotRequest.error);
      });
      return {
        canonical: slot.canonical,
        backup: slot.backup
      };
    } finally {
      database.close();
    }
  }, requestedSlotId);
}

async function readAutosaveSampleCount(
  page: Page
): Promise<number> {
  return page.evaluate(() => {
    const benchmark = (
      globalThis as typeof globalThis & {
        readonly __fluxloomBenchmark?: {
          readonly phaseDurations?: {
            readonly save?: readonly number[];
          };
        };
      }
    ).__fluxloomBenchmark;
    return benchmark?.phaseDurations?.save?.length ?? 0;
  });
}
