import { expect, test } from "@playwright/test";

test("civilization HUD owns era identity and navigates through the technology tree", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/play?intent=new&runtimeRestart=civilization-guidance-v1");
  await expect(page.locator('canvas[data-world-ready="true"]')).toBeVisible();

  const production = page.getByTestId("v5-production-strip");
  const civilization = page.getByTestId("v5-civilization-hud");
  await expect(production).toBeVisible();
  await expect(production.locator(".v5-production-era")).toHaveCount(0);
  await expect(civilization).toBeVisible();
  await expect(civilization).toHaveAttribute("data-visibility", "compact");
  await expect(civilization.getByRole("heading", {
    name: "迈向下一时代"
  })).toBeVisible();
  await expect(civilization.getByTestId("v5-civilization-hide")).toHaveCount(0);
  await expect(civilization.getByTestId("v5-frontier-confirm")).toHaveCount(0);

  const primaryAction = civilization.locator(".v5-civilization-primary-action");
  await expect(primaryAction).toHaveAttribute(
    "data-focus-node-id",
    "technology.fireseed.basic-construction"
  );
  await page.screenshot({
    path: "test-results/civilization-guidance-compact-1920x1080.png",
    fullPage: false
  });

  await primaryAction.click();
  const technologyDialog = page.locator("dialog.technology-tree-dialog");
  await expect(technologyDialog).toBeVisible();
  await expect(technologyDialog.locator(
    '.technology-node.is-selected[data-node-id="technology.fireseed.basic-construction"]'
  )).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(technologyDialog).toBeHidden();

  await civilization.getByTestId("v5-civilization-toggle").click();
  await expect(civilization).toHaveAttribute("data-visibility", "expanded");
  await expect(civilization.locator(
    '.v5-civilization-anchors [data-technology-id="technology.fireseed.basic-construction"]'
  )).toBeVisible();
  await expect(civilization).not.toContainText("/ 分");
  await expect(civilization).not.toContainText("tick");
  await expect(civilization).not.toContainText("确认跃迁");
  await page.screenshot({
    path: "test-results/civilization-guidance-expanded-1920x1080.png",
    fullPage: false
  });
});
