import { expect, test } from "@playwright/test";
import { worldCellCenter } from "./world-canvas-actions";

const PROLOGUE_MARKER_KEY =
  "epoch-foundry.presentation.loading-prologue.v1";

test.beforeEach(async ({ page }) => {
  await page.addInitScript((key) => {
    window.localStorage.setItem(key, JSON.stringify({
      version: 1,
      familyId: "v5-loading-prologue-severance-comic-v1",
      completed: true
    }));
  }, PROLOGUE_MARKER_KEY);
});

test.use({ viewport: { width: 1920, height: 1080 } });

test("a new workshop explains the first supply-line action and opens the build catalog", async ({
  page
}, testInfo) => {
  const consoleProblems: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleProblems.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/play?intent=new&ref=first-session-tutorial");
  await expect(
    page.locator('canvas[data-world-ready="true"]')
  ).toBeVisible();

  const tutorial = page.getByTestId("first-session-tutorial");
  await expect(tutorial).toBeVisible();
  await expect(tutorial).toHaveCSS("left", "50px");
  await expect(tutorial).toContainText("把资源采集后送回大本营");
  await expect(tutorial).toContainText("1 / 10");
  await expect(tutorial.locator("kbd")).toHaveText("B");

  await tutorial.getByRole("button", { name: "打开建造目录" }).click();
  await expect(page.locator("#build-catalog-panel")).toBeVisible();
  await expect(tutorial).toContainText("选择基础采集器");
  await expect(tutorial).toContainText("2 / 10");

  await page.locator('[data-building-id="building.extractor"]').click();
  await expect(page.locator("#build-catalog-panel")).toBeHidden();
  await expect(tutorial).toContainText("把基础采集器放在");

  const extractor = await worldCellCenter(page, { x: -6, y: 0 });
  await page.mouse.click(extractor.x, extractor.y);
  await expect(tutorial).toContainText("进入“物流”分类");
  await expect(tutorial).toContainText("按 1 快速选择");
  await expect(tutorial).toContainText("4 / 10");
  await expect(tutorial.locator("kbd")).toHaveText("1");
  await expect(
    tutorial.getByRole("button", { name: "打开建造目录" })
  ).toBeVisible();

  await tutorial.getByRole("button", { name: "打开建造目录" }).click();
  await expect(page.locator("#build-catalog-panel")).toBeVisible();

  await page.screenshot({
    path: testInfo.outputPath("first-session-tutorial-1920x1080.png"),
    animations: "disabled"
  });
  expect(consoleProblems).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("the tutorial card stays inside a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/play?intent=new&ref=first-session-tutorial-narrow");
  await expect(
    page.locator('canvas[data-world-ready="true"]')
  ).toBeVisible();
  const tutorial = page.getByTestId("first-session-tutorial");
  await expect(tutorial).toBeVisible();
  const box = await tutorial.boundingBox();
  expect(box).not.toBeNull();
  expect(box?.x).toBe(50);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
});
