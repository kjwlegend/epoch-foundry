import { expect, test } from "@playwright/test";
import { buildCatalogPanel } from "./build-catalog-actions";

const FIRESEED_BUILDINGS = [
  "building.belt",
  "building.extractor",
  "building.extractor.forestry",
  "building.fireseed.campfire",
  "building.fireseed.extractor-flint",
  "building.fireseed.extractor-moss-gel",
  "building.fireseed.extractor-river-clay",
  "building.fireseed.extractor-salt-crystal",
  "building.fireseed.palisade-fence",
  "building.fireseed.scouting-outpost",
  "building.fireseed.torch",
  "building.logistics.four-phase-splitter",
  "building.logistics.three-phase-splitter",
  "building.processor.material-converter"
] as const;

test.use({ viewport: { width: 1920, height: 1080 } });

test("火种时代目录累积边界只显示本时代建筑并保留科技锁定卡", async ({
  page
}) => {
  await page.goto("/play?intent=new&ref=build-catalog-era-scope");
  await expect(page.locator('canvas[data-world-ready="true"]'))
    .toBeVisible();

  await page.getByRole("button", {
    name: /建造 B|Build B/
  }).click();
  const panel = buildCatalogPanel(page);
  await expect(panel).toBeVisible();

  const categoryButtons = panel.locator("[data-category-id]");
  await expect(categoryButtons).toHaveCount(5);
  const visibleBuildingIds = new Set<string>();

  for (let categoryIndex = 0; categoryIndex < 5; categoryIndex += 1) {
    await categoryButtons.nth(categoryIndex).click();
    const groupTabs = panel.locator("[data-group-tab-id]");
    const groupCount = await groupTabs.count();
    for (let groupIndex = 0; groupIndex < groupCount; groupIndex += 1) {
      await groupTabs.nth(groupIndex).click();
      const cards = panel.locator("[data-building-id]");
      for (const buildingId of await cards.evaluateAll((elements) =>
        elements.map((element) => element.getAttribute("data-building-id"))
      )) {
        if (buildingId) visibleBuildingIds.add(buildingId);
      }
    }
  }

  expect([...visibleBuildingIds].sort()).toEqual(
    [...FIRESEED_BUILDINGS].sort()
  );
  expect(
    [...visibleBuildingIds].some((buildingId) =>
      buildingId.startsWith("building.frontier.") ||
      buildingId.startsWith("building.steam.")
    )
  ).toBe(false);

  await panel.locator(
    '[data-category-id="build-category.gathering"]'
  ).click();
  await panel.locator(
    '[data-group-tab-id="build-group.gathering.general"]'
  ).click();
  const lockedFireseedExtractor = panel.locator(
    '[data-building-id="building.fireseed.extractor-river-clay"]'
  );
  await expect(lockedFireseedExtractor).toBeVisible();
  await expect(lockedFireseedExtractor).toHaveAttribute(
    "data-availability",
    "locked"
  );
  await expect(lockedFireseedExtractor).toHaveAttribute(
    "aria-disabled",
    "true"
  );
});
