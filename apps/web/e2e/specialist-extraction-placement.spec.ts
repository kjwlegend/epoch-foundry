import { expect, test } from "@playwright/test";
import {
  FORESTRY_ANCHOR,
  SURFACE_MINE_ANCHOR,
  openSpecialistFixture,
  readActiveSave
} from "./specialist-extraction.fixture";
import {
  placeSelected,
  selectAndPlace
} from "./specialist-extraction-actions";
import {
  chooseBuildingFromCatalog,
  openBuildingCatalogEntry
} from "./build-catalog-actions";

const SPECIALIST_IDS = [
  "building.extractor",
  "building.extractor.forestry",
  "building.extractor.surface-mine"
] as const;

test("合法研究工坊展示并可选择三台采集机器", async ({
  page
}) => {
  test.slow();
  await openSpecialistFixture(page);
  const labels = [
    "基础采集器",
    "林场",
    "地表矿机"
  ] as const;

  for (const label of labels) {
    const card = await openBuildingCatalogEntry(page, label);
    await expect(card).toHaveAttribute("data-locked", "false");
    await card.click();
    await expect(page.locator(".selected-build-tool"))
      .toContainText(label);
  }

  const save = await readActiveSave(page);
  for (const buildingId of SPECIALIST_IDS) {
    expect(
      save.progression.unlockedContentIds
    ).toContain(buildingId);
  }
});

test("林场和地表矿机都从合法预览进入 V7", async ({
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
  await pressWorldKey(page, "KeyR");
  await pressWorldKey(page, "KeyR");
  await placeSelected(
    page,
    SURFACE_MINE_ANCHOR,
    "building.extractor.surface-mine",
    3,
    preview
  );

  const save = await readActiveSave(page);
  expect(
    save.buildings.map(({ buildingId, position, direction }) => ({
      buildingId,
      position,
      direction
    }))
  ).toEqual(
    expect.arrayContaining([
      {
        buildingId: "building.extractor.forestry",
        position: FORESTRY_ANCHOR,
        direction: 1
      },
      {
        buildingId: "building.extractor.surface-mine",
        position: SURFACE_MINE_ANCHOR,
        direction: 3
      }
    ])
  );
});

async function pressWorldKey(
  page: import("@playwright/test").Page,
  key: string
): Promise<void> {
  await page.locator("canvas[data-world-ready]").focus();
  await page.keyboard.press(key);
}
