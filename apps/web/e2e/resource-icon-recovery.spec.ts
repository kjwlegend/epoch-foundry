import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });

test("HUD and Asset icons recover after a transient publication request failure", async ({
  page
}) => {
  let failedRegistryRequest = false;
  await page.route("**/assets/manifests/v5-current-player-visuals-v1.json", async (route) => {
    if (!failedRegistryRequest) {
      failedRegistryRequest = true;
      await route.abort("failed");
      return;
    }
    await route.continue();
  });

  await page.goto("/play?visual-qa=1");
  await expect(page.locator(
    '.v5-production-strip .v5-material-icon[data-resource-icon-status="error"]'
  ).first()).toBeVisible();
  await expect(page.locator(
    '.v5-production-strip .v5-material-icon[data-resource-icon-status="ready"]'
  )).toHaveCount(6, { timeout: 10_000 });
  await expect(page.locator(
    '.v5-production-strip .v5-resource-topbar-icon-sprite[data-resource-icon-density="2x"]'
  )).toHaveCount(6);

  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("KeyA");
  const assetDialog = page.locator("#asset-module-dialog");
  await expect(assetDialog).toBeVisible();
  await expect(assetDialog.locator(
    '[data-asset-row-key="item.wood"] .v5-material-icon[data-resource-icon-status="ready"]'
  )).toBeVisible();
  await expect(assetDialog.locator(
    '[data-asset-row-key="item.wood"] .v5-resource-topbar-icon-sprite'
  )).toHaveAttribute("data-resource-icon-density", "2x");
});
