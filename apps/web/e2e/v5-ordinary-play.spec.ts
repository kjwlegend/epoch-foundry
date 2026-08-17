import { expect, test } from "@playwright/test";

test.describe("ordinary /play V5 visual reset", () => {
  test("mounts the V5 HUD and does not reintroduce the retired V4 panels", async ({ page }) => {
    await page.goto("/play");
    const shell = page.locator('.game-shell[data-v5-play="true"]');
    await expect(shell).toBeVisible();
    await expect(page.getByTestId("v5-play-hud")).toBeVisible();
    await expect(page.getByTestId("v5-production-strip")).toBeVisible();
    await expect(page.getByTestId("v5-civilization-hud")).toBeVisible();
    await expect(page.locator(".loom-status-beam")).toHaveCount(0);
    await expect(page.locator(".tool-dock")).toHaveCount(0);
    await expect(page.locator(".tutorial-panel")).toHaveCount(0);

    const worldCanvas = page.locator('canvas[data-world-ready="true"]');
    await expect(page.locator("html")).toHaveAttribute(
      "data-v5-visual-manifest",
      "ready"
    );
    await expect(worldCanvas).toBeVisible();
  });
});
