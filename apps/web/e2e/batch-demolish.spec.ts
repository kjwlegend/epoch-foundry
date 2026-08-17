import { expect, test } from "@playwright/test";
import { worldCellCenter } from "./world-canvas-actions";

test.use({ viewport: { width: 1920, height: 1080 } });

test("按住 Shift 拖拽框选后一次回收多个建筑", async ({
  page
}) => {
  await page.goto("/play");
  const canvas = page.locator("canvas[data-world-ready]");
  await expect(canvas).toBeVisible();

  await canvas.focus();
  await page.keyboard.press("Digit1");
  const first = await worldCellCenter(page, { x: 4, y: 4 });
  const second = await worldCellCenter(page, { x: 5, y: 4 });
  await page.mouse.click(first.x, first.y);
  await page.mouse.click(second.x, second.y);

  await canvas.focus();
  await page.keyboard.press("KeyX");
  await expect(
    page.getByRole("button", { name: "回收 X", exact: true })
  ).toHaveAttribute("aria-pressed", "true");

  await page.keyboard.down("Shift");
  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  await page.mouse.move(second.x, second.y, { steps: 4 });
  await page.mouse.up();
  await page.keyboard.up("Shift");

  await expect(
    page.getByRole("region", { name: "操作提示" })
  ).toContainText("已批量回收 2 个组件");
});
