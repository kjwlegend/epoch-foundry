import { expect, test, type Page } from "@playwright/test";
import {
  FORESTRY_ANCHOR,
  SURFACE_MINE_ANCHOR,
  openSpecialistFixture,
  readActiveSave
} from "./specialist-extraction.fixture";
import {
  clickCell,
  hoverCell,
  readBuilding,
  selectAndPlace
} from "./specialist-extraction-actions";
import {
  chooseBuildingFromCatalog
} from "./build-catalog-actions";

test("地表矿机四向 authority、次级格检查与整机回收一致", async ({
  page
}) => {
  test.slow();
  await openSpecialistFixture(page);
  const preview = page.getByRole("region", {
    name: "当前格位操作预览"
  });
  await chooseBuildingFromCatalog(page, "地表矿机");

  await hoverCell(page, FORESTRY_ANCHOR);
  await expect(preview).toHaveAttribute(
    "data-preview-reason",
    "extractor-wrong-resource"
  );
  await expect(preview).toContainText(
    "这台采集器不支持所覆盖的资源"
  );
  await expect(preview).toContainText(
    "请改用对应的林场或地表矿机"
  );

  const cases = [
    {
      direction: 1,
      secondary: { x: 4, y: 0 },
      sources: [{ x: 5, y: 0 }]
    },
    {
      direction: 2,
      secondary: { x: 5, y: -1 },
      sources: [{ x: 5, y: 0 }]
    },
    {
      direction: 3,
      secondary: { x: 6, y: 0 },
      sources: [
        { x: 5, y: 0 },
        { x: 6, y: 0 }
      ]
    },
    {
      direction: 0,
      secondary: { x: 5, y: 1 },
      sources: [{ x: 5, y: 0 }]
    }
  ] as const;

  for (const [index, entry] of cases.entries()) {
    await hoverCell(page, SURFACE_MINE_ANCHOR);
    await expect(preview).toHaveAttribute(
      "data-preview-allowed",
      "true"
    );
    await clickCell(page, SURFACE_MINE_ANCHOR);
    await expect
      .poll(() => readBuilding(page, SURFACE_MINE_ANCHOR))
      .toMatchObject({
        buildingId: "building.extractor.surface-mine",
        direction: entry.direction,
        sourceStates: entry.sources.map((position) => ({ position }))
      });

    if (entry.direction === 3) {
      await page.keyboard.press("KeyQ");
      await clickCell(page, entry.secondary);
      await assertDualSourceInspector(page);
    }

    await page.keyboard.press("Digit4");
    await hoverCell(page, entry.secondary);
    await expect(preview).toHaveAttribute(
      "data-preview-mode",
      "demolish"
    );
    await expect(preview).toContainText("地表矿机");
    await clickCell(page, entry.secondary);
    await expect
      .poll(() => readBuilding(page, SURFACE_MINE_ANCHOR))
      .toBeNull();

    if (index < cases.length - 1) {
      await chooseBuildingFromCatalog(page, "地表矿机");
      await pressWorldKey(page, "KeyR");
    }
  }
});

test("占地冲突保留权威 reason 且不产生第二台建筑", async ({
  page
}) => {
  test.slow();
  await openSpecialistFixture(page);
  const preview = page.getByRole("region", {
    name: "当前格位操作预览"
  });
  await selectAndPlace(
    page,
    "林场",
    FORESTRY_ANCHOR,
    "building.extractor.forestry",
    1,
    preview
  );
  await chooseBuildingFromCatalog(page, "地表矿机");
  await hoverCell(page, { x: -7, y: 1 });
  await expect(preview).toHaveAttribute(
    "data-preview-reason",
    "occupied"
  );
  await clickCell(page, { x: -7, y: 1 });
  const save = await readActiveSave(page);
  expect(save.buildings).toHaveLength(1);
  expect(save.buildings[0]?.buildingId).toBe(
    "building.extractor.forestry"
  );
});

async function assertDualSourceInspector(page: Page): Promise<void> {
  await expect(page.locator(".game-shell")).toHaveAttribute(
    "data-selected-position",
    "5,0"
  );
  const inspector = page.getByRole("complementary", {
    name: "建筑检查面板"
  });
  await expect(inspector).toHaveAttribute(
    "data-inspector-position",
    "5,0"
  );
  await expect(inspector).toContainText("地表矿机");
  await expect(
    inspector.getByRole("img", {
      name: "2×1 占地，共 2 个占用格"
    })
  ).toBeVisible();
  const sources = inspector.getByRole("list", {
    name: "采集来源与独立周期"
  });
  await expect(sources.getByRole("listitem")).toHaveCount(2);
  await expect(sources).toContainText("5,0");
  await expect(sources).toContainText("6,0");
  await expect(
    inspector.locator(".extractor-queue-slots > li")
  ).toHaveCount(3);
  await expect(inspector).toContainText("向左 → 4,0");
}

async function pressWorldKey(
  page: Page,
  key: string
): Promise<void> {
  await page.locator("canvas[data-world-ready]").focus();
  await page.keyboard.press(key);
}
