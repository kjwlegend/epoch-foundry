import { expect, test } from "@playwright/test";

test("暂停菜单不再暴露清空并重开入口", async ({
  page
}) => {
  await page.goto("/play");
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );
  await page.getByRole("button", { name: "暂停" }).click();
  const pauseMenu = page.getByTestId("pause-menu");
  await expect(pauseMenu).toBeVisible();
  await expect(pauseMenu.getByRole("button")).toHaveCount(2);
  await expect(
    pauseMenu.getByRole("button", { name: "清空并重开" })
  ).toHaveCount(0);
  await expect(
    page.getByRole("dialog", { name: "重开当前工坊" })
  ).toHaveCount(0);
});
