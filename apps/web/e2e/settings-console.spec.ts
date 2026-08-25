import { expect, test } from "@playwright/test";

test("1440 桌面设置控制台在存档侧栏内管理本地工坊", async ({
  page
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/play");
  await page
    .getByRole("button", { name: "设置", exact: true })
    .click();

  const dialog = page.getByRole("dialog", {
    name: "设置与本地工坊"
  });
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  expect(box).not.toBeNull();
  expect(box?.width).toBeLessThanOrEqual(1122);
  expect(box?.height).toBeLessThanOrEqual(722);

  const saves = dialog.getByRole("tab", { name: "存档" });
  const display = dialog.getByRole("tab", { name: "画面" });
  await expect(display).toHaveAttribute("aria-selected", "true");
  await expect(
    dialog.getByRole("button", { name: "关闭设置" })
  ).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(display).toBeFocused();
  await expect(dialog.getByRole("tabpanel")).toContainText(
    "1440 × 900"
  );
  await expect(dialog.getByRole("tabpanel")).toContainText(
    "跟随窗口"
  );
  await page.keyboard.press("ArrowDown");
  const audio = dialog.getByRole("tab", { name: "声音" });
  await expect(audio).toHaveAttribute("aria-selected", "true");
  await expect(audio).toBeFocused();
  await expect(dialog.getByRole("tabpanel")).toContainText(
    "主音量、音效和音乐分别保存"
  );
  await expect(
    dialog.getByRole("slider", { name: "主音量" })
  ).toBeEnabled();

  await page.keyboard.press("End");
  await expect(dialog).toHaveAttribute("data-settings-category", "saves");
  await expect(dialog.locator(".save-load-v3--embedded")).toBeVisible();
  await expect(dialog.getByRole("heading", { name: "本地工坊", exact: true }))
    .toBeVisible();
  await expect(dialog.getByRole("listbox", { name: "本地工坊存档列表" })).toBeVisible();
  const continueLabel = dialog.locator(".save-load-v3__primary-label");
  await expect(continueLabel).toHaveText("进入工坊");
  await expect(continueLabel).toHaveCSS("z-index", "1");
  await expect(dialog.getByRole("button", { name: "恢复上一备份" })).toHaveCount(1);
  await expect(dialog.locator(".save-load-v3__cta-row > button")).toHaveCount(5);
});

test("200% 有效视口将存档列表与详情改为单列且不产生横向滚动", async ({
  page
}) => {
  await page.setViewportSize({ width: 960, height: 540 });
  await page.goto("/play");
  await page.getByRole("button", { name: "设置", exact: true }).click();
  await page.getByRole("tab", { name: "存档" }).click();

  const dialog = page.getByRole("dialog", { name: "设置与本地工坊" });
  const listPane = dialog.locator(".save-load-v3__list-pane");
  const detailPane = dialog.locator(".save-load-v3__details");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".save-load-v3--embedded")).toBeVisible();
  const [dialogMetrics, listBox, detailBox] = await Promise.all([
    dialog.evaluate((element) => ({
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth
    })),
    listPane.boundingBox(),
    detailPane.boundingBox()
  ]);
  expect(dialogMetrics.scrollWidth).toBeLessThanOrEqual(dialogMetrics.clientWidth + 1);
  expect(listBox).not.toBeNull();
  expect(detailBox).not.toBeNull();
  expect(Math.abs((listBox?.x ?? 0) - (detailBox?.x ?? 0))).toBeLessThanOrEqual(2);
  expect(detailBox?.y ?? 0).toBeGreaterThan((listBox?.y ?? 0) + (listBox?.height ?? 0));
});
