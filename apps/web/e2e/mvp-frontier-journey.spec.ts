import { expect, test, type Locator, type Page } from "@playwright/test";
import { chooseBuildingFromCatalog } from "./build-catalog-actions";

test("/play completes the physical Fireseed to Frontier journey", async ({
  page
}) => {
  test.setTimeout(180_000);
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/play");
  const panel = page.getByTestId("mvp-civilization-panel");
  const details = panel.locator(".mvp-civilization-facts");
  await expect(page.locator("canvas")).toBeVisible({
    timeout: 20_000
  });
  await expect(panel).toHaveAttribute("data-api-status", "available");
  await expect
    .poll(async () => (await readActiveSave(page))?.schemaVersion ?? null)
    .toBe(8);

  await page.keyboard.press("KeyF");
  await page.keyboard.press("KeyF");

  await placeBuilding(page, "基础采集器", { x: -6, y: 0 });
  await selectBuilding(page, "运输轨");
  await drawBeltLine(page, { x: -5, y: 0 }, { x: -1, y: 0 });
  const technology = requirement(panel, "condition.technology.completed");
  await expect(technology).toHaveAttribute(
    "data-requirement-status",
    "complete",
    { timeout: 20_000 }
  );
  await expect
    .poll(async () => (await readActiveSave(page)).contentVersion)
    .toBe("materials.1.4.0-mvp.1");

  await demolish(page, { x: -2, y: 0 });
  await placeBuilding(page, "木材厂", { x: -2, y: 0 });
  await panel.locator(".mvp-civilization-details > summary").press("Enter");

  const headquarters = constructionControl(panel, 0);
  await expect(headquarters).toHaveAttribute(
    "data-construction-status",
    "available"
  );
  await headquarters.getByRole("button").focus();
  await page.keyboard.press("Enter");
  await expect(headquarters).toHaveAttribute(
    "data-construction-status",
    /in-progress|authorized/
  );
  await expect(
    requirement(panel, "condition.headquarters.level")
  ).toHaveAttribute("data-requirement-status", "complete", {
    timeout: 20_000
  });
  await panel.locator(".mvp-civilization-details > summary").press("Enter");

  await demolish(page, { x: -1, y: 0 });
  await rotateAt(page, { x: -2, y: 0 }, 1);
  await rotateAt(page, { x: -3, y: 0 }, 2);
  await placeBuilding(page, "运输轨", { x: -3, y: -1 });
  await rotateAt(page, { x: -3, y: -1 }, 1);
  await placeBuilding(page, "运输轨", { x: -2, y: -1 });
  await rotateAt(page, { x: -2, y: -1 }, 1);
  await rotateAt(page, { x: -2, y: 1 }, 3);
  await drawBeltLine(page, { x: -2, y: 1 }, { x: 11, y: 1 });
  await rotateAt(page, { x: 11, y: 1 }, 1);
  await drawBeltLine(page, { x: 11, y: 2 }, { x: 11, y: 7 });

  await panel.locator(".mvp-civilization-details > summary").press("Enter");
  const outpost = constructionControl(panel, 1);
  await expect(outpost).toHaveAttribute(
    "data-construction-status",
    "available",
    { timeout: 20_000 }
  );
  await outpost.getByRole("button").click();
  await expect(details).toHaveAttribute(
    "data-outpost-project-status",
    "completed",
    { timeout: 30_000 }
  );
  await expect(
    requirement(panel, "condition.settlement.outpost")
  ).toHaveAttribute("data-requirement-status", "complete");
  await panel.locator(".mvp-civilization-details > summary").press("Enter");

  await expect(details).toHaveAttribute("data-supply-rate", "18");
  await expect(details).toHaveAttribute("data-supply-window-ticks", "400");
  await expect(details).toHaveAttribute(
    "data-supply-qualification-ticks",
    "200"
  );
  await expect(details).toHaveAttribute("data-supply-grace-limit-ticks", "80");
  await expect(details).toHaveAttribute("data-supply-status", "qualified", {
    timeout: 20_000
  });
  await expect(
    requirement(panel, "condition.supply.sustained")
  ).toHaveAttribute("data-requirement-status", "complete");

  await expect(panel).toHaveAttribute(
    "data-active-era-id",
    "era.fireseed"
  );
  await expect(details).toHaveAttribute(
    "data-supply-qualified-ticks",
    "200"
  );
  await expect(details).toHaveAttribute("data-supply-grace-ticks", "0");
  await expect(
    page.locator("canvas")
  ).toHaveAttribute("data-visual-variant", "A");
  await expect(panel).toHaveAttribute(
    "data-authoritative-query-revision",
    /\d+/
  );

  // A physical outage is visible as low rate/grace before it pauses at 81.
  await demolish(page, { x: 5, y: 1 });
  await expect(details).toHaveAttribute("data-supply-status", "grace", {
    timeout: 10_000
  });
  await expect(panel).toHaveAttribute("data-api-status", "available");
  await expect(details).toHaveAttribute("data-supply-grace-ticks", "81", {
    timeout: 10_000
  });
  await expect(details).toHaveAttribute("data-supply-status", "paused");
  await expect(panel.locator('[data-testid="mvp-civilization-failure"]'))
    .toHaveAttribute("data-reason-code", "grace-expired");

  await rotateAt(page, { x: 5, y: 1 }, 3);
  await placeBeltAt(page, { x: 5, y: 1 });
  await expect(details).toHaveAttribute("data-supply-grace-ticks", "0");
  await expect(details).toHaveAttribute("data-supply-status", "qualified", {
    timeout: 10_000
  });

  // Race a pointer confirmation against a physical outage. The old ready
  // button must not authorize Frontier; repair the line before the valid
  // keyboard confirmation below.
  const transition = page.getByTestId("mvp-transition-authorize");
  const transitionBox = await transition.boundingBox();
  if (!transitionBox) {
    throw new Error("Frontier transition button has no bounding box");
  }
  await moveCursorTo(page, { x: 5, y: 1 });
  await page.mouse.move(
    transitionBox.x + transitionBox.width / 2,
    transitionBox.y + transitionBox.height / 2
  );
  await page.mouse.down();
  try {
    await page.waitForTimeout(50);
    await page.evaluate(() => {
      document.querySelector<HTMLCanvasElement>("canvas")?.focus();
    });
    await page.keyboard.press("KeyX");
    await page.keyboard.press("Enter");
    await expect(details).toHaveAttribute("data-supply-status", "paused", {
      timeout: 15_000
    });
    await expect(panel).toHaveAttribute(
      "data-active-era-id",
      "era.fireseed"
    );
  } finally {
    await page.mouse.up();
  }
  await expect(panel).toHaveAttribute("data-active-era-id", "era.fireseed");
  await placeBeltAt(page, { x: 5, y: 1 });
  await expect(details).toHaveAttribute("data-supply-status", "qualified", {
    timeout: 10_000
  });
  await expect(transition).toBeEnabled();
  await transition.focus();
  await page.keyboard.press("Enter");
  await expect(panel).toHaveAttribute(
    "data-active-era-id",
    "era.frontier"
  );
  await expect(panel).toHaveAttribute(
    "data-granted-capability-ids",
    "capability.frontier.outpost-operations"
  );
  await expect(panel).toHaveAttribute(
    "data-active-objective-ids",
    "objective.frontier.maintain-outpost"
  );
  await expect(
    page.locator("canvas")
  ).toHaveAttribute("data-visual-variant", "B");

  const frontierSave = await readActiveSave(page);
  expect(frontierSave).toMatchObject({
    schemaVersion: 8,
    activeEraId: "era.frontier",
    grantedCapabilityIds: [
      "capability.frontier.outpost-operations"
    ],
    activeObjectiveIds: ["objective.frontier.maintain-outpost"]
  });

  await demolishWithPointer(page, { x: 5, y: 1 });
  await expect(details).toHaveAttribute("data-supply-status", "grace", {
    timeout: 10_000
  });
  await page.reload();
  await expect(page.getByTestId("mvp-civilization-panel")).toHaveAttribute(
    "data-active-era-id",
    "era.frontier",
    { timeout: 20_000 }
  );
  await expect(page.getByTestId("mvp-civilization-panel")).toHaveAttribute(
    "data-granted-capability-ids",
    "capability.frontier.outpost-operations"
  );
  await expect(page.getByTestId("mvp-civilization-panel")).toHaveAttribute(
    "data-active-objective-ids",
    "objective.frontier.maintain-outpost"
  );
  expect(await readActiveSave(page)).toMatchObject({
    activeEraId: "era.frontier",
    grantedCapabilityIds: [
      "capability.frontier.outpost-operations"
    ],
    activeObjectiveIds: ["objective.frontier.maintain-outpost"]
  });
  await expect(
    page.locator("canvas")
  ).toHaveAttribute("data-visual-variant", "B");

  expect(pageErrors).toEqual([]);
});

function requirement(panel: Locator, id: string): Locator {
  return panel.locator(`[data-requirement-id="${id}"]`).last();
}

function constructionControl(panel: Locator, index: number): Locator {
  return panel.locator(".mvp-construction-control").nth(index);
}


async function placeBuilding(
  page: Page,
  label: string,
  position: { readonly x: number; readonly y: number }
): Promise<void> {
  await selectBuilding(page, label);
  await keyboardUseAt(page, position);
}

async function placeBeltAt(
  page: Page,
  position: { readonly x: number; readonly y: number }
): Promise<void> {
  await page.evaluate(() => {
    document.querySelector<HTMLCanvasElement>("canvas")?.focus();
  });
  await page.keyboard.press("Digit1");
  await keyboardUseAt(page, position);
}

async function demolish(
  page: Page,
  position: { readonly x: number; readonly y: number }
): Promise<void> {
  await page.evaluate(() => {
    document.querySelector<HTMLCanvasElement>("canvas")?.focus();
  });
  await page.keyboard.press("KeyX");
  await keyboardUseAt(page, position);
}

async function selectDemolish(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.querySelector<HTMLCanvasElement>("canvas")?.focus();
  });
  await page.keyboard.press("KeyX");
}

async function demolishWithPointer(
  page: Page,
  position: { readonly x: number; readonly y: number }
): Promise<void> {
  await selectDemolish(page);
  await clickWorldCell(page, position);
}

async function clickWorldCell(
  page: Page,
  position: { readonly x: number; readonly y: number }
): Promise<void> {
  const point = await page.locator("canvas").evaluate(
    (element, target) => {
      const rect = element.getBoundingClientRect();
      const screenWidth = Number(
        element.getAttribute("data-screen-width")
      );
      const screenHeight = Number(
        element.getAttribute("data-screen-height")
      );
      const zoom = Number(element.getAttribute("data-world-zoom"));
      const worldX = Number(element.getAttribute("data-world-x"));
      const worldY = Number(element.getAttribute("data-world-y"));
      return {
        x: rect.left +
          (target.x * 56 * zoom + worldX) *
            (rect.width / screenWidth),
        y: rect.top +
          (target.y * 56 * zoom + worldY) *
            (rect.height / screenHeight)
      };
    },
    position
  );
  await page.mouse.click(point.x, point.y);
}

async function rotateAt(
  page: Page,
  position: { readonly x: number; readonly y: number },
  count: number
): Promise<void> {
  await moveCursorTo(page, position);
  for (let index = 0; index < count; index += 1) {
    await page.keyboard.press("KeyR");
  }
}

async function drawBeltLine(
  page: Page,
  start: { readonly x: number; readonly y: number },
  end: { readonly x: number; readonly y: number }
): Promise<void> {
  const dx = Math.sign(end.x - start.x);
  const dy = Math.sign(end.y - start.y);
  const distance = Math.max(
    Math.abs(end.x - start.x),
    Math.abs(end.y - start.y)
  );
  for (let step = 0; step <= distance; step += 1) {
    await keyboardUseAt(page, {
      x: start.x + dx * step,
      y: start.y + dy * step
    });
  }
}

async function moveCursorTo(
  page: Page,
  target: { readonly x: number; readonly y: number }
): Promise<void> {
  await page.evaluate(() => {
    document.querySelector<HTMLCanvasElement>("canvas")?.focus();
  });
  const cursor = page.getByTestId("keyboard-grid-cursor");
  if ((await cursor.count()) === 0) {
    await page.keyboard.press("ArrowRight");
  }
  await expect(cursor).toBeVisible();
  const current = await cursor.getAttribute("data-grid-position");
  if (!current) throw new Error("Keyboard world cursor position is missing");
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

async function keyboardUseAt(
  page: Page,
  position: { readonly x: number; readonly y: number }
): Promise<void> {
  await moveCursorTo(page, position);
  await page.keyboard.press("Enter");
}

async function selectBuilding(
  page: Page,
  label: string
): Promise<void> {
  await chooseBuildingFromCatalog(page, label);
}

async function readActiveSave(
  page: Page
): Promise<Record<string, any>> {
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
      const slot = await new Promise<{
        readonly canonical: string | null;
      }>((resolve, reject) => {
        slotRequest.onsuccess = () => resolve(slotRequest.result);
        slotRequest.onerror = () => reject(slotRequest.error);
      });
      return JSON.parse(slot.canonical ?? "null") as Record<string, any>;
    } finally {
      database.close();
    }
  });
}
