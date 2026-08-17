import { expect, test } from "@playwright/test";
import { worldCellCenter } from "./local-flow-diagnostic.fixture";

test.use({ viewport: { width: 1920, height: 1080 } });

test("检查工具可识别可见世界资源并显示玩家可读含义", async ({ page }) => {
  await page.goto("/play?intent=new&runtimeRestart=fireseed-frontier-v1");
  await expect(page.locator("canvas[data-world-ready]"))
    .toHaveAttribute(
    "data-world-ready",
    "true"
  );
  const forest = await worldCellCenter(
    page.locator("canvas[data-world-ready]"),
    { x: -6, y: 0 }
  );
  await page.mouse.click(forest.x, forest.y);
  const inspector = page.getByRole("complementary", {
    name: "世界资源检查面板"
  });
  await expect(inspector).toBeVisible();
  await expect(inspector).toHaveAttribute(
    "data-resource-node-id",
    "resource-node.forest"
  );
  await expect(inspector.getByRole("heading", { name: "林地" })).toBeVisible();
  await expect(inspector).toContainText("木材");
  await expect(inspector).toContainText("基础采集器");
  await expect(inspector).toContainText("生境辨识");
  await expect(inspector).toContainText("当前可以采集");
  const minimap = page.locator(".civilization-chronicle-minimap:not(.is-collapsed)");
  const [inspectorBox, minimapBox] = await Promise.all([
    inspector.boundingBox(),
    minimap.boundingBox()
  ]);
  expect(inspectorBox).toMatchObject({
    x: 1529,
    y: 574,
    width: 356,
    height: 376
  });
  expect(minimapBox).toMatchObject({
    x: 35,
    y: 755,
    width: 270,
    height: 195
  });
  expect(minimapBox!.x + minimapBox!.width).toBeLessThan(inspectorBox!.x);
  await page.screenshot({
    path: "test-results/compact-resource-inspector-1920x1080.png",
    fullPage: false
  });

  const fiberGrass = await worldCellCenter(
    page.locator("canvas[data-world-ready]"),
    { x: 0, y: -6 }
  );
  await page.mouse.click(fiberGrass.x, fiberGrass.y);
  await expect(inspector).toHaveAttribute(
    "data-resource-node-id",
    "resource-node.fireseed.fiber-grass"
  );
  await expect(inspector.getByRole("heading", { name: "纤维草丛" }))
    .toBeVisible();
  await expect(inspector).toContainText("纤维草");
  await expect(inspector).toContainText("基础采集器");
  await expect(inspector).toContainText("当前可以采集");

  const riverClay = await worldCellCenter(
    page.locator("canvas[data-world-ready]"),
    { x: 6, y: 0 }
  );
  await page.mouse.click(riverClay.x, riverClay.y);
  await expect(inspector).toHaveAttribute(
    "data-resource-node-id",
    "resource-node.fireseed.river-clay"
  );
  await expect(inspector.getByRole("heading", { name: "河床黏土层" }))
    .toBeVisible();
  await expect(inspector).toContainText("河床黏土");
  await expect(inspector).toContainText("河床采泥器");
  await expect(inspector).toContainText("手工取样");
  await expect(inspector).toContainText("需要先完成科技研究");
});

test("检查工具不会暴露尚未被科技揭示的资源节点", async ({ page }) => {
  await page.goto("/play?intent=new&visual-qa=1");
  await expect(page.locator("html")).toHaveAttribute(
    "data-visual-qa-ready",
    "true"
  );
  const hiddenFlint = await worldCellCenter(
    page.locator("canvas[data-world-ready]"),
    { x: -1, y: 8 }
  );
  await page.mouse.click(hiddenFlint.x, hiddenFlint.y);
  await expect(page.getByRole("complementary", {
    name: "世界资源检查面板"
  })).toHaveCount(0);
  await expect(page.locator(".game-shell")).not.toHaveAttribute(
    "data-selected-position",
    "-1,8"
  );
});
