import { expect, test, type Page } from "@playwright/test";

const BASE_URL = process.env.QA_BASE_URL ?? "http://127.0.0.1:4174";

test.use({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 2,
  reducedMotion: "no-preference"
});

test("fresh production UI can contribute Fireseed research before Frontier", async ({
  page
}, testInfo) => {
  test.setTimeout(180_000);
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const badResponses: string[] = [];
  const loadedPublishedAssets: string[] = [];

  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("requestfailed", (request) => {
    failedRequests.push(
      `${request.url()}: ${request.failure()?.errorText ?? "unknown"}`
    );
  });
  page.on("response", (response) => {
    const url = response.url();
    if (url.startsWith(BASE_URL) && response.status() >= 400) {
      badResponses.push(`${response.status()} ${url}`);
    }
    if (/v5-(?:fireseed|frontier|current-player)/.test(url)) {
      loadedPublishedAssets.push(url);
    }
  });

  const navigationStart = performance.now();
  await page.goto(`${BASE_URL}/play?intent=new`, {
    waitUntil: "domcontentloaded"
  });
  const canvas = page.locator("canvas[data-world-ready]");
  await expect(canvas).toHaveAttribute("data-world-ready", "true", {
    timeout: 30_000
  });
  const worldReadyMs = Math.round(performance.now() - navigationStart);

  const initialSave = await readActiveSave(page);
  expect(initialSave).toMatchObject({
    schemaVersion: 9,
    scenarioVersion: 3,
    worldGenerationVersion: 6,
    technologyCatalogVersion:
      "technology-path.current-executable.fireseed-frontier-v1",
    activeEraId: "era.fireseed",
    worldBounds: { minX: -50, maxX: 49, minY: -50, maxY: 49 }
  });

  const topbarIcons = page.locator(
    ".v5-production-strip .v5-material-icon"
  );
  await expect(topbarIcons).toHaveCount(6);
  await expect(page.locator(
    '.v5-production-strip .v5-material-icon[data-resource-icon-status="ready"]'
  )).toHaveCount(6);
  await expect(topbarIcons.locator(
    '[data-resource-icon-density="2x"]'
  )).toHaveCount(6);
  await page.screenshot({
    path: testInfo.outputPath("01-fresh-fireseed-1920x1080-dpr2.png"),
    animations: "disabled"
  });

  await canvas.focus();
  await page.keyboard.press("KeyT");
  const technologyDialog = page.getByRole("dialog", {
    name: /科技树|Technology Tree/
  });
  await expect(technologyDialog).toBeVisible();
  await expect(technologyDialog).toHaveAttribute(
    "data-manifest-status",
    "ready",
    { timeout: 30_000 }
  );
  await expect(technologyDialog.locator(
    '[data-node-id^="technology."]'
  )).toHaveCount(196);
  await expect(technologyDialog.locator(
    '[data-authority-tier="CURRENT-EXECUTABLE"]'
  )).toHaveCount(29);
  await expect(technologyDialog.locator(
    '[data-authority-tier="ROADMAP-VISIBLE"]'
  )).toHaveCount(108);
  await expect(technologyDialog.locator(
    '[data-authority-tier="HOLD"]'
  )).toHaveCount(59);
  await expect(technologyDialog.locator(
    '[data-node-id^="technology.frontier.battle."]' +
      '[data-authority-tier="HOLD"]'
  )).toHaveCount(7);

  const habitatNode = technologyDialog.locator(
    '[data-node-id="technology.fireseed.gather.01-habitat-reading"]'
  );
  await habitatNode.click();
  const researchAction = technologyDialog.locator(
    ".technology-research-action"
  );
  await expect(researchAction).toBeEnabled();
  await researchAction.click();
  await expect(habitatNode).toHaveAttribute(
    "data-node-status",
    "researching"
  );
  await page.screenshot({
    path: testInfo.outputPath(
      "02-fireseed-habitat-selected-1920x1080-dpr2.png"
    ),
    animations: "disabled"
  });
  await page.keyboard.press("Escape");

  await canvas.focus();
  await page.keyboard.press("KeyF");
  await page.keyboard.press("KeyF");
  await chooseBuilding(page, "building.extractor");
  await keyboardUseAt(page, { x: -6, y: 0 });
  await canvas.focus();
  await page.keyboard.press("Digit1");
  await moveCursorTo(page, { x: -5, y: 0 });
  for (let x = -5; x <= -2; x += 1) {
    if (x > -5) await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
  }

  const routeSave = await readActiveSave(page);
  const routeBuildings = routeSave.buildings
    .filter((building: Record<string, any>) =>
      building.position.y === 0 &&
      building.position.x >= -6 &&
      building.position.x <= -2
    )
    .map((building: Record<string, any>) => ({
      buildingId: building.buildingId,
      position: building.position,
      direction: building.direction
    }));
  expect(routeBuildings).toEqual([
    { buildingId: "building.extractor", position: { x: -6, y: 0 }, direction: 1 },
    { buildingId: "building.belt", position: { x: -5, y: 0 }, direction: 1 },
    { buildingId: "building.belt", position: { x: -4, y: 0 }, direction: 1 },
    { buildingId: "building.belt", position: { x: -3, y: 0 }, direction: 1 },
    { buildingId: "building.belt", position: { x: -2, y: 0 }, direction: 1 }
  ]);
  await page.screenshot({
    path: testInfo.outputPath(
      "03-physical-fireseed-route-1920x1080-dpr2.png"
    ),
    animations: "disabled"
  });

  const woodDelivered = page.locator(
    '[data-material-id="item.wood"] strong'
  );
  await expect.poll(async () =>
    Number(await woodDelivered.textContent()), {
    timeout: 30_000,
    message: "physical HQ route should deliver at least 12 wood"
  }).toBeGreaterThanOrEqual(12);
  const physicalWoodDelivered = Number(await woodDelivered.textContent());

  await canvas.focus();
  await page.keyboard.press("KeyT");
  await expect(technologyDialog).toBeVisible();
  await habitatNode.click();
  const inspector = technologyDialog.locator(".technology-inspector");
  const woodResearchCost = inspector.locator(
    ".technology-research-cost"
  ).filter({ hasText: /木材|Wood/ }).first();
  const researchCosts = await inspector.locator(
    ".technology-research-cost"
  ).allTextContents();
  const contributeControls = await technologyDialog.getByRole("button", {
    name: /贡献|投入|Contribute|Deliver/i
  }).count();
  const rafSample = await sampleAnimationFrames(page);

  await page.screenshot({
    path: testInfo.outputPath(
      "04-fireseed-research-after-delivery-1920x1080-dpr2.png"
    ),
    animations: "disabled"
  });
  await testInfo.attach("fireseed-frontier-gate-summary", {
    body: Buffer.from(JSON.stringify({
      baseUrl: BASE_URL,
      worldReadyMs,
      physicalWoodDelivered,
      routeBuildings,
      researchCosts,
      contributeControls,
      rafSample,
      consoleErrors,
      pageErrors,
      failedRequests,
      badResponses,
      loadedPublishedAssets: [...new Set(loadedPublishedAssets)].sort()
    }, null, 2)),
    contentType: "application/json"
  });

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(failedRequests).toEqual([]);
  expect(badResponses).toEqual([]);
  expect(contributeControls, "selected research needs a production contribution control when physical delivery is not automatic")
    .toBeGreaterThan(0);
  await expect(woodResearchCost).toContainText(/4\s*\/\s*4/);
});

async function chooseBuilding(
  page: Page,
  buildingId: string
): Promise<void> {
  await focusWorldCanvas(page);
  await page.keyboard.press("KeyB");
  const panel = page.locator("#build-catalog-panel");
  await expect(panel).toBeVisible();
  const card = panel.locator(`[data-building-id="${buildingId}"]`);
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute("aria-disabled", "false");
  await card.click();
  await expect(panel).toBeHidden();
}

async function moveCursorTo(
  page: Page,
  target: { readonly x: number; readonly y: number }
): Promise<void> {
  await focusWorldCanvas(page);
  const cursor = page.getByTestId("keyboard-grid-cursor");
  if ((await cursor.count()) === 0) await page.keyboard.press("ArrowRight");
  await expect(cursor).toBeVisible();
  const current = await cursor.getAttribute("data-grid-position");
  if (!current) throw new Error("keyboard grid cursor position is missing");
  const [currentX, currentY] = current.split(",").map(Number);
  for (let x = currentX; x < target.x; x += 1) {
    await page.keyboard.press("ArrowRight");
  }
  for (let x = currentX; x > target.x; x -= 1) {
    await page.keyboard.press("ArrowLeft");
  }
  for (let y = currentY; y < target.y; y += 1) {
    await page.keyboard.press("ArrowDown");
  }
  for (let y = currentY; y > target.y; y -= 1) {
    await page.keyboard.press("ArrowUp");
  }
  await expect(cursor).toHaveAttribute(
    "data-grid-position",
    `${target.x},${target.y}`
  );
}

async function focusWorldCanvas(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.querySelector<HTMLCanvasElement>("canvas[data-world-ready]")
      ?.focus();
  });
}

async function keyboardUseAt(
  page: Page,
  position: { readonly x: number; readonly y: number }
): Promise<void> {
  await moveCursorTo(page, position);
  await page.keyboard.press("Enter");
}

async function sampleAnimationFrames(page: Page): Promise<{
  readonly frames: number;
  readonly meanMs: number;
  readonly maxMs: number;
}> {
  return page.evaluate(async () => {
    const deltas: number[] = [];
    let previous = performance.now();
    for (let index = 0; index < 120; index += 1) {
      const next = await new Promise<number>((resolve) =>
        requestAnimationFrame(resolve)
      );
      deltas.push(next - previous);
      previous = next;
    }
    return {
      frames: deltas.length,
      meanMs: deltas.reduce((sum, value) => sum + value, 0) /
        deltas.length,
      maxMs: Math.max(...deltas)
    };
  });
}

async function readActiveSave(page: Page): Promise<Record<string, any>> {
  return page.evaluate(async () => {
    const open = indexedDB.open("fluxloom", 1);
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      const transaction = database.transaction(
        ["save-slots", "save-metadata"],
        "readonly"
      );
      const metadataRequest = transaction
        .objectStore("save-metadata")
        .get("active-slot-id");
      const metadata = await new Promise<{ readonly value: string }>(
        (resolve, reject) => {
          metadataRequest.onsuccess = () => resolve(metadataRequest.result);
          metadataRequest.onerror = () => reject(metadataRequest.error);
        }
      );
      const slotRequest = transaction
        .objectStore("save-slots")
        .get(metadata.value);
      const slot = await new Promise<{ readonly canonical: string | null }>(
        (resolve, reject) => {
          slotRequest.onsuccess = () => resolve(slotRequest.result);
          slotRequest.onerror = () => reject(slotRequest.error);
        }
      );
      return JSON.parse(slot.canonical ?? "null") as Record<string, any>;
    } finally {
      database.close();
    }
  });
}
