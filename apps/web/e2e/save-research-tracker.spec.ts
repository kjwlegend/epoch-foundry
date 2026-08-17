import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1920, height: 1080 } });

test("权威研究追踪器与本地工坊保存层级保持独立", async ({ page }) => {
  await page.goto("/play?intent=new&runtimeRestart=timed-research-v12");
  await expect(page.locator("canvas[data-world-ready]"))
    .toHaveAttribute("data-world-ready", "true");

  const tracker = page.locator(".current-research-tracker").first();
  await expect(tracker).toBeVisible();
  await expect(tracker).toHaveAttribute("data-current-research-status", "available");
  await expect(tracker).toContainText("当前研究");
  await expect(tracker.getByRole("progressbar", { name: "研究进度" }))
    .toBeVisible();
  const trackerBox = await tracker.boundingBox();
  expect(trackerBox).toMatchObject({ x: 24, y: 112, width: 332, height: 202 });
  await tracker.getByRole("button", { name: "收起当前研究" }).click();
  await expect(tracker).toHaveAttribute("data-current-research-collapsed", "true");
  await expect(tracker.locator(".current-research-tracker__collapsed-time"))
    .toContainText(/剩余\d{2}:\d{2}/);
  await expect(tracker.locator(".current-research-tracker__collapsed-state"))
    .toContainText(/研究中|等待材料|暂停|排队等待/);
  await expect(tracker.locator(".current-research-tracker__collapsed-costs"))
    .toContainText(/木材\s*\d+\/\d+/);
  const collapsedBox = await tracker.boundingBox();
  expect(collapsedBox).toMatchObject({ x: 24, y: 112, width: 332, height: 76 });
  await page.screenshot({
    path: "test-results/current-research-tracker-1920x1080.png",
    fullPage: false
  });

  await page.getByRole("button", { name: "设置", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "设置与本地工坊" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("data-settings-category", "saves");
  await expect(dialog.locator('[data-save-action-id="save.continue-selected-canonical"]'))
    .toHaveCount(1);
  await expect(dialog.locator('[data-save-action-id="save.restore-previous-backup"]'))
    .toHaveCount(1);
  await expect(dialog.locator(".save-slot-recovery-actions"))
    .toContainText("主存档与上一备份会原子交换");
  await expect(dialog).toContainText("累计交付资源");
  await expect(dialog.locator(".save-slot-danger-actions"))
    .toContainText("永久删除");
  await page.screenshot({
    path: "test-results/save-local-workshop-1920x1080.png",
    fullPage: false
  });
});
