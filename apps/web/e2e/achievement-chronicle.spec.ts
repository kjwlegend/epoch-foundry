import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1920, height: 1080 } });

test("J and the bottom Journal action share one AppShell-owned chronicle", async ({
  page
}) => {
  const consoleProblems: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleProblems.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/play?intent=new");
  const canvas = page.locator('canvas[data-world-ready="true"]');
  await expect(canvas).toBeVisible();

  const journalAction = page.getByRole("button", { name: "Journal" });
  await expect(journalAction).toBeVisible();
  await expect(journalAction).toHaveAttribute("aria-pressed", "false");

  await canvas.focus();
  await page.keyboard.press("KeyJ");
  const dialog = page.getByRole("dialog", { name: /个人纪元志|Personal Chronicle/ });
  await expect(dialog).toBeVisible();
  await expect(journalAction).toHaveAttribute("aria-pressed", "true");
  await expect(dialog).not.toContainText(/权威成就查询不可用|Authoritative achievement query unavailable/);
  await expect(dialog).toContainText(/0[\s\S]*40/);
  await expect(dialog.locator('[data-achievement-id]')).toHaveCount(0);
  await dialog.getByRole("button", { name: /全部成就|All achievements/ }).click();
  await expect(dialog.locator('[data-achievement-id]')).toHaveCount(40);
  await expect(dialog.locator('[data-achievement-status="in-progress"]')).toHaveCount(40);
  await page.screenshot({
    path: "test-results/achievement-chronicle-v10-1920x1080.png"
  });

  await page.keyboard.press("KeyP");
  await expect(dialog).toBeVisible();
  await expect(page.locator('[data-testid="v5-play-hud"]')).toHaveAttribute(
    "data-paused",
    "true"
  );

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(journalAction).toHaveAttribute("aria-pressed", "false");
  await expect(canvas).toBeFocused();

  await journalAction.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("KeyJ");
  await expect(dialog).toBeHidden();

  expect(consoleProblems).toEqual([]);
  expect(pageErrors).toEqual([]);
});
