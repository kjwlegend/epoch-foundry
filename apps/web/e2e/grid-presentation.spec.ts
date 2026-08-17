import { expect, test } from "@playwright/test";
import { chooseBuildingFromCatalog } from "./build-catalog-actions";
import { worldCellCenter } from "./world-canvas-actions";

test("建造与拆除时只在当前占格周围展开局部细网格", async ({
  page
}) => {
  await page.goto("/play");
  const canvas = page.locator("canvas[data-world-ready]");
  await expect(canvas).toHaveAttribute("data-world-ready", "true");
  await expect(canvas).toHaveAttribute("data-grid-mode", "observe");
  await expect(canvas).toHaveAttribute(
    "data-grid-local-cell-count",
    "0"
  );

  const target = await worldCellCenter(page, { x: 3, y: 2 });
  await chooseBuildingFromCatalog(page, "运输轨");
  await page.mouse.move(target.x, target.y);

  await expect(canvas).toHaveAttribute("data-grid-mode", "place-valid");
  await expect(canvas).toHaveAttribute("data-grid-focus", "3,2");
  await expect
    .poll(async () =>
      Number(
        await canvas.getAttribute("data-grid-local-cell-count")
      )
    )
    .toBeGreaterThan(0);

  await canvas.focus();
  await page.keyboard.press("KeyX");
  await page.mouse.move(target.x, target.y);
  await expect(canvas).toHaveAttribute(
    "data-grid-mode",
    "demolish-empty"
  );
  await expect(canvas).toHaveAttribute("data-grid-focus", "3,2");

  await canvas.focus();
  await page.keyboard.press("KeyQ");
  await page.mouse.move(target.x, target.y);
  await expect(canvas).toHaveAttribute("data-grid-mode", "observe");
  await expect(canvas).not.toHaveAttribute("data-grid-focus");
  await expect(canvas).toHaveAttribute(
    "data-grid-local-cell-count",
    "0"
  );
});
