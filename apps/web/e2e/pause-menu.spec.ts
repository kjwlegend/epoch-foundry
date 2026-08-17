import { expect, test, type Page } from "@playwright/test";

async function openPauseMenu(page: Page) {
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );
  await page.getByRole("button", { name: "暂停" }).click();
  const pauseMenu = page.getByTestId("pause-menu");
  await expect(pauseMenu).toBeVisible();
  return pauseMenu;
}

test("暂停控制台从真实暂停状态出现，并由 Escape 恢复", async ({
  page
}) => {
  await page.goto("/play");

  const pauseMenu = await openPauseMenu(page);
  await expect(
    page.getByRole("heading", { name: "模拟暂停" })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "继续运行" })
  ).toBeFocused();
  await expect(pauseMenu.getByRole("button")).toHaveCount(2);
  await expect(
    pauseMenu.getByRole("button", { name: "清空并重开" })
  ).toHaveCount(0);

  await page.keyboard.press("Escape");

  await expect(pauseMenu).toBeHidden();
  await expect(
    page.getByRole("button", { name: "暂停" })
  ).toBeVisible();

  await page.keyboard.press("KeyP");
  await expect(pauseMenu).toBeVisible();
  await page.getByRole("button", { name: "继续运行" }).click();
  await expect(pauseMenu).toBeHidden();
});

test("设置对话框位于暂停控制台上方且接管焦点", async ({ page }) => {
  await page.goto("/play");
  const pauseMenu = await openPauseMenu(page);
  await pauseMenu.getByRole("button", { name: "打开设置" }).click();

  await expect(
    page.getByRole("dialog", { name: "设置与本地工坊" })
  ).toBeVisible();
  await expect(pauseMenu).toHaveAttribute("aria-hidden", "true");
  await expect(pauseMenu).toHaveAttribute("inert", "");
  await expect(
    page.getByRole("button", { name: "关闭设置" })
  ).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("dialog", { name: "设置与本地工坊" })
  ).toBeHidden();
  await expect(pauseMenu).toBeVisible();
  await expect(
    page.getByRole("button", { name: "继续运行" })
  ).toBeFocused();
});

test("暂停控制台在两个桌面基线内不溢出", async ({ page }) => {
  for (const viewport of [
    { width: 1_440, height: 900 },
    { width: 1_920, height: 1_080 }
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/play");
    const pauseMenu = await openPauseMenu(page);

    const bounds = await pauseMenu.boundingBox();
    expect(bounds).not.toBeNull();
    if (!bounds) continue;
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
  }
});

test("暂停控制台使用文明编年暖色面板", async ({ page }) => {
  await page.setViewportSize({ width: 1_920, height: 1_080 });
  await page.goto("/play");
  const pauseMenu = await openPauseMenu(page);

  const palette = await pauseMenu.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      backgroundImage: style.backgroundImage,
      borderRadius: style.borderRadius,
      color: style.color
    };
  });

  expect(palette.backgroundImage).not.toContain("38, 52, 46");
  expect(palette.backgroundImage).not.toContain("16, 24, 20");
  expect(palette.borderRadius).toBe("18px");
  expect(palette.color).toBe("rgb(75, 58, 42)");
});
