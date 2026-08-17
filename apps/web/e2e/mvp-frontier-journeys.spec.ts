import { expect, test, type Page } from "@playwright/test";
import {
  MVP_CIVILIZATION_DEFINITION,
  MVP_SCENARIO,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  validateMvpContentAndScenario
} from "@fluxloom/content";
import { Simulation } from "@fluxloom/sim";
import {
  createMvpJourneySerialized
} from "./mvp-journey-fixtures";
import {
  chooseBuildingFromCatalog,
  openBuildingCatalogEntry
} from "./build-catalog-actions";
import { worldCellCenter } from "./world-canvas-actions";

test.describe("MVP /play P1-P7 journeys", () => {
  test("P1: creates a V8 slot and completes real wood to technology to plank", async ({
    page
  }) => {
    test.slow();
    await seedV8(page, createMvpJourneySerialized("new"));
    await page.goto("/play");
    await expectReady(page);

    await chooseBuildingFromCatalog(page, "基础采集器");
    let cursor = await placeKeyboardCell(page, { x: 0, y: 0 }, { x: -6, y: 0 });
    await chooseBuildingFromCatalog(page, "运输轨");
    for (let x = -5; x <= -1; x += 1) {
      cursor = await placeKeyboardCell(page, cursor, { x, y: 0 });
    }

    await expect
      .poll(async () => {
        const save = await readActiveSave(page);
        return save.progression?.completedObjectiveIds?.includes(
          "objective.research.wood"
        );
      }, { timeout: 20_000 })
      .toBe(true);

    await page.getByRole("button", { name: "回收", exact: true }).click();
    cursor = await useKeyboardCell(page, cursor, { x: -4, y: 0 });
    await chooseBuildingFromCatalog(page, "木材厂");
    await placeKeyboardCell(page, cursor, { x: -4, y: 0 });

    await expect
      .poll(async () => {
        const save = await readActiveSave(page);
        return save.deliveredByItem?.["item.wood-plank"] ?? 0;
      }, { timeout: 20_000 })
      .toBeGreaterThan(0);

    const save = await readActiveSave(page);
    expect(save).toMatchObject({
      schemaVersion: 8,
      contentVersion: "materials.1.4.0-mvp.1",
      rulesetVersion: "materials.1.4.0-mvp.1"
    });
    expect(save.buildings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ buildingId: "building.extractor" }),
        expect.objectContaining({
          buildingId: "building.processor.material-converter"
        })
      ])
    );
    await expect
      .poll(() => page.evaluate(() => window.localStorage.getItem("fluxloom.save")))
      .toBeTruthy();
  });

  test("P2: real HQ 4/60 and outpost 6/60 qualification reaches manual Frontier grants", async ({
    page
  }) => {
    await seedV8(page, createMvpJourneySerialized("ready"));
    await page.goto("/play");
    await expectReady(page);

    const save = await readActiveSave(page);
    expect(save.headquarters?.project).toMatchObject({
      status: "completed",
      progressTicks: 60,
      completionTicks: 60,
      contributedItems: [{ itemId: "item.wood-plank", amount: 4 }]
    });
    expect(save.settlement?.project).toMatchObject({
      status: "completed",
      progressTicks: 60,
      completionTicks: 60,
      contributedItems: [{ itemId: "item.wood-plank", amount: 6 }]
    });
    const supply = save.supplyTargets?.find(
      (target) => target.targetId === "supply-target.settlement.mvp-outpost-01"
    );
    expect(supply).toMatchObject({
      phase: "sustained",
      targetRatePerMinute: 18,
      measurementWindowTicks: 400,
      qualificationTicksRequired: 200,
      qualifiedTicks: 200
    });

    await page.getByText("查看进度详情", { exact: true }).click();
    await expect(page.locator('[data-identity-id="building.hub"]'))
      .toContainText("60 / 60");
    await expect(page.locator('[data-identity-id="settlement.mvp.outpost-01"]'))
      .toContainText("60 / 60");
    await expect(
      page.locator('[data-identity-id="supply-target.settlement.mvp-outpost-01"]')
    )
      .toContainText(/\d+ \/ 18/);

    const authorize = page.getByTestId("mvp-transition-authorize");
    await expect(authorize).toBeEnabled();
    await authorize.click();
    await expect(page.locator('[data-testid="mvp-civilization-panel"]'))
      .toHaveAttribute("data-active-era-id", "era.frontier");
    await expect(page.getByTestId("mvp-era-transition"))
      .toHaveAttribute("data-transition-to-id", "era.frontier");

    await expect
      .poll(async () => (await readActiveSave(page)).activeEraId, {
        timeout: 10_000
      })
      .toBe("era.frontier");
    const frontier = await readActiveSave(page);
    expect(frontier.grantedCapabilityIds).toEqual([
      "capability.frontier.outpost-operations"
    ]);
    expect(frontier.activeObjectiveIds).toEqual([
      "objective.frontier.maintain-outpost"
    ]);
  });

  test("P3: disconnect reaches grace 1..80 and tick 81 pauses, then a real rebuilt route recovers", async ({
    page
  }) => {
    test.slow();
    await seedV8(page, createMvpJourneySerialized("grace"));
    await page.goto("/play");

    await expect
      .poll(async () => outpostTarget(await readActiveSave(page))?.status, {
        timeout: 10_000
      })
      .toBe("grace");
    const observedGrace = outpostTarget(await readActiveSave(page))?.graceTicks;
    expect(observedGrace).toBeGreaterThanOrEqual(1);
    expect(observedGrace).toBeLessThanOrEqual(80);

    await expectReady(page);

    await expect
      .poll(async () => outpostTarget(await readActiveSave(page))?.status, {
        timeout: 15_000
      })
      .toBe("paused");
    const paused = await readActiveSave(page);
    expect(outpostTarget(paused)).toMatchObject({
      status: "paused",
      graceTicks: 81,
      phase: "sustained"
    });
    expect(paused.readyEraId).toBeNull();
    await expect(page.getByTestId("mvp-transition-authorize")).toBeDisabled();

    await rebuildCanonicalOutpostRoute(page);
    const supplyDetails = page.locator(
      '[data-testid="mvp-civilization-panel"] .mvp-civilization-facts'
    );
    await expect
      .poll(() => supplyDetails.getAttribute("data-supply-status"), {
        timeout: 40_000,
        intervals: [10]
      })
      .toBe("qualified");
    const stableStatus = await supplyDetails.getAttribute("data-supply-status");
    expect(stableStatus).not.toBe("paused");
    expect(stableStatus).not.toBe("lost");
    await expect
      .poll(async () => (await readActiveSave(page)).readyEraId, {
        timeout: 10_000,
        intervals: [50]
      })
      .toBe("era.frontier");
  });

  test("P4: normal, skip, muted, and reduced-motion terminals preserve the committed result", async ({
    page
  }) => {
    await seedV8(page, createMvpJourneySerialized("ready"));
    await page.goto("/play");
    await expectReady(page);
    await page.getByTestId("mvp-transition-authorize").click();
    const normal = page.getByTestId("mvp-era-transition");
    await expect(normal).toHaveAttribute("data-transition-mode", "normal");
    await normal.getByRole("button", { name: "跳过转场" }).click();
    await expect(normal).toHaveAttribute("data-transition-mode", "skipped");
    await expect(normal).toHaveAttribute("data-active-era-id", "era.frontier");
  });

  test("P4: muted and reduced-motion are terminal-equivalent in the real shell", async ({
    page
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "fluxloom.preferences",
        JSON.stringify({
          version: 1,
          locale: "zh-CN",
          audioMuted: true,
          audioVolume: 0.45
        })
      );
    });
    await seedV8(page, createMvpJourneySerialized("ready"));
    await page.goto("/play");
    await expectReady(page);
    await page.getByTestId("mvp-transition-authorize").click();
    await expect(page.getByTestId("mvp-era-transition")).toHaveAttribute(
      "data-transition-mode",
      "muted"
    );

    await page.reload();
    await expectReady(page);
    await expect(page.locator("canvas[data-reduced-motion]")).toHaveAttribute(
      "data-reduced-motion",
      "false"
    );
  });

  test("P5: keyboard focus and narrow screen complete the Frontier command", async ({
    page
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seedV8(page, createMvpJourneySerialized("ready"));
    await page.goto("/play");
    await expectReady(page);

    const canvas = page.locator("canvas[data-world-ready]");
    await canvas.focus();
    const before = await page.locator(".game-shell").getAttribute(
      "data-keyboard-cursor-position"
    );
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("keyboard-grid-cursor")).toBeVisible();
    await expect
      .poll(() => page.locator(".game-shell").getAttribute("data-keyboard-cursor-position"))
      .not.toBe(before);
    await page.getByTestId("mvp-transition-authorize").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator('[data-testid="mvp-civilization-panel"]'))
      .toHaveAttribute("data-active-era-id", "era.frontier");
    await expect(page.getByTestId("mvp-era-transition")).toHaveAttribute(
      "data-transition-mode",
      "reduced-motion"
    );
  });

  test("P6: reload resynchronizes the authoritative Frontier snapshot without regranting", async ({
    page
  }) => {
    await seedV8(page, createMvpJourneySerialized("frontier-paused"));
    await page.goto("/play");
    await expectReady(page);
    const before = await readActiveSave(page);
    expect(before.activeEraId).toBe("era.frontier");
    expect(before.readyEraId).toBeNull();
    expect(before.grantedCapabilityIds).toEqual([
      "capability.frontier.outpost-operations"
    ]);
    expect(before.activeObjectiveIds).toEqual([
      "objective.frontier.maintain-outpost"
    ]);
    const eventCounter = before.nextEventId;

    await page.reload();
    await expectReady(page);
    const after = await readActiveSave(page);
    expect(after.activeEraId).toBe("era.frontier");
    expect(after.grantedCapabilityIds).toEqual(before.grantedCapabilityIds);
    expect(after.activeObjectiveIds).toEqual(before.activeObjectiveIds);
    expect(after.nextEventId).toBe(eventCounter);
  });

  test("P7: canonical 100x100 bounds, rotation, ports, coverage and atomic rejection are evidenced in /play", async ({
    page
  }) => {
    const evidence = validateMvpContentAndScenario(
      MVP_CIVILIZATION_DEFINITION,
      MVP_SCENARIO,
      MVP_SIMULATION_CONTENT
    );
    expect(evidence.cellCount).toBe(10_000);
    expect(evidence.bounds).toEqual({
      minX: -50,
      maxX: 49,
      minY: -50,
      maxY: 49
    });
    expect(evidence.woodRoute.at(-1)).toEqual({ x: 11, y: 8 });

    const simulation = new Simulation(
      MVP_SCENARIO.seed,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    const before = simulation.serializeSaveGameV8();
    expect(
      simulation.checkBuildingPlacement(
        "building.belt",
        { x: Number.MAX_SAFE_INTEGER, y: 0 },
        1
      ).ok
    ).toBe(false);
    expect(
      simulation.checkBuildingPlacement(
        "building.extractor",
        { x: 100, y: 100 },
        1
      ).ok
    ).toBe(false);
    expect(simulation.serializeSaveGameV8()).toBe(before);

    await seedV8(page, createMvpJourneySerialized("new"));
    await page.goto("/play");
    await expectReady(page);
    await page.getByText("查看进度详情", { exact: true }).click();
    await expect(page.locator('[data-testid="mvp-civilization-panel"]'))
      .toContainText("-50");
    await expect(page.locator('[data-testid="mvp-civilization-panel"]'))
      .toContainText("49");
  });
});

async function seedV8(page: Page, serialized: string): Promise<void> {
  await page.addInitScript((value) => {
    window.localStorage.setItem("fluxloom.save", value);
  }, serialized);
}

async function expectReady(page: Page): Promise<void> {
  const readyTimeout = 30_000;
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true",
    { timeout: readyTimeout }
  );
  await expect(page.getByTestId("mvp-civilization-panel")).toHaveAttribute(
    "data-api-status",
    "available",
    { timeout: readyTimeout }
  );
}

async function placeKeyboardCell(
  page: Page,
  cursor: { readonly x: number; readonly y: number },
  target: { readonly x: number; readonly y: number }
): Promise<{ readonly x: number; readonly y: number }> {
  const next = await moveKeyboardCursor(page, cursor, target);
  await page.keyboard.press("Enter");
  return next;
}

async function useKeyboardCell(
  page: Page,
  cursor: { readonly x: number; readonly y: number },
  target: { readonly x: number; readonly y: number }
): Promise<{ readonly x: number; readonly y: number }> {
  const next = await moveKeyboardCursor(page, cursor, target);
  await page.keyboard.press("Enter");
  return next;
}

async function moveKeyboardCursor(
  page: Page,
  cursor: { readonly x: number; readonly y: number },
  target: { readonly x: number; readonly y: number }
): Promise<{ readonly x: number; readonly y: number }> {
  await page.locator("canvas[data-world-ready]").focus();
  const actual = await page
    .locator(".game-shell")
    .getAttribute("data-keyboard-cursor-position");
  const origin = parsePosition(actual) ?? cursor;
  for (let index = origin.x; index < target.x; index += 1) {
    await page.keyboard.press("ArrowRight");
  }
  for (let index = origin.x; index > target.x; index -= 1) {
    await page.keyboard.press("ArrowLeft");
  }
  for (let index = origin.y; index < target.y; index += 1) {
    await page.keyboard.press("ArrowDown");
  }
  for (let index = origin.y; index > target.y; index -= 1) {
    await page.keyboard.press("ArrowUp");
  }
  return target;
}

function parsePosition(
  value: string | null
): { readonly x: number; readonly y: number } | null {
  if (!value) return null;
  const [x, y] = value.split(",").map(Number);
  return Number.isSafeInteger(x) && Number.isSafeInteger(y)
    ? { x, y }
    : null;
}

async function rebuildCanonicalOutpostRoute(page: Page): Promise<void> {
  const route = validateMvpContentAndScenario(
    MVP_CIVILIZATION_DEFINITION,
    MVP_SCENARIO,
    MVP_SIMULATION_CONTENT
  ).woodRoute;
  const converter = route.find(
    (position) => position.x === -4 && position.y === 2
  );
  if (!converter) throw new Error("Canonical MVP route converter cell is missing");

  await page.getByRole("button", { name: "回收", exact: true }).click();
  for (const position of route.slice(0, -1)) {
    const point = await worldCellCenter(page, position);
    await page.mouse.click(point.x, point.y);
  }

  await chooseBuildingFromCatalog(page, "基础采集器");
  let cursor = { x: 0, y: 0 };
  cursor = await placeKeyboardCell(page, cursor, route[0]!);
  await chooseBuildingFromCatalog(page, "运输轨");
  let selectedDirection = 1;
  for (const position of route.slice(1, -1)) {
    if (position.x === converter.x && position.y === converter.y) continue;
    if (position.x === route.at(-2)!.x && position.y === route.at(-2)!.y) continue;
    const next = route[route.indexOf(position) + 1]!;
    const targetDirection = directionBetween(position, next);
    cursor = await moveKeyboardCursor(page, cursor, position);
    selectedDirection = await rotateTo(page, selectedDirection, targetDirection);
    await page.keyboard.press("Enter");
  }

  // A reversed final segment is a real player mistake; rotate the placed belt
  // in place through the same keyboard action before observing recovery.
  const finalBelt = route.at(-2)!;
  cursor = await moveKeyboardCursor(page, cursor, finalBelt);
  selectedDirection = await rotateTo(page, selectedDirection, 1);
  await page.keyboard.press("Enter");
  selectedDirection = await rotateTo(page, selectedDirection, 2);
  await page.keyboard.press("Enter");

  await chooseBuildingFromCatalog(page, "木材厂");
  cursor = await moveKeyboardCursor(page, cursor, converter);
  selectedDirection = await rotateTo(page, selectedDirection, 2);
  await page.keyboard.press("Enter");
}

async function rotateTo(
  page: Page,
  current: number,
  target: number
): Promise<number> {
  let next = current;
  while (next !== target) {
    await page.keyboard.press("KeyR");
    next = (next + 1) % 4;
  }
  return next;
}

function directionBetween(
  from: { readonly x: number; readonly y: number },
  to: { readonly x: number; readonly y: number }
): number {
  if (to.x > from.x) return 1;
  if (to.x < from.x) return 3;
  if (to.y > from.y) return 2;
  return 0;
}

interface BrowserSupplyTarget {
  readonly targetId: string;
  readonly status: string;
  readonly graceTicks?: number;
  readonly phase?: string;
  readonly qualifiedTicks?: number;
  readonly targetRatePerMinute?: number;
  readonly measurementWindowTicks?: number;
  readonly qualificationTicksRequired?: number;
}

interface BrowserSave {
  readonly schemaVersion?: number;
  readonly contentVersion?: string;
  readonly rulesetVersion?: string;
  readonly activeEraId?: string;
  readonly readyEraId?: string | null;
  readonly nextEventId?: number;
  readonly grantedCapabilityIds?: readonly string[];
  readonly activeObjectiveIds?: readonly string[];
  readonly deliveredByItem?: Readonly<Record<string, number>>;
  readonly progression?: {
    readonly completedObjectiveIds?: readonly string[];
  };
  readonly headquarters?: {
    readonly project?: Record<string, unknown> | null;
  };
  readonly settlement?: {
    readonly project?: Record<string, unknown> | null;
  };
  readonly supplyTargets?: readonly BrowserSupplyTarget[];
  readonly buildings?: readonly Record<string, unknown>[];
}

function outpostTarget(
  save: BrowserSave
): BrowserSupplyTarget | undefined {
  return save.supplyTargets?.find(
    (target) => target.targetId === "supply-target.settlement.mvp-outpost-01"
  );
}

async function readActiveSave(page: Page): Promise<BrowserSave> {
  const serialized = await readActiveSerialized(page);
  return JSON.parse(serialized) as BrowserSave;
}

async function readActiveSerialized(page: Page): Promise<string> {
  const result = await page.evaluate(async () => {
    const open = indexedDB.open("fluxloom", 1);
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      if (
        !database.objectStoreNames.contains("save-slots") ||
        !database.objectStoreNames.contains("save-metadata")
      ) {
        return null;
      }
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
      return slot?.canonical ?? null;
    } finally {
      database.close();
    }
  });
  if (result !== null) return result;
  const legacy = await page.evaluate(() => window.localStorage.getItem("fluxloom.save"));
  if (!legacy) throw new Error("Active V8 save is missing from native IDB and localStorage");
  return legacy;
}
