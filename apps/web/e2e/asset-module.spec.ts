import { expect, test, type Locator, type Page } from "@playwright/test";
import { chooseBuildingFromCatalog } from "./build-catalog-actions";
import { worldCellCenter } from "./world-canvas-actions";

test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });

test("Asset module is a truthful 1920 workbench with independent pause", async ({
  page
}, testInfo) => {
  // DPR2 validates 100 independently hash-gated UI slices after the real
  // extractor route is built; keep the product assertions intact and budget
  // for a cold browser cache on local runners.
  test.setTimeout(420_000);
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const failedAssetRequests: string[] = [];
  const loadedAssetUrls: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("requestfailed", (request) => {
    if (request.url().includes("asset-module")) {
      failedAssetRequests.push(`${request.url()}: ${request.failure()?.errorText ?? "failed"}`);
    }
  });
  page.on("response", (response) => {
    if (response.url().includes("v5-civilization-chronicle-asset-module-v1")) {
      loadedAssetUrls.push(response.url());
    }
  });
  await page.goto("/play");
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready", "true"
  );
  await chooseBuildingFromCatalog(page, "基础采集器");
  const extractor = await worldCellCenter(page, { x: -6, y: 0 });
  await page.mouse.click(extractor.x, extractor.y);
  await chooseBuildingFromCatalog(page, "运输轨");
  const beltStart = await worldCellCenter(page, { x: -5, y: 0 });
  await page.mouse.move(beltStart.x, beltStart.y);
  await page.mouse.down();
  for (let x = -4; x <= -1; x += 1) {
    const beltCell = await worldCellCenter(page, { x, y: 0 });
    await page.mouse.move(beltCell.x, beltCell.y, { steps: 2 });
  }
  await page.mouse.up();

  const trigger = page.getByRole("button", { name: "资产" });
  await trigger.focus();
  await trigger.click();
  const dialog = page.locator("#asset-module-dialog");
  await expect(dialog).toBeVisible();
  await expect(page.locator(".game-shell")).toHaveAttribute("data-asset-open", "true");
  await expect(dialog).toHaveAttribute("data-manifest-status", "ready");
  await expect.poll(() => dialog.evaluate((element) =>
    getComputedStyle(element).getPropertyValue("--asset-density").trim())).toBe("2");
  await expect.poll(async () => dialog.getAttribute("data-projection-status"))
    .toBe("available");
  await expect(dialog.locator("#asset-taxonomy")).toBeVisible();
  await expect(dialog.locator("#asset-result-list")).toBeVisible();
  await expect(dialog.locator("#asset-inspector")).toBeVisible();

  await expectBox(dialog, { x: 160, y: 108, width: 1600, height: 920 });
  const dialogBox = await dialog.boundingBox();
  expect(dialogBox?.height ?? 0).toBeGreaterThanOrEqual(864);
  expect(Math.abs((dialogBox?.height ?? 0) - 920)).toBeLessThanOrEqual(4);
  await expectBox(dialog.locator(".asset-module-toolbar"), {
    x: 176, y: 109, width: 1568, height: 100
  });
  await expectBox(dialog.locator(".asset-saved-views"), {
    x: 176, y: 209, width: 1568, height: 52
  });
  await expectBox(dialog.locator(".asset-module-body"), {
    x: 176, y: 261, width: 1568, height: 712
  });
  const footer = await dialog.locator(".asset-footer-help").boundingBox();
  expect(Math.abs((footer?.height ?? Number.NaN) - 56)).toBeLessThanOrEqual(4);
  const columns = await Promise.all([
    dialog.locator("#asset-taxonomy").boundingBox(),
    dialog.locator(".asset-results-panel").boundingBox(),
    dialog.locator("#asset-inspector").boundingBox()
  ]);
  expect(columns.map((box) => Math.round(box?.width ?? 0))).toEqual([272, 928, 368]);
  const taxonomy = dialog.locator("#asset-taxonomy");
  const taxonomyScroll = await taxonomy.evaluate((element) => ({
    clientHeight: element.clientHeight,
    scrollHeight: element.scrollHeight,
    overflowY: getComputedStyle(element).overflowY
  }));
  expect(taxonomyScroll.scrollHeight).toBeGreaterThan(taxonomyScroll.clientHeight);
  expect(taxonomyScroll.overflowY).toBe("scroll");
  const interactiveTaxonomyHeights = await taxonomy
    .locator("button:not(:disabled)")
    .evaluateAll((buttons) => buttons.map((button) =>
      button.getBoundingClientRect().height));
  expect(interactiveTaxonomyHeights.length).toBeGreaterThan(0);
  expect(Math.min(...interactiveTaxonomyHeights)).toBeGreaterThanOrEqual(28);
  expect(Math.max(...interactiveTaxonomyHeights)).toBeLessThanOrEqual(32);
  await expect(taxonomy.locator("button:disabled")).toHaveCount(0);
  await taxonomy.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
    element.dispatchEvent(new Event("scroll"));
  });
  await expect.poll(() => taxonomy.evaluate((element) =>
    Math.round(element.scrollTop + element.clientHeight))).toBeGreaterThanOrEqual(
      taxonomyScroll.scrollHeight - 1
    );
  await expect(taxonomy.getByText("星种时代", { exact: true })).toBeVisible();
  await taxonomy.evaluate((element) => { element.scrollTop = 0; });
  const fireseedTaxonomy = taxonomy.getByRole("treeitem", { name: /火种时代/ });
  await fireseedTaxonomy.click();
  await expect(fireseedTaxonomy).toHaveAttribute("aria-selected", "true");
  await taxonomy.getByRole("treeitem", { name: /^全部/ }).click();

  for (const itemId of [
    "item.wood", "item.coal", "item.iron-ore", "item.copper-ore", "item.gold-ore"
  ]) {
    const icon = dialog.locator(`[data-asset-row-key="${itemId}"] .v5-material-icon`);
    await expect(icon).toHaveAttribute("data-resource-icon-status", "ready");
    await expect(icon.locator(".v5-resource-topbar-icon-sprite"))
      .toHaveAttribute("data-resource-icon-density", "2x");
    await expect(icon.locator(".v5-resource-topbar-icon-sprite"))
      .toHaveCSS("background-image", /blob:/);
    await expect(icon).toHaveAttribute("data-resource-icon-display-size", "28");
  }
  for (const selector of [
    ".asset-saved-views", "#asset-taxonomy", ".asset-results-panel",
    "#asset-inspector"
  ]) {
    const style = await dialog.locator(selector).evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        backgroundSize: computed.backgroundSize,
        borderImageSource: computed.borderImageSource,
        borderWidth: computed.borderWidth
      };
    });
    expect(style.backgroundSize).not.toContain("100%");
    expect(style.borderImageSource).toContain("blob:");
    expect(style.borderWidth.split(" ").every((value) =>
      Number.parseFloat(value) <= 1)).toBe(true);
  }

  const list = dialog.locator("#asset-result-list");
  const totalResults = Number(await list.getAttribute("aria-rowcount"));
  await expect(dialog.locator(".asset-column-header [role=columnheader]")).toHaveCount(8);
  await expect(dialog.locator(".asset-column-header")).toContainText("当前库存");
  const mountedRows = await dialog.locator(".asset-result-row").count();
  expect(totalResults).toBeGreaterThan(0);
  expect(mountedRows).toBeGreaterThan(0);
  expect(mountedRows).toBeLessThanOrEqual(Math.min(totalResults, 27));
  await expect(dialog).not.toContainText(/not-modeled|era\.fireseed|\braw\b/);
  await expect(dialog.locator('[data-asset-row-key="item.wood"] [data-asset-inventory]'))
    .toHaveText(/^\d+$/);
  const rowStyle = await dialog.locator(".asset-result-row").first().evaluate((element) => {
    const computed = getComputedStyle(element);
    return { backgroundSize: computed.backgroundSize,
      borderImageSource: computed.borderImageSource };
  });
  expect(rowStyle.backgroundSize).not.toContain("100%");
  expect(rowStyle.borderImageSource).toContain("blob:");

  const firstRow = dialog.locator(".asset-result-row").first();
  await firstRow.click();
  await dialog.getByRole("button", { name: "固定", exact: true }).click();
  await dialog.getByRole("button", { name: "已固定" }).click();
  await expect(dialog.locator(".asset-result-row")).toHaveCount(1);

  await dialog.getByRole("button", { name: /^筛选/ }).click();
  const filter = dialog.locator("#asset-filter-drawer input[type=checkbox]").first();
  await filter.check();
  await expect(dialog.locator(".asset-filter-chips")).toHaveCount(0);
  await expect(dialog.locator(
    "#asset-taxonomy [role=treeitem][aria-selected=true]"
  )).toHaveCount(1);
  await expect(dialog.getByRole("button", { name: /^筛选 \(1\)$/ })).toBeVisible();
  await filter.uncheck();
  await dialog.getByRole("button", { name: /^筛选/ }).click();
  await dialog.getByRole("button", { name: "全部", exact: true }).click();

  await dialog.getByLabel("排序").selectOption("inventory");
  await dialog.getByRole("button", { name: "列表", exact: true }).click();
  await expect(list).toHaveClass(/is-grid/);
  const firstGridCard = dialog.locator(".asset-grid-card").first();
  await expect(firstGridCard).toBeVisible();
  await expect(firstGridCard).toContainText("当前库存");
  await expect(firstGridCard).toContainText("总部交付/分");
  await expect(dialog.locator(".asset-column-header")).toBeHidden();
  await dialog.getByRole("button", { name: "网格", exact: true }).click();
  await expect(list).toHaveClass(/is-list/);
  await dialog.locator("#asset-search-input").fill("item.wood");
  await expect(dialog.locator(".asset-result-row")).toHaveCount(2);
  await dialog.locator(".asset-result-row").first().click();
  await dialog.locator("#asset-search-input").fill("");

  const recipeButton = dialog.getByRole("button", { name: "查看配方", exact: true });
  await expect(recipeButton).toBeEnabled();
  await recipeButton.click();
  await expect(dialog.locator(".asset-detail-layer")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog.locator(".asset-detail-layer")).toBeHidden();

  const materialsScreenshot = testInfo.outputPath("asset-module-materials-1920x1080.png");
  await page.screenshot({ path: materialsScreenshot, fullPage: true });

  await dialog.locator("#asset-mode-production-lines").click();
  await expect(dialog.locator("#asset-mode-production-lines"))
    .toHaveAttribute("aria-selected", "true");
  await expect(dialog.locator(".asset-column-header [role=columnheader]")).toHaveCount(8);
  await expect(dialog.locator("#asset-result-list"))
    .not.toHaveAttribute("aria-rowcount", "0");
  await expect(dialog.getByRole("button", { name: "列表", exact: true })).toBeDisabled();
  const linesScreenshot = testInfo.outputPath("asset-module-production-lines-1920x1080.png");
  await page.screenshot({ path: linesScreenshot, fullPage: true });

  await page.keyboard.press("KeyP");
  await expect(page.locator("[data-testid=v5-play-hud]"))
    .toHaveAttribute("data-paused", "true");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("KeyA");
  await expect(dialog).toBeHidden();
  await expect(page.locator(".game-shell")).toHaveAttribute("data-asset-open", "false");
  await expect(trigger).toBeFocused();
  expect(failedAssetRequests).toEqual([]);
  expect(loadedAssetUrls.some((url) => url.includes("@2x.png"))).toBe(true);
  expect(loadedAssetUrls.some((url) => url.includes("@1x.png"))).toBe(false);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

async function expectBox(locator: Locator, expected: {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  for (const key of ["x", "y", "width", "height"] as const) {
    expect(Math.abs((box?.[key] ?? Number.NaN) - expected[key])).toBeLessThanOrEqual(4);
  }
}
