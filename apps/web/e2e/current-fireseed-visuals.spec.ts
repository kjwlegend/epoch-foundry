import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });

test("current Fireseed visuals publish DPR2 icons and every catalog identity", async ({
  page
}, testInfo) => {
  test.setTimeout(90_000);
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];
  const loadedAssets: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  const isCurrentVisualAsset = (url: string): boolean =>
    url.includes("v5-fireseed") ||
    url.includes("v5-planetary-building-identities-v1") ||
    url.includes("v5-starseed-");
  page.on("requestfailed", (request) => {
    if (isCurrentVisualAsset(request.url())) {
      failedRequests.push(`${request.url()}: ${request.failure()?.errorText ?? "failed"}`);
    }
  });
  page.on("response", (response) => {
    if (isCurrentVisualAsset(response.url())) loadedAssets.push(response.url());
  });

  await page.goto("/play");
  await expect(page.locator("canvas[data-world-ready]"))
    .toHaveAttribute("data-world-ready", "true");
  const topbarIcons = page.locator(".v5-production-strip .v5-material-icon");
  await expect(topbarIcons).toHaveCount(6);
  await expect(page.locator(
    ".v5-production-strip .v5-material-icon[data-resource-icon-status=\"ready\"]"
  )).toHaveCount(6);
  await expect(topbarIcons.locator('[data-resource-icon-density="2x"]')).toHaveCount(6);

  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("KeyB");
  const panel = page.locator("#build-catalog-panel");
  await expect(panel).toBeVisible();

  const generalExpected = [
    "building.extractor",
    "building.fireseed.extractor-river-clay",
    "building.fireseed.extractor-flint",
    "building.fireseed.extractor-moss-gel",
    "building.fireseed.extractor-salt-crystal"
  ];
  for (const buildingId of generalExpected) {
    const card = panel.locator(`[data-building-id="${buildingId}"]`);
    await expect(card).toHaveAttribute("data-visual-status", "ready");
    await expect(card.locator(".v5-catalog-visual-sprite"))
      .toHaveAttribute("data-visual-density", "2x", { timeout: 20_000 });
  }

  await panel.locator('[data-group-tab-id="build-group.gathering.forestry"]')
    .click();
  const forestry = panel.locator(
    '[data-building-id="building.extractor.forestry"]'
  );
  await expect(forestry).toHaveAttribute("data-visual-status", "ready");
  await expect(forestry.locator(".v5-catalog-visual-sprite"))
    .toHaveAttribute("data-visual-density", "2x", { timeout: 20_000 });

  await panel.locator('[data-category-id="build-category.facilities"]').click();
  await panel.locator('[data-group-tab-id="build-group.facilities.lighting"]')
    .click();
  for (const buildingId of ["building.fireseed.torch", "building.fireseed.campfire"]) {
    const card = panel.locator(`[data-building-id="${buildingId}"]`);
    await expect(card).toHaveAttribute("data-visual-status", "ready");
    await expect(card.locator(".v5-catalog-visual-sprite"))
      .toHaveAttribute("data-visual-density", "2x", { timeout: 20_000 });
  }

  const screenshot = testInfo.outputPath("current-fireseed-visuals-1920x1080.png");
  await page.screenshot({ path: screenshot, fullPage: true });
  expect(loadedAssets.some((url) => url.includes("specialized-extractors") &&
    url.includes("@2x.png"))).toBe(true);
  expect(loadedAssets.some((url) => url.includes("native-resource-design") &&
    url.includes("@2x.png"))).toBe(true);
  for (const role of ["world-body", "world-contact-shadow", "catalog-thumbnails"]) {
    expect(loadedAssets.some((url) =>
      url.includes("v5-planetary-building-identities-v1") &&
      url.includes(`/${role}/body@2x.png`)
    )).toBe(true);
  }
  for (const [family, roles] of [
    ["v5-starseed-native-resource-nodes-v1", [
      "body/body@2x.png",
      "contact-shadow/body@2x.png",
      "compact-icons/body@2x.png"
    ]],
    ["v5-starseed-material-items-v1", [
      "world-items/body@2x.png",
      "compact-icons/body@2x.png"
    ]],
    ["v5-starseed-building-identities-v1", [
      "world-body/body@2x.png",
      "world-contact-shadow/body@2x.png",
      "catalog-thumbnails/body@2x.png"
    ]]
  ] as const) {
    for (const role of roles) {
      expect(loadedAssets.some((url) =>
        url.includes(family) && url.includes(`/${role}`)
      )).toBe(true);
    }
  }
  expect(failedRequests).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
