import { expect, test } from "@playwright/test";
import { worldCellCenter } from "./world-canvas-actions";

test("新工坊以迷雾开始并在战斗目录提供前哨与围栏", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/play?intent=new&ref=fog-defense");
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );

  const minimap = page.getByRole("complementary", { name: /区域图|Regional map/ });
  await expect(minimap).toBeVisible();
  await expect(
    minimap.locator(".civilization-chronicle-minimap__fog")
  ).toHaveCount(1);
  await expect(
    minimap.locator("#chronicle-minimap-fog-feather feGaussianBlur")
  ).toHaveAttribute("stdDeviation", "2.4");

  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
  });
  await page.keyboard.press("KeyB");
  const panel = page.getByRole("complementary", {
    name: /两级建造目录|Two-level build catalog/
  });
  await expect(panel).toBeVisible();

  const combat = panel.locator(
    '[data-category-id="build-category.combat"]'
  );
  await expect(combat).toHaveAccessibleName(/战斗|Combat/);
  await combat.click();
  await expect(
    panel.locator('[data-group-tab-id="build-group.combat.perimeter"]')
  ).toBeVisible();
  await expect(
    panel.locator('[data-building-id="building.fireseed.scouting-outpost"]')
  ).toBeVisible();
  await expect(
    panel.locator('[data-building-id="building.fireseed.palisade-fence"]')
  ).toBeVisible();
});

test("迷雾中的格位拒绝建造并说明扩张方式", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/play?intent=new&ref=fog-placement-authority");
  await expect(page.locator('canvas[data-world-ready="true"]')).toBeVisible();

  await page.locator('canvas[data-world-ready="true"]').focus();
  await page.keyboard.press("KeyB");
  const catalog = page.locator("#build-catalog-panel");
  await expect(catalog).toBeVisible();
  await catalog.locator('[data-category-id="build-category.logistics"]').click();
  await catalog.locator('[data-group-tab-id="build-group.logistics.transport"]').click();
  await catalog.locator('[data-building-id="building.belt"]').click();
  await expect(catalog).toBeHidden();
  const fogCell = await worldCellCenter(page, { x: 12, y: 0 });
  await page.mouse.move(fogCell.x, fogCell.y);

  const preview = page.getByTestId("placement-preview");
  await expect(preview).toHaveAttribute("data-preview-allowed", "false");
  await expect(preview).toHaveAttribute(
    "data-preview-reason",
    "unexplored-area"
  );
  await expect(preview).toContainText(/迷雾|fog/i);

  await page.mouse.click(fogCell.x, fogCell.y);
  await expect(preview).toHaveAttribute(
    "data-preview-reason",
    "unexplored-area"
  );
});
